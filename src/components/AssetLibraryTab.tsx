import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bot,
  Building2,
  Car,
  CheckCircle2,
  Copy,
  Eye,
  FlaskConical,
  Hammer,
  Package,
  PawPrint,
  RotateCcw,
  RotateCw,
  Search,
  Users,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  B2KSBridge,
  BuildingShape,
  CustomLabItem,
  GaragePartDef,
  GaragePartSlot,
  GarageVehicleConfig,
  LabItemSpec,
  Member,
  PetSpeciesDef,
  PetStage,
  PetVariantId,
  RobotSkinId,
} from '../types/b2ks';
import {
  BUILDING_SHAPE_OPTIONS,
  DECORATIVE_BUILDING_LIBRARY,
  DECORATIVE_COLOR_PALETTES,
  FACE_ACCESSORY_OPTIONS,
  FACE_CHEEK_STYLES,
  FACE_EYE_COLORS,
  FACE_EYE_STYLES,
  FACE_MOUTH_STYLES,
  FACE_SKIN_TONES,
  formatFamilyBrand,
  HAIR_COLORS,
  HAIR_STYLES_VISUAL,
  LEGACY_VOUCHERS,
  PET_ACCESSORY_CATALOG,
  PET_FOOD_CATALOG,
  PET_SPECIES,
  PET_VARIANT_DEFS,
  SHOP_CATALOG,
} from '../game/constants';
import {
  buildLabSVGMarkup,
  MATERIAL_PALETTES,
  SHAPE_LIBRARY,
} from '../game/inventionLab';
import {
  GARAGE_COLOR_PALETTE,
  GARAGE_PARTS_CATALOG,
  GARAGE_SLOT_META,
  createStarterVehicleConfig,
  resolveVehicleColors,
} from '../game/garageSystem';
import {
  getPetResolvedColors,
  renderPetArtSVG,
} from '../game/petSystem';
import { ROBOT_SKIN_OPTIONS } from '../game/speakingAndAchievements';
import {
  renderBuilding2DDataUrl,
  renderCharacter2DDataUrl,
  renderDecorativeBuilding2DDataUrl,
  renderGaragePart2DDataUrl,
  renderGarageVehicle2DDataUrl,
  renderHelperRobotSVG,
  renderOutdoorLandmarkSVG,
  renderTrafficVehicle2DDataUrl,
} from '../game/assetLibraryPreviews';
import { renderItemIllustrationSVG } from '../game/svgHelpers';
import {
  buildCatalogItem3D,
  buildChibiCharacter3D,
  buildCustomVehicle3D,
  buildDecorativeBuilding3D,
  buildForeignNpc3D,
  buildGaragePart3D,
  buildHelperRobot3D,
  buildOutdoorLandmark3D,
  buildPet3D,
  buildProceduralLabItem3D,
  buildShopBuilding3D,
  buildTownhouse3D,
  buildVehicle3D,
  createMaterialCache,
  createProceduralTextures,
  detectSoftwareWebGL,
} from '../game/scene3d.js';

interface Props {
  bridge: B2KSBridge;
}

type LibraryCategory =
  | 'all'
  | 'garage'
  | 'buildings'
  | 'characters'
  | 'robots'
  | 'catalog'
  | 'lab_shapes'
  | 'lab_crafted'
  | 'pets';
type ReviewStatus = 'unreviewed' | 'approved' | 'needs_upgrade';

interface AssetReviewRecord {
  status: ReviewStatus;
  note?: string;
  updatedAt: number;
}

interface CatalogAssetEntry {
  key: string;
  kind: 'catalog';
  itemId: string;
  name: string;
  groupLabel: string;
  desc: string;
  priceLabel?: string;
}

interface LabShapeAssetEntry {
  key: string;
  kind: 'lab_shape';
  shape: string;
  keys: string[];
  name: string;
  groupLabel: string;
}

interface LabCraftedAssetEntry {
  key: string;
  kind: 'lab_crafted';
  ownerName: string;
  locationLabel: string;
  item: CustomLabItem;
  name: string;
  groupLabel: string;
}

interface PetAssetEntry {
  key: string;
  kind: 'pet';
  species: PetSpeciesDef;
  name: string;
  groupLabel: string;
}

interface BuildingAssetEntry {
  key: string;
  kind: 'building';
  buildingId: string;
  subkind: 'townhouse' | 'shop' | 'outdoor' | 'decor';
  name: string;
  groupLabel: string;
  desc: string;
  defaultShape: BuildingShape;
  defaultPaletteId?: string;
  defaultFloors?: number;
}

interface CharacterAssetEntry {
  key: string;
  kind: 'character';
  isNpc: boolean;
  member: Partial<Member> & { id: string; name: string };
  npcGender?: 'male' | 'female';
  name: string;
  groupLabel: string;
  desc: string;
}

interface RobotAssetEntry {
  key: string;
  kind: 'robot';
  skin: RobotSkinId;
  icon: string;
  badgeColor: string;
  name: string;
  groupLabel: string;
  desc: string;
}

interface GarageVehicleAssetEntry {
  key: string;
  kind: 'garage_vehicle';
  presetConfig: GarageVehicleConfig;
  name: string;
  groupLabel: string;
  desc: string;
}

interface GaragePartAssetEntry {
  key: string;
  kind: 'garage_part';
  part: GaragePartDef;
  name: string;
  groupLabel: string;
  desc: string;
  priceLabel: string;
}

interface TrafficVehicleAssetEntry {
  key: string;
  kind: 'traffic_vehicle';
  vehicleKind: 'car' | 'bus' | 'truck' | 'moto' | 'bike';
  defaultColor: string;
  name: string;
  groupLabel: string;
  desc: string;
}

function normalizeHouseStyle(s?: string): 'warm' | 'modern' | 'pastel' {
  return s === 'modern' || s === 'pastel' ? s : 'warm';
}

type AssetEntry =
  | CatalogAssetEntry
  | LabShapeAssetEntry
  | LabCraftedAssetEntry
  | PetAssetEntry
  | BuildingAssetEntry
  | CharacterAssetEntry
  | RobotAssetEntry
  | GarageVehicleAssetEntry
  | GaragePartAssetEntry
  | TrafficVehicleAssetEntry;

const REVIEW_STORAGE_KEY = 'b2ks_admin_asset_reviews_v1';

const SHAPE_LABELS_VI: Record<string, string> = {
  car: 'Ô tô thể thao',
  train: 'Tàu hỏa đầu máy',
  rocket: 'Tên lửa vũ trụ',
  airplane: 'Máy bay phản lực',
  helicopter: 'Trực thăng',
  boat: 'Thuyền buồm / Tàu thủy',
  bicycle: 'Xe đạp',
  robot: 'Người máy Robot',
  dragon: 'Rồng thần',
  dinosaur: 'Khủng long',
  unicorn: 'Kỳ lân',
  cat: 'Mèo dễ thương',
  dog: 'Cún cưng',
  bunny: 'Thỏ tai dài',
  bear: 'Gấu bông',
  panda: 'Gấu trúc',
  fox: 'Cáo lửa',
  owl: 'Cú thông thái',
  penguin: 'Chim cánh cụt',
  bird: 'Chim non',
  butterfly: 'Bướm sắc màu',
  bee: 'Ong chăm chỉ',
  fish: 'Cá nhiệt đới',
  whale: 'Cá voi',
  octopus: 'Bạch tuộc',
  turtle: 'Rùa biển',
  guitar: 'Đàn Guitar',
  piano: 'Đàn Piano',
  drum: 'Trống nhạc',
  sword: 'Kiếm ánh sáng',
  shield: 'Khiên hiệp sĩ',
  wand: 'Đũa phép thuật',
  crown: 'Vương miện',
  trophy: 'Cúp vô địch',
  diamond: 'Kim cương pha lê',
  star: 'Ngôi sao 5 cánh',
  moon: 'Mặt trăng lưỡi liềm',
  sun: 'Mặt trời rực rỡ',
  planet: 'Hành tinh có vành đai',
  heart: 'Trái tim',
  flower: 'Bông hoa',
  tree: 'Cây xanh',
  cactus: 'Xương rồng',
  mushroom: 'Nấm cổ tích',
  house: 'Ngôi nhà',
  castle: 'Lâu đài',
  tent: 'Lều cắm trại',
  cake: 'Bánh kem sinh nhật',
  icecream: 'Kem ốc quế',
  pizza: 'Bánh Pizza',
  apple: 'Quả táo',
  cupcake: 'Bánh Cupcake',
  donut: 'Bánh Donut',
  book: 'Cuốn sách',
  laptop: 'Máy tính Laptop',
  camera: 'Máy ảnh',
  clock: 'Đồng hồ',
  lamp: 'Đèn bàn',
  sofa: 'Ghế Sofa',
  chair: 'Ghế tựa',
  table: 'Bàn gỗ',
  bed: 'Giường ngủ',
  skateboard: 'Ván trượt',
  ball: 'Quả bóng',
  umbrella: 'Chiếc ô',
  backpack: 'Ba lô',
  glasses: 'Kính thời trang',
  hat: 'Chiếc mũ',
  cloud: 'Đám mây',
  rainbow: 'Cầu vồng',
  crystal: 'Tinh thể pha lê',
};

const LAB_TRAIT_TOGGLES: Array<{ key: keyof LabItemSpec; label: string }> = [
  { key: 'hasWings', label: '🪽 Có cánh' },
  { key: 'hasWheels', label: '🛞 Bánh xe' },
  { key: 'hasLegs', label: '🦵 Chân đứng' },
  { key: 'hasFishTail', label: '🧜 Đuôi cá' },
  { key: 'hasCrown', label: '👑 Vương miện' },
  { key: 'hasHalo', label: '😇 Hào quang' },
  { key: 'hasFire', label: '🔥 Ngọn lửa' },
  { key: 'hasPropeller', label: '🚁 Cánh quạt' },
  { key: 'hasCape', label: '🦸 Áo choàng' },
  { key: 'hasGlasses', label: '🕶️ Kính ngầu' },
  { key: 'hasAntenna', label: '📡 Ăng-ten' },
  { key: 'hasBubbles', label: '🫧 Bong bóng' },
  { key: 'hasStars', label: '✨ Ngôi sao' },
  { key: 'isRainbow', label: '🌈 Cầu vồng' },
];

const BUILDING_CATALOG_DEFS: Array<{
  id: string;
  subkind: 'townhouse' | 'shop' | 'outdoor';
  name: string;
  groupLabel: string;
  desc: string;
}> = [
  {
    id: 'house',
    subkind: 'townhouse',
    name: '🏡 Nhà Phố Gia Đình B2KS',
    groupLabel: 'Nhà ở (Townhouse)',
    desc: 'Ngôi nhà nhiều tầng của gia đình với mái ngói, cửa sổ sáng đèn & ban công',
  },
  {
    id: 'supermarket',
    subkind: 'shop',
    name: '🏪 Siêu Thị Gia Đình B2KS',
    groupLabel: 'Công trình Khu phố',
    desc: 'Siêu thị mái sọc đỏ trắng bày bán nội thất 3D, đồ dùng & thẻ TV',
  },
  {
    id: 'cross_world',
    subkind: 'shop',
    name: '🌌 Trung Tâm Xuyên Thế Giới',
    groupLabel: 'Công trình Khu phố',
    desc: 'Cổng dịch chuyển tím-vàng quy đổi điểm sao thành phần thưởng thực tế',
  },
  {
    id: 'pet_shop',
    subkind: 'shop',
    name: '🐾 Cửa Hàng Thú Cưng B2KS',
    groupLabel: 'Công trình Khu phố',
    desc: 'Shop thú cưng bán trứng 10 loài Pet, thức ăn dinh dưỡng & phụ kiện',
  },
  {
    id: 'arcade',
    subkind: 'shop',
    name: '🕹️ Khu Vui Chơi Arcade Online',
    groupLabel: 'Công trình Khu phố',
    desc: 'Đấu trường 6 mini-game Online 2 người (Caro, Đua tàu, Cờ vua, Bắn phi thuyền...)',
  },
  {
    id: 'lab',
    subkind: 'shop',
    name: '🧪 Phòng Thí Nghiệm Sáng Tạo',
    groupLabel: 'Công trình Khu phố',
    desc: 'Xưởng chế tạo đồ vật 2D & 3D theo mô tả trí tưởng tượng của bé',
  },
  {
    id: 'flea_market',
    subkind: 'shop',
    name: '🎪 Chợ Trời B2KS',
    groupLabel: 'Công trình Khu phố',
    desc: 'Gian hàng sạp bạt mua bán trao đổi vật phẩm giữa các thành viên',
  },
  {
    id: 'english',
    subkind: 'shop',
    name: '🎓 Trung Tâm Tiếng Anh B2KS',
    groupLabel: 'Công trình Khu phố',
    desc: 'Học viện luyện từ vựng, trắc nghiệm lớp 6-9 & luyện phát âm Speaking',
  },
  {
    id: 'fashion',
    subkind: 'shop',
    name: '👗 Cửa Hàng Thời Trang',
    groupLabel: 'Công trình Khu phố',
    desc: 'Boutique thời trang với các bộ trang phục, áo quần, váy & mũ vương miện',
  },
  {
    id: 'salon',
    subkind: 'shop',
    name: '💇 Salon Tóc Nghệ Thuật',
    groupLabel: 'Công trình Khu phố',
    desc: 'Tiệm làm tóc thiết kế 12 kiểu tóc & 10 màu nhuộm cá tính cho nhân vật',
  },
  {
    id: 'church',
    subkind: 'shop',
    name: '⛪ Nhà Thờ Tin Lành',
    groupLabel: 'Công trình Khu phố',
    desc: 'Kiến trúc Tin Lành trang nghiêm với bảng chữ TIN LÀNH & Thập tự giá trên đỉnh',
  },
  {
    id: 'zoo',
    subkind: 'shop',
    name: '🦁 Sở Thú Ảo B2KS Zoo',
    groupLabel: 'Công trình Khu phố',
    desc: 'Khu khám phá thế giới động vật hoang dã kèm phát âm tên Tiếng Anh',
  },
  {
    id: 'mini_garage',
    subkind: 'shop',
    name: '🔧 Mini Garage',
    groupLabel: 'Công trình Khu phố',
    desc: 'Xưởng mua bộ phận và lắp ghép xe tự chế chạy ngoài khu phố cho mọi thành viên',
  },
  {
    id: 'coffee_shop',
    subkind: 'shop',
    name: '☕ Quán Cà Phê Cozy Brew',
    groupLabel: 'Công trình Khu phố',
    desc: 'Quán cà phê ấm áp nơi thử việc Barista qua 4 bước: Nhận order, Thu ngân, Pha chế & Giao món',
  },
  {
    id: 'eng_park',
    subkind: 'outdoor',
    name: '💬 Công Viên Tiếng Anh',
    groupLabel: 'Khu vực Ngoài trời',
    desc: 'Khu trò chuyện Tiếng Anh ngoài trời cùng Mr. Alex & Ms. Emma',
  },
  {
    id: 'fountain_plaza',
    subkind: 'outdoor',
    name: '⛲ Quảng Trường Đài Phun Nước',
    groupLabel: 'Khu vực Ngoài trời',
    desc: 'Đài phun nước đá cẩm thạch nhiều tầng nơi cả nhà dạo chơi & nghỉ chân',
  },
  {
    id: 'reading_corner',
    subkind: 'outdoor',
    name: '📚 Góc Đọc Sách Ngoài Trời',
    groupLabel: 'Khu vực Ngoài trời',
    desc: 'Giàn gỗ pergolas thư giãn đọc truyện tranh Tiếng Anh dưới tán cây',
  },
  {
    id: 'soccer',
    subkind: 'outdoor',
    name: '⚽ Sân Bóng Đá Luân Lưu B2KS',
    groupLabel: 'Khu vực Ngoài trời',
    desc: 'Sân cỏ xanh mini với 2 khung thành nơi thi đấu đá luân lưu Online',
  },
  {
    id: 'parking_lot',
    subkind: 'outdoor',
    name: '🅿️ Bãi Đỗ Xe 4 Ô B2KS',
    groupLabel: 'Khu vực Ngoài trời',
    desc: 'Bãi đỗ xe 4 ô tiêu chuẩn có đường nhựa tự động nối ra đường phố, giữ nguyên chỗ đỗ khi thoát game',
  },
];

