import { GaragePartDef, GaragePartSlot, GarageVehicleConfig, Member } from '../types/b2ks';

export const GARAGE_SLOT_META: Record<
  GaragePartSlot,
  { label: string; icon: string; required: boolean; hint: string }
> = {
  chassis: {
    label: 'Khung gầm',
    icon: '🔩',
    required: true,
    hint: 'Quyết định chiều dài khung và dáng xe cơ bản'
  },
  body: {
    label: 'Thân vỏ & Cabin',
    icon: '🚘',
    required: true,
    hint: 'Phần vỏ ngoài, mui xe & kính chắn gió'
  },
  wheels: {
    label: 'Bộ 4 Bánh xe',
    icon: '🛞',
    required: true,
    hint: 'Chọn kiểu lốp thường, đua, địa hình hoặc Neon'
  },
  engine: {
    label: 'Động cơ',
    icon: '⚙️',
    required: true,
    hint: 'Tăng tốc độ chạy xe ngoài khu phố'
  },
  addon: {
    label: 'Phụ kiện độ',
    icon: '🚨',
    required: false,
    hint: 'Tùy chọn thêm cánh gió, đèn nóc hoặc phản lực'
  }
};

export const GARAGE_PARTS_CATALOG: GaragePartDef[] = [
  // 1. CHASSIS (min 35⭐)
  {
    id: 'ch_mini',
    slot: 'chassis',
    name: 'Khung Mini Compact',
    icon: '🐣',
    price: 35,
    styleTag: 'mini',
    lengthFactor: 0.88,
    seatHeight: 0.45,
    desc: 'Khung xe nhỏ gọn 4 bánh linh hoạt, dễ khởi đầu nhất.'
  },
  {
    id: 'ch_sedan',
    slot: 'chassis',
    name: 'Khung Sedan Gia Đình',
    icon: '🚗',
    price: 55,
    styleTag: 'sedan',
    lengthFactor: 1.0,
    seatHeight: 0.50,
    desc: 'Khung gầm cân đối êm ái, hợp với mọi mẫu cabin.'
  },
  {
    id: 'ch_offroad',
    slot: 'chassis',
    name: 'Khung Địa Hình 4x4',
    icon: '🚙',
    price: 80,
    styleTag: 'offroad',
    lengthFactor: 1.08,
    seatHeight: 0.68,
    desc: 'Gầm cao hầm hố chuyên vượt đồi dốc và địa hình.'
  },
  {
    id: 'ch_super',
    slot: 'chassis',
    name: 'Khung Siêu Xe Thấp',
    icon: '🏎️',
    price: 110,
    styleTag: 'super',
    lengthFactor: 1.14,
    seatHeight: 0.40,
    desc: 'Khung gầm thể thao rộng rãi chuẩn siêu xe.'
  },

  // 2. BODY / CABIN (min 25⭐)
  {
    id: 'bd_open',
    slot: 'body',
    name: 'Cabin Mui Trần',
    icon: '👒',
    price: 25,
    styleTag: 'open',
    enclosed: false,
    desc: 'Kiểu xe mui trần thoáng mát, nhìn rõ người lái.'
  },
  {
    id: 'bd_hatch',
    slot: 'body',
    name: 'Thân Hatchback Đô Thị',
    icon: '🚐',
    price: 40,
    styleTag: 'hatch',
    enclosed: true,
    desc: 'Cabin bo tròn dễ thương để dạo quanh khu phố.'
  },
  {
    id: 'bd_sport',
    slot: 'body',
    name: 'Thân Coupe Thể Thao',
    icon: '🏎️',
    price: 60,
    styleTag: 'sport',
    enclosed: true,
    desc: 'Kính chắn gió vát chéo mạnh mẽ kiểu xe đua.'
  },
  {
    id: 'bd_pickup',
    slot: 'body',
    name: 'Thân Bán Tải / Truck',
    icon: '🛻',
    price: 75,
    styleTag: 'pickup',
    enclosed: true,
    desc: 'Có thùng chở hàng phía sau cực kỳ cá tính.'
  },
  {
    id: 'bd_cyber',
    slot: 'body',
    name: 'Thân Cyber Tương Lai',
    icon: '🛸',
    price: 95,
    styleTag: 'cyber',
    enclosed: true,
    desc: 'Thiết kế góc cạnh tương lai kèm dải kính LED.'
  },

  // 3. WHEELS (min 20⭐)
  {
    id: 'wh_classic',
    slot: 'wheels',
    name: 'Bánh Chuẩn Đô Thị',
    icon: '🛞',
    price: 20,
    styleTag: 'classic',
    wheelRadius: 0.34,
    speedBonus: 0,
    desc: 'Bộ 4 bánh cao su tiêu chuẩn bền bỉ.'
  },
  {
    id: 'wh_sport',
    slot: 'wheels',
    name: 'Bánh Đua Mâm Bạc',
    icon: '⚙️',
    price: 40,
    styleTag: 'sport',
    wheelRadius: 0.36,
    speedBonus: 0.3,
    desc: 'Mâm thể thao nhẹ nhàng giúp xe lướt êm hơn (+0.3 tốc độ).'
  },
  {
    id: 'wh_monster',
    slot: 'wheels',
    name: 'Bánh Monster Khổng Lồ',
    icon: '🚜',
    price: 65,
    styleTag: 'monster',
    wheelRadius: 0.48,
    speedBonus: 0.35,
    desc: 'Lốp gai cỡ đại tạo dáng xe quái thú (+0.35 tốc độ).'
  },
  {
    id: 'wh_neon',
    slot: 'wheels',
    name: 'Bánh Phát Sáng Neon',
    icon: '✨',
    price: 85,
    styleTag: 'neon',
    wheelRadius: 0.38,
    speedBonus: 0.5,
    desc: 'Vành phát sáng rực rỡ vào buổi tối (+0.5 tốc độ).'
  },

  // 4. ENGINE (min 20⭐)
  {
    id: 'eng_eco',
    slot: 'engine',
    name: 'Động Cơ Phổ Thông',
    icon: '🔧',
    price: 20,
    styleTag: 'eco',
    speedBonus: 1.3,
    desc: 'Động cơ khởi đầu ổn định (+1.3 tốc độ).'
  },
  {
    id: 'eng_turbo',
    slot: 'engine',
    name: 'Động Cơ Turbo Đôi',
    icon: '⚡',
    price: 50,
    styleTag: 'turbo',
    speedBonus: 2.2,
    desc: 'Ống xả đôi mạnh mẽ tăng tốc vượt trội (+2.2 tốc độ).'
  },
  {
    id: 'eng_hyper',
    slot: 'engine',
    name: 'Động Cơ Siêu Thanh V8',
    icon: '🔥',
    price: 90,
    styleTag: 'hyper',
    speedBonus: 3.1,
    desc: 'Khối động cơ V8 đỉnh cao siêu nhanh (+3.1 tốc độ).'
  },

  // 5. ADDON (optional, 0..40⭐)
  {
    id: 'ad_none',
    slot: 'addon',
    name: 'Không Gắn Phụ Kiện',
    icon: '➖',
    price: 0,
    styleTag: 'none',
    desc: 'Giữ nguyên dáng xe gọn gàng tối giản.'
  },
  {
    id: 'ad_bumper',
    slot: 'addon',
    name: 'Cản Trước Địa Hình',
    icon: '🛡️',
    price: 15,
    styleTag: 'bumper',
    desc: 'Thanh thép bảo vệ đầu xe cứng cáp.'
  },
  {
    id: 'ad_spoiler',
    slot: 'addon',
    name: 'Cánh Gió Thể Thao',
    icon: '🪽',
    price: 25,
    styleTag: 'spoiler',
    desc: 'Cánh lướt gió gắn đuôi xe cực ngầu.'
  },
  {
    id: 'ad_lightbar',
    slot: 'addon',
    name: 'Đèn Nóc Tuần Tra',
    icon: '🚨',
    price: 35,
    styleTag: 'lightbar',
    desc: 'Dàn đèn nóc xanh-đỏ nhấp nháy nổi bật trên phố!'
  },
  {
    id: 'ad_rocket',
    slot: 'addon',
    name: 'Ống Phản Lực Mini',
    icon: '🚀',
    price: 40,
    styleTag: 'rocket',
    desc: 'Bộ ống xả phản lực trang trí phía sau.'
  }
];

