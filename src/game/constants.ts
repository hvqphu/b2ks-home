import {
  ActivityConfigId,
  ActivityConfigItem,
  B2KSState,
  BgmThemeDef,
  BillboardPanelConfig,
  BillboardSettings,
  BuildingFootprintSpec,
  BuildingLayoutOverride,
  BuildingShape,
  CrossWorldItem,
  DecorativeBuildingItem,
  DecorativeBuildingPalette,
  DecorativeBuildingTemplate,
  DecorativeBuildingVariant,
  EnglishQuestion,
  EditableLandmarkItem,
  MapTerrainTheme,
  MapTerrainThemeDef,
  NavDestination,
  PetAccessoryDef,
  PetVariantDef
} from '../types/b2ks';
import { GLOBAL_SUCCESS_ENGLISH_BANK } from './englishCurriculum';

export const APP_VERSION = 'v3.3.0';
export const APP_UPDATED_AT = '10/12/2026 — 07:30';
export const MAGIC_PORTAL_POS = { x: 2040, y: 1620 };
export const MAX_PARENT_POINTS = 500;
export const DAILY_PARENT_ALLOWANCE = 150;
export const DEFAULT_BILLBOARD_TEXT = 'Hãy đến Trung Tâm Tiếng Anh để làm bài và đổi điểm ngay nào!';
export const DEFAULT_BILLBOARD_2_TEXT = 'Hoàn thành việc nhà & bài tập hôm nay để nhận nhiều Sao thưởng nhé!';
export const DEFAULT_BILLBOARD_PANEL_1: BillboardPanelConfig = {
  text: DEFAULT_BILLBOARD_TEXT,
  headerText: '',
  fontSize: 108,
  textColor: '#FEF08A',
  bgColor: '#0F172A',
  borderColor: '#38BDF8',
  scrollSpeed: 1
};
export const DEFAULT_BILLBOARD_PANEL_2: BillboardPanelConfig = {
  text: DEFAULT_BILLBOARD_2_TEXT,
  headerText: '',
  fontSize: 108,
  textColor: '#FFFFFF',
  bgColor: '#1E1B4B',
  borderColor: '#FACC15',
  scrollSpeed: 1
};
export const DEFAULT_BILLBOARD_SETTINGS: BillboardSettings = {
  board1: DEFAULT_BILLBOARD_PANEL_1,
  board2: DEFAULT_BILLBOARD_PANEL_2
};
export const DEFAULT_FIREBASE_URL = 'https://b2ks-home-default-rtdb.asia-southeast1.firebasedatabase.app';

// Expanded neighborhood world with continuous outer ring avenues & ample building blocks
export const STREET_WORLD = { width: 3900, height: 2700 };
export const HOUSE_WORLD = { width: 1120, height: 800 };
export const PRIVATE_ROOM_WORLD = { width: 760, height: 420 };

export const PLOTS = [
  { x: 660, y: 575, label: 'Khu Tây (Cạnh Công viên)' },
  { x: 1020, y: 575, label: 'Trung tâm Khu phố' },
  { x: 660, y: 1135, label: 'Đại lộ Nam (Gần Cửa hàng)' }
];

export const MAP_TERRAIN_THEMES: MapTerrainThemeDef[] = [
  {
    id: 'classic',
    name: 'Đại Lộ Thành Thị',
    icon: '🌿',
    desc: 'Quy hoạch bàn cờ truyền thống với 3 đại lộ ngang, vỉa hè gạch & khu phố thoáng rộng.',
    previewColor: '#78C868',
    accentColor: '#16A34A'
  },
  {
    id: 'low_hills',
    name: 'Cao Nguyên Đồi Cỏ',
    icon: '⛰️',
    desc: 'Vành đai cao nguyên bậc thang bao quanh công viên trung tâm, đồi cỏ dốc & rừng thông xanh.',
    previewColor: '#A3E635',
    accentColor: '#65A30D'
  },
  {
    id: 'lake_park',
    name: 'Ốc Đảo Hồ Trung Tâm',
    icon: '🏞️',
    desc: 'Hồ nước khổng lồ giữa phố với Đảo Trung Tâm nối 4 cây cầu gỗ & đại lộ ven hồ thơ mộng.',
    previewColor: '#38BDF8',
    accentColor: '#0284C7'
  },
  {
    id: 'riverside',
    name: 'Phố Đôi Bờ Sông',
    icon: '🛶',
    desc: 'Dòng sông uốn lượn cắt ngang chia đôi Bắc – Nam khu phố, kết nối bằng 2 đại cầu vòm.',
    previewColor: '#0EA5E9',
    accentColor: '#0369A1'
  },
  {
    id: 'winding_paths',
    name: 'Làng Vòng Xuyến Đá',
    icon: '🌸',
    desc: 'Vòng xuyến đá cuội ở trung tâm với 4 trục tỏa ra 4 khu vườn hoa anh đào & lối đá uốn lượn.',
    previewColor: '#6EE7B7',
    accentColor: '#D97706'
  }
];

export function normalizeMapTerrainTheme(raw?: unknown): MapTerrainTheme {
  if (raw === 'low_hills' || raw === 'lake_park' || raw === 'riverside' || raw === 'winding_paths') {
    return raw;
  }
  return 'classic';
}

export const ROOM_DECOR_SLOTS = [
  { id: 'slot_bedside', label: 'Cạnh giường ngủ', x: 225, y: 42 },
  { id: 'slot_window', label: 'Dưới cửa sổ', x: 380, y: 42 },
  { id: 'slot_bookshelf_side', label: 'Cạnh tủ đồ', x: 535, y: 42 },
  { id: 'slot_bed_foot', label: 'Cuối giường ngủ', x: 118, y: 126 },
  { id: 'slot_upper_left', label: 'Góc trên trái thảm', x: 265, y: 135 },
  { id: 'slot_upper_right', label: 'Góc trên phải thảm', x: 495, y: 135 },
  { id: 'slot_wardrobe_front', label: 'Trước tủ quần áo', x: 645, y: 118 },
  { id: 'slot_mid_left', label: 'Sát tường trái', x: 44, y: 195 },
  { id: 'slot_rug_left', label: 'Bên trái thảm', x: 205, y: 230 },
  { id: 'slot_center', label: 'Trung tâm thảm', x: 380, y: 230 },
  { id: 'slot_rug_right', label: 'Bên phải thảm', x: 555, y: 230 },
  { id: 'slot_right_corner', label: 'Sát tường phải', x: 716, y: 195 },
  { id: 'slot_left_corner', label: 'Góc dưới trái', x: 64, y: 386 },
  { id: 'slot_front_left', label: 'Góc dưới trái thảm', x: 235, y: 365 },
  { id: 'slot_front_right', label: 'Góc dưới phải thảm', x: 525, y: 365 },
  { id: 'slot_right_wall', label: 'Góc dưới phải', x: 696, y: 386 }
];

export const SHOP_CATALOG = [
  { id: 'd_plant', category: 'decor', name: 'Chậu cây Monstera', icon: '🪴', price: 25, desc: 'Chậu gốm trắng & cây lá xẻ xanh mướt' },
  { id: 'd_bear', category: 'decor', name: 'Gấu bông Khổng lồ', icon: '🧸', price: 35, desc: 'Chú gấu bông nâu mềm mại ngồi góc phòng' },
  { id: 'd_pc', category: 'decor', name: 'Bàn học & Máy tính', icon: '🖥️', price: 60, desc: 'Bàn học gỗ kèm màn hình PC, bàn phím & ghế' },
  { id: 'd_guitar', category: 'decor', name: 'Đàn Guitar Gỗ Acoustic', icon: '🎸', price: 45, desc: 'Cây đàn guitar gỗ đặt trên giá đỡ nghệ thuật' },
  { id: 'd_aquarium', category: 'decor', name: 'Bể cá Thủy Sinh Mini', icon: '🐠', price: 50, desc: 'Bể kính trong suốt có cá vàng & rong biển' },
  { id: 'tv_30min', category: 'tv_card', name: 'Thẻ Xem YouTube (+30 phút)', icon: '📺', price: 35, desc: 'Nạp thêm 30 phút xem Tivi YouTube trong ngày' }
];

// Kept only for backward compatibility with vouchers already stored in member bags
export const LEGACY_VOUCHERS = [
  { id: 'v_icecream', category: 'voucher', name: 'Phiếu Ăn Kem Tự Chọn', icon: '🍦', price: 50, desc: 'Đổi 1 ly kem mát lạnh cuối tuần' },
  { id: 'v_movie', category: 'voucher', name: 'Phiếu Xem Phim Rạp', icon: '🎬', price: 100, desc: 'Cùng gia đình đi xem phim' },
  { id: 'v_game', category: 'voucher', name: 'Thêm 30 phút Chơi Game', icon: '🎮', price: 40, desc: 'Thẻ đặc quyền giải trí' },
  { id: 'v_dish', category: 'voucher', name: 'Thẻ Miễn Rửa Bát 1 Lần', icon: '🍽️', price: 60, desc: 'Chuyển lượt rửa bát cho Bố/Mẹ' }
];

export const FASHION_CATALOG = [
  { id: 'f_set_royal', sub: 'set', name: 'Set Hoàng Tử / Công Chúa', icon: '🤴', price: 75, shirtColor: '#8E44AD', shirtPattern: 'vest', pantsColor: '#2C3E50', pantsStyle: 'pants', desc: 'Gồm: Áo gile tím cổ trắng hoàng gia + Quần tây dài xanh than lịch lãm' },
  { id: 'f_set_princess', sub: 'set', name: 'Set Váy Hồng Dạ Hội', icon: '👗', price: 75, shirtColor: '#E91E63', shirtPattern: 'heart', pantsColor: '#D81B60', pantsStyle: 'skirt', desc: 'Gồm: Áo hồng in trái tim + Chân váy xòe xếp ly hồng đậm nữ tính' },
  { id: 'f_set_sport', sub: 'set', name: 'Set Thể Thao Năng Động', icon: '⚽', price: 55, shirtColor: '#E74C3C', shirtPattern: 'stripe', pantsColor: '#1F618D', pantsStyle: 'shorts', desc: 'Gồm: Áo thun thể thao đỏ kẻ ngang trắng + Quần short xanh dương thoáng mát' },
  { id: 'f_set_sailor', sub: 'set', name: 'Set Thủy Thủ Hải Quân', icon: '⛵', price: 65, shirtColor: '#16A085', shirtPattern: 'collar', pantsColor: '#2C3E50', pantsStyle: 'pants', desc: 'Gồm: Áo cổ thủy thủ xanh ngọc bích + Quần dài hải quân chỉnh tề' },
  { id: 'f_set_astronaut', sub: 'set', name: 'Set Phi Hành Gia Sao Vàng', icon: '🚀', price: 85, shirtColor: '#F39C12', shirtPattern: 'star', pantsColor: '#5D6D7E', pantsStyle: 'pants', desc: 'Gồm: Áo cam in ngôi sao vàng nổi bật + Quần du hành vũ trụ xám bạc' },
  // Áo riêng (Shirts)
  { id: 'f_shirt_galaxy', sub: 'shirt', name: 'Áo Khoác Vũ Trụ Galaxy', icon: '🧥', price: 42, shirtColor: '#4F46E5', shirtPattern: 'star', desc: 'Áo tím xanh vũ trụ in sao lấp lánh, dễ phối với mọi loại quần & váy' },
  { id: 'f_shirt_sakura', sub: 'shirt', name: 'Áo Len Sakura Ngọt Ngào', icon: '👚', price: 38, shirtColor: '#EC4899', shirtPattern: 'heart', desc: 'Áo hồng pastel trái tim dịu dàng cực xinh cho các buổi dạo phố' },
  { id: 'f_shirt_mint_hoodie', sub: 'shirt', name: 'Áo Hoodie Bạc Hà Thể Thao', icon: '👕', price: 35, shirtColor: '#10B981', shirtPattern: 'stripe', desc: 'Áo hoodie xanh bạc hà kẻ sọc trắng trẻ trung, năng động' },
  { id: 'f_shirt_gold_vest', sub: 'shirt', name: 'Áo Gile Hoàng Kim Quý Tộc', icon: '🦺', price: 48, shirtColor: '#D97706', shirtPattern: 'vest', desc: 'Áo gile vàng đồng sang trọng phong cách cổ điển' },
  { id: 'f_shirt_sky_polo', sub: 'shirt', name: 'Áo Sơ Mi Bầu Trời Thanh Lịch', icon: '👔', price: 32, shirtColor: '#0EA5E9', shirtPattern: 'collar', desc: 'Áo cổ bẻ xanh trời sáng gọn gàng và mát mẻ' },
  // Quần & Váy riêng (Pants & Skirts)
  { id: 'f_pants_sky_jeans', sub: 'pants', name: 'Quần Jeans Xanh Rách Cá Tính', icon: '👖', price: 34, pantsColor: '#2563EB', pantsStyle: 'pants', desc: 'Quần jeans dài xanh tươi tôn dáng, hợp với mọi mẫu áo' },
  { id: 'f_pants_beige_chino', sub: 'pants', name: 'Quần Tây Kaki Kem Thanh Lịch', icon: '🩳', price: 36, pantsColor: '#B45309', pantsStyle: 'pants', desc: 'Quần dài kaki tông nâu ấm sang trọng' },
  { id: 'f_pants_sport_shorts', sub: 'pants', name: 'Quần Short Đá Bóng Ngôi Sao', icon: '🩳', price: 28, pantsColor: '#DC2626', pantsStyle: 'shorts', desc: 'Quần short đỏ siêu nhẹ giúp chạy nhảy ghi bàn cực nhanh' },
  { id: 'f_skirt_lavender', sub: 'pants', name: 'Chân Váy Xếp Ly Lavender', icon: '🩰', price: 38, pantsColor: '#9333EA', pantsStyle: 'skirt', desc: 'Chân váy xòe tím lavender bồng bềnh duyên dáng' },
  { id: 'f_skirt_mint', sub: 'pants', name: 'Chân Váy Xanh Ngọc Năng Động', icon: '🩰', price: 36, pantsColor: '#0D9488', pantsStyle: 'skirt', desc: 'Chân váy xếp ly xanh ngọc tươi mát dễ phối áo thun & sơ mi' },
  // Mũ & Phụ kiện
  { id: 'o_crown', sub: 'hat', name: 'Vương miện Hoàng gia', icon: '👑', price: 80, desc: 'Vương miện vàng kim lấp lánh đội trên đầu, hợp với Set Hoàng Gia' },
  { id: 'o_cap', sub: 'hat', name: 'Mũ lưỡi trai Thể thao', icon: '🧢', price: 30, desc: 'Mũ lưỡi trai xanh cá tính dành cho các buổi dạo phố & chơi thể thao' },
  { id: 'o_tophat', sub: 'hat', name: 'Mũ Ảo Thuật Gia', icon: '🎩', price: 45, desc: 'Mũ chóp cao màu đen cổ điển phong cách quý tộc' },
  { id: 'o_ribbon', sub: 'hat', name: 'Nơ Hồng Dễ Thương', icon: '🎀', price: 35, desc: 'Nơ ruy băng hồng cài tóc cực kỳ xinh xắn' },
  { id: 'o_glasses', sub: 'acc', name: 'Kính râm Thời trang', icon: '🕶️', price: 35, desc: 'Kính mát gọng đen sành điệu cho những ngày nắng đẹp' },
  { id: 'o_scarf', sub: 'acc', name: 'Khăn choàng Ấm áp', icon: '🧣', price: 30, desc: 'Khăn len đỏ giữ ấm cổ khi dạo phố buổi tối' },
  { id: 'o_backpack', sub: 'acc', name: 'Ba lô Khám phá', icon: '🎒', price: 40, desc: 'Ba lô đi học & dã ngoại năng động cho cả nhà' }
];

export const DEFAULT_CROSS_WORLD_ITEMS: CrossWorldItem[] = [
  { id: 'cw_10k', name: 'Đổi Tiền Mặt 10.000 VNĐ', icon: '💵', category: 'money', pointsCost: 100, realValue: '10.000 VNĐ tiền mặt', quantity: 3 },
  { id: 'cw_20k', name: 'Đổi Tiền Mặt 20.000 VNĐ', icon: '💰', category: 'money', pointsCost: 190, realValue: '20.000 VNĐ tiền mặt', quantity: 2 },
  { id: 'cw_game15', name: 'Thẻ +15 Phút Chơi Game Thực Tế', icon: '🎮', category: 'privilege', pointsCost: 60, realValue: 'Thêm 15 phút chơi game cuối ngày', quantity: 4 },
  { id: 'cw_dessert', name: 'Thẻ Chọn Món Tráng Miệng Cuối Tuần', icon: '🍨', category: 'privilege', pointsCost: 80, realValue: 'Tự chọn món kem / trà sữa / bánh ngọt', quantity: 2 }
];

export const HAIR_STYLES_VISUAL = [
  { id: 'short', label: 'Tóc ngắn' },
  { id: 'spiky', label: 'Tóc vuốt' },
  { id: 'sidepart', label: 'Rẽ ngôi 7/3' },
  { id: 'undercut', label: 'Undercut' },
  { id: 'bob', label: 'Tóc Bob cúp' },
  { id: 'curly', label: 'Xoăn xù' },
  { id: 'long', label: 'Tóc dài mượt' },
  { id: 'wavy', label: 'Xoăn sóng dài' },
  { id: 'pigtails', label: 'Buộc 2 bên' },
  { id: 'ponytail', label: 'Đuôi ngựa' },
  { id: 'bun', label: 'Búi Natra đôi' },
  { id: 'braids', label: 'Tết bím 2 bên' }
];

export const HAIR_COLORS = ['#1A252F', '#4E342E', '#8D6E63', '#D4AC0D', '#E67E22', '#C0392B', '#8E44AD', '#2980B9', '#EC4899', '#16A085'];

export const SHIRT_VISUAL_OPTIONS = [
  { id: 'blue_polo', label: 'Áo Polo Xanh', color: '#2980B9', pattern: 'collar' },
  { id: 'pink_tee', label: 'Áo Thun Hồng', color: '#E91E63', pattern: 'heart' },
  { id: 'green_hoodie', label: 'Áo Hoodie Lá', color: '#27AE60', pattern: 'stripe' },
  { id: 'orange_star', label: 'Áo Ngôi Sao', color: '#F39C12', pattern: 'star' },
  { id: 'purple_vest', label: 'Áo Gile Tím', color: '#8E44AD', pattern: 'vest' },
  { id: 'red_sport', label: 'Áo Thể Thao', color: '#E74C3C', pattern: 'stripe' },
  { id: 'teal_sailor', label: 'Áo Thủy Thủ', color: '#16A085', pattern: 'collar' },
  { id: 'navy_suit', label: 'Áo Vest Lịch Lãm', color: '#34495E', pattern: 'vest' }
];

export const PANTS_VISUAL_OPTIONS = [
  { id: 'jeans_dark', label: 'Quần Jeans Đậm', color: '#2C3E50', style: 'pants' },
  { id: 'jeans_blue', label: 'Quần Jeans Xanh', color: '#1F618D', style: 'pants' },
  { id: 'skirt_purple', label: 'Chân Váy Tím', color: '#8E44AD', style: 'skirt' },
  { id: 'skirt_red', label: 'Chân Váy Đỏ', color: '#C0392B', style: 'skirt' },
  { id: 'shorts_teal', label: 'Quần Short Lửng', color: '#117864', style: 'shorts' },
  { id: 'khaki_gold', label: 'Quần Kaki Vàng', color: '#B9770E', style: 'pants' },
  { id: 'skirt_pink', label: 'Chân Váy Hồng', color: '#D81B60', style: 'skirt' },
  { id: 'slacks_grey', label: 'Quần Tây Xám', color: '#5D6D7E', style: 'pants' }
];

export const FACE_SKIN_TONES = [
  { id: '#FFE3C6', label: 'Sáng hồng' },
  { id: '#FAD3AC', label: 'Tự nhiên' },
  { id: '#F5CBA7', label: 'Ấm áp' },
  { id: '#E5B887', label: 'Mật ong' },
  { id: '#C68642', label: 'Bánh mật' }
] as const;

export const FACE_EYE_STYLES = [
  { id: 'classic', label: 'Mắt tròn', icon: '👀' },
  { id: 'sparkle', label: 'Long lanh', icon: '✨' },
  { id: 'lashes', label: 'Mi cong', icon: '👁️' },
  { id: 'happy', label: 'Cười tít', icon: '😄' },
  { id: 'cool', label: 'Ngầu lừ', icon: '😎' },
  { id: 'wink', label: 'Nháy mắt', icon: '😉' }
] as const;