const ROBOT_DESCS: Record<RobotSkinId, string> = {
  doraemon: 'Mèo máy xanh thân tròn trĩnh, chuông vàng & chong chóng tre xoay trên đỉnh đầu',
  doraemi: 'Mèo máy vàng nơ đỏ khổng lồ trên đầu, cổ xanh chuông vàng, túi hồng & đuôi hoa tulip',
  gundam: 'Chiến binh Mecha SD bo tròn phong cách hoạt hình, vây chữ V vàng & kính xanh phát sáng',
  walle: 'Robot WALL-E bánh xích ấm áp, cổ thiên nga cong & đôi mắt ống nhòm nghiêng biểu cảm',
};

const CHAR_ACCESSORY_OPTIONS = [
  { id: '', label: 'Mặc định / Không' },
  { id: '👑', label: '👑 Vương miện' },
  { id: '🧢', label: '🧢 Mũ lưỡi trai' },
  { id: '🎩', label: '🎩 Mũ ảo thuật' },
  { id: '🎀', label: '🎀 Nơ hồng' },
  { id: '🕶️', label: '🕶️ Kính râm' },
  { id: '🧣', label: '🧣 Khăn ấm' },
  { id: '🎒', label: '🎒 Ba lô' },
];

const GARAGE_VEHICLE_PRESETS: Array<{
  id: string;
  name: string;
  desc: string;
  config: GarageVehicleConfig;
}> = [
  {
    id: 'preset_scooter_city',
    name: '🛵 Xe Scooter 2 Bánh Cổ Điển',
    desc: 'Xe tay ga 2 bánh đặt thẳng hàng X=0, phuộc ống lồng, tay lái cong & hộp CVT chi tiết',
    config: {
      ...createStarterVehicleConfig('Scooter Thành Phố'),
      chassisId: 'ch_scooter',
      bodyId: 'bd_scooter',
      wheelsId: 'wh_scooter',
      engineId: 'eng_eco',
      addonId: 'ad_none',
      bodyColor: '#0EA5E9',
      chassisColor: '#F8FAFC',
      wheelsColor: '#CBD5E1',
      engineColor: '#94A3B8',
      addonColor: '#FACC15',
    },
  },
  {
    id: 'preset_scooter_cyber',
    name: '⚡ Scooter Cyber Tên Lửa',
    desc: 'Scooter 2 bánh phong cách Cyber với mâm Neon phát sáng, động cơ V8 & tên lửa đẩy kép',
    config: {
      ...createStarterVehicleConfig('Scooter Cyber'),
      chassisId: 'ch_scooter',
      bodyId: 'bd_cyber',
      wheelsId: 'wh_neon',
      engineId: 'eng_hyper',
      addonId: 'ad_rocket',
      bodyColor: '#1E293B',
      chassisColor: '#06B6D4',
      wheelsColor: '#22D3EE',
      engineColor: '#E2E8F0',
      addonColor: '#F97316',
    },
  },
  {
    id: 'preset_mini_hatch',
    name: '🚗 Xe Mini Retro Cổ Điển',
    desc: 'Ô tô Mini nhỏ gọn, đèn tròn cổ điển, mâm chụp Moon & giá nóc thể thao',
    config: {
      ...createStarterVehicleConfig('Mini Retro'),
      chassisId: 'ch_mini',
      bodyId: 'bd_hatch',
      wheelsId: 'wh_classic',
      engineId: 'eng_eco',
      addonId: 'ad_none',
      bodyColor: '#10B981',
      chassisColor: '#F8FAFC',
      wheelsColor: '#E2E8F0',
      engineColor: '#94A3B8',
      addonColor: '#FACC15',
    },
  },
  {
    id: 'preset_super_roadster',
    name: '🏎️ Siêu Xe Mui Trần GT',
    desc: 'Khung siêu xe gầm thấp có splitter trước, khung chống lật đôi, ống xả Turbo & cánh gió GT',
    config: {
      ...createStarterVehicleConfig('Roadster GT'),
      chassisId: 'ch_super',
      bodyId: 'bd_open',
      wheelsId: 'wh_sport',
      engineId: 'eng_turbo',
      addonId: 'ad_spoiler',
      bodyColor: '#EF4444',
      chassisColor: '#0F172A',
      wheelsColor: '#FACC15',
      engineColor: '#CBD5E1',
      addonColor: '#DC2626',
    },
  },
  {
    id: 'preset_offroad_pickup',
    name: '🛻 Bán Tải Offroad Monster 4x4',
    desc: 'Khung Offroad 4x4 nâng gầm, lò xo xoắn ốc vàng, bánh gai địa hình & cản trước Bull-bar',
    config: {
      ...createStarterVehicleConfig('Offroad Monster'),
      chassisId: 'ch_offroad',
      bodyId: 'bd_pickup',
      wheelsId: 'wh_monster',
      engineId: 'eng_hyper',
      addonId: 'ad_bumper',
      wheelScale: 1.15,
      heightScale: 1.1,
      bodyColor: '#F97316',
      chassisColor: '#334155',
      wheelsColor: '#EAB308',
      engineColor: '#F8FAFC',
      addonColor: '#475569',
    },
  },
  {
    id: 'preset_sedan_police',
    name: '🚓 Sedan Tuần Tra Khu Phố',
    desc: 'Khung Sedan 3 khoang cân đối, cabin hatchback, mâm thể thao chữ Y & còi đèn nhấp nháy',
    config: {
      ...createStarterVehicleConfig('Xe Tuần Tra'),
      chassisId: 'ch_sedan',
      bodyId: 'bd_hatch',
      wheelsId: 'wh_sport',
      engineId: 'eng_turbo',
      addonId: 'ad_lightbar',
      bodyColor: '#1E293B',
      chassisColor: '#F8FAFC',
      wheelsColor: '#94A3B8',
      engineColor: '#CBD5E1',
      addonColor: '#3B82F6',
    },
  },
  {
    id: 'preset_cyber_rocket',
    name: '🛸 Siêu Xe Cyber Tên Lửa',
    desc: 'Thân xe Cyber góc cạnh phát sáng cyan, siêu nạp V8 nhô nắp capo & cặp tên lửa đẩy',
    config: {
      ...createStarterVehicleConfig('Cyber Rocket'),
      chassisId: 'ch_super',
      bodyId: 'bd_cyber',
      wheelsId: 'wh_neon',
      engineId: 'eng_hyper',
      addonId: 'ad_rocket',
      bodyColor: '#7C3AED',
      chassisColor: '#0F172A',
      wheelsColor: '#22D3EE',
      engineColor: '#F8FAFC',
      addonColor: '#EC4899',
    },
  },
  {
    id: 'preset_flying_hoverjet',
    name: '🚀 Chiến Cơ Đệm Khí Ion',
    desc: 'Xe bay không bánh dáng tối tân, 2 cánh nhỏ khí động & động cơ đẩy Ion rực sáng',
    config: {
      ...createStarterVehicleConfig('HoverJet Ion'),
      chassisId: 'ch_skyframe',
      bodyId: 'bd_hoverjet',
      wheelsId: '',
      engineId: 'eng_ion',
      addonId: 'ad_none',
      bodyColor: '#0EA5E9',
      chassisColor: '#0F172A',
      wheelsColor: '#38BDF8',
      engineColor: '#22D3EE',
      addonColor: '#FACC15',
    },
  },
  {
    id: 'preset_flying_starwing',
    name: '🛸 Phi Thuyền Plasma Aero',
    desc: 'Mẫu xe bay cao cấp nhất không bánh, đôi cánh phụ ngược & động cơ đẩy Plasma lõi kép',
    config: {
      ...createStarterVehicleConfig('StarWing Plasma'),
      chassisId: 'ch_aerocraft',
      bodyId: 'bd_starwing',
      wheelsId: '',
      engineId: 'eng_plasma',
      addonId: 'ad_rocket',
      bodyColor: '#1E293B',
      chassisColor: '#0284C7',
      wheelsColor: '#38BDF8',
      engineColor: '#F472B6',
      addonColor: '#22D3EE',
    },
  },
];

const TRAFFIC_VEHICLE_SPECS: Array<{
  kind: 'car' | 'bus' | 'truck' | 'moto' | 'bike';
  name: string;
  defaultColor: string;
  desc: string;
}> = [
  { kind: 'car', name: '🚙 Xe Con Khu Phố (Traffic)', defaultColor: '#3B82F6', desc: 'Xe ô tô dân sinh chạy tuần hoàn trên các tuyến đại lộ' },
  { kind: 'bus', name: '🚌 Xe Buýt Mini (Traffic)', defaultColor: '#FACC15', desc: 'Xe buýt trường học màu vàng chạy dọc tuyến phố chính' },
  { kind: 'truck', name: '🚚 Xe Tải Kem (Traffic)', defaultColor: '#EC4899', desc: 'Xe tải giao hàng thùng trắng kèm biểu tượng kem ngọt' },
  { kind: 'moto', name: '🏍️ Xe Máy Gắn Máy (Traffic)', defaultColor: '#EF4444', desc: 'Xe máy 2 bánh có người đội mũ bảo hiểm vàng di chuyển nhanh' },
  { kind: 'bike', name: '🚲 Xe Đạp Thể Thao (Traffic)', defaultColor: '#10B981', desc: 'Xe đạp thân thiện môi trường dạo quanh đường phố' },
];

function disposeObject3D(THREE: any, obj: any) {
  if (!obj) return;
  obj.traverse((child: any) => {
    if (child.geometry && typeof child.geometry.dispose === 'function') {
      child.geometry.dispose();
    }
    if (child.material) {
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      mats.forEach((m: any) => {
        if (m && m.__ownedByPreview && typeof m.dispose === 'function') {
          m.dispose();
        }
      });
    }
  });
  void THREE;
}

