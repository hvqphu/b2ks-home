import { BuildingShape, GaragePartDef, GarageVehicleConfig, Member, RobotSkinId } from '../types/b2ks';
import { formatFamilyBrand } from './constants';
import { drawGaragePart2D, drawVehicleSidePreview2D } from './garageSystem';
import {
  drawDetailedChibiOnContext,
  drawProtestantChurch2D,
  drawShopBuilding,
  drawStreetTownhouse,
  LightingInfo,
  ShopBuildingConfig,
} from './worldRenderer';

const SHOP_PREVIEW_PRESETS: Record<string, ShopBuildingConfig> = {
  supermarket: {
    buildingType: 'supermarket',
    title: '🏪 SIÊU THỊ GIA ĐÌNH B2KS',
    npcName: 'Thu Ngân Linh',
    npcHairStyle: 'long',
    npcHairColor: '#4E342E',
    npcShirtColor: '#E67E22',
    npcShirtPattern: 'collar',
    npcPantsColor: '#2C3E50',
    npcPantsStyle: 'skirt',
    npcOutfit: '',
  },
  cross_world: {
    buildingType: 'cross_world',
    title: '🌌 TRUNG TÂM XUYÊN THẾ GIỚI',
    npcName: 'Thủ Kho Orion',
    npcHairStyle: 'spiky',
    npcHairColor: '#4F46E5',
    npcShirtColor: '#D97706',
    npcShirtPattern: 'star',
    npcPantsColor: '#1E1B4B',
    npcPantsStyle: 'pants',
    npcOutfit: '👑',
  },
  pet_shop: {
    buildingType: 'pet_shop',
    title: '🐾 CỬA HÀNG THÚ CƯNG B2KS',
    npcName: 'Cô My Thú Cưng',
    npcHairStyle: 'ponytail',
    npcHairColor: '#D97706',
    npcShirtColor: '#EC4899',
    npcShirtPattern: 'heart',
    npcPantsColor: '#7C3AED',
    npcPantsStyle: 'skirt',
    npcOutfit: '🎀',
  },
  arcade: {
    buildingType: 'arcade',
    title: '🕹️ KHU VUI CHƠI ONLINE (1⭐)',
    npcName: 'Quản Trò Bin',
    npcHairStyle: 'spiky',
    npcHairColor: '#2C3E50',
    npcShirtColor: '#E74C3C',
    npcShirtPattern: 'star',
    npcPantsColor: '#2980B9',
    npcPantsStyle: 'shorts',
    npcOutfit: '🎮',
  },
  lab: {
    buildingType: 'lab',
    title: '🧪 PHÒNG THÍ NGHIỆM B2KS',
    npcName: 'Giáo Sư Neo',
    npcHairStyle: 'spiky',
    npcHairColor: '#38BDF8',
    npcShirtColor: '#0284C7',
    npcShirtPattern: 'star',
    npcPantsColor: '#1E293B',
    npcPantsStyle: 'pants',
    npcOutfit: '🥽',
  },
  flea_market: {
    buildingType: 'flea_market',
    title: '🎪 CHỢ TRỜI B2KS',
    npcName: 'Cô Tám Chợ Trời',
    npcHairStyle: 'pigtails',
    npcHairColor: '#92400E',
    npcShirtColor: '#F59E0B',
    npcShirtPattern: 'collar',
    npcPantsColor: '#78350F',
    npcPantsStyle: 'skirt',
    npcOutfit: '👒',
  },
  english: {
    buildingType: 'english',
    title: '🎓 TRUNG TÂM TIẾNG ANH B2KS',
    npcName: 'Cô Giáo Mai',
    npcHairStyle: 'long',
    npcHairColor: '#4E342E',
    npcShirtColor: '#16A085',
    npcShirtPattern: 'collar',
    npcPantsColor: '#2C3E50',
    npcPantsStyle: 'skirt',
    npcOutfit: '🎓',
  },
  fashion: {
    buildingType: 'fashion',
    title: '👗 CỬA HÀNG THỜI TRANG',
    npcName: 'Nhà Thiết Kế Vy',
    npcHairStyle: 'pigtails',
    npcHairColor: '#8E44AD',
    npcShirtColor: '#E91E63',
    npcShirtPattern: 'heart',
    npcPantsColor: '#8E44AD',
    npcPantsStyle: 'skirt',
    npcOutfit: '🎀',
  },
  salon: {
    buildingType: 'salon',
    title: '💇 SALON TÓC NGHỆ THUẬT',
    npcName: 'Stylist Tuấn Anh',
    npcHairStyle: 'spiky',
    npcHairColor: '#2980B9',
    npcShirtColor: '#8E44AD',
    npcShirtPattern: 'vest',
    npcPantsColor: '#2C3E50',
    npcPantsStyle: 'pants',
    npcOutfit: '',
  },
  zoo: {
    buildingType: 'zoo',
    title: '🦁 SỞ THÚ ẢO B2KS ZOO',
    npcName: 'Hướng Dẫn Viên Bi',
    npcHairStyle: 'short',
    npcHairColor: '#78350F',
    npcShirtColor: '#15803D',
    npcShirtPattern: 'collar',
    npcPantsColor: '#B45309',
    npcPantsStyle: 'shorts',
    npcOutfit: '🤠',
  },
  mini_garage: {
    buildingType: 'mini_garage',
    title: '🔧 MINI GARAGE (THỬ NGHIỆM)',
    npcName: 'Thợ Máy Tí',
    npcHairStyle: 'spiky',
    npcHairColor: '#1E293B',
    npcShirtColor: '#EA580C',
    npcShirtPattern: 'collar',
    npcPantsColor: '#334155',
    npcPantsStyle: 'pants',
    npcOutfit: '🧢',
  },
  coffee_shop: {
    buildingType: 'coffee_shop',
    title: '☕ COZY BREW COFFEE',
    npcName: 'Barista Bông',
    npcHairStyle: 'ponytail',
    npcHairColor: '#78350F',
    npcShirtColor: '#15803D',
    npcShirtPattern: 'collar',
    npcPantsColor: '#451A03',
    npcPantsStyle: 'skirt',
    npcOutfit: '☕',
  },
};

