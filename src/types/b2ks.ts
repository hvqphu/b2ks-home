export interface LabItemSpec {
  primaryShape: string;
  secondaryTrait?: string | null;
  color: string;
  accent: string;
  isRainbow?: boolean;
  hasWings?: boolean;
  hasWheels?: boolean;
  hasLegs?: boolean;
  hasFishTail?: boolean;
  hasCrown?: boolean;
  hasHalo?: boolean;
  hasFire?: boolean;
  hasBubbles?: boolean;
  hasGlasses?: boolean;
  hasAntenna?: boolean;
  hasStars?: boolean;
  pattern?: string;
  material?: string;
  seed?: number;
  rarity?: string;
  sizeTier?: 'small' | 'medium' | 'large' | 'giant';
  sizeScale?: number;
  wingCount?: 2 | 4;
  wingStyle?: 'feather' | 'angel' | 'dragon' | 'butterfly' | 'cyber';
  hasExhaust?: boolean;
  hasHeadlights?: boolean;
  hasPropeller?: boolean;
  hasCape?: boolean;
}

export interface CustomLabItem {
  id: string;
  category: string;
  isLabItem: boolean;
  name: string;
  icon: string;
  prompt: string;
  desc: string;
  labSpec: LabItemSpec;
  svgMarkup: string;
}

export interface EnglishQuizRecord {
  date: string;
  score: number;
  total: number;
  stars: number;
  ts: number;
  grade?: 4 | 5 | 6 | 7 | 8 | 9;
  unit?: number;
}

export interface EnglishGradeProgress {
  unit: number;
  highScoreStreak: number;
}

export type PetStage = 0 | 1 | 2 | 3 | 4;
export type PetGender = 'male' | 'female';
export type PetVariantId = 'classic' | 'pastel' | 'royal' | 'cosmic' | 'golden';

export interface PetVariantDef {
  id: PetVariantId;
  label: string;
  rarityLabel: string;
  chancePercent: number;
  badgeColor: string;
}

export interface PetAccessoryDef {
  id: string;
  name: string;
  icon: string;
  price: number;
  desc: string;
}

export interface PetStageDef {
  stage: PetStage;
  title: string;
  minXp: number;
  scale: number;
  speedBonus: number;
  starBonus: number;
}

export interface PetSpeciesDef {
  id: string;
  name: string;
  eggName: string;
  eggIcon: string;
  eggPrice: number;
  primaryColor: string;
  accentColor: string;
  statLabel: string;
  desc: string;
  hungerDecayPerMin: number;
  stages: PetStageDef[];
}

export interface PetFoodDef {
  id: string;
  name: string;
  icon: string;
  price: number;
  xpGain: number;
  hungerGain: number;
  desc: string;
}

export interface OwnedPet {
  id: string;
  speciesId: string;
  nickname: string;
  hatched: boolean;
  hatchProgress: number; // 0..100 (100 = ready to hatch / hatched)
  xp: number;
  level: number;
  stage: PetStage;
  hunger: number; // 0..100
  lastFedAt: number;
  obtainedAt: number;
  gender?: PetGender;
  variant?: PetVariantId;
  accessoryId?: string | null;
}

export type BuildingShape = 'classic' | 'modern' | 'pavilion' | 'castle' | 'christmas';

export interface BuildingLayoutOverride {
  x: number;
  y: number;
  shape?: BuildingShape;
  hidden?: boolean;
  rotY?: number;
}

export interface BuildingFootprintSpec {
  widthPx: number;
  depthPx: number;
  baseOffsetY: number;
  localCenterY: number;
  isRound?: boolean;
}

export type DecorativeBuildingVariant =
  | 'apt_tall'
  | 'cafe'
  | 'studio_glass'
  | 'bakery_shop'
  | 'market_corner'
  | 'cottage'
  | 'flower_shop'
  | 'clock_tower'
  | 'gazebo'
  | 'playground'
  | 'lotus_pond'
  | 'xmas_tree'
  | 'xmas_snowman'
  | 'xmas_sleigh'
  | 'parking_lot';

export interface DecorativeBuildingPalette {
  id: string;
  label: string;
  wall: string;
  accent: string;
  roof: string;
}

export interface DecorativeBuildingTemplate {
  id: DecorativeBuildingVariant;
  name: string;
  icon: string;
  desc: string;
  defaultFloors: number;
  defaultPaletteId: string;
}

export interface DecorativeBuildingItem {
  id: string;
  name: string;
  icon: string;
  variant: DecorativeBuildingVariant;
  paletteId: string;
  x: number;
  y: number;
  rotY?: number;
  floors?: number;
}

export interface AdminAnnouncementConfig {
  enabled: boolean;
  title: string;
  content: string;
  updatedAt: number;
  updatedBy?: string;
}

export type MapTerrainTheme = 'classic' | 'low_hills' | 'lake_park' | 'riverside' | 'winding_paths';

export interface MapTerrainThemeDef {
  id: MapTerrainTheme;
  name: string;
  icon: string;
  desc: string;
  previewColor: string;
  accentColor: string;
}

export interface EditableLandmarkItem {
  id: 'leaderboard' | 'billboard_1' | 'billboard_2';
  name: string;
  icon: string;
  x: number;
  y: number;
  rotY: number;
  widthPx: number;
  depthPx: number;
}

export interface NavDestination {
  id: string;
  name: string;
  icon: string;
  category: 'home' | 'shop' | 'learn' | 'play';
  x: number;
  y: number;
  color: string;
  shape?: BuildingShape;
  hidden?: boolean;
  rotY?: number;
}

