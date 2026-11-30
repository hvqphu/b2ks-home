import React, { useEffect, useState } from 'react';
import { Bell, BellOff, Cloud, Link2, Music2, Settings, Volume2, VolumeX, X } from 'lucide-react';
import { B2KSBridge, BgmThemeId } from '../types/b2ks';
import { BGM_THEME_OPTIONS } from '../game/constants';

interface Props {
  bridge: B2KSBridge;
  onClose: () => void;
}

export const SettingsModal: React.FC<Props> = ({ bridge, onClose }) => {
  const [, setTick] = useState(0);
  const [togglingNotif, setTogglingNotif] = useState(false);

  useEffect(() => {
    const unsub = bridge.subscribe(() => setTick((t) => t + 1));
    return unsub;
  }, [bridge]);

  const isMuted = bridge.isAudioMuted?.() ?? false;
  const activeThemeId: BgmThemeId = bridge.getBgmTheme?.() || 'sunny_town';
  const notifStatus = bridge.getNotificationStatus?.() || {
    supported: false,
    permission: 'unsupported' as const,
    hasServiceWorker: false,
    enabled: false,
  };
  const isVisiting = Boolean(bridge.isVisitingWorld?.());
  const familyName = bridge.getFamilyName?.() || bridge.getState().familyName || 'Gia đình';
  const fbUrl = bridge.getFirebaseUrl?.() || '';
  const me = bridge.getCurrentUser();

  const handleToggleAudio = () => {
    const muted = bridge.toggleAudioMuted?.();
    if (!muted) bridge.playClick();
    setTick((t) => t + 1);
  };

  const handleSelectTheme = (themeId: BgmThemeId) => {
    bridge.setBgmTheme?.(themeId);
    if (isMuted) {
      bridge.toggleAudioMuted?.();
    }
    bridge.playClick();
    const theme = BGM_THEME_OPTIONS.find((t) => t.id === themeId);
    if (theme) {
      bridge.showToast(`🎵 Đã chuyển chủ đề nhạc: ${theme.icon} ${theme.name}`);
    }
    setTick((t) => t + 1);
  };

  const handleToggleNotification = async () => {
    if (togglingNotif || !bridge.toggleTaskNotifications) return;
    setTogglingNotif(true);
    try {
      await bridge.toggleTaskNotifications();
      setTick((t) => t + 1);
    } finally {
      setTogglingNotif(false);
    }
  };

  const handleOpenFamilySync = () => {
    if (isVisiting) {
      bridge.playError();
      bridge.showToast('⚠️ Hãy quay về khu phố nhà mình để mở cài đặt Gia đình & PIN!');
      return;
    }
    bridge.playClick();
    bridge.requestParentAccess(() => {
      onClose();
      bridge.openFamilySyncModal?.();
    });
  };

  return (
    <div className="fixed inset-0 z-[265] flex items-center justify-center bg-black/75 p-3 sm:p-4">
      <div className="w-full max-w-xl max-h-[90dvh] flex flex-col rounded-2xl border-[3px] border-[#2C3E50] bg-white text-[#2C3E50] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-[#1E293B] via-[#334155] to-[#0F766E] text-white border-b-[3px] border-[#2C3E50]">
          <div className="flex items-center gap-2.5">
            <Settings className="w-5 h-5 shrink-0" />
            <div>
              <h2 className="text-base font-extrabold leading-tight">Cài Đặt (Setting)</h2>
              <p className="text-[11px] text-slate-200">
                Âm thanh, chủ đề nhạc nền, thông báo &amp; đồng bộ gia đình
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
        <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-[#F8FAFC]">
          {/* 1. Music / Sound Toggle */}
          <div className="rounded-xl border-2 border-[#2C3E50] bg-white p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-sm font-extrabold text-[#2C3E50] flex items-center gap-2">
                {isMuted ? (
                  <VolumeX className="w-4 h-4 text-rose-600" />
                ) : (
                  <Volume2 className="w-4 h-4 text-emerald-600" />
                )}
                <span>Nhạc &amp; Hiệu Ứng Âm Thanh</span>
              </div>
              <p className="text-xs text-slate-500">
                {isMuted ? 'Âm thanh đang tắt trên thiết bị này.' : 'Nhạc nền và hiệu ứng đang bật.'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleToggleAudio}
              className={`px-3.5 py-2 rounded-xl border-2 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap ${
                isMuted
                  ? 'bg-slate-100 border-slate-400 text-slate-700 hover:bg-slate-200'
                  : 'bg-emerald-600 border-emerald-800 text-white shadow-sm'
              }`}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span>{isMuted ? 'Đang tắt · Bật lại' : 'Đang bật · Tắt nhạc'}</span>
            </button>
          </div>

          {/* 2. Music Theme Picker */}
          <div className="rounded-xl border-2 border-[#2C3E50] bg-white p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <div className="text-sm font-extrabold text-[#2C3E50] flex items-center gap-2">
                <Music2 className="w-4 h-4 text-teal-600" />
                <span>Chủ Đề Nhạc Nền</span>
              </div>
              <span className="text-[11px] font-semibold text-slate-500">5 giai điệu</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {BGM_THEME_OPTIONS.map((theme) => {
                const selected = theme.id === activeThemeId;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => handleSelectTheme(theme.id)}
                    className={`text-left px-3 py-2 rounded-xl border-2 transition cursor-pointer ${
                      selected
                        ? 'bg-teal-50 border-teal-600 text-teal-950 shadow-sm'
                        : 'bg-slate-50 border-slate-200 hover:border-teal-400 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-extrabold">
                      <span className="truncate">
                        {theme.icon} {theme.name}
                      </span>
                      {selected && (
                        <span className="text-[10.5px] font-extrabold text-teal-700 shrink-0">✓ Đang chọn</span>
                      )}
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">{theme.desc}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 3. Notifications Toggle */}
          <div className="rounded-xl border-2 border-[#2C3E50] bg-white p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5 min-w-[200px] flex-1">
              <div className="text-sm font-extrabold text-[#2C3E50] flex items-center gap-2">
                {notifStatus.enabled ? (
                  <Bell className="w-4 h-4 text-sky-600" />
                ) : (
                  <BellOff className="w-4 h-4 text-slate-500" />
                )}
                <span>Thông Báo Nhiệm Vụ Mới</span>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                {!notifStatus.supported
                  ? 'Trình duyệt chưa hỗ trợ thông báo OS (trên iPhone hãy cài ra màn hình chính).'
                  : notifStatus.permission === 'denied'
                    ? 'Thông báo đang bị trình duyệt chặn. Hãy cấp quyền lại trong cài đặt trình duyệt.'
                    : notifStatus.enabled
                      ? 'Đang bật: Thiết bị sẽ báo ngay khi bố mẹ giao nhiệm vụ hoặc bài tập mới.'
                      : 'Đang tắt thông báo OS (chấm đỏ trong game vẫn hiển thị bình thường).'}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {notifStatus.enabled && bridge.sendTestNotification && (
                <button
                  type="button"
                  onClick={() => {
                    bridge.playClick();
                    bridge.sendTestNotification?.();
                  }}
                  className="px-2.5 py-2 rounded-xl border-2 border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-700 cursor-pointer whitespace-nowrap"
                >
                  Thử báo
                </button>
              )}
              <button
                type="button"
                disabled={togglingNotif || !notifStatus.supported}
                onClick={handleToggleNotification}
                className={`px-3.5 py-2 rounded-xl border-2 text-xs font-extrabold flex items-center gap-1.5 cursor-pointer transition whitespace-nowrap disabled:opacity-50 ${
                  notifStatus.enabled
                    ? 'bg-sky-600 border-sky-800 text-white shadow-sm'
                    : 'bg-slate-100 border-slate-400 text-slate-800 hover:bg-slate-200'
                }`}
              >
                {notifStatus.enabled ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
                <span>
                  {!notifStatus.supported
                    ? 'Không hỗ trợ'
                    : notifStatus.enabled
                      ? 'Đang bật · Tắt'
                      : 'Bật thông báo'}
                </span>
              </button>
            </div>
          </div>

          {/* 4. Family Sync & PIN */}
          <div className="rounded-xl border-2 border-[#2C3E50] bg-white p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1 min-w-[210px] flex-1">
              <div className="text-sm font-extrabold text-[#2C3E50] flex items-center gap-2">
                <Link2 className="w-4 h-4 text-amber-600" />
                <span>Gia Đình, Đồng Bộ &amp; Mã PIN</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span>Khu phố: <b className="text-slate-900">{familyName}</b></span>
                <span aria-hidden="true">·</span>
                <span>Tài khoản: <b>{me.name}</b></span>
                <span aria-hidden="true">·</span>
                <span className={`inline-flex items-center gap-1 font-semibold ${fbUrl ? 'text-emerald-700' : 'text-amber-700'}`}>
                  <Cloud className="w-3 h-3" />
                  {fbUrl ? 'Đã nối Firebase' : 'Chưa nối Firebase'}
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Cài đặt link Firebase nhiều máy, đổi Passcode Phụ huynh, khóa máy trẻ em &amp; sao lưu dữ liệu (yêu cầu mã PIN Phụ huynh).
              </p>
            </div>
            <button
              type="button"
              disabled={isVisiting}
              onClick={handleOpenFamilySync}
              className="btn btn-sm btn-accent whitespace-nowrap disabled:opacity-50"
            >
              <Link2 className="w-3.5 h-3.5" />
              <span>{isVisiting ? 'Về nhà để mở' : 'Mở Cài đặt Gia đình'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