export const FACE_EYE_COLORS = [
  { id: '#1E293B', label: 'Đen huyền' },
  { id: '#5D4037', label: 'Nâu ấm' },
  { id: '#1D4ED8', label: 'Xanh dương' },
  { id: '#047857', label: 'Xanh ngọc' },
  { id: '#7C3AED', label: 'Tím biếc' }
] as const;

export const FACE_MOUTH_STYLES = [
  { id: 'smile', label: 'Cười tươi', icon: '🙂' },
  { id: 'grin', label: 'Cười rạng rỡ', icon: '😁' },
  { id: 'cat', label: 'Miệng mèo :3', icon: '😺' },
  { id: 'surprised', label: 'Ngạc nhiên', icon: '😮' },
  { id: 'gentle', label: 'Mỉm dịu dàng', icon: '😌' }
] as const;

export const FACE_CHEEK_STYLES = [
  { id: 'blush', label: 'Má hồng', icon: '🌸' },
  { id: 'freckles', label: 'Tàn nhang', icon: '✨' },
  { id: 'none', label: 'Tự nhiên', icon: '➖' }
] as const;

export const FACE_ACCESSORY_OPTIONS = [
  { id: 'none', label: 'Không đeo', icon: '🚫' },
  { id: 'glasses_round', label: 'Kính tròn', icon: '👓' },
  { id: 'glasses_cool', label: 'Kính râm', icon: '🕶️' },
  { id: 'mustache', label: 'Ria mép', icon: '🥸' },
  { id: 'beard_neat', label: 'Râu quai nón', icon: '🧔' }
] as const;

export const ACTIVITY_RULES = {
  eat: { label: 'Ăn cơm', cooldownMs: 15 * 60 * 1000, maxPerDay: 5, reward: 2, fullMsg: 'Bụng no căng rồi! Để lát nữa mới ăn tiếp được nhé 😋', doneMsg: 'Hôm nay đã ăn đủ bữa chính rồi! 🍽️' },
  sleep: { label: 'Đi ngủ', cooldownMs: 30 * 60 * 1000, maxPerDay: 2, reward: 2, fullMsg: 'Mình vừa ngủ dậy, tỉnh táo lắm rồi! Đi chơi thôi ☀️', doneMsg: 'Hôm nay đã ngủ đủ giấc trưa & tối rồi! 😴' },
  park_rest: { label: 'Nghỉ chân Quảng trường', cooldownMs: 15 * 60 * 1000, maxPerDay: 3, reward: 2, fullMsg: 'Mình vừa nghỉ ngơi ở quảng trường rồi! Đi khám phá tiếp thôi ⛲', doneMsg: 'Hôm nay đã nhận đủ điểm dạo công viên rồi! 🌳' }
} as const;

export const DEFAULT_ACTIVITY_CONFIGS: Record<ActivityConfigId, ActivityConfigItem> = {
  english_chat: {
    id: 'english_chat',
    label: '💬 Trò chuyện Tiếng Anh (Chat bar)',
    desc: 'Gõ câu Tiếng Anh hợp lệ ở thanh thoại để hiện bong bóng & nhận sao (Chống lặp câu & giãn cách 30 giây)',
    reward: 2,
    enabled: true,
    cooldownMs: 30 * 1000,
    maxPerDay: 10,
    unitLabel: '⭐/lần'
  },
  eat: {
    id: 'eat',
    label: '🍽️ Ăn cơm & Đố Tiếng Anh (Phòng ăn)',
    desc: 'Giải câu đố món ăn bằng Tiếng Anh tại bàn ăn gia đình',
    reward: 2,
    enabled: true,
    cooldownMs: 15 * 60 * 1000,
    maxPerDay: 5,
    unitLabel: '⭐/bữa'
  },
  sleep: {
    id: 'sleep',
    label: '😴 Đi ngủ / Nghỉ ngơi (Phòng riêng)',
    desc: 'Ngủ trưa / tối đúng giờ trên giường phòng riêng',
    reward: 2,
    enabled: true,
    cooldownMs: 30 * 60 * 1000,
    maxPerDay: 2,
    unitLabel: '⭐/giấc'
  },
  park_rest: {
    id: 'park_rest',
    label: '⛲ Nghỉ chân Quảng trường',
    desc: 'Thư giãn tại Đài Phun Nước ngoài Khu Phố',
    reward: 2,
    enabled: true,
    cooldownMs: 15 * 60 * 1000,
    maxPerDay: 3,
    unitLabel: '⭐/lần'
  },
  english_quiz_per_correct: {
    id: 'english_quiz_per_correct',
    label: '🎓 Đố Vui Tiếng Anh (Lớp 4–9)',
    desc: 'Điểm thưởng cho từng câu trả lời đúng tại Trung Tâm Tiếng Anh',
    reward: 2,
    enabled: true,
    unitLabel: '⭐/câu'
  },
  english_quiz_high_bonus: {
    id: 'english_quiz_high_bonus',
    label: '🏆 Thưởng Đạt >=8/10 Đố Vui Tiếng Anh',
    desc: 'Điểm thưởng cộng thêm khi bé làm bài thi Tiếng Anh đạt từ 8 câu đúng trở lên',
    reward: 5,
    enabled: true,
    unitLabel: '⭐/lần'
  },
  homework_high_bonus: {
    id: 'homework_high_bonus',
    label: '📝 Thưởng Bài Tập Điểm Cao (>=8/10)',
    desc: 'Điểm thưởng thêm khi Bố/Mẹ chấm bài tập từ 8 điểm trở lên',
    reward: 10,
    enabled: true,
    unitLabel: '⭐/bài'
  },
  read_comic: {
    id: 'read_comic',
    label: '📚 Đọc Truyện Tranh Tiếng Anh (Tủ Sách)',
    desc: 'Hoàn thành đọc hết 1 truyện tranh Tiếng Anh tại Tủ Sách Phòng Sinh Hoạt Chung',
    reward: 5,
    enabled: true,
    cooldownMs: 120 * 1000,
    maxPerDay: 5,
    unitLabel: '⭐/truyện'
  },
  bible_quiz: {
    id: 'bible_quiz',
    label: '⛪ Đố Kinh Thánh (Nhà Thờ Tin Lành)',
    desc: 'Mỗi câu chỉ hỏi 1 lần cho đến khi trả lời đúng; giới hạn số câu có thưởng sao mỗi ngày để chống cày điểm',
    reward: 1,
    enabled: true,
    maxPerDay: 10,
    unitLabel: '⭐/câu'
  },
  coffee_shop_work: {
    id: 'coffee_shop_work',
    label: '☕ Thử Việc Quán Cà Phê (Cozy Brew)',
    desc: 'Hoàn thành cả 4 bước phục vụ khách tại Quán Cà Phê (Nhận order, Thu ngân, Pha chế, Giao món) để nhận sao mỗi ngày',
    reward: 3,
    enabled: true,
    maxPerDay: 5,
    unitLabel: '⭐/đơn'
  }
};

export const DEFAULT_ENGLISH_BANK: EnglishQuestion[] = GLOBAL_SUCCESS_ENGLISH_BANK;

export const ENGLISH_WORDS = new Set([
  'hello', 'hi', 'good', 'morning', 'afternoon', 'evening', 'night', 'thank', 'thanks',
  'you', 'please', 'love', 'family', 'dad', 'father', 'mom', 'mother', 'brother', 'sister',
  'homework', 'done', 'finish', 'finished', 'clean', 'room', 'house', 'eat', 'dinner',
  'lunch', 'breakfast', 'water', 'help', 'can', 'yes', 'no', 'okay', 'ok', 'great',
  'awesome', 'nice', 'happy', 'study', 'read', 'book', 'play', 'game', 'what', 'how',
  'are', 'is', 'am', 'doing', 'going', 'to', 'the', 'my', 'your', 'we', 'have', 'a', 'an', 'open', 'door'
]);

export const DINING_FOOD_PUZZLES = [
  { word: 'PIZZA', emoji: '🍕', vi: 'Bánh Pizza', hint: 'Món bánh nướng tròn nổi tiếng của Ý có phô mai' },
  { word: 'BURGER', emoji: '🍔', vi: 'Bánh Mì Kẹp Thịt', hint: 'Bánh tròn kẹp thịt bò, rau xà lách và phô mai' },
  { word: 'NOODLES', emoji: '🍜', vi: 'Mì / Phở', hint: 'Món sợi ăn nóng bằng đũa trong bát tô' },
  { word: 'CHICKEN', emoji: '🍗', vi: 'Thịt Gà', hint: 'Đùi gà rán hoặc nướng thơm ngon' },
  { word: 'SANDWICH', emoji: '🥪', vi: 'Bánh Mì Kẹp', hint: 'Hai lát bánh mì lát kẹp nhân ở giữa' },
  { word: 'SALAD', emoji: '🥗', vi: 'Rau Trộn', hint: 'Món rau củ tươi xanh tốt cho sức khỏe' },
  { word: 'SUSHI', emoji: '🍣', vi: 'Cơm Cuộn Nhật', hint: 'Món cơm cuộn rong biển và cá hồi của Nhật Bản' },
  { word: 'PANCAKE', emoji: '🥞', vi: 'Bánh Kếp', hint: 'Bánh rán tròn xếp chồng ăn với mật ong buổi sáng' },
  { word: 'ICECREAM', emoji: '🍦', vi: 'Kem Lạnh', hint: 'Món tráng miệng mát lạnh ngọt ngào' },
  { word: 'WATERMELON', emoji: '🍉', vi: 'Dưa Hấu', hint: 'Loại quả vỏ xanh ruột đỏ mọng nước' },
  { word: 'STRAWBERRY', emoji: '🍓', vi: 'Dâu Tây', hint: 'Quả màu đỏ nhỏ xinh có vị chua ngọt' },
  { word: 'CROISSANT', emoji: '🥐', vi: 'Bánh Sừng Bò', hint: 'Bánh mì ngàn lớp hình trăng khuyết của Pháp' }
];

export const PET_SHOP_POS = { x: 2540, y: 590, interactY: 655 };
export const SOCCER_PITCH_POS = { x: 2440, y: 1670 };

export const PET_SPECIES = [
  {
    id: 'pet_corgi',
    name: 'Cún Thần Tốc',
    eggName: 'Trứng Cún Vàng Năng Động',
    eggIcon: '🥚',
    eggPrice: 150,
    primaryColor: '#F59E0B',
    accentColor: '#FEF3C7',
    statLabel: '⚡ Tốc độ di chuyển & +Sao nhiệm vụ',
    desc: 'Chú cún thông minh chạy lon ton siêu đáng yêu, giúp tăng tốc độ dạo phố & thưởng thêm sao.',
    hungerDecayPerMin: 0.55,
    stages: [
      { stage: 0 as const, title: 'Trứng Cún Vàng', minXp: 0, scale: 0.85, speedBonus: 0, starBonus: 0 },
      { stage: 1 as const, title: 'Cún Con Lon Ton', minXp: 0, scale: 0.78, speedBonus: 0.35, starBonus: 1 },
      { stage: 2 as const, title: 'Cún Bảnh Bao', minXp: 100, scale: 0.94, speedBonus: 0.65, starBonus: 1 },
      { stage: 3 as const, title: 'Siêu Cún Tia Chớp', minXp: 260, scale: 1.1, speedBonus: 1.0, starBonus: 2 },
      { stage: 4 as const, title: 'Thần Khuyển Ánh Sáng', minXp: 520, scale: 1.24, speedBonus: 1.35, starBonus: 3 }
    ]
  },
  {
    id: 'pet_kitty',
    name: 'Mèo Tiên Ánh Sao',
    eggName: 'Trứng Mèo Hồng Mộng Mơ',
    eggIcon: '🥚',
    eggPrice: 240,
    primaryColor: '#EC4899',
    accentColor: '#FCE7F3',
    statLabel: '⭐ Thưởng thêm Sao học tập & dạo phố',
    desc: 'Cô mèo phép thuật biết mọc cánh bướm khi tiến hóa, mang lại may mắn cộng sao mỗi ngày.',
    hungerDecayPerMin: 0.5,
    stages: [
      { stage: 0 as const, title: 'Trứng Mèo Ngọc Trai', minXp: 0, scale: 0.85, speedBonus: 0, starBonus: 0 },
      { stage: 1 as const, title: 'Mèo Con Xinh Xắn', minXp: 0, scale: 0.78, speedBonus: 0.25, starBonus: 1 },
      { stage: 2 as const, title: 'Mèo Phép Thuật', minXp: 100, scale: 0.94, speedBonus: 0.5, starBonus: 2 },
      { stage: 3 as const, title: 'Mèo Tiên Cánh Bướm', minXp: 260, scale: 1.1, speedBonus: 0.8, starBonus: 3 },
      { stage: 4 as const, title: 'Nữ Hoàng Tinh Tú', minXp: 520, scale: 1.24, speedBonus: 1.1, starBonus: 4 }
    ]
  },
  {
    id: 'pet_owl',
    name: 'Cú Tuyết Thông Thái',
    eggName: 'Trứng Cú Băng Tri Thức',
    eggIcon: '🥚',
    eggPrice: 350,
    primaryColor: '#0EA5E9',
    accentColor: '#E0F2FE',
    statLabel: '🎓 Bậc thầy Tiếng Anh & +Sao vượt trội',
    desc: 'Bạn đồng hành thông thái giúp bé hăng say giải đố Tiếng Anh và nhận thưởng sao hậu hĩnh.',
    hungerDecayPerMin: 0.45,
    stages: [
      { stage: 0 as const, title: 'Trứng Cú Tuyết Băng', minXp: 0, scale: 0.85, speedBonus: 0, starBonus: 0 },
      { stage: 1 as const, title: 'Cú Bông Nhỏ Xíu', minXp: 0, scale: 0.78, speedBonus: 0.3, starBonus: 1 },
      { stage: 2 as const, title: 'Cú Đeo Kính Học Giả', minXp: 100, scale: 0.94, speedBonus: 0.55, starBonus: 2 },
      { stage: 3 as const, title: 'Pháp Sư Cú Tuyết', minXp: 260, scale: 1.1, speedBonus: 0.9, starBonus: 3 },
      { stage: 4 as const, title: 'Thần Cú Thiên Hà', minXp: 520, scale: 1.24, speedBonus: 1.2, starBonus: 4 }
    ]
  },
  {
    id: 'pet_unicorn',
    name: 'Kỳ Lân Cầu Vồng',
    eggName: 'Trứng Kỳ Lân Pha Lê',
    eggIcon: '🥚',
    eggPrice: 480,
    primaryColor: '#8B5CF6',
    accentColor: '#F3E8FF',
    statLabel: '🌈 Bay nhanh siêu hạng & Hào quang Sao',
    desc: 'Sinh vật huyền thoại sừng pha lê tỏa sáng rực rỡ trên phố, nâng tối đa tốc độ & sao thưởng.',
    hungerDecayPerMin: 0.6,
    stages: [
      { stage: 0 as const, title: 'Trứng Kỳ Lân Pha Lê', minXp: 0, scale: 0.85, speedBonus: 0, starBonus: 0 },
      { stage: 1 as const, title: 'Ngựa Con Kỳ Lân', minXp: 0, scale: 0.8, speedBonus: 0.45, starBonus: 1 },
      { stage: 2 as const, title: 'Kỳ Lân Bờm Bảy Sắc', minXp: 110, scale: 0.96, speedBonus: 0.75, starBonus: 2 },
      { stage: 3 as const, title: 'Kỳ Lân Cánh Thiên Thần', minXp: 280, scale: 1.12, speedBonus: 1.15, starBonus: 3 },
      { stage: 4 as const, title: 'Thánh Thú Cầu Vồng', minXp: 560, scale: 1.26, speedBonus: 1.5, starBonus: 5 }
    ]
  },
  {
    id: 'pet_dragon',
    name: 'Rồng Lửa Hoàng Kim',
    eggName: 'Trứng Rồng Cổ Đại Huyền Thoại',
    eggIcon: '🥚',
    eggPrice: 650,
    primaryColor: '#EF4444',
    accentColor: '#FEF08A',
    statLabel: '🔥 Sức mạnh Toàn Năng Tối Thượng',
    desc: 'Trứng Rồng hiếm nhất khu phố — mục tiêu danh giá cho bé chăm chỉ nhất, tiến hóa thành Thần Long!',
    hungerDecayPerMin: 0.7,
    stages: [
      { stage: 0 as const, title: 'Trứng Rồng Cổ Đại', minXp: 0, scale: 0.88, speedBonus: 0, starBonus: 0 },
      { stage: 1 as const, title: 'Rồng Lửa Nhỏ', minXp: 0, scale: 0.82, speedBonus: 0.5, starBonus: 2 },
      { stage: 2 as const, title: 'Hỏa Long Chiến Binh', minXp: 120, scale: 0.98, speedBonus: 0.85, starBonus: 3 },
      { stage: 3 as const, title: 'Thiên Long Rực Cháy', minXp: 300, scale: 1.15, speedBonus: 1.25, starBonus: 4 },
      { stage: 4 as const, title: 'Chúa Tể Rồng Hoàng Kim', minXp: 600, scale: 1.3, speedBonus: 1.65, starBonus: 6 }
    ]
  },
  {
    id: 'pet_bunny',
    name: 'Thỏ Ngọc Tia Chớp',
    eggName: 'Trứng Thỏ Bạc Đáng Yêu',
    eggIcon: '🥚',
    eggPrice: 180,
    primaryColor: '#F472B6',
    accentColor: '#FDF2F8',
    statLabel: '🐰 Nhảy Siêu Nhanh & +Sao Đáng Yêu',
    desc: 'Chú thỏ tai dài siêu dễ thương nhảy nhót tung tăng, giúp tăng tốc chạy cực nhanh trên phố.',
    hungerDecayPerMin: 0.55,
    stages: [
      { stage: 0 as const, title: 'Trứng Thỏ Bạc', minXp: 0, scale: 0.85, speedBonus: 0, starBonus: 0 },
      { stage: 1 as const, title: 'Thỏ Con Bông Gòn', minXp: 0, scale: 0.78, speedBonus: 0.45, starBonus: 1 },
      { stage: 2 as const, title: 'Thỏ Đeo Nơ Vàng', minXp: 100, scale: 0.94, speedBonus: 0.75, starBonus: 1 },
      { stage: 3 as const, title: 'Thỏ Ngọc Cánh Tiên', minXp: 260, scale: 1.1, speedBonus: 1.1, starBonus: 2 },
      { stage: 4 as const, title: 'Nữ Thần Thỏ Mặt Trăng', minXp: 520, scale: 1.24, speedBonus: 1.45, starBonus: 3 }
    ]
  },
  {
    id: 'pet_penguin',
    name: 'Chim Cánh Cụt Băng',
    eggName: 'Trứng Cánh Cụt Nam Cực',
    eggIcon: '🥚',
    eggPrice: 210,
    primaryColor: '#0284C7',
    accentColor: '#E0F2FE',
    statLabel: '🐧 Lướt Băng Nhanh & +Sao Kiên Trì',
    desc: 'Chú chim cánh cụt mũm mĩm lạch bạch siêu cưng, giúp bé luôn mát mẻ và cộng sao đều đặn.',
    hungerDecayPerMin: 0.45,
    stages: [
      { stage: 0 as const, title: 'Trứng Cánh Cụt Băng', minXp: 0, scale: 0.85, speedBonus: 0, starBonus: 0 },
      { stage: 1 as const, title: 'Cánh Cụt Bông Xám', minXp: 0, scale: 0.78, speedBonus: 0.3, starBonus: 1 },
      { stage: 2 as const, title: 'Cánh Cụt Quàng Khăn', minXp: 100, scale: 0.94, speedBonus: 0.55, starBonus: 2 },
      { stage: 3 as const, title: 'Hiệp Sĩ Cánh Cụt', minXp: 260, scale: 1.1, speedBonus: 0.9, starBonus: 3 },
      { stage: 4 as const, title: 'Hoàng Đế Nam Cực', minXp: 520, scale: 1.24, speedBonus: 1.25, starBonus: 4 }
    ]
  },
  {
    id: 'pet_panda',
    name: 'Gấu Trúc Kungfu',
    eggName: 'Trứng Gấu Trúc Tre Xanh',
    eggIcon: '🥚',
    eggPrice: 290,
    primaryColor: '#16A34A',
    accentColor: '#DCFCE7',
    statLabel: '🐼 Võ Sư Nhí & +Sao Siêu Chăm Chỉ',
    desc: 'Gấu trúc mũm mĩm tập võ công cùng bé, tiến hóa thành Đại Sư Kungfu bảo vệ cả nhà.',
    hungerDecayPerMin: 0.5,
    stages: [
      { stage: 0 as const, title: 'Trứng Gấu Trúc Tre', minXp: 0, scale: 0.86, speedBonus: 0, starBonus: 0 },
      { stage: 1 as const, title: 'Gấu Trúc Nhỏ Xíu', minXp: 0, scale: 0.8, speedBonus: 0.3, starBonus: 1 },
      { stage: 2 as const, title: 'Gấu Trúc Đeo Băng Trán', minXp: 105, scale: 0.96, speedBonus: 0.6, starBonus: 2 },
      { stage: 3 as const, title: 'Võ Sư Panda', minXp: 270, scale: 1.12, speedBonus: 0.95, starBonus: 3 },
      { stage: 4 as const, title: 'Thần Thú Thái Cực', minXp: 540, scale: 1.26, speedBonus: 1.3, starBonus: 4 }
    ]
  },
  {
    id: 'pet_fox',
    name: 'Cáo Lửa Kitsune',
    eggName: 'Trứng Hồ Ly Ngọn Lửa',
    eggIcon: '🥚',
    eggPrice: 420,
    primaryColor: '#EA580C',
    accentColor: '#FFEDD5',
    statLabel: '🦊 Lanh Lợi Tuyệt Đỉnh & +Sao Cao',
    desc: 'Chú cáo lửa nhanh nhẹn với chiếc đuôi bồng bềnh huyền bí, bứt phá tốc độ di chuyển.',
    hungerDecayPerMin: 0.58,
    stages: [
      { stage: 0 as const, title: 'Trứng Hồ Ly Lửa', minXp: 0, scale: 0.86, speedBonus: 0, starBonus: 0 },
      { stage: 1 as const, title: 'Cáo Con Tinh Nghịch', minXp: 0, scale: 0.8, speedBonus: 0.45, starBonus: 1 },
      { stage: 2 as const, title: 'Cáo Đuôi Lửa', minXp: 110, scale: 0.96, speedBonus: 0.75, starBonus: 2 },
      { stage: 3 as const, title: 'Hồ Ly Chín Đuôi', minXp: 280, scale: 1.12, speedBonus: 1.15, starBonus: 3 },
      { stage: 4 as const, title: 'Thần Cáo Thái Dương', minXp: 550, scale: 1.26, speedBonus: 1.5, starBonus: 5 }
    ]
  },
  {
    id: 'pet_phoenix',
    name: 'Phượng Hoàng Bất Tử',
    eggName: 'Trứng Phượng Hoàng Mặt Trời',
    eggIcon: '🥚',
    eggPrice: 750,
    primaryColor: '#DC2626',
    accentColor: '#FEF9C3',
    statLabel: '🦅 Huyền Thoại Tối Cao & +Sao Kỷ Lục',
    desc: 'Loài thần thú quý hiếm nhất khu phố với bộ lông rực sáng bầu trời — phần thưởng xứng đáng cho quán quân!',
    hungerDecayPerMin: 0.65,
    stages: [
      { stage: 0 as const, title: 'Trứng Phượng Hoàng', minXp: 0, scale: 0.9, speedBonus: 0, starBonus: 0 },
      { stage: 1 as const, title: 'Chim Lửa Nhỏ', minXp: 0, scale: 0.84, speedBonus: 0.55, starBonus: 2 },
      { stage: 2 as const, title: 'Phượng Hoàng Rực Sáng', minXp: 130, scale: 1.0, speedBonus: 0.95, starBonus: 3 },
      { stage: 3 as const, title: 'Thiên Phượng Cánh Vàng', minXp: 320, scale: 1.18, speedBonus: 1.35, starBonus: 5 },
      { stage: 4 as const, title: 'Thần Điểu Bất Tử', minXp: 650, scale: 1.34, speedBonus: 1.8, starBonus: 7 }
    ]
  }
];