export type BgmThemeId =
  | 'sunny_town'
  | 'adventure_rpg'
  | 'cozy_lullaby'
  | 'retro_chiptune'
  | 'calm_forest';

export interface BgmThemeDef {
  id: BgmThemeId;
  name: string;
  icon: string;
  desc: string;
  stepMs: number;
  oscType: OscillatorType;
  bassType: OscillatorType;
  melody: number[];
  bass: number[];
  chordType?: OscillatorType;
  chords?: number[][];
  leadDurFactor?: number;
  leadGain?: number;
  bassGain?: number;
  chordGain?: number;
  filterFreq?: number;
  percussion?: ('kick' | 'snare' | 'hat' | 'wood' | null)[];
}

export type WeatherCondition = 'clear' | 'cloudy' | 'rain' | 'thunder' | 'fog' | 'snow';

export interface WeatherInfo {
  condition: WeatherCondition;
  label: string;
  icon: string;
  tempC: number;
  feelsLikeC?: number;
  humidity?: number;
  windKmh: number;
  locationLabel: string;
  isDay: boolean;
  updatedAt: number;
}

export interface SoccerPlayerInput {
  playerId: string;
  dx: number;
  dy: number;
  kickSeq: number;
  kickTx?: number;
  kickTy?: number;
  ts: number;
}

export type PenaltyZoneId = 'TL' | 'BL' | 'C' | 'BR' | 'TR';

export interface PenaltyPickPayload {
  kickIndex: number;
  playerId: string;
  zone: PenaltyZoneId;
  ts: number;
}

export interface ArcadePlayerMeta {
  sessionId: string;
  memberId: string;
  name: string;
  familyName: string;
  familySlug: string;
  role: string;
  outfit?: string;
}

export interface SoccerPlayerMeta {
  sessionId: string;
  memberId: string;
  name: string;
  familyName: string;
  familySlug: string;
  role: string;
  hairStyle: string;
  hairColor: string;
  shirtColor: string;
  shirtPattern: string;
  pantsColor: string;
  pantsStyle: string;
  outfit: string;
}

export type FaceEyeStyle = 'classic' | 'sparkle' | 'happy' | 'cool' | 'lashes' | 'wink';
export type FaceMouthStyle = 'smile' | 'grin' | 'cat' | 'surprised' | 'gentle';
export type FaceCheekStyle = 'blush' | 'freckles' | 'none';
export type FaceAccessoryId = 'none' | 'glasses_round' | 'glasses_cool' | 'mustache' | 'beard_neat';

export interface VisitorPresence {
  sessionId: string;
  homeSlug: string;
  homeFamilyName: string;
  memberId: string;
  name: string;
  role: string;
  x: number;
  y: number;
  dir: string;
  hairStyle: string;
  hairColor: string;
  skinTone?: string;
  eyeStyle?: FaceEyeStyle;
  eyeColor?: string;
  mouthStyle?: FaceMouthStyle;
  cheekStyle?: FaceCheekStyle;
  faceAccessory?: FaceAccessoryId;
  shirtColor: string;
  shirtPattern: string;
  pantsColor: string;
  pantsStyle: string;
  outfit: string;
  speech?: { text: string; isEng: boolean; expiresAt: number } | null;
  activePet?: OwnedPet | null;
  activeVehicle?: GarageVehicleConfig | null;
  isDrivingVehicle?: boolean;
  altitude?: number;
  ts: number;
}

export interface VisitorMessage {
  id: string;
  channelId: string;
  worldSlug: string;
  fromSessionId: string;
  fromName: string;
  fromFamilyName: string;
  fromHomeSlug: string;
  fromRole?: string;
  toSessionId?: string | null;
  toName?: string;
  toFamilyName?: string;
  text: string;
  ts: number;
}

export interface RemoteNeighborhoodActor {
  sessionId: string;
  memberId: string;
  kind: 'visitor' | 'host';
  isHost: boolean;
  name: string;
  displayName: string;
  familyName: string;
  homeSlug: string;
  role: string;
  x: number;
  y: number;
  dir: string;
  hairStyle: string;
  hairColor: string;
  skinTone?: string;
  eyeStyle?: FaceEyeStyle;
  eyeColor?: string;
  mouthStyle?: FaceMouthStyle;
  cheekStyle?: FaceCheekStyle;
  faceAccessory?: FaceAccessoryId;
  shirtColor: string;
  shirtPattern: string;
  pantsColor: string;
  pantsStyle: string;
  outfit: string;
  speech?: { text: string; isEng: boolean; expiresAt: number } | null;
  activePet?: OwnedPet | null;
  activeVehicle?: GarageVehicleConfig | null;
  isDrivingVehicle?: boolean;
  altitude?: number;
  ts: number;
}

export interface VisitingWorldState {
  visitSlug: string;
  visitFamilyName: string;
  visitFbRoot: string;
  enteredAt: number;
  hostHouse: { plotIndex: number; style: string };
  hostBuildingLayouts: Record<string, BuildingLayoutOverride>;
  hostDecorativeBuildings: DecorativeBuildingItem[];
  hostDecorativeBuildingsUpdatedAt: number;
  hostBillboards: BillboardSettings;
  hostMapTheme?: MapTerrainTheme;
  hostFleaMarketListings?: FleaMarketListing[];
  hostMembers: Member[];
  hostPosMap?: Record<
    string,
    {
      x: number;
      y: number;
      dir?: string;
      scene?: string;
      speech?: { text: string; isEng: boolean; expiresAt: number } | null;
      activeVehicle?: GarageVehicleConfig | null;
      isDrivingVehicle?: boolean;
      altitude?: number;
      ts?: number;
    }
  >;
  hostPosTimestamps: Record<string, number>;
}

