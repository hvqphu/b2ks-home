import { GaragePartDef, GaragePartSlot, GarageVehicleConfig, Member } from '../types/b2ks';

export const GARAGE_SLOT_META: Record<
  GaragePartSlot,
  { label: string; icon: string; required: boolean; hint: string }
> = {
  chassis: {
    label: 'Khung gầm',
    icon: '🔩',
    required: true,
    hint: 'Quyết định dáng xe: Scooter 2 bánh, Ô tô 4 bánh hoặc Khung bay không bánh'
  },
  body: {
    label: 'Thân vỏ & Cabin',
    icon: '🚘',
    required: true,
    hint: 'Yếm xe, cabin ô tô, hoặc khoang lái khí động học 2 cánh nhỏ cho xe bay'
  },
  wheels: {
    label: 'Bánh xe',
    icon: '🛞',
    required: true,
    hint: 'Lắp 2 bánh (Scooter) hoặc 4 bánh (Ô tô). Xe bay không dùng bánh xe!'
  },
  engine: {
    label: 'Động cơ',
    icon: '⚙️',
    required: true,
    hint: 'Khối máy & ống xả mặt đất, hoặc Động cơ đẩy Ion/Plasma hiện rõ cho xe bay'
  },
  addon: {
    label: 'Phụ kiện độ',
    icon: '🚨',
    required: false,
    hint: 'Cản trước, cánh gió, đèn nóc tuần tra hoặc ống phản lực phụ'
  }
};

