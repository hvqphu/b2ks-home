import { CoffeeCustomerOrder, CoffeeIngredientId, CoffeeMenuItem, CoffeeTableSlot } from '../types/b2ks';

export interface CoffeeIngredientDef {
  id: CoffeeIngredientId;
  label: string;
  shortLabel: string;
  icon: string;
  bgClass: string;
  borderClass: string;
}

export const COFFEE_INGREDIENTS: Record<CoffeeIngredientId, CoffeeIngredientDef> = {
  cup: {
    id: 'cup',
    label: 'Ly Sứ / Ly Đá',
    shortLabel: 'Ly',
    icon: '🥛',
    bgClass: 'bg-sky-50 text-sky-900',
    borderClass: 'border-sky-300',
  },
  plate: {
    id: 'plate',
    label: 'Đĩa Sứ Bánh',
    shortLabel: 'Đĩa',
    icon: '🍽️',
    bgClass: 'bg-stone-50 text-stone-900',
    borderClass: 'border-stone-300',
  },
  espresso: {
    id: 'espresso',
    label: 'Espresso Đậm Vị',
    shortLabel: 'Espresso',
    icon: '☕',
    bgClass: 'bg-amber-100 text-amber-950',
    borderClass: 'border-amber-400',
  },
  water: {
    id: 'water',
    label: 'Nước Tinh Khiết',
    shortLabel: 'Nước',
    icon: '💧',
    bgClass: 'bg-cyan-50 text-cyan-900',
    borderClass: 'border-cyan-300',
  },
  milk: {
    id: 'milk',
    label: 'Sữa Tươi Mát',
    shortLabel: 'Sữa tươi',
    icon: '🥛',
    bgClass: 'bg-slate-50 text-slate-900',
    borderClass: 'border-slate-300',
  },
  foam: {
    id: 'foam',
    label: 'Bọt Kem Mịn',
    shortLabel: 'Bọt sữa',
    icon: '☁️',
    bgClass: 'bg-orange-50 text-orange-950',
    borderClass: 'border-orange-300',
  },
  matcha: {
    id: 'matcha',
    label: 'Bột Matcha Nhật',
    shortLabel: 'Matcha',
    icon: '🍵',
    bgClass: 'bg-emerald-100 text-emerald-950',
    borderClass: 'border-emerald-400',
  },
  choco: {
    id: 'choco',
    label: 'Sốt Sô-cô-la',
    shortLabel: 'Choco',
    icon: '🍫',
    bgClass: 'bg-amber-200 text-amber-950',
    borderClass: 'border-amber-500',
  },
  caramel: {
    id: 'caramel',
    label: 'Sốt Caramel',
    shortLabel: 'Caramel',
    icon: '🍯',
    bgClass: 'bg-yellow-100 text-yellow-950',
    borderClass: 'border-yellow-400',
  },
  ice: {
    id: 'ice',
    label: 'Đá Viên Lạnh',
    shortLabel: 'Đá viên',
    icon: '🧊',
    bgClass: 'bg-blue-50 text-blue-900',
    borderClass: 'border-blue-300',
  },
  pastry: {
    id: 'pastry',
    label: 'Cốt Bánh Nướng',
    shortLabel: 'Cốt bánh',
    icon: '🥐',
    bgClass: 'bg-amber-50 text-amber-950',
    borderClass: 'border-amber-300',
  },
  butter: {
    id: 'butter',
    label: 'Bơ Pháp Thơm',
    shortLabel: 'Bơ thơm',
    icon: '🧈',
    bgClass: 'bg-yellow-50 text-yellow-900',
    borderClass: 'border-yellow-300',
  },
  cream: {
    id: 'cream',
    label: 'Kem Phô Mai',
    shortLabel: 'Kem cheese',
    icon: '🧀',
    bgClass: 'bg-orange-100 text-orange-950',
    borderClass: 'border-orange-400',
  },
};

export const COFFEE_INGREDIENT_ORDER: CoffeeIngredientId[] = [
  'cup',
  'plate',
  'espresso',
  'milk',
  'foam',
  'ice',
  'water',
  'matcha',
  'choco',
  'caramel',
  'pastry',
  'butter',
  'cream',
];