export interface SoccerOnlineRoom {
  status: 'idle' | 'lobby' | 'playing' | 'finished';
  rev?: number;
  matchId?: string;
  modeKind?: 'penalty' | 'realtime';
  hostId: string;
  p1Id: string;
  p1Name: string;
  p2Id: string | null;
  p2Name: string | null;
  playerMeta?: Record<string, SoccerPlayerMeta>;
  p1Goals: number;
  p2Goals: number;
  timeLeft: number;
  p1x: number;
  p1y: number;
  p1Dir: string;
  p1Moving: boolean;
  p2x: number;
  p2y: number;
  p2Dir: string;
  p2Moving: boolean;
  bx: number;
  by: number;
  bvx: number;
  bvy: number;
  goalBannerText: string;
  goalBannerUntil: number;
  readyMap?: Record<string, boolean>;
  phase?: 'choosing' | 'animating';
  kickIndex?: number;
  maxKicks?: number;
  p1History?: ('G' | 'M')[];
  p2History?: ('G' | 'M')[];
  turnDeadlineAt?: number;
  animStartedAt?: number;
  lastShotZone?: PenaltyZoneId | null;
  lastSaveZone?: PenaltyZoneId | null;
  lastResult?: 'goal' | 'saved' | null;
  lastShooterId?: string | null;
  shotLockedBy?: string | null;
  saveLockedBy?: string | null;
  updatedAt: number;
}

export type AchievementId =
  | 'first_task'
  | 'tasks_10'
  | 'tasks_50'
  | 'tasks_100'
  | 'eng_words_50'
  | 'eng_words_200'
  | 'eng_words_500'
  | 'eng_quiz_perfect'
  | 'eng_quiz_10'
  | 'speak_first'
  | 'speak_95'
  | 'speak_lv3'
  | 'speak_lv5'
  | 'comic_5'
  | 'pet_first'
  | 'zoo_10';

export type AchievementCategory = 'tasks' | 'english' | 'world';

export interface AchievementDef {
  id: AchievementId;
  title: string;
  description: string;
  icon: string;
  category: AchievementCategory;
  color: string;
  target: number;
}

export type SpeakingLevel = 1 | 2 | 3 | 4 | 5;

export interface SpeakingBankQuestion {
  id: string;
  level: SpeakingLevel;
  topic: string;
  sentence: string;
  meaningVi: string;
  custom?: boolean;
}

export type SpeakingSentence = SpeakingBankQuestion;

export interface SpeakingAttemptRecord {
  date?: string;
  sentenceId?: string;
  sentence: string;
  spoken?: string;
  accuracy: number;
  level: number;
  stars: number;
  npcName?: string;
  ts: number;
}

export type RobotSkinId = 'doraemon' | 'doraemi' | 'gundam' | 'walle';

export interface RobotReminderItem {
  id: string;
  text: string;
  startAt: number;
  endAt: number;
  createdBy: string;
  createdAt?: number;
}

export type RobotReminder = RobotReminderItem;

export interface HelperRobotConfig {
  skin: RobotSkinId;
  reminders: RobotReminderItem[];
  updatedAt: number;
}

export interface ForeignNpcState {
  id: 'npc_alex' | 'npc_emma';
  name: string;
  gender: 'male' | 'female';
  x: number;
  y: number;
  dir: string;
  waypointIdx: number;
  isPaused: boolean;
  isMoving: boolean;
  facingYaw: number;
  speechText: string;
}

export interface HelperRobotRenderItem {
  childId: string;
  childName: string;
  skin: RobotSkinId;
  scene: 'neighborhood' | 'house' | 'private_room';
  privateRoomId?: string | null;
  x: number;
  y: number;
  isFollowing: boolean;
  isMoving?: boolean;
  reminderText: string;
  facingYaw: number;
}

export type GaragePartSlot = 'chassis' | 'body' | 'wheels' | 'engine' | 'addon';
export type GaragePartCompat = 'scooter' | 'car' | 'flying' | 'both' | 'all';

export interface GaragePartDef {
  id: string;
  slot: GaragePartSlot;
  name: string;
  icon: string;
  price: number;
  desc: string;
  styleTag: string;
  compat?: GaragePartCompat;
  wheelCount?: 0 | 2 | 4;
  speedBonus?: number;
  wheelRadius?: number;
  enclosed?: boolean;
  lengthFactor?: number;
  seatHeight?: number;
}

export interface GarageVehicleConfig {
  id: string;
  name: string;
  vehicleType?: 'car' | 'scooter' | 'flying';
  chassisId: string;
  bodyId: string;
  wheelsId: string;
  engineId: string;
  addonId: string;
  primaryColor: string;
  accentColor: string;
  chassisColor?: string;
  bodyColor?: string;
  wheelsColor?: string;
  engineColor?: string;
  addonColor?: string;
  lengthScale: number;
  heightScale: number;
  wheelScale: number;
  energyPct?: number;
  createdAt: number;
}

export interface DeployedGarageVehicle {
  vehicleId: string;
  ownerMemberId: string;
  ownerName?: string;
  config: GarageVehicleConfig;
  x: number;
  y: number;
  yaw: number;
  altitude?: number;
  deployedAt: number;
  parkedLotId?: string | null;
  parkedSlotIndex?: number | null;
  isCharging?: boolean;
  chargeProgressPct?: number;
  chargeRemainingSec?: number;
  speechBubble?: { text: string; expiresAt: number } | null;
}