export const PET_FOOD_CATALOG = [
  {
    id: 'food_biscuit',
    name: 'Bánh Quy Dinh Dưỡng',
    icon: '🦴',
    price: 12,
    xpGain: 25,
    hungerGain: 35,
    desc: 'Giúp thú cưng no bụng & tăng +25 XP trưởng thành.'
  },
  {
    id: 'food_berry',
    name: 'Quả Mọng Năng Lượng',
    icon: '🍓',
    price: 28,
    xpGain: 65,
    hungerGain: 60,
    desc: 'Trái cây phép thuật tăng +65 XP & hồi phục năng lượng nhanh.'
  },
  {
    id: 'food_star_candy',
    name: 'Kẹo Sao Tiến Hóa',
    icon: '🌟',
    price: 60,
    xpGain: 150,
    hungerGain: 100,
    desc: 'Siêu thức ăn giúp thú cưng bứt phá +150 XP tiến hóa cấp bậc!'
  }
];

export const NEIGHBORHOOD_LOCATIONS: NavDestination[] = [
  { id: 'house', name: 'Nhà Phố Gia Đình', icon: '🏡', category: 'home' as const, x: 1020, y: 660, color: '#EF4444' },
  { id: 'eng_park', name: 'Công Viên Tiếng Anh', icon: '💬', category: 'learn' as const, x: 350, y: 625, color: '#22C55E' },
  { id: 'supermarket', name: 'Siêu Thị Gia Đình', icon: '🏪', category: 'shop' as const, x: 1750, y: 655, color: '#F97316' },
  { id: 'cross_world', name: 'Trung Tâm Xuyên Thế Giới', icon: '🌌', category: 'shop' as const, x: 2140, y: 655, color: '#7C3AED' },
  { id: 'pet_shop', name: 'Cửa Hàng Thú Cưng', icon: '🐾', category: 'shop' as const, x: 2540, y: 655, color: '#F59E0B' },
  { id: 'english_center', name: 'Trung Tâm Tiếng Anh', icon: '🎓', category: 'learn' as const, x: 350, y: 1225, color: '#0D9488' },
  { id: 'fashion', name: 'Cửa Hàng Thời Trang', icon: '👗', category: 'shop' as const, x: 700, y: 1225, color: '#EC4899' },
  { id: 'arcade', name: 'Khu Vui Chơi Arcade', icon: '🕹️', category: 'play' as const, x: 1120, y: 1065, color: '#E11D48' },
  { id: 'lab', name: 'Phòng Thí Nghiệm B2KS', icon: '🧪', category: 'learn' as const, x: 1750, y: 1065, color: '#0284C7' },
  { id: 'salon', name: 'Salon Tóc Nghệ Thuật', icon: '💇', category: 'shop' as const, x: 1970, y: 1225, color: '#9333EA' },
  { id: 'flea_market', name: 'Chợ Trời B2KS', icon: '🎪', category: 'shop' as const, x: 2190, y: 1065, color: '#D97706' },
  { id: 'church', name: 'Nhà Thờ Tin Lành', icon: '⛪', category: 'learn' as const, x: 2540, y: 1220, color: '#0369A1' },
  { id: 'fountain_plaza', name: 'Quảng Trường Đài Phun Nước', icon: '⛲', category: 'play' as const, x: 440, y: 1670, color: '#38BDF8' },
  { id: 'zoo', name: 'Sở Thú Ảo B2KS Zoo', icon: '🦁', category: 'learn' as const, x: 980, y: 1730, color: '#16A34A' },
  { id: 'reading_corner', name: 'Góc Đọc Sách Ngoài Trời', icon: '📚', category: 'learn' as const, x: 1750, y: 1620, color: '#059669' },
  { id: 'magic_portal', name: 'Cánh Cửa Thần Kỳ', icon: '🌀', category: 'play' as const, x: MAGIC_PORTAL_POS.x, y: MAGIC_PORTAL_POS.y, color: '#8B5CF6' },
  { id: 'soccer', name: 'Sân Bóng Đá B2KS', icon: '⚽', category: 'play' as const, x: SOCCER_PITCH_POS.x, y: SOCCER_PITCH_POS.y, color: '#15803D' },
  { id: 'mini_garage', name: 'Mini Garage', icon: '🔧', category: 'shop' as const, x: 2140, y: 2240, color: '#EA580C' },
  { id: 'parking_lot', name: 'Bãi Đỗ Xe B2KS', icon: '🅿️', category: 'play' as const, x: 2510, y: 2240, color: '#0284C7' },
  { id: 'coffee_shop', name: 'Quán Cà Phê Cozy Brew', icon: '☕', category: 'play' as const, x: 3490, y: 645, color: '#D97706' }
];

export const DEFAULT_MEMBER_AGES: Record<string, number> = {
  dad: 38,
  mom: 36,
  kid1: 12,
  kid2: 8
};

export const BUILDING_SHAPE_OPTIONS: { id: BuildingShape; label: string; icon: string; desc: string }[] = [
  { id: 'classic', label: 'Cổ Điển', icon: '🏛️', desc: 'Mái truyền thống thân thiện & biển hiệu ấm áp' },
  { id: 'modern', label: 'Hiện Đại Kính', icon: '🏢', desc: 'Mái bằng vát cạnh, viền kính & đèn LED nổi bật' },
  { id: 'pavilion', label: 'Mái Vòm Pavilion', icon: '⛺', desc: 'Mái cong 2 tầng kiểu công viên lễ hội rực rỡ' },
  { id: 'castle', label: 'Lâu Đài Cổ Tích', icon: '🏰', desc: 'Tháp nhọn hai bên, cờ hiệu & cổng vòm cổ tích' },
  { id: 'christmas', label: 'Giáng Sinh Ấm Áp', icon: '🎄', desc: 'Mái phủ tuyết trắng, dây thông đỏ & đèn lễ hội lấp lánh' }
];

export const BGM_THEME_OPTIONS: BgmThemeDef[] = [
  {
    id: 'sunny_town',
    name: 'Phố Nắng Vui Tươi',
    icon: '☀️',
    desc: 'Nhịp Calypso C-trưởng rộn ràng với hợp âm marimba sáng rõ',
    stepMs: 255,
    oscType: 'triangle',
    bassType: 'sine',
    chordType: 'sine',
    leadDurFactor: 0.58,
    leadGain: 0.025,
    bassGain: 0.018,
    chordGain: 0.009,
    filterFreq: 2400,
    melody: [523.25, 0, 659.25, 587.33, 523.25, 783.99, 659.25, 0, 698.46, 0, 880.0, 783.99, 659.25, 587.33, 523.25, 0],
    bass: [130.81, 0, 196.0, 0, 164.81, 0, 196.0, 0, 174.61, 0, 220.0, 0, 196.0, 0, 146.83, 0],
    chords: [
      [261.63, 329.63, 392.0], [], [261.63, 329.63, 392.0], [],
      [261.63, 329.63, 392.0], [], [], [],
      [349.23, 440.0, 523.25], [], [349.23, 440.0, 523.25], [],
      [392.0, 493.88, 587.33], [], [261.63, 329.63, 392.0], []
    ],
    percussion: ['kick', 'hat', 'wood', 'hat', 'kick', 'hat', 'wood', 'hat', 'kick', 'hat', 'wood', 'hat', 'kick', 'snare', 'wood', 'hat']
  },
  {
    id: 'adventure_rpg',
    name: 'Phiêu Lưu Khám Phá',
    icon: '🧭',
    desc: 'Hành khúc Rê-thứ hào hùng, kèn đồng & trống dồn phấn khích',
    stepMs: 210,
    oscType: 'sawtooth',
    bassType: 'triangle',
    chordType: 'triangle',
    leadDurFactor: 0.78,
    leadGain: 0.015,
    bassGain: 0.022,
    chordGain: 0.008,
    filterFreq: 1350,
    melody: [293.66, 293.66, 440.0, 0, 523.25, 493.88, 440.0, 392.0, 349.23, 392.0, 440.0, 587.33, 523.25, 0, 440.0, 0],
    bass: [146.83, 220.0, 146.83, 220.0, 174.61, 261.63, 196.0, 293.66, 174.61, 220.0, 146.83, 220.0, 130.81, 196.0, 146.83, 0],
    chords: [
      [293.66, 440.0], [], [293.66, 440.0], [],
      [261.63, 392.0], [], [293.66, 440.0], [],
      [349.23, 523.25], [], [293.66, 440.0], [],
      [261.63, 392.0], [], [293.66, 440.0], []
    ],
    percussion: ['kick', 'hat', 'snare', 'hat', 'kick', 'kick', 'snare', 'hat', 'kick', 'hat', 'snare', 'hat', 'kick', 'snare', 'kick', 'snare']
  },
  {
    id: 'cozy_lullaby',
    name: 'Êm Dịu Buổi Tối',
    icon: '🌙',
    desc: 'Hộp nhạc Waltz 3/4 chậm rãi êm ái như lời ru trước giờ ngủ',
    stepMs: 580,
    oscType: 'sine',
    bassType: 'sine',
    chordType: 'sine',
    leadDurFactor: 1.15,
    leadGain: 0.019,
    bassGain: 0.011,
    chordGain: 0.006,
    filterFreq: 1150,
    melody: [659.25, 783.99, 659.25, 587.33, 523.25, 0, 587.33, 659.25, 587.33, 493.88, 392.0, 0],
    bass: [130.81, 0, 0, 164.81, 0, 0, 146.83, 0, 0, 196.0, 0, 0],
    chords: [
      [261.63, 329.63], [329.63, 392.0], [329.63, 392.0],
      [261.63, 329.63], [329.63, 392.0], [],
      [293.66, 349.23], [349.23, 440.0], [349.23, 440.0],
      [246.94, 392.0], [246.94, 392.0], []
    ],
    percussion: []
  },
  {
    id: 'retro_chiptune',
    name: 'Retro Arcade 8-bit',
    icon: '🕹️',
    desc: 'Arpeggio 8-bit tốc độ cao phong cách máy điện tử cổ điển',
    stepMs: 145,
    oscType: 'square',
    bassType: 'triangle',
    chordType: 'square',
    leadDurFactor: 0.52,
    leadGain: 0.011,
    bassGain: 0.019,
    chordGain: 0.004,
    filterFreq: 3000,
    melody: [
      523.25, 659.25, 783.99, 1046.5, 783.99, 659.25, 523.25, 659.25,
      587.33, 698.46, 880.0, 1174.66, 880.0, 698.46, 587.33, 698.46,
      659.25, 783.99, 987.77, 1318.51, 987.77, 783.99, 659.25, 783.99,
      523.25, 0, 783.99, 0, 1046.5, 0, 783.99, 0
    ],
    bass: [
      130.81, 0, 261.63, 0, 130.81, 0, 196.0, 0,
      146.83, 0, 293.66, 0, 146.83, 0, 220.0, 0,
      164.81, 0, 329.63, 0, 196.0, 0, 246.94, 0,
      130.81, 130.81, 196.0, 0, 261.63, 0, 196.0, 0
    ],
    chords: [],
    percussion: [
      'kick', 'hat', 'snare', 'hat', 'kick', 'hat', 'snare', 'hat',
      'kick', 'hat', 'snare', 'hat', 'kick', 'kick', 'snare', 'hat'
    ]
  },
  {
    id: 'calm_forest',
    name: 'Vườn Xanh Thiên Nhiên',
    icon: '🌿',
    desc: 'Tiếng sáo & đàn hạc Fa-Lydian du dương giữa khu rừng mát',
    stepMs: 365,
    oscType: 'triangle',
    bassType: 'sine',
    chordType: 'sine',
    leadDurFactor: 1.05,
    leadGain: 0.02,
    bassGain: 0.013,
    chordGain: 0.008,
    filterFreq: 1650,
    melody: [349.23, 440.0, 523.25, 659.25, 587.33, 523.25, 440.0, 392.0, 349.23, 493.88, 523.25, 698.46, 659.25, 523.25, 440.0, 0],
    bass: [174.61, 0, 0, 261.63, 196.0, 0, 0, 146.83, 174.61, 0, 0, 246.94, 174.61, 0, 130.81, 0],
    chords: [
      [349.23, 440.0, 523.25], [], [], [],
      [392.0, 493.88, 587.33], [], [], [],
      [349.23, 440.0, 659.25], [], [], [],
      [349.23, 440.0, 523.25], [], [], []
    ],
    percussion: ['wood', null, null, 'wood', null, 'wood', null, null]
  }
];

export const PET_VARIANT_DEFS: PetVariantDef[] = [
  { id: 'classic', label: 'Nguyên Bản', rarityLabel: 'Phổ thông', chancePercent: 50, badgeColor: '#64748B' },
  { id: 'pastel', label: 'Pastel Kẹo Ngọt', rarityLabel: 'Ít gặp', chancePercent: 20, badgeColor: '#EC4899' },
  { id: 'royal', label: 'Hoàng Gia Lam Tím', rarityLabel: 'Hiếm', chancePercent: 15, badgeColor: '#7C3AED' },
  { id: 'cosmic', label: 'Ngân Hà Huyền Bí', rarityLabel: 'Cực Hiếm', chancePercent: 10, badgeColor: '#0284C7' },
  { id: 'golden', label: 'Hoàng Kim Lấp Lánh', rarityLabel: 'Siêu Hiếm', chancePercent: 5, badgeColor: '#D97706' }
];

export const PET_ACCESSORY_CATALOG: PetAccessoryDef[] = [
  { id: 'pacc_bow', name: 'Nơ Hồng Xinh Xắn', icon: '🎀', price: 30, desc: 'Chiếc nơ ruy-băng nổi bật cài trên đầu thú cưng' },
  { id: 'pacc_bell', name: 'Chuông Vàng May Mắn', icon: '🔔', price: 35, desc: 'Vòng cổ chuông vàng leng keng khi chạy nhảy cùng bé' },
  { id: 'pacc_glasses', name: 'Kính Râm Siêu Ngầu', icon: '🕶️', price: 45, desc: 'Kính mát thời trang cực ngầu cho thú cưng dạo phố' },
  { id: 'pacc_scarf', name: 'Khăn Choàng Ấm Áp', icon: '🧣', price: 40, desc: 'Khăn len đỏ giữ ấm vào những ngày mưa hoặc trời lạnh' },
  { id: 'pacc_wizard', name: 'Mũ Phù Thủy Nhí', icon: '🧙', price: 65, desc: 'Mũ chóp sao phép thuật dành cho thú cưng thông thái' },
  { id: 'pacc_crown', name: 'Vương Miện Nhí', icon: '👑', price: 85, desc: 'Vương miện mini lấp lánh tôn vinh thú cưng cưng nhất' }
];

export function normalizeFamilySlug(rawName: string | undefined | null): string {
  const clean = String(rawName || 'B2KS')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
  return clean || 'b2ks';
}

export function formatFamilyBrand(text: string, familyName?: string | null): string {
  const brand = (familyName || 'B2KS').trim() || 'B2KS';
  return String(text || '').replace(/B2KS/g, brand);
}

export const DECORATIVE_COLOR_PALETTES: DecorativeBuildingPalette[] = [
  { id: 'sky', label: 'Xanh Dương Hiện Đại', wall: '#F8FAFC', accent: '#0EA5E9', roof: '#334155' },
  { id: 'sunset', label: 'Cam Ấm Năng Động', wall: '#FFF7ED', accent: '#F97316', roof: '#9A3412' },
  { id: 'indigo', label: 'Tím Indigo Thanh Lịch', wall: '#F1F5F9', accent: '#6366F1', roof: '#312E81' },
  { id: 'emerald', label: 'Ngọc Lục Bảo Tự Nhiên', wall: '#ECFDF5', accent: '#10B981', roof: '#065F46' },
  { id: 'amber', label: 'Vàng Mật Ong Rực Rỡ', wall: '#FEFCE8', accent: '#EAB308', roof: '#854D0E' },
  { id: 'rose', label: 'Hồng Pastel Ngọt Ngào', wall: '#FDF2F8', accent: '#EC4899', roof: '#831843' },
  { id: 'stone', label: 'Đá Cẩm Thạch Cổ Điển', wall: '#F5F5F4', accent: '#78716C', roof: '#44403C' }
];

