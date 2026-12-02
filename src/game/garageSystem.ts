import { GaragePartDef, GaragePartSlot, GarageVehicleConfig, Member } from '../types/b2ks';

export const GARAGE_SLOT_META: Record<
  GaragePartSlot,
  { label: string; icon: string; required: boolean; hint: string }
> = {
  chassis: {
    label: 'Khung gầm',
    icon: '🔩',
    required: true,
    hint: 'Quyết định chiều dài khung và dáng xe (Scooter 2 bánh hoặc ô tô 4 bánh)'
  },
  body: {
    label: 'Thân vỏ & Cabin',
    icon: '🚘',
    required: true,
    hint: 'Yếm xe, cabin, mui xe, kính chắn gió & thân vỏ ngoài'
  },
  wheels: {
    label: 'Bánh xe',
    icon: '🛞',
    required: true,
    hint: 'Tự động lắp 2 bánh với xe Scooter hoặc 4 bánh với ô tô'
  },
  engine: {
    label: 'Động cơ',
    icon: '⚙️',
    required: true,
    hint: 'Quyết định chi tiết ống xả, khối máy & tốc độ chạy phố'
  },
  addon: {
    label: 'Phụ kiện độ',
    icon: '🚨',
    required: false,
    hint: 'Cản trước, cánh gió, đèn nóc tuần tra hoặc phản lực'
  }
};