export type DrivingViewMode = 'third_person' | 'first_person' | 'free_3d';

export interface DrivingHudSnapshot {
  hasDeployedVehicle: boolean;
  deployedVehiclesCount?: number;
  maxDeployedVehicles?: number;
  deployedVehicleId: string | null;
  deployedVehicleIds?: string[];
  deployedVehicleName: string;
  nearbyVehicleId?: string | null;
  nearbyVehicleName?: string;
  nearbyVehicleOwnerName?: string;
  nearbyVehicleOwnerMatch?: boolean;
  energyPct: number;
  energyRemainingSec: number;
  isCharging: boolean;
  chargeProgressPct: number;
  chargeRemainingSec: number;
  chargeCostStars: number;
  chargeDurationSec: number;
  chargeFullCostStars: number;
  chargeFullDurationSec: number;
  isDriving: boolean;
  isNearDeployedVehicle: boolean;
  viewMode: DrivingViewMode;
  throttlePct: number;
  speedKmh: number;
  isScooter: boolean;
  isFlying?: boolean;
  isAirborne?: boolean;
  altitudeM?: number;
  maxAltitudeM?: number;
  hitCount?: number;
  peopleHitCount?: number;
  vehicleHitCount?: number;
}

export interface Member {
  id: string;
  name: string;
  age?: number;
  role: string;
  points: number;
  hairStyle: string;
  hairColor: string;
  skinTone?: string;
  eyeStyle?: FaceEyeStyle;
  eyeColor?: string;
  mouthStyle?: FaceMouthStyle;
  cheekStyle?: FaceCheekStyle;
  faceAccessory?: FaceAccessoryId;
  shirtColor: string;
  shirtPattern: string;
  pantsColor: string;
  pantsStyle: string;
  outfit: string;
  inventory: string[];
  vouchers: string[];
  roomUnlocked: boolean;
  roomWall: string;
  roomDecor: { id: string; icon: string; x: number; y: number }[];
  roomSlots?: Record<string, string>;
  roomSlotSpecs?: Record<string, CustomLabItem>;
  roomDecorSpecs?: Record<string, CustomLabItem>;
  inventoryConsumedMigrated?: boolean;
  customLabItems?: CustomLabItem[];
  unlockedZooAnimals?: string[];
  englishQuizHistory?: EnglishQuizRecord[];
  englishProgress?: Record<number, EnglishGradeProgress>;
  unlockedAchievements?: Array<{ id: AchievementId; unlockedAt: number }>;
  englishWordsUsed?: string[];
  completedTaskCount?: number;
  speakingLevel?: number;
  speakingStreak?: number;
  speakingHistory?: SpeakingAttemptRecord[];
  bibleProgress?: BibleQuizProgress;
  coffeeShopProgress?: CoffeeShopProgress;
  helperRobot?: HelperRobotConfig;
  pets?: OwnedPet[];
  activePetId?: string | null;
  petFoodInventory?: Record<string, number>;
  petAccessories?: string[];
  ownedGarageParts?: string[];
  garageVehicles?: GarageVehicleConfig[];
  parkedVehicleSlots?: Record<string, number | string>;
  activeVehicleId?: string | null;
  isDrivingVehicle?: boolean;
  altitude?: number;
  memberUpdatedAt?: number;
  positionResetAt?: number;
  nameUpdatedAt?: number;
  pointsUpdatedAt?: number;
  adminPointsUpdatedAt?: number;
  appliedPayoutIds?: string[];
  englishChatStats?: {
    date: string;
    count: number;
    lastRewardAt: number;
    recentPhrases: string[];
  };
  comicReadStats?: {
    date: string;
    count: number;
    lastReadAt: number;
    completedIds: string[];
  };
  scene: 'neighborhood' | 'house' | 'private_room';
  privateRoomId?: string | null;
  x: number;
  y: number;
  dir: string;
  speech: { text: string; isEng: boolean; expiresAt: number } | null;
  tvSecondsUsedToday?: number;
  tvBonusSecondsToday?: number;
  tvLastDate?: string;
}

export interface TaskItem {
  id: number;
  type: 'chore' | 'homework' | 'family_quest';
  title: string;
  creatorId: string;
  assigneeId: string;
  participantIds?: string[];
  progressMap?: Record<string, 'pending' | 'done'>;
  reward: number;
  status: 'pending' | 'submitted' | 'completed';
  createdAt: number;
  completedAt: number | null;
  deadline?: number | null;
  submittedAt?: number | null;
  parentFile?: string | null;
  parentFileName?: string;
  childFile?: string | null;
  childFileName?: string;
  childNote?: string;
  grade?: number | null;
}

export interface CrossWorldItem {
  id: string;
  name: string;
  icon: string;
  category: 'money' | 'privilege';
  pointsCost: number;
  realValue: string;
  quantity: number;
}

export interface CrossWorldRequest {
  id: string;
  childId: string;
  childName: string;
  itemId: string;
  itemName: string;
  itemIcon: string;
  pointsCost: number;
  realValue: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: number;
  approvedAt?: number | null;
  approvedBy?: string | null;
}