function createPreviewBannerTexture(THREE: any, text: string) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 112;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0F172A';
    ctx.fillRect(0, 0, 512, 112);
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 6;
    ctx.strokeRect(4, 4, 504, 104);
    ctx.fillStyle = '#FEF08A';
    ctx.font = 'bold 34px Fredoka, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 56);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const AssetLibraryTab: React.FC<Props> = ({ bridge }) => {
  const [category, setCategory] = useState<LibraryCategory>('all');
  const [searchText, setSearchText] = useState('');
  const [reviewFilter, setReviewFilter] = useState<'all' | ReviewStatus>('all');
  const [selectedKey, setSelectedKey] = useState<string>('catalog:d_guitar');

  // Lab interactive preview overrides (for lab_shape entries)
  const [labMaterialIdx, setLabMaterialIdx] = useState<number>(2);
  const [labTraits, setLabTraits] = useState<Partial<LabItemSpec>>({
    hasWings: false,
    hasWheels: false,
    hasLegs: false,
    hasFishTail: false,
    hasCrown: false,
    hasHalo: false,
    hasFire: false,
    hasPropeller: false,
    hasCape: false,
    hasGlasses: false,
    hasAntenna: false,
    hasBubbles: false,
    hasStars: false,
    isRainbow: false,
  });

  // Pet interactive preview overrides
  const [petStage, setPetStage] = useState<PetStage>(3);
  const [petVariant, setPetVariant] = useState<PetVariantId>('classic');
  const [petAccessoryId, setPetAccessoryId] = useState<string>('');

  // Building interactive preview overrides
  const [bldgShape, setBldgShape] = useState<BuildingShape>('classic');
  const [bldgHouseStyle, setBldgHouseStyle] = useState<'warm' | 'modern' | 'pastel'>('warm');
  const [bldgPaletteId, setBldgPaletteId] = useState<string>('sky');
  const [bldgIsNight, setBldgIsNight] = useState<boolean>(false);

  // Character interactive preview overrides
  const [charHairStyle, setCharHairStyle] = useState<string>('');
  const [charHairColor, setCharHairColor] = useState<string>('');
  const [charAccessory, setCharAccessory] = useState<string>('__default__');
  const [charSkinTone, setCharSkinTone] = useState<string>('#FFE0BD');
  const [charEyeStyle, setCharEyeStyle] = useState<string>('classic');
  const [charEyeColor, setCharEyeColor] = useState<string>('#1E293B');
  const [charMouthStyle, setCharMouthStyle] = useState<string>('smile');
  const [charCheekStyle, setCharCheekStyle] = useState<string>('blush');
  const [charFaceAccessory, setCharFaceAccessory] = useState<string>('none');
  const [charWalking, setCharWalking] = useState<boolean>(true);

  // Garage & Vehicle interactive preview overrides
  const [garageDraft, setGarageDraft] = useState<GarageVehicleConfig>(() => GARAGE_VEHICLE_PRESETS[0].config);
  const [garageColorSlot, setGarageColorSlot] = useState<'bodyColor' | 'chassisColor' | 'wheelsColor' | 'engineColor' | 'addonColor'>('bodyColor');
  const [garagePartColor, setGaragePartColor] = useState<string>('#3B82F6');
  const [trafficColor, setTrafficColor] = useState<string>('#3B82F6');
  const [vehicleIsNight, setVehicleIsNight] = useState<boolean>(false);

  // Helper Robot interactive preview toggle
  const [robotFollowingMode, setRobotFollowingMode] = useState<boolean>(true);

  // 3D viewport state
  const [autoRotate, setAutoRotate] = useState(true);
  const [zoomFactor, setZoomFactor] = useState(1);
  const [resetCamTick, setResetCamTick] = useState(0);
  const [webglStatus, setWebglStatus] = useState<'loading' | 'ready' | 'lost' | 'error'>('loading');

  // Review tracking
  const [exportedNotesText, setExportedNotesText] = useState<string | null>(null);
  const [reviews, setReviews] = useState<Record<string, AssetReviewRecord>>(() => {
    try {
      const raw = localStorage.getItem(REVIEW_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });
  const [noteDraft, setNoteDraft] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const orbitRef = useRef({ yaw: 0.65, pitch: 0.38, dragging: false, lastX: 0, lastY: 0 });
  const autoRotateRef = useRef(autoRotate);
  autoRotateRef.current = autoRotate;
  const zoomFactorRef = useRef(zoomFactor);
  zoomFactorRef.current = zoomFactor;
  const charWalkingRef = useRef(charWalking);
  charWalkingRef.current = charWalking;
  const robotFollowingRef = useRef(robotFollowingMode);
  robotFollowingRef.current = robotFollowingMode;

  const state = bridge.getState();
  const brand = state.familyName || 'B2KS';

  const allEntries = useMemo<AssetEntry[]>(() => {
    const out: AssetEntry[] = [];

    // 1. Game & Shop catalog + Legacy Vouchers + Bookshelf + Pet Food & Accessories
    SHOP_CATALOG.forEach((item) => {
      out.push({
        key: `catalog:${item.id}`,
        kind: 'catalog',
        itemId: item.id,
        name: item.name,
        groupLabel: item.category === 'decor' ? 'Nội thất 3D/2D' : 'Thẻ Siêu thị',
        desc: item.desc,
        priceLabel: `${item.price}⭐`,
      });
    });

    out.push({
      key: 'catalog:d_bookshelf',
      kind: 'catalog',
      itemId: 'd_bookshelf',
      name: 'Tủ Sách Gỗ Gia Đình',
      groupLabel: 'Nội thất phòng chung',
      desc: 'Tủ sách gỗ 3 tầng chứa truyện tranh & quả địa cầu',
    });

    LEGACY_VOUCHERS.forEach((v) => {
      out.push({
        key: `catalog:${v.id}`,
        kind: 'catalog',
        itemId: v.id,
        name: v.name,
        groupLabel: 'Phiếu đặc quyền',
        desc: v.desc,
        priceLabel: `${v.price}⭐`,
      });
    });

    PET_FOOD_CATALOG.forEach((f) => {
      out.push({
        key: `catalog:${f.id}`,
        kind: 'catalog',
        itemId: f.id,
        name: f.name,
        groupLabel: 'Thức ăn Thú cưng',
        desc: f.desc,
        priceLabel: `${f.price}⭐`,
      });
    });

    PET_ACCESSORY_CATALOG.forEach((a) => {
      out.push({
        key: `catalog:${a.id}`,
        kind: 'catalog',
        itemId: a.id,
        name: a.name,
        groupLabel: 'Phụ kiện Thú cưng',
        desc: a.desc,
        priceLabel: `${a.price}⭐`,
      });
    });

    // 2. Member-crafted Lab Items
    const seenLabIds = new Set<string>();
    state.members.forEach((m) => {
      (m.customLabItems || []).forEach((item) => {
        if (!item || seenLabIds.has(item.id)) return;
        seenLabIds.add(item.id);
        out.push({
          key: `lab_crafted:${item.id}`,
          kind: 'lab_crafted',
          ownerName: m.name,
          locationLabel: 'Trong túi đồ',
          item,
          name: item.name,
          groupLabel: `Lab thành viên (${m.name})`,
        });
      });
      Object.values(m.roomSlotSpecs || {}).forEach((item) => {
        if (!item || seenLabIds.has(item.id)) return;
        seenLabIds.add(item.id);
        out.push({
          key: `lab_crafted:${item.id}`,
          kind: 'lab_crafted',
          ownerName: m.name,
          locationLabel: 'Đang đặt trong phòng',
          item,
          name: item.name,
          groupLabel: `Lab thành viên (${m.name})`,
        });
      });
      Object.values(m.roomDecorSpecs || {}).forEach((item) => {
        if (!item || seenLabIds.has(item.id)) return;
        seenLabIds.add(item.id);
        out.push({
          key: `lab_crafted:${item.id}`,
          kind: 'lab_crafted',
          ownerName: m.name,
          locationLabel: 'Đang đặt trong phòng',
          item,
          name: item.name,
          groupLabel: `Lab thành viên (${m.name})`,
        });
      });
    });

    // 3. Procedural Lab Shape Archetypes
    const seenShapes = new Set<string>();
    SHAPE_LIBRARY.forEach((entry) => {
      if (seenShapes.has(entry.shape)) return;
      seenShapes.add(entry.shape);
      const viLabel = SHAPE_LABELS_VI[entry.shape] || entry.shape;
      out.push({
        key: `lab_shape:${entry.shape}`,
        kind: 'lab_shape',
        shape: entry.shape,
        keys: entry.keys,
        name: `Mẫu Lab: ${viLabel} (${entry.shape})`,
        groupLabel: 'Hình mẫu Lab 2D/3D',
      });
    });

    // 4. All 10 Pet Species
    PET_SPECIES.forEach((sp) => {
      out.push({
        key: `pet:${sp.id}`,
        kind: 'pet',
        species: sp,
        name: sp.name,
        groupLabel: `Thú cưng (${sp.eggPrice}⭐)`,
      });
    });

    // 5. Buildings & Outdoor Map Zones
    const buildingLayouts = state.buildingLayouts || {};
    BUILDING_CATALOG_DEFS.forEach((b) => {
      const layoutKey = b.id === 'english' ? 'english_center' : b.id;
      const savedShape = buildingLayouts[layoutKey]?.shape || 'classic';
      out.push({
        key: `building:${b.id}`,
        kind: 'building',
        buildingId: b.id,
        subkind: b.subkind,
        name: formatFamilyBrand(b.name, brand),
        groupLabel: b.groupLabel,
        desc: b.desc,
        defaultShape: savedShape,
      });
    });

    // 5B. All Decorative Buildings & Christmas Landmarks (excluding parking_lot which is in outdoor landmarks above)
    DECORATIVE_BUILDING_LIBRARY.filter((tmpl) => tmpl.id !== 'parking_lot').forEach((tmpl) => {
      out.push({
        key: `decor:${tmpl.id}`,
        kind: 'building',
        buildingId: tmpl.id,
        subkind: 'decor',
        name: `${tmpl.icon} ${tmpl.name}`,
        groupLabel: 'Công trình Trang trí Khu phố',
        desc: tmpl.desc,
        defaultShape: 'classic',
        defaultPaletteId: tmpl.defaultPaletteId,
        defaultFloors: tmpl.defaultFloors,
      });
    });

    // 5C. Mini Garage Complete Vehicles & Individual Parts + Street Traffic Vehicles
    GARAGE_VEHICLE_PRESETS.forEach((preset) => {
      out.push({
        key: `garage_veh:${preset.id}`,
        kind: 'garage_vehicle',
        presetConfig: preset.config,
        name: preset.name,
        groupLabel: 'Xe lắp ghép Mini Garage',
        desc: preset.desc,
      });
    });

    GARAGE_PARTS_CATALOG.filter((p) => p.id !== 'ad_none').forEach((part) => {
      out.push({
        key: `garage_part:${part.id}`,
        kind: 'garage_part',
        part,
        name: `${part.icon} ${part.name}`,
        groupLabel: `Phụ tùng Garage · ${GARAGE_SLOT_META[part.slot].label}`,
        desc: part.desc,
        priceLabel: `${part.price}⭐`,
      });
    });

    TRAFFIC_VEHICLE_SPECS.forEach((tv) => {
      out.push({
        key: `traffic_veh:${tv.kind}`,
        kind: 'traffic_vehicle',
        vehicleKind: tv.kind,
        defaultColor: tv.defaultColor,
        name: tv.name,
        groupLabel: 'Phương tiện Giao thông Khu phố',
        desc: tv.desc,
      });
    });

    // 6. Characters on the Map (Family members + Foreign Speaking NPCs)
    state.members.forEach((m) => {
      out.push({
        key: `character:${m.id}`,
        kind: 'character',
        isNpc: false,
        member: m,
        name: `${m.name} (${m.role})`,
        groupLabel: `Thành viên (${m.role})`,
        desc: `Nhân vật thành viên ${m.name} — Tóc: ${m.hairStyle || 'short'}, Trang phục: ${m.pantsStyle || 'pants'}`,
      });
    });

    out.push(
      {
        key: 'character:npc_alex',
        kind: 'character',
        isNpc: true,
        npcGender: 'male',
        member: {
          id: 'npc_alex',
          name: 'Mr. Alex',
          role: 'Bố',
          hairStyle: 'sidepart',
          hairColor: '#CA8A04',
          shirtColor: '#2563EB',
          shirtPattern: 'collar',
          pantsColor: '#78716C',
          pantsStyle: 'pants',
          outfit: '🕶️',
        },
        name: 'Mr. Alex (NPC Tiếng Anh)',
        groupLabel: 'NPC Dạo phố Speaking',
        desc: 'Giáo viên bản ngữ đi dạo khu vực Tây Khu phố để luyện nói Tiếng Anh',
      },
      {
        key: 'character:npc_emma',
        kind: 'character',
        isNpc: true,
        npcGender: 'female',
        member: {
          id: 'npc_emma',
          name: 'Ms. Emma',
          role: 'Mẹ',
          hairStyle: 'wavy',
          hairColor: '#B45309',
          shirtColor: '#EC4899',
          shirtPattern: 'heart',
          pantsColor: '#F8FAFC',
          pantsStyle: 'skirt',
          outfit: '🎀',
        },
        name: 'Ms. Emma (NPC Tiếng Anh)',
        groupLabel: 'NPC Dạo phố Speaking',
        desc: 'Giáo viên bản ngữ đi dạo khu vực Đông Khu phố để luyện nói Tiếng Anh',
      }
    );

    // 7. Helper Robot Skins
    ROBOT_SKIN_OPTIONS.forEach((sk) => {
      out.push({
        key: `robot:${sk.id}`,
        kind: 'robot',
        skin: sk.id,
        icon: sk.icon,
        badgeColor: sk.badgeColor,
        name: `${sk.icon} ${sk.name}`,
        groupLabel: 'Robot Nhắc Nhở 3D',
        desc: ROBOT_DESCS[sk.id] || sk.name,
      });
    });

    return out;
  }, [state.members, state.buildingLayouts, brand]);

  const filteredEntries = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    return allEntries.filter((entry) => {
      if (category !== 'all') {
        if (category === 'garage' && entry.kind !== 'garage_vehicle' && entry.kind !== 'garage_part' && entry.kind !== 'traffic_vehicle') return false;
        if (category === 'catalog' && entry.kind !== 'catalog') return false;
        if (category === 'lab_shapes' && entry.kind !== 'lab_shape') return false;
        if (category === 'lab_crafted' && entry.kind !== 'lab_crafted') return false;
        if (category === 'pets' && entry.kind !== 'pet') return false;
        if (category === 'buildings' && entry.kind !== 'building') return false;
        if (category === 'characters' && entry.kind !== 'character') return false;
        if (category === 'robots' && entry.kind !== 'robot') return false;
      }
      if (reviewFilter !== 'all') {
        const st = reviews[entry.key]?.status || 'unreviewed';
        if (st !== reviewFilter) return false;
      }
      if (q) {
        const hay = `${entry.name} ${entry.key} ${entry.groupLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [allEntries, category, searchText, reviewFilter, reviews]);

  const selectedEntry = useMemo(
    () => allEntries.find((e) => e.key === selectedKey) || filteredEntries[0] || allEntries[0],
    [allEntries, filteredEntries, selectedKey]
  );

  // Sync per-type default controls & note draft when selection changes
  useEffect(() => {
    if (!selectedEntry) return;
    setNoteDraft(reviews[selectedEntry.key]?.note || '');
    if (selectedEntry.kind === 'building') {
      setBldgShape(selectedEntry.defaultShape || 'classic');
      setBldgHouseStyle(normalizeHouseStyle(state.house?.style));
      setBldgPaletteId(selectedEntry.defaultPaletteId || 'sky');
    } else if (selectedEntry.kind === 'character') {
      setCharHairStyle(selectedEntry.member.hairStyle || 'short');
      setCharHairColor(selectedEntry.member.hairColor || '#1A252F');
      setCharAccessory('__default__');
      setCharSkinTone(selectedEntry.member.skinTone || '#FFE0BD');
      setCharEyeStyle(selectedEntry.member.eyeStyle || 'classic');
      setCharEyeColor(selectedEntry.member.eyeColor || '#1E293B');
      setCharMouthStyle(selectedEntry.member.mouthStyle || 'smile');
      setCharCheekStyle(selectedEntry.member.cheekStyle || 'blush');
      setCharFaceAccessory(selectedEntry.member.faceAccessory || 'none');
    } else if (selectedEntry.kind === 'garage_vehicle') {
      setGarageDraft({ ...selectedEntry.presetConfig });
    } else if (selectedEntry.kind === 'garage_part') {
      const slot = selectedEntry.part.slot;
      setGaragePartColor(
        slot === 'chassis'
          ? '#334155'
          : slot === 'engine'
            ? '#CBD5E1'
            : slot === 'wheels'
              ? '#F59E0B'
              : slot === 'addon'
                ? '#FACC15'
                : '#3B82F6'
      );
    } else if (selectedEntry.kind === 'traffic_vehicle') {
      setTrafficColor(selectedEntry.defaultColor || '#3B82F6');
    }
  }, [selectedEntry?.key]);

  // Pre-cache thumbnail visuals for fast scrolling
  const thumbnailMap = useMemo(() => {
    const map = new Map<string, { type: 'svg' | 'img'; content: string }>();
    const houseStyle = normalizeHouseStyle(state.house?.style);
    allEntries.forEach((entry) => {
      if (entry.kind === 'catalog') {
        map.set(entry.key, {
          type: 'svg',
          content: renderItemIllustrationSVG(entry.itemId, 38, bridge.findCatalogItem),
        });
      } else if (entry.kind === 'lab_crafted') {
        map.set(entry.key, {
          type: 'svg',
          content: renderItemIllustrationSVG(entry.item.id, 38, bridge.findCatalogItem),
        });
      } else if (entry.kind === 'lab_shape') {
        map.set(entry.key, {
          type: 'svg',
          content: buildLabSVGMarkup({
            primaryShape: entry.shape,
            color: '#0284C7',
            accent: '#FACC15',
            material: 'metal',
            sizeTier: 'medium',
            sizeScale: 1,
            seed: 7,
          }),
        });
      } else if (entry.kind === 'pet') {
        map.set(entry.key, {
          type: 'svg',
          content: renderPetArtSVG(entry.species.id, 2, 38, { variant: 'classic' }),
        });
      } else if (entry.kind === 'robot') {
        map.set(entry.key, {
          type: 'svg',
          content: renderHelperRobotSVG(entry.skin, 38),
        });
      } else if (entry.kind === 'building') {
        if (entry.subkind === 'outdoor') {
          map.set(entry.key, {
            type: 'svg',
            content: renderOutdoorLandmarkSVG(
              entry.buildingId as 'eng_park' | 'fountain_plaza' | 'reading_corner' | 'soccer' | 'parking_lot',
              38
            ),
          });
        } else if (entry.subkind === 'decor') {
          const pal =
            DECORATIVE_COLOR_PALETTES.find((p) => p.id === entry.defaultPaletteId) || DECORATIVE_COLOR_PALETTES[0];
          map.set(entry.key, {
            type: 'img',
            content: renderDecorativeBuilding2DDataUrl(entry.buildingId, pal, false, entry.name),
          });
        } else {
          map.set(entry.key, {
            type: 'img',
            content: renderBuilding2DDataUrl(entry.buildingId, entry.defaultShape, houseStyle, false, brand),
          });
        }
      } else if (entry.kind === 'character') {
        map.set(entry.key, {
          type: 'img',
          content: renderCharacter2DDataUrl(entry.member),
        });
      } else if (entry.kind === 'garage_vehicle') {
        map.set(entry.key, {
          type: 'img',
          content: renderGarageVehicle2DDataUrl(entry.presetConfig),
        });
      } else if (entry.kind === 'garage_part') {
        const defCol =
          entry.part.slot === 'chassis'
            ? '#334155'
            : entry.part.slot === 'engine'
              ? '#CBD5E1'
              : entry.part.slot === 'wheels'
                ? '#F59E0B'
                : entry.part.slot === 'addon'
                  ? '#FACC15'
                  : '#3B82F6';
        map.set(entry.key, {
          type: 'img',
          content: renderGaragePart2DDataUrl(entry.part, defCol),
        });
      } else if (entry.kind === 'traffic_vehicle') {
        map.set(entry.key, {
          type: 'img',
          content: renderTrafficVehicle2DDataUrl(entry.vehicleKind, entry.defaultColor, false),
        });
      }
    });
    return map;
  }, [allEntries, state.house?.style, brand, bridge]);

  // Build active LabSpec when inspecting a Lab Shape archetype
  const activeLabSpec = useMemo<LabItemSpec | null>(() => {
    if (!selectedEntry) return null;
    if (selectedEntry.kind === 'lab_crafted') {
      return selectedEntry.item.labSpec;
    }
    if (selectedEntry.kind === 'lab_shape') {
      const mat = MATERIAL_PALETTES[labMaterialIdx] || MATERIAL_PALETTES[0];
      return {
        primaryShape: selectedEntry.shape,
        color: mat.hex,
        accent: mat.accent,
        material: mat.material,
        pattern: 'solid',
        rarity: mat.rarity || 'Kiểm thử',
        sizeTier: 'medium',
        sizeScale: 1,
        seed: 42,
        ...labTraits,
        isRainbow: Boolean(mat.isRainbow || labTraits.isRainbow),
      };
    }
    return null;
  }, [selectedEntry, labMaterialIdx, labTraits]);

  // Effective character object combining member + live hair/face/accessory overrides
  const activeCharacterPreview = useMemo(() => {
    if (!selectedEntry || selectedEntry.kind !== 'character') return null;
    const base = selectedEntry.member;
    return {
      ...base,
      hairStyle: charHairStyle || base.hairStyle || 'short',
      hairColor: charHairColor || base.hairColor || '#1A252F',
      outfit: charAccessory === '__default__' ? base.outfit || '' : charAccessory,
      skinTone: (charSkinTone || base.skinTone || '#FFE0BD') as Member['skinTone'],
      eyeStyle: (charEyeStyle || base.eyeStyle || 'classic') as Member['eyeStyle'],
      eyeColor: (charEyeColor || base.eyeColor || '#1E293B') as Member['eyeColor'],
      mouthStyle: (charMouthStyle || base.mouthStyle || 'smile') as Member['mouthStyle'],
      cheekStyle: (charCheekStyle || base.cheekStyle || 'blush') as Member['cheekStyle'],
      faceAccessory: (charFaceAccessory || base.faceAccessory || 'none') as Member['faceAccessory'],
    };
  }, [
    selectedEntry,
    charHairStyle,
    charHairColor,
    charAccessory,
    charSkinTone,
    charEyeStyle,
    charEyeColor,
    charMouthStyle,
    charCheekStyle,
    charFaceAccessory,
  ]);

  const activeDecorPalette = useMemo(
    () => DECORATIVE_COLOR_PALETTES.find((p) => p.id === bldgPaletteId) || DECORATIVE_COLOR_PALETTES[0],
    [bldgPaletteId]
  );

  // Build 2D Visual (SVG string or Canvas data URL) for selected entry
  const preview2D = useMemo<{ type: 'svg' | 'img'; content: string; label2D: string }>(() => {
    if (!selectedEntry) return { type: 'svg', content: '', label2D: '148×148' };
    if (selectedEntry.kind === 'catalog') {
      return {
        type: 'svg',
        content: renderItemIllustrationSVG(selectedEntry.itemId, 148, bridge.findCatalogItem),
        label2D: 'SVG 148×148',
      };
    }
    if (selectedEntry.kind === 'lab_crafted') {
      return {
        type: 'svg',
        content: buildLabSVGMarkup(selectedEntry.item.labSpec),
        label2D: 'Lab SVG',
      };
    }
    if (selectedEntry.kind === 'lab_shape' && activeLabSpec) {
      return {
        type: 'svg',
        content: buildLabSVGMarkup(activeLabSpec),
        label2D: 'Lab SVG',
      };
    }
    if (selectedEntry.kind === 'pet') {
      return {
        type: 'svg',
        content: renderPetArtSVG(selectedEntry.species.id, petStage, 148, {
          variant: petVariant,
          accessoryId: petAccessoryId || null,
        }),
        label2D: 'Pet SVG',
      };
    }
    if (selectedEntry.kind === 'robot') {
      return {
        type: 'svg',
        content: renderHelperRobotSVG(selectedEntry.skin, 148),
        label2D: 'Robot 2D SVG',
      };
    }
    if (selectedEntry.kind === 'building') {
      if (selectedEntry.subkind === 'outdoor') {
        return {
          type: 'svg',
          content: renderOutdoorLandmarkSVG(
            selectedEntry.buildingId as 'eng_park' | 'fountain_plaza' | 'reading_corner' | 'soccer' | 'parking_lot',
            148
          ),
          label2D: 'Khu vực 2D SVG',
        };
      }
      if (selectedEntry.subkind === 'decor') {
        return {
          type: 'img',
          content: renderDecorativeBuilding2DDataUrl(
            selectedEntry.buildingId,
            activeDecorPalette,
            bldgIsNight,
            selectedEntry.name
          ),
          label2D: bldgIsNight ? 'Trang trí 2D (Đêm)' : 'Trang trí 2D (Ngày)',
        };
      }
      return {
        type: 'img',
        content: renderBuilding2DDataUrl(
          selectedEntry.buildingId,
          bldgShape,
          bldgHouseStyle,
          bldgIsNight,
          brand
        ),
        label2D: bldgIsNight ? 'Canvas 2D (Đêm)' : 'Canvas 2D (Ngày)',
      };
    }
    if (selectedEntry.kind === 'character' && activeCharacterPreview) {
      return {
        type: 'img',
        content: renderCharacter2DDataUrl(activeCharacterPreview),
        label2D: 'Chibi 2D Canvas',
      };
    }
    if (selectedEntry.kind === 'garage_vehicle') {
      return {
        type: 'img',
        content: renderGarageVehicle2DDataUrl(garageDraft),
        label2D: 'Garage 2D Canvas',
      };
    }
    if (selectedEntry.kind === 'garage_part') {
      return {
        type: 'img',
        content: renderGaragePart2DDataUrl(selectedEntry.part, garagePartColor),
        label2D: 'Phụ tùng 2D',
      };
    }
    if (selectedEntry.kind === 'traffic_vehicle') {
      return {
        type: 'img',
        content: renderTrafficVehicle2DDataUrl(selectedEntry.vehicleKind, trafficColor, vehicleIsNight),
        label2D: vehicleIsNight ? 'Xe 2D (Đêm)' : 'Xe 2D (Ngày)',
      };
    }
    return { type: 'svg', content: '', label2D: '148×148' };
  }, [
    selectedEntry,
    activeLabSpec,
    petStage,
    petVariant,
    petAccessoryId,
    bldgShape,
    bldgHouseStyle,
    bldgIsNight,
    activeDecorPalette,
    brand,
    activeCharacterPreview,
    garageDraft,
    garagePartColor,
    trafficColor,
    vehicleIsNight,
    bridge,
  ]);

  // Persistent 3D WebGL Turntable Scene
  const sceneCtxRef = useRef<{
    THREE: any;
    renderer: any;
    scene: any;
    camera: any;
    mats: any;
    textures: any;
    modelHolder: any;
    disc: any;
    ring: any;
    currentMesh: any;
    petGroup: any;
    charGroup: any;
    robotGroup: any;
    bldgGroup: any;
    vehGroup: any;
    robotBannerTex: any;
    camBaseDist: number;
    camTargetY: number;
  } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let animId = 0;

    const init = async () => {
      try {
        const wAny = window as any;
        const THREE = wAny.THREE || (wAny.__THREE_READY__ ? await wAny.__THREE_READY__ : null);
        if (!THREE || disposed || !canvasRef.current) {
          if (!disposed) setWebglStatus('error');
          return;
        }

        const isSw = detectSoftwareWebGL();
        const renderer = new THREE.WebGLRenderer({
          canvas: canvasRef.current,
          antialias: !isSw,
          alpha: true,
          powerPreference: 'high-performance',
        });
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.0;
        renderer.setPixelRatio(isSw ? 1 : Math.min(window.devicePixelRatio || 1, 2));
        renderer.shadowMap.enabled = !isSw;

        const rect = canvasRef.current.getBoundingClientRect();
        const cw = Math.max(240, Math.round(rect.width || 320));
        const ch = Math.max(220, Math.round(rect.height || 260));
        renderer.setSize(cw, ch, false);

        const scene = new THREE.Scene();
        scene.background = new THREE.Color('#EEF6FF');

        let envTexture: any = null;
        if (wAny.THREE_ROOM_ENV) {
          const pmrem = new THREE.PMREMGenerator(renderer);
          envTexture = pmrem.fromScene(new wAny.THREE_ROOM_ENV(), 0.04).texture;
          scene.environment = envTexture;
          pmrem.dispose();
        }

        const camera = new THREE.PerspectiveCamera(38, cw / ch, 0.05, 160);
        const hemi = new THREE.HemisphereLight('#FFFFFF', '#94A3B8', 0.85);
        scene.add(hemi);

        const keyLight = new THREE.DirectionalLight('#FFFBEB', 1.45);
        keyLight.position.set(4.5, 7.5, 5.5);
        keyLight.castShadow = !isSw;
        keyLight.shadow.mapSize.width = 512;
        keyLight.shadow.mapSize.height = 512;
        scene.add(keyLight);

        const rimLight = new THREE.DirectionalLight('#BAE6FD', 0.65);
        rimLight.position.set(-5, 3, -4);
        scene.add(rimLight);

        // Turntable pedestal disc
        const discGeo = new THREE.CylinderGeometry(1.75, 1.88, 0.14, 36);
        const discMat = new THREE.MeshStandardMaterial({
          color: '#CBD5E1',
          roughness: 0.45,
          metalness: 0.12,
        });
        const disc = new THREE.Mesh(discGeo, discMat);
        disc.position.y = -0.07;
        disc.receiveShadow = !isSw;
        scene.add(disc);

        const ringGeo = new THREE.RingGeometry(1.66, 1.74, 36);
        const ringMat = new THREE.MeshBasicMaterial({ color: '#0EA5E9', side: THREE.DoubleSide });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.005;
        scene.add(ring);

        const mats = createMaterialCache(THREE);
        const textures = createProceduralTextures(THREE, 1);
        const modelHolder = new THREE.Group();
        scene.add(modelHolder);

        sceneCtxRef.current = {
          THREE,
          renderer,
          scene,
          camera,
          mats,
          textures,
          modelHolder,
          disc,
          ring,
          currentMesh: null,
          petGroup: null,
          charGroup: null,
          robotGroup: null,
          bldgGroup: null,
          vehGroup: null,
          robotBannerTex: null,
          camBaseDist: 4.5,
          camTargetY: 0.7,
        };
        setWebglStatus('ready');

        const handleContextLost = (e: Event) => {
          e.preventDefault();
          setWebglStatus('lost');
        };
        const handleContextRestored = () => {
          setWebglStatus('ready');
        };
        canvasRef.current.addEventListener('webglcontextlost', handleContextLost);
        canvasRef.current.addEventListener('webglcontextrestored', handleContextRestored);

        let lastTime = performance.now();
        const tick = (now: number) => {
          if (disposed) return;
          animId = requestAnimationFrame(tick);
          const ctx = sceneCtxRef.current;
          if (!ctx) return;

          const dt = Math.min(0.05, (now - lastTime) / 1000);
          lastTime = now;

          const orb = orbitRef.current;
          if (autoRotateRef.current && !orb.dragging) {
            orb.yaw += dt * 0.72;
          }

          if (ctx.petGroup && ctx.petGroup.userData?.actor) {
            const pud = ctx.petGroup.userData;
            pud.actor.position.y = Math.sin(now * 0.004) * 0.06;
            if (pud.leftWingPivot && pud.rightWingPivot) {
              const spd = pud.leftWingPivot.userData.flapSpeed || 0.009;
              const amp = pud.leftWingPivot.userData.flapAmp || 0.25;
              const fl = Math.sin(now * spd) * amp;
              pud.leftWingPivot.rotation.z = (pud.leftWingPivot.userData.baseZ || 0) - fl;
              pud.rightWingPivot.rotation.z = (pud.rightWingPivot.userData.baseZ || 0) + fl;
            }
            if (pud.variantOrbit) {
              pud.variantOrbit.rotation.y = now * 0.0018;
            }
            if (pud.variantWheel) {
              pud.variantWheel.rotation.z = now * 0.0014;
            }
            if (pud.auraRing) {
              pud.auraRing.rotation.z = now * 0.002;
            }
          }

          if (ctx.bldgGroup && ctx.bldgGroup.userData) {
            const bud = ctx.bldgGroup.userData;
            if (bud.waterSpray) {
              bud.waterSpray.position.y = 5.45 + Math.sin(now * 0.008) * 0.24;
              bud.waterSpray.scale.setScalar(0.92 + Math.sin(now * 0.01) * 0.16);
            }
            if (bud.waterDroplets) {
              bud.waterDroplets.forEach((drop: any) => {
                const dud = drop.userData;
                const cyc = ((now * 0.0014 + dud.phase) % 1 + 1) % 1;
                drop.position.set(
                  Math.cos(dud.ang) * (dud.radius + cyc * 1.15),
                  0.85 + Math.sin(cyc * Math.PI) * 3.1,
                  Math.sin(dud.ang) * (dud.radius + cyc * 1.15)
                );
                drop.scale.setScalar(0.65 + (1 - Math.abs(cyc - 0.5) * 2) * 0.55);
              });
            }
            if (bud.waterRipples) {
              bud.waterRipples.forEach((ring: any) => {
                ring.scale.setScalar(0.88 + (((now * 0.0008 + ring.userData.phase) % 1) * 0.35));
              });
            }
            if (bud.butterflies) {
              bud.butterflies.forEach((bf: any) => {
                const bfud = bf.userData;
                const t = now * 0.0016 + bfud.angle;
                bf.position.set(Math.cos(t) * bfud.radius, bfud.baseY + Math.sin(t * 2.4) * 0.32, Math.sin(t) * bfud.radius);
                bf.rotation.y = -t;
                if (bf.children[0] && bf.children[1]) {
                  const fl = Math.sin(now * 0.022 + bfud.angle) * 0.65;
                  bf.children[0].rotation.z = fl;
                  bf.children[1].rotation.z = -fl;
                }
              });
            }
            if (bud.barberPole) {
              bud.barberPole.rotation.y = now * 0.005;
            }
            if (bud.portalRing) {
              bud.portalRing.rotation.z = now * 0.0018;
            }
            if (bud.floatingEgg) {
              bud.floatingEgg.position.y = 5.85 + Math.sin(now * 0.003) * 0.18;
              bud.floatingEgg.rotation.y = now * 0.0012;
            }
            if (bud.floatingCrystal) {
              bud.floatingCrystal.position.y = 6.45 + Math.sin(now * 0.0028) * 0.22;
              bud.floatingCrystal.rotation.y = now * 0.0018;
            }
          }

          if (ctx.charGroup && ctx.charGroup.userData?.leftLegPivot) {
            const cud = ctx.charGroup.userData;
            if (charWalkingRef.current) {
              const sw = Math.sin(now * 0.0085) * 0.52;
              cud.leftLegPivot.rotation.x = sw;
              cud.rightLegPivot.rotation.x = -sw;
              cud.leftArmPivot.rotation.x = -sw * 0.72;
              cud.rightArmPivot.rotation.x = sw * 0.72;
              cud.bodyRoot.position.y = Math.abs(Math.sin(now * 0.0085)) * 0.08;
            } else {
              cud.leftLegPivot.rotation.x = 0;
              cud.rightLegPivot.rotation.x = 0;
              cud.leftArmPivot.rotation.x = 0;
              cud.rightArmPivot.rotation.x = 0;
              cud.bodyRoot.position.y = Math.sin(now * 0.003) * 0.025;
            }
          }

          if (ctx.robotGroup && ctx.robotGroup.userData?.actor) {
            const rud = ctx.robotGroup.userData;
            const follow = robotFollowingRef.current;
            if (ctx.robotBannerTex) {
              ctx.robotBannerTex.offset.x = (now * 0.00028) % 1;
            }
            rud.bannerHolder.visible = follow;
            rud.bannerHolder.rotation.y = orb.yaw;
            rud.actor.position.y = follow
              ? Math.abs(Math.sin(now * 0.0095)) * 0.11
              : Math.sin(now * 0.003) * 0.04;
            rud.actor.rotation.x = follow ? 0.075 : 0;
            if (rud.propeller) {
              rud.propeller.rotation.y += dt * (follow ? 14 : 4.5);
            }
            if (rud.ribbonBow) {
              rud.ribbonBow.rotation.z = Math.sin(now * (follow ? 0.01 : 0.004)) * (follow ? 0.14 : 0.06);
            }
            const targetArmX = follow ? -2.55 : 0;
            rud.leftArmPivot.rotation.x = THREE.MathUtils.damp(rud.leftArmPivot.rotation.x, targetArmX, 12, dt);
            rud.rightArmPivot.rotation.x = THREE.MathUtils.damp(rud.rightArmPivot.rotation.x, targetArmX, 12, dt);
          }

          if (ctx.vehGroup && ctx.vehGroup.userData) {
            const vud = ctx.vehGroup.userData;
            if (Array.isArray(vud.wheels)) {
              vud.wheels.forEach((wg: any) => {
                wg.rotation.x += dt * 3.2;
              });
            }
            if (vud.lightbarL && vud.lightbarR) {
              const flash = Math.floor(now / 240) % 2 === 0;
              vud.lightbarL.visible = flash;
              vud.lightbarR.visible = !flash;
            }
          }

          const meshUd = (ctx.currentMesh as any)?.userData;
          if (meshUd) {
            if (Array.isArray(meshUd.decorTwinkles)) {
              meshUd.decorTwinkles.forEach((tw: any) => {
                const wave = 0.5 + 0.5 * Math.sin(now * tw.speed + tw.phase);
                tw.mat.emissiveIntensity = tw.minIntensity + (tw.maxIntensity - tw.minIntensity) * wave;
              });
            }
            if (Array.isArray(meshUd.decorPulses)) {
              meshUd.decorPulses.forEach((dp: any) => {
                dp.mesh.scale.setScalar(dp.baseScale + Math.sin(now * dp.speed + dp.phase) * dp.amp);
                if (dp.spinY) dp.mesh.rotation.y = now * dp.spinY;
              });
            }
          }

          const dist = ctx.camBaseDist / Math.max(0.45, Math.min(2.6, zoomFactorRef.current));
          const cosP = Math.cos(orb.pitch);
          camera.position.set(
            Math.sin(orb.yaw) * cosP * dist,
            ctx.camTargetY + Math.sin(orb.pitch) * dist,
            Math.cos(orb.yaw) * cosP * dist
          );
          camera.lookAt(0, ctx.camTargetY, 0);

          const curRect = canvasRef.current?.getBoundingClientRect();
          if (curRect && curRect.width > 50 && curRect.height > 50) {
            const targetW = Math.round(curRect.width);
            const targetH = Math.round(curRect.height);
            if (canvasRef.current && (canvasRef.current.width !== targetW || canvasRef.current.height !== targetH)) {
              renderer.setSize(targetW, targetH, false);
              camera.aspect = targetW / targetH;
              camera.updateProjectionMatrix();
            }
          }

          renderer.render(scene, camera);
        };
        animId = requestAnimationFrame(tick);

        return () => {
          canvasRef.current?.removeEventListener('webglcontextlost', handleContextLost);
          canvasRef.current?.removeEventListener('webglcontextrestored', handleContextRestored);
          cancelAnimationFrame(animId);
          if (sceneCtxRef.current?.currentMesh) {
            disposeObject3D(THREE, sceneCtxRef.current.currentMesh);
          }
          if (sceneCtxRef.current?.robotBannerTex) {
            sceneCtxRef.current.robotBannerTex.dispose();
          }
          discGeo.dispose();
          discMat.dispose();
          ringGeo.dispose();
          ringMat.dispose();
          envTexture?.dispose?.();
          renderer.dispose();
          sceneCtxRef.current = null;
        };
      } catch {
        if (!disposed) setWebglStatus('error');
      }
      return undefined;
    };

    let cleanupFn: (() => void) | undefined;
    init().then((fn) => {
      cleanupFn = fn;
    });

    return () => {
      disposed = true;
      cancelAnimationFrame(animId);
      cleanupFn?.();
    };
  }, []);

  // Rebuild 3D mesh whenever selected asset or controls change
  useEffect(() => {
    const ctx = sceneCtxRef.current;
    if (!ctx || !selectedEntry || webglStatus !== 'ready') return;
    const { THREE, scene, mats, textures, modelHolder, disc, ring } = ctx;

    if (ctx.currentMesh) {
      modelHolder.remove(ctx.currentMesh);
      disposeObject3D(THREE, ctx.currentMesh);
      ctx.currentMesh = null;
      ctx.petGroup = null;
      ctx.charGroup = null;
      ctx.robotGroup = null;
      ctx.bldgGroup = null;
      ctx.vehGroup = null;
    }
    if (ctx.robotBannerTex) {
      ctx.robotBannerTex.dispose();
      ctx.robotBannerTex = null;
    }

    const nightMode =
      (selectedEntry.kind === 'building' && bldgIsNight) ||
      ((selectedEntry.kind === 'garage_vehicle' ||
        selectedEntry.kind === 'garage_part' ||
        selectedEntry.kind === 'traffic_vehicle') &&
        vehicleIsNight);
    scene.background = new THREE.Color(nightMode ? '#0F172A' : '#EEF6FF');
    disc.visible = selectedEntry.kind !== 'building';
    ring.visible = selectedEntry.kind !== 'building';

    let built: any = null;
    if (selectedEntry.kind === 'catalog') {
      built = buildCatalogItem3D(THREE, mats, selectedEntry.itemId, bridge.findCatalogItem);
    } else if (selectedEntry.kind === 'lab_crafted') {
      built = buildProceduralLabItem3D(THREE, mats, selectedEntry.item.labSpec, {
        maxRoomScale: 1,
      });
    } else if (selectedEntry.kind === 'lab_shape' && activeLabSpec) {
      built = buildProceduralLabItem3D(THREE, mats, activeLabSpec, {
        maxRoomScale: 1,
      });
    } else if (selectedEntry.kind === 'pet') {
      const col = getPetResolvedColors(selectedEntry.species, petVariant);
      const fakePet = {
        id: 'preview_pet',
        speciesId: selectedEntry.species.id,
        nickname: selectedEntry.species.name,
        hatched: petStage > 0,
        hatchProgress: petStage > 0 ? 100 : 50,
        xp: 0,
        level: Math.max(1, petStage * 3),
        stage: petStage,
        hunger: 100,
        lastFedAt: Date.now(),
        obtainedAt: Date.now(),
        gender: 'female',
        variant: petVariant,
        accessoryId: petAccessoryId || null,
      };
      built = buildPet3D(THREE, mats, textures.shadowTex, fakePet, selectedEntry.species, col);
      ctx.petGroup = built;
    } else if (selectedEntry.kind === 'building') {
      if (selectedEntry.subkind === 'townhouse') {
        built = buildTownhouse3D(THREE, mats, 0, 0, bldgHouseStyle, bldgShape, bldgIsNight);
      } else if (selectedEntry.subkind === 'shop') {
        built = buildShopBuilding3D(THREE, mats, 0, 0, selectedEntry.buildingId, bldgShape, bldgIsNight);
      } else if (selectedEntry.subkind === 'decor') {
        built = buildDecorativeBuilding3D(
          THREE,
          mats,
          {
            x: 0,
            y: 0,
            rotY: 0,
            variant: selectedEntry.buildingId,
            palette: activeDecorPalette,
            floors: selectedEntry.defaultFloors || 2,
            seed: 101,
          },
          bldgIsNight
        );
      } else {
        built = buildOutdoorLandmark3D(THREE, mats, selectedEntry.buildingId, 0, 0);
      }
      ctx.bldgGroup = built;
    } else if (selectedEntry.kind === 'character' && activeCharacterPreview) {
      const hasDefaultFace =
        charSkinTone === (selectedEntry.member.skinTone || '#FFE0BD') &&
        charEyeStyle === (selectedEntry.member.eyeStyle || 'classic') &&
        charEyeColor === (selectedEntry.member.eyeColor || '#1E293B') &&
        charMouthStyle === (selectedEntry.member.mouthStyle || 'smile') &&
        charCheekStyle === (selectedEntry.member.cheekStyle || 'blush') &&
        charFaceAccessory === (selectedEntry.member.faceAccessory || 'none');
      if (
        selectedEntry.isNpc &&
        charHairStyle === (selectedEntry.member.hairStyle || '') &&
        charHairColor === (selectedEntry.member.hairColor || '') &&
        charAccessory === '__default__' &&
        hasDefaultFace
      ) {
        built = buildForeignNpc3D(THREE, mats, textures.shadowTex, {
          id: selectedEntry.member.id,
          name: selectedEntry.member.name,
          gender: selectedEntry.npcGender || 'male',
        });
      } else {
        built = buildChibiCharacter3D(THREE, mats, textures.shadowTex, activeCharacterPreview, false);
      }
      ctx.charGroup = built;
    } else if (selectedEntry.kind === 'robot') {
      const bTex = createPreviewBannerTexture(THREE, '📢 Nhắc nhở: Học bài & dọn phòng đúng giờ!');
      ctx.robotBannerTex = bTex;
      built = buildHelperRobot3D(THREE, mats, textures.shadowTex, selectedEntry.skin, bTex);
      ctx.robotGroup = built;
    } else if (selectedEntry.kind === 'garage_vehicle') {
      built = buildCustomVehicle3D(THREE, mats, textures.shadowTex, garageDraft, vehicleIsNight);
      ctx.vehGroup = built;
    } else if (selectedEntry.kind === 'garage_part') {
      built = buildGaragePart3D(THREE, mats, selectedEntry.part, garagePartColor, vehicleIsNight);
      ctx.vehGroup = built;
    } else if (selectedEntry.kind === 'traffic_vehicle') {
      built = buildVehicle3D(THREE, mats, { kind: selectedEntry.vehicleKind, color: trafficColor }, vehicleIsNight);
      ctx.vehGroup = built;
    }

    if (built) {
      const wrapper = new THREE.Group();
      wrapper.add(built);
      wrapper.updateMatrixWorld(true);
      const box = new THREE.Box3().setFromObject(wrapper);
      if (!box.isEmpty()) {
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        built.position.x -= center.x;
        built.position.z -= center.z;
        built.position.y -= box.min.y;
        const maxDim = Math.max(0.65, size.x, size.y, size.z);
        ctx.camTargetY = Math.max(0.3, size.y * 0.45);
        ctx.camBaseDist = Math.max(2.6, maxDim * (selectedEntry.kind === 'building' ? 1.85 : 2.15));
      } else {
        ctx.camTargetY = 0.65;
        ctx.camBaseDist = 3.8;
      }
      modelHolder.add(wrapper);
      ctx.currentMesh = wrapper;
    }
  }, [
    selectedEntry,
    activeLabSpec,
    petStage,
    petVariant,
    petAccessoryId,
    bldgShape,
    bldgHouseStyle,
    bldgIsNight,
    activeDecorPalette,
    activeCharacterPreview,
    charHairStyle,
    charHairColor,
    charAccessory,
    charSkinTone,
    charEyeStyle,
    charEyeColor,
    charMouthStyle,
    charCheekStyle,
    charFaceAccessory,
    garageDraft,
    garagePartColor,
    trafficColor,
    vehicleIsNight,
    webglStatus,
    bridge,
  ]);

  // Reset orbit camera when button pressed
  useEffect(() => {
    orbitRef.current.yaw = 0.65;
    orbitRef.current.pitch = 0.38;
    setZoomFactor(1);
  }, [resetCamTick]);

  const updateReview = (key: string, nextStatus: ReviewStatus, customNote?: string) => {
    setReviews((prev) => {
      const next: Record<string, AssetReviewRecord> = {
        ...prev,
        [key]: {
          status: nextStatus,
          note: customNote !== undefined ? customNote : prev[key]?.note || '',
          updatedAt: Date.now(),
        },
      };
      try {
        localStorage.setItem(REVIEW_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore quota errors
      }
      return next;
    });
  };

  const toggleTrait = (traitKey: keyof LabItemSpec) => {
    setLabTraits((prev) => ({
      ...prev,
      [traitKey]: !prev[traitKey],
    }));
  };

  const countsByStatus = useMemo(() => {
    let approved = 0;
    let needsUpgrade = 0;
    allEntries.forEach((e) => {
      const st = reviews[e.key]?.status;
      if (st === 'approved') approved += 1;
      else if (st === 'needs_upgrade') needsUpgrade += 1;
    });
    return { approved, needsUpgrade, total: allEntries.length };
  }, [allEntries, reviews]);

  const buildNotesExportText = () => {
    const entryMap = new Map(allEntries.map((e) => [e.key, e]));
    const flagged: string[] = [];
    Object.entries(reviews).forEach(([key, rec]) => {
      const note = (rec?.note || '').trim();
      if (rec?.status !== 'needs_upgrade' && !note) return;
      const entry = entryMap.get(key);
      const label = entry ? `${entry.name} (${entry.groupLabel})` : key;
      const statusText = rec?.status === 'needs_upgrade' ? 'Cần sửa' : rec?.status === 'approved' ? 'Đã đạt' : 'Chưa duyệt';
      flagged.push(`- [${key}] ${label} [${statusText}]${note ? `: ${note}` : ' (chưa ghi chi tiết)'}`);
    });
    if (flagged.length === 0) return '';
    return `DANH SÁCH GHI CHÚ HÌNH ẢNH 2D & 3D (${flagged.length} mục):\n${flagged.join('\n')}`;
  };

  const handleCopyReviewNotes = async () => {
    bridge.playClick();
    const text = buildNotesExportText();
    if (!text) {
      bridge.showToast('ℹ️ Chưa có mục nào được đánh dấu "Cần nâng cấp" hoặc có ghi chú trong trình duyệt này.');
      return;
    }
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        bridge.playSuccess();
        bridge.showToast('📋 Đã copy danh sách ghi chú! Bạn có thể dán gửi vào khung chat.');
        setExportedNotesText(text);
        return;
      }
    } catch {
      // fallback to manual copy panel below
    }
    setExportedNotesText(text);
    bridge.showToast('📋 Đã tổng hợp danh sách ghi chú bên dưới để bạn copy.');
  };

  return (
    <div className="space-y-3">
      {/* Top Info + Review Summary */}
      <div className="rounded-xl border-2 border-sky-300 bg-sky-50 p-3 space-y-2 text-xs text-sky-950">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <b>🎨 Kho Kiểm Định Hình Ảnh 2D &amp; 3D Toàn Hệ Thống:</b> So sánh trực tiếp hình minh họa 2D và mô hình 3D WebGL xoay 360° của vật phẩm, Phòng Thí Nghiệm, 10 Thú cưng, công trình Building, nhân vật trên bản đồ &amp; Robot nhắc nhở.
          </div>
          <div className="flex flex-wrap items-center gap-1.5 font-bold">
            <span className="px-2 py-0.5 rounded-full bg-white border border-slate-300">
              Tổng: {countsByStatus.total}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-100 border border-emerald-400 text-emerald-800">
              ✅ Đạt: {countsByStatus.approved}
            </span>
            <span className="px-2 py-0.5 rounded-full bg-amber-100 border border-amber-400 text-amber-900">
              🔧 Cần sửa: {countsByStatus.needsUpgrade}
            </span>
            <button
              type="button"
              onClick={handleCopyReviewNotes}
              className="px-2.5 py-0.5 rounded-full bg-amber-500 hover:bg-amber-600 text-white border border-amber-800 flex items-center gap-1 cursor-pointer shadow-xs"
              title="Copy toàn bộ danh sách hình ảnh đã đánh dấu Cần sửa / có ghi chú để gửi sửa"
            >
              <Copy className="w-3 h-3" />
              <span>Copy ghi chú cần sửa</span>
            </button>
          </div>
        </div>
        {exportedNotesText && (
          <div className="rounded-lg border border-amber-300 bg-white p-2 space-y-1">
            <div className="flex items-center justify-between text-[11px] font-bold text-amber-900">
              <span>📝 Danh sách ghi chú đã tổng hợp (chọn &amp; dán vào chat để yêu cầu chỉnh sửa):</span>
              <button
                type="button"
                onClick={() => setExportedNotesText(null)}
                className="text-slate-500 hover:text-slate-800 cursor-pointer px-1.5"
              >
                ✖ Ẩn
              </button>
            </div>
            <textarea
              readOnly
              value={exportedNotesText}
              rows={Math.min(6, Math.max(2, exportedNotesText.split('\n').length))}
              onFocus={(e) => e.currentTarget.select()}
              className="w-full rounded border border-slate-300 bg-slate-50 p-1.5 font-mono text-[11px] text-slate-800"
            />
          </div>
        )}
      </div>

      {/* Category & Search Toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex flex-wrap gap-1.5 flex-1">
          {[
            { id: 'all', label: 'Tất cả', icon: <Eye className="w-3.5 h-3.5" /> },
            { id: 'garage', label: 'Xe & Phụ tùng Garage', icon: <Car className="w-3.5 h-3.5" /> },
            { id: 'buildings', label: 'Building & Trang trí', icon: <Building2 className="w-3.5 h-3.5" /> },
            { id: 'characters', label: 'Nhân vật bản đồ', icon: <Users className="w-3.5 h-3.5" /> },
            { id: 'robots', label: 'Robot nhắc nhở', icon: <Bot className="w-3.5 h-3.5" /> },
            { id: 'catalog', label: 'Vật phẩm & Đồ dùng', icon: <Package className="w-3.5 h-3.5" /> },
            { id: 'lab_shapes', label: 'Hình mẫu Lab', icon: <FlaskConical className="w-3.5 h-3.5" /> },
            { id: 'lab_crafted', label: 'Đồ Lab thành viên', icon: <Hammer className="w-3.5 h-3.5" /> },
            { id: 'pets', label: '10 Thú cưng', icon: <PawPrint className="w-3.5 h-3.5" /> },
          ].map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => {
                bridge.playClick();
                setCategory(c.id as LibraryCategory);
              }}
              className={`px-2.5 py-1.5 rounded-lg text-[11.5px] font-bold flex items-center gap-1 border-2 cursor-pointer ${
                category === c.id
                  ? 'bg-[#0284C7] text-white border-[#0F172A]'
                  : 'bg-white text-[#2C3E50] border-slate-300 hover:bg-slate-50'
              }`}
            >
              {c.icon}
              <span>{c.label}</span>
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <div className="relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Tìm tên, mã ID..."
              className="pl-7 pr-2.5 py-1 rounded-lg border-2 border-slate-300 bg-white text-xs font-semibold w-40 sm:w-44"
            />
          </div>
          <select
            value={reviewFilter}
            onChange={(e) => setReviewFilter(e.target.value as 'all' | ReviewStatus)}
            className="px-2 py-1 rounded-lg border-2 border-slate-300 bg-white text-xs font-bold"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="needs_upgrade">🔧 Cần nâng cấp</option>
            <option value="approved">✅ Đã đạt chuẩn</option>
            <option value="unreviewed">⏳ Chưa duyệt</option>
          </select>
        </div>
      </div>

      {/* Main Split View: Left Asset List + Right 2D/3D Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        {/* Left List */}
        <div className="lg:col-span-5 max-h-[470px] overflow-y-auto space-y-1.5 pr-1">
          {filteredEntries.length === 0 ? (
            <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white p-6 text-center text-xs text-slate-500">
              Không tìm thấy tài nguyên nào khớp bộ lọc.
            </div>
          ) : (
            filteredEntries.map((entry) => {
              const isSelected = selectedEntry?.key === entry.key;
              const rev = reviews[entry.key];
              const thumb = thumbnailMap.get(entry.key);
              return (
                <button
                  key={entry.key}
                  type="button"
                  onClick={() => {
                    bridge.playClick();
                    setSelectedKey(entry.key);
                  }}
                  className={`w-full text-left rounded-xl border-2 p-2 flex items-center gap-2.5 transition cursor-pointer ${
                    isSelected
                      ? 'border-[#0284C7] bg-sky-50 shadow-sm'
                      : 'border-slate-200 bg-white hover:border-slate-400'
                  }`}
                >
                  {thumb?.type === 'img' ? (
                    <div className="w-11 h-11 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center shrink-0 overflow-hidden">
                      <img src={thumb.content} alt={entry.name} className="w-full h-full object-contain" />
                    </div>
                  ) : (
                    <div
                      className="w-11 h-11 rounded-lg border border-slate-200 bg-slate-50 flex items-center justify-center shrink-0 overflow-hidden [&>svg]:w-9 [&>svg]:h-9"
                      dangerouslySetInnerHTML={{ __html: thumb?.content || '' }}
                    />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-xs text-slate-900 truncate">{entry.name}</div>
                    <div className="text-[10.5px] text-slate-500 truncate">{entry.groupLabel}</div>
                  </div>
                  {rev?.status === 'approved' && (
                    <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-extrabold shrink-0">
                      ✅ Đạt
                    </span>
                  )}
                  {rev?.status === 'needs_upgrade' && (
                    <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-extrabold shrink-0">
                      🔧 Sửa
                    </span>
                  )}
                </button>
              );
            })
          )}
        </div>

        {/* Right Side-by-Side 2D & 3D Inspector */}
        <div className="lg:col-span-7 rounded-2xl border-2 border-[#2C3E50] bg-white p-3.5 space-y-3">
          {selectedEntry ? (
            <>
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-200 pb-2">
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base text-[#0F172A]">
                    {selectedEntry.name}
                  </h3>
                  <div className="flex flex-wrap gap-1.5 mt-1 text-[11px] text-slate-600">
                    <code className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 font-bold">
                      {selectedEntry.key}
                    </code>
                    <span className="px-2 py-0.5 rounded bg-sky-100 text-sky-900 font-bold">
                      {selectedEntry.groupLabel}
                    </span>
                    {selectedEntry.kind === 'catalog' && selectedEntry.priceLabel && (
                      <span className="px-2 py-0.5 rounded bg-amber-100 text-amber-900 font-bold">
                        {selectedEntry.priceLabel}
                      </span>
                    )}
                    {selectedEntry.kind === 'lab_crafted' && (
                      <span className="px-2 py-0.5 rounded bg-teal-100 text-teal-900 font-bold">
                        {selectedEntry.locationLabel}
                      </span>
                    )}
                  </div>
                </div>

                {/* Quality Review Action Buttons */}
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      bridge.playSuccess();
                      updateReview(selectedEntry.key, 'approved', noteDraft);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border-2 flex items-center gap-1 cursor-pointer ${
                      reviews[selectedEntry.key]?.status === 'approved'
                        ? 'bg-emerald-600 text-white border-emerald-800'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Đạt chuẩn</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      bridge.playClick();
                      updateReview(selectedEntry.key, 'needs_upgrade', noteDraft);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border-2 flex items-center gap-1 cursor-pointer ${
                      reviews[selectedEntry.key]?.status === 'needs_upgrade'
                        ? 'bg-amber-600 text-white border-amber-800'
                        : 'bg-amber-50 text-amber-900 border-amber-300 hover:bg-amber-100'
                    }`}
                  >
                    <Hammer className="w-3.5 h-3.5" />
                    <span>Cần nâng cấp</span>
                  </button>
                </div>
              </div>

              {/* Dual 2D + 3D Panels */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* 2D Panel */}
                <div className="rounded-xl border-2 border-slate-200 bg-gradient-to-b from-slate-50 to-white p-3 flex flex-col items-center justify-between">
                  <div className="w-full flex items-center justify-between text-xs font-extrabold text-slate-700 mb-2">
                    <span>🖼️ Hình ảnh 2D</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-200 text-slate-700">
                      {preview2D.label2D}
                    </span>
                  </div>
                  {preview2D.type === 'img' ? (
                    <div className="w-44 h-44 rounded-xl border border-slate-200 bg-white flex items-center justify-center shadow-inner overflow-hidden p-1.5">
                      <img
                        src={preview2D.content}
                        alt={selectedEntry.name}
                        className="w-full h-full object-contain rounded-lg"
                      />
                    </div>
                  ) : (
                    <div
                      className="w-44 h-44 rounded-xl border border-slate-200 bg-white flex items-center justify-center shadow-inner [&>svg]:w-36 [&>svg]:h-36"
                      dangerouslySetInnerHTML={{ __html: preview2D.content }}
                    />
                  )}
                  <div className="w-full mt-2 text-[11px] text-slate-600 text-center min-h-[28px]">
                    {selectedEntry.kind === 'catalog' && selectedEntry.desc}
                    {selectedEntry.kind === 'lab_crafted' && `"${selectedEntry.item.prompt}"`}
                    {selectedEntry.kind === 'lab_shape' && `Từ khóa: ${selectedEntry.keys.slice(0, 5).join(', ')}`}
                    {selectedEntry.kind === 'pet' && selectedEntry.species.desc}
                    {selectedEntry.kind === 'building' && selectedEntry.desc}
                    {selectedEntry.kind === 'character' && selectedEntry.desc}
                    {selectedEntry.kind === 'robot' && selectedEntry.desc}
                    {selectedEntry.kind === 'garage_vehicle' && selectedEntry.desc}
                    {selectedEntry.kind === 'garage_part' && selectedEntry.desc}
                    {selectedEntry.kind === 'traffic_vehicle' && selectedEntry.desc}
                  </div>
                </div>

                {/* 3D Interactive WebGL Panel */}
                <div className="rounded-xl border-2 border-sky-300 bg-[#EEF6FF] p-3 flex flex-col justify-between">
                  <div className="flex items-center justify-between text-xs font-extrabold text-sky-950 mb-1.5">
                    <span>🧊 Mô hình 3D WebGL (Kéo để xoay)</span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setAutoRotate((v) => !v)}
                        title="Bật/Tắt tự xoay"
                        className={`px-1.5 py-0.5 rounded text-[10px] font-bold border cursor-pointer ${
                          autoRotate
                            ? 'bg-sky-600 text-white border-sky-700'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        <RotateCw className="w-3 h-3 inline mr-0.5" />
                        Xoay
                      </button>
                      <button
                        type="button"
                        onClick={() => setZoomFactor((z) => Math.min(2.4, +(z + 0.2).toFixed(2)))}
                        title="Phóng to"
                        className="p-1 rounded bg-white border border-slate-300 text-slate-700 cursor-pointer"
                      >
                        <ZoomIn className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setZoomFactor((z) => Math.max(0.5, +(z - 0.2).toFixed(2)))}
                        title="Thu nhỏ"
                        className="p-1 rounded bg-white border border-slate-300 text-slate-700 cursor-pointer"
                      >
                        <ZoomOut className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setResetCamTick((t) => t + 1)}
                        title="Đặt lại góc nhìn"
                        className="p-1 rounded bg-white border border-slate-300 text-slate-700 cursor-pointer"
                      >
                        <RotateCcw className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  <div className="relative w-full h-52 rounded-xl border border-sky-200 bg-[#EEF6FF] overflow-hidden">
                    <canvas
                      ref={canvasRef}
                      className="w-full h-full block cursor-grab active:cursor-grabbing touch-none"
                      onPointerDown={(e) => {
                        orbitRef.current.dragging = true;
                        orbitRef.current.lastX = e.clientX;
                        orbitRef.current.lastY = e.clientY;
                        (e.target as HTMLElement).setPointerCapture(e.pointerId);
                      }}
                      onPointerMove={(e) => {
                        if (!orbitRef.current.dragging) return;
                        const dx = e.clientX - orbitRef.current.lastX;
                        const dy = e.clientY - orbitRef.current.lastY;
                        orbitRef.current.lastX = e.clientX;
                        orbitRef.current.lastY = e.clientY;
                        orbitRef.current.yaw -= dx * 0.012;
                        orbitRef.current.pitch = Math.max(-0.2, Math.min(1.25, orbitRef.current.pitch + dy * 0.01));
                      }}
                      onPointerUp={() => {
                        orbitRef.current.dragging = false;
                      }}
                      onPointerCancel={() => {
                        orbitRef.current.dragging = false;
                      }}
                    />
                    {webglStatus !== 'ready' && (
                      <div className="absolute inset-0 flex items-center justify-center bg-slate-100/85 text-xs font-bold text-slate-600">
                        {webglStatus === 'loading' && '⏳ Đang khởi tạo trình xem 3D WebGL...'}
                        {webglStatus === 'lost' && '⚠️ Ngữ cảnh WebGL tạm ngắt, đang khôi phục...'}
                        {webglStatus === 'error' && '❌ Không khởi tạo được WebGL trên trình duyệt này.'}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Context-Specific Interactive Controls */}
              {selectedEntry.kind === 'lab_shape' && (
                <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-2.5 space-y-2">
                  <div className="flex flex-wrap items-center gap-2 text-[11px]">
                    <span className="font-extrabold text-sky-950">🎨 Chất liệu &amp; Màu sắc:</span>
                    <div className="flex flex-wrap gap-1">
                      {MATERIAL_PALETTES.map((mat, idx) => (
                        <button
                          key={mat.material}
                          type="button"
                          onClick={() => setLabMaterialIdx(idx)}
                          className={`px-2 py-0.5 rounded-md border text-[10.5px] font-bold flex items-center gap-1 cursor-pointer ${
                            labMaterialIdx === idx
                              ? 'border-[#0F172A] bg-[#0F172A] text-white'
                              : 'border-slate-300 bg-white text-slate-700'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-black/20 inline-block"
                            style={{ backgroundColor: mat.hex }}
                          />
                          <span>{mat.material}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1 text-[11px]">
                    <span className="font-extrabold text-sky-950 mr-1">✨ Thuộc tính ghép:</span>
                    {LAB_TRAIT_TOGGLES.map((tr) => {
                      const active = Boolean(labTraits[tr.key]);
                      return (
                        <button
                          key={String(tr.key)}
                          type="button"
                          onClick={() => toggleTrait(tr.key)}
                          className={`px-2 py-0.5 rounded-md border text-[10.5px] font-bold cursor-pointer ${
                            active
                              ? 'bg-teal-600 text-white border-teal-800'
                              : 'bg-white text-slate-700 border-slate-300'
                          }`}
                        >
                          {tr.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {selectedEntry.kind === 'pet' && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-2.5 space-y-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-extrabold text-amber-950">🐣 Cấp tiến hóa:</span>
                    {([0, 1, 2, 3, 4] as PetStage[]).map((st) => {
                      const stageInfo = selectedEntry.species.stages.find((x) => x.stage === st);
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setPetStage(st)}
                          className={`px-2 py-0.5 rounded-md border font-bold cursor-pointer ${
                            petStage === st
                              ? 'bg-amber-600 text-white border-amber-800'
                              : 'bg-white text-slate-700 border-slate-300'
                          }`}
                        >
                          {st === 0 ? '🥚 Trứng' : `Cấp ${st}: ${stageInfo?.title || ''}`}
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-1.5 font-bold text-amber-950">
                      <span>🎨 Biến thể:</span>
                      <select
                        value={petVariant}
                        onChange={(e) => setPetVariant(e.target.value as PetVariantId)}
                        className="px-2 py-0.5 rounded border border-slate-300 bg-white font-bold"
                      >
                        {PET_VARIANT_DEFS.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.label} ({v.rarityLabel})
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex items-center gap-1.5 font-bold text-amber-950">
                      <span>🎀 Phụ kiện:</span>
                      <select
                        value={petAccessoryId}
                        onChange={(e) => setPetAccessoryId(e.target.value)}
                        className="px-2 py-0.5 rounded border border-slate-300 bg-white font-bold"
                      >
                        <option value="">Không đeo</option>
                        {PET_ACCESSORY_CATALOG.map((acc) => (
                          <option key={acc.id} value={acc.id}>
                            {acc.icon} {acc.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                </div>
              )}

              {selectedEntry.kind === 'building' && (
                <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-2.5 space-y-2 text-[11px]">
                  {selectedEntry.subkind !== 'outdoor' && selectedEntry.subkind !== 'decor' && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-extrabold text-indigo-950">
                        {selectedEntry.buildingId === 'church' ? '⛪ Thiết kế Nhà Thờ Tin Lành:' : '🏛️ Kiểu kiến trúc:'}
                      </span>
                      {BUILDING_SHAPE_OPTIONS.map((sh) => {
                        const churchNames: Record<string, string> = {
                          classic: '⛪ Cổ Điển (Tháp Trắng)',
                          modern: '🏛️ Hiện Đại Kính & Gỗ',
                          pavilion: '🕌 Đài Vòm Colonial',
                          castle: '🏰 Lễ Đường Tháp Đôi',
                          christmas: '🎄 Thánh Đường Giáng Sinh',
                        };
                        return (
                          <button
                            key={sh.id}
                            type="button"
                            onClick={() => setBldgShape(sh.id)}
                            className={`px-2 py-0.5 rounded-md border font-bold cursor-pointer ${
                              bldgShape === sh.id
                                ? 'bg-indigo-600 text-white border-indigo-800'
                                : 'bg-white text-slate-700 border-slate-300'
                            }`}
                          >
                            {selectedEntry.buildingId === 'church' ? churchNames[sh.id] : `${sh.icon} ${sh.label}`}
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => {
                          const layoutKey =
                            selectedEntry.buildingId === 'english' ? 'english_center' : selectedEntry.buildingId;
                          const prevLayouts = state.buildingLayouts || {};
                          const curLoc = bridge.getResolvedLocations?.().find((l) => l.id === layoutKey);
                          bridge.setBuildingLayouts?.({
                            ...prevLayouts,
                            [layoutKey]: {
                              ...(prevLayouts[layoutKey] || {}),
                              x: prevLayouts[layoutKey]?.x ?? curLoc?.x ?? 0,
                              y: prevLayouts[layoutKey]?.y ?? curLoc?.y ?? 0,
                              shape: bldgShape,
                            },
                          });
                          bridge.playSuccess?.();
                          bridge.showToast?.(`✨ Đã áp dụng thiết kế mới cho "${selectedEntry.name}" lên bản đồ!`);
                        }}
                        className="ml-auto px-2.5 py-0.5 rounded-md border border-emerald-700 bg-emerald-600 text-white font-extrabold cursor-pointer hover:bg-emerald-700"
                      >
                        ✨ Áp dụng lên bản đồ
                      </button>
                    </div>
                  )}
                  {selectedEntry.subkind === 'decor' && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-extrabold text-indigo-950">🎨 Bảng màu công trình:</span>
                      {DECORATIVE_COLOR_PALETTES.map((pal) => (
                        <button
                          key={pal.id}
                          type="button"
                          onClick={() => setBldgPaletteId(pal.id)}
                          className={`px-2 py-0.5 rounded-md border font-bold flex items-center gap-1 cursor-pointer ${
                            bldgPaletteId === pal.id
                              ? 'bg-indigo-600 text-white border-indigo-800'
                              : 'bg-white text-slate-700 border-slate-300'
                          }`}
                        >
                          <span
                            className="w-2.5 h-2.5 rounded-full border border-black/20 inline-block"
                            style={{ backgroundColor: pal.accent }}
                          />
                          <span>{pal.label}</span>
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-3">
                    {selectedEntry.buildingId === 'house' && (
                      <label className="flex items-center gap-1.5 font-bold text-indigo-950">
                        <span>🎨 Tông màu nhà:</span>
                        <select
                          value={bldgHouseStyle}
                          onChange={(e) => setBldgHouseStyle(e.target.value as 'warm' | 'modern' | 'pastel')}
                          className="px-2 py-0.5 rounded border border-slate-300 bg-white font-bold"
                        >
                          <option value="warm">Gỗ Ấm Áp</option>
                          <option value="modern">Hiện Đại Xanh</option>
                          <option value="pastel">Pastel Ngọc Bích</option>
                        </select>
                      </label>
                    )}
                    <div className="flex items-center gap-1.5 font-bold text-indigo-950">
                      <span>🌗 Thời gian ánh sáng:</span>
                      <button
                        type="button"
                        onClick={() => setBldgIsNight(false)}
                        className={`px-2 py-0.5 rounded-md border cursor-pointer ${
                          !bldgIsNight
                            ? 'bg-amber-500 text-white border-amber-700'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        ☀️ Ban ngày
                      </button>
                      <button
                        type="button"
                        onClick={() => setBldgIsNight(true)}
                        className={`px-2 py-0.5 rounded-md border cursor-pointer ${
                          bldgIsNight
                            ? 'bg-slate-800 text-white border-slate-950'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        🌙 Ban đêm
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {selectedEntry.kind === 'character' && (
                <div className="rounded-xl border border-rose-200 bg-rose-50/70 p-2.5 space-y-2 text-[11px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-1.5 font-bold text-rose-950">
                      <span>💇 Kiểu tóc:</span>
                      <select
                        value={charHairStyle}
                        onChange={(e) => setCharHairStyle(e.target.value)}
                        className="px-2 py-0.5 rounded border border-slate-300 bg-white font-bold"
                      >
                        {HAIR_STYLES_VISUAL.map((hs) => (
                          <option key={hs.id} value={hs.id}>
                            {hs.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="flex items-center gap-1.5 font-bold text-rose-950">
                      <span>🎩 Phụ kiện:</span>
                      <select
                        value={charAccessory}
                        onChange={(e) => setCharAccessory(e.target.value)}
                        className="px-2 py-0.5 rounded border border-slate-300 bg-white font-bold"
                      >
                        <option value="__default__">Mặc định nhân vật</option>
                        {CHAR_ACCESSORY_OPTIONS.map((acc) => (
                          <option key={acc.id || 'none'} value={acc.id}>
                            {acc.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <button
                      type="button"
                      onClick={() => setCharWalking((v) => !v)}
                      className={`px-2 py-0.5 rounded-md border font-bold cursor-pointer ${
                        charWalking
                          ? 'bg-emerald-600 text-white border-emerald-800'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      {charWalking ? '🏃 Đang bước đi' : '🧍 Đứng yên'}
                    </button>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-extrabold text-rose-950">🎨 Màu tóc:</span>
                    {HAIR_COLORS.map((hc) => (
                      <button
                        key={hc}
                        type="button"
                        onClick={() => setCharHairColor(hc)}
                        aria-label={`Màu tóc ${hc}`}
                        className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                          charHairColor === hc ? 'border-[#0F172A] scale-110' : 'border-white'
                        }`}
                        style={{ backgroundColor: hc }}
                      />
                    ))}
                  </div>
                  <div className="border-t border-rose-200 pt-1.5 flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-rose-950">😊 Khuôn mặt:</span>
                    <div className="flex items-center gap-1">
                      {FACE_SKIN_TONES.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          title={st.label}
                          onClick={() => setCharSkinTone(st.id)}
                          className={`w-4 h-4 rounded-full border-2 cursor-pointer ${
                            charSkinTone === st.id ? 'border-[#0F172A] scale-115' : 'border-white'
                          }`}
                          style={{ backgroundColor: st.id }}
                        />
                      ))}
                    </div>
                    <select
                      value={charEyeStyle}
                      onChange={(e) => setCharEyeStyle(e.target.value)}
                      className="px-1.5 py-0.5 rounded border border-slate-300 bg-white font-bold"
                    >
                      {FACE_EYE_STYLES.map((es) => (
                        <option key={es.id} value={es.id}>
                          {es.icon} {es.label}
                        </option>
                      ))}
                    </select>
                    <select
                      value={charEyeColor}
                      onChange={(e) => setCharEyeColor(e.target.value)}
                      className="px-1.5 py-0.5 rounded border border-slate-300 bg-white font-bold"
                    >
                      {FACE_EYE_COLORS.map((ec) => (
                        <option key={ec.id} value={ec.id}>
                          Màu mắt: {ec.label}
                        </option>
                      ))}
                    </select>
                    <select
                      value={charMouthStyle}
                      onChange={(e) => setCharMouthStyle(e.target.value)}
                      className="px-1.5 py-0.5 rounded border border-slate-300 bg-white font-bold"
                    >
                      {FACE_MOUTH_STYLES.map((ms) => (
                        <option key={ms.id} value={ms.id}>
                          {ms.icon} {ms.label}
                        </option>
                      ))}
                    </select>
                    <select
                      value={charCheekStyle}
                      onChange={(e) => setCharCheekStyle(e.target.value)}
                      className="px-1.5 py-0.5 rounded border border-slate-300 bg-white font-bold"
                    >
                      {FACE_CHEEK_STYLES.map((cs) => (
                        <option key={cs.id} value={cs.id}>
                          {cs.icon} {cs.label}
                        </option>
                      ))}
                    </select>
                    <select
                      value={charFaceAccessory}
                      onChange={(e) => setCharFaceAccessory(e.target.value)}
                      className="px-1.5 py-0.5 rounded border border-slate-300 bg-white font-bold"
                    >
                      {FACE_ACCESSORY_OPTIONS.map((fa) => (
                        <option key={fa.id} value={fa.id}>
                          {fa.icon} {fa.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {selectedEntry.kind === 'garage_vehicle' && (
                <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-2.5 space-y-2 text-[11px]">
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                    {(['chassis', 'body', 'wheels', 'engine', 'addon'] as GaragePartSlot[]).map((slot) => {
                      const opts = GARAGE_PARTS_CATALOG.filter((p) => p.slot === slot);
                      const val =
                        slot === 'chassis'
                          ? garageDraft.chassisId
                          : slot === 'body'
                            ? garageDraft.bodyId
                            : slot === 'wheels'
                              ? garageDraft.wheelsId
                              : slot === 'engine'
                                ? garageDraft.engineId
                                : garageDraft.addonId;
                      return (
                        <label key={slot} className="font-bold text-amber-950">
                          <div className="text-[10px] text-amber-800 mb-0.5">
                            {GARAGE_SLOT_META[slot].icon} {GARAGE_SLOT_META[slot].label}
                          </div>
                          <select
                            value={val}
                            onChange={(e) => {
                              const nextVal = e.target.value;
                              setGarageDraft((prev) => ({
                                ...prev,
                                ...(slot === 'chassis' ? { chassisId: nextVal } : {}),
                                ...(slot === 'body' ? { bodyId: nextVal } : {}),
                                ...(slot === 'wheels' ? { wheelsId: nextVal } : {}),
                                ...(slot === 'engine' ? { engineId: nextVal } : {}),
                                ...(slot === 'addon' ? { addonId: nextVal } : {}),
                              }));
                            }}
                            className="w-full px-1.5 py-0.5 rounded border border-slate-300 bg-white text-[10.5px] font-bold"
                          >
                            {opts.map((o) => (
                              <option key={o.id} value={o.id}>
                                {o.name}
                              </option>
                            ))}
                          </select>
                        </label>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-extrabold text-amber-950">🎨 Sơn từng bộ phận:</span>
                    {(
                      [
                        { k: 'bodyColor', l: 'Thân' },
                        { k: 'chassisColor', l: 'Khung' },
                        { k: 'wheelsColor', l: 'Mâm' },
                        { k: 'engineColor', l: 'Máy' },
                        { k: 'addonColor', l: 'Phụ kiện' },
                      ] as const
                    ).map((cs) => (
                      <button
                        key={cs.k}
                        type="button"
                        onClick={() => setGarageColorSlot(cs.k)}
                        className={`px-2 py-0.5 rounded border font-bold cursor-pointer ${
                          garageColorSlot === cs.k
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-300'
                        }`}
                      >
                        {cs.l}
                      </button>
                    ))}
                    <div className="flex flex-wrap items-center gap-1">
                      {GARAGE_COLOR_PALETTE.map((hex) => {
                        const resolved = resolveVehicleColors(garageDraft);
                        const active = resolved[garageColorSlot] === hex;
                        return (
                          <button
                            key={hex}
                            type="button"
                            title={hex}
                            onClick={() => setGarageDraft((prev) => ({ ...prev, [garageColorSlot]: hex }))}
                            className={`w-4 h-4 rounded-full border-2 cursor-pointer ${
                              active ? 'border-[#0F172A] scale-115' : 'border-white'
                            }`}
                            style={{ backgroundColor: hex }}
                          />
                        );
                      })}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="flex items-center gap-1.5 font-bold text-amber-950">
                      <span>↔️ Dài {Math.round(garageDraft.lengthScale * 100)}%</span>
                      <input
                        type="range"
                        min={0.8}
                        max={1.4}
                        step={0.05}
                        value={garageDraft.lengthScale}
                        onChange={(e) => setGarageDraft((p) => ({ ...p, lengthScale: Number(e.target.value) }))}
                      />
                    </label>
                    <label className="flex items-center gap-1.5 font-bold text-amber-950">
                      <span>↕️ Cao {Math.round(garageDraft.heightScale * 100)}%</span>
                      <input
                        type="range"
                        min={0.85}
                        max={1.45}
                        step={0.05}
                        value={garageDraft.heightScale}
                        onChange={(e) => setGarageDraft((p) => ({ ...p, heightScale: Number(e.target.value) }))}
                      />
                    </label>
                    <label className="flex items-center gap-1.5 font-bold text-amber-950">
                      <span>🛞 Bánh {Math.round(garageDraft.wheelScale * 100)}%</span>
                      <input
                        type="range"
                        min={0.75}
                        max={1.45}
                        step={0.05}
                        value={garageDraft.wheelScale}
                        onChange={(e) => setGarageDraft((p) => ({ ...p, wheelScale: Number(e.target.value) }))}
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() => setVehicleIsNight((v) => !v)}
                      className={`ml-auto px-2 py-0.5 rounded border font-bold cursor-pointer ${
                        vehicleIsNight ? 'bg-slate-800 text-white border-slate-950' : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      {vehicleIsNight ? '🌙 Đêm (Đèn pha)' : '☀️ Ban ngày'}
                    </button>
                  </div>
                </div>
              )}

              {selectedEntry.kind === 'garage_part' && (
                <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="font-extrabold text-amber-950">🎨 Thử màu phụ tùng:</span>
                  {GARAGE_COLOR_PALETTE.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      title={hex}
                      onClick={() => setGaragePartColor(hex)}
                      className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                        garagePartColor === hex ? 'border-[#0F172A] scale-115' : 'border-white'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() => setVehicleIsNight((v) => !v)}
                    className={`ml-auto px-2 py-0.5 rounded border font-bold cursor-pointer ${
                      vehicleIsNight ? 'bg-slate-800 text-white border-slate-950' : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {vehicleIsNight ? '🌙 Đêm' : '☀️ Ngày'}
                  </button>
                </div>
              )}

              {selectedEntry.kind === 'traffic_vehicle' && (
                <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="font-extrabold text-sky-950">🎨 Màu sơn xe:</span>
                  {GARAGE_COLOR_PALETTE.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      title={hex}
                      onClick={() => setTrafficColor(hex)}
                      className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                        trafficColor === hex ? 'border-[#0F172A] scale-115' : 'border-white'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <button
                    type="button"
                    onClick={() => setVehicleIsNight((v) => !v)}
                    className={`ml-auto px-2 py-0.5 rounded border font-bold cursor-pointer ${
                      vehicleIsNight ? 'bg-slate-800 text-white border-slate-950' : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    {vehicleIsNight ? '🌙 Đêm (Đèn pha)' : '☀️ Ban ngày'}
                  </button>
                </div>
              )}

              {selectedEntry.kind === 'robot' && (
                <div className="rounded-xl border border-violet-200 bg-violet-50/70 p-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="font-extrabold text-violet-950">🤖 Trạng thái hoạt ảnh 3D:</span>
                  <button
                    type="button"
                    onClick={() => setRobotFollowingMode(false)}
                    className={`px-2.5 py-1 rounded-md border font-bold cursor-pointer ${
                      !robotFollowingMode
                        ? 'bg-slate-800 text-white border-slate-950'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    🛌 Đứng nghỉ tại phòng
                  </button>
                  <button
                    type="button"
                    onClick={() => setRobotFollowingMode(true)}
                    className={`px-2.5 py-1 rounded-md border font-bold cursor-pointer ${
                      robotFollowingMode
                        ? 'bg-violet-600 text-white border-violet-800'
                        : 'bg-white text-slate-700 border-slate-300'
                    }`}
                  >
                    📢 Chạy theo sau &amp; Giơ bảng nhắc
                  </button>
                </div>
              )}

              {/* Admin Upgrade Note */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <input
                  type="text"
                  value={noteDraft}
                  onChange={(e) => setNoteDraft(e.target.value)}
                  placeholder="Ghi chú kiểm duyệt (VD: Cần tăng chi tiết tai / màu sáng hơn...)"
                  className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-lg border-2 border-slate-300 bg-slate-50 text-xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    bridge.playClick();
                    const curStatus = reviews[selectedEntry.key]?.status || 'needs_upgrade';
                    updateReview(selectedEntry.key, curStatus, noteDraft);
                    bridge.showToast('📝 Đã lưu ghi chú kiểm tra hình ảnh!');
                  }}
                  className="btn btn-sm btn-primary"
                >
                  Lưu ghi chú
                </button>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