export const GARAGE_PARTS_CATALOG: GaragePartDef[] = [
  // 1. CHASSIS (min 35⭐)
  {
    id: 'ch_scooter',
    slot: 'chassis',
    name: 'Khung Scooter 2 Bánh',
    icon: '🛵',
    price: 35,
    styleTag: 'scooter',
    wheelCount: 2,
    lengthFactor: 0.78,
    seatHeight: 0.54,
    desc: 'Khung xe máy tay ga 2 bánh thanh thoát, sàn để chân phẳng & chỉ dùng đúng 2 bánh trước-sau!'
  },
  {
    id: 'ch_mini',
    slot: 'chassis',
    name: 'Khung Mini Compact',
    icon: '🐣',
    price: 35,
    styleTag: 'mini',
    wheelCount: 4,
    lengthFactor: 0.86,
    seatHeight: 0.45,
    desc: 'Khung ô tô nhỏ gọn bo tròn dễ thương 4 bánh, dễ khởi đầu nhất.'
  },
  {
    id: 'ch_sedan',
    slot: 'chassis',
    name: 'Khung Sedan Gia Đình',
    icon: '🚗',
    price: 55,
    styleTag: 'sedan',
    wheelCount: 4,
    lengthFactor: 1.03,
    seatHeight: 0.48,
    desc: 'Khung xe du lịch cân đối có mũi xe & cốp sau thanh lịch.'
  },
  {
    id: 'ch_offroad',
    slot: 'chassis',
    name: 'Khung Địa Hình 4x4',
    icon: '🚙',
    price: 80,
    styleTag: 'offroad',
    wheelCount: 4,
    lengthFactor: 1.08,
    seatHeight: 0.68,
    desc: 'Gầm nâng cao rõ rệt với phuộc lò xo giảm xóc & vè lốp hầm hố.'
  },
  {
    id: 'ch_super',
    slot: 'chassis',
    name: 'Khung Siêu Xe Thấp',
    icon: '🏎️',
    price: 110,
    styleTag: 'super',
    wheelCount: 4,
    lengthFactor: 1.16,
    seatHeight: 0.39,
    desc: 'Khung gầm siêu xe sát đất, có cánh chia gió trước & khuếch tán sau.'
  },

  // 2. BODY / CABIN (min 25⭐)
  {
    id: 'bd_scooter',
    slot: 'body',
    name: 'Thân Scooter Tay Ga',
    icon: '🛵',
    price: 25,
    styleTag: 'scooter',
    enclosed: false,
    desc: 'Yếm chắn gió trước, tay lái ghi-đông, gương chiếu hậu & yên đôi xe tay ga 2 bánh.'
  },
  {
    id: 'bd_open',
    slot: 'body',
    name: 'Cabin Mui Trần',
    icon: '👒',
    price: 25,
    styleTag: 'open',
    enclosed: false,
    desc: 'Kính chắn gió nghiêng thoáng mát, khung chống lật & ghế tựa thể thao.'
  },
  {
    id: 'bd_hatch',
    slot: 'body',
    name: 'Thân Hatchback Đô Thị',
    icon: '🚐',
    price: 40,
    styleTag: 'hatch',
    enclosed: true,
    desc: 'Cabin vòm cao rộng rãi, cửa sổ toàn cảnh & thanh giá nóc gia đình.'
  },
  {
    id: 'bd_sport',
    slot: 'body',
    name: 'Thân Coupe Thể Thao',
    icon: '🏎️',
    price: 60,
    styleTag: 'sport',
    enclosed: true,
    desc: 'Mui vát fastback khí động học, khe hút gió hông & mang cá sau.'
  },
  {
    id: 'bd_pickup',
    slot: 'body',
    name: 'Thân Bán Tải / Truck',
    icon: '🛻',
    price: 75,
    styleTag: 'pickup',
    enclosed: true,
    desc: 'Đầu cabin vuông mạnh mẽ kèm thùng chở hàng mở & thanh bảo vệ sau.'
  },
  {
    id: 'bd_cyber',
    slot: 'body',
    name: 'Thân Cyber Tương Lai',
    icon: '🛸',
    price: 95,
    styleTag: 'cyber',
    enclosed: true,
    desc: 'Thiết kế vát cạnh lăng trụ góc cạnh siêu viễn tưởng kèm dải kính LED.'
  },

  // 3. WHEELS (min 20⭐)
  {
    id: 'wh_scooter',
    slot: 'wheels',
    name: 'Bánh Đúc Scooter Nhanh',
    icon: '🛵',
    price: 20,
    styleTag: 'scooter',
    wheelRadius: 0.30,
    speedBonus: 0.25,
    desc: 'Vành đúc thể thao 3 chấu kèm phanh đĩa sắc nét cho xe gọn nhẹ (+0.25 tốc độ).'
  },
  {
    id: 'wh_classic',
    slot: 'wheels',
    name: 'Bánh Chuẩn Đô Thị',
    icon: '🛞',
    price: 20,
    styleTag: 'classic',
    wheelRadius: 0.34,
    speedBonus: 0,
    desc: 'Mâm chụp cổ điển kèm 5 ốc trục bánh sáng bóng bền bỉ.'
  },
  {
    id: 'wh_sport',
    slot: 'wheels',
    name: 'Bánh Đua Mâm Đa Chấu',
    icon: '⚙️',
    price: 40,
    styleTag: 'sport',
    wheelRadius: 0.36,
    speedBonus: 0.3,
    desc: 'Mâm 5 chấu kép khoe kẹp phanh đỏ rực giúp xe lướt êm (+0.3 tốc độ).'
  },
  {
    id: 'wh_monster',
    slot: 'wheels',
    name: 'Bánh Monster Gai Hầm Hố',
    icon: '🚜',
    price: 65,
    styleTag: 'monster',
    wheelRadius: 0.48,
    speedBonus: 0.35,
    desc: 'Lốp gai địa hình cỡ đại có viền ốc beadlock cực ngầu (+0.35 tốc độ).'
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
    desc: 'Vành sáng phát quang rực rỡ vòng ngoài vào buổi tối (+0.5 tốc độ).'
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
    desc: 'Khối máy êm ái có tản nhiệt & ống pô đơn gọn gàng (+1.3 tốc độ).'
  },
  {
    id: 'eng_turbo',
    slot: 'engine',
    name: 'Động Cơ Turbo Đôi',
    icon: '⚡',
    price: 50,
    styleTag: 'turbo',
    speedBonus: 2.2,
    desc: 'Két làm mát khí nạp & cặp ống xả kép mạ crom mạnh mẽ (+2.2 tốc độ).'
  },
  {
    id: 'eng_hyper',
    slot: 'engine',
    name: 'Động Cơ Siêu Thanh V8',
    icon: '🔥',
    price: 90,
    styleTag: 'hyper',
    speedBonus: 3.1,
    desc: 'Bộ tăng áp V8 nhô cao họng gió đỏ cùng 4 ống xả rực lửa (+3.1 tốc độ).'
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
    name: 'Cản Trước Bảo Vệ',
    icon: '🛡️',
    price: 15,
    styleTag: 'bumper',
    desc: 'Khung thép ống bảo vệ đầu xe & đèn trợ sáng cứng cáp.'
  },
  {
    id: 'ad_spoiler',
    slot: 'addon',
    name: 'Cánh Gió Thể Thao',
    icon: '🪽',
    price: 25,
    styleTag: 'spoiler',
    desc: 'Cánh lướt gió GT 2 chân trụ gắn đuôi xe cực ngầu.'
  },
  {
    id: 'ad_lightbar',
    slot: 'addon',
    name: 'Đèn Nóc Tuần Tra',
    icon: '🚨',
    price: 35,
    styleTag: 'lightbar',
    desc: 'Dàn đèn hiệu xanh-đỏ nhấp nháy nổi bật trên phố!'
  },
  {
    id: 'ad_rocket',
    slot: 'addon',
    name: 'Ống Phản Lực Mini',
    icon: '🚀',
    price: 40,
    styleTag: 'rocket',
    desc: 'Cặp động cơ đẩy phản lực phụt lửa trang trí phía sau.'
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

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

function validHex(val: unknown, fallback: string): string {
  const s = String(val || '').trim();
  return HEX_COLOR_RE.test(s) ? s : fallback;
}

export function getGaragePart(id?: string | null): GaragePartDef | undefined {
  if (!id) return undefined;
  return GARAGE_PARTS_BY_ID[id];
}

export function isScooterVehicle(vehicle: Partial<GarageVehicleConfig> | null | undefined): boolean {
  if (!vehicle) return false;
  const ch = getGaragePart(vehicle.chassisId);
  const bd = getGaragePart(vehicle.bodyId);
  return ch?.styleTag === 'scooter' || bd?.styleTag === 'scooter';
}

export function resolveVehicleColors(vehicle: Partial<GarageVehicleConfig> | null | undefined): {
  primaryColor: string;
  accentColor: string;
  chassisColor: string;
  bodyColor: string;
  wheelsColor: string;
  engineColor: string;
  addonColor: string;
} {
  const primaryColor = validHex(vehicle?.primaryColor, '#EF4444');
  const accentColor = validHex(vehicle?.accentColor, '#FACC15');
  return {
    primaryColor,
    accentColor,
    chassisColor: validHex(vehicle?.chassisColor, '#334155'),
    bodyColor: validHex(vehicle?.bodyColor, primaryColor),
    wheelsColor: validHex(vehicle?.wheelsColor, accentColor),
    engineColor: validHex(vehicle?.engineColor, '#CBD5E1'),
    addonColor: validHex(vehicle?.addonColor, accentColor)
  };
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
    accentColor: '#F59E0B',
    chassisColor: '#1E293B',
    bodyColor: '#EF4444',
    wheelsColor: '#F59E0B',
    engineColor: '#CBD5E1',
    addonColor: '#F59E0B',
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
  const primaryColor = validHex(r.primaryColor, '#EF4444');
  const accentColor = validHex(r.accentColor, '#F59E0B');
  return {
    id: String(r.id || `veh_${Date.now()}`),
    name: String(r.name || 'Xe Tự Chế').trim().slice(0, 32) || 'Xe Tự Chế',
    chassisId,
    bodyId,
    wheelsId,
    engineId,
    addonId,
    primaryColor,
    accentColor,
    chassisColor: validHex(r.chassisColor, '#1E293B'),
    bodyColor: validHex(r.bodyColor, primaryColor),
    wheelsColor: validHex(r.wheelsColor, accentColor),
    engineColor: validHex(r.engineColor, '#CBD5E1'),
    addonColor: validHex(r.addonColor, accentColor),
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
  wheelCount: 2 | 4;
} {
  if (!vehicle) {
    return { speedBonus: 0, totalPrice: 0, lengthLabel: '1.0x', sizeTag: 'Chuẩn', wheelCount: 4 };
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
    sizeTag,
    wheelCount: isScooterVehicle(vehicle) ? 2 : 4
  };
}

export function getVehicleVisualSignature(vehicle: GarageVehicleConfig | null | undefined, driving: boolean): string {
  if (!driving || !vehicle) return 'none';
  const c = resolveVehicleColors(vehicle);
  return [
    vehicle.chassisId,
    vehicle.bodyId,
    vehicle.wheelsId,
    vehicle.engineId,
    vehicle.addonId,
    c.chassisColor,
    c.bodyColor,
    c.wheelsColor,
    c.engineColor,
    c.addonColor,
    vehicle.lengthScale.toFixed(2),
    vehicle.heightScale.toFixed(2),
    vehicle.wheelScale.toFixed(2)
  ].join('|');
}

function drawDetailedWheel2D(
  ctx: CanvasRenderingContext2D,
  wx: number,
  wy: number,
  wheelR: number,
  whTag: string,
  wheelsColor: string,
  spinAngle: number
) {
  ctx.save();
  ctx.translate(wx, wy);
  ctx.rotate(spinAngle);

  // Monster knobby tire outer lugs
  if (whTag === 'monster') {
    ctx.fillStyle = '#0F172A';
    const lugs = 12;
    for (let i = 0; i < lugs; i++) {
      const a = (i / lugs) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.fillRect(-3.5, -wheelR - 3, 7, 5);
      ctx.restore();
    }
  }

  // Outer rubber tire
  ctx.fillStyle = '#111827';
  ctx.strokeStyle = whTag === 'neon' ? '#22D3EE' : '#020617';
  ctx.lineWidth = whTag === 'neon' ? 3 : 2;
  ctx.beginPath();
  ctx.arc(0, 0, wheelR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Tire sidewall ring
  ctx.strokeStyle = whTag === 'neon' ? wheelsColor : '#334155';
  ctx.lineWidth = whTag === 'neon' ? 2.4 : 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, wheelR * 0.78, 0, Math.PI * 2);
  ctx.stroke();

  // Colored Rim / Dish
  ctx.fillStyle = whTag === 'classic' ? wheelsColor : '#1E293B';
  ctx.beginPath();
  ctx.arc(0, 0, wheelR * 0.62, 0, Math.PI * 2);
  ctx.fill();

  // Brake rotor & caliper hint for sport/scooter wheels
  if (whTag === 'sport' || whTag === 'scooter') {
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.arc(0, 0, wheelR * 0.48, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(wheelR * 0.14, -wheelR * 0.34, wheelR * 0.22, wheelR * 0.28);
  }

  // Spokes by wheel style
  const spokeCount = whTag === 'scooter' ? 3 : whTag === 'sport' ? 6 : whTag === 'neon' ? 5 : 4;
  ctx.strokeStyle = wheelsColor;
  ctx.lineWidth = whTag === 'classic' ? 1.8 : 2.6;
  for (let s = 0; s < spokeCount; s++) {
    const a = (s * Math.PI * 2) / spokeCount;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * wheelR * 0.16, Math.sin(a) * wheelR * 0.16);
    ctx.lineTo(Math.cos(a) * wheelR * 0.58, Math.sin(a) * wheelR * 0.58);
    ctx.stroke();
  }

  // Lug studs for classic / monster
  if (whTag === 'classic' || whTag === 'monster') {
    ctx.fillStyle = '#E2E8F0';
    for (let b = 0; b < 5; b++) {
      const a = (b * Math.PI * 2) / 5;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * wheelR * 0.42, Math.sin(a) * wheelR * 0.42, 1.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Hub center cap
  ctx.fillStyle = whTag === 'neon' ? '#22D3EE' : '#F8FAFC';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(3, wheelR * 0.2), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();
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

  // Subtle garage bay grid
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
  const colors = resolveVehicleColors(vehicle);

  const chTag = ch?.styleTag || 'mini';
  const bdTag = bd?.styleTag || 'open';
  const whTag = wh?.styleTag || 'classic';
  const engTag = eng?.styleTag || 'eco';
  const adTag = ad?.styleTag || 'none';
  const isScooter = isScooterVehicle(vehicle);

  const lenFactor = (ch?.lengthFactor || 1.0) * vehicle.lengthScale;
  const htFactor = vehicle.heightScale;
  const whScale = vehicle.wheelScale;
  const groundY = h * 0.81;
  const cx = w * 0.5;
  const wheelR = Math.round((wh?.wheelRadius || (isScooter ? 0.30 : 0.34)) * 56 * whScale);
  const bounceY = Math.sin(animSec * 4.5) * 1.1;

  // ==================== BRANCH A: 2-WHEEL SCOOTER ====================
  if (isScooter) {
    const wheelSpan = Math.round(112 * lenFactor);
    const rearWX = cx - wheelSpan * 0.5;
    const frontWX = cx + wheelSpan * 0.5;
    const deckY = groundY - wheelR * 0.88 - 8 * htFactor;

    // Compact ground shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, groundY + 4, wheelSpan * 0.66, 7, 0, 0, Math.PI * 2);
    ctx.fill();

    // Draw strictly 2 inline wheels FIRST behind forks & fenders
    drawDetailedWheel2D(ctx, rearWX, groundY - wheelR, wheelR, whTag, colors.wheelsColor, animSec * 3.8);
    drawDetailedWheel2D(ctx, frontWX, groundY - wheelR, wheelR, whTag, colors.wheelsColor, animSec * 3.8);

    ctx.save();
    ctx.translate(0, bounceY);

    // Front telescopic fork & suspension arm
    ctx.strokeStyle = colors.chassisColor;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(frontWX, groundY - wheelR);
    ctx.lineTo(frontWX - 14, deckY - 38 * htFactor);
    ctx.stroke();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(frontWX - 2, groundY - wheelR - 4);
    ctx.lineTo(frontWX - 9, deckY - 18 * htFactor);
    ctx.stroke();

    // Front fender above front tire
    ctx.fillStyle = colors.bodyColor;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(frontWX, groundY - wheelR, wheelR + 6, Math.PI * 1.05, Math.PI * 1.85);
    ctx.lineWidth = 5;
    ctx.strokeStyle = colors.bodyColor;
    ctx.stroke();

    // Rear swingarm & spring shock absorber
    ctx.strokeStyle = colors.chassisColor;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx - 8, deckY);
    ctx.lineTo(rearWX, groundY - wheelR);
    ctx.stroke();
    ctx.strokeStyle = colors.addonColor;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(rearWX + 5, groundY - wheelR - 6);
    ctx.lineTo(rearWX + 14, deckY - 14 * htFactor);
    ctx.stroke();

    // Engine Exhaust Pipe(s) on right/left side
    ctx.fillStyle = colors.engineColor;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    const pipeLen = engTag === 'hyper' ? 38 : engTag === 'turbo' ? 32 : 26;
    ctx.beginPath();
    ctx.roundRect(rearWX - 8, groundY - wheelR - 5, pipeLen, 8, 4);
    ctx.fill();
    ctx.stroke();
    if (engTag === 'turbo' || engTag === 'hyper') {
      ctx.beginPath();
      ctx.roundRect(rearWX - 12, groundY - wheelR - 14, pipeLen - 4, 6, 3);
      ctx.fill();
      ctx.stroke();
    }
    if (engTag === 'hyper' || adTag === 'rocket') {
      const flameW = 10 + Math.sin(animSec * 24) * 4;
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(rearWX - 10, groundY - wheelR - 5);
      ctx.lineTo(rearWX - 10 - flameW, groundY - wheelR - 1);
      ctx.lineTo(rearWX - 10, groundY - wheelR + 3);
      ctx.closePath();
      ctx.fill();
    }

    // Step-through chassis floorboard
    ctx.fillStyle = colors.chassisColor;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(cx - wheelSpan * 0.25, deckY, wheelSpan * 0.56, 11 * htFactor, 4);
    ctx.fill();
    ctx.stroke();

    // Rear side fairing panel (bodyColor)
    ctx.fillStyle = colors.bodyColor;
    ctx.beginPath();
    ctx.moveTo(rearWX - 14, deckY - 14 * htFactor);
    ctx.quadraticCurveTo(rearWX + 12, deckY - 26 * htFactor, cx - 4, deckY - 12 * htFactor);
    ctx.lineTo(cx - 6, deckY + 2);
    ctx.lineTo(rearWX - 10, deckY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Curved Front Leg Shield & Apron (bodyColor)
    ctx.fillStyle = colors.bodyColor;
    ctx.beginPath();
    ctx.moveTo(cx + wheelSpan * 0.22, deckY + 3);
    ctx.lineTo(frontWX - 6, deckY - 34 * htFactor);
    ctx.lineTo(frontWX + 7, deckY - 28 * htFactor);
    ctx.quadraticCurveTo(frontWX + 9, deckY - 6, cx + wheelSpan * 0.30, deckY + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Handlebars & Grips & Windscreen
    const barX = frontWX - 13;
    const barY = deckY - 40 * htFactor;
    ctx.fillStyle = colors.bodyColor;
    ctx.beginPath();
    ctx.roundRect(barX - 7, barY - 6, 17, 10, 4);
    ctx.fill();
    ctx.stroke();
    // Mirror stem + mirror
    ctx.strokeStyle = '#94A3B8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(barX - 1, barY - 5);
    ctx.lineTo(barX - 6, barY - 17);
    ctx.stroke();
    ctx.fillStyle = '#BAE6FD';
    ctx.beginPath();
    ctx.ellipse(barX - 7, barY - 18, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (bdTag !== 'open') {
      // Mini clear windscreen
      ctx.fillStyle = bdTag === 'cyber' ? 'rgba(34,211,238,0.55)' : 'rgba(186,230,253,0.68)';
      ctx.beginPath();
      ctx.moveTo(barX + 5, barY - 4);
      ctx.lineTo(barX - 2, barY - 22 * htFactor);
      ctx.lineTo(barX + 4, barY - 22 * htFactor);
      ctx.lineTo(barX + 10, barY - 4);
      ctx.closePath();
      ctx.fill();
    }

    // Two-tone contoured saddle
    ctx.fillStyle = '#1E293B';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(rearWX - 2, deckY - 26 * htFactor, 44 * lenFactor, 11 * htFactor, 6);
    ctx.fill();
    ctx.stroke();

    // Hyper blower badge on step deck if hyper
    if (engTag === 'hyper') {
      ctx.fillStyle = colors.engineColor;
      ctx.fillRect(cx - 10, deckY - 13 * htFactor, 18, 9);
      ctx.strokeRect(cx - 10, deckY - 13 * htFactor, 18, 9);
    }

    // Addons adapted to 2-wheel Scooter
    if (adTag === 'bumper') {
      ctx.strokeStyle = colors.addonColor;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.roundRect(frontWX + 3, deckY - 24 * htFactor, 11, 20 * htFactor, 4);
      ctx.stroke();
    } else if (adTag === 'spoiler') {
      ctx.fillStyle = colors.addonColor;
      ctx.fillRect(rearWX - 16, deckY - 28 * htFactor, 16, 5);
      ctx.strokeRect(rearWX - 16, deckY - 28 * htFactor, 16, 5);
    } else if (adTag === 'lightbar') {
      const flashBlue = Math.floor(animSec * 6) % 2 === 0;
      ctx.fillStyle = flashBlue ? '#3B82F6' : '#EF4444';
      ctx.fillRect(rearWX - 13, deckY - 34 * htFactor, 12, 7);
      ctx.strokeRect(rearWX - 13, deckY - 34 * htFactor, 12, 7);
    } else if (adTag === 'rocket') {
      ctx.fillStyle = colors.addonColor;
      ctx.beginPath();
      ctx.roundRect(rearWX - 22, deckY - 20 * htFactor, 18, 10, 4);
      ctx.fill();
      ctx.stroke();
    }

    // Headlight & Taillight
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(frontWX + 7, deckY - 24 * htFactor, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(rearWX - 13, deckY - 16 * htFactor, 3.8, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();

    // Label badge bottom-left
    ctx.fillStyle = 'rgba(15,23,42,0.78)';
    ctx.beginPath();
    ctx.roundRect(8, 8, 92, 22, 7);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('🛵 SCOOTER · 2 BÁNH', 14, 23);
    return;
  }

  // ==================== BRANCH B: 4-WHEEL DIFFERENTIATED VEHICLES ====================
  const isOffroad = chTag === 'offroad';
  const isSuper = chTag === 'super';
  const isSedan = chTag === 'sedan';
  const isMini = chTag === 'mini';

  const bodyW = Math.round((isMini ? 132 : isSedan ? 158 : isSuper ? 168 : 156) * vehicle.lengthScale);
  const rideLift = (isOffroad ? 21 : isSuper ? 4 : isSedan ? 9 : 10) * htFactor;
  const chassisY = groundY - wheelR * 0.86 - rideLift;
  const chassisH = Math.round((isSuper ? 21 : isMini ? 28 : 25) * htFactor);
  const bodyTopY = chassisY - chassisH;
  const wheelOffset = bodyW * (isMini ? 0.31 : 0.33);

  // Ground shadow
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.ellipse(cx, groundY + 4, bodyW * 0.56, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(0, bounceY);

  // Offroad visible coil suspension struts + spare wheel at rear
  if (isOffroad) {
    [cx - wheelOffset, cx + wheelOffset].forEach((sx) => {
      ctx.strokeStyle = colors.chassisColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(sx, chassisY - 2);
      ctx.lineTo(sx, groundY - wheelR);
      ctx.stroke();
      ctx.strokeStyle = '#F59E0B';
      ctx.lineWidth = 2;
      for (let zig = 0; zig < 3; zig++) {
        const zy = chassisY + 4 + zig * 6;
        ctx.beginPath();
        ctx.moveTo(sx - 5, zy);
        ctx.lineTo(sx + 5, zy + 3);
        ctx.stroke();
      }
    });
    if (bdTag !== 'pickup') {
      // Rear spare wheel mounted on back
      ctx.fillStyle = '#111827';
      ctx.strokeStyle = '#020617';
      ctx.lineWidth = 2;
      ctx.fillRect(cx - bodyW / 2 - 9, bodyTopY + 3, 9, chassisH * 0.85);
      ctx.strokeRect(cx - bodyW / 2 - 9, bodyTopY + 3, 9, chassisH * 0.85);
    }
  }

  // Engine Exhausts (left / rear)
  const pipeY = bodyTopY + chassisH * 0.68;
  ctx.fillStyle = colors.engineColor;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2;
  if (engTag === 'eco') {
    ctx.fillRect(cx - bodyW / 2 - 10, pipeY - 3, 11, 6);
    ctx.strokeRect(cx - bodyW / 2 - 10, pipeY - 3, 11, 6);
  } else {
    ctx.fillRect(cx - bodyW / 2 - 15, pipeY - 5, 16, 10);
    ctx.strokeRect(cx - bodyW / 2 - 15, pipeY - 5, 16, 10);
    if (adTag === 'rocket' || engTag === 'hyper') {
      const flameW = 10 + Math.sin(animSec * 24) * 4;
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(cx - bodyW / 2 - 15, pipeY - 4);
      ctx.lineTo(cx - bodyW / 2 - 15 - flameW, pipeY);
      ctx.lineTo(cx - bodyW / 2 - 15, pipeY + 4);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Exposed Engine details on front hood
  if (engTag === 'turbo') {
    ctx.fillStyle = colors.engineColor;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.fillRect(cx + bodyW * 0.19, bodyTopY - 6, 20, 7);
    ctx.strokeRect(cx + bodyW * 0.19, bodyTopY - 6, 20, 7);
  } else if (engTag === 'hyper') {
    ctx.fillStyle = colors.engineColor;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2;
    ctx.fillRect(cx + bodyW * 0.16, bodyTopY - 14, 28, 14);
    ctx.strokeRect(cx + bodyW * 0.16, bodyTopY - 14, 28, 14);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(cx + bodyW * 0.18, bodyTopY - 18, 24, 5);
  }

  // Lower Chassis Sill & Bumpers (chassisColor)
  ctx.fillStyle = colors.chassisColor;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.roundRect(cx - bodyW / 2 - 3, chassisY - 6, bodyW + 6, 10, 4);
  ctx.fill();
  ctx.stroke();

  if (isSuper) {
    // Super front aerodynamic splitter + rear diffuser
    ctx.fillStyle = colors.chassisColor;
    ctx.beginPath();
    ctx.moveTo(cx + bodyW / 2 - 2, chassisY + 3);
    ctx.lineTo(cx + bodyW / 2 + 12, chassisY + 3);
    ctx.lineTo(cx + bodyW / 2 + 4, chassisY - 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  // Main Painted Lower Body (bodyColor)
  ctx.fillStyle = colors.bodyColor;
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  if (bdTag === 'cyber') {
    ctx.moveTo(cx - bodyW / 2, chassisY - 2);
    ctx.lineTo(cx - bodyW * 0.48, bodyTopY);
    ctx.lineTo(cx + bodyW * 0.44, bodyTopY + 5);
    ctx.lineTo(cx + bodyW * 0.52, chassisY - 2);
    ctx.closePath();
  } else if (isSuper) {
    ctx.moveTo(cx - bodyW / 2, chassisY - 2);
    ctx.lineTo(cx - bodyW * 0.46, bodyTopY);
    ctx.quadraticCurveTo(cx + bodyW * 0.25, bodyTopY - 2, cx + bodyW * 0.51, chassisY - 7);
    ctx.lineTo(cx + bodyW * 0.51, chassisY - 2);
    ctx.closePath();
  } else {
    ctx.roundRect(cx - bodyW / 2, bodyTopY, bodyW, chassisH, isMini ? 11 : 7);
  }
  ctx.fill();
  ctx.stroke();

  // Accent racing/trim strip + door handle
  ctx.fillStyle = colors.chassisColor;
  ctx.fillRect(cx - bodyW * 0.44, bodyTopY + chassisH * 0.54, bodyW * 0.88, Math.max(3, Math.round(4 * htFactor)));
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(cx - 2, bodyTopY + 5, 8, 3);

  // Wheel arch fender flares
  [cx - wheelOffset, cx + wheelOffset].forEach((wx) => {
    ctx.strokeStyle = isOffroad ? colors.chassisColor : '#0F172A';
    ctx.lineWidth = isOffroad ? 5 : 2.5;
    ctx.beginPath();
    ctx.arc(wx, groundY - wheelR, wheelR + 4, Math.PI * 1.05, Math.PI * 1.95);
    ctx.stroke();
  });

  // Cabin / Body Silhouette
  const cabH = Math.round((isMini ? 32 : isSuper ? 26 : 33) * htFactor);
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.8;

  if (bdTag === 'open') {
    ctx.fillStyle = '#BAE6FD';
    ctx.beginPath();
    ctx.moveTo(cx + bodyW * 0.16, bodyTopY);
    ctx.lineTo(cx + bodyW * 0.04, bodyTopY - cabH * 0.72);
    ctx.lineTo(cx + bodyW * 0.11, bodyTopY - cabH * 0.72);
    ctx.lineTo(cx + bodyW * 0.23, bodyTopY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = colors.chassisColor;
    ctx.beginPath();
    ctx.roundRect(cx - bodyW * 0.20, bodyTopY - cabH * 0.54, 15, cabH * 0.54, 4);
    ctx.fill();
    ctx.stroke();
  } else if (bdTag === 'pickup') {
    const cabW = bodyW * 0.40;
    ctx.fillStyle = colors.bodyColor;
    ctx.beginPath();
    ctx.roundRect(cx - cabW * 0.04, bodyTopY - cabH, cabW, cabH + 2, [10, 10, 0, 0]);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(cx + cabW * 0.12, bodyTopY - cabH + 6, cabW * 0.7, cabH * 0.56);
    ctx.strokeRect(cx + cabW * 0.12, bodyTopY - cabH + 6, cabW * 0.7, cabH * 0.56);
    // Open cargo rails + roll bar
    ctx.fillStyle = colors.chassisColor;
    ctx.fillRect(cx - bodyW * 0.47, bodyTopY - 8, bodyW * 0.43, 8);
    ctx.strokeRect(cx - bodyW * 0.47, bodyTopY - 8, bodyW * 0.43, 8);
    ctx.fillRect(cx - bodyW * 0.08, bodyTopY - cabH * 0.75, 6, cabH * 0.75);
  } else if (bdTag === 'cyber') {
    ctx.fillStyle = colors.bodyColor;
    ctx.beginPath();
    ctx.moveTo(cx - bodyW * 0.46, bodyTopY);
    ctx.lineTo(cx - bodyW * 0.06, bodyTopY - cabH);
    ctx.lineTo(cx + bodyW * 0.42, bodyTopY + 3);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#22D3EE';
    ctx.beginPath();
    ctx.moveTo(cx - bodyW * 0.24, bodyTopY - 3);
    ctx.lineTo(cx - bodyW * 0.05, bodyTopY - cabH * 0.78);
    ctx.lineTo(cx + bodyW * 0.26, bodyTopY - 2);
    ctx.closePath();
    ctx.fill();
  } else if (bdTag === 'sport') {
    ctx.fillStyle = colors.bodyColor;
    ctx.beginPath();
    ctx.moveTo(cx - bodyW * 0.38, bodyTopY + 1);
    ctx.lineTo(cx - bodyW * 0.16, bodyTopY - cabH * 0.88);
    ctx.lineTo(cx + bodyW * 0.12, bodyTopY - cabH * 0.88);
    ctx.lineTo(cx + bodyW * 0.34, bodyTopY + 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#BAE6FD';
    ctx.beginPath();
    ctx.moveTo(cx - bodyW * 0.24, bodyTopY - 4);
    ctx.lineTo(cx - bodyW * 0.12, bodyTopY - cabH * 0.68);
    ctx.lineTo(cx + bodyW * 0.09, bodyTopY - cabH * 0.68);
    ctx.lineTo(cx + bodyW * 0.24, bodyTopY - 4);
    ctx.closePath();
    ctx.fill();
  } else {
    // Hatch / Family Cabin with B-pillar & roof rack
    const cabW = bodyW * (isSedan ? 0.56 : 0.66);
    const cabLeft = isSedan ? cx - cabW * 0.56 : cx - cabW * 0.52;
    ctx.fillStyle = colors.bodyColor;
    ctx.beginPath();
    ctx.roundRect(cabLeft, bodyTopY - cabH, cabW, cabH + 2, [14, 14, 0, 0]);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#BAE6FD';
    ctx.beginPath();
    ctx.roundRect(cabLeft + 8, bodyTopY - cabH + 6, cabW - 16, cabH * 0.58, 6);
    ctx.fill();
    ctx.strokeRect(cabLeft + 8, bodyTopY - cabH + 6, cabW - 16, cabH * 0.58);
    // B-pillar
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(cabLeft + cabW * 0.48, bodyTopY - cabH + 6, 4, cabH * 0.58);
  }

  // Addon decorations using colors.addonColor
  if (adTag === 'spoiler') {
    ctx.fillStyle = colors.addonColor;
    ctx.fillRect(cx - bodyW * 0.46, bodyTopY - 15, 6, 15);
    ctx.fillRect(cx - bodyW * 0.54, bodyTopY - 19, 24, 6);
    ctx.strokeRect(cx - bodyW * 0.54, bodyTopY - 19, 24, 6);
  } else if (adTag === 'lightbar') {
    const roofTop = bdTag === 'open' ? bodyTopY - cabH * 0.72 : bodyTopY - cabH;
    const flashBlue = Math.floor(animSec * 6) % 2 === 0;
    ctx.fillStyle = colors.addonColor;
    ctx.fillRect(cx - 14, roofTop - 4, 28, 4);
    ctx.fillStyle = flashBlue ? '#3B82F6' : '#EF4444';
    ctx.beginPath();
    ctx.roundRect(cx - 12, roofTop - 11, 12, 8, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = flashBlue ? '#EF4444' : '#3B82F6';
    ctx.beginPath();
    ctx.roundRect(cx, roofTop - 11, 12, 8, 3);
    ctx.fill();
    ctx.stroke();
  } else if (adTag === 'bumper') {
    ctx.fillStyle = colors.addonColor;
    ctx.beginPath();
    ctx.roundRect(cx + bodyW / 2 - 4, bodyTopY + 3, 13, chassisH, 4);
    ctx.fill();
    ctx.stroke();
  } else if (adTag === 'rocket') {
    ctx.fillStyle = colors.addonColor;
    ctx.beginPath();
    ctx.roundRect(cx - bodyW * 0.55, bodyTopY - 11, 20, 11, 4);
    ctx.fill();
    ctx.stroke();
  }

  // Headlight & Taillight
  ctx.fillStyle = bdTag === 'cyber' ? '#22D3EE' : '#FEF08A';
  ctx.beginPath();
  ctx.arc(cx + bodyW / 2 - 3, bodyTopY + chassisH * 0.42, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(cx - bodyW / 2 + 3, bodyTopY + chassisH * 0.42, 4, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  // 4-Wheel preview shows 2 visible side wheels (+ 4-wheel badge)
  [cx - wheelOffset, cx + wheelOffset].forEach((wx) => {
    drawDetailedWheel2D(ctx, wx, groundY - wheelR, wheelR, whTag, colors.wheelsColor, animSec * 3.2);
  });

  // Top-left type badge
  ctx.fillStyle = 'rgba(15,23,42,0.78)';
  ctx.beginPath();
  ctx.roundRect(8, 8, 98, 22, 7);
  ctx.fill();
  ctx.fillStyle = '#38BDF8';
  ctx.font = 'bold 11px sans-serif';
  ctx.fillText(`${ch?.icon || '🚗'} ${chTag.toUpperCase()} · 4 BÁNH`, 14, 23);
}