export const DECORATIVE_BUILDING_LIBRARY: DecorativeBuildingTemplate[] = [
  {
    id: 'apt_tall',
    name: 'Chung Cư Hiện Đại',
    icon: '🏢',
    desc: 'Tòa nhà nhiều tầng có bồn nước, ban công & ánh đèn cửa sổ ấm áp',
    defaultFloors: 4,
    defaultPaletteId: 'sky'
  },
  {
    id: 'cafe',
    name: 'Quán Cà Phê Phố',
    icon: '☕',
    desc: 'Quán cafe mái hiên sọc màu kèm bàn ghế ngoài trời & biểu tượng ly tách',
    defaultFloors: 2,
    defaultPaletteId: 'sunset'
  },
  {
    id: 'studio_glass',
    name: 'Tháp Kính Studio',
    icon: '🏙️',
    desc: 'Tòa tháp mặt kính toàn phần phát sáng lung linh vào ban đêm',
    defaultFloors: 4,
    defaultPaletteId: 'indigo'
  },
  {
    id: 'bakery_shop',
    name: 'Tiệm Bánh Ngọt',
    icon: '🥐',
    desc: 'Ngôi nhà mái nhọn có ống khói ấm cúng phong cách châu Âu',
    defaultFloors: 2,
    defaultPaletteId: 'amber'
  },
  {
    id: 'market_corner',
    name: 'Tiệm Tạp Hóa Góc Phố',
    icon: '🏬',
    desc: 'Cửa hàng 2 tầng rực rỡ giúp các ngã tư thêm nhộn nhịp',
    defaultFloors: 2,
    defaultPaletteId: 'emerald'
  },
  {
    id: 'cottage',
    name: 'Nhà Vườn Ấm Cúng',
    icon: '🏘️',
    desc: 'Ngôi nhà nhỏ xinh có mái ngói dốc và hiên đón nắng dịu mắt',
    defaultFloors: 1,
    defaultPaletteId: 'rose'
  },
  {
    id: 'flower_shop',
    name: 'Nhà Kính Tiệm Hoa',
    icon: '💐',
    desc: 'Tiệm hoa ngập tràn chậu hoa rực rỡ trước hiên và mái kính xanh',
    defaultFloors: 1,
    defaultPaletteId: 'emerald'
  },
  {
    id: 'clock_tower',
    name: 'Tháp Đồng Hồ Quảng Trường',
    icon: '🕰️',
    desc: 'Tháp đồng hồ 4 mặt phát sáng biểu tượng trung tâm khu phố',
    defaultFloors: 4,
    defaultPaletteId: 'stone'
  },
  {
    id: 'gazebo',
    name: 'Chòi Nghỉ Công Viên',
    icon: '⛩️',
    desc: 'Kiến trúc chòi lục giác mái vòm thoáng đãng kèm đèn lồng treo',
    defaultFloors: 1,
    defaultPaletteId: 'sunset'
  },
  {
    id: 'playground',
    name: 'Khu Vui Chơi Cầu Tuột',
    icon: '🛝',
    desc: 'Tổ hợp cầu tuột, xích đu và thảm cỏ sắc màu cho các bạn nhỏ',
    defaultFloors: 1,
    defaultPaletteId: 'amber'
  },
  {
    id: 'lotus_pond',
    name: 'Hồ Sen & Cầu Gỗ',
    icon: '🪷',
    desc: 'Hồ nước trong xanh có lá sen, hoa hồng và cầu gỗ bắc ngang',
    defaultFloors: 1,
    defaultPaletteId: 'emerald'
  },
  {
    id: 'xmas_tree',
    name: 'Cây Thông Noel Khổng Lồ',
    icon: '🎄',
    desc: 'Cây thông Giáng Sinh cỡ lớn to bằng tòa nhà với ngôi sao vàng, đèn nháy & hộp quà',
    defaultFloors: 4,
    defaultPaletteId: 'emerald'
  },
  {
    id: 'xmas_snowman',
    name: 'Người Tuyết Khổng Lồ',
    icon: '☃️',
    desc: 'Tượng người tuyết khổng lồ đội mũ chóp, khăn quàng đỏ & đèn lồng Giáng Sinh',
    defaultFloors: 2,
    defaultPaletteId: 'sky'
  },
  {
    id: 'xmas_sleigh',
    name: 'Cỗ Xe Tuần Lộc & Quà',
    icon: '🛷',
    desc: 'Cỗ xe trượt tuyết khổng lồ chở đầy quà tặng cùng đôi tuần lộc đón Giáng Sinh',
    defaultFloors: 1,
    defaultPaletteId: 'sunset'
  },
  {
    id: 'parking_lot',
    name: 'Bãi Đỗ Xe (4 Ô)',
    icon: '🅿️',
    desc: 'Bãi đỗ xe 4 ô tự động nối đường nhựa ra phố & giữ nguyên vị trí xe khi thoát game',
    defaultFloors: 1,
    defaultPaletteId: 'sky'
  }
];

export interface TerrainHRoad {
  id: string;
  label: string;
  swTop: number;
  swBot: number;
  roadTop: number;
  roadH: number;
  xStart?: number;
  xEnd?: number;
}

export interface TerrainVRoad {
  id: string;
  label: string;
  swLeft: number;
  swRight: number;
  roadLeft: number;
  roadW: number;
  yStart?: number;
  yEnd?: number;
}

export interface TerrainRoundabout {
  cx: number;
  cy: number;
  innerSwR: number;
  roadInnerR: number;
  roadOuterR: number;
  outerSwR: number;
}

export interface TerrainBridgeRect {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  orientation: 'h' | 'v';
  style: 'wood' | 'stone_arch';
}

export interface TerrainCarLaneSpec {
  axis: 'h' | 'v' | 'orbit';
  x: number;
  y: number;
  speed: number;
  color: string;
  dir: number;
  kind: 'car' | 'moto' | 'bus' | 'truck' | 'bike';
  minBound?: number;
  maxBound?: number;
  cx?: number;
  cy?: number;
  radius?: number;
  angle?: number;
  angularSpeed?: number;
}

export interface TerrainPedestrianRouteSpec {
  axis: 'h' | 'v';
  x: number;
  y: number;
  min: number;
  max: number;
  speed: number;
  dir: 1 | -1;
}

export interface TerrainLayoutConfig {
  id: MapTerrainTheme;
  roadSurface: 'asphalt' | 'country' | 'waterfront' | 'cobble';
  hRoads: TerrainHRoad[];
  vRoads: TerrainVRoad[];
  roundabout?: TerrainRoundabout;
  lake?: {
    cx: number;
    cy: number;
    lakeRx: number;
    lakeRy: number;
    islandRx: number;
    islandRy: number;
  };
  midRiver?: {
    baseY: number;
    amp: number;
    freq: number;
    waterHalfW: number;
    bankHalfW: number;
  };
  bridges: TerrainBridgeRect[];
  hillMounds?: Array<{ x: number; y: number; rx: number; ry: number; h: number }>;
  defaultLocations: Record<string, { x: number; y: number; rotY?: number; shape?: BuildingShape }>;
  defaultLandmarks: Record<'leaderboard' | 'billboard_1' | 'billboard_2', { x: number; y: number; rotY?: number }>;
  defaultDecor: DecorativeBuildingItem[];
  carLanes: TerrainCarLaneSpec[];
  pedestrianRoutes: TerrainPedestrianRouteSpec[];
}

export const MAP_FENCE_Y = 225;

// Shared Outer Perimeter Ring Roads (Right-hand traffic ready)
const OUTER_RING_H_ROADS: TerrainHRoad[] = [
  { id: 'h_ring_n', label: 'Vành Đai Bắc', swTop: 255, swBot: 395, roadTop: 283, roadH: 84, xStart: 45, xEnd: 3855 },
  { id: 'h_ring_s', label: 'Vành Đai Nam', swTop: 2495, swBot: 2635, roadTop: 2523, roadH: 84, xStart: 45, xEnd: 3855 }
];

const OUTER_RING_V_ROADS: TerrainVRoad[] = [
  { id: 'v_ring_w', label: 'Vành Đai Tây', swLeft: 45, swRight: 185, roadLeft: 73, roadW: 84, yStart: 255, yEnd: 2635 },
  { id: 'v_ring_e', label: 'Vành Đai Đông', swLeft: 3715, swRight: 3855, roadLeft: 3743, roadW: 84, yStart: 255, yEnd: 2635 }
];

const OUTER_RING_CARS: TerrainCarLaneSpec[] = [
  // h_ring_n center=325: dir=1 Eastbound on SOUTH (345), dir=-1 Westbound on NORTH (305)
  { axis: 'h', x: 520, y: 345, speed: 2.5, color: '#F43F5E', dir: 1, kind: 'car', minBound: 95, maxBound: 3805 },
  { axis: 'h', x: 2950, y: 305, speed: -2.9, color: '#0EA5E9', dir: -1, kind: 'moto', minBound: 95, maxBound: 3805 },
  // h_ring_s center=2565: dir=1 Eastbound on SOUTH (2585), dir=-1 Westbound on NORTH (2545)
  { axis: 'h', x: 1120, y: 2585, speed: 2.4, color: '#22C55E', dir: 1, kind: 'bus', minBound: 95, maxBound: 3805 },
  { axis: 'h', x: 3250, y: 2545, speed: -2.6, color: '#A855F7', dir: -1, kind: 'car', minBound: 95, maxBound: 3805 },
  // v_ring_w center=115: dir=1 Southbound on WEST (95), dir=-1 Northbound on EAST (135)
  { axis: 'v', x: 95, y: 680, speed: 2.3, color: '#F59E0B', dir: 1, kind: 'truck', minBound: 300, maxBound: 2585 },
  // v_ring_e center=3785: dir=1 Southbound on WEST (3765), dir=-1 Northbound on EAST (3805)
  { axis: 'v', x: 3805, y: 1960, speed: -2.7, color: '#EC4899', dir: -1, kind: 'car', minBound: 300, maxBound: 2585 }
];

const OUTER_RING_PEDESTRIANS: TerrainPedestrianRouteSpec[] = [
  { axis: 'h', x: 640, y: 270, min: 90, max: 3800, speed: 34, dir: 1 },
  { axis: 'h', x: 2640, y: 2620, min: 90, max: 3800, speed: 32, dir: -1 },
  { axis: 'v', x: 60, y: 920, min: 290, max: 2590, speed: 31, dir: 1 },
  { axis: 'v', x: 3840, y: 1680, min: 290, max: 2590, speed: 33, dir: -1 }
];

export const MAP_H_ROADS: TerrainHRoad[] = [
  ...OUTER_RING_H_ROADS,
  { id: 'h_north', label: 'Đại lộ Bắc', swTop: 685, swBot: 895, roadTop: 730, roadH: 120, xStart: 45, xEnd: 3855 },
  { id: 'h_mid', label: 'Đại lộ Giữa', swTop: 1255, swBot: 1465, roadTop: 1300, roadH: 120, xStart: 45, xEnd: 3855 },
  { id: 'h_south', label: 'Đại lộ Nam', swTop: 1875, swBot: 2085, roadTop: 1920, roadH: 120, xStart: 45, xEnd: 3855 }
];

export const MAP_V_ROADS: TerrainVRoad[] = [
  ...OUTER_RING_V_ROADS,
  { id: 'v_center', label: 'Trục Trung Tâm', swLeft: 1345, swRight: 1555, roadLeft: 1390, roadW: 120, yStart: 255, yEnd: 2635 },
  { id: 'v_east', label: 'Trục Đông', swLeft: 2745, swRight: 2955, roadLeft: 2790, roadW: 120, yStart: 255, yEnd: 2635 }
];

export const MAP_STATIC_LANDMARKS = [
  { id: 'leaderboard', name: 'Bảng Vàng Thi Đua', icon: '🏆', x: 740, y: 970, widthPx: 148, depthPx: 68 },
  { id: 'billboard_1', name: 'Bảng LED Trái', icon: '📺', x: 640, y: 455, widthPx: 290, depthPx: 64 },
  { id: 'billboard_2', name: 'Bảng LED Phải', icon: '📺', x: 2150, y: 455, widthPx: 290, depthPx: 64 }
] as const;

export const DEFAULT_DECORATIVE_BUILDINGS: DecorativeBuildingItem[] = [
  { id: 'dec_e1', name: 'Chung Cư Đông 1', icon: '🏢', variant: 'apt_tall', paletteId: 'sky', x: 3160, y: 580, rotY: 0, floors: 4 },
  { id: 'dec_e3', name: 'Tháp Kính Studio', icon: '🏙️', variant: 'studio_glass', paletteId: 'indigo', x: 3160, y: 1005, rotY: Math.PI, floors: 5 },
  { id: 'dec_e4', name: 'Tiệm Bánh Ngọt', icon: '🥐', variant: 'bakery_shop', paletteId: 'amber', x: 3490, y: 1005, rotY: Math.PI, floors: 2 },
  { id: 'dec_e5', name: 'Nhà Kính Tiệm Hoa', icon: '💐', variant: 'flower_shop', paletteId: 'emerald', x: 3160, y: 1175, rotY: 0, floors: 1 },
  { id: 'dec_e6', name: 'Chung Cư Đông 2', icon: '🏢', variant: 'apt_tall', paletteId: 'rose', x: 3490, y: 1175, rotY: 0, floors: 4 },
  { id: 'dec_e7', name: 'Chòi Nghỉ Công Viên', icon: '⛩️', variant: 'gazebo', paletteId: 'sunset', x: 3160, y: 1580, rotY: Math.PI, floors: 1 },
  { id: 'dec_e8', name: 'Tháp Đồng Hồ', icon: '🕰️', variant: 'clock_tower', paletteId: 'stone', x: 3490, y: 1580, rotY: Math.PI, floors: 4 },
  { id: 'dec_e9', name: 'Hồ Sen Cảnh Quan', icon: '🪷', variant: 'lotus_pond', paletteId: 'emerald', x: 3160, y: 1775, rotY: 0, floors: 1 },
  { id: 'dec_e10', name: 'Khu Cầu Tuột', icon: '🛝', variant: 'playground', paletteId: 'amber', x: 3490, y: 1775, rotY: 0, floors: 1 },
  { id: 'dec_s1', name: 'Nhà Vườn Nam 1', icon: '🏘️', variant: 'cottage', paletteId: 'rose', x: 340, y: 2220, rotY: Math.PI, floors: 1 },
  { id: 'dec_s2', name: 'Tiệm Tạp Hóa', icon: '🏬', variant: 'market_corner', paletteId: 'emerald', x: 640, y: 2220, rotY: Math.PI, floors: 2 },
  { id: 'dec_s3', name: 'Chung Cư Nam', icon: '🏢', variant: 'apt_tall', paletteId: 'sky', x: 940, y: 2220, rotY: Math.PI, floors: 5 },
  { id: 'dec_s4', name: 'Quán Cà Phê Nam', icon: '☕', variant: 'cafe', paletteId: 'sunset', x: 1200, y: 2220, rotY: Math.PI, floors: 2 },
  { id: 'dec_s5', name: 'Tháp Kính Nam', icon: '🏙️', variant: 'studio_glass', paletteId: 'indigo', x: 1740, y: 2220, rotY: Math.PI, floors: 4 },
  { id: 'dec_s6', name: 'Tiệm Bánh Nam', icon: '🥐', variant: 'bakery_shop', paletteId: 'amber', x: 3160, y: 2220, rotY: Math.PI, floors: 2 },
  { id: 'dec_s7', name: 'Nhà Kính Hoa Nam', icon: '💐', variant: 'flower_shop', paletteId: 'rose', x: 3490, y: 2220, rotY: Math.PI, floors: 1 }
];

// Strictly RIGHT-HAND TRAFFIC:
// H-road dir=1 (East +X) -> y > roadCenter (South side)
// H-road dir=-1 (West -X) -> y < roadCenter (North side)
// V-road dir=1 (South +Y) -> x < roadCenter (West side)
// V-road dir=-1 (North -Y) -> x > roadCenter (East side)
const CLASSIC_CAR_LANES: TerrainCarLaneSpec[] = [
  ...OUTER_RING_CARS,
  // h_north center=790
  { axis: 'h', x: 240, y: 818, speed: 2.1, color: '#E74C3C', dir: 1, kind: 'car', minBound: 115, maxBound: 3785 },
  { axis: 'h', x: 1080, y: 822, speed: 3.1, color: '#0EA5E9', dir: 1, kind: 'moto', minBound: 115, maxBound: 3785 },
  { axis: 'h', x: 1960, y: 760, speed: -2.2, color: '#3498DB', dir: -1, kind: 'bus', minBound: 115, maxBound: 3785 },
  { axis: 'h', x: 3040, y: 764, speed: -1.6, color: '#10B981', dir: -1, kind: 'bike', minBound: 115, maxBound: 3785 },
  // h_mid center=1360
  { axis: 'h', x: 480, y: 1388, speed: 2.0, color: '#F39C12', dir: 1, kind: 'truck', minBound: 115, maxBound: 3785 },
  { axis: 'h', x: 1620, y: 1392, speed: 3.2, color: '#EC4899', dir: 1, kind: 'moto', minBound: 115, maxBound: 3785 },
  { axis: 'h', x: 2650, y: 1332, speed: -2.5, color: '#9B59B6', dir: -1, kind: 'car', minBound: 115, maxBound: 3785 },
  { axis: 'h', x: 900, y: 1334, speed: -1.7, color: '#F97316', dir: -1, kind: 'bike', minBound: 115, maxBound: 3785 },
  // h_south center=1980
  { axis: 'h', x: 640, y: 2010, speed: 2.3, color: '#2563EB', dir: 1, kind: 'car', minBound: 115, maxBound: 3785 },
  { axis: 'h', x: 2620, y: 1952, speed: -2.0, color: '#F59E0B', dir: -1, kind: 'bus', minBound: 115, maxBound: 3785 },
  // v_center center=1450
  { axis: 'v', x: 1420, y: 460, speed: 1.9, color: '#16A085', dir: 1, kind: 'car', minBound: 315, maxBound: 2565 },
  { axis: 'v', x: 1424, y: 1080, speed: 2.8, color: '#DC2626', dir: 1, kind: 'moto', minBound: 315, maxBound: 2565 },
  { axis: 'v', x: 1480, y: 1820, speed: -2.1, color: '#E67E22', dir: -1, kind: 'bus', minBound: 315, maxBound: 2565 },
  // v_east center=2850
  { axis: 'v', x: 2820, y: 780, speed: 2.2, color: '#38BDF8', dir: 1, kind: 'car', minBound: 315, maxBound: 2565 },
  { axis: 'v', x: 2880, y: 1740, speed: -1.9, color: '#10B981', dir: -1, kind: 'truck', minBound: 315, maxBound: 2565 }
];

const CLASSIC_PEDESTRIANS: TerrainPedestrianRouteSpec[] = [
  ...OUTER_RING_PEDESTRIANS,
  { axis: 'h', x: 260, y: 706, min: 140, max: 3760, speed: 36, dir: 1 },
  { axis: 'h', x: 1780, y: 874, min: 140, max: 3760, speed: 32, dir: -1 },
  { axis: 'h', x: 480, y: 1276, min: 140, max: 3760, speed: 34, dir: 1 },
  { axis: 'h', x: 2150, y: 1444, min: 140, max: 3760, speed: 35, dir: -1 },
  { axis: 'h', x: 740, y: 1896, min: 140, max: 3760, speed: 37, dir: 1 },
  { axis: 'h', x: 2650, y: 2064, min: 140, max: 3760, speed: 33, dir: -1 },
  { axis: 'v', x: 1366, y: 540, min: 290, max: 2590, speed: 32, dir: 1 },
  { axis: 'v', x: 1534, y: 1720, min: 290, max: 2590, speed: 35, dir: -1 },
  { axis: 'v', x: 2766, y: 680, min: 290, max: 2590, speed: 33, dir: 1 },
  { axis: 'v', x: 2934, y: 2140, min: 290, max: 2590, speed: 36, dir: -1 }
];