export interface FleaMarketListing {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerHomeSlug?: string;
  sellerFamilyName?: string;
  itemId: string;
  itemName: string;
  itemIcon: string;
  itemDesc: string;
  itemKind: 'inventory' | 'lab' | 'vehicle';
  labItemData?: CustomLabItem | null;
  vehicleData?: GarageVehicleConfig | null;
  price: number;
  createdAt: number;
}

export interface FleaMarketPayoutRecord {
  id: string;
  listingId: string;
  sellerId: string;
  sellerName: string;
  sellerHomeSlug?: string;
  sellerFamilyName?: string;
  buyerId: string;
  buyerName: string;
  buyerFamilyName: string;
  buyerHomeSlug: string;
  itemName: string;
  itemIcon: string;
  amount: number;
  ts: number;
}

export interface PlayerFeedbackItem {
  id: string;
  familyName: string;
  familySlug: string;
  memberId: string;
  memberName: string;
  memberRole: string;
  category: 'bug' | 'feature' | 'praise' | 'other';
  message: string;
  createdAt: number;
  readByAdmin?: boolean;
}

export interface ActivityLogEntry {
  id: string;
  memberId: string;
  memberName: string;
  action:
    | 'task_done'
    | 'quest_part'
    | 'quiz_done'
    | 'speaking_done'
    | 'bible_done'
    | 'achievement_unlock'
    | 'achievement_unlocked'
    | 'cross_world'
    | 'flea_market'
    | 'zoo_unlock'
    | 'pet_adopt'
    | 'pet_evolve'
    | 'gift_points'
    | 'admin_points'
    | 'read_comic'
    | 'coffee_work'
    | 'member_add'
    | 'member_remove'
    | 'member_reset_pos';
  detail: string;
  taskId?: number;
  pointsDelta?: number;
  ts: number;
}

export type ActivityConfigId =
  | 'english_chat'
  | 'eat'
  | 'sleep'
  | 'park_rest'
  | 'english_quiz_per_correct'
  | 'english_quiz_high_bonus'
  | 'homework_high_bonus'
  | 'read_comic'
  | 'bible_quiz'
  | 'coffee_shop_work';

export interface ActivityConfigItem {
  id: ActivityConfigId;
  label: string;
  desc: string;
  reward: number;
  enabled: boolean;
  cooldownMs?: number;
  maxPerDay?: number;
  unitLabel?: string;
}

export interface EnglishQuestion {
  id: string;
  cat: 'grammar' | 'vocab';
  grade?: 4 | 5 | 6 | 7 | 8 | 9;
  unit?: number;
  unitTitle?: string;
  q: string;
  opts: [string, string, string, string];
  ans: number;
  exp: string;
  custom?: boolean;
}

export type BibleQuestionCategory = 'fact' | 'image' | 'verse' | 'parable';

export interface BibleQuestion {
  id: string;
  category: BibleQuestionCategory;
  visualId?: string;
  q: string;
  opts: [string, string, string, string];
  ans: 0 | 1 | 2 | 3;
  bookEn: string;
  bookVi: string;
  ref: string;
  verseEn: string;
  verseVi: string;
  custom?: boolean;
}

export interface BibleQuizAnsweredEntry {
  questionId: string;
  answeredAt: number;
  starsEarned: number;
  bookEn?: string;
  bookVi?: string;
  ref?: string;
}

export interface BibleQuizProgress {
  correctCounts: Record<string, number>;
  answeredCorrectIds?: string[];
  answeredHistory?: Record<string, BibleQuizAnsweredEntry>;
  dailyDate?: string;
  dailyRewardCount?: number;
  dailyStarsEarned?: number;
  streak: number;
  totalCorrect: number;
  totalAnswered: number;
  updatedAt?: number;
  resetAt?: number;
}

export interface CoffeeShopProgress {
  level: number;
  xp: number;
  totalOrders: number;
  perfectOrders: number;
  dailyDate?: string;
  dailyRewardCount?: number;
  dailyStarsEarned?: number;
  updatedAt?: number;
}

export type CoffeeIngredientId =
  | 'cup'
  | 'plate'
  | 'espresso'
  | 'water'
  | 'milk'
  | 'foam'
  | 'matcha'
  | 'choco'
  | 'caramel'
  | 'ice'
  | 'pastry'
  | 'butter'
  | 'cream';

export interface CoffeeMenuItem {
  id: string;
  nameVi: string;
  nameEn: string;
  category: 'coffee' | 'tea' | 'pastry';
  icon: string;
  accentColor: string;
  price: number;
  ingredients: CoffeeIngredientId[];
  tagline: string;
}

export type CoffeeWorkStage = 'order' | 'cashier' | 'brew' | 'deliver';

export interface CoffeeTableSlot {
  id: number;
  label: string;
  zone: 'indoor' | 'patio';
  xPct: number;
  yPct: number;
  umbrellaColor?: string;
}

export interface CoffeeCustomerOrder {
  orderId: string;
  customerName: string;
  customerAvatar: string;
  customerColor: string;
  customerStyleId?: string;
  companionStyleIds?: string[];
  tableId: number;
  items: Array<{ menuId: string; qty: number }>;
  totalPrice: number;
  cashGiven: number;
  changeDue: number;
  moodLine: string;
}

export interface CoffeeOrderSubmitResult {
  ok: boolean;
  awarded: number;
  baseAwarded: number;
  perfectBonus: number;
  dailyCapReached: boolean;
  dailyRewardCount: number;
  dailyMaxPerDay: number;
  dailyStarsEarned: number;
  newXp: number;
  newLevel: number;
  leveledUp: boolean;
  levelTitle: string;
  msg: string;
}