export const COFFEE_MENU: CoffeeMenuItem[] = [
  {
    id: 'espresso',
    nameVi: 'Espresso Nồng Nàn',
    nameEn: 'Classic Espresso',
    category: 'coffee',
    icon: '☕',
    accentColor: '#78350F',
    price: 15,
    ingredients: ['cup', 'espresso'],
    tagline: 'Tách cà phê rang xay nguyên chất thơm lừng',
  },
  {
    id: 'americano',
    nameVi: 'Americano Đá Mát',
    nameEn: 'Iced Americano',
    category: 'coffee',
    icon: '🧋',
    accentColor: '#92400E',
    price: 20,
    ingredients: ['cup', 'espresso', 'ice', 'water'],
    tagline: 'Cà phê đá thanh nhẹ giải nhiệt buổi chiều',
  },
  {
    id: 'latte',
    nameVi: 'Latte Bọt Sữa',
    nameEn: 'Creamy Latte',
    category: 'coffee',
    icon: '🥛',
    accentColor: '#B45309',
    price: 25,
    ingredients: ['cup', 'espresso', 'milk', 'foam'],
    tagline: 'Sữa tươi béo ngậy hòa quyện espresso mượt mà',
  },
  {
    id: 'caramel_macchiato',
    nameVi: 'Caramel Macchiato',
    nameEn: 'Caramel Macchiato',
    category: 'coffee',
    icon: '🍮',
    accentColor: '#D97706',
    price: 30,
    ingredients: ['cup', 'espresso', 'milk', 'caramel'],
    tagline: 'Sốt caramel vàng óng thơm dịu',
  },
  {
    id: 'mocha',
    nameVi: 'Mocha Sô-cô-la',
    nameEn: 'Choco Mocha',
    category: 'coffee',
    icon: '🍫',
    accentColor: '#7C2D12',
    price: 30,
    ingredients: ['cup', 'espresso', 'choco', 'milk'],
    tagline: 'Cà phê sô-cô-la ngọt ngào ấm áp',
  },
  {
    id: 'matcha_latte',
    nameVi: 'Matcha Latte Đá',
    nameEn: 'Iced Matcha Latte',
    category: 'tea',
    icon: '🍵',
    accentColor: '#15803D',
    price: 28,
    ingredients: ['cup', 'matcha', 'milk', 'ice'],
    tagline: 'Trà xanh Uji thanh mát cùng sữa tươi',
  },
  {
    id: 'croissant',
    nameVi: 'Bánh Sừng Bò Bơ',
    nameEn: 'Butter Croissant',
    category: 'pastry',
    icon: '🥐',
    accentColor: '#EA580C',
    price: 22,
    ingredients: ['plate', 'pastry', 'butter'],
    tagline: 'Bánh ngàn lớp giòn rụm thơm lừng bơ Pháp',
  },
  {
    id: 'choco_muffin',
    nameVi: 'Muffin Sô-cô-la',
    nameEn: 'Choco Muffin',
    category: 'pastry',
    icon: '🧁',
    accentColor: '#9A3412',
    price: 26,
    ingredients: ['plate', 'pastry', 'choco'],
    tagline: 'Bánh nướng mềm mịn nhân sô-cô-la chảy',
  },
  {
    id: 'cheese_cake',
    nameVi: 'Bánh Phô Mai Kem',
    nameEn: 'Velvet Cheesecake',
    category: 'pastry',
    icon: '🍰',
    accentColor: '#CA8A04',
    price: 32,
    ingredients: ['plate', 'pastry', 'cream'],
    tagline: 'Bánh phô mai tan chảy nhẹ nhàng cho buổi trà chiều',
  },
];

export const COFFEE_MENU_BY_ID: Record<string, CoffeeMenuItem> = Object.fromEntries(
  COFFEE_MENU.map((item) => [item.id, item])
);

// 4 indoor tables + 3 outdoor patio umbrella tables matching Cozy Brew floorplan
export const COFFEE_TABLES: CoffeeTableSlot[] = [
  { id: 1, label: 'Bàn 1 (Cửa sổ)', zone: 'indoor', xPct: 21, yPct: 58 },
  { id: 2, label: 'Bàn 2 (Thảm hoa)', zone: 'indoor', xPct: 37, yPct: 55 },
  { id: 3, label: 'Bàn 3 (Thảm hoa)', zone: 'indoor', xPct: 52, yPct: 62 },
  { id: 4, label: 'Bàn 4 (Sofa ấm)', zone: 'indoor', xPct: 68, yPct: 58 },
  { id: 5, label: 'Hiên 5 (Dù Cam)', zone: 'patio', xPct: 32, yPct: 84, umbrellaColor: '#EF4444' },
  { id: 6, label: 'Hiên 6 (Dù Xanh)', zone: 'patio', xPct: 52, yPct: 84, umbrellaColor: '#38BDF8' },
  { id: 7, label: 'Hiên 7 (Dù Vàng)', zone: 'patio', xPct: 72, yPct: 84, umbrellaColor: '#FACC15' },
];