export const TERRAIN_LAYOUT_CONFIGS: Record<MapTerrainTheme, TerrainLayoutConfig> = {
  classic: {
    id: 'classic',
    roadSurface: 'asphalt',
    hRoads: MAP_H_ROADS,
    vRoads: MAP_V_ROADS,
    bridges: [],
    defaultLocations: {
      ...Object.fromEntries(
        NEIGHBORHOOD_LOCATIONS.map((l) => [l.id, { x: l.x, y: l.y, rotY: 0, shape: 'classic' }])
      ),
      mini_garage: { x: 2140, y: 2240, rotY: Math.PI, shape: 'modern' },
      parking_lot: { x: 2510, y: 2240, rotY: Math.PI, shape: 'modern' },
      coffee_shop: { x: 3490, y: 645, rotY: 0, shape: 'classic' }
    },
    defaultLandmarks: {
      leaderboard: { x: 740, y: 970, rotY: 0 },
      billboard_1: { x: 640, y: 455, rotY: 0 },
      billboard_2: { x: 2150, y: 455, rotY: 0 }
    },
    defaultDecor: DEFAULT_DECORATIVE_BUILDINGS.map((d) => ({ ...d })),
    carLanes: CLASSIC_CAR_LANES,
    pedestrianRoutes: CLASSIC_PEDESTRIANS
  },

  low_hills: {
    id: 'low_hills',
    roadSurface: 'country',
    hRoads: [
      ...OUTER_RING_H_ROADS,
      { id: 'h_ridge_n', label: 'Đường Vành Đai Đồi Bắc', swTop: 710, swBot: 900, roadTop: 745, roadH: 120, xStart: 620, xEnd: 3280 },
      { id: 'h_valley_s', label: 'Đường Thung Lũng Nam', swTop: 1940, swBot: 2130, roadTop: 1975, roadH: 120, xStart: 620, xEnd: 3280 },
      { id: 'h_link_w', label: 'Nhánh Nối Đồi Tây', swTop: 1345, swBot: 1495, roadTop: 1375, roadH: 90, xStart: 45, xEnd: 810 },
      { id: 'h_link_e', label: 'Nhánh Nối Đồi Đông', swTop: 1345, swBot: 1495, roadTop: 1375, roadH: 90, xStart: 3090, xEnd: 3855 }
    ],
    vRoads: [
      ...OUTER_RING_V_ROADS,
      { id: 'v_ridge_w', label: 'Dốc Đồi Tây', swLeft: 620, swRight: 810, roadLeft: 655, roadW: 120, yStart: 710, yEnd: 2130 },
      { id: 'v_ridge_e', label: 'Dốc Đồi Đông', swLeft: 3090, swRight: 3280, roadLeft: 3125, roadW: 120, yStart: 710, yEnd: 2130 },
      { id: 'v_link_n', label: 'Nhánh Nối Đồi Bắc', swLeft: 1875, swRight: 2025, roadLeft: 1905, roadW: 90, yStart: 255, yEnd: 900 },
      { id: 'v_link_s', label: 'Nhánh Nối Thung Lũng Nam', swLeft: 1875, swRight: 2025, roadLeft: 1905, roadW: 90, yStart: 1940, yEnd: 2635 }
    ],
    bridges: [],
    hillMounds: [
      { x: 390, y: 550, rx: 140, ry: 95, h: 3.0 },
      { x: 390, y: 2300, rx: 140, ry: 95, h: 3.2 },
      { x: 3500, y: 550, rx: 140, ry: 95, h: 2.8 },
      { x: 3500, y: 2300, rx: 140, ry: 95, h: 3.1 },
      { x: 1950, y: 1420, rx: 480, ry: 280, h: 1.6 },
      { x: 1120, y: 1280, rx: 220, ry: 150, h: 1.8 },
      { x: 2760, y: 1280, rx: 220, ry: 150, h: 1.8 }
    ],
    defaultLocations: {
      house: { x: 760, y: 660, rotY: 0, shape: 'classic' },
      english_center: { x: 1120, y: 655, rotY: 0, shape: 'classic' },
      lab: { x: 2240, y: 655, rotY: 0, shape: 'modern' },
      supermarket: { x: 2560, y: 655, rotY: 0, shape: 'classic' },
      church: { x: 2900, y: 655, rotY: 0, shape: 'classic' },
      cross_world: { x: 3440, y: 655, rotY: 0, shape: 'castle' },
      eng_park: { x: 960, y: 1100, rotY: 0, shape: 'pavilion' },
      pet_shop: { x: 1340, y: 1090, rotY: Math.PI, shape: 'classic' },
      fountain_plaza: { x: 1950, y: 1150, rotY: 0, shape: 'pavilion' },
      reading_corner: { x: 2520, y: 1090, rotY: 0, shape: 'pavilion' },
      fashion: { x: 2860, y: 1090, rotY: Math.PI, shape: 'modern' },
      soccer: { x: 1140, y: 1460, rotY: 0, shape: 'classic' },
      magic_portal: { x: 1950, y: 1490, rotY: 0, shape: 'pavilion' },
      zoo: { x: 2600, y: 1490, rotY: 0, shape: 'pavilion' },
      arcade: { x: 1060, y: 1860, rotY: 0, shape: 'modern' },
      salon: { x: 1480, y: 1860, rotY: 0, shape: 'classic' },
      flea_market: { x: 1920, y: 1860, rotY: 0, shape: 'pavilion' },
      mini_garage: { x: 2360, y: 1860, rotY: 0, shape: 'modern' },
      parking_lot: { x: 2780, y: 1810, rotY: 0, shape: 'modern' },
      coffee_shop: { x: 390, y: 1205, rotY: Math.PI / 2, shape: 'classic' }
    },
    defaultLandmarks: {
      billboard_1: { x: 1500, y: 520, rotY: 0 },
      billboard_2: { x: 2900, y: 455, rotY: 0 },
      leaderboard: { x: 1520, y: 1420, rotY: 0 }
    },
    defaultDecor: [
      { id: 'dec_lh1', name: 'Nhà Vườn Đồi Tây', icon: '🏘️', variant: 'cottage', paletteId: 'amber', x: 390, y: 840, rotY: Math.PI / 2, floors: 1 },
      { id: 'dec_lh3', name: 'Tiệm Bánh Cao Nguyên', icon: '🥐', variant: 'bakery_shop', paletteId: 'rose', x: 390, y: 1720, rotY: Math.PI / 2, floors: 2 },
      { id: 'dec_lh4', name: 'Tháp Đồng Hồ Đông', icon: '🕰️', variant: 'clock_tower', paletteId: 'stone', x: 3500, y: 920, rotY: -Math.PI / 2, floors: 4 },
      { id: 'dec_lh5', name: 'Nhà Kính Hoa Rừng', icon: '💐', variant: 'flower_shop', paletteId: 'emerald', x: 3500, y: 1180, rotY: -Math.PI / 2, floors: 1 },
      { id: 'dec_lh6', name: 'Chòi Ngắm Cảnh', icon: '⛩️', variant: 'gazebo', paletteId: 'sunset', x: 3500, y: 1720, rotY: 0, floors: 1 },
      { id: 'dec_lh7', name: 'Tạp Hóa Thung Lũng', icon: '🏬', variant: 'market_corner', paletteId: 'emerald', x: 880, y: 2310, rotY: Math.PI, floors: 2 },
      { id: 'dec_lh8', name: 'Hồ Sen Thung Lũng', icon: '🪷', variant: 'lotus_pond', paletteId: 'emerald', x: 1340, y: 2310, rotY: 0, floors: 1 },
      { id: 'dec_lh9', name: 'Khu Cầu Tuột Đồi', icon: '🛝', variant: 'playground', paletteId: 'amber', x: 2360, y: 2310, rotY: 0, floors: 1 },
      { id: 'dec_lh10', name: 'Chung Cư Cao Nguyên', icon: '🏢', variant: 'apt_tall', paletteId: 'sky', x: 2740, y: 2310, rotY: Math.PI, floors: 4 },
      { id: 'dec_lh11', name: 'Nhà Vườn Đông Nam', icon: '🏘️', variant: 'cottage', paletteId: 'rose', x: 3120, y: 2310, rotY: Math.PI, floors: 1 }
    ],
    carLanes: [
      ...OUTER_RING_CARS,
      // h_ridge_n center=805: dir=1 SOUTH (832), dir=-1 NORTH (778)
      { axis: 'h', x: 960, y: 832, speed: 2.0, color: '#EAB308', dir: 1, kind: 'car', minBound: 715, maxBound: 3185 },
      { axis: 'h', x: 2480, y: 778, speed: -2.2, color: '#10B981', dir: -1, kind: 'bus', minBound: 715, maxBound: 3185 },
      // h_valley_s center=2035: dir=1 SOUTH (2062), dir=-1 NORTH (2008)
      { axis: 'h', x: 1140, y: 2062, speed: 2.4, color: '#EF4444', dir: 1, kind: 'truck', minBound: 715, maxBound: 3185 },
      { axis: 'h', x: 2560, y: 2008, speed: -2.8, color: '#38BDF8', dir: -1, kind: 'moto', minBound: 715, maxBound: 3185 },
      // v_ridge_w center=715: dir=1 WEST (688), dir=-1 EAST (742)
      { axis: 'v', x: 688, y: 1080, speed: 2.0, color: '#F97316', dir: 1, kind: 'car', minBound: 805, maxBound: 2035 },
      { axis: 'v', x: 742, y: 1680, speed: -1.7, color: '#22C55E', dir: -1, kind: 'bike', minBound: 805, maxBound: 2035 },
      // v_ridge_e center=3185: dir=1 WEST (3158), dir=-1 EAST (3212)
      { axis: 'v', x: 3158, y: 1120, speed: 2.1, color: '#6366F1', dir: 1, kind: 'car', minBound: 805, maxBound: 2035 },
      { axis: 'v', x: 3212, y: 1740, speed: -2.5, color: '#EC4899', dir: -1, kind: 'moto', minBound: 805, maxBound: 2035 },
      // connectors right-hand
      { axis: 'h', x: 340, y: 1440, speed: 2.1, color: '#0EA5E9', dir: 1, kind: 'car', minBound: 115, maxBound: 715 },
      { axis: 'h', x: 3520, y: 1400, speed: -2.1, color: '#F59E0B', dir: -1, kind: 'car', minBound: 3185, maxBound: 3785 }
    ],
    pedestrianRoutes: [
      ...OUTER_RING_PEDESTRIANS,
      { axis: 'h', x: 960, y: 728, min: 660, max: 3240, speed: 34, dir: 1 },
      { axis: 'h', x: 2450, y: 884, min: 790, max: 3110, speed: 32, dir: -1 },
      { axis: 'h', x: 1080, y: 1956, min: 790, max: 3110, speed: 35, dir: 1 },
      { axis: 'h', x: 2560, y: 2112, min: 660, max: 3240, speed: 31, dir: -1 },
      { axis: 'v', x: 636, y: 1020, min: 760, max: 2090, speed: 33, dir: 1 },
      { axis: 'v', x: 794, y: 1620, min: 880, max: 1960, speed: 30, dir: -1 },
      { axis: 'v', x: 3106, y: 1200, min: 880, max: 1960, speed: 34, dir: 1 },
      { axis: 'v', x: 3264, y: 1680, min: 760, max: 2090, speed: 32, dir: -1 }
    ]
  },

  lake_park: {
    id: 'lake_park',
    roadSurface: 'waterfront',
    hRoads: [
      ...OUTER_RING_H_ROADS,
      { id: 'h_lake_n', label: 'Đại lộ Hồ Bắc', swTop: 720, swBot: 910, roadTop: 758, roadH: 115, xStart: 640, xEnd: 3260 },
      { id: 'h_lake_s', label: 'Đại lộ Hồ Nam', swTop: 1970, swBot: 2160, roadTop: 2008, roadH: 115, xStart: 640, xEnd: 3260 },
      { id: 'h_lake_link_w', label: 'Đường Nối Hồ Tây', swTop: 1365, swBot: 1515, roadTop: 1395, roadH: 90, xStart: 45, xEnd: 830 },
      { id: 'h_lake_link_e', label: 'Đường Nối Hồ Đông', swTop: 1365, swBot: 1515, roadTop: 1395, roadH: 90, xStart: 3070, xEnd: 3855 }
    ],
    vRoads: [
      ...OUTER_RING_V_ROADS,
      { id: 'v_lake_w', label: 'Đường Ven Hồ Tây', swLeft: 640, swRight: 830, roadLeft: 678, roadW: 115, yStart: 720, yEnd: 2160 },
      { id: 'v_lake_e', label: 'Đường Ven Hồ Đông', swLeft: 3070, swRight: 3260, roadLeft: 3108, roadW: 115, yStart: 720, yEnd: 2160 },
      { id: 'v_lake_link_n', label: 'Đường Nối Hồ Bắc', swLeft: 1875, swRight: 2025, roadLeft: 1905, roadW: 90, yStart: 255, yEnd: 910 },
      { id: 'v_lake_link_s', label: 'Đường Nối Hồ Nam', swLeft: 1875, swRight: 2025, roadLeft: 1905, roadW: 90, yStart: 1970, yEnd: 2635 }
    ],
    lake: {
      cx: 1950,
      cy: 1440,
      lakeRx: 780,
      lakeRy: 460,
      islandRx: 400,
      islandRy: 235
    },
    bridges: [
      { id: 'br_lake_n', x1: 1880, y1: 965, x2: 2020, y2: 1235, orientation: 'v', style: 'wood' },
      { id: 'br_lake_s', x1: 1880, y1: 1645, x2: 2020, y2: 1915, orientation: 'v', style: 'wood' },
      { id: 'br_lake_w', x1: 1150, y1: 1370, x2: 1585, y2: 1510, orientation: 'h', style: 'wood' },
      { id: 'br_lake_e', x1: 2315, y1: 1370, x2: 2750, y2: 1510, orientation: 'h', style: 'wood' }
    ],
    defaultLocations: {
      fountain_plaza: { x: 1790, y: 1440, rotY: 0, shape: 'pavilion' },
      magic_portal: { x: 2130, y: 1440, rotY: 0, shape: 'pavilion' },
      house: { x: 860, y: 660, rotY: 0, shape: 'classic' },
      supermarket: { x: 1220, y: 655, rotY: 0, shape: 'classic' },
      pet_shop: { x: 2260, y: 655, rotY: 0, shape: 'pavilion' },
      cross_world: { x: 2620, y: 655, rotY: 0, shape: 'castle' },
      church: { x: 3000, y: 655, rotY: 0, shape: 'classic' },
      eng_park: { x: 400, y: 610, rotY: 0, shape: 'pavilion' },
      english_center: { x: 380, y: 940, rotY: Math.PI / 2, shape: 'classic' },
      fashion: { x: 380, y: 1220, rotY: Math.PI / 2, shape: 'modern' },
      salon: { x: 380, y: 1760, rotY: Math.PI / 2, shape: 'classic' },
      arcade: { x: 380, y: 2060, rotY: Math.PI / 2, shape: 'modern' },
      lab: { x: 3480, y: 820, rotY: -Math.PI / 2, shape: 'modern' },
      flea_market: { x: 3480, y: 1160, rotY: -Math.PI / 2, shape: 'pavilion' },
      reading_corner: { x: 3480, y: 1720, rotY: -Math.PI / 2, shape: 'pavilion' },
      zoo: { x: 1020, y: 2340, rotY: Math.PI, shape: 'pavilion' },
      soccer: { x: 2360, y: 2330, rotY: 0, shape: 'classic' },
      mini_garage: { x: 640, y: 2340, rotY: Math.PI, shape: 'modern' },
      parking_lot: { x: 1520, y: 2290, rotY: Math.PI, shape: 'modern' },
      coffee_shop: { x: 960, y: 1205, rotY: Math.PI / 2, shape: 'classic' }
    },
    defaultLandmarks: {
      billboard_1: { x: 1560, y: 520, rotY: 0 },
      billboard_2: { x: 3480, y: 520, rotY: 0 },
      leaderboard: { x: 1380, y: 2290, rotY: Math.PI }
    },
    defaultDecor: [
      { id: 'dec_lk2', name: 'Chòi Ngắm Hồ Tây', icon: '⛩️', variant: 'gazebo', paletteId: 'amber', x: 960, y: 1740, rotY: Math.PI / 2, floors: 1 },
      { id: 'dec_lk3', name: 'Nhà Kính Ven Hồ Đông', icon: '💐', variant: 'flower_shop', paletteId: 'emerald', x: 2940, y: 1140, rotY: -Math.PI / 2, floors: 1 },
      { id: 'dec_lk4', name: 'Tiệm Bánh Bến Thuyền', icon: '🥐', variant: 'bakery_shop', paletteId: 'rose', x: 2940, y: 1740, rotY: -Math.PI / 2, floors: 2 },
      { id: 'dec_lk5', name: 'Tháp Đồng Hồ Bờ Đông', icon: '🕰️', variant: 'clock_tower', paletteId: 'stone', x: 3480, y: 2040, rotY: -Math.PI / 2, floors: 4 },
      { id: 'dec_lk6', name: 'Chung Cư Hướng Hồ', icon: '🏢', variant: 'apt_tall', paletteId: 'sky', x: 2780, y: 2330, rotY: Math.PI, floors: 4 },
      { id: 'dec_lk7', name: 'Khu Cầu Tuột Công Viên', icon: '🛝', variant: 'playground', paletteId: 'amber', x: 3080, y: 2330, rotY: Math.PI, floors: 1 },
      { id: 'dec_lk8', name: 'Nhà Vườn Nam Hồ', icon: '🏘️', variant: 'cottage', paletteId: 'emerald', x: 3380, y: 2330, rotY: Math.PI, floors: 1 }
    ],
    carLanes: [
      ...OUTER_RING_CARS,
      // h_lake_n center=815.5: dir=1 SOUTH (842), dir=-1 NORTH (789)
      { axis: 'h', x: 1080, y: 842, speed: 2.1, color: '#0EA5E9', dir: 1, kind: 'car', minBound: 735, maxBound: 3165 },
      { axis: 'h', x: 2560, y: 789, speed: -2.4, color: '#F59E0B', dir: -1, kind: 'bus', minBound: 735, maxBound: 3165 },
      // h_lake_s center=2065.5: dir=1 SOUTH (2092), dir=-1 NORTH (2039)
      { axis: 'h', x: 1200, y: 2092, speed: 2.3, color: '#EC4899', dir: 1, kind: 'moto', minBound: 735, maxBound: 3165 },
      { axis: 'h', x: 2480, y: 2039, speed: -1.8, color: '#10B981', dir: -1, kind: 'bike', minBound: 735, maxBound: 3165 },
      // v_lake_w center=735.5: dir=1 WEST (709), dir=-1 EAST (762)
      { axis: 'v', x: 709, y: 1080, speed: 2.0, color: '#EF4444', dir: 1, kind: 'car', minBound: 815, maxBound: 2065 },
      { axis: 'v', x: 762, y: 1740, speed: -2.2, color: '#3B82F6', dir: -1, kind: 'truck', minBound: 815, maxBound: 2065 },
      // v_lake_e center=3165.5: dir=1 WEST (3139), dir=-1 EAST (3192)
      { axis: 'v', x: 3139, y: 1120, speed: 2.5, color: '#8B5CF6', dir: 1, kind: 'moto', minBound: 815, maxBound: 2065 },
      { axis: 'v', x: 3192, y: 1760, speed: -2.0, color: '#14B8A6', dir: -1, kind: 'car', minBound: 815, maxBound: 2065 },
      // cross connectors right-hand
      { axis: 'h', x: 380, y: 1460, speed: 2.0, color: '#F97316', dir: 1, kind: 'car', minBound: 115, maxBound: 735 },
      { axis: 'h', x: 3460, y: 1420, speed: -2.1, color: '#0EA5E9', dir: -1, kind: 'car', minBound: 3165, maxBound: 3785 }
    ],
    pedestrianRoutes: [
      ...OUTER_RING_PEDESTRIANS,
      { axis: 'h', x: 1020, y: 740, min: 680, max: 3220, speed: 33, dir: 1 },
      { axis: 'h', x: 2260, y: 890, min: 820, max: 3080, speed: 30, dir: -1 },
      { axis: 'h', x: 1140, y: 1988, min: 820, max: 3080, speed: 34, dir: 1 },
      { axis: 'h', x: 2560, y: 2140, min: 680, max: 3220, speed: 31, dir: -1 },
      { axis: 'v', x: 658, y: 1180, min: 760, max: 2120, speed: 32, dir: 1 },
      { axis: 'v', x: 3242, y: 1480, min: 760, max: 2120, speed: 32, dir: -1 }
    ]
  },

  riverside: {
    id: 'riverside',
    roadSurface: 'waterfront',
    hRoads: [
      ...OUTER_RING_H_ROADS,
      { id: 'h_bank_n', label: 'Đại lộ Bờ Bắc', swTop: 690, swBot: 840, roadTop: 725, roadH: 80, xStart: 45, xEnd: 3855 },
      { id: 'h_bank_s', label: 'Đại lộ Bờ Nam', swTop: 1940, swBot: 2090, roadTop: 1975, roadH: 80, xStart: 45, xEnd: 3855 }
    ],
    vRoads: [
      ...OUTER_RING_V_ROADS,
      { id: 'v_bridge_w', label: 'Cầu Dây Văng Tây', swLeft: 1020, swRight: 1235, roadLeft: 1065, roadW: 125, yStart: 255, yEnd: 2635 },
      { id: 'v_bridge_e', label: 'Cầu Dây Văng Đông', swLeft: 2665, swRight: 2880, roadLeft: 2710, roadW: 125, yStart: 255, yEnd: 2635 }
    ],
    midRiver: {
      baseY: 1400,
      amp: 42,
      freq: 0.0020,
      waterHalfW: 82,
      bankHalfW: 105
    },
    bridges: [
      { id: 'br_riv_ring_w', x1: 45, y1: 1240, x2: 185, y2: 1580, orientation: 'v', style: 'stone_arch' },
      { id: 'br_riv_w', x1: 1020, y1: 1260, x2: 1235, y2: 1605, orientation: 'v', style: 'stone_arch' },
      { id: 'br_riv_e', x1: 2665, y1: 1200, x2: 2880, y2: 1545, orientation: 'v', style: 'stone_arch' },
      { id: 'br_riv_ring_e', x1: 3715, y1: 1265, x2: 3855, y2: 1615, orientation: 'v', style: 'stone_arch' }
    ],
    defaultLocations: {
      eng_park: { x: 350, y: 1040, rotY: 0, shape: 'pavilion' },
      house: { x: 760, y: 1060, rotY: 0, shape: 'classic' },
      english_center: { x: 1440, y: 1045, rotY: 0, shape: 'classic' },
      lab: { x: 1780, y: 1045, rotY: 0, shape: 'modern' },
      reading_corner: { x: 2120, y: 985, rotY: 0, shape: 'pavilion' },
      church: { x: 3140, y: 1055, rotY: 0, shape: 'classic' },
      fountain_plaza: { x: 420, y: 1755, rotY: 0, shape: 'pavilion' },
      magic_portal: { x: 1440, y: 1755, rotY: 0, shape: 'pavilion' },
      soccer: { x: 1900, y: 1765, rotY: 0, shape: 'classic' },
      zoo: { x: 3140, y: 1780, rotY: 0, shape: 'pavilion' },
      arcade: { x: 380, y: 2310, rotY: 0, shape: 'modern' },
      fashion: { x: 740, y: 2310, rotY: 0, shape: 'classic' },
      supermarket: { x: 1440, y: 2310, rotY: 0, shape: 'classic' },
      flea_market: { x: 1800, y: 2310, rotY: 0, shape: 'pavilion' },
      cross_world: { x: 2160, y: 2310, rotY: 0, shape: 'castle' },
      pet_shop: { x: 3040, y: 2300, rotY: 0, shape: 'classic' },
      salon: { x: 3340, y: 2300, rotY: 0, shape: 'modern' },
      mini_garage: { x: 2480, y: 2310, rotY: 0, shape: 'modern' },
      parking_lot: { x: 3560, y: 2260, rotY: Math.PI, shape: 'modern' },
      coffee_shop: { x: 380, y: 1255, rotY: 0, shape: 'classic' }
    },
    defaultLandmarks: {
      billboard_1: { x: 600, y: 520, rotY: 0 },
      billboard_2: { x: 3260, y: 520, rotY: 0 },
      leaderboard: { x: 1940, y: 530, rotY: 0 }
    },
    defaultDecor: [
      { id: 'dec_rv2', name: 'Chòi Ngắm Sông Giữa', icon: '⛩️', variant: 'gazebo', paletteId: 'amber', x: 2380, y: 1755, rotY: Math.PI, floors: 1 },
      { id: 'dec_rv3', name: 'Nhà Kính Bến Du Thuyền', icon: '💐', variant: 'flower_shop', paletteId: 'emerald', x: 2380, y: 1150, rotY: 0, floors: 1 },
      { id: 'dec_rv4', name: 'Chung Cư Ven Sông', icon: '🏢', variant: 'apt_tall', paletteId: 'sky', x: 3500, y: 1030, rotY: 0, floors: 4 },
      { id: 'dec_rv5', name: 'Tiệm Bánh Cầu Đông', icon: '🥐', variant: 'bakery_shop', paletteId: 'rose', x: 2420, y: 550, rotY: 0, floors: 2 },
      { id: 'dec_rv6', name: 'Tháp Đồng Hồ Bờ Nam', icon: '🕰️', variant: 'clock_tower', paletteId: 'stone', x: 3500, y: 1750, rotY: Math.PI, floors: 4 },
      { id: 'dec_rv7', name: 'Khu Vui Chơi Bờ Nam', icon: '🛝', variant: 'playground', paletteId: 'amber', x: 760, y: 1755, rotY: Math.PI, floors: 1 },
      { id: 'dec_rv8', name: 'Nhà Vườn Đông Nam', icon: '🏘️', variant: 'cottage', paletteId: 'emerald', x: 1480, y: 550, rotY: 0, floors: 1 }
    ],
    carLanes: [
      ...OUTER_RING_CARS,
      // h_bank_n center=765: dir=1 SOUTH (785), dir=-1 NORTH (745)
      { axis: 'h', x: 360, y: 785, speed: 2.2, color: '#0EA5E9', dir: 1, kind: 'car', minBound: 115, maxBound: 3785 },
      { axis: 'h', x: 1860, y: 745, speed: -2.4, color: '#F59E0B', dir: -1, kind: 'bus', minBound: 115, maxBound: 3785 },
      { axis: 'h', x: 3180, y: 786, speed: 3.0, color: '#EC4899', dir: 1, kind: 'moto', minBound: 115, maxBound: 3785 },
      // h_bank_s center=2015: dir=1 SOUTH (2035), dir=-1 NORTH (1995)
      { axis: 'h', x: 520, y: 2035, speed: 2.1, color: '#10B981', dir: 1, kind: 'truck', minBound: 115, maxBound: 3785 },
      { axis: 'h', x: 2140, y: 1995, speed: -2.3, color: '#6366F1', dir: -1, kind: 'car', minBound: 115, maxBound: 3785 },
      { axis: 'h', x: 3360, y: 1994, speed: -1.7, color: '#F97316', dir: -1, kind: 'bike', minBound: 115, maxBound: 3785 },
      // v_bridge_w center=1127.5: dir=1 WEST (1096), dir=-1 EAST (1159)
      { axis: 'v', x: 1096, y: 540, speed: 2.0, color: '#EF4444', dir: 1, kind: 'car', minBound: 315, maxBound: 2565 },
      { axis: 'v', x: 1159, y: 1980, speed: -2.5, color: '#38BDF8', dir: -1, kind: 'moto', minBound: 315, maxBound: 2565 },
      // v_bridge_e center=2772.5: dir=1 WEST (2741), dir=-1 EAST (2804)
      { axis: 'v', x: 2741, y: 660, speed: 2.1, color: '#16A085', dir: 1, kind: 'bus', minBound: 315, maxBound: 2565 },
      { axis: 'v', x: 2804, y: 1840, speed: -2.0, color: '#9B59B6', dir: -1, kind: 'car', minBound: 315, maxBound: 2565 }
    ],
    pedestrianRoutes: [
      ...OUTER_RING_PEDESTRIANS,
      { axis: 'h', x: 280, y: 706, min: 140, max: 3760, speed: 34, dir: 1 },
      { axis: 'h', x: 1980, y: 824, min: 140, max: 3760, speed: 32, dir: -1 },
      { axis: 'h', x: 540, y: 1956, min: 140, max: 3760, speed: 35, dir: 1 },
      { axis: 'h', x: 2760, y: 2074, min: 140, max: 3760, speed: 33, dir: -1 },
      { axis: 'v', x: 1040, y: 880, min: 290, max: 2590, speed: 34, dir: 1 },
      { axis: 'v', x: 1215, y: 1720, min: 290, max: 2590, speed: 31, dir: -1 },
      { axis: 'v', x: 2685, y: 680, min: 290, max: 2590, speed: 33, dir: 1 },
      { axis: 'v', x: 2860, y: 2040, min: 290, max: 2590, speed: 35, dir: -1 }
    ]
  },

  winding_paths: {
    id: 'winding_paths',
    roadSurface: 'cobble',
    roundabout: {
      cx: 1950,
      cy: 1445,
      innerSwR: 205,
      roadInnerR: 255,
      roadOuterR: 375,
      outerSwR: 425
    },
    hRoads: [
      ...OUTER_RING_H_ROADS,
      { id: 'h_spoke_w', label: 'Đường Vườn Hoa Tây', swTop: 1345, swBot: 1545, roadTop: 1390, roadH: 110, xStart: 45, xEnd: 1585 },
      { id: 'h_spoke_e', label: 'Đường Vườn Hoa Đông', swTop: 1345, swBot: 1545, roadTop: 1390, roadH: 110, xStart: 2315, xEnd: 3855 }
    ],
    vRoads: [
      ...OUTER_RING_V_ROADS,
      { id: 'v_spoke_n', label: 'Trục Vườn Bắc', swLeft: 1850, swRight: 2050, roadLeft: 1895, roadW: 110, yStart: 255, yEnd: 1080 },
      { id: 'v_spoke_s', label: 'Trục Vườn Nam', swLeft: 1850, swRight: 2050, roadLeft: 1895, roadW: 110, yStart: 1810, yEnd: 2635 }
    ],
    bridges: [],
    defaultLocations: {
      fountain_plaza: { x: 1950, y: 1445, rotY: 0, shape: 'pavilion' },
      eng_park: { x: 420, y: 680, rotY: 0, shape: 'pavilion' },
      house: { x: 860, y: 700, rotY: 0, shape: 'classic' },
      english_center: { x: 1340, y: 780, rotY: 0, shape: 'classic' },
      fashion: { x: 520, y: 1120, rotY: 0, shape: 'classic' },
      salon: { x: 960, y: 1140, rotY: 0, shape: 'modern' },
      supermarket: { x: 2480, y: 760, rotY: 0, shape: 'classic' },
      pet_shop: { x: 2940, y: 680, rotY: 0, shape: 'pavilion' },
      church: { x: 3380, y: 680, rotY: 0, shape: 'classic' },
      cross_world: { x: 2820, y: 1140, rotY: 0, shape: 'castle' },
      flea_market: { x: 3260, y: 1140, rotY: 0, shape: 'pavilion' },
      reading_corner: { x: 520, y: 1800, rotY: Math.PI, shape: 'pavilion' },
      arcade: { x: 1040, y: 1800, rotY: Math.PI, shape: 'modern' },
      soccer: { x: 740, y: 2220, rotY: 0, shape: 'classic' },
      lab: { x: 2740, y: 1800, rotY: Math.PI, shape: 'modern' },
      magic_portal: { x: 2480, y: 2140, rotY: 0, shape: 'pavilion' },
      zoo: { x: 3120, y: 2160, rotY: 0, shape: 'pavilion' },
      mini_garage: { x: 1140, y: 2220, rotY: Math.PI, shape: 'modern' },
      parking_lot: { x: 1560, y: 2220, rotY: Math.PI / 2, shape: 'modern' },
      coffee_shop: { x: 1460, y: 1185, rotY: 0.5, shape: 'classic' }
    },
    defaultLandmarks: {
      billboard_1: { x: 1360, y: 520, rotY: 0 },
      billboard_2: { x: 2540, y: 520, rotY: 0 },
      leaderboard: { x: 1560, y: 1960, rotY: Math.PI }
    },
    defaultDecor: [
      { id: 'dec_wp1', name: 'Nhà Vườn Tây Bắc', icon: '🏘️', variant: 'cottage', paletteId: 'rose', x: 880, y: 920, rotY: 0.4, floors: 1 },
      { id: 'dec_wp3', name: 'Tháp Đồng Hồ Đông Bắc', icon: '🕰️', variant: 'clock_tower', paletteId: 'stone', x: 2420, y: 1120, rotY: -0.5, floors: 4 },
      { id: 'dec_wp4', name: 'Nhà Kính Tiệm Hoa', icon: '💐', variant: 'flower_shop', paletteId: 'emerald', x: 3100, y: 910, rotY: 0, floors: 1 },
      { id: 'dec_wp5', name: 'Chòi Trà Cổ Tích', icon: '⛩️', variant: 'gazebo', paletteId: 'amber', x: 1460, y: 1780, rotY: 2.5, floors: 1 },
      { id: 'dec_wp6', name: 'Hồ Sen Vườn Tây Nam', icon: '🪷', variant: 'lotus_pond', paletteId: 'emerald', x: 420, y: 2220, rotY: 0, floors: 1 },
      { id: 'dec_wp7', name: 'Tiệm Bánh Hoa Nắng', icon: '🥐', variant: 'bakery_shop', paletteId: 'amber', x: 2420, y: 1780, rotY: -2.5, floors: 2 },
      { id: 'dec_wp8', name: 'Khu Cầu Tuột Vườn Đông', icon: '🛝', variant: 'playground', paletteId: 'rose', x: 3420, y: 1780, rotY: Math.PI, floors: 1 },
      { id: 'dec_wp9', name: 'Chung Cư Làng Hoa', icon: '🏢', variant: 'apt_tall', paletteId: 'indigo', x: 3420, y: 2220, rotY: Math.PI, floors: 4 }
    ],
    carLanes: [
      ...OUTER_RING_CARS,
      // Roundabout CCW (negative angularSpeed) = right-hand traffic orbit around (1950, 1445)
      { axis: 'orbit', x: 1950, y: 1130, speed: 0, color: '#F59E0B', dir: 1, kind: 'car', cx: 1950, cy: 1445, radius: 315, angle: 0, angularSpeed: -0.52 },
      { axis: 'orbit', x: 2265, y: 1445, speed: 0, color: '#EC4899', dir: 1, kind: 'moto', cx: 1950, cy: 1445, radius: 332, angle: 2.1, angularSpeed: -0.65 },
      { axis: 'orbit', x: 1635, y: 1445, speed: 0, color: '#10B981', dir: 1, kind: 'bike', cx: 1950, cy: 1445, radius: 292, angle: 4.2, angularSpeed: -0.44 },
      // h_spoke_w / h_spoke_e center=1445: dir=1 SOUTH (1470), dir=-1 NORTH (1420)
      { axis: 'h', x: 420, y: 1470, speed: 2.0, color: '#EF4444', dir: 1, kind: 'car', minBound: 115, maxBound: 1530 },
      { axis: 'h', x: 1080, y: 1420, speed: -2.1, color: '#38BDF8', dir: -1, kind: 'bus', minBound: 115, maxBound: 1530 },
      { axis: 'h', x: 2640, y: 1470, speed: 2.3, color: '#8B5CF6', dir: 1, kind: 'moto', minBound: 2370, maxBound: 3785 },
      { axis: 'h', x: 3320, y: 1420, speed: -1.9, color: '#14B8A6', dir: -1, kind: 'car', minBound: 2370, maxBound: 3785 },
      // v_spoke_n / v_spoke_s center=1950: dir=1 WEST (1925), dir=-1 EAST (1975)
      { axis: 'v', x: 1925, y: 640, speed: 1.9, color: '#F97316', dir: 1, kind: 'car', minBound: 325, maxBound: 1030 },
      { axis: 'v', x: 1975, y: 2140, speed: -2.0, color: '#2563EB', dir: -1, kind: 'bus', minBound: 1860, maxBound: 2565 }
    ],
    pedestrianRoutes: [
      ...OUTER_RING_PEDESTRIANS,
      { axis: 'h', x: 520, y: 1365, min: 140, max: 1520, speed: 32, dir: 1 },
      { axis: 'h', x: 2680, y: 1525, min: 2370, max: 3760, speed: 31, dir: -1 },
      { axis: 'v', x: 1872, y: 620, min: 300, max: 1040, speed: 30, dir: 1 },
      { axis: 'v', x: 2028, y: 2140, min: 1850, max: 2590, speed: 32, dir: -1 }
    ]
  }
};