export interface ZooAnimal {
  id: string;
  nameEn: string;
  nameVi: string;
  wikiTitle: string;
  ecosystem: string;
  emoji: string;
  unlockCost: number;
  description: string;
}

export interface BillboardPanelConfig {
  text: string;
  headerText?: string;
  fontSize?: number;
  textColor?: string;
  bgColor?: string;
  borderColor?: string;
  scrollSpeed?: number;
}

export interface BillboardSettings {
  board1: BillboardPanelConfig;
  board2: BillboardPanelConfig;
}

export interface B2KSState {
  currentUserId: string;
  familyName?: string;
  familyNameUpdatedAt?: number;
  gamePassword?: string;
  gamePasswordUpdatedAt?: number;
  parentPin: string;
  parentPinUpdatedAt: number;
  updatedAt: number;
  familyMessages: unknown[];
  house: { plotIndex: number; style: string };
  houseUpdatedAt?: number;
  buildingLayouts?: Record<string, BuildingLayoutOverride>;
  buildingLayoutsUpdatedAt?: number;
  decorativeBuildings?: DecorativeBuildingItem[];
  decorativeBuildingsInitialized?: boolean;
  decorativeBuildingsUpdatedAt?: number;
  billboardText?: string;
  billboardUpdatedAt?: number;
  billboards?: BillboardSettings;
  billboardsUpdatedAt?: number;
  mapTheme?: MapTerrainTheme;
  mapThemeUpdatedAt?: number;
  allowVisitors?: boolean;
  visitorPasscode?: string;
  visitorSettingsUpdatedAt?: number;
  bgmTheme?: BgmThemeId;
  members: Member[];
  tasks: TaskItem[];
  tasksUpdatedAt?: number;
  crossWorldItems: CrossWorldItem[];
  crossWorldRequests: CrossWorldRequest[];
  fleaMarketListings: FleaMarketListing[];
  activityLogs: ActivityLogEntry[];
  activityConfigs?: Record<ActivityConfigId, ActivityConfigItem>;
  activityConfigsUpdatedAt?: number;
  dailyParentAllowance?: number;
  maxParentPoints?: number;
  maxParentPointsUpdatedAt?: number;
  englishQuestions: EnglishQuestion[];
  chatHistory: { sender: string; text: string; isEng: boolean; ts?: number }[];
  lastDailyReset: string;
}

export interface OtherFamilySummary {
  slug: string;
  familyName: string;
  updatedAt: number;
  dailyParentAllowance?: number;
  maxParentPoints?: number;
  allowVisitors?: boolean;
  hasVisitorPasscode?: boolean;
  deleted?: boolean;
  members: Array<{
    id: string;
    name: string;
    role: string;
    age?: number;
    outfit?: string;
    points: number;
    unitLabel?: string;
    speakingLevel?: number;
    achievementCount?: number;
    achievementTotal?: number;
  }>;
}

export interface AdminNeighborhoodRecord {
  slug: string;
  familyName: string;
  updatedAt: number;
  dailyParentAllowance: number;
  maxParentPoints: number;
  memberCount: number;
  kidCount: number;
  parents: Array<{
    id: string;
    name: string;
    role: string;
    points: number;
  }>;
}

export type ActiveReactModal =
  | null
  | 'cross_world'
  | 'flea_market'
  | 'virtual_zoo'
  | 'parental_dashboard'
  | 'comic_library'
  | 'admin_panel'
  | 'achievements'
  | 'speaking_practice'
  | 'church_bible'
  | 'admin_announcement'
  | 'magic_portal'
  | 'feedback'
  | 'settings'
  | 'mini_garage'
  | 'coffee_shop';