export function renderBuilding2DDataUrl(
  buildingKey: string,
  shape: BuildingShape,
  houseStyle: 'warm' | 'modern' | 'pastel',
  isNight: boolean,
  familyName = 'B2KS'
): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  const isHouse = buildingKey === 'house';
  canvas.width = 300;
  canvas.height = isHouse ? 320 : 280;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Sky / Turf backdrop
  const skyGrad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  if (isNight) {
    skyGrad.addColorStop(0, '#0F172A');
    skyGrad.addColorStop(0.68, '#1E293B');
    skyGrad.addColorStop(0.69, '#334155');
    skyGrad.addColorStop(1, '#1E293B');
  } else {
    skyGrad.addColorStop(0, '#BAE6FD');
    skyGrad.addColorStop(0.68, '#E0F2FE');
    skyGrad.addColorStop(0.69, '#86EFAC');
    skyGrad.addColorStop(1, '#4ADE80');
  }
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (isNight) {
    ctx.fillStyle = '#FEF9C3';
    [
      [34, 28, 1.5],
      [92, 18, 1.2],
      [212, 24, 1.6],
      [262, 44, 1.3],
      [56, 62, 1.1],
    ].forEach(([sx, sy, sr]) => {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  const lighting: LightingInfo = isNight
    ? {
        phase: 'night',
        label: 'Ban đêm',
        skyTop: '#0F172A',
        skyBottom: '#1E293B',
        overlayAlpha: 0.25,
        overlayColor: '#0F172A',
        isNight: true,
      }
    : {
        phase: 'day',
        label: 'Ban ngày',
        skyTop: '#BAE6FD',
        skyBottom: '#E0F2FE',
        overlayAlpha: 0,
        overlayColor: '#FFFFFF',
        isNight: false,
      };

  ctx.save();
  if (isHouse) {
    ctx.translate(150, 234);
    ctx.scale(0.92, 0.92);
    drawStreetTownhouse(ctx, 0, 0, houseStyle, lighting, familyName, shape);
  } else if (buildingKey === 'church') {
    ctx.translate(150, 212);
    ctx.scale(0.84, 0.84);
    drawProtestantChurch2D(ctx, 0, 0, lighting, shape);
  } else {
    const preset = SHOP_PREVIEW_PRESETS[buildingKey] || SHOP_PREVIEW_PRESETS.supermarket;
    ctx.translate(150, 182);
    ctx.scale(0.94, 0.94);
    drawShopBuilding(
      ctx,
      0,
      0,
      {
        ...preset,
        title: formatFamilyBrand(preset.title, familyName),
        shape,
      },
      lighting
    );
  }
  ctx.restore();

  return canvas.toDataURL('image/png');
}

export function renderCharacter2DDataUrl(member: Partial<Member> & { name: string }): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 168;
  canvas.height = 168;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.clearRect(0, 0, 168, 168);
  drawDetailedChibiOnContext(
    ctx,
    {
      ...member,
      x: 84,
      y: 112,
      dir: 'down',
      speech: null,
    },
    false,
    1.5,
    false,
    false
  );
  return canvas.toDataURL('image/png');
}

export function renderHelperRobotSVG(skin: RobotSkinId, size = 148): string {
  if (skin === 'doraemon') {
    return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="60" cy="109" rx="28" ry="5" fill="#0F172A" opacity="0.16"/>
      <!-- Take-copter propeller -->
      <rect x="58" y="8" width="4" height="12" rx="2" fill="#D97706" stroke="#1E293B" stroke-width="1.6"/>
      <ellipse cx="60" cy="9" rx="18" ry="3.2" fill="#FACC15" stroke="#1E293B" stroke-width="1.6"/>
      <circle cx="60" cy="9" r="3" fill="#B45309"/>
      <!-- Feet & Arms -->
      <ellipse cx="47" cy="103" rx="10" ry="5.5" fill="#FFFFFF" stroke="#1E293B" stroke-width="2.2"/>
      <ellipse cx="73" cy="103" rx="10" ry="5.5" fill="#FFFFFF" stroke="#1E293B" stroke-width="2.2"/>
      <path d="M 35 66 Q 22 72 24 81" fill="none" stroke="#0EA5E9" stroke-width="9" stroke-linecap="round"/>
      <circle cx="23" cy="82" r="5.5" fill="#FFFFFF" stroke="#1E293B" stroke-width="2"/>
      <path d="M 85 66 Q 98 72 96 81" fill="none" stroke="#0EA5E9" stroke-width="9" stroke-linecap="round"/>
      <circle cx="97" cy="82" r="5.5" fill="#FFFFFF" stroke="#1E293B" stroke-width="2"/>
      <!-- Body & Belly & 4D Pocket -->
      <ellipse cx="60" cy="79" rx="24" ry="23" fill="#0EA5E9" stroke="#1E293B" stroke-width="2.4"/>
      <ellipse cx="60" cy="81" rx="17" ry="17" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.8"/>
      <path d="M 48 80 A 12 11 0 0 0 72 80 Z" fill="#F8FAFC" stroke="#1E293B" stroke-width="1.8"/>
      <!-- Red collar + Gold bell -->
      <rect x="42" y="56" width="36" height="5.5" rx="2.7" fill="#EF4444" stroke="#1E293B" stroke-width="1.8"/>
      <circle cx="60" cy="63" r="5" fill="#FACC15" stroke="#1E293B" stroke-width="1.8"/>
      <circle cx="60" cy="64.5" r="1.4" fill="#1E293B"/>
      <!-- Head & Face -->
      <circle cx="60" cy="39" r="24" fill="#0EA5E9" stroke="#1E293B" stroke-width="2.4"/>
      <ellipse cx="60" cy="43" rx="20" ry="17.5" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.8"/>
      <ellipse cx="54" cy="30" rx="4.5" ry="6" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.8"/>
      <ellipse cx="66" cy="30" rx="4.5" ry="6" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.8"/>
      <circle cx="55.5" cy="31" r="2" fill="#0F172A"/>
      <circle cx="64.5" cy="31" r="2" fill="#0F172A"/>
      <circle cx="60" cy="37" r="3.6" fill="#EF4444" stroke="#1E293B" stroke-width="1.5"/>
      <circle cx="58.8" cy="35.8" r="1" fill="#FFFFFF"/>
      <line x1="60" y1="40.5" x2="60" y2="50" stroke="#1E293B" stroke-width="1.8"/>
      <path d="M 48 47 Q 60 56 72 47" fill="none" stroke="#1E293B" stroke-width="2" stroke-linecap="round"/>
      <line x1="36" y1="39" x2="48" y2="41" stroke="#1E293B" stroke-width="1.5"/>
      <line x1="35" y1="44" x2="48" y2="44" stroke="#1E293B" stroke-width="1.5"/>
      <line x1="72" y1="41" x2="84" y2="39" stroke="#1E293B" stroke-width="1.5"/>
      <line x1="72" y1="44" x2="85" y2="44" stroke="#1E293B" stroke-width="1.5"/>
    </svg>`;
  }

  if (skin === 'doraemi') {
    return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="60" cy="109" rx="28" ry="5" fill="#0F172A" opacity="0.16"/>
      <!-- Tulip tail peeking on right -->
      <path d="M 81 87 Q 93 84 95 76" fill="none" stroke="#22C55E" stroke-width="3" stroke-linecap="round"/>
      <circle cx="96" cy="74" r="5" fill="#EF4444" stroke="#1E293B" stroke-width="1.8"/>
      <!-- Feet & Arms -->
      <ellipse cx="47" cy="103" rx="10" ry="5.5" fill="#FFFFFF" stroke="#1E293B" stroke-width="2.2"/>
      <ellipse cx="73" cy="103" rx="10" ry="5.5" fill="#FFFFFF" stroke="#1E293B" stroke-width="2.2"/>
      <path d="M 35 67 Q 22 73 24 82" fill="none" stroke="#FACC15" stroke-width="9" stroke-linecap="round"/>
      <circle cx="23" cy="83" r="5.5" fill="#FFFFFF" stroke="#1E293B" stroke-width="2"/>
      <path d="M 85 67 Q 98 73 96 82" fill="none" stroke="#FACC15" stroke-width="9" stroke-linecap="round"/>
      <circle cx="97" cy="83" r="5.5" fill="#FFFFFF" stroke="#1E293B" stroke-width="2"/>
      <!-- Golden-Yellow Body & Belly & Pink-Trimmed 4D Pocket -->
      <ellipse cx="60" cy="80" rx="23.5" ry="22.5" fill="#FACC15" stroke="#1E293B" stroke-width="2.4"/>
      <ellipse cx="60" cy="82" rx="17" ry="16.5" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.8"/>
      <path d="M 48 80 A 12 11 0 0 0 72 80 Z" fill="#F9A8D4" stroke="#EF4444" stroke-width="2"/>
      <!-- Sky-blue Collar + Gold Bell -->
      <rect x="42" y="57" width="36" height="5.5" rx="2.7" fill="#38BDF8" stroke="#1E293B" stroke-width="1.8"/>
      <circle cx="60" cy="64" r="5" fill="#F59E0B" stroke="#1E293B" stroke-width="1.8"/>
      <circle cx="60" cy="65.5" r="1.4" fill="#1E293B"/>
      <!-- Giant Red Ribbon Bow Ears on top -->
      <path d="M 60 19 L 40 8 Q 34 15 41 24 Z" fill="#EF4444" stroke="#1E293B" stroke-width="2.1"/>
      <path d="M 60 19 L 80 8 Q 86 15 79 24 Z" fill="#EF4444" stroke="#1E293B" stroke-width="2.1"/>
      <circle cx="60" cy="18" r="5.5" fill="#DC2626" stroke="#1E293B" stroke-width="2"/>
      <!-- Round Yellow Head & White Face -->
      <circle cx="60" cy="40" r="23" fill="#FACC15" stroke="#1E293B" stroke-width="2.4"/>
      <ellipse cx="60" cy="44" rx="19" ry="16.5" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.8"/>
      <!-- Eyes + Eyelashes -->
      <ellipse cx="54" cy="33" rx="4.2" ry="5.5" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.8"/>
      <ellipse cx="66" cy="33" rx="4.2" ry="5.5" fill="#FFFFFF" stroke="#1E293B" stroke-width="1.8"/>
      <line x1="49" y1="29" x2="46" y2="26.5" stroke="#1E293B" stroke-width="1.8" stroke-linecap="round"/>
      <line x1="71" y1="29" x2="74" y2="26.5" stroke="#1E293B" stroke-width="1.8" stroke-linecap="round"/>
      <circle cx="55" cy="33.5" r="2" fill="#0F172A"/>
      <circle cx="65" cy="33.5" r="2" fill="#0F172A"/>
      <!-- Cheeks, Pink Nose, Smile & Whiskers -->
      <ellipse cx="44" cy="45" rx="4" ry="2.4" fill="#F9A8D4"/>
      <ellipse cx="76" cy="45" rx="4" ry="2.4" fill="#F9A8D4"/>
      <circle cx="60" cy="39" r="3.4" fill="#F43F5E" stroke="#1E293B" stroke-width="1.5"/>
      <line x1="60" y1="42.5" x2="60" y2="49" stroke="#1E293B" stroke-width="1.6"/>
      <path d="M 50 48 Q 60 55 70 48" fill="none" stroke="#1E293B" stroke-width="2" stroke-linecap="round"/>
      <line x1="37" y1="40" x2="47" y2="42" stroke="#1E293B" stroke-width="1.4"/>
      <line x1="36" y1="44" x2="47" y2="44" stroke="#1E293B" stroke-width="1.4"/>
      <line x1="73" y1="42" x2="83" y2="40" stroke="#1E293B" stroke-width="1.4"/>
      <line x1="73" y1="44" x2="84" y2="44" stroke="#1E293B" stroke-width="1.4"/>
    </svg>`;
  }

  if (skin === 'gundam') {
    return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <ellipse cx="60" cy="109" rx="28" ry="5" fill="#0F172A" opacity="0.16"/>
      <!-- Backpack Winglets -->
      <polygon points="38,52 16,38 24,62" fill="#E2E8F0" stroke="#1E293B" stroke-width="2"/>
      <polygon points="82,52 104,38 96,62" fill="#E2E8F0" stroke="#1E293B" stroke-width="2"/>
      <!-- Boots & Legs -->
      <rect x="42" y="84" width="13" height="16" rx="4" fill="#F8FAFC" stroke="#1E293B" stroke-width="2.2"/>
      <rect x="65" y="84" width="13" height="16" rx="4" fill="#F8FAFC" stroke="#1E293B" stroke-width="2.2"/>
      <rect x="40" y="96" width="17" height="10" rx="4" fill="#EF4444" stroke="#1E293B" stroke-width="2.2"/>
      <rect x="63" y="96" width="17" height="10" rx="4" fill="#EF4444" stroke="#1E293B" stroke-width="2.2"/>
      <!-- Arms & Shoulder Pauldrons -->
      <rect x="24" y="62" width="12" height="22" rx="5" fill="#F8FAFC" stroke="#1E293B" stroke-width="2"/>
      <rect x="84" y="62" width="12" height="22" rx="5" fill="#F8FAFC" stroke="#1E293B" stroke-width="2"/>
      <rect x="22" y="55" width="16" height="12" rx="5" fill="#2563EB" stroke="#1E293B" stroke-width="2"/>
      <rect x="82" y="55" width="16" height="12" rx="5" fill="#2563EB" stroke="#1E293B" stroke-width="2"/>
      <!-- Torso Armor -->
      <rect x="39" y="56" width="42" height="30" rx="8" fill="#2563EB" stroke="#1E293B" stroke-width="2.4"/>
      <rect x="52" y="61" width="16" height="14" rx="4" fill="#EF4444" stroke="#1E293B" stroke-width="1.8"/>
      <rect x="43" y="63" width="6" height="5" rx="1.5" fill="#FACC15" stroke="#1E293B" stroke-width="1.3"/>
      <rect x="71" y="63" width="6" height="5" rx="1.5" fill="#FACC15" stroke="#1E293B" stroke-width="1.3"/>
      <circle cx="60" cy="81" r="4.5" fill="#FACC15" stroke="#1E293B" stroke-width="1.5"/>
      <!-- SD Helmet + Cyan Visor + Golden V-Fin -->
      <rect x="35" y="21" width="50" height="36" rx="15" fill="#FFFFFF" stroke="#1E293B" stroke-width="2.4"/>
      <rect x="56" y="14" width="8" height="11" rx="3" fill="#EF4444" stroke="#1E293B" stroke-width="1.8"/>
      <rect x="43" y="34" width="34" height="12" rx="5" fill="#0F172A"/>
      <rect x="46" y="36" width="28" height="8" rx="3" fill="#38BDF8"/>
      <circle cx="53" cy="40" r="2" fill="#FFFFFF"/>
      <circle cx="67" cy="40" r="2" fill="#FFFFFF"/>
      <polygon points="60,25 32,12 48,29" fill="#FACC15" stroke="#1E293B" stroke-width="1.8"/>
      <polygon points="60,25 88,12 72,29" fill="#FACC15" stroke="#1E293B" stroke-width="1.8"/>
      <circle cx="60" cy="26" r="4" fill="#EF4444" stroke="#1E293B" stroke-width="1.6"/>
      <rect x="54" y="49" width="12" height="6" rx="3" fill="#EF4444" stroke="#1E293B" stroke-width="1.5"/>
    </svg>`;
  }

  // WALL-E
  return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="60" cy="109" rx="30" ry="5" fill="#0F172A" opacity="0.16"/>
    <!-- Treads -->
    <rect x="27" y="83" width="17" height="23" rx="6" fill="#334155" stroke="#0F172A" stroke-width="2.2"/>
    <rect x="76" y="83" width="17" height="23" rx="6" fill="#334155" stroke="#0F172A" stroke-width="2.2"/>
    <circle cx="35.5" cy="91" r="4" fill="#CBD5E1"/>
    <circle cx="84.5" cy="91" r="4" fill="#CBD5E1"/>
    <!-- Arms -->
    <rect x="22" y="61" width="14" height="8" rx="4" fill="#94A3B8" stroke="#1E293B" stroke-width="2"/>
    <rect x="84" y="61" width="14" height="8" rx="4" fill="#94A3B8" stroke="#1E293B" stroke-width="2"/>
    <!-- Amber Chassis + Solar Display -->
    <rect x="35" y="54" width="50" height="40" rx="10" fill="#F59E0B" stroke="#1E293B" stroke-width="2.4"/>
    <rect x="42" y="62" width="36" height="22" rx="5" fill="#334155" stroke="#1E293B" stroke-width="1.8"/>
    <circle cx="50" cy="73" r="4.5" fill="#FACC15"/>
    <rect x="60" y="67" width="12" height="3.2" rx="1.5" fill="#4ADE80"/>
    <rect x="60" y="72" width="12" height="3.2" rx="1.5" fill="#4ADE80"/>
    <rect x="60" y="77" width="12" height="3.2" rx="1.5" fill="#FACC15"/>
    <!-- Neck -->
    <rect x="55" y="38" width="10" height="17" rx="4" fill="#CBD5E1" stroke="#1E293B" stroke-width="2"/>
    <!-- Twin Tilted Binocular Eyes -->
    <g transform="rotate(-8 46 31)">
      <rect x="31" y="21" width="26" height="20" rx="7" fill="#CBD5E1" stroke="#1E293B" stroke-width="2.2"/>
      <circle cx="44" cy="31" r="7" fill="#0F172A"/>
      <circle cx="44" cy="31" r="5" fill="#38BDF8"/>
      <circle cx="42" cy="29" r="1.8" fill="#FFFFFF"/>
    </g>
    <g transform="rotate(8 74 31)">
      <rect x="63" y="21" width="26" height="20" rx="7" fill="#CBD5E1" stroke="#1E293B" stroke-width="2.2"/>
      <circle cx="76" cy="31" r="7" fill="#0F172A"/>
      <circle cx="76" cy="31" r="5" fill="#38BDF8"/>
      <circle cx="74" cy="29" r="1.8" fill="#FFFFFF"/>
    </g>
  </svg>`;
}

export function renderOutdoorLandmarkSVG(
  type: 'eng_park' | 'fountain_plaza' | 'reading_corner' | 'soccer' | 'parking_lot',
  size = 148
): string {
  if (type === 'parking_lot') {
    return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <rect x="6" y="14" width="108" height="92" rx="12" fill="#334155" stroke="#0F172A" stroke-width="2.6"/>
      <rect x="12" y="20" width="96" height="80" rx="8" fill="#1E293B" stroke="#94A3B8" stroke-width="1.6"/>
      <line x1="36" y1="24" x2="36" y2="70" stroke="#F8FAFC" stroke-width="2"/>
      <line x1="60" y1="24" x2="60" y2="70" stroke="#F8FAFC" stroke-width="2"/>
      <line x1="84" y1="24" x2="84" y2="70" stroke="#F8FAFC" stroke-width="2"/>
      <rect x="17" y="28" width="14" height="24" rx="4" fill="#EF4444" stroke="#FFFFFF" stroke-width="1.2"/>
      <rect x="65" y="28" width="14" height="24" rx="4" fill="#38BDF8" stroke="#FFFFFF" stroke-width="1.2"/>
      <rect x="40" y="72" width="40" height="18" rx="5" fill="#0284C7" stroke="#FACC15" stroke-width="2"/>
      <text x="60" y="84" font-size="11" font-weight="bold" text-anchor="middle" fill="#FFFFFF">P 4 Ô</text>
    </svg>`;
  }

  if (type === 'eng_park') {
    return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <rect x="6" y="10" width="108" height="100" rx="16" fill="#DCFCE7" stroke="#16A34A" stroke-width="2.4"/>
      <circle cx="24" cy="36" r="14" fill="#22C55E" stroke="#14532D" stroke-width="2"/>
      <circle cx="96" cy="36" r="14" fill="#22C55E" stroke="#14532D" stroke-width="2"/>
      <!-- Gazebo -->
      <polygon points="60,18 28,44 92,44" fill="#0D9488" stroke="#1E293B" stroke-width="2.2"/>
      <rect x="38" y="44" width="6" height="32" fill="#92400E" stroke="#1E293B" stroke-width="1.8"/>
      <rect x="76" y="44" width="6" height="32" fill="#92400E" stroke="#1E293B" stroke-width="1.8"/>
      <rect x="30" y="76" width="60" height="8" rx="3" fill="#CBD5E1" stroke="#1E293B" stroke-width="1.8"/>
      <rect x="39" y="50" width="42" height="16" rx="4" fill="#FFFFFF" stroke="#0F766E" stroke-width="2"/>
      <text x="60" y="61.5" font-size="9" font-weight="bold" text-anchor="middle" fill="#0F766E">SPEAK! 💬</text>
      <rect x="26" y="90" width="68" height="10" rx="4" fill="#B45309" stroke="#1E293B" stroke-width="1.8"/>
    </svg>`;
  }

  if (type === 'fountain_plaza') {
    return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <rect x="6" y="10" width="108" height="100" rx="16" fill="#E0F2FE" stroke="#0284C7" stroke-width="2.4"/>
      <ellipse cx="60" cy="86" rx="42" ry="16" fill="#CBD5E1" stroke="#334155" stroke-width="2.2"/>
      <ellipse cx="60" cy="84" rx="34" ry="12" fill="#38BDF8" stroke="#0369A1" stroke-width="1.8"/>
      <rect x="53" y="52" width="14" height="32" fill="#E2E8F0" stroke="#334155" stroke-width="2"/>
      <ellipse cx="60" cy="54" rx="20" ry="7" fill="#E2E8F0" stroke="#334155" stroke-width="2"/>
      <path d="M 60 52 Q 46 28 36 52" fill="none" stroke="#38BDF8" stroke-width="3" stroke-linecap="round"/>
      <path d="M 60 52 Q 74 28 84 52" fill="none" stroke="#38BDF8" stroke-width="3" stroke-linecap="round"/>
      <path d="M 60 50 L 60 22" fill="none" stroke="#BAE6FD" stroke-width="4" stroke-linecap="round"/>
      <circle cx="60" cy="20" r="4" fill="#7DD3FC"/>
    </svg>`;
  }

  if (type === 'reading_corner') {
    return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
      <rect x="6" y="10" width="108" height="100" rx="16" fill="#ECFDF5" stroke="#059669" stroke-width="2.4"/>
      <!-- Pergola beams -->
      <rect x="20" y="24" width="80" height="10" rx="3" fill="#B45309" stroke="#1E293B" stroke-width="2"/>
      <rect x="26" y="34" width="7" height="58" fill="#92400E" stroke="#1E293B" stroke-width="1.8"/>
      <rect x="87" y="34" width="7" height="58" fill="#92400E" stroke="#1E293B" stroke-width="1.8"/>
      <!-- Open Book Shelf + Bench -->
      <rect x="38" y="42" width="44" height="28" rx="4" fill="#FEF3C7" stroke="#78350F" stroke-width="2"/>
      <rect x="43" y="47" width="7" height="18" fill="#EF4444"/>
      <rect x="52" y="47" width="7" height="18" fill="#3B82F6"/>
      <rect x="61" y="47" width="7" height="18" fill="#10B981"/>
      <rect x="70" y="47" width="7" height="18" fill="#F59E0B"/>
      <rect x="34" y="78" width="52" height="14" rx="5" fill="#059669" stroke="#1E293B" stroke-width="2"/>
    </svg>`;
  }

  // soccer
  return `<svg viewBox="0 0 120 120" width="${size}" height="${size}" xmlns="http://www.w3.org/2000/svg">
    <rect x="6" y="14" width="108" height="92" rx="12" fill="#16A34A" stroke="#14532D" stroke-width="2.6"/>
    <rect x="14" y="22" width="92" height="76" rx="4" fill="none" stroke="#FFFFFF" stroke-width="2.4"/>
    <line x1="60" y1="22" x2="60" y2="98" stroke="#FFFFFF" stroke-width="2"/>
    <circle cx="60" cy="60" r="14" fill="none" stroke="#FFFFFF" stroke-width="2"/>
    <rect x="14" y="42" width="14" height="36" fill="none" stroke="#FFFFFF" stroke-width="2"/>
    <rect x="92" y="42" width="14" height="36" fill="none" stroke="#FFFFFF" stroke-width="2"/>
    <circle cx="60" cy="60" r="8" fill="#FFFFFF" stroke="#0F172A" stroke-width="2"/>
    <polygon points="60,55 63.5,58 62,62 58,62 56.5,58" fill="#0F172A"/>
  </svg>`;
}

export function renderDecorativeBuilding2DDataUrl(
  variant: string,
  palette: { wall: string; accent: string; roof: string },
  isNight: boolean,
  _label = ''
): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 280;
  canvas.height = 260;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Backdrop sky & turf
  const sky = ctx.createLinearGradient(0, 0, 0, canvas.height);
  if (isNight) {
    sky.addColorStop(0, '#0F172A');
    sky.addColorStop(0.7, '#1E293B');
    sky.addColorStop(0.71, '#14532D');
    sky.addColorStop(1, '#064E3B');
  } else {
    sky.addColorStop(0, '#BAE6FD');
    sky.addColorStop(0.7, '#E0F2FE');
    sky.addColorStop(0.71, '#86EFAC');
    sky.addColorStop(1, '#4ADE80');
  }
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (isNight) {
    ctx.fillStyle = '#FEF08A';
    [[32, 24], [84, 42], [210, 22], [248, 52], [150, 18]].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.arc(sx, sy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Stone base pad
  ctx.fillStyle = '#E2E8F0';
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(36, 196, 208, 22, 6);
  ctx.fill();
  ctx.stroke();

  const winColor = isNight ? '#FEF08A' : '#7DD3FC';
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#1E293B';

  if (variant === 'xmas_tree') {
    // Festive plinth + Giant tiered Christmas tree + glow ornaments + star + gifts
    ctx.fillStyle = '#B91C1C';
    ctx.beginPath();
    ctx.ellipse(140, 206, 62, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#78350F';
    ctx.fillRect(128, 174, 24, 30);
    ctx.strokeRect(128, 174, 24, 30);

    const tiers = [
      { y: 142, w: 136, h: 48, col: '#166534' },
      { y: 110, w: 110, h: 44, col: '#15803D' },
      { y: 80, w: 82, h: 40, col: '#166534' },
      { y: 52, w: 54, h: 36, col: '#15803D' },
    ];
    tiers.forEach((t, ti) => {
      ctx.fillStyle = t.col;
      ctx.beginPath();
      ctx.moveTo(140, t.y - t.h * 0.55);
      ctx.lineTo(140 - t.w / 2, t.y + t.h * 0.45);
      ctx.lineTo(140 + t.w / 2, t.y + t.h * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Snow frost hem
      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.ellipse(140, t.y + t.h * 0.43, t.w * 0.48, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      // Ornaments
      const orbs = ['#FACC15', '#EF4444', '#38BDF8', '#EC4899'];
      for (let oi = -1; oi <= 1; oi++) {
        ctx.fillStyle = orbs[(ti + oi + 3) % orbs.length];
        ctx.beginPath();
        ctx.arc(140 + oi * (t.w * 0.22), t.y + 8, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    });
    // Star on top
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    for (let si = 0; si < 10; si++) {
      const ang = -Math.PI / 2 + (si * Math.PI) / 5;
      const rad = si % 2 === 0 ? 15 : 6.5;
      const px = 140 + Math.cos(ang) * rad;
      const py = 24 + Math.sin(ang) * rad;
      if (si === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Gifts
    [
      { x: 92, w: 22, h: 18, c: '#EF4444' },
      { x: 168, w: 24, h: 20, c: '#2563EB' },
      { x: 118, w: 18, h: 15, c: '#FACC15' },
    ].forEach((gf) => {
      ctx.fillStyle = gf.c;
      ctx.fillRect(gf.x, 196 - gf.h, gf.w, gf.h);
      ctx.strokeRect(gf.x, 196 - gf.h, gf.w, gf.h);
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(gf.x + gf.w / 2 - 2, 196 - gf.h, 4, gf.h);
    });
  } else if (variant === 'xmas_snowman') {
    // Giant Snowman + top hat + red scarf + lantern
    ctx.fillStyle = '#FFFFFF';
    [
      { y: 170, r: 36 },
      { y: 122, r: 27 },
      { y: 82, r: 21 },
    ].forEach((b) => {
      ctx.beginPath();
      ctx.arc(140, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
    // Scarf
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.roundRect(118, 98, 44, 11, 5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.roundRect(148, 105, 13, 30, 4);
    ctx.fill();
    ctx.stroke();
    // Top Hat
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.roundRect(116, 59, 48, 7, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(123, 33, 34, 26);
    ctx.strokeRect(123, 33, 34, 26);
    ctx.fillStyle = '#DC2626';
    ctx.fillRect(123, 52, 34, 6);
    // Carrot nose + eyes + buttons
    ctx.fillStyle = '#F97316';
    ctx.beginPath();
    ctx.moveTo(140, 82);
    ctx.lineTo(157, 86);
    ctx.lineTo(140, 90);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    [-7, 7].forEach((ex) => {
      ctx.beginPath();
      ctx.arc(140 + ex, 75, 2.8, 0, Math.PI * 2);
      ctx.fill();
    });
    [118, 132, 146].forEach((by) => {
      ctx.beginPath();
      ctx.arc(140, by, 3.4, 0, Math.PI * 2);
      ctx.fill();
    });
    // Vintage Lantern on left
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(74, 200);
    ctx.lineTo(74, 120);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.fillStyle = isNight ? '#FDE047' : '#FEF08A';
    ctx.fillRect(66, 104, 16, 20);
    ctx.strokeRect(66, 104, 16, 20);
  } else if (variant === 'xmas_sleigh') {
    // Crimson & Gold Sleigh + Gifts + Rudolph Reindeer
    ctx.strokeStyle = '#D97706';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(46, 194);
    ctx.lineTo(136, 194);
    ctx.quadraticCurveTo(150, 194, 152, 180);
    ctx.stroke();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.2;
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.roundRect(54, 142, 84, 42, [10, 10, 14, 14]);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(54, 140, 84, 7);
    ctx.strokeRect(54, 140, 84, 7);
    // Gift boxes
    [
      { x: 64, y: 120, s: 22, c: '#2563EB' },
      { x: 92, y: 124, s: 18, c: '#10B981' },
      { x: 78, y: 104, s: 18, c: '#EC4899' },
    ].forEach((gBox) => {
      ctx.fillStyle = gBox.c;
      ctx.fillRect(gBox.x, gBox.y, gBox.s, gBox.s);
      ctx.strokeRect(gBox.x, gBox.y, gBox.s, gBox.s);
    });
    // Reindeer
    ctx.fillStyle = '#92400E';
    ctx.beginPath();
    ctx.roundRect(172, 148, 46, 24, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillRect(204, 126, 12, 26);
    ctx.strokeRect(204, 126, 12, 26);
    ctx.beginPath();
    ctx.roundRect(202, 114, 24, 16, 6);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(228, 122, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    [176, 188, 204, 214].forEach((lx) => {
      ctx.fillStyle = '#92400E';
      ctx.fillRect(lx, 172, 5, 22);
      ctx.strokeRect(lx, 172, 5, 22);
    });
    // Harness line
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(138, 158);
    ctx.lineTo(174, 158);
    ctx.stroke();
  } else if (variant === 'clock_tower') {
    ctx.fillStyle = palette.wall;
    ctx.fillRect(102, 74, 76, 124);
    ctx.strokeRect(102, 74, 76, 124);
    ctx.fillStyle = palette.accent;
    ctx.fillRect(102, 74, 76, 16);
    ctx.fillStyle = palette.roof;
    ctx.beginPath();
    ctx.moveTo(140, 22);
    ctx.lineTo(94, 74);
    ctx.lineTo(186, 74);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FEF9C3';
    ctx.beginPath();
    ctx.arc(140, 112, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(140, 112);
    ctx.lineTo(140, 98);
    ctx.moveTo(140, 112);
    ctx.lineTo(152, 116);
    ctx.stroke();
    ctx.fillStyle = '#78350F';
    ctx.beginPath();
    ctx.roundRect(126, 160, 28, 38, [12, 12, 0, 0]);
    ctx.fill();
    ctx.stroke();
  } else if (variant === 'lotus_pond') {
    ctx.fillStyle = '#94A3B8';
    ctx.beginPath();
    ctx.ellipse(140, 176, 94, 34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isNight ? '#0284C7' : '#38BDF8';
    ctx.beginPath();
    ctx.ellipse(140, 176, 84, 27, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#9A3412';
    ctx.fillRect(124, 144, 32, 62);
    ctx.strokeRect(124, 144, 32, 62);
    [
      [88, 174], [192, 172], [102, 188], [182, 188],
    ].forEach(([lx, ly], idx) => {
      ctx.fillStyle = '#16A34A';
      ctx.beginPath();
      ctx.ellipse(lx, ly, 14, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      if (idx % 2 === 0) {
        ctx.fillStyle = '#F472B6';
        ctx.beginPath();
        ctx.arc(lx, ly - 5, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    });
  } else if (variant === 'playground') {
    ctx.fillStyle = '#4ADE80';
    ctx.beginPath();
    ctx.roundRect(48, 178, 184, 24, 8);
    ctx.fill();
    ctx.stroke();
    // Slide tower + slide + swing
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(68, 108, 44, 74);
    ctx.strokeRect(68, 108, 44, 74);
    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.moveTo(112, 126);
    ctx.lineTo(156, 182);
    ctx.lineTo(140, 182);
    ctx.lineTo(100, 134);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = palette.roof;
    ctx.beginPath();
    ctx.moveTo(90, 72);
    ctx.lineTo(60, 108);
    ctx.lineTo(120, 108);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Swing frame
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(164, 182);
    ctx.lineTo(176, 106);
    ctx.lineTo(222, 106);
    ctx.lineTo(232, 182);
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.fillRect(190, 152, 20, 6);
  } else if (variant === 'gazebo') {
    ctx.fillStyle = palette.wall;
    ctx.fillRect(72, 184, 136, 14);
    ctx.strokeRect(72, 184, 136, 14);
    [82, 137, 192].forEach((px) => {
      ctx.fillStyle = '#78350F';
      ctx.fillRect(px, 114, 9, 70);
      ctx.strokeRect(px, 114, 9, 70);
    });
    ctx.fillStyle = palette.roof;
    ctx.beginPath();
    ctx.moveTo(140, 56);
    ctx.lineTo(58, 114);
    ctx.lineTo(222, 114);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.arc(140, 128, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (variant === 'apt_tall' || variant === 'studio_glass') {
    const isGlass = variant === 'studio_glass';
    ctx.fillStyle = isGlass ? '#38BDF8' : palette.wall;
    ctx.fillRect(76, 46, 128, 152);
    ctx.strokeRect(76, 46, 128, 152);
    ctx.fillStyle = palette.accent;
    ctx.fillRect(76, 46, 128, 18);
    ctx.strokeRect(76, 46, 128, 18);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 3; col++) {
        ctx.fillStyle = winColor;
        ctx.fillRect(92 + col * 36, 76 + row * 28, 24, 18);
        ctx.strokeRect(92 + col * 36, 76 + row * 28, 24, 18);
      }
    }
    ctx.fillStyle = palette.roof;
    ctx.fillRect(70, 36, 140, 12);
    ctx.strokeRect(70, 36, 140, 12);
  } else {
    // Cozy shop / cafe / bakery / cottage / flower_shop / market_corner
    const h = variant === 'cottage' || variant === 'flower_shop' ? 76 : 102;
    const topY = 198 - h;
    ctx.fillStyle = palette.wall;
    ctx.fillRect(68, topY, 144, h);
    ctx.strokeRect(68, topY, 144, h);
    // Pitched roof
    ctx.fillStyle = variant === 'flower_shop' ? '#6EE7B7' : palette.roof;
    ctx.beginPath();
    ctx.moveTo(140, topY - 46);
    ctx.lineTo(54, topY);
    ctx.lineTo(226, topY);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Striped awning for cafe / bakery / market
    if (variant === 'cafe' || variant === 'bakery_shop' || variant === 'market_corner') {
      for (let si = 0; si < 6; si++) {
        ctx.fillStyle = si % 2 === 0 ? palette.accent : '#FFFFFF';
        ctx.fillRect(74 + si * 22, topY + h * 0.36, 22, 16);
        ctx.strokeRect(74 + si * 22, topY + h * 0.36, 22, 16);
      }
    }
    // Door + windows
    ctx.fillStyle = '#78350F';
    ctx.fillRect(126, 152, 28, 46);
    ctx.strokeRect(126, 152, 28, 46);
    ctx.fillStyle = winColor;
    ctx.fillRect(82, 154, 30, 26);
    ctx.strokeRect(82, 154, 30, 26);
    ctx.fillRect(168, 154, 30, 26);
    ctx.strokeRect(168, 154, 30, 26);
  }

  return canvas.toDataURL('image/png');
}

export function renderTrafficVehicle2DDataUrl(
  kind: 'car' | 'bus' | 'truck' | 'moto' | 'bike',
  colorHex: string,
  isNight: boolean
): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 280;
  canvas.height = 170;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const bg = ctx.createLinearGradient(0, 0, 0, canvas.height);
  if (isNight) {
    bg.addColorStop(0, '#0F172A');
    bg.addColorStop(0.75, '#1E293B');
    bg.addColorStop(1, '#334155');
  } else {
    bg.addColorStop(0, '#E0F2FE');
    bg.addColorStop(0.75, '#F0F9FF');
    bg.addColorStop(1, '#CBD5E1');
  }
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Road deck
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 126, canvas.width, 44);
  ctx.fillStyle = '#FACC15';
  for (let dx = 14; dx < canvas.width; dx += 48) {
    ctx.fillRect(dx, 146, 26, 4);
  }

  ctx.save();
  ctx.translate(140, 114);
  ctx.scale(1.6, 1.6);
  ctx.lineWidth = 2;
  ctx.strokeStyle = '#0F172A';
  let headX = 32;

  if (kind === 'moto') {
    headX = 24;
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(-18, 8, 9, 0, Math.PI * 2);
    ctx.arc(18, 8, 9, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#CBD5E1';
    ctx.beginPath();
    ctx.arc(-18, 8, 4.5, 0, Math.PI * 2);
    ctx.arc(18, 8, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = colorHex;
    ctx.beginPath();
    ctx.roundRect(-22, -6, 44, 13, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1E293B';
    ctx.fillRect(-16, -9, 16, 5);
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(0, -24, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'bike') {
    headX = 22;
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(-16, 8, 8.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(16, 8, 8.5, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = colorHex;
    ctx.beginPath();
    ctx.moveTo(-16, 8);
    ctx.lineTo(-2, -6);
    ctx.lineTo(12, -6);
    ctx.lineTo(16, 8);
    ctx.moveTo(-2, -6);
    ctx.lineTo(2, 8);
    ctx.stroke();
    ctx.fillStyle = colorHex;
    ctx.beginPath();
    ctx.roundRect(-6, -20, 10, 13, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#FFE0BD';
    ctx.beginPath();
    ctx.arc(0, -25, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (kind === 'bus') {
    headX = 46;
    ctx.fillStyle = colorHex;
    ctx.beginPath();
    ctx.roundRect(-46, -26, 92, 35, 8);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isNight ? '#FEF08A' : '#BAE6FD';
    for (let wx = -38; wx <= 22; wx += 20) {
      ctx.fillRect(wx, -21, 15, 13);
      ctx.strokeRect(wx, -21, 15, 13);
    }
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(-28, 10, 8.5, 0, Math.PI * 2);
    ctx.arc(28, 10, 8.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.fillRect(42, -8, 5, 7);
  } else if (kind === 'truck') {
    headX = 40;
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.roundRect(-40, -26, 50, 34, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = colorHex;
    ctx.beginPath();
    ctx.roundRect(10, -18, 28, 26, [4, 9, 4, 4]);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#BAE6FD';
    ctx.fillRect(16, -14, 16, 11);
    ctx.strokeRect(16, -14, 16, 11);
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(-24, 9, 8, 0, Math.PI * 2);
    ctx.arc(24, 9, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = colorHex;
    ctx.beginPath();
    ctx.roundRect(-34, -15, 68, 24, 7);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = isNight ? '#FEF08A' : '#BAE6FD';
    ctx.beginPath();
    ctx.roundRect(-18, -26, 36, 13, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(-20, 10, 8, 0, Math.PI * 2);
    ctx.arc(20, 10, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  if (isNight) {
    const beam = ctx.createLinearGradient(headX, -5, headX + 75, -5);
    beam.addColorStop(0, 'rgba(255, 243, 176, 0.52)');
    beam.addColorStop(1, 'rgba(255, 243, 176, 0)');
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(headX, -8);
    ctx.lineTo(headX + 75, -24);
    ctx.lineTo(headX + 75, 18);
    ctx.lineTo(headX, 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  return canvas.toDataURL('image/png');
}

export function renderGarageVehicle2DDataUrl(vehicle: GarageVehicleConfig): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 320;
  canvas.height = 190;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  drawVehicleSidePreview2D(ctx, canvas.width, canvas.height, vehicle, 0.35);
  return canvas.toDataURL('image/png');
}

export function renderGaragePart2DDataUrl(part: GaragePartDef, colorHex?: string): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 240;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  drawGaragePart2D(ctx, canvas.width, canvas.height, part, colorHex, 0.45);
  return canvas.toDataURL('image/png');
}