export function getTerrainLayoutConfig(rawTheme?: unknown): TerrainLayoutConfig {
  const theme = normalizeMapTerrainTheme(rawTheme);
  return TERRAIN_LAYOUT_CONFIGS[theme] || TERRAIN_LAYOUT_CONFIGS.classic;
}

export function getRiverCenterYAtX(x: number): number {
  const rv = TERRAIN_LAYOUT_CONFIGS.riverside.midRiver;
  const baseY = rv?.baseY ?? 1400;
  const amp = rv?.amp ?? 42;
  const freq = rv?.freq ?? 0.0020;
  return baseY + Math.sin(x * freq) * amp;
}

export function isPointInBlockedWater(x: number, y: number, rawTheme?: unknown): boolean {
  const theme = normalizeMapTerrainTheme(rawTheme);
  const cfg = TERRAIN_LAYOUT_CONFIGS[theme];
  if (!cfg) return false;

  // Check if standing safely on any bridge
  const onBridge = cfg.bridges.some(
    (br) => x >= br.x1 - 4 && x <= br.x2 + 4 && y >= br.y1 - 4 && y <= br.y2 + 4
  );
  if (onBridge) return false;

  if (cfg.lake) {
    const { cx, cy, lakeRx, lakeRy, islandRx, islandRy } = cfg.lake;
    const outerNorm = ((x - cx) / Math.max(1, lakeRx - 18)) ** 2 + ((y - cy) / Math.max(1, lakeRy - 18)) ** 2;
    const innerNorm = ((x - cx) / Math.max(1, islandRx + 14)) ** 2 + ((y - cy) / Math.max(1, islandRy + 14)) ** 2;
    if (outerNorm <= 1 && innerNorm >= 1) return true;
  }

  if (cfg.midRiver) {
    const cy = getRiverCenterYAtX(x);
    if (Math.abs(y - cy) <= cfg.midRiver.waterHalfW - 8) return true;
  }

  return false;
}

export const WORLD_3D_SCALE = 0.05;

export interface BridgeSurfaceSample {
  onBridge: boolean;
  bridgeId: string | null;
  style: 'wood' | 'stone_arch' | null;
  orientation: 'h' | 'v' | null;
  u: number;
  deckTopY: number;
  baseSurfaceY: number;
  dhdx: number;
  dhdz: number;
}

export function sampleBridgeProfileAtU(
  br: TerrainBridgeRect,
  rawU: number,
  lakeCfg?: { cx: number; cy: number } | null
): { deckTopY: number; slopePer3DUnit: number } {
  const u = Math.max(0, Math.min(1, rawU));
  const isWood = br.style === 'wood';
  const span2D = br.orientation === 'v' ? Math.max(1, br.y2 - br.y1) : Math.max(1, br.x2 - br.x1);
  const span3D = span2D * WORLD_3D_SCALE;

  let baseStart = 0.178;
  let baseEnd = 0.178;
  if (isWood) {
    const cx = lakeCfg?.cx ?? 1950;
    const cy = lakeCfg?.cy ?? 1440;
    const sx = br.orientation === 'v' ? (br.x1 + br.x2) * 0.5 : br.x1;
    const sy = br.orientation === 'v' ? br.y1 : (br.y1 + br.y2) * 0.5;
    const ex = br.orientation === 'v' ? (br.x1 + br.x2) * 0.5 : br.x2;
    const ey = br.orientation === 'v' ? br.y2 : (br.y1 + br.y2) * 0.5;
    const startCloserToIsland = Math.hypot(sx - cx, sy - cy) < Math.hypot(ex - cx, ey - cy);
    baseStart = startCloserToIsland ? 0.265 : 0.15;
    baseEnd = startCloserToIsland ? 0.15 : 0.265;
  }

  const rampFrac = isWood ? 0.34 : 0.33;
  const peakDelta = isWood ? 0.92 : 1.28;

  let lift = 1;
  let dLiftDu = 0;
  if (u < rampFrac) {
    const s = u / rampFrac;
    lift = s * s * (3 - 2 * s);
    dLiftDu = (6 * s * (1 - s)) / rampFrac;
  } else if (u > 1 - rampFrac) {
    const s = (1 - u) / rampFrac;
    lift = s * s * (3 - 2 * s);
    dLiftDu = -(6 * s * (1 - s)) / rampFrac;
  }

  const crown = isWood ? 0.08 * Math.sin(Math.PI * u) : 0;
  const dCrownDu = isWood ? 0.08 * Math.PI * Math.cos(Math.PI * u) : 0;

  const deckTopY = baseStart * (1 - u) + baseEnd * u + peakDelta * lift + crown;
  const slopePer3DUnit = (baseEnd - baseStart + peakDelta * dLiftDu + dCrownDu) / span3D;
  return { deckTopY, slopePer3DUnit };
}

