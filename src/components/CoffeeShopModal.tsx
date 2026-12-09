import { useEffect, useMemo, useState } from 'react';
import { Check, Coffee, Minus, Plus, RotateCcw, Sparkles, UtensilsCrossed, X } from 'lucide-react';
import {
  B2KSBridge,
  CoffeeCustomerOrder,
  CoffeeIngredientId,
  CoffeeOrderSubmitResult,
  CoffeeWorkStage
} from '../types/b2ks';
import {
  COFFEE_INGREDIENTS,
  COFFEE_INGREDIENT_ORDER,
  COFFEE_MENU,
  COFFEE_MENU_BY_ID,
  COFFEE_TABLES,
  generateCoffeeOrder,
  getBaristaLevelInfo
} from '../game/coffeeShopData';

interface CoffeeShopModalProps {
  bridge: B2KSBridge;
  onClose: () => void;
}

type CafeScreenMode = 'TITLE_MENU' | 'PLAYING' | 'ROUND_SUMMARY' | 'VISITOR_LOUNGE';

const STAGE_META: Array<{ id: CoffeeWorkStage; num: number; label: string }> = [
  { id: 'order', num: 1, label: 'Nhận order' },
  { id: 'cashier', num: 2, label: 'Thu ngân' },
  { id: 'brew', num: 3, label: 'Pha chế' },
  { id: 'deliver', num: 4, label: 'Giao món' },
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

  // Active customer order state
  const [order, setOrder] = useState<CoffeeCustomerOrder>(() => generateCoffeeOrder(1));
  const [stage, setStage] = useState<CoffeeWorkStage>('order');
  const [orderMistakes, setOrderMistakes] = useState(0);
  const [feedbackBanner, setFeedbackBanner] = useState<{ tone: 'ok' | 'err' | 'info'; text: string } | null>(null);

  // Stage 1: Order Desk state (menuId -> qty)
  const [selectedOrderQty, setSelectedOrderQty] = useState<Record<string, number>>({});

  // Stage 2: Cashier POS state (coins change entered by user)
  const [enteredChange, setEnteredChange] = useState(0);

  // Stage 3: Barista Brew state
  const [trayIngredients, setTrayIngredients] = useState<CoffeeIngredientId[]>([]);
  const [isBrewingAnim, setIsBrewingAnim] = useState(false);
  const [brewProgressPct, setBrewProgressPct] = useState(0);

  // Order completed receipt (between Deliver & Next Customer)
  const [orderResult, setOrderResult] = useState<CoffeeOrderSubmitResult | null>(null);

  // Visitor Lounge state
  const [visitorTableId, setVisitorTableId] = useState<number>(5);
  const [visitorMenuFilter, setVisitorMenuFilter] = useState<'all' | 'coffee' | 'tea' | 'pastry'>('all');
  const [visitorDrinkId, setVisitorDrinkId] = useState<string | null>(null);
  const [visitorSipCount, setVisitorSipCount] = useState(0);

  // Expected flat sequence of ingredients for the current order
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

  // Animated brewing timer during stage 3
  useEffect(() => {
    if (!isBrewingAnim) return;
    setBrewProgressPct(10);
    const interval = window.setInterval(() => {
      setBrewProgressPct((prev) => Math.min(100, prev + 18));
    }, 170);
    const doneTimeout = window.setTimeout(() => {
      window.clearInterval(interval);
      setBrewProgressPct(100);
      setIsBrewingAnim(false);
      setStage('deliver');
      setFeedbackBanner({
        tone: 'ok',
        text: `Khay món đã nóng hổi! Hãy chạm vào Bàn ${order.tableId} trên sơ đồ quán để giao cho ${order.customerName}.`,
      });
      bridge.playSuccess();
    }, 1050);
    return () => {
      window.clearInterval(interval);
      window.clearTimeout(doneTimeout);
    };
  }, [isBrewingAnim, order.tableId, order.customerName, bridge]);

  const startFreshOrder = (nextSeq: number) => {
    setOrder(generateCoffeeOrder(nextSeq));
    setStage('order');
    setOrderMistakes(0);
    setSelectedOrderQty({});
    setEnteredChange(0);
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

  // --- Stage 1 Handler: Confirm Order ---
  const adjustOrderQty = (menuId: string, delta: number) => {
    bridge.playClick();
    setSelectedOrderQty((prev) => {
      const next = Math.max(0, Math.min(3, (prev[menuId] || 0) + delta));
      const copy = { ...prev };
      if (next === 0) delete copy[menuId];
      else copy[menuId] = next;
      return copy;
    });
  };

  const handleConfirmOrderTicket = () => {
    const expectedMap: Record<string, number> = {};
    order.items.forEach((it) => {
      expectedMap[it.menuId] = (expectedMap[it.menuId] || 0) + it.qty;
    });

    const selectedKeys = Object.keys(selectedOrderQty);
    const expectedKeys = Object.keys(expectedMap);
    const matches =
      selectedKeys.length === expectedKeys.length &&
      expectedKeys.every((k) => selectedOrderQty[k] === expectedMap[k]);

    if (!matches) {
      bridge.playError();
      setOrderMistakes((m) => m + 1);
      setFeedbackBanner({
        tone: 'err',
        text: 'Món bạn chọn chưa khớp yêu cầu của khách. Hãy xem kỹ khung chat rồi chọn lại nhé!',
      });
      return;
    }

    bridge.playSuccess();
    setEnteredChange(0);
    setStage('cashier');
    setFeedbackBanner({
      tone: 'ok',
      text: `Đã chốt Order Bàn ${order.tableId}! Bây giờ sang Quầy Thu Ngân tính tiền thối lại nhé.`,
    });
  };

  // --- Stage 2 Handler: Cashier POS ---
  const handleConfirmCashier = () => {
    if (enteredChange !== order.changeDue) {
      bridge.playError();
      setOrderMistakes((m) => m + 1);
      setFeedbackBanner({
        tone: 'err',
        text: `Tiền thối chưa đúng rồi! Khách đưa ${order.cashGiven} xu trừ tổng hóa đơn ${order.totalPrice} xu = ${order.cashGiven - order.totalPrice} xu.`,
      });
      return;
    }
    bridge.playCoin();
    setTrayIngredients([]);
    setStage('brew');
    setFeedbackBanner({
      tone: 'ok',
      text: 'Thu ngân chuẩn xác! Hãy chọn nguyên liệu theo công thức ở Quầy Pha Chế.',
    });
  };

  // --- Stage 3 Handler: Barista Brew ---
  const handlePickIngredient = (ingId: CoffeeIngredientId) => {
    if (isBrewingAnim) return;
    if (trayIngredients.length >= expectedIngredients.length) {
      bridge.playError();
      return;
    }
    const nextIdx = trayIngredients.length;
    const expected = expectedIngredients[nextIdx];
    if (ingId !== expected) {
      bridge.playError();
      setOrderMistakes((m) => m + 1);
      setFeedbackBanner({
        tone: 'err',
        text: `Bước tiếp theo cần "${COFFEE_INGREDIENTS[expected].label}", chưa phải "${COFFEE_INGREDIENTS[ingId].label}"!`,
      });
      return;
    }
    bridge.playClick();
    setTrayIngredients((prev) => [...prev, ingId]);
    setFeedbackBanner(null);
  };

  const handleStartBrewing = () => {
    if (trayIngredients.length !== expectedIngredients.length || isBrewingAnim) return;
    bridge.playClick();
    setFeedbackBanner({ tone: 'info', text: 'Máy pha Cozy Brew đang chiết xuất cà phê & làm ấm bánh...' });
    setIsBrewingAnim(true);
  };

  // --- Stage 4 Handler: Deliver on Floorplan ---
  const handleDeliverToTable = (clickedTableId: number) => {
    if (screenMode !== 'PLAYING' || stage !== 'deliver' || orderResult) return;
    if (clickedTableId !== order.tableId) {
      bridge.playError();
      setOrderMistakes((m) => m + 1);
      setFeedbackBanner({
        tone: 'err',
        text: `Khách ${order.customerName} đang ngồi ở Bàn ${order.tableId}, không phải Bàn ${clickedTableId}!`,
      });
      return;
    }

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
      setOrderResult(res);
      setShiftOrdersDone((n) => n + 1);
      setShiftStarsEarned((s) => s + res.awarded);
      setShiftXpEarned((x) => x + (10 + (orderMistakes === 0 ? 5 : 0)));
      if (orderMistakes === 0) setShiftPerfectCount((p) => p + 1);
      setFeedbackBanner({ tone: 'ok', text: res.msg });
    }
  };

  // Barista avatar location on the 2D Cozy Brew floorplan
  const baristaPos = useMemo(() => {
    if (screenMode === 'VISITOR_LOUNGE') {
      const t = COFFEE_TABLES.find((tb) => tb.id === visitorTableId) || COFFEE_TABLES[0];
      return { xPct: t.xPct, yPct: t.yPct - 4 };
    }
    if (stage === 'order') return { xPct: 71, yPct: 33 };
    if (stage === 'cashier') return { xPct: 58, yPct: 31 };
    if (stage === 'brew') return { xPct: 38, yPct: 31 };
    if (stage === 'deliver' && orderResult) {
      const t = COFFEE_TABLES.find((tb) => tb.id === order.tableId);
      if (t) return { xPct: t.xPct, yPct: t.yPct - 4 };
    }
    return { xPct: 48, yPct: 41 };
  }, [screenMode, visitorTableId, stage, orderResult, order.tableId]);

  const activeMenuPreview = COFFEE_MENU.filter((m) =>
    visitorMenuFilter === 'all' ? true : m.category === visitorMenuFilter
  );

  const selectedDrinkObj = visitorDrinkId ? COFFEE_MENU_BY_ID[visitorDrinkId] : null;
  const dailyUsed = prog.dailyRewardCount || 0;
  const dailyMax = cfg.maxPerDay || 5;
  const xpIntoLevel = Math.max(0, (prog.xp || 0) - baristaLvl.minXp);
  const xpSpan = baristaLvl.nextXp ? Math.max(1, baristaLvl.nextXp - baristaLvl.minXp) : 100;
  const xpPct = baristaLvl.nextXp ? Math.min(100, Math.round((xpIntoLevel / xpSpan) * 100)) : 100;

  return (
    <div className="fixed inset-0 z-[265] flex items-center justify-center bg-black/75 p-2 sm:p-4">
      <div className="w-full max-w-5xl max-h-[93vh] flex flex-col rounded-2xl border-[3px] border-[#451A03] bg-[#FFFBEB] text-[#451A03] shadow-2xl overflow-hidden">
        {/* Clean 1-row Top Header */}
        <header className="flex items-center justify-between gap-2 px-4 py-2.5 bg-gradient-to-r from-[#78350F] via-[#92400E] to-[#B45309] text-amber-50 border-b-[3px] border-[#451A03] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <Coffee className="w-5 h-5 text-amber-200 shrink-0" />
            <h2 className="text-sm sm:text-base font-extrabold truncate">
              {isVisiting && visitingInfo
                ? `Cozy Brew Café · Phố ${visitingInfo.visitFamilyName}`
                : 'Cozy Brew Coffee Shop · Thử Việc Barista'}
            </h2>
          </div>

          <div className="flex items-center gap-3 shrink-0">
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
            <button
              type="button"
              onClick={() => {
                bridge.playClick();
                onClose();
              }}
              aria-label="Đóng Cozy Brew Coffee Shop"
              className="p-2 rounded-lg bg-amber-50 text-[#451A03] hover:bg-white cursor-pointer border-2 border-[#451A03] min-h-[38px] min-w-[38px] flex items-center justify-center"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-3 sm:p-4 bg-gradient-to-b from-[#ECFDF5]/60 to-[#FEF3C7]/40">
          {screenMode === 'TITLE_MENU' && (
            <div className="max-w-2xl mx-auto my-2 rounded-2xl border-[3px] border-[#78350F] bg-white shadow-xl overflow-hidden">
              <div className="bg-gradient-to-r from-[#D1FAE5] via-[#ECFDF5] to-[#FEF3C7] p-5 border-b-2 border-[#D6D3D1] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                    Nhân viên thử việc · {me.name} ({me.role})
                  </div>
                  <h3 className="text-2xl font-extrabold text-[#451A03] mt-0.5">
                    Chào mừng đến Quán Cozy Brew! ☕
                  </h3>
                  <p className="text-sm text-stone-700 mt-1">
                    Trải nghiệm 1 ca làm Barista thực thụ qua 4 công việc: nhận order, tính tiền thu ngân, pha chế tại quầy và mang món ra đúng bàn cho khách.
                  </p>
                </div>
                <div className="shrink-0 text-center bg-amber-50 border-2 border-amber-300 rounded-xl px-4 py-2.5 tabular-nums">
                  <div className="text-2xl">{baristaLvl.badge}</div>
                  <div className="text-xs font-extrabold text-amber-900">Cấp {baristaLvl.level}</div>
                  <div className="text-[11px] font-bold text-amber-700">{baristaLvl.title}</div>
                </div>
              </div>

              <div className="p-5 space-y-4">
                {/* 4 Duties Overview */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="rounded-xl border-2 border-emerald-200 bg-emerald-50/70 p-3">
                    <div className="text-lg">📋</div>
                    <div className="text-xs font-extrabold text-emerald-950 mt-1">1. Nhận Order</div>
                    <div className="text-[11px] text-emerald-800 mt-0.5">Ghi đúng món khách gọi</div>
                  </div>
                  <div className="rounded-xl border-2 border-amber-200 bg-amber-50/70 p-3">
                    <div className="text-lg">🧾</div>
                    <div className="text-xs font-extrabold text-amber-950 mt-1">2. Thu Ngân</div>
                    <div className="text-[11px] text-amber-800 mt-0.5">Tính tiền thối lại chính xác</div>
                  </div>
                  <div className="rounded-xl border-2 border-orange-200 bg-orange-50/70 p-3">
                    <div className="text-lg">☕</div>
                    <div className="text-xs font-extrabold text-orange-950 mt-1">3. Pha Chế</div>
                    <div className="text-[11px] text-orange-800 mt-0.5">Ghép nguyên liệu theo công thức</div>
                  </div>
                  <div className="rounded-xl border-2 border-sky-200 bg-sky-50/70 p-3">
                    <div className="text-lg">🛎️</div>
                    <div className="text-xs font-extrabold text-sky-950 mt-1">4. Giao Món</div>
                    <div className="text-[11px] text-sky-800 mt-0.5">Mang khay ra đúng số bàn</div>
                  </div>
                </div>

                {/* Barista Progress & Reward Summary */}
                <div className="rounded-xl border-2 border-stone-200 bg-stone-50 p-3.5 space-y-2 tabular-nums">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-stone-700">
                    <span>
                      Kinh nghiệm Barista: <strong className="text-[#451A03]">{prog.xp || 0} XP</strong> · Đã phục vụ{' '}
                      <strong className="text-[#451A03]">{prog.totalOrders || 0}</strong> đơn
                    </span>
                    <span>
                      Thưởng sao hôm nay:{' '}
                      <strong className="text-amber-700">
                        {dailyUsed}/{dailyMax} đơn
                      </strong>{' '}
                      ({cfg.enabled ? `+${cfg.reward}⭐/đơn · +1⭐ khi không sai bước` : 'Thưởng sao đang tắt'})
                    </span>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-stone-200 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-amber-500 transition-all duration-300"
                      style={{ width: `${xpPct}%` }}
                    />
                  </div>
                </div>

                {dailyUsed >= dailyMax && cfg.enabled && (
                  <div className="rounded-xl border-2 border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-900">
                    Hôm nay bạn đã nhận đủ {dailyMax}/{dailyMax} lượt thưởng sao tại quán. Bạn vẫn có thể tiếp tục làm việc để tăng cấp XP Barista nhé!
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      bridge.playClick();
                      onClose();
                    }}
                    className="px-4 py-2.5 min-h-[44px] rounded-xl border-2 border-stone-300 bg-white hover:bg-stone-100 text-sm font-bold text-stone-700 cursor-pointer"
                  >
                    Rời quán
                  </button>
                  <button
                    type="button"
                    onClick={handleStartProbationShift}
                    className="px-6 py-2.5 min-h-[44px] rounded-xl border-2 border-[#451A03] bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white text-sm font-extrabold shadow-md cursor-pointer flex items-center gap-2"
                  >
                    <Coffee className="w-4 h-4" />
                    Bắt đầu ca thử việc
                  </button>
                </div>
              </div>
            </div>
          )}

          {screenMode === 'ROUND_SUMMARY' && (
            <div className="max-w-lg mx-auto my-4 rounded-2xl border-[3px] border-[#78350F] bg-white p-5 shadow-xl text-center space-y-4">
              <div className="text-4xl">🏆</div>
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                  Tổng kết ca thử việc
                </div>
                <h3 className="text-2xl font-extrabold text-[#451A03] mt-1">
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
                Đơn chuẩn 100%: {shiftPerfectCount}/{shiftOrdersDone} · Cấp hiện tại: {baristaLvl.badge} {baristaLvl.title} (Lv.{baristaLvl.level})
              </p>

              <div className="flex flex-wrap justify-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    bridge.playClick();
                    onClose();
                  }}
                  className="px-4 py-2.5 min-h-[44px] rounded-xl border-2 border-stone-300 bg-stone-100 hover:bg-stone-200 text-sm font-bold text-stone-800 cursor-pointer"
                >
                  Ra ngoài khu phố
                </button>
                <button
                  type="button"
                  onClick={handleStartProbationShift}
                  className="px-5 py-2.5 min-h-[44px] rounded-xl border-2 border-[#451A03] bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-extrabold cursor-pointer"
                >
                  Làm tiếp ca mới
                </button>
              </div>
            </div>
          )}

          {(screenMode === 'PLAYING' || screenMode === 'VISITOR_LOUNGE') && (
            <div className="space-y-3">
              {/* 4-Step Ribbon for Probation Mode */}
              {screenMode === 'PLAYING' && (
                <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-xl border-2 border-stone-300 px-3 py-2">
                  <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                    {STAGE_META.map((st, idx) => {
                      const activeIdx = STAGE_META.findIndex((x) => x.id === stage);
                      const isDone = orderResult ? true : idx < activeIdx;
                      const isCurrent = !orderResult && st.id === stage;
                      return (
                        <div key={st.id} className="flex items-center gap-1.5">
                          <div
                            className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border-2 transition-colors ${
                              isDone
                                ? 'bg-emerald-600 border-emerald-800 text-white'
                                : isCurrent
                                  ? 'bg-amber-400 border-[#451A03] text-[#451A03]'
                                  : 'bg-stone-100 border-stone-300 text-stone-500'
                            }`}
                          >
                            {isDone ? '✓ ' : `${st.num}. `}
                            {st.label}
                          </div>
                          {idx < STAGE_META.length - 1 && (
                            <span className="text-stone-400 font-bold text-xs hidden sm:inline">→</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div className="flex items-center gap-2 text-xs font-bold text-stone-700 tabular-nums">
                    <span>Ca này: {shiftOrdersDone} đơn</span>
                    <button
                      type="button"
                      onClick={() => {
                        bridge.playClick();
                        setScreenMode('ROUND_SUMMARY');
                      }}
                      className="px-2.5 py-1 rounded-lg border-2 border-stone-300 bg-stone-100 hover:bg-stone-200 text-xs font-extrabold text-stone-700 cursor-pointer"
                    >
                      Kết thúc ca
                    </button>
                  </div>
                </div>
              )}

              {/* Visitor Info Line */}
              {screenMode === 'VISITOR_LOUNGE' && (
                <div className="flex flex-wrap items-center justify-between gap-2 bg-white rounded-xl border-2 border-emerald-300 px-3.5 py-2 text-xs font-bold text-emerald-950">
                  <span>
                    Bạn đang ghé thăm quán với tư cách khách tham quan · Chọn bàn trên sơ đồ để ngồi thưởng thức món (0⭐)
                  </span>
                  <span className="text-stone-500 tabular-nums">Đã thưởng thức: {visitorSipCount} ly</span>
                </div>
              )}

              {/* Feedback Toast Line */}
              {feedbackBanner && (
                <div
                  className={`rounded-xl border-2 px-3.5 py-2 text-xs sm:text-sm font-bold ${
                    feedbackBanner.tone === 'ok'
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                      : feedbackBanner.tone === 'err'
                        ? 'bg-rose-50 border-rose-400 text-rose-900'
                        : 'bg-amber-50 border-amber-400 text-amber-950'
                  }`}
                >
                  {feedbackBanner.text}
                </div>
              )}

              {/* Main 2-Column Interactive Café Floorplan + Workstation */}
              <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_1fr] gap-3 items-start">
                {/* LEFT: Cozy Brew 2D Floorplan Simulation */}
                <div className="rounded-2xl border-[3px] border-[#78350F] bg-white p-2.5 shadow-lg">
                  <div className="flex items-center justify-between text-xs font-extrabold text-[#78350F] px-1 pb-2">
                    <span>Sơ đồ Quán Cozy Brew 2D</span>
                    <span className="text-stone-500 font-bold">
                      {stage === 'deliver' && screenMode === 'PLAYING' && !orderResult
                        ? `Chạm vào Bàn ${order.tableId} để giao món!`
                        : screenMode === 'VISITOR_LOUNGE'
                          ? `Đang ngồi ở Bàn ${visitorTableId}`
                          : 'Khu trong nhà & Hiên dù nắng'}
                    </span>
                  </div>

                  {/* Interactive 2D Café Canvas */}
                  <div
                    className="relative w-full h-[350px] sm:h-[395px] rounded-xl border-2 border-[#78350F] overflow-hidden select-none"
                    style={{
                      background:
                        'repeating-linear-gradient(45deg, #E2B47D 0px, #E2B47D 16px, #D7A469 16px, #D7A469 32px)',
                    }}
                  >
                    {/* Back Mint Wall + Menu Chalkboard + Back Bar */}
                    <div className="absolute inset-x-0 top-0 h-[25%] bg-[#D1FAE5] border-b-4 border-[#6EE7B7] flex items-start justify-between px-3 pt-2">
                      {/* Left Potted Plant + Espresso Wall Machine */}
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-emerald-500 border-2 border-emerald-800 flex items-center justify-center text-xs shadow">
                          🌿
                        </div>
                        <div className="px-2 py-1 rounded bg-stone-200 border border-stone-500 text-[10px] font-bold text-stone-800">
                          ☕ Máy xay
                        </div>
                      </div>

                      {/* Cozy Brew Menu Chalkboard */}
                      <div className="rounded-lg border-2 border-[#78350F] bg-[#1E293B] text-amber-100 px-3 py-1 text-center shadow">
                        <div className="text-[11px] font-extrabold tracking-wide text-amber-300">
                          COZY BREW MENU
                        </div>
                        <div className="text-[9px] text-slate-300 hidden sm:block">
                          Espresso · Latte · Matcha · Bánh ngọt
                        </div>
                      </div>

                      {/* Pastry Oven & Door */}
                      <div className="flex items-center gap-1.5">
                        <div className="px-2 py-1 rounded bg-amber-100 border border-amber-500 text-[10px] font-bold text-amber-900">
                          🥐 Lò bánh
                        </div>
                        <div className="w-7 h-7 rounded-full bg-emerald-500 border-2 border-emerald-800 flex items-center justify-center text-xs shadow">
                          🪴
                        </div>
                      </div>
                    </div>

                    {/* Long Mint & Cream Service Counter (Espresso + Pastry Glass Case + Cashier + Pickup) */}
                    <div className="absolute left-[10%] right-[10%] top-[27%] h-[13%] rounded-lg border-2 border-[#451A03] bg-[#F0FDF4] shadow-md flex items-center justify-around px-2 z-10">
                      <div
                        className={`px-2 py-1 rounded text-[10px] font-extrabold border ${
                          screenMode === 'PLAYING' && stage === 'brew'
                            ? 'bg-amber-300 border-[#451A03] text-[#451A03] ring-2 ring-amber-400'
                            : 'bg-white border-emerald-300 text-stone-700'
                        }`}
                      >
                        ☕ Quầy Pha Chế
                      </div>
                      <div className="px-2 py-1 rounded text-[10px] font-bold bg-amber-50 border border-amber-300 text-amber-900 hidden sm:block">
                        🥐 Tủ Bánh
                      </div>
                      <div
                        className={`px-2 py-1 rounded text-[10px] font-extrabold border ${
                          screenMode === 'PLAYING' && stage === 'cashier'
                            ? 'bg-amber-300 border-[#451A03] text-[#451A03] ring-2 ring-amber-400'
                            : 'bg-white border-emerald-300 text-stone-700'
                        }`}
                      >
                        🧾 Thu Ngân POS
                      </div>
                      <div
                        className={`px-2 py-1 rounded text-[10px] font-extrabold border ${
                          screenMode === 'PLAYING' && stage === 'order'
                            ? 'bg-amber-300 border-[#451A03] text-[#451A03] ring-2 ring-amber-400'
                            : 'bg-white border-emerald-300 text-stone-700'
                        }`}
                      >
                        📋 Nhận Order
                      </div>
                    </div>

                    {/* Central Floral Café Rug */}
                    <div
                      className="absolute left-[29%] top-[47%] w-[28%] h-[21%] rounded-full border-2 border-amber-300/80 bg-[#FEF9C3]/85 shadow-inner pointer-events-none"
                      aria-hidden="true"
                    />

                    {/* Side Decorative Plant & Wooden Bench */}
                    <div className="absolute left-2 top-[48%] w-7 h-7 rounded-full bg-emerald-600 border-2 border-emerald-900 flex items-center justify-center text-xs shadow pointer-events-none">
                      🪴
                    </div>
                    <div className="absolute right-2 top-[48%] w-7 h-7 rounded-full bg-amber-100 border-2 border-[#78350F] flex items-center justify-center text-xs shadow pointer-events-none">
                      🛋️
                    </div>

                    {/* Outdoor Terrace Stone Divider & Patio Floor */}
                    <div className="absolute inset-x-0 bottom-0 h-[27%] bg-[#D6D3D1] border-t-4 border-[#9CA3AF]">
                      <div className="absolute top-1 left-2 text-[9px] font-extrabold uppercase tracking-wider text-stone-600">
                        Sân hiên ngoài trời
                      </div>
                    </div>

                    {/* 7 Interactive Dining Tables (4 Indoor + 3 Striped Patio Umbrellas) */}
                    {COFFEE_TABLES.map((tbl) => {
                      const isOrderTarget = screenMode === 'PLAYING' && order.tableId === tbl.id;
                      const isVisitorSeat = screenMode === 'VISITOR_LOUNGE' && visitorTableId === tbl.id;
                      const canDeliverHere = screenMode === 'PLAYING' && stage === 'deliver' && !orderResult;

                      return (
                        <button
                          key={tbl.id}
                          type="button"
                          onClick={() => {
                            if (screenMode === 'VISITOR_LOUNGE') {
                              bridge.playClick();
                              setVisitorTableId(tbl.id);
                              setFeedbackBanner({
                                tone: 'info',
                                text: `Bạn đã ngồi vào ${tbl.label}. Hãy chọn món uống bên phải nhé!`,
                              });
                            } else if (canDeliverHere) {
                              handleDeliverToTable(tbl.id);
                            }
                          }}
                          style={{ left: `${tbl.xPct}%`, top: `${tbl.yPct}%` }}
                          className={`-translate-x-1/2 -translate-y-1/2 absolute z-20 flex flex-col items-center justify-center rounded-full transition-transform ${
                            tbl.zone === 'patio' ? 'w-14 h-14 sm:w-16 sm:h-16' : 'w-13 h-13 sm:w-14 sm:h-14'
                          } ${
                            canDeliverHere
                              ? isOrderTarget
                                ? 'cursor-pointer ring-4 ring-emerald-500 scale-110 shadow-xl'
                                : 'cursor-pointer hover:scale-105 opacity-90'
                              : screenMode === 'VISITOR_LOUNGE'
                                ? isVisitorSeat
                                  ? 'cursor-pointer ring-4 ring-sky-500 scale-110 shadow-xl'
                                  : 'cursor-pointer hover:scale-105'
                                : 'cursor-default'
                          }`}
                          title={tbl.label}
                        >
                          {/* Table Visual */}
                          {tbl.zone === 'patio' ? (
                            <div
                              className="w-full h-full rounded-full border-2 border-[#451A03] shadow-md flex items-center justify-center relative"
                              style={{
                                background: `repeating-conic-gradient(${tbl.umbrellaColor} 0deg 45deg, #FFFFFF 45deg 90deg)`,
                              }}
                            >
                              <span className="w-6 h-6 rounded-full bg-white/95 border border-[#451A03] text-[11px] font-extrabold text-[#451A03] flex items-center justify-center tabular-nums">
                                {tbl.id}
                              </span>
                            </div>
                          ) : (
                            <div className="w-full h-full rounded-full border-2 border-[#78350F] bg-[#FFFDF7] shadow-md flex items-center justify-center relative">
                              <span className="text-xs font-extrabold text-[#78350F] tabular-nums">
                                B{tbl.id}
                              </span>
                            </div>
                          )}

                          {/* Seated Customer NPC or Visitor Avatar */}
                          {isOrderTarget && (
                            <div
                              className="absolute -top-4 -right-2 w-7 h-7 rounded-full border-2 border-white shadow flex items-center justify-center text-sm"
                              style={{ backgroundColor: order.customerColor }}
                              title={order.customerName}
                            >
                              {order.customerAvatar}
                            </div>
                          )}

                          {isOrderTarget && canDeliverHere && (
                            <span className="mt-0.5 px-1.5 py-0.5 rounded bg-emerald-600 text-white text-[9px] font-extrabold shadow whitespace-nowrap">
                              Giao B{tbl.id}
                            </span>
                          )}
                        </button>
                      );
                    })}

                    {/* Player Barista / Visitor Character Sprite */}
                    <div
                      style={{ left: `${baristaPos.xPct}%`, top: `${baristaPos.yPct}%` }}
                      className="-translate-x-1/2 -translate-y-1/2 absolute z-30 transition-all duration-300 pointer-events-none flex flex-col items-center"
                    >
                      <div className="w-8 h-8 rounded-full border-2 border-[#451A03] bg-amber-300 shadow-lg flex items-center justify-center text-base">
                        {me.outfit || '🧑‍🍳'}
                      </div>
                      <span className="mt-0.5 px-1.5 rounded bg-[#451A03] text-amber-50 text-[9px] font-extrabold shadow whitespace-nowrap">
                        {me.name}
                      </span>
                    </div>
                  </div>
                </div>

                {/* RIGHT: Active Workstation or Visitor Menu */}
                <div className="rounded-2xl border-[3px] border-[#78350F] bg-white p-3.5 shadow-lg space-y-3">
                  {screenMode === 'VISITOR_LOUNGE' ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-base font-extrabold text-[#451A03]">
                          Thực đơn Cozy Brew · Ngồi uống miễn phí
                        </h3>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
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
                            className={`px-3 py-1.5 rounded-lg text-xs font-extrabold border-2 cursor-pointer ${
                              visitorMenuFilter === tab.id
                                ? 'bg-[#78350F] border-[#451A03] text-amber-50'
                                : 'bg-stone-100 border-stone-300 text-stone-700 hover:bg-stone-200'
                            }`}
                          >
                            {tab.label}
                          </button>
                        ))}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-[245px] overflow-y-auto pr-0.5">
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
                                  text: `Barista Bông đã mang ${item.icon} ${item.nameVi} ra Bàn ${visitorTableId} cho bạn! Chúc ngon miệng (+0⭐).`,
                                });
                              }}
                              className={`p-2.5 rounded-xl border-2 text-left transition-all cursor-pointer flex items-center gap-2.5 ${
                                isSelected
                                  ? 'bg-amber-50 border-[#78350F] shadow-sm'
                                  : 'bg-stone-50 border-stone-200 hover:border-amber-300'
                              }`}
                            >
                              <span className="text-2xl shrink-0">{item.icon}</span>
                              <div className="min-w-0 flex-1">
                                <div className="text-xs font-extrabold text-[#451A03] truncate">
                                  {item.nameVi}
                                </div>
                                <div className="text-[11px] text-stone-500 truncate">{item.nameEn}</div>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {selectedDrinkObj && (
                        <div className="rounded-xl border-2 border-amber-300 bg-amber-50 p-3 flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <span className="text-2xl">{selectedDrinkObj.icon}</span>
                            <div>
                              <div className="text-xs font-extrabold text-[#451A03]">
                                Đang thưởng thức tại Bàn {visitorTableId}: {selectedDrinkObj.nameVi}
                              </div>
                              <div className="text-[11px] text-stone-600">{selectedDrinkObj.tagline}</div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : orderResult ? (
                    /* Completed Single Order Feedback Card */
                    <div className="space-y-4 py-2 text-center">
                      <div className="text-4xl">{orderMistakes === 0 ? '🌟' : '☕'}</div>
                      <div>
                        <div className="text-xs font-extrabold uppercase tracking-wider text-emerald-700">
                          Giao món thành công · Bàn {order.tableId}
                        </div>
                        <h3 className="text-lg font-extrabold text-[#451A03] mt-1">
                          {order.customerName} rất hài lòng!
                        </h3>
                        <p className="text-xs font-semibold text-stone-600 mt-1">{orderResult.msg}</p>
                      </div>

                      <div className="grid grid-cols-3 gap-2 tabular-nums">
                        <div className="rounded-xl border-2 border-amber-200 bg-amber-50 p-2.5">
                          <div className="text-[11px] font-bold text-amber-800">Sao nhận</div>
                          <div className="text-lg font-extrabold text-amber-950">+{orderResult.awarded}⭐</div>
                        </div>
                        <div className="rounded-xl border-2 border-emerald-200 bg-emerald-50 p-2.5">
                          <div className="text-[11px] font-bold text-emerald-800">XP Barista</div>
                          <div className="text-lg font-extrabold text-emerald-950">{orderResult.newXp} XP</div>
                        </div>
                        <div className="rounded-xl border-2 border-stone-200 bg-stone-50 p-2.5">
                          <div className="text-[11px] font-bold text-stone-600">Lượt hôm nay</div>
                          <div className="text-lg font-extrabold text-stone-900">
                            {orderResult.dailyRewardCount}/{orderResult.dailyMaxPerDay}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap justify-center gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            bridge.playClick();
                            setScreenMode('ROUND_SUMMARY');
                          }}
                          className="px-4 py-2.5 min-h-[44px] rounded-xl border-2 border-stone-300 bg-stone-100 hover:bg-stone-200 text-xs sm:text-sm font-bold text-stone-800 cursor-pointer"
                        >
                          Xem tổng kết ca
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            bridge.playClick();
                            const nextSeq = shiftSeq + 1;
                            setShiftSeq(nextSeq);
                            startFreshOrder(nextSeq);
                          }}
                          className="px-5 py-2.5 min-h-[44px] rounded-xl border-2 border-[#451A03] bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-extrabold cursor-pointer flex items-center gap-1.5"
                        >
                          <Sparkles className="w-4 h-4" />
                          Đón khách tiếp theo
                        </button>
                      </div>
                    </div>
                  ) : (
                    /* Active Order 4-Duty Interactive Station */
                    <>
                      {/* Customer Order Header */}
                      <div className="rounded-xl border-2 border-amber-300 bg-amber-50/80 p-3 flex items-start gap-3">
                        <div
                          className="w-10 h-10 rounded-full border-2 border-white shadow flex items-center justify-center text-xl shrink-0"
                          style={{ backgroundColor: order.customerColor }}
                        >
                          {order.customerAvatar}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-extrabold text-[#451A03]">
                              {order.customerName} · Bàn {order.tableId}
                            </span>
                            <span className="text-[11px] font-bold text-amber-800 tabular-nums">
                              Lỗi: {orderMistakes}
                            </span>
                          </div>
                          <p className="text-xs text-stone-700 mt-0.5">{order.moodLine}</p>
                          <div className="flex flex-wrap gap-1.5 mt-1.5">
                            {order.items.map((it) => {
                              const m = COFFEE_MENU_BY_ID[it.menuId];
                              if (!m) return null;
                              return (
                                <span
                                  key={it.menuId}
                                  className="px-2 py-0.5 rounded-lg bg-white border border-amber-400 text-xs font-extrabold text-[#451A03]"
                                >
                                  {it.qty}x {m.icon} {m.nameVi}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </div>

                      {/* STAGE 1: ORDER DESK */}
                      {stage === 'order' && (
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                              Bước 1 · Chọn đúng món khách đặt
                            </h4>
                            <button
                              type="button"
                              onClick={() => {
                                bridge.playClick();
                                setSelectedOrderQty({});
                              }}
                              className="text-xs font-bold text-stone-500 hover:text-stone-800 cursor-pointer flex items-center gap-1"
                            >
                              <RotateCcw className="w-3 h-3" /> Đặt lại
                            </button>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-[220px] overflow-y-auto pr-0.5">
                            {COFFEE_MENU.map((item) => {
                              const qty = selectedOrderQty[item.id] || 0;
                              return (
                                <div
                                  key={item.id}
                                  className={`p-2 rounded-xl border-2 flex items-center justify-between gap-2 ${
                                    qty > 0
                                      ? 'bg-emerald-50 border-emerald-500'
                                      : 'bg-stone-50 border-stone-200'
                                  }`}
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="text-xl shrink-0">{item.icon}</span>
                                    <div className="min-w-0">
                                      <div className="text-xs font-extrabold text-[#451A03] truncate">
                                        {item.nameVi}
                                      </div>
                                      <div className="text-[11px] font-bold text-amber-700 tabular-nums">
                                        {item.price} xu
                                      </div>
                                    </div>
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() => adjustOrderQty(item.id, -1)}
                                      disabled={qty === 0}
                                      aria-label={`Giảm ${item.nameVi}`}
                                      className="w-7 h-7 rounded-lg border border-stone-300 bg-white disabled:opacity-40 flex items-center justify-center cursor-pointer"
                                    >
                                      <Minus className="w-3.5 h-3.5" />
                                    </button>
                                    <span className="w-5 text-center text-xs font-extrabold tabular-nums">
                                      {qty}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => adjustOrderQty(item.id, 1)}
                                      aria-label={`Thêm ${item.nameVi}`}
                                      className="w-7 h-7 rounded-lg border border-emerald-600 bg-emerald-600 text-white flex items-center justify-center cursor-pointer"
                                    >
                                      <Plus className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          <button
                            type="button"
                            onClick={handleConfirmOrderTicket}
                            className="w-full min-h-[44px] py-2.5 rounded-xl border-2 border-[#451A03] bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-extrabold cursor-pointer flex items-center justify-center gap-2"
                          >
                            <Check className="w-4 h-4" />
                            Xác nhận Order → Sang Thu Ngân
                          </button>
                        </div>
                      )}

                      {/* STAGE 2: CASHIER POS */}
                      {stage === 'cashier' && (
                        <div className="space-y-3">
                          <h4 className="text-xs font-extrabold uppercase tracking-wider text-amber-800">
                            Bước 2 · Quầy Thu Ngân POS
                          </h4>

                          <div className="rounded-xl border-2 border-stone-300 bg-stone-50 p-3 space-y-1.5 text-xs tabular-nums">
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
                            <div className="border-t border-stone-300 pt-1.5 flex justify-between font-extrabold text-sm text-[#451A03]">
                              <span>Tổng hóa đơn</span>
                              <span>{order.totalPrice} xu</span>
                            </div>
                            <div className="flex justify-between font-extrabold text-emerald-800">
                              <span>Khách đưa tiền</span>
                              <span>{order.cashGiven} xu</span>
                            </div>
                          </div>

                          <div className="rounded-xl border-2 border-amber-400 bg-amber-50 p-3 text-center tabular-nums">
                            <div className="text-[11px] font-bold text-amber-800">Tiền thối lại bạn đang chọn</div>
                            <div className="text-2xl font-extrabold text-[#451A03] mt-0.5">
                              {enteredChange} xu
                            </div>
                            <div className="flex flex-wrap justify-center gap-1.5 mt-2.5">
                              {[1, 5, 10, 20].map((val) => (
                                <button
                                  key={val}
                                  type="button"
                                  onClick={() => {
                                    bridge.playClick();
                                    setEnteredChange((c) => Math.min(200, c + val));
                                  }}
                                  className="px-3 py-2 min-h-[40px] rounded-lg border-2 border-amber-500 bg-white hover:bg-amber-100 text-xs font-extrabold text-[#451A03] cursor-pointer tabular-nums"
                                >
                                  +{val} xu
                                </button>
                              ))}
                              <button
                                type="button"
                                onClick={() => {
                                  bridge.playClick();
                                  setEnteredChange(0);
                                }}
                                className="px-3 py-2 min-h-[40px] rounded-lg border-2 border-stone-300 bg-stone-100 hover:bg-stone-200 text-xs font-bold text-stone-700 cursor-pointer"
                              >
                                Về 0 xu
                              </button>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={handleConfirmCashier}
                            className="w-full min-h-[44px] py-2.5 rounded-xl border-2 border-[#451A03] bg-amber-500 hover:bg-amber-400 text-[#451A03] text-sm font-extrabold cursor-pointer flex items-center justify-center gap-2"
                          >
                            <Check className="w-4 h-4" />
                            Thu tiền & Gửi phiếu pha chế
                          </button>
                        </div>
                      )}

                      {/* STAGE 3: BARISTA BREW */}
                      {stage === 'brew' && (
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between">
                            <h4 className="text-xs font-extrabold uppercase tracking-wider text-orange-800">
                              Bước 3 · Pha Chế Theo Công Thức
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
                              <RotateCcw className="w-3 h-3" /> Làm lại khay
                            </button>
                          </div>

                          {/* Recipe Blueprint */}
                          <div className="rounded-xl border-2 border-stone-200 bg-stone-50 p-2.5 space-y-1.5">
                            <div className="text-[11px] font-bold text-stone-600">
                              Nhấn nguyên liệu đúng thứ tự từ trái sang phải:
                            </div>
                            <div className="flex flex-wrap items-center gap-1">
                              {expectedIngredients.map((ingId, idx) => {
                                const def = COFFEE_INGREDIENTS[ingId];
                                const filled = idx < trayIngredients.length;
                                const isNext = idx === trayIngredients.length;
                                return (
                                  <span
                                    key={`${ingId}_${idx}`}
                                    className={`px-2 py-1 rounded-lg text-[11px] font-extrabold border flex items-center gap-1 ${
                                      filled
                                        ? 'bg-emerald-600 border-emerald-800 text-white'
                                        : isNext
                                          ? 'bg-amber-200 border-[#451A03] text-[#451A03]'
                                          : 'bg-white border-stone-300 text-stone-500'
                                    }`}
                                  >
                                    <span>{def.icon}</span>
                                    <span>{def.shortLabel}</span>
                                  </span>
                                );
                              })}
                            </div>
                          </div>

                          {/* Ingredient Tray Picker */}
                          <div className="grid grid-cols-3 sm:grid-cols-4 gap-1.5">
                            {COFFEE_INGREDIENT_ORDER.map((ingId) => {
                              const def = COFFEE_INGREDIENTS[ingId];
                              return (
                                <button
                                  key={ingId}
                                  type="button"
                                  disabled={isBrewingAnim || trayIngredients.length >= expectedIngredients.length}
                                  onClick={() => handlePickIngredient(ingId)}
                                  className={`p-2 min-h-[44px] rounded-xl border-2 text-center transition-transform active:scale-95 disabled:opacity-50 cursor-pointer ${def.bgClass} ${def.borderClass}`}
                                >
                                  <div className="text-base leading-none">{def.icon}</div>
                                  <div className="text-[10px] font-extrabold mt-1 truncate">{def.shortLabel}</div>
                                </button>
                              );
                            })}
                          </div>

                          {isBrewingAnim && (
                            <div className="space-y-1">
                              <div className="h-3 w-full rounded-full bg-stone-200 overflow-hidden border border-stone-300">
                                <div
                                  className="h-full bg-gradient-to-r from-amber-500 to-emerald-500 transition-all duration-150"
                                  style={{ width: `${brewProgressPct}%` }}
                                />
                              </div>
                            </div>
                          )}

                          <button
                            type="button"
                            disabled={trayIngredients.length !== expectedIngredients.length || isBrewingAnim}
                            onClick={handleStartBrewing}
                            className="w-full min-h-[44px] py-2.5 rounded-xl border-2 border-[#451A03] bg-orange-500 hover:bg-orange-400 disabled:bg-stone-300 disabled:border-stone-400 disabled:text-stone-500 text-white text-sm font-extrabold cursor-pointer flex items-center justify-center gap-2"
                          >
                            <UtensilsCrossed className="w-4 h-4" />
                            {isBrewingAnim ? 'Đang pha chế...' : 'Pha chế & Lên khay phục vụ'}
                          </button>
                        </div>
                      )}

                      {/* STAGE 4: DELIVER */}
                      {stage === 'deliver' && (
                        <div className="space-y-3 py-1">
                          <h4 className="text-xs font-extrabold uppercase tracking-wider text-sky-800">
                            Bước 4 · Giao Món Tận Bàn
                          </h4>
                          <div className="rounded-xl border-2 border-emerald-400 bg-emerald-50 p-3.5 text-center space-y-2">
                            <div className="text-3xl">🛎️☕🥐</div>
                            <div className="text-sm font-extrabold text-emerald-950">
                              Khay món đã sẵn sàng cho {order.customerName}!
                            </div>
                            <p className="text-xs font-semibold text-emerald-900">
                              Hãy chạm trực tiếp vào <strong>Bàn {order.tableId}</strong> trên sơ đồ quán Cozy Brew bên trái để mang ra phục vụ khách.
                            </p>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
