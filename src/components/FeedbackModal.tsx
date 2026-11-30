import React, { useState } from 'react';
import { MessageSquarePlus, Send, X } from 'lucide-react';
import { B2KSBridge, PlayerFeedbackItem } from '../types/b2ks';

interface Props {
  bridge: B2KSBridge;
  onClose: () => void;
}

const CATEGORIES: Array<{
  id: PlayerFeedbackItem['category'];
  label: string;
  icon: string;
  placeholder: string;
}> = [
  {
    id: 'bug',
    label: 'Báo lỗi',
    icon: '🐛',
    placeholder: 'Mô tả lỗi bạn gặp phải (ở tòa nhà nào, lúc làm gì...)',
  },
  {
    id: 'feature',
    label: 'Đề xuất tính năng',
    icon: '💡',
    placeholder: 'Chia sẻ ý tưởng mới bạn muốn thêm vào khu phố...',
  },
  {
    id: 'praise',
    label: 'Khen ngợi',
    icon: '⭐',
    placeholder: 'Điều gì ở khu phố khiến gia đình bạn thích nhất?',
  },
  {
    id: 'other',
    label: 'Góp ý khác',
    icon: '💬',
    placeholder: 'Nhập lời nhắn hoặc góp ý gửi tới Quản trị viên...',
  },
];

export const FeedbackModal: React.FC<Props> = ({ bridge, onClose }) => {
  const [category, setCategory] = useState<PlayerFeedbackItem['category']>('feature');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  const me = bridge.getCurrentUser();
  const familyName = bridge.getFamilyName?.() || bridge.getState().familyName || 'Gia đình';
  const activeCat = CATEGORIES.find((c) => c.id === category) || CATEGORIES[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    const clean = message.trim();
    if (!clean) {
      bridge.playError();
      setStatus({ ok: false, msg: '⚠️ Vui lòng nhập nội dung góp ý trước khi gửi!' });
      return;
    }
    if (!bridge.submitPlayerFeedback) {
      bridge.playError();
      setStatus({ ok: false, msg: '❌ Chức năng gửi góp ý chưa sẵn sàng.' });
      return;
    }
    setSubmitting(true);
    setStatus(null);
    try {
      const res = await bridge.submitPlayerFeedback(category, clean);
      setStatus(res);
      bridge.showToast(res.msg);
      if (res.ok) {
        setMessage('');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[265] flex items-center justify-center bg-black/75 p-3 sm:p-4">
      <div className="w-full max-w-lg max-h-[90dvh] flex flex-col rounded-2xl border-[3px] border-[#2C3E50] bg-white text-[#2C3E50] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-[#0284C7] via-[#0EA5E9] to-[#0D9488] text-white border-b-[3px] border-[#2C3E50]">
          <div className="flex items-center gap-2.5">
            <MessageSquarePlus className="w-5 h-5 shrink-0" />
            <div>
              <h2 className="text-base font-extrabold leading-tight">Gửi Góp Ý Cho Admin</h2>
              <p className="text-[11px] text-sky-100">
                Phản hồi của các gia đình giúp trò chơi ngày càng hay hơn
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              bridge.playClick();
              onClose();
            }}
            className="p-1.5 rounded-lg bg-white text-[#2C3E50] hover:bg-slate-100 cursor-pointer shrink-0"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#F8FAFC]">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600 border-b border-slate-200 pb-2.5">
            <span>Người gửi: <b className="text-slate-900">{me.name}</b> ({me.role})</span>
            <span aria-hidden="true">·</span>
            <span>Khu phố: <b className="text-sky-700">{familyName}</b></span>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-extrabold text-slate-800">
              Chọn chủ đề góp ý:
            </label>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.map((cat) => {
                const active = category === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      bridge.playClick();
                      setCategory(cat.id);
                    }}
                    className={`px-3 py-2 rounded-xl border-2 text-xs font-bold flex items-center gap-2 cursor-pointer transition whitespace-nowrap ${
                      active
                        ? 'bg-sky-600 border-sky-800 text-white shadow-sm'
                        : 'bg-white border-slate-300 text-slate-700 hover:border-sky-400'
                    }`}
                  >
                    <span>{cat.icon}</span>
                    <span className="truncate">{cat.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="player-feedback-message" className="block text-xs font-extrabold text-slate-800">
              Nội dung góp ý:
            </label>
            <textarea
              id="player-feedback-message"
              rows={5}
              maxLength={600}
              value={message}
              onChange={(e) => {
                setMessage(e.target.value);
                if (status) setStatus(null);
              }}
              placeholder={activeCat.placeholder}
              className="w-full px-3 py-2.5 rounded-xl border-2 border-[#2C3E50] bg-white text-sm text-slate-900 leading-relaxed focus:outline-none focus:ring-2 focus:ring-sky-400"
            />
            <div className="flex items-center justify-between text-[11px] text-slate-500">
              <span>Góp ý sẽ được gửi trực tiếp tới bảng điều khiển của Admin.</span>
              <span className="tabular-nums font-semibold">{message.length}/600</span>
            </div>
          </div>

          {status && (
            <div
              className={`rounded-xl border-2 px-3 py-2.5 text-xs font-bold ${
                status.ok
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                  : 'bg-rose-50 border-rose-400 text-rose-900'
              }`}
            >
              {status.msg}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                bridge.playClick();
                onClose();
              }}
              className="btn btn-sm"
              style={{ background: '#64748B' }}
            >
              Đóng
            </button>
            <button
              type="submit"
              disabled={submitting || !message.trim()}
              className="btn btn-primary disabled:opacity-55"
            >
              <Send className="w-4 h-4" />
              <span>{submitting ? 'Đang gửi...' : 'Gửi Góp Ý'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