export function getNeighborhoodSurfaceAt(
  x2d: number,
  y2d: number,
  rawTheme?: unknown,
  out?: BridgeSurfaceSample
): BridgeSurfaceSample {
  const res: BridgeSurfaceSample = out || {
    onBridge: false,
    bridgeId: null,
    style: null,
    orientation: null,
    u: 0,
    deckTopY: 0.08,
    baseSurfaceY: 0.08,
    dhdx: 0,
    dhdz: 0,
  };
  const theme = normalizeMapTerrainTheme(rawTheme);
  const cfg = TERRAIN_LAYOUT_CONFIGS[theme];
  if (!cfg) {
    res.onBridge = false;
    res.bridgeId = null;
    res.style = null;
    res.orientation = null;
    res.u = 0;
    res.deckTopY = 0.08;
    res.baseSurfaceY = 0.08;
    res.dhdx = 0;
    res.dhdz = 0;
    return res;
  }

  for (let i = 0; i < cfg.bridges.length; i++) {
    const br = cfg.bridges[i];
    if (x2d >= br.x1 && x2d <= br.x2 && y2d >= br.y1 && y2d <= br.y2) {
      const span = br.orientation === 'v' ? Math.max(1, br.y2 - br.y1) : Math.max(1, br.x2 - br.x1);
      const rawU = br.orientation === 'v' ? (y2d - br.y1) / span : (x2d - br.x1) / span;
      const u = Math.max(0, Math.min(1, rawU));
      const prof = sampleBridgeProfileAtU(br, u, cfg.lake);
      res.onBridge = true;
      res.bridgeId = br.id;
      res.style = br.style;
      res.orientation = br.orientation;
      res.u = u;
      res.deckTopY = prof.deckTopY;
      res.baseSurfaceY = prof.deckTopY;
      res.dhdx = br.orientation === 'h' ? prof.slopePer3DUnit : 0;
      res.dhdz = br.orientation === 'v' ? prof.slopePer3DUnit : 0;
      return res;
    }
  }

  res.onBridge = false;
  res.bridgeId = null;
  res.style = null;
  res.orientation = null;
  res.u = 0;
  res.dhdx = 0;
  res.dhdz = 0;

  // Non-bridge flat ground/road/sidewalk/island top elevation
  let groundY = 0.08;
  let found = false;

  for (let i = 0; i < cfg.vRoads.length; i++) {
    const vr = cfg.vRoads[i];
    const y1 = vr.yStart ?? MAP_FENCE_Y;
    const y2 = vr.yEnd ?? STREET_WORLD.height;
    if (y2d >= y1 && y2d <= y2) {
      if (x2d >= vr.roadLeft && x2d <= vr.roadLeft + vr.roadW) {
        groundY = 0.178;
        found = true;
        break;
      }
      if (x2d >= vr.swLeft && x2d <= vr.swRight) {
        groundY = 0.14;
        found = true;
      }
    }
  }
  if (!found || groundY < 0.17) {
    for (let i = 0; i < cfg.hRoads.length; i++) {
      const r = cfg.hRoads[i];
      const x1 = r.xStart ?? 0;
      const x2 = r.xEnd ?? STREET_WORLD.width;
      if (x2d >= x1 && x2d <= x2) {
        if (y2d >= r.roadTop && y2d <= r.roadTop + r.roadH) {
          groundY = 0.172;
          found = true;
          break;
        }
        if (y2d >= r.swTop && y2d <= r.swBot) {
          groundY = Math.max(groundY, 0.14);
          found = true;
        }
      }
    }
  }
  if (!found && cfg.roundabout) {
    const rb = cfg.roundabout;
    const dist = Math.hypot(x2d - rb.cx, y2d - rb.cy);
    if (dist >= rb.roadInnerR && dist <= rb.roadOuterR) {
      groundY = 0.165;
      found = true;
    } else if (dist >= rb.innerSwR && dist <= rb.outerSwR) {
      groundY = 0.14;
      found = true;
    }
  }
  if (!found && cfg.lake) {
    const { cx, cy, islandRx, islandRy } = cfg.lake;
    const norm = ((x2d - cx) / Math.max(1, islandRx)) ** 2 + ((y2d - cy) / Math.max(1, islandRy)) ** 2;
    if (norm <= 1) {
      groundY = 0.265;
    }
  }

  res.deckTopY = groundY;
  res.baseSurfaceY = groundY;
  return res;
}

export interface ParkingLotSlotInfo {
  lotId?: string;
  lotName?: string;
  slotIndex: number;
  label: string;
  x: number;
  y: number;
  yaw: number;
}

export interface ActiveParkingLotNode {
  id: string;
  name: string;
  x: number;
  y: number;
  rotY: number;
  hidden?: boolean;
}

export interface ParkingLotAccessRoadRect {
  cx: number;
  cy: number;
  width: number;
  height: number;
  swWidth: number;
  swHeight: number;
}

export function getAllActiveParkingLots(
  locations?: Array<Pick<NavDestination, 'id' | 'x' | 'y' | 'rotY' | 'hidden'> & { name?: string }> | null,
  decorativeBuildings?: Array<Pick<DecorativeBuildingItem, 'id' | 'variant' | 'x' | 'y' | 'rotY'> & { name?: string }> | null
): ActiveParkingLotNode[] {
  const out: ActiveParkingLotNode[] = [];
  const primary = locations?.find((l) => l.id === 'parking_lot' && !l.hidden);
  if (primary) {
    out.push({
      id: 'parking_lot',
      name: primary.name || 'Bãi Đỗ Xe',
      x: primary.x,
      y: primary.y,
      rotY: primary.rotY || 0,
      hidden: false
    });
  }
  if (Array.isArray(decorativeBuildings)) {
    decorativeBuildings.forEach((db) => {
      if (db && db.variant === 'parking_lot') {
        out.push({
          id: db.id,
          name: db.name || 'Bãi Đỗ Xe (4 Ô)',
          x: db.x,
          y: db.y,
          rotY: db.rotY || 0,
          hidden: false
        });
      }
    });
  }
  return out;
}

export function getParkingLotSlots(
  loc: Pick<NavDestination, 'x' | 'y' | 'rotY'> | null | undefined
): ParkingLotSlotInfo[] {
  if (!loc) return [];
  const rotY = loc.rotY || 0;
  const sinR = Math.sin(rotY);
  const cosR = Math.cos(rotY);
  const localXs = [-96, -32, 32, 96];
  const localY = -28;
  return localXs.map((lx, slotIndex) => {
    // Rotate local (lx, ly) into world space matching Three.js g.rotation.y:
    // right = (cosR, -sinR), forward = (sinR, cosR)
    const wx = Math.round(loc.x + lx * cosR + localY * sinR);
    const wy = Math.round(loc.y - lx * sinR + localY * cosR);
    return {
      slotIndex,
      label: `Ô ${slotIndex + 1}`,
      x: wx,
      y: wy,
      yaw: rotY
    };
  });
}

export function isPointInsideParkingLotPad(
  px: number,
  py: number,
  loc: Pick<NavDestination, 'x' | 'y' | 'rotY'> | null | undefined,
  padMargin = 0
): boolean {
  if (!loc) return false;
  const rotY = loc.rotY || 0;
  const sinR = Math.sin(rotY);
  const cosR = Math.cos(rotY);
  const dx = px - loc.x;
  const dy = py - loc.y;
  // Inverse transform of right=(cosR, -sinR), forward=(sinR, cosR)
  const lx = dx * cosR - dy * sinR;
  const ly = dx * sinR + dy * cosR;
  return Math.abs(lx) <= 145 + padMargin && Math.abs(ly) <= 95 + padMargin;
}

export function findParkingSlotAtPoint(
  px: number,
  py: number,
  locations: Array<Pick<NavDestination, 'id' | 'x' | 'y' | 'rotY' | 'hidden'> & { name?: string }> | null | undefined,
  decorativeBuildings?: Array<Pick<DecorativeBuildingItem, 'id' | 'variant' | 'x' | 'y' | 'rotY'> & { name?: string }> | null
): ParkingLotSlotInfo | null {
  const lots = getAllActiveParkingLots(locations, decorativeBuildings);
  let best: ParkingLotSlotInfo | null = null;
  let bestDist = Infinity;
  for (const lot of lots) {
    if (!isPointInsideParkingLotPad(px, py, lot, 18)) continue;
    const slots = getParkingLotSlots(lot);
    for (const s of slots) {
      const d = Math.hypot(px - s.x, py - s.y);
      if (d < bestDist && d <= 72) {
        best = { ...s, lotId: lot.id, lotName: lot.name };
        bestDist = d;
      }
    }
  }
  return best;
}

export function getParkingLotAccessRoadRects(
  loc: Pick<NavDestination, 'x' | 'y' | 'rotY' | 'hidden'> | null | undefined,
  rawTheme?: unknown
): ParkingLotAccessRoadRect[] {
  if (!loc || loc.hidden) return [];
  const theme = normalizeMapTerrainTheme(rawTheme);
  const cfg = TERRAIN_LAYOUT_CONFIGS[theme];
  if (!cfg) return [];

  const rotY = loc.rotY || 0;
  const fx = Math.sin(rotY);
  const fy = Math.cos(rotY);
  // Exit point right at the parking apron edge (front face = +95 along forward)
  const exitX = loc.x + fx * 88;
  const exitY = loc.y + fy * 88;

  let bestTarget: { x: number; y: number; score: number } | null = null;
  const evaluate = (tx: number, ty: number) => {
    const vx = tx - exitX;
    const vy = ty - exitY;
    const dist = Math.hypot(vx, vy);
    const dotFwd = vx * fx + vy * fy;
    // Strongly favor road points ahead of the parking lot exit apron
    const penalty = dotFwd >= -16 ? 0 : 340;
    const score = dist + penalty;
    if (!bestTarget || score < bestTarget.score) {
      bestTarget = { x: tx, y: ty, score };
    }
  };

  cfg.hRoads.forEach((r) => {
    const x1 = (r.xStart ?? 0) + 45;
    const x2 = (r.xEnd ?? STREET_WORLD.width) - 45;
    const tx = Math.max(x1, Math.min(x2, exitX));
    const ty = r.roadTop + r.roadH * 0.5;
    evaluate(tx, ty);
  });

  cfg.vRoads.forEach((vr) => {
    const y1 = (vr.yStart ?? MAP_FENCE_Y) + 45;
    const y2 = (vr.yEnd ?? STREET_WORLD.height) - 45;
    const tx = vr.roadLeft + vr.roadW * 0.5;
    const ty = Math.max(y1, Math.min(y2, exitY));
    evaluate(tx, ty);
  });

  if (cfg.roundabout) {
    const rb = cfg.roundabout;
    const ang = Math.atan2(exitY - rb.cy, exitX - rb.cx);
    const midR = (rb.roadInnerR + rb.roadOuterR) * 0.5;
    evaluate(rb.cx + Math.cos(ang) * midR, rb.cy + Math.sin(ang) * midR);
  }

  const chosen = bestTarget as { x: number; y: number; score: number } | null;
  if (!chosen) return [];

  const roadW = 84;
  const swW = 112;
  const dx = chosen.x - exitX;
  const dy = chosen.y - exitY;
  const rects: ParkingLotAccessRoadRect[] = [];

  if (Math.abs(dx) <= 18 && Math.abs(dy) <= 18) {
    return rects;
  }

  if (Math.abs(dx) <= 18) {
    // Straight vertical spur
    const yMin = Math.min(exitY, chosen.y);
    const yMax = Math.max(exitY, chosen.y);
    const len = Math.max(roadW, yMax - yMin + 18);
    rects.push({
      cx: Math.round((exitX + chosen.x) * 0.5),
      cy: Math.round((yMin + yMax) * 0.5),
      width: roadW,
      height: Math.round(len),
      swWidth: swW,
      swHeight: Math.round(len + 14)
    });
  } else if (Math.abs(dy) <= 18) {
    // Straight horizontal spur
    const xMin = Math.min(exitX, chosen.x);
    const xMax = Math.max(exitX, chosen.x);
    const len = Math.max(roadW, xMax - xMin + 18);
    rects.push({
      cx: Math.round((xMin + xMax) * 0.5),
      cy: Math.round((exitY + chosen.y) * 0.5),
      width: Math.round(len),
      height: roadW,
      swWidth: Math.round(len + 14),
      swHeight: swW
    });
  } else if (Math.abs(fy) >= Math.abs(fx)) {
    // Leave vertically first, then turn horizontally to road
    const yMin1 = Math.min(exitY, chosen.y);
    const yMax1 = Math.max(exitY, chosen.y);
    const len1 = Math.max(roadW, yMax1 - yMin1 + roadW);
    rects.push({
      cx: Math.round(exitX),
      cy: Math.round((yMin1 + yMax1) * 0.5),
      width: roadW,
      height: Math.round(len1),
      swWidth: swW,
      swHeight: Math.round(len1 + 14)
    });
    const xMin2 = Math.min(exitX, chosen.x);
    const xMax2 = Math.max(exitX, chosen.x);
    const len2 = Math.max(roadW, xMax2 - xMin2 + roadW);
    rects.push({
      cx: Math.round((xMin2 + xMax2) * 0.5),
      cy: Math.round(chosen.y),
      width: Math.round(len2),
      height: roadW,
      swWidth: Math.round(len2 + 14),
      swHeight: swW
    });
  } else {
    // Leave horizontally first, then turn vertically to road
    const xMin1 = Math.min(exitX, chosen.x);
    const xMax1 = Math.max(exitX, chosen.x);
    const len1 = Math.max(roadW, xMax1 - xMin1 + roadW);
    rects.push({
      cx: Math.round((xMin1 + xMax1) * 0.5),
      cy: Math.round(exitY),
      width: Math.round(len1),
      height: roadW,
      swWidth: Math.round(len1 + 14),
      swHeight: swW
    });
    const yMin2 = Math.min(exitY, chosen.y);
    const yMax2 = Math.max(exitY, chosen.y);
    const len2 = Math.max(roadW, yMax2 - yMin2 + roadW);
    rects.push({
      cx: Math.round(chosen.x),
      cy: Math.round((yMin2 + yMax2) * 0.5),
      width: roadW,
      height: Math.round(len2),
      swWidth: swW,
      swHeight: Math.round(len2 + 14)
    });
  }
  return rects;
}

export function isPointOnRoadAsphalt(
  x: number,
  y: number,
  rawTheme?: unknown,
  locations?: Array<Pick<NavDestination, 'id' | 'x' | 'y' | 'rotY' | 'hidden'>> | null,
  decorativeBuildings?: Array<Pick<DecorativeBuildingItem, 'id' | 'variant' | 'x' | 'y' | 'rotY'>> | null
): boolean {
  const theme = normalizeMapTerrainTheme(rawTheme);
  const cfg = TERRAIN_LAYOUT_CONFIGS[theme];
  if (!cfg) return false;

  for (const r of cfg.hRoads) {
    const x1 = r.xStart ?? 0;
    const x2 = r.xEnd ?? STREET_WORLD.width;
    if (x >= x1 && x <= x2 && y >= r.roadTop && y <= r.roadTop + r.roadH) {
      return true;
    }
  }
  for (const vr of cfg.vRoads) {
    const y1 = vr.yStart ?? MAP_FENCE_Y;
    const y2 = vr.yEnd ?? STREET_WORLD.height;
    if (y >= y1 && y <= y2 && x >= vr.roadLeft && x <= vr.roadLeft + vr.roadW) {
      return true;
    }
  }
  if (cfg.roundabout) {
    const rb = cfg.roundabout;
    const dist = Math.hypot(x - rb.cx, y - rb.cy);
    if (dist >= rb.roadInnerR && dist <= rb.roadOuterR) {
      return true;
    }
  }

  const parkingLots = getAllActiveParkingLots(locations, decorativeBuildings);
  for (const parkingLoc of parkingLots) {
    if (isPointInsideParkingLotPad(x, y, parkingLoc, 0)) {
      return true;
    }
    const spurs = getParkingLotAccessRoadRects(parkingLoc, theme);
    for (const s of spurs) {
      if (Math.abs(x - s.cx) <= s.width * 0.5 && Math.abs(y - s.cy) <= s.height * 0.5) {
        return true;
      }
    }
  }
  return false;
}

export function isPointOnSidewalk(
  x: number,
  y: number,
  rawTheme?: unknown,
  locations?: Array<Pick<NavDestination, 'id' | 'x' | 'y' | 'rotY' | 'hidden'>> | null,
  decorativeBuildings?: Array<Pick<DecorativeBuildingItem, 'id' | 'variant' | 'x' | 'y' | 'rotY'>> | null
): boolean {
  const theme = normalizeMapTerrainTheme(rawTheme);
  const cfg = TERRAIN_LAYOUT_CONFIGS[theme];
  if (!cfg) return false;

  // Intersections & parking driveways remain drivable asphalt
  if (isPointOnRoadAsphalt(x, y, theme, locations, decorativeBuildings)) return false;

  for (const r of cfg.hRoads) {
    const x1 = r.xStart ?? 0;
    const x2 = r.xEnd ?? STREET_WORLD.width;
    if (x >= x1 && x <= x2 && y >= r.swTop && y <= r.swBot) {
      return true;
    }
  }
  for (const vr of cfg.vRoads) {
    const y1 = vr.yStart ?? MAP_FENCE_Y;
    const y2 = vr.yEnd ?? STREET_WORLD.height;
    if (y >= y1 && y <= y2 && x >= vr.swLeft && x <= vr.swRight) {
      return true;
    }
  }
  if (cfg.roundabout) {
    const rb = cfg.roundabout;
    const dist = Math.hypot(x - rb.cx, y - rb.cy);
    if (dist >= rb.innerSwR && dist <= rb.outerSwR) {
      return true;
    }
  }
  const parkingLots = getAllActiveParkingLots(locations, decorativeBuildings);
  for (const parkingLoc of parkingLots) {
    const spurs = getParkingLotAccessRoadRects(parkingLoc, theme);
    for (const s of spurs) {
      if (Math.abs(x - s.cx) <= s.swWidth * 0.5 && Math.abs(y - s.cy) <= s.swHeight * 0.5) {
        return true;
      }
    }
  }
  return false;
}

export function findNearestDrivableRoadPoint(
  originX: number,
  originY: number,
  rawTheme?: unknown,
  locations?: Array<Pick<NavDestination, 'id' | 'x' | 'y' | 'rotY' | 'hidden'>> | null,
  decorativeBuildings?: Array<Pick<DecorativeBuildingItem, 'id' | 'variant' | 'x' | 'y' | 'rotY'>> | null
): { x: number; y: number; yaw: number } {
  const theme = normalizeMapTerrainTheme(rawTheme);
  const cfg = TERRAIN_LAYOUT_CONFIGS[theme];
  if (!cfg) {
    return { x: originX, y: originY, yaw: Math.PI / 2 };
  }

  let best: { x: number; y: number; yaw: number; dist: number } | null = null;
  const consider = (px: number, py: number, yaw: number) => {
    const cx = Math.max(65, Math.min(STREET_WORLD.width - 65, Math.round(px)));
    const cy = Math.max(270, Math.min(STREET_WORLD.height - 65, Math.round(py)));
    if (isPointInBlockedWater(cx, cy, theme) || isPointOnSidewalk(cx, cy, theme, locations, decorativeBuildings)) return;
    const dist = Math.hypot(cx - originX, cy - originY);
    if (!best || dist < best.dist) {
      best = { x: cx, y: cy, yaw, dist };
    }
  };

  cfg.hRoads.forEach((r) => {
    const x1 = (r.xStart ?? 0) + 45;
    const x2 = (r.xEnd ?? STREET_WORLD.width) - 45;
    const px = Math.max(x1, Math.min(x2, originX));
    const laneMargin = Math.min(28, r.roadH * 0.25);
    const py = Math.max(r.roadTop + laneMargin, Math.min(r.roadTop + r.roadH - laneMargin, originY));
    const yaw = px <= STREET_WORLD.width * 0.5 ? Math.PI / 2 : -Math.PI / 2;
    consider(px, py, yaw);
    consider(px, r.roadTop + r.roadH * 0.5, yaw);
  });

  cfg.vRoads.forEach((vr) => {
    const y1 = (vr.yStart ?? MAP_FENCE_Y) + 45;
    const y2 = (vr.yEnd ?? STREET_WORLD.height) - 45;
    const py = Math.max(y1, Math.min(y2, originY));
    const laneMargin = Math.min(28, vr.roadW * 0.25);
    const px = Math.max(vr.roadLeft + laneMargin, Math.min(vr.roadLeft + vr.roadW - laneMargin, originX));
    const yaw = py <= STREET_WORLD.height * 0.5 ? 0 : Math.PI;
    consider(px, py, yaw);
    consider(vr.roadLeft + vr.roadW * 0.5, py, yaw);
  });

  if (cfg.roundabout) {
    const rb = cfg.roundabout;
    const ang = Math.atan2(originY - rb.cy, originX - rb.cx);
    const midR = (rb.roadInnerR + rb.roadOuterR) * 0.5;
    const px = rb.cx + Math.cos(ang) * midR;
    const py = rb.cy + Math.sin(ang) * midR;
    // Counter-clockwise right-hand tangent
    const tx = Math.sin(ang);
    const ty = -Math.cos(ang);
    consider(px, py, Math.atan2(tx, ty));
  }

  const chosen = best as { x: number; y: number; yaw: number; dist: number } | null;
  return chosen ? { x: chosen.x, y: chosen.y, yaw: chosen.yaw } : { x: originX, y: originY, yaw: Math.PI / 2 };
}

export function findStepOutSpotFromVehicle(
  vx: number,
  vy: number,
  headingYaw: number,
  rawTheme?: unknown
): { x: number; y: number } {
  const theme = normalizeMapTerrainTheme(rawTheme);
  // Left & Right perpendicular relative to vehicle heading
  const fwdX = Math.sin(headingYaw);
  const fwdY = Math.cos(headingYaw);
  const leftX = fwdY;
  const leftY = -fwdX;
  const candidates = [
    { x: vx + leftX * 48, y: vy + leftY * 48 },
    { x: vx - leftX * 48, y: vy - leftY * 48 },
    { x: vx + leftX * 68, y: vy + leftY * 68 },
    { x: vx - leftX * 68, y: vy - leftY * 68 },
    { x: vx - fwdX * 52, y: vy - fwdY * 52 }
  ];
  for (const c of candidates) {
    const cx = Math.max(45, Math.min(STREET_WORLD.width - 45, Math.round(c.x)));
    const cy = Math.max(270, Math.min(STREET_WORLD.height - 45, Math.round(c.y)));
    if (!isPointInBlockedWater(cx, cy, theme)) {
      return { x: cx, y: cy };
    }
  }
  return { x: vx, y: vy };
}

