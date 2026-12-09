import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Check,
  Coffee,
  Delete,
  RotateCcw,
  Sparkles,
  UtensilsCrossed,
  X,
} from 'lucide-react';
import {
  B2KSBridge,
  CoffeeCustomerOrder,
  CoffeeIngredientId,
  CoffeeOrderSubmitResult,
  CoffeeWorkStage,
} from '../types/b2ks';
import {
  COFFEE_INGREDIENTS,
  COFFEE_MENU,
  COFFEE_MENU_BY_ID,
  COFFEE_NPC_BY_ID,
  COFFEE_NPC_PROFILES,
  generateCoffeeOrder,
  getBaristaLevelInfo,
} from '../game/coffeeShopData';
import { CounterPrepItemVisual, NpcCounterAvatar } from './CoffeeCounterArt';

interface CoffeeShopModalProps {
  bridge: B2KSBridge;
  onClose: () => void;
}

type CafeScreenMode = 'TITLE_MENU' | 'PLAYING' | 'ROUND_SUMMARY' | 'VISITOR_LOUNGE';
type CashierFocusField = 'total' | 'change';

const STAGE_META: Array<{ id: CoffeeWorkStage; num: number; label: string }> = [
  { id: 'order', num: 1, label: 'Order' },
  { id: 'cashier', num: 2, label: 'Thu ngân' },
  { id: 'brew', num: 3, label: 'Pha chế' },
  { id: 'deliver', num: 4, label: 'Giao món' },
];

const UPPER_SHELF_INGREDIENTS: Array<{ id: CoffeeIngredientId; propLabel: string; accent: string }> = [
  { id: 'espresso', propLabel: 'Máy Espresso', accent: 'bg-amber-900 text-amber-50 border-[#451A03]' },
  { id: 'water', propLabel: 'Bình Nước', accent: 'bg-sky-100 text-sky-900 border-sky-400' },
  { id: 'milk', propLabel: 'Hộp Sữa', accent: 'bg-white text-slate-900 border-slate-400' },
  { id: 'matcha', propLabel: 'Hũ Matcha', accent: 'bg-emerald-100 text-emerald-950 border-emerald-500' },
  { id: 'choco', propLabel: 'Sốt Choco', accent: 'bg-amber-800 text-amber-50 border-[#451A03]' },
  { id: 'caramel', propLabel: 'Caramel', accent: 'bg-amber-300 text-amber-950 border-amber-600' },
  { id: 'foam', propLabel: 'Bình Bọt', accent: 'bg-orange-50 text-orange-950 border-orange-400' },
];

const LOWER_SHELF_INGREDIENTS: Array<{ id: CoffeeIngredientId; propLabel: string; accent: string }> = [
  { id: 'cup', propLabel: 'Chồng Ly', accent: 'bg-sky-50 text-sky-950 border-sky-400' },
  { id: 'ice', propLabel: 'Xô Đá', accent: 'bg-cyan-50 text-cyan-950 border-cyan-400' },
  { id: 'plate', propLabel: 'Đĩa Sứ', accent: 'bg-stone-50 text-stone-900 border-stone-400' },
  { id: 'pastry', propLabel: 'Tủ Bánh', accent: 'bg-amber-100 text-amber-950 border-amber-500' },
  { id: 'butter', propLabel: 'Bơ Pháp', accent: 'bg-yellow-100 text-yellow-950 border-yellow-500' },
  { id: 'cream', propLabel: 'Kem Phô Mai', accent: 'bg-orange-100 text-orange-950 border-orange-500' },
];