export const GARAGE_PARTS_CATALOG: GaragePartDef[] = [
  // 1. CHASSIS (min 35⭐)
  {
    id: 'ch_scooter',
    slot: 'chassis',
    compat: 'scooter',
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
    compat: 'car',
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
    compat: 'car',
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
    compat: 'car',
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
    compat: 'car',
    name: 'Khung Siêu Xe Thấp',
    icon: '🏎️',
    price: 110,
    styleTag: 'super',
    wheelCount: 4,
    lengthFactor: 1.16,
    seatHeight: 0.36,
    desc: 'Khung gầm siêu xe sát đất, khoang lái thể thao hạ thấp với cánh chia gió & khuếch tán sau.'
  },
  {
    id: 'ch_skyframe',
    slot: 'chassis',
    compat: 'flying',
    name: 'Khung Bay Phản Trọng Lực',
    icon: '🛸',
    price: 130,
    styleTag: 'skyframe',
    wheelCount: 0,
    speedBonus: 1.4,
    lengthFactor: 1.04,
    seatHeight: 0.44,
    desc: 'Khung tàu lượn tối tân không cần bánh xe, trang bị đĩa đệm từ trường nâng gầm (+1.4 tốc độ).'
  },
  {
    id: 'ch_aerocraft',
    slot: 'chassis',
    compat: 'flying',
    name: 'Khung Chiến Cơ Titan V9',
    icon: '🚀',
    price: 240,
    styleTag: 'aerocraft',
    wheelCount: 0,
    speedBonus: 2.0,
    lengthFactor: 1.12,
    seatHeight: 0.42,
    desc: 'Khung hợp kim hàng không siêu nhẹ hai nẹp phản lực & vây mũi trước tối tân (+2.0 tốc độ).'
  },

  // 2. BODY / CABIN (min 25⭐)
  {
    id: 'bd_scooter',
    slot: 'body',
    compat: 'scooter',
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
    compat: 'car',
    name: 'Cabin Mui Trần',
    icon: '👒',
    price: 25,
    styleTag: 'open',
    enclosed: false,
    desc: 'Kính chắn gió nghiêng thoáng mát, khung chống lật & khoang ghế thể thao ôm người.'
  },
  {
    id: 'bd_hatch',
    slot: 'body',
    compat: 'car',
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
    compat: 'car',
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
    compat: 'car',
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
    compat: 'car',
    name: 'Thân Cyber Tương Lai',
    icon: '🛸',
    price: 95,
    styleTag: 'cyber',
    enclosed: true,
    desc: 'Thiết kế vát cạnh lăng trụ góc cạnh siêu viễn tưởng kèm dải kính LED.'
  },
  {
    id: 'bd_hoverjet',
    slot: 'body',
    compat: 'flying',
    name: 'Thân HoverJet 2 Cánh Nhỏ',
    icon: '🛩️',
    price: 120,
    styleTag: 'hoverjet',
    enclosed: true,
    speedBonus: 0.7,
    desc: 'Vỏ phi thuyền khí động học vuốt nhọn, vòm kính phi công trong suốt & 2 cánh nhỏ cân bằng (+0.7 tốc độ).'
  },
  {
    id: 'bd_starwing',
    slot: 'body',
    compat: 'flying',
    name: 'Thân StarWing Tối Tân',
    icon: '🛸',
    price: 230,
    styleTag: 'starwing',
    enclosed: true,
    speedBonus: 1.1,
    desc: 'Thân phản lực tương lai 2 cánh xuôi phát quang & khoang lái kính cong toàn cảnh (+1.1 tốc độ).'
  },

  // 3. WHEELS (min 20⭐)
  {
    id: 'wh_scooter',
    slot: 'wheels',
    compat: 'scooter',
    name: 'Bánh Đúc Scooter Nhanh',
    icon: '🛵',
    price: 20,
    styleTag: 'scooter',
    wheelRadius: 0.30,
    speedBonus: 0.25,
    desc: 'Vành đúc thể thao 3 chấu kèm phanh đĩa sắc nét cho xe tay ga 2 bánh (+0.25 tốc độ).'
  },
  {
    id: 'wh_classic',
    slot: 'wheels',
    compat: 'car',
    name: 'Bánh Chuẩn Đô Thị',
    icon: '🛞',
    price: 20,
    styleTag: 'classic',
    wheelRadius: 0.34,
    speedBonus: 0,
    desc: 'Mâm chụp cổ điển kèm 5 ốc trục bánh sáng bóng bền bỉ cho ô tô.'
  },
  {
    id: 'wh_sport',
    slot: 'wheels',
    compat: 'car',
    name: 'Bánh Đua Mâm Đa Chấu',
    icon: '⚙️',
    price: 40,
    styleTag: 'sport',
    wheelRadius: 0.36,
    speedBonus: 0.3,
    desc: 'Mâm 5 chấu kép khoe kẹp phanh đỏ rực giúp ô tô lướt êm (+0.3 tốc độ).'
  },
  {
    id: 'wh_monster',
    slot: 'wheels',
    compat: 'car',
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
    compat: 'car',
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
    compat: 'both',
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
    compat: 'both',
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
    compat: 'both',
    name: 'Động Cơ Siêu Thanh V8',
    icon: '🔥',
    price: 90,
    styleTag: 'hyper',
    speedBonus: 3.1,
    desc: 'Bộ tăng áp V8 nhô cao họng gió đỏ cùng 4 ống xả rực lửa (+3.1 tốc độ).'
  },
  {
    id: 'eng_ion',
    slot: 'engine',
    compat: 'flying',
    name: 'Động Cơ Đẩy Ion Kép',
    icon: '💠',
    price: 130,
    styleTag: 'ion',
    speedBonus: 1.0,
    desc: 'Cặp ống phản lực đẩy ion lộ thiên phía đuôi xe phát tia sáng xanh lam (+1.0 tốc độ).'
  },
  {
    id: 'eng_plasma',
    slot: 'engine',
    compat: 'flying',
    name: 'Động Cơ Phản Lực Plasma',
    icon: '🔥',
    price: 260,
    styleTag: 'plasma',
    speedBonus: 1.7,
    desc: 'Cụm 4 họng đẩy Plasma công suất cực đại phát luồng lửa tím rực rỡ (+1.7 tốc độ).'
  },

  // 5. ADDON (optional, 0..40⭐)
  {
    id: 'ad_none',
    slot: 'addon',
    compat: 'all',
    name: 'Không Gắn Phụ Kiện',
    icon: '➖',
    price: 0,
    styleTag: 'none',
    desc: 'Giữ nguyên dáng xe gọn gàng tối giản.'
  },
  {
    id: 'ad_bumper',
    slot: 'addon',
    compat: 'both',
    name: 'Cản Trước Bảo Vệ',
    icon: '🛡️',
    price: 15,
    styleTag: 'bumper',
    desc: 'Khung thép ống bảo vệ đầu xe & đèn trợ sáng cứng cáp.'
  },
  {
    id: 'ad_spoiler',
    slot: 'addon',
    compat: 'all',
    name: 'Cánh Gió Thể Thao',
    icon: '🪽',
    price: 25,
    styleTag: 'spoiler',
    desc: 'Cánh lướt gió GT 2 chân trụ (hoặc vây đuôi ổn định trên xe bay) cực ngầu.'
  },
  {
    id: 'ad_lightbar',
    slot: 'addon',
    compat: 'all',
    name: 'Đèn Nóc Tuần Tra',
    icon: '🚨',
    price: 35,
    styleTag: 'lightbar',
    desc: 'Dàn đèn hiệu xanh-đỏ nhấp nháy nổi bật trên phố & trên không!'
  },
  {
    id: 'ad_rocket',
    slot: 'addon',
    compat: 'all',
    name: 'Ống Phản Lực Mini',
    icon: '🚀',
    price: 40,
    styleTag: 'rocket',
    desc: 'Cặp động cơ đẩy phản lực tăng lực phụt lửa phía sau.'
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
  const wh = getGaragePart(vehicle.wheelsId);
  return ch?.compat === 'scooter' || bd?.compat === 'scooter' || wh?.compat === 'scooter';
}

export function isFlyingVehicle(vehicle: Partial<GarageVehicleConfig> | null | undefined): boolean {
  if (!vehicle) return false;
  if (vehicle.vehicleType === 'flying') return true;
  const ch = getGaragePart(vehicle.chassisId);
  const bd = getGaragePart(vehicle.bodyId);
  const eng = getGaragePart(vehicle.engineId);
  return ch?.compat === 'flying' || bd?.compat === 'flying' || eng?.compat === 'flying';
}

export function getGarageDraftVehicleType(
  vehicle: Partial<GarageVehicleConfig> | null | undefined
): 'scooter' | 'car' | 'flying' | null {
  if (!vehicle) return null;
  const ids = [vehicle.chassisId, vehicle.bodyId, vehicle.wheelsId, vehicle.engineId];
  let detected: 'scooter' | 'car' | 'flying' | null = null;
  for (const id of ids) {
    const p = getGaragePart(id);
    if (!p) continue;
    const c =
      p.compat ||
      (p.styleTag === 'scooter' ? 'scooter' : p.slot === 'engine' || p.slot === 'addon' ? 'both' : 'car');
    if (c === 'scooter' || c === 'car' || c === 'flying') {
      if (detected && detected !== c) return detected;
      detected = c;
    }
  }
  return detected;
}

export function isPartCompatibleWithVehicle(
  vehicle: Partial<GarageVehicleConfig> | null | undefined,
  partId: string
): boolean {
  const part = getGaragePart(partId);
  if (!part) return false;
  const pCompat = part.compat || 'both';
  if (pCompat === 'all') return true;
  if (!vehicle) return true;

  const draftType = getGarageDraftVehicleType(vehicle);
  if (part.slot === 'wheels' && draftType === 'flying') return false;

  const otherSlots: Array<keyof Pick<GarageVehicleConfig, 'chassisId' | 'bodyId' | 'wheelsId' | 'engineId' | 'addonId'>> = [
    'chassisId',
    'bodyId',
    'wheelsId',
    'engineId',
    'addonId'
  ];
  for (const key of otherSlots) {
    const slotName: GaragePartSlot =
      key === 'chassisId'
        ? 'chassis'
        : key === 'bodyId'
          ? 'body'
          : key === 'wheelsId'
            ? 'wheels'
            : key === 'engineId'
              ? 'engine'
              : 'addon';
    if (slotName === part.slot) continue;
    const existing = getGaragePart(vehicle[key]);
    if (!existing) continue;
    const exCompat = existing.compat || 'both';
    if (exCompat === 'all') continue;
    if (pCompat === 'both') {
      if (exCompat === 'flying') return false;
      continue;
    }
    if (exCompat === 'both') {
      if (pCompat === 'flying') return false;
      continue;
    }
    if (exCompat !== pCompat) {
      return false;
    }
  }
  return true;
}

export function isGarageConfigCompatible(vehicle: Partial<GarageVehicleConfig> | null | undefined): boolean {
  if (!vehicle) return false;
  const slots = [vehicle.chassisId, vehicle.bodyId, vehicle.wheelsId, vehicle.engineId, vehicle.addonId];
  let kind: 'scooter' | 'car' | 'flying' | null = null;
  let hasBothCompat = false;
  let hasWheels = false;
  for (const id of slots) {
    const p = getGaragePart(id);
    if (!p) continue;
    if (p.slot === 'wheels') hasWheels = true;
    const c = p.compat || 'both';
    if (c === 'all') continue;
    if (c === 'both') {
      hasBothCompat = true;
      continue;
    }
    if (c === 'scooter' || c === 'car' || c === 'flying') {
      if (kind && kind !== c) return false;
      kind = c;
    }
  }
  if (kind === 'flying' && (hasBothCompat || hasWheels)) return false;
  return true;
}

export function createBlankGarageVehicleDraft(name = 'Xe Tự Chế Mới'): GarageVehicleConfig {
  return {
    id: `veh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    chassisId: '',
    bodyId: '',
    wheelsId: '',
    engineId: '',
    addonId: '',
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

export function getGarageRolloutStatus(
  vehicle: Partial<GarageVehicleConfig> | null | undefined,
  ownedParts: string[]
): {
  ready: boolean;
  missingSlots: GaragePartSlot[];
  unownedSlots: GaragePartSlot[];
  incompatible: boolean;
  consumedPartIds: string[];
} {
  const ownedSet = new Set(ownedParts || []);
  const draftKind = getGarageDraftVehicleType(vehicle);
  const coreSlots: Array<{ slot: GaragePartSlot; key: keyof GarageVehicleConfig }> =
    draftKind === 'flying'
      ? [
          { slot: 'chassis', key: 'chassisId' },
          { slot: 'body', key: 'bodyId' },
          { slot: 'engine', key: 'engineId' }
        ]
      : [
          { slot: 'chassis', key: 'chassisId' },
          { slot: 'body', key: 'bodyId' },
          { slot: 'wheels', key: 'wheelsId' },
          { slot: 'engine', key: 'engineId' }
        ];
  const missingSlots: GaragePartSlot[] = [];
  const unownedSlots: GaragePartSlot[] = [];
  const consumedPartIds: string[] = [];

  for (const { slot, key } of coreSlots) {
    const partId = String(vehicle?.[key] || '');
    const part = getGaragePart(partId);
    if (!part || part.slot !== slot) {
      missingSlots.push(slot);
    } else {
      if (!ownedSet.has(part.id)) {
        unownedSlots.push(slot);
      } else {
        consumedPartIds.push(part.id);
      }
    }
  }

  const addonId = String(vehicle?.addonId || '');
  const addonPart = getGaragePart(addonId);
  if (addonPart && addonPart.slot === 'addon' && addonPart.styleTag !== 'none') {
    if (!ownedSet.has(addonPart.id)) {
      unownedSlots.push('addon');
    } else {
      consumedPartIds.push(addonPart.id);
    }
  }

  const incompatible = !isGarageConfigCompatible(vehicle);
  return {
    ready: missingSlots.length === 0 && unownedSlots.length === 0 && !incompatible,
    missingSlots,
    unownedSlots,
    incompatible,
    consumedPartIds
  };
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
    vehicleType: 'car',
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

export const VEHICLE_ENERGY_FULL_SECONDS = 15 * 60; // 100% energy = 15 minutes active driving
export const VEHICLE_ENERGY_DRAIN_PER_SEC = 100 / VEHICLE_ENERGY_FULL_SECONDS;

export function getVehicleEnergyPct(vehicle: Partial<GarageVehicleConfig> | null | undefined): number {
  if (!vehicle || typeof vehicle !== 'object') return 100;
  const raw = vehicle.energyPct;
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return 100;
  return Math.max(0, Math.min(100, raw));
}

export function getVehicleChargeSpec(
  vehicle: Partial<GarageVehicleConfig> | null | undefined,
  currentEnergyPct?: number
): {
  vehicleKind: 'scooter' | 'car' | 'flying';
  fullCostStars: number;
  fullDurationSec: number;
  costStars: number;
  durationSec: number;
} {
  const isFly = isFlyingVehicle(vehicle);
  const isScoot = !isFly && isScooterVehicle(vehicle);
  const fullCostStars = isFly ? 25 : isScoot ? 5 : 10;
  const fullDurationSec = isFly ? 25 : isScoot ? 5 : 10;
  const energy =
    typeof currentEnergyPct === 'number' && Number.isFinite(currentEnergyPct)
      ? Math.max(0, Math.min(100, currentEnergyPct))
      : getVehicleEnergyPct(vehicle);
  const missingRatio = Math.max(0, 100 - energy) / 100;
  const costStars = energy >= 99.9 ? 0 : Math.max(1, Math.round(fullCostStars * missingRatio));
  const durationSec = energy >= 99.9 ? 0 : Math.max(0.8, Number((fullDurationSec * missingRatio).toFixed(2)));
  return {
    vehicleKind: isFly ? 'flying' : isScoot ? 'scooter' : 'car',
    fullCostStars,
    fullDurationSec,
    costStars,
    durationSec
  };
}

export function normalizeGarageVehicleConfig(raw: unknown): GarageVehicleConfig | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Partial<GarageVehicleConfig>;
  const rawChassis = String(r.chassisId || '').trim();
  const rawBody = String(r.bodyId || '').trim();
  const rawWheels = String(r.wheelsId || '').trim();
  const rawEngine = String(r.engineId || '').trim();

  const knownChassis = GARAGE_PARTS_BY_ID[rawChassis]?.slot === 'chassis' ? GARAGE_PARTS_BY_ID[rawChassis] : undefined;
  const knownBody = GARAGE_PARTS_BY_ID[rawBody]?.slot === 'body' ? GARAGE_PARTS_BY_ID[rawBody] : undefined;
  const knownWheels = GARAGE_PARTS_BY_ID[rawWheels]?.slot === 'wheels' ? GARAGE_PARTS_BY_ID[rawWheels] : undefined;
  const knownEngine = GARAGE_PARTS_BY_ID[rawEngine]?.slot === 'engine' ? GARAGE_PARTS_BY_ID[rawEngine] : undefined;

  let chassisId = knownChassis ? knownChassis.id : 'ch_mini';
  let bodyId = knownBody ? knownBody.id : 'bd_open';
  let wheelsId = knownWheels ? knownWheels.id : '';
  let engineId = knownEngine ? knownEngine.id : 'eng_eco';
  let addonId = GARAGE_PARTS_BY_ID[String(r.addonId || '')]?.slot === 'addon' ? String(r.addonId) : 'ad_none';

  const hasFlyingHint =
    r.vehicleType === 'flying' ||
    knownChassis?.compat === 'flying' ||
    (!knownChassis &&
      (knownBody?.compat === 'flying' ||
        knownEngine?.compat === 'flying' ||
        /^ch_(sky|aero)/i.test(rawChassis) ||
        /^bd_(hover|star)/i.test(rawBody) ||
        /^eng_(ion|plasma)/i.test(rawEngine)));

  // Enforce coherent scooter vs flying vs car parts for finalized vehicles
  if (hasFlyingHint) {
    if (knownChassis?.compat !== 'flying') chassisId = 'ch_skyframe';
    if (knownBody?.compat !== 'flying') bodyId = 'bd_hoverjet';
    wheelsId = '';
    if (knownEngine?.compat !== 'flying') engineId = 'eng_ion';
    if (addonId === 'ad_bumper') addonId = 'ad_none';
  } else if (chassisId === 'ch_scooter') {
    bodyId = 'bd_scooter';
    wheelsId = 'wh_scooter';
    if (knownEngine?.compat === 'flying') engineId = 'eng_eco';
  } else {
    if (knownBody?.compat === 'scooter' || knownBody?.compat === 'flying') bodyId = 'bd_open';
    if (!wheelsId || wheelsId === 'wh_scooter') wheelsId = 'wh_classic';
    if (knownEngine?.compat === 'flying') engineId = 'eng_eco';
  }

  const vehicleType: 'car' | 'scooter' | 'flying' = hasFlyingHint
    ? 'flying'
    : chassisId === 'ch_scooter'
      ? 'scooter'
      : 'car';

  const primaryColor = validHex(r.primaryColor, '#EF4444');
  const accentColor = validHex(r.accentColor, '#F59E0B');
  const energyPct =
    typeof r.energyPct === 'number' && Number.isFinite(r.energyPct)
      ? Math.max(0, Math.min(100, Number(r.energyPct.toFixed(3))))
      : 100;
  return {
    id: String(r.id || `veh_${Date.now()}`),
    name: String(r.name || 'Xe Tự Chế').trim().slice(0, 32) || 'Xe Tự Chế',
    vehicleType,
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
    energyPct,
    createdAt: Number(r.createdAt) || Date.now()
  };
}

export function isBareFallbackFourWheelCar(v: Partial<GarageVehicleConfig> | null | undefined): boolean {
  if (!v || typeof v !== 'object') return false;
  return (
    v.chassisId === 'ch_mini' &&
    v.bodyId === 'bd_open' &&
    v.wheelsId === 'wh_classic' &&
    v.engineId === 'eng_eco' &&
    !v.vehicleType
  );
}

/**
 * Protects newer flying/scooter/custom vehicles against being overwritten by an older cached client
 * that normalized unknown part IDs into the bare 4-wheel fallback (`ch_mini` + `bd_open` + `wh_classic` + `eng_eco`).
 */
export function reconcileGarageVehicleLists(
  incomingList: GarageVehicleConfig[] | undefined | null,
  preservedList: GarageVehicleConfig[] | undefined | null
): GarageVehicleConfig[] {
  const incoming = Array.isArray(incomingList) ? incomingList : [];
  const preservedById = new Map<string, GarageVehicleConfig>();
  (Array.isArray(preservedList) ? preservedList : []).forEach((pv) => {
    if (pv && pv.id) preservedById.set(pv.id, pv);
  });

  return incoming
    .map((rawInc) => {
      if (!rawInc || typeof rawInc !== 'object') return null;
      const pv = rawInc.id ? preservedById.get(rawInc.id) : undefined;
      if (pv && isBareFallbackFourWheelCar(rawInc) && (isFlyingVehicle(pv) || isScooterVehicle(pv))) {
        return normalizeGarageVehicleConfig({
          ...rawInc,
          energyPct: typeof rawInc.energyPct === 'number' ? rawInc.energyPct : pv.energyPct,
          vehicleType: isFlyingVehicle(pv) ? 'flying' : 'scooter',
          chassisId: pv.chassisId,
          bodyId: pv.bodyId,
          wheelsId: pv.wheelsId,
          engineId: pv.engineId
        });
      }
      return normalizeGarageVehicleConfig(rawInc);
    })
    .filter((v): v is GarageVehicleConfig => Boolean(v))
    .slice(0, GARAGE_MAX_SAVED_VEHICLES);
}

export function isVehicleCompleteWithInventory(
  vehicle: GarageVehicleConfig | null | undefined,
  ownedParts: string[]
): boolean {
  return getGarageRolloutStatus(vehicle, ownedParts).ready;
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
  wheelCount: 0 | 2 | 4;
} {
  if (!vehicle) {
    return { speedBonus: 0, totalPrice: 0, lengthLabel: '1.0x', sizeTag: 'Chuẩn', wheelCount: 4 };
  }
  const ch = getGaragePart(vehicle.chassisId);
  const bd = getGaragePart(vehicle.bodyId);
  const wh = getGaragePart(vehicle.wheelsId);
  const eng = getGaragePart(vehicle.engineId);
  const ad = getGaragePart(vehicle.addonId);

  const speedBonus =
    Math.round(((ch?.speedBonus || 0) + (bd?.speedBonus || 0) + (wh?.speedBonus || 0) + (eng?.speedBonus || 1.3)) * 10) / 10;
  const totalPrice = (ch?.price || 0) + (bd?.price || 0) + (wh?.price || 0) + (eng?.price || 0) + (ad?.price || 0);
  const avgScale = (vehicle.lengthScale + vehicle.heightScale + vehicle.wheelScale) / 3;
  const sizeTag = avgScale <= 0.91 ? 'Mini' : avgScale >= 1.2 ? 'Khổng lồ' : 'Chuẩn';
  return {
    speedBonus,
    totalPrice,
    lengthLabel: `${Math.round(vehicle.lengthScale * 100)}%`,
    sizeTag,
    wheelCount: isFlyingVehicle(vehicle) ? 0 : isScooterVehicle(vehicle) ? 2 : 4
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

function adjustHexLuminance(hex: string, factor: number): string {
  const clean = validHex(hex, '#64748B').slice(1);
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const clampByte = (n: number) => Math.max(0, Math.min(255, Math.round(n)));
  const nr = factor >= 0 ? clampByte(r + (255 - r) * factor) : clampByte(r * (1 + factor));
  const ng = factor >= 0 ? clampByte(g + (255 - g) * factor) : clampByte(g * (1 + factor));
  const nb = factor >= 0 ? clampByte(b + (255 - b) * factor) : clampByte(b * (1 + factor));
  return `#${nr.toString(16).padStart(2, '0')}${ng.toString(16).padStart(2, '0')}${nb.toString(16).padStart(2, '0')}`;
}

function makeMetallicPaintGrad(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  baseHex: string
): CanvasGradient {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, adjustHexLuminance(baseHex, 0.36));
  g.addColorStop(0.28, adjustHexLuminance(baseHex, 0.08));
  g.addColorStop(0.65, baseHex);
  g.addColorStop(1, adjustHexLuminance(baseHex, -0.34));
  return g;
}

function drawCoilSpring2D(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  coils: number,
  width: number,
  springColor: string,
  rodColor = '#CBD5E1'
) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ang = Math.atan2(dy, dx);

  ctx.save();
  ctx.translate(x1, y1);
  ctx.rotate(ang);

  // Inner damper piston shaft
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(len, 0);
  ctx.stroke();
  ctx.strokeStyle = rodColor;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(len, 0);
  ctx.stroke();

  // Outer helical coil turns
  const start = len * 0.16;
  const span = len * 0.68;
  const step = span / coils;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let i = 0; i < coils; i++) {
    const px = start + i * step;
    const nx = start + (i + 0.5) * step;
    const ex = start + (i + 1) * step;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.moveTo(px, -width);
    ctx.lineTo(nx, width);
    ctx.lineTo(ex, -width);
    ctx.stroke();

    ctx.strokeStyle = springColor;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(px, -width);
    ctx.lineTo(nx, width);
    ctx.lineTo(ex, -width);
    ctx.stroke();
  }

  // Spring end caps
  ctx.fillStyle = '#334155';
  ctx.fillRect(start - 3, -width - 1, 4, width * 2 + 2);
  ctx.fillRect(start + span - 1, -width - 1, 4, width * 2 + 2);
  ctx.restore();
}