export const GARAGE_PARTS_BY_ID: Record<string, GaragePartDef> = Object.fromEntries(
  GARAGE_PARTS_CATALOG.map((p) => [p.id, p])
);

export const GARAGE_SIZE_PRESETS: Array<{
  id: 'mini' | 'standard' | 'monster';
  label: string;
  icon: string;
  desc: string;
  lengthScale: number;
  heightScale: number;
  wheelScale: number;
}> = [
  {
    id: 'mini',
    label: 'Mini Nhỏ Gọn',
    icon: '🐣',
    desc: 'Ngắn & thấp nhỏ nhắn',
    lengthScale: 0.84,
    heightScale: 0.86,
    wheelScale: 0.82
  },
  {
    id: 'standard',
    label: 'Chuẩn Cân Đối',
    icon: '🚗',
    desc: 'Tỉ lệ chuẩn 100%',
    lengthScale: 1.0,
    heightScale: 1.0,
    wheelScale: 1.0
  },
  {
    id: 'monster',
    label: 'Khổng Lồ',
    icon: '🦖',
    desc: 'Thân dài, gầm cao, bánh to',
    lengthScale: 1.32,
    heightScale: 1.28,
    wheelScale: 1.42
  }
];

export const GARAGE_COLOR_PALETTE: string[] = [
  '#EF4444',
  '#3B82F6',
  '#F59E0B',
  '#10B981',
  '#8B5CF6',
  '#EC4899',
  '#06B6D4',
  '#F97316',
  '#1E293B',
  '#F8FAFC'
];