export function CoffeeShopModal({ bridge, onClose }: CoffeeShopModalProps) {
  const [, setSyncTick] = useState(0);
  useEffect(() => bridge.subscribe(() => setSyncTick((n) => n + 1)), [bridge]);

  const isVisiting = Boolean(bridge.isVisitingWorld?.());
  const visitingInfo = bridge.getVisitingWorld?.();
  const me = bridge.getCurrentUser();
  const cfg = bridge.getCoffeeShopConfig?.() ?? { reward: 3, maxPerDay: 5, enabled: true };
  const prog = me.coffeeShopProgress ?? {
    level: 1,
    xp: 0,
    totalOrders: 0,
    perfectOrders: 0,
    dailyDate: new Date().toDateString(),
    dailyRewardCount: 0,
    dailyStarsEarned: 0,
  };
  const baristaLvl = getBaristaLevelInfo(prog.xp || 0);

  const [screenMode, setScreenMode] = useState<CafeScreenMode>(() =>
    isVisiting ? 'VISITOR_LOUNGE' : 'TITLE_MENU'
  );
  const [shiftSeq, setShiftSeq] = useState(0);
  const [shiftOrdersDone, setShiftOrdersDone] = useState(0);
  const [shiftStarsEarned, setShiftStarsEarned] = useState(0);
  const [shiftXpEarned, setShiftXpEarned] = useState(0);
  const [shiftPerfectCount, setShiftPerfectCount] = useState(0);

  // Active order state
  const [order, setOrder] = useState<CoffeeCustomerOrder>(() => generateCoffeeOrder(1));
  const [stage, setStage] = useState<CoffeeWorkStage>('order');
  const [orderMistakes, setOrderMistakes] = useState(0);
  const [customerMood, setCustomerMood] = useState<'waiting' | 'happy' | 'confused'>('waiting');
  const [feedbackBanner, setFeedbackBanner] = useState<{ tone: 'ok' | 'err' | 'info'; text: string } | null>(null);

  // Stage 1: Tick-to-Select Menu state
  const [tickedMenuIds, setTickedMenuIds] = useState<Record<string, boolean>>({});

  // Stage 2: Manual typed Cashier POS state (user must type both numbers)
  const [enteredTotalText, setEnteredTotalText] = useState('');
  const [enteredChangeText, setEnteredChangeText] = useState('');
  const [activeCashierField, setActiveCashierField] = useState<CashierFocusField>('total');
  const [cashierErrorField, setCashierErrorField] = useState<CashierFocusField | 'both' | null>(null);

  // Stage 3: Barista Brew state
  const [trayIngredients, setTrayIngredients] = useState<CoffeeIngredientId[]>([]);
  const [isBrewingAnim, setIsBrewingAnim] = useState(false);
  const [brewProgressPct, setBrewProgressPct] = useState(0);

  // Stage 4: Delivery & Result state
  const [orderResult, setOrderResult] = useState<CoffeeOrderSubmitResult | null>(null);

  // Visitor Lounge state
  const [visitorMenuFilter, setVisitorMenuFilter] = useState<'all' | 'coffee' | 'tea' | 'pastry'>('all');
  const [visitorDrinkId, setVisitorDrinkId] = useState<string | null>(null);
  const [visitorSipCount, setVisitorSipCount] = useState(0);

  const activeNpcAppearance = useMemo(() => {
    if (order.customerStyleId && COFFEE_NPC_BY_ID[order.customerStyleId]) {
      return COFFEE_NPC_BY_ID[order.customerStyleId];
    }
    return (
      COFFEE_NPC_PROFILES.find((p) => p.name === order.customerName) || COFFEE_NPC_PROFILES[0]
    );
  }, [order.customerStyleId, order.customerName]);

  const companionAppearances = useMemo(() => {
    const ids = order.companionStyleIds || [];
    return ids
      .map((id) => COFFEE_NPC_BY_ID[id])
      .filter((p): p is NonNullable<typeof p> => Boolean(p))
      .slice(0, 2);
  }, [order.companionStyleIds]);

  const visitorBaristaAppearance = COFFEE_NPC_BY_ID.thao_baker || COFFEE_NPC_PROFILES[0];

  const expectedIngredients = useMemo<CoffeeIngredientId[]>(() => {
    const seq: CoffeeIngredientId[] = [];
    order.items.forEach((it) => {
      const menu = COFFEE_MENU_BY_ID[it.menuId];
      if (!menu) return;
      for (let q = 0; q < it.qty; q++) {
        seq.push(...menu.ingredients);
      }
    });
    return seq;
  }, [order]);

  useEffect(() => {
    if (!isBrewingAnim) return;
    setBrewProgressPct(14);
    const interval = window.setInterval(() => {
      setBrewProgressPct((prev) => Math.min(100, prev + 22));
    }, 150);
    const doneTimeout = window.setTimeout(() => {
      window.clearInterval(interval);
      setBrewProgressPct(100);
      setIsBrewingAnim(false);
      setStage('deliver');
      setCustomerMood('waiting');
      setFeedbackBanner({
        tone: 'ok',
        text: `Món đã hoàn tất trên khay gỗ! Hãy chạm vào ${order.customerName} hoặc bấm Giao món.`,
      });
      bridge.playSuccess();
    }, 900);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(doneTimeout);
    };
  }, [isBrewingAnim, order.customerName, bridge]);

  const startFreshOrder = (nextSeq: number) => {
    setOrder(generateCoffeeOrder(nextSeq));
    setStage('order');
    setOrderMistakes(0);
    setCustomerMood('waiting');
    setTickedMenuIds({});
    setEnteredTotalText('');
    setEnteredChangeText('');
    setActiveCashierField('total');
    setCashierErrorField(null);
    setTrayIngredients([]);
    setIsBrewingAnim(false);
    setBrewProgressPct(0);
    setOrderResult(null);
    setFeedbackBanner(null);
  };

  const handleStartProbationShift = () => {
    bridge.playClick();
    setShiftOrdersDone(0);
    setShiftStarsEarned(0);
    setShiftXpEarned(0);
    setShiftPerfectCount(0);
    const nextSeq = shiftSeq + 1;
    setShiftSeq(nextSeq);
    startFreshOrder(nextSeq);
    setScreenMode('PLAYING');
  };

  // --- Stage 1: Tick-to-Select Order ---
  const toggleMenuTick = (menuId: string) => {
    bridge.playClick();
    setCustomerMood('waiting');
    setFeedbackBanner(null);
    setTickedMenuIds((prev) => ({
      ...prev,
      [menuId]: !prev[menuId],
    }));
  };

  const handleConfirmOrderTicket = () => {
    const selectedIds = Object.keys(tickedMenuIds).filter((id) => tickedMenuIds[id]);
    const expectedIds = order.items.map((it) => it.menuId);

    const matches =
      selectedIds.length === expectedIds.length &&
      expectedIds.every((id) => Boolean(tickedMenuIds[id]));

    if (!matches) {
      bridge.playError();
      setOrderMistakes((m) => m + 1);
      setCustomerMood('confused');
      setFeedbackBanner({
        tone: 'err',
        text: 'Món bạn tick chưa khớp với bong bóng hội thoại của khách! Hãy nhìn kỹ rồi tick lại nhé.',
      });
      return;
    }

    bridge.playSuccess();
    setCustomerMood('waiting');
    setEnteredTotalText('');
    setEnteredChangeText('');
    setActiveCashierField('total');
    setCashierErrorField(null);
    setStage('cashier');
    setFeedbackBanner({
      tone: 'ok',
      text: 'Đã chốt phiếu order! Bây giờ hãy tự tính và gõ Tổng tiền + Tiền thối lại nhé.',
    });
  };

  // --- Stage 2: Manual Typed Cashier Validation ---
  const handleKeypadDigit = (digit: string) => {
    bridge.playClick();
    setCashierErrorField(null);
    setCustomerMood('waiting');
    const updater = (prev: string) => {
      if (prev.length >= 4) return prev;
      return prev === '0' ? digit : `${prev}${digit}`;
    };
    if (activeCashierField === 'total') {
      setEnteredTotalText(updater);
    } else {
      setEnteredChangeText(updater);
    }
  };

  const handleKeypadBackspace = () => {
    bridge.playClick();
    setCashierErrorField(null);
    if (activeCashierField === 'total') {
      setEnteredTotalText((prev) => prev.slice(0, -1));
    } else {
      setEnteredChangeText((prev) => prev.slice(0, -1));
    }
  };

  const handleKeypadClear = () => {
    bridge.playClick();
    setCashierErrorField(null);
    if (activeCashierField === 'total') {
      setEnteredTotalText('');
    } else {
      setEnteredChangeText('');
    }
  };

  const handleConfirmCashier = () => {
    const cleanTotal = enteredTotalText.trim();
    const cleanChange = enteredChangeText.trim();

    if (cleanTotal === '' || cleanChange === '') {
      bridge.playError();
      setCustomerMood('confused');
      setCashierErrorField(cleanTotal === '' && cleanChange === '' ? 'both' : cleanTotal === '' ? 'total' : 'change');
      setFeedbackBanner({
        tone: 'err',
        text: 'Bạn chưa gõ đủ số! Hãy tự nhập cả Tổng hóa đơn và Tiền thối lại trước khi xác nhận.',
      });
      return;
    }

    const parsedTotal = Number(cleanTotal);
    const parsedChange = Number(cleanChange);

    if (!Number.isInteger(parsedTotal) || parsedTotal !== order.totalPrice) {
      bridge.playError();
      setOrderMistakes((m) => m + 1);
      setCustomerMood('confused');
      setCashierErrorField('total');
      setActiveCashierField('total');
      setFeedbackBanner({
        tone: 'err',
        text: 'Tổng tiền chưa đúng rồi! Hãy cộng lại giá các món trong hóa đơn và gõ lại nhé.',
      });
      return;
    }

    if (!Number.isInteger(parsedChange) || parsedChange !== order.changeDue) {
      bridge.playError();
      setOrderMistakes((m) => m + 1);
      setCustomerMood('confused');
      setCashierErrorField('change');
      setActiveCashierField('change');
      setFeedbackBanner({
        tone: 'err',
        text: 'Tiền thối lại bị sai! Lấy Tiền khách đưa trừ cho Tổng hóa đơn rồi gõ lại nhé.',
      });
      return;
    }

    bridge.playCoin();
    setCustomerMood('waiting');
    setCashierErrorField(null);
    setTrayIngredients([]);
    setStage('brew');
    setFeedbackBanner({
      tone: 'ok',
      text: 'Tính tiền chính xác! Chạm nguyên liệu trên quầy hoặc bảng công thức để pha chế nhé.',
    });
  };

  // --- Stage 3: Counter Ingredient Prep ---
  const handlePickIngredient = (ingId: CoffeeIngredientId) => {
    if (screenMode !== 'PLAYING' || stage !== 'brew' || isBrewingAnim) return;
    if (trayIngredients.length >= expectedIngredients.length) {
      bridge.playError();
      return;
    }
    const nextIdx = trayIngredients.length;
    const expected = expectedIngredients[nextIdx];
    if (ingId !== expected) {
      bridge.playError();
      setOrderMistakes((m) => m + 1);
      setCustomerMood('confused');
      setFeedbackBanner({
        tone: 'err',
        text: `Bước tiếp theo cần "${COFFEE_INGREDIENTS[expected].label}", chưa phải "${COFFEE_INGREDIENTS[ingId].label}"!`,
      });
      return;
    }
    bridge.playClick();
    setCustomerMood('waiting');
    setTrayIngredients((prev) => [...prev, ingId]);
    setFeedbackBanner(null);
  };

  const handleStartBrewing = () => {
    if (trayIngredients.length !== expectedIngredients.length || isBrewingAnim) return;
    bridge.playClick();
    setFeedbackBanner({ tone: 'info', text: 'Đang pha chế và bày món lên khay phục vụ...' });
    setIsBrewingAnim(true);
  };

  // --- Stage 4: Deliver Across the Counter ---
  const handleDeliverOrder = () => {
    if (screenMode !== 'PLAYING' || stage !== 'deliver' || orderResult) return;

    const summaryText = order.items
      .map((it) => `${it.qty}x ${COFFEE_MENU_BY_ID[it.menuId]?.nameVi || it.menuId}`)
      .join(', ');

    const res = bridge.submitCoffeeOrderResult?.({
      orderId: order.orderId,
      customerName: order.customerName,
      tableId: order.tableId,
      itemCount: order.items.reduce((s, x) => s + x.qty, 0),
      mistakes: orderMistakes,
      summaryText,
    });

    if (res) {
      bridge.playSuccess();
      setCustomerMood('happy');
      setOrderResult(res);
      setShiftOrdersDone((n) => n + 1);
      setShiftStarsEarned((s) => s + res.awarded);
      setShiftXpEarned((x) => x + (10 + (orderMistakes === 0 ? 5 : 0)));
      if (orderMistakes === 0) setShiftPerfectCount((p) => p + 1);
      setFeedbackBanner({ tone: 'ok', text: res.msg });
    }
  };

  const activeMenuPreview = COFFEE_MENU.filter((m) =>
    visitorMenuFilter === 'all' ? true : m.category === visitorMenuFilter
  );
  const selectedDrinkObj = visitorDrinkId ? COFFEE_MENU_BY_ID[visitorDrinkId] : null;
  const dailyUsed = prog.dailyRewardCount || 0;
  const dailyMax = cfg.maxPerDay || 5;
  const xpIntoLevel = Math.max(0, (prog.xp || 0) - baristaLvl.minXp);
  const xpSpan = baristaLvl.nextXp ? Math.max(1, baristaLvl.nextXp - baristaLvl.minXp) : 100;
  const xpPct = baristaLvl.nextXp ? Math.min(100, Math.round((xpIntoLevel / xpSpan) * 100)) : 100;

  const isBrewStage = screenMode === 'PLAYING' && stage === 'brew' && !isBrewingAnim;
  const canDeliverNow = screenMode === 'PLAYING' && stage === 'deliver' && !orderResult;

  return (
    <div className="fixed inset-0 z-[265] flex items-center justify-center bg-black/75 p-1.5 sm:p-3">
      <div className="w-full max-w-6xl h-[95vh] sm:max-h-[93vh] sm:h-auto flex flex-col rounded-2xl border-[3px] border-[#451A03] bg-[#FFFBEB] text-[#451A03] shadow-2xl overflow-hidden">
        {/* Compact 1-Row Header */}
        <header className="flex items-center justify-between gap-2 px-3 py-1.5 sm:px-4 sm:py-2 bg-gradient-to-r from-[#6B3314] via-[#854018] to-[#A1511D] text-amber-50 border-b-[3px] border-[#451A03] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Coffee className="w-4 h-4 sm:w-5 sm:h-5 text-amber-200 shrink-0" />
            <h2 className="text-xs sm:text-base font-extrabold truncate">
              {isVisiting && visitingInfo
                ? `Cozy Brew Café · Phố ${visitingInfo.visitFamilyName}`
                : 'Cozy Brew · Quầy Barista'}
            </h2>
          </div>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {!isVisiting && (
              <div className="hidden sm:flex items-center gap-1.5 text-xs font-bold text-amber-100 tabular-nums">
                <span>
                  {baristaLvl.badge} Lv.{baristaLvl.level}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Hôm nay {dailyUsed}/{dailyMax} đơn
                </span>
                <span aria-hidden="true">·</span>
                <span>+{prog.dailyStarsEarned || 0}⭐</span>
              </div>
            )}
            {screenMode === 'PLAYING' && (
              <button
                type="button"
                onClick={() => {
                  bridge.playClick();
                  setScreenMode('ROUND_SUMMARY');
                }}
                className="px-2.5 py-1 rounded-lg border-2 border-[#451A03] bg-amber-100 hover:bg-white text-[11px] font-extrabold text-[#451A03] cursor-pointer"
              >
                Kết thúc ca
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                bridge.playClick();
                onClose();
              }}
              aria-label="Đóng Cozy Brew Coffee Shop"
              className="p-1.5 rounded-lg bg-amber-50 text-[#451A03] hover:bg-white cursor-pointer border-2 border-[#451A03] min-h-[34px] min-w-[34px] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Body Content */}
        <div className="flex-1 min-h-0 overflow-y-auto sm:overflow-hidden p-2 sm:p-3 bg-gradient-to-b from-[#FEF3C7]/45 to-[#FDE68A]/35 flex flex-col">
          {/* TITLE MENU */}
          {screenMode === 'TITLE_MENU' && (
            <div className="max-w-2xl mx-auto my-auto w-full rounded-2xl border-[3px] border-[#78350F] bg-white shadow-xl overflow-hidden">
              <div className="bg-gradient-to-r from-[#D1FAE5] via-[#ECFDF5] to-[#FEF3C7] p-4 sm:p-5 border-b-2 border-[#D6D3D1] flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800">
                    Thử việc Barista · {me.name} ({me.role})
                  </div>
                  <h3 className="text-lg sm:text-2xl font-extrabold text-[#451A03] mt-0.5">
                    Chào mừng đến Quầy Cozy Brew! ☕
                  </h3>
                  <p className="text-xs sm:text-sm text-stone-700 mt-1">
                    Đứng sau quầy gỗ nhìn ra phố: xem bong bóng gọi món của khách, tick chọn đúng món, tự tính tiền &amp; gõ số thu ngân, pha chế trên kệ và trao tận tay khách hàng.
                  </p>
                </div>
                <div className="shrink-0 text-center bg-amber-50 border-2 border-amber-300 rounded-xl px-3 py-2 tabular-nums">
                  <div className="text-2xl">{baristaLvl.badge}</div>
                  <div className="text-xs font-extrabold text-amber-900">Lv.{baristaLvl.level}</div>
                  <div className="text-[10px] font-bold text-amber-700">{baristaLvl.title}</div>
                </div>
              </div>

              <div className="p-4 sm:p-5 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="rounded-xl border-2 border-emerald-200 bg-emerald-50/70 p-2.5">
                    <div className="text-base">☑️ 1. Tick Order</div>
                    <div className="text-[11px] text-emerald-900 mt-0.5">Xem bong bóng thoại &amp; tick chọn món</div>
                  </div>
                  <div className="rounded-xl border-2 border-amber-200 bg-amber-50/70 p-2.5">
                    <div className="text-base">🔢 2. Thu Ngân</div>
                    <div className="text-[11px] text-amber-900 mt-0.5">Tự gõ Tổng tiền &amp; Tiền thối lại</div>
                  </div>
                  <div className="rounded-xl border-2 border-orange-200 bg-orange-50/70 p-2.5">
                    <div className="text-base">🧋 3. Pha Chế</div>
                    <div className="text-[11px] text-orange-900 mt-0.5">Chạm nguyên liệu trên quầy gỗ</div>
                  </div>
                  <div className="rounded-xl border-2 border-sky-200 bg-sky-50/70 p-2.5">
                    <div className="text-base">🤝 4. Giao Món</div>
                    <div className="text-[11px] text-sky-900 mt-0.5">Trao khay trực tiếp cho khách</div>
                  </div>
                </div>

                <div className="rounded-xl border-2 border-stone-200 bg-stone-50 p-3 space-y-1.5 tabular-nums">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-stone-700">
                    <span>
                      Kinh nghiệm: <strong className="text-[#451A03]">{prog.xp || 0} XP</strong> · Đã phục vụ{' '}
                      <strong className="text-[#451A03]">{prog.totalOrders || 0}</strong> đơn
                    </span>
                    <span>
                      Hôm nay:{' '}
                      <strong className="text-amber-700">
                        {dailyUsed}/{dailyMax} đơn
                      </strong>{' '}
                      ({cfg.enabled ? `+${cfg.reward}⭐/đơn · +1⭐ khi không sai` : 'Thưởng sao đang tắt'})
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-stone-200 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-amber-500 transition-all duration-300"
                      style={{ width: `${xpPct}%` }}
                    />
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      bridge.playClick();
                      onClose();
                    }}
                    className="px-4 py-2 min-h-[44px] rounded-xl border-2 border-stone-300 bg-white hover:bg-stone-100 text-sm font-bold text-stone-700 cursor-pointer"
                  >
                    Rời quán
                  </button>
                  <button
                    type="button"
                    onClick={handleStartProbationShift}
                    className="px-5 py-2 min-h-[44px] rounded-xl border-2 border-[#451A03] bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-extrabold shadow-md cursor-pointer flex items-center gap-2"
                  >
                    <Coffee className="w-4 h-4" />
                    Vào quầy bắt đầu ca
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ROUND SUMMARY */}
          {screenMode === 'ROUND_SUMMARY' && (
            <div className="max-w-lg mx-auto my-auto w-full rounded-2xl border-[3px] border-[#78350F] bg-white p-5 shadow-xl text-center space-y-4">
              <div className="text-4xl">🏆</div>
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                  Tổng kết ca thử việc
                </div>
                <h3 className="text-xl sm:text-2xl font-extrabold text-[#451A03] mt-1">
                  Làm tốt lắm, Barista {me.name}!
                </h3>
              </div>

              <div className="grid grid-cols-3 gap-2.5 tabular-nums">
                <div className="rounded-xl border-2 border-amber-200 bg-amber-50 p-3">
                  <div className="text-xs font-bold text-amber-800">Đơn hoàn thành</div>
                  <div className="text-2xl font-extrabold text-amber-950 mt-0.5">{shiftOrdersDone}</div>
                </div>
                <div className="rounded-xl border-2 border-yellow-300 bg-yellow-50 p-3">
                  <div className="text-xs font-bold text-yellow-800">Sao kiếm được</div>
                  <div className="text-2xl font-extrabold text-yellow-950 mt-0.5">+{shiftStarsEarned}⭐</div>
                </div>
                <div className="rounded-xl border-2 border-emerald-200 bg-emerald-50 p-3">
                  <div className="text-xs font-bold text-emerald-800">Kinh nghiệm</div>
                  <div className="text-2xl font-extrabold text-emerald-950 mt-0.5">+{shiftXpEarned} XP</div>
                </div>
              </div>

              <p className="text-xs font-semibold text-stone-600 tabular-nums">
                Đơn chuẩn 100%: {shiftPerfectCount}/{shiftOrdersDone} · Cấp: {baristaLvl.badge} {baristaLvl.title} (Lv.{baristaLvl.level})
              </p>

              <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    bridge.playClick();
                    onClose();
                  }}
                  className="px-4 py-2 min-h-[44px] rounded-xl border-2 border-stone-300 bg-stone-100 hover:bg-stone-200 text-sm font-bold text-stone-800 cursor-pointer"
                >
                  Ra ngoài khu phố
                </button>
                <button
                  type="button"
                  onClick={handleStartProbationShift}
                  className="px-5 py-2 min-h-[44px] rounded-xl border-2 border-[#451A03] bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-extrabold cursor-pointer"
                >
                  Làm tiếp ca mới
                </button>
              </div>
            </div>
          )}

          {/* MAIN 2D FIRST-PERSON BARISTA COUNTER + STATION DOCK */}
          {(screenMode === 'PLAYING' || screenMode === 'VISITOR_LOUNGE') && (
            <div className="flex-1 min-h-0 grid grid-cols-1 sm:grid-cols-[1.28fr_1fr] gap-2.5 sm:gap-3">
              {/* LEFT: 2D FIRST-PERSON CAFÉ COUNTER SCENE */}
              <div className="relative rounded-2xl border-[3px] border-[#5C280B] bg-[#FDE68A] shadow-lg overflow-hidden flex flex-col min-h-[250px] sm:min-h-0">
                {/* 1. Wood Pergola Beam & Fairy Lights */}
                <div className="relative h-7 sm:h-8 bg-gradient-to-b from-[#6B3314] to-[#52230A] border-b-[3px] border-[#3B1806] flex items-center justify-between px-3 shrink-0 z-20">
                  <div className="flex items-center gap-1.5 text-[10px] sm:text-xs font-extrabold text-amber-200 tabular-nums">
                    <span>🪵 Quầy Bar Cozy Brew</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {screenMode === 'VISITOR_LOUNGE'
                        ? `Khách ghé thăm (${visitorSipCount} ly)`
                        : `Ca này: ${shiftOrdersDone} đơn · +${shiftStarsEarned}⭐`}
                    </span>
                  </div>
                  {/* Hanging Fairy Bulbs */}
                  <div className="flex items-center gap-2.5 pointer-events-none" aria-hidden="true">
                    {[0, 1, 2, 3, 4].map((idx) => (
                      <span
                        key={idx}
                        className="w-2 h-2.5 rounded-full bg-amber-300 border border-amber-600 shadow-[0_0_8px_rgba(252,211,77,0.95)]"
                      />
                    ))}
                  </div>
                </div>

                {/* 2. Open Café Window View + NPC Customers + Speech Bubble */}
                <div className="relative flex-1 min-h-[125px] bg-gradient-to-b from-sky-200 via-amber-100 to-emerald-100 overflow-hidden flex flex-col justify-end">
                  {/* Sunny Street / Patio Scenery */}
                  <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
                    {/* Distant sunlit buildings & park trees */}
                    <div className="absolute left-0 top-0 w-24 h-24 rounded-full bg-yellow-200/50 blur-xl" />
                    <div className="absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-stone-300/65 to-transparent" />
                    {/* Hanging Outdoor Patio Lanterns */}
                    <div className="hidden sm:flex absolute right-6 top-3 gap-6 opacity-80">
                      <div className="flex flex-col items-center">
                        <div className="w-0.5 h-3 bg-stone-700" />
                        <div className="w-3.5 h-4 rounded-full bg-amber-300 border border-amber-700 shadow-[0_0_10px_#FCD34D]" />
                      </div>
                      <div className="flex flex-col items-center">
                        <div className="w-0.5 h-5 bg-stone-700" />
                        <div className="w-3.5 h-4 rounded-full bg-amber-300 border border-amber-700 shadow-[0_0_10px_#FCD34D]" />
                      </div>
                    </div>
                    {/* Cozy Patio Umbrellas */}
                    <div className="hidden sm:block absolute left-5 bottom-4 w-10 h-10 rounded-full bg-emerald-500/45 border border-emerald-700/30" />
                    <div className="hidden sm:block absolute right-10 bottom-5 w-8 h-8 rounded-full bg-orange-400/35 border border-orange-700/25" />
                  </div>

                  {/* Hanging Chalkboard Top-Left */}
                  <div className="absolute left-2 top-2 z-10 rounded-lg border-2 border-[#78350F] bg-[#1E293B] px-2 py-1 text-amber-100 shadow-md">
                    <div className="text-[9px] font-extrabold text-amber-300 uppercase tracking-wide">
                      Đặc biệt
                    </div>
                    <div className="text-[10px] font-bold tabular-nums">
                      {screenMode === 'VISITOR_LOUNGE'
                        ? 'Miễn phí khách thăm'
                        : `Thử việc · +${cfg.reward}⭐/đơn`}
                    </div>
                  </div>

                  {/* Waiting Queue Companion NPCs (background depth) */}
                  {screenMode === 'PLAYING' && companionAppearances.length > 0 && (
                    <div className="hidden sm:flex items-end gap-1 absolute left-6 bottom-2 z-10 opacity-80 pointer-events-none">
                      {companionAppearances.map((comp) => (
                        <div key={comp.styleId} className="w-12 h-14 overflow-hidden">
                          <NpcCounterAvatar appearance={comp} mood="waiting" className="w-12 h-14" />
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Active NPC + Speech Bubble in Service Window */}
                  <div className="relative z-20 flex items-end justify-end sm:justify-center gap-2 px-2.5 sm:px-4 pt-6 pb-0.5">
                    {/* Comic Speech Bubble (Bong bóng hội thoại) */}
                    {screenMode === 'PLAYING' ? (
                      <div className="relative max-w-[235px] sm:max-w-[290px] mb-3 rounded-2xl border-[2.5px] border-[#451A03] bg-white px-2.5 py-2 shadow-lg">
                        {/* Speech Tail */}
                        <div
                          className="absolute -right-2 bottom-4 w-3.5 h-3.5 bg-white border-r-[2.5px] border-t-[2.5px] border-[#451A03] rotate-45"
                          aria-hidden="true"
                        />
                        <div className="flex items-center justify-between gap-2 text-[10px] font-extrabold text-[#78350F]">
                          <span>
                            {activeNpcAppearance.name} · {activeNpcAppearance.roleLabel}
                          </span>
                        </div>
                        {orderResult ? (
                          <p className="text-xs font-extrabold text-emerald-700 mt-0.5">
                            &ldquo;Món ngon tuyệt! Cảm ơn Barista nhiều nhé! 👍&rdquo;
                          </p>
                        ) : (
                          <>
                            <p className="text-[11px] font-semibold text-stone-700 leading-tight mt-0.5">
                              {order.moodLine}
                            </p>
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {order.items.map((it) => {
                                const menu = COFFEE_MENU_BY_ID[it.menuId];
                                if (!menu) return null;
                                return (
                                  <div
                                    key={it.menuId}
                                    className="flex items-center gap-1 rounded-lg border border-amber-400 bg-amber-50 px-1.5 py-0.5 text-[11px] font-extrabold text-[#451A03]"
                                  >
                                    <span className="text-sm leading-none">{menu.icon}</span>
                                    <span>{menu.nameVi}</span>
                                  </div>
                                );
                              })}
                            </div>
                          </>
                        )}
                      </div>
                    ) : (
                      <div className="relative max-w-[245px] mb-3 rounded-2xl border-[2.5px] border-[#451A03] bg-white px-3 py-2 shadow-lg">
                        <div
                          className="absolute -right-2 bottom-4 w-3.5 h-3.5 bg-white border-r-[2.5px] border-t-[2.5px] border-[#451A03] rotate-45"
                          aria-hidden="true"
                        />
                        <div className="text-[10px] font-extrabold text-emerald-800">
                          Barista {visitorBaristaAppearance.name}
                        </div>
                        <p className="text-[11px] font-semibold text-stone-700 mt-0.5">
                          Chào {me.name}! Cozy Brew mời bạn chọn món dùng miễn phí (0⭐) ngay bên phải nhé!
                        </p>
                      </div>
                    )}

                    {/* Foreground Active Customer Character */}
                    {screenMode === 'PLAYING' ? (
                      <button
                        type="button"
                        onClick={() => {
                          if (canDeliverNow) handleDeliverOrder();
                        }}
                        disabled={!canDeliverNow}
                        className={`relative shrink-0 transition-transform ${
                          canDeliverNow
                            ? 'cursor-pointer hover:scale-105 ring-4 ring-emerald-400 rounded-t-2xl bg-emerald-100/40'
                            : 'cursor-default'
                        }`}
                        title={
                          canDeliverNow
                            ? `Chạm để giao món cho ${activeNpcAppearance.name}`
                            : activeNpcAppearance.name
                        }
                      >
                        <NpcCounterAvatar
                          appearance={activeNpcAppearance}
                          mood={customerMood}
                          className="w-20 h-22 sm:w-24 sm:h-26 drop-shadow-md"
                        />
                        {canDeliverNow && (
                          <span className="absolute -top-2 left-1/2 -translate-x-1/2 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-extrabold shadow whitespace-nowrap">
                            Chạm giao món!
                          </span>
                        )}
                      </button>
                    ) : (
                      <div className="shrink-0">
                        <NpcCounterAvatar
                          appearance={visitorBaristaAppearance}
                          mood={selectedDrinkObj ? 'happy' : 'waiting'}
                          className="w-20 h-22 sm:w-24 sm:h-26 drop-shadow-md"
                        />
                      </div>
                    )}
                  </div>

                  {/* Leafy Planter Garland Ledge */}
                  <div
                    className="relative z-20 h-2.5 bg-gradient-to-r from-emerald-700 via-emerald-600 to-emerald-700 border-y-2 border-[#3B1806] shrink-0"
                    aria-hidden="true"
                  />
                </div>

                {/* 3. Interactive Wooden Counter Shelves (Machines, Jars, Syrups, Cups, Pastry Case) */}
                <div className="bg-gradient-to-b from-[#9A5322] to-[#78350F] border-b-[3px] border-[#451A03] px-2 py-1.5 space-y-1.5 shrink-0">
                  {/* Upper Shelf: Machine & Drink Syrups */}
                  <div className="grid grid-cols-7 gap-1">
                    {UPPER_SHELF_INGREDIENTS.map((prop) => {
                      const ing = COFFEE_INGREDIENTS[prop.id];
                      return (
                        <button
                          key={prop.id}
                          type="button"
                          disabled={!isBrewStage}
                          onClick={() => handlePickIngredient(prop.id)}
                          className={`rounded-lg border-2 py-1 px-0.5 text-center transition-transform ${
                            prop.accent
                          } ${
                            isBrewStage
                              ? 'cursor-pointer hover:-translate-y-0.5 active:scale-95 shadow-sm'
                              : 'cursor-default opacity-95'
                          }`}
                          title={ing.label}
                        >
                          <div className="text-sm sm:text-base leading-none">{ing.icon}</div>
                          <div className="text-[9px] font-extrabold truncate mt-0.5 leading-tight">
                            {ing.shortLabel}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Lower Shelf: Cups, Ice, Plates & Pastry Case */}
                  <div className="grid grid-cols-6 gap-1">
                    {LOWER_SHELF_INGREDIENTS.map((prop) => {
                      const ing = COFFEE_INGREDIENTS[prop.id];
                      return (
                        <button
                          key={prop.id}
                          type="button"
                          disabled={!isBrewStage}
                          onClick={() => handlePickIngredient(prop.id)}
                          className={`rounded-lg border-2 py-1 px-0.5 text-center transition-transform ${
                            prop.accent
                          } ${
                            isBrewStage
                              ? 'cursor-pointer hover:-translate-y-0.5 active:scale-95 shadow-sm'
                              : 'cursor-default opacity-95'
                          }`}
                          title={ing.label}
                        >
                          <div className="text-sm sm:text-base leading-none">{ing.icon}</div>
                          <div className="text-[9px] font-extrabold truncate mt-0.5 leading-tight">
                            {ing.shortLabel}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 4. Foreground Barista Prep Countertop & Live Glass/Plate */}
                <div className="bg-gradient-to-b from-[#E5A961] to-[#C27832] px-3 py-1.5 flex items-center justify-between gap-2 shrink-0">
                  <div className="text-[10px] font-extrabold text-[#451A03] hidden sm:block">
                    {isBrewStage
                      ? 'Chạm kệ trên để pha'
                      : canDeliverNow
                        ? 'Khay món sẵn sàng!'
                        : 'Bàn pha chế chính'}
                  </div>

                  <CounterPrepItemVisual
                    trayIngredients={trayIngredients}
                    orderItems={order.items}
                    isBrewing={isBrewingAnim}
                    isReady={stage === 'deliver'}
                    visitorDrink={screenMode === 'VISITOR_LOUNGE' ? selectedDrinkObj : null}
                  />

                  <div className="text-[10px] font-extrabold text-[#451A03] tabular-nums hidden sm:block">
                    {screenMode === 'PLAYING'
                      ? `${trayIngredients.length}/${expectedIngredients.length} bước`
                      : selectedDrinkObj
                        ? selectedDrinkObj.icon
                        : '☕'}
                  </div>
                </div>
              </div>

              {/* RIGHT: INTERACTIVE STATION DOCK (ORDER TICK / MANUAL CASHIER / BREW / DELIVER) */}
              <div className="rounded-2xl border-[3px] border-[#78350F] bg-white p-2.5 sm:p-3 shadow-lg flex flex-col min-h-0 overflow-y-auto">
                {screenMode === 'VISITOR_LOUNGE' ? (
                  <div className="space-y-2.5 flex-1 flex flex-col">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-sm sm:text-base font-extrabold text-[#451A03]">
                        Thực đơn khách ghé thăm · 0⭐
                      </h3>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {[
                        { id: 'all', label: 'Tất cả' },
                        { id: 'coffee', label: 'Cà phê' },
                        { id: 'tea', label: 'Trà xanh' },
                        { id: 'pastry', label: 'Bánh ngọt' },
                      ].map((tab) => (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => {
                            bridge.playClick();
                            setVisitorMenuFilter(tab.id as typeof visitorMenuFilter);
                          }}
                          className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border-2 cursor-pointer ${
                            visitorMenuFilter === tab.id
                              ? 'bg-[#78350F] border-[#451A03] text-amber-50'
                              : 'bg-stone-100 border-stone-300 text-stone-700 hover:bg-stone-200'
                          }`}
                        >
                          {tab.label}
                        </button>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 flex-1 overflow-y-auto pr-0.5">
                      {activeMenuPreview.map((item) => {
                        const isSelected = visitorDrinkId === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              bridge.playSuccess();
                              setVisitorDrinkId(item.id);
                              setVisitorSipCount((c) => c + 1);
                              setFeedbackBanner({
                                tone: 'ok',
                                text: `Barista đã đặt ${item.icon} ${item.nameVi} lên quầy cho bạn (+0⭐).`,
                              });
                            }}
                            className={`p-2 rounded-xl border-2 text-left transition-all cursor-pointer flex items-center gap-2 ${
                              isSelected
                                ? 'bg-amber-50 border-[#78350F] shadow-sm'
                                : 'bg-stone-50 border-stone-200 hover:border-amber-300'
                            }`}
                          >
                            <span className="text-xl shrink-0">{item.icon}</span>
                            <div className="min-w-0 flex-1">
                              <div className="text-xs font-extrabold text-[#451A03] truncate">
                                {item.nameVi}
                              </div>
                              <div className="text-[10px] text-stone-500 truncate">{item.tagline}</div>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {feedbackBanner && (
                      <div className="rounded-xl border-2 border-emerald-400 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-950">
                        {feedbackBanner.text}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col min-h-0 space-y-2">
                    {/* Compact 4-Step Indicator */}
                    <div className="flex items-center justify-between gap-1 pb-1 border-b border-stone-200 shrink-0">
                      <div className="flex items-center gap-1 flex-wrap">
                        {STAGE_META.map((st, idx) => {
                          const activeIdx = STAGE_META.findIndex((x) => x.id === stage);
                          const isDone = orderResult ? true : idx < activeIdx;
                          const isCurrent = !orderResult && st.id === stage;
                          return (
                            <span
                              key={st.id}
                              className={`px-2 py-0.5 rounded-md text-[11px] font-extrabold border ${
                                isDone
                                  ? 'bg-emerald-600 border-emerald-800 text-white'
                                  : isCurrent
                                    ? 'bg-amber-300 border-[#451A03] text-[#451A03]'
                                    : 'bg-stone-100 border-stone-300 text-stone-500'
                              }`}
                            >
                              {isDone ? '✓ ' : `${st.num}. `}
                              {st.label}
                            </span>
                          );
                        })}
                      </div>
                      <span className="text-[11px] font-bold text-stone-500 tabular-nums shrink-0">
                        Lỗi: {orderMistakes}
                      </span>
                    </div>

                    {/* Feedback Banner */}
                    {feedbackBanner && (
                      <div
                        className={`rounded-xl border-2 px-2.5 py-1.5 text-xs font-bold flex items-start gap-1.5 shrink-0 ${
                          feedbackBanner.tone === 'ok'
                            ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                            : feedbackBanner.tone === 'err'
                              ? 'bg-rose-50 border-rose-500 text-rose-900'
                              : 'bg-amber-50 border-amber-400 text-amber-950'
                        }`}
                      >
                        {feedbackBanner.tone === 'err' && (
                          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                        )}
                        <span>{feedbackBanner.text}</span>
                      </div>
                    )}

                    {/* ORDER COMPLETED CARD */}
                    {orderResult ? (
                      <div className="flex-1 flex flex-col justify-center text-center space-y-3 py-2">
                        <div>
                          <div className="text-3xl">{orderMistakes === 0 ? '🌟' : '☕'}</div>
                          <h3 className="text-base sm:text-lg font-extrabold text-[#451A03] mt-1">
                            Đã phục vụ {order.customerName}!
                          </h3>
                          <p className="text-xs font-semibold text-stone-600">{orderResult.msg}</p>
                        </div>

                        <div className="grid grid-cols-3 gap-2 tabular-nums">
                          <div className="rounded-xl border-2 border-amber-200 bg-amber-50 p-2">
                            <div className="text-[10px] font-bold text-amber-800">Sao nhận</div>
                            <div className="text-base font-extrabold text-amber-950">+{orderResult.awarded}⭐</div>
                          </div>
                          <div className="rounded-xl border-2 border-emerald-200 bg-emerald-50 p-2">
                            <div className="text-[10px] font-bold text-emerald-800">XP Barista</div>
                            <div className="text-base font-extrabold text-emerald-950">{orderResult.newXp} XP</div>
                          </div>
                          <div className="rounded-xl border-2 border-stone-200 bg-stone-50 p-2">
                            <div className="text-[10px] font-bold text-stone-600">Hôm nay</div>
                            <div className="text-base font-extrabold text-stone-900">
                              {orderResult.dailyRewardCount}/{orderResult.dailyMaxPerDay}
                            </div>
                          </div>
                        </div>

                        <div className="flex flex-wrap justify-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              bridge.playClick();
                              setScreenMode('ROUND_SUMMARY');
                            }}
                            className="px-3.5 py-2 min-h-[44px] rounded-xl border-2 border-stone-300 bg-stone-100 hover:bg-stone-200 text-xs font-bold text-stone-800 cursor-pointer"
                          >
                            Tổng kết ca
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              bridge.playClick();
                              const nextSeq = shiftSeq + 1;
                              setShiftSeq(nextSeq);
                              startFreshOrder(nextSeq);
                            }}
                            className="px-4 py-2 min-h-[44px] rounded-xl border-2 border-[#451A03] bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-extrabold cursor-pointer flex items-center gap-1.5"
                          >
                            <Sparkles className="w-4 h-4" />
                            Đón khách tiếp theo
                          </button>
                        </div>
                      </div>
                    ) : stage === 'order' ? (
                      /* STAGE 1: TICK-TO-SELECT ORDER */
                      <div className="flex-1 flex flex-col min-h-0 space-y-2">
                        <div className="flex items-center justify-between shrink-0">
                          <h4 className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                            Bước 1 · Tick chọn món khách gọi
                          </h4>
                          <button
                            type="button"
                            onClick={() => {
                              bridge.playClick();
                              setTickedMenuIds({});
                            }}
                            className="text-xs font-bold text-stone-500 hover:text-stone-800 cursor-pointer flex items-center gap-1"
                          >
                            <RotateCcw className="w-3 h-3" /> Bỏ tick
                          </button>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-1.5 flex-1 overflow-y-auto pr-0.5">
                          {COFFEE_MENU.map((item) => {
                            const isChecked = Boolean(tickedMenuIds[item.id]);
                            return (
                              <button
                                key={item.id}
                                type="button"
                                role="checkbox"
                                aria-checked={isChecked}
                                onClick={() => toggleMenuTick(item.id)}
                                className={`p-2 rounded-xl border-2 flex items-center justify-between gap-2 text-left transition-colors cursor-pointer ${
                                  isChecked
                                    ? 'bg-emerald-50 border-emerald-600 shadow-xs'
                                    : 'bg-stone-50 border-stone-200 hover:border-amber-300'
                                }`}
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <span
                                    className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 ${
                                      isChecked
                                        ? 'bg-emerald-600 border-emerald-800 text-white'
                                        : 'bg-white border-stone-400'
                                    }`}
                                  >
                                    {isChecked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                                  </span>
                                  <span className="text-lg shrink-0">{item.icon}</span>
                                  <span className="text-xs font-extrabold text-[#451A03] truncate">
                                    {item.nameVi}
                                  </span>
                                </div>
                                <span className="text-[11px] font-bold text-amber-700 tabular-nums shrink-0">
                                  {item.price} xu
                                </span>
                              </button>
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          onClick={handleConfirmOrderTicket}
                          className="w-full min-h-[44px] py-2 rounded-xl border-2 border-[#451A03] bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-extrabold cursor-pointer flex items-center justify-center gap-2 shrink-0"
                        >
                          <Check className="w-4 h-4" />
                          Xác nhận món đã tick → Thu ngân
                        </button>
                      </div>
                    ) : stage === 'cashier' ? (
                      /* STAGE 2: MANUAL NUMERIC INPUT CASHIER POS */
                      <div className="flex-1 flex flex-col min-h-0 space-y-2">
                        <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-800 shrink-0">
                          Bước 2 · Tự tính &amp; gõ số Thu Ngân
                        </h4>

                        {/* Itemized Bill & Cash Handed */}
                        <div className="rounded-xl border-2 border-stone-300 bg-stone-50 p-2.5 space-y-1 text-xs tabular-nums shrink-0">
                          {order.items.map((it) => {
                            const m = COFFEE_MENU_BY_ID[it.menuId];
                            if (!m) return null;
                            return (
                              <div key={it.menuId} className="flex justify-between font-bold text-stone-700">
                                <span>
                                  {it.qty}x {m.icon} {m.nameVi}
                                </span>
                                <span>{m.price * it.qty} xu</span>
                              </div>
                            );
                          })}
                          <div className="border-t border-stone-300 pt-1 flex justify-between font-extrabold text-emerald-800">
                            <span>Khách đưa tiền</span>
                            <span>{order.cashGiven} xu</span>
                          </div>
                        </div>

                        {/* Manual Numeric Inputs (No hints, no auto shortcuts) */}
                        <div className="grid grid-cols-2 gap-2 shrink-0">
                          <label className="block">
                            <span className="text-[11px] font-extrabold text-[#451A03] block mb-1">
                              Tổng hóa đơn (xu)
                            </span>
                            <input
                              type="number"
                              inputMode="numeric"
                              min={0}
                              max={9999}
                              value={enteredTotalText}
                              onFocus={() => setActiveCashierField('total')}
                              onChange={(e) => {
                                setActiveCashierField('total');
                                setCashierErrorField(null);
                                setEnteredTotalText(e.target.value.replace(/[^\d]/g, '').slice(0, 4));
                              }}
                              placeholder="Gõ số..."
                              className={`w-full px-2.5 py-2 rounded-xl border-2 text-base font-extrabold text-center tabular-nums bg-white outline-none ${
                                cashierErrorField === 'total' || cashierErrorField === 'both'
                                  ? 'border-rose-500 ring-2 ring-rose-300 text-rose-900'
                                  : activeCashierField === 'total'
                                    ? 'border-amber-500 ring-2 ring-amber-200 text-[#451A03]'
                                    : 'border-stone-300 text-[#451A03]'
                              }`}
                            />
                          </label>

                          <label className="block">
                            <span className="text-[11px] font-extrabold text-[#451A03] block mb-1">
                              Tiền thối lại (xu)
                            </span>
                            <input
                              type="number"
                              inputMode="numeric"
                              min={0}
                              max={9999}
                              value={enteredChangeText}
                              onFocus={() => setActiveCashierField('change')}
                              onChange={(e) => {
                                setActiveCashierField('change');
                                setCashierErrorField(null);
                                setEnteredChangeText(e.target.value.replace(/[^\d]/g, '').slice(0, 4));
                              }}
                              placeholder="Gõ số..."
                              className={`w-full px-2.5 py-2 rounded-xl border-2 text-base font-extrabold text-center tabular-nums bg-white outline-none ${
                                cashierErrorField === 'change' || cashierErrorField === 'both'
                                  ? 'border-rose-500 ring-2 ring-rose-300 text-rose-900'
                                  : activeCashierField === 'change'
                                    ? 'border-amber-500 ring-2 ring-amber-200 text-[#451A03]'
                                    : 'border-stone-300 text-[#451A03]'
                              }`}
                            />
                          </label>
                        </div>

                        {/* Pure 0-9 Numeric Keypad (helpful on mobile, no math shortcuts) */}
                        <div className="grid grid-cols-6 gap-1 shrink-0">
                          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((d) => (
                            <button
                              key={d}
                              type="button"
                              onClick={() => handleKeypadDigit(d)}
                              className="py-1.5 min-h-[36px] rounded-lg border-2 border-stone-300 bg-stone-50 hover:bg-amber-50 text-xs sm:text-sm font-extrabold text-[#451A03] cursor-pointer tabular-nums"
                            >
                              {d}
                            </button>
                          ))}
                          <button
                            type="button"
                            onClick={handleKeypadBackspace}
                            aria-label="Xóa một chữ số"
                            className="py-1.5 min-h-[36px] rounded-lg border-2 border-stone-300 bg-stone-100 hover:bg-stone-200 text-xs font-extrabold text-stone-700 cursor-pointer flex items-center justify-center"
                          >
                            <Delete className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={handleKeypadClear}
                            className="py-1.5 min-h-[36px] rounded-lg border-2 border-stone-300 bg-stone-100 hover:bg-stone-200 text-[11px] font-extrabold text-stone-700 cursor-pointer"
                          >
                            Xóa
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={handleConfirmCashier}
                          className="w-full min-h-[44px] py-2 mt-auto rounded-xl border-2 border-[#451A03] bg-amber-500 hover:bg-amber-400 text-[#451A03] text-sm font-extrabold cursor-pointer flex items-center justify-center gap-2 shrink-0"
                        >
                          <Check className="w-4 h-4" />
                          Kiểm tra &amp; Thu tiền
                        </button>
                      </div>
                    ) : stage === 'brew' ? (
                      /* STAGE 3: BARISTA BREW */
                      <div className="flex-1 flex flex-col min-h-0 space-y-2">
                        <div className="flex items-center justify-between shrink-0">
                          <h4 className="text-xs font-extrabold uppercase tracking-wider text-orange-800">
                            Bước 3 · Pha chế theo công thức
                          </h4>
                          <button
                            type="button"
                            onClick={() => {
                              if (isBrewingAnim) return;
                              bridge.playClick();
                              setTrayIngredients([]);
                            }}
                            className="text-xs font-bold text-stone-500 hover:text-stone-800 cursor-pointer flex items-center gap-1"
                          >
                            <RotateCcw className="w-3 h-3" /> Làm lại
                          </button>
                        </div>

                        <div className="rounded-xl border-2 border-stone-200 bg-stone-50 p-2.5 space-y-2 flex-1 overflow-y-auto">
                          <div className="text-[11px] font-bold text-stone-700">
                            Nhìn công thức rồi chạm đúng nguyên liệu theo thứ tự trên kệ quầy bên trái:
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {expectedIngredients.map((ingId, idx) => {
                              const def = COFFEE_INGREDIENTS[ingId];
                              const filled = idx < trayIngredients.length;
                              const isNext = idx === trayIngredients.length;
                              return (
                                <span
                                  key={`${ingId}_${idx}`}
                                  className={`px-2 py-1 rounded-lg text-xs font-extrabold border-2 flex items-center gap-1 ${
                                    filled
                                      ? 'bg-emerald-600 border-emerald-800 text-white'
                                      : isNext
                                        ? 'bg-amber-200 border-[#451A03] text-[#451A03]'
                                        : 'bg-white border-stone-300 text-stone-500'
                                  }`}
                                >
                                  <span>{filled ? '✓' : `${idx + 1}.`}</span>
                                  <span>{def.icon}</span>
                                  <span>{def.shortLabel}</span>
                                </span>
                              );
                            })}
                          </div>

                          {isBrewingAnim && (
                            <div className="pt-1">
                              <div className="h-2.5 w-full rounded-full bg-stone-200 overflow-hidden border border-stone-300">
                                <div
                                  className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-150"
                                  style={{ width: `${brewProgressPct}%` }}
                                />
                              </div>
                            </div>
                          )}
                        </div>

                        <button
                          type="button"
                          disabled={trayIngredients.length !== expectedIngredients.length || isBrewingAnim}
                          onClick={handleStartBrewing}
                          className="w-full min-h-[44px] py-2 rounded-xl border-2 border-[#451A03] bg-orange-500 hover:bg-orange-400 disabled:bg-stone-300 disabled:border-stone-400 disabled:text-stone-500 text-white text-sm font-extrabold cursor-pointer flex items-center justify-center gap-2 shrink-0"
                        >
                          <UtensilsCrossed className="w-4 h-4" />
                          {isBrewingAnim ? 'Đang pha chế...' : 'Pha chế & Lên khay phục vụ'}
                        </button>
                      </div>
                    ) : (
                      /* STAGE 4: DELIVER ACROSS COUNTER */
                      <div className="flex-1 flex flex-col justify-between space-y-3 py-1">
                        <div className="space-y-2">
                          <h4 className="text-xs font-extrabold uppercase tracking-wider text-sky-800">
                            Bước 4 · Giao món cho khách
                          </h4>
                          <div className="rounded-xl border-2 border-emerald-400 bg-emerald-50 p-3 text-center space-y-1.5">
                            <div className="text-2xl">🛎️☕🥐</div>
                            <div className="text-sm font-extrabold text-emerald-950">
                              Khay món đã sẵn sàng!
                            </div>
                            <p className="text-xs font-semibold text-emerald-900">
                              Chạm trực tiếp vào <strong>{order.customerName}</strong> đứng trước quầy hoặc bấm nút giao món bên dưới.
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={handleDeliverOrder}
                          className="w-full min-h-[44px] py-2.5 rounded-xl border-2 border-[#451A03] bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-extrabold cursor-pointer flex items-center justify-center gap-2"
                        >
                          <Sparkles className="w-4 h-4" />
                          Giao món cho {order.customerName}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