export function drawDetailedWheel2D(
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

  // Neon ambient glow aura (static radial behind tire)
  if (whTag === 'neon') {
    const aura = ctx.createRadialGradient(0, 0, wheelR * 0.5, 0, 0, wheelR * 1.28);
    aura.addColorStop(0, 'rgba(34,211,238,0)');
    aura.addColorStop(0.65, `${wheelsColor}55`);
    aura.addColorStop(1, 'rgba(34,211,238,0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 0, wheelR * 1.28, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.save();
  ctx.rotate(spinAngle);

  // Outer rubber tread blocks
  if (whTag === 'monster') {
    const lugs = 14;
    for (let i = 0; i < lugs; i++) {
      const a = (i / lugs) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = '#090D16';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(-wheelR * 0.14, -wheelR - 3.6, wheelR * 0.28, 5.5, 1.5);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else {
    // Subtle street tire tread notches
    const notches = 16;
    ctx.fillStyle = '#020617';
    for (let i = 0; i < notches; i++) {
      const a = (i / notches) * Math.PI * 2;
      ctx.save();
      ctx.rotate(a);
      ctx.fillRect(-1.3, -wheelR - 1.2, 2.6, 2.5);
      ctx.restore();
    }
  }

  // Outer sculpted rubber tire carcass
  const tireGrad = ctx.createRadialGradient(-wheelR * 0.2, -wheelR * 0.25, wheelR * 0.4, 0, 0, wheelR);
  tireGrad.addColorStop(0, '#334155');
  tireGrad.addColorStop(0.65, '#111827');
  tireGrad.addColorStop(1, '#020617');
  ctx.fillStyle = tireGrad;
  ctx.strokeStyle = whTag === 'neon' ? '#22D3EE' : '#020617';
  ctx.lineWidth = whTag === 'neon' ? 2.6 : 1.8;
  ctx.beginPath();
  ctx.arc(0, 0, wheelR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Sidewall detail rings (whitewall for classic, beadlock ring for monster, neon ring for neon)
  if (whTag === 'classic') {
    ctx.strokeStyle = '#F1F5F9';
    ctx.lineWidth = Math.max(2, wheelR * 0.08);
    ctx.beginPath();
    ctx.arc(0, 0, wheelR * 0.77, 0, Math.PI * 2);
    ctx.stroke();
  } else if (whTag === 'monster') {
    ctx.strokeStyle = wheelsColor;
    ctx.lineWidth = Math.max(2.2, wheelR * 0.09);
    ctx.beginPath();
    ctx.arc(0, 0, wheelR * 0.68, 0, Math.PI * 2);
    ctx.stroke();
    // Beadlock perimeter bolts
    ctx.fillStyle = '#F8FAFC';
    for (let b = 0; b < 10; b++) {
      const a = (b * Math.PI * 2) / 10;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * wheelR * 0.68, Math.sin(a) * wheelR * 0.68, Math.max(1.2, wheelR * 0.045), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (whTag === 'neon') {
    ctx.strokeStyle = wheelsColor;
    ctx.lineWidth = Math.max(2.5, wheelR * 0.1);
    ctx.beginPath();
    ctx.arc(0, 0, wheelR * 0.78, 0, Math.PI * 2);
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(0, 0, wheelR * 0.80, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Inner alloy wheel barrel
  const barrelGrad = ctx.createRadialGradient(0, 0, wheelR * 0.12, 0, 0, wheelR * 0.63);
  barrelGrad.addColorStop(0, '#0F172A');
  barrelGrad.addColorStop(1, '#1E293B');
  ctx.fillStyle = barrelGrad;
  ctx.beginPath();
  ctx.arc(0, 0, wheelR * 0.63, 0, Math.PI * 2);
  ctx.fill();

  // Drilled Brake Rotor + Caliper (sport / scooter / neon)
  if (whTag === 'sport' || whTag === 'scooter' || whTag === 'neon') {
    const rotorGrad = ctx.createRadialGradient(0, 0, wheelR * 0.15, 0, 0, wheelR * 0.52);
    rotorGrad.addColorStop(0, '#64748B');
    rotorGrad.addColorStop(0.55, '#CBD5E1');
    rotorGrad.addColorStop(1, '#94A3B8');
    ctx.fillStyle = rotorGrad;
    ctx.beginPath();
    ctx.arc(0, 0, wheelR * 0.50, 0, Math.PI * 2);
    ctx.fill();

    // Rotor cooling drill holes
    ctx.fillStyle = '#334155';
    for (let d = 0; d < 8; d++) {
      const a = (d / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * wheelR * 0.37, Math.sin(a) * wheelR * 0.37, Math.max(0.9, wheelR * 0.035), 0, Math.PI * 2);
      ctx.fill();
    }

    // Performance Brake Caliper (fixed relative to wheel spin below, or rotating inside barrel)
    ctx.fillStyle = whTag === 'neon' ? '#06B6D4' : '#DC2626';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(wheelR * 0.15, -wheelR * 0.38, wheelR * 0.28, wheelR * 0.32, 3);
    ctx.fill();
    ctx.stroke();
  }

  // Rim Dish & Sculpted Spokes
  if (whTag === 'classic') {
    const dishGrad = makeMetallicPaintGrad(ctx, -wheelR * 0.5, -wheelR * 0.5, wheelR * 0.5, wheelR * 0.5, wheelsColor);
    ctx.fillStyle = dishGrad;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, wheelR * 0.60, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Chrome baby-moon inner dome
    const capGrad = ctx.createRadialGradient(-wheelR * 0.1, -wheelR * 0.1, 1, 0, 0, wheelR * 0.35);
    capGrad.addColorStop(0, '#FFFFFF');
    capGrad.addColorStop(0.55, '#CBD5E1');
    capGrad.addColorStop(1, '#64748B');
    ctx.fillStyle = capGrad;
    ctx.beginPath();
    ctx.arc(0, 0, wheelR * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (whTag === 'sport') {
    // 5 Split-Y Alloy Racing Spokes
    const spokeColor = makeMetallicPaintGrad(ctx, -wheelR * 0.5, -wheelR * 0.5, wheelR * 0.5, wheelR * 0.5, wheelsColor);
    for (let s = 0; s < 5; s++) {
      const a = (s * Math.PI * 2) / 5;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = spokeColor;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-2, wheelR * 0.16);
      ctx.lineTo(-4.5, wheelR * 0.58);
      ctx.lineTo(-1, wheelR * 0.58);
      ctx.lineTo(0, wheelR * 0.34);
      ctx.lineTo(1, wheelR * 0.58);
      ctx.lineTo(4.5, wheelR * 0.58);
      ctx.lineTo(2, wheelR * 0.16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (whTag === 'scooter') {
    // Tri-blade flared cast scooter wheel spokes
    const triColor = makeMetallicPaintGrad(ctx, -wheelR * 0.5, -wheelR * 0.5, wheelR * 0.5, wheelR * 0.5, wheelsColor);
    for (let s = 0; s < 3; s++) {
      const a = (s * Math.PI * 2) / 3;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = triColor;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-3.2, wheelR * 0.16);
      ctx.quadraticCurveTo(3, wheelR * 0.36, -1.5, wheelR * 0.59);
      ctx.lineTo(4.8, wheelR * 0.59);
      ctx.quadraticCurveTo(7, wheelR * 0.36, 3.2, wheelR * 0.16);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  } else if (whTag === 'neon') {
    // 5 Swept Turbine Blades
    for (let s = 0; s < 5; s++) {
      const a = (s * Math.PI * 2) / 5;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = wheelsColor;
      ctx.beginPath();
      ctx.moveTo(-2, wheelR * 0.18);
      ctx.quadraticCurveTo(5, wheelR * 0.4, 4, wheelR * 0.6);
      ctx.lineTo(-2.5, wheelR * 0.58);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  } else {
    // Monster heavy-duty 6-spoke forged spokes
    for (let s = 0; s < 6; s++) {
      const a = (s * Math.PI * 2) / 6;
      ctx.save();
      ctx.rotate(a);
      ctx.fillStyle = makeMetallicPaintGrad(ctx, -4, 0, 4, wheelR * 0.6, wheelsColor);
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.roundRect(-2.6, wheelR * 0.16, 5.2, wheelR * 0.43, 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
  }

  // Rim outer flange lip
  ctx.strokeStyle = adjustHexLuminance(wheelsColor, 0.25);
  ctx.lineWidth = Math.max(1.5, wheelR * 0.06);
  ctx.beginPath();
  ctx.arc(0, 0, wheelR * 0.60, 0, Math.PI * 2);
  ctx.stroke();

  // Center Axle Lug Bolts & Cap
  ctx.fillStyle = '#E2E8F0';
  for (let b = 0; b < 5; b++) {
    const a = (b * Math.PI * 2) / 5;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * wheelR * 0.26, Math.sin(a) * wheelR * 0.26, Math.max(1.1, wheelR * 0.045), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = whTag === 'neon' ? '#22D3EE' : '#F8FAFC';
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(3, wheelR * 0.17), 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.restore();

  // Subtle top specular highlight across tire/rim (unrotated so it matches overhead studio light)
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = Math.max(1.4, wheelR * 0.05);
  ctx.beginPath();
  ctx.arc(0, 0, wheelR * 0.88, Math.PI * 1.15, Math.PI * 1.78);
  ctx.stroke();

  ctx.restore();
}

export function drawVehicleSidePreview2D(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  vehicle: GarageVehicleConfig,
  animSec = 0,
  unownedSlots?: Partial<Record<GaragePartSlot, boolean>>
) {
  ctx.clearRect(0, 0, w, h);

  // Studio garage backdrop with floor reflection & safety stripe
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0B1120');
  bg.addColorStop(0.55, '#1E293B');
  bg.addColorStop(0.74, '#334155');
  bg.addColorStop(1, '#0F172A');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const spotGrad = ctx.createRadialGradient(w * 0.5, h * 0.15, 10, w * 0.5, h * 0.48, w * 0.58);
  spotGrad.addColorStop(0, 'rgba(186, 230, 253, 0.16)');
  spotGrad.addColorStop(0.6, 'rgba(56, 189, 248, 0.06)');
  spotGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = spotGrad;
  ctx.fillRect(0, 0, w, h);

  ctx.strokeStyle = 'rgba(255,255,255,0.06)';
  ctx.lineWidth = 1;
  for (let gx = 20; gx < w; gx += 46) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h * 0.74);
    ctx.stroke();
  }
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(0, h * 0.74, w, 3);

  const ch = getGaragePart(vehicle.chassisId);
  const bd = getGaragePart(vehicle.bodyId);
  const wh = getGaragePart(vehicle.wheelsId);
  const eng = getGaragePart(vehicle.engineId);
  const ad = getGaragePart(vehicle.addonId);
  const colors = resolveVehicleColors(vehicle);

  const hasCh = Boolean(ch && ch.slot === 'chassis');
  const hasBd = Boolean(bd && bd.slot === 'body');
  const hasWh = Boolean(wh && wh.slot === 'wheels');
  const hasEng = Boolean(eng && eng.slot === 'engine');
  const hasAd = Boolean(ad && ad.slot === 'addon' && ad.styleTag !== 'none');

  const withSlotFilter = (slot: GaragePartSlot, drawFn: () => void) => {
    const dim = Boolean(unownedSlots?.[slot]);
    ctx.save();
    if (dim) {
      ctx.filter = 'grayscale(100%) brightness(0.85)';
      ctx.globalAlpha = 0.54;
    }
    drawFn();
    ctx.restore();
  };

  // Blank drafting bench state
  if (!hasCh && !hasBd && !hasWh && !hasEng && !hasAd) {
    ctx.save();
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.42)';
    ctx.lineWidth = 2;
    ctx.setLineDash([7, 6]);
    ctx.beginPath();
    ctx.roundRect(w * 0.16, h * 0.25, w * 0.68, h * 0.48, 16);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(148, 163, 184, 0.85)';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🛠️ Trang thiết kế đang trống', w * 0.5, h * 0.46);
    ctx.font = '11px sans-serif';
    ctx.fillStyle = 'rgba(148, 163, 184, 0.65)';
    ctx.fillText('Chọn Khung, Thân vỏ, (Bánh xe nếu cần) & Động cơ để lắp ghép', w * 0.5, h * 0.58);
    ctx.restore();
    return;
  }

  const draftKind = getGarageDraftVehicleType(vehicle);
  const cx = w * 0.5;
  const groundY = h * 0.83;

  // Standalone center display if only addon clicked before choosing car, scooter, or flying craft
  if (!draftKind) {
    ctx.save();
    if (hasEng && eng) {
      withSlotFilter('engine', () => {
        drawGaragePart2D(ctx, w, h, eng, colors.engineColor, animSec);
      });
    }
    if (hasAd && ad) {
      withSlotFilter('addon', () => {
        drawGaragePart2D(ctx, w, h, ad, colors.addonColor, animSec);
      });
    }
    ctx.restore();
    return;
  }

  const chTag = ch?.styleTag || (draftKind === 'scooter' ? 'scooter' : draftKind === 'flying' ? 'skyframe' : 'mini');
  const bdTag = bd?.styleTag || (draftKind === 'scooter' ? 'scooter' : draftKind === 'flying' ? 'hoverjet' : 'open');
  const whTag = wh?.styleTag || (draftKind === 'scooter' ? 'scooter' : 'classic');
  const engTag = eng?.styleTag || (draftKind === 'flying' ? 'ion' : 'eco');
  const adTag = ad?.styleTag || 'none';
  const isScooter = draftKind === 'scooter';
  const isFlying = draftKind === 'flying';

  const lenFactor = (ch?.lengthFactor || (isScooter ? 0.78 : 0.96)) * vehicle.lengthScale;
  const htFactor = vehicle.heightScale;
  const whScale = vehicle.wheelScale;
  const wheelR = Math.round((wh?.wheelRadius || (isScooter ? 0.30 : 0.34)) * 55 * whScale);
  const bounceY = Math.sin(animSec * 4.5) * 1.0;

  // ==================== BRANCH 0: ZERO-WHEEL FUTURISTIC FLYING CRAFT ====================
  if (isFlying) {
    const craftW = Math.round((chTag === 'aerocraft' ? 186 : 168) * lenFactor);
    const hoverLift = Math.sin(animSec * 3.8) * 3.8;
    const baseY = groundY - 38 * htFactor + hoverLift;
    const hullH = Math.round(25 * htFactor);
    const hullTopY = baseY - hullH;
    const cabH = Math.round(22 * htFactor);

    // Anti-grav ground hover shadow & glowing cyan repulsor field
    const shGrad = ctx.createRadialGradient(cx, groundY + 4, 10, cx, groundY + 4, craftW * 0.56);
    shGrad.addColorStop(0, 'rgba(34, 211, 238, 0.38)');
    shGrad.addColorStop(0.55, 'rgba(15, 23, 42, 0.45)');
    shGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(cx, groundY + 4, craftW * 0.54, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    const chGrad = makeMetallicPaintGrad(ctx, cx, baseY - 12, cx, baseY + 12, colors.chassisColor);
    const bodyGrad = makeMetallicPaintGrad(ctx, cx, hullTopY - 24, cx, baseY, colors.bodyColor);
    const engGrad = makeMetallicPaintGrad(ctx, cx - craftW * 0.6, hullTopY, cx - craftW * 0.25, baseY, colors.engineColor);

    if (hasCh) {
      withSlotFilter('chassis', () => {
        // Futuristic anti-gravity hover rails (no wheels!)
        ctx.fillStyle = chGrad;
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx - craftW * 0.46, baseY + 2);
        ctx.lineTo(cx - craftW * 0.36, baseY + 9);
        ctx.lineTo(cx + craftW * 0.40, baseY + 9);
        ctx.lineTo(cx + craftW * 0.52, baseY - 2);
        ctx.lineTo(cx - craftW * 0.44, baseY - 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Twin glowing hover repulsor discs underneath
        [-craftW * 0.24, craftW * 0.24].forEach((rx) => {
          const glow = ctx.createRadialGradient(cx + rx, baseY + 11, 2, cx + rx, baseY + 11, 18);
          glow.addColorStop(0, '#67E8F9');
          glow.addColorStop(1, 'rgba(6, 182, 212, 0)');
          ctx.fillStyle = glow;
          ctx.beginPath();
          ctx.ellipse(cx + rx, baseY + 12, 18, 6, 0, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#22D3EE';
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.roundRect(cx + rx - 14, baseY + 7, 28, 4.5, 2);
          ctx.fill();
          ctx.stroke();
        });

        if (chTag === 'aerocraft') {
          // Front canard nose vane
          ctx.fillStyle = colors.addonColor;
          ctx.beginPath();
          ctx.moveTo(cx + craftW * 0.42, baseY + 1);
          ctx.lineTo(cx + craftW * 0.58, baseY - 3);
          ctx.lineTo(cx + craftW * 0.48, baseY - 8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        }
      });
    }

    if (hasEng) {
      withSlotFilter('engine', () => {
        const isPlasma = engTag === 'plasma';
        const podLen = isPlasma ? 38 : 30;
        const podX = cx - craftW * 0.52;
        const podsY = isPlasma ? [hullTopY + 5, baseY - 6] : [hullTopY + hullH * 0.46];
        podsY.forEach((py) => {
          ctx.fillStyle = engGrad;
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(podX - 10, py - 8, podLen, 16, 5);
          ctx.fill();
          ctx.stroke();
          // Glowing turbine nozzle collar
          ctx.fillStyle = isPlasma ? '#A855F7' : '#06B6D4';
          ctx.fillRect(podX - 12, py - 6, 5, 12);
          // Animated exhaust plume
          const flameLen = (isPlasma ? 28 : 20) + Math.sin(animSec * 22 + py) * 5;
          const fGrad = ctx.createLinearGradient(podX - 12, py, podX - 12 - flameLen, py);
          fGrad.addColorStop(0, '#FFFFFF');
          fGrad.addColorStop(0.35, isPlasma ? '#C084FC' : '#38BDF8');
          fGrad.addColorStop(1, 'rgba(56, 189, 248, 0)');
          ctx.fillStyle = fGrad;
          ctx.beginPath();
          ctx.moveTo(podX - 12, py - 6);
          ctx.lineTo(podX - 12 - flameLen, py);
          ctx.lineTo(podX - 12, py + 6);
          ctx.closePath();
          ctx.fill();
        });
      });
    }

    if (hasBd) {
      withSlotFilter('body', () => {
        // Futuristic pointed jet fuselage
        ctx.fillStyle = bodyGrad;
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(cx - craftW * 0.46, baseY);
        ctx.lineTo(cx - craftW * 0.40, hullTopY - 3);
        ctx.lineTo(cx + craftW * 0.08, hullTopY - 1);
        ctx.quadraticCurveTo(cx + craftW * 0.44, hullTopY + 4, cx + craftW * 0.56, baseY - 4);
        ctx.lineTo(cx + craftW * 0.42, baseY + 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Streamlined glass canopy bubble + pilot headrest
        const canopyGrad = ctx.createLinearGradient(cx - 20, hullTopY - cabH, cx + 45, hullTopY);
        canopyGrad.addColorStop(0, '#E0F2FE');
        canopyGrad.addColorStop(1, bdTag === 'starwing' ? '#0EA5E9' : '#38BDF8');
        ctx.fillStyle = canopyGrad;
        ctx.beginPath();
        ctx.moveTo(cx - craftW * 0.16, hullTopY);
        ctx.quadraticCurveTo(cx + craftW * 0.02, hullTopY - cabH * 1.15, cx + craftW * 0.30, hullTopY + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // 2 small swept futuristic wings (upper background wing + closer foreground wing)
        const wingSpan = 12 * Math.min(1.3, 0.85 + whScale * 0.25);
        ctx.fillStyle = adjustHexLuminance(colors.bodyColor, -0.18);
        ctx.beginPath();
        ctx.moveTo(cx - craftW * 0.24, hullTopY - 2);
        ctx.lineTo(cx - craftW * 0.34, hullTopY - 12 - wingSpan * 0.35);
        ctx.lineTo(cx + craftW * 0.02, hullTopY - 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = makeMetallicPaintGrad(ctx, cx - 40, hullTopY, cx + 25, baseY + 8, colors.bodyColor);
        ctx.beginPath();
        ctx.moveTo(cx - craftW * 0.22, baseY - 9);
        ctx.lineTo(cx - craftW * 0.32, baseY + 6 + wingSpan * 0.45);
        ctx.lineTo(cx + craftW * 0.08, baseY - 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Wingtip LED strip + sleek cyan nose beacon
        ctx.fillStyle = '#22D3EE';
        ctx.beginPath();
        ctx.roundRect(cx - craftW * 0.31, baseY + 3 + wingSpan * 0.36, 12, 3.5, 1.5);
        ctx.fill();
        ctx.fillStyle = '#67E8F9';
        ctx.beginPath();
        ctx.ellipse(cx + craftW * 0.48, hullTopY + hullH * 0.54, 7, 3.2, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
    }

    if (hasAd) {
      withSlotFilter('addon', () => {
        if (adTag === 'spoiler') {
          ctx.fillStyle = colors.addonColor;
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(cx - craftW * 0.36, hullTopY - 2);
          ctx.lineTo(cx - craftW * 0.48, hullTopY - 24 * htFactor);
          ctx.lineTo(cx - craftW * 0.28, hullTopY - 20 * htFactor);
          ctx.lineTo(cx - craftW * 0.20, hullTopY);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (adTag === 'lightbar') {
          const flashBlue = Math.floor(animSec * 6) % 2 === 0;
          ctx.fillStyle = flashBlue ? '#3B82F6' : '#EF4444';
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.roundRect(cx - 12, hullTopY - cabH * 0.96, 12, 7, 2.5);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = flashBlue ? '#EF4444' : '#3B82F6';
          ctx.beginPath();
          ctx.roundRect(cx, hullTopY - cabH * 0.96, 12, 7, 2.5);
          ctx.fill();
          ctx.stroke();
        } else if (adTag === 'rocket') {
          ctx.fillStyle = makeMetallicPaintGrad(ctx, cx - craftW * 0.45, hullTopY - 14, cx - craftW * 0.22, hullTopY, colors.addonColor);
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.roundRect(cx - craftW * 0.42, hullTopY - 12, 24, 10, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(cx - craftW * 0.45, hullTopY - 10, 4, 6);
        }
      });
    }
    return;
  }

  // ==================== BRANCH A: 2-WHEEL SCOOTER ====================
  if (isScooter) {
    const wheelSpan = Math.round(118 * lenFactor);
    const rearWX = cx - wheelSpan * 0.49;
    const frontWX = cx + wheelSpan * 0.49;
    const deckY = groundY - wheelR * 0.86 - 10 * htFactor;

    const shGrad = ctx.createRadialGradient(cx, groundY + 4, 8, cx, groundY + 4, wheelSpan * 0.7);
    shGrad.addColorStop(0, 'rgba(0,0,0,0.62)');
    shGrad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = shGrad;
    ctx.beginPath();
    ctx.ellipse(cx, groundY + 4, wheelSpan * 0.68, 9, 0, 0, Math.PI * 2);
    ctx.fill();

    if (hasWh) {
      withSlotFilter('wheels', () => {
        drawDetailedWheel2D(ctx, rearWX, groundY - wheelR, wheelR, whTag, colors.wheelsColor, animSec * 4.2);
        drawDetailedWheel2D(ctx, frontWX, groundY - wheelR, wheelR, whTag, colors.wheelsColor, animSec * 4.2);
      });
    }

    ctx.save();
    ctx.translate(0, bounceY);

    const bodyGrad = makeMetallicPaintGrad(ctx, cx - 75, deckY - 50, cx + 75, deckY + 14, colors.bodyColor);
    const chGrad = makeMetallicPaintGrad(ctx, cx - 50, deckY, cx + 50, deckY + 14, colors.chassisColor);
    const engGrad = makeMetallicPaintGrad(ctx, rearWX - 20, deckY, rearWX + 30, groundY, colors.engineColor);
    const steerNeckX = frontWX - 15;
    const steerNeckY = deckY - 40 * htFactor;

    if (hasCh) {
      withSlotFilter('chassis', () => {
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 8;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(frontWX, groundY - wheelR);
        ctx.lineTo(frontWX - 7, groundY - wheelR - 18 * htFactor);
        ctx.stroke();
        ctx.strokeStyle = colors.chassisColor;
        ctx.lineWidth = 5;
        ctx.stroke();

        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(frontWX - 7, groundY - wheelR - 17 * htFactor);
        ctx.lineTo(steerNeckX, steerNeckY);
        ctx.stroke();

        ctx.fillStyle = '#475569';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(rearWX - 2, groundY - wheelR - 7, cx - rearWX + 8, 12, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#94A3B8';
        ctx.beginPath();
        ctx.arc(rearWX + 5, groundY - wheelR - 1, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(rearWX + 24, groundY - wheelR - 1, 4, 0, Math.PI * 2);
        ctx.fill();

        drawCoilSpring2D(ctx, rearWX + 5, groundY - wheelR - 6, rearWX + 17, deckY - 14 * htFactor, 4, 3.2, colors.addonColor);

        ctx.fillStyle = chGrad;
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.roundRect(cx - wheelSpan * 0.25, deckY, wheelSpan * 0.57, 12 * htFactor, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#0F172A';
        for (let rx = -14; rx <= 14; rx += 7) {
          ctx.fillRect(cx + rx, deckY + 2, 4, 2);
        }
      });
    }

    if (hasEng) {
      withSlotFilter('engine', () => {
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx - 10, deckY + 6);
        ctx.quadraticCurveTo(rearWX + 25, groundY - wheelR + 8, rearWX + 12, groundY - wheelR + 1);
        ctx.stroke();

        const pipeLen = engTag === 'hyper' ? 40 : engTag === 'turbo' ? 34 : 28;
        ctx.fillStyle = engGrad;
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(rearWX - 12, groundY - wheelR - 7, pipeLen, 10, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.roundRect(rearWX - 6, groundY - wheelR - 5, pipeLen * 0.65, 5, 2);
        ctx.fill();
        if (engTag === 'turbo' || engTag === 'hyper') {
          ctx.fillStyle = engGrad;
          ctx.beginPath();
          ctx.roundRect(rearWX - 15, groundY - wheelR - 17, pipeLen - 4, 7, 3);
          ctx.fill();
          ctx.stroke();
        }
        if (engTag === 'hyper') {
          ctx.fillStyle = engGrad;
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.roundRect(cx - 10, deckY - 14 * htFactor, 20, 10, 3);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#EF4444';
          ctx.fillRect(cx - 7, deckY - 17 * htFactor, 14, 4);

          const flameW = 12 + Math.sin(animSec * 25) * 4.5;
          ctx.fillStyle = '#F97316';
          ctx.beginPath();
          ctx.moveTo(rearWX - 14, groundY - wheelR - 7);
          ctx.lineTo(rearWX - 14 - flameW, groundY - wheelR - 2);
          ctx.lineTo(rearWX - 14, groundY - wheelR + 3);
          ctx.closePath();
          ctx.fill();
        }
      });
    }

    if (hasBd) {
      withSlotFilter('body', () => {
        ctx.fillStyle = bodyGrad;
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(frontWX, groundY - wheelR, wheelR + 7.5, Math.PI * 1.08, Math.PI * 1.85);
        ctx.arc(frontWX, groundY - wheelR, wheelR + 2, Math.PI * 1.85, Math.PI * 1.08, true);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(rearWX - 17, deckY - 12 * htFactor);
        ctx.bezierCurveTo(rearWX - 10, deckY - 29 * htFactor, cx - 8, deckY - 26 * htFactor, cx - 2, deckY - 12 * htFactor);
        ctx.lineTo(cx - 5, deckY + 3);
        ctx.lineTo(rearWX - 11, deckY + 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = adjustHexLuminance(colors.bodyColor, -0.35);
        ctx.beginPath();
        ctx.roundRect(rearWX + 4, deckY - 12 * htFactor, 18, 4, 2);
        ctx.fill();

        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.moveTo(cx + wheelSpan * 0.21, deckY + 3);
        ctx.lineTo(steerNeckX + 4, steerNeckY + 4);
        ctx.quadraticCurveTo(frontWX + 11, deckY - 28 * htFactor, frontWX + 8, deckY - 14 * htFactor);
        ctx.quadraticCurveTo(frontWX + 7, deckY - 3, cx + wheelSpan * 0.31, deckY + 3);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.roundRect(frontWX + 1, deckY - 22 * htFactor, 6, 9, 2);
        ctx.fill();
        ctx.stroke();

        const barX = steerNeckX;
        const barY = steerNeckY;
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.roundRect(barX - 9, barY - 7, 21, 11, 5);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#1E293B';
        ctx.beginPath();
        ctx.roundRect(barX - 11, barY - 4, 8, 5, 2);
        ctx.fill();
        ctx.stroke();

        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(barX - 1, barY - 6);
        ctx.lineTo(barX - 7, barY - 18);
        ctx.stroke();
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.ellipse(barX - 9, barY - 19, 6, 3.3, -0.15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#BAE6FD';
        ctx.beginPath();
        ctx.ellipse(barX - 9, barY - 19, 4.2, 2.1, -0.15, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'rgba(186,230,253,0.68)';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.6;
        const wsH = 20 * htFactor;
        ctx.beginPath();
        ctx.moveTo(barX + 7, barY - 5);
        ctx.lineTo(barX - 2, barY - wsH);
        ctx.lineTo(barX + 5, barY - wsH);
        ctx.lineTo(barX + 12, barY - 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        const seatLen = 46 * lenFactor;
        const seatGrad = ctx.createLinearGradient(0, deckY - 30 * htFactor, 0, deckY - 14 * htFactor);
        seatGrad.addColorStop(0, '#334155');
        seatGrad.addColorStop(1, '#0F172A');
        ctx.fillStyle = seatGrad;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(rearWX - 4, deckY - 26 * htFactor);
        ctx.quadraticCurveTo(rearWX + seatLen * 0.35, deckY - 31 * htFactor, rearWX + seatLen * 0.58, deckY - 24 * htFactor);
        ctx.lineTo(rearWX + seatLen, deckY - 22 * htFactor);
        ctx.lineTo(rearWX + seatLen - 2, deckY - 14 * htFactor);
        ctx.lineTo(rearWX - 2, deckY - 15 * htFactor);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#FEF08A';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(frontWX + 7, deckY - 26 * htFactor, 4.5, 5.5, -0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.roundRect(rearWX - 16, deckY - 19 * htFactor, 5, 7, 2);
        ctx.fill();
        ctx.stroke();
      });
    }

    if (hasAd) {
      withSlotFilter('addon', () => {
        if (adTag === 'bumper') {
          ctx.strokeStyle = colors.addonColor;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.roundRect(frontWX + 4, deckY - 26 * htFactor, 11, 21 * htFactor, 4);
          ctx.stroke();
          ctx.fillStyle = '#FEF08A';
          ctx.beginPath();
          ctx.arc(frontWX + 13, deckY - 16 * htFactor, 3.2, 0, Math.PI * 2);
          ctx.fill();
        } else if (adTag === 'spoiler') {
          ctx.fillStyle = colors.addonColor;
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.moveTo(rearWX - 22, deckY - 30 * htFactor);
          ctx.lineTo(rearWX - 3, deckY - 26 * htFactor);
          ctx.lineTo(rearWX - 5, deckY - 22 * htFactor);
          ctx.lineTo(rearWX - 20, deckY - 24 * htFactor);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (adTag === 'lightbar') {
          const flashBlue = Math.floor(animSec * 6) % 2 === 0;
          ctx.fillStyle = flashBlue ? '#3B82F6' : '#EF4444';
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.roundRect(rearWX - 15, deckY - 36 * htFactor, 13, 8, 3);
          ctx.fill();
          ctx.stroke();
        } else if (adTag === 'rocket') {
          ctx.fillStyle = makeMetallicPaintGrad(ctx, rearWX - 24, deckY - 22, rearWX - 4, deckY - 10, colors.addonColor);
          ctx.strokeStyle = '#0F172A';
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.roundRect(rearWX - 23, deckY - 21 * htFactor, 19, 10, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = '#FACC15';
          ctx.fillRect(rearWX - 26, deckY - 20 * htFactor, 4, 8);
        }
      });
    }

    ctx.restore();
    return;
  }

  // ==================== BRANCH B: 4-WHEEL VEHICLES ====================
  const isOffroad = chTag === 'offroad';
  const isSuper = chTag === 'super';
  const isSedan = chTag === 'sedan';
  const isMini = chTag === 'mini';

  const bodyW = Math.round((isMini ? 136 : isSedan ? 164 : isSuper ? 174 : 162) * vehicle.lengthScale);
  const rideLift = (isOffroad ? 22 : isSuper ? 4 : isSedan ? 9 : 10) * htFactor;
  const chassisY = groundY - wheelR * 0.85 - rideLift;
  const chassisH = Math.round((isSuper ? 22 : isMini ? 29 : 25) * htFactor);
  const bodyTopY = chassisY - chassisH;
  const wheelOffset = bodyW * (isMini ? 0.305 : 0.325);
  const rearWX = cx - wheelOffset;
  const frontWX = cx + wheelOffset;

  const carShGrad = ctx.createRadialGradient(cx, groundY + 4, 14, cx, groundY + 4, bodyW * 0.62);
  carShGrad.addColorStop(0, 'rgba(0,0,0,0.65)');
  carShGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = carShGrad;
  ctx.beginPath();
  ctx.ellipse(cx, groundY + 4, bodyW * 0.58, 9, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(0, bounceY);

  const bodyGrad = makeMetallicPaintGrad(ctx, cx, bodyTopY - 32, cx, chassisY, colors.bodyColor);
  const darkPaint = adjustHexLuminance(colors.bodyColor, -0.32);
  const chGrad = makeMetallicPaintGrad(ctx, cx, chassisY - 8, cx, chassisY + 8, colors.chassisColor);
  const engGrad = makeMetallicPaintGrad(ctx, cx, bodyTopY - 14, cx, bodyTopY + 18, colors.engineColor);

  // Offroad springs / spare tire & rocker chassis
  if (hasCh) {
    withSlotFilter('chassis', () => {
      if (isOffroad) {
        [rearWX, frontWX].forEach((sx) => {
          drawCoilSpring2D(ctx, sx, chassisY - 2, sx, groundY - wheelR, 4, 4.2, '#F59E0B', colors.chassisColor);
        });
        if (bdTag !== 'pickup') {
          ctx.fillStyle = '#0F172A';
          ctx.strokeStyle = '#020617';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.roundRect(cx - bodyW / 2 - 12, bodyTopY + 1, 12, chassisH * 0.92, 4);
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle = colors.wheelsColor;
          ctx.fillRect(cx - bodyW / 2 - 14, bodyTopY + chassisH * 0.25, 4, chassisH * 0.42);
        }
      }

      if (hasBd) {
        [rearWX, frontWX].forEach((wx) => {
          ctx.fillStyle = '#090D16';
          ctx.beginPath();
          ctx.arc(wx, groundY - wheelR, wheelR + 6, Math.PI, Math.PI * 2);
          ctx.fill();
        });
      }

      ctx.fillStyle = chGrad;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.roundRect(cx - bodyW / 2 - 4, chassisY - 7, bodyW + 8, 11, 4);
      ctx.fill();
      ctx.stroke();

      if (isSuper) {
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.moveTo(cx + bodyW / 2 - 2, chassisY + 4);
        ctx.lineTo(cx + bodyW / 2 + 15, chassisY + 4);
        ctx.lineTo(cx + bodyW / 2 + 5, chassisY - 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = colors.addonColor;
        ctx.fillRect(cx + bodyW / 2 + 3, chassisY + 1, 10, 2);
      }
    });
  }

  if (hasEng) {
    withSlotFilter('engine', () => {
      const pipeY = chassisY - 3;
      ctx.fillStyle = engGrad;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.8;
      if (engTag === 'eco') {
        ctx.beginPath();
        ctx.roundRect(cx - bodyW / 2 - 11, pipeY - 3, 13, 6, 2);
        ctx.fill();
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.roundRect(cx - bodyW / 2 - 17, pipeY - 5, 19, 6, 2);
        ctx.fill();
        ctx.stroke();
        ctx.beginPath();
        ctx.roundRect(cx - bodyW / 2 - 14, pipeY + 1, 15, 5, 2);
        ctx.fill();
        ctx.stroke();
        if (adTag === 'rocket' || engTag === 'hyper') {
          const flameW = 12 + Math.sin(animSec * 25) * 4.5;
          ctx.fillStyle = '#F97316';
          ctx.beginPath();
          ctx.moveTo(cx - bodyW / 2 - 17, pipeY - 4);
          ctx.lineTo(cx - bodyW / 2 - 17 - flameW, pipeY);
          ctx.lineTo(cx - bodyW / 2 - 17, pipeY + 5);
          ctx.closePath();
          ctx.fill();
        }
      }

      if (engTag === 'turbo') {
        ctx.fillStyle = engGrad;
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(cx + bodyW * 0.14, bodyTopY);
        ctx.lineTo(cx + bodyW * 0.17, bodyTopY - 8);
        ctx.lineTo(cx + bodyW * 0.30, bodyTopY - 8);
        ctx.lineTo(cx + bodyW * 0.34, bodyTopY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (engTag === 'hyper') {
        ctx.fillStyle = engGrad;
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(cx + bodyW * 0.13, bodyTopY - 15, 30, 15, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#EF4444';
        ctx.beginPath();
        ctx.roundRect(cx + bodyW * 0.16, bodyTopY - 21, 26, 7, 3);
        ctx.fill();
        ctx.stroke();
      }
    });
  }

  const cabH = Math.round((isMini ? 33 : isSuper ? 26 : 34) * htFactor);

  if (hasBd) {
    withSlotFilter('body', () => {
      // Main Sculpted Lower Body Shell
      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      if (bdTag === 'cyber') {
        ctx.moveTo(cx - bodyW / 2, chassisY - 2);
        ctx.lineTo(cx - bodyW * 0.48, bodyTopY - 2);
        ctx.lineTo(cx + bodyW * 0.42, bodyTopY + 5);
        ctx.lineTo(cx + bodyW * 0.53, chassisY - 2);
        ctx.closePath();
      } else if (isSuper) {
        ctx.moveTo(cx - bodyW / 2, chassisY - 2);
        ctx.lineTo(cx - bodyW * 0.47, bodyTopY - 4);
        ctx.lineTo(cx + bodyW * 0.14, bodyTopY - 2);
        ctx.quadraticCurveTo(cx + bodyW * 0.42, bodyTopY + 2, cx + bodyW * 0.52, chassisY - 8);
        ctx.lineTo(cx + bodyW * 0.52, chassisY - 2);
        ctx.closePath();
      } else if (isSedan) {
        ctx.moveTo(cx - bodyW / 2, chassisY - 2);
        ctx.lineTo(cx - bodyW * 0.48, bodyTopY + 3);
        ctx.lineTo(cx - bodyW * 0.30, bodyTopY);
        ctx.lineTo(cx + bodyW * 0.25, bodyTopY);
        ctx.quadraticCurveTo(cx + bodyW * 0.48, bodyTopY + 3, cx + bodyW * 0.51, chassisY - 8);
        ctx.lineTo(cx + bodyW * 0.51, chassisY - 2);
        ctx.closePath();
      } else if (isMini) {
        ctx.moveTo(cx - bodyW / 2, chassisY - 3);
        ctx.quadraticCurveTo(cx - bodyW * 0.52, bodyTopY, cx - bodyW * 0.36, bodyTopY);
        ctx.lineTo(cx + bodyW * 0.34, bodyTopY);
        ctx.quadraticCurveTo(cx + bodyW * 0.52, bodyTopY + 3, cx + bodyW * 0.51, chassisY - 4);
        ctx.closePath();
      } else {
        ctx.roundRect(cx - bodyW / 2, bodyTopY, bodyW, chassisH, 7);
      }
      ctx.fill();
      ctx.stroke();

      ctx.strokeStyle = darkPaint;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(cx - bodyW * 0.14, bodyTopY + 2);
      ctx.lineTo(cx - bodyW * 0.14, chassisY - 6);
      ctx.moveTo(cx + bodyW * 0.16, bodyTopY + 2);
      ctx.lineTo(cx + bodyW * 0.16, chassisY - 6);
      ctx.stroke();

      ctx.fillStyle = chGrad;
      ctx.fillRect(cx - bodyW * 0.44, bodyTopY + chassisH * 0.54, bodyW * 0.88, Math.max(3, Math.round(4 * htFactor)));
      ctx.fillStyle = '#F8FAFC';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(cx - 5, bodyTopY + 5, 10, 3.5, 1.5);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#1E293B';
      ctx.fillRect(cx + bodyW * 0.47, bodyTopY + chassisH * 0.45, 5, chassisH * 0.38);

      [rearWX, frontWX].forEach((wx) => {
        ctx.strokeStyle = isOffroad ? colors.chassisColor : darkPaint;
        ctx.lineWidth = isOffroad ? 6 : 3.5;
        ctx.beginPath();
        ctx.arc(wx, groundY - wheelR, wheelR + 5.5, Math.PI * 1.03, Math.PI * 1.97);
        ctx.stroke();
      });

      const drawInteriorSilhouette = (seatX: number, wheelX: number) => {
        // Recessed dark cockpit tub cutout for open supercars
        if (isSuper || bdTag === 'open') {
          ctx.fillStyle = '#0F172A';
          ctx.beginPath();
          ctx.roundRect(seatX - 16, bodyTopY - 2, wheelX - seatX + 26, 11, 4);
          ctx.fill();
        }
        // Bucket seat backrest + headrest recessed inside cabin
        ctx.fillStyle = '#1E293B';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(seatX - 6, bodyTopY - cabH * 0.44, 12, cabH * 0.56, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = adjustHexLuminance(colors.addonColor, -0.1);
        ctx.beginPath();
        ctx.roundRect(seatX - 4, bodyTopY - cabH * 0.56, 8, 7, 3);
        ctx.fill();
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(wheelX + 8, bodyTopY + 2);
        ctx.lineTo(wheelX, bodyTopY - cabH * 0.34);
        ctx.stroke();
        ctx.strokeStyle = '#E2E8F0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(wheelX - 2, bodyTopY - cabH * 0.40);
        ctx.lineTo(wheelX + 3, bodyTopY - cabH * 0.26);
        ctx.stroke();
      };

      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 2.5;

      if (bdTag === 'open') {
        drawInteriorSilhouette(cx - bodyW * 0.14, cx + bodyW * 0.08);
        ctx.fillStyle = 'rgba(186, 230, 253, 0.78)';
        ctx.beginPath();
        ctx.moveTo(cx + bodyW * 0.14, bodyTopY);
        ctx.lineTo(cx + bodyW * 0.03, bodyTopY - cabH * 0.74);
        ctx.lineTo(cx + bodyW * 0.09, bodyTopY - cabH * 0.74);
        ctx.lineTo(cx + bodyW * 0.21, bodyTopY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.strokeStyle = '#CBD5E1';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx - bodyW * 0.16, bodyTopY - cabH * 0.35, 9, Math.PI, Math.PI * 2);
        ctx.stroke();
      } else if (bdTag === 'pickup') {
        const cabW = bodyW * 0.40;
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.roundRect(cx - cabW * 0.04, bodyTopY - cabH, cabW, cabH + 2, [10, 10, 0, 0]);
        ctx.fill();
        ctx.stroke();
        const winGrad = ctx.createLinearGradient(0, bodyTopY - cabH, 0, bodyTopY);
        winGrad.addColorStop(0, '#E0F2FE');
        winGrad.addColorStop(1, '#38BDF8');
        ctx.fillStyle = winGrad;
        ctx.beginPath();
        ctx.roundRect(cx + cabW * 0.10, bodyTopY - cabH + 6, cabW * 0.72, cabH * 0.56, 4);
        ctx.fill();
        ctx.stroke();
        drawInteriorSilhouette(cx + cabW * 0.25, cx + cabW * 0.58);
        ctx.fillStyle = chGrad;
        ctx.beginPath();
        ctx.roundRect(cx - bodyW * 0.48, bodyTopY - 9, bodyW * 0.44, 9, 2);
        ctx.fill();
        ctx.stroke();
      } else if (bdTag === 'cyber') {
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.moveTo(cx - bodyW * 0.47, bodyTopY + 1);
        ctx.lineTo(cx - bodyW * 0.05, bodyTopY - cabH);
        ctx.lineTo(cx + bodyW * 0.42, bodyTopY + 5);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        const cyGlass = ctx.createLinearGradient(cx - 20, bodyTopY - cabH, cx + 30, bodyTopY);
        cyGlass.addColorStop(0, '#67E8F9');
        cyGlass.addColorStop(1, '#0E7490');
        ctx.fillStyle = cyGlass;
        ctx.beginPath();
        ctx.moveTo(cx - bodyW * 0.25, bodyTopY - 2);
        ctx.lineTo(cx - bodyW * 0.05, bodyTopY - cabH * 0.78);
        ctx.lineTo(cx + bodyW * 0.25, bodyTopY);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (bdTag === 'sport') {
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.moveTo(cx - bodyW * 0.40, bodyTopY + 1);
        ctx.quadraticCurveTo(cx - bodyW * 0.25, bodyTopY - cabH * 0.9, cx - bodyW * 0.08, bodyTopY - cabH * 0.9);
        ctx.lineTo(cx + bodyW * 0.12, bodyTopY - cabH * 0.88);
        ctx.lineTo(cx + bodyW * 0.35, bodyTopY + 2);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        const spGlass = ctx.createLinearGradient(0, bodyTopY - cabH, 0, bodyTopY);
        spGlass.addColorStop(0, '#E0F2FE');
        spGlass.addColorStop(1, '#0284C7');
        ctx.fillStyle = spGlass;
        ctx.beginPath();
        ctx.moveTo(cx - bodyW * 0.25, bodyTopY - 4);
        ctx.lineTo(cx - bodyW * 0.11, bodyTopY - cabH * 0.70);
        ctx.lineTo(cx + bodyW * 0.09, bodyTopY - cabH * 0.70);
        ctx.lineTo(cx + bodyW * 0.25, bodyTopY - 4);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else {
        const cabW = bodyW * (isSedan ? 0.56 : 0.66);
        const cabLeft = isSedan ? cx - cabW * 0.56 : cx - cabW * 0.52;
        ctx.fillStyle = bodyGrad;
        ctx.beginPath();
        ctx.roundRect(cabLeft, bodyTopY - cabH, cabW, cabH + 2, [14, 14, 0, 0]);
        ctx.fill();
        ctx.stroke();
        const famGlass = ctx.createLinearGradient(0, bodyTopY - cabH, 0, bodyTopY);
        famGlass.addColorStop(0, '#E0F2FE');
        famGlass.addColorStop(1, '#38BDF8');
        ctx.fillStyle = famGlass;
        ctx.beginPath();
        ctx.roundRect(cabLeft + 8, bodyTopY - cabH + 6, cabW - 16, cabH * 0.58, 6);
        ctx.fill();
        ctx.stroke();
      }

      ctx.fillStyle = bodyGrad;
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.roundRect(cx + bodyW * 0.14, bodyTopY - 7, 10, 6, 3);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = bdTag === 'cyber' ? '#67E8F9' : '#FEF08A';
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.roundRect(cx + bodyW / 2 - 7, bodyTopY + chassisH * 0.25, 7, 7, 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.roundRect(cx - bodyW / 2, bodyTopY + chassisH * 0.25, 6, 8, 2);
      ctx.fill();
      ctx.stroke();
    });
  }

  if (hasAd) {
    withSlotFilter('addon', () => {
      if (adTag === 'spoiler') {
        ctx.fillStyle = '#1E293B';
        ctx.fillRect(cx - bodyW * 0.44, bodyTopY - 17, 5, 17);
        ctx.fillStyle = makeMetallicPaintGrad(ctx, cx - bodyW * 0.55, bodyTopY - 22, cx - bodyW * 0.35, bodyTopY - 14, colors.addonColor);
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(cx - bodyW * 0.56, bodyTopY - 22);
        ctx.lineTo(cx - bodyW * 0.34, bodyTopY - 17);
        ctx.lineTo(cx - bodyW * 0.36, bodyTopY - 12);
        ctx.lineTo(cx - bodyW * 0.56, bodyTopY - 15);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      } else if (adTag === 'lightbar') {
        const roofTop = bdTag === 'open' ? bodyTopY - cabH * 0.74 : bodyTopY - cabH;
        const flashBlue = Math.floor(animSec * 6) % 2 === 0;
        ctx.fillStyle = colors.addonColor;
        ctx.fillRect(cx - 16, roofTop - 4, 32, 4);
        ctx.strokeRect(cx - 16, roofTop - 4, 32, 4);
        ctx.fillStyle = flashBlue ? '#3B82F6' : '#EF4444';
        ctx.beginPath();
        ctx.roundRect(cx - 14, roofTop - 12, 14, 8, 3);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = flashBlue ? '#EF4444' : '#3B82F6';
        ctx.beginPath();
        ctx.roundRect(cx, roofTop - 12, 14, 8, 3);
        ctx.fill();
        ctx.stroke();
      } else if (adTag === 'bumper') {
        ctx.fillStyle = makeMetallicPaintGrad(ctx, cx + bodyW / 2 - 4, bodyTopY, cx + bodyW / 2 + 12, chassisY, colors.addonColor);
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(cx + bodyW / 2 - 3, bodyTopY + 1, 14, chassisH + 2, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FEF08A';
        ctx.beginPath();
        ctx.arc(cx + bodyW / 2 + 7, bodyTopY + 8, 3.2, 0, Math.PI * 2);
        ctx.fill();
      } else if (adTag === 'rocket') {
        ctx.fillStyle = makeMetallicPaintGrad(ctx, cx - bodyW * 0.58, bodyTopY - 14, cx - bodyW * 0.36, bodyTopY, colors.addonColor);
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(cx - bodyW * 0.56, bodyTopY - 12, 23, 12, 5);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FACC15';
        ctx.fillRect(cx - bodyW * 0.60, bodyTopY - 10, 5, 8);
      }
    });
  }

  ctx.restore();

  if (hasWh) {
    withSlotFilter('wheels', () => {
      [rearWX, frontWX].forEach((wx) => {
        drawDetailedWheel2D(ctx, wx, groundY - wheelR, wheelR, whTag, colors.wheelsColor, animSec * 3.5);
      });
    });
  }
}

export function drawGaragePart2D(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  part: GaragePartDef,
  colorHex?: string,
  animSec = 0
) {
  ctx.clearRect(0, 0, w, h);

  // Clean workshop showcase tile gradient
  const bg = ctx.createLinearGradient(0, 0, 0, h);
  bg.addColorStop(0, '#0F172A');
  bg.addColorStop(0.72, '#1E293B');
  bg.addColorStop(1, '#334155');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Subtle blueprint grid
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.12)';
  ctx.lineWidth = 1;
  for (let gx = 16; gx < w; gx += 24) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, h);
    ctx.stroke();
  }
  for (let gy = 16; gy < h; gy += 24) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(w, gy);
    ctx.stroke();
  }

  const cx = w * 0.5;
  const cy = h * 0.52;
  const col = validHex(
    colorHex,
    part.slot === 'chassis'
      ? '#475569'
      : part.slot === 'wheels'
        ? '#F59E0B'
        : part.slot === 'engine'
          ? '#CBD5E1'
          : part.slot === 'addon'
            ? '#F97316'
            : '#EF4444'
  );
  const paintGrad = makeMetallicPaintGrad(ctx, cx - 50, cy - 35, cx + 50, cy + 35, col);

  if (part.slot === 'wheels') {
    const r = Math.min(w, h) * 0.36;
    drawDetailedWheel2D(ctx, cx, cy, r, part.styleTag, col, animSec * 1.6);
    return;
  }

  if (part.slot === 'chassis') {
    const sc = Math.min(w, h) / 162;
    ctx.save();
    ctx.translate(cx, cy + 10 * sc);
    ctx.scale(sc, sc);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.4;

    if (part.styleTag === 'scooter') {
      // Sculpted tubular step-through scooter frame + twin fork + swingarm
      ctx.fillStyle = paintGrad;
      ctx.beginPath();
      ctx.roundRect(-36, 4, 62, 11, 5);
      ctx.fill();
      ctx.stroke();
      // Steering neck + fork
      ctx.strokeStyle = paintGrad;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(22, 6);
      ctx.lineTo(42, -32);
      ctx.lineTo(54, 16);
      ctx.stroke();
      // Rear swingarm + coil spring
      ctx.beginPath();
      ctx.moveTo(-30, 8);
      ctx.lineTo(-56, 16);
      ctx.stroke();
      drawCoilSpring2D(ctx, -50, 12, -36, -12, 4, 3.2, '#F59E0B', '#E2E8F0');
    } else if (part.styleTag === 'skyframe' || part.styleTag === 'aerocraft') {
      const len = part.styleTag === 'aerocraft' ? 142 : 126;
      ctx.fillStyle = paintGrad;
      ctx.beginPath();
      ctx.moveTo(-len / 2, -2);
      ctx.lineTo(-len * 0.42, 10);
      ctx.lineTo(len * 0.44, 10);
      ctx.lineTo(len * 0.56, -4);
      ctx.lineTo(-len * 0.44, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      [-len * 0.25, len * 0.25].forEach((px) => {
        ctx.fillStyle = '#22D3EE';
        ctx.beginPath();
        ctx.roundRect(px - 15, 11, 30, 5, 2);
        ctx.fill();
        ctx.stroke();
      });
      if (part.styleTag === 'aerocraft') {
        ctx.fillStyle = '#FACC15';
        ctx.beginPath();
        ctx.moveTo(len * 0.35, -3);
        ctx.lineTo(len * 0.60, -10);
        ctx.lineTo(len * 0.45, -14);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    } else {
      const frameLen = part.styleTag === 'mini' ? 112 : part.styleTag === 'super' ? 142 : 130;
      const lift = part.styleTag === 'offroad' ? -14 : part.styleTag === 'super' ? 4 : -4;
      ctx.fillStyle = paintGrad;
      ctx.beginPath();
      ctx.roundRect(-frameLen / 2, lift, frameLen, 14, 5);
      ctx.fill();
      ctx.stroke();
      // Cross rails & axle mounts
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(-frameLen * 0.34, lift + 10, 16, 8);
      ctx.fillRect(frameLen * 0.22, lift + 10, 16, 8);
      if (part.styleTag === 'offroad') {
        drawCoilSpring2D(ctx, -frameLen * 0.3, lift + 2, -frameLen * 0.3, lift + 28, 4, 4, '#F59E0B');
        drawCoilSpring2D(ctx, frameLen * 0.3, lift + 2, frameLen * 0.3, lift + 28, 4, 4, '#F59E0B');
      } else if (part.styleTag === 'super') {
        ctx.fillStyle = '#0F172A';
        ctx.beginPath();
        ctx.moveTo(frameLen / 2 - 4, lift + 14);
        ctx.lineTo(frameLen / 2 + 16, lift + 14);
        ctx.lineTo(frameLen / 2 + 4, lift + 4);
        ctx.closePath();
        ctx.fill();
      }
      // Steering column & suspension hubs
      ctx.strokeStyle = '#94A3B8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(frameLen * 0.14, lift);
      ctx.lineTo(frameLen * 0.04, lift - 22);
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (part.slot === 'body') {
    const sc = Math.min(w, h) / 165;
    ctx.save();
    ctx.translate(cx, cy + 12 * sc);
    ctx.scale(sc, sc);
    ctx.fillStyle = paintGrad;
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.4;

    if (part.styleTag === 'scooter') {
      // Standalone Scooter Leg Shield + Fairing + Saddle
      ctx.beginPath();
      ctx.moveTo(-54, 4);
      ctx.bezierCurveTo(-48, -22, -16, -20, -6, 2);
      ctx.lineTo(-10, 14);
      ctx.lineTo(-48, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(16, 12);
      ctx.lineTo(34, -30);
      ctx.lineTo(48, -22);
      ctx.quadraticCurveTo(46, 2, 28, 14);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.roundRect(-42, -22, 38, 10, 5);
      ctx.fill();
      ctx.stroke();
    } else if (part.styleTag === 'pickup') {
      ctx.beginPath();
      ctx.roundRect(-62, -4, 124, 24, 6);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-2, -36, 48, 34, [10, 10, 0, 0]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7DD3FC';
      ctx.fillRect(6, -30, 32, 19);
      ctx.strokeRect(6, -30, 32, 19);
    } else if (part.styleTag === 'cyber') {
      ctx.beginPath();
      ctx.moveTo(-64, 18);
      ctx.lineTo(-60, -4);
      ctx.lineTo(-6, -38);
      ctx.lineTo(54, -2);
      ctx.lineTo(66, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#22D3EE';
      ctx.beginPath();
      ctx.moveTo(-36, -6);
      ctx.lineTo(-6, -31);
      ctx.lineTo(34, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (part.styleTag === 'sport') {
      ctx.beginPath();
      ctx.roundRect(-64, -4, 128, 22, 8);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-44, -3);
      ctx.quadraticCurveTo(-24, -34, 8, -32);
      ctx.lineTo(36, -3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7DD3FC';
      ctx.beginPath();
      ctx.moveTo(-26, -6);
      ctx.lineTo(-10, -25);
      ctx.lineTo(18, -25);
      ctx.lineTo(28, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else if (part.styleTag === 'open') {
      ctx.beginPath();
      ctx.roundRect(-60, -4, 120, 22, 9);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#BAE6FD';
      ctx.beginPath();
      ctx.moveTo(18, -4);
      ctx.lineTo(6, -28);
      ctx.lineTo(13, -28);
      ctx.lineTo(25, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.roundRect(-24, -22, 14, 18, 4);
      ctx.fill();
      ctx.stroke();
    } else if (part.styleTag === 'hoverjet' || part.styleTag === 'starwing') {
      ctx.beginPath();
      ctx.moveTo(-64, 14);
      ctx.lineTo(-56, -8);
      ctx.lineTo(14, -8);
      ctx.quadraticCurveTo(54, -4, 68, 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = part.styleTag === 'starwing' ? '#0EA5E9' : '#7DD3FC';
      ctx.beginPath();
      ctx.moveTo(-24, -8);
      ctx.quadraticCurveTo(2, -34, 34, -4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Small wing
      ctx.fillStyle = paintGrad;
      ctx.beginPath();
      ctx.moveTo(-30, 0);
      ctx.lineTo(-42, 22);
      ctx.lineTo(6, 8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      // hatch
      ctx.beginPath();
      ctx.roundRect(-60, -4, 120, 22, 8);
      ctx.fill();
      ctx.stroke();
      ctx.beginPath();
      ctx.roundRect(-42, -36, 78, 34, [12, 12, 0, 0]);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#7DD3FC';
      ctx.beginPath();
      ctx.roundRect(-34, -30, 62, 20, 5);
      ctx.fill();
      ctx.stroke();
    }
    ctx.restore();
    return;
  }

  if (part.slot === 'engine') {
    const sc = Math.min(w, h) / 150;
    ctx.save();
    ctx.translate(cx, cy + 6 * sc);
    ctx.scale(sc, sc);
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.2;
    if (part.styleTag === 'ion' || part.styleTag === 'plasma') {
      const isPlasma = part.styleTag === 'plasma';
      const offsets = isPlasma ? [-18, 14] : [-2];
      offsets.forEach((oy) => {
        ctx.fillStyle = paintGrad;
        ctx.beginPath();
        ctx.roundRect(-24, oy - 12, 58, 22, 7);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = isPlasma ? '#A855F7' : '#06B6D4';
        ctx.fillRect(-30, oy - 9, 8, 16);
        const fW = 24 + Math.sin(animSec * 18 + oy) * 5;
        ctx.fillStyle = isPlasma ? '#C084FC' : '#38BDF8';
        ctx.beginPath();
        ctx.moveTo(-30, oy - 8);
        ctx.lineTo(-30 - fW, oy - 1);
        ctx.lineTo(-30, oy + 6);
        ctx.closePath();
        ctx.fill();
      });
      ctx.restore();
      return;
    }
    // Crankcase base
    ctx.fillStyle = paintGrad;
    ctx.beginPath();
    ctx.roundRect(-36, -12, 72, 34, 7);
    ctx.fill();
    ctx.stroke();
    if (part.styleTag === 'eco') {
      // Cooling fins & single exhaust manifold
      ctx.fillStyle = '#334155';
      for (let fy = -6; fy <= 10; fy += 6) {
        ctx.fillRect(-26, fy, 42, 3);
      }
      ctx.fillStyle = '#CBD5E1';
      ctx.beginPath();
      ctx.roundRect(-52, 8, 22, 8, 3);
      ctx.fill();
      ctx.stroke();
    } else if (part.styleTag === 'turbo') {
      // Twin-scroll Turbo Snail + Intercooler Fins + Dual Chrome Tips
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.roundRect(-24, -26, 48, 15, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#38BDF8';
      ctx.beginPath();
      ctx.arc(24, -8, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#E2E8F0';
      ctx.beginPath();
      ctx.arc(24, -8, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Hyper V8 Supercharger Blower + Butterfly Scoop + 4 Exhaust Stacks
      ctx.fillStyle = paintGrad;
      ctx.beginPath();
      ctx.roundRect(-24, -32, 48, 20, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#EF4444';
      ctx.beginPath();
      ctx.roundRect(-20, -42, 42, 11, 4);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      for (let s = -22; s <= 18; s += 13) {
        ctx.beginPath();
        ctx.roundRect(s, -4, 7, 20, 2);
        ctx.fill();
        ctx.stroke();
      }
    }
    ctx.restore();
    return;
  }

  // ADDONS
  const sc = Math.min(w, h) / 150;
  ctx.save();
  ctx.translate(cx, cy + 4 * sc);
  ctx.scale(sc, sc);
  ctx.strokeStyle = '#0F172A';
  ctx.lineWidth = 2.2;
  if (part.styleTag === 'bumper') {
    ctx.fillStyle = paintGrad;
    ctx.beginPath();
    ctx.roundRect(-44, -14, 88, 26, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(-24, -2, 6, 0, Math.PI * 2);
    ctx.arc(24, -2, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (part.styleTag === 'spoiler') {
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-28, -4, 8, 24);
    ctx.fillRect(20, -4, 8, 24);
    ctx.fillStyle = paintGrad;
    ctx.beginPath();
    ctx.moveTo(-54, -16);
    ctx.lineTo(54, -10);
    ctx.lineTo(48, 2);
    ctx.lineTo(-48, -2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (part.styleTag === 'lightbar') {
    const flash = Math.floor(animSec * 5) % 2 === 0;
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-46, 8, 92, 8);
    ctx.fillStyle = flash ? '#3B82F6' : '#EF4444';
    ctx.beginPath();
    ctx.roundRect(-42, -12, 42, 20, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = flash ? '#EF4444' : '#3B82F6';
    ctx.beginPath();
    ctx.roundRect(0, -12, 42, 20, 5);
    ctx.fill();
    ctx.stroke();
  } else if (part.styleTag === 'rocket') {
    [-16, 16].forEach((ry) => {
      ctx.fillStyle = paintGrad;
      ctx.beginPath();
      ctx.roundRect(-30, ry - 10, 62, 18, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-38, ry - 8, 9, 14);
      ctx.fillStyle = '#F97316';
      ctx.beginPath();
      ctx.moveTo(-38, ry - 7);
      ctx.lineTo(-56 - Math.sin(animSec * 16) * 4, ry - 1);
      ctx.lineTo(-38, ry + 5);
      ctx.closePath();
      ctx.fill();
    });
  } else {
    ctx.fillStyle = '#94A3B8';
    ctx.font = 'bold 28px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('➖', 0, 0);
  }
  ctx.restore();
}

