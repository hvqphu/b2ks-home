import { useEffect, useState } from 'react';
import { ArrowLeft, DoorOpen, KeyRound, Lock, RefreshCw, ShieldCheck, Sparkles, Users, X } from 'lucide-react';
import { B2KSBridge, OtherFamilySummary } from '../types/b2ks';

interface MagicPortalModalProps {
  bridge: B2KSBridge;
  onClose: () => void;
}

export function MagicPortalModal({ bridge, onClose }: MagicPortalModalProps) {
  const [families, setFamilies] = useState<OtherFamilySummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [joiningSlug, setJoiningSlug] = useState<string | null>(null);
  const [passcodes, setPasscodes] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [, setTick] = useState(0);

  const state = bridge.getState();
  const homeBrand = (state.familyName || 'B2KS').trim() || 'B2KS';
  const visitingWorld = bridge.getVisitingWorld?.() || null;
  const remoteActors = bridge.getRemoteNeighborhoodActors?.() || [];
  const visitingGuestsHere = remoteActors.filter((a) => !a.isHost);

  const loadDirectory = async () => {
    if (!bridge.fetchOtherFamiliesDirectory) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const list = await bridge.fetchOtherFamiliesDirectory();
      setFamilies(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDirectory();
    const unsub = bridge.subscribe(() => setTick((t) => t + 1));
    return () => {
      unsub();
    };
  }, [bridge]);

  const handleEnterPortal = async (fam: OtherFamilySummary) => {
    if (!bridge.enterNeighborhoodPortal) return;
    if (fam.allowVisitors === false) {
      bridge.playError();
      setFeedback({ ok: false, msg: `🔒 Khu phố "${fam.familyName}" hiện đang tạm đóng Cánh Cửa Thần Kỳ.` });
      return;
    }
    const code = passcodes[fam.slug] || '';
    if (fam.hasVisitorPasscode && !code.trim()) {
      bridge.playError();
      setFeedback({ ok: false, msg: `🔑 Vui lòng nhập Mật khẩu khách của khu phố "${fam.familyName}".` });
      return;
    }
    setJoiningSlug(fam.slug);
    setFeedback(null);
    try {
      const res = await bridge.enterNeighborhoodPortal(fam.slug, code);
      setFeedback(res);
      if (res.ok) {
        onClose();
      }
    } finally {
      setJoiningSlug(null);
    }
  };

  const handleReturnHome = () => {
    bridge.returnHomeNeighborhood?.();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[275] flex items-center justify-center bg-black/75 p-3 sm:p-4">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border-[3px] border-[#2C3E50] bg-white text-[#2C3E50] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-[#4C1D95] via-[#6D28D9] to-[#0284C7] text-white border-b-[3px] border-[#2C3E50]">
          <div className="flex items-center gap-2.5">
            <span className="text-xl leading-none">🌀</span>
            <div>
              <h2 className="text-base font-extrabold leading-tight">Cánh Cửa Thần Kỳ — Tham Quan Khu Phố</h2>
              <p className="text-[11px] text-purple-100">
                Giao lưu an toàn giữa các khu phố (không ảnh hưởng dữ liệu nhà chủ)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              bridge.playClick();
              onClose();
            }}
            className="p-1.5 rounded-lg bg-white text-[#2C3E50] hover:bg-slate-100 cursor-pointer"
            aria-label="Đóng"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3.5 bg-[#F8FAFF]">
          {/* Active Visiting Banner */}
          {visitingWorld ? (
            <div className="rounded-xl border-2 border-purple-500 bg-gradient-to-r from-purple-100 via-indigo-50 to-sky-100 p-3.5 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5">
                <div className="text-xs font-extrabold text-purple-950 flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-purple-700" />
                  <span>Bạn đang tham quan khu phố {visitingWorld.visitFamilyName}</span>
                </div>
                <p className="text-[11px] text-slate-700">
                  Có <b>{remoteActors.length}</b> thành viên &amp; khách khác đang ở ngoài trời tại khu phố này.
                </p>
              </div>
              <button
                type="button"
                onClick={handleReturnHome}
                className="btn btn-sm bg-emerald-600 hover:bg-emerald-700 text-white shrink-0"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Trở về nhà ({homeBrand})</span>
              </button>
            </div>
          ) : (
            <div className="rounded-xl border-2 border-emerald-300 bg-emerald-50/90 p-3 flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-emerald-950">
                🏡 Bạn đang ở khu phố nhà <b>{homeBrand}</b>.
                {visitingGuestsHere.length > 0 ? (
                  <span className="ml-1.5 font-bold text-purple-800">
                    (Hiện có {visitingGuestsHere.length} khách từ khu phố khác đang dạo chơi ở đây!)
                  </span>
                ) : (
                  <span className="ml-1 text-emerald-800"> Chọn một khu phố bên dưới để bước qua Cánh Cửa.</span>
                )}
              </div>
            </div>
          )}

          {/* 4 Allowed Activities Info */}
          <div className="rounded-xl border-2 border-indigo-200 bg-white p-3 space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-950">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Chế độ Khách Tham Quan (Bảo vệ tuyệt đối dữ liệu gia đình)</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-slate-700">
              <div className="rounded-lg bg-sky-50 border border-sky-200 px-2.5 py-1.5">
                <b>💬 1. Nói chuyện ngoài trời:</b> Trò chuyện trực tiếp bằng bong bóng chữ &amp; phát âm tiếng Anh trên phố.
              </div>
              <div className="rounded-lg bg-indigo-50 border border-indigo-200 px-2.5 py-1.5">
                <b>📱 2. Nhắn tin Điện thoại:</b> Nhắn tin nhóm Cánh Cửa &amp; nhắn 1-1 với thành viên chủ nhà hoặc khách khác.
              </div>
              <div className="rounded-lg bg-purple-50 border border-purple-200 px-2.5 py-1.5">
                <b>🕹️ 3. Khu Vui Chơi Online:</b> Cùng thi đấu Mini-game tại khu phố bạn (tính điểm riêng trên máy mỗi người).
              </div>
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5">
                <b>⚽ 4. Sân Bóng Đá Online:</b> Đá luân lưu 1v1 hoặc cổ vũ trực tiếp tại sân bóng của khu phố chủ nhà.
              </div>
            </div>
            <p className="text-[10.5px] text-slate-500 leading-snug">
              Khách tham quan không thể vào bên trong nhà phố, phòng riêng, cửa hàng hay nhận sao nhiệm vụ của nhà khác. Bố mẹ có thể bật/tắt quyền ghé thăm hoặc đặt mật khẩu khách trong <b>📊 Phụ Huynh → Gia Đình</b>.
            </p>
          </div>

          {feedback && (
            <div
              className={`rounded-xl border-2 px-3 py-2 text-xs font-bold ${
                feedback.ok
                  ? 'bg-emerald-50 border-emerald-400 text-emerald-900'
                  : 'bg-rose-50 border-rose-400 text-rose-900'
              }`}
            >
              {feedback.msg}
            </div>
          )}

          {/* Directory Header */}
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-extrabold text-slate-800 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-indigo-600" />
              <span>Danh Sách Khu Phố Gia Đình Khác ({families.length})</span>
            </h3>
            <button
              type="button"
              onClick={() => {
                bridge.playClick();
                loadDirectory();
              }}
              disabled={loading}
              className="btn btn-sm bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>
          </div>

          {/* Directory List */}
          {loading ? (
            <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white p-6 text-center text-xs font-semibold text-slate-500">
              ⏳ Đang quét các khu phố đang hoạt động trên máy chủ...
            </div>
          ) : families.length === 0 ? (
            <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500 space-y-1">
              <div className="font-bold text-slate-700">Chưa tìm thấy khu phố gia đình nào khác.</div>
              <div>Khi Admin tạo thêm khu phố mới và có thành viên đăng nhập, khu phố đó sẽ xuất hiện tại đây!</div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {families.map((fam) => {
                const isClosed = fam.allowVisitors === false;
                const isAlreadyHere = visitingWorld?.visitSlug === fam.slug;
                const isBusy = joiningSlug === fam.slug;
                return (
                  <div
                    key={fam.slug}
                    className={`rounded-xl border-2 p-3 transition ${
                      isAlreadyHere
                        ? 'border-purple-500 bg-purple-50'
                        : isClosed
                          ? 'border-slate-200 bg-slate-100/80 opacity-85'
                          : 'border-slate-300 bg-white hover:border-indigo-400'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-extrabold text-[#2C3E50]">🏘️ {fam.familyName}</span>
                          {isAlreadyHere && (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-purple-600 text-white">
                              Đang ở đây
                            </span>
                          )}
                          {isClosed ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 inline-flex items-center gap-1">
                              <Lock className="w-3 h-3" /> Đang đóng cửa
                            </span>
                          ) : fam.hasVisitorPasscode ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 inline-flex items-center gap-1">
                              <KeyRound className="w-3 h-3" /> Cần mật khẩu khách
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                              🟢 Mở cửa tự do
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-600">
                          Thành viên ({fam.members.length}):{' '}
                          <span className="font-semibold text-slate-800">
                            {fam.members.map((m) => `${m.name} (${m.role})`).join(', ')}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        {!isClosed && fam.hasVisitorPasscode && !isAlreadyHere && (
                          <input
                            type="password"
                            maxLength={16}
                            value={passcodes[fam.slug] || ''}
                            onChange={(e) => setPasscodes((prev) => ({ ...prev, [fam.slug]: e.target.value }))}
                            placeholder="Mật khẩu khách..."
                            className="w-32 px-2.5 py-1.5 rounded-lg border-2 border-amber-400 bg-white text-xs font-bold"
                          />
                        )}
                        {isAlreadyHere ? (
                          <button
                            type="button"
                            onClick={handleReturnHome}
                            className="btn btn-sm bg-emerald-600 hover:bg-emerald-700 text-white"
                          >
                            <ArrowLeft className="w-3.5 h-3.5" />
                            <span>Về nhà</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={isClosed || isBusy}
                            onClick={() => handleEnterPortal(fam)}
                            className={`btn btn-sm ${
                              isClosed
                                ? 'bg-slate-300 text-slate-600 cursor-not-allowed'
                                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
                            }`}
                          >
                            <DoorOpen className="w-3.5 h-3.5" />
                            <span>{isBusy ? 'Đang dịch chuyển...' : 'Tham quan'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