const CUSTOMER_PROFILES = [
  { name: 'Chú Minh', avatar: '🧑‍💼', color: '#2563EB' },
  { name: 'Cô Lan', avatar: '👩‍🎨', color: '#EC4899' },
  { name: 'Bạn Tí', avatar: '🧒', color: '#16A34A' },
  { name: 'Bác Hùng', avatar: '👴', color: '#B45309' },
  { name: 'Chị Vy', avatar: '👩‍💻', color: '#7C3AED' },
  { name: 'Cô Thảo', avatar: '👩‍🍳', color: '#0D9488' },
  { name: 'Anh Khoa', avatar: '🧑‍🚀', color: '#EA580C' },
];

const MOOD_LINES = [
  'Quán hôm nay thơm mùi cà phê quá! Cho mình gọi món nhé:',
  'Mình đang chờ bạn ở bàn này, làm giúp mình phần này nha:',
  'Mình ghé Cozy Brew nghỉ chân chút, cho mình đặt:',
  'Hương bánh nướng tuyệt quá! Mình muốn gọi:',
];

export interface BaristaLevelInfo {
  level: number;
  title: string;
  badge: string;
  minXp: number;
  nextXp: number | null;
}

export const BARISTA_LEVELS: BaristaLevelInfo[] = [
  { level: 1, title: 'Thực Tập Sinh Mới', badge: '🌱', minXp: 0, nextXp: 40 },
  { level: 2, title: 'Nhân Viên Quầy Order', badge: '📋', minXp: 40, nextXp: 100 },
  { level: 3, title: 'Thợ Pha Chế Tập Sự', badge: '☕', minXp: 100, nextXp: 190 },
  { level: 4, title: 'Barista Chuyên Nghiệp', badge: '✨', minXp: 190, nextXp: 320 },
  { level: 5, title: 'Bậc Thầy Cozy Brew', badge: '🏆', minXp: 320, nextXp: null },
];

export function getBaristaLevelInfo(xp: number): BaristaLevelInfo {
  const safeXp = Math.max(0, Math.round(Number(xp) || 0));
  let chosen = BARISTA_LEVELS[0];
  for (const lvl of BARISTA_LEVELS) {
    if (safeXp >= lvl.minXp) chosen = lvl;
  }
  return chosen;
}

export function generateCoffeeOrder(orderSeq: number): CoffeeCustomerOrder {
  const cust = CUSTOMER_PROFILES[Math.floor(Math.random() * CUSTOMER_PROFILES.length)];
  const table = COFFEE_TABLES[Math.floor(Math.random() * COFFEE_TABLES.length)];
  const moodLine = MOOD_LINES[Math.floor(Math.random() * MOOD_LINES.length)];

  const drinks = COFFEE_MENU.filter((m) => m.category !== 'pastry');
  const pastries = COFFEE_MENU.filter((m) => m.category === 'pastry');

  const firstDrink = drinks[Math.floor(Math.random() * drinks.length)];
  const includePastry = Math.random() < 0.65;
  const items: Array<{ menuId: string; qty: number }> = [{ menuId: firstDrink.id, qty: 1 }];
  if (includePastry) {
    const pastry = pastries[Math.floor(Math.random() * pastries.length)];
    items.push({ menuId: pastry.id, qty: 1 });
  }

  const totalPrice = items.reduce((sum, it) => sum + (COFFEE_MENU_BY_ID[it.menuId]?.price || 0) * it.qty, 0);

  // Pick a clean realistic cash tendered amount so exact change is easy & fun
  const candidateNotes = [totalPrice, Math.ceil(totalPrice / 5) * 5 + 5, Math.ceil(totalPrice / 10) * 10, 50, 100].filter(
    (v) => v >= totalPrice && v <= 100
  );
  const cashGiven = candidateNotes[Math.floor(Math.random() * candidateNotes.length)] || totalPrice;
  const changeDue = Math.max(0, cashGiven - totalPrice);

  return {
    orderId: `ord_${Date.now()}_${orderSeq}_${Math.random().toString(36).slice(2, 5)}`,
    customerName: cust.name,
    customerAvatar: cust.avatar,
    customerColor: cust.color,
    tableId: table.id,
    items,
    totalPrice,
    cashGiven,
    changeDue,
    moodLine,
  };
}