export interface B2KSBridge {
  getState: () => B2KSState;
  getCurrentUser: () => Member;
  isParent: (member: Member) => boolean;
  getFirebaseUrl: () => string;
  saveGame: (pushCloud?: boolean) => void;
  updateHUD: () => void;
  showToast: (msg: string) => void;
  requestParentAccess: (cb: () => void) => void;
  playCoin: () => void;
  playClick: () => void;
  playSuccess: () => void;
  playError: () => void;
  triggerConfetti: () => void;
  triggerSpeechBubble: (member: Member, text: string, isEng: boolean) => void;
  logActivity: (entry: Omit<ActivityLogEntry, 'id' | 'ts'>) => void;
  speakEnglish: (text: string, rate?: number) => void;
  speakEnglishWithGender?: (text: string, gender: 'male' | 'female', rate?: number) => void;
  syncEnglishBankToFirebase: (questions: EnglishQuestion[]) => void;
  syncCrossWorldRequestsToFirebase: (reqs: CrossWorldRequest[]) => void;
  syncFleaMarketToFirebase: (listings: FleaMarketListing[]) => void;
  syncActivityLogsToFirebase: (logs: ActivityLogEntry[]) => void;
  findCatalogItem: (id: string) => {
    id: string;
    name: string;
    icon?: string;
    desc?: string;
    category?: string;
    sub?: string;
    labSpec?: LabItemSpec;
    svgMarkup?: string;
  } | null;
  renderItemSVG: (id: string, size?: number) => string;
  openReactModal: (modal: ActiveReactModal) => void;
  closeReactModal: () => void;
  openParentMiniWindow?: () => void;
  getMemberLocationLabel?: (m: Member) => string;
  claimComicReadReward?: (comicId: string, comicTitle: string) => { ok: boolean; awarded: number; msg: string };
  getFamilyName?: () => string;
  setFamilyName?: (name: string) => { ok: boolean; msg: string };
  getResolvedLocations?: (includeHidden?: boolean) => NavDestination[];
  setBuildingLayouts?: (layouts: Record<string, BuildingLayoutOverride>) => void;
  resetBuildingLayouts?: () => void;
  setDecorativeBuildings?: (items: DecorativeBuildingItem[]) => void;
  resetDecorativeBuildings?: () => void;
  getBillboardText?: () => string;
  setBillboardText?: (nextText: string) => { ok: boolean; msg: string };
  getBillboardSettings?: () => BillboardSettings;
  setBillboardSettings?: (nextSettings: BillboardSettings) => { ok: boolean; msg: string };
  setGamePassword?: (nextPw: string) => { ok: boolean; msg: string };
  setParentPin?: (nextPin: string) => { ok: boolean; msg: string };
  updateMemberProfile?: (memberId: string, updates: { name?: string; age?: number; role?: string }) => { ok: boolean; msg: string };
  addMember?: (name: string, role: string, age?: number) => { ok: boolean; msg: string; member?: Member };
  removeMember?: (memberId: string) => { ok: boolean; msg: string };
  resetMemberPosition?: (memberId: string) => { ok: boolean; msg: string };
  resetAllMemberPositions?: () => { ok: boolean; count: number; msg: string };
  fetchOtherFamiliesDirectory?: () => Promise<OtherFamilySummary[]>;
  getBgmTheme?: () => BgmThemeId;
  setBgmTheme?: (themeId: BgmThemeId) => void;
  isAudioMuted?: () => boolean;
  toggleAudioMuted?: () => boolean;
  setAudioTempPaused?: (paused: boolean) => void;
  getNotificationStatus?: () => {
    supported: boolean;
    permission: NotificationPermission | 'unsupported';
    hasServiceWorker: boolean;
    enabled?: boolean;
  };
  requestNotificationPermission?: () => Promise<{ ok: boolean; permission: string; msg: string }>;
  toggleTaskNotifications?: () => Promise<void>;
  openFamilySyncModal?: () => void;
  sendTestNotification?: () => Promise<boolean>;
  setGameUnlocked?: (unlocked: boolean) => void;
  authenticateFamilyLogin?: (familyName: string, enteredPassword: string) => Promise<{ ok: boolean; msg: string; familyName: string }>;
  getLastLoginFamilyName?: () => string;
  getWeatherInfo?: () => WeatherInfo;
  refreshWeather?: (useGeolocation?: boolean) => Promise<WeatherInfo>;
  getMemberPresenceMap?: () => Record<string, { online: boolean; lastSeenAt: number }>;
  getActiveFamilySlug?: () => string;
  isB2KSDad?: () => boolean;
  getGlobalEnglishBank?: () => EnglishQuestion[];
  importEnglishBankQuestions?: (incoming: EnglishQuestion[], mode?: 'merge' | 'replace') => { ok: boolean; added: number; updated: number; total: number; msg: string };
  resetEnglishBankToDefault?: () => { ok: boolean; total: number; msg: string };
  approveFamilyQuest?: (taskId: number) => void;
  evaluateMemberAchievementsById?: (memberId: string) => void;
  getGlobalSpeakingBank?: () => SpeakingBankQuestion[];
  addSpeakingSentence?: (input: { level: SpeakingLevel; topic: string; sentence: string; meaningVi: string }) => { ok: boolean; msg: string };
  deleteSpeakingSentence?: (id: string) => { ok: boolean; msg: string };
  importSpeakingBankSentences?: (incoming: SpeakingBankQuestion[], mode?: 'merge' | 'replace') => { ok: boolean; added: number; updated: number; total: number; msg: string };
  resetSpeakingBankToDefault?: () => { ok: boolean; total: number; msg: string };
  getActiveSpeakingNpc?: () => { id: string; name: string; gender: 'male' | 'female' } | null;
  submitSpeakingResult?: (payload: {
    npcId: string;
    npcName: string;
    npcGender?: 'male' | 'female';
    sentenceId: string;
    sentence?: string;
    targetText?: string;
    spokenText: string;
    accuracy: number;
  }) => {
    accuracy: number;
    awarded: number;
    starsEarned: number;
    passed: boolean;
    newLevel: SpeakingLevel;
    newStreak: number;
    leveledUp: boolean;
    msg: string;
  };
  getGlobalBibleBank?: () => BibleQuestion[];
  addBibleQuestion?: (input: Omit<BibleQuestion, 'id' | 'custom'> & { id?: string }) => { ok: boolean; msg: string; question?: BibleQuestion };
  deleteBibleQuestion?: (id: string) => { ok: boolean; msg: string };
  importBibleBankQuestions?: (incoming: BibleQuestion[], mode?: 'merge' | 'replace') => { ok: boolean; added: number; updated: number; total: number; msg: string };
  resetBibleBankToDefault?: () => { ok: boolean; total: number; msg: string };
  getBibleQuizConfig?: () => { reward: number; maxPerDay: number; enabled: boolean };
  resetMemberBibleProgress?: (memberId: string) => { ok: boolean; msg: string };
  submitBibleAnswer?: (
    questionId: string,
    selectedIndex: number
  ) => {
    correct: boolean;
    awarded: number;
    baseAwarded: number;
    streakBonus: number;
    newStreak: number;
    questionCorrectCount: number;
    retired: boolean;
    alreadyAnswered?: boolean;
    dailyCapReached?: boolean;
    dailyRewardCount?: number;
    dailyMaxPerDay?: number;
    dailyStarsEarned?: number;
    bookEn: string;
    bookVi: string;
    ref: string;
    verseEn: string;
    verseVi: string;
    msg: string;
  };
  getCoffeeShopConfig?: () => { reward: number; maxPerDay: number; enabled: boolean };
  submitCoffeeOrderResult?: (payload: {
    orderId: string;
    customerName: string;
    tableId: number;
    itemCount: number;
    mistakes: number;
    summaryText: string;
  }) => CoffeeOrderSubmitResult;
  getMaxParentPoints?: () => number;
  adminListNeighborhoods?: () => Promise<AdminNeighborhoodRecord[]>;
  adminCreateNeighborhood?: (familyName: string, dadName?: string, momName?: string) => Promise<{ ok: boolean; msg: string; slug?: string }>;
  adminDeleteNeighborhood?: (slug: string) => Promise<{ ok: boolean; msg: string }>;
  adminResetNeighborhoodPasswords?: (slug: string) => Promise<{ ok: boolean; msg: string }>;
  adminAdjustParentAccount?: (
    slug: string,
    payload: { dailyParentAllowance?: number; maxParentPoints?: number; parentPoints?: Record<string, number> }
  ) => Promise<{ ok: boolean; msg: string }>;
  adminSetActivityConfigs?: (configs: Record<ActivityConfigId, ActivityConfigItem>) => Promise<{ ok: boolean; msg: string }>;
  getAdminAnnouncement?: () => AdminAnnouncementConfig;
  setAdminAnnouncement?: (cfg: { enabled: boolean; title: string; content: string }) => Promise<{ ok: boolean; msg: string }>;
  markAdminAnnouncementSeen?: () => void;
  hasUnreadAdminAnnouncement?: () => boolean;
  isVisitingWorld?: () => boolean;
  getVisitingWorld?: () => VisitingWorldState | null;
  enterNeighborhoodPortal?: (targetSlug: string, passcode?: string) => Promise<{ ok: boolean; msg: string }>;
  returnHomeNeighborhood?: (silent?: boolean) => void;
  getVisitorSettings?: () => { allowVisitors: boolean; visitorPasscode: string; visitorSettingsUpdatedAt: number };
  setVisitorSettings?: (settings: { allowVisitors: boolean; visitorPasscode?: string }) => { ok: boolean; msg: string };
  getRemoteNeighborhoodActors?: () => RemoteNeighborhoodActor[];
  getSessionPlayerId?: () => string;
  getMapTheme?: () => MapTerrainTheme;
  setMapTheme?: (theme: MapTerrainTheme) => { ok: boolean; msg: string };
  getResolvedLandmarks?: () => EditableLandmarkItem[];
  getActiveFleaMarketListings?: () => FleaMarketListing[];
  buyFleaMarketListing?: (listing: FleaMarketListing) => Promise<{ ok: boolean; msg: string }>;
  submitPlayerFeedback?: (category: PlayerFeedbackItem['category'], message: string) => Promise<{ ok: boolean; msg: string }>;
  adminListFeedback?: () => Promise<PlayerFeedbackItem[]>;
  adminMarkFeedbackRead?: (id: string, read?: boolean) => Promise<boolean>;
  adminDeleteFeedback?: (id: string) => Promise<boolean>;
  canAccessMiniGarage?: () => boolean;
  canCraftInMiniGarage?: () => boolean;
  canAccessVehicleCollection?: () => boolean;
  buyGaragePart?: (partId: string) => { ok: boolean; msg: string };
  saveGarageVehicle?: (vehicle: GarageVehicleConfig, equipNow?: boolean) => { ok: boolean; msg: string; vehicle?: GarageVehicleConfig };
  deleteGarageVehicle?: (vehicleId: string) => { ok: boolean; msg: string };
  equipGarageVehicle?: (vehicleId: string | null, startDriving?: boolean) => { ok: boolean; msg: string };
  deployGarageVehicleAtGarage?: (vehicleId: string) => { ok: boolean; msg: string };
  storeGarageVehicle?: (vehicleId?: string | null) => { ok: boolean; msg: string };
  getDeployedVehicles?: () => DeployedGarageVehicle[];
  getDeployedVehicleStatus?: () => DrivingHudSnapshot;
  getDrivingViewMode?: () => DrivingViewMode;
  toggleDrivingViewMode?: (targetMode?: DrivingViewMode) => { ok: boolean; mode: DrivingViewMode };
  setDrivingThrottleLevel?: (pct: number) => void;
  setDrivingSteerHold?: (dir: -1 | 0 | 1) => void;
  setDrivingGasHold?: (holding: boolean) => void;
  setDrivingBrakeHold?: (holding: boolean) => void;
  toggleDrivingVehicle?: () => { ok: boolean; driving: boolean; msg: string };
  chargeActiveVehicle?: (vehicleId?: string | null) => { ok: boolean; msg: string };
  honkVehicleHorn?: () => void;
  subscribe: (fn: () => void) => () => void;
}

declare global {
  interface Window {
    B2KS?: B2KSBridge;
    __OPEN_B2KS_MODAL__?: (modal: ActiveReactModal) => void;
    __OPEN_PARENT_MINI__?: () => void;
    __ON_FAMILY_LOGIN_SUCCESS__?: () => void;
    openSmartphoneModal?: (view?: 'home' | 'messenger' | 'tasks' | 'maps' | 'robot', targetId?: string) => void;
    toggleMinimapCollapsed?: () => void;
  }
}