export const GARAGE_MAX_SAVED_VEHICLES = 5;

export function getGaragePart(id?: string | null): GaragePartDef | undefined {
  if (!id) return undefined;
  return GARAGE_PARTS_BY_ID[id];
}

export function clampVehicleScale(val: unknown, min: number, max: number, fallback = 1): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return fallback;
  return Math.round(Math.max(min, Math.min(max, num)) * 100) / 100;
}

export function createStarterVehicleConfig(name = 'Xe Gia Đình Đầu Tiên'): GarageVehicleConfig {
  return {
    id: `veh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    chassisId: 'ch_mini',
    bodyId: 'bd_open',
    wheelsId: 'wh_classic',
    engineId: 'eng_eco',
    addonId: 'ad_none',
    primaryColor: '#EF4444',
    accentColor: '#FACC15',
    lengthScale: 1.0,
    heightScale: 1.0,
    wheelScale: 1.0,
    createdAt: Date.now()
  };
}

export function normalizeGarageVehicleConfig(raw: unknown): GarageVehicleConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<GarageVehicleConfig>;
  const chassisId = GARAGE_PARTS_BY_ID[String(r.chassisId || '')]?.slot === 'chassis' ? String(r.chassisId) : 'ch_mini';
  const bodyId = GARAGE_PARTS_BY_ID[String(r.bodyId || '')]?.slot === 'body' ? String(r.bodyId) : 'bd_open';
  const wheelsId = GARAGE_PARTS_BY_ID[String(r.wheelsId || '')]?.slot === 'wheels' ? String(r.wheelsId) : 'wh_classic';
  const engineId = GARAGE_PARTS_BY_ID[String(r.engineId || '')]?.slot === 'engine' ? String(r.engineId) : 'eng_eco';
  const addonId = GARAGE_PARTS_BY_ID[String(r.addonId || '')]?.slot === 'addon' ? String(r.addonId) : 'ad_none';
  return {
    id: String(r.id || `veh_${Date.now()}`),
    name: String(r.name || 'Xe Tự Chế').trim().slice(0, 32) || 'Xe Tự Chế',
    chassisId,
    bodyId,
    wheelsId,
    engineId,
    addonId,
    primaryColor: /^#[0-9A-Fa-f]{6}$/.test(String(r.primaryColor || '')) ? String(r.primaryColor) : '#EF4444',
    accentColor: /^#[0-9A-Fa-f]{6}$/.test(String(r.accentColor || '')) ? String(r.accentColor) : '#FACC15',
    lengthScale: clampVehicleScale(r.lengthScale, 0.8, 1.45, 1.0),
    heightScale: clampVehicleScale(r.heightScale, 0.8, 1.4, 1.0),
    wheelScale: clampVehicleScale(r.wheelScale, 0.75, 1.5, 1.0),
    createdAt: Number(r.createdAt) || Date.now()
  };
}

export function isVehicleCompleteWithInventory(
  vehicle: GarageVehicleConfig | null | undefined,
  ownedParts: string[]
): boolean {
  if (!vehicle) return false;
  const ownedSet = new Set(ownedParts || []);
  const reqIds = [vehicle.chassisId, vehicle.bodyId, vehicle.wheelsId, vehicle.engineId];
  return reqIds.every((id) => Boolean(id && GARAGE_PARTS_BY_ID[id] && ownedSet.has(id)));
}

export function getActiveMemberVehicle(member: Pick<Member, 'garageVehicles' | 'activeVehicleId'> | null | undefined): GarageVehicleConfig | null {
  if (!member || !member.activeVehicleId || !Array.isArray(member.garageVehicles)) return null;
  const found = member.garageVehicles.find((v) => v.id === member.activeVehicleId);
  return found ? normalizeGarageVehicleConfig(found) : null;
}

export function getVehicleStats(vehicle: GarageVehicleConfig | null | undefined): {
  speedBonus: number;
  totalPrice: number;
  lengthLabel: string;
  sizeTag: string;
} {
  if (!vehicle) {
    return { speedBonus: 0, totalPrice: 0, lengthLabel: '1.0x', sizeTag: 'Chuẩn' };
  }
  const ch = getGaragePart(vehicle.chassisId);
  const bd = getGaragePart(vehicle.bodyId);
  const wh = getGaragePart(vehicle.wheelsId);
  const eng = getGaragePart(vehicle.engineId);
  const ad = getGaragePart(vehicle.addonId);

  const speedBonus = Math.round(((eng?.speedBonus || 1.3) + (wh?.speedBonus || 0)) * 10) / 10;
  const totalPrice = (ch?.price || 0) + (bd?.price || 0) + (wh?.price || 0) + (eng?.price || 0) + (ad?.price || 0);
  const avgScale = (vehicle.lengthScale + vehicle.heightScale + vehicle.wheelScale) / 3;
  const sizeTag = avgScale <= 0.91 ? 'Mini' : avgScale >= 1.2 ? 'Khổng lồ' : 'Chuẩn';
  return {
    speedBonus,
    totalPrice,
    lengthLabel: `${Math.round(vehicle.lengthScale * 100)}%`,
    sizeTag
  };
}

export function getVehicleVisualSignature(vehicle: GarageVehicleConfig | null | undefined, driving: boolean): string {
  if (!driving || !vehicle) return 'none';
  return [
    vehicle.chassisId,
    vehicle.bodyId,
    vehicle.wheelsId,
    vehicle.engineId,
    vehicle.addonId,
    vehicle.primaryColor,
    vehicle.accentColor,
    vehicle.lengthScale.toFixed(2),
    vehicle.heightScale.toFixed(2),
    vehicle.wheelScale.toFixed(2)
  ].join('|');
}

export function drawVehicleSidePreview2D(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  vehicle: GarageVehicleConfig,
  animSec = 0
) {
  ctx.clearRect(0, 0, w, h);

  // Studio floor gradient background
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0F172A');
  bg.addColorStop(0.7, '#1E293B');
  bg.addColorStop(0.71, '#334155');
  bg.addColorStop(1, '#1E293B');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle garage wall stripes + lift pillars
  ctx.fillStyle = 'rgba(255,255,255,0.05)';
  for (let gx = 16; gx < w; gx += 44) {
    ctx.fillRect(gx, 14, 2, h * 0.65);
  }
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(0, h * 0.72, w, 4);

  const ch = getGaragePart(vehicle.chassisId);
  const bd = getGaragePart(vehicle.bodyId);
  const wh = getGaragePart(vehicle.wheelsId);
  const eng = getGaragePart(vehicle.engineId);
  const ad = getGaragePart(vehicle.addonId);

  const lenFactor = (ch?.lengthFactor || 1.0) * vehicle.lengthScale;
  const htFactor = vehicle.heightScale;
  const whScale = vehicle.wheelScale;
  const isOffroad = ch?.styleTag === 'offroad';
  const isSuper = ch?.styleTag === 'super';

  const groundY = h * 0.80;
  const cx = w * 0.5;
  const bodyW = Math.round(148 * lenFactor);
  const wheelR = Math.round((wh?.wheelRadius || 0.34) * 58 * whScale);
  const rideLift = isOffroad ? 18 : isSuper ? 4 : 10;
  const chassisY = groundY - wheelR * 0.85 - rideLift * htFactor;
  const chassisH = Math.round((isSuper ? 22 : 26) * htFactor);
  const bodyTopY = chassisY - chassisH;

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(cx, groundY + 4, bodyW * 0.56, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  const bounceY = Math.sin(animSec * 4.5) * 1.3;
  ctx.save();
  ctx.translate(0, bounceY);

  // Addon: Rocket / Engine exhaust at rear (left side)
  if (eng?.styleTag === 'turbo' || eng?.styleTag === 'hyper' || ad?.styleTag === 'rocket') {
    const pipeY = bodyTopY + chassisH * 0.55;
    ctx.fillStyle = '#64748B';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.fillRect(cx - bodyW / 2 - 14, pipeY - 5, 16, 10);
    ctx.strokeRect(cx - bodyW / 2 - 14, pipeY - 5, 16, 10);
    if (ad?.styleTag === 'rocket' || eng?.styleTag === 'hyper') {
      const flameW = 10 + Math.sin(animSec * 24) * 4;
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(cx - bodyW / 2 - 14, pipeY - 4);
      ctx.lineTo(cx - bodyW / 2 - 14 - flameW, pipeY);
      ctx.lineTo(cx - bodyW / 2 - 14, pipeY + 4);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Hyper exposed engine block on hood
  if (eng?.styleTag === 'hyper') {
    ctx.fillStyle = '#CBD5E1';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.fillRect(cx + bodyW * 0.16, bodyTopY - 12, 26, 12);
    ctx.strokeRect(cx + bodyW * 0.16, bodyTopY - 12, 26, 12);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(cx + bodyW * 0.19, bodyTopY - 15, 20, 4);
  }

  // Main Chassis & Lower Hull
  ctx.fillStyle = vehicle.primaryColor;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(cx - bodyW / 2, bodyTopY, bodyW, chassisH, isSuper ? 10 : 7);
  ctx.fill();
  ctx.stroke();

  // Accent stripe
  ctx.fillStyle = vehicle.accentColor;
  ctx.fillRect(cx - bodyW / 2 + 6, bodyTopY + chassisH * 0.48, bodyW - 12, Math.max(4, Math.round(5 * htFactor)));

  // Body / Cabin shape
  const bodyTag = bd?.styleTag || 'open';
  const cabH = Math.round(32 * htFactor);
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 3;

  if (bodyTag === 'open') {
    // Low windshield + cute driver seat
    ctx.fillStyle = '#BAE6FD';
    ctx.beginPath();
    ctx.moveTo(cx + bodyW * 0.16, bodyTopY);
    ctx.lineTo(cx + bodyW * 0.04, bodyTopY - cabH * 0.65);
    ctx.lineTo(cx + bodyW * 0.10, bodyTopY - cabH * 0.65);
    ctx.lineTo(cx + bodyW * 0.22, bodyTopY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Seat headrest
    ctx.fillStyle = vehicle.accentColor;
    ctx.beginPath();
    ctx.roundRect(cx - bodyW * 0.18, bodyTopY - cabH * 0.48, 14, cabH * 0.48, 4);
    ctx.fill();
    ctx.stroke();
  } else if (bodyTag === 'pickup') {
    const cabW = bodyW * 0.42;
    ctx.fillStyle = vehicle.primaryColor;
    ctx.beginPath();
    ctx.roundRect(cx - cabW * 0.1, bodyTopY - cabH, cabW, cabH + 2, [10, 10, 0, 0]);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(cx + cabW * 0.05, bodyTopY - cabH + 6, cabW * 0.72, cabH * 0.56);
    ctx.strokeRect(cx + cabW * 0.05, bodyTopY - cabH + 6, cabW * 0.72, cabH * 0.56);
  } else if (bodyTag === 'sport' || bodyTag === 'cyber') {
    ctx.fillStyle = bodyTag === 'cyber' ? '#334155' : vehicle.primaryColor;
    ctx.beginPath();
    ctx.moveTo(cx - bodyW * 0.34, bodyTopY + 1);
    ctx.lineTo(cx - bodyW * 0.16, bodyTopY - cabH * (bodyTag === 'cyber' ? 0.95 : 0.85));
    ctx.lineTo(cx + bodyW * 0.12, bodyTopY - cabH * (bodyTag === 'cyber' ? 0.95 : 0.85));
    ctx.lineTo(cx + bodyW * 0.36, bodyTopY + 1);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = bodyTag === 'cyber' ? '#22D3EE' : '#BAE6FD';
    ctx.beginPath();
    ctx.moveTo(cx - bodyW * 0.22, bodyTopY - 4);
    ctx.lineTo(cx - bodyW * 0.12, bodyTopY - cabH * 0.68);
    ctx.lineTo(cx + bodyW * 0.09, bodyTopY - cabH * 0.68);
    ctx.lineTo(cx + bodyW * 0.25, bodyTopY - 4);
    ctx.closePath();
    ctx.fill();
  } else {
    // Hatch / standard roof
    const cabW = bodyW * 0.64;
    ctx.fillStyle = vehicle.primaryColor;
    ctx.beginPath();
    ctx.roundRect(cx - cabW * 0.52, bodyTopY - cabH, cabW, cabH + 2, [14, 14, 0, 0]);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#BAE6FD';
    ctx.beginPath();
    ctx.roundRect(cx - cabW * 0.38, bodyTopY - cabH + 6, cabW * 0.76, cabH * 0.58, 6);
    ctx.fill();
    ctx.strokeRect(cx - cabW * 0.38, bodyTopY - cabH + 6, cabW * 0.76, cabH * 0.58);
  }

  // Addon decorations
  if (ad?.styleTag === 'spoiler') {
    ctx.fillStyle = vehicle.accentColor;
    ctx.fillRect(cx - bodyW * 0.46, bodyTopY - 14, 6, 14);
    ctx.fillRect(cx - bodyW * 0.53, bodyTopY - 18, 22, 6);
    ctx.strokeRect(cx - bodyW * 0.53, bodyTopY - 18, 22, 6);
  } else if (ad?.styleTag === 'lightbar') {
    const roofTop = bodyTag === 'open' ? bodyTopY - cabH * 0.65 : bodyTopY - cabH;
    const flashBlue = Math.floor(animSec * 6) % 2 === 0;
    ctx.fillStyle = flashBlue ? '#3B82F6' : '#EF4444';
    ctx.beginPath();
    ctx.roundRect(cx - 12, roofTop - 9, 12, 8, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = flashBlue ? '#EF4444' : '#3B82F6';
    ctx.beginPath();
    ctx.roundRect(cx, roofTop - 9, 12, 8, 3);
    ctx.fill();
    ctx.stroke();
  } else if (ad?.styleTag === 'bumper') {
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.roundRect(cx + bodyW / 2 - 4, bodyTopY + 4, 12, chassisH - 2, 4);
    ctx.fill();
    ctx.stroke();
  }

  // Headlight & Taillight
  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(cx + bodyW / 2 - 3, bodyTopY + chassisH * 0.42, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(cx - bodyW / 2 + 3, bodyTopY + chassisH * 0.42, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // Wheels (drawn at groundY so resizing wheel slider visibly raises/grows wheels cleanly)
  const wheelOffset = bodyW * 0.31;
  [cx - wheelOffset, cx + wheelOffset].forEach((wx) => {
    const wy = groundY - wheelR;
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(animSec * 3.2);
    ctx.fillStyle = '#0F172A';
    ctx.strokeStyle = wh?.styleTag === 'neon' ? '#22D3EE' : '#1E293B';
    ctx.lineWidth = wh?.styleTag === 'neon' ? 3 : 2;
    ctx.beginPath();
    ctx.arc(0, 0, wheelR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = wh?.styleTag === 'neon' ? '#38BDF8' : wh?.styleTag === 'sport' ? vehicle.accentColor : '#E2E8F0';
    ctx.beginPath();
    ctx.arc(0, 0, wheelR * 0.55, 0, Math.PI * 2);
    ctx.fill();

    // Spokes
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 2;
    for (let s = 0; s < 4; s++) {
      const a = (s * Math.PI) / 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * wheelR * 0.2, Math.sin(a) * wheelR * 0.2);
      ctx.lineTo(Math.cos(a) * wheelR * 0.52, Math.sin(a) * wheelR * 0.52);
      ctx.stroke();
    }
    ctx.restore();
  });
}