export function getThemePresetBuildingLayouts(
  rawTheme?: unknown,
  preserveExisting?: Record<string, BuildingLayoutOverride> | null
): Record<string, BuildingLayoutOverride> {
  const cfg = getTerrainLayoutConfig(rawTheme);
  const next: Record<string, BuildingLayoutOverride> = {};
  Object.entries(cfg.defaultLocations).forEach(([id, pos]) => {
    const prev = preserveExisting?.[id];
    next[id] = {
      x: pos.x,
      y: pos.y,
      rotY: pos.rotY || 0,
      shape: prev?.shape || pos.shape || 'classic',
      hidden: id === 'magic_portal' ? false : Boolean(prev?.hidden)
    };
  });
  (Object.entries(cfg.defaultLandmarks) as Array<[string, { x: number; y: number; rotY?: number }]>).forEach(
    ([id, pos]) => {
      next[id] = {
        x: pos.x,
        y: pos.y,
        rotY: pos.rotY || 0
      };
    }
  );
  return next;
}

export function getThemePresetDecorativeBuildings(rawTheme?: unknown): DecorativeBuildingItem[] {
  const cfg = getTerrainLayoutConfig(rawTheme);
  return cfg.defaultDecor.map((d) => ({ ...d }));
}

const VALID_DECOR_VARIANTS = new Set<DecorativeBuildingVariant>([
  'apt_tall', 'cafe', 'studio_glass', 'bakery_shop', 'market_corner',
  'cottage', 'flower_shop', 'clock_tower', 'gazebo', 'playground', 'lotus_pond',
  'xmas_tree', 'xmas_snowman', 'xmas_sleigh', 'parking_lot'
]);

const LEGACY_UPGRADED_CAFE_IDS = new Set(['dec_e2', 'dec_lh2', 'dec_lk1', 'dec_rv1', 'dec_wp2']);

export function normalizeDecorativeBuildings(raw?: unknown): DecorativeBuildingItem[] {
  if (!Array.isArray(raw)) return DEFAULT_DECORATIVE_BUILDINGS.map((d) => ({ ...d }));
  const paletteIds = new Set(DECORATIVE_COLOR_PALETTES.map((p) => p.id));
  const out: DecorativeBuildingItem[] = [];
  raw.forEach((item, idx) => {
    if (!item || typeof item !== 'object') return;
    const obj = item as Partial<DecorativeBuildingItem>;
    const cleanId = String(obj.id || `dec_${idx}_${Date.now()}`).slice(0, 64);
    if (LEGACY_UPGRADED_CAFE_IDS.has(cleanId)) return;
    const variant: DecorativeBuildingVariant = VALID_DECOR_VARIANTS.has(obj.variant as DecorativeBuildingVariant)
      ? (obj.variant as DecorativeBuildingVariant)
      : 'apt_tall';
    const tmpl = DECORATIVE_BUILDING_LIBRARY.find((t) => t.id === variant) || DECORATIVE_BUILDING_LIBRARY[0];
    const paletteId = obj.paletteId && paletteIds.has(obj.paletteId) ? obj.paletteId : tmpl.defaultPaletteId;
    const rawX = Number(obj.x);
    const rawY = Number(obj.y);
    const x = Number.isFinite(rawX) ? Math.max(110, Math.min(STREET_WORLD.width - 110, Math.round(rawX))) : 2820;
    const y = Number.isFinite(rawY) ? Math.max(290, Math.min(STREET_WORLD.height - 90, Math.round(rawY))) : 1915;
    const rawFloors = Number(obj.floors);
    const floors = Number.isFinite(rawFloors) ? Math.max(1, Math.min(6, Math.round(rawFloors))) : tmpl.defaultFloors;
    const rawRot = Number(obj.rotY);
    const rotY = Number.isFinite(rawRot) ? rawRot : 0;
    out.push({
      id: cleanId,
      name: String(obj.name || tmpl.name).trim().slice(0, 48) || tmpl.name,
      icon: String(obj.icon || tmpl.icon).slice(0, 8) || tmpl.icon,
      variant,
      paletteId,
      x,
      y,
      rotY,
      floors
    });
  });
  return out;
}

export function resolveNeighborhoodLocations(
  state?: Pick<B2KSState, 'house' | 'buildingLayouts' | 'familyName' | 'mapTheme'> | null,
  includeHidden = false
): NavDestination[] {
  const brand = (state?.familyName || 'B2KS').trim() || 'B2KS';
  const theme = normalizeMapTerrainTheme(state?.mapTheme);
  const themeCfg = getTerrainLayoutConfig(theme);
  const activePlot = PLOTS[state?.house?.plotIndex ?? 1] || PLOTS[1];
  const overrides = state?.buildingLayouts || {};

  const mapped = NEIGHBORHOOD_LOCATIONS.map((loc) => {
    const ov = overrides[loc.id];
    const themeDef = themeCfg.defaultLocations[loc.id];
    const baseX =
      loc.id === 'house' && theme === 'classic'
        ? activePlot.x
        : themeDef?.x ?? loc.x;
    const baseY =
      loc.id === 'house' && theme === 'classic'
        ? activePlot.y + 85
        : themeDef?.y ?? loc.y;
    const baseRot = themeDef?.rotY ?? 0;
    const rawRot = ov && typeof ov.rotY === 'number' && Number.isFinite(ov.rotY) ? ov.rotY : baseRot;
    return {
      ...loc,
      name: formatFamilyBrand(loc.name, brand),
      x: ov && typeof ov.x === 'number' ? Math.max(120, Math.min(STREET_WORLD.width - 120, Math.round(ov.x))) : baseX,
      y: ov && typeof ov.y === 'number' ? Math.max(300, Math.min(STREET_WORLD.height - 90, Math.round(ov.y))) : baseY,
      shape: ov?.shape || themeDef?.shape || 'classic',
      hidden: loc.id === 'magic_portal' ? false : Boolean(ov?.hidden),
      rotY: rawRot
    };
  });

  return includeHidden ? mapped : mapped.filter((loc) => !loc.hidden);
}

export function resolveEditableLandmarks(
  state?: Pick<B2KSState, 'buildingLayouts' | 'mapTheme'> | null
): EditableLandmarkItem[] {
  const overrides = state?.buildingLayouts || {};
  const themeCfg = getTerrainLayoutConfig(state?.mapTheme);
  return MAP_STATIC_LANDMARKS.map((lm) => {
    const ov = overrides[lm.id];
    const themeDef = themeCfg.defaultLandmarks[lm.id];
    const baseX = themeDef?.x ?? lm.x;
    const baseY = themeDef?.y ?? lm.y;
    const baseRot = themeDef?.rotY ?? 0;
    const rawX = ov && typeof ov.x === 'number' && Number.isFinite(ov.x) ? Math.round(ov.x) : baseX;
    const rawY = ov && typeof ov.y === 'number' && Number.isFinite(ov.y) ? Math.round(ov.y) : baseY;
    const rawRot = ov && typeof ov.rotY === 'number' && Number.isFinite(ov.rotY) ? ov.rotY : baseRot;
    return {
      id: lm.id,
      name: lm.name,
      icon: lm.icon,
      x: Math.max(90, Math.min(STREET_WORLD.width - 90, rawX)),
      y: Math.max(245, Math.min(STREET_WORLD.height - 70, rawY)),
      rotY: rawRot,
      widthPx: lm.widthPx,
      depthPx: lm.depthPx
    };
  });
}

export function getBuildingFootprint(idOrVariant: string, kind: 'functional' | 'decor' | 'landmark' = 'functional'): BuildingFootprintSpec {
  if (kind === 'landmark' || idOrVariant === 'leaderboard' || idOrVariant === 'billboard_1' || idOrVariant === 'billboard_2') {
    if (idOrVariant === 'leaderboard') {
      return { widthPx: 148, depthPx: 68, baseOffsetY: 0, localCenterY: 0 };
    }
    return { widthPx: 290, depthPx: 64, baseOffsetY: 0, localCenterY: 0 };
  }
  if (kind === 'decor') {
    if (idOrVariant === 'parking_lot') {
      return { widthPx: 290, depthPx: 190, baseOffsetY: 0, localCenterY: 0 };
    }
    if (idOrVariant === 'xmas_tree') {
      return { widthPx: 214, depthPx: 186, baseOffsetY: 0, localCenterY: 6, isRound: true };
    }
    if (idOrVariant === 'xmas_snowman') {
      return { widthPx: 204, depthPx: 172, baseOffsetY: 0, localCenterY: 6, isRound: true };
    }
    if (idOrVariant === 'xmas_sleigh') {
      return { widthPx: 224, depthPx: 158, baseOffsetY: 0, localCenterY: 6 };
    }
    if (idOrVariant === 'lotus_pond' || idOrVariant === 'gazebo') {
      return { widthPx: 196, depthPx: 156, baseOffsetY: 0, localCenterY: 6, isRound: true };
    }
    return { widthPx: 196, depthPx: 140, baseOffsetY: 0, localCenterY: 6 };
  }
  switch (idOrVariant) {
    case 'house':
      return { widthPx: 224, depthPx: 164, baseOffsetY: 85, localCenterY: 16 };
    case 'zoo':
      return { widthPx: 276, depthPx: 196, baseOffsetY: 65, localCenterY: 2 };
    case 'church':
      return { widthPx: 244, depthPx: 174, baseOffsetY: 65, localCenterY: 6 };
    case 'flea_market':
      return { widthPx: 224, depthPx: 160, baseOffsetY: 65, localCenterY: 10 };
    case 'eng_park':
      return { widthPx: 214, depthPx: 214, baseOffsetY: 70, localCenterY: 0, isRound: true };
    case 'fountain_plaza':
      return { widthPx: 298, depthPx: 298, baseOffsetY: 0, localCenterY: 0, isRound: true };
    case 'reading_corner':
      return { widthPx: 244, depthPx: 156, baseOffsetY: 0, localCenterY: 0 };
    case 'soccer':
      return { widthPx: 380, depthPx: 244, baseOffsetY: 0, localCenterY: 0 };
    case 'parking_lot':
      return { widthPx: 290, depthPx: 190, baseOffsetY: 0, localCenterY: 0 };
    case 'magic_portal':
      return { widthPx: 188, depthPx: 188, baseOffsetY: 0, localCenterY: 0, isRound: true };
    case 'coffee_shop':
      return { widthPx: 224, depthPx: 160, baseOffsetY: 65, localCenterY: 10 };
    default:
      // All standard shop buildings (supermarket, cross_world, pet_shop, arcade, lab, english_center, fashion, salon, mini_garage, coffee_shop)
      return { widthPx: 224, depthPx: 160, baseOffsetY: 65, localCenterY: 10 };
  }
}

export function getLocationVisualCenter(loc: Pick<NavDestination, 'id' | 'x' | 'y'>): { x: number; y: number } {
  const fp = getBuildingFootprint(loc.id, 'functional');
  return { x: loc.x, y: loc.y - fp.baseOffsetY };
}

export function getLocationEntrancePos(loc: Pick<NavDestination, 'id' | 'x' | 'y' | 'rotY'>): { x: number; y: number } {
  const fp = getBuildingFootprint(loc.id, 'functional');
  if (!fp.baseOffsetY) return { x: loc.x, y: loc.y };
  const rotY = loc.rotY || 0;
  const cx = loc.x;
  const cy = loc.y - fp.baseOffsetY;
  return {
    x: Math.round(cx + Math.sin(rotY) * fp.baseOffsetY),
    y: Math.round(cy + Math.cos(rotY) * fp.baseOffsetY)
  };
}

export interface WorldBoxShape {
  cx: number;
  cy: number;
  widthPx: number;
  depthPx: number;
  rotY: number;
  isRound?: boolean;
}

export function getBuildingWorldBox(
  centerX: number,
  centerY: number,
  spec: BuildingFootprintSpec,
  rotY = 0
): WorldBoxShape {
  const shiftCx = centerX + Math.sin(rotY) * spec.localCenterY;
  const shiftCy = centerY + Math.cos(rotY) * spec.localCenterY;
  return {
    cx: shiftCx,
    cy: shiftCy,
    widthPx: spec.widthPx,
    depthPx: spec.depthPx,
    rotY,
    isRound: spec.isRound
  };
}

export function doWorldShapesOverlap(a: WorldBoxShape, b: WorldBoxShape, padPx = 0): boolean {
  const hwA = a.widthPx / 2 + padPx;
  const hdA = a.depthPx / 2 + padPx;
  const hwB = b.widthPx / 2 + padPx;
  const hdB = b.depthPx / 2 + padPx;

  // Quick broadphase circle reject
  const rA = Math.hypot(hwA, hdA);
  const rB = Math.hypot(hwB, hdB);
  const dist = Math.hypot(a.cx - b.cx, a.cy - b.cy);
  if (dist >= rA + rB) return false;

  if (a.isRound && b.isRound) {
    return dist < hwA + hwB;
  }

  // Separating Axis Theorem (SAT) on the 4 face normals (2 from a, 2 from b)
  const getAxes = (rotY: number) => {
    const c = Math.cos(rotY);
    const s = Math.sin(rotY);
    // Right axis = (c, -s), Front axis = (s, c) matching Three.js g.rotation.y
    return [
      { ux: c, uy: -s },
      { ux: s, uy: c }
    ];
  };

  const axesA = getAxes(a.rotY);
  const axesB = getAxes(b.rotY);
  const allAxes = [...axesA, ...axesB];
  const dx = b.cx - a.cx;
  const dy = b.cy - a.cy;

  for (const ax of allAxes) {
    const centerProj = Math.abs(dx * ax.ux + dy * ax.uy);
    const projA = a.isRound
      ? hwA
      : hwA * Math.abs(axesA[0].ux * ax.ux + axesA[0].uy * ax.uy) +
        hdA * Math.abs(axesA[1].ux * ax.ux + axesA[1].uy * ax.uy);
    const projB = b.isRound
      ? hwB
      : hwB * Math.abs(axesB[0].ux * ax.ux + axesB[0].uy * ax.uy) +
        hdB * Math.abs(axesB[1].ux * ax.ux + axesB[1].uy * ax.uy);
    if (centerProj >= projA + projB) return false;
  }
  return true;
}

export function doesWorldShapeHitRoadOrFence(
  shape: WorldBoxShape,
  rawTheme?: unknown
): { hitRoad: boolean; hitFence: boolean; hitWater: boolean } {
  const cfg = getTerrainLayoutConfig(rawTheme);
  const hw = shape.isRound
    ? shape.widthPx / 2
    : (Math.abs(Math.cos(shape.rotY)) * shape.widthPx + Math.abs(Math.sin(shape.rotY)) * shape.depthPx) / 2;
  const hd = shape.isRound
    ? shape.depthPx / 2
    : (Math.abs(Math.sin(shape.rotY)) * shape.widthPx + Math.abs(Math.cos(shape.rotY)) * shape.depthPx) / 2;
  const hitFence =
    shape.cy - hd < MAP_FENCE_Y ||
    shape.cy + hd > STREET_WORLD.height - 15 ||
    shape.cx - hw < 15 ||
    shape.cx + hw > STREET_WORLD.width - 15;

  const hitHRoad = cfg.hRoads.some((r) => {
    const x1 = r.xStart ?? 0;
    const x2 = r.xEnd ?? STREET_WORLD.width;
    return doWorldShapesOverlap(shape, {
      cx: (x1 + x2) / 2,
      cy: (r.swTop + r.swBot) / 2,
      widthPx: x2 - x1,
      depthPx: r.swBot - r.swTop,
      rotY: 0
    });
  });

  const hitVRoad = cfg.vRoads.some((vr) => {
    const y1 = vr.yStart ?? MAP_FENCE_Y;
    const y2 = vr.yEnd ?? STREET_WORLD.height;
    return doWorldShapesOverlap(shape, {
      cx: (vr.swLeft + vr.swRight) / 2,
      cy: (y1 + y2) / 2,
      widthPx: vr.swRight - vr.swLeft,
      depthPx: y2 - y1,
      rotY: 0
    });
  });

  let hitRoundabout = false;
  if (cfg.roundabout) {
    const { cx, cy, innerSwR, outerSwR } = cfg.roundabout;
    const shapeR = Math.hypot(hw, hd) * 0.85;
    const dist = Math.hypot(shape.cx - cx, shape.cy - cy);
    if (dist + shapeR > innerSwR && dist - shapeR < outerSwR) {
      hitRoundabout = true;
    }
  }

  let hitWater = false;
  if (cfg.lake) {
    const { cx, cy, lakeRx, lakeRy, islandRx, islandRy } = cfg.lake;
    // Sample center + 4 edge midpoints
    const pts = [
      [shape.cx, shape.cy],
      [shape.cx - hw * 0.8, shape.cy - hd * 0.8],
      [shape.cx + hw * 0.8, shape.cy - hd * 0.8],
      [shape.cx - hw * 0.8, shape.cy + hd * 0.8],
      [shape.cx + hw * 0.8, shape.cy + hd * 0.8]
    ];
    for (const [px, py] of pts) {
      const outerN = ((px - cx) / lakeRx) ** 2 + ((py - cy) / lakeRy) ** 2;
      const innerN = ((px - cx) / islandRx) ** 2 + ((py - cy) / islandRy) ** 2;
      if (outerN < 1 && innerN > 1) {
        hitWater = true;
        break;
      }
    }
  }

  if (cfg.midRiver && !hitWater) {
    const samplesX = [shape.cx - hw * 0.8, shape.cx, shape.cx + hw * 0.8];
    for (const sx of samplesX) {
      const ry = getRiverCenterYAtX(sx);
      if (Math.abs(shape.cy - ry) < cfg.midRiver.bankHalfW + hd) {
        hitWater = true;
        break;
      }
    }
  }

  return { hitRoad: hitHRoad || hitVRoad || hitRoundabout, hitFence, hitWater };
}

export function getFamilyFirebaseRoot(familyName?: string | null): string {
  const slug = normalizeFamilySlug(familyName);
  return slug === 'b2ks' ? 'b2ks_family_rpg_v16' : `b2ks_family_ns_${slug}`;
}

function sanitizeHexColor(raw: unknown, fallback: string): string {
  const s = typeof raw === 'string' ? raw.trim() : '';
  return /^#[0-9a-fA-F]{6}$/.test(s) ? s.toUpperCase() : fallback;
}

export function normalizeBillboardPanel(
  raw: Partial<BillboardPanelConfig> | undefined | null,
  fallback: BillboardPanelConfig
): BillboardPanelConfig {
  const cleanText = String(raw?.text ?? '').replace(/\s+/g, ' ').trim().slice(0, 140) || fallback.text;
  const cleanHeader = String(raw?.headerText ?? '').replace(/\s+/g, ' ').trim().slice(0, 44);
  const rawFont = Number(raw?.fontSize);
  const fontSize = Number.isFinite(rawFont) ? Math.max(64, Math.min(144, Math.round(rawFont))) : (fallback.fontSize ?? 108);
  const rawSpeed = Number(raw?.scrollSpeed);
  const scrollSpeed = Number.isFinite(rawSpeed)
    ? Math.max(0.4, Math.min(2.5, Math.round(rawSpeed * 10) / 10))
    : (fallback.scrollSpeed ?? 1);
  return {
    text: cleanText,
    headerText: cleanHeader,
    fontSize,
    textColor: sanitizeHexColor(raw?.textColor, fallback.textColor ?? '#FEF08A'),
    bgColor: sanitizeHexColor(raw?.bgColor, fallback.bgColor ?? '#0F172A'),
    borderColor: sanitizeHexColor(raw?.borderColor, fallback.borderColor ?? '#38BDF8'),
    scrollSpeed
  };
}

export function normalizeBillboardSettings(
  raw?: Partial<BillboardSettings> | null,
  legacyText?: string | null
): BillboardSettings {
  const legacyClean = typeof legacyText === 'string' && legacyText.trim() ? legacyText.trim().slice(0, 140) : '';
  const b1Fallback: BillboardPanelConfig = legacyClean
    ? { ...DEFAULT_BILLBOARD_PANEL_1, text: legacyClean }
    : DEFAULT_BILLBOARD_PANEL_1;
  return {
    board1: normalizeBillboardPanel(raw?.board1, b1Fallback),
    board2: normalizeBillboardPanel(raw?.board2, DEFAULT_BILLBOARD_PANEL_2)
  };
}




