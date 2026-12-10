import confetti from 'canvas-confetti';
import {
  AchievementId,
  ActivityConfigId,
  ActivityConfigItem,
  ActivityLogEntry,
  ActiveReactModal,
  AdminAnnouncementConfig,
  AdminNeighborhoodRecord,
  B2KSBridge,
  B2KSState,
  BgmThemeId,
  BibleQuestion,
  BibleQuizAnsweredEntry,
  BibleQuizProgress,
  BillboardSettings,
  BuildingLayoutOverride,
  CoffeeShopProgress,
  CrossWorldRequest,
  CustomLabItem,
  DecorativeBuildingItem,
  DeployedGarageVehicle,
  DrivingHudSnapshot,
  DrivingViewMode,
  EnglishGradeProgress,
  EnglishQuestion,
  FaceAccessoryId,
  FaceCheekStyle,
  FaceEyeStyle,
  FaceMouthStyle,
  FleaMarketListing,
  FleaMarketPayoutRecord,
  ForeignNpcState,
  GarageVehicleConfig,
  HelperRobotConfig,
  HelperRobotRenderItem,
  MapTerrainTheme,
  Member,
  NavDestination,
  OtherFamilySummary,
  OwnedPet,
  PenaltyZoneId,
  PetStage,
  PlayerFeedbackItem,
  RemoteNeighborhoodActor,
  RobotReminderItem,
  RobotSkinId,
  SoccerOnlineRoom,
  SoccerPlayerInput,
  SpeakingBankQuestion,
  SpeakingLevel,
  TaskItem,
  VisitingWorldState,
  VisitorMessage,
  VisitorPresence,
  WeatherInfo
} from '../types/b2ks';
import {
  ACTIVITY_RULES,
  APP_UPDATED_AT,
  APP_VERSION,
  BGM_THEME_OPTIONS,
  DAILY_PARENT_ALLOWANCE,
  DEFAULT_ACTIVITY_CONFIGS,
  DEFAULT_BILLBOARD_SETTINGS,
  DEFAULT_BILLBOARD_TEXT,
  DEFAULT_CROSS_WORLD_ITEMS,
  DEFAULT_DECORATIVE_BUILDINGS,
  DEFAULT_ENGLISH_BANK,
  DEFAULT_FIREBASE_URL,
  DEFAULT_MEMBER_AGES,
  DINING_FOOD_PUZZLES,
  ENGLISH_WORDS,
  FACE_ACCESSORY_OPTIONS,
  FACE_CHEEK_STYLES,
  FACE_EYE_COLORS,
  FACE_EYE_STYLES,
  FACE_MOUTH_STYLES,
  FACE_SKIN_TONES,
  FASHION_CATALOG,
  HAIR_COLORS,
  HAIR_STYLES_VISUAL,
  HOUSE_WORLD,
  LEGACY_VOUCHERS,
  MAGIC_PORTAL_POS,
  MAP_TERRAIN_THEMES,
  MAX_PARENT_POINTS,
  NEIGHBORHOOD_LOCATIONS,
  PANTS_VISUAL_OPTIONS,
  PET_ACCESSORY_CATALOG,
  PET_FOOD_CATALOG,
  PET_SHOP_POS,
  PET_SPECIES,
  PET_VARIANT_DEFS,
  PLOTS,
  PRIVATE_ROOM_WORLD,
  ROOM_DECOR_SLOTS,
  SHIRT_VISUAL_OPTIONS,
  SHOP_CATALOG,
  SOCCER_PITCH_POS,
  STREET_WORLD,
  findNearestDrivableRoadPoint,
  findParkingSlotAtPoint,
  findStepOutSpotFromVehicle,
  formatFamilyBrand,
  getAllActiveParkingLots,
  getFamilyFirebaseRoot,
  getLocationEntrancePos,
  getNeighborhoodSurfaceAt,
  getParkingLotSlots,
  getTerrainLayoutConfig,
  isPointInBlockedWater,
  isPointOnSidewalk,
  normalizeBillboardSettings,
  normalizeDecorativeBuildings,
  normalizeFamilySlug,
  normalizeMapTerrainTheme,
  resolveEditableLandmarks,
  resolveNeighborhoodLocations
} from './constants';
import { getBaristaLevelInfo } from './coffeeShopData';
import {
  GARAGE_MAX_SAVED_VEHICLES,
  GARAGE_PARTS_BY_ID,
  VEHICLE_ENERGY_DRAIN_PER_SEC,
  VEHICLE_ENERGY_FULL_SECONDS,
  getActiveMemberVehicle,
  getGarageRolloutStatus,
  getVehicleChargeSpec,
  getVehicleEnergyPct,
  getVehicleStats,
  isFlyingVehicle,
  isGarageConfigCompatible,
  isScooterVehicle,
  normalizeGarageVehicleConfig,
  reconcileGarageVehicleLists
} from './garageSystem';
import {
  CURRICULUM_BANK_VERSION,
  getGlobalSuccessUnitTitle
} from './englishCurriculum';
import {
  BIBLE_BANK_VERSION,
  DEFAULT_BIBLE_BANK,
  normalizeBibleQuestionsList,
  resolveVietnameseBookName
} from './bibleQuizData';
import {
  buildLabSVGMarkup,
  getLabItemCanvasImage,
  isValidEnglishLabPrompt,
  LAB_SIZE_TIERS,
  LabSizeTier,
  parsePromptToLabSpec,
  RANDOM_LAB_IDEAS
} from './inventionLab';
import {
  computePetStageFromXp,
  getActivePet,
  getMemberPetBonuses,
  getNextStageRequirement,
  getPetAccessoryDef,
  getPetFoodDef,
  getPetLevelFromXp,
  getPetResolvedColors,
  getPetSpecies,
  getPetStageBadgeLabel,
  getPetVariantDef,
  renderPetArtSVG,
  rollPetHatchTraits
} from './petSystem';
import {
  renderFashionItemPreviewMini,
  renderHairIconSVG,
  renderItemIllustrationSVG,
  renderPantsIconSVG,
  renderShirtIconSVG
} from './svgHelpers';
import {
  drawDetailedChibiOnContext,
  drawNeighborhoodMinimap,
  HouseRoomDef,
  LightingInfo,
  MinimapOrientationMode,
  MinimapPinHit,
  StreetCar
} from './worldRenderer';
import { ARCADE_GAME_CATALOG, createArcadeEngine } from './arcadeEngine';
import { createSoccerMiniGame } from './soccerGame';
import { fetchLiveWeatherInfo, getCachedWeatherInfo } from './weatherService';
import { createB2KS3DController } from './game.js';
import {
  ACHIEVEMENT_CATALOG,
  DEFAULT_SPEAKING_BANK,
  ROBOT_SKIN_OPTIONS,
  SPEAKING_BANK_VERSION,
  evaluateMemberAchievements,
  extractEnglishWords,
  getTotalCompletedTasksForMember,
  scoreSpeakingPronunciation
} from './speakingAndAchievements';

let initialized = false;

export function initB2KSGameEngine() {
  if (initialized) return;
  initialized = true;

  if (typeof CanvasRenderingContext2D !== 'undefined' && !CanvasRenderingContext2D.prototype.roundRect) {
    CanvasRenderingContext2D.prototype.roundRect = function (x: number, y: number, w: number, h: number, r: number | number[] = 0) {
      const radius = Array.isArray(r) ? (r[0] || 0) : r;
      const rad = Math.max(0, Math.min(radius, Math.abs(w) / 2, Math.abs(h) / 2));
      this.moveTo(x + rad, y);
      this.arcTo(x + w, y, x + w, y + h, rad);
      this.arcTo(x + w, y + h, x, y + h, rad);
      this.arcTo(x, y + h, x, y, rad);
      this.arcTo(x, y, x + w, y, rad);
      this.closePath();
      return this;
    };
  }

  const subscribers = new Set<() => void>();
  const notifySubscribers = () => {
    subscribers.forEach((fn) => {
      try {
        fn();
      } catch {
        // ignore listener error
      }
    });
  };

  /* ==================== 1. AUDIO ENGINE & CONFETTI & SPEECH ==================== */
  const AudioEngine = {
    ctx: null as AudioContext | null,
    isMuted: localStorage.getItem('b2ks_bgm_muted') === '1',
    tempPaused: false,
    themeId: (localStorage.getItem('b2ks_bgm_theme') as BgmThemeId) || 'sunny_town',
    bgmTimer: null as number | null,
    noteIndex: 0,
    noiseBuffer: null as AudioBuffer | null,
    getActiveTheme() {
      return BGM_THEME_OPTIONS.find((t) => t.id === this.themeId) || BGM_THEME_OPTIONS[0];
    },
    setTempPaused(paused: boolean) {
      this.tempPaused = Boolean(paused);
    },
    init() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          this.startBGM();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    },
    setTheme(nextThemeId: BgmThemeId) {
      const valid = BGM_THEME_OPTIONS.find((t) => t.id === nextThemeId);
      if (!valid) return;
      this.themeId = valid.id;
      this.noteIndex = 0;
      localStorage.setItem('b2ks_bgm_theme', valid.id);
      if (this.bgmTimer) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
      if (this.ctx) this.startBGM();
    },
    toggleMute(): boolean {
      this.init();
      this.isMuted = !this.isMuted;
      localStorage.setItem('b2ks_bgm_muted', this.isMuted ? '1' : '0');
      const btn = document.getElementById('audio-toggle-btn');
      if (btn) btn.innerText = this.isMuted ? '🔇 Tắt' : '🔊 Nhạc';
      return this.isMuted;
    },
    playTone(freq: number, type: OscillatorType = 'sine', duration = 0.1, vol = 0.08) {
      if (this.isMuted || !this.ctx || freq <= 0) return;
      try {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        gain.gain.setValueAtTime(vol, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start();
        osc.stop(this.ctx.currentTime + duration);
      } catch {
        // ignore audio context error
      }
    },
    playBgmVoice(freq: number, type: OscillatorType, duration: number, vol: number, filterFreq?: number) {
      if (this.isMuted || this.tempPaused || !this.ctx || freq <= 0) return;
      try {
        const t0 = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, t0);
        gain.gain.setValueAtTime(0.0005, t0);
        gain.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.014, duration * 0.18));
        gain.gain.exponentialRampToValueAtTime(0.0006, t0 + duration);
        if (filterFreq && filterFreq > 0) {
          const filter = this.ctx.createBiquadFilter();
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(filterFreq, t0);
          osc.connect(filter);
          filter.connect(gain);
        } else {
          osc.connect(gain);
        }
        gain.connect(this.ctx.destination);
        osc.start(t0);
        osc.stop(t0 + duration + 0.01);
      } catch {
        // ignore
      }
    },
    getNoiseBuffer(): AudioBuffer | null {
      if (!this.ctx) return null;
      if (this.noiseBuffer) return this.noiseBuffer;
      const sampleRate = this.ctx.sampleRate || 44100;
      const len = Math.floor(sampleRate * 0.12);
      const buf = this.ctx.createBuffer(1, len, sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buf;
      return buf;
    },
    playPercussion(kind: 'kick' | 'snare' | 'hat' | 'wood') {
      if (this.isMuted || this.tempPaused || !this.ctx) return;
      try {
        const t0 = this.ctx.currentTime;
        if (kind === 'kick') {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(138, t0);
          osc.frequency.exponentialRampToValueAtTime(42, t0 + 0.11);
          gain.gain.setValueAtTime(0.045, t0);
          gain.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.12);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(t0);
          osc.stop(t0 + 0.13);
        } else if (kind === 'snare') {
          const buf = this.getNoiseBuffer();
          if (buf) {
            const src = this.ctx.createBufferSource();
            src.buffer = buf;
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.setValueAtTime(1850, t0);
            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0.024, t0);
            gain.gain.exponentialRampToValueAtTime(0.0006, t0 + 0.09);
            src.connect(filter);
            filter.connect(gain);
            gain.connect(this.ctx.destination);
            src.start(t0);
            src.stop(t0 + 0.095);
          }
          this.playBgmVoice(205, 'triangle', 0.055, 0.015, 700);
        } else if (kind === 'hat') {
          const buf = this.getNoiseBuffer();
          if (buf) {
            const src = this.ctx.createBufferSource();
            src.buffer = buf;
            const filter = this.ctx.createBiquadFilter();
            filter.type = 'highpass';
            filter.frequency.setValueAtTime(6400, t0);
            const gain = this.ctx.createGain();
            gain.gain.setValueAtTime(0.014, t0);
            gain.gain.exponentialRampToValueAtTime(0.0005, t0 + 0.036);
            src.connect(filter);
            filter.connect(gain);
            gain.connect(this.ctx.destination);
            src.start(t0);
            src.stop(t0 + 0.04);
          }
        } else if (kind === 'wood') {
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(920, t0);
          osc.frequency.exponentialRampToValueAtTime(660, t0 + 0.05);
          gain.gain.setValueAtTime(0.022, t0);
          gain.gain.exponentialRampToValueAtTime(0.0006, t0 + 0.055);
          osc.connect(gain);
          gain.connect(this.ctx.destination);
          osc.start(t0);
          osc.stop(t0 + 0.06);
        }
      } catch {
        // ignore percussion error
      }
    },
    playNotificationChime() {
      if (this.isMuted || this.tempPaused) return;
      [880, 1174.66, 1567.98].forEach((f, i) => {
        setTimeout(() => this.playTone(f, 'sine', 0.16, 0.075), i * 95);
      });
    },
    playClick() {
      this.playTone(580, 'sine', 0.06, 0.05);
    },
    playCoin() {
      this.playTone(987.77, 'square', 0.08, 0.06);
      setTimeout(() => this.playTone(1318.51, 'square', 0.18, 0.06), 70);
    },
    playSuccess() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
        setTimeout(() => this.playTone(f, 'triangle', 0.14, 0.07), i * 85);
      });
    },
    playError() {
      this.playTone(180, 'sawtooth', 0.22, 0.08);
    },
    playHorn() {
      if (this.isMuted || this.tempPaused) return;
      this.playTone(440, 'sawtooth', 0.11, 0.075);
      this.playTone(554.37, 'triangle', 0.11, 0.065);
      setTimeout(() => {
        this.playTone(440, 'sawtooth', 0.16, 0.08);
        this.playTone(554.37, 'triangle', 0.16, 0.07);
      }, 140);
    },
    startBGM() {
      if (this.bgmTimer) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
      const theme = this.getActiveTheme();
      this.bgmTimer = window.setInterval(() => {
        if (!this.isMuted && !this.tempPaused && this.ctx && this.ctx.state === 'running' && isGameUnlocked) {
          const t = this.getActiveTheme();
          const idx = this.noteIndex % t.melody.length;
          const stepSec = t.stepMs / 1000;
          const freq = t.melody[idx];
          const bassFreq = t.bass[idx % t.bass.length] || 0;
          const leadDur = Math.min(0.55, Math.max(0.08, stepSec * (t.leadDurFactor ?? 0.72)));
          const leadVol = t.leadGain ?? (t.oscType === 'square' ? 0.012 : 0.022);
          const bassVol = t.bassGain ?? 0.014;
          const chordVol = t.chordGain ?? 0.008;

          if (freq > 0) {
            this.playBgmVoice(freq, t.oscType, leadDur, leadVol, t.filterFreq);
          }
          if (bassFreq > 0) {
            this.playBgmVoice(bassFreq, t.bassType, Math.min(0.52, stepSec * 0.9), bassVol, t.filterFreq ? t.filterFreq * 0.8 : undefined);
          }
          if (Array.isArray(t.chords) && t.chords.length > 0) {
            const triad = t.chords[idx % t.chords.length];
            if (Array.isArray(triad) && triad.length > 0) {
              const chordDur = Math.min(0.68, stepSec * 1.15);
              triad.forEach((cf) => {
                if (cf > 0) {
                  this.playBgmVoice(cf, t.chordType || 'triangle', chordDur, chordVol, t.filterFreq || 2200);
                }
              });
            }
          }
          if (Array.isArray(t.percussion) && t.percussion.length > 0) {
            const hit = t.percussion[idx % t.percussion.length];
            if (hit) this.playPercussion(hit);
          }
          this.noteIndex++;
        }
      }, theme.stepMs);
    }
  };

  function triggerConfetti() {
    try {
      confetti({
        particleCount: 85,
        spread: 72,
        origin: { y: 0.62 }
      });
      setTimeout(() => {
        confetti({
          particleCount: 45,
          angle: 60,
          spread: 55,
          origin: { x: 0.15, y: 0.7 }
        });
        confetti({
          particleCount: 45,
          angle: 120,
          spread: 55,
          origin: { x: 0.85, y: 0.7 }
        });
      }, 220);
    } catch {
      // ignore confetti fail in headless environment
    }
  }

  function speakEnglish(text: string, rate = 0.85) {
    try {
      if (!('speechSynthesis' in window) || !text) return;
      window.speechSynthesis.cancel();
      const cleanText = String(text).replace(/_+/g, 'blank');
      const utter = new SpeechSynthesisUtterance(cleanText);
      utter.lang = 'en-US';
      utter.rate = rate;
      const voices = window.speechSynthesis.getVoices();
      const enVoice = voices.find((v) => v.lang.startsWith('en-US')) || voices.find((v) => v.lang.startsWith('en'));
      if (enVoice) utter.voice = enVoice;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore speech synthesis unsupported
    }
  }

  function speakEnglishWithGender(text: string, gender: 'male' | 'female', rate = 0.85) {
    try {
      if (!('speechSynthesis' in window) || !text) return;
      window.speechSynthesis.cancel();
      const cleanText = String(text).replace(/_+/g, 'blank');
      const utter = new SpeechSynthesisUtterance(cleanText);
      utter.lang = 'en-US';
      utter.rate = rate;
      const voices = window.speechSynthesis.getVoices().filter((v) => String(v?.lang || '').toLowerCase().startsWith('en'));
      const maleHints = ['david', 'mark', 'george', 'daniel', 'alex', 'james', 'guy', 'ryan', 'thomas', 'arthur', 'male', 'matthew', 'andrew'];
      const femaleHints = ['samantha', 'zira', 'hazel', 'victoria', 'karen', 'susan', 'libby', 'sonia', 'aria', 'jenny', 'emma', 'female', 'ava', 'michelle'];
      const hints = gender === 'male' ? maleHints : femaleHints;
      const matched =
        voices.find((v) => String(v?.lang || '').toLowerCase().startsWith('en-us') && hints.some((h) => String(v?.name || '').toLowerCase().includes(h))) ||
        voices.find((v) => hints.some((h) => String(v?.name || '').toLowerCase().includes(h))) ||
        voices.find((v) => String(v?.lang || '').toLowerCase().startsWith('en-us')) ||
        voices[0];
      if (matched) utter.voice = matched;
      utter.pitch = gender === 'male' ? 0.88 : 1.12;
      window.speechSynthesis.speak(utter);
    } catch {
      // ignore speech synthesis unsupported
    }
  }

  /* ==================== 2. LIGHTING & FORMATTERS ==================== */
  function getRealTimeLighting(): LightingInfo {
    const now = new Date();
    const h = now.getHours() + now.getMinutes() / 60;
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const timeStr = `${hh}:${mm}`;

    if (h >= 5 && h < 7) {
      return { phase: 'dawn', label: `🌅 ${timeStr}`, skyTop: '#F39C12', skyBottom: '#FAD7A0', overlayAlpha: 0.15, overlayColor: 'rgba(243, 156, 18, 0.16)', isNight: false };
    }
    if (h >= 7 && h < 17) {
      return { phase: 'day', label: `☀️ ${timeStr}`, skyTop: '#5DADE2', skyBottom: '#D6EAF8', overlayAlpha: 0, overlayColor: 'rgba(0,0,0,0)', isNight: false };
    }
    if (h >= 17 && h < 19) {
      return { phase: 'sunset', label: `🌇 ${timeStr}`, skyTop: '#8E44AD', skyBottom: '#E67E22', overlayAlpha: 0.24, overlayColor: 'rgba(142, 68, 173, 0.24)', isNight: true };
    }
    return { phase: 'night', label: `🌙 ${timeStr}`, skyTop: '#0B132B', skyBottom: '#1C2541', overlayAlpha: 0.45, overlayColor: 'rgba(11, 19, 43, 0.46)', isNight: true };
  }

  function formatTimestamp(ts?: number | null): string {
    if (!ts) return '';
    const d = new Date(ts);
    const hh = String(d.getHours()).padStart(2, '0');
    const mm = String(d.getMinutes()).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const mon = String(d.getMonth() + 1).padStart(2, '0');
    return `${hh}:${mm} - ${day}/${mon}/${d.getFullYear()}`;
  }

  function escapeHtml(str: string): string {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* ==================== 3. STATE & STORAGE & NAMESPACE ISOLATION ==================== */
  let zoomLevel = 1.0;
  let controller3d: ReturnType<typeof createB2KS3DController> | null = null;
  let wardrobeOpenedRoomId: string | null = null;
  let activePrivateRoomId: string | null = null;
  let selectedRoomSlotId: string | null = null;
  let pendingBagDeleteKey: string | null = null;
  let isGameUnlocked = false;
  let hasHydratedRemote = false;
  let hasCompletedInitialPull = false;
  let activePullPromise: Promise<void> | null = null;
  let hasLocalSaveFile = false;
  let currentWeather: WeatherInfo | null = getCachedWeatherInfo();
  const livePosTimestamps = new Map<string, number>();
  let lastSavedPointsMap: Record<string, number> = {};
  let lastPushedMemberUpdatedAt: Record<string, number> = {};
  const dirtyMemberIds = new Set<string>();
  const dirtyAuthMetaFields = new Set<'familyName' | 'gamePassword' | 'parentPin' | 'visitorSettings'>();
  const dirtySharedKeys = new Set<string>();
  let lastSyncedFieldSigs: Record<string, string | number> = {};
  let lastMemberPersistentSigs: Record<string, string> = {};
  let lastZoneExitCheckAt = 0;

  function sanitizeSyncTs(raw: unknown): number {
    const n = Number(raw);
    if (!Number.isFinite(n) || n <= 0) return 0;
    if (n > Date.now() + 86400_000) return 0;
    return n;
  }

  function computeMemberPersistentSig(m: Member): string {
    return JSON.stringify([
      m.name, m.nameUpdatedAt || 0, m.role, m.age, m.points, m.pointsUpdatedAt || 0, m.adminPointsUpdatedAt || 0,
      m.outfit || '', m.hairStyle, m.hairColor, m.skinTone || '', m.eyeStyle || '', m.eyeColor || '',
      m.mouthStyle || '', m.cheekStyle || '', m.faceAccessory || '', m.shirtColor, m.shirtPattern,
      m.pantsColor, m.pantsStyle, m.roomUnlocked, m.roomWall,
      m.inventory || [], m.vouchers || [], m.customLabItems || [], m.roomSlots || {}, m.roomSlotSpecs || {},
      m.roomDecor || [], m.roomDecorSpecs || {}, m.pets || [], m.activePetId ?? null, m.petAccessories || [],
      m.petFoodInventory || {}, m.unlockedZooAnimals || [], m.englishProgress || {}, m.bibleProgress || {},
      m.coffeeShopProgress || {},
      m.englishQuizHistory?.length || 0, m.unlockedAchievements?.length || 0, m.completedTaskCount || 0,
      m.speakingLevel || 1, m.speakingStreak || 0, m.helperRobot || null,
      m.ownedGarageParts || [], m.garageVehicles || [], m.activeVehicleId ?? null, m.parkedVehicleSlots || {},
      m.positionResetAt || 0,
      m.appliedPayoutIds?.length || 0, m.comicReadStats?.completedIds?.length || 0
    ]);
  }

  function snapshotMemberPersistentSigs() {
    const next: Record<string, string> = {};
    state.members.forEach((m) => {
      next[m.id] = computeMemberPersistentSig(m);
    });
    lastMemberPersistentSigs = next;
  }

  function computeCurrentSharedFieldSigs(): Record<string, string | number> {
    return {
      tasks: `${state.tasksUpdatedAt || 0}:${(state.tasks || []).length}`,
      buildingLayouts: state.buildingLayoutsUpdatedAt || 0,
      decorativeBuildings: state.decorativeBuildingsUpdatedAt || 0,
      billboards: `${state.billboardsUpdatedAt || 0}:${state.billboardUpdatedAt || 0}`,
      mapTheme: state.mapThemeUpdatedAt || 0,
      house: `${state.houseUpdatedAt || 0}:${state.house?.plotIndex ?? 1}:${state.house?.style ?? 'modern'}`,
      parentLimits: `${state.maxParentPointsUpdatedAt || 0}:${state.maxParentPoints ?? MAX_PARENT_POINTS}:${state.dailyParentAllowance ?? DAILY_PARENT_ALLOWANCE}`,
      activityConfigs: state.activityConfigsUpdatedAt || 0,
      lastDailyReset: state.lastDailyReset || '',
      familyMessages: `${(state.familyMessages || []).length}:${(state.familyMessages?.[0] as { id?: string } | undefined)?.id || ''}`,
      chatHistory: `${(state.chatHistory || []).length}:${state.chatHistory?.[state.chatHistory.length - 1]?.ts || ''}`,
      membersStructure: state.members.map((m) => m.id).join(','),
      familyName: state.familyNameUpdatedAt || 0,
      gamePassword: state.gamePasswordUpdatedAt || 0,
      parentPin: state.parentPinUpdatedAt || 0,
      visitorSettings: `${state.visitorSettingsUpdatedAt || 0}:${state.allowVisitors !== false}:${state.visitorPasscode || ''}`
    };
  }

  function snapshotSyncedFieldSigs() {
    lastSyncedFieldSigs = computeCurrentSharedFieldSigs();
  }

  const seenTaskIds = new Set<number>();
  let hasInitializedSeenTasks = false;
  let notifPromptShownForSession = false;

  const VISITOR_TTL_MS = 22000;
  const VISITOR_MSG_RETENTION_MS = 72 * 60 * 60 * 1000;
  let visitingWorld: VisitingWorldState | null = null;
  let visitorPresenceMap: Record<string, VisitorPresence> = {};
  let visitorMessages: VisitorMessage[] = [];
  let lastVisitorPresencePushAt = 0;
  let lastVisitingSharedFetchAt = 0;
  let lastLocalFleaMarketMutationAt = 0;
  const claimingFleaPayoutIds = new Set<string>();
  let globalLeaderboardDirectoryCache: OtherFamilySummary[] = [];
  let lastLeaderboardDirFetchAt = 0;
  let lastVisitorMessagesSig = '';
  let lastTasksModalListSig = '';
  const keys: Record<string, boolean> = {};
  const keyCodes: Record<string, boolean> = {};
  const CODE_TO_GAME_KEY: Record<string, string> = {
    KeyW: 'w',
    KeyA: 'a',
    KeyS: 's',
    KeyD: 'd',
    KeyE: 'e',
    KeyQ: 'q',
    KeyR: 'r',
    KeyF: 'f',
    Space: ' ',
    ShiftLeft: 'shift',
    ShiftRight: 'shift',
    ArrowUp: 'arrowup',
    ArrowDown: 'arrowdown',
    ArrowLeft: 'arrowleft',
    ArrowRight: 'arrowright',
    PageUp: 'pageup',
    PageDown: 'pagedown'
  };
  const isSteerLeftKeyDown = () => Boolean(keys['a'] || keys['arrowleft'] || keyCodes['KeyA'] || keyCodes['ArrowLeft']);
  const isSteerRightKeyDown = () => Boolean(keys['d'] || keys['arrowright'] || keyCodes['KeyD'] || keyCodes['ArrowRight']);
  const isGasKeyDown = () => Boolean(keys['w'] || keys['arrowup'] || keyCodes['KeyW'] || keyCodes['ArrowUp']);
  const isBrakeKeyDown = () => Boolean(keys['s'] || keys['arrowdown'] || keyCodes['KeyS'] || keyCodes['ArrowDown']);
  const isFlightClimbKeyDown = () =>
    Boolean(
      keys[' '] ||
        keys['e'] ||
        keys['r'] ||
        keys['pageup'] ||
        keyCodes['Space'] ||
        keyCodes['KeyE'] ||
        keyCodes['KeyR'] ||
        keyCodes['PageUp']
    );
  const isFlightDescendKeyDown = () =>
    Boolean(
      keys['shift'] ||
        keys['q'] ||
        keys['f'] ||
        keys['pagedown'] ||
        keyCodes['ShiftLeft'] ||
        keyCodes['ShiftRight'] ||
        keyCodes['KeyQ'] ||
        keyCodes['KeyF'] ||
        keyCodes['PageDown']
    );
  let lastUserActivityAt = performance.now();
  const markUserActivity = () => {
    lastUserActivityAt = performance.now();
  };
  let lastLoopRenderAt = 0;
  let lastHudLoopUpdateAt = 0;
  let lastMinimapDrawAt = 0;
  let lastMinimapStateSig = '';
  let lastOverlayCheckAt = 0;
  let cachedOverlayModalOpen = false;
  let lastWasMeMoving = false;

  const VEHICLE_BOARD_RADIUS = 155;
  const MAX_DEPLOYED_VEHICLES = 2;
  const MAX_FLY_ALTITUDE = 13.0;
  const GROUND_EXIT_MAX_ALTITUDE = 0.65;
  let deployedVehicles: DeployedGarageVehicle[] = [];
  let drivingViewMode: DrivingViewMode = 'third_person';
  let fpHeadingYaw = 0;
  let fpSpeedPx = 0;
  let fpThrottlePct = 0;
  let fpSteerHold: -1 | 0 | 1 = 0;
  let fpSteerSmoothed = 0;
  let fpGasHold = false;
  let fpBrakeHold = false;
  let flyingAltitude = 0;
  let fpPitchRad = 0;
  let fpRollRad = 0;
  let flightJoyActive = false;
  let flightJoyVec = { x: 0, y: 0 };
  let lastCeilingToastAt = 0;
  let lastSidewalkToastAt = 0;
  let lastEnergyDrainToastAt = 0;
  let lastChargingLockToastAt = 0;
  let lastVehicleEnergySaveAt = 0;
  let lastFpHeaderTopPx = -1;
  let lastFpMinimapTopPx = -1;
  let drivingHitCount = 0;
  let drivingPeopleHitCount = 0;
  let drivingVehicleHitCount = 0;
  let drivingBoardedAtPerf = 0;
  const drivingHitLastAt = new Map<string, number>();
  const drivingHitPrevOverlap = new Set<string>();
  const drivingHitCurOverlapTmp = new Set<string>();

  interface ActiveVehicleChargeSession {
    vehicleId: string;
    ownerMemberId: string;
    startPct: number;
    startedAtMs: number;
    durationMs: number;
    costStars: number;
  }
  const chargingVehicleSessions = new Map<string, ActiveVehicleChargeSession>();

  function getMemberDisplayName(memberId: string): string {
    const found = (state?.members || []).find((m) => m.id === memberId);
    return found?.name || 'Thành viên';
  }

  function findVehicleOwnerRecord(vehicleId: string, preferredOwnerId?: string): { owner: Member; vehicle: GarageVehicleConfig } | null {
    if (!state?.members?.length) return null;
    if (preferredOwnerId) {
      const pref = state.members.find((m) => m.id === preferredOwnerId);
      const pv = pref?.garageVehicles?.find((v) => v.id === vehicleId);
      if (pref && pv) return { owner: pref, vehicle: pv };
    }
    for (const m of state.members) {
      const v = m.garageVehicles?.find((item) => item.id === vehicleId);
      if (v) return { owner: m, vehicle: v };
    }
    return null;
  }

  function setVehicleEnergyPersistent(
    owner: Member,
    vehicleId: string,
    nextEnergyPct: number,
    bumpUpdatedAt = false
  ): number {
    const clamped = Math.max(0, Math.min(100, Number(nextEnergyPct) || 0));
    const veh = (owner.garageVehicles || []).find((v) => v.id === vehicleId);
    if (veh) {
      veh.energyPct = clamped;
    }
    deployedVehicles.forEach((dv) => {
      if (dv.vehicleId === vehicleId) {
        dv.config.energyPct = clamped;
      }
    });
    if (bumpUpdatedAt) {
      owner.memberUpdatedAt = Math.max(Date.now(), (owner.memberUpdatedAt || 0) + 1);
      dirtyMemberIds.add(owner.id);
    }
    return clamped;
  }

  function parseParkedSlotEntry(raw: unknown): { lotId: string; slotIndex: number } | null {
    if (typeof raw === 'number' && Number.isInteger(raw) && raw >= 0 && raw <= 3) {
      return { lotId: 'parking_lot', slotIndex: raw };
    }
    if (typeof raw === 'string') {
      const trimmed = raw.trim();
      if (/^[0-3]$/.test(trimmed)) {
        return { lotId: 'parking_lot', slotIndex: Number(trimmed) };
      }
      const sep = trimmed.lastIndexOf('::');
      if (sep > 0) {
        const lotId = trimmed.slice(0, sep).trim();
        const idx = Number(trimmed.slice(sep + 2));
        if (lotId && Number.isInteger(idx) && idx >= 0 && idx <= 3) {
          return { lotId, slotIndex: idx };
        }
      }
    }
    return null;
  }

  function encodeParkedSlotEntry(lotId: string, slotIndex: number): number | string {
    return !lotId || lotId === 'parking_lot' ? slotIndex : `${lotId}::${slotIndex}`;
  }

  function resetDrivingTelemetry(keepFlightState = false) {
    if (!keepFlightState) {
      fpSpeedPx = 0;
      fpThrottlePct = 0;
      fpSteerSmoothed = 0;
      flyingAltitude = 0;
      fpPitchRad = 0;
      fpRollRad = 0;
      drivingHitCount = 0;
      drivingPeopleHitCount = 0;
      drivingVehicleHitCount = 0;
      drivingHitLastAt.clear();
      drivingHitPrevOverlap.clear();
    }
    fpSteerHold = 0;
    fpGasHold = false;
    fpBrakeHold = false;
    flightJoyActive = false;
    flightJoyVec = { x: 0, y: 0 };
    const fKnob = document.getElementById('flight-joystick-knob');
    if (fKnob) fKnob.style.transform = 'translate(0px, 0px)';
  }

  function setDrivingViewModeRuntime(mode: DrivingViewMode) {
    const cur = typeof state !== 'undefined' && state?.members?.length ? getCurrentUser() : null;
    const curVeh = cur && cur.scene === 'neighborhood' && cur.isDrivingVehicle ? getActiveMemberVehicle(cur) : null;
    const isFlying = Boolean(curVeh && isFlyingVehicle(curVeh));
    const normalizedMode: DrivingViewMode = isFlying && mode === 'free_3d' ? 'third_person' : mode;
    drivingViewMode = normalizedMode;
    const isFp = Boolean(isGameUnlocked && cur && curVeh && normalizedMode === 'first_person');
    const lockOrbitTap = Boolean(isGameUnlocked && cur && curVeh && normalizedMode !== 'free_3d');
    controller3d?.setFirstPersonDriving?.(isFp);
    controller3d?.setFlightChaseActive?.(lockOrbitTap);
    if (!lockOrbitTap) {
      fpSteerHold = 0;
      fpGasHold = false;
      fpBrakeHold = false;
      flightJoyActive = false;
      flightJoyVec = { x: 0, y: 0 };
    }
    if (!curVeh) {
      fpSpeedPx = 0;
      flyingAltitude = 0;
      fpPitchRad = 0;
      fpRollRad = 0;
    }
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.toggle('fp-driving-active', lockOrbitTap);
    }
  }

  function exitVehicleOnSceneOrMemberChange(targetMember?: Member | null) {
    if (targetMember) {
      targetMember.isDrivingVehicle = false;
      targetMember.altitude = 0;
    }
    resetDrivingTelemetry();
    setDrivingViewModeRuntime('third_person');
  }

  function syncParkedSlotVehiclesForCurrentUser(_targetMember?: Member | null, preserveStreetOwned = false) {
    const preservedStreet = preserveStreetOwned
      ? deployedVehicles.filter((dv) => dv && !dv.parkedLotId)
      : [];
    deployedVehicles = [];
    if (isVisitingWorld()) return;
    if (typeof state === 'undefined' || !state?.members?.length) return;

    const resolvedLocs = resolveNeighborhoodLocations(state);
    const allLots = getAllActiveParkingLots(resolvedLocs, state.decorativeBuildings);
    const slotsByLotId = new Map<string, ReturnType<typeof getParkingLotSlots>>();
    allLots.forEach((lot) => {
      slotsByLotId.set(lot.id, getParkingLotSlots(lot));
    });
    const usedBayKeys = new Set<string>();
    const perOwnerCount = new Map<string, number>();

    // First re-attach any active street vehicles if requested (e.g. when switching local family character)
    for (const stDv of preservedStreet) {
      const owner = state.members.find((m) => m.id === stDv.ownerMemberId);
      const veh = owner?.garageVehicles?.find((v) => v.id === stDv.vehicleId);
      if (!owner || !veh || !isGarageConfigCompatible(veh)) continue;
      const curCnt = perOwnerCount.get(owner.id) || 0;
      if (curCnt >= MAX_DEPLOYED_VEHICLES) continue;
      perOwnerCount.set(owner.id, curCnt + 1);
      deployedVehicles.push({
        ...stDv,
        ownerName: owner.name,
        config: { ...veh },
        parkedLotId: null,
        parkedSlotIndex: null
      });
    }

    if (allLots.length === 0) return;

    const activeCurId = state.currentUserId;
    const orderedMembers = [...state.members].sort((a, b) => {
      if (a.id === activeCurId) return -1;
      if (b.id === activeCurId) return 1;
      return 0;
    });

    for (const m of orderedMembers) {
      ensureMemberProps(m);
      const savedSlots = m.parkedVehicleSlots || {};
      const slotKeys = Object.keys(savedSlots);
      for (const vehId of slotKeys) {
        const curCnt = perOwnerCount.get(m.id) || 0;
        if (curCnt >= MAX_DEPLOYED_VEHICLES) break;
        if (deployedVehicles.some((dv) => dv.vehicleId === vehId)) continue;
        const parsed = parseParkedSlotEntry(savedSlots[vehId]);
        const lotSlots = parsed ? slotsByLotId.get(parsed.lotId) : undefined;
        const bayKey = parsed ? `${parsed.lotId}::${parsed.slotIndex}` : '';
        if (!parsed || !lotSlots || parsed.slotIndex < 0 || parsed.slotIndex >= lotSlots.length || usedBayKeys.has(bayKey)) {
          delete m.parkedVehicleSlots![vehId];
          continue;
        }
        const veh = (m.garageVehicles || []).find((v) => v.id === vehId);
        if (!veh || !isGarageConfigCompatible(veh)) {
          delete m.parkedVehicleSlots![vehId];
          continue;
        }
        const slotInfo = lotSlots[parsed.slotIndex];
        usedBayKeys.add(bayKey);
        perOwnerCount.set(m.id, curCnt + 1);
        const sess = chargingVehicleSessions.get(veh.id);
        deployedVehicles.push({
          vehicleId: veh.id,
          ownerMemberId: m.id,
          ownerName: m.name,
          config: { ...veh },
          x: slotInfo.x,
          y: slotInfo.y,
          yaw: slotInfo.yaw,
          parkedLotId: parsed.lotId,
          parkedSlotIndex: parsed.slotIndex,
          deployedAt: Date.now(),
          isCharging: Boolean(sess),
          chargeProgressPct: sess
            ? Math.min(100, ((Date.now() - sess.startedAtMs) / Math.max(1, sess.durationMs)) * 100)
            : undefined,
          chargeRemainingSec: sess
            ? Math.max(0, (sess.startedAtMs + sess.durationMs - Date.now()) / 1000)
            : undefined
        });
      }
    }
  }

  function getNearestDeployedVehicleFor(me: Member, ownedOnly = false): { vehicle: DeployedGarageVehicle; dist: number } | null {
    if (me.scene !== 'neighborhood' || deployedVehicles.length === 0) return null;
    let best: DeployedGarageVehicle | null = null;
    let bestDist = Infinity;
    for (const dv of deployedVehicles) {
      if (!dv) continue;
      if (ownedOnly && dv.ownerMemberId !== me.id) continue;
      const d = Math.hypot(me.x - dv.x, me.y - dv.y);
      if (d < bestDist) {
        bestDist = d;
        best = dv;
      }
    }
    return best ? { vehicle: best, dist: bestDist } : null;
  }

  function buildDrivingHudSnapshot(me: Member): DrivingHudSnapshot {
    const activeVeh = me.scene === 'neighborhood' ? getActiveMemberVehicle(me) : null;
    const isDriving = Boolean(me.scene === 'neighborhood' && me.isDrivingVehicle && activeVeh);
    const myDeployed = deployedVehicles.filter((dv) => dv.ownerMemberId === me.id);
    const drivingDep = isDriving
      ? myDeployed.find((dv) => dv.vehicleId === me.activeVehicleId) || null
      : null;
    const nearestAny = !isDriving ? getNearestDeployedVehicleFor(me, false) : null;
    const nearestOwned = !isDriving ? getNearestDeployedVehicleFor(me, true) : null;
    const isNearOwned = Boolean(nearestOwned && nearestOwned.dist <= VEHICLE_BOARD_RADIUS);
    const isNearAny = Boolean(nearestAny && nearestAny.dist <= VEHICLE_BOARD_RADIUS);
    const focusDep =
      drivingDep ||
      (nearestOwned && nearestOwned.dist <= VEHICLE_BOARD_RADIUS ? nearestOwned.vehicle : null) ||
      (nearestAny && nearestAny.dist <= VEHICLE_BOARD_RADIUS ? nearestAny.vehicle : null) ||
      myDeployed[0] ||
      null;
    const sampleVeh = (isDriving ? activeVeh : null) || focusDep?.config || activeVeh || undefined;
    const isFlying = isFlyingVehicle(sampleVeh);
    const altNow = isDriving && isFlying ? flyingAltitude : 0;

    const focusOwnerId = (isDriving ? me.id : focusDep?.ownerMemberId) || me.id;
    const focusOwner = (state?.members || []).find((m) => m.id === focusOwnerId);
    const authoritativeVeh = focusOwner?.garageVehicles?.find((v) => v.id === sampleVeh?.id) || sampleVeh;
    const energyPct = getVehicleEnergyPct(authoritativeVeh);
    const energyRemainingSec = Math.round((energyPct / 100) * VEHICLE_ENERGY_FULL_SECONDS);
    const chargeSpec = getVehicleChargeSpec(authoritativeVeh, energyPct);
    const activeSess = sampleVeh?.id ? chargingVehicleSessions.get(sampleVeh.id) : undefined;
    const nowMs = Date.now();
    const isCharging = Boolean(activeSess);
    const chargeProgressPct = activeSess
      ? Math.max(0, Math.min(100, ((nowMs - activeSess.startedAtMs) / Math.max(1, activeSess.durationMs)) * 100))
      : 0;
    const chargeRemainingSec = activeSess
      ? Math.max(0, (activeSess.startedAtMs + activeSess.durationMs - nowMs) / 1000)
      : 0;

    const nearbyOwnerName = nearestAny?.vehicle
      ? nearestAny.vehicle.ownerName || getMemberDisplayName(nearestAny.vehicle.ownerMemberId)
      : '';

    return {
      hasDeployedVehicle: myDeployed.length > 0 || deployedVehicles.length > 0,
      deployedVehiclesCount: myDeployed.length,
      maxDeployedVehicles: MAX_DEPLOYED_VEHICLES,
      deployedVehicleId: focusDep?.vehicleId ?? null,
      deployedVehicleIds: myDeployed.map((dv) => dv.vehicleId),
      deployedVehicleName: (isDriving && activeVeh?.name) || focusDep?.config?.name || '',
      nearbyVehicleId: isNearAny ? nearestAny?.vehicle?.vehicleId ?? null : null,
      nearbyVehicleName: isNearAny ? nearestAny?.vehicle?.config?.name || '' : '',
      nearbyVehicleOwnerMatch: Boolean(isNearAny && nearestAny?.vehicle?.ownerMemberId === me.id),
      nearbyVehicleOwnerName: isNearAny ? nearbyOwnerName : '',
      isDriving,
      isNearDeployedVehicle: isDriving || isNearOwned,
      viewMode: isDriving ? drivingViewMode : 'third_person',
      throttlePct: Math.round(fpThrottlePct),
      speedKmh: isDriving ? Math.round(Math.abs(fpSpeedPx) * 8.5) : 0,
      isScooter: isScooterVehicle(sampleVeh),
      isFlying,
      isAirborne: Boolean(isDriving && isFlying && altNow > GROUND_EXIT_MAX_ALTITUDE),
      altitudeM: Math.round(altNow * 2),
      maxAltitudeM: Math.round(MAX_FLY_ALTITUDE * 2),
      hitCount: isDriving ? drivingHitCount : 0,
      peopleHitCount: isDriving ? drivingPeopleHitCount : 0,
      vehicleHitCount: isDriving ? drivingVehicleHitCount : 0,
      energyPct,
      energyRemainingSec,
      isCharging,
      chargeProgressPct,
      chargeRemainingSec,
      chargeCostStars: chargeSpec.costStars,
      chargeDurationSec: chargeSpec.durationSec,
      chargeFullCostStars: chargeSpec.fullCostStars,
      chargeFullDurationSec: chargeSpec.fullDurationSec
    };
  }

  function canAccessWorkshop(): boolean {
    return !isVisitingWorld();
  }

  function canAccessVehicleCollectionNow(): boolean {
    return !isVisitingWorld();
  }

  function deployVehicleAtMiniGarage(vehicleId: string): { ok: boolean; msg: string; vehicle?: GarageVehicleConfig } {
    if (!canAccessVehicleCollectionNow()) {
      AudioEngine.playError();
      return { ok: false, msg: '🚧 Hãy quay về khu phố của gia đình bạn để mang xe từ Mini Garage ra đường!' };
    }
    const me = getCurrentUser();
    ensureMemberProps(me);
    if (me.scene !== 'neighborhood') {
      AudioEngine.playError();
      return { ok: false, msg: '🚧 Hãy ra ngoài đường khu phố để mang xe ra khỏi Garage!' };
    }
    const found = (me.garageVehicles || []).find((v) => v.id === vehicleId);
    if (!found) {
      AudioEngine.playError();
      return { ok: false, msg: 'Không tìm thấy mẫu xe cần mang ra đường!' };
    }
    const cleanVeh = normalizeGarageVehicleConfig(found);
    if (!cleanVeh || !isGarageConfigCompatible(cleanVeh)) {
      AudioEngine.playError();
      return { ok: false, msg: '⚠️ Xe chưa đúng cấu hình Scooter/Ô tô/Xe bay hợp lệ để mang ra đường!' };
    }

    const myDeployedCount = deployedVehicles.filter((dv) => dv.ownerMemberId === me.id).length;
    const existingIdx = deployedVehicles.findIndex((dv) => dv.vehicleId === cleanVeh.id);
    if (existingIdx === -1 && myDeployedCount >= MAX_DEPLOYED_VEHICLES) {
      AudioEngine.playError();
      return {
        ok: false,
        msg: `🚗 Tối đa chỉ mang ${MAX_DEPLOYED_VEHICLES} xe của bạn ra đường cùng lúc! Hãy bấm "Cất xe" bớt 1 xe trước.`
      };
    }

    const resolvedLocs = resolveNeighborhoodLocations(state);
    const garageLoc = resolvedLocs.find((l) => l.id === 'mini_garage');
    const ent = garageLoc ? getLocationEntrancePos(garageLoc) : { x: 2560, y: 1960 };
    const candidateOffsets = [0, 105, -105, 210, -210, 315, -315];
    let spawnPt = findNearestDrivableRoadPoint(ent.x, ent.y + 36, state.mapTheme, resolvedLocs, state.decorativeBuildings);
    for (const off of candidateOffsets) {
      const cand = findNearestDrivableRoadPoint(ent.x + off, ent.y + 36, state.mapTheme, resolvedLocs, state.decorativeBuildings);
      const occupied = deployedVehicles.some(
        (dv) => dv.vehicleId !== cleanVeh.id && Math.hypot(dv.x - cand.x, dv.y - cand.y) < 76
      );
      if (!occupied) {
        spawnPt = cand;
        break;
      }
    }

    // If repositioning a vehicle the player is currently riding, step player out smoothly first
    if (me.isDrivingVehicle && me.activeVehicleId === cleanVeh.id) {
      const prevYaw = deployedVehicles[existingIdx]?.yaw ?? 0;
      const stepSpot = findStepOutSpotFromVehicle(me.x, me.y, prevYaw, state.mapTheme);
      me.x = stepSpot.x;
      me.y = stepSpot.y;
      exitVehicleOnSceneOrMemberChange(me);
    }

    me.activeVehicleId = cleanVeh.id;
    if (me.parkedVehicleSlots) {
      delete me.parkedVehicleSlots[cleanVeh.id];
    }

    const sess = chargingVehicleSessions.get(cleanVeh.id);
    const record: DeployedGarageVehicle = {
      vehicleId: cleanVeh.id,
      ownerMemberId: me.id,
      ownerName: me.name,
      config: { ...cleanVeh },
      x: spawnPt.x,
      y: spawnPt.y,
      yaw: spawnPt.yaw,
      parkedLotId: null,
      parkedSlotIndex: null,
      deployedAt: Date.now(),
      isCharging: Boolean(sess)
    };
    if (existingIdx !== -1) {
      deployedVehicles[existingIdx] = record;
    } else {
      deployedVehicles.push(record);
    }
    const nextMyCount = deployedVehicles.filter((dv) => dv.ownerMemberId === me.id).length;

    me.memberUpdatedAt = Math.max(Date.now(), (me.memberUpdatedAt || 0) + 1);
    dirtyMemberIds.add(me.id);
    AudioEngine.playHorn();
    lastHudSignature = '';
    updateHUD();
    saveGame(true);
    notifySubscribers();
    return {
      ok: true,
      vehicle: cleanVeh,
      msg: `${isFlyingVehicle(cleanVeh) ? '🚀' : '🚗'} Đã mang "${cleanVeh.name}" ra đường trước cổng Mini Garage (${nextMyCount}/${MAX_DEPLOYED_VEHICLES} xe của bạn ngoài đường)!`
    };
  }

  function storeVehicleIntoMiniGarage(vehicleId?: string | null): { ok: boolean; msg: string } {
    if (!canAccessVehicleCollectionNow()) {
      AudioEngine.playError();
      return { ok: false, msg: '🚧 Hãy quay về khu phố của gia đình bạn để cất xe vào Mini Garage!' };
    }
    const me = getCurrentUser();
    ensureMemberProps(me);

    if (vehicleId) {
      const idx = deployedVehicles.findIndex((dv) => dv.vehicleId === vehicleId && dv.ownerMemberId === me.id);
      const targetName =
        deployedVehicles[idx]?.config?.name ||
        (me.garageVehicles || []).find((v) => v.id === vehicleId)?.name ||
        'xe';
      const hadDeployed = idx !== -1 || Boolean(me.parkedVehicleSlots && me.parkedVehicleSlots[vehicleId] !== undefined);
      if (idx !== -1) {
        deployedVehicles.splice(idx, 1);
      }
      chargingVehicleSessions.delete(vehicleId);
      if (me.parkedVehicleSlots) {
        delete me.parkedVehicleSlots[vehicleId];
      }
      if (me.isDrivingVehicle && me.activeVehicleId === vehicleId) {
        const stepSpot = findStepOutSpotFromVehicle(me.x, me.y, fpHeadingYaw, state.mapTheme);
        me.x = stepSpot.x;
        me.y = stepSpot.y;
        exitVehicleOnSceneOrMemberChange(me);
      }
      me.memberUpdatedAt = Math.max(Date.now(), (me.memberUpdatedAt || 0) + 1);
      dirtyMemberIds.add(me.id);
      AudioEngine.playClick();
      lastHudSignature = '';
      updateHUD();
      saveGame(true);
      notifySubscribers();
      return {
        ok: true,
        msg: hadDeployed ? `🏠 Đã cất "${targetName}" trở lại vào Mini Garage!` : `🏠 "${targetName}" đã ở trong Mini Garage.`
      };
    }

    const hadAny = deployedVehicles.some((dv) => dv.ownerMemberId === me.id) || Boolean(me.isDrivingVehicle);
    deployedVehicles.forEach((dv) => {
      if (dv.ownerMemberId === me.id) chargingVehicleSessions.delete(dv.vehicleId);
    });
    deployedVehicles = deployedVehicles.filter((dv) => dv.ownerMemberId !== me.id);
    me.parkedVehicleSlots = {};
    exitVehicleOnSceneOrMemberChange(me);
    me.memberUpdatedAt = Math.max(Date.now(), (me.memberUpdatedAt || 0) + 1);
    dirtyMemberIds.add(me.id);
    AudioEngine.playClick();
    lastHudSignature = '';
    updateHUD();
    saveGame(true);
    notifySubscribers();
    return {
      ok: true,
      msg: hadAny ? '🏠 Đã cất toàn bộ xe của bạn trở lại vào Mini Garage!' : '🏠 Tất cả xe của bạn đã ở trong Mini Garage.'
    };
  }

  function syncFpCockpitLiveUI(me: Member) {
    const snap = buildDrivingHudSnapshot(me);
    const fpHud = document.getElementById('fp-driving-hud');
    const isFpVisible = Boolean(isGameUnlocked && snap.isDriving && (snap.viewMode !== 'free_3d' || snap.isFlying));
    if (typeof document !== 'undefined' && document.body) {
      document.body.classList.toggle('fp-driving-active', isFpVisible);
    }
    if (fpHud) {
      fpHud.style.display = isFpVisible ? 'flex' : 'none';
      fpHud.classList.toggle('is-flight-mode', Boolean(snap.isFlying));
    }
    if (!isFpVisible) return;

    const topHudEl = document.getElementById('top-hud');
    const fpHeaderEl = fpHud?.querySelector('.fp-hud-header') as HTMLElement | null;
    if (fpHud && topHudEl) {
      const topRect = topHudEl.getBoundingClientRect();
      const headerTop = Math.max(48, Math.round((topRect.bottom > 0 ? topRect.bottom : 46) + 6));
      if (lastFpHeaderTopPx !== headerTop) {
        lastFpHeaderTopPx = headerTop;
        fpHud.style.setProperty('--fp-hud-top', `${headerTop}px`);
      }
      if (fpHeaderEl && document.body) {
        const hdrRect = fpHeaderEl.getBoundingClientRect();
        const mmTop = Math.max(headerTop + 42, Math.round((hdrRect.bottom > 0 ? hdrRect.bottom : headerTop + 40) + 6));
        if (lastFpMinimapTopPx !== mmTop) {
          lastFpMinimapTopPx = mmTop;
          document.body.style.setProperty('--fp-minimap-top', `${mmTop}px`);
        }
      }
    }

    const vehIconEl = document.getElementById('fp-veh-icon');
    const vehNameEl = document.getElementById('fp-veh-name');
    const speedEl = document.getElementById('fp-speed-kmh');
    const altBadgeEl = document.getElementById('fp-alt-badge');
    const altMEl = document.getElementById('fp-alt-m');
    const fpHitsBadgeEl = document.getElementById('fp-veh-hits-badge');
    const fpHitsCountEl = document.getElementById('fp-veh-hits-count');
    const throttleLbl = document.getElementById('fp-throttle-label');
    const throttlePctEl = document.getElementById('fp-throttle-pct');
    const sliderEl = document.getElementById('fp-throttle-slider') as HTMLInputElement | null;
    const wheelSvg = document.getElementById('fp-steering-svg');
    const leftBtn = document.getElementById('fp-steer-left-btn');
    const rightBtn = document.getElementById('fp-steer-right-btn');
    const gasBtn = document.getElementById('fp-gas-btn');
    const gasLbl = document.getElementById('fp-gas-lbl');
    const brakeBtn = document.getElementById('fp-brake-btn');
    const brakeTextEl = brakeBtn?.querySelector('.fp-pedal-text') as HTMLElement | null;
    const fpModeGroup = document.getElementById('fp-view-mode-group');
    const fpEnergyBadge = document.getElementById('fp-energy-badge');
    const fpEnergyPctEl = document.getElementById('fp-energy-pct');

    if (vehIconEl) vehIconEl.textContent = snap.isFlying ? '🚀' : snap.isScooter ? '🛵' : '🚗';
    if (vehNameEl) vehNameEl.textContent = snap.deployedVehicleName || 'Xe tự chế';
    if (speedEl) speedEl.textContent = String(snap.speedKmh);
    if (fpEnergyPctEl) fpEnergyPctEl.textContent = `${Math.round(snap.energyPct ?? 100)}%`;
    if (fpEnergyBadge) {
      const pctRound = Math.round(snap.energyPct ?? 100);
      fpEnergyBadge.classList.toggle('is-low', pctRound <= 20 && !snap.isCharging);
      fpEnergyBadge.classList.toggle('is-charging', Boolean(snap.isCharging));
      fpEnergyBadge.title = snap.isCharging
        ? `⚡ Đang sạc (${pctRound}%)`
        : `Năng lượng còn ${pctRound}%`;
    }
    if (altBadgeEl) {
      altBadgeEl.style.display = snap.isFlying ? 'inline-flex' : 'none';
    }
    if (altMEl) {
      altMEl.textContent = String(snap.altitudeM ?? 0);
    }
    const hitsTotal = snap.hitCount ?? drivingHitCount;
    if (fpHitsCountEl) fpHitsCountEl.textContent = String(hitsTotal);
    if (fpHitsBadgeEl) {
      fpHitsBadgeEl.classList.toggle('is-danger', hitsTotal > 5);
      fpHitsBadgeEl.title = `Đụng: ${hitsTotal} lần (Người: ${snap.peopleHitCount ?? drivingPeopleHitCount} · Xe: ${snap.vehicleHitCount ?? drivingVehicleHitCount})`;
    }
    if (fpModeGroup) {
      fpModeGroup.querySelectorAll<HTMLElement>('[data-view-mode]').forEach((btn) => {
        const btnMode = btn.getAttribute('data-view-mode');
        if (btnMode === 'free_3d') {
          btn.style.display = snap.isFlying ? 'none' : 'inline-flex';
        }
        btn.classList.toggle('is-active', btnMode === snap.viewMode);
      });
    }
    if (throttleLbl) {
      throttleLbl.innerHTML = `${snap.isScooter ? '🛵 Ga' : '🦶 Ga'} <b id="fp-throttle-pct">${Math.round(fpThrottlePct)}%</b>`;
    } else if (throttlePctEl) {
      throttlePctEl.textContent = `${Math.round(fpThrottlePct)}%`;
    }
    if (sliderEl && document.activeElement !== sliderEl && Number(sliderEl.value) !== Math.round(fpThrottlePct)) {
      sliderEl.value = String(Math.round(fpThrottlePct));
    }
    if (wheelSvg) {
      wheelSvg.style.transform = `rotate(${Math.round(fpSteerSmoothed * 55)}deg)`;
    }
    const leftKeyDown = isSteerLeftKeyDown();
    const rightKeyDown = isSteerRightKeyDown();
    const leftActive = Boolean(fpSteerHold < 0 || leftKeyDown || (snap.isFlying && flightJoyVec.x < -0.15));
    const rightActive = Boolean(fpSteerHold > 0 || rightKeyDown || (snap.isFlying && flightJoyVec.x > 0.15));
    const gasActive = Boolean(fpGasHold || isGasKeyDown());
    const brakeActive = Boolean(fpBrakeHold || isBrakeKeyDown());
    const climbActive = Boolean(snap.isFlying && (isFlightClimbKeyDown() || flightJoyVec.y < -0.15));
    const descendActive = Boolean(snap.isFlying && (isFlightDescendKeyDown() || flightJoyVec.y > 0.15));
    leftBtn?.classList.toggle('is-active', leftActive);
    rightBtn?.classList.toggle('is-active', rightActive);
    gasBtn?.classList.toggle('is-active', gasActive);
    brakeBtn?.classList.toggle('is-active', brakeActive);
    if (snap.isFlying) {
      document.getElementById('flight-hint-up')?.classList.toggle('is-active', climbActive);
      document.getElementById('flight-hint-down')?.classList.toggle('is-active', descendActive);
      document.getElementById('flight-hint-left')?.classList.toggle('is-active', leftActive);
      document.getElementById('flight-hint-right')?.classList.toggle('is-active', rightActive);
      const fBase = document.getElementById('flight-joystick-base');
      const fKnob = document.getElementById('flight-joystick-knob');
      const keyJoyX = (leftKeyDown ? -1 : 0) + (rightKeyDown ? 1 : 0);
      const keyJoyY = (isFlightClimbKeyDown() ? -1 : 0) + (isFlightDescendKeyDown() ? 1 : 0);
      const keyJoyActive = keyJoyX !== 0 || keyJoyY !== 0;
      fBase?.classList.toggle('is-active', flightJoyActive || keyJoyActive);
      if (fKnob && !flightJoyActive) {
        const mag = Math.hypot(keyJoyX, keyJoyY);
        const kx = mag > 1 ? keyJoyX / mag : keyJoyX;
        const ky = mag > 1 ? keyJoyY / mag : keyJoyY;
        fKnob.style.transform = `translate(${Math.round(kx * 24)}px, ${Math.round(ky * 24)}px)`;
      }
    }
    const gasKbdEl = document.getElementById('fp-gas-kbd');
    const brakeKbdEl = document.getElementById('fp-brake-kbd');
    if (gasKbdEl) gasKbdEl.style.display = 'inline-block';
    if (brakeKbdEl) brakeKbdEl.style.display = 'inline-block';
    if (gasLbl) {
      gasLbl.textContent = snap.isFlying ? 'Bay tới' : snap.isScooter ? 'Vặn ga' : 'Đạp ga';
    } else if (gasBtn) {
      gasBtn.textContent = snap.isFlying ? '⚡ Bay tới' : snap.isScooter ? '⚡ Vặn ga' : '⚡ Đạp ga';
    }
    if (brakeTextEl) {
      brakeTextEl.textContent = snap.isFlying ? 'Bay lui' : 'Phanh/Lùi';
    }
  }

  function isDemoNeighborhood(slug?: string | null, familyName?: string | null): boolean {
    const s = String(slug || '').trim().toLowerCase();
    const fn = String(familyName || '').trim().toLowerCase();
    return s === 'demo' || s.startsWith('demo_') || fn === 'demo';
  }

  function isActiveDemoNeighborhood(overrideName?: string): boolean {
    if (overrideName !== undefined) {
      const sl = normalizeFamilySlug(overrideName);
      return isDemoNeighborhood(sl, overrideName);
    }
    return isDemoNeighborhood(getActiveFamilySlug(), state?.familyName);
  }

  function extractMemberLeaderboardStats(m: any) {
    const ep = m?.englishProgress;
    const maxU = Math.max(
      Number(ep?.[4]?.unit) || 1,
      Number(ep?.[5]?.unit) || 1,
      Number(ep?.[6]?.unit) || 1,
      Number(ep?.[7]?.unit) || 1,
      Number(ep?.[8]?.unit) || 1,
      Number(ep?.[9]?.unit) || 1
    );
    return {
      unitLabel: `U.${maxU || 1}`,
      speakingLevel: Number(m?.speakingLevel) || 1,
      achievementCount: Array.isArray(m?.unlockedAchievements) ? m.unlockedAchievements.length : 0,
      achievementTotal: ACHIEVEMENT_CATALOG.length
    };
  }

  let phoneRemotePickerOpen = false;
  let phoneSelectedRemoteSlug: string | null = null;
  let phoneRemotePasscodePromptSlug: string | null = null;
  let phoneDirectoryCache: OtherFamilySummary[] = [];
  let phoneDirectoryLoading = false;
  let phoneDirectoryError: string | null = null;
  const phoneUnlockedRemoteSlugs = new Set<string>();
  let lastRemotePhoneFetchAt = 0;

  function parseFleaMarketPayload(raw: unknown): { items: FleaMarketListing[]; updatedAt: number; hasPayload: boolean } {
    if (Array.isArray(raw)) {
      return { items: raw.filter((x): x is FleaMarketListing => Boolean(x && typeof x === 'object' && x.id)), updatedAt: 0, hasPayload: true };
    }
    if (raw && typeof raw === 'object') {
      const obj = raw as { items?: unknown; updatedAt?: unknown };
      if (Array.isArray(obj.items) || typeof obj.updatedAt === 'number') {
        const items = Array.isArray(obj.items)
          ? obj.items.filter((x): x is FleaMarketListing => Boolean(x && typeof x === 'object' && x.id))
          : [];
        return { items, updatedAt: Number(obj.updatedAt) || 0, hasPayload: true };
      }
    }
    return { items: [], updatedAt: 0, hasPayload: false };
  }

  function getFirebaseRootForSlug(slug: string): string {
    const clean = normalizeFamilySlug(slug);
    return clean === 'b2ks' ? 'b2ks_family_rpg_v16' : `b2ks_family_ns_${clean}`;
  }

  function mergeVisitorMessages(...lists: VisitorMessage[][]): VisitorMessage[] {
    const byId = new Map<string, VisitorMessage>();
    lists.forEach((arr) => {
      if (!Array.isArray(arr)) return;
      arr.forEach((m) => {
        if (!m || typeof m !== 'object' || !m.id || typeof m.ts !== 'number') return;
        byId.set(m.id, m);
      });
    });
    return pruneExpiredVisitorMessages(Array.from(byId.values()));
  }

  async function fetchOtherFamiliesDirectoryInternal(): Promise<OtherFamilySummary[]> {
    publishFamilyDirectorySummary();
    const fbUrl = deviceConfig.firebaseUrl;
    if (!fbUrl) return [];
    const currentSlug = getActiveFamilySlug();
    const bySlug = new Map<string, OtherFamilySummary>();

    try {
      const dirRes = await fetch(`${fbUrl}/b2ks_family_directory.json`, { cache: 'no-store' });
      const dirData = await dirRes.json();
      if (dirData && typeof dirData === 'object') {
        Object.entries(dirData).forEach(([slug, val]: [string, any]) => {
          if (!val || typeof val !== 'object' || slug === currentSlug || val.deleted) return;
          if (!Array.isArray(val.members) || val.members.length === 0) return;
          const famName = String(val.familyName || slug);
          if (isDemoNeighborhood(slug, famName)) return;
          bySlug.set(slug, {
            slug,
            familyName: famName,
            updatedAt: Number(val.updatedAt) || 0,
            dailyParentAllowance: typeof val.dailyParentAllowance === 'number' ? val.dailyParentAllowance : undefined,
            allowVisitors: val.allowVisitors !== false,
            hasVisitorPasscode: Boolean(val.hasVisitorPasscode),
            members: val.members.map((m: any) => ({
              id: String(m.id || ''),
              name: String(m.name || 'Thành viên'),
              role: String(m.role || 'Con gái'),
              age: typeof m.age === 'number' ? m.age : undefined,
              outfit: String(m.outfit || ''),
              points: Number(m.points) || 0,
              unitLabel: typeof m.unitLabel === 'string' ? m.unitLabel : undefined,
              speakingLevel: typeof m.speakingLevel === 'number' ? m.speakingLevel : undefined,
              achievementCount: typeof m.achievementCount === 'number' ? m.achievementCount : undefined,
              achievementTotal: typeof m.achievementTotal === 'number' ? m.achievementTotal : undefined
            }))
          });
        });
      }
    } catch {
      // ignore directory error
    }

    try {
      const rootRes = await fetch(`${fbUrl}/.json?shallow=true`, { cache: 'no-store' });
      const rootKeys = await rootRes.json();
      if (rootKeys && typeof rootKeys === 'object') {
        const namespaces = Object.keys(rootKeys).filter(
          (k) => k === 'b2ks_family_rpg_v16' || k.startsWith('b2ks_family_ns_')
        );
        const toProbe = namespaces
          .map((ns) => ({ ns, slug: ns === 'b2ks_family_rpg_v16' ? 'b2ks' : ns.replace(/^b2ks_family_ns_/, '') }))
          .filter((item) => item.slug !== currentSlug && !bySlug.has(item.slug) && !isDemoNeighborhood(item.slug))
          .slice(0, 12);

        await Promise.all(
          toProbe.map(async ({ ns, slug }) => {
            try {
              const [fnRes, memRes, metaRes] = await Promise.all([
                fetch(`${fbUrl}/${ns}/shared/familyName.json`, { cache: 'no-store' }),
                fetch(`${fbUrl}/${ns}/shared/members.json`, { cache: 'no-store' }),
                fetch(`${fbUrl}/${ns}/auth_meta.json`, { cache: 'no-store' })
              ]);
              const [fnVal, memVal, metaVal] = await Promise.all([fnRes.json(), memRes.json(), metaRes.json()]);
              const resolvedFamName = typeof fnVal === 'string' && fnVal.trim() ? fnVal.trim() : slug.toUpperCase();
              if (isDemoNeighborhood(slug, resolvedFamName)) return;
              if (Array.isArray(memVal) && memVal.length > 0) {
                bySlug.set(slug, {
                  slug,
                  familyName: resolvedFamName,
                  updatedAt: 0,
                  allowVisitors: metaVal?.allowVisitors !== false,
                  hasVisitorPasscode: Boolean(metaVal?.hasVisitorPasscode),
                  members: memVal.map((m: any) => ({
                    id: String(m.id || ''),
                    name: String(m.name || 'Thành viên'),
                    role: String(m.role || 'Con gái'),
                    age: typeof m.age === 'number' ? m.age : undefined,
                    outfit: String(m.outfit || ''),
                    points: Number(m.points) || 0,
                    ...extractMemberLeaderboardStats(m)
                  }))
                });
              }
            } catch {
              // ignore single namespace probe error
            }
          })
        );
      }
    } catch {
      // ignore shallow probe error
    }

    return Array.from(bySlug.values()).sort((a, b) => a.familyName.localeCompare(b.familyName));
  }

  async function refreshPhoneDirectory(silent = false): Promise<void> {
    if (!deviceConfig.firebaseUrl) {
      phoneDirectoryError = 'Chưa kết nối Firebase để tải danh sách khu phố.';
      if (smartphoneCurrentView === 'messenger') renderSmartphoneScreen();
      return;
    }
    phoneDirectoryLoading = true;
    phoneDirectoryError = null;
    if (!silent && smartphoneCurrentView === 'messenger') renderSmartphoneScreen();
    try {
      const list = await fetchOtherFamiliesDirectoryInternal();
      phoneDirectoryCache = list;
      phoneDirectoryError = list.length === 0 ? 'Chưa tìm thấy khu phố nào khác đang hoạt động.' : null;
    } catch {
      phoneDirectoryError = 'Không thể tải danh sách khu phố lúc này.';
    } finally {
      phoneDirectoryLoading = false;
      if (smartphoneCurrentView === 'messenger') renderSmartphoneScreen();
    }
  }

  async function fetchRemoteNeighborhoodMessages(targetSlug: string): Promise<void> {
    const cleanSlug = normalizeFamilySlug(targetSlug);
    if (!deviceConfig.firebaseUrl || !cleanSlug) return;
    lastRemotePhoneFetchAt = Date.now();
    try {
      const fbRoot = getFirebaseRootForSlug(cleanSlug);
      const res = await fetch(`${deviceConfig.firebaseUrl}/${fbRoot}/visitor_messages.json`, { cache: 'no-store' });
      const vmMap = await res.json();
      if (!vmMap || typeof vmMap !== 'object') return;
      const incoming = (Array.isArray(vmMap) ? vmMap : Object.values(vmMap)).filter(
        (m): m is VisitorMessage => Boolean(m && typeof m === 'object' && m.id && m.worldSlug === cleanSlug)
      );
      if (incoming.length === 0) return;
      const prevUnread = getUnreadMessageCount(getCurrentUser());
      visitorMessages = mergeVisitorMessages(visitorMessages, incoming);
      const nextUnread = getUnreadMessageCount(getCurrentUser());
      if (nextUnread > prevUnread) {
        AudioEngine.playTone(784, 'sine', 0.12, 0.06);
      }
      lastHudSignature = '';
      updateHUD();
      if (smartphoneCurrentView === 'messenger') {
        const pm = document.getElementById('smartphone-modal');
        if (pm && pm.style.display === 'flex') renderSmartphoneScreen();
      }
    } catch {
      // ignore remote message poll error
    }
  }

  function isVisitingWorld(): boolean {
    return Boolean(visitingWorld && visitingWorld.visitSlug && visitingWorld.visitSlug !== getActiveFamilySlug());
  }

  function getSessionPlayerId(): string {
    return `${getActiveFamilySlug()}__${getCurrentUser().id}`;
  }

  function getSessionPlayerName(): string {
    const me = getCurrentUser();
    const homeBrand = (state.familyName || 'B2KS').trim() || 'B2KS';
    return isVisitingWorld() ? `${me.name} (${homeBrand})` : me.name;
  }

  function getActiveWorldSlug(): string {
    return isVisitingWorld() && visitingWorld ? visitingWorld.visitSlug : getActiveFamilySlug();
  }

  function getActiveWorldFirebaseRoot(): string {
    return isVisitingWorld() && visitingWorld ? visitingWorld.visitFbRoot : getFirebaseBasePath();
  }

  function getActiveWorldLocationsState(): Pick<B2KSState, 'house' | 'buildingLayouts' | 'familyName' | 'mapTheme'> {
    if (isVisitingWorld() && visitingWorld) {
      return {
        familyName: visitingWorld.visitFamilyName,
        house: visitingWorld.hostHouse,
        buildingLayouts: visitingWorld.hostBuildingLayouts,
        mapTheme: visitingWorld.hostMapTheme || 'classic'
      };
    }
    return state;
  }

  function getActiveWorldStateView(): B2KSState {
    if (isVisitingWorld() && visitingWorld) {
      return {
        ...state,
        familyName: visitingWorld.visitFamilyName,
        house: visitingWorld.hostHouse,
        buildingLayouts: visitingWorld.hostBuildingLayouts,
        decorativeBuildings: visitingWorld.hostDecorativeBuildings,
        decorativeBuildingsUpdatedAt: visitingWorld.hostDecorativeBuildingsUpdatedAt,
        billboards: visitingWorld.hostBillboards,
        billboardText: visitingWorld.hostBillboards.board1.text,
        mapTheme: visitingWorld.hostMapTheme || 'classic',
        fleaMarketListings: state.fleaMarketListings || []
      };
    }
    return state;
  }

  function getVisitorReadStorageKey(): string {
    return `b2ks_visitor_msg_read_${getSessionPlayerId()}`;
  }

  function loadVisitorReadIds(): Set<string> {
    try {
      const raw = localStorage.getItem(getVisitorReadStorageKey());
      if (!raw) return new Set();
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return new Set(parsed.map((x) => String(x)));
    } catch {
      // ignore
    }
    return new Set();
  }

  function markVisitorMessagesRead(msgIds: string[]) {
    if (!msgIds || msgIds.length === 0) return;
    const set = loadVisitorReadIds();
    let added = false;
    msgIds.forEach((id) => {
      if (id && !set.has(id)) {
        set.add(id);
        added = true;
      }
    });
    if (!added || isActiveDemoNeighborhood()) return;
    try {
      const arr = Array.from(set).slice(-400);
      localStorage.setItem(getVisitorReadStorageKey(), JSON.stringify(arr));
    } catch {
      // ignore
    }
  }

  function pruneExpiredVisitorMessages(list: VisitorMessage[]): VisitorMessage[] {
    const cutoff = Date.now() - VISITOR_MSG_RETENTION_MS;
    return list
      .filter((m) => m && m.id && typeof m.ts === 'number' && m.ts >= cutoff)
      .sort((a, b) => a.ts - b.ts);
  }

  function computeRemoteNeighborhoodActors(): RemoteNeighborhoodActor[] {
    const now = Date.now();
    const mySid = getSessionPlayerId();
    const homeSlug = getActiveFamilySlug();
    const actors: RemoteNeighborhoodActor[] = [];
    const seenSids = new Set<string>();

    if (isVisitingWorld() && visitingWorld) {
      const vw = visitingWorld;
      vw.hostMembers.forEach((hm: Member) => {
        if (!hm || hm.scene !== 'neighborhood') return;
        const sid = `${vw.visitSlug}__${hm.id}`;
        if (sid === mySid || seenSids.has(sid)) return;
        seenSids.add(sid);
        const posOverride = vw.hostPosMap?.[hm.id];
        const ax = typeof posOverride?.x === 'number' ? posOverride.x : hm.x;
        const ay = typeof posOverride?.y === 'number' ? posOverride.y : hm.y;
        const aDir = posOverride?.dir || hm.dir || 'down';
        const aSpeech =
          posOverride?.speech && now < posOverride.speech.expiresAt
            ? posOverride.speech
            : hm.speech && now < hm.speech.expiresAt
              ? hm.speech
              : null;
        const activePet = hm.activePetId && hm.activePetId !== 'none'
          ? (hm.pets || []).find((p: OwnedPet) => p.id === hm.activePetId && p.hatched)
          : undefined;
        const activeVeh = hm.isDrivingVehicle ? getActiveMemberVehicle(hm) : null;
        actors.push({
          sessionId: sid,
          memberId: hm.id,
          kind: 'host',
          homeSlug: vw.visitSlug,
          familyName: vw.visitFamilyName,
          name: hm.name,
          displayName: `${hm.name} (${vw.visitFamilyName})`,
          role: hm.role,
          isHost: true,
          x: ax,
          y: ay,
          dir: aDir,
          hairStyle: hm.hairStyle,
          hairColor: hm.hairColor,
          skinTone: hm.skinTone,
          eyeStyle: hm.eyeStyle,
          eyeColor: hm.eyeColor,
          mouthStyle: hm.mouthStyle,
          cheekStyle: hm.cheekStyle,
          faceAccessory: hm.faceAccessory,
          shirtColor: hm.shirtColor,
          shirtPattern: hm.shirtPattern,
          pantsColor: hm.pantsColor,
          pantsStyle: hm.pantsStyle,
          outfit: hm.outfit || '',
          speech: aSpeech,
          activePet: activePet ? { ...activePet } : null,
          isDrivingVehicle: Boolean((posOverride?.isDrivingVehicle ?? hm.isDrivingVehicle) && (posOverride?.activeVehicle || activeVeh)),
          activeVehicle: (posOverride?.activeVehicle as GarageVehicleConfig | null) || activeVeh,
          altitude: typeof posOverride?.altitude === 'number' ? posOverride.altitude : (hm.altitude || 0),
          ts: vw.hostPosTimestamps[hm.id] || 0
        });
      });
    }

    Object.values(visitorPresenceMap).forEach((vp) => {
      if (!vp || !vp.sessionId || vp.sessionId === mySid || seenSids.has(vp.sessionId)) return;
      if (!vp.ts || now - vp.ts > VISITOR_TTL_MS) return;
      if (!isVisitingWorld() && vp.homeSlug === homeSlug) return;
      seenSids.add(vp.sessionId);
      actors.push({
        sessionId: vp.sessionId,
        memberId: vp.memberId,
        kind: 'visitor',
        homeSlug: vp.homeSlug,
        familyName: vp.homeFamilyName,
        name: vp.name,
        displayName: `${vp.name} (${vp.homeFamilyName})`,
        role: vp.role,
        isHost: false,
        x: vp.x,
        y: vp.y,
        dir: vp.dir || 'down',
        hairStyle: vp.hairStyle,
        hairColor: vp.hairColor,
        skinTone: vp.skinTone,
        eyeStyle: vp.eyeStyle,
        eyeColor: vp.eyeColor,
        mouthStyle: vp.mouthStyle,
        cheekStyle: vp.cheekStyle,
        faceAccessory: vp.faceAccessory,
        shirtColor: vp.shirtColor,
        shirtPattern: vp.shirtPattern,
        pantsColor: vp.pantsColor,
        pantsStyle: vp.pantsStyle,
        outfit: vp.outfit || '',
        speech: vp.speech && now < vp.speech.expiresAt ? vp.speech : null,
        activePet: vp.activePet ? { ...vp.activePet } : null,
        isDrivingVehicle: Boolean(vp.isDrivingVehicle && vp.activeVehicle),
        activeVehicle: vp.activeVehicle || null,
        altitude: typeof vp.altitude === 'number' ? vp.altitude : 0,
        ts: vp.ts
      });
    });

    return actors;
  }

  function pushVisitorPresence(force = false) {
    if (!deviceConfig.firebaseUrl || !isGameUnlocked || !isVisitingWorld() || !visitingWorld || isActiveDemoNeighborhood()) return;
    const now = Date.now();
    if (!force && now - lastVisitorPresencePushAt < 1050) return;
    lastVisitorPresencePushAt = now;
    const me = getCurrentUser();
    const mySid = getSessionPlayerId();
    const homeBrand = (state.familyName || 'B2KS').trim() || 'B2KS';
    const activePet = getActivePet(me);
    const activeVeh = me.isDrivingVehicle ? getActiveMemberVehicle(me) : null;
    const payload: VisitorPresence = {
      sessionId: mySid,
      memberId: me.id,
      homeSlug: getActiveFamilySlug(),
      homeFamilyName: homeBrand,
      name: me.name,
      role: me.role,
      x: Math.round(me.x),
      y: Math.round(me.y),
      dir: me.dir || 'down',
      hairStyle: me.hairStyle,
      hairColor: me.hairColor,
      skinTone: me.skinTone,
      eyeStyle: me.eyeStyle,
      eyeColor: me.eyeColor,
      mouthStyle: me.mouthStyle,
      cheekStyle: me.cheekStyle,
      faceAccessory: me.faceAccessory,
      shirtColor: me.shirtColor,
      shirtPattern: me.shirtPattern,
      pantsColor: me.pantsColor,
      pantsStyle: me.pantsStyle,
      outfit: me.outfit || '',
      speech: me.speech && now < me.speech.expiresAt ? me.speech : null,
      activePet: activePet ? { ...activePet } : null,
      isDrivingVehicle: Boolean(activeVeh),
      activeVehicle: activeVeh,
      altitude: activeVeh && isFlyingVehicle(activeVeh) ? Number(flyingAltitude.toFixed(2)) : 0,
      ts: now
    };
    fetch(`${deviceConfig.firebaseUrl}/${visitingWorld.visitFbRoot}/visitors/${encodeURIComponent(mySid)}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).catch(() => {});
  }

  function cleanupVisitorPresence(visitFbRoot?: string, useKeepalive = false) {
    const fbRoot = visitFbRoot || visitingWorld?.visitFbRoot;
    if (!deviceConfig.firebaseUrl || !fbRoot) return;
    const mySid = getSessionPlayerId();
    try {
      fetch(`${deviceConfig.firebaseUrl}/${fbRoot}/visitors/${encodeURIComponent(mySid)}.json`, {
        method: 'DELETE',
        keepalive: useKeepalive
      }).catch(() => {});
    } catch {
      // ignore
    }
  }

  function buildVisitorChatRecord(
    text: string,
    recipientSessionId: string,
    targetWorldSlugOverride?: string,
    recipientDisplay?: { name?: string; familyName?: string }
  ): VisitorMessage {
    const me = getCurrentUser();
    const homeBrand = (state.familyName || 'B2KS').trim() || 'B2KS';
    const isGroup = recipientSessionId === 'visitor_group';
    const resolvedWorldSlug = targetWorldSlugOverride ? normalizeFamilySlug(targetWorldSlugOverride) : getActiveWorldSlug();
    return {
      id: `vmsg_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      worldSlug: resolvedWorldSlug,
      channelId: isGroup ? 'visitor_group' : [getSessionPlayerId(), recipientSessionId].sort().join('__'),
      fromSessionId: getSessionPlayerId(),
      fromName: me.name,
      fromFamilyName: homeBrand,
      fromHomeSlug: getActiveFamilySlug(),
      fromRole: me.role,
      toSessionId: isGroup ? 'visitor_group' : recipientSessionId,
      toName: !isGroup ? recipientDisplay?.name : undefined,
      toFamilyName: !isGroup ? recipientDisplay?.familyName : undefined,
      text,
      ts: Date.now()
    };
  }

  function sendVisitorMessage(
    text: string,
    recipientSessionId: string,
    targetWorldSlugOverride?: string,
    recipientDisplay?: { name?: string; familyName?: string }
  ) {
    const homeSlug = getActiveFamilySlug();
    const inferredSlug =
      targetWorldSlugOverride
        ? normalizeFamilySlug(targetWorldSlugOverride)
        : !isVisitingWorld() && recipientSessionId !== 'visitor_group' && recipientSessionId.includes('__')
          ? normalizeFamilySlug(recipientSessionId.split('__')[0])
          : getActiveWorldSlug();
    const msg = buildVisitorChatRecord(text, recipientSessionId, inferredSlug, recipientDisplay);
    visitorMessages = mergeVisitorMessages(visitorMessages, [msg]);
    markVisitorMessagesRead([msg.id]);
    if (deviceConfig.firebaseUrl && !isActiveDemoNeighborhood()) {
      const targetFbRoot = getFirebaseRootForSlug(inferredSlug);
      fetch(`${deviceConfig.firebaseUrl}/${targetFbRoot}/visitor_messages/${encodeURIComponent(msg.id)}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(msg)
      }).catch(() => {});
      // Symmetric mirror copy to sender's own visitor_messages when chatting across neighborhoods (0 data conflict)
      const homeFbRoot = getFirebaseBasePath();
      if (targetFbRoot !== homeFbRoot) {
        fetch(`${deviceConfig.firebaseUrl}/${homeFbRoot}/visitor_messages/${encodeURIComponent(msg.id)}.json`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(msg)
        }).catch(() => {});
      }
    }
  }

  function guardRestrictedWhileVisiting(featureName?: string): boolean {
    if (!isVisitingWorld()) return false;
    AudioEngine.playError();
    const visitName = visitingWorld?.visitFamilyName || 'khu phố bạn';
    showToast(
      `🌀 Đang tham quan ${visitName}${featureName ? ` — không thể dùng "${featureName}"` : ''}! Chỉ hỗ trợ Trò chuyện, Nhắn tin, Khu vui chơi & Sân bóng.`
    );
    return true;
  }

  function returnHomeNeighborhood(silent = false) {
    if (!visitingWorld) return;
    const prevName = visitingWorld.visitFamilyName;
    const prevFbRoot = visitingWorld.visitFbRoot;
    arcadeEngine.forceLeaveIfActive();
    soccerGame.forceLeaveIfActive();
    cleanupVisitorPresence(prevFbRoot, false);
    visitingWorld = null;
    visitorPresenceMap = {};
    visitorMessages = [];
    phoneSelectedRemoteSlug = null;
    phoneRemotePickerOpen = false;
    phoneRemotePasscodePromptSlug = null;
    activeNavTargetId = null;
    if (smartphoneCurrentView === 'messenger') {
      smartphoneChatTargetId = 'family_group';
    }

    const me = getCurrentUser();
    const portalLoc = resolveNeighborhoodLocations(state).find((l) => l.id === 'magic_portal');
    controller3d?.clearTapTarget();
    const wasDrivingVeh = me.isDrivingVehicle ? getActiveMemberVehicle(me) : null;
    if (wasDrivingVeh) {
      const homeLocs = resolveNeighborhoodLocations(state);
      const portalOriginX = portalLoc ? portalLoc.x : MAGIC_PORTAL_POS.x;
      const portalOriginY = (portalLoc ? portalLoc.y : MAGIC_PORTAL_POS.y) + 65;
      const roadSpawn = findNearestDrivableRoadPoint(portalOriginX, portalOriginY, state.mapTheme, homeLocs, state.decorativeBuildings);
      syncParkedSlotVehiclesForCurrentUser(me);
      if (me.parkedVehicleSlots) delete me.parkedVehicleSlots[wasDrivingVeh.id];
      deployedVehicles = deployedVehicles.filter((dv) => dv.vehicleId !== wasDrivingVeh.id);
      const myOnStreet = deployedVehicles.filter((dv) => dv.ownerMemberId === me.id);
      if (myOnStreet.length >= MAX_DEPLOYED_VEHICLES) {
        const dropId = myOnStreet[0].vehicleId;
        deployedVehicles = deployedVehicles.filter((dv) => dv.vehicleId !== dropId);
      }
      deployedVehicles.push({
        vehicleId: wasDrivingVeh.id,
        ownerMemberId: me.id,
        config: { ...wasDrivingVeh },
        x: roadSpawn.x,
        y: roadSpawn.y,
        yaw: roadSpawn.yaw,
        altitude: 0,
        deployedAt: Date.now()
      });
      me.scene = 'neighborhood';
      me.privateRoomId = null;
      me.x = roadSpawn.x;
      me.y = roadSpawn.y;
      me.dir = 'down';
      me.isDrivingVehicle = true;
      me.activeVehicleId = wasDrivingVeh.id;
      me.altitude = 0;
      flyingAltitude = 0;
      fpPitchRad = 0;
      fpRollRad = 0;
      fpHeadingYaw = roadSpawn.yaw;
      playerWorldAngle = Math.PI / 2 - fpHeadingYaw;
      smoothPlayerWorldAngle = playerWorldAngle;
      fpSpeedPx = 0;
      setDrivingViewModeRuntime(drivingViewMode);
    } else {
      syncParkedSlotVehiclesForCurrentUser(me);
      exitVehicleOnSceneOrMemberChange(me);
      me.scene = 'neighborhood';
      me.x = portalLoc ? portalLoc.x : MAGIC_PORTAL_POS.x;
      me.y = (portalLoc ? portalLoc.y : MAGIC_PORTAL_POS.y) + 55;
      me.dir = 'down';
    }

    lastHudSignature = '';
    updateHUD();
    pullFromFirebase();
    notifySubscribers();
    if (!silent) {
      AudioEngine.playSuccess();
      const homeBrand = (state.familyName || 'B2KS').trim() || 'B2KS';
      showToast(
        wasDrivingVeh
          ? `${isFlyingVehicle(wasDrivingVeh) ? '🚀' : '🚗'}🏠 Đã lái "${wasDrivingVeh.name}" trở về khu phố ${homeBrand}!`
          : `🏠 Đã rời ${prevName} và quay về khu phố ${homeBrand}!`
      );
    }
  }

  async function enterNeighborhoodPortal(targetSlugInput: string, passcodeInput = ''): Promise<{ ok: boolean; msg: string }> {
    const cleanSlug = normalizeFamilySlug(targetSlugInput);
    const homeSlug = getActiveFamilySlug();
    if (!cleanSlug || cleanSlug === homeSlug) {
      return { ok: false, msg: '🏠 Bạn đang ở khu phố nhà mình rồi!' };
    }
    if (isDemoNeighborhood(cleanSlug)) {
      return { ok: false, msg: '❌ Khu phố này không tồn tại hoặc không nhận khách!' };
    }
    const fbUrl = deviceConfig.firebaseUrl;
    if (!fbUrl) {
      return { ok: false, msg: '⚠️ Chưa kết nối máy chủ Firebase để tham quan khu phố khác!' };
    }
    const visitFbRoot = cleanSlug === 'b2ks' ? 'b2ks_family_rpg_v16' : `b2ks_family_ns_${cleanSlug}`;

    try {
      const [metaRes, sharedRes, dirRes, fleaRes] = await Promise.all([
        fetch(`${fbUrl}/${visitFbRoot}/auth_meta.json`, { cache: 'no-store' }),
        fetch(`${fbUrl}/${visitFbRoot}/shared.json`, { cache: 'no-store' }),
        fetch(`${fbUrl}/b2ks_family_directory/${cleanSlug}.json`, { cache: 'no-store' }),
        fetch(`${fbUrl}/${visitFbRoot}/flea_market.json`, { cache: 'no-store' })
      ]);
      const [remoteMeta, remoteShared, remoteDir, remoteFlea] = await Promise.all([
        metaRes.json().catch(() => null),
        sharedRes.json().catch(() => null),
        dirRes.json().catch(() => null),
        fleaRes.json().catch(() => null)
      ]);

      if (remoteDir && remoteDir.deleted === true) {
        return { ok: false, msg: '❌ Khu phố này không còn hoạt động!' };
      }
      if (!remoteShared || !Array.isArray(remoteShared.members) || remoteShared.members.length === 0) {
        return { ok: false, msg: '❌ Không tìm thấy dữ liệu khu phố đích!' };
      }

      const allowVisitors =
        remoteMeta && typeof remoteMeta.allowVisitors === 'boolean'
          ? remoteMeta.allowVisitors
          : remoteShared && typeof remoteShared.allowVisitors === 'boolean'
            ? remoteShared.allowVisitors
            : remoteDir && typeof remoteDir.allowVisitors === 'boolean'
              ? remoteDir.allowVisitors
              : true;

      if (!allowVisitors) {
        AudioEngine.playError();
        return { ok: false, msg: '🔒 Gia đình này hiện đang đóng cổng không nhận khách tham quan!' };
      }

      const expectedPasscode = String(
        (remoteMeta && remoteMeta.visitorPasscode) || (remoteShared && remoteShared.visitorPasscode) || ''
      ).trim();
      if (expectedPasscode && String(passcodeInput || '').trim() !== expectedPasscode) {
        AudioEngine.playError();
        return { ok: false, msg: '🔑 Sai mật khẩu ghé thăm do phụ huynh khu phố này cài đặt!' };
      }

      // Clean up any previous visiting session or local indoor state
      arcadeEngine.forceLeaveIfActive();
      soccerGame.forceLeaveIfActive();
      if (visitingWorld) {
        cleanupVisitorPresence(visitingWorld.visitFbRoot, false);
      }

      const visitFamilyName = String(
        remoteShared.familyName || remoteMeta?.familyName || remoteDir?.familyName || cleanSlug.toUpperCase()
      ).trim() || cleanSlug.toUpperCase();

      const hostBillboards = normalizeBillboardSettings(remoteShared.billboards, remoteShared.billboardText);
      const hostHouse = remoteShared.house && typeof remoteShared.house === 'object'
        ? { plotIndex: Number(remoteShared.house.plotIndex ?? 1), style: String(remoteShared.house.style || 'modern') }
        : { plotIndex: 1, style: 'modern' };
      const hostBuildingLayouts = remoteShared.buildingLayouts && typeof remoteShared.buildingLayouts === 'object'
        ? { ...remoteShared.buildingLayouts }
        : {};
      const hostDecor = Array.isArray(remoteShared.decorativeBuildings)
        ? normalizeDecorativeBuildings(remoteShared.decorativeBuildings)
        : DEFAULT_DECORATIVE_BUILDINGS.map((d) => ({ ...d }));
      const parsedFlea = parseFleaMarketPayload(remoteFlea);
      const hostListings = parsedFlea.hasPayload
        ? parsedFlea.items
        : Array.isArray(remoteShared.fleaMarketListings)
          ? remoteShared.fleaMarketListings
          : [];

      const nextVisitingWorld: VisitingWorldState = {
        visitSlug: cleanSlug,
        visitFbRoot,
        visitFamilyName,
        enteredAt: Date.now(),
        hostHouse,
        hostBuildingLayouts,
        hostDecorativeBuildings: hostDecor,
        hostDecorativeBuildingsUpdatedAt: Number(remoteShared.decorativeBuildingsUpdatedAt) || 0,
        hostBillboards,
        hostMapTheme: normalizeMapTerrainTheme(remoteShared.mapTheme),
        hostFleaMarketListings: hostListings,
        hostMembers: Array.isArray(remoteShared.members) ? remoteShared.members : [],
        hostPosMap: {},
        hostPosTimestamps: {}
      };
      visitingWorld = nextVisitingWorld;
      visitorPresenceMap = {};
      visitorMessages = [];
      phoneSelectedRemoteSlug = null;
      phoneRemotePickerOpen = false;
      phoneRemotePasscodePromptSlug = null;
      activeNavTargetId = null;

      // Teleport local avatar into the host's Magic Portal entrance (strictly outdoors, preserving active driving vehicle!)
      const me = getCurrentUser();
      const hostLocs = resolveNeighborhoodLocations({
        house: nextVisitingWorld.hostHouse,
        buildingLayouts: nextVisitingWorld.hostBuildingLayouts,
        familyName: nextVisitingWorld.visitFamilyName,
        mapTheme: nextVisitingWorld.hostMapTheme
      });
      const hostPortalLoc = hostLocs.find((l) => l.id === 'magic_portal');
      controller3d?.clearTapTarget();
      const drivingVeh = me.scene === 'neighborhood' && me.isDrivingVehicle ? getActiveMemberVehicle(me) : null;
      if (drivingVeh) {
        const portalX = hostPortalLoc ? hostPortalLoc.x : MAGIC_PORTAL_POS.x;
        const portalY = (hostPortalLoc ? hostPortalLoc.y : MAGIC_PORTAL_POS.y) + 65;
        const roadSpawn = findNearestDrivableRoadPoint(portalX, portalY, nextVisitingWorld.hostMapTheme, hostLocs, nextVisitingWorld.hostDecorativeBuildings);
        deployedVehicles = [
          {
            vehicleId: drivingVeh.id,
            ownerMemberId: me.id,
            config: { ...drivingVeh },
            x: roadSpawn.x,
            y: roadSpawn.y,
            yaw: roadSpawn.yaw,
            altitude: 0,
            deployedAt: Date.now()
          }
        ];
        me.scene = 'neighborhood';
        me.privateRoomId = null;
        me.x = roadSpawn.x;
        me.y = roadSpawn.y;
        me.dir = 'down';
        me.isDrivingVehicle = true;
        me.activeVehicleId = drivingVeh.id;
        me.altitude = 0;
        flyingAltitude = 0;
        fpPitchRad = 0;
        fpRollRad = 0;
        fpHeadingYaw = roadSpawn.yaw;
        playerWorldAngle = Math.PI / 2 - fpHeadingYaw;
        smoothPlayerWorldAngle = playerWorldAngle;
        fpSpeedPx = 0;
        setDrivingViewModeRuntime(drivingViewMode);
      } else {
        deployedVehicles = [];
        exitVehicleOnSceneOrMemberChange(me);
        me.scene = 'neighborhood';
        me.privateRoomId = null;
        me.x = hostPortalLoc ? hostPortalLoc.x : MAGIC_PORTAL_POS.x;
        me.y = (hostPortalLoc ? hostPortalLoc.y : MAGIC_PORTAL_POS.y) + 60;
        me.dir = 'down';
      }

      if (smartphoneCurrentView === 'tasks' || smartphoneCurrentView === 'robot') {
        smartphoneCurrentView = 'home';
      } else if (smartphoneCurrentView === 'messenger') {
        smartphoneChatTargetId = 'visitor_group';
      }

      pushVisitorPresence(true);
      pullFromFirebase();
      lastHudSignature = '';
      updateHUD();
      notifySubscribers();
      AudioEngine.playSuccess();
      triggerConfetti();
      showToast(
        drivingVeh
          ? `${isFlyingVehicle(drivingVeh) ? '🚀' : '🚗'}🌀 Đã lái "${drivingVeh.name}" qua Cánh Cửa Thần Kỳ đến khu phố ${visitFamilyName}!`
          : `🌀 Chào mừng đến tham quan khu phố ${visitFamilyName}!`
      );
      return { ok: true, msg: `🌀 Đã dịch chuyển sang khu phố ${visitFamilyName}!` };
    } catch {
      AudioEngine.playError();
      return { ok: false, msg: '❌ Lỗi kết nối khi mở Cánh Cửa Thần Kỳ!' };
    }
  }

  if (typeof window !== 'undefined') {
    const flushStateOnLeave = () => {
      if (isGameUnlocked && !visitingWorld) {
        try {
          saveGame(true);
        } catch {
          // ignore
        }
      }
      if (visitingWorld) cleanupVisitorPresence(visitingWorld.visitFbRoot, true);
    };
    window.addEventListener('beforeunload', flushStateOnLeave);
    window.addEventListener('pagehide', flushStateOnLeave);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') {
        flushStateOnLeave();
      }
    });
  }

  function touchMemberData(member: Member, ts = Date.now()) {
    if (!member) return;
    member.memberUpdatedAt = Math.max(ts, (member.memberUpdatedAt || 0) + 1);
    dirtyMemberIds.add(member.id);
  }

  function snapshotPushedMemberTimestamps() {
    const next: Record<string, number> = {};
    state.members.forEach((m) => {
      next[m.id] = m.memberUpdatedAt || 0;
    });
    lastPushedMemberUpdatedAt = next;
  }

  function syncSeenTasksBaseline() {
    (state.tasks || []).forEach((t) => {
      if (t && typeof t.id === 'number') seenTaskIds.add(t.id);
    });
    hasInitializedSeenTasks = true;
  }

  function getNotificationStatus(): {
    supported: boolean;
    permission: NotificationPermission | 'unsupported';
    hasServiceWorker: boolean;
    enabled: boolean;
  } {
    const supported = typeof window !== 'undefined' && 'Notification' in window;
    const permission: NotificationPermission | 'unsupported' = supported ? Notification.permission : 'unsupported';
    const hasServiceWorker = typeof navigator !== 'undefined' && 'serviceWorker' in navigator;
    const prefEnabled = localStorage.getItem('b2ks_task_notif_enabled') !== '0';
    return {
      supported,
      permission,
      hasServiceWorker,
      enabled: supported && permission === 'granted' && prefEnabled
    };
  }

  function updateNotificationHudUI() {
    const status = getNotificationStatus();
    const btn = document.getElementById('hud-notif-btn');
    const ico = document.getElementById('hud-notif-ico');
    const lbl = document.getElementById('hud-notif-lbl');
    if (!btn) return;
    if (!status.supported) {
      if (ico) ico.textContent = '🔕';
      if (lbl) lbl.textContent = 'Không HT';
      btn.title = 'Trình duyệt không hỗ trợ thông báo hệ thống';
      return;
    }
    if (status.enabled) {
      if (ico) ico.textContent = '🔔';
      if (lbl) lbl.textContent = 'Thông báo';
      btn.style.boxShadow = '0 0 0 2px #10B981 inset';
      btn.title = 'Thông báo bài tập đang BẬT (Bấm để tắt hoặc thử)';
    } else if (status.permission === 'denied') {
      if (ico) ico.textContent = '🔕';
      if (lbl) lbl.textContent = 'Bị chặn';
      btn.style.boxShadow = '';
      btn.title = 'Thông báo đang bị trình duyệt chặn';
    } else {
      if (ico) ico.textContent = '🔔';
      if (lbl) lbl.textContent = 'Bật TB';
      btn.style.boxShadow = '';
      btn.title = 'Bấm để bật thông báo khi Bố/Mẹ giao bài tập mới';
    }
  }

  async function dispatchSystemNotification(title: string, body: string, tag?: string, taskId?: number) {
    const status = getNotificationStatus();
    if (!status.enabled) return;
    const payload: NotificationOptions & { renotify?: boolean } = {
      body,
      icon: './pwa-192x192.png',
      badge: './pwa-192x192.png',
      tag: tag || 'b2ks-task',
      renotify: true,
      data: { taskId: taskId || null }
    };
    try {
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg && typeof reg.showNotification === 'function') {
          await reg.showNotification(title, payload);
          return;
        }
      }
    } catch {
      // fallback to window.Notification
    }
    try {
      const n = new Notification(title, payload);
      n.onclick = () => {
        try {
          window.focus();
          if (isGameUnlocked) openSmartphoneModal('tasks');
          n.close();
        } catch {
          // ignore
        }
      };
    } catch {
      // ignore Notification error
    }
  }

  async function requestNotificationPermission(): Promise<{ ok: boolean; permission: NotificationPermission | 'unsupported'; msg: string }> {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      updateNotificationHudUI();
      return {
        ok: false,
        permission: 'unsupported',
        msg: '⚠️ Trình duyệt hiện tại chưa hỗ trợ thông báo OS (trên iPhone hãy Cài vào màn hình chính iOS 16.4+).'
      };
    }
    if (Notification.permission === 'granted') {
      localStorage.setItem('b2ks_task_notif_enabled', '1');
      updateNotificationHudUI();
      return { ok: true, permission: 'granted', msg: '🔔 Thông báo bài tập mới đang BẬT!' };
    }
    if (Notification.permission === 'denied') {
      updateNotificationHudUI();
      return {
        ok: false,
        permission: 'denied',
        msg: '❌ Trình duyệt đang chặn Thông báo. Hãy bấm biểu tượng 🔒 trên thanh địa chỉ để Cho phép Thông báo!'
      };
    }
    try {
      const res = await Notification.requestPermission();
      if (res === 'granted') {
        localStorage.setItem('b2ks_task_notif_enabled', '1');
        updateNotificationHudUI();
        const brand = (state.familyName || 'Gia Đình').trim() || 'Gia Đình';
        dispatchSystemNotification(`🔔 Đã bật thông báo ${brand}!`, 'Khi bố/mẹ giao bài tập hoặc việc nhà mới, các con sẽ nhận được thông báo ngay.');
        return { ok: true, permission: 'granted', msg: '🔔 Đã bật thông báo bài tập & nhiệm vụ mới!' };
      }
      updateNotificationHudUI();
      return {
        ok: false,
        permission: res,
        msg: res === 'denied'
          ? '❌ Bạn đã từ chối quyền thông báo. Có thể bật lại trong Cài đặt trang web.'
          : 'ℹ️ Chưa cấp quyền thông báo.'
      };
    } catch {
      updateNotificationHudUI();
      return { ok: false, permission: Notification.permission, msg: '⚠️ Không thể xin quyền thông báo lúc này.' };
    }
  }

  async function sendTestNotification(): Promise<boolean> {
    const res = await requestNotificationPermission();
    if (!res.ok) {
      showToast(res.msg);
      return false;
    }
    AudioEngine.init();
    AudioEngine.playNotificationChime();
    const cur = getCurrentUser();
    const msg = `Chào ${cur.name}! Thông báo bài tập đang hoạt động tốt trên thiết bị này.`;
    showToast(`🔔 ${msg}`);
    const brand = (state.familyName || 'Gia Đình').trim() || 'Gia Đình';
    await dispatchSystemNotification(`📬 Thử Thông Báo ${brand}`, msg, 'b2ks-test-notif');
    return true;
  }

  function isTaskRelevantToMember(t: TaskItem, member: Member): boolean {
    if (!t || t.status !== 'pending' || !member) return false;
    if (t.creatorId === member.id) return false;
    if (t.type === 'family_quest') {
      return !Array.isArray(t.participantIds) || t.participantIds.includes(member.id);
    }
    return t.assigneeId === member.id;
  }

  function detectAndNotifyNewTasks() {
    if (!hasInitializedSeenTasks) {
      syncSeenTasksBaseline();
      return;
    }
    const newlyArrived: TaskItem[] = [];
    (state.tasks || []).forEach((t) => {
      if (!t || typeof t.id !== 'number') return;
      if (!seenTaskIds.has(t.id)) {
        seenTaskIds.add(t.id);
        newlyArrived.push(t);
      }
    });
    if (!isGameUnlocked || newlyArrived.length === 0) return;

    const cur = getCurrentUser();
    const relevant = newlyArrived.filter((t) => isTaskRelevantToMember(t, cur));
    if (relevant.length === 0) return;

    const latest = relevant[relevant.length - 1];
    const creatorName = state.members.find((m) => m.id === latest.creatorId)?.name || 'Bố/Mẹ';
    const typeLabel =
      latest.type === 'homework' ? '📚 Bài tập mới' : latest.type === 'family_quest' ? '🤝 Nhiệm vụ đồng đội' : '🧹 Việc nhà mới';
    const summary =
      relevant.length === 1
        ? `${typeLabel} từ ${creatorName}: "${latest.title}" (+${latest.reward}⭐)`
        : `Có ${relevant.length} nhiệm vụ mới từ ${creatorName}! Mới nhất: "${latest.title}"`;

    AudioEngine.playNotificationChime();
    showToast(`🔔 ${summary}`);
    triggerSpeechBubble(cur, `Có nhiệm vụ mới: ${latest.title}! 📬`, false);
    const brand = (state.familyName || 'Gia Đình').trim() || 'Gia Đình';
    dispatchSystemNotification(`📬 ${brand} — Nhiệm vụ mới!`, summary, `b2ks-task-${latest.id}`, latest.id);

    const status = getNotificationStatus();
    if (!notifPromptShownForSession && status.supported && status.permission === 'default') {
      notifPromptShownForSession = true;
      window.setTimeout(() => {
        showToast('💡 Bấm nút 🔔 "Bật TB" trên thanh công cụ để nhận thông báo cả khi thu nhỏ app!');
      }, 1800);
    }

    const tasksModal = document.getElementById('tasks-modal');
    if (tasksModal && tasksModal.style.display === 'flex') renderTasksModal();
    const phoneModal = document.getElementById('smartphone-modal');
    if (phoneModal && phoneModal.style.display === 'flex') renderSmartphoneScreen();
  }

  if (typeof navigator !== 'undefined' && navigator.serviceWorker) {
    navigator.serviceWorker.addEventListener('message', (ev) => {
      if (ev.data && ev.data.type === 'B2KS_OPEN_TASKS' && isGameUnlocked) {
        openSmartphoneModal('tasks');
      }
    });
  }

  let deviceConfig: { currentMemberId: string; isLockedToMember: boolean; firebaseUrl: string; lastFamilyName?: string } = (() => {
    try {
      const parsed = JSON.parse(localStorage.getItem('b2ks_v16_device') || 'null');
      if (parsed) {
        if (!parsed.firebaseUrl) parsed.firebaseUrl = DEFAULT_FIREBASE_URL;
        return parsed;
      }
    } catch {
      // ignore
    }
    return { currentMemberId: 'dad', isLockedToMember: false, firebaseUrl: DEFAULT_FIREBASE_URL, lastFamilyName: 'B2KS' };
  })();

  function saveDeviceConfig() {
    localStorage.setItem('b2ks_v16_device', JSON.stringify(deviceConfig));
  }

  const LAST_FAMILY_KEY = 'b2ks_last_login_family_v1';
  const LEGACY_STORAGE_KEY = 'b2ks_daily_routines_rpg_v16';
  const SHARED_ENGLISH_STORAGE_KEY = 'b2ks_shared_english_bank_v2';
  const SHARED_SPEAKING_STORAGE_KEY = 'b2ks_shared_speaking_bank_v1';
  const SHARED_BIBLE_STORAGE_KEY = 'b2ks_shared_bible_bank_v1';
  const ADMIN_ANN_STORAGE_KEY = 'b2ks_global_admin_announcement_v1';
  const SEEN_ADMIN_ANN_TS_KEY = 'b2ks_seen_admin_ann_ts';
  const GLOBAL_ACT_CFG_STORAGE_KEY = 'b2ks_global_activity_configs_v1';
  const GLOBAL_FLEA_STORAGE_KEY = 'b2ks_global_flea_market_v1';

  let globalEnglishBank: EnglishQuestion[] = DEFAULT_ENGLISH_BANK.map((q) => ({ ...q }));
  let sharedEnglishBankUpdatedAt = 0;
  let lastSharedEnglishMetaCheckAt = 0;

  let globalSpeakingBank: SpeakingBankQuestion[] = DEFAULT_SPEAKING_BANK.map((q) => ({ ...q }));
  let sharedSpeakingBankUpdatedAt = 0;
  let lastSharedSpeakingMetaCheckAt = 0;

  let globalBibleBank: BibleQuestion[] = DEFAULT_BIBLE_BANK.map((q) => ({ ...q }));
  let sharedBibleBankUpdatedAt = 0;
  let lastSharedBibleMetaCheckAt = 0;

  let globalActivityConfigs: Record<ActivityConfigId, ActivityConfigItem> = { ...DEFAULT_ACTIVITY_CONFIGS };
  let globalActivityConfigsUpdatedAt = 0;
  let lastGlobalActCfgCheckAt = 0;
  let lastGlobalFleaFetchAt = 0;

  let globalAdminAnnouncement: AdminAnnouncementConfig = {
    enabled: false,
    title: 'Thông báo từ Quản trị viên',
    content: '',
    updatedAt: 0,
    updatedBy: 'Admin'
  };
  let lastGlobalAdminAnnCheckAt = 0;

  function normalizeActivityConfigsMap(raw: unknown): Record<ActivityConfigId, ActivityConfigItem> {
    const out = { ...DEFAULT_ACTIVITY_CONFIGS };
    if (raw && typeof raw === 'object') {
      const obj = raw as Partial<Record<ActivityConfigId, Partial<ActivityConfigItem>>>;
      (Object.keys(DEFAULT_ACTIVITY_CONFIGS) as ActivityConfigId[]).forEach((k) => {
        const base = DEFAULT_ACTIVITY_CONFIGS[k];
        const d = obj[k];
        if (!d || typeof d !== 'object') return;
        out[k] = {
          ...base,
          enabled: typeof d.enabled === 'boolean' ? d.enabled : base.enabled,
          reward: Math.max(0, Math.min(200, Math.round(Number(d.reward ?? base.reward) || 0))),
          cooldownMs:
            base.cooldownMs !== undefined || d.cooldownMs !== undefined
              ? Math.max(0, Math.min(3600000, Math.round(Number(d.cooldownMs ?? base.cooldownMs ?? 0) || 0)))
              : undefined,
          maxPerDay:
            base.maxPerDay !== undefined || d.maxPerDay !== undefined
              ? Math.max(1, Math.min(200, Math.round(Number(d.maxPerDay ?? base.maxPerDay ?? 1) || 1)))
              : undefined
        };
      });
    }
    return out;
  }

  function loadLocalGlobalActivityConfigs() {
    try {
      const raw = localStorage.getItem(GLOBAL_ACT_CFG_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          globalActivityConfigs = normalizeActivityConfigsMap(parsed.configs || parsed);
          globalActivityConfigsUpdatedAt = Number(parsed.updatedAt) || 0;
          if (state) {
            state.activityConfigs = { ...globalActivityConfigs };
            state.activityConfigsUpdatedAt = globalActivityConfigsUpdatedAt;
          }
        }
      }
    } catch {
      // ignore
    }
  }

  function saveLocalGlobalActivityConfigs(configs: Record<ActivityConfigId, ActivityConfigItem>, ts: number) {
    globalActivityConfigs = normalizeActivityConfigsMap(configs);
    globalActivityConfigsUpdatedAt = ts;
    try {
      localStorage.setItem(
        GLOBAL_ACT_CFG_STORAGE_KEY,
        JSON.stringify({ configs: globalActivityConfigs, updatedAt: ts })
      );
    } catch {
      // ignore
    }
    if (state) {
      state.activityConfigs = { ...globalActivityConfigs };
      state.activityConfigsUpdatedAt = ts;
    }
  }

  function fetchGlobalActivityConfigs(force = false) {
    if (!deviceConfig.firebaseUrl) return;
    const now = Date.now();
    if (!force && now - lastGlobalActCfgCheckAt < 10000) return;
    lastGlobalActCfgCheckAt = now;
    fetch(`${deviceConfig.firebaseUrl}/b2ks_global_activity_configs_v1.json`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((remote) => {
        if (!remote || typeof remote !== 'object') return;
        const remoteTs = Number(remote.updatedAt) || 0;
        const rawConfigs = remote.configs || remote;
        if (!rawConfigs || typeof rawConfigs !== 'object') return;
        if (remoteTs > globalActivityConfigsUpdatedAt || (globalActivityConfigsUpdatedAt === 0 && remoteTs >= 0)) {
          saveLocalGlobalActivityConfigs(normalizeActivityConfigsMap(rawConfigs), remoteTs || Date.now());
          lastHudSignature = '';
          updateHUD();
          notifySubscribers();
        }
      })
      .catch(() => {});
  }

  function loadLocalGlobalFleaMarket() {
    try {
      const raw = localStorage.getItem(GLOBAL_FLEA_STORAGE_KEY);
      if (raw) {
        const parsed = parseFleaMarketPayload(JSON.parse(raw));
        if (parsed.hasPayload && state) {
          state.fleaMarketListings = parsed.items;
        }
      }
    } catch {
      // ignore
    }
  }

  function saveLocalGlobalFleaMarket(listings: FleaMarketListing[], ts = Date.now()) {
    try {
      localStorage.setItem(GLOBAL_FLEA_STORAGE_KEY, JSON.stringify({ items: listings, updatedAt: ts }));
    } catch {
      // ignore
    }
  }

  function fetchGlobalFleaMarketListings(force = false) {
    if (!deviceConfig.firebaseUrl) return;
    const now = Date.now();
    if (!force && Date.now() - lastLocalFleaMarketMutationAt < 2500) return;
    if (!force && now - lastGlobalFleaFetchAt < 4500) return;
    lastGlobalFleaFetchAt = now;
    fetch(`${deviceConfig.firebaseUrl}/b2ks_global_flea_market_v1/listings.json`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((rawFlea) => {
        if (Date.now() - lastLocalFleaMarketMutationAt < 2500) return;
        const parsed = parseFleaMarketPayload(rawFlea);
        if (!parsed.hasPayload) return;
        const isDemoCur = isActiveDemoNeighborhood();
        const visibleItems = isDemoCur
          ? parsed.items
          : parsed.items.filter((x) => !isDemoNeighborhood(x.sellerHomeSlug, x.sellerFamilyName));
        const curSig = (state.fleaMarketListings || []).map((x) => `${x.id}:${x.price}`).join(',');
        const nextSig = visibleItems.map((x) => `${x.id}:${x.price}`).join(',');
        if (!isDemoCur) {
          saveLocalGlobalFleaMarket(visibleItems, parsed.updatedAt || Date.now());
        }
        if (curSig !== nextSig) {
          state.fleaMarketListings = visibleItems;
          notifySubscribers();
        }
      })
      .catch(() => {});
  }

  function refreshGlobalLeaderboardDirectory(force = false) {
    if (!deviceConfig.firebaseUrl) return;
    const now = Date.now();
    if (!force && now - lastLeaderboardDirFetchAt < 15000) return;
    lastLeaderboardDirFetchAt = now;
    fetch(`${deviceConfig.firebaseUrl}/b2ks_family_directory.json`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((dirData) => {
        if (!dirData || typeof dirData !== 'object') return;
        const nextList: OtherFamilySummary[] = [];
        Object.entries(dirData).forEach(([slug, val]: [string, any]) => {
          if (!val || typeof val !== 'object' || val.deleted) return;
          if (!Array.isArray(val.members) || val.members.length === 0) return;
          const famName = String(val.familyName || slug).trim() || slug;
          if (isDemoNeighborhood(slug, famName)) return;
          nextList.push({
            slug,
            familyName: famName,
            updatedAt: Number(val.updatedAt) || 0,
            members: val.members.map((m: any) => ({
              id: String(m.id || ''),
              name: String(m.name || 'Thành viên'),
              role: String(m.role || 'Con gái'),
              age: typeof m.age === 'number' ? m.age : undefined,
              outfit: String(m.outfit || ''),
              points: Number(m.points) || 0,
              unitLabel: typeof m.unitLabel === 'string' ? m.unitLabel : undefined,
              speakingLevel: typeof m.speakingLevel === 'number' ? m.speakingLevel : undefined,
              achievementCount: typeof m.achievementCount === 'number' ? m.achievementCount : undefined,
              achievementTotal: typeof m.achievementTotal === 'number' ? m.achievementTotal : undefined
            }))
          });
        });
        globalLeaderboardDirectoryCache = nextList;
      })
      .catch(() => {});
  }

  function normalizeAdminAnnouncement(raw: unknown): AdminAnnouncementConfig {
    const obj = raw && typeof raw === 'object' ? (raw as Partial<AdminAnnouncementConfig>) : {};
    return {
      enabled: Boolean(obj.enabled),
      title: String(obj.title || 'Thông báo từ Quản trị viên').trim().slice(0, 80) || 'Thông báo từ Quản trị viên',
      content: String(obj.content || '').trim().slice(0, 1200),
      updatedAt: Number(obj.updatedAt) || 0,
      updatedBy: String(obj.updatedBy || 'Admin').trim().slice(0, 32) || 'Admin'
    };
  }

  function loadLocalAdminAnnouncement() {
    try {
      const raw = localStorage.getItem(ADMIN_ANN_STORAGE_KEY);
      if (raw) {
        globalAdminAnnouncement = normalizeAdminAnnouncement(JSON.parse(raw));
      }
    } catch {
      // ignore
    }
  }

  function saveLocalAdminAnnouncement(ann: AdminAnnouncementConfig) {
    globalAdminAnnouncement = normalizeAdminAnnouncement(ann);
    try {
      localStorage.setItem(ADMIN_ANN_STORAGE_KEY, JSON.stringify(globalAdminAnnouncement));
    } catch {
      // ignore
    }
  }

  function getSeenAdminAnnouncementTs(): number {
    try {
      return Number(localStorage.getItem(SEEN_ADMIN_ANN_TS_KEY) || '0') || 0;
    } catch {
      return 0;
    }
  }

  function hasUnreadAdminAnnouncement(): boolean {
    if (!globalAdminAnnouncement.enabled || !globalAdminAnnouncement.content.trim()) return false;
    return globalAdminAnnouncement.updatedAt > getSeenAdminAnnouncementTs();
  }

  function markAdminAnnouncementSeen() {
    const seenTs = Math.max(Date.now(), globalAdminAnnouncement.updatedAt || 0);
    try {
      localStorage.setItem(SEEN_ADMIN_ANN_TS_KEY, String(seenTs));
    } catch {
      // ignore
    }
    lastHudSignature = '';
    updateHUD();
    notifySubscribers();
  }

  function fetchGlobalAdminAnnouncement(force = false) {
    if (!deviceConfig.firebaseUrl) return;
    const now = Date.now();
    if (!force && now - lastGlobalAdminAnnCheckAt < 8000) return;
    lastGlobalAdminAnnCheckAt = now;
    fetch(`${deviceConfig.firebaseUrl}/b2ks_global_admin_announcement.json`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((remote) => {
        if (!remote || typeof remote !== 'object') return;
        const parsed = normalizeAdminAnnouncement(remote);
        if (
          parsed.updatedAt >= globalAdminAnnouncement.updatedAt &&
          (parsed.updatedAt !== globalAdminAnnouncement.updatedAt ||
            parsed.enabled !== globalAdminAnnouncement.enabled ||
            parsed.title !== globalAdminAnnouncement.title ||
            parsed.content !== globalAdminAnnouncement.content)
        ) {
          saveLocalAdminAnnouncement(parsed);
          lastHudSignature = '';
          updateHUD();
          notifySubscribers();
        }
      })
      .catch(() => {});
  }

  function loadSharedBibleBank() {
    try {
      const raw = localStorage.getItem(SHARED_BIBLE_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed &&
          Number(parsed.version) >= BIBLE_BANK_VERSION &&
          Array.isArray(parsed.questions) &&
          parsed.questions.length > 0
        ) {
          const normalized = normalizeBibleQuestionsList(parsed.questions);
          if (normalized.length > 0) {
            globalBibleBank = normalized;
            sharedBibleBankUpdatedAt = Number(parsed.updatedAt) || 0;
            return;
          }
        }
      }
    } catch {
      // fallback to built-in 200-question NIV/1925 Bible bank
    }
    globalBibleBank = DEFAULT_BIBLE_BANK.map((q) => ({ ...q }));
    sharedBibleBankUpdatedAt = 0;
  }

  function saveSharedBibleBank(questions: BibleQuestion[], updatedAt = Date.now(), pushCloud = true) {
    const clean = normalizeBibleQuestionsList(questions);
    if (clean.length === 0) return;
    globalBibleBank = clean;
    sharedBibleBankUpdatedAt = updatedAt;
    try {
      localStorage.setItem(
        SHARED_BIBLE_STORAGE_KEY,
        JSON.stringify({
          version: BIBLE_BANK_VERSION,
          updatedAt,
          questions: globalBibleBank
        })
      );
    } catch {
      // ignore storage quota errors
    }
    if (pushCloud && deviceConfig.firebaseUrl) {
      fetch(`${deviceConfig.firebaseUrl}/b2ks_shared_bible_bank.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: BIBLE_BANK_VERSION,
          updatedAt,
          questions: globalBibleBank
        })
      }).catch(() => {});
      fetch(`${deviceConfig.firebaseUrl}/b2ks_shared_bible_bank_meta.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: BIBLE_BANK_VERSION,
          updatedAt,
          count: globalBibleBank.length
        })
      }).catch(() => {});
    }
  }

  function normalizeSpeakingQuestionsList(raw: unknown): SpeakingBankQuestion[] {
    if (!Array.isArray(raw)) return [];
    const out: SpeakingBankQuestion[] = [];
    raw.forEach((item: any, idx: number) => {
      if (!item || typeof item !== 'object') return;
      const sentence = String(item.sentence || '').trim();
      if (!sentence) return;
      const lvlRaw = Math.round(Number(item.level) || 1);
      const level = Math.max(1, Math.min(5, lvlRaw)) as 1 | 2 | 3 | 4 | 5;
      out.push({
        id: String(item.id || `spk_${level}_${idx}`),
        level,
        topic: String(item.topic || 'General').trim() || 'General',
        sentence,
        meaningVi: String(item.meaningVi || '').trim(),
        custom: Boolean(item.custom)
      });
    });
    return out;
  }

  function loadSharedSpeakingBank() {
    try {
      const raw = localStorage.getItem(SHARED_SPEAKING_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed &&
          Number(parsed.version) >= SPEAKING_BANK_VERSION &&
          Array.isArray(parsed.sentences) &&
          parsed.sentences.length > 0
        ) {
          const normalized = normalizeSpeakingQuestionsList(parsed.sentences);
          if (normalized.length > 0) {
            globalSpeakingBank = normalized;
            sharedSpeakingBankUpdatedAt = Number(parsed.updatedAt) || 0;
            return;
          }
        }
      }
    } catch {
      // fallback to built-in default speaking bank
    }
    globalSpeakingBank = DEFAULT_SPEAKING_BANK.map((q) => ({ ...q }));
    sharedSpeakingBankUpdatedAt = 0;
  }

  function saveSharedSpeakingBank(sentences: SpeakingBankQuestion[], updatedAt = Date.now(), pushCloud = true) {
    const clean = normalizeSpeakingQuestionsList(sentences);
    if (clean.length === 0) return;
    globalSpeakingBank = clean;
    sharedSpeakingBankUpdatedAt = updatedAt;
    try {
      localStorage.setItem(
        SHARED_SPEAKING_STORAGE_KEY,
        JSON.stringify({
          version: SPEAKING_BANK_VERSION,
          updatedAt,
          sentences: globalSpeakingBank
        })
      );
    } catch {
      // ignore storage quota
    }
    if (pushCloud && deviceConfig.firebaseUrl) {
      fetch(`${deviceConfig.firebaseUrl}/b2ks_shared_speaking_bank.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: SPEAKING_BANK_VERSION,
          updatedAt,
          sentences: globalSpeakingBank
        })
      }).catch(() => {});
      fetch(`${deviceConfig.firebaseUrl}/b2ks_shared_speaking_bank_meta.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: SPEAKING_BANK_VERSION,
          updatedAt,
          count: globalSpeakingBank.length
        })
      }).catch(() => {});
    }
  }

  function normalizeEnglishQuestionsList(raw: unknown): EnglishQuestion[] {
    if (!Array.isArray(raw)) return [];
    const out: EnglishQuestion[] = [];
    raw.forEach((item: any, idx: number) => {
      if (!item || typeof item !== 'object') return;
      const qText = String(item.q || '').trim();
      const opts = Array.isArray(item.opts) ? item.opts.map((o: any) => String(o ?? '').trim()) : [];
      if (!qText || opts.length < 4 || opts.slice(0, 4).some((o: string) => !o)) return;
      const rawGrade = Number(item.grade);
      const grade = ([4, 5, 6, 7, 8, 9].includes(rawGrade) ? rawGrade : 6) as 4 | 5 | 6 | 7 | 8 | 9;
      const unit = Math.max(1, Math.min(12, Math.round(Number(item.unit) || 1)));
      const cat: 'grammar' | 'vocab' = item.cat === 'grammar' ? 'grammar' : 'vocab';
      const ans = Math.max(0, Math.min(3, Math.round(Number(item.ans) || 0)));
      out.push({
        id: String(item.id || `eq_${grade}_${unit}_${idx}`),
        cat,
        grade,
        unit,
        unitTitle: String(item.unitTitle || getGlobalSuccessUnitTitle(grade, unit)),
        q: qText,
        opts: [opts[0], opts[1], opts[2], opts[3]],
        ans,
        exp: String(item.exp || ''),
        custom: Boolean(item.custom)
      });
    });
    return out;
  }

  function loadSharedEnglishBank() {
    try {
      const raw = localStorage.getItem(SHARED_ENGLISH_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (
          parsed &&
          Number(parsed.version) >= CURRICULUM_BANK_VERSION &&
          Array.isArray(parsed.questions) &&
          parsed.questions.length > 0
        ) {
          const normalized = normalizeEnglishQuestionsList(parsed.questions);
          if (normalized.length > 0) {
            globalEnglishBank = normalized;
            sharedEnglishBankUpdatedAt = Number(parsed.updatedAt) || 0;
            if (state) state.englishQuestions = globalEnglishBank;
            return;
          }
        }
      }
    } catch {
      // fallback to built-in 2,880-question bank
    }
    globalEnglishBank = DEFAULT_ENGLISH_BANK.map((q) => ({ ...q }));
    sharedEnglishBankUpdatedAt = 0;
    if (state) state.englishQuestions = globalEnglishBank;
  }

  function saveSharedEnglishBank(questions: EnglishQuestion[], updatedAt = Date.now(), pushCloud = true) {
    const clean = normalizeEnglishQuestionsList(questions);
    if (clean.length === 0) return;
    globalEnglishBank = clean;
    sharedEnglishBankUpdatedAt = updatedAt;
    if (state) state.englishQuestions = globalEnglishBank;
    try {
      localStorage.setItem(
        SHARED_ENGLISH_STORAGE_KEY,
        JSON.stringify({
          version: CURRICULUM_BANK_VERSION,
          updatedAt,
          questions: globalEnglishBank
        })
      );
    } catch {
      // ignore storage quota errors
    }
    if (pushCloud && deviceConfig.firebaseUrl) {
      fetch(`${deviceConfig.firebaseUrl}/b2ks_shared_english_bank.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: CURRICULUM_BANK_VERSION,
          updatedAt,
          questions: globalEnglishBank
        })
      }).catch(() => {});
      fetch(`${deviceConfig.firebaseUrl}/b2ks_shared_english_bank_meta.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          version: CURRICULUM_BANK_VERSION,
          updatedAt,
          count: globalEnglishBank.length
        })
      }).catch(() => {});
    }
  }

  function getActiveFamilySlug(overrideName?: string): string {
    return normalizeFamilySlug(overrideName ?? state?.familyName ?? localStorage.getItem(LAST_FAMILY_KEY) ?? 'B2KS');
  }

  function getFamilyStorageKey(overrideName?: string): string {
    const slug = getActiveFamilySlug(overrideName);
    return slug === 'b2ks' ? LEGACY_STORAGE_KEY : `b2ks_state_${slug}`;
  }

  function getFirebaseBasePath(overrideName?: string): string {
    return getFamilyFirebaseRoot(overrideName ?? state?.familyName ?? 'B2KS');
  }

  function getPointsLedgerKey(overrideName?: string): string {
    return `b2ks_points_ledger_v1_${getActiveFamilySlug(overrideName)}`;
  }

  function getDurableSecretsKey(overrideName?: string): string {
    return `b2ks_durable_secrets_v1_${getActiveFamilySlug(overrideName)}`;
  }

  function getMemberArchiveKey(overrideName?: string): string {
    return `b2ks_member_archive_v1_${getActiveFamilySlug(overrideName)}`;
  }

  function getBibleProgressStorageKey(overrideName?: string): string {
    return `b2ks_bible_answered_v1_${getActiveFamilySlug(overrideName)}`;
  }

  function defaultEnglishProgressMap(): Record<number, EnglishGradeProgress> {
    return {
      4: { unit: 1, highScoreStreak: 0 },
      5: { unit: 1, highScoreStreak: 0 },
      6: { unit: 1, highScoreStreak: 0 },
      7: { unit: 1, highScoreStreak: 0 },
      8: { unit: 1, highScoreStreak: 0 },
      9: { unit: 1, highScoreStreak: 0 }
    };
  }

  function createFreshDefaultState(
    familyDisplayName = 'B2KS',
    opts?: { parentsOnly?: boolean; dadName?: string; momName?: string }
  ): B2KSState {
    const cleanName = (familyDisplayName || 'B2KS').trim() || 'B2KS';
    const parentsOnly = Boolean(opts?.parentsOnly);
    const slug = normalizeFamilySlug(cleanName);
    const storedPin = !parentsOnly && slug === 'b2ks' ? localStorage.getItem('b2ks_parent_pin') : null;
    const validPin = storedPin && storedPin.length >= 4 && storedPin !== '1111' ? storedPin : '1234';

    const members: Member[] = [
      {
        id: 'dad', name: (opts?.dadName || 'Bố').trim() || 'Bố', role: 'Bố', age: DEFAULT_MEMBER_AGES.dad, points: 200, pointsUpdatedAt: 0,
        hairStyle: 'short', hairColor: '#2C3E50',
        shirtColor: '#2980B9', shirtPattern: 'collar',
        pantsColor: '#34495E', pantsStyle: 'pants',
        outfit: '', inventory: ['d_pc'], vouchers: [], petAccessories: [],
        roomUnlocked: false, roomWall: '#D6EAF8',
        roomDecor: [],
        unlockedZooAnimals: [], englishQuizHistory: [], englishProgress: defaultEnglishProgressMap(),
        scene: 'neighborhood', x: 860, y: 435, dir: 'down', speech: null
      },
      {
        id: 'mom', name: (opts?.momName || 'Mẹ').trim() || 'Mẹ', role: 'Mẹ', age: DEFAULT_MEMBER_AGES.mom, points: 200, pointsUpdatedAt: 0,
        hairStyle: 'long', hairColor: '#5D4037',
        shirtColor: '#E91E63', shirtPattern: 'heart',
        pantsColor: '#8E44AD', pantsStyle: 'skirt',
        outfit: '', inventory: ['d_plant'], vouchers: [], petAccessories: [],
        roomUnlocked: false, roomWall: '#D6EAF8',
        roomDecor: [],
        unlockedZooAnimals: [], englishQuizHistory: [], englishProgress: defaultEnglishProgressMap(),
        scene: 'neighborhood', x: 815, y: 445, dir: 'down', speech: null
      }
    ];

    if (!parentsOnly) {
      members.push(
        {
          id: 'kid1', name: 'Kem', role: 'Con gái', age: DEFAULT_MEMBER_AGES.kid1, points: 40, pointsUpdatedAt: 0,
          hairStyle: 'pigtails', hairColor: '#4E342E',
          shirtColor: '#F39C12', shirtPattern: 'star',
          pantsColor: '#C0392B', pantsStyle: 'skirt',
          outfit: '', inventory: [], vouchers: [], petAccessories: [],
          roomUnlocked: false, roomWall: '#FADBD8',
          roomDecor: [],
          unlockedZooAnimals: [], englishQuizHistory: [], englishProgress: defaultEnglishProgressMap(),
          unlockedAchievements: [], englishWordsUsed: [], completedTaskCount: 0,
          speakingLevel: 1, speakingStreak: 0, speakingHistory: [],
          helperRobot: { skin: 'doraemon', reminders: [], updatedAt: 0 },
          scene: 'neighborhood', x: 905, y: 445, dir: 'left', speech: null
        },
        {
          id: 'kid2', name: 'Sóc', role: 'Con trai', age: DEFAULT_MEMBER_AGES.kid2, points: 40, pointsUpdatedAt: 0,
          hairStyle: 'spiky', hairColor: '#1A252F',
          shirtColor: '#27AE60', shirtPattern: 'stripe',
          pantsColor: '#1F618D', pantsStyle: 'shorts',
          outfit: '', inventory: ['d_bear'], vouchers: [], petAccessories: [],
          roomUnlocked: false, roomWall: '#D5F5E3',
          roomDecor: [],
          unlockedZooAnimals: [], englishQuizHistory: [], englishProgress: defaultEnglishProgressMap(),
          unlockedAchievements: [], englishWordsUsed: [], completedTaskCount: 0,
          speakingLevel: 1, speakingStreak: 0, speakingHistory: [],
          helperRobot: { skin: 'gundam', reminders: [], updatedAt: 0 },
          scene: 'neighborhood', x: 945, y: 445, dir: 'left', speech: null
        }
      );
    }

    const tasks: TaskItem[] = parentsOnly
      ? []
      : [
          {
            id: 1, type: 'chore', title: 'Dọn dẹp đồ chơi phòng khách',
            creatorId: 'mom', assigneeId: 'kid1', reward: 15,
            status: 'pending', createdAt: Date.now() - 3600000, completedAt: null,
            parentFile: null, parentFileName: '', childFile: null, childFileName: '', childNote: '', grade: null
          },
          {
            id: 2, type: 'homework', title: 'Viết 3 câu tiếng Anh về ngôi nhà của em',
            creatorId: 'dad', assigneeId: 'kid2', reward: 25,
            status: 'pending', createdAt: Date.now() - 1800000, completedAt: null,
            parentFile: null, parentFileName: '', childFile: null, childFileName: '', childNote: '', grade: null
          }
        ];

    return {
      currentUserId: parentsOnly ? 'dad' : (deviceConfig.currentMemberId || 'dad'),
      familyName: cleanName,
      familyNameUpdatedAt: parentsOnly ? Date.now() : 0,
      gamePassword: '1111',
      gamePasswordUpdatedAt: parentsOnly ? Date.now() : 0,
      parentPin: validPin,
      parentPinUpdatedAt: parentsOnly ? Date.now() : parseInt(localStorage.getItem('b2ks_parent_pin_ts') || '0', 10),
      bgmTheme: AudioEngine.themeId || 'sunny_town',
      buildingLayouts: {},
      buildingLayoutsUpdatedAt: 0,
      decorativeBuildings: DEFAULT_DECORATIVE_BUILDINGS.map((d) => ({ ...d })),
      decorativeBuildingsInitialized: true,
      decorativeBuildingsUpdatedAt: parentsOnly ? Date.now() : 0,
      billboardText: DEFAULT_BILLBOARD_TEXT,
      billboardUpdatedAt: 0,
      billboards: {
        board1: { ...DEFAULT_BILLBOARD_SETTINGS.board1 },
        board2: { ...DEFAULT_BILLBOARD_SETTINGS.board2 }
      },
      billboardsUpdatedAt: 0,
      mapTheme: 'classic',
      mapThemeUpdatedAt: 0,
      allowVisitors: true,
      visitorPasscode: '',
      visitorSettingsUpdatedAt: 0,
      dailyParentAllowance: DAILY_PARENT_ALLOWANCE,
      maxParentPoints: MAX_PARENT_POINTS,
      maxParentPointsUpdatedAt: 0,
      updatedAt: parentsOnly ? Date.now() : 0,
      familyMessages: [],
      house: { plotIndex: 1, style: 'modern' },
      houseUpdatedAt: 0,
      members,
      tasks,
      crossWorldItems: DEFAULT_CROSS_WORLD_ITEMS.map((x) => ({ ...x })),
      crossWorldRequests: [],
      fleaMarketListings: [],
      activityLogs: [],
      englishQuestions: globalEnglishBank,
      activityConfigs: { ...DEFAULT_ACTIVITY_CONFIGS },
      activityConfigsUpdatedAt: 0,
      chatHistory: [
        { sender: 'Hệ thống', text: `Chào mừng gia đình ${cleanName}! Hãy gõ tiếng Anh để hiện bong bóng thoại và nhận +2⭐!`, isEng: false, ts: Date.now() }
      ],
      lastDailyReset: new Date().toDateString()
    };
  }

  const _initLastFamRaw = localStorage.getItem(LAST_FAMILY_KEY) || deviceConfig.lastFamilyName || 'B2KS';
  const _initSafeFam = isDemoNeighborhood(normalizeFamilySlug(_initLastFamRaw), _initLastFamRaw) ? 'B2KS' : _initLastFamRaw;
  let state: B2KSState = createFreshDefaultState(_initSafeFam);
  loadSharedEnglishBank();
  loadSharedSpeakingBank();
  loadSharedBibleBank();
  loadLocalAdminAnnouncement();
  loadLocalGlobalActivityConfigs();
  loadLocalGlobalFleaMarket();

  function getCurrentUser(): Member {
    return state.members.find((m) => m.id === state.currentUserId) || state.members[0];
  }

  function isParent(member: Member): boolean {
    return member.role === 'Bố' || member.role === 'Mẹ';
  }

  function getRoleEmoji(role: string): string {
    if (role === 'Bố') return '👨';
    if (role === 'Mẹ') return '👩';
    if (role === 'Con trai') return '👦';
    return '👧';
  }

  function ensureMemberProps(m: Member & { activityLogs?: Record<string, { date: string; count: number; lastAt: number }> }) {
    if (!Array.isArray(m.inventory)) m.inventory = [];
    if (!Array.isArray(m.vouchers)) m.vouchers = [];
    if (!Array.isArray(m.roomDecor)) m.roomDecor = [];
    if (!Array.isArray(m.customLabItems)) m.customLabItems = [];
    if (!Array.isArray(m.unlockedZooAnimals)) m.unlockedZooAnimals = [];
    if (!Array.isArray(m.englishQuizHistory)) m.englishQuizHistory = [];
    if (!m.englishProgress || typeof m.englishProgress !== 'object') {
      m.englishProgress = defaultEnglishProgressMap();
    }
    ([4, 5, 6, 7, 8, 9] as const).forEach((g) => {
      const cur = m.englishProgress![g];
      if (!cur || typeof cur !== 'object') {
        m.englishProgress![g] = { unit: 1, highScoreStreak: 0 };
      } else {
        cur.unit = Math.max(1, Math.min(12, Math.round(Number(cur.unit) || 1)));
        cur.highScoreStreak = Math.max(0, Math.min(3, Math.round(Number(cur.highScoreStreak) || 0)));
      }
    });
    m.bibleProgress = normalizeBibleProgress(m.bibleProgress);
    m.coffeeShopProgress = normalizeCoffeeShopProgress(m.coffeeShopProgress);
    if (!Array.isArray(m.pets)) m.pets = [];
    m.pets.forEach((p) => {
      if (!p.variant) p.variant = 'classic';
      if (!p.gender) p.gender = 'female';
      if (p.accessoryId === undefined) p.accessoryId = null;
      p.xp = Math.max(0, Number(p.xp) || 0);
      p.hatchProgress = Math.max(0, Math.min(100, Number(p.hatchProgress) || 0));
      p.hunger = Math.max(0, Math.min(100, typeof p.hunger === 'number' && !Number.isNaN(p.hunger) ? p.hunger : 100));
      if (p.hatched) {
        const sp = getPetSpecies(p.speciesId);
        p.level = Math.max(1, Number(p.level) || 1, getPetLevelFromXp(p.xp));
        p.stage = Math.max(1, Number(p.stage) || 1, computePetStageFromXp(sp, p.xp, true)) as PetStage;
      } else {
        p.stage = 0;
        p.level = Math.max(1, Number(p.level) || 1);
      }
    });
    if (!Array.isArray(m.petAccessories)) m.petAccessories = [];
    if (!m.petFoodInventory || typeof m.petFoodInventory !== 'object') m.petFoodInventory = {};
    if (m.activePetId === undefined) m.activePetId = null;
    if (typeof m.age !== 'number' || m.age <= 0) {
      m.age = DEFAULT_MEMBER_AGES[m.id] || (m.role === 'Bố' ? 38 : m.role === 'Mẹ' ? 36 : 10);
    }
    if (typeof m.memberUpdatedAt !== 'number') m.memberUpdatedAt = 0;
    if (typeof m.nameUpdatedAt !== 'number') m.nameUpdatedAt = 0;
    if (typeof m.adminPointsUpdatedAt !== 'number') m.adminPointsUpdatedAt = 0;
    if (typeof m.pointsUpdatedAt !== 'number') m.pointsUpdatedAt = m.adminPointsUpdatedAt || 0;
    if (!Array.isArray(m.appliedPayoutIds)) m.appliedPayoutIds = [];
    if (typeof m.tvSecondsUsedToday !== 'number') m.tvSecondsUsedToday = 0;
    if (typeof m.tvBonusSecondsToday !== 'number') m.tvBonusSecondsToday = 0;
    if (!m.tvLastDate) m.tvLastDate = new Date().toDateString();
    const today = new Date().toDateString();
    if (m.tvLastDate !== today) {
      m.tvSecondsUsedToday = 0;
      m.tvBonusSecondsToday = 0;
      m.tvLastDate = today;
    }
    if (!m.englishChatStats || typeof m.englishChatStats !== 'object') {
      m.englishChatStats = { date: today, count: 0, lastRewardAt: 0, recentPhrases: [] };
    }
    if (m.englishChatStats.date !== today) {
      m.englishChatStats = { date: today, count: 0, lastRewardAt: m.englishChatStats.lastRewardAt || 0, recentPhrases: [] };
    }
    if (!Array.isArray(m.englishChatStats.recentPhrases)) {
      m.englishChatStats.recentPhrases = [];
    }
    if (!m.comicReadStats || typeof m.comicReadStats !== 'object') {
      m.comicReadStats = { date: today, count: 0, lastReadAt: 0, completedIds: [] };
    }
    if (m.comicReadStats.date !== today) {
      m.comicReadStats = {
        date: today,
        count: 0,
        lastReadAt: m.comicReadStats.lastReadAt || 0,
        completedIds: Array.isArray(m.comicReadStats.completedIds) ? m.comicReadStats.completedIds : []
      };
    }
    if (!Array.isArray(m.comicReadStats.completedIds)) {
      m.comicReadStats.completedIds = [];
    }
    if (!m.roomSlots || typeof m.roomSlots !== 'object') m.roomSlots = {};
    if (!m.roomSlotSpecs || typeof m.roomSlotSpecs !== 'object') m.roomSlotSpecs = {};
    if (!m.roomDecorSpecs || typeof m.roomDecorSpecs !== 'object') m.roomDecorSpecs = {};
    m.roomDecor = m.roomDecor.filter((d) => {
      if (d.id === 'd_bookshelf') return false;
      if (d.id === 'd_pc' && d.x === 650 && d.y === 470) return false;
      if (d.id === 'd_plant' && d.x === 960 && d.y === 470) return false;
      if (d.id === 'd_bear' && d.x === 860 && d.y === 230) return false;
      return true;
    });
    if (m.roomSlots && typeof m.roomSlots === 'object') {
      Object.keys(m.roomSlots).forEach((slotKey) => {
        if (m.roomSlots && m.roomSlots[slotKey] === 'd_bookshelf') {
          delete m.roomSlots[slotKey];
          if (m.roomSlotSpecs) delete m.roomSlotSpecs[slotKey];
        }
      });
    }
    if (!m.inventoryConsumedMigrated) {
      Object.entries(m.roomSlots).forEach(([slotKey, placedId]) => {
        if (!placedId) return;
        const labIdx = m.customLabItems!.findIndex((x) => x && x.id === placedId);
        if (labIdx !== -1) {
          if (!m.roomSlotSpecs![slotKey]) {
            m.roomSlotSpecs![slotKey] = { ...m.customLabItems![labIdx] };
          }
          m.customLabItems!.splice(labIdx, 1);
        } else {
          const invIdx = m.inventory.indexOf(placedId);
          if (invIdx !== -1) m.inventory.splice(invIdx, 1);
        }
      });
      m.roomDecor.forEach((d) => {
        if (!d || !d.id) return;
        const labIdx = m.customLabItems!.findIndex((x) => x && x.id === d.id);
        if (labIdx !== -1) {
          if (!m.roomDecorSpecs![d.id]) {
            m.roomDecorSpecs![d.id] = { ...m.customLabItems![labIdx] };
          }
          m.customLabItems!.splice(labIdx, 1);
        } else {
          const invIdx = m.inventory.indexOf(d.id);
          if (invIdx !== -1) m.inventory.splice(invIdx, 1);
        }
      });
      m.inventoryConsumedMigrated = true;
    }
    Object.keys(m.roomSlotSpecs).forEach((slotKey) => {
      if (!m.roomSlots![slotKey]) delete m.roomSlotSpecs![slotKey];
    });
    if (!Array.isArray(m.unlockedAchievements)) m.unlockedAchievements = [];
    if (!Array.isArray(m.englishWordsUsed)) m.englishWordsUsed = [];
    if (typeof m.completedTaskCount !== 'number' || Number.isNaN(m.completedTaskCount)) {
      m.completedTaskCount = 0;
    }
    if (typeof m.speakingLevel !== 'number' || Number.isNaN(m.speakingLevel)) {
      m.speakingLevel = 1;
    } else {
      m.speakingLevel = Math.max(1, Math.min(5, Math.round(m.speakingLevel)));
    }
    if (typeof m.speakingStreak !== 'number' || Number.isNaN(m.speakingStreak)) {
      m.speakingStreak = 0;
    } else {
      m.speakingStreak = Math.max(0, Math.min(5, Math.round(m.speakingStreak)));
    }
    if (!Array.isArray(m.speakingHistory)) m.speakingHistory = [];
    if (isParent(m)) {
      m.unlockedAchievements = [];
    } else {
      const defaultSkin: RobotSkinId = m.role === 'Con trai' ? 'gundam' : m.id === 'kid1' ? 'doraemon' : 'walle';
      if (!m.helperRobot || typeof m.helperRobot !== 'object') {
        m.helperRobot = { skin: defaultSkin, reminders: [], updatedAt: 0 };
      } else {
        if (!['doraemon', 'doraemi', 'gundam', 'walle'].includes(m.helperRobot.skin)) {
          m.helperRobot.skin = defaultSkin;
        }
        if (!Array.isArray(m.helperRobot.reminders)) m.helperRobot.reminders = [];
        m.helperRobot.reminders = m.helperRobot.reminders
          .filter((r) => r && r.id && r.text && typeof r.startAt === 'number' && typeof r.endAt === 'number' && r.endAt > r.startAt)
          .sort((a, b) => a.startAt - b.startAt);
        if (typeof m.helperRobot.updatedAt !== 'number') m.helperRobot.updatedAt = 0;
      }
    }
    if (!Array.isArray(m.ownedGarageParts)) m.ownedGarageParts = [];
    m.ownedGarageParts = Array.from(new Set(m.ownedGarageParts.filter((pid) => typeof pid === 'string' && Boolean(GARAGE_PARTS_BY_ID[pid]))));
    if (!Array.isArray(m.garageVehicles)) m.garageVehicles = [];
    m.garageVehicles = m.garageVehicles
      .map((v) => normalizeGarageVehicleConfig(v))
      .filter((v): v is GarageVehicleConfig => Boolean(v))
      .slice(0, GARAGE_MAX_SAVED_VEHICLES);
    if (!m.activeVehicleId || !m.garageVehicles.some((v) => v.id === m.activeVehicleId)) {
      m.activeVehicleId = null;
    }
    const cleanSlots: Record<string, number | string> = {};
    if (m.parkedVehicleSlots && typeof m.parkedVehicleSlots === 'object') {
      const ownedVehicleIds = new Set(m.garageVehicles.map((v) => v.id));
      Object.entries(m.parkedVehicleSlots).forEach(([vid, rawSlot]) => {
        const parsed = parseParkedSlotEntry(rawSlot);
        if (ownedVehicleIds.has(vid) && parsed) {
          cleanSlots[vid] = encodeParkedSlotEntry(parsed.lotId, parsed.slotIndex);
        }
      });
    }
    m.parkedVehicleSlots = cleanSlots;
    if (m.scene !== 'neighborhood' || !m.activeVehicleId) {
      m.isDrivingVehicle = false;
    } else {
      m.isDrivingVehicle = Boolean(m.isDrivingVehicle);
    }
  }

  function mergeAchievementsList(
    a: { id: AchievementId; unlockedAt: number }[] = [],
    b: { id: AchievementId; unlockedAt: number }[] = []
  ): { id: AchievementId; unlockedAt: number }[] {
    const byId = new Map<AchievementId, number>();
    [...(a || []), ...(b || [])].forEach((entry) => {
      if (!entry || !entry.id) return;
      const prev = byId.get(entry.id);
      if (prev === undefined || (entry.unlockedAt && entry.unlockedAt < prev)) {
        byId.set(entry.id, entry.unlockedAt || Date.now());
      }
    });
    return Array.from(byId.entries()).map(([id, unlockedAt]) => ({ id, unlockedAt }));
  }

  function evaluateAndUnlockMemberBadges(member: Member, englishSampleText?: string): AchievementId[] {
    if (!member || isParent(member)) return [];
    ensureMemberProps(member);
    if (englishSampleText) {
      const extracted = extractEnglishWords(englishSampleText);
      if (extracted.length > 0) {
        const merged = Array.from(new Set([...(member.englishWordsUsed || []), ...extracted]));
        member.englishWordsUsed = merged.slice(-2500);
      }
    }
    const newlyUnlocked = evaluateMemberAchievements(member, state.tasks || []);
    if (newlyUnlocked.length > 0) {
      const now = Date.now();
      newlyUnlocked.forEach((badge) => {
        member.unlockedAchievements!.push({ id: badge.id, unlockedAt: now });
        logActivity({
          memberId: member.id,
          memberName: member.name,
          action: 'achievement_unlocked',
          detail: `Mở khóa thành tựu: ${badge.icon} ${badge.title}`
        });
        showToast(`🏆 Mở khóa thành tựu mới: ${badge.icon} ${badge.title}!`);
      });
      member.memberUpdatedAt = now;
      AudioEngine.playSuccess();
      triggerConfetti();
    }
    return newlyUnlocked.map((b) => b.id);
  }

  function getActivityConfig(actId: ActivityConfigId): ActivityConfigItem {
    const base = DEFAULT_ACTIVITY_CONFIGS[actId];
    const custom = globalActivityConfigs?.[actId] || state.activityConfigs?.[actId];
    return custom ? { ...base, ...custom } : { ...base };
  }

  function ensureStateArrays() {
    if (!state.familyName || typeof state.familyName !== 'string') state.familyName = 'B2KS';
    state.familyName = state.familyName.trim() || 'B2KS';
    if (typeof state.familyNameUpdatedAt !== 'number') state.familyNameUpdatedAt = 0;
    if (!state.gamePassword || typeof state.gamePassword !== 'string') state.gamePassword = '1111';
    if (typeof state.gamePasswordUpdatedAt !== 'number') state.gamePasswordUpdatedAt = 0;
    if (!state.parentPin || typeof state.parentPin !== 'string') state.parentPin = '1234';
    if (typeof state.parentPinUpdatedAt !== 'number') state.parentPinUpdatedAt = 0;
    if (!state.bgmTheme) state.bgmTheme = AudioEngine.themeId || 'sunny_town';
    if (!state.buildingLayouts || typeof state.buildingLayouts !== 'object') state.buildingLayouts = {};
    if (typeof state.buildingLayoutsUpdatedAt !== 'number') state.buildingLayoutsUpdatedAt = 0;
    if (!state.decorativeBuildingsInitialized && !Array.isArray(state.decorativeBuildings)) {
      state.decorativeBuildings = DEFAULT_DECORATIVE_BUILDINGS.map((d) => ({ ...d }));
      state.decorativeBuildingsInitialized = true;
    } else {
      state.decorativeBuildings = normalizeDecorativeBuildings(state.decorativeBuildings);
      state.decorativeBuildingsInitialized = true;
    }
    const LEGACY_PRIMARY_CAFE_IDS = new Set(['dec_e2', 'dec_lh2', 'dec_lk1', 'dec_rv1', 'dec_wp2']);
    const legacyPrimaryCafe = (state.decorativeBuildings || []).find((db) => LEGACY_PRIMARY_CAFE_IDS.has(db.id));
    if (legacyPrimaryCafe) {
      if (!state.buildingLayouts.coffee_shop) {
        state.buildingLayouts.coffee_shop = {
          x: legacyPrimaryCafe.x,
          y: Math.min(STREET_WORLD.height - 90, legacyPrimaryCafe.y + 65),
          rotY: legacyPrimaryCafe.rotY || 0,
          shape: 'classic'
        };
      }
      state.decorativeBuildings = (state.decorativeBuildings || []).filter((db) => !LEGACY_PRIMARY_CAFE_IDS.has(db.id));
    }
    if (typeof state.decorativeBuildingsUpdatedAt !== 'number') state.decorativeBuildingsUpdatedAt = 0;
    if (typeof state.billboardText !== 'string' || !state.billboardText.trim()) {
      state.billboardText = DEFAULT_BILLBOARD_TEXT;
    }
    if (typeof state.billboardUpdatedAt !== 'number') state.billboardUpdatedAt = 0;
    state.billboards = normalizeBillboardSettings(state.billboards, state.billboardText);
    if (typeof state.billboardsUpdatedAt !== 'number') state.billboardsUpdatedAt = state.billboardUpdatedAt || 0;
    state.mapTheme = normalizeMapTerrainTheme(state.mapTheme);
    if (typeof state.mapThemeUpdatedAt !== 'number') state.mapThemeUpdatedAt = 0;
    if (typeof state.allowVisitors !== 'boolean') state.allowVisitors = true;
    if (typeof state.visitorPasscode !== 'string') state.visitorPasscode = '';
    if (typeof state.visitorSettingsUpdatedAt !== 'number') state.visitorSettingsUpdatedAt = 0;
    if (typeof state.houseUpdatedAt !== 'number') state.houseUpdatedAt = 0;
    if (typeof state.dailyParentAllowance !== 'number' || Number.isNaN(state.dailyParentAllowance)) {
      state.dailyParentAllowance = DAILY_PARENT_ALLOWANCE;
    }
    if (typeof state.maxParentPoints !== 'number' || Number.isNaN(state.maxParentPoints) || state.maxParentPoints < 0) {
      state.maxParentPoints = MAX_PARENT_POINTS;
    }
    if (typeof state.maxParentPointsUpdatedAt !== 'number') state.maxParentPointsUpdatedAt = 0;

    if (!Array.isArray(state.crossWorldItems)) {
      state.crossWorldItems = DEFAULT_CROSS_WORLD_ITEMS.map((x) => ({ ...x }));
    }
    if (!Array.isArray(state.crossWorldRequests)) state.crossWorldRequests = [];
    if (!Array.isArray(state.fleaMarketListings)) state.fleaMarketListings = [];
    if (!Array.isArray(state.activityLogs)) state.activityLogs = [];
    state.englishQuestions = globalEnglishBank;
    if (!Array.isArray(state.familyMessages)) state.familyMessages = [];
    if (!Array.isArray(state.chatHistory)) state.chatHistory = [];
    if (!Array.isArray(state.tasks)) state.tasks = [];
    const mergedCfg: Record<ActivityConfigId, ActivityConfigItem> = { ...DEFAULT_ACTIVITY_CONFIGS };
    if (state.activityConfigs) {
      (Object.keys(DEFAULT_ACTIVITY_CONFIGS) as ActivityConfigId[]).forEach((k) => {
        if (state.activityConfigs && state.activityConfigs[k]) {
          mergedCfg[k] = { ...DEFAULT_ACTIVITY_CONFIGS[k], ...state.activityConfigs[k] };
        }
      });
    }
    state.activityConfigs = mergedCfg;
    state.members.forEach(ensureMemberProps);
  }

  function snapshotSavedPointsMap() {
    const map: Record<string, number> = {};
    state.members.forEach((m) => {
      map[m.id] = m.points;
    });
    lastSavedPointsMap = map;
  }

  function persistPointsLedger() {
    if (isActiveDemoNeighborhood()) return;
    try {
      const ledger: Record<string, { points: number; pointsUpdatedAt: number; adminPointsUpdatedAt: number }> = {};
      state.members.forEach((m) => {
        ledger[m.id] = {
          points: m.points,
          pointsUpdatedAt: m.pointsUpdatedAt || 0,
          adminPointsUpdatedAt: m.adminPointsUpdatedAt || 0
        };
      });
      localStorage.setItem(getPointsLedgerKey(), JSON.stringify(ledger));
    } catch {
      // ignore storage quota errors
    }
  }

  function persistDurableSecrets() {
    if (isActiveDemoNeighborhood()) return;
    try {
      const payload = {
        familyName: state.familyName || 'B2KS',
        familyNameUpdatedAt: state.familyNameUpdatedAt || 0,
        gamePassword: state.gamePassword || '1111',
        gamePasswordUpdatedAt: state.gamePasswordUpdatedAt || 0,
        parentPin: state.parentPin || '1234',
        parentPinUpdatedAt: state.parentPinUpdatedAt || 0,
        allowVisitors: state.allowVisitors !== false,
        visitorPasscode: state.visitorPasscode || '',
        visitorSettingsUpdatedAt: state.visitorSettingsUpdatedAt || 0
      };
      localStorage.setItem(getDurableSecretsKey(), JSON.stringify(payload));
      localStorage.setItem('b2ks_parent_pin', String(payload.parentPin));
      localStorage.setItem('b2ks_parent_pin_ts', String(payload.parentPinUpdatedAt));
    } catch {
      // ignore
    }
  }

  function unionStringLists(a: string[] = [], b: string[] = []): string[] {
    return Array.from(new Set([...(a || []), ...(b || [])]));
  }

  function petsProgressSignature(pets: OwnedPet[] = []): string {
    return pets
      .map(
        (p) =>
          `${p.id}:${p.speciesId}:${p.hatched ? 1 : 0}:${Math.round(p.hatchProgress || 0)}:${p.xp || 0}:${p.level || 1}:${p.stage || 0}:${Math.round(p.hunger || 0)}:${p.nickname || ''}:${p.variant || 'classic'}:${p.gender || 'female'}:${p.accessoryId || ''}`
      )
      .sort()
      .join('|');
  }

  function mergeQuizHistory(
    a: Member['englishQuizHistory'] = [],
    b: Member['englishQuizHistory'] = []
  ): NonNullable<Member['englishQuizHistory']> {
    const byKey = new Map<string, NonNullable<Member['englishQuizHistory']>[number]>();
    [...(a || []), ...(b || [])].forEach((r) => {
      if (!r) return;
      const key = `${r.ts || r.date}_${r.score}_${r.total}`;
      byKey.set(key, r);
    });
    return Array.from(byKey.values()).sort((x, y) => (y.ts || 0) - (x.ts || 0)).slice(0, 60);
  }

  function mergeCustomLabItems(
    a: Member['customLabItems'] = [],
    b: Member['customLabItems'] = []
  ): NonNullable<Member['customLabItems']> {
    const byId = new Map<string, NonNullable<Member['customLabItems']>[number]>();
    [...(a || []), ...(b || [])].forEach((item) => {
      if (item && item.id) byId.set(item.id, item);
    });
    return Array.from(byId.values());
  }

  function mergeEnglishProgressMaps(
    a?: Record<number, EnglishGradeProgress>,
    b?: Record<number, EnglishGradeProgress>
  ): Record<number, EnglishGradeProgress> {
    const out = defaultEnglishProgressMap();
    ([4, 5, 6, 7, 8, 9] as const).forEach((g) => {
      const pa = a?.[g] || { unit: 1, highScoreStreak: 0 };
      const pb = b?.[g] || { unit: 1, highScoreStreak: 0 };
      const scoreA = (pa.unit || 1) * 10 + (pa.highScoreStreak || 0);
      const scoreB = (pb.unit || 1) * 10 + (pb.highScoreStreak || 0);
      const chosen = scoreA >= scoreB ? pa : pb;
      out[g] = {
        unit: Math.max(1, Math.min(12, Math.round(Number(chosen.unit) || 1))),
        highScoreStreak: Math.max(0, Math.min(3, Math.round(Number(chosen.highScoreStreak) || 0)))
      };
    });
    return out;
  }

  function normalizeBibleProgress(raw?: BibleQuizProgress): BibleQuizProgress {
    const today = new Date().toDateString();
    const solvedSet = new Set<string>();
    const cleanCounts: Record<string, number> = {};
    const cleanHistory: Record<string, BibleQuizAnsweredEntry> = {};

    if (raw && typeof raw === 'object') {
      const resetAt = sanitizeSyncTs(raw.resetAt);
      if (raw.correctCounts && typeof raw.correctCounts === 'object') {
        Object.entries(raw.correctCounts).forEach(([qid, val]) => {
          const cleanId = String(qid || '').trim();
          if (cleanId && Math.round(Number(val) || 0) > 0) {
            solvedSet.add(cleanId);
          }
        });
      }
      if (Array.isArray(raw.answeredCorrectIds)) {
        raw.answeredCorrectIds.forEach((qid) => {
          const cleanId = String(qid || '').trim();
          if (cleanId) solvedSet.add(cleanId);
        });
      }
      if (raw.answeredHistory && typeof raw.answeredHistory === 'object') {
        Object.entries(raw.answeredHistory).forEach(([qid, entry]) => {
          const cleanId = String(entry?.questionId || qid || '').trim();
          if (!cleanId) return;
          const answeredAt = sanitizeSyncTs(entry?.answeredAt);
          if (resetAt > 0 && answeredAt > 0 && answeredAt < resetAt) return;
          solvedSet.add(cleanId);
          cleanHistory[cleanId] = {
            questionId: cleanId,
            answeredAt,
            starsEarned: Math.max(0, Math.round(Number(entry?.starsEarned) || 0)),
            ...(entry?.bookEn ? { bookEn: String(entry.bookEn) } : {}),
            ...(entry?.bookVi ? { bookVi: String(entry.bookVi) } : {}),
            ...(entry?.ref ? { ref: String(entry.ref) } : {})
          };
        });
      }
      solvedSet.forEach((qid) => {
        cleanCounts[qid] = 1;
      });
      const answeredCorrectIds = Array.from(solvedSet);
      const rawDate = typeof raw.dailyDate === 'string' ? raw.dailyDate : '';
      const sameDay = rawDate === today;
      const totalCorrect = Math.max(answeredCorrectIds.length, Math.round(Number(raw.totalCorrect) || 0));
      const totalAnswered = Math.max(totalCorrect, Math.round(Number(raw.totalAnswered) || 0));
      return {
        correctCounts: cleanCounts,
        answeredCorrectIds,
        answeredHistory: cleanHistory,
        dailyDate: today,
        dailyRewardCount: sameDay ? Math.max(0, Math.round(Number(raw.dailyRewardCount) || 0)) : 0,
        dailyStarsEarned: sameDay ? Math.max(0, Math.round(Number(raw.dailyStarsEarned) || 0)) : 0,
        streak: Math.max(0, Math.round(Number(raw.streak) || 0)),
        totalCorrect,
        totalAnswered,
        updatedAt: sanitizeSyncTs(raw.updatedAt),
        resetAt
      };
    }

    return {
      correctCounts: {},
      answeredCorrectIds: [],
      answeredHistory: {},
      dailyDate: today,
      dailyRewardCount: 0,
      dailyStarsEarned: 0,
      streak: 0,
      totalCorrect: 0,
      totalAnswered: 0,
      updatedAt: 0,
      resetAt: 0
    };
  }

  function normalizeCoffeeShopProgress(raw?: CoffeeShopProgress): CoffeeShopProgress {
    const today = new Date().toDateString();
    if (raw && typeof raw === 'object') {
      const xp = Math.max(0, Math.round(Number(raw.xp) || 0));
      const sameDay = raw.dailyDate === today;
      const totalOrders = Math.max(0, Math.round(Number(raw.totalOrders) || 0));
      const perfectOrders = Math.max(0, Math.min(totalOrders, Math.round(Number(raw.perfectOrders) || 0)));
      return {
        level: getBaristaLevelInfo(xp).level,
        xp,
        totalOrders,
        perfectOrders,
        dailyDate: today,
        dailyRewardCount: sameDay ? Math.max(0, Math.round(Number(raw.dailyRewardCount) || 0)) : 0,
        dailyStarsEarned: sameDay ? Math.max(0, Math.round(Number(raw.dailyStarsEarned) || 0)) : 0,
        updatedAt: sanitizeSyncTs(raw.updatedAt)
      };
    }
    return {
      level: 1,
      xp: 0,
      totalOrders: 0,
      perfectOrders: 0,
      dailyDate: today,
      dailyRewardCount: 0,
      dailyStarsEarned: 0,
      updatedAt: 0
    };
  }

  function mergeCoffeeShopProgress(a?: CoffeeShopProgress, b?: CoffeeShopProgress): CoffeeShopProgress {
    const na = normalizeCoffeeShopProgress(a);
    const nb = normalizeCoffeeShopProgress(b);
    const xp = Math.max(na.xp, nb.xp);
    const totalOrders = Math.max(na.totalOrders, nb.totalOrders);
    const perfectOrders = Math.min(totalOrders, Math.max(na.perfectOrders, nb.perfectOrders));
    return {
      level: getBaristaLevelInfo(xp).level,
      xp,
      totalOrders,
      perfectOrders,
      dailyDate: na.dailyDate || nb.dailyDate || new Date().toDateString(),
      dailyRewardCount: Math.max(na.dailyRewardCount || 0, nb.dailyRewardCount || 0),
      dailyStarsEarned: Math.max(na.dailyStarsEarned || 0, nb.dailyStarsEarned || 0),
      updatedAt: Math.max(sanitizeSyncTs(na.updatedAt), sanitizeSyncTs(nb.updatedAt))
    };
  }

  function mergeBibleProgress(a?: BibleQuizProgress, b?: BibleQuizProgress): BibleQuizProgress {
    const na = normalizeBibleProgress(a);
    const nb = normalizeBibleProgress(b);
    const tsA = sanitizeSyncTs(na.updatedAt);
    const tsB = sanitizeSyncTs(nb.updatedAt);
    const resetA = sanitizeSyncTs(na.resetAt);
    const resetB = sanitizeSyncTs(nb.resetAt);
    const maxReset = Math.max(resetA, resetB);

    if (resetA > tsB) return { ...na, resetAt: maxReset };
    if (resetB > tsA) return { ...nb, resetAt: maxReset };

    const solvedSet = new Set<string>();
    const counts: Record<string, number> = {};
    const history: Record<string, BibleQuizAnsweredEntry> = {};

    const absorbHistory = (src?: Record<string, BibleQuizAnsweredEntry>) => {
      if (!src || typeof src !== 'object') return;
      Object.entries(src).forEach(([qid, entry]) => {
        const cleanId = String(entry?.questionId || qid || '').trim();
        if (!cleanId) return;
        const answeredAt = sanitizeSyncTs(entry?.answeredAt);
        if (maxReset > 0 && answeredAt > 0 && answeredAt < maxReset) return;
        solvedSet.add(cleanId);
        const prev = history[cleanId];
        if (!prev) {
          history[cleanId] = { ...entry, questionId: cleanId, answeredAt, starsEarned: Math.max(0, Math.round(Number(entry?.starsEarned) || 0)) };
        } else {
          history[cleanId] = {
            questionId: cleanId,
            answeredAt:
              prev.answeredAt > 0 && answeredAt > 0
                ? Math.min(prev.answeredAt, answeredAt)
                : Math.max(prev.answeredAt, answeredAt),
            starsEarned: Math.max(prev.starsEarned || 0, Math.round(Number(entry?.starsEarned) || 0)),
            bookEn: prev.bookEn || entry?.bookEn,
            bookVi: prev.bookVi || entry?.bookVi,
            ref: prev.ref || entry?.ref
          };
        }
      });
    };

    absorbHistory(na.answeredHistory);
    absorbHistory(nb.answeredHistory);
    (na.answeredCorrectIds || []).forEach((id) => solvedSet.add(id));
    (nb.answeredCorrectIds || []).forEach((id) => solvedSet.add(id));
    Object.keys(na.correctCounts || {}).forEach((id) => {
      if ((na.correctCounts[id] || 0) > 0) solvedSet.add(id);
    });
    Object.keys(nb.correctCounts || {}).forEach((id) => {
      if ((nb.correctCounts[id] || 0) > 0) solvedSet.add(id);
    });
    solvedSet.forEach((qid) => {
      counts[qid] = 1;
    });

    const answeredCorrectIds = Array.from(solvedSet);
    const today = new Date().toDateString();
    const streak =
      tsB > tsA
        ? Math.max(0, Math.round(Number(nb.streak) || 0))
        : tsA > tsB
          ? Math.max(0, Math.round(Number(na.streak) || 0))
          : Math.max(Number(na.streak) || 0, Number(nb.streak) || 0);
    const totalCorrect = Math.max(answeredCorrectIds.length, Number(na.totalCorrect) || 0, Number(nb.totalCorrect) || 0);
    const totalAnswered = Math.max(totalCorrect, Number(na.totalAnswered) || 0, Number(nb.totalAnswered) || 0);

    return {
      correctCounts: counts,
      answeredCorrectIds,
      answeredHistory: history,
      dailyDate: today,
      dailyRewardCount: Math.max(Number(na.dailyRewardCount) || 0, Number(nb.dailyRewardCount) || 0),
      dailyStarsEarned: Math.max(Number(na.dailyStarsEarned) || 0, Number(nb.dailyStarsEarned) || 0),
      streak,
      totalCorrect,
      totalAnswered,
      updatedAt: Math.max(tsA, tsB),
      resetAt: maxReset
    };
  }

  function persistNeighborhoodBibleProgress(famName?: string) {
    if (isActiveDemoNeighborhood(famName)) return;
    try {
      const key = getBibleProgressStorageKey(famName);
      let prev: Record<string, BibleQuizProgress> = {};
      try {
        prev = JSON.parse(localStorage.getItem(key) || '{}') || {};
      } catch {
        prev = {};
      }
      const next: Record<string, BibleQuizProgress> = { ...prev };
      state.members.forEach((m) => {
        ensureMemberProps(m);
        next[m.id] = mergeBibleProgress(prev[m.id], m.bibleProgress);
      });
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      // ignore quota error
    }
  }

  function restoreNeighborhoodBibleProgress(famName?: string) {
    if (isActiveDemoNeighborhood(famName)) return;
    try {
      const raw = localStorage.getItem(getBibleProgressStorageKey(famName));
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (!saved || typeof saved !== 'object') return;
      state.members.forEach((m) => {
        ensureMemberProps(m);
        if (saved[m.id]) {
          m.bibleProgress = mergeBibleProgress(m.bibleProgress, saved[m.id]);
        }
      });
    } catch {
      // ignore parse error
    }
  }

  function pushMemberBibleProgressToFirebase(memberId: string, prog: BibleQuizProgress) {
    if (!deviceConfig.firebaseUrl || isActiveDemoNeighborhood()) return;
    const fbBase = getFirebaseBasePath();
    const body = JSON.stringify(normalizeBibleProgress(prog));
    fetch(`${deviceConfig.firebaseUrl}/${fbBase}/bible_quiz_progress/${memberId}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body,
      ...(body.length < 60000 ? { keepalive: true } : {})
    }).catch(() => {});
  }

  function persistDurableMemberArchive() {
    if (isActiveDemoNeighborhood()) return;
    try {
      const key = getMemberArchiveKey();
      let existing: Record<string, any> = {};
      try {
        existing = JSON.parse(localStorage.getItem(key) || '{}') || {};
      } catch {
        existing = {};
      }
      state.members.forEach((m) => {
        ensureMemberProps(m);
        const prev = existing[m.id];
        const prevMemTs = sanitizeSyncTs(prev?.memberUpdatedAt);
        const curMemTs = sanitizeSyncTs(m.memberUpdatedAt);
        if (prev && prevMemTs > curMemTs) {
          existing[m.id] = {
            ...prev,
            garageVehicles: reconcileGarageVehicleLists(prev.garageVehicles, m.garageVehicles)
          };
          return;
        }
        existing[m.id] = {
          id: m.id,
          name: m.name,
          role: m.role,
          age: m.age,
          points: m.points,
          pointsUpdatedAt: m.pointsUpdatedAt || 0,
          adminPointsUpdatedAt: m.adminPointsUpdatedAt || 0,
          memberUpdatedAt: m.memberUpdatedAt || 0,
          nameUpdatedAt: m.nameUpdatedAt || 0,
          hairStyle: m.hairStyle,
          hairColor: m.hairColor,
          skinTone: m.skinTone,
          eyeStyle: m.eyeStyle,
          eyeColor: m.eyeColor,
          mouthStyle: m.mouthStyle,
          cheekStyle: m.cheekStyle,
          faceAccessory: m.faceAccessory,
          shirtColor: m.shirtColor,
          shirtPattern: m.shirtPattern,
          pantsColor: m.pantsColor,
          pantsStyle: m.pantsStyle,
          outfit: m.outfit,
          roomUnlocked: m.roomUnlocked,
          roomWall: m.roomWall,
          inventory: m.inventory || [],
          vouchers: m.vouchers || [],
          customLabItems: m.customLabItems || [],
          roomSlots: m.roomSlots || {},
          roomSlotSpecs: m.roomSlotSpecs || {},
          roomDecor: m.roomDecor || [],
          roomDecorSpecs: m.roomDecorSpecs || {},
          inventoryConsumedMigrated: Boolean(m.inventoryConsumedMigrated),
          unlockedZooAnimals: unionStringLists(prev?.unlockedZooAnimals || [], m.unlockedZooAnimals || []),
          englishQuizHistory: mergeQuizHistory(prev?.englishQuizHistory || [], m.englishQuizHistory || []),
          englishProgress: mergeEnglishProgressMaps(prev?.englishProgress, m.englishProgress),
          bibleProgress: mergeBibleProgress(prev?.bibleProgress, m.bibleProgress),
          coffeeShopProgress: mergeCoffeeShopProgress(prev?.coffeeShopProgress, m.coffeeShopProgress),
          comicReadStats: {
            ...(m.comicReadStats || { date: new Date().toDateString(), count: 0, lastReadAt: 0, completedIds: [] }),
            completedIds: unionStringLists(prev?.comicReadStats?.completedIds || [], m.comicReadStats?.completedIds || [])
          },
          pets: mergeOwnedPets(m.pets || [], prev?.pets || []),
          petAccessories: mergeAccessoryLists(m.petAccessories || [], prev?.petAccessories || []),
          petFoodInventory: m.petFoodInventory || {},
          activePetId: m.activePetId ?? null,
          unlockedAchievements: mergeAchievementsList(prev?.unlockedAchievements || [], m.unlockedAchievements || []),
          englishWordsUsed: unionStringLists(prev?.englishWordsUsed || [], m.englishWordsUsed || []).slice(-2500),
          completedTaskCount: Math.max(prev?.completedTaskCount || 0, m.completedTaskCount || 0),
          speakingLevel: Math.max(prev?.speakingLevel || 1, m.speakingLevel || 1),
          speakingStreak: m.speakingStreak || 0,
          speakingHistory: (m.speakingHistory || []).slice(0, 60),
          helperRobot: m.helperRobot || prev?.helperRobot,
          ownedGarageParts:
            curMemTs === 0 && prevMemTs === 0
              ? unionStringLists(prev?.ownedGarageParts || [], m.ownedGarageParts || [])
              : [...(m.ownedGarageParts || [])],
          garageVehicles: reconcileGarageVehicleLists(m.garageVehicles || prev?.garageVehicles || [], prev?.garageVehicles),
          activeVehicleId: m.activeVehicleId ?? prev?.activeVehicleId ?? null,
          parkedVehicleSlots: m.parkedVehicleSlots || prev?.parkedVehicleSlots || {},
          positionResetAt: m.positionResetAt || 0,
          scene: m.scene || 'neighborhood',
          privateRoomId: m.privateRoomId ?? null,
          x: m.x,
          y: m.y,
          dir: m.dir || 'down',
          appliedPayoutIds: unionStringLists(prev?.appliedPayoutIds || [], m.appliedPayoutIds || []).slice(-250)
        };
      });
      localStorage.setItem(key, JSON.stringify(existing));
    } catch {
      // ignore storage quota errors
    }
  }

  function restoreDurableMemberArchive(famName?: string) {
    try {
      const raw = localStorage.getItem(getMemberArchiveKey(famName));
      if (!raw) return;
      const arch = JSON.parse(raw);
      if (!arch || typeof arch !== 'object') return;
      state.members.forEach((m) => {
        const entry = arch[m.id];
        if (!entry || typeof entry !== 'object') return;
        ensureMemberProps(m);
        if (Array.isArray(entry.pets) && entry.pets.length > 0) {
          m.pets = mergeOwnedPets(m.pets || [], entry.pets);
        }
        if (Array.isArray(entry.petAccessories)) {
          m.petAccessories = mergeAccessoryLists(m.petAccessories, entry.petAccessories);
        }
        if (!m.activePetId && entry.activePetId) {
          m.activePetId = entry.activePetId;
        }
        if (Array.isArray(entry.unlockedZooAnimals)) {
          m.unlockedZooAnimals = unionStringLists(m.unlockedZooAnimals, entry.unlockedZooAnimals);
        }
        if (Array.isArray(entry.englishQuizHistory)) {
          m.englishQuizHistory = mergeQuizHistory(m.englishQuizHistory, entry.englishQuizHistory);
        }
        if (entry.englishProgress) {
          m.englishProgress = mergeEnglishProgressMaps(m.englishProgress, entry.englishProgress);
        }
        if (entry.bibleProgress) {
          m.bibleProgress = mergeBibleProgress(m.bibleProgress, entry.bibleProgress);
        }
        if (entry.coffeeShopProgress) {
          m.coffeeShopProgress = mergeCoffeeShopProgress(m.coffeeShopProgress, entry.coffeeShopProgress);
        }
        if (Array.isArray(entry.unlockedAchievements)) {
          m.unlockedAchievements = mergeAchievementsList(m.unlockedAchievements, entry.unlockedAchievements);
        }
        if (Array.isArray(entry.englishWordsUsed)) {
          m.englishWordsUsed = unionStringLists(m.englishWordsUsed, entry.englishWordsUsed).slice(-2500);
        }
        if (typeof entry.completedTaskCount === 'number' && entry.completedTaskCount > (m.completedTaskCount || 0)) {
          m.completedTaskCount = entry.completedTaskCount;
        }
        if (typeof entry.speakingLevel === 'number' && entry.speakingLevel > (m.speakingLevel || 1)) {
          m.speakingLevel = Math.max(1, Math.min(5, entry.speakingLevel));
          m.speakingStreak = Number(entry.speakingStreak) || 0;
        }
        if (Array.isArray(entry.speakingHistory) && entry.speakingHistory.length > (m.speakingHistory || []).length) {
          m.speakingHistory = entry.speakingHistory;
        }
        if (entry.helperRobot && (!m.helperRobot || (entry.helperRobot.updatedAt || 0) > (m.helperRobot.updatedAt || 0))) {
          m.helperRobot = entry.helperRobot;
        }
        if (Array.isArray(entry.appliedPayoutIds)) {
          m.appliedPayoutIds = unionStringLists(m.appliedPayoutIds || [], entry.appliedPayoutIds).slice(-250);
        }
        if (entry.comicReadStats && Array.isArray(entry.comicReadStats.completedIds)) {
          if (!m.comicReadStats) {
            m.comicReadStats = { date: new Date().toDateString(), count: 0, lastReadAt: 0, completedIds: [] };
          }
          m.comicReadStats.completedIds = unionStringLists(
            m.comicReadStats.completedIds,
            entry.comicReadStats.completedIds
          );
          if ((entry.comicReadStats.lastReadAt || 0) > (m.comicReadStats.lastReadAt || 0)) {
            m.comicReadStats.lastReadAt = entry.comicReadStats.lastReadAt;
          }
        }
        if ((entry.nameUpdatedAt || 0) > (m.nameUpdatedAt || 0) && entry.name) {
          m.name = entry.name;
          m.nameUpdatedAt = entry.nameUpdatedAt;
        }
        if ((entry.memberUpdatedAt || 0) > (m.memberUpdatedAt || 0)) {
          if (entry.name && (entry.nameUpdatedAt || 0) >= (m.nameUpdatedAt || 0)) {
            m.name = entry.name;
            if (typeof entry.nameUpdatedAt === 'number') m.nameUpdatedAt = entry.nameUpdatedAt;
          }
          if (entry.role) m.role = entry.role;
          if (typeof entry.age === 'number') m.age = entry.age;
          if (entry.outfit !== undefined) m.outfit = entry.outfit;
          if (entry.hairStyle) m.hairStyle = entry.hairStyle;
          if (entry.hairColor) m.hairColor = entry.hairColor;
          if (entry.skinTone) m.skinTone = entry.skinTone;
          if (entry.eyeStyle) m.eyeStyle = entry.eyeStyle;
          if (entry.eyeColor) m.eyeColor = entry.eyeColor;
          if (entry.mouthStyle) m.mouthStyle = entry.mouthStyle;
          if (entry.cheekStyle) m.cheekStyle = entry.cheekStyle;
          if (entry.faceAccessory !== undefined) m.faceAccessory = entry.faceAccessory;
          if (entry.shirtColor) m.shirtColor = entry.shirtColor;
          if (entry.shirtPattern) m.shirtPattern = entry.shirtPattern;
          if (entry.pantsColor) m.pantsColor = entry.pantsColor;
          if (entry.pantsStyle) m.pantsStyle = entry.pantsStyle;
          if (typeof entry.roomUnlocked === 'boolean') m.roomUnlocked = entry.roomUnlocked;
          if (entry.roomWall) m.roomWall = entry.roomWall;
          m.inventory = Array.isArray(entry.inventory) ? [...entry.inventory] : [];
          m.vouchers = Array.isArray(entry.vouchers) ? [...entry.vouchers] : [];
          m.customLabItems = Array.isArray(entry.customLabItems) ? [...entry.customLabItems] : [];
          m.roomSlots = entry.roomSlots && typeof entry.roomSlots === 'object' ? { ...entry.roomSlots } : {};
          m.roomSlotSpecs = entry.roomSlotSpecs && typeof entry.roomSlotSpecs === 'object' ? { ...entry.roomSlotSpecs } : {};
          m.roomDecor = Array.isArray(entry.roomDecor) ? [...entry.roomDecor] : [];
          m.roomDecorSpecs = entry.roomDecorSpecs && typeof entry.roomDecorSpecs === 'object' ? { ...entry.roomDecorSpecs } : {};
          if (typeof entry.inventoryConsumedMigrated === 'boolean') m.inventoryConsumedMigrated = entry.inventoryConsumedMigrated;
          m.petFoodInventory =
            entry.petFoodInventory && typeof entry.petFoodInventory === 'object'
              ? { ...entry.petFoodInventory }
              : {};
          if (Array.isArray(entry.garageVehicles)) {
            m.garageVehicles = reconcileGarageVehicleLists(entry.garageVehicles, m.garageVehicles);
          }
          if (Array.isArray(entry.ownedGarageParts)) {
            m.ownedGarageParts = [...entry.ownedGarageParts];
          }
          if (entry.activeVehicleId !== undefined) {
            m.activeVehicleId = entry.activeVehicleId ?? null;
          }
          if (entry.parkedVehicleSlots && typeof entry.parkedVehicleSlots === 'object') {
            m.parkedVehicleSlots = { ...entry.parkedVehicleSlots };
          }
          m.memberUpdatedAt = entry.memberUpdatedAt;
        } else {
          if (Array.isArray(entry.garageVehicles) && (m.garageVehicles || []).length > 0) {
            m.garageVehicles = reconcileGarageVehicleLists(m.garageVehicles, entry.garageVehicles);
          }
          if (
            sanitizeSyncTs(entry.memberUpdatedAt) === 0 &&
            sanitizeSyncTs(m.memberUpdatedAt) === 0 &&
            Array.isArray(entry.ownedGarageParts)
          ) {
            m.ownedGarageParts = unionStringLists(m.ownedGarageParts || [], entry.ownedGarageParts);
          }
        }
        const entryResetTs = sanitizeSyncTs(entry.positionResetAt);
        if (entryResetTs > sanitizeSyncTs(m.positionResetAt)) {
          m.positionResetAt = entryResetTs;
          m.scene = entry.scene || 'neighborhood';
          m.privateRoomId = entry.privateRoomId ?? null;
          if (typeof entry.x === 'number' && Number.isFinite(entry.x)) m.x = entry.x;
          if (typeof entry.y === 'number' && Number.isFinite(entry.y)) m.y = entry.y;
          if (entry.dir) m.dir = entry.dir;
          m.isDrivingVehicle = false;
          m.altitude = 0;
        }
        ensureMemberProps(m);
      });
    } catch {
      // ignore archive parse error
    }
  }

  function showToast(msg: string) {
    const container = document.getElementById('toast-container');
    if (!container) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerText = msg;
    container.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  function findCustomLabSpecEverywhere(id: string): CustomLabItem | null {
    if (!id) return null;
    for (const m of state.members) {
      if (Array.isArray(m.customLabItems)) {
        const hit = m.customLabItems.find((x) => x && x.id === id);
        if (hit) return hit;
      }
      if (m.roomSlotSpecs) {
        const slotSpecHit = Object.values(m.roomSlotSpecs).find((x) => x && x.id === id);
        if (slotSpecHit) return slotSpecHit;
      }
      if (m.roomDecorSpecs) {
        const decorSpecHit = Object.values(m.roomDecorSpecs).find((x) => x && x.id === id);
        if (decorSpecHit) return decorSpecHit;
      }
    }
    return null;
  }

  function findAnyCatalogItem(id: string): any {
    if (!id) return null;
    if (id === 'd_bookshelf') {
      return {
        id: 'd_bookshelf',
        category: 'decor',
        name: 'Tủ Sách Gỗ Gia Đình',
        icon: '📚',
        desc: 'Tủ sách gỗ nhiều tầng đầy sách màu sắc'
      };
    }
    const shopHit =
      SHOP_CATALOG.find((i) => i.id === id) ||
      FASHION_CATALOG.find((f) => f.id === id) ||
      LEGACY_VOUCHERS.find((v) => v.id === id) ||
      PET_FOOD_CATALOG.find((p) => p.id === id) ||
      PET_ACCESSORY_CATALOG.find((a) => a.id === id);
    if (shopHit) return shopHit;
    return findCustomLabSpecEverywhere(id);
  }

  function consumeItemFromBag(member: Member, itemId: string): { ok: boolean; kind: 'inventory' | 'lab'; labItem?: CustomLabItem } {
    ensureMemberProps(member);
    const labIdx = (member.customLabItems || []).findIndex((x) => x && x.id === itemId);
    if (labIdx !== -1) {
      const [labItem] = member.customLabItems!.splice(labIdx, 1);
      return { ok: true, kind: 'lab', labItem };
    }
    const invIdx = member.inventory.indexOf(itemId);
    if (invIdx !== -1) {
      member.inventory.splice(invIdx, 1);
      return { ok: true, kind: 'inventory' };
    }
    return { ok: false, kind: 'inventory' };
  }

  function returnItemToBag(member: Member, itemId: string, labSpecFallback?: CustomLabItem | null) {
    ensureMemberProps(member);
    if (!itemId) return;
    const isLab = itemId.startsWith('lab_') || Boolean(labSpecFallback?.isLabItem);
    if (isLab) {
      const resolved = labSpecFallback || findCustomLabSpecEverywhere(itemId);
      if (resolved) {
        member.customLabItems!.unshift({ ...resolved });
      }
    } else {
      member.inventory.push(itemId);
    }
  }

  /* ==================== 4. FIREBASE REALTIME DB SYNC ==================== */
  function syncToFirebase(extraMemberIds: string[] = [], forceFullUpload = false) {
    if (!deviceConfig.firebaseUrl || isActiveDemoNeighborhood()) return;
    const fbBase = getFirebaseBasePath();
    const cur = getCurrentUser();

    if (forceFullUpload) {
      const { englishQuestions: _omitEng, ...rawShared } = state;
      const sharedPayload = {
        ...rawShared,
        members: state.members.map((m) => ({ ...m, isDrivingVehicle: false }))
      };
      fetch(`${deviceConfig.firebaseUrl}/${fbBase}/shared.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(sharedPayload)
      }).catch(() => {});

      fetch(`${deviceConfig.firebaseUrl}/${fbBase}/auth_meta.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          familyName: state.familyName || 'B2KS',
          familyNameUpdatedAt: state.familyNameUpdatedAt || 0,
          gamePassword: state.gamePassword || '1111',
          gamePasswordUpdatedAt: state.gamePasswordUpdatedAt || 0,
          parentPin: state.parentPin || '1234',
          parentPinUpdatedAt: state.parentPinUpdatedAt || 0,
          allowVisitors: state.allowVisitors !== false,
          visitorPasscode: state.visitorPasscode || '',
          visitorSettingsUpdatedAt: state.visitorSettingsUpdatedAt || 0
        })
      }).catch(() => {});
      dirtyAuthMetaFields.clear();
      dirtySharedKeys.clear();
    } else {
      const authPatch: Record<string, any> = {};
      const sharedPatch: Record<string, any> = {};

      if (dirtyAuthMetaFields.has('familyName')) {
        authPatch.familyName = state.familyName || 'B2KS';
        authPatch.familyNameUpdatedAt = state.familyNameUpdatedAt || 0;
        sharedPatch.familyName = authPatch.familyName;
        sharedPatch.familyNameUpdatedAt = authPatch.familyNameUpdatedAt;
      }
      if (dirtyAuthMetaFields.has('gamePassword')) {
        authPatch.gamePassword = state.gamePassword || '1111';
        authPatch.gamePasswordUpdatedAt = state.gamePasswordUpdatedAt || 0;
        sharedPatch.gamePassword = authPatch.gamePassword;
        sharedPatch.gamePasswordUpdatedAt = authPatch.gamePasswordUpdatedAt;
      }
      if (dirtyAuthMetaFields.has('parentPin')) {
        authPatch.parentPin = state.parentPin || '1234';
        authPatch.parentPinUpdatedAt = state.parentPinUpdatedAt || 0;
        sharedPatch.parentPin = authPatch.parentPin;
        sharedPatch.parentPinUpdatedAt = authPatch.parentPinUpdatedAt;
      }
      if (dirtyAuthMetaFields.has('visitorSettings')) {
        authPatch.allowVisitors = state.allowVisitors !== false;
        authPatch.visitorPasscode = state.visitorPasscode || '';
        authPatch.visitorSettingsUpdatedAt = state.visitorSettingsUpdatedAt || 0;
        sharedPatch.allowVisitors = authPatch.allowVisitors;
        sharedPatch.visitorPasscode = authPatch.visitorPasscode;
        sharedPatch.visitorSettingsUpdatedAt = authPatch.visitorSettingsUpdatedAt;
      }
      if (Object.keys(authPatch).length > 0) {
        dirtyAuthMetaFields.clear();
        fetch(`${deviceConfig.firebaseUrl}/${fbBase}/auth_meta.json`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(authPatch)
        }).catch(() => {});
      }

      if (dirtySharedKeys.has('tasks')) {
        sharedPatch.tasks = state.tasks || [];
        sharedPatch.tasksUpdatedAt = state.tasksUpdatedAt || 0;
      }
      if (dirtySharedKeys.has('buildingLayouts')) {
        sharedPatch.buildingLayouts = state.buildingLayouts || {};
        sharedPatch.buildingLayoutsUpdatedAt = state.buildingLayoutsUpdatedAt || 0;
      }
      if (dirtySharedKeys.has('decorativeBuildings')) {
        sharedPatch.decorativeBuildings = state.decorativeBuildings || [];
        sharedPatch.decorativeBuildingsInitialized = true;
        sharedPatch.decorativeBuildingsUpdatedAt = state.decorativeBuildingsUpdatedAt || 0;
      }
      if (dirtySharedKeys.has('billboards')) {
        sharedPatch.billboardText = state.billboardText || DEFAULT_BILLBOARD_TEXT;
        sharedPatch.billboardUpdatedAt = state.billboardUpdatedAt || 0;
        sharedPatch.billboards = state.billboards;
        sharedPatch.billboardsUpdatedAt = state.billboardsUpdatedAt || 0;
      }
      if (dirtySharedKeys.has('mapTheme')) {
        sharedPatch.mapTheme = state.mapTheme || 'classic';
        sharedPatch.mapThemeUpdatedAt = state.mapThemeUpdatedAt || 0;
      }
      if (dirtySharedKeys.has('house')) {
        sharedPatch.house = state.house;
        sharedPatch.houseUpdatedAt = state.houseUpdatedAt || 0;
      }
      if (dirtySharedKeys.has('parentLimits')) {
        sharedPatch.maxParentPoints = getMaxParentPoints();
        sharedPatch.maxParentPointsUpdatedAt = state.maxParentPointsUpdatedAt || 0;
        sharedPatch.dailyParentAllowance = getDailyParentAllowance();
      }
      if (dirtySharedKeys.has('activityConfigs')) {
        sharedPatch.activityConfigs = state.activityConfigs;
        sharedPatch.activityConfigsUpdatedAt = state.activityConfigsUpdatedAt || 0;
      }
      if (dirtySharedKeys.has('lastDailyReset')) {
        sharedPatch.lastDailyReset = state.lastDailyReset || new Date().toDateString();
      }
      if (dirtySharedKeys.has('familyMessages')) {
        sharedPatch.familyMessages = state.familyMessages || [];
      }
      if (dirtySharedKeys.has('chatHistory')) {
        sharedPatch.chatHistory = state.chatHistory || [];
      }
      if (dirtySharedKeys.has('membersStructure')) {
        sharedPatch.members = state.members.map((m) => ({ ...m, isDrivingVehicle: false }));
      }
      dirtySharedKeys.clear();

      if (Object.keys(sharedPatch).length > 0 || extraMemberIds.length > 0) {
        sharedPatch.updatedAt = state.updatedAt || Date.now();
        const sharedBody = JSON.stringify(sharedPatch);
        fetch(`${deviceConfig.firebaseUrl}/${fbBase}/shared.json`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: sharedBody,
          ...(sharedBody.length < 60000 ? { keepalive: true } : {})
        }).catch(() => {});
      }
    }

    const memberIdsToPush = new Set<string>(extraMemberIds);
    state.members.forEach((m) => {
      if (
        forceFullUpload ||
        lastPushedMemberUpdatedAt[m.id] === undefined ||
        (m.memberUpdatedAt || 0) > (lastPushedMemberUpdatedAt[m.id] || 0)
      ) {
        memberIdsToPush.add(m.id);
      }
    });

    memberIdsToPush.forEach((mId) => {
      const mObj = state.members.find((x) => x.id === mId);
      if (!mObj) return;
      lastPushedMemberUpdatedAt[mObj.id] = mObj.memberUpdatedAt || 0;
      const memberBody = JSON.stringify({ ...mObj, isDrivingVehicle: false });
      fetch(`${deviceConfig.firebaseUrl}/${fbBase}/member_data/${mObj.id}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: memberBody,
        ...(memberBody.length < 60000 ? { keepalive: true } : {})
      }).catch(() => {});
    });

    const liveTs = Date.now();
    livePosTimestamps.set(cur.id, liveTs);
    if (!isVisitingWorld()) {
      const liveVeh = cur.isDrivingVehicle ? getActiveMemberVehicle(cur) : null;
      fetch(`${deviceConfig.firebaseUrl}/${fbBase}/live_pos/${cur.id}.json`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          x: Math.round(cur.x),
          y: Math.round(cur.y),
          dir: cur.dir || 'down',
          scene: cur.scene || 'neighborhood',
          privateRoomId: cur.privateRoomId || null,
          speech: cur.speech || null,
          isDrivingVehicle: Boolean(liveVeh),
          activeVehicle: liveVeh,
          positionResetAt: sanitizeSyncTs(cur.positionResetAt),
          ts: liveTs
        })
      }).catch(() => {});
    } else {
      pushVisitorPresence(true);
    }

    publishFamilyDirectorySummary();
  }

  function publishFamilyDirectorySummary() {
    if (!deviceConfig.firebaseUrl || isActiveDemoNeighborhood()) return;
    const slug = getActiveFamilySlug();
    const summary: OtherFamilySummary = {
      slug,
      familyName: state.familyName || 'B2KS',
      updatedAt: Date.now(),
      dailyParentAllowance: state.dailyParentAllowance ?? DAILY_PARENT_ALLOWANCE,
      maxParentPoints: getMaxParentPoints(),
      allowVisitors: state.allowVisitors !== false,
      hasVisitorPasscode: Boolean((state.visitorPasscode || '').trim()),
      deleted: false,
      members: state.members.map((m) => ({
        id: m.id,
        name: m.name,
        role: m.role,
        age: m.age,
        outfit: m.outfit || '',
        points: m.points,
        ...extractMemberLeaderboardStats(m)
      }))
    };
    fetch(`${deviceConfig.firebaseUrl}/b2ks_family_directory/${slug}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(summary)
    }).catch(() => {});
  }

  function syncEnglishBankToFirebase(questions: EnglishQuestion[]) {
    saveSharedEnglishBank(questions, Date.now(), true);
  }

  function syncCrossWorldRequestsToFirebase(reqs: CrossWorldRequest[]) {
    state.crossWorldRequests = reqs;
    if (!deviceConfig.firebaseUrl || isActiveDemoNeighborhood()) return;
    fetch(`${deviceConfig.firebaseUrl}/${getFirebaseBasePath()}/cross_world_requests.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reqs)
    }).catch(() => {});
  }

  function syncFleaMarketToFirebase(listings: FleaMarketListing[]) {
    const cleanList = Array.isArray(listings) ? listings : [];
    const now = Date.now();
    lastLocalFleaMarketMutationAt = now;
    state.fleaMarketListings = cleanList;
    if (isActiveDemoNeighborhood()) return;
    saveLocalGlobalFleaMarket(cleanList, now);
    if (!deviceConfig.firebaseUrl) return;
    fetch(`${deviceConfig.firebaseUrl}/b2ks_global_flea_market_v1/listings.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: cleanList, updatedAt: now })
    }).catch(() => {});
  }

  function syncActivityLogsToFirebase(logs: ActivityLogEntry[]) {
    state.activityLogs = logs;
    if (!deviceConfig.firebaseUrl || isActiveDemoNeighborhood()) return;
    fetch(`${deviceConfig.firebaseUrl}/${getFirebaseBasePath()}/activity_logs.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(logs)
    }).catch(() => {});
  }

  function logActivity(entry: Omit<ActivityLogEntry, 'id' | 'ts'>) {
    ensureStateArrays();
    const fullEntry: ActivityLogEntry = {
      id: `act_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      ts: Date.now(),
      ...entry
    };
    state.activityLogs.unshift(fullEntry);
    if (state.activityLogs.length > 200) {
      state.activityLogs = state.activityLogs.slice(0, 200);
    }
    syncActivityLogsToFirebase(state.activityLogs);
  }

  function saveGame(pushCloud = true) {
    try {
      const now = Date.now();
      state.updatedAt = now;
      const changedMembers: string[] = [];
      state.members.forEach((m) => {
        const pointsChanged = lastSavedPointsMap[m.id] !== undefined && m.points !== lastSavedPointsMap[m.id];
        const sigNow = computeMemberPersistentSig(m);
        const persistentChanged = lastMemberPersistentSigs[m.id] !== undefined && sigNow !== lastMemberPersistentSigs[m.id];
        if (pointsChanged) {
          m.pointsUpdatedAt = Math.max(now, (m.pointsUpdatedAt || 0) + 1);
        }
        if (pointsChanged || persistentChanged) {
          touchMemberData(m, now);
          changedMembers.push(m.id);
        }
      });

      const curFieldSigs = computeCurrentSharedFieldSigs();
      (['tasks', 'buildingLayouts', 'decorativeBuildings', 'billboards', 'mapTheme', 'house', 'parentLimits', 'activityConfigs', 'lastDailyReset', 'familyMessages', 'chatHistory', 'membersStructure'] as const).forEach((k) => {
        if (lastSyncedFieldSigs[k] !== undefined && curFieldSigs[k] !== lastSyncedFieldSigs[k]) {
          dirtySharedKeys.add(k);
        }
      });
      (['familyName', 'gamePassword', 'parentPin', 'visitorSettings'] as const).forEach((ak) => {
        if (lastSyncedFieldSigs[ak] !== undefined && curFieldSigs[ak] !== lastSyncedFieldSigs[ak]) {
          dirtyAuthMetaFields.add(ak);
        }
      });

      snapshotSavedPointsMap();
      snapshotSyncedFieldSigs();
      snapshotMemberPersistentSigs();
      if (isActiveDemoNeighborhood()) {
        dirtyMemberIds.clear();
        notifySubscribers();
        return;
      }
      hasLocalSaveFile = true;
      const { englishQuestions: _omitLocalEng, ...rawLocalPayload } = state;
      const localPayload = {
        ...rawLocalPayload,
        members: state.members.map((m) => ({ ...m, isDrivingVehicle: false }))
      };
      localStorage.setItem(getFamilyStorageKey(), JSON.stringify(localPayload));
      persistPointsLedger();
      persistDurableSecrets();
      persistDurableMemberArchive();
      persistNeighborhoodBibleProgress();

      const extraToSync = Array.from(new Set([...changedMembers, ...Array.from(dirtyMemberIds)]));
      dirtyMemberIds.clear();
      if (pushCloud && deviceConfig.firebaseUrl) {
        syncToFirebase(extraToSync);
      }
      notifySubscribers();
    } catch {
      showToast('⚠️ Bộ nhớ trình duyệt đầy, hãy dùng ảnh dung lượng nhẹ hơn.');
    }
  }

  /* ==================== 5. HOUSE ROOMS & COLLISION ==================== */
  function getHouseLayoutMetrics() {
    const kids = state.members.filter((m) => !isParent(m));
    const extraFloors = Math.max(0, Math.ceil(Math.max(1, kids.length) / 2) - 1);
    const yShift = extraFloors * 230;
    return {
      kids,
      extraFloors,
      yShift,
      totalFloors: 3 + extraFloors,
      houseHeight: HOUSE_WORLD.height + yShift
    };
  }

  function getHouseRooms(): HouseRoomDef[] {
    const parents = state.members.filter((m) => isParent(m));
    const { kids, extraFloors, yShift } = getHouseLayoutMetrics();
    const dad = parents.find((p) => p.role === 'Bố') || parents[0];

    const rooms: HouseRoomDef[] = [
      { id: 'f1_living', name: '🛋️ Phòng Khách (Tầng 1)', x: 100, y: 570 + yShift, w: 400, h: 180, wall: '#FCF3CF', floor: '#E59866', ownerIds: [], isUnlocked: true, doorSide: 'right', wardrobe: null },
      { id: 'f1_dining', name: '🍽️ Phòng Ăn & Bếp (Tầng 1)', x: 620, y: 570 + yShift, w: 400, h: 180, wall: '#FDEBD0', floor: '#DC7633', ownerIds: [], isUnlocked: true, doorSide: 'left', wardrobe: null },
      {
        id: 'f2_common',
        name: '🛋️ Sinh Hoạt Chung (Tầng 2)',
        x: 100, y: 340 + yShift, w: 400, h: 200,
        wall: '#D6EAF8', floor: '#CA6F1E',
        ownerIds: [],
        isUnlocked: true,
        doorSide: 'right',
        wardrobe: null
      },
      {
        id: 'f2_parents',
        name: '🛏️ Phòng Bố Mẹ (Tầng 2)',
        x: 620, y: 340 + yShift, w: 400, h: 200,
        wall: (dad && dad.roomWall) || (parents[0] && parents[0].roomWall) || '#D6EAF8',
        floor: '#BA4A00',
        ownerIds: parents.map((p) => p.id),
        isUnlocked: parents.length > 0 && parents.every((p) => Boolean(p.roomUnlocked)),
        doorSide: 'left',
        wardrobe: { x: 956, y: 378 + yShift }
      }
    ];

    for (let k = 0; k <= extraFloors; k++) {
      const floorNum = 3 + k;
      const ry = 110 + (extraFloors - k) * 230;
      const leftKid = kids[k * 2] || null;
      const rightKid = kids[k * 2 + 1] || null;
      const leftId = k === 0 ? 'f3_kid1' : `f${floorNum}_kid${k * 2 + 1}`;
      const rightId = k === 0 ? 'f3_kid2' : `f${floorNum}_kid${k * 2 + 2}`;

      rooms.push({
        id: leftId,
        name: leftKid ? `🛏️ Phòng ${leftKid.name} (Tầng ${floorNum})` : `🚫 Phòng Ngủ Trống (Tầng ${floorNum})`,
        x: 100, y: ry, w: 400, h: 200,
        wall: (leftKid && leftKid.roomWall) || '#D5F5E3',
        floor: '#E59866',
        ownerIds: leftKid ? [leftKid.id] : [],
        isUnlocked: leftKid ? leftKid.roomUnlocked : false,
        isDisabled: !leftKid,
        doorSide: 'right',
        wardrobe: leftKid ? { x: 436, y: ry + 38 } : null
      });

      rooms.push({
        id: rightId,
        name: rightKid ? `🛏️ Phòng ${rightKid.name} (Tầng ${floorNum})` : `🚫 Phòng Ngủ Trống (Tầng ${floorNum})`,
        x: 620, y: ry, w: 400, h: 200,
        wall: (rightKid && rightKid.roomWall) || '#EBDEF0',
        floor: '#E59866',
        ownerIds: rightKid ? [rightKid.id] : [],
        isUnlocked: rightKid ? rightKid.roomUnlocked : false,
        isDisabled: !rightKid,
        doorSide: 'left',
        wardrobe: rightKid ? { x: 956, y: ry + 38 } : null
      });
    }

    return rooms;
  }

  function getRoomAtPosition(x: number, y: number): HouseRoomDef | null {
    return getHouseRooms().find((r) => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) || null;
  }

  function getMemberPrivateRoom(member: Member): HouseRoomDef | null {
    return getHouseRooms().find((r) => r.ownerIds && r.ownerIds.includes(member.id)) || null;
  }

  function getActivePrivateRoom(): HouseRoomDef | null {
    const user = getCurrentUser();
    if (user.scene !== 'private_room') return null;
    const roomId = user.privateRoomId || activePrivateRoomId;
    return getHouseRooms().find((r) => r.id === roomId) || null;
  }

  function setPrivateRoomUnlockedForMember(user: Member, nextUnlocked: boolean) {
    const nowTs = Date.now();
    if (isParent(user)) {
      state.members.filter(isParent).forEach((p) => {
        p.roomUnlocked = nextUnlocked;
        touchMemberData(p, nowTs);
      });
    } else {
      user.roomUnlocked = nextUnlocked;
      touchMemberData(user, nowTs);
    }
  }

  function setPrivateRoomWallForMember(user: Member, nextWall: string) {
    const nowTs = Date.now();
    if (isParent(user)) {
      state.members.filter(isParent).forEach((p) => {
        p.roomWall = nextWall;
        touchMemberData(p, nowTs);
      });
    } else {
      user.roomWall = nextWall;
      touchMemberData(user, nowTs);
    }
  }

  function isMemberAtOwnWardrobe(member: Member): boolean {
    const myRoom = getMemberPrivateRoom(member);
    if (!myRoom) return false;
    if (member.scene === 'private_room' && (member.privateRoomId || activePrivateRoomId) === myRoom.id) {
      return Math.hypot(member.x - 706, member.y - 46) <= 115;
    }
    if (member.scene !== 'house' || !myRoom.wardrobe) return false;
    const curRoom = getRoomAtPosition(member.x, member.y);
    if (!curRoom || curRoom.id !== myRoom.id) return false;
    return Math.hypot(member.x - myRoom.wardrobe.x, member.y - (myRoom.wardrobe.y + 38)) <= 85;
  }

  function canMoveInsideHouse(member: Member, nextX: number, nextY: number): { allowed: boolean; blockedRoom?: HouseRoomDef | null } {
    const { yShift } = getHouseLayoutMetrics();
    if (nextX >= 505 && nextX <= 615 && nextY >= 120 && nextY <= 750 + yShift) return { allowed: true };
    const rooms = getHouseRooms();
    for (const r of rooms) {
      const doorTop = r.y + r.h - 95;
      const doorBottom = r.y + r.h - 5;
      const inDoorway =
        nextY >= doorTop &&
        nextY <= doorBottom &&
        ((r.doorSide === 'right' && nextX >= r.x + r.w - 30 && nextX <= 525) ||
          (r.doorSide === 'left' && nextX >= 595 && nextX <= r.x + 30));
      const inRoomFloor = nextX >= r.x + 10 && nextX <= r.x + r.w - 10 && nextY >= r.y + 16 && nextY <= r.y + r.h - 8;

      if (inDoorway || inRoomFloor) {
        if (r.isDisabled) {
          return { allowed: false, blockedRoom: r };
        }
        const currentRoom = getRoomAtPosition(member.x, member.y);
        if ((!currentRoom || currentRoom.id !== r.id) && r.ownerIds && r.ownerIds.length > 0) {
          const isOwner = r.ownerIds.includes(member.id);
          if (!isOwner && !r.isUnlocked) return { allowed: false, blockedRoom: r };
        }
        return { allowed: true };
      }
    }
    return { allowed: false, blockedRoom: null };
  }

  /* ==================== 6. MESSENGER & TASKS & FAMILY QUEST & NAVIGATION ==================== */
  const MSG_RETENTION_MS = 72 * 60 * 60 * 1000;
  let smartphoneCurrentView: 'home' | 'messenger' | 'tasks' | 'maps' | 'robot' = 'home';
  let smartphoneChatTargetId = 'family_group';
  let smartphoneChannelMenuOpen = false;
  let smartphoneRobotChildId = '';
  let activeNavTargetId: string | null = null;
  let petShopTab: 'eggs' | 'food' | 'accessories' | 'my_pets' = 'eggs';
  let petModalMode: 'shop' | 'hud_collection' = 'shop';
  let lastEggWarmAt = 0;
  let minimapCollapsed = localStorage.getItem('b2ks_minimap_collapsed') === '1';
  let minimapOrientMode: MinimapOrientationMode = localStorage.getItem('b2ks_minimap_mode') === 'heading' ? 'heading' : 'camera';
  const MINIMAP_ZOOM_STEPS = [0.7, 1.0, 1.4] as const;
  const savedMmZoomIdx = Number(localStorage.getItem('b2ks_minimap_zoom_idx'));
  let minimapZoomIdx = Number.isInteger(savedMmZoomIdx) && savedMmZoomIdx >= 0 && savedMmZoomIdx < MINIMAP_ZOOM_STEPS.length ? savedMmZoomIdx : 1;
  const minimapPinHits: MinimapPinHit[] = [];
  let activeSpeakingNpc: { id: string; name: string; gender: 'male' | 'female' } | null = null;

  function syncMinimapToolbarUI() {
    const modeBtn = document.getElementById('minimap-mode-btn');
    if (modeBtn) {
      if (minimapOrientMode === 'heading') {
        modeBtn.textContent = '🧭 Xoay';
        modeBtn.classList.add('heading-active');
      } else {
        modeBtn.textContent = '🎥 3D';
        modeBtn.classList.remove('heading-active');
      }
    }
    const zoomEl = document.getElementById('minimap-zoom-readout');
    if (zoomEl) {
      const z = MINIMAP_ZOOM_STEPS[minimapZoomIdx] ?? 1.0;
      zoomEl.textContent = `${z}×`;
    }
  }

  function getResolvedNavTarget(): NavDestination | null {
    if (!activeNavTargetId) return null;
    const resolved = resolveNeighborhoodLocations(state);
    return resolved.find((l) => l.id === activeNavTargetId) || null;
  }

  function pruneExpiredFamilyMessages() {
    if (!Array.isArray(state.familyMessages)) {
      state.familyMessages = [];
      return;
    }
    const cutoff = Date.now() - MSG_RETENTION_MS;
    const before = state.familyMessages.length;
    state.familyMessages = (state.familyMessages as any[]).filter((m) => (m.ts || 0) >= cutoff);
    if (state.familyMessages.length !== before && !isActiveDemoNeighborhood()) {
      localStorage.setItem(getFamilyStorageKey(), JSON.stringify(state));
    }
  }

  function getUnreadMessageCount(member: Member): number {
    if (!member) return 0;
    const cutoff = Date.now() - MSG_RETENTION_MS;
    let count = 0;
    if (!isVisitingWorld() && Array.isArray(state.familyMessages)) {
      (state.familyMessages as any[]).forEach((msg) => {
        if ((msg.ts || 0) < cutoff || msg.senderId === member.id) return;
        const isForMe = msg.recipientId === 'family_group' || msg.recipientId === member.id;
        if (!isForMe) return;
        const readBy = Array.isArray(msg.readBy) ? msg.readBy : [];
        if (!readBy.includes(member.id)) count++;
      });
    }
    const homeSlug = getActiveFamilySlug();
    const targetSid = `${homeSlug}__${member.id}`;
    const activeSlug = getActiveWorldSlug();
    const visiting = isVisitingWorld();
    const readSet = loadVisitorReadIds();
    visitorMessages.forEach((vm) => {
      if (vm.ts < cutoff || vm.fromSessionId === targetSid || readSet.has(vm.id)) return;
      if (visiting) {
        if (vm.worldSlug !== activeSlug) return;
        const isForMe = vm.toSessionId === 'visitor_group' || vm.toSessionId === targetSid;
        if (isForMe) count++;
      } else {
        const isDirectToMe = vm.toSessionId === targetSid;
        const isHomeGroup = vm.worldSlug === homeSlug && vm.toSessionId === 'visitor_group';
        if (isDirectToMe || isHomeGroup) count++;
      }
    });
    return count;
  }

  function getPendingTasksCountForMember(member: Member): number {
    if (!member || !Array.isArray(state.tasks)) return 0;
    if (isParent(member)) {
      return state.tasks.filter((t) => {
        if (t.status === 'submitted') return true;
        if (t.type === 'family_quest' && t.status !== 'completed') {
          const pIds = t.participantIds || [];
          const pMap = t.progressMap || {};
          return pIds.length > 0 && pIds.every((id) => pMap[id] === 'done');
        }
        return false;
      }).length;
    }
    return state.tasks.filter((t) => {
      if (t.status === 'completed') return false;
      if (t.type === 'family_quest') {
        return (t.participantIds || []).includes(member.id) && (t.progressMap || {})[member.id] !== 'done';
      }
      return t.assigneeId === member.id && t.status === 'pending';
    }).length;
  }

  function getOverdueTasksCountForMember(member: Member): number {
    if (!member || isParent(member) || !Array.isArray(state.tasks)) return 0;
    const now = Date.now();
    return state.tasks.filter((t) => {
      if (t.status === 'completed' || !t.deadline || now <= t.deadline) return false;
      if (t.type === 'family_quest') {
        return (t.participantIds || []).includes(member.id) && (t.progressMap || {})[member.id] !== 'done';
      }
      return t.assigneeId === member.id && t.status === 'pending';
    }).length;
  }

  function triggerSpeechBubble(member: Member, text: string, isEng: boolean) {
    const now = Date.now();
    member.speech = { text, isEng, expiresAt: now + 5500 };
    state.chatHistory.push({ sender: member.name, text, isEng, ts: now });
    if (state.chatHistory.length > 40) state.chatHistory.shift();
    renderChatLog();
  }

  function checkAllDailyTasksCompleted(memberId: string) {
    const m = state.members.find((x) => x.id === memberId);
    if (!m || isParent(m)) return;
    const assigned = state.tasks.filter(
      (t) => t.assigneeId === memberId || (t.type === 'family_quest' && (t.participantIds || []).includes(memberId))
    );
    if (assigned.length === 0) return;
    const hasIncomplete = assigned.some((t) => {
      if (t.type === 'family_quest') return t.status !== 'completed' && (t.progressMap || {})[memberId] !== 'done';
      return t.status !== 'completed';
    });
    if (!hasIncomplete) {
      triggerConfetti();
      AudioEngine.playSuccess();
      triggerSpeechBubble(m, `Hurray! Hoàn thành tất cả nhiệm vụ hôm nay rồi! 🎉🏆`, false);
      showToast(`🎆 CHÚC MỪNG ${m.name.toUpperCase()} ĐÃ HOÀN TẤT TOÀN BỘ NHIỆM VỤ TRONG NGÀY!`);
    }
  }

  /* ==================== 7. HUD & DAILY RESET ==================== */
  let lastHudSignature = '';
  let hudToolsExpanded = false;

  function syncHudToolsVisibility() {
    const extraEl = document.getElementById('hud-extra-tools');
    const toggleBtn = document.getElementById('hud-more-toggle-btn');
    const toggleIco = document.getElementById('hud-more-ico');
    const toggleLbl = document.getElementById('hud-more-lbl');
    if (extraEl) {
      extraEl.style.display = hudToolsExpanded ? 'inline-flex' : 'none';
    }
    if (toggleIco && toggleLbl) {
      toggleIco.textContent = hudToolsExpanded ? '✕' : '⋯';
      toggleLbl.textContent = hudToolsExpanded ? 'Thu gọn' : 'Thêm';
    } else if (toggleBtn) {
      toggleBtn.textContent = hudToolsExpanded ? '<' : '>';
    }
    if (toggleBtn) {
      toggleBtn.title = hudToolsExpanded ? 'Thu gọn thanh công cụ' : 'Mở rộng thanh công cụ';
    }
  }

  function getMemberLocationText(user: Member): string {
    if (isVisitingWorld() && visitingWorld && user.id === getCurrentUser().id) {
      return `🌀 Tham quan ${visitingWorld.visitFamilyName}`;
    }
    const brand = (state.familyName || 'B2KS').trim() || 'B2KS';
    if (user.scene === 'neighborhood') return `🏘️ Khu phố ${brand}`;
    if (user.scene === 'private_room') return getActivePrivateRoom()?.name.split(' (')[0] || '🛏️ Phòng riêng';
    return getRoomAtPosition(user.x, user.y)?.name.split(' (')[0] || '🪜 Cầu thang trong nhà';
  }

  function updateFamilyBrandingDOM() {
    const brand = (state.familyName || 'B2KS').trim() || 'B2KS';
    document.title = `${brand} Daily Routines`;
    const brandMappings: [string, string][] = [
      ['guide-title-brand', `🏡 ${brand} Daily Routines — Khu Phố Gia Đình`],
      ['house-modal-title', `🏢 Nhà Phố Gia Đình ${brand}`],
      ['shop-modal-title', `🏪 Siêu Thị Gia Đình ${brand} — Khu Mua Sắm`],
      ['shop-npc-greeting', `“Chào mừng quý khách tới Siêu Thị ${brand}! Chọn kệ hàng bên dưới để đổi điểm lấy nội thất phòng & thẻ xem YouTube nhé! (Đặc quyền ngoài đời hãy ghé 🌌 Trung Tâm Xuyên Thế Giới)”`],
      ['fashion-modal-title', `👗 ${brand} Fashion Boutique & Sàn Thử Đồ`],
      ['salon-modal-title', `💇 ${brand} Hair Studio & Nhuộm Nghệ Thuật`],
      ['english-modal-title', `🎓 ${brand} English Academy — Global Success (Lớp 4–9)`],
      ['arcade-modal-title', `🕹️ ${brand} eSports & Arcade Arena`],
      ['lab-modal-title', `🧪 Phòng Thí Nghiệm Sáng Tạo ${brand}`],
      ['soccer-modal-title', `⚽ Sân Bóng Đá ${brand} (Miễn Phí 0⭐)`],
      ['phone-carrier-label', `📶 ${brand}-5G 🔋100%`]
    ];
    brandMappings.forEach(([id, txt]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = txt;
    });
    const verEl = document.getElementById('guide-app-version');
    if (verEl) verEl.textContent = APP_VERSION;
    const updEl = document.getElementById('guide-updated-at');
    if (updEl) updEl.textContent = APP_UPDATED_AT;
    const famBadge = document.getElementById('hud-family-badge');
    if (famBadge) famBadge.textContent = `🏡 ${brand}`;
  }

  function renderMemberDropdownList() {
    const menu = document.getElementById('member-dropdown-menu');
    if (!menu) return;
    menu.innerHTML = '';
    state.members.forEach((m) => {
      const isCur = m.id === state.currentUserId;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'member-option-item' + (isCur ? ' active' : '');
      btn.innerHTML = `
        <span>${escapeHtml(m.name)}</span>
        ${isCur ? '<span style="font-size:12px; color:#B45309;">✓</span>' : ''}
      `;
      btn.onclick = (e) => {
        e.stopPropagation();
        selectMemberById(m.id);
      };
      menu.appendChild(btn);
    });
  }

  function updateHUD() {
    const user = getCurrentUser();
    const lighting = getRealTimeLighting();
    const locText = getMemberLocationText(user);
    const unreadCount = getUnreadMessageCount(user);
    const pendingTasksCount = getPendingTasksCountForMember(user);
    const overdueTasksCount = getOverdueTasksCountForMember(user);
    const pendingCWCount = state.crossWorldRequests.filter((r) => r.status === 'pending').length;
    const brand = (state.familyName || 'B2KS').trim() || 'B2KS';

    const lockTag = document.getElementById('hud-device-lock-tag');
    if (lockTag) lockTag.style.display = deviceConfig.isLockedToMember ? 'inline-block' : 'none';

    const badgeEl = document.getElementById('hud-phone-unread-badge');
    if (badgeEl) {
      if (unreadCount > 0) {
        badgeEl.style.display = 'inline-block';
        badgeEl.textContent = unreadCount > 9 ? '9+' : String(unreadCount);
      } else {
        badgeEl.style.display = 'none';
      }
    }

    const tasksNoticeEl = document.getElementById('hud-tasks-notice-badge');
    if (tasksNoticeEl) {
      if (pendingTasksCount > 0 || overdueTasksCount > 0) {
        tasksNoticeEl.style.display = 'inline-flex';
        tasksNoticeEl.textContent = pendingTasksCount > 9 ? '9+' : String(pendingTasksCount);
        tasksNoticeEl.style.background = overdueTasksCount > 0 ? '#DC2626' : '#F97316';
        tasksNoticeEl.title = overdueTasksCount > 0
          ? `${overdueTasksCount} việc đã quá hạn!`
          : `${pendingTasksCount} nhiệm vụ đang chờ`;
      } else {
        tasksNoticeEl.style.display = 'none';
      }
    }

    const parentBadgeEl = document.getElementById('hud-parent-pending-badge');
    if (parentBadgeEl) {
      if (pendingCWCount > 0) {
        parentBadgeEl.style.display = 'inline-block';
        parentBadgeEl.textContent = pendingCWCount > 9 ? '9+' : String(pendingCWCount);
      } else {
        parentBadgeEl.style.display = 'none';
      }
    }

    const visiting = isVisitingWorld();
    const visitName = visitingWorld?.visitFamilyName || '';
    const showParentTools = isParent(user) && !visiting;
    const showAdminBtn = getActiveFamilySlug() === 'b2ks' && user.role === 'Bố' && !visiting;

    const visitPill = document.getElementById('hud-visiting-pill');
    const visitLabel = document.getElementById('hud-visiting-label');
    if (visitPill) visitPill.style.display = visiting ? 'inline-flex' : 'none';
    if (visitLabel && visiting) visitLabel.textContent = `🌀 Tham quan: ${visitName}`;

    const switcherWrap = document.getElementById('member-switcher-wrap');
    if (switcherWrap) switcherWrap.style.display = visiting ? 'none' : 'flex';

    const tasksBtn = document.getElementById('hud-tasks-btn');
    if (tasksBtn) {
      tasksBtn.style.display = showParentTools || visiting ? 'none' : 'inline-flex';
    }
    const achBtn = document.getElementById('hud-achievements-btn');
    if (achBtn) {
      achBtn.style.display = showParentTools || visiting ? 'none' : 'inline-flex';
    }
    const customBtn = document.getElementById('hud-custom-btn');
    if (customBtn) {
      customBtn.style.display = visiting ? 'none' : 'inline-flex';
    }
    const bagBtn = document.getElementById('hud-bag-btn');
    if (bagBtn) {
      bagBtn.style.display = visiting ? 'none' : 'inline-flex';
    }
    const petBtn = document.getElementById('hud-pet-btn');
    if (petBtn) {
      petBtn.style.display = visiting ? 'none' : 'inline-flex';
    }
    const donateBtn = document.getElementById('hud-donate-btn');
    if (donateBtn) {
      donateBtn.style.display = visiting ? 'none' : 'inline-flex';
    }
    const miniWinBtn = document.getElementById('hud-mini-window-btn');
    if (miniWinBtn) {
      miniWinBtn.style.display = showParentTools ? 'inline-flex' : 'none';
    }
    const parentalBtn = document.getElementById('hud-parental-btn');
    if (parentalBtn) {
      parentalBtn.style.display = showParentTools ? 'inline-flex' : 'none';
    }
    const familySyncBtn = document.getElementById('hud-family-sync-btn');
    if (familySyncBtn) {
      familySyncBtn.style.display = showParentTools ? 'inline-flex' : 'none';
    }
    const adminBtn = document.getElementById('hud-admin-btn');
    if (adminBtn) {
      adminBtn.style.display = showAdminBtn ? 'inline-flex' : 'none';
    }
    const showAdminAnnBtn =
      isGameUnlocked && Boolean(globalAdminAnnouncement.enabled) && Boolean(globalAdminAnnouncement.content.trim());
    const hasUnreadAnn = hasUnreadAdminAnnouncement();
    const adminAnnBtn = document.getElementById('hud-admin-ann-btn');
    if (adminAnnBtn) {
      adminAnnBtn.style.display = showAdminAnnBtn ? 'inline-flex' : 'none';
    }
    const adminAnnBadge = document.getElementById('hud-admin-ann-badge');
    if (adminAnnBadge) {
      adminAnnBadge.style.display = showAdminAnnBtn && hasUnreadAnn ? 'inline-flex' : 'none';
    }
    syncHudToolsVisibility();

    const ptsEl = document.getElementById('hud-points');
    if (ptsEl) ptsEl.textContent = `${user.points}⭐`;

    const weatherPill = document.getElementById('hud-weather-pill');
    if (weatherPill) {
      weatherPill.textContent = currentWeather
        ? `${currentWeather.icon} ${currentWeather.tempC}°C`
        : lighting.label;
      weatherPill.title = currentWeather
        ? `${currentWeather.label} (${currentWeather.locationLabel}) • Gió ${currentWeather.windKmh} km/h`
        : 'Đang cập nhật thời tiết thực tế...';
    }

    const audioIco = document.getElementById('audio-toggle-ico');
    const audioLbl = document.getElementById('audio-toggle-lbl');
    const audioBtn = document.getElementById('audio-toggle-btn');
    if (audioIco && audioLbl) {
      audioIco.textContent = AudioEngine.isMuted ? '🔇' : '🔊';
      audioLbl.textContent = AudioEngine.isMuted ? 'Đang tắt' : 'Nhạc';
    } else if (audioBtn) {
      audioBtn.innerText = AudioEngine.isMuted ? '🔇 Tắt' : '🔊 Nhạc';
    }

    const phoneTimeEl = document.getElementById('phone-status-time');
    if (phoneTimeEl) phoneTimeEl.textContent = lighting.label;
    const phoneHomePoints = document.getElementById('phone-home-points');
    if (phoneHomePoints) phoneHomePoints.textContent = `${user.points}⭐`;
    const phoneHomeLoc = document.getElementById('phone-home-loc');
    if (phoneHomeLoc) phoneHomeLoc.textContent = locText;

    const vSnap = buildDrivingHudSnapshot(user);
    const vehicleBar = document.getElementById('hud-vehicle-bar');
    const driveBtn = document.getElementById('hud-drive-btn');
    const subRow = document.getElementById('hud-driving-subrow');
    const viewModeGroup = document.getElementById('hud-view-mode-group');
    const honkBtn = document.getElementById('hud-honk-btn');
    const hitsPill = document.getElementById('hud-veh-hits-pill');
    const hitsCountEl = document.getElementById('hud-veh-hits-count');
    const readonlyPill = document.getElementById('hud-veh-readonly-pill');
    const energyRow = document.getElementById('hud-veh-energy-row');
    const energyPill = document.getElementById('hud-energy-pill');
    const energyFill = document.getElementById('hud-energy-fill');
    const energyPctEl = document.getElementById('hud-energy-pct');
    const energyTimeEl = document.getElementById('hud-energy-time');
    const chargeBtn = document.getElementById('hud-charge-btn') as HTMLButtonElement | null;

    const isNearSomeoneElseOnly = Boolean(
      !vSnap.isDriving && vSnap.nearbyVehicleId && !vSnap.nearbyVehicleOwnerMatch
    );
    const showOwnedVehicleBar = Boolean(
      isGameUnlocked && user.scene === 'neighborhood' && (vSnap.isDriving || vSnap.isNearDeployedVehicle)
    );
    const showVehicleBar = showOwnedVehicleBar || Boolean(isGameUnlocked && user.scene === 'neighborhood' && isNearSomeoneElseOnly);
    if (vehicleBar) {
      vehicleBar.style.display = showVehicleBar ? 'flex' : 'none';
    }
    if (readonlyPill) {
      readonlyPill.style.display = isNearSomeoneElseOnly && !showOwnedVehicleBar ? 'inline-flex' : 'none';
      if (isNearSomeoneElseOnly && !showOwnedVehicleBar) {
        readonlyPill.textContent = `🔒 Xe của ${vSnap.nearbyVehicleOwnerName || 'thành viên khác'} · Chỉ xem (${Math.round(vSnap.energyPct ?? 100)}%)`;
      }
    }
    if (driveBtn) {
      driveBtn.style.display = showOwnedVehicleBar ? 'inline-flex' : 'none';
      if (showOwnedVehicleBar) {
        const vehEmoji = vSnap.isFlying ? '🚀' : vSnap.isScooter ? '🛵' : '🚗';
        driveBtn.textContent = vSnap.isDriving
          ? `🛑 Xuống xe (${vSnap.deployedVehicleName})`
          : `${vehEmoji} Lên xe (${vSnap.deployedVehicleName})`;
        driveBtn.classList.toggle('is-driving', vSnap.isDriving);
        driveBtn.classList.toggle('is-airborne', Boolean(vSnap.isAirborne));
        driveBtn.title = vSnap.isAirborne
          ? 'Đang ở trên không — hãy hạ sát mặt đất mới xuống xe được'
          : vSnap.isDriving
            ? 'Xuống xe để đi bộ (phím V)'
            : 'Lên xe tự chế để lái ngoài phố (phím V)';
      }
    }
    if (energyRow) {
      energyRow.style.display = showOwnedVehicleBar ? 'flex' : 'none';
      if (showOwnedVehicleBar) {
        const pct = Math.max(0, Math.min(100, Number(vSnap.energyPct ?? 100)));
        const pctInt = Math.round(pct);
        const isChargingNow = Boolean(vSnap.isCharging);
        const isFull = !isChargingNow && pct >= 99.5;
        if (energyFill) {
          energyFill.style.width = `${pct.toFixed(1)}%`;
          energyFill.classList.toggle('is-low', pctInt <= 20 && !isChargingNow);
          energyFill.classList.toggle('is-mid', pctInt > 20 && pctInt <= 45 && !isChargingNow);
          energyFill.classList.toggle('is-charging', isChargingNow);
        }
        if (energyPctEl) energyPctEl.textContent = `${pctInt}%`;
        if (energyTimeEl) {
          energyTimeEl.style.display = 'none';
        }
        if (energyPill) {
          energyPill.classList.toggle('is-charging', isChargingNow);
          energyPill.title = isChargingNow
            ? `Đang sạc từ máy bay năng lượng (${pctInt}%)`
            : `Năng lượng còn ${pctInt}%`;
        }
        if (chargeBtn) {
          chargeBtn.classList.toggle('is-charging', isChargingNow);
          chargeBtn.classList.toggle('is-full', isFull);
          chargeBtn.disabled = isChargingNow || isFull;
          if (isChargingNow) {
            chargeBtn.textContent = `⚡ Đang sạc (${Math.ceil(vSnap.chargeRemainingSec ?? 0)}s)`;
            chargeBtn.title = 'Máy bay năng lượng đang sạc — xe tạm dừng di chuyển cho đến khi đầy 100%';
          } else if (isFull) {
            chargeBtn.textContent = '✅ Pin 100%';
            chargeBtn.title = 'Xe đang đầy 100% năng lượng';
          } else {
            const cost = vSnap.chargeCostStars ?? 1;
            const dur = Math.ceil(vSnap.chargeDurationSec ?? 1);
            chargeBtn.textContent = `⚡ Sạc ${cost}⭐`;
            chargeBtn.title = `Gọi máy bay năng lượng bay tới sạc đầy 100% (tốn ${cost}⭐ · ${dur}s; sạc 0→100%: ${vSnap.isFlying ? 'Xe bay 25⭐/25s' : vSnap.isScooter ? '2B 5⭐/5s' : '4B 10⭐/10s'})`;
          }
        }
      }
    }
    if (subRow) {
      subRow.style.display = isGameUnlocked && vSnap.isDriving ? 'flex' : 'none';
    }
    if (viewModeGroup) {
      viewModeGroup.style.display = isGameUnlocked && vSnap.isDriving ? 'inline-flex' : 'none';
      viewModeGroup.querySelectorAll<HTMLElement>('[data-view-mode]').forEach((btn) => {
        const btnMode = btn.getAttribute('data-view-mode');
        if (btnMode === 'free_3d') {
          btn.style.display = vSnap.isFlying ? 'none' : 'inline-flex';
        }
        btn.classList.toggle('is-active', btnMode === vSnap.viewMode);
      });
    }
    if (honkBtn) {
      honkBtn.style.display = isGameUnlocked && vSnap.isDriving ? 'inline-flex' : 'none';
    }
    if (hitsPill) {
      const hitTotal = vSnap.hitCount ?? 0;
      hitsPill.style.display = isGameUnlocked && vSnap.isDriving ? 'inline-flex' : 'none';
      hitsPill.classList.toggle('is-danger', hitTotal > 5);
      hitsPill.title = `Đụng: ${hitTotal} lần (Người: ${vSnap.peopleHitCount ?? 0} · Xe: ${vSnap.vehicleHitCount ?? 0})`;
      if (hitsCountEl) hitsCountEl.textContent = String(hitTotal);
    }
    syncFpCockpitLiveUI(user);

    const petSummary = getMemberPetBonuses(user);
    const sig = `${brand}|${visiting ? visitingWorld?.visitSlug : ''}|${user.id}|${user.name}|${user.role}|${user.age || ''}|${user.outfit}|${user.points}|${lighting.label}|${currentWeather?.condition || ''}|${currentWeather?.tempC || ''}|${currentWeather?.locationLabel || ''}|${locText}|${deviceConfig.isLockedToMember}|${unreadCount}|${pendingTasksCount}|${overdueTasksCount}|${pendingCWCount}|${petSummary.pet?.id || ''}|${petSummary.pet?.stage || 0}|${activeNavTargetId || ''}|${showAdminAnnBtn}|${globalAdminAnnouncement.updatedAt}|${hasUnreadAnn}|${vSnap.deployedVehicleId || ''}|${vSnap.nearbyVehicleId || ''}|${vSnap.nearbyVehicleOwnerMatch}|${vSnap.isDriving}|${vSnap.isNearDeployedVehicle}|${vSnap.isAirborne}|${vSnap.viewMode}|${vSnap.hitCount ?? 0}|${Math.round(vSnap.energyPct ?? 100)}|${vSnap.isCharging}|${Math.ceil(vSnap.chargeRemainingSec ?? 0)}`;
    if (sig === lastHudSignature) return;
    lastHudSignature = sig;

    updateFamilyBrandingDOM();

    const avEl = document.getElementById('hud-avatar');
    const nameEl = document.getElementById('hud-name');
    const roleEl = document.getElementById('hud-role');
    if (avEl) avEl.innerText = user.outfit || getRoleEmoji(user.role);
    if (nameEl) nameEl.innerText = user.name;
    if (roleEl) roleEl.innerText = user.role !== user.name ? `(${user.role})` : '';

    const menu = document.getElementById('member-dropdown-menu');
    if (menu && menu.classList.contains('open')) renderMemberDropdownList();
  }

  function getDailyParentAllowance(): number {
    return typeof state.dailyParentAllowance === 'number' && state.dailyParentAllowance >= 0
      ? Math.round(state.dailyParentAllowance)
      : DAILY_PARENT_ALLOWANCE;
  }

  function getMaxParentPoints(): number {
    return typeof state.maxParentPoints === 'number' && !Number.isNaN(state.maxParentPoints) && state.maxParentPoints >= 0
      ? Math.round(state.maxParentPoints)
      : MAX_PARENT_POINTS;
  }

  function addParentPointsWithAllowanceCap(parent: Member, gain: number): number {
    if (gain <= 0) return 0;
    const cap = getMaxParentPoints();
    if (parent.points >= cap) return 0;
    const prev = parent.points;
    parent.points = Math.min(cap, parent.points + gain);
    const actual = Math.max(0, parent.points - prev);
    if (actual > 0) parent.pointsUpdatedAt = Date.now();
    return actual;
  }

  function checkDailyAllowance(pushCloud = true) {
    const today = new Date().toDateString();
    ensureStateArrays();
    if (state.lastDailyReset !== today) {
      const allowance = getDailyParentAllowance();
      let totalGiven = 0;
      state.members.forEach((m) => {
        if (isParent(m) && allowance > 0) {
          totalGiven += addParentPointsWithAllowanceCap(m, allowance);
        }
        m.tvSecondsUsedToday = 0;
        m.tvBonusSecondsToday = 0;
        m.tvLastDate = today;
      });
      state.lastDailyReset = today;
      if (allowance > 0 && totalGiven > 0) {
        showToast(`🌅 Ngày mới! Bố và Mẹ nhận thêm ngân sách ngày (tối đa ${getMaxParentPoints()}⭐)!`);
      }
      saveGame(pushCloud);
    }
  }

  /* ==================== 8. PASSCODE PIN & SYNC ==================== */
  let pendingParentAction: (() => void) | null = null;
  let enteredPin = '';

  function updatePinDisplay() {
    const box = document.getElementById('pin-display-box');
    if (box) box.textContent = '●'.repeat(enteredPin.length) + '_'.repeat(4 - enteredPin.length);
  }

  function requestParentAccess(callback: () => void) {
    const m = getCurrentUser();
    const isKid = !isParent(m);
    if (deviceConfig.isLockedToMember || isKid) {
      pendingParentAction = callback;
      enteredPin = '';
      updatePinDisplay();
      const resetBox = document.getElementById('pin-reset-container');
      if (resetBox) resetBox.style.display = !isKid && !deviceConfig.isLockedToMember ? 'block' : 'none';
      openModal('pin-modal');
    } else {
      callback();
    }
  }

  function verifyPin() {
    const activePin = String(state.parentPin || localStorage.getItem('b2ks_parent_pin') || '1234');
    if (String(enteredPin) === activePin) {
      closeModal('pin-modal');
      enteredPin = '';
      AudioEngine.playSuccess();
      if (typeof pendingParentAction === 'function') {
        const fn = pendingParentAction;
        pendingParentAction = null;
        fn();
      }
    } else {
      AudioEngine.playError();
      showToast('❌ Sai Passcode Phụ huynh!');
      enteredPin = '';
      updatePinDisplay();
    }
  }

  /* ==================== 9. ACTIVITY COOLDOWN & DINING PUZZLE ==================== */
  function getActivityStatus(member: Member & { activityLogs?: any }, actKey: keyof typeof ACTIVITY_RULES) {
    ensureMemberProps(member);
    const rule = ACTIVITY_RULES[actKey];
    const cfg = getActivityConfig(actKey as ActivityConfigId);
    const maxPerDay = cfg.maxPerDay ?? rule.maxPerDay;
    const cooldownMs = cfg.cooldownMs ?? rule.cooldownMs;
    const today = new Date().toDateString();
    if (!member.activityLogs) member.activityLogs = {};
    let log = member.activityLogs[actKey];
    if (!log || log.date !== today) {
      log = { date: today, count: 0, lastAt: 0 };
      member.activityLogs[actKey] = log;
    }
    if (!cfg.enabled) return { canEarn: false, disabled: true, isParent: isParent(member), onCooldown: false, capped: false, remainMs: 0, count: log.count, maxPerDay, reward: cfg.reward };
    if (isParent(member)) return { canEarn: false, disabled: false, isParent: true, onCooldown: false, capped: false, remainMs: 0, count: log.count, maxPerDay, reward: cfg.reward };
    if (log.count >= maxPerDay) return { canEarn: false, disabled: false, isParent: false, onCooldown: false, capped: true, remainMs: 0, count: log.count, maxPerDay, reward: cfg.reward };
    const elapsed = Date.now() - (log.lastAt || 0);
    if (log.lastAt > 0 && elapsed < cooldownMs) {
      return { canEarn: false, disabled: false, isParent: false, onCooldown: true, capped: false, remainMs: cooldownMs - elapsed, count: log.count, maxPerDay, reward: cfg.reward };
    }
    return { canEarn: true, disabled: false, isParent: false, onCooldown: false, capped: false, remainMs: 0, count: log.count, maxPerDay, reward: cfg.reward };
  }

  function performRoutineActivity(member: Member & { activityLogs?: any }, actKey: keyof typeof ACTIVITY_RULES, successSpeech: string) {
    const rule = ACTIVITY_RULES[actKey];
    const status = getActivityStatus(member, actKey);
    if (status.isParent) {
      AudioEngine.playSuccess();
      triggerSpeechBubble(member, successSpeech, true);
      return;
    }
    if (status.disabled) {
      AudioEngine.playClick();
      triggerSpeechBubble(member, successSpeech, true);
      showToast(`ℹ️ Hoạt động "${rule.label}" đang tạm tắt cộng ⭐ bởi Phụ huynh (+0⭐).`);
      return;
    }
    if (!status.canEarn) {
      AudioEngine.playClick();
      if (status.capped) {
        triggerSpeechBubble(member, rule.doneMsg, false);
        showToast(`ℹ️ ${rule.doneMsg} (+0⭐)`);
      } else {
        const minsLeft = Math.max(1, Math.ceil(status.remainMs / 60000));
        triggerSpeechBubble(member, rule.fullMsg, false);
        showToast(`⏳ ${rule.fullMsg} (Chờ ${minsLeft} phút nữa để nhận ⭐)`);
      }
      return;
    }
    const petBonus = getMemberPetBonuses(member);
    const totalReward = status.reward + petBonus.starBonus;
    member.activityLogs[actKey].count += 1;
    member.activityLogs[actKey].lastAt = Date.now();
    member.points += totalReward;
    AudioEngine.playCoin();
    triggerSpeechBubble(member, successSpeech, true);
    showToast(
      petBonus.starBonus > 0
        ? `⭐ ${member.name} +${totalReward}⭐ (+${petBonus.starBonus}⭐ từ ${petBonus.pet?.nickname})!`
        : `⭐ ${member.name} +${status.reward}⭐ (${rule.label} lần ${member.activityLogs[actKey].count}/${status.maxPerDay} hôm nay)!`
    );
    updateHUD();
    saveGame();
  }

  /* ==================== 10. ARCADE ENGINE ==================== */
  const arcadeEngine = createArcadeEngine({
    getState: () => state,
    getCurrentUser,
    isParent,
    getFirebaseUrl: () => deviceConfig.firebaseUrl || '',
    getRoleEmoji,
    playClick: () => AudioEngine.playClick(),
    playCoin: () => AudioEngine.playCoin(),
    playSuccess: () => AudioEngine.playSuccess(),
    playError: () => AudioEngine.playError(),
    playTone: (f, t, d, v) => AudioEngine.playTone(f, t, d, v),
    showToast,
    updateHUD,
    saveGame,
    triggerSpeechBubble,
    closeModal,
    openModal,
    maxParentPoints: MAX_PARENT_POINTS,
    getMaxParentPoints,
    getSessionPlayerId,
    getSessionPlayerName,
    getActiveWorldSlug,
    getActiveWorldFirebaseRoot,
    getActiveWorldLocationsState,
    getZoneActors: computeRemoteNeighborhoodActors,
    isVisitingWorld
  });

  const soccerGame = createSoccerMiniGame({
    getState: () => state,
    getCurrentUser,
    getFirebaseUrl: () => deviceConfig.firebaseUrl || '',
    playClick: () => AudioEngine.playClick(),
    playCoin: () => AudioEngine.playCoin(),
    playSuccess: () => AudioEngine.playSuccess(),
    playError: () => AudioEngine.playError(),
    triggerConfetti,
    triggerSpeechBubble,
    showToast,
    openModal,
    closeModal,
    getSessionPlayerId,
    getSessionPlayerName,
    getActiveWorldSlug,
    getActiveWorldFirebaseRoot,
    getActiveWorldLocationsState,
    getZoneActors: computeRemoteNeighborhoodActors,
    isVisitingWorld
  });

  /* ==================== 11. PRIVATE ROOM & MODAL ACTIONS ==================== */
  function syncPrivateRoomToolbar() {
    const toolbar = document.getElementById('private-room-toolbar');
    if (!toolbar) return;
    const room = getActivePrivateRoom();
    if (!room) {
      toolbar.style.display = 'none';
      return;
    }
    const user = getCurrentUser();
    const isOwner = Boolean(room.ownerIds && room.ownerIds.includes(user.id));
    const topHud = document.getElementById('top-hud');
    if (topHud) {
      const rect = topHud.getBoundingClientRect();
      if (rect.bottom > 0) toolbar.style.top = `${Math.ceil(rect.bottom + 6)}px`;
    }
    toolbar.style.display = 'flex';
    const badge = document.getElementById('pr-room-badge');
    if (badge) badge.innerText = room.name.replace(/\s*\([^)]*\)/, '');

    const privacyBtn = document.getElementById('pr-privacy-btn') as HTMLButtonElement | null;
    const wallSelect = document.getElementById('pr-wall-select') as HTMLSelectElement | null;
    const decorManageBtn = document.getElementById('pr-decor-manage-btn') as HTMLButtonElement | null;
    if (isOwner) {
      const unlocked = room.isUnlocked;
      if (privacyBtn) {
        privacyBtn.style.display = 'inline-flex';
        privacyBtn.textContent = unlocked ? '🔓 Đang mở' : '🔒 Khóa';
        privacyBtn.style.background = unlocked ? '#D1FAE5' : '#FEE2E2';
        privacyBtn.style.borderColor = unlocked ? '#059669' : '#DC2626';
        privacyBtn.style.color = unlocked ? '#065F46' : '#991B1B';
      }
      if (wallSelect) {
        wallSelect.style.display = 'inline-block';
        wallSelect.value = user.roomWall || room.wall;
      }
      if (decorManageBtn) {
        const owner = (room.ownerIds && state.members.find((m) => m.id === room.ownerIds![0])) || user;
        const placedCount = Object.values(owner.roomSlots || {}).filter(Boolean).length;
        decorManageBtn.style.display = 'inline-flex';
        decorManageBtn.textContent = `📌 Slot (${placedCount}/${ROOM_DECOR_SLOTS.length})`;
      }
    } else {
      if (privacyBtn) privacyBtn.style.display = 'none';
      if (wallSelect) wallSelect.style.display = 'none';
      if (decorManageBtn) decorManageBtn.style.display = 'none';
    }
  }

  function openModal(id: string) {
    const ALLOWED_VISITING_MODALS = new Set(['smartphone-modal', 'arcade-modal', 'soccer-modal', 'guide-modal']);
    if (isVisitingWorld() && !ALLOWED_VISITING_MODALS.has(id)) {
      guardRestrictedWhileVisiting();
      return;
    }
    AudioEngine.init();
    AudioEngine.playClick();
    const el = document.getElementById(id);
    if (el) el.style.display = 'flex';
    if (id === 'tasks-modal') renderTasksModal();
    if (id === 'shop-modal') renderShop('decor');
    if (id === 'bag-modal') renderBagModal('decor');
    if (id === 'fashion-modal') renderFashionStore('set');
    if (id === 'salon-modal') renderSalonModal();
    if (id === 'custom-modal') renderCustomModal(true);
    if (id === 'donate-modal') renderDonateModal();
    if (id === 'house-modal') renderHouseModal();
    if (id === 'tv-modal') openTvModal();
    if (id === 'family-sync-modal') renderFamilySyncModal();
    if (id === 'english-center-modal') openEnglishCenterLobby();
    if (id === 'arcade-modal') {
      arcadeEngine.pullArcadeRoomFromFirebase();
      arcadeEngine.renderArcadeLobby();
    }
    if (id === 'invention-lab-modal') openInventionLabModal();
    if (id === 'soccer-modal') soccerGame.startMatch();
    if (id === 'pet-shop-modal') renderPetShopModal();
  }

  function closeModal(id: string) {
    AudioEngine.playClick();
    const el = document.getElementById(id);
    if (el) el.style.display = 'none';
    if (id === 'custom-modal') wardrobeOpenedRoomId = null;
    if (id === 'arcade-modal') arcadeEngine.stopArcadeLoop();
    if (id === 'soccer-modal') soccerGame.stopMatch();
  }

  function openReactModal(modal: ActiveReactModal) {
    const ALLOWED_VISITING_REACT: Set<ActiveReactModal> = new Set(['magic_portal', 'admin_announcement', 'flea_market', 'feedback', 'settings', 'coffee_shop']);
    if (isVisitingWorld() && modal && !ALLOWED_VISITING_REACT.has(modal)) {
      guardRestrictedWhileVisiting();
      return;
    }
    AudioEngine.init();
    AudioEngine.playClick();
    if (window.__OPEN_B2KS_MODAL__) {
      window.__OPEN_B2KS_MODAL__(modal);
    }
  }

  function closeReactModal() {
    if (window.__OPEN_B2KS_MODAL__) {
      window.__OPEN_B2KS_MODAL__(null);
    }
  }

  function renderHouseModal() {
    const list = document.getElementById('family-members-list');
    if (!list) return;
    list.innerHTML = state.members
      .map((m) => {
        let locText = '🏘️ Đang ở ngoài Khu phố';
        if (m.scene === 'house') {
          const r = getRoomAtPosition(m.x, m.y);
          locText = r ? `🏠 ${r.name}` : '🪜 Cầu thang trong nhà';
        } else if (m.scene === 'private_room') {
          locText = '🛏️ Trong phòng riêng';
        }
        return `
          <div class="card-item" style="flex-direction:row; align-items:center;">
            <div style="font-size:26px;">${m.outfit || getRoleEmoji(m.role)}</div>
            <div>
              <div style="font-weight:700;">${escapeHtml(m.name)} <span class="tag">${m.role}</span></div>
              <div style="font-size:12px; color:#555;">${locText}</div>
              <div style="font-size:11px; color:#2980B9;">Phòng riêng: ${(getMemberPrivateRoom(m)?.isUnlocked ?? m.roomUnlocked) ? '🔓 Đang mở' : '🔒 Đang khóa'}</div>
            </div>
          </div>`;
      })
      .join('');
  }

  /* ==================== 12. TASKS + FAMILY QUEST RENDERING ==================== */
  function parseDeadlineValue(raw?: string | null): number | null {
    const clean = String(raw || '').trim();
    if (!clean) return null;
    const ms = new Date(clean).getTime();
    return Number.isFinite(ms) && ms > 0 ? ms : null;
  }

  function isTaskLateForSettlement(t: TaskItem): boolean {
    if (!t.deadline) return false;
    const checkTs = t.submittedAt || Date.now();
    return checkTs > t.deadline;
  }

  function formatDeadlineBadgeHtml(t: TaskItem): string {
    if (!t.deadline) return '';
    const now = Date.now();
    const isCompletedLate = t.status === 'completed' && ((t.submittedAt || t.completedAt || 0) > t.deadline);
    const isSubmittedLate = t.status === 'submitted' && ((t.submittedAt || now) > t.deadline);
    const isPendingOverdue = t.status === 'pending' && now > t.deadline;
    if (isCompletedLate || isSubmittedLate || isPendingOverdue) {
      return `<div style="margin-top:3px;"><span class="tag" style="background:#FEE2E2; border-color:#DC2626; color:#991B1B; font-size:10.5px;">⚠️ Quá hạn (${formatTimestamp(t.deadline)}) • Còn 1/3⭐ (${Math.floor(t.reward / 3)}⭐)</span></div>`;
    }
    return `<div style="margin-top:3px;"><span class="tag" style="background:#FEF3C7; border-color:#D97706; color:#92400E; font-size:10.5px;">⏰ Hạn chót: ${formatTimestamp(t.deadline)}</span></div>`;
  }

  function buildTaskCardHtml(t: TaskItem, user: Member, compact: boolean): string {
    const creator = state.members.find((m) => m.id === t.creatorId);
    if (!creator) return '';
    const lateApproveReward = isTaskLateForSettlement(t) ? Math.floor(t.reward / 3) : t.reward;

    if (t.type === 'family_quest') {
      const pIds = t.participantIds || [];
      const pMap = t.progressMap || {};
      const myDone = pMap[user.id] === 'done';
      const isParticipant = pIds.includes(user.id);
      const allDone = pIds.length > 0 && pIds.every((pid) => pMap[pid] === 'done');

      let badge = `<span class="tag" style="background:#EDE9FE; color:#5B21B6;">🤝 Đồng đội (${pIds.filter((id) => pMap[id] === 'done').length}/${pIds.length})</span>`;
      if (t.status === 'completed') {
        badge = `<span class="tag" style="background:#D4EDDA; color:#155724;">🎉 Xong Đồng Đội</span>`;
      } else if (allDone) {
        badge = `<span class="tag" style="background:#CCE5FF; color:#004085;">📩 Cả hai đã xong — Chờ duyệt</span>`;
      }

      let actions = '';
      if (t.status !== 'completed') {
        if (isParticipant && !myDone) {
          actions += `<button class="btn btn-sm btn-purple" onclick="submitFamilyQuestPart(${t.id})${compact ? '; renderSmartphoneScreen()' : ''}">🙋 Con Đã Xong Phần Mình</button>`;
        }
        if (isParent(user) && allDone) {
          actions += `<button class="btn btn-sm btn-primary" onclick="approveFamilyQuest(${t.id})${compact ? '; renderSmartphoneScreen()' : ''}">🎉 Duyệt (+${lateApproveReward}⭐/bé)</button>`;
        }
      }
      if (isParent(user)) {
        actions += `<button class="btn btn-sm btn-danger" onclick="deleteTask(${t.id})${compact ? '; renderSmartphoneScreen()' : ''}" title="Xóa">🗑️</button>`;
      }

      const memberStatusChips = pIds
        .map((pid) => {
          const km = state.members.find((x) => x.id === pid);
          const done = pMap[pid] === 'done';
          return `<span class="tag" style="background:${done ? '#D4EDDA' : '#FFF3CD'}; color:${done ? '#155724' : '#856404'}; margin-right:4px;">${escapeHtml(km?.name || pid)}: ${done ? '✅' : '⏳'}</span>`;
        })
        .join('');

      return `
        <div class="card-item" style="background:#FAF5FF; border-color:#7C3AED; ${compact ? 'padding:8px;' : ''}">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:6px;">
            <div>
              <span class="tag" style="background:#7C3AED; color:#FFF;">🤝 Nhiệm vụ Đồng đội</span>
              <b style="font-size:${compact ? '13px' : '14px'}; margin-left:4px;">${escapeHtml(t.title)}</b>
              <div style="font-size:${compact ? '11px' : '12px'}; color:#555; margin-top:3px;">
                Giao bởi: <b>${escapeHtml(creator.name)}</b> | Thưởng: <b>+${t.reward}⭐/bé</b>
              </div>
              ${formatDeadlineBadgeHtml(t)}
              <div style="margin-top:4px;">${memberStatusChips}</div>
            </div>
            ${badge}
          </div>
          <div style="display:flex; gap:6px; justify-content:flex-end; flex-wrap:wrap;">${actions}</div>
        </div>
      `;
    }

    const assignee = state.members.find((m) => m.id === t.assigneeId);
    if (!assignee) return '';

    let statusBadge = '';
    let actionButtons = '';

    if (t.status === 'pending') {
      statusBadge = `<span class="tag" style="background:#FFF3CD; color:#856404;">⏳ Đang làm</span>`;
      if (user.id === assignee.id) {
        actionButtons +=
          t.type === 'chore'
            ? `<button class="btn btn-sm btn-accent" onclick="submitChore(${t.id})${compact ? '; renderSmartphoneScreen()' : ''}">✅ Báo cáo xong</button>`
            : `<button class="btn btn-sm btn-purple" onclick="openSubmitHomeworkModal(${t.id})">📤 Nộp bài</button>`;
      }
    } else if (t.status === 'submitted') {
      statusBadge = `<span class="tag" style="background:#CCE5FF; color:#004085;">📩 Chờ duyệt</span>`;
      if (isParent(user)) {
        actionButtons +=
          t.type === 'chore'
            ? `<button class="btn btn-sm btn-primary" onclick="approveChore(${t.id})${compact ? '; renderSmartphoneScreen()' : ''}">👍 Duyệt (+${lateApproveReward}⭐)</button>`
            : `<button class="btn btn-sm btn-primary" onclick="openGradeHomeworkModal(${t.id})">📝 Chấm điểm</button>`;
      }
    } else if (t.status === 'completed') {
      statusBadge = `<span class="tag" style="background:#D4EDDA; color:#155724;">🎉 Xong ${t.grade !== null && t.grade !== undefined ? `(${t.grade}/10)` : ''}</span>`;
    }

    if (isParent(user)) {
      actionButtons += `<button class="btn btn-sm btn-danger" onclick="deleteTask(${t.id})${compact ? '; renderSmartphoneScreen()' : ''}" title="Xóa">🗑️</button>`;
    }

    const createdTime = formatTimestamp(t.createdAt || t.id);
    const completedTime = t.completedAt ? ` | ✅ Xong lúc: <b>${formatTimestamp(t.completedAt)}</b>` : '';

    return `
      <div class="card-item" style="${compact ? 'padding:8px;' : ''}">
        <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:6px;">
          <div>
            <span class="tag">${t.type === 'chore' ? '🧹 Việc nhà' : '📚 Bài tập'}</span>
            <b style="font-size:${compact ? '13px' : '14px'}; margin-left:4px;">${escapeHtml(t.title)}</b>
            <div style="font-size:${compact ? '11px' : '12px'}; color:#555; margin-top:3px;">
              <b>${escapeHtml(creator.name)}</b> ➔ <b>${escapeHtml(assignee.name)}</b> | Thưởng: <b>${t.reward}⭐</b>
            </div>
            ${formatDeadlineBadgeHtml(t)}
            ${!compact ? `<div style="font-size:11px; color:#7F8C8D; margin-top:2px;">🕒 Tạo lúc: <b>${createdTime}</b>${completedTime}</div>` : ''}
          </div>
          ${statusBadge}
        </div>
        ${t.parentFile ? `<div style="font-size:11.5px;">📎 Đề bài: <b>${escapeHtml(t.parentFileName || '')}</b> <button class="btn btn-sm" style="padding:2px 6px; font-size:10px;" onclick="viewAttachment(${t.id}, 'parent')">Xem</button></div>` : ''}
        ${t.childFile ? `<div style="font-size:11.5px;">📄 Bài nộp: <b>${escapeHtml(t.childFileName || '')}</b> <button class="btn btn-sm" style="padding:2px 6px; font-size:10px;" onclick="viewAttachment(${t.id}, 'child')">Xem</button></div>` : ''}
        <div style="display:flex; gap:5px; justify-content:flex-end; flex-wrap:wrap;">${actionButtons}</div>
      </div>
    `;
  }

  function renderTasksModal(fromSync = false) {
    const user = getCurrentUser();
    const creatorBox = document.getElementById('parent-task-creator');
    const kids = state.members.filter((m) => !isParent(m));
    const kidsSig = kids.map((k) => `${k.id}:${k.name}:${k.role}`).join('|');
    if (creatorBox) {
      if (isParent(user)) {
        creatorBox.style.display = 'block';
        const assigneeSel = document.getElementById('task-assignee') as HTMLSelectElement | null;
        if (assigneeSel && (!fromSync || assigneeSel.dataset.kidsSig !== kidsSig)) {
          const prevVal = assigneeSel.value;
          assigneeSel.dataset.kidsSig = kidsSig;
          assigneeSel.innerHTML = kids.length > 0
            ? kids.map((kid) => `<option value="${kid.id}">${escapeHtml(kid.name)} (${kid.role})</option>`).join('')
            : '<option value="">-- Chưa có bé (thêm ở Phụ Huynh) --</option>';
          if (prevVal && Array.from(assigneeSel.options).some((o) => o.value === prevVal)) {
            assigneeSel.value = prevVal;
          }
        }
      } else {
        creatorBox.style.display = 'none';
      }
    }
    const list = document.getElementById('tasks-list');
    if (!list) return;
    const nextHtml = state.tasks.length === 0
      ? '<p style="color:#666; text-align:center;">Chưa có nhiệm vụ nào.</p>'
      : state.tasks.slice().reverse().map((t) => buildTaskCardHtml(t, user, false)).join('');
    const nextSig = `${user.id}|${isParent(user) ? 1 : 0}|${nextHtml.length}|${state.tasks.map((t) => `${t.id}:${t.status}:${t.submittedAt || 0}:${t.completedAt || 0}:${JSON.stringify(t.progressMap || {})}`).join(',')}`;
    if (fromSync && lastTasksModalListSig === nextSig) return;
    lastTasksModalListSig = nextSig;
    list.innerHTML = nextHtml;
  }

  function toggleHomeworkUpload() {
    const typeEl = document.getElementById('task-type') as HTMLSelectElement | null;
    const fileGrp = document.getElementById('parent-file-group');
    const assigneeGrp = document.getElementById('task-assignee-group');
    if (!typeEl) return;
    if (fileGrp) fileGrp.style.display = typeEl.value === 'homework' ? 'block' : 'none';
    if (assigneeGrp) assigneeGrp.style.display = typeEl.value === 'family_quest' ? 'none' : 'block';
  }

  function createTask() {
    const user = getCurrentUser();
    if (!isParent(user)) return;
    const type = ((document.getElementById('task-type') as HTMLSelectElement)?.value || 'chore') as TaskItem['type'];
    const assigneeId = (document.getElementById('task-assignee') as HTMLSelectElement)?.value || '';
    const title = (document.getElementById('task-title') as HTMLInputElement)?.value.trim() || '';
    const reward = parseInt((document.getElementById('task-reward') as HTMLInputElement)?.value || '0', 10) || 0;
    const deadlineInput = document.getElementById('task-deadline') as HTMLInputElement | null;
    const deadline = parseDeadlineValue(deadlineInput?.value);
    const fileInput = document.getElementById('task-parent-file') as HTMLInputElement | null;

    if (!title) return showToast('⚠️ Vui lòng nhập tên nhiệm vụ!');

    if (type === 'family_quest') {
      const kids = state.members.filter((m) => !isParent(m));
      const participantIds = kids.map((k) => k.id);
      const totalCost = reward * participantIds.length;
      if (participantIds.length < 2) {
        AudioEngine.playError();
        return showToast('⚠️ Cần ít nhất 2 bé để giao Nhiệm Vụ Đồng Đội!');
      }
      if (reward <= 0 || user.points < totalCost) {
        AudioEngine.playError();
        return showToast(`❌ Cần ${totalCost}⭐ ngân sách (${reward}⭐/bé)!`);
      }
      user.points -= totalCost;
      const progressMap: Record<string, 'pending' | 'done'> = {};
      participantIds.forEach((id) => {
        progressMap[id] = 'pending';
      });
      state.tasks.push({
        id: Date.now(),
        type: 'family_quest',
        title,
        creatorId: user.id,
        assigneeId: participantIds[0],
        participantIds,
        progressMap,
        reward,
        status: 'pending',
        createdAt: Date.now(),
        completedAt: null,
        deadline
      });
      state.tasksUpdatedAt = Date.now();
      syncSeenTasksBaseline();
      const titleInput = document.getElementById('task-title') as HTMLInputElement | null;
      if (titleInput) titleInput.value = '';
      if (deadlineInput) deadlineInput.value = '';
      AudioEngine.playSuccess();
      showToast(`🤝 Đã giao Nhiệm Vụ Đồng Đội (-${totalCost}⭐ ngân sách)!`);
      triggerSpeechBubble(user, `Nhiệm vụ đồng đội mới: ${title}! 🤝`, false);
      updateHUD();
      renderTasksModal();
      saveGame();
      return;
    }

    if (!assigneeId) {
      AudioEngine.playError();
      return showToast('⚠️ Gia đình chưa có thành viên con! Hãy vào Bảng Phụ Huynh để thêm con trước.');
    }
    if (reward <= 0 || user.points < reward) {
      AudioEngine.playError();
      return showToast(`❌ Không đủ điểm ngân sách! (Hiện có: ${user.points}⭐)`);
    }

    const finalize = (fileData: string | null, fileName: string) => {
      user.points -= reward;
      const now = Date.now();
      state.tasks.push({
        id: now, type, title, creatorId: user.id, assigneeId, reward,
        status: 'pending', createdAt: now, completedAt: null, deadline,
        parentFile: fileData, parentFileName: fileName,
        childFile: null, childFileName: '', childNote: '', grade: null
      });
      state.tasksUpdatedAt = now;
      syncSeenTasksBaseline();
      const titleInput = document.getElementById('task-title') as HTMLInputElement | null;
      if (titleInput) titleInput.value = '';
      if (deadlineInput) deadlineInput.value = '';
      if (fileInput) fileInput.value = '';
      AudioEngine.playSuccess();
      showToast(`✅ Đã giao nhiệm vụ (-${reward}⭐ ngân sách)`);
      triggerSpeechBubble(user, `Giao việc mới: ${title}!`, false);
      updateHUD();
      renderTasksModal();
      const phoneModal = document.getElementById('smartphone-modal');
      if (phoneModal && phoneModal.style.display === 'flex') renderSmartphoneScreen();
      saveGame();
    };

    if (type === 'homework' && fileInput && fileInput.files && fileInput.files[0]) {
      const file = fileInput.files[0];
      const reader = new FileReader();
      reader.onload = (e) => finalize((e.target?.result as string) || null, file.name);
      reader.readAsDataURL(file);
    } else {
      finalize(null, '');
    }
  }

  function submitFamilyQuestPart(taskId: number) {
    const task = state.tasks.find((t) => t.id === taskId && t.type === 'family_quest');
    if (!task || task.status === 'completed') return;
    const user = getCurrentUser();
    if (!task.progressMap) task.progressMap = {};
    task.progressMap[user.id] = 'done';

    const pIds = task.participantIds || [];
    const allDone = pIds.length > 0 && pIds.every((id) => task.progressMap![id] === 'done');
    if (allDone) {
      task.status = 'submitted';
      task.submittedAt = Date.now();
    }
    state.tasksUpdatedAt = Date.now();

    logActivity({
      memberId: user.id,
      memberName: user.name,
      action: 'quest_part',
      detail: `Hoàn thành phần mình trong Nhiệm vụ Đồng đội "${task.title}"`,
      taskId: task.id
    });

    AudioEngine.playSuccess();
    triggerSpeechBubble(user, `Đã xong phần mình trong nhiệm vụ "${task.title}"! 🤝`, false);
    showToast(allDone ? '🎉 Các con đã hoàn thành! Chờ bố/mẹ duyệt thưởng đồng đội!' : '✅ Đã ghi nhận phần của con! Chờ đồng đội xong cùng nhé!');
    updateHUD();
    renderTasksModal();
    saveGame();
    checkAllDailyTasksCompleted(user.id);
  }

  function approveFamilyQuest(taskId: number) {
    const user = getCurrentUser();
    if (!isParent(user)) return;
    const task = state.tasks.find((t) => t.id === taskId && t.type === 'family_quest');
    if (!task || task.status === 'completed') return;
    const now = Date.now();
    const isLate = isTaskLateForSettlement(task);
    const baseReward = isLate ? Math.floor(task.reward / 3) : task.reward;
    task.status = 'completed';
    task.completedAt = now;
    state.tasksUpdatedAt = now;
    (task.participantIds || []).forEach((pid) => {
      const m = state.members.find((x) => x.id === pid);
      if (m) {
        ensureMemberProps(m);
        const pb = getMemberPetBonuses(m);
        m.points += baseReward + pb.starBonus;
        m.completedTaskCount = (m.completedTaskCount || 0) + 1;
        m.pointsUpdatedAt = now;
        touchMemberData(m, now);
        evaluateAndUnlockMemberBadges(m);
      }
    });
    AudioEngine.playCoin();
    triggerConfetti();
    showToast(
      isLate
        ? `⏰ Nhiệm vụ Đồng đội hoàn tất quá hạn! Mỗi bé nhận 1/3 điểm: +${baseReward}⭐ (+thưởng Thú cưng nếu có)!`
        : `🎉 Nhiệm vụ Đồng đội hoàn tất! Mỗi bé nhận +${baseReward}⭐ (+thưởng Thú cưng nếu có)!`
    );
    updateHUD();
    renderTasksModal();
    saveGame();
  }

  function submitChore(taskId: number) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    const now = Date.now();
    task.status = 'submitted';
    task.submittedAt = now;
    state.tasksUpdatedAt = now;
    const user = getCurrentUser();
    logActivity({
      memberId: user.id,
      memberName: user.name,
      action: 'task_done',
      detail: `Báo cáo hoàn thành việc nhà: "${task.title}"`,
      taskId: task.id
    });
    AudioEngine.playSuccess();
    triggerSpeechBubble(user, `Con đã làm xong: ${task.title}!`, false);
    showToast(task.deadline && now > task.deadline ? '📨 Đã báo cáo xong (quá hạn: còn 1/3⭐ khi duyệt)!' : '📨 Đã báo cáo hoàn thành cho Bố/Mẹ!');
    updateHUD();
    renderTasksModal();
    const phoneModal = document.getElementById('smartphone-modal');
    if (phoneModal && phoneModal.style.display === 'flex') renderSmartphoneScreen();
    saveGame();
  }

  function approveChore(taskId: number) {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task || task.status === 'completed') return;
    const assignee = state.members.find((m) => m.id === task.assigneeId);
    const now = Date.now();
    const isLate = isTaskLateForSettlement(task);
    const baseReward = isLate ? Math.floor(task.reward / 3) : task.reward;
    task.status = 'completed';
    task.completedAt = now;
    state.tasksUpdatedAt = now;
    if (assignee) {
      ensureMemberProps(assignee);
      const pb = getMemberPetBonuses(assignee);
      const earned = baseReward + pb.starBonus;
      assignee.points += earned;
      assignee.completedTaskCount = (assignee.completedTaskCount || 0) + 1;
      assignee.pointsUpdatedAt = now;
      touchMemberData(assignee, now);
      AudioEngine.playCoin();
      showToast(
        isLate
          ? `⏰ Nộp quá hạn! ${assignee.name} nhận 1/3 thưởng: +${earned}⭐!`
          : pb.starBonus > 0
            ? `🎉 ${assignee.name} nhận +${earned}⭐ (gồm +${pb.starBonus}⭐ Thú cưng)!`
            : `🎉 ${assignee.name} nhận +${earned}⭐!`
      );
      checkAllDailyTasksCompleted(assignee.id);
      evaluateAndUnlockMemberBadges(assignee);
    }
    updateHUD();
    renderTasksModal();
    const phoneModal = document.getElementById('smartphone-modal');
    if (phoneModal && phoneModal.style.display === 'flex') renderSmartphoneScreen();
    saveGame();
  }

  function deleteTask(taskId: number) {
    const user = getCurrentUser();
    if (!isParent(user)) return;
    const idx = state.tasks.findIndex((t) => t.id === taskId);
    if (idx === -1) return;
    const task = state.tasks[idx];
    const refund =
      task.type === 'family_quest'
        ? task.reward * Math.max(1, (task.participantIds || []).length)
        : task.reward;
    if (task.status !== 'completed') {
      const creator = state.members.find((m) => m.id === task.creatorId);
      if (creator) addParentPointsWithAllowanceCap(creator, refund);
    }
    state.tasks.splice(idx, 1);
    state.tasksUpdatedAt = Date.now();
    AudioEngine.playClick();
    showToast(task.status !== 'completed' ? `🗑️ Đã xóa nhiệm vụ & hoàn lại +${refund}⭐ ngân sách!` : '🗑️ Đã xóa nhiệm vụ khỏi danh sách!');
    updateHUD();
    renderTasksModal();
    saveGame();
  }

  /* ==================== 13. BAG (WITH SAFE INLINE DELETE) & SHOP ==================== */
  let currentBagTab = 'decor';

  function renderShop(tab: string) {
    const grid = document.getElementById('shop-items-grid');
    if (!grid) return;
    const user = getCurrentUser();
    grid.innerHTML = SHOP_CATALOG.filter((i) => i.category === tab)
      .map((item) => {
        const ownedCount = user.inventory.filter((id) => id === item.id).length;
        const canBuyMultiple = item.category === 'voucher' || item.category === 'tv_card' || item.category === 'decor';
        return `
          <div class="card-item">
            <div style="display:flex; gap:10px; align-items:center;">
              <div style="flex-shrink:0;">${renderItemIllustrationSVG(item.id, 52, findAnyCatalogItem)}</div>
              <div>
                <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                  <b style="font-size:14px;">${item.name}</b>
                  ${ownedCount > 0 ? `<span class="tag" style="background:#D4EDDA; font-size:10.5px;">Trong túi: ${ownedCount}</span>` : ''}
                </div>
                <div style="font-size:12px; color:#555; margin-top:2px;">${item.desc}</div>
              </div>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:6px;">
              <span class="points-pill">⭐ ${item.price}</span>
              ${ownedCount > 0 && !canBuyMultiple
                ? `<span class="tag" style="background:#D4EDDA;">Đã có trong túi</span>`
                : `<button class="btn btn-sm btn-accent" onclick="buySupermarketItem('${item.id}')">Mua bằng điểm</button>`}
            </div>
          </div>
        `;
      })
      .join('');
  }

  function buySupermarketItem(itemId: string) {
    const user = getCurrentUser();
    const item = SHOP_CATALOG.find((i) => i.id === itemId);
    if (!item || user.points < item.price) {
      AudioEngine.playError();
      return showToast(`❌ Bạn cần ${item ? item.price : 0}⭐ để mua vật phẩm này!`);
    }
    user.points -= item.price;
    if (item.category === 'voucher') user.vouchers.push(item.id);
    else user.inventory.push(item.id);
    user.memberUpdatedAt = Date.now();
    dirtyMemberIds.add(user.id);
    AudioEngine.playCoin();
    showToast(`🛍️ Đã mua ${item.name} và cất vào 🎒 Túi đồ!`);
    updateHUD();
    renderShop(item.category);
    saveGame();
  }

  function renderBagDeleteBtn(deleteKey: string, kind: string, targetId: string, indexOrEmpty = -1): string {
    if (pendingBagDeleteKey === deleteKey) {
      return `
        <div style="display:flex; gap:4px; align-items:center;">
          <button type="button" class="btn btn-sm btn-danger" onclick="confirmDeleteBagItem('${kind}', '${targetId}', ${indexOrEmpty})">✅ Xác nhận xóa</button>
          <button type="button" class="btn btn-sm" style="background:#64748B;" onclick="cancelDeleteBagItem()">Hủy</button>
        </div>
      `;
    }
    return `<button type="button" class="btn btn-sm btn-danger" onclick="requestDeleteBagItem('${deleteKey}')">🗑️ Xóa bỏ</button>`;
  }

  function renderBagModal(tab: string) {
    currentBagTab = tab || currentBagTab;
    const user = getCurrentUser();
    ensureMemberProps(user);
    const ownerEl = document.getElementById('bag-owner-name');
    if (ownerEl) ownerEl.innerText = user.name;
    const grid = document.getElementById('bag-items-grid');
    if (!grid) return;

    if (currentBagTab === 'voucher') {
      if (user.vouchers.length === 0) {
        grid.innerHTML = '<p style="color:#666; font-size:13px;">Chưa có phiếu quà tặng nào trong túi.</p>';
        return;
      }
      grid.innerHTML = user.vouchers
        .map((vId, idx) => {
          const item = findAnyCatalogItem(vId);
          if (!item) return '';
          return `
            <div class="card-item" style="background:#FFF8E7;">
              <div><b>${item.icon} ${escapeHtml(item.name)}</b> <span class="tag">Phiếu quà</span></div>
              <div style="font-size:12px;">${escapeHtml(item.desc || '')}</div>
              <div style="display:flex; gap:6px; justify-content:space-between; align-items:center; flex-wrap:wrap; margin-top:4px;">
                <button class="btn btn-sm btn-primary" onclick="useVoucher(${idx})">🎟️ Dùng phiếu ngay</button>
                ${renderBagDeleteBtn(`voucher:${idx}`, 'voucher', vId, idx)}
              </div>
            </div>
          `;
        })
        .join('');
      return;
    }

    if (currentBagTab === 'tv_card') {
      const cardCount = user.inventory.filter((id) => id === 'tv_30min').length;
      if (cardCount === 0) {
        grid.innerHTML = '<p style="color:#666; font-size:13px;">Chưa có Thẻ xem YouTube nào. Hãy mua tại <b>🏪 Siêu thị</b> nhé!</p>';
        return;
      }
      grid.innerHTML = `
        <div class="card-item" style="background:#FDEDEC;">
          <div style="display:flex; gap:10px; align-items:center;">
            <span style="font-size:32px;">📺</span>
            <div>
              <b>Thẻ Xem YouTube (+30 phút)</b>
              <div style="font-size:12px; color:#555;">Số lượng trong túi: <b>${cardCount} thẻ</b></div>
            </div>
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap; justify-content:space-between; margin-top:4px;">
            <button class="btn btn-sm btn-danger" onclick="useTvCardFromBag()">▶️ Kích hoạt +30 phút</button>
            ${renderBagDeleteBtn('inv:tv_30min', 'inventory', 'tv_30min', -1)}
          </div>
        </div>
      `;
      return;
    }

    if (currentBagTab === 'outfit') {
      const ownedFashion = user.inventory
        .map((id, invIndex) => ({ item: FASHION_CATALOG.find((f) => f.id === id), invIndex }))
        .filter((x) => Boolean(x.item));
      if (ownedFashion.length === 0) {
        grid.innerHTML = '<p style="color:#666; font-size:13px;">Chưa có trang phục nào. Hãy ghé <b>👗 Cửa Hàng Thời Trang</b> trên phố!</p>';
        return;
      }
      grid.innerHTML = ownedFashion
        .map(({ item, invIndex }) => `
          <div class="card-item">
            <div><b>${item!.icon} ${escapeHtml(item!.name)}</b></div>
            <div style="font-size:12px; color:#27AE60;">🚪 Đã cất trong Tủ quần áo phòng riêng</div>
            <div style="display:flex; justify-content:flex-end; margin-top:4px;">
              ${renderBagDeleteBtn(`outfit:${invIndex}:${item!.id}`, 'inventory', item!.id, invIndex)}
            </div>
          </div>
        `)
        .join('');
      return;
    }

    if (currentBagTab === 'lab') {
      const labItems = user.customLabItems || [];
      if (labItems.length === 0) {
        const brand = (state.familyName || 'Gia Đình').trim() || 'Gia Đình';
        grid.innerHTML = `<p style="color:#666; font-size:13px;">Chưa có vật phẩm sáng tạo nào. Hãy ghé <b>🧪 Phòng Thí Nghiệm ${escapeHtml(brand)}</b> trên phố để chế tạo bằng Tiếng Anh nhé!</p>`;
        return;
      }
      grid.innerHTML = labItems
        .map((item) => {
          const tier = item.labSpec?.sizeTier ? LAB_SIZE_TIERS[item.labSpec.sizeTier] : null;
          const sizeBadge = tier ? `<span class="tag" style="background:#E0F2FE; color:#0369A1; border-color:#38BDF8;">📏 ${tier.label}</span>` : '';
          return `
          <div class="card-item" style="background:#F0F9FF; border-color:#0284C7;">
            <div style="display:flex; gap:10px; align-items:center;">
              <div style="flex-shrink:0;">${renderItemIllustrationSVG(item.id, 52, findAnyCatalogItem)}</div>
              <div>
                <div style="display:flex; gap:4px; align-items:center; flex-wrap:wrap;">
                  <b style="color:#0369A1;">${escapeHtml(item.name)}</b>
                  ${sizeBadge}
                </div>
                <div style="font-size:11px; color:#0284C7; font-style:italic;">"${escapeHtml(item.prompt)}"</div>
                <div style="font-size:11.5px; color:#475569; margin-top:2px;">${escapeHtml(item.desc)}</div>
              </div>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
              <span style="font-size:11px; color:#0D9488;">✨ Có thể đặt lên ${ROOM_DECOR_SLOTS.length} Slot phòng riêng</span>
              ${renderBagDeleteBtn(`lab:${item.id}`, 'lab', item.id, -1)}
            </div>
          </div>
        `;
        })
        .join('');
      return;
    }

    const shopCounts = new Map<string, { item: any; count: number; firstIndex: number }>();
    user.inventory.forEach((id, invIndex) => {
      const cat = SHOP_CATALOG.find((i) => i.id === id && i.category === 'decor');
      if (!cat) return;
      const existing = shopCounts.get(id);
      if (existing) existing.count += 1;
      else shopCounts.set(id, { item: cat, count: 1, firstIndex: invIndex });
    });

    const ownedShopDecors = Array.from(shopCounts.values()).map(({ item, count, firstIndex }) => ({
      item,
      count,
      invIndex: firstIndex,
      kind: 'inventory' as const
    }));
    const ownedLabDecors = (user.customLabItems || []).map((item) => ({
      item,
      count: 1,
      invIndex: -1,
      kind: 'lab' as const
    }));
    const ownedDecors = [...ownedShopDecors, ...ownedLabDecors];

    if (ownedDecors.length === 0) {
      grid.innerHTML = '<p style="color:#666; font-size:13px;">Chưa có đồ trang trí nào trong túi đồ (các món đã đặt đang nằm trong phòng riêng — bạn có thể cất lại vào túi bất cứ lúc nào!).</p>';
      return;
    }
    grid.innerHTML = ownedDecors
      .map(({ item, count, invIndex, kind }) => `
        <div class="card-item">
          <div style="display:flex; gap:10px; align-items:center;">
            ${renderItemIllustrationSVG(item!.id, 48, findAnyCatalogItem)}
            <div>
              <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap;">
                <b>${escapeHtml(item!.name)}</b>
                ${count > 1 ? `<span class="tag" style="background:#DBEAFE; color:#1E40AF; border-color:#60A5FA;">x${count} trong túi</span>` : ''}
              </div>
              <div style="font-size:11.5px; color:#555;">${escapeHtml(item!.desc)}</div>
            </div>
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; gap:6px; flex-wrap:wrap;">
            <span style="font-size:11px; color:#2980B9;">💡 Đặt tại ${ROOM_DECOR_SLOTS.length} Slot phòng riêng</span>
            ${renderBagDeleteBtn(`${kind}:${invIndex}:${item!.id}`, kind, item!.id, invIndex)}
          </div>
        </div>
      `)
      .join('');
  }

  function confirmDeleteBagItem(kind: string, targetId: string, index: number) {
    const user = getCurrentUser();
    ensureMemberProps(user);
    let removedName = 'Vật phẩm';

    if (kind === 'voucher') {
      const cat = findAnyCatalogItem(targetId);
      if (cat) removedName = cat.name;
      if (index >= 0 && user.vouchers[index] === targetId) user.vouchers.splice(index, 1);
      else {
        const idx = user.vouchers.indexOf(targetId);
        if (idx !== -1) user.vouchers.splice(idx, 1);
      }
    } else if (kind === 'lab') {
      const idx = (user.customLabItems || []).findIndex((x) => x.id === targetId);
      if (idx !== -1) {
        removedName = user.customLabItems![idx].name;
        user.customLabItems!.splice(idx, 1);
      }
    } else if (kind === 'inventory') {
      const cat = findAnyCatalogItem(targetId);
      if (cat) {
        removedName = cat.name;
        if (cat.icon && user.outfit === cat.icon) user.outfit = '';
      }
      if (index >= 0 && user.inventory[index] === targetId) user.inventory.splice(index, 1);
      else {
        const idx = user.inventory.indexOf(targetId);
        if (idx !== -1) user.inventory.splice(idx, 1);
      }
    }

    user.memberUpdatedAt = Date.now();
    dirtyMemberIds.add(user.id);
    pendingBagDeleteKey = null;
    AudioEngine.playClick();
    showToast(`🗑️ Đã xóa bỏ "${removedName}" khỏi túi đồ.`);
    updateHUD();
    renderBagModal(currentBagTab);
    saveGame();
  }

  /* ==================== 14. GLOBAL SUCCESS 4-9 ENGLISH QUIZ (UNIT PROGRESSION) ==================== */
  let engQuizSession: {
    questions: EnglishQuestion[];
    currentIndex: number;
    score: number;
    answered: boolean;
    grade: 4 | 5 | 6 | 7 | 8 | 9;
    unit: number;
    unitTitle: string;
  } = { questions: [], currentIndex: 0, score: 0, answered: false, grade: 6, unit: 1, unitTitle: 'Unit 1: My New School' };

  function getMemberGradeProgress(member: Member, grade: 4 | 5 | 6 | 7 | 8 | 9): EnglishGradeProgress {
    ensureMemberProps(member);
    if (!member.englishProgress![grade]) {
      member.englishProgress![grade] = { unit: 1, highScoreStreak: 0 };
    }
    return member.englishProgress![grade];
  }

  function renderEnglishGradeBar(activeGrade?: 4 | 5 | 6 | 7 | 8 | 9) {
    const bar = document.getElementById('eng-topic-bar');
    if (!bar) return;
    const user = getCurrentUser();
    const colors: Record<4 | 5 | 6 | 7 | 8 | 9, string> = {
      4: '#EC4899',
      5: '#F59E0B',
      6: '#0EA5E9',
      7: '#10B981',
      8: '#8B5CF6',
      9: '#EA580C'
    };
    bar.innerHTML = ([4, 5, 6, 7, 8, 9] as const)
      .map((g) => {
        const prog = getMemberGradeProgress(user, g);
        const isCur = activeGrade === g;
        return `
          <button type="button" class="btn btn-sm"
            style="background:${isCur ? '#1E293B' : colors[g]}; color:#FFF; border:2px solid #2C3E50; flex:1 1 30%; min-width:118px; flex-direction:column; gap:2px; padding:6px 8px;"
            onclick="startEnglishGradeQuiz(${g})">
            <span style="font-size:13px; font-weight:800;">📘 Tiếng Anh Lớp ${g}</span>
            <span style="font-size:10.5px; opacity:0.95;">Unit ${prog.unit}/12 • Chuỗi &gt;8đ: ${prog.highScoreStreak}/3</span>
          </button>
        `;
      })
      .join('');
  }

  function openEnglishCenterLobby() {
    renderEnglishGradeBar();
    const body = document.getElementById('eng-quiz-body');
    if (!body) return;
    const user = getCurrentUser();
    const rowsHtml = ([4, 5, 6, 7, 8, 9] as const)
      .map((g) => {
        const prog = getMemberGradeProgress(user, g);
        const title = getGlobalSuccessUnitTitle(g, prog.unit);
        return `
          <div style="background:#F8FAFC; border:1.5px solid #CBD5E1; border-radius:8px; padding:6px 8px; text-align:left;">
            <div style="font-weight:800; color:#0F766E; font-size:12px;">Lớp ${g}: ${escapeHtml(title)}</div>
            <div style="font-size:11px; color:#475569;">Tiến độ lên Unit: <b>${prog.highScoreStreak}/3 lần</b> đạt 9–10/10</div>
          </div>
        `;
      })
      .join('');
    body.innerHTML = `
      <div style="background:#FFF; border:2.5px dashed #16A085; border-radius:12px; padding:18px 16px; text-align:center;">
        <div style="font-size:36px; margin-bottom:6px;">📚✨</div>
        <div style="font-weight:700; font-size:15px; color:#117864; margin-bottom:6px;">
          Trung Tâm Tiếng Anh Global Success Lớp 4–9 (${globalEnglishBank.length} câu hỏi chuẩn Bộ GD&amp;ĐT)
        </div>
        <div style="font-size:12.5px; color:#555; max-width:500px; margin:0 auto 12px;">
          Mỗi lượt gồm <b>10 câu (5 Từ vựng + 5 Ngữ pháp)</b> của Unit hiện tại. Đạt <b>trên 8 điểm (9–10/10) 3 lần liên tiếp</b> để mở khóa Unit tiếp theo!
        </div>
        <div class="grid-2" style="gap:8px;">${rowsHtml}</div>
      </div>
    `;
  }

  function shuffleArrayCopy<T>(arr: T[]): T[] {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function startEnglishGradeQuiz(gradeOrTopic: 4 | 5 | 6 | 7 | 8 | 9 | string = 6) {
    AudioEngine.playClick();
    ensureStateArrays();
    const numericGrade = Number(gradeOrTopic);
    const grade = ([4, 5, 6, 7, 8, 9].includes(numericGrade) ? numericGrade : 6) as 4 | 5 | 6 | 7 | 8 | 9;
    const user = getCurrentUser();
    const prog = getMemberGradeProgress(user, grade);
    const unit = prog.unit;
    const unitTitle = getGlobalSuccessUnitTitle(grade, unit);

    const unitPool = globalEnglishBank.filter(
      (item) => (item.grade ?? 6) === grade && (item.unit ?? 1) === unit
    );
    const gradeFallback = globalEnglishBank.filter((item) => (item.grade ?? 6) === grade);
    const basePool = unitPool.length >= 10 ? unitPool : gradeFallback.length >= 10 ? gradeFallback : globalEnglishBank;

    const vocabPicked = shuffleArrayCopy(basePool.filter((q) => q.cat === 'vocab')).slice(0, 5);
    const grammarPicked = shuffleArrayCopy(basePool.filter((q) => q.cat === 'grammar')).slice(0, 5);
    const selectedIds = new Set([...vocabPicked, ...grammarPicked].map((x) => x.id));
    const combined = [...vocabPicked, ...grammarPicked];

    if (combined.length < 10) {
      const extraPool = shuffleArrayCopy(basePool.filter((q) => !selectedIds.has(q.id)));
      while (combined.length < 10 && extraPool.length > 0) {
        const nextQ = extraPool.shift()!;
        selectedIds.add(nextQ.id);
        combined.push(nextQ);
      }
    }

    engQuizSession = {
      questions: shuffleArrayCopy(combined).slice(0, 10),
      currentIndex: 0,
      score: 0,
      answered: false,
      grade,
      unit,
      unitTitle
    };
    renderEnglishGradeBar(grade);
    renderEnglishQuizQuestion();
  }

  function renderEnglishQuizQuestion() {
    const body = document.getElementById('eng-quiz-body');
    if (!body) return;

    if (engQuizSession.currentIndex >= engQuizSession.questions.length) {
      const total = engQuizSession.questions.length;
      const correct = engQuizSession.score;
      const user = getCurrentUser();
      ensureMemberProps(user);
      const petBonus = getMemberPetBonuses(user);
      const perCorrectCfg = getActivityConfig('english_quiz_per_correct');
      const highBonusCfg = getActivityConfig('english_quiz_high_bonus');
      let starsEarned = perCorrectCfg.enabled ? correct * perCorrectCfg.reward : 0;
      if (correct > 0 && starsEarned > 0) starsEarned += petBonus.starBonus;
      const gotHighBonus = correct >= 8 && highBonusCfg.enabled && highBonusCfg.reward > 0;
      if (gotHighBonus) starsEarned += highBonusCfg.reward;

      if (isParent(user)) {
        starsEarned = addParentPointsWithAllowanceCap(user, starsEarned);
      } else {
        user.points += starsEarned;
      }

      const prog = getMemberGradeProgress(user, engQuizSession.grade);
      let promotedToUnit: number | null = null;
      let masteredAllUnits = false;
      if (correct > 8) {
        prog.highScoreStreak = (prog.highScoreStreak || 0) + 1;
        if (prog.highScoreStreak >= 3) {
          if (prog.unit < 12) {
            prog.unit += 1;
            prog.highScoreStreak = 0;
            promotedToUnit = prog.unit;
          } else {
            prog.highScoreStreak = 3;
            masteredAllUnits = true;
          }
        }
      } else {
        prog.highScoreStreak = 0;
      }
      user.englishProgress![engQuizSession.grade] = { ...prog };
      user.memberUpdatedAt = Date.now();

      user.englishQuizHistory!.push({
        date: new Date().toDateString(),
        score: correct,
        total,
        stars: starsEarned,
        ts: Date.now(),
        grade: engQuizSession.grade,
        unit: engQuizSession.unit
      });
      logActivity({
        memberId: user.id,
        memberName: user.name,
        action: 'quiz_done',
        detail: `Lớp ${engQuizSession.grade} - Unit ${engQuizSession.unit}: ${correct}/${total} câu (+${starsEarned}⭐${promotedToUnit ? `, LÊN UNIT ${promotedToUnit}!` : ''})`
      });
      AudioEngine.playSuccess();
      if (correct >= 8 || promotedToUnit) triggerConfetti();
      const quizSample = engQuizSession.questions.map((q) => q.q).join(' ');
      evaluateAndUnlockMemberBadges(user, correct > 0 ? quizSample : undefined);
      renderEnglishGradeBar(engQuizSession.grade);
      updateHUD();
      saveGame();

      const nextUnitBanner = promotedToUnit
        ? `<div style="background:#DCFCE7; border:2px solid #16A34A; border-radius:10px; padding:10px; margin:10px 0; color:#14532D; font-weight:800;">
             🎉 XUẤT SẮC! Bạn đạt &gt;8 điểm 3 lần liên tiếp và đã mở khóa <b>Lớp ${engQuizSession.grade} • ${escapeHtml(getGlobalSuccessUnitTitle(engQuizSession.grade, promotedToUnit))}</b>!
           </div>`
        : masteredAllUnits
        ? `<div style="background:#FEF3C7; border:2px solid #F59E0B; border-radius:10px; padding:10px; margin:10px 0; color:#92400E; font-weight:800;">
             👑 TUYỆT VỜI! Bạn đã chinh phục trọn vẹn cả 12 Unit Tiếng Anh Lớp ${engQuizSession.grade}!
           </div>`
        : correct > 8
        ? `<div style="background:#E0F2FE; border:1.5px solid #0284C7; border-radius:10px; padding:8px; margin:8px 0; font-size:12.5px; color:#075985;">
             🔥 Chuỗi đạt &gt;8 điểm (9–10/10): <b>${prog.highScoreStreak}/3 lần</b> — cố gắng ${Math.max(0, 3 - prog.highScoreStreak)} lần nữa để lên Unit ${Math.min(12, prog.unit + 1)}!
           </div>`
        : `<div style="background:#FFF1F2; border:1.5px solid #FB7185; border-radius:10px; padding:8px; margin:8px 0; font-size:12px; color:#9F1239;">
             💡 Cần đạt <b>&gt;8 điểm (9–10/10)</b> đủ <b>3 lần liên tiếp</b> để lên Unit tiếp theo (Chuỗi hiện tại đã đặt lại: 0/3).
           </div>`;

      body.innerHTML = `
        <div style="text-align:center; background:#FEF9E7; border:2.5px solid #F39C12; border-radius:12px; padding:16px;">
          <div style="font-size:40px;">${promotedToUnit ? '🎓🎆' : '🏆'}</div>
          <h3 style="margin:6px 0; color:#2C3E50;">Hoàn Thành Lớp ${engQuizSession.grade} • ${escapeHtml(engQuizSession.unitTitle)}</h3>
          <p style="font-size:15px; margin:6px 0;">Kết quả của <b>${escapeHtml(user.name)}</b>: <b style="color:#27AE60; font-size:18px;">${correct} / ${total} câu đúng</b></p>
          <p style="font-size:14px; color:#D35400; font-weight:700;">⭐ Phần thưởng: +${starsEarned}⭐ ${gotHighBonus ? `(Bao gồm +${highBonusCfg.reward}⭐ thưởng xuất sắc!)` : ''}</p>
          ${nextUnitBanner}
          <button class="btn btn-primary" style="margin-top:8px;" onclick="startEnglishGradeQuiz(${engQuizSession.grade})">
            ${promotedToUnit ? `🚀 Bắt Đầu Unit ${promotedToUnit} Ngay` : '🔄 Làm Lượt Mới (5 Từ vựng + 5 Ngữ pháp)'}
          </button>
        </div>
      `;
      return;
    }

    const qObj = engQuizSession.questions[engQuizSession.currentIndex];
    const qNum = engQuizSession.currentIndex + 1;
    const letters = ['A', 'B', 'C', 'D'];
    const prog = getMemberGradeProgress(getCurrentUser(), engQuizSession.grade);
    const catBadge = qObj.cat === 'vocab' ? '🔤 Từ vựng' : '📘 Ngữ pháp';

    body.innerHTML = `
      <div style="background:#FFF; border:2.5px solid #2C3E50; border-radius:12px; padding:12px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px; flex-wrap:wrap; gap:6px;">
          <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap;">
            <span class="tag" style="background:#CCFBF1; border-color:#0D9488; color:#115E59;">Lớp ${engQuizSession.grade} • ${escapeHtml(engQuizSession.unitTitle)}</span>
            <span class="tag" style="background:#FEF3C7; border-color:#D97706; color:#92400E;">Chuỗi &gt;8đ: ${prog.highScoreStreak}/3</span>
            <span class="tag" style="background:#D6EAF8;">Câu ${qNum}/${engQuizSession.questions.length} · ${catBadge}</span>
          </div>
          <div style="display:flex; gap:6px; align-items:center;">
            <button type="button" class="btn btn-sm btn-accent" onclick="speakCurrentEnglishQuiz()">🔊 Nghe</button>
            <span class="points-pill">Đúng: ${engQuizSession.score}</span>
          </div>
        </div>
        <div style="font-size:15.5px; font-weight:700; color:#2C3E50; margin-bottom:12px; line-height:1.45;">
          ${qNum}. ${escapeHtml(qObj.q)}
        </div>
        <div id="eng-options-list" style="display:flex; flex-direction:column; gap:8px;">
          ${qObj.opts
            .map(
              (opt, idx) => `
              <button type="button" class="btn" id="eng-opt-${idx}"
                style="background:#F8F9F9; color:#2C3E50; justify-content:flex-start; text-align:left; padding:9px 12px; font-size:13.5px; white-space:normal;"
                onclick="selectEnglishQuizAnswer(${idx})">
                <b>${letters[idx]}.</b>&nbsp;${escapeHtml(opt)}
              </button>`
            )
            .join('')}
        </div>
        <div id="eng-feedback-box" style="display:none; margin-top:12px; padding:10px; border-radius:8px; font-size:13px;"></div>
      </div>
    `;

    // Automatically speak the current question aloud!
    speakEnglish(qObj.q, 0.88);
  }

  /* ==================== 15. INVENTION LAB UI HANDLERS ==================== */
  let currentLabMode: 'prompt' | 'fusion' = 'prompt';

  function getAvailableFusionIngredients(user: Member) {
    ensureMemberProps(user);
    const items: any[] = [];

    user.inventory.forEach((id, invIndex) => {
      const catItem: any = SHOP_CATALOG.find((i) => i.id === id) || FASHION_CATALOG.find((f) => f.id === id);
      if (!catItem) return;
      if (catItem.icon && user.outfit === catItem.icon) return;
      if (
        catItem.sub === 'set' &&
        user.shirtColor === catItem.shirtColor &&
        user.shirtPattern === catItem.shirtPattern &&
        user.pantsColor === catItem.pantsColor &&
        user.pantsStyle === catItem.pantsStyle
      ) return;
      items.push({
        uid: `inv:${invIndex}:${id}`,
        source: 'inventory',
        invIndex,
        itemId: id,
        rawName: catItem.name,
        label: `${catItem.icon || '📦'} ${catItem.name}`
      });
    });

    (user.customLabItems || []).forEach((labItem, labIndex) => {
      if (!labItem || !labItem.id) return;
      items.push({
        uid: `lab:${labIndex}:${labItem.id}`,
        source: 'customLabItems',
        labIndex,
        itemId: labItem.id,
        rawName: labItem.name.replace(/^🧪\s*/, ''),
        label: labItem.name
      });
    });
    return items;
  }

  function refreshLabFusionIngredientsUI() {
    const user = getCurrentUser();
    const available = getAvailableFusionIngredients(user);
    const selA = document.getElementById('lab-item-a') as HTMLSelectElement | null;
    const selB = document.getElementById('lab-item-b') as HTMLSelectElement | null;
    const emptyMsg = document.getElementById('lab-fusion-empty-msg');
    const selectorsWrap = document.getElementById('lab-fusion-selectors');
    const fusionSubmitBtn = document.getElementById('lab-fusion-submit-btn') as HTMLButtonElement | null;
    if (!selA || !selB) return;

    if (available.length < 2) {
      if (emptyMsg) emptyMsg.style.display = 'block';
      if (selectorsWrap) selectorsWrap.style.display = 'none';
      if (fusionSubmitBtn) {
        fusionSubmitBtn.disabled = true;
        fusionSubmitBtn.style.opacity = '0.5';
      }
      selA.innerHTML = '';
      selB.innerHTML = '';
      return;
    }

    if (emptyMsg) emptyMsg.style.display = 'none';
    if (selectorsWrap) selectorsWrap.style.display = 'grid';
    if (fusionSubmitBtn) {
      fusionSubmitBtn.disabled = false;
      fusionSubmitBtn.style.opacity = '1';
    }
    const optsHtml = available.map((it) => `<option value="${it.uid}">${escapeHtml(it.label)}</option>`).join('');
    selA.innerHTML = optsHtml;
    selB.innerHTML = optsHtml;
    selA.selectedIndex = 0;
    selB.selectedIndex = 1;
  }

  function renderLabRecentList(highlightedItem: any = null) {
    const user = getCurrentUser();
    ensureMemberProps(user);
    const area = document.getElementById('lab-result-area');
    if (!area) return;

    let html = '';
    if (highlightedItem) {
      const hTier = highlightedItem.labSpec?.sizeTier ? LAB_SIZE_TIERS[highlightedItem.labSpec.sizeTier as LabSizeTier] : null;
      html += `
        <div style="background:linear-gradient(135deg,#042F2E 0%,#064E3B 50%,#0C4A6E 100%); border:3px solid #34D399; box-shadow:0 0 24px rgba(52,211,153,0.45); border-radius:16px; padding:16px; margin-bottom:14px; display:flex; gap:16px; align-items:center; flex-wrap:wrap;">
          <div style="background:radial-gradient(circle at 30% 30%, #FFFFFF 0%, #E0F2FE 65%, #BAE6FD 100%); border-radius:16px; padding:10px; border:3px solid #FACC15; flex-shrink:0; display:flex; align-items:center; justify-content:center; width:126px; height:126px;">
            ${renderItemIllustrationSVG(highlightedItem.id, 102, findAnyCatalogItem)}
          </div>
          <div style="flex:1; min-width:200px;">
            <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
              <span class="tag" style="background:linear-gradient(90deg,#10B981,#059669); color:#FFF; border-color:#FACC15; font-size:11.5px; padding:3px 9px;">✨ VẬT PHẨM MỚI RA LÒ!</span>
              <span class="tag" style="background:#0F172A; color:#FACC15; border-color:#FACC15; font-size:11px;">⭐ ${escapeHtml(highlightedItem.labSpec?.rarity || 'ĐỘC BẢN')}</span>
              ${hTier ? `<span class="tag" style="background:#0284C7; color:#FFF; border-color:#7DD3FC; font-size:11px;">📏 Cỡ: ${hTier.label}</span>` : ''}
            </div>
            <div style="font-size:18px; font-weight:700; color:#FFF; margin-top:6px;">${escapeHtml(highlightedItem.name)}</div>
            <div style="font-size:12.5px; color:#6EE7B7; font-weight:600; margin-top:3px;">🔬 ${escapeHtml(highlightedItem.desc)}</div>
          </div>
        </div>
      `;
    }

    const list = user.customLabItems || [];
    if (list.length > 0) {
      html += `<div style="font-size:13px; font-weight:700; color:#7DD3FC; margin-bottom:8px;">📚 Bộ sưu tập sáng chế của ${escapeHtml(user.name)} (${list.length} vật phẩm):</div>`;
      html += `<div class="grid-2">`;
      list.slice(0, 6).forEach((item) => {
        const tier = item.labSpec?.sizeTier ? LAB_SIZE_TIERS[item.labSpec.sizeTier] : null;
        html += `
          <div style="background:linear-gradient(145deg,#0F172A,#1E293B); border:2px solid #38BDF8; border-radius:12px; padding:10px; display:flex; gap:12px; align-items:center;">
            <div style="background:radial-gradient(circle, #FFFFFF 0%, #E0F2FE 100%); border-radius:11px; padding:5px; border:2px solid #7DD3FC; flex-shrink:0; width:68px; height:68px; display:flex; align-items:center; justify-content:center;">
              ${renderItemIllustrationSVG(item.id, 56, findAnyCatalogItem)}
            </div>
            <div style="min-width:0; flex:1;">
              <div style="font-weight:700; font-size:13.5px; color:#F8FAFC; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(item.name)}</div>
              <div style="font-size:11.5px; color:#38BDF8; font-style:italic; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; margin-top:2px;">"${escapeHtml(item.prompt)}"</div>
              ${tier ? `<div style="font-size:10.5px; color:#7DD3FC; margin-top:2px;">📏 Kích thước: ${tier.label}</div>` : ''}
            </div>
          </div>
        `;
      });
      html += `</div>`;
    }
    area.innerHTML = html;
  }

  function openInventionLabModal() {
    ensureMemberProps(getCurrentUser());
    refreshLabFusionIngredientsUI();
    renderLabRecentList();
  }

  /* ==================== 16. FASHION, SALON, CUSTOMIZER, TV, SMARTPHONE, DINING PUZZLE ==================== */
  let tryOnFashionState: { setItem: any; shirtItem: any; pantsItem: any; accItem: any } = {
    setItem: null,
    shirtItem: null,
    pantsItem: null,
    accItem: null
  };
  let currentFashionTab = 'set';
  let salonDraft = { hairStyle: 'short', hairColor: '#2C3E50' };
  let draftChar: {
    hairStyle: string;
    hairColor: string;
    skinTone: string;
    eyeStyle: FaceEyeStyle;
    eyeColor: string;
    mouthStyle: FaceMouthStyle;
    cheekStyle: FaceCheekStyle;
    faceAccessory: FaceAccessoryId;
    shirtColor: string;
    shirtPattern: string;
    pantsColor: string;
    pantsStyle: string;
    outfit: string;
  } = {
    hairStyle: 'short',
    hairColor: '#2C3E50',
    skinTone: '#FFE3C6',
    eyeStyle: 'classic',
    eyeColor: '#1E293B',
    mouthStyle: 'smile',
    cheekStyle: 'blush',
    faceAccessory: 'none',
    shirtColor: '#2980B9',
    shirtPattern: 'collar',
    pantsColor: '#34495E',
    pantsStyle: 'pants',
    outfit: ''
  };
  let tvTimerInterval: number | null = null;
  let currentTvVideoId = 'XqZsoesa55w';
  let activeFoodPuzzle: any = null;

  function drawFashionTryOnPreview() {
    const pCanvas = document.getElementById('fashion-tryon-canvas') as HTMLCanvasElement | null;
    if (!pCanvas) return;
    const pCtx = pCanvas.getContext('2d');
    if (!pCtx) return;
    pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
    pCtx.fillStyle = '#FFF5F7';
    pCtx.fillRect(0, 0, pCanvas.width, pCanvas.height);
    pCtx.fillStyle = '#FADBD8';
    pCtx.beginPath();
    pCtx.ellipse(52, 105, 35, 9, 0, 0, Math.PI * 2);
    pCtx.fill();

    const user = getCurrentUser();
    const setIt = tryOnFashionState.setItem;
    const shirtIt = tryOnFashionState.shirtItem;
    const pantsIt = tryOnFashionState.pantsItem;
    const accIt = tryOnFashionState.accItem;
    drawDetailedChibiOnContext(
      pCtx,
      {
        ...user,
        x: 52, y: 86, dir: 'down',
        shirtColor: shirtIt ? shirtIt.shirtColor : setIt ? setIt.shirtColor : user.shirtColor,
        shirtPattern: shirtIt ? shirtIt.shirtPattern : setIt ? setIt.shirtPattern : user.shirtPattern,
        pantsColor: pantsIt ? pantsIt.pantsColor : setIt ? setIt.pantsColor : user.pantsColor,
        pantsStyle: pantsIt ? pantsIt.pantsStyle : setIt ? setIt.pantsStyle : user.pantsStyle,
        outfit: accIt ? accIt.icon : user.outfit,
        speech: null
      },
      true,
      1.22
    );

    const statusEl = document.getElementById('fashion-tryon-status');
    const ctrlEl = document.getElementById('fashion-tryon-controls');
    const labels: string[] = [];
    if (setIt) labels.push(setIt.name);
    if (shirtIt) labels.push(shirtIt.name);
    if (pantsIt) labels.push(pantsIt.name);
    if (accIt) labels.push(accIt.name);
    if (statusEl && ctrlEl) {
      if (labels.length > 0) {
        statusEl.innerText = '✨ Đang mặc thử!';
        ctrlEl.innerHTML = `<span class="tag" style="background:#FFF; border-color:#E91E63; color:#C2185B;">Đang thử: ${escapeHtml(labels.join(' + '))}</span>
          <button type="button" class="btn btn-sm" style="background:#7F8C8D; padding:3px 7px; font-size:11px;" onclick="resetFashionTryOn(true)">↩️ Mặc lại đồ gốc</button>`;
      } else {
        statusEl.innerText = '🪞 Gương Soi Thời Trang';
        ctrlEl.innerHTML = `<span class="tag" style="background:#FFF;">Đang mặc trang phục hiện tại</span>`;
      }
    }
  }

  function renderFashionStore(subTab?: string) {
    currentFashionTab = subTab || currentFashionTab;
    ['set', 'shirt', 'pants', 'hat', 'acc'].forEach((t) => {
      const btn = document.getElementById(`fashion-tab-${t}`);
      if (btn) {
        btn.style.outline = t === currentFashionTab ? '3px solid #2C3E50' : 'none';
        btn.style.transform = t === currentFashionTab ? 'scale(1.04)' : 'none';
        btn.style.opacity = t === currentFashionTab ? '1' : '0.82';
      }
    });
    const grid = document.getElementById('fashion-items-grid');
    if (!grid) return;
    const user = getCurrentUser();
    grid.innerHTML = FASHION_CATALOG.filter((i) => i.sub === currentFashionTab)
      .map((item: any) => {
        const owned = user.inventory.includes(item.id);
        const isTrying =
          (tryOnFashionState.setItem && tryOnFashionState.setItem.id === item.id) ||
          (tryOnFashionState.shirtItem && tryOnFashionState.shirtItem.id === item.id) ||
          (tryOnFashionState.pantsItem && tryOnFashionState.pantsItem.id === item.id) ||
          (tryOnFashionState.accItem && tryOnFashionState.accItem.id === item.id);
        return `
          <div class="card-item" style="${isTrying ? 'border-color:#E91E63; background:#FFF8FA;' : ''}">
            <div style="display:flex; gap:10px; align-items:flex-start;">
              ${renderFashionItemPreviewMini(item)}
              <div style="flex:1; min-width:0;">
                <div style="font-weight:700; font-size:13.5px; color:#2C3E50;">${item.icon} ${item.name}</div>
                <div style="font-size:11.5px; color:#555; margin-top:3px; line-height:1.35;">${item.desc}</div>
              </div>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; margin-top:6px; gap:6px; flex-wrap:wrap;">
              <span class="points-pill">⭐ ${item.price}</span>
              <div style="display:flex; gap:5px; align-items:center;">
                <button type="button" class="btn btn-sm ${isTrying ? 'btn-purple' : 'btn-accent'}" onclick="tryOnFashionItem('${item.id}')">${isTrying ? '✨ Đang thử' : '👀 Try on'}</button>
                ${owned ? `<span class="tag" style="background:#D4EDDA;">🚪 Đã có</span>` : `<button type="button" class="btn btn-sm btn-primary" onclick="buyFashionItem('${item.id}')">Đổi điểm</button>`}
              </div>
            </div>
          </div>
        `;
      })
      .join('');
    drawFashionTryOnPreview();
  }

  function getSalonCost(): number {
    const user = getCurrentUser();
    let cost = 0;
    if (salonDraft.hairStyle !== (user.hairStyle || 'short')) cost += 15;
    if ((salonDraft.hairColor || '#2C3E50').toLowerCase() !== (user.hairColor || '#2C3E50').toLowerCase()) cost += 10;
    return cost;
  }

  function updateSalonUI() {
    const hairGrid = document.getElementById('salon-hair-grid');
    const colGrid = document.getElementById('salon-haircolor-grid');
    if (hairGrid) {
      hairGrid.innerHTML = HAIR_STYLES_VISUAL.map(
        (h) => `<div class="visual-option-card ${salonDraft.hairStyle === h.id ? 'selected' : ''}" onclick="selectSalonHair('${h.id}')">${renderHairIconSVG(h.id, salonDraft.hairColor)}<span>${h.label}</span></div>`
      ).join('');
    }
    if (colGrid) {
      colGrid.innerHTML = HAIR_COLORS.map(
        (c) => `<div class="color-swatch ${(salonDraft.hairColor || '#2C3E50').toLowerCase() === String(c || '').toLowerCase() ? 'selected' : ''}" style="background:${c};" onclick="selectSalonColor('${c}')"></div>`
      ).join('');
    }
    const costPill = document.getElementById('salon-cost-pill');
    if (costPill) costPill.innerText = `${getSalonCost()}⭐`;

    const pCanvas = document.getElementById('salon-preview-canvas') as HTMLCanvasElement | null;
    if (pCanvas) {
      const pCtx = pCanvas.getContext('2d');
      if (pCtx) {
        pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
        pCtx.fillStyle = '#F5EEF8';
        pCtx.fillRect(0, 0, pCanvas.width, pCanvas.height);
        drawDetailedChibiOnContext(pCtx, { ...getCurrentUser(), x: 50, y: 82, dir: 'down', hairStyle: salonDraft.hairStyle, hairColor: salonDraft.hairColor, speech: null }, true, 1.18);
      }
    }
  }

  function renderSalonModal() {
    const user = getCurrentUser();
    salonDraft = { hairStyle: user.hairStyle || 'short', hairColor: user.hairColor || '#2C3E50' };
    updateSalonUI();
  }

  function getResolvedMemberFace(m: Partial<Member>): {
    skinTone: string;
    eyeStyle: FaceEyeStyle;
    eyeColor: string;
    mouthStyle: FaceMouthStyle;
    cheekStyle: FaceCheekStyle;
    faceAccessory: FaceAccessoryId;
  } {
    const isDad = m.role === 'Bố' || m.id === 'dad';
    const isMomOrGirl = m.role === 'Mẹ' || m.id === 'mom' || m.role === 'Con gái';
    return {
      skinTone: m.skinTone || (isDad ? '#FAD3AC' : '#FFE3C6'),
      eyeStyle: m.eyeStyle || (isMomOrGirl ? 'lashes' : 'classic'),
      eyeColor: m.eyeColor || '#1E293B',
      mouthStyle: m.mouthStyle || 'smile',
      cheekStyle: m.cheekStyle || 'blush',
      faceAccessory: m.faceAccessory !== undefined ? m.faceAccessory : isDad ? 'mustache' : 'none'
    };
  }

  function renderVisualCharacterPickers() {
    const user = getCurrentUser();
    const faceCtrl = document.getElementById('visual-face-controls');
    if (faceCtrl) {
      const renderPills = (field: string, opts: readonly { id: string; label: string; icon: string }[], curVal: string) =>
        opts
          .map(
            (o) => `<button type="button" class="visual-option-card ${curVal === o.id ? 'selected' : ''}" style="flex-direction:row; gap:5px; padding:5px 9px; min-height:auto; font-size:11.5px;" onclick="selectDraftFace('${field}', '${o.id}')"><span>${o.icon}</span><span>${o.label}</span></button>`
          )
          .join('');
      const skinSwatches = FACE_SKIN_TONES.map(
        (s) => `<button type="button" title="${s.label}" class="color-swatch ${(draftChar.skinTone || '').toLowerCase() === s.id.toLowerCase() ? 'selected' : ''}" style="background:${s.id}; width:26px; height:26px;" onclick="selectDraftFace('skinTone', '${s.id}')"></button>`
      ).join('');
      const eyeColorSwatches = FACE_EYE_COLORS.map(
        (ec) => `<button type="button" title="${ec.label}" class="color-swatch ${(draftChar.eyeColor || '').toLowerCase() === ec.id.toLowerCase() ? 'selected' : ''}" style="background:${ec.id}; width:26px; height:26px;" onclick="selectDraftFace('eyeColor', '${ec.id}')"></button>`
      ).join('');

      faceCtrl.innerHTML = `
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <span style="font-size:12px; font-weight:700; min-width:86px; color:#2C3E50;">🎨 Màu da:</span>
          <div style="display:flex; gap:7px; flex-wrap:wrap; align-items:center;">${skinSwatches}</div>
        </div>
        <div>
          <div style="font-size:12px; font-weight:700; color:#2C3E50; margin-bottom:4px;">👀 Kiểu mắt:</div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">${renderPills('eyeStyle', FACE_EYE_STYLES, draftChar.eyeStyle)}</div>
        </div>
        <div style="display:flex; align-items:center; gap:8px; flex-wrap:wrap;">
          <span style="font-size:12px; font-weight:700; min-width:86px; color:#2C3E50;">🌈 Màu mắt:</span>
          <div style="display:flex; gap:7px; flex-wrap:wrap; align-items:center;">${eyeColorSwatches}</div>
        </div>
        <div>
          <div style="font-size:12px; font-weight:700; color:#2C3E50; margin-bottom:4px;">😄 Biểu cảm miệng:</div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">${renderPills('mouthStyle', FACE_MOUTH_STYLES, draftChar.mouthStyle)}</div>
        </div>
        <div>
          <div style="font-size:12px; font-weight:700; color:#2C3E50; margin-bottom:4px;">🌸 Gò má:</div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">${renderPills('cheekStyle', FACE_CHEEK_STYLES, draftChar.cheekStyle)}</div>
        </div>
        <div>
          <div style="font-size:12px; font-weight:700; color:#2C3E50; margin-bottom:4px;">🥸 Kính / Râu:</div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">${renderPills('faceAccessory', FACE_ACCESSORY_OPTIONS, draftChar.faceAccessory)}</div>
        </div>
      `;
    }
    const setGrid = document.getElementById('visual-fashion-set-grid');
    if (setGrid) {
      const ownedSets = user.inventory.map((id) => FASHION_CATALOG.find((f) => f.id === id && f.sub === 'set')).filter(Boolean);
      setGrid.innerHTML =
        ownedSets.length === 0
          ? `<div style="grid-column:1/-1; font-size:12px; color:#666; padding:6px; background:#F8F9F9; border-radius:8px;">Chưa mua Set trang phục nào. Hãy ghé <b>👗 Cửa Hàng Thời Trang</b> trên phố!</div>`
          : ownedSets
              .map((st: any) => {
                const isApplied =
                  draftChar.shirtColor === st.shirtColor &&
                  draftChar.shirtPattern === st.shirtPattern &&
                  draftChar.pantsColor === st.pantsColor &&
                  draftChar.pantsStyle === st.pantsStyle;
                return `<div class="visual-option-card ${isApplied ? 'selected' : ''}" onclick="applyFashionSet('${st.id}')"><span style="font-size:24px;">${st.icon}</span><span>${st.name}</span></div>`;
              })
              .join('');
    }
    const shirtGrid = document.getElementById('visual-shirt-grid');
    if (shirtGrid) {
      const ownedShirts = user.inventory
        .map((id) => FASHION_CATALOG.find((f: any) => f.id === id && f.sub === 'shirt'))
        .filter(Boolean)
        .map((f: any) => ({ id: f.id, label: `👗 ${f.name.split(' ').slice(0, 3).join(' ')}`, color: f.shirtColor, pattern: f.shirtPattern }));
      const allShirts = [...SHIRT_VISUAL_OPTIONS, ...ownedShirts];
      shirtGrid.innerHTML = allShirts.map(
        (s) => `<div class="visual-option-card ${(draftChar.shirtColor || '#2980B9').toLowerCase() === String(s.color || '').toLowerCase() && draftChar.shirtPattern === s.pattern ? 'selected' : ''}" onclick="selectDraftShirt('${s.color}', '${s.pattern}')">${renderShirtIconSVG(s)}<span>${escapeHtml(s.label)}</span></div>`
      ).join('');
    }
    const pantsGrid = document.getElementById('visual-pants-grid');
    if (pantsGrid) {
      const ownedPants = user.inventory
        .map((id) => FASHION_CATALOG.find((f: any) => f.id === id && f.sub === 'pants'))
        .filter(Boolean)
        .map((f: any) => ({ id: f.id, label: `👗 ${f.name.split(' ').slice(0, 3).join(' ')}`, color: f.pantsColor, style: f.pantsStyle }));
      const allPants = [...PANTS_VISUAL_OPTIONS, ...ownedPants];
      pantsGrid.innerHTML = allPants.map(
        (p) => `<div class="visual-option-card ${(draftChar.pantsColor || '#34495E').toLowerCase() === String(p.color || '').toLowerCase() && draftChar.pantsStyle === p.style ? 'selected' : ''}" onclick="selectDraftPants('${p.color}', '${p.style}')">${renderPantsIconSVG(p)}<span>${escapeHtml(p.label)}</span></div>`
      ).join('');
    }
    const outfitGrid = document.getElementById('visual-outfit-grid');
    if (outfitGrid) {
      const hatAcc = user.inventory
        .map((id) => FASHION_CATALOG.find((i) => i.id === id && (i.sub === 'hat' || i.sub === 'acc')))
        .filter(Boolean);
      outfitGrid.innerHTML =
        `<div class="visual-option-card ${draftChar.outfit === '' ? 'selected' : ''}" style="padding:5px 10px;" onclick="selectDraftOutfit('')"><span style="font-size:18px;">🚫</span><span>Không đeo</span></div>` +
        hatAcc
          .map(
            (item: any) => `<div class="visual-option-card ${draftChar.outfit === item.icon ? 'selected' : ''}" style="padding:5px 10px;" onclick="selectDraftOutfit('${item.icon}')"><span style="font-size:18px;">${item.icon}</span><span>${item.name.split(' ').slice(0, 2).join(' ')}</span></div>`
          )
          .join('');
    }
    drawCharPreview();
  }

  function drawCharPreview() {
    const pCanvas = document.getElementById('char-preview-canvas') as HTMLCanvasElement | null;
    if (!pCanvas) return;
    const pCtx = pCanvas.getContext('2d');
    if (!pCtx) return;
    pCtx.clearRect(0, 0, pCanvas.width, pCanvas.height);
    pCtx.fillStyle = '#D6EAF8';
    pCtx.fillRect(0, 0, pCanvas.width, pCanvas.height);
    pCtx.fillStyle = '#AED6F1';
    pCtx.beginPath();
    pCtx.ellipse(55, 108, 36, 10, 0, 0, Math.PI * 2);
    pCtx.fill();
    const nameInput = document.getElementById('custom-char-name') as HTMLInputElement | null;
    const curU = getCurrentUser();
    drawDetailedChibiOnContext(
      pCtx,
      {
        id: curU.id,
        role: curU.role,
        x: 55, y: 88, dir: 'down',
        name: nameInput?.value.trim() || curU.name,
        ...draftChar,
        speech: null
      },
      true,
      1.25
    );
  }

  function renderCustomModal(resetDraft = false) {
    const user = getCurrentUser();
    const myRoom = getMemberPrivateRoom(user);
    const inOwnPrivateRoom = myRoom && user.scene === 'private_room' && (user.privateRoomId || activePrivateRoomId) === myRoom.id;
    const canUseWardrobe =
      isMemberAtOwnWardrobe(user) ||
      Boolean(myRoom && wardrobeOpenedRoomId === myRoom.id && (inOwnPrivateRoom || (user.scene === 'house' && getRoomAtPosition(user.x, user.y)?.id === myRoom.id)));

    const lockedBanner = document.getElementById('wardrobe-locked-banner');
    const controlsWrap = document.getElementById('wardrobe-controls-wrapper');
    if (lockedBanner) lockedBanner.style.display = canUseWardrobe ? 'none' : 'block';
    if (controlsWrap) controlsWrap.style.display = canUseWardrobe ? 'block' : 'none';

    if (resetDraft) {
      const nameEl = document.getElementById('custom-char-name') as HTMLInputElement | null;
      if (nameEl) nameEl.value = user.name;
      const face = getResolvedMemberFace(user);
      draftChar = {
        hairStyle: user.hairStyle || 'short',
        hairColor: user.hairColor || '#2C3E50',
        skinTone: face.skinTone,
        eyeStyle: face.eyeStyle,
        eyeColor: face.eyeColor,
        mouthStyle: face.mouthStyle,
        cheekStyle: face.cheekStyle,
        faceAccessory: face.faceAccessory,
        shirtColor: user.shirtColor || '#2980B9',
        shirtPattern: user.shirtPattern || 'collar',
        pantsColor: user.pantsColor || '#34495E',
        pantsStyle: user.pantsStyle || 'pants',
        outfit: user.outfit || ''
      };
    }
    renderVisualCharacterPickers();

    const privCheck = document.getElementById('room-privacy-toggle') as HTMLInputElement | null;
    const wallSel = document.getElementById('room-wall-color') as HTMLSelectElement | null;
    if (privCheck) privCheck.checked = myRoom ? myRoom.isUnlocked : !!user.roomUnlocked;
    if (wallSel) wallSel.value = user.roomWall || (myRoom && myRoom.wall) || '#FADBD8';

    const decorInv = document.getElementById('room-decor-inventory');
    if (decorInv) {
      ensureMemberProps(user);
      const bagCounts = new Map<string, { item: any; count: number }>();
      user.inventory.forEach((id) => {
        const cat = SHOP_CATALOG.find((i) => i.id === id && i.category === 'decor');
        if (!cat) return;
        const prev = bagCounts.get(id);
        if (prev) prev.count += 1;
        else bagCounts.set(id, { item: cat, count: 1 });
      });
      (user.customLabItems || []).forEach((lab) => {
        if (!lab) return;
        bagCounts.set(lab.id, { item: lab, count: 1 });
      });
      const bagDecors = Array.from(bagCounts.values());

      const slotEntries = Object.entries(user.roomSlots || {}).filter(([, id]) => Boolean(id));
      const legacyEntries = user.roomDecor || [];

      let html = '';
      if (bagDecors.length === 0) {
        html += '<p style="font-size:12px; color:#666; grid-column:1/-1;">Túi đồ chưa có vật phẩm trang trí. Hãy mua tại <b>🏪 Siêu thị</b> hoặc chế tạo ở <b>🧪 Phòng Thí Nghiệm</b>!</p>';
      } else {
        html += bagDecors
          .map(
            ({ item, count }) => `
              <div class="card-item" style="flex-direction:row; align-items:center; justify-content:space-between; gap:8px;">
                <div style="display:flex; align-items:center; gap:8px; min-width:0;">
                  <div style="flex-shrink:0;">${renderItemIllustrationSVG(item.id, 36, findAnyCatalogItem)}</div>
                  <div style="min-width:0;">
                    <div style="font-weight:700; font-size:12.5px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(item.name)}${count > 1 ? ` <span class="tag" style="font-size:10px;">x${count}</span>` : ''}</div>
                  </div>
                </div>
                <button class="btn btn-sm btn-accent" style="flex-shrink:0;" onclick="placeDecorInRoom('${item.id}')">Đặt tại chỗ đứng</button>
              </div>
            `
          )
          .join('');
      }

      if (slotEntries.length > 0 || legacyEntries.length > 0) {
        html += `<div style="grid-column:1/-1; margin-top:8px; padding-top:8px; border-top:2px dashed #CBD5E1; font-weight:700; font-size:12.5px; color:#0F766E;">🎒 Đồ đang đặt trong phòng (${slotEntries.length + legacyEntries.length}) — Bấm để cất lại vào túi:</div>`;
        slotEntries.forEach(([slotId, placedId]) => {
          const cat = findAnyCatalogItem(placedId);
          const slotDef = ROOM_DECOR_SLOTS.find((s) => s.id === slotId);
          html += `
            <div class="card-item" style="flex-direction:row; align-items:center; justify-content:space-between; gap:8px; background:#F0FDFA; border-color:#0D9488;">
              <div style="display:flex; align-items:center; gap:8px; min-width:0;">
                <div style="flex-shrink:0;">${renderItemIllustrationSVG(placedId, 34, findAnyCatalogItem)}</div>
                <div style="min-width:0;">
                  <div style="font-weight:700; font-size:12px;">${escapeHtml(cat?.name || placedId)}</div>
                  <div style="font-size:10.5px; color:#0F766E;">📌 ${escapeHtml(slotDef?.label || slotId)}</div>
                </div>
              </div>
              <button class="btn btn-sm btn-danger" style="flex-shrink:0;" onclick="pickupDecorFromRoomSlot('${slotId}')">🎒 Cất vào túi</button>
            </div>
          `;
        });
        legacyEntries.forEach((d, idx) => {
          const cat = findAnyCatalogItem(d.id);
          html += `
            <div class="card-item" style="flex-direction:row; align-items:center; justify-content:space-between; gap:8px; background:#FFFBEB; border-color:#D97706;">
              <div style="display:flex; align-items:center; gap:8px; min-width:0;">
                <div style="flex-shrink:0;">${renderItemIllustrationSVG(d.id, 34, findAnyCatalogItem)}</div>
                <div style="min-width:0;">
                  <div style="font-weight:700; font-size:12px;">${escapeHtml(cat?.name || d.id)}</div>
                  <div style="font-size:10.5px; color:#B45309;">📍 Đặt tự do (${Math.round(d.x)}, ${Math.round(d.y)})</div>
                </div>
              </div>
              <button class="btn btn-sm btn-danger" style="flex-shrink:0;" onclick="pickupLegacyRoomDecor(${idx})">🎒 Cất vào túi</button>
            </div>
          `;
        });
      }
      decorInv.innerHTML = html;
    }
  }

  function renderDonateModal() {
    const user = getCurrentUser();
    const availEl = document.getElementById('donate-avail');
    if (availEl) availEl.innerText = String(user.points);
    const sel = document.getElementById('donate-recipient') as HTMLSelectElement | null;
    if (sel) {
      sel.innerHTML = state.members
        .filter((m) => m.id !== user.id)
        .map((m) => `<option value="${m.id}">${escapeHtml(m.name)} (${m.role}) - Có ${m.points}⭐</option>`)
        .join('');
    }
  }

  function renderFamilySyncModal() {
    const u = getCurrentUser();
    const lbl = document.getElementById('sync-cur-member-label');
    if (lbl) lbl.textContent = `${u.name} (${u.role})`;
    const pinLbl = document.getElementById('current-pin-label');
    if (pinLbl) pinLbl.textContent = isParent(u) ? `(Đang đặt: ${state.parentPin || '1234'})` : '(Đã ẩn)';
    const fbInput = document.getElementById('firebase-url-input') as HTMLInputElement | null;
    if (fbInput) fbInput.value = deviceConfig.firebaseUrl || '';
    const btnLock = document.getElementById('btn-toggle-device-lock');
    if (btnLock) {
      if (deviceConfig.isLockedToMember) {
        btnLock.textContent = `🔓 Tắt Khóa Máy (Đang khóa cho ${u.name})`;
        btnLock.className = 'btn btn-accent';
      } else {
        btnLock.textContent = `🔒 Bật Khóa Máy Cố Định Cho ${u.name}`;
        btnLock.className = 'btn btn-danger';
      }
    }
    const statusEl = document.getElementById('firebase-status-text');
    if (statusEl) {
      statusEl.textContent = deviceConfig.firebaseUrl
        ? '🟢 Đang kết nối Firebase: Tự động đồng bộ các máy mỗi 2.5 giây'
        : '⚪ Chế độ Offline: Dữ liệu đang lưu trên máy này';
    }
  }

  function getRemainingTvSeconds(member: Member): number {
    ensureMemberProps(member);
    if (isParent(member)) return Infinity;
    return Math.max(0, 1800 + (member.tvBonusSecondsToday || 0) - (member.tvSecondsUsedToday || 0));
  }

  function updateTvStatusUI() {
    const user = getCurrentUser();
    const rem = getRemainingTvSeconds(user);
    const timeEl = document.getElementById('tv-time-remaining');
    const actionEl = document.getElementById('tv-card-action');
    if (!timeEl || !actionEl) return;
    if (isParent(user)) {
      timeEl.innerHTML = `👑 Chế độ Bố/Mẹ: <b>Không giới hạn thời gian</b>`;
      actionEl.innerHTML = '';
    } else {
      const m = Math.floor(rem / 60);
      const s = rem % 60;
      const fmt = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
      timeEl.innerHTML = `⏳ Thời gian xem YouTube còn lại hôm nay: <b style="color:${rem <= 120 ? '#E74C3C' : '#27AE60'};">${fmt}</b>`;
      const cardCount = user.inventory.filter((id) => id === 'tv_30min').length;
      actionEl.innerHTML =
        cardCount > 0
          ? `<button class="btn btn-sm btn-accent" onclick="useTvCardFromBag()">🎟️ Dùng Thẻ +30p (Có ${cardCount})</button>`
          : `<span class="tag">Hết thẻ +30p (Mua tại Siêu thị)</span>`;
    }
  }

  function openTvModal() {
    const user = getCurrentUser();
    ensureMemberProps(user);
    updateTvStatusUI();
    const rem = getRemainingTvSeconds(user);
    const iframe = document.getElementById('youtube-iframe') as HTMLIFrameElement | null;
    if (iframe) iframe.src = rem > 0 ? `https://www.youtube.com/embed/${currentTvVideoId}?autoplay=1` : '';
    if (tvTimerInterval) clearInterval(tvTimerInterval);
    tvTimerInterval = window.setInterval(() => {
      const tvModal = document.getElementById('tv-modal');
      if (!tvModal || tvModal.style.display !== 'flex') {
        if (tvTimerInterval) clearInterval(tvTimerInterval);
        return;
      }
      const cur = getCurrentUser();
      if (!isParent(cur)) {
        if (getRemainingTvSeconds(cur) > 0) {
          cur.tvSecondsUsedToday = (cur.tvSecondsUsedToday || 0) + 1;
          saveGame();
        }
        if (getRemainingTvSeconds(cur) <= 0 && iframe) {
          iframe.src = '';
          showToast('⏰ Đã hết 30 phút xem YouTube hôm nay! Hãy dùng thẻ xem YouTube nếu có.');
        }
      }
      updateTvStatusUI();
    }, 1000);
  }

  function getUnreadSummaryByChannel(me: Member) {
    const cutoff = Date.now() - MSG_RETENTION_MS;
    const channelUnreadCount: Record<string, number> = { family_group: 0, visitor_group: 0 };
    const channelSenders: Record<string, string[]> = { family_group: [], visitor_group: [] };

    if (!isVisitingWorld() && Array.isArray(state.familyMessages)) {
      (state.familyMessages as any[]).forEach((msg) => {
        if ((msg.ts || 0) < cutoff || msg.senderId === me.id) return;
        const isForMe = msg.recipientId === 'family_group' || msg.recipientId === me.id;
        if (!isForMe) return;
        const readBy = Array.isArray(msg.readBy) ? msg.readBy : [];
        if (readBy.includes(me.id)) return;
        const chKey = msg.recipientId === 'family_group' ? 'family_group' : msg.senderId;
        channelUnreadCount[chKey] = (channelUnreadCount[chKey] || 0) + 1;
        const sObj = state.members.find((x) => x.id === msg.senderId);
        const sName = sObj ? sObj.name : msg.senderName || 'Gia đình';
        if (!channelSenders[chKey]) channelSenders[chKey] = [];
        if (!channelSenders[chKey].includes(sName)) channelSenders[chKey].push(sName);
      });
    }

    const mySid = getSessionPlayerId();
    const homeSlug = getActiveFamilySlug();
    const activeSlug = getActiveWorldSlug();
    const visiting = isVisitingWorld();
    const readSet = loadVisitorReadIds();
    visitorMessages.forEach((vm) => {
      if (vm.ts < cutoff || vm.fromSessionId === mySid || readSet.has(vm.id)) return;
      let chKey = '';
      if (vm.toSessionId === 'visitor_group') {
        if (visiting) {
          if (vm.worldSlug !== activeSlug) return;
          chKey = 'visitor_group';
        } else if (vm.worldSlug === homeSlug) {
          chKey = 'visitor_group';
        } else if (phoneSelectedRemoteSlug && vm.worldSlug === phoneSelectedRemoteSlug) {
          chKey = `visitor_group@${phoneSelectedRemoteSlug}`;
        } else {
          return;
        }
      } else if (vm.toSessionId === mySid) {
        if (visiting && vm.worldSlug !== activeSlug) return;
        chKey = `dm:${vm.fromSessionId}`;
      } else {
        return;
      }
      channelUnreadCount[chKey] = (channelUnreadCount[chKey] || 0) + 1;
      const sName = `${vm.fromName} (${vm.fromFamilyName})`;
      if (!channelSenders[chKey]) channelSenders[chKey] = [];
      if (!channelSenders[chKey].includes(sName)) channelSenders[chKey].push(sName);
    });

    const allUnreadSenders: string[] = [];
    Object.values(channelSenders).forEach((names) => {
      names.forEach((n) => {
        if (!allUnreadSenders.includes(n)) allUnreadSenders.push(n);
      });
    });

    return { channelUnreadCount, channelSenders, allUnreadSenders };
  }

  let lastPhoneViewRenderSig = '';
  let lastPhoneMsgFeedSig = '';
  let lastPhoneTasksListSig = '';
  let lastPhoneRobotListSig = '';
  let lastPhoneMapsListSig = '';

  function renderSmartphoneScreen(fromSync = false) {
    const body = document.getElementById('phone-screen-body');
    if (!body) return;
    const me = getCurrentUser();
    const visiting = isVisitingWorld();
    const lighting = getRealTimeLighting();
    const locText = getMemberLocationText(me);
    const unreadTotal = getUnreadMessageCount(me);
    const unreadSummary = getUnreadSummaryByChannel(me);
    const pendingTasks = visiting ? 0 : getPendingTasksCountForMember(me);
    const statusTime = document.getElementById('phone-status-time');
    if (statusTime) statusTime.textContent = lighting.label;

    const brand = (state.familyName || 'B2KS').trim() || 'B2KS';
    const activeWorldBrand = getActiveWorldLocationsState().familyName || brand;

    if (visiting && (smartphoneCurrentView === 'tasks' || smartphoneCurrentView === 'robot')) {
      smartphoneCurrentView = 'home';
    }

    if (smartphoneCurrentView === 'home') {
      const wInfo = currentWeather || getCachedWeatherInfo();
      const homeSig = `home|${me.id}|${me.points}|${locText}|${unreadTotal}|${unreadSummary.allUnreadSenders.join(',')}|${pendingTasks}|${activeNavTargetId || ''}|${wInfo.tempC}|${wInfo.label}|${wInfo.locationLabel}|${visiting ? 1 : 0}|${activeWorldBrand}`;
      if (fromSync && body.getAttribute('data-phone-view') === 'home' && lastPhoneViewRenderSig === homeSig) {
        return;
      }
      lastPhoneViewRenderSig = homeSig;
      body.setAttribute('data-phone-view', 'home');
      const senderHint =
        unreadSummary.allUnreadSenders.length > 0
          ? `<div style="font-size:10.5px; color:#DC2626; font-weight:700;">Mới từ: ${escapeHtml(unreadSummary.allUnreadSenders.join(', '))}</div>`
          : `<div style="font-size:10.5px; color:#666;">${visiting ? 'Nhắn tin khu phố này' : 'Nhắn tin (Lưu 72h)'}</div>`;
      body.innerHTML = `
        <div style="background:rgba(255,255,255,0.94); border:2.5px solid #2C3E50; border-radius:18px; padding:11px; margin-bottom:12px; box-shadow:0 3px 0 #2C3E50;">
          ${visiting && visitingWorld ? `
            <div style="background:linear-gradient(135deg,#7C3AED,#4F46E5); color:#FFF; border-radius:10px; padding:6px 9px; margin-bottom:8px; display:flex; align-items:center; justify-content:space-between; gap:6px; font-size:11px; font-weight:700;">
              <span>🌀 Đang tham quan ${escapeHtml(visitingWorld.visitFamilyName)}</span>
              <button type="button" onclick="window.B2KS?.returnHomeNeighborhood(); closeModal('smartphone-modal');" style="background:#FFF; color:#4C1D95; border:none; border-radius:6px; padding:2px 7px; font-size:10.5px; font-weight:800; cursor:pointer;">🏠 Về nhà</button>
            </div>
          ` : ''}
          <div style="display:flex; align-items:center; gap:10px; margin-bottom:9px;">
            <div style="width:42px; height:42px; border-radius:50%; background:#FFE66D; border:2.5px solid #2C3E50; display:flex; align-items:center; justify-content:center; font-size:23px;">${me.outfit || getRoleEmoji(me.role)}</div>
            <div>
              <div style="font-weight:700; font-size:15px; color:#2C3E50;">${escapeHtml(me.name)} <span class="tag">${me.role}</span></div>
              <div style="font-size:11.5px; color:#555;">${escapeHtml(brand)} SmartOS PWA • ${lighting.label}</div>
            </div>
          </div>

          <!-- Detailed Real-World Weather & Location Card -->
          <div style="background:linear-gradient(135deg, #E0F2FE 0%, #F0F9FF 60%, #ECFEFF 100%); border:2px solid #0284C7; border-radius:14px; padding:9px 10px; margin-bottom:8px;">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:8px;">
              <div style="display:flex; align-items:center; gap:8px; min-width:0;">
                <span style="font-size:30px; line-height:1;">${wInfo.icon}</span>
                <div style="min-width:0;">
                  <div style="font-size:16px; font-weight:800; color:#0C4A6E; line-height:1.15;">
                    ${wInfo.tempC}°C <span style="font-size:12px; font-weight:700; color:#0369A1;">· ${escapeHtml(wInfo.label)}</span>
                  </div>
                  <div style="font-size:11.5px; font-weight:700; color:#0F172A; margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                    📍 ${escapeHtml(wInfo.locationLabel)}
                  </div>
                </div>
              </div>
              <span style="padding:3px 7px; border-radius:999px; font-size:10px; font-weight:800; background:${wInfo.isDay ? '#FEF3C7' : '#1E293B'}; color:${wInfo.isDay ? '#92400E' : '#FDE047'}; border:1.5px solid ${wInfo.isDay ? '#F59E0B' : '#475569'}; flex-shrink:0;">
                ${wInfo.isDay ? '☀️ Ngày' : '🌙 Đêm'}
              </span>
            </div>
            <div style="display:grid; grid-template-columns:1fr 1fr 1fr; gap:5px; margin-top:7px;">
              <div style="background:rgba(255,255,255,0.85); border:1px solid #BAE6FD; border-radius:8px; padding:4px 5px; text-align:center;">
                <div style="font-size:9.5px; color:#475569; font-weight:600;">🌡️ Cảm giác</div>
                <div style="font-size:11.5px; font-weight:800; color:#0C4A6E;">${wInfo.feelsLikeC ?? wInfo.tempC}°C</div>
              </div>
              <div style="background:rgba(255,255,255,0.85); border:1px solid #BAE6FD; border-radius:8px; padding:4px 5px; text-align:center;">
                <div style="font-size:9.5px; color:#475569; font-weight:600;">💧 Độ ẩm</div>
                <div style="font-size:11.5px; font-weight:800; color:#0284C7;">${wInfo.humidity ?? 72}%</div>
              </div>
              <div style="background:rgba(255,255,255,0.85); border:1px solid #BAE6FD; border-radius:8px; padding:4px 5px; text-align:center;">
                <div style="font-size:9.5px; color:#475569; font-weight:600;">💨 Gió</div>
                <div style="font-size:11.5px; font-weight:800; color:#0F766E;">${wInfo.windKmh} km/h</div>
              </div>
            </div>
            <div style="display:flex; gap:6px; margin-top:6px;">
              <button type="button" onclick="refreshWeatherFromPhone(false)" style="flex:1; font-size:10.5px; font-weight:700; padding:4px 6px; border-radius:8px; border:1.5px solid #0284C7; background:#FFF; color:#0369A1; cursor:pointer;">🔄 Cập nhật</button>
              <button type="button" onclick="refreshWeatherFromPhone(true)" style="flex:1; font-size:10.5px; font-weight:700; padding:4px 6px; border-radius:8px; border:1.5px solid #0D9488; background:#0D9488; color:#FFF; cursor:pointer;">📍 Vị trí GPS</button>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px;">
            <div style="background:#FEF9E7; border:2px solid #F39C12; border-radius:12px; padding:7px; text-align:center;">
              <div style="font-size:11px; color:#7E5109; font-weight:600;">⭐ Điểm hiện có</div>
              <div id="phone-home-points" style="font-size:16px; font-weight:700; color:#D35400;">${me.points}⭐</div>
            </div>
            <div style="background:#EAFAF1; border:2px solid #27AE60; border-radius:12px; padding:7px; text-align:center;">
              <div style="font-size:11px; color:#145A32; font-weight:600;">📍 Vị trí hiện tại</div>
              <div id="phone-home-loc" style="font-size:11.5px; font-weight:700; color:#1E8449; margin-top:2px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(locText)}</div>
            </div>
          </div>
        </div>
        <div style="font-size:12px; font-weight:700; color:#2C3E50; margin-bottom:8px; padding-left:4px;">📱 Ứng dụng của ${escapeHtml(me.name)}</div>
        <div style="display:grid; grid-template-columns:1fr 1fr; gap:10px;">
          <button type="button" class="phone-app-icon-btn" style="${unreadTotal > 0 ? 'border-color:#EF4444; background:#FEF2F2;' : ''}" onclick="switchSmartphoneView('messenger')">
            ${unreadTotal > 0 ? `<span class="unread-badge-dot" style="top:-6px; right:-6px;">${unreadTotal}</span>` : ''}
            <div style="width:48px; height:48px; border-radius:14px; background:linear-gradient(135deg, #00B2FF, #006AFF); display:flex; align-items:center; justify-content:center; font-size:25px; color:#FFF; border:2px solid #2C3E50;">💬</div>
            <div style="font-weight:700; font-size:13px; color:#2C3E50;">Messenger</div>
            ${senderHint}
          </button>
          <button type="button" class="phone-app-icon-btn" style="${visiting ? 'opacity:0.5; background:#F1F5F9; border-color:#94A3B8;' : ''}" onclick="switchSmartphoneView('tasks')">
            ${!visiting && pendingTasks > 0 ? `<span class="unread-badge-dot" style="top:-6px; right:-6px; background:#F39C12; color:#2C3E50;">${pendingTasks}</span>` : ''}
            <div style="width:48px; height:48px; border-radius:14px; background:linear-gradient(135deg, #FF6B6B, #EE5253); display:flex; align-items:center; justify-content:center; font-size:25px; color:#FFF; border:2px solid #2C3E50;">📋</div>
            <div style="font-weight:700; font-size:13px; color:#2C3E50;">Tasks</div>
            <div style="font-size:10.5px; color:#666;">${visiting ? '🔒 Chỉ dùng ở nhà' : 'Việc nhà & Đồng đội'}</div>
          </button>
          <button type="button" class="phone-app-icon-btn" style="grid-column:span 2; ${activeNavTargetId ? 'border-color:#16A34A; background:#ECFDF5;' : ''}" onclick="switchSmartphoneView('maps')">
            ${activeNavTargetId ? `<span class="unread-badge-dot" style="top:-6px; right:-6px; background:#16A34A;">ON</span>` : ''}
            <div style="display:flex; align-items:center; gap:10px;">
              <div style="width:44px; height:44px; border-radius:13px; background:linear-gradient(135deg, #10B981, #0284C7); display:flex; align-items:center; justify-content:center; font-size:24px; color:#FFF; border:2px solid #2C3E50;">🗺️</div>
              <div style="text-align:left;">
                <div style="font-weight:700; font-size:13.5px; color:#2C3E50;">Chỉ Đường (${escapeHtml(activeWorldBrand)} Maps)</div>
                <div style="font-size:10.5px; color:${activeNavTargetId ? '#15803D' : '#666'}; font-weight:${activeNavTargetId ? '700' : '400'};">
                  ${activeNavTargetId ? `🧭 Đang dẫn tới: ${escapeHtml(getResolvedNavTarget()?.name || '')}` : 'Chọn địa điểm để bật mũi tên Minimap'}
                </div>
              </div>
            </div>
          </button>
          <button type="button" class="phone-app-icon-btn" style="grid-column:span 2; ${visiting ? 'opacity:0.5; background:#F1F5F9; border-color:#94A3B8;' : 'border-color:#6366F1; background:#EEF2FF;'}" onclick="switchSmartphoneView('robot')">
            <div style="display:flex; align-items:center; gap:10px;">
              <div style="width:44px; height:44px; border-radius:13px; background:linear-gradient(135deg, #6366F1, #8B5CF6); display:flex; align-items:center; justify-content:center; font-size:24px; color:#FFF; border:2px solid #2C3E50;">🤖</div>
              <div style="text-align:left;">
                <div style="font-weight:700; font-size:13.5px; color:#312E81;">Robot Giúp Đỡ &amp; Nhắc Nhở</div>
                <div style="font-size:10.5px; color:#4338CA; font-weight:600;">
                  ${visiting ? '🔒 Chỉ dùng tại khu phố nhà' : isParent(me) ? 'Chọn mẫu robot & đặt lịch nhắc cho các con' : 'Xem mẫu robot & lịch nhắc nhở của con'}
                </div>
              </div>
            </div>
          </button>
        </div>
      `;
      return;
    }

    if (smartphoneCurrentView === 'messenger') {
      pruneExpiredFamilyMessages();
      visitorMessages = pruneExpiredVisitorMessages(visitorMessages);
      const mySid = getSessionPlayerId();
      const homeSlug = getActiveFamilySlug();
      const activeSlug = getActiveWorldSlug();
      const remoteActors = computeRemoteNeighborhoodActors();
      const remoteFam =
        !visiting && phoneSelectedRemoteSlug
          ? phoneDirectoryCache.find((f) => f.slug === phoneSelectedRemoteSlug) || null
          : null;
      const channels: Array<{
        id: string;
        label: string;
        kind: 'family' | 'visitor_group' | 'dm';
        worldSlug?: string;
        toName?: string;
        toFamilyName?: string;
      }> = [];

      if (visiting) {
        channels.push({
          id: 'visitor_group',
          label: `🌐 Khu Phố ${activeWorldBrand} (Chung)`,
          kind: 'visitor_group',
          worldSlug: activeSlug
        });
        const dmSeen = new Set<string>();
        remoteActors.forEach((actor) => {
          const chId = `dm:${actor.sessionId}`;
          dmSeen.add(chId);
          channels.push({
            id: chId,
            label: `${actor.isHost ? '🏡' : '🌀'} ${actor.displayName}`,
            kind: 'dm',
            worldSlug: activeSlug,
            toName: actor.name,
            toFamilyName: actor.familyName
          });
        });
        visitorMessages.forEach((vm) => {
          if (vm.worldSlug !== activeSlug || vm.toSessionId === 'visitor_group') return;
          const otherSid = vm.fromSessionId === mySid ? vm.toSessionId : vm.fromSessionId;
          const chId = `dm:${otherSid}`;
          if (!otherSid || otherSid === mySid || dmSeen.has(chId)) return;
          dmSeen.add(chId);
          const otherLabel =
            vm.fromSessionId === mySid
              ? vm.toName
                ? `${vm.toName}${vm.toFamilyName ? ` (${vm.toFamilyName})` : ''}`
                : otherSid.split('__').slice(1).join('__') || otherSid
              : `${vm.fromName} (${vm.fromFamilyName})`;
          channels.push({
            id: chId,
            label: `💬 ${otherLabel}`,
            kind: 'dm',
            worldSlug: activeSlug
          });
        });
      } else if (remoteFam) {
        channels.push({
          id: `visitor_group@${remoteFam.slug}`,
          label: `🌐 Nhóm Khu Phố ${remoteFam.familyName}`,
          kind: 'visitor_group',
          worldSlug: remoteFam.slug
        });
        remoteFam.members.forEach((rm) => {
          const chId = `dm:${remoteFam.slug}__${rm.id}`;
          channels.push({
            id: chId,
            label: `${rm.outfit || getRoleEmoji(rm.role)} ${rm.name} (${rm.role})`,
            kind: 'dm',
            worldSlug: remoteFam.slug,
            toName: rm.name,
            toFamilyName: remoteFam.familyName
          });
        });
      } else {
        channels.push({
          id: 'family_group',
          label: '👨‍👩‍👧‍👦 Nhóm Gia Đình',
          kind: 'family'
        });
        state.members
          .filter((m) => m.id !== me.id)
          .forEach((m) =>
            channels.push({
              id: m.id,
              label: `${m.outfit || getRoleEmoji(m.role)} ${m.name}`,
              kind: 'family'
            })
          );
        const hasVisitorChatAtHome =
          remoteActors.length > 0 || visitorMessages.some((vm) => vm.worldSlug === homeSlug && vm.toSessionId === 'visitor_group');
        if (hasVisitorChatAtHome) {
          channels.push({
            id: 'visitor_group',
            label: `🌐 Giao Lưu Khách Tham Quan`,
            kind: 'visitor_group',
            worldSlug: homeSlug
          });
        }
        const dmSeen = new Set<string>();
        remoteActors.forEach((actor) => {
          const chId = `dm:${actor.sessionId}`;
          dmSeen.add(chId);
          channels.push({
            id: chId,
            label: `${actor.isHost ? '🏡' : '🌀'} ${actor.displayName}`,
            kind: 'dm',
            worldSlug: homeSlug,
            toName: actor.name,
            toFamilyName: actor.familyName
          });
        });
        visitorMessages.forEach((vm) => {
          if (vm.toSessionId === 'visitor_group') return;
          if (vm.worldSlug !== homeSlug && vm.fromSessionId !== mySid && vm.toSessionId !== mySid) return;
          const otherSid = vm.fromSessionId === mySid ? vm.toSessionId : vm.fromSessionId;
          const chId = `dm:${otherSid}`;
          if (!otherSid || otherSid === mySid || dmSeen.has(chId)) return;
          dmSeen.add(chId);
          const otherLabel =
            vm.fromSessionId === mySid
              ? vm.toName
                ? `${vm.toName}${vm.toFamilyName ? ` (${vm.toFamilyName})` : ''}`
                : otherSid.split('__').slice(1).join('__') || otherSid
              : `${vm.fromName} (${vm.fromFamilyName})`;
          channels.push({
            id: chId,
            label: `💬 ${otherLabel}`,
            kind: 'dm',
            worldSlug: vm.worldSlug
          });
        });
      }

      if (!channels.some((c) => c.id === smartphoneChatTargetId)) {
        smartphoneChatTargetId = channels[0]?.id || (visiting ? 'visitor_group' : 'family_group');
      }

      // Compute unread summary BEFORE marking current channel read
      const beforeSummary = getUnreadSummaryByChannel(me);
      const newlyReadIds = new Set<string>();
      const activeChannel = channels.find((ch) => ch.id === smartphoneChatTargetId) || channels[0];

      if (activeChannel.kind === 'family') {
        let changed = false;
        (state.familyMessages as any[]).forEach((msg) => {
          if (msg.senderId === me.id) return;
          const match =
            activeChannel.id === 'family_group'
              ? msg.recipientId === 'family_group'
              : (msg.senderId === activeChannel.id && msg.recipientId === me.id) || (msg.senderId === me.id && msg.recipientId === activeChannel.id);
          if (match) {
            if (!Array.isArray(msg.readBy)) msg.readBy = [];
            if (!msg.readBy.includes(me.id)) {
              if (msg.id) newlyReadIds.add(String(msg.id));
              msg.readBy.push(me.id);
              changed = true;
            }
          }
        });
        if (changed) {
          lastHudSignature = '';
          updateHUD();
          saveGame();
        }
      } else {
        const readSet = loadVisitorReadIds();
        const toMark: string[] = [];
        const targetSid = activeChannel.id.startsWith('dm:') ? activeChannel.id.slice(3) : '';
        const groupTargetSlug = activeChannel.id.startsWith('visitor_group@')
          ? activeChannel.id.slice('visitor_group@'.length)
          : activeSlug;
        visitorMessages.forEach((vm) => {
          if (vm.fromSessionId === mySid) return;
          const match =
            activeChannel.kind === 'visitor_group'
              ? vm.worldSlug === groupTargetSlug && vm.toSessionId === 'visitor_group'
              : vm.fromSessionId === targetSid && vm.toSessionId === mySid;
          if (match && !readSet.has(vm.id)) {
            newlyReadIds.add(vm.id);
            toMark.push(vm.id);
          }
        });
        if (toMark.length > 0) {
          markVisitorMessagesRead(toMark);
          lastHudSignature = '';
          updateHUD();
        }
      }

      const otherUnreadChannels = channels.filter(
        (ch) => ch.id !== activeChannel.id && (beforeSummary.channelUnreadCount[ch.id] || 0) > 0
      );
      const otherUnreadTotal = otherUnreadChannels.reduce(
        (sum, ch) => sum + (beforeSummary.channelUnreadCount[ch.id] || 0),
        0
      );

      let msgRowsHtml = '';
      let msgFeedSig = '';
      if (activeChannel.kind === 'family') {
        const msgs = (state.familyMessages as any[]).filter((msg) =>
          activeChannel.id === 'family_group'
            ? msg.recipientId === 'family_group'
            : (msg.senderId === me.id && msg.recipientId === activeChannel.id) || (msg.senderId === activeChannel.id && msg.recipientId === me.id)
        );
        msgFeedSig = `fam|${activeChannel.id}|${msgs.length}|${msgs[msgs.length - 1]?.id || ''}`;
        msgRowsHtml =
          msgs.length === 0
            ? `<div style="text-align:center; color:#7F8C8D; font-size:12px; margin:auto;">Chưa có tin nhắn nào trong 72 giờ qua.</div>`
            : msgs
                .map((m) => {
                  const isMine = m.senderId === me.id;
                  const sObj = state.members.find((x) => x.id === m.senderId);
                  const isFreshUnread = !isMine && m.id && newlyReadIds.has(String(m.id));
                  return `<div class="msg-bubble-row ${isMine ? 'me' : 'other'}${isFreshUnread ? ' msg-unread-new' : ''}"><div style="font-size:10px; color:#555; margin-bottom:2px; font-weight:600;">${isMine ? 'Bạn' : escapeHtml(sObj ? sObj.name : m.senderName)} • ${formatTimestamp(m.ts)} ${isFreshUnread ? '<span class="tag" style="background:#EF4444; color:#FFF; border-color:#B91C1C; font-size:9px;">MỚI</span>' : ''}</div><div class="msg-bubble">${escapeHtml(m.text)}</div></div>`;
                })
                .join('');
      } else {
        const targetSid = activeChannel.id.startsWith('dm:') ? activeChannel.id.slice(3) : '';
        const groupTargetSlug = activeChannel.id.startsWith('visitor_group@')
          ? activeChannel.id.slice('visitor_group@'.length)
          : activeSlug;
        const vMsgs = visitorMessages.filter((vm) => {
          if (activeChannel.kind === 'visitor_group') {
            return vm.worldSlug === groupTargetSlug && vm.toSessionId === 'visitor_group';
          }
          return (
            (vm.fromSessionId === mySid && vm.toSessionId === targetSid) ||
            (vm.fromSessionId === targetSid && vm.toSessionId === mySid)
          );
        });
        msgFeedSig = `vis|${activeChannel.id}|${vMsgs.length}|${vMsgs[vMsgs.length - 1]?.id || ''}`;
        const chatTargetDisplayName = remoteFam ? remoteFam.familyName : activeWorldBrand;
        msgRowsHtml =
          vMsgs.length === 0
            ? `<div style="text-align:center; color:#7F8C8D; font-size:12px; margin:auto;">Hãy nhắn lời chào tới ${escapeHtml(chatTargetDisplayName)} nhé! 👋</div>`
            : vMsgs
                .map((vm) => {
                  const isMine = vm.fromSessionId === mySid;
                  const isFreshUnread = !isMine && newlyReadIds.has(vm.id);
                  const senderLbl = isMine ? 'Bạn' : `${vm.fromName} (${vm.fromFamilyName})`;
                  return `<div class="msg-bubble-row ${isMine ? 'me' : 'other'}${isFreshUnread ? ' msg-unread-new' : ''}"><div style="font-size:10px; color:#555; margin-bottom:2px; font-weight:600;">${escapeHtml(senderLbl)} • ${formatTimestamp(vm.ts)} ${isFreshUnread ? '<span class="tag" style="background:#EF4444; color:#FFF; border-color:#B91C1C; font-size:9px;">MỚI</span>' : ''}</div><div class="msg-bubble">${escapeHtml(vm.text)}</div></div>`;
                })
                .join('');
      }

      // Preserve existing messenger input, channel menu, and remote passcode input while syncing!
      if (fromSync && body.getAttribute('data-phone-view') === 'messenger') {
        const feedEl = document.getElementById('phone-msg-feed');
        if (feedEl) {
          if (lastPhoneMsgFeedSig !== msgFeedSig) {
            const wasAtBottom = feedEl.scrollHeight - feedEl.scrollTop - feedEl.clientHeight < 48;
            feedEl.innerHTML = msgRowsHtml;
            lastPhoneMsgFeedSig = msgFeedSig;
            if (wasAtBottom) feedEl.scrollTop = feedEl.scrollHeight;
          }
          return;
        }
      }

      body.setAttribute('data-phone-view', 'messenger');
      lastPhoneMsgFeedSig = msgFeedSig;

      const remotePickerHtml = !visiting && phoneRemotePickerOpen
        ? `<div id="phone-remote-picker-box" style="background:#F5F3FF; border:2px solid #6D28D9; border-radius:12px; padding:8px; margin-bottom:6px; max-height:190px; overflow-y:auto;">
            <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; margin-bottom:6px;">
              <b style="font-size:11.5px; color:#4C1D95;">🌍 Chọn gia đình / khu phố để nhắn tin:</b>
              <button type="button" class="btn btn-sm" style="padding:2px 7px; font-size:10.5px; background:#EDE9FE; color:#4C1D95; border:1px solid #8B5CF6; box-shadow:none;" onclick="refreshPhoneDirectory()">🔄</button>
            </div>
            ${phoneDirectoryLoading
              ? `<div style="font-size:11px; color:#5B21B6; padding:8px; text-align:center;">⏳ Đang tải danh sách khu phố...</div>`
              : phoneDirectoryError
                ? `<div style="font-size:11px; color:#991B1B; padding:6px; text-align:center;">${escapeHtml(phoneDirectoryError)}</div>`
                : `<div style="display:flex; flex-direction:column; gap:5px;">
                    ${phoneDirectoryCache.map((fam) => {
                      const isLockedOut = !fam.allowVisitors;
                      const needsPw = fam.hasVisitorPasscode && !phoneUnlockedRemoteSlugs.has(fam.slug);
                      const isChosen = phoneSelectedRemoteSlug === fam.slug;
                      const showPwPrompt = phoneRemotePasscodePromptSlug === fam.slug;
                      return `<div style="background:#FFF; border:1.5px solid ${isChosen ? '#6D28D9' : '#DDD6FE'}; border-radius:9px; padding:5px 7px;">
                        <div style="display:flex; align-items:center; justify-content:space-between; gap:6px;">
                          <div style="min-width:0;">
                            <div style="font-size:11.5px; font-weight:800; color:#1E293B; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">🏘️ ${escapeHtml(fam.familyName)}</div>
                            <div style="font-size:10px; color:#64748B;">${fam.members.length} thành viên • ${isLockedOut ? '🔒 Đang đóng nhận khách' : needsPw ? '🔑 Có mật khẩu' : '🟢 Mở giao lưu'}</div>
                          </div>
                          <button type="button" class="btn btn-sm" style="padding:3px 8px; font-size:10.5px; background:${isLockedOut ? '#CBD5E1' : isChosen ? '#6D28D9' : '#0284C7'}; color:${isLockedOut ? '#475569' : '#FFF'}; box-shadow:none; flex-shrink:0;" ${isLockedOut ? 'disabled' : ''} onclick="selectPhoneRemoteFamily('${escapeHtml(fam.slug)}')">${isChosen ? '✓ Đang mở' : needsPw ? '🔑 Nhập mã' : '💬 Nhắn'}</button>
                        </div>
                        ${showPwPrompt ? `<div style="display:flex; gap:5px; margin-top:5px;">
                          <input type="password" id="phone-remote-passcode-input" placeholder="Nhập mật khẩu khách..." style="flex:1; padding:4px 7px; border:1.5px solid #6D28D9; border-radius:7px; font-size:11px;" onkeypress="if(event.key==='Enter') submitPhoneRemotePasscode('${escapeHtml(fam.slug)}')">
                          <button type="button" class="btn btn-sm btn-primary" style="padding:3px 8px; font-size:10.5px;" onclick="submitPhoneRemotePasscode('${escapeHtml(fam.slug)}')">Mở</button>
                        </div>` : ''}
                      </div>`;
                    }).join('')}
                  </div>`
            }
          </div>`
        : '';

      const remoteCrossBarHtml = !visiting
        ? `<div style="display:flex; align-items:center; justify-content:space-between; gap:6px; margin-bottom:6px;">
            ${remoteFam
              ? `<div style="flex:1; background:#EDE9FE; border:1.5px solid #7C3AED; border-radius:9px; padding:4px 8px; display:flex; align-items:center; justify-content:space-between; gap:6px; font-size:11px; color:#4C1D95; font-weight:700;">
                  <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">🌍 Đang nhắn: <b>${escapeHtml(remoteFam.familyName)}</b></span>
                  <div style="display:flex; gap:4px; flex-shrink:0;">
                    <button type="button" class="btn btn-sm" style="padding:2px 6px; font-size:10px; background:#FFF; color:#5B21B6; border:1px solid #8B5CF6; box-shadow:none;" onclick="togglePhoneRemotePicker()">Đổi phố</button>
                    <button type="button" class="btn btn-sm" style="padding:2px 6px; font-size:10px; background:#6D28D9; color:#FFF; box-shadow:none;" onclick="clearPhoneRemoteFamily()">✖ Về nhà</button>
                  </div>
                </div>`
              : `<button type="button" class="btn btn-sm" style="width:100%; background:#F5F3FF; color:#5B21B6; border:1.5px solid #8B5CF6; box-shadow:none; font-size:11px; font-weight:700; padding:5px 8px; justify-content:space-between;" onclick="togglePhoneRemotePicker()">
                  <span>🌍 Nhắn tin sang khu phố khác (không cần qua cổng)</span>
                  <span>${phoneRemotePickerOpen ? '▲' : '▾'}</span>
                </button>`
            }
          </div>${remotePickerHtml}`
        : '';

      body.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px;">
          <button type="button" class="btn btn-sm" style="background:#34495E;" onclick="switchSmartphoneView('home')">◀ Trang chủ</button>
          <b style="font-size:14px; color:#006AFF;">💬 ${visiting ? `Chat @ ${escapeHtml(activeWorldBrand)}` : remoteFam ? `Chat @ ${escapeHtml(remoteFam.familyName)}` : 'Family Messenger'}</b>
          <span class="tag" style="background:#D6EAF8; font-size:10px;">Lưu 72h</span>
        </div>
        ${remoteCrossBarHtml}
        <div style="position:relative; margin-bottom:6px; z-index:25;">
          <button
            type="button"
            id="phone-channel-dropdown-btn"
            class="btn btn-sm ${otherUnreadTotal > 0 ? 'phone-unread-channel' : ''}"
            style="width:100%; display:flex; align-items:center; justify-content:space-between; gap:8px; padding:7px 10px; ${otherUnreadTotal > 0 ? '' : 'background:#FFFFFF; color:#0F172A; border-color:#2C3E50;'} text-align:left;"
            aria-expanded="${smartphoneChannelMenuOpen ? 'true' : 'false'}"
            onclick="toggleSmartphoneChannelMenu()"
          >
            <span style="display:flex; align-items:center; gap:6px; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
              <span style="font-size:10.5px; font-weight:700; opacity:0.75; flex-shrink:0;">Kênh:</span>
              <span style="font-weight:800; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(activeChannel.label)}</span>
            </span>
            <span style="display:flex; align-items:center; gap:6px; flex-shrink:0;">
              ${otherUnreadTotal > 0 ? `<span style="background:#DC2626; color:#FFFFFF; border-radius:999px; padding:1px 7px; font-size:10.5px; font-weight:800; line-height:1.4;">🔴 ${otherUnreadTotal} mới</span>` : ''}
              <span style="font-size:12px; font-weight:800;">${smartphoneChannelMenuOpen ? '▲' : '▾'}</span>
            </span>
          </button>
          ${smartphoneChannelMenuOpen ? `
            <div id="phone-channel-dropdown-menu" style="position:absolute; top:calc(100% + 5px); left:0; right:0; z-index:40; background:#FFFFFF; border:2.5px solid #2C3E50; border-radius:12px; box-shadow:0 10px 22px rgba(15,23,42,0.22); max-height:210px; overflow-y:auto; padding:5px; display:flex; flex-direction:column; gap:4px;">
              ${channels
                .map((ch) => {
                  const active = activeChannel.id === ch.id;
                  const unreadForCh = active ? 0 : (beforeSummary.channelUnreadCount[ch.id] || 0);
                  const sendersForCh = beforeSummary.channelSenders[ch.id] || [];
                  const unreadBadge =
                    unreadForCh > 0
                      ? (ch.kind === 'family' && ch.id === 'family_group' || ch.kind === 'visitor_group') && sendersForCh.length > 0
                        ? `🔴 ${unreadForCh} (${sendersForCh.join(', ')})`
                        : `🔴 ${unreadForCh}`
                      : '';
                  return `<button type="button" class="btn btn-sm ${active ? 'btn-primary' : unreadForCh > 0 ? 'phone-unread-channel' : ''}" style="width:100%; display:flex; align-items:center; justify-content:space-between; gap:8px; padding:6px 9px; text-align:left; ${active ? '' : unreadForCh > 0 ? '' : 'background:#F8FAFC; color:#0F172A; border-color:#CBD5E1; box-shadow:none;'}" onclick="switchSmartphoneView('messenger', '${escapeHtml(ch.id)}')">
                    <span style="overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">${escapeHtml(ch.label)}</span>
                    ${active
                      ? '<span style="font-size:10px; font-weight:800; background:rgba(255,255,255,0.22); padding:1px 6px; border-radius:999px; flex-shrink:0;">✓ Đang xem</span>'
                      : unreadBadge
                        ? `<span style="font-size:10.5px; font-weight:800; color:#B91C1C; flex-shrink:0;">${escapeHtml(unreadBadge)}</span>`
                        : ''}
                  </button>`;
                })
                .join('')}
            </div>
          ` : ''}
        </div>
        ${otherUnreadChannels.length > 0 ? `
          <div id="phone-unread-notice-banner" style="background:#FEF2F2; border:2px solid #EF4444; border-radius:10px; padding:6px 8px; margin-bottom:6px; font-size:11.5px; color:#991B1B; display:flex; align-items:center; gap:6px; flex-wrap:wrap; box-shadow:0 2px 6px rgba(239,68,68,0.18);">
            <span>🔔 <b>Tin nhắn mới từ:</b></span>
            ${otherUnreadChannels
              .map((ch) => {
                const cnt = beforeSummary.channelUnreadCount[ch.id] || 0;
                const sNames = (beforeSummary.channelSenders[ch.id] || []).join(', ');
                const titleTxt = ch.id === 'family_group' ? `Nhóm (${sNames})` : ch.kind === 'visitor_group' ? `Khu phố (${sNames})` : ch.label;
                return `<button type="button" class="btn btn-sm btn-danger" style="padding:2px 7px; font-size:11px;" onclick="switchSmartphoneView('messenger', '${escapeHtml(ch.id)}')">${escapeHtml(titleTxt)} (${cnt})</button>`;
              })
              .join('')}
          </div>
        ` : ''}
        <div id="phone-msg-feed" style="flex:1; overflow-y:auto; background:rgba(255,255,255,0.85); border:2px solid #2C3E50; border-radius:12px; padding:8px; display:flex; flex-direction:column; gap:8px; margin-bottom:8px;">
          ${msgRowsHtml}
        </div>
        <div style="display:flex; gap:6px;">
          <input type="text" id="phone-msg-input" placeholder="Nhập tin nhắn..." style="flex:1; padding:7px 9px; border:2px solid #2C3E50; border-radius:10px; font-size:13px;" onkeypress="if(event.key==='Enter') sendSmartphoneMessage()">
          <button type="button" class="btn btn-primary btn-sm" onclick="sendSmartphoneMessage()">Gửi ➤</button>
        </div>
      `;
      const feed = document.getElementById('phone-msg-feed');
      if (feed) feed.scrollTop = feed.scrollHeight;
      return;
    }

    if (smartphoneCurrentView === 'tasks') {
      const kids = state.members.filter((m) => !isParent(m));
      const kidsSig = kids.map((k) => `${k.id}:${k.name}:${k.role}`).join('|');
      const tasksListHtml =
        state.tasks.length === 0
          ? '<p style="color:#666; text-align:center; font-size:12.5px;">Chưa có nhiệm vụ nào.</p>'
          : state.tasks.slice().reverse().map((t) => buildTaskCardHtml(t, me, true)).join('');
      const tasksSig = `${me.id}|${isParent(me) ? 1 : 0}|${tasksListHtml.length}|${state.tasks.map((t) => `${t.id}:${t.status}:${t.submittedAt || 0}:${t.completedAt || 0}:${JSON.stringify(t.progressMap || {})}`).join(',')}`;

      // Non-destructive partial update while syncing so form inputs/selects NEVER reset!
      if (fromSync && body.getAttribute('data-phone-view') === 'tasks') {
        const ptsEl = document.getElementById('phone-tasks-points');
        if (ptsEl) ptsEl.textContent = `${me.points}⭐`;
        const creatorEl = document.getElementById('phone-parent-task-creator');
        if (creatorEl) {
          creatorEl.style.display = isParent(me) ? 'block' : 'none';
          const assigneeSel = document.getElementById('phone-task-assignee') as HTMLSelectElement | null;
          if (assigneeSel && assigneeSel.dataset.kidsSig !== kidsSig) {
            const prevVal = assigneeSel.value;
            assigneeSel.dataset.kidsSig = kidsSig;
            assigneeSel.innerHTML =
              kids.length > 0
                ? kids.map((kid) => `<option value="${kid.id}">${escapeHtml(kid.name)}</option>`).join('')
                : '<option value="">-- Chưa có bé --</option>';
            if (prevVal && Array.from(assigneeSel.options).some((o) => o.value === prevVal)) {
              assigneeSel.value = prevVal;
            }
          }
        }
        const listEl = document.getElementById('phone-tasks-list');
        if (listEl && lastPhoneTasksListSig !== tasksSig) {
          const prevScroll = listEl.scrollTop;
          listEl.innerHTML = tasksListHtml;
          listEl.scrollTop = prevScroll;
          lastPhoneTasksListSig = tasksSig;
        }
        return;
      }

      body.setAttribute('data-phone-view', 'tasks');
      lastPhoneTasksListSig = tasksSig;
      const notifStatus = getNotificationStatus();
      const notifBannerHtml = notifStatus.supported
        ? `
          <div style="display:flex; align-items:center; justify-content:space-between; gap:6px; padding:7px 9px; border-radius:10px; border:2px solid ${notifStatus.enabled ? '#10B981' : '#F59E0B'}; background:${notifStatus.enabled ? '#ECFDF5' : '#FFFBEB'}; margin-bottom:8px;">
            <span style="font-size:11px; font-weight:700; color:${notifStatus.enabled ? '#065F46' : '#92400E'};">
              ${notifStatus.enabled ? '🔔 Đã bật thông báo khi có bài tập mới' : notifStatus.permission === 'denied' ? '🔕 Thông báo đang bị chặn ở trình duyệt' : '🔔 Bật thông báo để biết ngay khi Bố/Mẹ giao bài'}
            </span>
            <div style="display:flex; gap:4px; shrink:0;">
              <button type="button" class="btn btn-sm" style="padding:3px 8px; font-size:10.5px; background:${notifStatus.enabled ? '#475569' : '#0284C7'}; color:#FFF;" onclick="toggleTaskNotifications()">
                ${notifStatus.enabled ? '🔕 Tắt' : '🔔 Bật'}
              </button>
              ${notifStatus.enabled ? `<button type="button" class="btn btn-sm btn-primary" style="padding:3px 8px; font-size:10.5px;" onclick="window.B2KS?.sendTestNotification()">Thử</button>` : ''}
            </div>
          </div>
        `
        : '';
      body.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px;">
          <button type="button" class="btn btn-sm" style="background:#34495E;" onclick="switchSmartphoneView('home')">◀ Trang chủ</button>
          <b style="font-size:14px; color:#C0392B;">📋 Tasks & Đồng Đội</b>
          <span id="phone-tasks-points" class="points-pill">${me.points}⭐</span>
        </div>
        ${notifBannerHtml}
        <div id="phone-parent-task-creator" style="display:${isParent(me) ? 'block' : 'none'}; background:#FFF8E7; padding:9px; border:2px solid #2C3E50; border-radius:10px; margin-bottom:10px;">
          <div style="font-weight:700; font-size:12.5px; margin-bottom:6px;">➕ Giao việc / Đồng đội cho con</div>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:6px; margin-bottom:6px;">
            <select id="phone-task-type" onchange="togglePhoneHomeworkUpload()" style="padding:5px; border:2px solid #2C3E50; border-radius:6px; font-size:12px;">
              <option value="chore">🧹 Việc nhà</option>
              <option value="homework">📚 Bài tập</option>
              <option value="family_quest">🤝 Đồng đội</option>
            </select>
            <select id="phone-task-assignee" data-kids-sig="${escapeHtml(kidsSig)}" style="padding:5px; border:2px solid #2C3E50; border-radius:6px; font-size:12px;">
              ${kids.length > 0
                ? kids.map((kid) => `<option value="${kid.id}">${escapeHtml(kid.name)}</option>`).join('')
                : '<option value="">-- Chưa có bé --</option>'}
            </select>
          </div>
          <div style="display:flex; gap:6px; margin-bottom:6px;">
            <input type="text" id="phone-task-title" placeholder="Tên nhiệm vụ..." style="flex:1; padding:5px 7px; border:2px solid #2C3E50; border-radius:6px; font-size:12px;">
            <input type="number" id="phone-task-reward" value="20" min="5" max="100" style="width:62px; padding:5px; border:2px solid #2C3E50; border-radius:6px; font-size:12px;">
          </div>
          <div style="margin-bottom:6px;">
            <label style="font-size:11px; font-weight:700; color:#7E5109; display:block; margin-bottom:2px;">⏰ Hạn hoàn thành (tùy chọn):</label>
            <input type="datetime-local" id="phone-task-deadline" style="width:100%; padding:4px 6px; border:2px solid #2C3E50; border-radius:6px; font-size:11.5px; background:#FFF;">
          </div>
          <div id="phone-parent-file-group" style="display:none; margin-bottom:6px;">
            <input type="file" id="phone-task-parent-file" accept="image/*,.pdf,.doc,.docx,.txt" style="font-size:11px; width:100%;">
          </div>
          <button type="button" class="btn btn-primary btn-sm" style="width:100%;" onclick="createTaskFromSmartphone()">Giao nhiệm vụ ngay</button>
        </div>
        <div id="phone-tasks-list" style="flex:1; overflow-y:auto; display:flex; flex-direction:column; gap:8px;">
          ${tasksListHtml}
        </div>
      `;
      return;
    }

    if (smartphoneCurrentView === 'robot') {
      const kids = state.members.filter((m) => !isParent(m));
      const canEdit = isParent(me);
      const activeChild = canEdit
        ? (kids.find((k) => k.id === smartphoneRobotChildId) || kids[0] || null)
        : (isParent(me) ? null : me);
      if (activeChild && canEdit) smartphoneRobotChildId = activeChild.id;

      if (!activeChild) {
        body.setAttribute('data-phone-view', 'robot');
        body.innerHTML = `
          <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px;">
            <button type="button" class="btn btn-sm" style="background:#34495E;" onclick="switchSmartphoneView('home')">◀ Trang chủ</button>
            <b style="font-size:14px; color:#4338CA;">🤖 Robot Giúp Đỡ</b>
            <span></span>
          </div>
          <div style="background:#FEF3C7; border:2px solid #F59E0B; border-radius:12px; padding:12px; font-size:12px; color:#92400E;">
            Gia đình chưa có thành viên con để cấu hình Robot giúp đỡ.
          </div>
        `;
        return;
      }

      ensureMemberProps(activeChild);
      const rCfg = activeChild.helperRobot!;
      const nowMs = Date.now();
      const remListHtml =
        rCfg.reminders.length === 0
          ? `<div style="text-align:center; font-size:11.5px; color:#64748B; padding:8px;">Chưa có lịch nhắc nào — Robot đang nghỉ tại phòng riêng của ${escapeHtml(activeChild.name)}.</div>`
          : rCfg.reminders
              .slice()
              .sort((a, b) => a.startAt - b.startAt)
              .map((r) => {
                const isActiveNow = nowMs >= r.startAt && nowMs <= r.endAt;
                const isDone = nowMs > r.endAt;
                const statusBadge = isActiveNow
                  ? `<span class="tag" style="background:#DCFCE7; border-color:#16A34A; color:#166534; font-size:10px;">🟢 Đang chạy theo bé</span>`
                  : isDone
                    ? `<span class="tag" style="background:#F1F5F9; border-color:#94A3B8; color:#475569; font-size:10px;">✅ Đã qua</span>`
                    : `<span class="tag" style="background:#FEF3C7; border-color:#D97706; color:#92400E; font-size:10px;">⏳ Sắp tới</span>`;
                return `
                  <div style="background:#FFF; border:2px solid ${isActiveNow ? '#16A34A' : '#CBD5E1'}; border-radius:10px; padding:7px 9px; display:flex; justify-content:space-between; align-items:flex-start; gap:6px;">
                    <div style="min-width:0;">
                      <div style="font-weight:700; font-size:12px; color:#1E293B;">📢 ${escapeHtml(r.text)}</div>
                      <div style="font-size:10.5px; color:#475569; margin-top:2px;">🕒 ${formatTimestamp(r.startAt)} ➔ ${formatTimestamp(r.endAt)}</div>
                      <div style="margin-top:3px;">${statusBadge}</div>
                    </div>
                    ${canEdit ? `<button type="button" class="btn btn-sm btn-danger" style="padding:3px 7px;" onclick="deletePhoneRobotReminder('${activeChild.id}', '${r.id}')">🗑️</button>` : ''}
                  </div>
                `;
              })
              .join('');

      const remSig = `${activeChild.id}|${rCfg.skin}|${rCfg.updatedAt}|${rCfg.reminders.map((r) => `${r.id}:${nowMs >= r.startAt && nowMs <= r.endAt ? 1 : nowMs > r.endAt ? 2 : 0}`).join(',')}`;
      if (fromSync && body.getAttribute('data-phone-view') === 'robot' && body.getAttribute('data-robot-child') === activeChild.id) {
        const remContainer = document.getElementById('phone-robot-reminders-list');
        if (remContainer && lastPhoneRobotListSig !== remSig) {
          const prevScroll = remContainer.scrollTop;
          remContainer.innerHTML = remListHtml;
          remContainer.scrollTop = prevScroll;
          lastPhoneRobotListSig = remSig;
        }
        return;
      }

      body.setAttribute('data-phone-view', 'robot');
      body.setAttribute('data-robot-child', activeChild.id);
      lastPhoneRobotListSig = remSig;

      const childPills = canEdit
        ? `<div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:8px;">
            ${kids.map((k) => `<button type="button" class="btn btn-sm" style="background:${k.id === activeChild.id ? '#4F46E5' : '#E2E8F0'}; color:${k.id === activeChild.id ? '#FFF' : '#1E293B'};" onclick="selectPhoneRobotChild('${k.id}')">${k.role === 'Con trai' ? '👦' : '👧'} ${escapeHtml(k.name)}</button>`).join('')}
           </div>`
        : '';
      const skinGrid = ROBOT_SKIN_OPTIONS.map((sk) => {
        const selected = rCfg.skin === sk.id;
        return `
          <button type="button" ${canEdit ? `onclick="setPhoneRobotSkin('${activeChild.id}', '${sk.id}')"` : 'disabled'} style="padding:6px 4px; border-radius:10px; border:2px solid ${selected ? '#4F46E5' : '#CBD5E1'}; background:${selected ? '#EEF2FF' : '#FFF'}; cursor:${canEdit ? 'pointer' : 'default'}; text-align:center;">
            <div style="font-size:18px;">${sk.icon}</div>
            <div style="font-size:11px; font-weight:800; color:#1E293B;">${escapeHtml(sk.name)}</div>
          </button>
        `;
      }).join('');

      body.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px;">
          <button type="button" class="btn btn-sm" style="background:#34495E;" onclick="switchSmartphoneView('home')">◀ Trang chủ</button>
          <b style="font-size:14px; color:#4338CA;">🤖 Robot ${escapeHtml(activeChild.name)}</b>
          <span></span>
        </div>
        ${childPills}
        <div style="background:#FFF; border:2px solid #2C3E50; border-radius:12px; padding:8px; margin-bottom:8px;">
          <div style="font-size:11.5px; font-weight:700; color:#312E81; margin-bottom:5px;">🎨 Chọn giao diện Robot giúp đỡ:</div>
          <div style="display:grid; grid-template-columns:repeat(2, minmax(0, 1fr)); gap:6px;">${skinGrid}</div>
        </div>
        ${canEdit ? `
          <div style="background:#EEF2FF; border:2px solid #4F46E5; border-radius:12px; padding:8px; margin-bottom:8px;">
            <div style="font-size:11.5px; font-weight:700; color:#312E81; margin-bottom:4px;">➕ Đặt lịch nhắc nhở mới (Không trùng giờ):</div>
            <input type="text" id="phone-robot-text" maxlength="80" placeholder="VD: Con nhớ làm bài tập Toán nhé!" style="width:100%; padding:5px 7px; border:2px solid #2C3E50; border-radius:6px; font-size:12px; margin-bottom:5px;">
            <div style="display:grid; grid-template-columns:1fr 1fr; gap:5px; margin-bottom:5px;">
              <div>
                <label style="font-size:10px; font-weight:700; color:#312E81;">Bắt đầu:</label>
                <input type="datetime-local" id="phone-robot-start" style="width:100%; padding:3px 4px; border:1.5px solid #2C3E50; border-radius:6px; font-size:10.5px; background:#FFF;">
              </div>
              <div>
                <label style="font-size:10px; font-weight:700; color:#312E81;">Kết thúc:</label>
                <input type="datetime-local" id="phone-robot-end" style="width:100%; padding:3px 4px; border:1.5px solid #2C3E50; border-radius:6px; font-size:10.5px; background:#FFF;">
              </div>
            </div>
            <button type="button" class="btn btn-primary btn-sm" style="width:100%;" onclick="addPhoneRobotReminder('${activeChild.id}')">🤖 Lưu Lịch Nhắc Nhở</button>
          </div>
        ` : ''}
        <div id="phone-robot-reminders-list" style="flex:1; overflow-y:auto; display:flex; flex-direction:column; gap:6px;">
          ${remListHtml}
        </div>
      `;
      return;
    }

    if (smartphoneCurrentView === 'maps') {
      const worldLocState = getActiveWorldLocationsState();
      const currentTarget = getResolvedNavTarget();
      const resolvedLocs = resolveNeighborhoodLocations(worldLocState);
      const mapsStructSig = `${activeWorldBrand}|${currentTarget?.id || ''}|${resolvedLocs.map((l) => `${l.id}:${l.name}`).join(',')}`;

      // When syncing from Firebase, ONLY update distance labels & preserve scroll / selection!
      if (fromSync && body.getAttribute('data-phone-view') === 'maps' && lastPhoneMapsListSig === mapsStructSig) {
        resolvedLocs.forEach((loc) => {
          const distEl = body.querySelector(`[data-map-dist="${loc.id}"]`);
          if (distEl) {
            const ent = getLocationEntrancePos(loc);
            const distM = me.scene === 'neighborhood' ? Math.round(Math.hypot(me.x - ent.x, me.y - ent.y) / 10) : null;
            distEl.textContent = distM !== null ? `📏 Cách ${distM}m` : '🏘️ Ngoài khu phố';
          }
        });
        return;
      }

      const prevMapsList = document.getElementById('phone-maps-list');
      const prevMapsScroll = body.getAttribute('data-phone-view') === 'maps' && prevMapsList ? prevMapsList.scrollTop : 0;
      body.setAttribute('data-phone-view', 'maps');
      lastPhoneMapsListSig = mapsStructSig;

      const listHtml = resolvedLocs.map((loc) => {
        const ent = getLocationEntrancePos(loc);
        const distM = me.scene === 'neighborhood' ? Math.round(Math.hypot(me.x - ent.x, me.y - ent.y) / 10) : null;
        const isCurrent = currentTarget?.id === loc.id;
        return `
          <div style="background:${isCurrent ? '#ECFDF5' : '#FFFFFF'}; border:2px solid ${isCurrent ? '#16A34A' : '#2C3E50'}; border-radius:12px; padding:8px 10px; display:flex; justify-content:space-between; align-items:center; gap:8px;">
            <div style="min-width:0;">
              <div style="font-weight:700; font-size:12.5px; color:#1E293B; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${loc.icon} ${escapeHtml(loc.name)}</div>
              <div data-map-dist="${loc.id}" style="font-size:10.5px; color:#64748B;">${distM !== null ? `📏 Cách ${distM}m` : '🏘️ Ngoài khu phố'}</div>
            </div>
            ${isCurrent
              ? `<button type="button" class="btn btn-sm btn-danger" onclick="cancelNavigationTarget(); renderSmartphoneScreen()">✖ Hủy</button>`
              : `<button type="button" class="btn btn-sm btn-primary" onclick="setNavigationTarget('${loc.id}')">🧭 Đi tới</button>`}
          </div>
        `;
      }).join('');

      body.innerHTML = `
        <div style="display:flex; align-items:center; justify-content:space-between; margin-bottom:8px;">
          <button type="button" class="btn btn-sm" style="background:#34495E;" onclick="switchSmartphoneView('home')">◀ Trang chủ</button>
          <b style="font-size:14px; color:#0F766E;">🗺️ Chỉ Đường ${escapeHtml(activeWorldBrand)}</b>
          <span class="tag" style="background:#CCFBF1; font-size:10px;">Minimap</span>
        </div>
        ${currentTarget ? `
          <div style="background:#FEF3C7; border:2px solid #D97706; border-radius:10px; padding:8px 10px; margin-bottom:8px; display:flex; justify-content:space-between; align-items:center; gap:6px;">
            <div style="font-size:11.5px; font-weight:700; color:#92400E;">🧭 Đang chỉ đường tới:<br>${currentTarget.icon} ${escapeHtml(currentTarget.name)}</div>
            <button type="button" class="btn btn-sm btn-danger" onclick="cancelNavigationTarget(); renderSmartphoneScreen()">❌ Hủy</button>
          </div>
        ` : `
          <div style="background:#E0F2FE; border:1.5px solid #0284C7; border-radius:10px; padding:7px 9px; margin-bottom:8px; font-size:11.5px; color:#0369A1;">
            💡 Chọn địa điểm bên dưới để hiện <b>mũi tên chỉ đường</b> trên Minimap góc phải!
          </div>
        `}
        <div id="phone-maps-list" style="flex:1; overflow-y:auto; display:flex; flex-direction:column; gap:7px; padding-right:2px;">
          ${listHtml}
        </div>
      `;
      if (prevMapsScroll > 0) {
        const nextMapsList = document.getElementById('phone-maps-list');
        if (nextMapsList) nextMapsList.scrollTop = prevMapsScroll;
      }
    }
  }

  function renderDiningFoodPuzzle() {
    const body = document.getElementById('dining-puzzle-body');
    if (!body || !activeFoodPuzzle) return;
    const { item, hiddenSet, eatStatus } = activeFoodPuzzle;
    let statusBanner = '';
    if (eatStatus.isParent) statusBanner = `<div class="tag" style="background:#D6EAF8; margin-bottom:8px;">👑 Chế độ Bố/Mẹ: Giải đố vui cùng con</div>`;
    else if (eatStatus.canEarn) statusBanner = `<div class="tag" style="background:#D4EDDA; color:#145A32; margin-bottom:8px;">⭐ Hoàn thành đúng nhận +2⭐ (Lượt ${eatStatus.count + 1}/${eatStatus.maxPerDay} hôm nay)</div>`;
    else if (eatStatus.capped) statusBanner = `<div class="tag" style="background:#FADBD8; color:#922B21; margin-bottom:8px;">🍽️ Đã nhận đủ ${eatStatus.maxPerDay}/${eatStatus.maxPerDay} lượt điểm ăn cơm hôm nay!</div>`;
    else statusBanner = `<div class="tag" style="background:#FEF9E7; color:#7E5109; margin-bottom:8px;">⏳ Chờ ${Math.max(1, Math.ceil(eatStatus.remainMs / 60000))} phút nữa để nhận sao tiếp!</div>`;

    const slotsHtml = item.word
      .split('')
      .map((ch: string, idx: number) =>
        !hiddenSet.has(idx)
          ? `<span class="puzzle-letter-slot">${ch}</span>`
          : `<input type="text" maxlength="1" class="puzzle-letter-slot missing" id="food-slot-${idx}" oninput="handleFoodPuzzleSlotInput(${idx}, this)" onkeydown="handleFoodPuzzleSlotKeydown(event, ${idx})" style="text-align:center; padding:0; outline:none;">`
      )
      .join('');

    body.innerHTML = `
      ${statusBanner}
      <div style="background:#FFF8E7; border:2.5px solid #2C3E50; border-radius:16px; padding:14px; margin-bottom:12px;">
        <div style="font-size:74px; line-height:1.1;">${item.emoji}</div>
        <div style="font-size:13px; color:#7E5109; font-weight:600; margin-top:6px;">💡 Gợi ý: ${item.hint}</div>
      </div>
      <div style="font-weight:700; font-size:14px; color:#2C3E50; margin-bottom:8px;">Điền các chữ cái tiếng Anh còn thiếu:</div>
      <div style="display:flex; gap:5px; justify-content:center; flex-wrap:wrap; margin-bottom:14px;">${slotsHtml}</div>
      <div id="dining-puzzle-feedback" style="min-height:22px; font-size:13px; font-weight:700; margin-bottom:10px;"></div>
      <div style="display:flex; gap:8px; justify-content:center;">
        <button type="button" class="btn btn-accent" onclick="openDiningFoodPuzzleModal()">🔄 Đổi món khác</button>
        <button type="button" class="btn btn-primary" onclick="submitDiningFoodPuzzle()">✅ Kiểm tra & Ăn cơm</button>
      </div>
    `;
    const firstEl = document.getElementById(`food-slot-${activeFoodPuzzle.hiddenIndices[0]}`);
    if (firstEl) setTimeout(() => firstEl.focus(), 50);
  }

  function renderChatLog() {
    const list = document.getElementById('chat-log-list');
    if (!list) return;
    list.innerHTML = state.chatHistory
      .map(
        (m) => `<div style="padding:4px 8px; border-radius:6px; background:${m.isEng ? '#D4EDDA' : '#F1F5F9'};"><b>${escapeHtml(m.sender)}:</b> ${escapeHtml(m.text)} ${m.isEng ? '<b style="color:#28A745;">(+5⭐ EN)</b>' : ''}</div>`
      )
      .join('');
    list.scrollTop = list.scrollHeight;
  }

  /* ==================== 17. GLOBAL WINDOW & REACT BRIDGE BINDINGS ==================== */
  function selectMemberById(memberId: string) {
    if (guardRestrictedWhileVisiting('Đổi nhân vật')) return;
    AudioEngine.playClick();
    controller3d?.clearTapTarget();
    exitVehicleOnSceneOrMemberChange(getCurrentUser());
    state.currentUserId = memberId;
    const nextCur = getCurrentUser();
    if (nextCur) nextCur.isDrivingVehicle = false;
    syncParkedSlotVehiclesForCurrentUser(nextCur, true);
    if (!isActiveDemoNeighborhood()) {
      deviceConfig.currentMemberId = memberId;
      saveDeviceConfig();
    }
    const menu = document.getElementById('member-dropdown-menu');
    if (menu) menu.classList.remove('open');
    lastHudSignature = '';
    syncSeenTasksBaseline();
    updateNotificationHudUI();
    syncPrivateRoomToolbar();
    updateHUD();
    saveGame();
    pullFromFirebase();
    showToast(`👤 Đang điều khiển: ${getCurrentUser().name}`);
  }

  function openSmartphoneModal(initialView: 'home' | 'messenger' | 'tasks' | 'maps' = 'home') {
    AudioEngine.init();
    AudioEngine.playClick();
    pruneExpiredFamilyMessages();
    smartphoneCurrentView = initialView;
    smartphoneChannelMenuOpen = false;
    const modal = document.getElementById('smartphone-modal');
    if (modal) modal.style.display = 'flex';
    renderSmartphoneScreen();
    if (initialView === 'messenger' && !isVisitingWorld() && phoneSelectedRemoteSlug) {
      fetchRemoteNeighborhoodMessages(phoneSelectedRemoteSlug);
    }
  }

  function renderPetShopModal() {
    const user = getCurrentUser();
    ensureMemberProps(user);
    const brand = (state.familyName || 'B2KS').trim() || 'B2KS';
    const ptsPill = document.getElementById('pet-shop-points-pill');
    if (ptsPill) ptsPill.textContent = `${user.points}⭐`;

    const isHudCollection = petModalMode === 'hud_collection';
    if (isHudCollection) petShopTab = 'my_pets';

    const titleEl = document.getElementById('pet-modal-title');
    if (titleEl) {
      titleEl.textContent = isHudCollection
        ? '🐾 Thú Cưng Đồng Hành & Bộ Sưu Tập'
        : `🐾 Cửa Hàng & Chăm Sóc Thú Cưng ${brand}`;
    }
    const npcBanner = document.getElementById('pet-shop-npc-banner');
    if (npcBanner) npcBanner.style.display = isHudCollection ? 'none' : 'flex';
    const hudBanner = document.getElementById('pet-hud-guide-banner');
    if (hudBanner) hudBanner.style.display = isHudCollection ? 'flex' : 'none';
    const tabsBar = document.getElementById('pet-shop-tabs');
    if (tabsBar) tabsBar.style.display = isHudCollection ? 'none' : 'flex';

    (['eggs', 'food', 'accessories', 'my_pets'] as const).forEach((t) => {
      const btn = document.getElementById(`pet-tab-${t}`);
      if (btn) btn.style.background = petShopTab === t ? '#D97706' : '#64748B';
    });

    const body = document.getElementById('pet-shop-body');
    if (!body) return;

    if (!isHudCollection && petShopTab === 'eggs') {
      body.innerHTML = `
        <div style="background:#FFFBEB; border:1.5px solid #F59E0B; border-radius:10px; padding:7px 10px; margin-bottom:10px; font-size:11.5px; color:#92400E;">
          🎲 <b>Tỉ lệ nở ngẫu nhiên:</b> Giới tính (50% ♂️ / 50% ♀️) • Màu hiếm (${PET_VARIANT_DEFS.map((v) => `${v.label} ${v.chancePercent}%`).join(' • ')})<br>
          ⏳ <b>Cơ chế Độ No:</b> Chỉ giảm nhẹ khi đang Đồng hành ngoài map. Khi <b>Độ no &gt; 0%</b> mới kích hoạt +Tốc độ &amp; +Sao thưởng!
        </div>
        <div class="grid-2">${PET_SPECIES.map((sp) => {
          const s1 = sp.stages[1];
          const s4 = sp.stages[4];
          return `
            <div class="card-item" style="background:linear-gradient(180deg,#FFFFFF 0%, ${sp.accentColor} 100%); border-color:${sp.primaryColor};">
              <div style="display:flex; gap:10px; align-items:center;">
                <div style="flex-shrink:0; background:#FFF; border-radius:12px; padding:4px; border:2px solid ${sp.primaryColor};">${renderPetArtSVG(sp.id, 0, 58)}</div>
                <div style="min-width:0;">
                  <b style="font-size:14px; color:#1E293B;">${escapeHtml(sp.eggName)}</b>
                  <div style="font-size:11px; color:${sp.primaryColor}; font-weight:700;">➔ Nở thành: ${escapeHtml(sp.name)}</div>
                  <div style="font-size:11px; color:#475569; margin-top:2px;">${escapeHtml(sp.statLabel)}</div>
                </div>
              </div>
              <div style="font-size:11.5px; color:#334155;">${escapeHtml(sp.desc)}</div>
              <div style="background:rgba(255,255,255,0.85); border-radius:8px; padding:5px 7px; font-size:10.5px; color:#475569;">
                • GĐ1: +${s1.speedBonus} Tốc độ, +${s1.starBonus}⭐<br>
                • GĐ4 (${escapeHtml(s4.title)}): <b>+${s4.speedBonus} Tốc độ, +${s4.starBonus}⭐</b><br>
                • ⏳ Giảm độ no khi đi cùng: <b>-${sp.hungerDecayPerMin}%/phút</b>
              </div>
              <div style="display:flex; justify-content:space-between; align-items:center; margin-top:4px;">
                <span class="points-pill" style="font-size:12.5px;">⭐ ${sp.eggPrice}</span>
                <button type="button" class="btn btn-sm btn-primary" onclick="buyPetEgg('${sp.id}')">🥚 Đổi Điểm Nhận Trứng</button>
              </div>
            </div>
          `;
        }).join('')}</div>`;
      return;
    }

    if (!isHudCollection && petShopTab === 'food') {
      const foodInv = user.petFoodInventory || {};
      body.innerHTML = `<div class="grid-2">${PET_FOOD_CATALOG.map((fd) => {
        const count = foodInv[fd.id] || 0;
        return `
          <div class="card-item" style="background:#FFF;">
            <div style="display:flex; gap:10px; align-items:center;">
              <div style="font-size:36px; background:#FEF3C7; width:56px; height:56px; border-radius:12px; border:2px solid #F59E0B; display:flex; align-items:center; justify-content:center;">${fd.icon}</div>
              <div>
                <b style="font-size:14px;">${escapeHtml(fd.name)}</b>
                <div style="font-size:11.5px; color:#059669; font-weight:700;">+${fd.xpGain} XP • +${fd.hungerGain}% No bụng</div>
                <div style="font-size:11px; color:#64748B; margin-top:2px;">Trong túi: <b>${count}</b> phần</div>
              </div>
            </div>
            <div style="font-size:11.5px; color:#475569;">${escapeHtml(fd.desc)}</div>
            <div style="display:flex; justify-content:space-between; align-items:center;">
              <span class="points-pill">⭐ ${fd.price}</span>
              <button type="button" class="btn btn-sm btn-accent" onclick="buyPetFood('${fd.id}')">🛒 Mua Thức Ăn</button>
            </div>
          </div>
        `;
      }).join('')}</div>`;
      return;
    }

    if (!isHudCollection && petShopTab === 'accessories') {
      const ownedAccs = user.petAccessories || [];
      body.innerHTML = `
        <div style="background:#FDF2F8; border:1.5px solid #EC4899; border-radius:10px; padding:7px 10px; margin-bottom:10px; font-size:11.5px; color:#9D174D;">
          🎀 Mua phụ kiện một lần để mặc cho bất kỳ thú cưng đã nở nào trong <b>Bộ Sưu Tập</b> của bạn!
        </div>
        <div class="grid-2">${PET_ACCESSORY_CATALOG.map((acc) => {
          const isOwned = ownedAccs.includes(acc.id);
          return `
            <div class="card-item" style="background:${isOwned ? '#F0FDF4' : '#FFF'}; border-color:${isOwned ? '#16A34A' : '#2C3E50'};">
              <div style="display:flex; gap:10px; align-items:center;">
                <div style="font-size:34px; background:#FCE7F3; width:54px; height:54px; border-radius:12px; border:2px solid #EC4899; display:flex; align-items:center; justify-content:center;">${acc.icon}</div>
                <div>
                  <b style="font-size:14px;">${escapeHtml(acc.name)}</b>
                  <div style="font-size:11px; color:#64748B; margin-top:2px;">${escapeHtml(acc.desc)}</div>
                </div>
              </div>
              <div style="display:flex; justify-content:space-between; align-items:center; margin-top:4px;">
                <span class="points-pill">⭐ ${acc.price}</span>
                ${isOwned
                  ? '<span class="tag" style="background:#DCFCE7; color:#15803D; border-color:#16A34A;">✅ Đã sở hữu (Vào Bộ Sưu Tập để đeo)</span>'
                  : `<button type="button" class="btn btn-sm btn-primary" onclick="buyPetAccessory('${acc.id}')">🛍️ Mua Phụ Kiện</button>`}
              </div>
            </div>
          `;
        }).join('')}</div>
      `;
      return;
    }

    // Tab: my_pets (Collection, Rename, Variant & Gender, Egg Hatching, Feeding, Accessories, Companion Toggle)
    const pets = user.pets || [];
    const foodInv = user.petFoodInventory || {};
    const ownedAccs = user.petAccessories || [];
    const foodChips = PET_FOOD_CATALOG.map((fd) => `${fd.icon} ${fd.name}: <b>${foodInv[fd.id] || 0}</b>`).join(' · ');

    if (pets.length === 0) {
      body.innerHTML = `
        <div style="text-align:center; background:#FFF; border:2.5px dashed #F59E0B; border-radius:14px; padding:24px 16px;">
          <div style="font-size:40px;">🥚🐾</div>
          <div style="font-weight:700; font-size:15px; color:#92400E; margin-top:6px;">Bạn chưa có Quả Trứng hay Thú Cưng nào!</div>
          <div style="font-size:12.5px; color:#64748B; margin:6px 0 12px;">Hãy làm nhiệm vụ chăm chỉ và ghé <b>🐾 Cửa Hàng Thú Cưng ${escapeHtml(brand)}</b> trên bản đồ để đổi sao lấy trứng nhé!</div>
          ${isHudCollection
            ? '<button type="button" class="btn btn-accent" onclick="navigateToPetShopFromHud()">🧭 Chỉ đường tới Cửa Hàng Thú Cưng</button>'
            : '<button type="button" class="btn btn-primary" onclick="switchPetShopTab(\'eggs\')">🥚 Xem Cửa Hàng Trứng</button>'}
        </div>
      `;
      return;
    }

    body.innerHTML = `
      <div style="background:#ECFDF5; border:1.5px solid #10B981; border-radius:10px; padding:7px 10px; margin-bottom:8px; font-size:11.5px; color:#065F46;">
        🐾 <b>Quy tắc Thú Cưng:</b> Chỉ khi chọn <b>Đồng Hành</b> và <b>Độ no &gt; 0%</b> thì bạn mới nhận được <b>+Tốc độ</b> &amp; <b>+Sao thưởng</b> (làm việc nhà, bài tập, đồng đội, Tiếng Anh, ăn, ngủ, đọc truyện). Độ no giảm chậm khi đi cùng chủ — nếu về <b>0%</b> thú sẽ báo đói &amp; tạm ngưng thưởng đến khi được cho ăn!
      </div>
      <div style="background:#FFF; border:2px solid #F59E0B; border-radius:10px; padding:7px 10px; margin-bottom:10px; font-size:11.5px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
        <span>🍖 <b>Thức ăn trong túi:</b> ${foodChips}</span>
        ${isHudCollection
          ? `<span style="font-size:11px; color:#B45309; font-weight:700;">Mua thức ăn & phụ kiện tại Cửa Hàng Thú Cưng ${escapeHtml(brand)}</span>`
          : '<button type="button" class="btn btn-sm btn-accent" onclick="switchPetShopTab(\'food\')">➕ Mua thêm</button>'}
      </div>
      <div class="grid-2">
        ${pets.map((pet) => {
          const sp = getPetSpecies(pet.speciesId);
          const stageDef = sp.stages.find((s) => s.stage === pet.stage) || sp.stages[0];
          const isEquipped = user.activePetId === pet.id;
          const nextReq = pet.hatched ? getNextStageRequirement(sp, pet.stage) : null;
          const variantDef = getPetVariantDef(pet.variant);
          const genderLabel = pet.gender === 'male' ? '♂️ Đực' : '♀️ Cái';
          const genderColor = pet.gender === 'male' ? '#0284C7' : '#DB2777';
          const equippedAcc = getPetAccessoryDef(pet.accessoryId);
          const xpText = nextReq
            ? `XP: <b>${pet.xp}/${nextReq.minXp}</b> (Lên ${escapeHtml(nextReq.nextStageTitle)})`
            : `XP: <b>${pet.xp}</b> (👑 Cấp Tối Thượng!)`;
          const isHungry = pet.hatched && (pet.hunger || 0) <= 0;

          let actionHtml = '';
          if (!pet.hatched) {
            actionHtml = pet.hatchProgress >= 100
              ? `<button type="button" class="btn btn-sm btn-primary" style="width:100%;" onclick="hatchOwnedPet('${pet.id}')">🐣 NỞ TRỨNG NGAY!</button>`
              : `<button type="button" class="btn btn-sm btn-accent" style="width:100%;" onclick="warmPetEgg('${pet.id}')">🔥 Ủ Ấm Trứng (+35% tiến độ)</button>`;
          } else {
            const feedBtns = PET_FOOD_CATALOG.map((fd) => {
              const cnt = foodInv[fd.id] || 0;
              return `<button type="button" class="btn btn-sm" style="background:${cnt > 0 ? '#10B981' : '#CBD5E1'}; color:${cnt > 0 ? '#FFF' : '#475569'}; font-size:11px;" ${cnt > 0 ? '' : 'disabled'} onclick="feedOwnedPet('${pet.id}', '${fd.id}')">${fd.icon} Cho ăn (${cnt})</button>`;
            }).join('');
            const accButtons =
              ownedAccs.length > 0
                ? `<div style="display:flex; gap:4px; align-items:center; flex-wrap:wrap; margin-top:2px;">
                     <span style="font-size:10.5px; color:#64748B; font-weight:700;">🎀 Đeo:</span>
                     <button type="button" class="btn btn-sm" style="padding:2px 6px; font-size:10.5px; background:${!pet.accessoryId ? '#1E293B' : '#E2E8F0'}; color:${!pet.accessoryId ? '#FFF' : '#334155'};" onclick="equipPetAccessory('${pet.id}', '')">Bỏ</button>
                     ${ownedAccs.map((aid) => {
                       const ad = getPetAccessoryDef(aid);
                       if (!ad) return '';
                       const on = pet.accessoryId === aid;
                       return `<button type="button" class="btn btn-sm" title="${escapeHtml(ad.name)}" style="padding:2px 6px; font-size:11px; background:${on ? '#DB2777' : '#FCE7F3'}; color:${on ? '#FFF' : '#831843'};" onclick="equipPetAccessory('${pet.id}', '${aid}')">${ad.icon}</button>`;
                     }).join('')}
                   </div>`
                : `<div style="font-size:10px; color:#94A3B8;">🎀 Ghé tab Phụ Kiện tại Cửa Hàng để làm đẹp cho bé!</div>`;
            actionHtml = `<div style="display:flex; gap:4px; flex-wrap:wrap;">${feedBtns}</div>${accButtons}`;
          }

          return `
            <div class="card-item" style="background:${isEquipped ? '#FFFBEB' : '#FFF'}; border-color:${isHungry ? '#E11D48' : isEquipped ? '#D97706' : '#2C3E50'};">
              <div style="display:flex; gap:10px; align-items:center;">
                <div style="flex-shrink:0; background:${sp.accentColor}; border-radius:12px; padding:4px; border:2px solid ${sp.primaryColor};">
                  ${renderPetArtSVG(sp.id, pet.stage, 64, { variant: pet.variant, gender: pet.gender, accessoryId: pet.accessoryId })}
                </div>
                <div style="min-width:0; flex:1;">
                  <div style="display:flex; align-items:center; gap:4px; flex-wrap:wrap; margin-bottom:3px;">
                    <input type="text" id="pet-name-input-${pet.id}" value="${escapeHtml(pet.nickname)}" maxlength="20" style="width:112px; font-size:13px; font-weight:700; padding:2px 6px; border:1.5px solid #CBD5E1; border-radius:6px; color:#0F172A;" />
                    <button type="button" class="btn btn-sm" style="padding:2px 6px; font-size:10.5px; background:#0284C7;" onclick="renameOwnedPet('${pet.id}')" title="Lưu tên thú cưng">✏️</button>
                    <span class="tag" style="background:${sp.accentColor}; color:#1E293B; border-color:${sp.primaryColor};">${getPetStageBadgeLabel(pet.stage)}</span>
                  </div>
                  <div style="font-size:11.5px; font-weight:700; color:${sp.primaryColor}; margin-top:2px;">${escapeHtml(stageDef.title)} ${pet.hatched ? `• Lv.${pet.level}` : ''}</div>
                  ${pet.hatched ? `
                    <div style="display:flex; gap:4px; flex-wrap:wrap; margin-top:3px;">
                      <span class="tag" style="font-size:10px; background:#F8FAFC; color:${genderColor}; border-color:${genderColor};">${genderLabel}</span>
                      <span class="tag" style="font-size:10px; background:#FFF; color:${variantDef.badgeColor}; border-color:${variantDef.badgeColor};">🎨 ${escapeHtml(variantDef.label)}</span>
                      ${equippedAcc ? `<span class="tag" style="font-size:10px; background:#FCE7F3; color:#9D174D; border-color:#EC4899;">${equippedAcc.icon}</span>` : ''}
                    </div>
                    <div style="font-size:11px; color:${isHungry ? '#BE123C' : '#334155'}; margin-top:2px; font-weight:${isHungry ? '700' : '400'};">
                      ${isHungry ? '⏸️ Tạm ngưng (+0 Tốc độ, +0⭐ do Đói)' : `⚡ +${stageDef.speedBonus} Tốc độ | ⭐ +${stageDef.starBonus} Sao ${isEquipped ? '(Đang kích hoạt)' : '(Chọn Đồng Hành để bật)'}`}
                    </div>
                    <div style="font-size:10.5px; color:#64748B;">${xpText}</div>
                    <div style="font-size:10.5px; color:${isHungry ? '#E11D48' : '#059669'}; font-weight:700;">
                      ${isHungry ? '❗ ĐÓI BỤNG (0%) — Hãy cho ăn ngay!' : `😋 Độ no: ${Math.round(pet.hunger)}% (-${sp.hungerDecayPerMin}%/p khi đi cùng)`}
                    </div>
                  ` : `
                    <div style="font-size:11px; color:#B45309; margin-top:3px;">🔥 Độ ấm ấp nở: <b>${Math.round(pet.hatchProgress)}%</b></div>
                    <div style="height:8px; background:#E2E8F0; border-radius:99px; overflow:hidden; margin-top:3px; border:1px solid #CBD5E1;">
                      <div style="height:100%; width:${Math.min(100, pet.hatchProgress)}%; background:linear-gradient(90deg,#F59E0B,#EC4899);"></div>
                    </div>
                  `}
                </div>
              </div>
              <div style="display:flex; flex-direction:column; gap:6px; margin-top:4px;">
                ${actionHtml}
                <button type="button" class="btn btn-sm ${isEquipped ? 'btn-purple' : ''}" style="${isEquipped ? '' : 'background:#475569;'}" onclick="equipOwnedPet('${pet.id}')">
                  ${isEquipped ? '✨ Đang Đồng Hành (Bấm để cất)' : '🐾 Chọn Đồng Hành'}
                </button>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function exitPrivateRoomToHallway() {
    const user = getCurrentUser();
    const roomId = user.privateRoomId || activePrivateRoomId;
    const room = getHouseRooms().find((r) => r.id === roomId);
    controller3d?.clearTapTarget();
    exitVehicleOnSceneOrMemberChange(user);
    user.scene = 'house';
    user.privateRoomId = null;
    activePrivateRoomId = null;
    if (room) {
      user.x = room.doorSide === 'right' ? 525 : 595;
      user.y = room.y + room.h - 45;
      user.dir = room.doorSide === 'right' ? 'right' : 'left';
    } else {
      user.x = 560;
      user.y = 450;
    }
    AudioEngine.playClick();
    showToast('🚪 Bạn đã ra hành lang cầu thang!');
    syncPrivateRoomToolbar();
    updateHUD();
    saveGame();
  }

  function enterPrivateRoomScene(room: HouseRoomDef) {
    const user = getCurrentUser();
    controller3d?.clearTapTarget();
    exitVehicleOnSceneOrMemberChange(user);
    activePrivateRoomId = room.id;
    user.scene = 'private_room';
    user.privateRoomId = room.id;
    user.x = room.doorSide === 'right' ? PRIVATE_ROOM_WORLD.width - 58 : 58;
    user.y = 310;
    user.dir = room.doorSide === 'right' ? 'left' : 'right';
    AudioEngine.playSuccess();
    showToast(`🚪 Bạn đã bước vào ${room.name}!`);
    syncPrivateRoomToolbar();
    updateHUD();
    saveGame();
  }

  function renderPrivateRoomSlotBar(overviewMode = false) {
    const user = getCurrentUser();
    const room = getActivePrivateRoom();
    if (!room) return;
    const owner = (room.ownerIds && state.members.find((m) => m.id === room.ownerIds[0])) || user;
    ensureMemberProps(owner);
    if (!owner.roomSlots) owner.roomSlots = {};
    if (!owner.roomSlotSpecs) owner.roomSlotSpecs = {};
    const titleEl = document.getElementById('slot-picker-title');
    const instrEl = document.getElementById('pr-slot-instruction');
    const bar = document.getElementById('pr-slot-items-bar');
    if (!bar) return;

    if (overviewMode) {
      const placedTotal = ROOM_DECOR_SLOTS.filter((s) => Boolean(owner.roomSlots![s.id])).length;
      if (titleEl) titleEl.innerText = `📌 ${ROOM_DECOR_SLOTS.length} Vị Trí Trang Trí (${placedTotal}/${ROOM_DECOR_SLOTS.length})`;
      if (instrEl) {
        instrEl.innerHTML = `Chọn vị trí để trang trí hoặc bấm <b>🎒 Cất vào túi</b> để thu hồi vật phẩm về Túi đồ:`;
      }
      bar.innerHTML = ROOM_DECOR_SLOTS.map((slot) => {
        const placedId = owner.roomSlots![slot.id];
        const placedCat = placedId ? findAnyCatalogItem(placedId) : null;
        return `
          <div style="display:flex; align-items:center; justify-content:space-between; gap:8px; width:100%; padding:7px 10px; border-radius:10px; border:2px solid ${placedId ? '#0D9488' : '#CBD5E1'}; background:${placedId ? '#F0FDFA' : '#F8FAFC'};">
            <div style="display:flex; align-items:center; gap:8px; min-width:0; flex:1;">
              ${placedId
                ? `<div style="flex-shrink:0; width:34px; height:34px; display:flex; align-items:center; justify-content:center; background:#FFF; border-radius:8px; border:1px solid #99F6E4;">${renderItemIllustrationSVG(placedId, 30, findAnyCatalogItem)}</div>`
                : `<div style="flex-shrink:0; width:34px; height:34px; display:flex; align-items:center; justify-content:center; background:#E2E8F0; border-radius:8px; font-size:16px;">📍</div>`}
              <div style="min-width:0;">
                <div style="font-weight:700; font-size:12px; color:#0F172A;">${escapeHtml(slot.label)}</div>
                <div style="font-size:11px; color:${placedId ? '#0F766E' : '#64748B'}; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                  ${placedId ? escapeHtml(placedCat?.name || placedId) : 'Còn trống'}
                </div>
              </div>
            </div>
            <div style="display:flex; gap:4px; flex-shrink:0;">
              ${placedId ? `<button type="button" class="btn btn-sm btn-danger" onclick="pickupDecorFromRoomSlot('${slot.id}', true)">🎒 Cất vào túi</button>` : ''}
              <button type="button" class="btn btn-sm btn-accent" onclick="selectRoomSlotAndOpenPicker('${slot.id}')">${placedId ? 'Đổi' : 'Đặt đồ'}</button>
            </div>
          </div>
        `;
      }).join('');
      return;
    }

    const slotDef = ROOM_DECOR_SLOTS.find((s) => s.id === selectedRoomSlotId) || ROOM_DECOR_SLOTS[0];
    const currentAssignedId = owner.roomSlots[slotDef.id] || null;
    const currentAssignedCat = currentAssignedId ? findAnyCatalogItem(currentAssignedId) : null;
    if (titleEl) titleEl.innerText = `📌 ${slotDef.label}`;
    if (instrEl) {
      instrEl.innerHTML = `Chọn vật phẩm từ túi đồ để đặt tại <b style="color:#E67E22;">${slotDef.label}</b> (số lượng trong túi sẽ giảm 1 khi đặt):`;
    }

    let html = '';
    if (currentAssignedId) {
      html += `
        <div style="width:100%; background:#F0FDFA; border:2px solid #0D9488; border-radius:10px; padding:8px 10px; display:flex; align-items:center; justify-content:space-between; gap:8px; margin-bottom:4px;">
          <div style="display:flex; align-items:center; gap:8px; min-width:0;">
            <div style="flex-shrink:0;">${renderItemIllustrationSVG(currentAssignedId, 34, findAnyCatalogItem)}</div>
            <div style="min-width:0;">
              <div style="font-size:10.5px; color:#0F766E; font-weight:700;">Đang đặt tại đây:</div>
              <div style="font-weight:700; font-size:12.5px; color:#0F172A; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${escapeHtml(currentAssignedCat?.name || currentAssignedId)}</div>
            </div>
          </div>
          <button type="button" class="btn btn-sm btn-danger" style="flex-shrink:0;" onclick="pickupDecorFromRoomSlot('${slotDef.id}', false)">🎒 Cất lại vào túi</button>
        </div>
      `;
    }

    const groupedShop = new Map<string, { item: any; count: number }>();
    owner.inventory.forEach((id) => {
      const cat = SHOP_CATALOG.find((i) => i.id === id && i.category === 'decor');
      if (!cat) return;
      const prev = groupedShop.get(id);
      if (prev) prev.count += 1;
      else groupedShop.set(id, { item: cat, count: 1 });
    });
    const ownedDecors: Array<{ item: any; count: number }> = [
      ...Array.from(groupedShop.values()),
      ...(owner.customLabItems || []).map((lab) => ({ item: lab, count: 1 }))
    ];

    if (ownedDecors.length === 0) {
      html += `<span style="font-size:12.5px; color:#666;">Túi đồ chưa có vật phẩm trang trí. Hãy mua tại <b>🏪 Siêu thị</b> hoặc chế tạo ở <b>🧪 Phòng Thí Nghiệm</b>!</span>`;
    } else {
      html += ownedDecors
        .map(({ item: d, count }) => {
          const sizeTag = d.labSpec?.sizeTier ? LAB_SIZE_TIERS[d.labSpec.sizeTier as LabSizeTier]?.label : '';
          return `
            <button type="button" onclick="assignDecorToRoomSlot('${d.id}')" style="display:flex; align-items:center; gap:8px; width:100%; text-align:left; padding:7px 10px; border-radius:10px; border:2px solid #2C3E50; background:#FFFFFF; cursor:pointer;">
              <div style="flex-shrink:0; width:38px; height:38px; display:flex; align-items:center; justify-content:center; background:#F8FAFC; border-radius:8px; border:1px solid #CBD5E1;">
                ${renderItemIllustrationSVG(d.id, 34, findAnyCatalogItem)}
              </div>
              <div style="flex:1; min-width:0;">
                <div style="font-weight:700; font-size:12.5px; color:#1E293B; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">
                  ${escapeHtml(d.name)} ${count > 1 ? `<span style="color:#0284C7;">(x${count})</span>` : ''}
                </div>
                ${sizeTag ? `<div style="font-size:10.5px; color:#0284C7; font-weight:700;">📏 Cỡ: ${sizeTag}</div>` : ''}
              </div>
              <span style="font-size:11px; font-weight:700; color:#0D9488; flex-shrink:0;">+ Đặt</span>
            </button>
          `;
        })
        .join('');
    }
    bar.innerHTML = html;
  }

  // Expose all legacy inline HTML handlers to window
  const w = window as unknown as Record<string, any>;
  w.openModal = openModal;
  w.openTasksModal = () => openModal('tasks-modal');
  w.closeModal = closeModal;
  w.openReactModal = openReactModal;
  w.toggleMinimapCollapsed = (nextState?: boolean) => {
    AudioEngine.playClick();
    minimapCollapsed = typeof nextState === 'boolean' ? nextState : !minimapCollapsed;
    try {
      localStorage.setItem('b2ks_minimap_collapsed', minimapCollapsed ? '1' : '0');
    } catch {
      // ignore
    }
  };
  w.toggleMinimapMode = () => {
    AudioEngine.playClick();
    minimapOrientMode = minimapOrientMode === 'camera' ? 'heading' : 'camera';
    try {
      localStorage.setItem('b2ks_minimap_mode', minimapOrientMode);
    } catch {
      // ignore
    }
    syncMinimapToolbarUI();
    showToast(
      minimapOrientMode === 'camera'
        ? '🎥 Minimap: Khớp đúng góc nhìn 3D ngoài map lớn'
        : '🧭 Minimap: Xoay bản đồ theo hướng nhân vật'
    );
  };
  w.zoomMinimap = (deltaStep: number) => {
    AudioEngine.playClick();
    minimapZoomIdx = Math.max(0, Math.min(MINIMAP_ZOOM_STEPS.length - 1, minimapZoomIdx + deltaStep));
    try {
      localStorage.setItem('b2ks_minimap_zoom_idx', String(minimapZoomIdx));
    } catch {
      // ignore
    }
    syncMinimapToolbarUI();
  };
  w.startAudioOnce = () => AudioEngine.init();
  w.toggleAudio = () => {
    AudioEngine.toggleMute();
  };
  w.changeZoom = (delta: number) => {
    AudioEngine.playClick();
    zoomLevel = Math.max(0.55, Math.min(2.2, +(zoomLevel + delta).toFixed(2)));
    controller3d?.setZoom(zoomLevel);
    const btn = document.getElementById('zoom-level-btn');
    if (btn) btn.innerText = `${Math.round(zoomLevel * 100)}%`;
  };
  w.resetZoom = () => {
    AudioEngine.playClick();
    zoomLevel = 1.0;
    controller3d?.setZoom(1.0);
    const btn = document.getElementById('zoom-level-btn');
    if (btn) btn.innerText = '100%';
  };
  const syncCameraModeUI = (mode?: string) => {
    const curMode = mode || (controller3d ? controller3d.getCameraMode() : (typeof localStorage !== 'undefined' && localStorage.getItem('b2ks_camera_mode_v1') === 'perspective' ? 'perspective' : 'ortho'));
    const btn = document.getElementById('camera-mode-btn');
    if (btn) {
      const isPersp = curMode === 'perspective';
      btn.innerText = isPersp ? '3D' : 'ISO';
      btn.classList.toggle('sky', isPersp);
      btn.title = isPersp
        ? 'Đang dùng Phối cảnh XCity — bấm để về Isometric 45°'
        : 'Đang dùng Isometric 45° — bấm để sang Phối cảnh XCity';
    }
    const resetBtn = document.getElementById('camera-reset-btn');
    if (resetBtn) {
      resetBtn.title = curMode === 'perspective'
        ? 'Khóa lại góc Phối cảnh XCity theo nhân vật'
        : 'Khóa lại góc Isometric 45° theo nhân vật';
    }
  };
  w.toggleCameraViewMode = () => {
    AudioEngine.playClick();
    if (!controller3d) return;
    const next = controller3d.toggleCameraMode();
    syncCameraModeUI(next);
    showToast(
      next === 'perspective'
        ? '🏙️ Đã chuyển sang góc nhìn Phối cảnh 3D (XCity)'
        : '📐 Đã chuyển về góc nhìn Isometric 45°'
    );
  };
  w.resetCameraView = () => {
    AudioEngine.playClick();
    zoomLevel = 1.0;
    controller3d?.resetCamera();
    const btn = document.getElementById('zoom-level-btn');
    if (btn) btn.innerText = '100%';
  };
  w.requestParentAccess = requestParentAccess;
  w.toggleMemberDropdown = (e: Event) => {
    if (e) e.stopPropagation();
    AudioEngine.playClick();
    const menu = document.getElementById('member-dropdown-menu');
    if (!menu) return;
    if (!menu.classList.contains('open')) {
      renderMemberDropdownList();
      menu.classList.add('open');
    } else {
      menu.classList.remove('open');
    }
  };
  w.openSmartphoneModal = openSmartphoneModal;
  w.toggleSmartphoneChannelMenu = () => {
    AudioEngine.playClick();
    smartphoneChannelMenuOpen = !smartphoneChannelMenuOpen;
    renderSmartphoneScreen();
  };
  w.switchSmartphoneView = (viewName: 'home' | 'messenger' | 'tasks' | 'maps' | 'robot', targetId?: string) => {
    if (isVisitingWorld() && (viewName === 'tasks' || viewName === 'robot')) {
      guardRestrictedWhileVisiting(viewName === 'tasks' ? 'Bảng Nhiệm vụ' : 'Robot nhắc nhở');
      return;
    }
    AudioEngine.playClick();
    smartphoneCurrentView = viewName;
    smartphoneChannelMenuOpen = false;
    if (targetId) {
      if (viewName === 'robot') smartphoneRobotChildId = targetId;
      else smartphoneChatTargetId = targetId;
    }
    renderSmartphoneScreen();
    if (viewName === 'messenger' && !isVisitingWorld() && phoneSelectedRemoteSlug) {
      fetchRemoteNeighborhoodMessages(phoneSelectedRemoteSlug);
    }
  };
  w.togglePhoneRemotePicker = () => {
    if (isVisitingWorld()) return;
    AudioEngine.playClick();
    phoneRemotePickerOpen = !phoneRemotePickerOpen;
    phoneRemotePasscodePromptSlug = null;
    renderSmartphoneScreen();
    if (phoneRemotePickerOpen && phoneDirectoryCache.length === 0 && !phoneDirectoryLoading) {
      refreshPhoneDirectory(false);
    }
  };
  w.refreshPhoneDirectory = () => {
    if (isVisitingWorld()) return;
    AudioEngine.playClick();
    refreshPhoneDirectory(false);
  };
  w.selectPhoneRemoteFamily = (slug: string) => {
    if (isVisitingWorld()) return;
    const cleanSlug = normalizeFamilySlug(slug);
    const fam = phoneDirectoryCache.find((f) => f.slug === cleanSlug);
    if (!fam) return;
    if (!fam.allowVisitors) {
      AudioEngine.playError();
      return showToast(`🔒 Gia đình ${fam.familyName} đang tạm đóng giao lưu khu phố!`);
    }
    if (fam.hasVisitorPasscode && !phoneUnlockedRemoteSlugs.has(fam.slug)) {
      AudioEngine.playClick();
      phoneRemotePasscodePromptSlug = phoneRemotePasscodePromptSlug === fam.slug ? null : fam.slug;
      renderSmartphoneScreen();
      return;
    }
    AudioEngine.playSuccess();
    phoneSelectedRemoteSlug = fam.slug;
    phoneRemotePickerOpen = false;
    phoneRemotePasscodePromptSlug = null;
    smartphoneChatTargetId = `visitor_group@${fam.slug}`;
    renderSmartphoneScreen();
    fetchRemoteNeighborhoodMessages(fam.slug);
  };
  w.submitPhoneRemotePasscode = async (slug: string) => {
    if (isVisitingWorld() || !deviceConfig.firebaseUrl) return;
    const cleanSlug = normalizeFamilySlug(slug);
    const fam = phoneDirectoryCache.find((f) => f.slug === cleanSlug);
    if (!fam) return;
    const inp = document.getElementById('phone-remote-passcode-input') as HTMLInputElement | null;
    const code = String(inp?.value || '').trim();
    if (!code) {
      AudioEngine.playError();
      return showToast('🔑 Vui lòng nhập mật khẩu khách!');
    }
    try {
      const fbRoot = getFirebaseRootForSlug(cleanSlug);
      const [metaRes, sharedRes] = await Promise.all([
        fetch(`${deviceConfig.firebaseUrl}/${fbRoot}/auth_meta.json`, { cache: 'no-store' }),
        fetch(`${deviceConfig.firebaseUrl}/${fbRoot}/shared/visitorPasscode.json`, { cache: 'no-store' })
      ]);
      const [metaVal, sharedPw] = await Promise.all([metaRes.json().catch(() => null), sharedRes.json().catch(() => null)]);
      const expected = String(metaVal?.visitorPasscode || sharedPw || '').trim();
      if (expected && code !== expected) {
        AudioEngine.playError();
        return showToast('❌ Mật khẩu khách chưa đúng!');
      }
      phoneUnlockedRemoteSlugs.add(cleanSlug);
      phoneSelectedRemoteSlug = cleanSlug;
      phoneRemotePickerOpen = false;
      phoneRemotePasscodePromptSlug = null;
      smartphoneChatTargetId = `visitor_group@${cleanSlug}`;
      AudioEngine.playSuccess();
      showToast(`🔓 Đã mở kênh nhắn tin với khu phố ${fam.familyName}!`);
      renderSmartphoneScreen();
      fetchRemoteNeighborhoodMessages(cleanSlug);
    } catch {
      AudioEngine.playError();
      showToast('⚠️ Không thể kiểm tra mật khẩu lúc này.');
    }
  };
  w.clearPhoneRemoteFamily = () => {
    AudioEngine.playClick();
    phoneSelectedRemoteSlug = null;
    phoneRemotePickerOpen = false;
    phoneRemotePasscodePromptSlug = null;
    smartphoneChatTargetId = 'family_group';
    renderSmartphoneScreen();
  };
  w.selectPhoneRobotChild = (childId: string) => {
    AudioEngine.playClick();
    smartphoneRobotChildId = childId;
    renderSmartphoneScreen();
  };
  w.setPhoneRobotSkin = (childId: string, skinId: RobotSkinId) => {
    if (!isParent(getCurrentUser())) return;
    const child = state.members.find((m) => m.id === childId && !isParent(m));
    if (!child) return;
    ensureMemberProps(child);
    const now = Date.now();
    child.helperRobot!.skin = skinId;
    child.helperRobot!.updatedAt = now;
    child.memberUpdatedAt = now;
    AudioEngine.playSuccess();
    const skLabel = ROBOT_SKIN_OPTIONS.find((s) => s.id === skinId)?.name || skinId;
    showToast(`🤖 Đã đổi Robot của ${child.name} sang mẫu ${skLabel}!`);
    saveGame(true);
    renderSmartphoneScreen();
  };
  w.addPhoneRobotReminder = (childId: string) => {
    if (!isParent(getCurrentUser())) return;
    const child = state.members.find((m) => m.id === childId && !isParent(m));
    if (!child) return;
    ensureMemberProps(child);
    const text = (document.getElementById('phone-robot-text') as HTMLInputElement | null)?.value.trim() || '';
    const startRaw = (document.getElementById('phone-robot-start') as HTMLInputElement | null)?.value || '';
    const endRaw = (document.getElementById('phone-robot-end') as HTMLInputElement | null)?.value || '';
    const startAt = parseDeadlineValue(startRaw);
    const endAt = parseDeadlineValue(endRaw);
    if (!text) {
      AudioEngine.playError();
      return showToast('⚠️ Nhập nội dung nhắc nhở cho Robot!');
    }
    if (!startAt || !endAt || endAt <= startAt) {
      AudioEngine.playError();
      return showToast('⚠️ Thời gian kết thúc phải lớn hơn thời gian bắt đầu!');
    }
    const overlap = (child.helperRobot!.reminders || []).find((r) => !(endAt <= r.startAt || startAt >= r.endAt));
    if (overlap) {
      AudioEngine.playError();
      return showToast(`❌ Trùng khung giờ với nhắc nhở "${overlap.text}"! Vui lòng chọn giờ không trùng.`);
    }
    const now = Date.now();
    child.helperRobot!.reminders.push({
      id: `rem_${now}_${Math.random().toString(36).slice(2, 6)}`,
      text,
      startAt,
      endAt,
      createdBy: getCurrentUser().id
    });
    child.helperRobot!.reminders.sort((a, b) => a.startAt - b.startAt);
    child.helperRobot!.updatedAt = now;
    child.memberUpdatedAt = now;
    AudioEngine.playSuccess();
    showToast(`✅ Đã thêm lịch nhắc Robot cho ${child.name}!`);
    saveGame(true);
    renderSmartphoneScreen();
  };
  w.deletePhoneRobotReminder = (childId: string, reminderId: string) => {
    if (!isParent(getCurrentUser())) return;
    const child = state.members.find((m) => m.id === childId && !isParent(m));
    if (!child) return;
    ensureMemberProps(child);
    child.helperRobot!.reminders = child.helperRobot!.reminders.filter((r) => r.id !== reminderId);
    const now = Date.now();
    child.helperRobot!.updatedAt = now;
    child.memberUpdatedAt = now;
    AudioEngine.playClick();
    showToast(`🗑️ Đã xóa lịch nhắc nhở của ${child.name}.`);
    saveGame(true);
    renderSmartphoneScreen();
  };
  w.renderSmartphoneScreen = renderSmartphoneScreen;
  w.setNavigationTarget = (locId: string) => {
    const loc = resolveNeighborhoodLocations(getActiveWorldLocationsState()).find((l) => l.id === locId);
    if (!loc) return;
    AudioEngine.playSuccess();
    activeNavTargetId = locId;
    const me = getCurrentUser();
    if (me.scene !== 'neighborhood') {
      showToast(`🧭 Đã đặt chỉ đường tới ${loc.name}! Hãy bước ra Khu phố để xem mũi tên trên Minimap!`);
    } else {
      showToast(`🧭 Đã bật mũi tên chỉ đường tới ${loc.name} trên Minimap!`);
    }
    updateHUD();
    renderSmartphoneScreen();
  };
  w.cancelNavigationTarget = () => {
    AudioEngine.playClick();
    activeNavTargetId = null;
    const banner = document.getElementById('minimap-nav-banner');
    if (banner) banner.style.display = 'none';
    showToast('✖ Đã hủy chỉ đường.');
    updateHUD();
  };
  w.openPetCollectionModal = () => {
    if (guardRestrictedWhileVisiting('Thú cưng')) return;
    petModalMode = 'hud_collection';
    petShopTab = 'my_pets';
    openModal('pet-shop-modal');
  };
  w.navigateToPetShopFromHud = () => {
    closeModal('pet-shop-modal');
    w.setNavigationTarget('pet_shop');
  };
  w.switchPetShopTab = (tab: 'eggs' | 'food' | 'accessories' | 'my_pets') => {
    if (petModalMode === 'hud_collection') return;
    AudioEngine.playClick();
    petShopTab = tab;
    renderPetShopModal();
  };
  w.buyPetEgg = (speciesId: string) => {
    const user = getCurrentUser();
    ensureMemberProps(user);
    const sp = getPetSpecies(speciesId);
    if (user.points < sp.eggPrice) {
      AudioEngine.playError();
      return showToast(`❌ Bạn cần ${sp.eggPrice}⭐ để nhận ${sp.eggName}! Cố gắng làm thêm nhiệm vụ nhé!`);
    }
    user.points -= sp.eggPrice;
    const now = Date.now();
    user.memberUpdatedAt = now;
    const newPet: OwnedPet = {
      id: `pet_${now}_${Math.random().toString(36).slice(2, 6)}`,
      speciesId: sp.id,
      nickname: sp.name,
      hatched: false,
      hatchProgress: 0,
      xp: 0,
      level: 1,
      stage: 0,
      hunger: 100,
      lastFedAt: now,
      obtainedAt: now
    };
    user.pets!.unshift(newPet);
    if (!user.activePetId) user.activePetId = newPet.id;
    logActivity({
      memberId: user.id,
      memberName: user.name,
      action: 'pet_adopt',
      detail: `Đổi ${sp.eggPrice}⭐ nhận ${sp.eggName}`
    });
    AudioEngine.playCoin();
    triggerSpeechBubble(user, `Yay! Got ${sp.eggName}! 🥚✨`, true);
    showToast(`🥚 Đã nhận ${sp.eggName}! Chuyển sang tab Bộ Sưu Tập để ủ ấm & ấp nở nhé!`);
    petShopTab = 'my_pets';
    updateHUD();
    renderPetShopModal();
    saveGame();
  };
  w.buyPetFood = (foodId: string) => {
    const user = getCurrentUser();
    ensureMemberProps(user);
    const fd = getPetFoodDef(foodId);
    if (user.points < fd.price) {
      AudioEngine.playError();
      return showToast(`❌ Cần ${fd.price}⭐ để mua ${fd.name}!`);
    }
    user.points -= fd.price;
    user.memberUpdatedAt = Date.now();
    user.petFoodInventory![fd.id] = (user.petFoodInventory![fd.id] || 0) + 1;
    AudioEngine.playCoin();
    showToast(`🍖 Đã mua 1x ${fd.name}!`);
    updateHUD();
    renderPetShopModal();
    saveGame();
  };
  w.warmPetEgg = (petId: string) => {
    const now = Date.now();
    if (now - lastEggWarmAt < 1200) return showToast('⏳ Chờ 1 giây để trứng hấp thụ hơi ấm nhé!');
    lastEggWarmAt = now;
    const user = getCurrentUser();
    ensureMemberProps(user);
    const pet = user.pets!.find((p) => p.id === petId);
    if (!pet || pet.hatched) return;
    pet.hatchProgress = Math.min(100, (pet.hatchProgress || 0) + 35);
    user.memberUpdatedAt = now;
    AudioEngine.playSuccess();
    showToast(
      pet.hatchProgress >= 100
        ? '✨ Trứng đã nứt vỏ 100%! Bấm NỞ TRỨNG NGAY!'
        : `🔥 Trứng ấm lên rồi (${Math.round(pet.hatchProgress)}%)!`
    );
    renderPetShopModal();
    saveGame();
  };
  w.buyPetAccessory = (accId: string) => {
    const user = getCurrentUser();
    ensureMemberProps(user);
    const acc = getPetAccessoryDef(accId);
    if (!acc) return;
    if (user.petAccessories!.includes(acc.id)) {
      return showToast(`ℹ️ Bạn đã sở hữu ${acc.name} rồi! Mở Bộ Sưu Tập để đeo cho thú cưng nhé!`);
    }
    if (user.points < acc.price) {
      AudioEngine.playError();
      return showToast(`❌ Cần ${acc.price}⭐ để mua ${acc.name}!`);
    }
    user.points -= acc.price;
    user.memberUpdatedAt = Date.now();
    user.petAccessories!.push(acc.id);
    AudioEngine.playCoin();
    showToast(`🎀 Đã mua ${acc.name}! Vào Bộ Sưu Tập để đeo cho thú cưng nhé!`);
    updateHUD();
    renderPetShopModal();
    saveGame();
  };
  w.equipPetAccessory = (petId: string, accId: string) => {
    const user = getCurrentUser();
    ensureMemberProps(user);
    const pet = user.pets!.find((p) => p.id === petId && p.hatched);
    if (!pet) return;
    if (!accId) {
      pet.accessoryId = null;
      AudioEngine.playClick();
      showToast(`🎀 Đã tháo phụ kiện của ${pet.nickname}.`);
    } else if (user.petAccessories!.includes(accId)) {
      pet.accessoryId = accId;
      const ad = getPetAccessoryDef(accId);
      AudioEngine.playSuccess();
      showToast(`✨ Đã đeo ${ad?.icon || '🎀'} ${ad?.name || 'phụ kiện'} cho ${pet.nickname}!`);
    }
    user.memberUpdatedAt = Date.now();
    updateHUD();
    renderPetShopModal();
    saveGame();
  };
  w.renameOwnedPet = (petId: string) => {
    const user = getCurrentUser();
    ensureMemberProps(user);
    const pet = user.pets!.find((p) => p.id === petId);
    if (!pet) return;
    const inp = document.getElementById(`pet-name-input-${petId}`) as HTMLInputElement | null;
    const nextName = (inp?.value || '').trim();
    if (!nextName) return showToast('⚠️ Tên thú cưng không được để trống!');
    pet.nickname = nextName.slice(0, 20);
    user.memberUpdatedAt = Date.now();
    AudioEngine.playSuccess();
    showToast(`✏️ Đã đổi tên thú cưng thành "${pet.nickname}"!`);
    updateHUD();
    renderPetShopModal();
    saveGame();
  };
  w.hatchOwnedPet = (petId: string) => {
    const user = getCurrentUser();
    ensureMemberProps(user);
    const pet = user.pets!.find((p) => p.id === petId);
    if (!pet || pet.hatched || pet.hatchProgress < 100) return;
    const sp = getPetSpecies(pet.speciesId);
    const rolled = rollPetHatchTraits();
    const vDef = getPetVariantDef(rolled.variant);
    pet.hatched = true;
    pet.stage = 1;
    pet.level = 1;
    pet.hunger = 100;
    pet.gender = rolled.gender;
    pet.variant = rolled.variant;
    user.activePetId = pet.id;
    user.memberUpdatedAt = Date.now();
    AudioEngine.playSuccess();
    triggerConfetti();
    triggerSpeechBubble(user, `Welcome ${pet.nickname}! 🐣💖`, true);
    showToast(
      `🐣 CHÚC MỪNG! Trứng nở thành ${sp.stages[1].title} (${rolled.gender === 'male' ? '♂️ Đực' : '♀️ Cái'} • Màu ${vDef.label})!`
    );
    evaluateAndUnlockMemberBadges(user);
    updateHUD();
    renderPetShopModal();
    saveGame();
  };
  w.feedOwnedPet = (petId: string, foodId: string) => {
    const user = getCurrentUser();
    ensureMemberProps(user);
    const pet = user.pets!.find((p) => p.id === petId && p.hatched);
    if (!pet) return;
    const count = user.petFoodInventory![foodId] || 0;
    if (count <= 0) return showToast('⚠️ Hết loại thức ăn này rồi!');
    const fd = getPetFoodDef(foodId);
    const sp = getPetSpecies(pet.speciesId);
    const oldStage = pet.stage;
    const now = Date.now();

    user.petFoodInventory![foodId] = count - 1;
    pet.xp += fd.xpGain;
    pet.hunger = Math.min(100, (pet.hunger || 50) + fd.hungerGain);
    pet.lastFedAt = now;
    pet.level = getPetLevelFromXp(pet.xp);
    pet.stage = computePetStageFromXp(sp, pet.xp, true);
    user.memberUpdatedAt = now;

    if (pet.stage > oldStage) {
      const stageDef = sp.stages.find((s) => s.stage === pet.stage) || sp.stages[1];
      AudioEngine.playSuccess();
      triggerConfetti();
      triggerSpeechBubble(user, `${pet.nickname} evolved to ${stageDef.title}! 🌟🔥`, true);
      showToast(`🎆 TIẾN HÓA! ${pet.nickname} đã trưởng thành thành "${stageDef.title}" (+${stageDef.speedBonus} Tốc độ, +${stageDef.starBonus}⭐)!`);
      logActivity({
        memberId: user.id,
        memberName: user.name,
        action: 'pet_evolve',
        detail: `${pet.nickname} tiến hóa lên GĐ${pet.stage}: ${stageDef.title}`
      });
    } else {
      AudioEngine.playCoin();
      showToast(`🍖 Đã cho ${pet.nickname} ăn ${fd.name} (+${fd.xpGain} XP • Lv.${pet.level})!`);
    }
    updateHUD();
    renderPetShopModal();
    saveGame();
  };
  w.equipOwnedPet = (petId: string) => {
    const user = getCurrentUser();
    ensureMemberProps(user);
    const pet = user.pets!.find((p) => p.id === petId);
    if (!pet) return;
    if (user.activePetId === pet.id) {
      user.activePetId = 'none';
      AudioEngine.playClick();
      showToast(`💤 Đã cất ${pet.nickname} nghỉ ngơi.`);
    } else {
      user.activePetId = pet.id;
      AudioEngine.playClick();
      showToast(`🐾 Đã chọn ${pet.nickname} đồng hành bên cạnh bạn!`);
    }
    user.memberUpdatedAt = Date.now();
    updateHUD();
    renderPetShopModal();
    saveGame();
  };
  w.toggleHudTools = () => {
    AudioEngine.playClick();
    hudToolsExpanded = !hudToolsExpanded;
    syncHudToolsVisibility();
  };
  w.openParentMiniWindow = () => {
    if (window.__OPEN_PARENT_MINI__) {
      window.__OPEN_PARENT_MINI__();
    } else {
      showToast('⏳ Hệ thống Mini Window đang tải, thử lại sau 1 giây nhé!');
    }
  };
  w.sendSmartphoneMessage = () => {
    const inp = document.getElementById('phone-msg-input') as HTMLInputElement | null;
    if (!inp) return;
    const text = inp.value.trim();
    if (!text) return;
    const me = getCurrentUser();
    const targetId = smartphoneChatTargetId || (isVisitingWorld() ? 'visitor_group' : 'family_group');
    if (targetId === 'visitor_group' || targetId.startsWith('visitor_group@') || targetId.startsWith('dm:')) {
      if (targetId.startsWith('visitor_group@')) {
        const targetSlug = targetId.slice('visitor_group@'.length);
        sendVisitorMessage(text, 'visitor_group', targetSlug);
      } else if (targetId.startsWith('dm:')) {
        const recipientSessionId = targetId.slice(3);
        const targetSlug =
          phoneSelectedRemoteSlug ||
          (!isVisitingWorld() && recipientSessionId.includes('__')
            ? recipientSessionId.split('__')[0]
            : undefined);
        let recDisplay: { name?: string; familyName?: string } | undefined;
        if (recipientSessionId.includes('__')) {
          const [rSlug, ...rIdParts] = recipientSessionId.split('__');
          const rMemId = rIdParts.join('__');
          const dirFam = phoneDirectoryCache.find((f) => f.slug === normalizeFamilySlug(rSlug));
          const dirMem = dirFam?.members.find((m) => m.id === rMemId);
          if (dirFam && dirMem) {
            recDisplay = { name: dirMem.name, familyName: dirFam.familyName };
          }
        }
        if (!recDisplay) {
          const actor = computeRemoteNeighborhoodActors().find((a) => a.sessionId === recipientSessionId);
          if (actor) recDisplay = { name: actor.name, familyName: actor.familyName };
        }
        if (!recDisplay) {
          const prevMsg = visitorMessages.find(
            (m) => m.fromSessionId === recipientSessionId || (m.toSessionId === recipientSessionId && m.toName)
          );
          if (prevMsg) {
            recDisplay =
              prevMsg.fromSessionId === recipientSessionId
                ? { name: prevMsg.fromName, familyName: prevMsg.fromFamilyName }
                : { name: prevMsg.toName, familyName: prevMsg.toFamilyName };
          }
        }
        sendVisitorMessage(text, recipientSessionId, targetSlug, recDisplay);
      } else {
        sendVisitorMessage(text, 'visitor_group');
      }
      AudioEngine.playClick();
      inp.value = '';
      renderSmartphoneScreen();
      return;
    }
    if (isVisitingWorld()) {
      guardRestrictedWhileVisiting('Nhóm gia đình riêng');
      return;
    }
    if (!Array.isArray(state.familyMessages)) state.familyMessages = [];
    (state.familyMessages as any[]).push({
      id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      senderId: me.id,
      senderName: me.name,
      recipientId: targetId,
      text,
      ts: Date.now(),
      readBy: [me.id]
    });
    pruneExpiredFamilyMessages();
    AudioEngine.playClick();
    inp.value = '';
    saveGame();
    renderSmartphoneScreen();
  };
  w.togglePhoneHomeworkUpload = () => {
    const typeEl = document.getElementById('phone-task-type') as HTMLSelectElement | null;
    const grp = document.getElementById('phone-parent-file-group');
    const assigneeEl = document.getElementById('phone-task-assignee');
    if (grp && typeEl) grp.style.display = typeEl.value === 'homework' ? 'block' : 'none';
    if (assigneeEl && typeEl) assigneeEl.style.display = typeEl.value === 'family_quest' ? 'none' : 'block';
  };
  w.createTaskFromSmartphone = () => {
    const user = getCurrentUser();
    if (!isParent(user)) return;
    const type = ((document.getElementById('phone-task-type') as HTMLSelectElement)?.value || 'chore') as TaskItem['type'];
    const assigneeId = (document.getElementById('phone-task-assignee') as HTMLSelectElement)?.value || '';
    const title = (document.getElementById('phone-task-title') as HTMLInputElement)?.value.trim() || '';
    const reward = parseInt((document.getElementById('phone-task-reward') as HTMLInputElement)?.value || '0', 10) || 0;
    const deadline = parseDeadlineValue((document.getElementById('phone-task-deadline') as HTMLInputElement)?.value);
    if (!title) return showToast('⚠️ Vui lòng nhập tên nhiệm vụ!');

    if (type === 'family_quest') {
      const kids = state.members.filter((m) => !isParent(m));
      const participantIds = kids.map((k) => k.id);
      const totalCost = reward * participantIds.length;
      if (participantIds.length < 2) {
        AudioEngine.playError();
        return showToast('⚠️ Cần ít nhất 2 bé để giao Nhiệm Vụ Đồng Đội!');
      }
      if (reward <= 0 || user.points < totalCost) {
        AudioEngine.playError();
        return showToast(`❌ Cần ${totalCost}⭐ ngân sách (${reward}⭐/bé)!`);
      }
      user.points -= totalCost;
      const progressMap: Record<string, 'pending' | 'done'> = {};
      participantIds.forEach((id) => { progressMap[id] = 'pending'; });
      state.tasks.push({
        id: Date.now(), type: 'family_quest', title, creatorId: user.id,
        assigneeId: participantIds[0], participantIds, progressMap,
        reward, status: 'pending', createdAt: Date.now(), completedAt: null, deadline
      });
      state.tasksUpdatedAt = Date.now();
      syncSeenTasksBaseline();
      AudioEngine.playSuccess();
      showToast(`🤝 Đã giao Nhiệm Vụ Đồng Đội (-${totalCost}⭐)!`);
      lastHudSignature = '';
      updateHUD();
      renderSmartphoneScreen();
      saveGame();
      return;
    }

    if (!assigneeId) {
      AudioEngine.playError();
      return showToast('⚠️ Gia đình chưa có thành viên con! Hãy vào Bảng Phụ Huynh để thêm con trước.');
    }
    if (reward <= 0 || user.points < reward) {
      AudioEngine.playError();
      return showToast(`❌ Không đủ điểm ngân sách!`);
    }
    const fileInput = document.getElementById('phone-task-parent-file') as HTMLInputElement | null;
    const finalize = (fileData: string | null, fileName: string) => {
      user.points -= reward;
      state.tasks.push({
        id: Date.now(), type, title, creatorId: user.id, assigneeId, reward,
        status: 'pending', createdAt: Date.now(), completedAt: null, deadline,
        parentFile: fileData, parentFileName: fileName, childFile: null, childFileName: '', childNote: '', grade: null
      });
      state.tasksUpdatedAt = Date.now();
      syncSeenTasksBaseline();
      AudioEngine.playSuccess();
      showToast(`✅ Đã giao nhiệm vụ (-${reward}⭐ ngân sách)`);
      lastHudSignature = '';
      updateHUD();
      renderSmartphoneScreen();
      saveGame();
    };
    if (type === 'homework' && fileInput && fileInput.files && fileInput.files[0]) {
      const f = fileInput.files[0];
      const reader = new FileReader();
      reader.onload = (ev) => finalize((ev.target?.result as string) || null, f.name);
      reader.readAsDataURL(f);
    } else finalize(null, '');
  };

  w.toggleTaskNotifications = async () => {
    AudioEngine.init();
    AudioEngine.playClick();
    const curStatus = getNotificationStatus();
    if (!curStatus.supported) {
      showToast('⚠️ Trình duyệt hiện tại chưa hỗ trợ thông báo OS (trên iPhone hãy cài vào màn hình chính).');
      return;
    }
    if (curStatus.permission === 'granted') {
      const nextEnabled = !curStatus.enabled;
      localStorage.setItem('b2ks_task_notif_enabled', nextEnabled ? '1' : '0');
      updateNotificationHudUI();
      if (nextEnabled) {
        AudioEngine.playNotificationChime();
        showToast('🔔 Đã bật thông báo khi có bài tập/nhiệm vụ mới!');
        const brand = (state.familyName || 'Gia Đình').trim() || 'Gia Đình';
        dispatchSystemNotification(`🔔 Đã bật thông báo ${brand}!`, 'Bạn sẽ nhận thông báo khi bố/mẹ giao bài tập mới.', 'b2ks-notif-toggle');
      } else {
        showToast('🔕 Đã tạm tắt thông báo OS (vẫn hiện chấm đỏ trong game).');
      }
    } else {
      const res = await requestNotificationPermission();
      showToast(res.msg);
    }
    const pm = document.getElementById('smartphone-modal');
    if (pm && pm.style.display === 'flex' && smartphoneCurrentView === 'tasks') renderSmartphoneScreen();
    notifySubscribers();
  };

  w.toggleChatLog = () => {
    const box = document.getElementById('chat-log-popup');
    if (!box) return;
    box.style.display = box.style.display === 'block' ? 'none' : 'block';
    renderChatLog();
  };
  w.sendChat = () => {
    AudioEngine.init();
    const input = document.getElementById('chat-input') as HTMLInputElement | null;
    if (!input) return;
    const text = input.value.trim();
    if (!text) return;
    const user = getCurrentUser();
    ensureMemberProps(user);
    const hasVN = /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(text);
    const words = text.toLowerCase().replace(/[^a-z\s]/g, '').split(/\s+/).filter(Boolean);
    const count = words.filter((wd) => ENGLISH_WORDS.has(wd)).length;
    const isEng = !hasVN && words.length >= 2 && (count >= 2 || (words.length >= 3 && count >= 1));

    if (isVisitingWorld()) {
      if (isEng) speakEnglish(text, 0.9);
      else AudioEngine.playClick();
      triggerSpeechBubble(user, text, false);
      input.value = '';
      pushVisitorPresence(true);
      return;
    }

    if (isEng) {
      speakEnglish(text, 0.9);
      const chatCfg = getActivityConfig('english_chat');
      const now = Date.now();
      const stats = user.englishChatStats!;
      const normPhrase = words.join(' ');
      const cooldownMs = chatCfg.cooldownMs ?? 30000;
      const maxPerDay = chatCfg.maxPerDay ?? 10;

      if (!chatCfg.enabled || chatCfg.reward <= 0) {
        AudioEngine.playClick();
        showToast(`🇬🇧 Đã nói Tiếng Anh (+0⭐ — phần thưởng chat đang tắt).`);
      } else if (isParent(user)) {
        AudioEngine.playSuccess();
        showToast(`🇬🇧 ${user.name} giao tiếp Tiếng Anh mẫu mực!`);
      } else if (normPhrase.length < 6 || new Set(words).size < 2) {
        AudioEngine.playClick();
        showToast(`💡 Hãy dùng ít nhất 2 từ Tiếng Anh khác nhau để nhận +${chatCfg.reward}⭐ (+0⭐)!`);
      } else if (stats.recentPhrases.includes(normPhrase)) {
        AudioEngine.playClick();
        showToast(`🔁 Bạn vừa nói câu này rồi! Hãy thử câu Tiếng Anh mới để nhận ⭐ (+0⭐).`);
      } else if (stats.lastRewardAt > 0 && now - stats.lastRewardAt < cooldownMs) {
        const secsLeft = Math.max(1, Math.ceil((cooldownMs - (now - stats.lastRewardAt)) / 1000));
        AudioEngine.playClick();
        showToast(`⏳ Chờ ${secsLeft}s nữa để nhận +${chatCfg.reward}⭐ khi nói Tiếng Anh (+0⭐)!`);
      } else if (stats.count >= maxPerDay) {
        AudioEngine.playClick();
        showToast(`🎓 Hôm nay đã đạt tối đa ${maxPerDay}/${maxPerDay} lượt thưởng nói Tiếng Anh (+0⭐)!`);
      } else {
        const petBonus = getMemberPetBonuses(user);
        const ptsGain = chatCfg.reward + petBonus.starBonus;
        user.points += ptsGain;
        stats.count += 1;
        stats.lastRewardAt = now;
        stats.recentPhrases.unshift(normPhrase);
        if (stats.recentPhrases.length > 25) stats.recentPhrases.length = 25;
        AudioEngine.playCoin();
        logActivity({
          memberId: user.id,
          memberName: user.name,
          action: 'quiz_done',
          detail: `Nói Tiếng Anh: "${text}" (+${ptsGain}⭐, lượt ${stats.count}/${maxPerDay})`,
          pointsDelta: ptsGain
        });
        showToast(`🇬🇧 ${user.name} +${ptsGain}⭐ (${stats.count}/${maxPerDay} hôm nay)!`);
        updateHUD();
      }
      evaluateAndUnlockMemberBadges(user, text);
    } else AudioEngine.playClick();
    triggerSpeechBubble(user, text, isEng);
    input.value = '';
    saveGame();
  };

  w.enterHouseScene = () => {
    if (guardRestrictedWhileVisiting('Vào nhà phố khác')) return;
    const user = getCurrentUser();
    const { yShift } = getHouseLayoutMetrics();
    controller3d?.clearTapTarget();
    exitVehicleOnSceneOrMemberChange(user);
    user.scene = 'house';
    user.x = 560;
    user.y = 700 + yShift;
    user.dir = 'up';
    closeModal('house-modal');
    AudioEngine.playSuccess();
    showToast('🏢 Bạn đã vào Nhà Phố Gia Đình!');
    updateHUD();
    saveGame();
  };
  w.toggleHomeworkUpload = toggleHomeworkUpload;
  w.createTask = createTask;
  w.submitChore = submitChore;
  w.approveChore = approveChore;
  w.submitFamilyQuestPart = submitFamilyQuestPart;
  w.approveFamilyQuest = approveFamilyQuest;
  w.deleteTask = deleteTask;
  w.openSubmitHomeworkModal = (taskId: number) => {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    const tEl = document.getElementById('hw-modal-title');
    const bEl = document.getElementById('hw-modal-body');
    if (tEl) tEl.innerText = `📤 Nộp bài: ${task.title}`;
    if (bEl) {
      bEl.innerHTML = `
        <div class="form-group"><label>Câu trả lời / Ghi chú:</label><textarea id="hw-child-note" rows="3"></textarea></div>
        <div class="form-group"><label>Upload ảnh hoặc file:</label><input type="file" id="hw-child-file" accept="image/*,.pdf,.doc,.docx,.txt"></div>
        <button class="btn btn-primary" onclick="submitHomework(${task.id})">Gửi bài cho Bố/Mẹ</button>
      `;
    }
    openModal('hw-action-modal');
  };
  w.submitHomework = (taskId: number) => {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    const note = (document.getElementById('hw-child-note') as HTMLTextAreaElement)?.value.trim() || '';
    const fileInput = document.getElementById('hw-child-file') as HTMLInputElement | null;
    const finish = (fileData: string | null, fileName: string) => {
      const now = Date.now();
      task.childNote = note;
      task.childFile = fileData;
      task.childFileName = fileName;
      task.status = 'submitted';
      task.submittedAt = now;
      state.tasksUpdatedAt = now;
      const u = getCurrentUser();
      logActivity({ memberId: u.id, memberName: u.name, action: 'task_done', detail: `Nộp bài tập: "${task.title}"`, taskId: task.id });
      closeModal('hw-action-modal');
      AudioEngine.playSuccess();
      triggerSpeechBubble(u, 'I finished my homework!', true);
      showToast(task.deadline && now > task.deadline ? '📤 Đã nộp bài (quá hạn: còn 1/3⭐ điểm cơ bản)!' : '📤 Đã nộp bài tập thành công!');
      updateHUD();
      renderTasksModal();
      const pm = document.getElementById('smartphone-modal');
      if (pm && pm.style.display === 'flex') renderSmartphoneScreen();
      saveGame();
    };
    if (fileInput && fileInput.files && fileInput.files[0]) {
      const f = fileInput.files[0];
      const reader = new FileReader();
      reader.onload = (ev) => finish((ev.target?.result as string) || null, f.name);
      reader.readAsDataURL(f);
    } else finish(null, '');
  };
  w.openGradeHomeworkModal = (taskId: number) => {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    const tEl = document.getElementById('hw-modal-title');
    const bEl = document.getElementById('hw-modal-body');
    if (tEl) tEl.innerText = `📝 Chấm bài: ${task.title}`;
    const preview = task.childFile
      ? task.childFile.startsWith('data:image')
        ? `<img src="${task.childFile}" class="preview-img">`
        : `<a href="${task.childFile}" download="${escapeHtml(task.childFileName || '')}" class="btn btn-sm">⬇️ Tải: ${escapeHtml(task.childFileName || '')}</a>`
      : '';
    if (bEl) {
      bEl.innerHTML = `
        <p><b>Bài làm của con:</b> ${escapeHtml(task.childNote || '') || '<i>(Xem file đính kèm)</i>'}</p>
        <div style="margin-bottom:10px;">${preview}</div>
        <div class="form-group"><label>Chấm điểm (Thang 10):</label><input type="number" id="hw-grade-input" min="0" max="10" step="0.5" value="9"></div>
        <button class="btn btn-accent" onclick="gradeHomework(${task.id})">✅ Xác nhận điểm</button>
      `;
    }
    openModal('hw-action-modal');
  };
  w.gradeHomework = (taskId: number) => {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task || task.status === 'completed') return;
    const grade = Math.min(10, Math.max(0, parseFloat((document.getElementById('hw-grade-input') as HTMLInputElement)?.value || '0') || 0));
    const now = Date.now();
    const isLate = isTaskLateForSettlement(task);
    task.grade = grade;
    task.status = 'completed';
    task.completedAt = now;
    state.tasksUpdatedAt = now;
    const assignee = state.members.find((m) => m.id === task.assigneeId);
    const creator = state.members.find((m) => m.id === task.creatorId);
    const rawEarned = Math.round(task.reward * (grade / 10));
    let earned = isLate ? Math.floor(rawEarned / 3) : rawEarned;
    let parentBonus = 0;
    const hwHighBonusCfg = getActivityConfig('homework_high_bonus');
    if (!isLate && grade >= 8 && hwHighBonusCfg.enabled) {
      earned += hwHighBonusCfg.reward;
      parentBonus = 15;
    }
    if (assignee) {
      ensureMemberProps(assignee);
      const pb = getMemberPetBonuses(assignee);
      earned += pb.starBonus;
      assignee.points += earned;
      assignee.completedTaskCount = (assignee.completedTaskCount || 0) + 1;
      assignee.pointsUpdatedAt = now;
      touchMemberData(assignee, now);
    }
    let actualParentBonus = 0;
    if (creator && parentBonus > 0) {
      actualParentBonus = isParent(creator)
        ? addParentPointsWithAllowanceCap(creator, parentBonus)
        : ((creator.points += parentBonus), parentBonus);
    }
    closeModal('hw-action-modal');
    AudioEngine.playCoin();
    showToast(
      isLate && assignee
        ? `⏰ Nộp quá hạn! Chấm ${grade}/10 — ${assignee.name} nhận 1/3 thưởng: +${earned}⭐!`
        : parentBonus > 0 && assignee
          ? `🌟 Điểm cao ${grade}/10! ${assignee.name} +${earned}⭐${actualParentBonus > 0 ? ` & ${creator?.name} +${actualParentBonus}⭐` : ` (${creator?.name} đã đạt giới hạn tối đa ${getMaxParentPoints()}⭐)`}!`
          : `📝 Đã chấm ${grade}/10!`
    );
    if (assignee) {
      checkAllDailyTasksCompleted(assignee.id);
      evaluateAndUnlockMemberBadges(assignee);
    }
    updateHUD();
    renderTasksModal();
    saveGame();
  };
  w.viewAttachment = (taskId: number, who: 'parent' | 'child') => {
    const task = state.tasks.find((t) => t.id === taskId);
    if (!task) return;
    const data = who === 'parent' ? task.parentFile : task.childFile;
    const name = who === 'parent' ? task.parentFileName : task.childFileName;
    if (!data) return;
    const tEl = document.getElementById('hw-modal-title');
    const bEl = document.getElementById('hw-modal-body');
    if (tEl) tEl.innerText = `📎 ${name || 'Tài liệu'}`;
    if (bEl) {
      bEl.innerHTML = data.startsWith('data:image')
        ? `<img src="${data}" style="max-width:100%; border-radius:8px;">`
        : `<a href="${data}" download="${escapeHtml(name || 'file')}" class="btn btn-primary">⬇️ Tải về</a>`;
    }
    openModal('hw-action-modal');
  };

  w.renderShop = renderShop;
  w.buySupermarketItem = buySupermarketItem;
  w.renderBagModal = (t: string) => {
    pendingBagDeleteKey = null;
    renderBagModal(t);
  };
  w.requestDeleteBagItem = (key: string) => {
    AudioEngine.playClick();
    pendingBagDeleteKey = key;
    renderBagModal(currentBagTab);
  };
  w.cancelDeleteBagItem = () => {
    AudioEngine.playClick();
    pendingBagDeleteKey = null;
    renderBagModal(currentBagTab);
  };
  w.confirmDeleteBagItem = confirmDeleteBagItem;
  w.useVoucher = (idx: number) => {
    const user = getCurrentUser();
    const item = findAnyCatalogItem(user.vouchers[idx]);
    user.vouchers.splice(idx, 1);
    user.memberUpdatedAt = Date.now();
    dirtyMemberIds.add(user.id);
    AudioEngine.playSuccess();
    if (item) triggerSpeechBubble(user, `Dùng phiếu: ${item.name}! 🎉`, false);
    showToast(`🎉 Đã kích hoạt: ${item ? item.name : 'Phiếu'}!`);
    renderBagModal('voucher');
    saveGame();
  };
  w.useTvCardFromBag = () => {
    const user = getCurrentUser();
    ensureMemberProps(user);
    const idx = user.inventory.indexOf('tv_30min');
    if (idx === -1) return showToast('⚠️ Bạn không còn Thẻ xem YouTube nào!');
    user.inventory.splice(idx, 1);
    user.tvBonusSecondsToday = (user.tvBonusSecondsToday || 0) + 1800;
    user.memberUpdatedAt = Date.now();
    dirtyMemberIds.add(user.id);
    AudioEngine.playSuccess();
    showToast('📺 Đã nạp thêm +30 phút xem YouTube hôm nay!');
    saveGame();
    const bagModal = document.getElementById('bag-modal');
    if (bagModal && bagModal.style.display === 'flex') renderBagModal('tv_card');
    const tvModal = document.getElementById('tv-modal');
    if (tvModal && tvModal.style.display === 'flex') updateTvStatusUI();
  };

  w.closeFashionModal = () => {
    tryOnFashionState = { setItem: null, shirtItem: null, pantsItem: null, accItem: null };
    closeModal('fashion-modal');
  };
  w.renderFashionStore = renderFashionStore;
  w.resetFashionTryOn = (reRender = true) => {
    tryOnFashionState = { setItem: null, shirtItem: null, pantsItem: null, accItem: null };
    drawFashionTryOnPreview();
    if (reRender) renderFashionStore(currentFashionTab);
  };
  w.tryOnFashionItem = (itemId: string) => {
    const item = FASHION_CATALOG.find((i) => i.id === itemId);
    if (!item) return;
    AudioEngine.playClick();
    if (item.sub === 'set') {
      tryOnFashionState.setItem = tryOnFashionState.setItem?.id === item.id ? null : item;
      if (tryOnFashionState.setItem) {
        tryOnFashionState.shirtItem = null;
        tryOnFashionState.pantsItem = null;
      }
    } else if (item.sub === 'shirt') {
      tryOnFashionState.shirtItem = tryOnFashionState.shirtItem?.id === item.id ? null : item;
      if (tryOnFashionState.shirtItem) tryOnFashionState.setItem = null;
    } else if (item.sub === 'pants') {
      tryOnFashionState.pantsItem = tryOnFashionState.pantsItem?.id === item.id ? null : item;
      if (tryOnFashionState.pantsItem) tryOnFashionState.setItem = null;
    } else {
      tryOnFashionState.accItem = tryOnFashionState.accItem?.id === item.id ? null : item;
    }
    drawFashionTryOnPreview();
    renderFashionStore(currentFashionTab);
  };
  w.buyFashionItem = (itemId: string) => {
    const user = getCurrentUser();
    const item = FASHION_CATALOG.find((i) => i.id === itemId);
    if (!item || user.points < item.price) {
      AudioEngine.playError();
      return showToast(`❌ Bạn cần ${item ? item.price : 0}⭐ để mua trang phục này!`);
    }
    if (user.inventory.includes(item.id)) return;
    user.points -= item.price;
    user.inventory.push(item.id);
    user.memberUpdatedAt = Date.now();
    dirtyMemberIds.add(user.id);
    AudioEngine.playCoin();
    showToast(`👗 Đã mua ${item.name}! Mở tủ quần áo ở phòng riêng để mặc nhé!`);
    updateHUD();
    renderFashionStore(item.sub);
    saveGame();
  };

  w.selectSalonHair = (style: string) => { AudioEngine.playClick(); salonDraft.hairStyle = style; updateSalonUI(); };
  w.selectSalonColor = (color: string) => { AudioEngine.playClick(); salonDraft.hairColor = color; updateSalonUI(); };
  w.confirmSalonChange = () => {
    const user = getCurrentUser();
    const cost = getSalonCost();
    if (cost === 0) return showToast('ℹ️ Bạn chưa chọn kiểu tóc hoặc màu tóc mới nào!');
    if (user.points < cost) { AudioEngine.playError(); return showToast(`❌ Bạn cần ${cost}⭐!`); }
    user.points -= cost;
    user.hairStyle = salonDraft.hairStyle;
    user.hairColor = salonDraft.hairColor;
    touchMemberData(user);
    AudioEngine.playSuccess();
    triggerSpeechBubble(user, 'Love my new hairstyle! 💇✨', true);
    showToast(`💇 Đã đổi kiểu tóc mới (-${cost}⭐)!`);
    updateHUD();
    updateSalonUI();
    saveGame();
  };

  w.refreshWeatherFromPhone = async (useGeolocation = false) => {
    AudioEngine.playClick();
    showToast(useGeolocation ? '📍 Đang định vị GPS & lấy thời tiết thực tế...' : '🔄 Đang cập nhật thời tiết...');
    try {
      const next = await fetchLiveWeatherInfo(true, Boolean(useGeolocation));
      currentWeather = next;
      lastHudSignature = '';
      updateHUD();
      renderSmartphoneScreen();
      notifySubscribers();
      showToast(`🌦️ ${next.locationLabel}: ${next.icon} ${next.tempC}°C (${next.label})`);
    } catch {
      AudioEngine.playError();
      showToast('⚠️ Chưa thể cập nhật thời tiết lúc này.');
    }
  };

  w.startEnglishGradeQuiz = startEnglishGradeQuiz;
  w.startEnglishGrade6Quiz = startEnglishGradeQuiz;
  w.speakCurrentEnglishQuiz = () => {
    const q = engQuizSession.questions[engQuizSession.currentIndex];
    if (q) speakEnglish(q.q, 0.85);
  };
  w.selectEnglishQuizAnswer = (chosenIdx: number) => {
    if (engQuizSession.answered) return;
    engQuizSession.answered = true;
    const qObj = engQuizSession.questions[engQuizSession.currentIndex];
    const isCorrect = chosenIdx === qObj.ans;
    if (isCorrect) { engQuizSession.score += 1; AudioEngine.playCoin(); }
    else AudioEngine.playError();

    qObj.opts.forEach((_, idx) => {
      const btn = document.getElementById(`eng-opt-${idx}`) as HTMLButtonElement | null;
      if (!btn) return;
      btn.disabled = true;
      if (idx === qObj.ans) { btn.style.background = '#D4EDDA'; btn.style.borderColor = '#27AE60'; btn.style.color = '#145A32'; }
      else if (idx === chosenIdx && !isCorrect) { btn.style.background = '#FADBD8'; btn.style.borderColor = '#E74C3C'; btn.style.color = '#922B21'; }
    });
    const fb = document.getElementById('eng-feedback-box');
    if (fb) {
      fb.style.display = 'block';
      fb.style.background = isCorrect ? '#EAFAF1' : '#FDEDEC';
      fb.style.border = isCorrect ? '2px solid #27AE60' : '2px solid #E74C3C';
      fb.innerHTML = `
        <div style="font-weight:700; color:${isCorrect ? '#1E8449' : '#C0392B'}; margin-bottom:4px;">${isCorrect ? '✅ Chính xác!' : '❌ Chưa đúng rồi!'}</div>
        <div style="color:#2C3E50; margin-bottom:8px;">💡 <b>Giải thích:</b> ${escapeHtml(qObj.exp)}</div>
        <button type="button" class="btn btn-primary btn-sm" onclick="nextEnglishQuizQuestion()">
          ${engQuizSession.currentIndex + 1 < engQuizSession.questions.length ? 'Câu tiếp theo ➔' : 'Xem kết quả & Nhận sao 🏆'}
        </button>
      `;
    }
  };
  w.nextEnglishQuizQuestion = () => {
    AudioEngine.playClick();
    engQuizSession.currentIndex += 1;
    engQuizSession.answered = false;
    renderEnglishQuizQuestion();
  };

  w.switchInventionLabMode = (mode: 'prompt' | 'fusion') => {
    currentLabMode = mode;
    AudioEngine.playClick();
    const promptBtn = document.getElementById('lab-tab-prompt-btn');
    const fusionBtn = document.getElementById('lab-tab-fusion-btn');
    const fusionPanel = document.getElementById('lab-fusion-panel');
    const promptPanel = document.getElementById('lab-prompt-panel');
    const fusionActionBar = document.getElementById('lab-fusion-action-bar');
    if (mode === 'fusion') {
      if (promptBtn) promptBtn.style.background = '#475569';
      if (fusionBtn) fusionBtn.style.background = '#0D9488';
      if (fusionPanel) fusionPanel.style.display = 'block';
      if (promptPanel) promptPanel.style.display = 'none';
      if (fusionActionBar) fusionActionBar.style.display = 'block';
      refreshLabFusionIngredientsUI();
    } else {
      if (promptBtn) promptBtn.style.background = '#0284C7';
      if (fusionBtn) fusionBtn.style.background = '#475569';
      if (fusionPanel) fusionPanel.style.display = 'none';
      if (promptPanel) promptPanel.style.display = 'block';
      if (fusionActionBar) fusionActionBar.style.display = 'none';
    }
  };
  w.syncLabFusionDropdowns = (changedSlot: 'a' | 'b') => {
    const selA = document.getElementById('lab-item-a') as HTMLSelectElement | null;
    const selB = document.getElementById('lab-item-b') as HTMLSelectElement | null;
    if (!selA || !selB || selA.options.length < 2) return;
    if (selA.value === selB.value) {
      const target = changedSlot === 'a' ? selB : selA;
      const otherVal = changedSlot === 'a' ? selA.value : selB.value;
      for (let i = 0; i < target.options.length; i++) {
        if (target.options[i].value !== otherVal) {
          target.selectedIndex = i;
          break;
        }
      }
    }
  };
  w.pickRandomLabIdea = () => {
    AudioEngine.playClick();
    const idea = RANDOM_LAB_IDEAS[Math.floor(Math.random() * RANDOM_LAB_IDEAS.length)];
    const inp = document.getElementById('lab-english-prompt') as HTMLInputElement | null;
    if (inp) { inp.value = idea; inp.focus(); }
  };
  w.fillLabSamplePrompt = (sample: string) => {
    AudioEngine.playClick();
    const inp = document.getElementById('lab-english-prompt') as HTMLInputElement | null;
    if (inp) { inp.value = sample; inp.focus(); }
  };
  w.runInventionLabSynthesis = () => {
    const user = getCurrentUser();
    ensureMemberProps(user);
    const cost = currentLabMode === 'fusion' ? 15 : 10;
    if (user.points < cost) {
      AudioEngine.playError();
      return showToast(`❌ Bạn cần ${cost}⭐ để vận hành máy thí nghiệm!`);
    }

    let itemAId: string | null = null;
    let itemBId: string | null = null;
    let fusionLabel = '';
    let cleanTitle = '';
    let promptForSpec = '';
    let displayPromptText = '';

    if (currentLabMode === 'fusion') {
      const available = getAvailableFusionIngredients(user);
      if (available.length < 2) { AudioEngine.playError(); return showToast('🎒 Cần ít nhất 2 vật phẩm khả dụng!'); }
      const uidA = (document.getElementById('lab-item-a') as HTMLSelectElement)?.value;
      const uidB = (document.getElementById('lab-item-b') as HTMLSelectElement)?.value;
      if (!uidA || !uidB || uidA === uidB) { AudioEngine.playError(); return showToast('⚠️ Chọn 2 vật phẩm khác nhau!'); }
      const foundA = available.find((x) => x.uid === uidA);
      const foundB = available.find((x) => x.uid === uidB);
      if (!foundA || !foundB) { refreshLabFusionIngredientsUI(); return; }

      [foundA, foundB]
        .sort((x, y) => (y.invIndex ?? -1) - (x.invIndex ?? -1))
        .forEach((ing) => {
          if (ing.source === 'inventory') {
            if (user.inventory[ing.invIndex] === ing.itemId) user.inventory.splice(ing.invIndex, 1);
            else {
              const i = user.inventory.indexOf(ing.itemId);
              if (i !== -1) user.inventory.splice(i, 1);
            }
          } else {
            const idx = (user.customLabItems || []).findIndex((x) => x.id === ing.itemId);
            if (idx !== -1) user.customLabItems!.splice(idx, 1);
          }
        });

      itemAId = foundA.itemId;
      itemBId = foundB.itemId;
      fusionLabel = `Hợp nhất từ [${foundA.label}] + [${foundB.label}]`;
      const sA = String(foundA.rawName || 'A').split(/\s+/).slice(0, 2).join(' ');
      const sB = String(foundB.rawName || 'B').split(/\s+/).slice(0, 2).join(' ');
      cleanTitle = `${sA} × ${sB}`;
      promptForSpec = `magical glowing ${foundA.itemId} ${foundB.itemId} ${foundA.rawName} ${foundB.rawName}`;
      displayPromptText = `${foundA.rawName} + ${foundB.rawName}`;
    } else {
      const inp = document.getElementById('lab-english-prompt') as HTMLInputElement | null;
      const rawPrompt = inp ? inp.value.trim() : '';
      const check = isValidEnglishLabPrompt(rawPrompt);
      if (!check.ok) { AudioEngine.playError(); return showToast(check.reason || 'Prompt không hợp lệ'); }
      cleanTitle = rawPrompt
        .replace(/^(a|an|the)\s+/i, '')
        .split(/\s+/)
        .slice(0, 4)
        .map((wd) => wd.charAt(0).toUpperCase() + wd.slice(1).toLowerCase())
        .join(' ');
      promptForSpec = rawPrompt;
      displayPromptText = rawPrompt;
      if (inp) inp.value = '';
    }

    user.points -= cost;
    const sizeSelectEl = document.getElementById('lab-size-select') as HTMLSelectElement | null;
    const sizeOverride =
      currentLabMode === 'prompt' && sizeSelectEl && sizeSelectEl.value !== 'auto'
        ? (sizeSelectEl.value as LabSizeTier)
        : undefined;
    const spec = parsePromptToLabSpec(
      promptForSpec,
      itemAId,
      itemBId,
      (id) => findAnyCatalogItem(id)?.labSpec?.primaryShape || null,
      sizeOverride
    );
    if (currentLabMode === 'fusion') spec.hasStars = true;
    const svgMarkup = buildLabSVGMarkup(spec);

    const newItem = {
      id: `lab_${Date.now()}_${Math.floor(Math.random() * 999)}`,
      category: 'decor',
      isLabItem: true,
      name: `🧪 ${cleanTitle}`,
      icon: '🧪',
      prompt: displayPromptText,
      desc: fusionLabel || `Vật phẩm sáng tạo [${spec.rarity || 'Độc bản'}]: "${displayPromptText}"`,
      labSpec: spec,
      svgMarkup,
      sizeScale: spec.sizeScale
    };
    getLabItemCanvasImage(newItem);
    user.customLabItems!.unshift(newItem);
    user.memberUpdatedAt = Date.now();
    dirtyMemberIds.add(user.id);
    if (currentLabMode === 'fusion') refreshLabFusionIngredientsUI();

    AudioEngine.playSuccess();
    triggerSpeechBubble(user, `Chế tạo thành công: ${cleanTitle}! 🧪✨`, true);
    showToast(`🎉 Chế tạo thành công "${cleanTitle}" (-${cost}⭐) và đã cất vào 🎒 Túi đồ!`);
    updateHUD();
    saveGame();
    renderLabRecentList(newItem);
  };

  w.togglePrivateRoomLockFromToolbar = () => {
    const user = getCurrentUser();
    const room = getActivePrivateRoom();
    const curUnlocked = room ? room.isUnlocked : !!user.roomUnlocked;
    const nextUnlocked = !curUnlocked;
    setPrivateRoomUnlockedForMember(user, nextUnlocked);
    AudioEngine.playClick();
    showToast(nextUnlocked ? '🔓 Đã mở cửa phòng riêng!' : '🔒 Đã khóa phòng riêng!');
    syncPrivateRoomToolbar();
    updateHUD();
    saveGame(true);
  };
  w.changePrivateRoomWallFromToolbar = () => {
    const user = getCurrentUser();
    const sel = document.getElementById('pr-wall-select') as HTMLSelectElement | null;
    if (sel) setPrivateRoomWallForMember(user, sel.value);
    AudioEngine.playClick();
    saveGame(true);
  };
  w.exitPrivateRoomToHallway = exitPrivateRoomToHallway;
  w.openPrivateRoomSlotOverview = () => {
    const room = getActivePrivateRoom();
    const user = getCurrentUser();
    if (!room || !room.ownerIds?.includes(user.id)) return;
    openModal('slot-picker-modal');
    renderPrivateRoomSlotBar(true);
  };
  w.selectRoomSlotAndOpenPicker = (slotId: string) => {
    selectedRoomSlotId = slotId;
    openModal('slot-picker-modal');
    renderPrivateRoomSlotBar(false);
  };
  w.pickupDecorFromRoomSlot = (slotId: string, stayOverview = false) => {
    const user = getCurrentUser();
    const room = getActivePrivateRoom() || getMemberPrivateRoom(user);
    const owner = (room && room.ownerIds && state.members.find((m) => m.id === room.ownerIds![0])) || user;
    if (owner.id !== user.id) {
      AudioEngine.playError();
      return showToast('🔒 Chỉ chủ phòng mới được cất vật phẩm!');
    }
    ensureMemberProps(owner);
    const placedId = owner.roomSlots?.[slotId];
    if (!placedId) return;
    const specFallback = owner.roomSlotSpecs?.[slotId] || null;
    const itemCat = findAnyCatalogItem(placedId);
    returnItemToBag(owner, placedId, specFallback);
    delete owner.roomSlots![slotId];
    delete owner.roomSlotSpecs![slotId];
    owner.memberUpdatedAt = Date.now();
    dirtyMemberIds.add(owner.id);
    AudioEngine.playCoin();
    showToast(`🎒 Đã cất "${itemCat?.name || 'vật phẩm'}" lại vào Túi đồ!`);
    syncPrivateRoomToolbar();
    updateHUD();
    const slotModal = document.getElementById('slot-picker-modal');
    if (slotModal && slotModal.style.display === 'flex') {
      if (stayOverview) renderPrivateRoomSlotBar(true);
      else closeModal('slot-picker-modal');
    }
    const customModal = document.getElementById('custom-modal');
    if (customModal && customModal.style.display === 'flex') renderCustomModal();
    saveGame(true);
  };
  w.pickupLegacyRoomDecor = (index: number) => {
    const user = getCurrentUser();
    ensureMemberProps(user);
    const entry = user.roomDecor[index];
    if (!entry) return;
    const specFallback = user.roomDecorSpecs?.[entry.id] || null;
    const itemCat = findAnyCatalogItem(entry.id);
    returnItemToBag(user, entry.id, specFallback);
    user.roomDecor.splice(index, 1);
    if (!user.roomDecor.some((d) => d.id === entry.id) && user.roomDecorSpecs) {
      delete user.roomDecorSpecs[entry.id];
    }
    user.memberUpdatedAt = Date.now();
    dirtyMemberIds.add(user.id);
    AudioEngine.playCoin();
    showToast(`🎒 Đã cất "${itemCat?.name || 'vật phẩm'}" lại vào Túi đồ!`);
    updateHUD();
    const customModal = document.getElementById('custom-modal');
    if (customModal && customModal.style.display === 'flex') renderCustomModal();
    saveGame(true);
  };
  w.assignDecorToRoomSlot = (decorId: string | null) => {
    const user = getCurrentUser();
    const room = getActivePrivateRoom();
    const owner = (room && room.ownerIds && state.members.find((m) => m.id === room.ownerIds[0])) || user;
    if (owner.id !== user.id) {
      AudioEngine.playError();
      return showToast('🔒 Chỉ chủ phòng mới được trang trí phòng này!');
    }
    ensureMemberProps(owner);
    if (!owner.roomSlots) owner.roomSlots = {};
    if (!owner.roomSlotSpecs) owner.roomSlotSpecs = {};
    if (!selectedRoomSlotId) selectedRoomSlotId = ROOM_DECOR_SLOTS[0].id;
    const prevId = owner.roomSlots[selectedRoomSlotId] || null;
    const prevSpec = owner.roomSlotSpecs[selectedRoomSlotId] || null;

    if (!decorId) {
      if (prevId) {
        returnItemToBag(owner, prevId, prevSpec);
        const prevCat = findAnyCatalogItem(prevId);
        delete owner.roomSlots[selectedRoomSlotId];
        delete owner.roomSlotSpecs[selectedRoomSlotId];
        owner.memberUpdatedAt = Date.now();
        dirtyMemberIds.add(owner.id);
        AudioEngine.playCoin();
        showToast(`🎒 Đã cất "${prevCat?.name || 'vật phẩm'}" lại vào Túi đồ!`);
      }
      closeModal('slot-picker-modal');
      syncPrivateRoomToolbar();
      updateHUD();
      saveGame(true);
      return;
    }

    const consumed = consumeItemFromBag(owner, decorId);
    if (!consumed.ok) {
      AudioEngine.playError();
      showToast('❌ Vật phẩm này không còn trong túi đồ!');
      renderPrivateRoomSlotBar(false);
      return;
    }
    if (prevId) {
      returnItemToBag(owner, prevId, prevSpec);
    }
    owner.roomSlots[selectedRoomSlotId] = decorId;
    if (consumed.kind === 'lab' && consumed.labItem) {
      owner.roomSlotSpecs[selectedRoomSlotId] = { ...consumed.labItem };
    } else {
      delete owner.roomSlotSpecs[selectedRoomSlotId];
    }
    owner.memberUpdatedAt = Date.now();
    dirtyMemberIds.add(owner.id);
    const placedCat = findAnyCatalogItem(decorId);
    AudioEngine.playSuccess();
    showToast(`✨ Đã đặt "${placedCat?.name || 'vật phẩm'}" vào phòng (số lượng trong túi -1)!`);
    closeModal('slot-picker-modal');
    syncPrivateRoomToolbar();
    updateHUD();
    saveGame(true);
  };

  w.closeTvModal = () => {
    if (tvTimerInterval) clearInterval(tvTimerInterval);
    const iframe = document.getElementById('youtube-iframe') as HTMLIFrameElement | null;
    if (iframe) iframe.src = '';
    closeModal('tv-modal');
  };
  w.switchTvChannel = (videoId: string, label: string) => {
    const user = getCurrentUser();
    if (getRemainingTvSeconds(user) <= 0) { AudioEngine.playError(); return showToast('⏰ Bạn đã hết thời gian xem YouTube hôm nay!'); }
    AudioEngine.playClick();
    currentTvVideoId = videoId;
    const ext = document.getElementById('tv-external-yt-link') as HTMLAnchorElement | null;
    const iframe = document.getElementById('youtube-iframe') as HTMLIFrameElement | null;
    if (ext) ext.href = `https://www.youtube.com/watch?v=${videoId}`;
    if (iframe) iframe.src = `https://www.youtube.com/embed/${videoId}?autoplay=1`;
    showToast(`📺 Đang phát: ${label}`);
  };

  w.switchCustomTab = (tab: string) => {
    ['char', 'room'].forEach((t) => {
      const el = document.getElementById(`custom-tab-${t}`);
      if (el) el.style.display = t === tab ? 'block' : 'none';
    });
  };
  w.drawCharPreview = drawCharPreview;
  w.applyFashionSet = (setId: string) => {
    const st = FASHION_CATALOG.find((f) => f.id === setId) as any;
    if (!st) return;
    AudioEngine.playClick();
    draftChar.shirtColor = st.shirtColor;
    draftChar.shirtPattern = st.shirtPattern;
    draftChar.pantsColor = st.pantsColor;
    draftChar.pantsStyle = st.pantsStyle;
    renderVisualCharacterPickers();
  };
  w.selectDraftFace = (field: string, value: string) => {
    AudioEngine.playClick();
    if (field === 'skinTone') draftChar.skinTone = value;
    else if (field === 'eyeStyle') draftChar.eyeStyle = value as FaceEyeStyle;
    else if (field === 'eyeColor') draftChar.eyeColor = value;
    else if (field === 'mouthStyle') draftChar.mouthStyle = value as FaceMouthStyle;
    else if (field === 'cheekStyle') draftChar.cheekStyle = value as FaceCheekStyle;
    else if (field === 'faceAccessory') draftChar.faceAccessory = value as FaceAccessoryId;
    renderVisualCharacterPickers();
  };
  w.saveFaceCustom = () => {
    const user = getCurrentUser();
    const now = Date.now();
    const newName = (document.getElementById('custom-char-name') as HTMLInputElement)?.value.trim();
    if (newName && newName !== user.name) {
      user.name = newName;
      user.nameUpdatedAt = now;
    }
    user.skinTone = draftChar.skinTone;
    user.eyeStyle = draftChar.eyeStyle;
    user.eyeColor = draftChar.eyeColor;
    user.mouthStyle = draftChar.mouthStyle;
    user.cheekStyle = draftChar.cheekStyle;
    user.faceAccessory = draftChar.faceAccessory;
    user.memberUpdatedAt = now;
    dirtyMemberIds.add(user.id);
    AudioEngine.playSuccess();
    showToast('😊 Đã cập nhật tên & khuôn mặt nhân vật!');
    updateHUD();
    saveGame(true);
  };
  w.selectDraftShirt = (color: string, pattern: string) => { AudioEngine.playClick(); draftChar.shirtColor = color; draftChar.shirtPattern = pattern; renderVisualCharacterPickers(); };
  w.selectDraftPants = (color: string, style: string) => { AudioEngine.playClick(); draftChar.pantsColor = color; draftChar.pantsStyle = style; renderVisualCharacterPickers(); };
  w.selectDraftOutfit = (icon: string) => { AudioEngine.playClick(); draftChar.outfit = icon; renderVisualCharacterPickers(); };
  w.saveCharCustom = () => {
    const user = getCurrentUser();
    const myRoom = getMemberPrivateRoom(user);
    const curRoom = user.scene === 'private_room' ? getActivePrivateRoom() : getRoomAtPosition(user.x, user.y);
    if ((user.scene !== 'house' && user.scene !== 'private_room') || !myRoom || !curRoom || curRoom.id !== myRoom.id) {
      AudioEngine.playError();
      return showToast('🔒 Bạn chỉ có thể đổi trang phục khi mở tủ quần áo ở phòng riêng!');
    }
    const now = Date.now();
    const newName = (document.getElementById('custom-char-name') as HTMLInputElement)?.value.trim();
    if (newName && newName !== user.name) {
      user.name = newName;
      user.nameUpdatedAt = now;
    }
    Object.assign(user, draftChar);
    user.memberUpdatedAt = now;
    dirtyMemberIds.add(user.id);
    AudioEngine.playSuccess();
    showToast('✨ Đã lưu ngoại hình & trang phục!');
    updateHUD();
    saveGame(true);
  };
  w.toggleRoomPrivacy = () => {
    const user = getCurrentUser();
    const nextUnlocked = Boolean((document.getElementById('room-privacy-toggle') as HTMLInputElement)?.checked);
    setPrivateRoomUnlockedForMember(user, nextUnlocked);
    AudioEngine.playClick();
    showToast(nextUnlocked ? '🔓 Đã mở cửa phòng riêng!' : '🔒 Đã khóa phòng riêng!');
    syncPrivateRoomToolbar();
    updateHUD();
    saveGame(true);
  };
  w.changeRoomWall = () => {
    const user = getCurrentUser();
    const sel = document.getElementById('room-wall-color') as HTMLSelectElement | null;
    if (sel) setPrivateRoomWallForMember(user, sel.value);
    syncPrivateRoomToolbar();
    saveGame(true);
  };
  w.placeDecorInRoom = (decorId: string) => {
    const user = getCurrentUser();
    ensureMemberProps(user);
    const item = findAnyCatalogItem(decorId);
    if (!item || (user.scene !== 'house' && user.scene !== 'private_room')) {
      return showToast('⚠️ Hãy bước vào trong phòng riêng của bạn trước!');
    }
    const curRoom = user.scene === 'private_room' ? getActivePrivateRoom() : getRoomAtPosition(user.x, user.y);
    if (!curRoom || !curRoom.ownerIds?.includes(user.id)) return showToast('⚠️ Chỉ đặt đồ trong phòng riêng của mình!');
    const consumed = consumeItemFromBag(user, decorId);
    if (!consumed.ok) {
      AudioEngine.playError();
      return showToast('❌ Không còn vật phẩm này trong túi đồ!');
    }
    if (user.scene === 'private_room') {
      const emptySlot = ROOM_DECOR_SLOTS.find((s) => !user.roomSlots?.[s.id]);
      if (emptySlot) {
        user.roomSlots![emptySlot.id] = item.id;
        if (consumed.kind === 'lab' && consumed.labItem) {
          user.roomSlotSpecs![emptySlot.id] = { ...consumed.labItem };
        }
        user.memberUpdatedAt = Date.now();
        dirtyMemberIds.add(user.id);
        closeModal('custom-modal');
        syncPrivateRoomToolbar();
        AudioEngine.playSuccess();
        showToast(`🛋️ Đã đặt "${item.name}" vào vị trí ${emptySlot.label}!`);
        saveGame(true);
        return;
      }
    }
    user.roomDecor.push({ id: item.id, icon: item.icon || '📦', x: user.x, y: user.y - 10 });
    if (consumed.kind === 'lab' && consumed.labItem) {
      user.roomDecorSpecs![item.id] = { ...consumed.labItem };
    }
    user.memberUpdatedAt = Date.now();
    dirtyMemberIds.add(user.id);
    closeModal('custom-modal');
    AudioEngine.playSuccess();
    showToast(`🛋️ Đã đặt "${item.name}" vào phòng (số lượng trong túi -1)!`);
    saveGame(true);
  };

  w.sendDonation = () => {
    const sender = getCurrentUser();
    const recId = (document.getElementById('donate-recipient') as HTMLSelectElement)?.value;
    const amount = parseInt((document.getElementById('donate-amount') as HTMLInputElement)?.value || '0', 10) || 0;
    const note = (document.getElementById('donate-note') as HTMLInputElement)?.value.trim() || '';
    if (amount <= 0 || sender.points < amount) { AudioEngine.playError(); return showToast('❌ Số điểm không hợp lệ hoặc không đủ sao!'); }
    const receiver = state.members.find((m) => m.id === recId);
    if (!receiver || receiver.id === sender.id) return;
    if (isParent(receiver)) {
      const cap = getMaxParentPoints();
      if (receiver.points >= cap) {
        AudioEngine.playError();
        return showToast(`⚠️ ${receiver.name} đã đạt giới hạn tối đa ${cap}⭐, không thể nhận thêm!`);
      }
      if (receiver.points + amount > cap) {
        AudioEngine.playError();
        return showToast(`⚠️ ${receiver.name} chỉ có thể nhận tối đa +${cap - receiver.points}⭐ (giới hạn ${cap}⭐)!`);
      }
    }
    const now = Date.now();
    sender.points -= amount;
    sender.memberUpdatedAt = now;
    receiver.points += amount;
    receiver.adminPointsUpdatedAt = now;
    receiver.memberUpdatedAt = now;
    logActivity({
      memberId: sender.id,
      memberName: sender.name,
      action: 'gift_points',
      detail: `${sender.name} tặng ${receiver.name} +${amount}⭐${note ? ` ("${note}")` : ''}`,
      pointsDelta: -amount
    });
    closeModal('donate-modal');
    AudioEngine.playCoin();
    triggerSpeechBubble(sender, `Tặng ${receiver.name} +${amount}⭐! ${note}`, false);
    showToast(`💸 Đã tặng ${amount}⭐ cho ${receiver.name}!`);
    updateHUD();
    saveGame();
  };

  w.pressPinDigit = (d: string) => {
    if (enteredPin.length >= 4) return;
    enteredPin += String(d);
    updatePinDisplay();
    if (enteredPin.length === 4) setTimeout(verifyPin, 120);
  };
  w.clearPinDigit = () => { enteredPin = enteredPin.slice(0, -1); updatePinDisplay(); };
  w.verifyPin = verifyPin;
  w.resetPinToDefault = () => {
    const u = getCurrentUser();
    if (!isParent(u) || deviceConfig.isLockedToMember) return;
    const now = Date.now();
    state.parentPin = '1234';
    state.parentPinUpdatedAt = now;
    if (!isActiveDemoNeighborhood()) {
      localStorage.setItem('b2ks_parent_pin', '1234');
      localStorage.setItem('b2ks_parent_pin_ts', String(now));
    }
    saveGame();
    enteredPin = '';
    updatePinDisplay();
    showToast('🔑 Đã khôi phục Passcode mặc định!');
  };
  w.toggleDeviceLock = () => {
    deviceConfig.isLockedToMember = !deviceConfig.isLockedToMember;
    saveDeviceConfig();
    lastHudSignature = '';
    updateHUD();
    renderFamilySyncModal();
    showToast(deviceConfig.isLockedToMember ? `🔒 Đã khóa máy cho ${getCurrentUser().name}!` : '🔓 Đã mở khóa thiết bị!');
  };
  w.changeParentPin = () => {
    const inp = document.getElementById('new-pin-input') as HTMLInputElement | null;
    const val = (inp?.value || '').trim();
    if (!/^\d{4}$/.test(val)) { AudioEngine.playError(); return showToast('⚠️ Vui lòng nhập đúng 4 chữ số!'); }
    if (val === String(state.gamePassword || '1111')) {
      AudioEngine.playError();
      return showToast('⚠️ Passcode Phụ huynh không được trùng với Mật khẩu vào game!');
    }
    const now = Date.now();
    state.parentPin = val;
    state.parentPinUpdatedAt = now;
    if (!isActiveDemoNeighborhood()) {
      localStorage.setItem('b2ks_parent_pin', val);
      localStorage.setItem('b2ks_parent_pin_ts', String(now));
    }
    if (inp) inp.value = '';
    saveGame();
    renderFamilySyncModal();
    AudioEngine.playSuccess();
    showToast('✅ Đã lưu mã PIN Phụ huynh mới thành công!');
  };
  w.saveFirebaseUrl = async () => {
    let url = (document.getElementById('firebase-url-input') as HTMLInputElement)?.value.trim() || '';
    if (url && !url.startsWith('http')) url = `https://${url}`;
    url = url.replace(/\/+$/, '');
    deviceConfig.firebaseUrl = url;
    saveDeviceConfig();
    renderFamilySyncModal();
    if (url) {
      try {
        const res = await fetch(`${url}/${getFirebaseBasePath()}/shared.json`, { cache: 'no-store' });
        const remote = await res.json().catch(() => null);
        if (remote && Array.isArray(remote.members) && remote.members.length > 0) {
          await pullFromFirebase();
          showToast('☁️ Đã kết nối & tải dữ liệu mới nhất từ Firebase!');
          return;
        }
      } catch {
        // ignore check error
      }
      syncToFirebase([], true);
      showToast('☁️ Đã lưu link Firebase! Đang đồng bộ các máy...');
    } else showToast('⚪ Đã ngắt kết nối Firebase.');
  };
  w.exportFamilyCode = () => {
    const codeStr = btoa(unescape(encodeURIComponent(JSON.stringify(state))));
    if (navigator.clipboard) {
      navigator.clipboard.writeText(codeStr).then(() => showToast('📋 Đã copy Mã Dữ Liệu Gia Đình!'));
    } else {
      const inp = document.getElementById('import-code-input') as HTMLInputElement | null;
      if (inp) { inp.value = codeStr; inp.select(); showToast('📋 Đã điền Mã Gia Đình vào ô bên dưới — bấm Ctrl+C để copy!'); }
    }
  };
  w.importFamilyCode = () => {
    const raw = (document.getElementById('import-code-input') as HTMLInputElement)?.value.trim() || '';
    if (!raw) return;
    try {
      const parsed = JSON.parse(decodeURIComponent(escape(atob(raw))));
      if (parsed && parsed.members) {
        const keepId = deviceConfig.currentMemberId;
        state = parsed;
        state.currentUserId = keepId;
        ensureStateArrays();
        saveGame(false);
        lastHudSignature = '';
        updateHUD();
        showToast('✅ Đã nạp dữ liệu gia đình thành công!');
      }
    } catch { showToast('❌ Mã dữ liệu không hợp lệ!'); }
  };

  w.openDiningFoodPuzzleModal = () => {
    AudioEngine.init();
    AudioEngine.playClick();
    const item = DINING_FOOD_PUZZLES[Math.floor(Math.random() * DINING_FOOD_PUZZLES.length)];
    const chars = item.word.split('');
    const numToHide = Math.max(2, Math.min(chars.length - 1, Math.ceil(chars.length * 0.45)));
    const indices = chars.map((_, idx) => idx).sort(() => Math.random() - 0.5).slice(0, numToHide).sort((a, b) => a - b);
    activeFoodPuzzle = { item, hiddenIndices: indices, hiddenSet: new Set(indices), eatStatus: getActivityStatus(getCurrentUser(), 'eat') };
    const modal = document.getElementById('dining-puzzle-modal');
    if (modal) modal.style.display = 'flex';
    renderDiningFoodPuzzle();
  };
  w.handleFoodPuzzleSlotInput = (idx: number, el: HTMLInputElement) => {
    el.value = el.value.replace(/[^a-zA-Z]/g, '').toUpperCase();
    if (el.value.length === 1 && activeFoodPuzzle) {
      const pos = activeFoodPuzzle.hiddenIndices.indexOf(idx);
      if (pos !== -1 && pos + 1 < activeFoodPuzzle.hiddenIndices.length) {
        document.getElementById(`food-slot-${activeFoodPuzzle.hiddenIndices[pos + 1]}`)?.focus();
      }
    }
  };
  w.handleFoodPuzzleSlotKeydown = (e: KeyboardEvent, idx: number) => {
    if (e.key === 'Enter') return w.submitDiningFoodPuzzle();
    const target = e.target as HTMLInputElement;
    if (e.key === 'Backspace' && !target.value && activeFoodPuzzle) {
      const pos = activeFoodPuzzle.hiddenIndices.indexOf(idx);
      if (pos > 0) document.getElementById(`food-slot-${activeFoodPuzzle.hiddenIndices[pos - 1]}`)?.focus();
    }
  };
  w.submitDiningFoodPuzzle = () => {
    if (!activeFoodPuzzle) return;
    const { item, hiddenSet } = activeFoodPuzzle;
    const chars = item.word.split('');
    let guessedWord = '';
    for (let i = 0; i < chars.length; i++) {
      if (!hiddenSet.has(i)) guessedWord += chars[i];
      else guessedWord += ((document.getElementById(`food-slot-${i}`) as HTMLInputElement)?.value.trim().toUpperCase() || '');
    }
    const fb = document.getElementById('dining-puzzle-feedback');
    if (guessedWord.length < chars.length) {
      AudioEngine.playError();
      if (fb) { fb.style.color = '#E67E22'; fb.textContent = '⚠️ Bạn hãy điền đầy đủ tất cả các ô chữ còn thiếu nhé!'; }
      return;
    }
    if (guessedWord === item.word) {
      closeModal('dining-puzzle-modal');
      const curU = getCurrentUser();
      performRoutineActivity(curU, 'eat', `Yummy ${String(item.word || '').toLowerCase()}! (${item.vi}) 🍽️`);
      evaluateAndUnlockMemberBadges(curU, item.word);
      saveGame();
    } else {
      AudioEngine.playError();
      if (fb) { fb.style.color = '#E74C3C'; fb.textContent = `❌ "${guessedWord}" chưa chính xác, hãy thử lại nhé!`; }
    }
  };

  // Arcade & Soccer bindings onto window
  w.closeArcadeModal = arcadeEngine.closeArcadeModal;
  w.createArcadeLobby = arcadeEngine.createArcadeLobby;
  w.joinArcadeLobby = arcadeEngine.joinArcadeLobby;
  w.toggleArcadeReady = arcadeEngine.toggleArcadeReady;
  w.leaveArcadeLobby = arcadeEngine.leaveArcadeLobby;
  w.startOnlineArcadeMatch = arcadeEngine.startOnlineArcadeMatch;
  w.resetArcadeToIdle = arcadeEngine.resetArcadeToIdle;
  w.playOnlineTicTacToeCell = arcadeEngine.playOnlineTicTacToeCell;
  w.forfeitOnlineMatch = arcadeEngine.forfeitOnlineMatch;
  w.buzzOnlinePlayerIn = arcadeEngine.buzzOnlinePlayerIn;
  w.answerOnlineBuzzerQuestion = arcadeEngine.answerOnlineBuzzerQuestion;
  w.dashOnlineArcadeShip = arcadeEngine.dashOnlineArcadeShip;
  w.fireOnlineArcadeShip = arcadeEngine.fireOnlineArcadeShip;
  w.openSoloChessSetup = arcadeEngine.openSoloChessSetup;
  w.selectSoloChessDifficulty = arcadeEngine.selectSoloChessDifficulty;
  w.selectSoloChessColor = arcadeEngine.selectSoloChessColor;
  w.startSoloChessMatch = arcadeEngine.startSoloChessMatch;
  w.clickChessSquare = arcadeEngine.clickChessSquare;
  w.confirmChessPromotion = arcadeEngine.confirmChessPromotion;
  w.flipChessBoard = arcadeEngine.flipChessBoard;
  w.undoSoloChessMove = arcadeEngine.undoSoloChessMove;
  w.resignSoloChessMatch = arcadeEngine.resignSoloChessMatch;
  w.exitSoloChessToLobby = arcadeEngine.exitSoloChessToLobby;
  w.offerOnlineChessDraw = arcadeEngine.offerOnlineChessDraw;
  w.respondOnlineChessDraw = arcadeEngine.respondOnlineChessDraw;

  w.closeSoccerModal = () => closeModal('soccer-modal');
  w.restartSoccerMatch = () => {
    AudioEngine.playClick();
    soccerGame.restartSoloMatch();
  };
  w.switchSoccerToSolo = () => soccerGame.switchToSoloMode();
  w.switchSoccerTo2P = () => soccerGame.switchTo2PMode();
  w.createSoccer2PRoom = () => soccerGame.create2PRoom();
  w.joinSoccer2PRoom = () => soccerGame.join2PRoom();
  w.toggleSoccer2PReady = () => soccerGame.toggle2PReady();
  w.startSoccer2PMatch = () => soccerGame.start2PMatch();
  w.leaveSoccer2PRoom = () => soccerGame.leave2PRoom();
  w.spectateSoccerMatch = () => soccerGame.spectateMatch();
  w.soccerTouchDir = (dir: 'up' | 'down' | 'left' | 'right', down: boolean) => soccerGame.setTouchDir(dir, down);
  w.soccerKick = () => soccerGame.kickBall();
  w.soccerPickPenaltyZone = (zone: PenaltyZoneId) => soccerGame.pickPenaltyZone(zone);
  w.soccerCanvasKick = (ev: MouseEvent) => {
    const c = document.getElementById('soccer-canvas') as HTMLCanvasElement | null;
    if (!c) return;
    const rect = c.getBoundingClientRect();
    const tx = ((ev.clientX - rect.left) / rect.width) * c.width;
    const ty = ((ev.clientY - rect.top) / rect.height) * c.height;
    soccerGame.kickBall(tx, ty);
  };

  function claimComicReadReward(comicId: string, comicTitle: string): { ok: boolean; awarded: number; msg: string } {
    const me = getCurrentUser();
    ensureMemberProps(me);
    const stats = me.comicReadStats!;
    if (!stats.completedIds.includes(comicId)) {
      stats.completedIds.push(comicId);
    }
    const cfg = getActivityConfig('read_comic');
    const now = Date.now();
    const cooldownMs = cfg.cooldownMs ?? 120 * 1000;
    const maxPerDay = cfg.maxPerDay ?? 5;

    if (!cfg.enabled || cfg.reward <= 0) {
      me.memberUpdatedAt = now;
      saveGame(true);
      updateHUD();
      notifySubscribers();
      return {
        ok: true,
        awarded: 0,
        msg: `✅ Đã hoàn thành truyện "${comicTitle}"! (Bố/Mẹ đang tắt thưởng sao cho hoạt động đọc truyện)`
      };
    }

    const sinceLast = now - (stats.lastReadAt || 0);
    if (stats.lastReadAt > 0 && cooldownMs > 0 && sinceLast < cooldownMs) {
      const waitSec = Math.ceil((cooldownMs - sinceLast) / 1000);
      me.memberUpdatedAt = now;
      saveGame(true);
      notifySubscribers();
      return {
        ok: true,
        awarded: 0,
        msg: `✅ Chính xác! Đã lưu tiến độ đọc "${comicTitle}". Hãy chờ ${waitSec}s để nhận sao lượt tiếp theo nhé!`
      };
    }

    if (stats.count >= maxPerDay) {
      me.memberUpdatedAt = now;
      saveGame(true);
      notifySubscribers();
      return {
        ok: true,
        awarded: 0,
        msg: `✅ Chính xác! Hôm nay bạn đã nhận đủ ${maxPerDay} lượt thưởng đọc truyện rồi nhé!`
      };
    }

    const petBonus = getMemberPetBonuses(me);
    const totalAward = cfg.reward + petBonus.starBonus;
    me.points += totalAward;
    stats.count += 1;
    stats.lastReadAt = now;
    me.memberUpdatedAt = now;
    me.pointsUpdatedAt = now;

    AudioEngine.playCoin();
    triggerConfetti();
    triggerSpeechBubble(me, `I finished reading "${comicTitle}"! 📚✨`, true);
    logActivity({
      memberId: me.id,
      memberName: me.name,
      action: 'read_comic',
      detail: `Đọc xong truyện tranh "${comicTitle}" (+${totalAward}⭐)`,
      pointsDelta: totalAward
    });
    showToast(
      petBonus.starBonus > 0
        ? `📚 Tuyệt vời! Hoàn thành "${comicTitle}" nhận +${totalAward}⭐ (gồm +${petBonus.starBonus}⭐ Thú cưng)!`
        : `📚 Tuyệt vời! Hoàn thành truyện "${comicTitle}" nhận +${totalAward}⭐!`
    );
    evaluateAndUnlockMemberBadges(me, comicTitle);
    updateHUD();
    saveGame(true);
    notifySubscribers();

    return {
      ok: true,
      awarded: totalAward,
      msg: `🎉 Chính xác! Bạn nhận được +${totalAward}⭐ khi hoàn thành "${comicTitle}"!`
    };
  }

  // React Bridge
  const bridge: B2KSBridge = {
    getState: () => state,
    getCurrentUser,
    isParent,
    getFirebaseUrl: () => deviceConfig.firebaseUrl || '',
    saveGame,
    updateHUD,
    showToast,
    requestParentAccess,
    playCoin: () => AudioEngine.playCoin(),
    playClick: () => AudioEngine.playClick(),
    playSuccess: () => AudioEngine.playSuccess(),
    playError: () => AudioEngine.playError(),
    triggerConfetti,
    triggerSpeechBubble,
    logActivity,
    speakEnglish,
    speakEnglishWithGender,
    syncEnglishBankToFirebase,
    syncCrossWorldRequestsToFirebase,
    syncFleaMarketToFirebase,
    syncActivityLogsToFirebase,
    findCatalogItem: findAnyCatalogItem,
    renderItemSVG: (id: string, size = 54) => renderItemIllustrationSVG(id, size, findAnyCatalogItem),
    openReactModal,
    closeReactModal,
    openParentMiniWindow: () => w.openParentMiniWindow(),
    getMemberLocationLabel: getMemberLocationText,
    claimComicReadReward,
    approveFamilyQuest,
    evaluateMemberAchievementsById: (memberId: string) => {
      const m = state.members.find((x) => x.id === memberId);
      if (m) {
        evaluateAndUnlockMemberBadges(m);
        saveGame(true);
        updateHUD();
      }
    },
    getMaxParentPoints,
    getFamilyName: () => state.familyName || 'B2KS',
    setFamilyName: (nextName: string) => {
      const clean = String(nextName || '').trim();
      if (!clean) return { ok: false, msg: 'Tên gia đình không được để trống!' };
      const now = Date.now();
      state.familyName = clean.slice(0, 24);
      state.familyNameUpdatedAt = now;
      if (!isActiveDemoNeighborhood()) {
        deviceConfig.lastFamilyName = state.familyName;
        saveDeviceConfig();
        localStorage.setItem(LAST_FAMILY_KEY, state.familyName);
      }
      lastHudSignature = '';
      updateFamilyBrandingDOM();
      updateHUD();
      saveGame(true);
      return { ok: true, msg: `✅ Đã đổi tên gia đình thành "${state.familyName}"!` };
    },
    getResolvedLocations: (includeHidden = false) => resolveNeighborhoodLocations(state, Boolean(includeHidden)),
    getResolvedLandmarks: () => resolveEditableLandmarks(state),
    getMapTheme: () => normalizeMapTerrainTheme(state.mapTheme),
    setMapTheme: (theme: MapTerrainTheme) => {
      const nextTheme = normalizeMapTerrainTheme(theme);
      state.mapTheme = nextTheme;
      state.mapThemeUpdatedAt = Date.now();
      syncParkedSlotVehiclesForCurrentUser(getCurrentUser(), true);
      saveGame(true);
      updateHUD();
      notifySubscribers();
      const label = MAP_TERRAIN_THEMES.find((t) => t.id === nextTheme)?.name || nextTheme;
      return { ok: true, msg: `🗺️ Đã chuyển địa hình khu phố sang: ${label}!` };
    },
    setBuildingLayouts: (layouts: Record<string, BuildingLayoutOverride>) => {
      state.buildingLayouts = layouts || {};
      state.buildingLayoutsUpdatedAt = Date.now();
      if (activeNavTargetId && state.buildingLayouts[activeNavTargetId]?.hidden) {
        activeNavTargetId = null;
      }
      syncParkedSlotVehiclesForCurrentUser(getCurrentUser(), true);
      saveGame(true);
      updateHUD();
      notifySubscribers();
    },
    resetBuildingLayouts: () => {
      state.buildingLayouts = {};
      state.buildingLayoutsUpdatedAt = Date.now();
      syncParkedSlotVehiclesForCurrentUser(getCurrentUser(), true);
      saveGame(true);
      updateHUD();
      notifySubscribers();
    },
    setDecorativeBuildings: (items: DecorativeBuildingItem[]) => {
      state.decorativeBuildings = normalizeDecorativeBuildings(items);
      state.decorativeBuildingsInitialized = true;
      state.decorativeBuildingsUpdatedAt = Date.now();
      syncParkedSlotVehiclesForCurrentUser(getCurrentUser(), true);
      saveGame(true);
      notifySubscribers();
    },
    resetDecorativeBuildings: () => {
      state.decorativeBuildings = DEFAULT_DECORATIVE_BUILDINGS.map((d) => ({ ...d }));
      state.decorativeBuildingsInitialized = true;
      state.decorativeBuildingsUpdatedAt = Date.now();
      syncParkedSlotVehiclesForCurrentUser(getCurrentUser(), true);
      saveGame(true);
      notifySubscribers();
    },
    getBillboardText: () =>
      typeof state.billboardText === 'string' && state.billboardText.trim()
        ? state.billboardText.trim()
        : DEFAULT_BILLBOARD_TEXT,
    setBillboardText: (nextText: string) => {
      const clean = String(nextText || '').replace(/\s+/g, ' ').trim().slice(0, 140);
      if (!clean) return { ok: false, msg: '⚠️ Nội dung bảng quảng cáo không được để trống!' };
      const now = Date.now();
      const cur = normalizeBillboardSettings(state.billboards, state.billboardText);
      state.billboardText = clean;
      state.billboardUpdatedAt = now;
      state.billboards = {
        ...cur,
        board1: { ...cur.board1, text: clean }
      };
      state.billboardsUpdatedAt = now;
      saveGame(true);
      return { ok: true, msg: '✅ Đã cập nhật & đồng bộ nội dung Bảng quảng cáo cho cả khu phố!' };
    },
    getBillboardSettings: () => normalizeBillboardSettings(state.billboards, state.billboardText),
    setBillboardSettings: (nextSettings: BillboardSettings) => {
      const b1Raw = String(nextSettings?.board1?.text || '').replace(/\s+/g, ' ').trim();
      const b2Raw = String(nextSettings?.board2?.text || '').replace(/\s+/g, ' ').trim();
      if (!b1Raw || !b2Raw) {
        return { ok: false, msg: '⚠️ Nội dung chạy chữ của cả 2 bảng LED không được để trống!' };
      }
      const normalized = normalizeBillboardSettings(nextSettings, b1Raw);
      const now = Date.now();
      state.billboards = normalized;
      state.billboardsUpdatedAt = now;
      state.billboardText = normalized.board1.text;
      state.billboardUpdatedAt = now;
      saveGame(true);
      return { ok: true, msg: '✅ Đã lưu & đồng bộ cấu hình 2 Bảng Quảng Cáo LED cho cả khu phố!' };
    },
    setGamePassword: (nextPw: string) => {
      const clean = String(nextPw || '').trim();
      if (clean.length < 4) return { ok: false, msg: 'Mật khẩu vào game phải từ 4 ký tự trở lên!' };
      if (clean === String(state.parentPin || '1234')) {
        return { ok: false, msg: 'Mật khẩu vào game không được trùng với Passcode Phụ huynh!' };
      }
      state.gamePassword = clean;
      state.gamePasswordUpdatedAt = Date.now();
      saveGame(true);
      return { ok: true, msg: `✅ Đã cập nhật mật khẩu vào game thành "${clean}"!` };
    },
    setParentPin: (nextPin: string) => {
      const clean = String(nextPin || '').trim();
      if (clean.length < 4) return { ok: false, msg: 'Passcode Phụ huynh phải từ 4 ký tự trở lên!' };
      if (clean === String(state.gamePassword || '1111')) {
        return { ok: false, msg: 'Passcode Phụ huynh không được trùng với Mật khẩu vào game!' };
      }
      const now = Date.now();
      state.parentPin = clean;
      state.parentPinUpdatedAt = now;
      saveGame(true);
      return { ok: true, msg: `✅ Đã cập nhật Passcode Phụ huynh thành "${clean}"!` };
    },
    updateMemberProfile: (memberId: string, patch: { name?: string; age?: number; role?: string }) => {
      const target = state.members.find((m) => m.id === memberId);
      if (!target) return { ok: false, msg: 'Không tìm thấy thành viên!' };
      const now = Date.now();
      if (typeof patch.name === 'string') {
        const cleanName = patch.name.trim();
        if (!cleanName) return { ok: false, msg: 'Tên thành viên không được để trống!' };
        const sliced = cleanName.slice(0, 20);
        if (sliced !== target.name) {
          target.name = sliced;
          target.nameUpdatedAt = now;
        }
      }
      if (typeof patch.age === 'number' && !Number.isNaN(patch.age)) {
        target.age = Math.max(1, Math.min(120, Math.round(patch.age)));
      }
      if (typeof patch.role === 'string' && ['Bố', 'Mẹ', 'Con gái', 'Con trai'].includes(patch.role)) {
        const wasParent = isParent(target);
        const willBeParent = patch.role === 'Bố' || patch.role === 'Mẹ';
        if (wasParent && !willBeParent) {
          const otherParents = state.members.filter((m) => m.id !== target.id && isParent(m));
          if (otherParents.length === 0) {
            return { ok: false, msg: 'Cần giữ lại ít nhất 1 Phụ Huynh trong gia đình!' };
          }
        }
        target.role = patch.role;
      }
      target.memberUpdatedAt = now;
      dirtyMemberIds.add(target.id);
      lastHudSignature = '';
      updateHUD();
      saveGame(true);
      return { ok: true, msg: `✅ Đã cập nhật hồ sơ của ${target.name}!` };
    },
    addMember: (name: string, role: string, age?: number) => {
      const cleanName = String(name || '').trim().slice(0, 20);
      if (!cleanName) return { ok: false, msg: 'Vui lòng nhập tên thành viên!' };
      const validRole = ['Bố', 'Mẹ', 'Con gái', 'Con trai'].includes(role) ? role : 'Con gái';
      const now = Date.now();
      const parentRole = validRole === 'Bố' || validRole === 'Mẹ';
      const defaultAge = typeof age === 'number' && !Number.isNaN(age) && age > 0
        ? Math.max(1, Math.min(120, Math.round(age)))
        : parentRole
          ? 36
          : 10;
      const newMember: Member = {
        id: `member_${now}_${Math.random().toString(36).slice(2, 5)}`,
        name: cleanName,
        role: validRole,
        age: defaultAge,
        points: parentRole ? 150 : 30,
        pointsUpdatedAt: now,
        adminPointsUpdatedAt: now,
        memberUpdatedAt: now,
        hairStyle: validRole === 'Con gái' ? 'pigtails' : validRole === 'Mẹ' ? 'long' : 'short',
        hairColor: '#2C3E50',
        shirtColor: parentRole ? '#2980B9' : '#E67E22',
        shirtPattern: 'star',
        pantsColor: '#34495E',
        pantsStyle: validRole === 'Con gái' || validRole === 'Mẹ' ? 'skirt' : 'pants',
        outfit: '',
        inventory: [],
        vouchers: [],
        petAccessories: [],
        petFoodInventory: {},
        pets: [],
        roomUnlocked: false,
        roomWall: '#FCF3CF',
        roomDecor: [],
        roomSlots: {},
        customLabItems: [],
        unlockedZooAnimals: [],
        englishQuizHistory: [],
        unlockedAchievements: [],
        englishWordsUsed: [],
        completedTaskCount: 0,
        speakingLevel: 1,
        speakingStreak: 0,
        speakingHistory: [],
        helperRobot: parentRole ? undefined : { skin: validRole === 'Con trai' ? 'gundam' : 'doraemon', reminders: [], updatedAt: now },
        scene: 'house',
        x: 560,
        y: 650,
        dir: 'down',
        speech: null
      };
      ensureMemberProps(newMember);
      state.members.push(newMember);
      logActivity({
        memberId: newMember.id,
        memberName: newMember.name,
        action: 'member_add',
        detail: `Thêm thành viên mới: ${newMember.name} (${newMember.role}, ${newMember.age}t)`
      });
      lastHudSignature = '';
      AudioEngine.playSuccess();
      updateHUD();
      saveGame(true);
      return { ok: true, msg: `👨‍👩‍👧‍👦 Đã thêm thành viên "${newMember.name}" (${newMember.role})!`, member: newMember };
    },
    removeMember: (memberId: string) => {
      const idx = state.members.findIndex((m) => m.id === memberId);
      if (idx === -1) return { ok: false, msg: 'Không tìm thấy thành viên cần xóa!' };
      const target = state.members[idx];
      if (target.id === state.currentUserId) {
        return { ok: false, msg: 'Không thể xóa thành viên đang đăng nhập! Hãy đổi sang tài khoản khác trước.' };
      }
      if (isParent(target)) {
        const remainingParents = state.members.filter((m) => m.id !== target.id && isParent(m));
        if (remainingParents.length === 0) {
          return { ok: false, msg: 'Cần giữ lại ít nhất 1 Phụ Huynh trong gia đình!' };
        }
      }
      if (state.members.length <= 1) {
        return { ok: false, msg: 'Gia đình phải có ít nhất 1 thành viên!' };
      }
      state.members.splice(idx, 1);
      state.tasks = state.tasks
        .filter((t) => !(t.assigneeId === target.id && t.type !== 'family_quest'))
        .map((t) =>
          t.type === 'family_quest' && Array.isArray(t.participantIds)
            ? { ...t, participantIds: t.participantIds.filter((pid) => pid !== target.id) }
            : t
        );
      // Remove deleted member from durable archive & ledger so reload doesn't resurrect orphaned data
      if (!isActiveDemoNeighborhood()) {
        try {
          const archKey = getMemberArchiveKey();
          const arch = JSON.parse(localStorage.getItem(archKey) || '{}');
          if (arch && arch[target.id]) {
            delete arch[target.id];
            localStorage.setItem(archKey, JSON.stringify(arch));
          }
        } catch {
          // ignore
        }
        if (deviceConfig.firebaseUrl) {
          const fbBase = getFirebaseBasePath();
          fetch(`${deviceConfig.firebaseUrl}/${fbBase}/member_data/${target.id}.json`, { method: 'DELETE' }).catch(() => {});
          fetch(`${deviceConfig.firebaseUrl}/${fbBase}/live_pos/${target.id}.json`, { method: 'DELETE' }).catch(() => {});
        }
      }
      logActivity({
        memberId: getCurrentUser().id,
        memberName: getCurrentUser().name,
        action: 'member_remove',
        detail: `Đã xóa thành viên: ${target.name} (${target.role})`
      });
      lastHudSignature = '';
      AudioEngine.playClick();
      updateHUD();
      saveGame(true);
      return { ok: true, msg: `🗑️ Đã xóa thành viên "${target.name}" khỏi gia đình.` };
    },
    resetMemberPosition: (memberId: string) => {
      const target = state.members.find((m) => m.id === memberId);
      if (!target) return { ok: false, msg: 'Không tìm thấy thành viên cần reset vị trí!' };
      const now = Math.max(Date.now(), (target.positionResetAt || 0) + 1, (target.memberUpdatedAt || 0) + 1);
      const gatePos = resolveHouseGateSpawnPosition(0, 1);
      applyPositionResetToMember(target, gatePos, now, target.id === getCurrentUser().id);
      touchMemberData(target, now);
      pushResetLivePosToFirebase(target, now);
      logActivity({
        memberId: target.id,
        memberName: target.name,
        action: 'member_reset_pos',
        detail: `${getCurrentUser().name} đã reset vị trí của ${target.name} về trước cổng nhà`
      });
      lastHudSignature = '';
      AudioEngine.playSuccess();
      updateHUD();
      saveGame(true);
      notifySubscribers();
      return { ok: true, msg: `🏠 Đã đưa ${target.name} về trước cổng nhà!` };
    },
    resetAllMemberPositions: () => {
      if (!state.members.length) return { ok: false, count: 0, msg: 'Không có thành viên nào trong gia đình!' };
      const total = state.members.length;
      const baseNow = Date.now();
      const curIdNow = getCurrentUser().id;
      state.members.forEach((m, idx) => {
        const ts = Math.max(baseNow, (m.positionResetAt || 0) + 1, (m.memberUpdatedAt || 0) + 1);
        const gatePos = resolveHouseGateSpawnPosition(idx, total);
        applyPositionResetToMember(m, gatePos, ts, m.id === curIdNow);
        touchMemberData(m, ts);
        pushResetLivePosToFirebase(m, ts);
      });
      logActivity({
        memberId: curIdNow,
        memberName: getCurrentUser().name,
        action: 'member_reset_pos',
        detail: `${getCurrentUser().name} đã reset vị trí toàn bộ ${total} thành viên về trước cổng nhà`
      });
      lastHudSignature = '';
      AudioEngine.playSuccess();
      updateHUD();
      saveGame(true);
      notifySubscribers();
      return { ok: true, count: total, msg: `🏠 Đã đưa toàn bộ ${total} thành viên về trước cổng nhà!` };
    },
    fetchOtherFamiliesDirectory: () => fetchOtherFamiliesDirectoryInternal(),
    getBgmTheme: () => AudioEngine.themeId,
    setBgmTheme: (themeId: BgmThemeId) => {
      AudioEngine.init();
      AudioEngine.setTheme(themeId);
      state.bgmTheme = themeId;
      saveGame(false);
      notifySubscribers();
    },
    isAudioMuted: () => AudioEngine.isMuted,
    toggleAudioMuted: () => {
      const muted = AudioEngine.toggleMute();
      notifySubscribers();
      return muted;
    },
    setAudioTempPaused: (paused: boolean) => {
      AudioEngine.setTempPaused(paused);
    },
    getNotificationStatus,
    requestNotificationPermission,
    toggleTaskNotifications: () => w.toggleTaskNotifications(),
    openFamilySyncModal: () => openModal('family-sync-modal'),
    sendTestNotification,
    setGameUnlocked: (unlocked: boolean) => {
      isGameUnlocked = unlocked;
      if (unlocked) {
        AudioEngine.init();
        if (state.bgmTheme && state.bgmTheme !== AudioEngine.themeId) {
          AudioEngine.setTheme(state.bgmTheme);
        }
        syncSeenTasksBaseline();
        updateNotificationHudUI();
        fetchGlobalAdminAnnouncement(true);
        fetchGlobalActivityConfigs(true);
        fetchGlobalFleaMarketListings(true);
        refreshGlobalLeaderboardDirectory(true);
        lastHudSignature = '';
        updateHUD();
      }
      notifySubscribers();
    },
    getActiveFamilySlug: () => getActiveFamilySlug(),
    isB2KSDad: () => getActiveFamilySlug() === 'b2ks' && getCurrentUser().role === 'Bố',
    canAccessMiniGarage: () => canAccessWorkshop() || canAccessVehicleCollectionNow(),
    canCraftInMiniGarage: () => canAccessWorkshop(),
    buyGaragePart: (partId: string) => {
      if (!canAccessWorkshop()) {
        AudioEngine.playError();
        return { ok: false, msg: '🚧 Hãy quay về khu phố của gia đình bạn để mua phụ tùng Mini Garage!' };
      }
      const part = GARAGE_PARTS_BY_ID[partId];
      if (!part) return { ok: false, msg: 'Không tìm thấy phụ tùng này!' };
      const me = getCurrentUser();
      ensureMemberProps(me);
      if ((me.ownedGarageParts || []).includes(partId)) {
        return { ok: false, msg: `Bạn đã sở hữu "${part.name}" rồi!` };
      }
      if (me.points < part.price) {
        AudioEngine.playError();
        return { ok: false, msg: `⚠️ Cần ${part.price}⭐ để mua "${part.name}" (hiện có ${me.points}⭐)!` };
      }
      const now = Date.now();
      me.points -= part.price;
      me.pointsUpdatedAt = now;
      me.memberUpdatedAt = Math.max(now, (me.memberUpdatedAt || 0) + 1);
      me.ownedGarageParts = [...(me.ownedGarageParts || []), partId];
      dirtyMemberIds.add(me.id);
      logActivity({
        memberId: me.id,
        memberName: me.name,
        action: 'flea_market',
        detail: `Mua phụ tùng Mini Garage: ${part.icon} ${part.name} (-${part.price}⭐)`,
        pointsDelta: -part.price
      });
      AudioEngine.playCoin();
      updateHUD();
      saveGame(true);
      notifySubscribers();
      return { ok: true, msg: `✅ Đã mua ${part.icon} ${part.name} (-${part.price}⭐)!` };
    },
    saveGarageVehicle: (rawVehicle: GarageVehicleConfig, _equipNow = false) => {
      if (!canAccessWorkshop()) {
        AudioEngine.playError();
        return { ok: false, msg: '🚧 Hãy quay về khu phố của gia đình bạn để chế tạo & lưu xe trong Mini Garage!' };
      }
      const me = getCurrentUser();
      ensureMemberProps(me);
      const list = [...(me.garageVehicles || [])];
      const existingIdx = list.findIndex((v) => v.id === rawVehicle?.id);
      const isEditingExistingSameParts =
        existingIdx !== -1 &&
        list[existingIdx].chassisId === rawVehicle.chassisId &&
        list[existingIdx].bodyId === rawVehicle.bodyId &&
        list[existingIdx].wheelsId === rawVehicle.wheelsId &&
        list[existingIdx].engineId === rawVehicle.engineId &&
        list[existingIdx].addonId === rawVehicle.addonId;

      if (isEditingExistingSameParts) {
        const prevEnergy = getVehicleEnergyPct(list[existingIdx]);
        const cleanUpdate = normalizeGarageVehicleConfig({
          ...rawVehicle,
          energyPct: rawVehicle.energyPct ?? prevEnergy
        });
        if (!cleanUpdate) return { ok: false, msg: 'Cấu hình xe chưa hợp lệ!' };
        cleanUpdate.energyPct = prevEnergy;
        list[existingIdx] = cleanUpdate;
        me.garageVehicles = list;
        me.activeVehicleId = cleanUpdate.id;
        me.memberUpdatedAt = Math.max(Date.now(), (me.memberUpdatedAt || 0) + 1);
        dirtyMemberIds.add(me.id);
        deployedVehicles.forEach((dv) => {
          if (dv.vehicleId === cleanUpdate.id) {
            dv.config = { ...cleanUpdate };
            dv.ownerName = me.name;
          }
        });
        AudioEngine.playSuccess();
        updateHUD();
        saveGame(true);
        notifySubscribers();
        return {
          ok: true,
          vehicle: cleanUpdate,
          msg: `🎨 Đã cập nhật màu sắc & kích thước cho "${cleanUpdate.name}"!`
        };
      }

      if (list.length >= GARAGE_MAX_SAVED_VEHICLES) {
        AudioEngine.playError();
        return { ok: false, msg: `⚠️ Mỗi thành viên chỉ giữ tối đa ${GARAGE_MAX_SAVED_VEHICLES} xe trong Bộ sưu tập!` };
      }
      const owned = me.ownedGarageParts || [];
      const rollout = getGarageRolloutStatus(rawVehicle, owned);
      if (rollout.incompatible) {
        AudioEngine.playError();
        return { ok: false, msg: '⚠️ Không thể ghép chung bộ phận khác hệ (Scooter 2 bánh / Ô tô 4 bánh / Xe bay)!' };
      }
      if (rollout.missingSlots.length > 0) {
        AudioEngine.playError();
        return { ok: false, msg: '⚠️ Vui lòng chọn đủ các bộ phận bắt buộc (Khung, Thân, Động cơ và Bánh xe nếu cần) trước khi Xuất xưởng!' };
      }
      if (rollout.unownedSlots.length > 0) {
        AudioEngine.playError();
        return { ok: false, msg: '🔒 Bạn cần mua đủ tất cả bộ phận đang lắp trước khi Xuất xưởng!' };
      }

      const newVehId = `veh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const clean = normalizeGarageVehicleConfig({
        ...rawVehicle,
        id: newVehId,
        addonId: rawVehicle.addonId || 'ad_none',
        createdAt: Date.now()
      });
      if (!clean) return { ok: false, msg: 'Cấu hình xe chưa hợp lệ!' };

      // Consume used shop parts so player buys new parts to craft another vehicle
      const consumedSet = new Set(rollout.consumedPartIds);
      me.ownedGarageParts = owned.filter((pid) => !consumedSet.has(pid));

      list.unshift(clean);
      const now = Date.now();
      me.garageVehicles = list;
      me.activeVehicleId = clean.id;
      me.memberUpdatedAt = Math.max(now, (me.memberUpdatedAt || 0) + 1);
      dirtyMemberIds.add(me.id);
      AudioEngine.playSuccess();
      triggerConfetti();
      updateHUD();
      saveGame(true);
      notifySubscribers();
      return {
        ok: true,
        vehicle: clean,
        msg: `🏭 Đã xuất xưởng "${clean.name}" vào Bộ sưu tập! Phụ tùng đã lắp được tiêu hao trong Cửa hàng.`
      };
    },
    deleteGarageVehicle: (vehicleId: string) => {
      if (!canAccessVehicleCollectionNow()) {
        AudioEngine.playError();
        return { ok: false, msg: '🚧 Hãy quay về khu phố của gia đình bạn để quản lý xe Mini Garage!' };
      }
      const me = getCurrentUser();
      ensureMemberProps(me);
      const before = me.garageVehicles || [];
      const target = before.find((v) => v.id === vehicleId);
      if (!target) return { ok: false, msg: 'Không tìm thấy mẫu xe cần xóa!' };
      const next = before.filter((v) => v.id !== vehicleId);
      me.garageVehicles = next;
      deployedVehicles = deployedVehicles.filter((dv) => dv.vehicleId !== vehicleId);
      chargingVehicleSessions.delete(vehicleId);
      if (me.parkedVehicleSlots) delete me.parkedVehicleSlots[vehicleId];
      if (me.activeVehicleId === vehicleId) {
        me.activeVehicleId = next[0]?.id ?? null;
        if (me.isDrivingVehicle) exitVehicleOnSceneOrMemberChange(me);
      }
      me.memberUpdatedAt = Math.max(Date.now(), (me.memberUpdatedAt || 0) + 1);
      dirtyMemberIds.add(me.id);
      AudioEngine.playClick();
      updateHUD();
      saveGame(true);
      notifySubscribers();
      return { ok: true, msg: `🗑️ Đã xóa mẫu xe "${target.name}".` };
    },
    equipGarageVehicle: (vehicleId: string | null, startDriving = false) => {
      if (!vehicleId) {
        return storeVehicleIntoMiniGarage();
      }
      if (startDriving) {
        return deployVehicleAtMiniGarage(vehicleId);
      }
      if (!canAccessVehicleCollectionNow()) {
        AudioEngine.playError();
        return { ok: false, msg: '🚧 Hãy quay về khu phố của gia đình bạn để chọn xe Mini Garage!' };
      }
      const me = getCurrentUser();
      ensureMemberProps(me);
      const found = (me.garageVehicles || []).find((v) => v.id === vehicleId);
      if (!found) return { ok: false, msg: 'Không tìm thấy mẫu xe này!' };
      me.activeVehicleId = found.id;
      me.memberUpdatedAt = Math.max(Date.now(), (me.memberUpdatedAt || 0) + 1);
      dirtyMemberIds.add(me.id);
      AudioEngine.playClick();
      updateHUD();
      saveGame(true);
      notifySubscribers();
      return {
        ok: true,
        msg: `✅ Đã chọn mẫu xe "${found.name}" trong Mini Garage!`
      };
    },
    deployGarageVehicleAtGarage: (vehicleId: string) => deployVehicleAtMiniGarage(vehicleId),
    storeGarageVehicle: (vehicleId?: string | null) => storeVehicleIntoMiniGarage(vehicleId),
    getDeployedVehicleStatus: () => buildDrivingHudSnapshot(getCurrentUser()),
    getDeployedVehicles: () => [...deployedVehicles],
    toggleDrivingVehicle: () => {
      const me = getCurrentUser();
      ensureMemberProps(me);
      if (me.scene !== 'neighborhood') {
        AudioEngine.playError();
        showToast('🚧 Chỉ có thể lái xe khi đang ở ngoài đường khu phố!');
        return { ok: false, driving: false, msg: 'Hãy ra ngoài khu phố để lái xe!' };
      }
      const activeLocs = resolveNeighborhoodLocations(getActiveWorldLocationsState());
      const curTheme = isVisitingWorld() && visitingWorld ? visitingWorld.hostMapTheme : state.mapTheme;
      if (me.isDrivingVehicle) {
        const curVeh = getActiveMemberVehicle(me);
        const isFlying = Boolean(curVeh && isFlyingVehicle(curVeh));
        const exitSurf = isFlying ? getNeighborhoodSurfaceAt(me.x, me.y, curTheme) : null;
        const exitBridgeFloor = exitSurf && exitSurf.onBridge ? Math.max(0, exitSurf.baseSurfaceY - 0.175) : 0;
        const effectiveFlyAlt = Math.max(0, flyingAltitude - exitBridgeFloor);
        if (isFlying && effectiveFlyAlt > GROUND_EXIT_MAX_ALTITUDE) {
          AudioEngine.playError();
          showToast(`🛫 Xe bay đang ở độ cao ${Math.round(flyingAltitude * 2)}m! Hãy hạ sát mặt đất trước khi xuống xe.`);
          return { ok: false, driving: true, msg: 'Không thể xuống xe khi đang bay trên không trung!' };
        }
        if (isFlying && isPointInBlockedWater(me.x, me.y, curTheme)) {
          AudioEngine.playError();
          showToast('🌊 Không thể hạ cánh xuống mặt nước! Hãy bay vào đất liền hoặc bãi đỗ xe trước.');
          return { ok: false, driving: true, msg: 'Hãy bay vào đất liền trước khi xuống xe!' };
        }
        const parkYaw = drivingViewMode !== 'free_3d' || isFlying ? fpHeadingYaw : Math.PI / 2 - smoothPlayerWorldAngle;
        const rideHitCount = drivingHitCount;
        const shouldRemindDriving = rideHitCount > 5;
        let parkedSlotMsg = '';
        let depRecRef: DeployedGarageVehicle | null = null;
        if (curVeh) {
          let depRec = deployedVehicles.find((dv) => dv.vehicleId === curVeh.id);
          const activeDecor =
            isVisitingWorld() && visitingWorld ? visitingWorld.hostDecorativeBuildings : state.decorativeBuildings;
          // Check if stopped inside any Parking Lot (4 slots), BLOCK parking over another vehicle's bay
          const matchedSlot = findParkingSlotAtPoint(me.x, me.y, activeLocs, activeDecor);
          const matchedLotId = matchedSlot?.lotId || '';
          if (matchedSlot && matchedLotId) {
            const blockerInBay = deployedVehicles.find(
              (dv) =>
                dv.vehicleId !== curVeh.id &&
                dv.parkedLotId === matchedLotId &&
                dv.parkedSlotIndex === matchedSlot.slotIndex
            );
            if (blockerInBay) {
              AudioEngine.playError();
              const blockerOwner = blockerInBay.ownerName || getMemberDisplayName(blockerInBay.ownerMemberId);
              showToast(`⛔ ${matchedSlot.label} đã có xe của ${blockerOwner} đỗ rồi! Hãy lái sang ô trống khác.`);
              return { ok: false, driving: true, msg: 'Vị trí đỗ đã có xe khác!' };
            }
          } else {
            const overlapVehicle = deployedVehicles.find(
              (dv) =>
                dv.vehicleId !== curVeh.id &&
                (dv.altitude || 0) <= GROUND_EXIT_MAX_ALTITUDE &&
                Math.hypot(me.x - dv.x, me.y - dv.y) < 56
            );
            if (overlapVehicle) {
              AudioEngine.playError();
              const blockerOwner = overlapVehicle.ownerName || getMemberDisplayName(overlapVehicle.ownerMemberId);
              showToast(`⛔ Vị trí này đang có xe của ${blockerOwner} đỗ! Hãy nhích sang chỗ trống bên cạnh.`);
              return { ok: false, driving: true, msg: 'Không thể đỗ đè lên xe khác!' };
            }
          }

          if (!depRec) {
            depRec = {
              vehicleId: curVeh.id,
              ownerMemberId: me.id,
              ownerName: me.name,
              config: { ...curVeh },
              x: me.x,
              y: me.y,
              yaw: parkYaw,
              altitude: 0,
              deployedAt: Date.now(),
              isCharging: chargingVehicleSessions.has(curVeh.id)
            };
            deployedVehicles.push(depRec);
          }
          depRecRef = depRec;
          depRec.altitude = 0;
          depRec.ownerName = me.name;
          depRec.config = { ...curVeh };

          if (matchedSlot && matchedLotId && !isVisitingWorld()) {
            depRec.x = matchedSlot.x;
            depRec.y = matchedSlot.y;
            depRec.yaw = matchedSlot.yaw;
            depRec.parkedLotId = matchedLotId;
            depRec.parkedSlotIndex = matchedSlot.slotIndex;
            if (!me.parkedVehicleSlots) me.parkedVehicleSlots = {};
            me.parkedVehicleSlots[curVeh.id] = encodeParkedSlotEntry(matchedLotId, matchedSlot.slotIndex);
            me.memberUpdatedAt = Math.max(Date.now(), (me.memberUpdatedAt || 0) + 1);
            dirtyMemberIds.add(me.id);
            const lotDisplayName = (matchedSlot.lotName || 'Bãi Đỗ Xe').replace(/^🅿️\s*/, '').trim();
            parkedSlotMsg = `🅿️ Đã đỗ "${curVeh.name}" vào ${matchedSlot.label} (${lotDisplayName})!`;
          } else {
            depRec.x = me.x;
            depRec.y = me.y;
            depRec.yaw = parkYaw;
            depRec.parkedLotId = null;
            depRec.parkedSlotIndex = null;
            if (me.parkedVehicleSlots) delete me.parkedVehicleSlots[curVeh.id];
          }

          if (shouldRemindDriving) {
            depRec.speechBubble = {
              text: 'Bạn hãy học lái xe thêm nha!',
              expiresAt: Date.now() + 9500
            };
          } else {
            depRec.speechBubble = null;
          }
        }
        const exitSpot = findStepOutSpotFromVehicle(me.x, me.y, parkYaw, curTheme);
        me.x = exitSpot.x;
        me.y = exitSpot.y;
        exitVehicleOnSceneOrMemberChange(me);
        if (shouldRemindDriving) {
          AudioEngine.playError();
          showToast(
            depRecRef
              ? `💬 Xe nhắn nhủ (${rideHitCount} lần đụng): "Bạn hãy học lái xe thêm nha!"`
              : `🚗 Bạn đã đụng ${rideHitCount} lần! Bạn hãy học lái xe thêm nha!`
          );
        } else {
          AudioEngine.playClick();
          showToast(parkedSlotMsg || `🚶 Đã xuống xe "${curVeh?.name || 'tự chế'}" (năng lượng được lưu lại).`);
        }
      } else {
        const nearestAny = getNearestDeployedVehicleFor(me, false);
        if (!nearestAny || nearestAny.dist > VEHICLE_BOARD_RADIUS) {
          AudioEngine.playError();
          showToast('🚶 Hãy đi lại gần chiếc xe đang đỗ để bấm Lên xe!');
          return { ok: false, driving: false, msg: 'Hãy lại gần xe để lên xe!' };
        }
        if (nearestAny.vehicle.ownerMemberId !== me.id) {
          AudioEngine.playError();
          const ownerLabel = nearestAny.vehicle.ownerName || getMemberDisplayName(nearestAny.vehicle.ownerMemberId);
          showToast(`🔒 Xe của ${ownerLabel} — chỉ chủ xe mới có thể lên lái chiếc xe này!`);
          return { ok: false, driving: false, msg: `Chỉ ${ownerLabel} mới được lên xe này!` };
        }
        const targetDv = nearestAny.vehicle;
        const isFlyingTarget = isFlyingVehicle(targetDv.config);
        me.activeVehicleId = targetDv.vehicleId;
        me.x = targetDv.x;
        me.y = targetDv.y;
        me.altitude = 0;
        targetDv.altitude = 0;
        targetDv.parkedLotId = null;
        targetDv.parkedSlotIndex = null;
        targetDv.speechBubble = null;
        if (me.parkedVehicleSlots) delete me.parkedVehicleSlots[targetDv.vehicleId];
        fpHeadingYaw = targetDv.yaw;
        playerWorldAngle = Math.PI / 2 - fpHeadingYaw;
        smoothPlayerWorldAngle = playerWorldAngle;
        resetDrivingTelemetry();
        drivingBoardedAtPerf = performance.now();
        controller3d?.clearTapTarget?.();
        me.isDrivingVehicle = true;
        setDrivingViewModeRuntime('third_person');
        AudioEngine.playHorn();
        const activeSess = chargingVehicleSessions.get(targetDv.vehicleId);
        const livePct = Math.round(getVehicleEnergyPct(targetDv.config));
        if (activeSess) {
          const remSec = Math.max(1, Math.ceil((activeSess.startedAtMs + activeSess.durationMs - Date.now()) / 1000));
          showToast(`⚡ Đã lên "${targetDv.config.name}" — máy bay đang sạc năng lượng (còn ${remSec}s), tạm khóa di chuyển!`);
        } else if (isFlyingTarget) {
          showToast(
            `🚀 Đã lên "${targetDv.config.name}" (🔋 ${livePct}%)! Bay lên: Space/E · Hạ xuống: Shift/Q · Tới/Lui: W/S · Rẽ: A/D · C: 3P/1P.`
          );
        } else {
          const icon = isScooterVehicle(targetDv.config) ? '🛵' : '🚗';
          showToast(
            `${icon} Đã lên "${targetDv.config.name}" (🔋 ${livePct}%)! Rẽ: A/D · Ga/Lùi: W/S · C: Đổi 3P/1P/3D · V: Xuống xe.`
          );
        }
      }
      lastHudSignature = '';
      updateHUD();
      saveGame(true);
      notifySubscribers();
      return { ok: true, driving: Boolean(me.isDrivingVehicle), msg: '' };
    },
    getDrivingViewMode: () => drivingViewMode,
    toggleDrivingViewMode: (targetMode?: DrivingViewMode) => {
      const me = getCurrentUser();
      const curVeh = me.scene === 'neighborhood' && me.isDrivingVehicle ? getActiveMemberVehicle(me) : null;
      if (!curVeh) {
        AudioEngine.playError();
        showToast('🚗 Hãy lên xe ngoài đường trước khi đổi góc nhìn lái xe!');
        return { ok: false, mode: drivingViewMode };
      }
      const isFlying = isFlyingVehicle(curVeh);
      const allowedModes: DrivingViewMode[] = isFlying
        ? ['third_person', 'first_person']
        : ['third_person', 'first_person', 'free_3d'];
      const nextMode: DrivingViewMode =
        targetMode && allowedModes.includes(targetMode)
          ? targetMode
          : allowedModes[(Math.max(0, allowedModes.indexOf(drivingViewMode)) + 1) % allowedModes.length];
      const prevMode = drivingViewMode;
      if (nextMode === prevMode) {
        return { ok: true, mode: drivingViewMode };
      }
      if (prevMode === 'free_3d' && nextMode !== 'free_3d') {
        fpHeadingYaw = Math.PI / 2 - smoothPlayerWorldAngle;
        fpSpeedPx = 0;
        fpThrottlePct = 0;
        fpSteerSmoothed = 0;
        resetDrivingTelemetry(true);
        controller3d?.clearTapTarget?.();
      } else if (nextMode === 'free_3d') {
        playerWorldAngle = Math.PI / 2 - fpHeadingYaw;
        smoothPlayerWorldAngle = playerWorldAngle;
        fpSpeedPx = 0;
        fpThrottlePct = 0;
        fpSteerSmoothed = 0;
        resetDrivingTelemetry(true);
      } else {
        resetDrivingTelemetry(true);
        controller3d?.clearTapTarget?.();
      }
      if (isFlying) {
        showToast(
          nextMode === 'first_person'
            ? '🎥 Góc nhìn Thứ Nhất (1P) Xe Bay!'
            : '🎥 Góc nhìn Thứ Ba (3P) sau lưng & trên cao!'
        );
      } else if (nextMode === 'first_person') {
        showToast('🎥 Chế độ 1P (Góc nhìn Thứ Nhất)! Dùng nút Rẽ & Tay ga/Chân ga để lái.');
      } else if (nextMode === 'third_person') {
        showToast('🎥 Chế độ 3P (Góc nhìn Thứ Ba sau xe)! Dùng chung cơ chế Rẽ & Ga/Phanh như 1P.');
      } else {
        showToast('🎥 Chế độ 3D (Điều khiển tự do / chạm mặt đất)! Kéo xoay góc nhìn hoặc chạm đường để chạy.');
      }
      setDrivingViewModeRuntime(nextMode);
      AudioEngine.playClick();
      lastHudSignature = '';
      updateHUD();
      notifySubscribers();
      return { ok: true, mode: drivingViewMode };
    },
    setDrivingThrottleLevel: (pct: number) => {
      fpThrottlePct = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
      syncFpCockpitLiveUI(getCurrentUser());
    },
    setDrivingSteerHold: (dir: -1 | 0 | 1) => {
      fpSteerHold = dir === -1 ? -1 : dir === 1 ? 1 : 0;
    },
    setDrivingGasHold: (active: boolean) => {
      fpGasHold = Boolean(active);
    },
    setDrivingBrakeHold: (active: boolean) => {
      fpBrakeHold = Boolean(active);
    },
    honkVehicleHorn: () => {
      const me = getCurrentUser();
      if (me.scene === 'neighborhood' && me.isDrivingVehicle && getActiveMemberVehicle(me)) {
        AudioEngine.playHorn();
        triggerSpeechBubble(me, 'Beep beep! 🚗', false);
      }
    },
    chargeActiveVehicle: (targetVehicleId?: string | null) => {
      const me = getCurrentUser();
      ensureMemberProps(me);
      if (me.scene !== 'neighborhood') {
        AudioEngine.playError();
        return { ok: false, msg: '🚧 Hãy ra ngoài khu phố để sạc năng lượng cho xe!' };
      }
      const vSnap = buildDrivingHudSnapshot(me);
      const chosenId = targetVehicleId || (me.isDrivingVehicle ? me.activeVehicleId : vSnap.deployedVehicleId);
      if (!chosenId) {
        AudioEngine.playError();
        showToast('🚗 Hãy lại gần hoặc mang xe ra đường trước khi sạc!');
        return { ok: false, msg: 'Không tìm thấy xe cần sạc!' };
      }
      const dep = deployedVehicles.find((dv) => dv.vehicleId === chosenId);
      if (dep && dep.ownerMemberId !== me.id) {
        AudioEngine.playError();
        showToast('🔒 Bạn chỉ có thể sạc cho xe của chính mình!');
        return { ok: false, msg: 'Không thể sạc xe của thành viên khác!' };
      }
      const veh = (me.garageVehicles || []).find((v) => v.id === chosenId);
      if (!veh) {
        AudioEngine.playError();
        return { ok: false, msg: 'Không tìm thấy mẫu xe trong bộ sưu tập!' };
      }
      if (!dep && !me.isDrivingVehicle) {
        AudioEngine.playError();
        showToast('🚗 Hãy mang xe ra ngoài đường trước khi gọi máy bay sạc!');
        return { ok: false, msg: 'Hãy mang xe ra ngoài đường trước khi sạc!' };
      }
      if (chargingVehicleSessions.has(veh.id)) {
        const msg = '⚡ Máy bay năng lượng đang kết nối sạc cho chiếc xe này rồi!';
        showToast(msg);
        return { ok: false, msg };
      }
      const curPct = getVehicleEnergyPct(veh);
      if (curPct >= 99.5) {
        setVehicleEnergyPersistent(me, veh.id, 100, true);
        lastHudSignature = '';
        updateHUD();
        notifySubscribers();
        return { ok: false, msg: '🔋 Xe đang đầy 100% năng lượng!' };
      }
      const spec = getVehicleChargeSpec(veh, curPct);
      if (me.points < spec.costStars) {
        AudioEngine.playError();
        const msg = `⚠️ Cần ${spec.costStars}⭐ để sạc đầy "${veh.name}" (hiện có ${me.points}⭐)!`;
        showToast(msg);
        return { ok: false, msg };
      }

      me.points = Math.max(0, me.points - spec.costStars);
      me.pointsUpdatedAt = Date.now();
      me.memberUpdatedAt = Math.max(Date.now(), (me.memberUpdatedAt || 0) + 1);
      dirtyMemberIds.add(me.id);

      // Stop vehicle motion while energy aircraft docks & charges
      if (me.isDrivingVehicle && me.activeVehicleId === veh.id) {
        fpSpeedPx = 0;
        fpThrottlePct = 0;
        fpGasHold = false;
        fpBrakeHold = false;
        controller3d?.clearTapTarget?.();
      }

      chargingVehicleSessions.set(veh.id, {
        vehicleId: veh.id,
        ownerMemberId: me.id,
        startPct: curPct,
        startedAtMs: Date.now(),
        durationMs: Math.round(spec.durationSec * 1000),
        costStars: spec.costStars
      });
      if (dep) {
        dep.isCharging = true;
        dep.chargeProgressPct = 0;
        dep.chargeRemainingSec = spec.durationSec;
      }

      AudioEngine.playTone(740, 'sine', 0.16, 0.08);
      setTimeout(() => AudioEngine.playTone(980, 'triangle', 0.18, 0.06), 110);
      const durLabel = spec.durationSec >= 1 ? `${Math.ceil(spec.durationSec)}s` : `${spec.durationSec.toFixed(1)}s`;
      const msg = `✈️⚡ Máy bay năng lượng đang bay tới sạc "${veh.name}" (-${spec.costStars}⭐ · ${durLabel}). Xe tạm khóa di chuyển trong lúc sạc!`;
      showToast(msg);
      lastHudSignature = '';
      updateHUD();
      saveGame(true);
      notifySubscribers();
      return { ok: true, msg };
    },
    getGlobalEnglishBank: () => globalEnglishBank,
    importEnglishBankQuestions: (incoming: EnglishQuestion[], mode: 'merge' | 'replace' = 'merge') => {
      const cleanIncoming = normalizeEnglishQuestionsList(incoming);
      if (cleanIncoming.length === 0) {
        return { ok: false, added: 0, updated: 0, total: globalEnglishBank.length, msg: '⚠️ Không có câu hỏi hợp lệ nào trong file CSV!' };
      }
      let nextBank: EnglishQuestion[] = [];
      let added = 0;
      let updated = 0;
      if (mode === 'replace') {
        nextBank = cleanIncoming;
        added = cleanIncoming.length;
      } else {
        const byId = new Map<string, EnglishQuestion>();
        globalEnglishBank.forEach((q) => byId.set(q.id, { ...q }));
        cleanIncoming.forEach((q) => {
          if (byId.has(q.id)) updated += 1;
          else added += 1;
          byId.set(q.id, q);
        });
        nextBank = Array.from(byId.values());
      }
      saveSharedEnglishBank(nextBank, Date.now(), true);
      notifySubscribers();
      return {
        ok: true,
        added,
        updated,
        total: globalEnglishBank.length,
        msg:
          mode === 'replace'
            ? `✅ Đã thay thế bộ đề dùng chung thành công (${globalEnglishBank.length} câu)!`
            : `✅ Đã nhập CSV thành công (+${added} mới, cập nhật ${updated} câu · Tổng: ${globalEnglishBank.length} câu)!`
      };
    },
    resetEnglishBankToDefault: () => {
      const fresh = DEFAULT_ENGLISH_BANK.map((q) => ({ ...q }));
      saveSharedEnglishBank(fresh, Date.now(), true);
      notifySubscribers();
      return {
        ok: true,
        total: globalEnglishBank.length,
        msg: `↺ Đã khôi phục bộ đề chuẩn Global Success (${globalEnglishBank.length} câu)!`
      };
    },
    getGlobalSpeakingBank: () => globalSpeakingBank,
    addSpeakingSentence: (input: { level: 1 | 2 | 3 | 4 | 5; topic: string; sentence: string; meaningVi: string }) => {
      const cleanSentence = String(input.sentence || '').trim();
      if (!cleanSentence) return { ok: false, msg: '⚠️ Vui lòng nhập câu tiếng Anh!' };
      const level = Math.max(1, Math.min(5, Math.round(Number(input.level) || 1))) as 1 | 2 | 3 | 4 | 5;
      const newItem: SpeakingBankQuestion = {
        id: `spk_c_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        level,
        topic: String(input.topic || 'Daily Life').trim() || 'Daily Life',
        sentence: cleanSentence,
        meaningVi: String(input.meaningVi || '').trim(),
        custom: true
      };
      const nextBank = [newItem, ...globalSpeakingBank];
      saveSharedSpeakingBank(nextBank, Date.now(), true);
      notifySubscribers();
      return { ok: true, msg: `✅ Đã thêm câu Speaking Level ${level} ("${cleanSentence}")!` };
    },
    deleteSpeakingSentence: (id: string) => {
      if (globalSpeakingBank.length <= 5) {
        return { ok: false, msg: '⚠️ Cần giữ lại tối thiểu 5 câu trong ngân hàng Speaking!' };
      }
      const nextBank = globalSpeakingBank.filter((q) => q.id !== id);
      if (nextBank.length === globalSpeakingBank.length) {
        return { ok: false, msg: 'Không tìm thấy câu cần xóa!' };
      }
      saveSharedSpeakingBank(nextBank, Date.now(), true);
      notifySubscribers();
      return { ok: true, msg: `🗑️ Đã xóa câu khỏi Ngân hàng Speaking (${nextBank.length} câu còn lại).` };
    },
    importSpeakingBankSentences: (incoming: SpeakingBankQuestion[], mode: 'merge' | 'replace' = 'merge') => {
      const clean = normalizeSpeakingQuestionsList(incoming);
      if (clean.length === 0) {
        return { ok: false, added: 0, updated: 0, total: globalSpeakingBank.length, msg: '⚠️ Không có câu Speaking hợp lệ nào trong file CSV!' };
      }
      let nextBank: SpeakingBankQuestion[] = [];
      let added = 0;
      let updated = 0;
      if (mode === 'replace') {
        nextBank = clean;
        added = clean.length;
      } else {
        const byId = new Map<string, SpeakingBankQuestion>();
        globalSpeakingBank.forEach((s) => byId.set(s.id, { ...s }));
        clean.forEach((s) => {
          if (byId.has(s.id)) updated += 1;
          else added += 1;
          byId.set(s.id, s);
        });
        nextBank = Array.from(byId.values());
      }
      saveSharedSpeakingBank(nextBank, Date.now(), true);
      notifySubscribers();
      return {
        ok: true,
        added,
        updated,
        total: globalSpeakingBank.length,
        msg:
          mode === 'replace'
            ? `✅ Đã thay thế Ngân hàng Speaking (${globalSpeakingBank.length} câu)!`
            : `✅ Đã nhập CSV Speaking (+${added} mới, cập nhật ${updated} · Tổng: ${globalSpeakingBank.length} câu)!`
      };
    },
    resetSpeakingBankToDefault: () => {
      const fresh = DEFAULT_SPEAKING_BANK.map((q) => ({ ...q }));
      saveSharedSpeakingBank(fresh, Date.now(), true);
      notifySubscribers();
      return {
        ok: true,
        total: globalSpeakingBank.length,
        msg: `↺ Đã khôi phục ${globalSpeakingBank.length} câu Speaking chuẩn (Level 1–5)!`
      };
    },
    getActiveSpeakingNpc: () => activeSpeakingNpc,
    submitSpeakingResult: (payload: {
      npcId: string;
      npcName: string;
      npcGender?: 'male' | 'female';
      sentenceId: string;
      sentence?: string;
      targetText?: string;
      spokenText: string;
      accuracy: number;
    }) => {
      const me = getCurrentUser();
      ensureMemberProps(me);
      const targetSentence = String(payload.sentence || payload.targetText || '').trim();
      const acc = Math.max(0, Math.min(100, Math.round(Number(payload.accuracy) || 0)));
      const passed = acc >= 80;
      let starsEarned = 0;
      let leveledUp = false;
      const now = Date.now();

      if (passed) {
        starsEarned = Math.max(8, Math.round(acc / 10));
        const petBonus = getMemberPetBonuses(me);
        if (!isParent(me)) {
          starsEarned += petBonus.starBonus;
          me.points += starsEarned;
        } else {
          starsEarned = addParentPointsWithAllowanceCap(me, starsEarned);
        }
        me.speakingStreak = (me.speakingStreak || 0) + 1;
        if (me.speakingStreak >= 5) {
          if ((me.speakingLevel || 1) < 5) {
            me.speakingLevel = (me.speakingLevel || 1) + 1;
            me.speakingStreak = 0;
            leveledUp = true;
          } else {
            me.speakingStreak = 5;
          }
        }
      } else {
        starsEarned = 0;
        me.speakingStreak = 0;
      }

      if (!Array.isArray(me.speakingHistory)) me.speakingHistory = [];
      me.speakingHistory.unshift({
        date: new Date().toDateString(),
        level: me.speakingLevel || 1,
        accuracy: acc,
        stars: starsEarned,
        sentence: targetSentence,
        npcName: payload.npcName,
        ts: now
      });
      if (me.speakingHistory.length > 60) me.speakingHistory.length = 60;
      me.memberUpdatedAt = now;
      me.pointsUpdatedAt = now;

      logActivity({
        memberId: me.id,
        memberName: me.name,
        action: 'speaking_done',
        detail: `Luyện nói với ${payload.npcName} (Lv.${me.speakingLevel || 1}): "${targetSentence}" — ${acc}% (+${starsEarned}⭐)`,
        pointsDelta: starsEarned
      });

      if (passed) {
        AudioEngine.playCoin();
        if (leveledUp) triggerConfetti();
        triggerSpeechBubble(me, payload.spokenText || targetSentence, true);
        evaluateAndUnlockMemberBadges(me, `${targetSentence} ${payload.spokenText || ''}`);
      } else {
        AudioEngine.playError();
        evaluateAndUnlockMemberBadges(me, payload.spokenText || undefined);
      }

      updateHUD();
      saveGame(true);
      notifySubscribers();

      return {
        accuracy: acc,
        awarded: starsEarned,
        starsEarned,
        passed,
        newLevel: (me.speakingLevel || 1) as SpeakingLevel,
        newStreak: me.speakingStreak || 0,
        leveledUp,
        msg: leveledUp
          ? `🎉 Tuyệt vời! Độ chính xác ${acc}% (+${starsEarned}⭐) & Thăng cấp Speaking lên Level ${me.speakingLevel}!`
          : passed
            ? `🌟 Xuất sắc! Phát âm chuẩn ${acc}% (+${starsEarned}⭐ · Chuỗi lên cấp: ${me.speakingStreak}/5)!`
            : `💡 Độ chính xác ${acc}% (< 80%) → +0⭐. Chuỗi 80%+ đặt lại về 0/5, hãy thử lại nhé!`
      };
    },
    getGlobalBibleBank: () => globalBibleBank,
    addBibleQuestion: (input: Omit<BibleQuestion, 'id' | 'custom'> & { id?: string }) => {
      const qText = String(input.q || '').trim();
      const opts = Array.isArray(input.opts) ? input.opts.map((o) => String(o || '').trim()) : [];
      if (!qText || opts.length < 4 || opts.slice(0, 4).some((o) => !o)) {
        return { ok: false, msg: '⚠️ Vui lòng nhập đầy đủ câu hỏi và 4 đáp án A, B, C, D!' };
      }
      const bookEn = String(input.bookEn || 'Genesis').trim();
      const bookVi = resolveVietnameseBookName(bookEn, input.bookVi);
      const ans = Math.max(0, Math.min(3, Math.round(Number(input.ans) || 0))) as 0 | 1 | 2 | 3;
      const newQ: BibleQuestion = {
        id: (input.id && input.id.trim()) || `bible_c_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
        category: input.category || 'fact',
        ...(input.visualId ? { visualId: input.visualId } : {}),
        q: qText,
        opts: [opts[0], opts[1], opts[2], opts[3]],
        ans,
        bookEn,
        bookVi,
        ref: String(input.ref || '1:1').trim(),
        verseEn: String(input.verseEn || '').trim(),
        verseVi: String(input.verseVi || '').trim(),
        custom: true
      };
      const nextBank = [newQ, ...globalBibleBank];
      saveSharedBibleBank(nextBank, Date.now(), true);
      notifySubscribers();
      return { ok: true, msg: `✅ Đã thêm câu hỏi Kinh Thánh (${bookEn} ${newQ.ref})!`, question: newQ };
    },
    deleteBibleQuestion: (id: string) => {
      if (globalBibleBank.length <= 5) {
        return { ok: false, msg: '⚠️ Cần giữ lại tối thiểu 5 câu trong ngân hàng Đố Kinh Thánh!' };
      }
      const nextBank = globalBibleBank.filter((q) => q.id !== id);
      if (nextBank.length === globalBibleBank.length) {
        return { ok: false, msg: 'Không tìm thấy câu hỏi cần xóa!' };
      }
      saveSharedBibleBank(nextBank, Date.now(), true);
      notifySubscribers();
      return { ok: true, msg: `🗑️ Đã xóa câu hỏi Kinh Thánh (${nextBank.length} câu còn lại).` };
    },
    importBibleBankQuestions: (incoming: BibleQuestion[], mode: 'merge' | 'replace' = 'merge') => {
      const clean = normalizeBibleQuestionsList(incoming);
      if (clean.length === 0) {
        return {
          ok: false,
          added: 0,
          updated: 0,
          total: globalBibleBank.length,
          msg: '⚠️ Không có câu hỏi Kinh Thánh hợp lệ nào trong file CSV!'
        };
      }
      let nextBank: BibleQuestion[] = [];
      let added = 0;
      let updated = 0;
      if (mode === 'replace') {
        nextBank = clean;
        added = clean.length;
      } else {
        const byId = new Map<string, BibleQuestion>();
        globalBibleBank.forEach((q) => byId.set(q.id, { ...q }));
        clean.forEach((q) => {
          if (byId.has(q.id)) updated += 1;
          else added += 1;
          byId.set(q.id, q);
        });
        nextBank = Array.from(byId.values());
      }
      saveSharedBibleBank(nextBank, Date.now(), true);
      notifySubscribers();
      return {
        ok: true,
        added,
        updated,
        total: globalBibleBank.length,
        msg:
          mode === 'replace'
            ? `✅ Đã thay thế Ngân hàng Đố Kinh Thánh (${globalBibleBank.length} câu)!`
            : `✅ Đã nhập CSV Đố Kinh Thánh (+${added} mới, cập nhật ${updated} · Tổng: ${globalBibleBank.length} câu)!`
      };
    },
    resetBibleBankToDefault: () => {
      const fresh = DEFAULT_BIBLE_BANK.map((q) => ({ ...q }));
      saveSharedBibleBank(fresh, Date.now(), true);
      notifySubscribers();
      return {
        ok: true,
        total: globalBibleBank.length,
        msg: `↺ Đã khôi phục bộ 200 câu Đố Kinh Thánh chuẩn (NIV & Truyền Thống 1925)!`
      };
    },
    getBibleQuizConfig: () => {
      const cfg = getActivityConfig('bible_quiz');
      return {
        reward: Math.max(0, Math.round(Number(cfg.reward ?? 1))),
        maxPerDay: Math.max(1, Math.round(Number(cfg.maxPerDay ?? 10))),
        enabled: cfg.enabled !== false
      };
    },
    resetMemberBibleProgress: (memberId: string) => {
      const target = state.members.find((m) => m.id === memberId);
      if (!target) {
        return { ok: false, msg: 'Không tìm thấy thành viên cần đặt lại tiến độ Đố Kinh Thánh!' };
      }
      const now = Date.now();
      target.bibleProgress = {
        correctCounts: {},
        answeredCorrectIds: [],
        answeredHistory: {},
        dailyDate: new Date().toDateString(),
        dailyRewardCount: 0,
        dailyStarsEarned: 0,
        streak: 0,
        totalCorrect: 0,
        totalAnswered: 0,
        updatedAt: now,
        resetAt: now
      };
      target.memberUpdatedAt = now;
      touchMemberData(target, now);
      updateHUD();
      saveGame(true);
      persistNeighborhoodBibleProgress();
      pushMemberBibleProgressToFirebase(target.id, target.bibleProgress);
      notifySubscribers();
      return {
        ok: true,
        msg: `↺ Đã đặt lại toàn bộ lịch sử Đố Kinh Thánh của ${target.name} trong khu phố hiện tại!`
      };
    },
    submitBibleAnswer: (questionId: string, selectedIndex: number) => {
      const me = getCurrentUser();
      ensureMemberProps(me);
      const q = globalBibleBank.find((item) => item.id === questionId);
      if (!q) {
        return {
          correct: false,
          awarded: 0,
          baseAwarded: 0,
          streakBonus: 0,
          newStreak: me.bibleProgress?.streak || 0,
          questionCorrectCount: 0,
          retired: false,
          bookEn: '',
          bookVi: '',
          ref: '',
          verseEn: '',
          verseVi: '',
          msg: '⚠️ Không tìm thấy câu hỏi Kinh Thánh này trong ngân hàng hiện tại!'
        };
      }

      const prog = normalizeBibleProgress(me.bibleProgress);
      me.bibleProgress = prog;
      const now = Date.now();
      const cfg = getActivityConfig('bible_quiz');
      const rewardEnabled = cfg.enabled !== false && (cfg.reward ?? 1) > 0;
      const baseUnitReward = Math.max(0, Math.round(Number(cfg.reward ?? 1)));
      const maxPerDay = Math.max(1, Math.round(Number(cfg.maxPerDay ?? 10)));
      const alreadySolved =
        (prog.correctCounts[q.id] || 0) >= 1 || (prog.answeredCorrectIds || []).includes(q.id);

      if (alreadySolved) {
        return {
          correct: true,
          awarded: 0,
          baseAwarded: 0,
          streakBonus: 0,
          newStreak: prog.streak || 0,
          questionCorrectCount: 1,
          retired: true,
          alreadyAnswered: true,
          dailyCapReached: (prog.dailyRewardCount || 0) >= maxPerDay,
          dailyRewardCount: prog.dailyRewardCount || 0,
          dailyMaxPerDay: maxPerDay,
          dailyStarsEarned: prog.dailyStarsEarned || 0,
          bookEn: q.bookEn,
          bookVi: q.bookVi,
          ref: q.ref,
          verseEn: q.verseEn,
          verseVi: q.verseVi,
          msg: '✅ Câu hỏi này bạn đã trả lời đúng trước đó rồi nên không cộng điểm lại và sẽ không hỏi lại nữa!'
        };
      }

      prog.totalAnswered = (prog.totalAnswered || 0) + 1;
      const isCorrect = Number(selectedIndex) === Number(q.ans);
      let baseAwarded = 0;
      let streakBonus = 0;
      let actualAwarded = 0;
      let nextCount = 0;
      let dailyCapReached = false;

      if (isCorrect) {
        nextCount = 1;
        prog.correctCounts[q.id] = 1;
        if (!prog.answeredCorrectIds) prog.answeredCorrectIds = [];
        if (!prog.answeredCorrectIds.includes(q.id)) prog.answeredCorrectIds.push(q.id);
        prog.totalCorrect = Math.max(prog.answeredCorrectIds.length, (prog.totalCorrect || 0) + 1);

        const prevDailyCount = prog.dailyRewardCount || 0;
        const canEarnToday = rewardEnabled && prevDailyCount < maxPerDay;

        if (canEarnToday) {
          prog.streak = (prog.streak || 0) + 1;
          baseAwarded = baseUnitReward;
          streakBonus = prog.streak > 0 && prog.streak % 3 === 0 ? 1 : 0;
          const rawGain = baseAwarded + streakBonus;

          if (!isParent(me)) {
            me.points += rawGain;
            actualAwarded = rawGain;
          } else {
            actualAwarded = addParentPointsWithAllowanceCap(me, rawGain);
          }
          me.pointsUpdatedAt = now;
          prog.dailyRewardCount = prevDailyCount + 1;
          prog.dailyStarsEarned = (prog.dailyStarsEarned || 0) + actualAwarded;
          dailyCapReached = prog.dailyRewardCount >= maxPerDay;
        } else {
          dailyCapReached = rewardEnabled && prevDailyCount >= maxPerDay;
        }

        if (!prog.answeredHistory) prog.answeredHistory = {};
        prog.answeredHistory[q.id] = {
          questionId: q.id,
          answeredAt: now,
          starsEarned: actualAwarded,
          bookEn: q.bookEn,
          bookVi: q.bookVi,
          ref: q.ref
        };

        logActivity({
          memberId: me.id,
          memberName: me.name,
          action: 'bible_done',
          detail:
            actualAwarded > 0
              ? `Đố Kinh Thánh (${q.bookVi} ${q.ref}) — Hoàn thành câu #${q.id}${streakBonus > 0 ? ' · Thưởng chuỗi 3 câu!' : ''} (+${actualAwarded}⭐)`
              : `Đố Kinh Thánh (${q.bookVi} ${q.ref}) — Hoàn thành câu #${q.id} (đã đủ ${maxPerDay}/${maxPerDay} lượt thưởng hôm nay, +0⭐)`,
          pointsDelta: actualAwarded
        });

        if (actualAwarded > 0) {
          AudioEngine.playCoin();
          if (streakBonus > 0) triggerConfetti();
        } else {
          AudioEngine.playSuccess();
        }
        triggerSpeechBubble(
          me,
          actualAwarded > 0 ? `Amen! +${actualAwarded}⭐ (${q.bookEn} ${q.ref})` : `Amen! (${q.bookEn} ${q.ref})`,
          true
        );
      } else {
        prog.streak = 0;
        AudioEngine.playError();
      }

      prog.updatedAt = now;
      me.bibleProgress = prog;
      me.memberUpdatedAt = now;
      touchMemberData(me, now);
      updateHUD();
      saveGame(true);
      persistNeighborhoodBibleProgress();
      pushMemberBibleProgressToFirebase(me.id, prog);
      notifySubscribers();

      const retired = nextCount >= 1;
      const doneMsg = !rewardEnabled
        ? `✅ Chính xác! Đã lưu câu hỏi hoàn thành (phần thưởng Đố Kinh Thánh đang tắt).`
        : actualAwarded > 0
          ? streakBonus > 0
            ? `🌟 Tuyệt vời! Đúng 3 câu liên tiếp: +${baseAwarded}⭐ + ${streakBonus}⭐ thưởng (+${actualAwarded}⭐)!`
            : `✅ Chính xác! Nhận +${actualAwarded}⭐ (Hôm nay: ${prog.dailyRewardCount}/${maxPerDay} câu có thưởng).`
          : `✅ Chính xác! Hôm nay bạn đã nhận đủ ${maxPerDay}/${maxPerDay} lượt thưởng sao (+0⭐), câu này đã được lưu hoàn thành!`;

      return {
        correct: isCorrect,
        awarded: actualAwarded,
        baseAwarded,
        streakBonus,
        newStreak: prog.streak,
        questionCorrectCount: nextCount,
        retired,
        alreadyAnswered: false,
        dailyCapReached,
        dailyRewardCount: prog.dailyRewardCount || 0,
        dailyMaxPerDay: maxPerDay,
        dailyStarsEarned: prog.dailyStarsEarned || 0,
        bookEn: q.bookEn,
        bookVi: q.bookVi,
        ref: q.ref,
        verseEn: q.verseEn,
        verseVi: q.verseVi,
        msg: isCorrect
          ? doneMsg
          : `💡 Chưa chính xác rồi — hãy mở Kinh Thánh sách ${q.bookEn} (${q.bookVi}) để tìm nhé!`
      };
    },
    getCoffeeShopConfig: () => {
      const cfg = getActivityConfig('coffee_shop_work');
      return {
        reward: Math.max(0, Math.round(Number(cfg.reward ?? 3))),
        maxPerDay: Math.max(1, Math.round(Number(cfg.maxPerDay ?? 5))),
        enabled: cfg.enabled !== false
      };
    },
    submitCoffeeOrderResult: (payload) => {
      if (isVisitingWorld()) {
        return {
          ok: false,
          awarded: 0,
          baseAwarded: 0,
          perfectBonus: 0,
          dailyCapReached: false,
          dailyRewardCount: 0,
          dailyMaxPerDay: 0,
          dailyStarsEarned: 0,
          newXp: 0,
          newLevel: 1,
          leveledUp: false,
          levelTitle: getBaristaLevelInfo(0).title,
          msg: 'Khách tham quan chỉ ngồi thưởng thức đồ uống tại quán, không thử việc nhận sao.'
        };
      }

      const me = getCurrentUser();
      ensureMemberProps(me);
      const prog = normalizeCoffeeShopProgress(me.coffeeShopProgress);
      me.coffeeShopProgress = prog;
      const prevLevel = prog.level || 1;

      const cfg = getActivityConfig('coffee_shop_work');
      const rewardEnabled = cfg.enabled !== false && (cfg.reward ?? 3) > 0;
      const baseUnitReward = Math.max(0, Math.round(Number(cfg.reward ?? 3)));
      const maxPerDay = Math.max(1, Math.round(Number(cfg.maxPerDay ?? 5)));

      const mistakes = Math.max(0, Math.round(Number(payload.mistakes) || 0));
      const isPerfect = mistakes === 0;
      const now = Date.now();

      let baseAwarded = 0;
      let perfectBonus = 0;
      let actualAwarded = 0;
      const prevDailyCount = prog.dailyRewardCount || 0;
      const canEarnToday = rewardEnabled && prevDailyCount < maxPerDay;

      if (canEarnToday) {
        baseAwarded = baseUnitReward;
        perfectBonus = isPerfect ? 1 : 0;
        const rawGain = baseAwarded + perfectBonus;
        if (!isParent(me)) {
          me.points += rawGain;
          actualAwarded = rawGain;
        } else {
          actualAwarded = addParentPointsWithAllowanceCap(me, rawGain);
        }
        me.pointsUpdatedAt = now;
        prog.dailyRewardCount = prevDailyCount + 1;
        prog.dailyStarsEarned = (prog.dailyStarsEarned || 0) + actualAwarded;
      }

      const xpGain = 10 + (isPerfect ? 5 : 0);
      prog.xp = (prog.xp || 0) + xpGain;
      prog.totalOrders = (prog.totalOrders || 0) + 1;
      if (isPerfect) prog.perfectOrders = (prog.perfectOrders || 0) + 1;
      const lvlInfo = getBaristaLevelInfo(prog.xp);
      prog.level = lvlInfo.level;
      prog.updatedAt = now;
      const leveledUp = lvlInfo.level > prevLevel;
      const dailyCapReached = rewardEnabled && (prog.dailyRewardCount || 0) >= maxPerDay;

      me.coffeeShopProgress = prog;
      me.memberUpdatedAt = now;
      touchMemberData(me, now);

      logActivity({
        memberId: me.id,
        memberName: me.name,
        action: 'coffee_work',
        detail:
          actualAwarded > 0
            ? `Thử việc Cozy Brew (Bàn ${payload.tableId} · ${payload.customerName} · ${payload.summaryText})${isPerfect ? ' · Chuẩn 100%' : ''} (+${actualAwarded}⭐)`
            : `Thử việc Cozy Brew (Bàn ${payload.tableId} · ${payload.customerName}) — đã đủ ${maxPerDay}/${maxPerDay} đơn thưởng hôm nay (+${xpGain} XP)`,
        pointsDelta: actualAwarded
      });

      if (actualAwarded > 0 || leveledUp) {
        AudioEngine.playCoin();
        if (leveledUp || isPerfect) triggerConfetti();
      } else {
        AudioEngine.playSuccess();
      }
      triggerSpeechBubble(
        me,
        actualAwarded > 0 ? `Phục vụ xong Bàn ${payload.tableId}! +${actualAwarded}⭐` : `Xong đơn Bàn ${payload.tableId}! +${xpGain} XP`,
        false
      );

      updateHUD();
      saveGame(true);
      notifySubscribers();

      const msg = !rewardEnabled
        ? `☕ Đã phục vụ xong ${payload.customerName} (+${xpGain} XP)!`
        : actualAwarded > 0
          ? isPerfect
            ? `✨ Phục vụ hoàn hảo cho ${payload.customerName}: +${baseAwarded}⭐ + ${perfectBonus}⭐ thưởng chuẩn (+${actualAwarded}⭐ · +${xpGain} XP)!`
            : `☕ Hoàn thành đơn Bàn ${payload.tableId}: +${actualAwarded}⭐ (+${xpGain} XP · ${prog.dailyRewardCount}/${maxPerDay} đơn hôm nay)!`
          : `☕ Đã giao đơn cho ${payload.customerName}! Hôm nay bạn đã nhận đủ ${maxPerDay}/${maxPerDay} lượt sao, vẫn cộng +${xpGain} XP Barista!`;

      return {
        ok: true,
        awarded: actualAwarded,
        baseAwarded,
        perfectBonus,
        dailyCapReached,
        dailyRewardCount: prog.dailyRewardCount || 0,
        dailyMaxPerDay: maxPerDay,
        dailyStarsEarned: prog.dailyStarsEarned || 0,
        newXp: prog.xp,
        newLevel: lvlInfo.level,
        leveledUp,
        levelTitle: lvlInfo.title,
        msg
      };
    },
    adminListNeighborhoods: async () => {
      if (getActiveFamilySlug() !== 'b2ks' || getCurrentUser().role !== 'Bố') return [];
      const fbUrl = deviceConfig.firebaseUrl;
      const slugToNs = new Map<string, string>();
      const deletedSlugs = new Set<string>();
      const dirMap = new Map<string, any>();

      // Discover locally cached namespaces
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i) || '';
        if (k === LEGACY_STORAGE_KEY) slugToNs.set('b2ks', 'b2ks_family_rpg_v16');
        else if (k.startsWith('b2ks_state_')) {
          const sl = k.replace('b2ks_state_', '');
          if (sl) slugToNs.set(sl, getFamilyFirebaseRoot(sl));
        }
      }
      slugToNs.set('b2ks', 'b2ks_family_rpg_v16');

      if (fbUrl) {
        try {
          const [dirRes, shallowRes] = await Promise.all([
            fetch(`${fbUrl}/b2ks_family_directory.json`),
            fetch(`${fbUrl}/.json?shallow=true`)
          ]);
          const [dirData, shallowKeys] = await Promise.all([dirRes.json(), shallowRes.json()]);
          if (dirData && typeof dirData === 'object') {
            Object.entries(dirData).forEach(([sl, val]: [string, any]) => {
              if (!val || typeof val !== 'object') return;
              if (val.deleted && sl !== 'b2ks') {
                deletedSlugs.add(sl);
              } else {
                dirMap.set(sl, val);
                slugToNs.set(sl, getFamilyFirebaseRoot(sl));
              }
            });
          }
          if (shallowKeys && typeof shallowKeys === 'object') {
            Object.keys(shallowKeys).forEach((ns) => {
              if (ns === 'b2ks_family_rpg_v16') {
                slugToNs.set('b2ks', ns);
              } else if (ns.startsWith('b2ks_family_ns_')) {
                const sl = ns.replace(/^b2ks_family_ns_/, '');
                if (sl && !deletedSlugs.has(sl)) slugToNs.set(sl, ns);
              }
            });
          }
        } catch {
          // ignore remote fetch errors
        }
      }

      const activeSlug = getActiveFamilySlug();
      const results: AdminNeighborhoodRecord[] = [];
      const entries = Array.from(slugToNs.entries()).filter(([sl]) => !deletedSlugs.has(sl));

      await Promise.all(
        entries.map(async ([slug, ns]) => {
          if (slug === activeSlug) {
            const parents = state.members
              .filter((m) => isParent(m))
              .map((m) => ({ id: m.id, name: m.name, role: m.role, points: m.points }));
            results.push({
              slug,
              familyName: state.familyName || 'B2KS',
              updatedAt: state.updatedAt || 0,
              dailyParentAllowance: getDailyParentAllowance(),
              maxParentPoints: getMaxParentPoints(),
              memberCount: state.members.length,
              kidCount: state.members.filter((m) => !isParent(m)).length,
              parents
            });
            return;
          }

          let remoteShared: any = null;
          if (fbUrl) {
            try {
              const r = await fetch(`${fbUrl}/${ns}/shared.json`);
              remoteShared = await r.json();
            } catch {
              remoteShared = null;
            }
          }

          let sourceState = remoteShared && Array.isArray(remoteShared.members) ? remoteShared : null;
          if (!sourceState) {
            try {
              const localRaw = localStorage.getItem(slug === 'b2ks' ? LEGACY_STORAGE_KEY : `b2ks_state_${slug}`);
              if (localRaw) {
                const parsed = JSON.parse(localRaw);
                if (parsed && Array.isArray(parsed.members)) sourceState = parsed;
              }
            } catch {
              // ignore
            }
          }

          const dirEntry = dirMap.get(slug);
          const membersList: any[] = sourceState?.members || dirEntry?.members || [];
          if (membersList.length === 0) return;

          const parents = membersList
            .filter((m) => m.role === 'Bố' || m.role === 'Mẹ')
            .map((m) => ({
              id: String(m.id || ''),
              name: String(m.name || 'Phụ huynh'),
              role: String(m.role || 'Bố'),
              points: Number(m.points) || 0
            }));
          const allowance =
            typeof sourceState?.dailyParentAllowance === 'number'
              ? sourceState.dailyParentAllowance
              : typeof dirEntry?.dailyParentAllowance === 'number'
              ? dirEntry.dailyParentAllowance
              : DAILY_PARENT_ALLOWANCE;

          const maxPts =
            typeof sourceState?.maxParentPoints === 'number'
              ? sourceState.maxParentPoints
              : typeof dirEntry?.maxParentPoints === 'number'
              ? dirEntry.maxParentPoints
              : MAX_PARENT_POINTS;

          results.push({
            slug,
            familyName: String(sourceState?.familyName || dirEntry?.familyName || slug.toUpperCase()),
            updatedAt: Number(sourceState?.updatedAt || dirEntry?.updatedAt || 0),
            dailyParentAllowance: allowance,
            maxParentPoints: maxPts,
            memberCount: membersList.length,
            kidCount: membersList.filter((m) => m.role !== 'Bố' && m.role !== 'Mẹ').length,
            parents
          });
        })
      );

      return results.sort((a, b) => {
        if (a.slug === 'b2ks') return -1;
        if (b.slug === 'b2ks') return 1;
        return a.familyName.localeCompare(b.familyName);
      });
    },
    adminCreateNeighborhood: async (familyNameInput: string, dadName?: string, momName?: string) => {
      if (getActiveFamilySlug() !== 'b2ks' || getCurrentUser().role !== 'Bố') {
        return { ok: false, msg: '❌ Chỉ Quản trị viên mới có quyền tạo khu phố mới!' };
      }
      const cleanName = String(familyNameInput || '').trim().slice(0, 24);
      if (!cleanName) return { ok: false, msg: '⚠️ Tên khu phố không được để trống!' };
      const slug = normalizeFamilySlug(cleanName);
      if (!slug || slug === 'b2ks') {
        return { ok: false, msg: '⚠️ Tên khu phố này trùng với khu phố gốc hệ thống hoặc không hợp lệ!' };
      }

      const fbUrl = deviceConfig.firebaseUrl;
      const ns = getFamilyFirebaseRoot(cleanName);
      if (fbUrl) {
        try {
          const [dirR, metaR] = await Promise.all([
            fetch(`${fbUrl}/b2ks_family_directory/${slug}.json`),
            fetch(`${fbUrl}/${ns}/auth_meta.json`)
          ]);
          const [dirV, metaV] = await Promise.all([dirR.json(), metaR.json()]);
          const hasDir = dirV && typeof dirV === 'object' && !dirV.deleted && Array.isArray(dirV.members) && dirV.members.length > 0;
          const hasMeta = metaV && typeof metaV === 'object' && Boolean(metaV.gamePassword) && !dirV?.deleted;
          if (hasDir || hasMeta) {
            return { ok: false, msg: `⚠️ Khu phố "${cleanName}" đã tồn tại trên hệ thống!` };
          }
        } catch {
          // ignore check error
        }
      }

      const fresh = createFreshDefaultState(cleanName, {
        parentsOnly: true,
        dadName: dadName || 'Bố',
        momName: momName || 'Mẹ'
      });
      const now = Date.now();
      fresh.updatedAt = now;
      const { englishQuestions: _omitEng, ...freshPayload } = fresh;

      try {
        localStorage.setItem(`b2ks_state_${slug}`, JSON.stringify(freshPayload));
        localStorage.setItem(
          `b2ks_durable_secrets_v1_${slug}`,
          JSON.stringify({
            familyName: cleanName,
            familyNameUpdatedAt: now,
            gamePassword: '1111',
            gamePasswordUpdatedAt: now,
            parentPin: '1234',
            parentPinUpdatedAt: now
          })
        );
      } catch {
        // ignore storage quota
      }

      if (fbUrl) {
        try {
          await Promise.all([
            fetch(`${fbUrl}/${ns}/auth_meta.json`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                familyName: cleanName,
                familyNameUpdatedAt: now,
                gamePassword: '1111',
                gamePasswordUpdatedAt: now,
                parentPin: '1234',
                parentPinUpdatedAt: now
              })
            }),
            fetch(`${fbUrl}/${ns}/shared.json`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(freshPayload)
            }),
            ...fresh.members.map((m) =>
              fetch(`${fbUrl}/${ns}/member_data/${m.id}.json`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(m)
              })
            ),
            fetch(`${fbUrl}/b2ks_family_directory/${slug}.json`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                slug,
                familyName: cleanName,
                updatedAt: now,
                dailyParentAllowance: DAILY_PARENT_ALLOWANCE,
                maxParentPoints: MAX_PARENT_POINTS,
                deleted: false,
                members: fresh.members.map((m) => ({
                  id: m.id,
                  name: m.name,
                  role: m.role,
                  age: m.age,
                  outfit: m.outfit || '',
                  points: m.points
                }))
              })
            })
          ]);
        } catch {
          return { ok: false, msg: '⚠️ Tạo cục bộ thành công nhưng chưa đồng bộ được lên Firebase!' };
        }
      }

      return {
        ok: true,
        slug,
        msg: `🎉 Đã tạo khu phố "${cleanName}" (chỉ gồm Bố & Mẹ)! MK game: 1111 · PIN PH: 1234`
      };
    },
    adminDeleteNeighborhood: async (slugInput: string) => {
      if (getActiveFamilySlug() !== 'b2ks' || getCurrentUser().role !== 'Bố') {
        return { ok: false, msg: '❌ Chỉ Quản trị viên mới có quyền xóa khu phố!' };
      }
      const slug = normalizeFamilySlug(slugInput);
      if (!slug || slug === 'b2ks') {
        return { ok: false, msg: '⚠️ Không thể xóa khu phố gốc của hệ thống!' };
      }
      const keysToRemove = [
        `b2ks_state_${slug}`,
        `b2ks_points_ledger_v1_${slug}`,
        `b2ks_durable_secrets_v1_${slug}`,
        `b2ks_member_archive_v1_${slug}`,
        `b2ks_arcade_online_room_${slug}`,
        `b2ks_soccer_online_room_${slug}`,
        `b2ks_soccer_p2_input_${slug}`
      ];
      keysToRemove.forEach((k) => {
        try {
          localStorage.removeItem(k);
        } catch {
          // ignore
        }
      });

      const fbUrl = deviceConfig.firebaseUrl;
      if (fbUrl) {
        try {
          await Promise.all([
            fetch(`${fbUrl}/b2ks_family_ns_${slug}.json`, { method: 'DELETE' }),
            fetch(`${fbUrl}/b2ks_family_directory/${slug}.json`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                slug,
                familyName: slug,
                deleted: true,
                updatedAt: Date.now(),
                members: []
              })
            })
          ]);
        } catch {
          return { ok: false, msg: '❌ Lỗi xóa dữ liệu khu phố trên Firebase!' };
        }
      }
      return { ok: true, msg: `🗑️ Đã xóa khu phố (${slug}) khỏi hệ thống!` };
    },
    adminResetNeighborhoodPasswords: async (slugInput: string) => {
      if (getActiveFamilySlug() !== 'b2ks' || getCurrentUser().role !== 'Bố') {
        return { ok: false, msg: '❌ Chỉ Quản trị viên mới có quyền reset mật khẩu!' };
      }
      const slug = normalizeFamilySlug(slugInput);
      const now = Date.now();
      const ns = slug === 'b2ks' ? 'b2ks_family_rpg_v16' : `b2ks_family_ns_${slug}`;

      if (slug === getActiveFamilySlug()) {
        state.gamePassword = '1111';
        state.gamePasswordUpdatedAt = now;
        state.parentPin = '1234';
        state.parentPinUpdatedAt = now;
        saveGame(true);
      } else {
        try {
          const secKey = `b2ks_durable_secrets_v1_${slug}`;
          const prevSec = JSON.parse(localStorage.getItem(secKey) || '{}') || {};
          localStorage.setItem(
            secKey,
            JSON.stringify({
              ...prevSec,
              gamePassword: '1111',
              gamePasswordUpdatedAt: now,
              parentPin: '1234',
              parentPinUpdatedAt: now
            })
          );
          const stKey = `b2ks_state_${slug}`;
          const prevRaw = localStorage.getItem(stKey);
          if (prevRaw) {
            const parsed = JSON.parse(prevRaw);
            parsed.gamePassword = '1111';
            parsed.gamePasswordUpdatedAt = now;
            parsed.parentPin = '1234';
            parsed.parentPinUpdatedAt = now;
            parsed.updatedAt = now;
            localStorage.setItem(stKey, JSON.stringify(parsed));
          }
        } catch {
          // ignore
        }
      }

      const fbUrl = deviceConfig.firebaseUrl;
      if (fbUrl) {
        try {
          await Promise.all([
            fetch(`${fbUrl}/${ns}/auth_meta.json`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                gamePassword: '1111',
                gamePasswordUpdatedAt: now,
                parentPin: '1234',
                parentPinUpdatedAt: now
              })
            }),
            fetch(`${fbUrl}/${ns}/shared.json`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                gamePassword: '1111',
                gamePasswordUpdatedAt: now,
                parentPin: '1234',
                parentPinUpdatedAt: now,
                updatedAt: now
              })
            })
          ]);
        } catch {
          return { ok: false, msg: '❌ Lỗi cập nhật mật khẩu lên Firebase!' };
        }
      }
      return { ok: true, msg: `🔑 Đã reset 2 mật khẩu khu phố (${slug}) về mặc định: 1111 / 1234!` };
    },
    adminAdjustParentAccount: async (
      slugInput: string,
      payload: { dailyParentAllowance?: number; maxParentPoints?: number; parentPoints?: Record<string, number> }
    ) => {
      if (getActiveFamilySlug() !== 'b2ks' || getCurrentUser().role !== 'Bố') {
        return { ok: false, msg: '❌ Chỉ Quản trị viên mới có quyền điều chỉnh!' };
      }
      const slug = normalizeFamilySlug(slugInput);
      const now = Date.now();
      const ns = slug === 'b2ks' ? 'b2ks_family_rpg_v16' : `b2ks_family_ns_${slug}`;

      if (slug === getActiveFamilySlug()) {
        if (typeof payload.dailyParentAllowance === 'number') {
          state.dailyParentAllowance = Math.max(0, Math.round(payload.dailyParentAllowance));
        }
        if (typeof payload.maxParentPoints === 'number' && !Number.isNaN(payload.maxParentPoints)) {
          state.maxParentPoints = Math.max(0, Math.round(payload.maxParentPoints));
          state.maxParentPointsUpdatedAt = now;
        }
        if (payload.parentPoints) {
          Object.entries(payload.parentPoints).forEach(([pid, pts]) => {
            const m = state.members.find((x) => x.id === pid);
            if (m && isParent(m)) {
              m.points = Math.max(0, Math.round(pts));
              m.pointsUpdatedAt = now;
              m.adminPointsUpdatedAt = now;
              m.memberUpdatedAt = now;
              dirtyMemberIds.add(m.id);
            }
          });
        }
        saveGame(true);
        updateHUD();
        return { ok: true, msg: `💰 Đã cập nhật điểm, giới hạn & ngân sách Phụ huynh khu phố "${state.familyName}"!` };
      }

      const fbUrl = deviceConfig.firebaseUrl;
      let targetShared: any = null;
      if (fbUrl) {
        try {
          const r = await fetch(`${fbUrl}/${ns}/shared.json`);
          targetShared = await r.json();
        } catch {
          targetShared = null;
        }
      }
      if (!targetShared || !Array.isArray(targetShared.members)) {
        try {
          const raw = localStorage.getItem(`b2ks_state_${slug}`);
          if (raw) targetShared = JSON.parse(raw);
        } catch {
          // ignore
        }
      }
      if (!targetShared || !Array.isArray(targetShared.members)) {
        return { ok: false, msg: '❌ Không tìm thấy dữ liệu khu phố cần điều chỉnh!' };
      }

      if (typeof payload.dailyParentAllowance === 'number') {
        targetShared.dailyParentAllowance = Math.max(0, Math.round(payload.dailyParentAllowance));
      }
      if (typeof payload.maxParentPoints === 'number' && !Number.isNaN(payload.maxParentPoints)) {
        targetShared.maxParentPoints = Math.max(0, Math.round(payload.maxParentPoints));
        targetShared.maxParentPointsUpdatedAt = now;
      }
      const changedParents: any[] = [];
      if (payload.parentPoints) {
        targetShared.members.forEach((m: any) => {
          if ((m.role === 'Bố' || m.role === 'Mẹ') && payload.parentPoints![m.id] !== undefined) {
            m.points = Math.max(0, Math.round(payload.parentPoints![m.id]));
            m.pointsUpdatedAt = now;
            m.adminPointsUpdatedAt = now;
            m.memberUpdatedAt = now;
            changedParents.push(m);
          }
        });
      }
      targetShared.updatedAt = now;

      try {
        const stKey = `b2ks_state_${slug}`;
        if (localStorage.getItem(stKey)) {
          localStorage.setItem(stKey, JSON.stringify(targetShared));
        }
      } catch {
        // ignore
      }

      if (fbUrl) {
        try {
          await Promise.all([
            fetch(`${fbUrl}/${ns}/shared.json`, {
              method: 'PUT',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(targetShared)
            }),
            ...changedParents.map((pm) =>
              fetch(`${fbUrl}/${ns}/member_data/${pm.id}.json`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(pm)
              })
            ),
            fetch(`${fbUrl}/b2ks_family_directory/${slug}.json`, {
              method: 'PATCH',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                updatedAt: now,
                dailyParentAllowance: targetShared.dailyParentAllowance ?? DAILY_PARENT_ALLOWANCE,
                maxParentPoints: targetShared.maxParentPoints ?? MAX_PARENT_POINTS,
                members: targetShared.members.map((m: any) => ({
                  id: m.id,
                  name: m.name,
                  role: m.role,
                  age: m.age,
                  outfit: m.outfit || '',
                  points: m.points,
                  ...extractMemberLeaderboardStats(m)
                }))
              })
            })
          ]);
        } catch {
          return { ok: false, msg: '❌ Lỗi đồng bộ điểm Phụ huynh lên Firebase!' };
        }
      }
      return { ok: true, msg: `💰 Đã cập nhật điểm & ngân sách Phụ huynh khu phố "${targetShared.familyName || slug}"!` };
    },
    adminSetActivityConfigs: async (configs: Record<ActivityConfigId, ActivityConfigItem>) => {
      if (getActiveFamilySlug() !== 'b2ks' || getCurrentUser().role !== 'Bố') {
        return { ok: false, msg: '❌ Chỉ Quản trị viên mới có quyền chỉnh sửa Hoạt động & Điểm toàn hệ thống!' };
      }
      const now = Date.now();
      const sanitized = normalizeActivityConfigsMap(configs);
      saveLocalGlobalActivityConfigs(sanitized, now);
      if (deviceConfig.firebaseUrl) {
        try {
          const res = await fetch(`${deviceConfig.firebaseUrl}/b2ks_global_activity_configs_v1.json`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              configs: sanitized,
              updatedAt: now,
              updatedBy: getCurrentUser().name || 'Admin'
            })
          });
          if (!res.ok) throw new Error('HTTP ' + res.status);
        } catch {
          return { ok: false, msg: '❌ Lỗi đồng bộ cấu hình Hoạt động & Điểm lên Firebase!' };
        }
      }
      saveGame(true);
      updateHUD();
      notifySubscribers();
      return { ok: true, msg: '⚙️ Đã lưu & đồng bộ Hoạt động & Điểm cho tất cả khu phố!' };
    },
    getAdminAnnouncement: () => ({ ...globalAdminAnnouncement }),
    setAdminAnnouncement: async (cfg: { enabled: boolean; title: string; content: string }) => {
      if (getActiveFamilySlug() !== 'b2ks' || getCurrentUser().role !== 'Bố') {
        return { ok: false, msg: '❌ Chỉ Quản trị viên mới có quyền cập nhật Thông báo Admin!' };
      }
      const nextAnn = normalizeAdminAnnouncement({
        enabled: Boolean(cfg?.enabled),
        title: cfg?.title,
        content: cfg?.content,
        updatedAt: Date.now(),
        updatedBy: getCurrentUser().name || 'Admin'
      });
      if (nextAnn.enabled && !nextAnn.content.trim()) {
        return { ok: false, msg: '⚠️ Vui lòng nhập nội dung Thông báo Admin trước khi bật!' };
      }
      saveLocalAdminAnnouncement(nextAnn);
      if (deviceConfig.firebaseUrl) {
        try {
          await fetch(`${deviceConfig.firebaseUrl}/b2ks_global_admin_announcement.json`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(nextAnn)
          });
        } catch {
          return { ok: false, msg: '❌ Lỗi đồng bộ Thông báo Admin lên Firebase!' };
        }
      }
      lastHudSignature = '';
      updateHUD();
      notifySubscribers();
      return {
        ok: true,
        msg: nextAnn.enabled
          ? '📢 Đã BẬT & gửi Thông báo Admin tới tất cả người chơi ở mọi khu phố!'
          : '🔕 Đã TẮT Thông báo Admin trên toàn hệ thống.'
      };
    },
    markAdminAnnouncementSeen,
    hasUnreadAdminAnnouncement,
    authenticateFamilyLogin: async (familyNameInput: string, passwordInput: string) => {
      const cleanFamily = String(familyNameInput || 'B2KS').trim() || 'B2KS';
      const enteredPw = String(passwordInput || '').trim();
      const targetSlug = normalizeFamilySlug(cleanFamily);
      const fbUrl = deviceConfig.firebaseUrl;
      const fbPath = getFamilyFirebaseRoot(cleanFamily);

      const targetStorageKey = targetSlug === 'b2ks' ? LEGACY_STORAGE_KEY : `b2ks_state_${targetSlug}`;
      const localSavedRaw = localStorage.getItem(targetStorageKey);
      let localParsedState: any = null;
      try {
        if (localSavedRaw) localParsedState = JSON.parse(localSavedRaw);
      } catch {
        localParsedState = null;
      }

      let localSecrets: any = null;
      try {
        const secRaw = localStorage.getItem(`b2ks_durable_secrets_v1_${targetSlug}`);
        if (secRaw) localSecrets = JSON.parse(secRaw);
      } catch {
        localSecrets = null;
      }

      let remoteAuthMeta: any = null;
      let remoteDir: any = null;
      let remoteMembersOnly: any = null;
      if (fbUrl) {
        try {
          const [metaRes, dirRes] = await Promise.all([
            fetch(`${fbUrl}/${fbPath}/auth_meta.json`),
            fetch(`${fbUrl}/b2ks_family_directory/${targetSlug}.json`)
          ]);
          [remoteAuthMeta, remoteDir] = await Promise.all([metaRes.json(), dirRes.json()]);
          if (!remoteAuthMeta && (!remoteDir || !Array.isArray(remoteDir.members))) {
            const memRes = await fetch(`${fbUrl}/${fbPath}/shared/members.json`);
            remoteMembersOnly = await memRes.json();
          }
        } catch {
          // ignore network hiccup; fallback to local existence & secrets
        }
      }

      if (targetSlug !== 'b2ks' && remoteDir && remoteDir.deleted === true) {
        try {
          localStorage.removeItem(targetStorageKey);
          localStorage.removeItem(`b2ks_durable_secrets_v1_${targetSlug}`);
        } catch {
          // ignore
        }
        AudioEngine.playError();
        return {
          ok: false,
          msg: `❌ Khu phố "${cleanFamily}" đã bị Admin xóa hoặc không tồn tại!`,
          familyName: cleanFamily
        };
      }

      const existsLocally = Boolean(localParsedState || localSecrets);
      const existsRemotely = Boolean(
        (remoteAuthMeta && typeof remoteAuthMeta === 'object' && remoteAuthMeta.gamePassword) ||
        (remoteDir && !remoteDir.deleted && Array.isArray(remoteDir.members) && remoteDir.members.length > 0) ||
        (Array.isArray(remoteMembersOnly) && remoteMembersOnly.length > 0)
      );

      if (targetSlug !== 'b2ks' && !existsLocally && !existsRemotely) {
        AudioEngine.playError();
        return {
          ok: false,
          msg: `❌ Khu phố "${cleanFamily}" chưa tồn tại! Chỉ Quản trị viên mới có thể tạo khu phố mới.`,
          familyName: cleanFamily
        };
      }

      // Compute expected gamePassword without touching active state yet
      let expectedPw = String(localParsedState?.gamePassword || '1111');
      let expectedPwTs = sanitizeSyncTs(localParsedState?.gamePasswordUpdatedAt);
      const localSecretPwTs = sanitizeSyncTs(localSecrets?.gamePasswordUpdatedAt);
      if (localSecrets && localSecretPwTs >= expectedPwTs && localSecrets.gamePassword) {
        expectedPw = String(localSecrets.gamePassword);
        expectedPwTs = localSecretPwTs;
      }
      if (remoteAuthMeta && typeof remoteAuthMeta === 'object') {
        const remotePwTs = sanitizeSyncTs(remoteAuthMeta.gamePasswordUpdatedAt);
        if (remotePwTs >= expectedPwTs && remoteAuthMeta.gamePassword) {
          expectedPw = String(remoteAuthMeta.gamePassword);
        }
      }

      const displayFamily = String(
        remoteAuthMeta?.familyName || localSecrets?.familyName || localParsedState?.familyName || cleanFamily
      );

      if (enteredPw !== expectedPw) {
        AudioEngine.playError();
        return {
          ok: false,
          msg: `❌ Sai mật khẩu vào khu phố "${displayFamily}"! (Mặc định lần đầu: 1111)`,
          familyName: displayFamily
        };
      }

      // Authenticated! Ensure any prior portal visit ends cleanly before switching home family
      if (visitingWorld) {
        returnHomeNeighborhood(true);
      }
      loadGame(cleanFamily);
      if (remoteAuthMeta && typeof remoteAuthMeta === 'object') {
        const remotePwTs = sanitizeSyncTs(remoteAuthMeta.gamePasswordUpdatedAt);
        const remotePinTs = sanitizeSyncTs(remoteAuthMeta.parentPinUpdatedAt);
        const remoteFamTs = sanitizeSyncTs(remoteAuthMeta.familyNameUpdatedAt);
        const remoteVisTs = sanitizeSyncTs(remoteAuthMeta.visitorSettingsUpdatedAt);
        if (remotePwTs >= sanitizeSyncTs(state.gamePasswordUpdatedAt) && remoteAuthMeta.gamePassword) {
          state.gamePassword = String(remoteAuthMeta.gamePassword);
          state.gamePasswordUpdatedAt = remotePwTs;
        }
        if (remotePinTs >= sanitizeSyncTs(state.parentPinUpdatedAt) && remoteAuthMeta.parentPin) {
          state.parentPin = String(remoteAuthMeta.parentPin);
          state.parentPinUpdatedAt = remotePinTs;
        }
        if (remoteFamTs >= sanitizeSyncTs(state.familyNameUpdatedAt) && remoteAuthMeta.familyName) {
          state.familyName = String(remoteAuthMeta.familyName);
          state.familyNameUpdatedAt = remoteFamTs;
        }
        if (remoteVisTs >= sanitizeSyncTs(state.visitorSettingsUpdatedAt)) {
          state.allowVisitors = remoteAuthMeta.allowVisitors !== false;
          if (typeof remoteAuthMeta.visitorPasscode === 'string') {
            state.visitorPasscode = remoteAuthMeta.visitorPasscode;
          }
          state.visitorSettingsUpdatedAt = remoteVisTs;
        }
      } else if (fbUrl && !hasLocalSaveFile) {
        try {
          const r = await fetch(`${fbUrl}/${fbPath}/shared.json`, { cache: 'no-store' });
          const remoteShared = await r.json();
          if (remoteShared && Array.isArray(remoteShared.members)) {
            state = { ...state, ...remoteShared };
            ensureStateArrays();
            snapshotSavedPointsMap();
            snapshotSyncedFieldSigs();
            snapshotMemberPersistentSigs();
            hasHydratedRemote = true;
          }
        } catch {
          // ignore
        }
      }

      const isDemoSession = isDemoNeighborhood(targetSlug, state.familyName || cleanFamily);
      isGameUnlocked = true;
      hudToolsExpanded = false;
      syncHudToolsVisibility();
      if (!isDemoSession) {
        localStorage.setItem(LAST_FAMILY_KEY, state.familyName || cleanFamily);
        deviceConfig.lastFamilyName = state.familyName || cleanFamily;
        saveDeviceConfig();
        persistDurableSecrets();
        persistDurableMemberArchive();
      }
      AudioEngine.init();
      AudioEngine.playSuccess();
      syncSeenTasksBaseline();
      updateNotificationHudUI();
      lastHudSignature = '';
      updateFamilyBrandingDOM();
      updateHUD();
      fetchGlobalAdminAnnouncement(true);
      fetchGlobalActivityConfigs(true);
      fetchGlobalFleaMarketListings(true);
      refreshGlobalLeaderboardDirectory(true);
      await Promise.race([
        pullFromFirebase(),
        new Promise<void>((resolve) => setTimeout(resolve, 2500))
      ]);
      if (hasCompletedInitialPull || !fbUrl) {
        checkDailyAllowance(!isDemoSession);
      }
      if (!isDemoSession) {
        publishFamilyDirectorySummary();
      }
      notifySubscribers();
      return {
        ok: true,
        msg: isDemoSession
          ? `🧪 Đã vào khu phố thử nghiệm ${state.familyName || cleanFamily} (chế độ không lưu dữ liệu)!`
          : `🏡 Chào mừng gia đình ${state.familyName || cleanFamily}!`,
        familyName: state.familyName || cleanFamily
      };
    },
    getLastLoginFamilyName: () => {
      const raw = localStorage.getItem(LAST_FAMILY_KEY) || deviceConfig.lastFamilyName || 'B2KS';
      return isDemoNeighborhood(normalizeFamilySlug(raw), raw) ? 'B2KS' : raw;
    },
    getWeatherInfo: () => currentWeather || getCachedWeatherInfo(),
    refreshWeather: async (useGeolocation = false) => {
      const next = await fetchLiveWeatherInfo(true, useGeolocation);
      currentWeather = next;
      lastHudSignature = '';
      updateHUD();
      notifySubscribers();
      return next;
    },
    getMemberPresenceMap: () => {
      const now = Date.now();
      const meId = getCurrentUser().id;
      const out: Record<string, { online: boolean; lastSeenAt: number }> = {};
      state.members.forEach((m) => {
        if (m.id === meId) {
          out[m.id] = { online: true, lastSeenAt: now };
        } else {
          const ts = livePosTimestamps.get(m.id) || 0;
          out[m.id] = { online: ts > 0 && now - ts < 16000, lastSeenAt: ts };
        }
      });
      return out;
    },
    getActiveFleaMarketListings: () =>
      (state.fleaMarketListings || []).filter(
        (x) => isActiveDemoNeighborhood() || !isDemoNeighborhood(x.sellerHomeSlug, x.sellerFamilyName)
      ),
    buyFleaMarketListing: async (listing: FleaMarketListing) => {
      const me = getCurrentUser();
      ensureMemberProps(me);
      const myHomeSlug = getActiveFamilySlug();
      const sellerHomeSlug = normalizeFamilySlug(listing.sellerHomeSlug || myHomeSlug);
      const isMine = listing.sellerId === me.id && (!listing.sellerHomeSlug || sellerHomeSlug === myHomeSlug);
      if (isMine) {
        return { ok: false, msg: '⚠️ Bạn không thể tự mua vật phẩm của chính mình!' };
      }
      if (me.points < listing.price) {
        AudioEngine.playError();
        return { ok: false, msg: `❌ Bạn cần ${listing.price}⭐ để mua vật phẩm này!` };
      }
      const sellerFamLabel = listing.sellerFamilyName || (sellerHomeSlug === myHomeSlug ? (state.familyName || 'B2KS') : sellerHomeSlug.toUpperCase());

      if (!deviceConfig.firebaseUrl || isActiveDemoNeighborhood()) {
        const currentList = state.fleaMarketListings || [];
        if (!currentList.some((x) => x.id === listing.id)) {
          return { ok: false, msg: '⚠️ Vật phẩm này không còn trên kệ!' };
        }
        if (listing.itemKind === 'vehicle' && listing.vehicleData && (me.garageVehicles || []).length >= GARAGE_MAX_SAVED_VEHICLES) {
          AudioEngine.playError();
          return { ok: false, msg: `🚗 Bộ sưu tập xe đã đầy (${GARAGE_MAX_SAVED_VEHICLES} xe)! Hãy bán hoặc xóa bớt xe cũ.` };
        }
        const now = Date.now();
        me.points -= listing.price;
        me.pointsUpdatedAt = now;
        touchMemberData(me, now);
        if (listing.itemKind === 'vehicle' && listing.vehicleData) {
          const cleanVeh = normalizeGarageVehicleConfig({
            ...listing.vehicleData,
            id: `veh_fm_${now}_${Math.random().toString(36).slice(2, 6)}`,
            createdAt: now
          });
          if (cleanVeh) {
            me.garageVehicles = [cleanVeh, ...(me.garageVehicles || [])];
            if (!me.activeVehicleId) me.activeVehicleId = cleanVeh.id;
          }
        } else if (listing.itemKind === 'lab' && listing.labItemData) {
          me.customLabItems = [listing.labItemData, ...(me.customLabItems || [])];
        } else {
          me.inventory.push(listing.itemId);
        }
        if (sellerHomeSlug === myHomeSlug) {
          const seller = state.members.find((m) => m.id === listing.sellerId);
          if (seller) {
            ensureMemberProps(seller);
            if (isParent(seller)) {
              const cap = getMaxParentPoints();
              if (seller.points < cap) seller.points = Math.min(cap, seller.points + listing.price);
            } else {
              seller.points += listing.price;
            }
            seller.pointsUpdatedAt = now;
            touchMemberData(seller, now);
          }
        }
        const nextOffline = currentList.filter((x) => x.id !== listing.id);
        state.fleaMarketListings = nextOffline;
        if (!isActiveDemoNeighborhood()) {
          saveLocalGlobalFleaMarket(nextOffline, now);
        }
        logActivity({
          memberId: me.id,
          memberName: me.name,
          action: 'flea_market',
          detail: `Mua "${listing.itemName}" từ ${listing.sellerName} giá ${listing.price}⭐`,
          pointsDelta: -listing.price
        });
        saveGame(false);
        updateHUD();
        AudioEngine.playCoin();
        triggerSpeechBubble(me, `Bought ${listing.itemName} at Flea Market! 🎪`, true);
        return { ok: true, msg: `🛍️ Đã mua "${listing.itemName}" với giá ${listing.price}⭐!` };
      }

      try {
        // 1. Check authoritative global Flea Market listings before charging buyer
        const checkRes = await fetch(`${deviceConfig.firebaseUrl}/b2ks_global_flea_market_v1/listings.json`, { cache: 'no-store' });
        const checkData = await checkRes.json().catch(() => null);
        const parsed = parseFleaMarketPayload(checkData);
        const authoritativeList = parsed.hasPayload ? parsed.items : (state.fleaMarketListings || []);
        const liveItem = authoritativeList.find((x) => x.id === listing.id);
        if (!liveItem) {
          state.fleaMarketListings = authoritativeList;
          saveLocalGlobalFleaMarket(authoritativeList, parsed.updatedAt || Date.now());
          notifySubscribers();
          AudioEngine.playError();
          return { ok: false, msg: '⚠️ Rất tiếc, vật phẩm này vừa được người khác mua hoặc thu hồi!' };
        }

        if (listing.itemKind === 'vehicle' && listing.vehicleData && (me.garageVehicles || []).length >= GARAGE_MAX_SAVED_VEHICLES) {
          AudioEngine.playError();
          return { ok: false, msg: `🚗 Bộ sưu tập xe đã đầy (${GARAGE_MAX_SAVED_VEHICLES} xe)! Hãy bán hoặc xóa bớt xe cũ.` };
        }

        const now = Date.now();
        const nextList = authoritativeList.filter((x) => x.id !== listing.id);

        // 2. Remove sold listing from global Flea Market
        await fetch(`${deviceConfig.firebaseUrl}/b2ks_global_flea_market_v1/listings.json`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: nextList, updatedAt: now })
        });

        // 3. Write atomic global payout claim targeted at sellerHomeSlug & sellerId
        const payoutId = `pay_${listing.id}`;
        const payoutRecord: FleaMarketPayoutRecord = {
          id: payoutId,
          listingId: listing.id,
          sellerId: listing.sellerId,
          sellerName: listing.sellerName,
          sellerHomeSlug,
          sellerFamilyName: sellerFamLabel,
          buyerId: me.id,
          buyerName: me.name,
          buyerFamilyName: state.familyName || 'B2KS',
          buyerHomeSlug: myHomeSlug,
          itemName: listing.itemName,
          itemIcon: listing.itemIcon,
          amount: listing.price,
          ts: now
        };
        await fetch(
          `${deviceConfig.firebaseUrl}/b2ks_global_flea_market_v1/payouts/${encodeURIComponent(payoutId)}.json`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payoutRecord)
          }
        );

        // 4. Credit item & deduct stars for buyer
        me.points -= listing.price;
        me.pointsUpdatedAt = Math.max(now, (me.pointsUpdatedAt || 0) + 1);
        touchMemberData(me, now);
        dirtyMemberIds.add(me.id);
        if (listing.itemKind === 'vehicle' && listing.vehicleData) {
          const cleanVeh = normalizeGarageVehicleConfig({
            ...listing.vehicleData,
            id: `veh_fm_${now}_${Math.random().toString(36).slice(2, 6)}`,
            createdAt: now
          });
          if (cleanVeh) {
            me.garageVehicles = [cleanVeh, ...(me.garageVehicles || [])];
            if (!me.activeVehicleId) me.activeVehicleId = cleanVeh.id;
          }
        } else if (listing.itemKind === 'lab' && listing.labItemData) {
          me.customLabItems = [listing.labItemData, ...(me.customLabItems || [])];
        } else {
          me.inventory.push(listing.itemId);
        }

        lastLocalFleaMarketMutationAt = now;
        state.fleaMarketListings = nextList;
        saveLocalGlobalFleaMarket(nextList, now);

        logActivity({
          memberId: me.id,
          memberName: me.name,
          action: 'flea_market',
          detail:
            sellerHomeSlug !== myHomeSlug
              ? `Mua "${listing.itemName}" từ ${listing.sellerName} (${sellerFamLabel}) giá ${listing.price}⭐`
              : `Mua "${listing.itemName}" từ ${listing.sellerName} giá ${listing.price}⭐`,
          pointsDelta: -listing.price
        });
        saveGame(true);
        updateHUD();
        notifySubscribers();
        if (sellerHomeSlug === myHomeSlug) {
          // Trigger immediate payout claim into seller member record if buyer is in same family
          setTimeout(() => pullFromFirebase(), 120);
        }
        AudioEngine.playCoin();
        triggerSpeechBubble(me, `Bought ${listing.itemName} at Flea Market! 🎪`, true);
        return { ok: true, msg: `🛍️ Đã mua "${listing.itemName}" với giá ${listing.price}⭐!` };
      } catch {
        AudioEngine.playError();
        return { ok: false, msg: '❌ Lỗi kết nối khi mua vật phẩm. Vui lòng thử lại!' };
      }
    },
    submitPlayerFeedback: async (category: 'bug' | 'feature' | 'praise' | 'other', message: string) => {
      const cleanMsg = String(message || '').trim().slice(0, 600);
      if (!cleanMsg) return { ok: false, msg: '⚠️ Vui lòng nhập nội dung góp ý!' };
      const me = getCurrentUser();
      const now = Date.now();
      const item: PlayerFeedbackItem = {
        id: `fb_${now}_${Math.random().toString(36).slice(2, 6)}`,
        familySlug: getActiveFamilySlug(),
        familyName: state.familyName || 'B2KS',
        memberId: me.id,
        memberName: me.name,
        memberRole: me.role,
        category: category || 'other',
        message: cleanMsg,
        createdAt: now,
        readByAdmin: false
      };
      if (!deviceConfig.firebaseUrl) {
        return { ok: false, msg: '⚠️ Cần kết nối mạng Firebase để gửi góp ý cho Admin!' };
      }
      try {
        const res = await fetch(
          `${deviceConfig.firebaseUrl}/b2ks_global_feedback/${encodeURIComponent(item.id)}.json`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(item)
          }
        );
        if (!res.ok) throw new Error('HTTP ' + res.status);
        AudioEngine.playSuccess();
        return { ok: true, msg: '💌 Đã gửi góp ý tới Admin thành công! Cảm ơn bạn nhiều!' };
      } catch {
        AudioEngine.playError();
        return { ok: false, msg: '❌ Không gửi được góp ý lúc này, hãy thử lại sau!' };
      }
    },
    adminListFeedback: async () => {
      if (!(getActiveFamilySlug() === 'b2ks' && getCurrentUser().role === 'Bố')) return [];
      if (!deviceConfig.firebaseUrl) return [];
      try {
        const res = await fetch(`${deviceConfig.firebaseUrl}/b2ks_global_feedback.json`, { cache: 'no-store' });
        const raw = await res.json();
        if (!raw || typeof raw !== 'object') return [];
        const items = Object.values(raw).filter(
          (x): x is PlayerFeedbackItem => Boolean(x && typeof x === 'object' && (x as any).id && (x as any).message)
        );
        return items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      } catch {
        return [];
      }
    },
    adminMarkFeedbackRead: async (id: string, read = true) => {
      if (!(getActiveFamilySlug() === 'b2ks' && getCurrentUser().role === 'Bố')) return false;
      if (!deviceConfig.firebaseUrl || !id) return false;
      try {
        await fetch(`${deviceConfig.firebaseUrl}/b2ks_global_feedback/${encodeURIComponent(id)}/readByAdmin.json`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(Boolean(read))
        });
        return true;
      } catch {
        return false;
      }
    },
    adminDeleteFeedback: async (id: string) => {
      if (!(getActiveFamilySlug() === 'b2ks' && getCurrentUser().role === 'Bố')) return false;
      if (!deviceConfig.firebaseUrl || !id) return false;
      try {
        await fetch(`${deviceConfig.firebaseUrl}/b2ks_global_feedback/${encodeURIComponent(id)}.json`, {
          method: 'DELETE'
        });
        return true;
      } catch {
        return false;
      }
    },
    isVisitingWorld,
    getVisitingWorld: () => (visitingWorld ? { ...visitingWorld } : null),
    enterNeighborhoodPortal,
    returnHomeNeighborhood,
    getRemoteNeighborhoodActors: computeRemoteNeighborhoodActors,
    getSessionPlayerId,
    getVisitorSettings: () => ({
      allowVisitors: state.allowVisitors !== false,
      visitorPasscode: state.visitorPasscode || '',
      visitorSettingsUpdatedAt: state.visitorSettingsUpdatedAt || 0
    }),
    setVisitorSettings: (opts: { allowVisitors: boolean; visitorPasscode?: string }) => {
      const cleanPass = String(opts.visitorPasscode ?? '').trim().slice(0, 16);
      state.allowVisitors = Boolean(opts.allowVisitors);
      state.visitorPasscode = cleanPass;
      state.visitorSettingsUpdatedAt = Date.now();
      persistDurableSecrets();
      saveGame(true);
      publishFamilyDirectorySummary();
      notifySubscribers();
      return {
        ok: true,
        msg: state.allowVisitors
          ? cleanPass
            ? `🌀 Đã MỞ Cánh Cửa Thần Kỳ (Mật khẩu khách: ${cleanPass}).`
            : '🌀 Đã MỞ Cánh Cửa Thần Kỳ (Cho phép tự do tham quan).'
          : '🔒 Đã ĐÓNG Cánh Cửa Thần Kỳ — các khu phố khác tạm thời không thể ghé thăm.'
      };
    },
    subscribe: (fn: () => void) => {
      subscribers.add(fn);
      return () => subscribers.delete(fn);
    }
  };
  window.B2KS = bridge;

  /* ==================== 18. CANVAS, CONTROLS & GAME LOOP ==================== */
  const canvasEl = document.getElementById('gameCanvas') as HTMLCanvasElement | null;
  if (!canvasEl) return;
  const canvas: HTMLCanvasElement = canvasEl;
  controller3d = createB2KS3DController({
    canvasEl: canvas,
    labelLayerEl: document.getElementById('world-labels-layer'),
    isUnlocked: () => isGameUnlocked,
    onZoomSync: (nextZoom: number) => {
      zoomLevel = nextZoom;
      const btn = document.getElementById('zoom-level-btn');
      if (btn) btn.innerText = `${Math.round(nextZoom * 100)}%`;
    },
    onCameraModeSync: (mode: string) => {
      syncCameraModeUI(mode);
    }
  });
  syncCameraModeUI();
  const resizeCanvas = () => {
    controller3d?.onResize();
  };
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();
  syncMinimapToolbarUI();

  const minimapCanvasEl = document.getElementById('minimap-canvas') as HTMLCanvasElement | null;
  if (minimapCanvasEl) {
    const findHitPin = (clientX: number, clientY: number): MinimapPinHit | null => {
      const rect = minimapCanvasEl.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      const nx = (clientX - rect.left) / rect.width;
      const ny = (clientY - rect.top) / rect.height;
      let best: MinimapPinHit | null = null;
      let bestDist = 0.11;
      for (const hit of minimapPinHits) {
        const d = Math.hypot(hit.nx - nx, hit.ny - ny);
        if (d < bestDist) {
          bestDist = d;
          best = hit;
        }
      }
      return best;
    };

    minimapCanvasEl.addEventListener('click', (e) => {
      e.stopPropagation();
      const hit = findHitPin(e.clientX, e.clientY);
      if (hit) {
        if (activeNavTargetId === hit.id) {
          w.cancelNavigationTarget();
        } else {
          w.setNavigationTarget(hit.id);
        }
      } else {
        w.openSmartphoneModal('maps');
      }
    });

    minimapCanvasEl.addEventListener('mousemove', (e) => {
      const hit = findHitPin(e.clientX, e.clientY);
      if (hit) {
        minimapCanvasEl.title = `${hit.icon} ${hit.name} (${hit.distM}m) — Bấm để ${activeNavTargetId === hit.id ? 'hủy' : 'chỉ đường'}`;
      } else {
        minimapCanvasEl.title = 'Bấm vào biểu tượng tòa nhà để chỉ đường nhanh, hoặc bấm vùng trống để mở Bản đồ';
      }
    });
  }

  let currentInteractTarget: { x: number; y: number; radius: number; label: string; action: () => void } | null = null;
  let lastDoorToastTime = 0;

  w.triggerInteraction = () => {
    if (!isGameUnlocked) return;
    if (currentInteractTarget?.action) {
      AudioEngine.playClick();
      currentInteractTarget.action();
    }
  };

  window.addEventListener('pointerdown', markUserActivity, { passive: true });
  window.addEventListener('touchstart', markUserActivity, { passive: true });
  window.addEventListener('wheel', markUserActivity, { passive: true });

  const clearHeldFlightAndMoveKeys = () => {
    for (const keyName of Object.keys(keys)) keys[keyName] = false;
    for (const codeName of Object.keys(keyCodes)) keyCodes[codeName] = false;
    fpSteerHold = 0;
    fpGasHold = false;
    fpBrakeHold = false;
    flightJoyActive = false;
    flightJoyVec = { x: 0, y: 0 };
    const fKnob = document.getElementById('flight-joystick-knob');
    if (fKnob) fKnob.style.transform = 'translate(0px, 0px)';
    document.getElementById('flight-joystick-base')?.classList.remove('is-active');
    document.getElementById('flight-hint-up')?.classList.remove('is-active');
    document.getElementById('flight-hint-down')?.classList.remove('is-active');
    document.getElementById('flight-hint-left')?.classList.remove('is-active');
    document.getElementById('flight-hint-right')?.classList.remove('is-active');
  };

  window.addEventListener('keydown', (e) => {
    markUserActivity();
    if (!isGameUnlocked) return;
    const tag = (document.activeElement as HTMLElement)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (typeof e.key !== 'string') return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.toLowerCase();
    const code = typeof e.code === 'string' ? e.code : '';
    const soccerModal = document.getElementById('soccer-modal');
    if (soccerModal && soccerModal.style.display === 'flex') {
      if (soccerGame.handleKey(e.key, true)) {
        e.preventDefault();
        return;
      }
    }
    keys[k] = true;
    if (code) {
      keyCodes[code] = true;
      const mappedKey = CODE_TO_GAME_KEY[code];
      if (mappedKey) keys[mappedKey] = true;
    }
    const arcadeModal = document.getElementById('arcade-modal');
    if (arcadeModal && arcadeModal.style.display === 'flex' && arcadeEngine.getRoomState().status === 'playing') {
      arcadeEngine.handleArcadeKeyPress(k);
      return;
    }
    const cur = getCurrentUser();
    const activeVeh = cur.scene === 'neighborhood' && cur.isDrivingVehicle ? getActiveMemberVehicle(cur) : null;
    const isFlyingActiveNow = Boolean(activeVeh && isFlyingVehicle(activeVeh));
    const isSpaceKey = e.key === ' ' || code === 'Space';
    const isFlightNavKey =
      isSpaceKey ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'PageUp' ||
      code === 'PageDown';

    if (isFlyingActiveNow && isFlightNavKey) {
      e.preventDefault();
    } else if (cur.isDrivingVehicle && isSpaceKey && !currentInteractTarget) {
      e.preventDefault();
    }

    if ((isSpaceKey && !isFlyingActiveNow && currentInteractTarget) || (e.key === 'Enter' && currentInteractTarget)) {
      e.preventDefault();
      w.triggerInteraction();
    } else if (k === 'v' || code === 'KeyV') {
      if (cur.scene === 'neighborhood' && (cur.isDrivingVehicle || deployedVehicles.length > 0)) {
        e.preventDefault();
        bridge.toggleDrivingVehicle?.();
      }
    } else if (k === 'c' || code === 'KeyC') {
      if (cur.scene === 'neighborhood' && cur.isDrivingVehicle && activeVeh) {
        e.preventDefault();
        bridge.toggleDrivingViewMode?.();
      }
    }
  });
  window.addEventListener('keyup', (e) => {
    if (typeof e.key !== 'string') return;
    const soccerModal = document.getElementById('soccer-modal');
    if (soccerModal && soccerModal.style.display === 'flex') {
      soccerGame.handleKey(e.key, false);
    }
    keys[e.key.toLowerCase()] = false;
    const code = typeof e.code === 'string' ? e.code : '';
    if (code) {
      keyCodes[code] = false;
      const mappedKey = CODE_TO_GAME_KEY[code];
      if (mappedKey) keys[mappedKey] = false;
    }
  });
  window.addEventListener('blur', clearHeldFlightAndMoveKeys);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearHeldFlightAndMoveKeys();
  });

  document.addEventListener('click', (e) => {
    markUserActivity();
    const wrap = document.getElementById('member-switcher-wrap');
    const menu = document.getElementById('member-dropdown-menu');
    if (wrap && menu && !wrap.contains(e.target as Node)) menu.classList.remove('open');
  });

  // Mobile Joystick
  const joyBase = document.getElementById('joystick-base');
  const joyKnob = document.getElementById('joystick-knob');
  let joyVector = { x: 0, y: 0 };
  let joyActive = false;

  const handleJoyMove = (clientX: number, clientY: number) => {
    if (!joyBase || !joyKnob || !isGameUnlocked) return;
    const rect = joyBase.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const maxD = 26;
    const dist = Math.hypot(dx, dy);
    if (dist > maxD) { dx = (dx / dist) * maxD; dy = (dy / dist) * maxD; }
    joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    joyVector = { x: dx / maxD, y: dy / maxD };
  };
  const resetJoy = () => {
    joyActive = false;
    if (joyKnob) joyKnob.style.transform = 'translate(0,0)';
    joyVector = { x: 0, y: 0 };
  };
  if (joyBase) {
    joyBase.addEventListener('touchstart', (e) => { if (!isGameUnlocked) return; e.preventDefault(); AudioEngine.init(); joyActive = true; handleJoyMove(e.touches[0].clientX, e.touches[0].clientY); });
    joyBase.addEventListener('touchmove', (e) => { if (!isGameUnlocked) return; e.preventDefault(); if (joyActive) handleJoyMove(e.touches[0].clientX, e.touches[0].clientY); });
    joyBase.addEventListener('touchend', resetJoy);
    joyBase.addEventListener('mousedown', (e) => { if (!isGameUnlocked) return; AudioEngine.init(); joyActive = true; handleJoyMove(e.clientX, e.clientY); });
  }
  window.addEventListener('mousemove', (e) => { if (joyActive) handleJoyMove(e.clientX, e.clientY); });
  window.addEventListener('mouseup', resetJoy);

  // Flying Vehicle Joystick (Left circular pad: Up/Down/Left/Right)
  const flightJoyBase = document.getElementById('flight-joystick-base');
  const flightJoyKnob = document.getElementById('flight-joystick-knob');
  let flightJoyPointerId: number | null = null;
  const handleFlightJoyMove = (clientX: number, clientY: number) => {
    if (!flightJoyBase || !flightJoyKnob || !isGameUnlocked) return;
    const rect = flightJoyBase.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const maxD = Math.max(24, rect.width * 0.34);
    const dist = Math.hypot(dx, dy);
    if (dist > maxD) {
      dx = (dx / dist) * maxD;
      dy = (dy / dist) * maxD;
    }
    flightJoyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
    const dead = 0.08;
    const nx = dx / maxD;
    const ny = dy / maxD;
    flightJoyVec = {
      x: Math.abs(nx) < dead ? 0 : nx,
      y: Math.abs(ny) < dead ? 0 : ny
    };
  };
  const resetFlightJoy = () => {
    flightJoyActive = false;
    flightJoyPointerId = null;
    if (flightJoyKnob) flightJoyKnob.style.transform = 'translate(0px, 0px)';
    flightJoyVec = { x: 0, y: 0 };
  };
  if (flightJoyBase) {
    flightJoyBase.addEventListener('pointerdown', (e) => {
      if (!isGameUnlocked) return;
      e.preventDefault();
      AudioEngine.init();
      flightJoyActive = true;
      flightJoyPointerId = e.pointerId;
      try {
        flightJoyBase.setPointerCapture(e.pointerId);
      } catch {
        // ignore capture issues on synthetic pointers
      }
      handleFlightJoyMove(e.clientX, e.clientY);
    });
    flightJoyBase.addEventListener('pointermove', (e) => {
      if (!flightJoyActive) return;
      if (flightJoyPointerId !== null && e.pointerId !== flightJoyPointerId) return;
      handleFlightJoyMove(e.clientX, e.clientY);
    });
    flightJoyBase.addEventListener('pointerup', resetFlightJoy);
    flightJoyBase.addEventListener('pointercancel', resetFlightJoy);
  }

  // First-Person Driving Cockpit Controls Binding
  const bindHoldButton = (elId: string, onChange: (down: boolean) => void) => {
    const btn = document.getElementById(elId);
    if (!btn) return;
    const startHold = (e: Event) => {
      e.preventDefault();
      AudioEngine.init();
      onChange(true);
    };
    const endHold = () => onChange(false);
    btn.addEventListener('pointerdown', startHold);
    btn.addEventListener('pointerup', endHold);
    btn.addEventListener('pointerleave', endHold);
    btn.addEventListener('pointercancel', endHold);
  };
  bindHoldButton('fp-steer-left-btn', (down) => {
    if (down) fpSteerHold = -1;
    else if (fpSteerHold === -1) fpSteerHold = 0;
  });
  bindHoldButton('fp-steer-right-btn', (down) => {
    if (down) fpSteerHold = 1;
    else if (fpSteerHold === 1) fpSteerHold = 0;
  });
  bindHoldButton('fp-gas-btn', (down) => {
    fpGasHold = down;
  });
  bindHoldButton('fp-brake-btn', (down) => {
    fpBrakeHold = down;
  });
  const fpThrottleSliderEl = document.getElementById('fp-throttle-slider') as HTMLInputElement | null;
  if (fpThrottleSliderEl) {
    const onSlide = () => {
      bridge.setDrivingThrottleLevel?.(Number(fpThrottleSliderEl.value));
    };
    fpThrottleSliderEl.addEventListener('input', onSlide);
    fpThrottleSliderEl.addEventListener('change', onSlide);
  }

  const streetCars: StreetCar[] = [
    { axis: 'h', x: 150, y: 505, speed: 2.1, color: '#E74C3C', dir: 1, kind: 'car' },
    { axis: 'h', x: 960, y: 515, speed: 3.1, color: '#0EA5E9', dir: 1, kind: 'moto' },
    { axis: 'h', x: 1650, y: 560, speed: -2.2, color: '#3498DB', dir: -1, kind: 'bus' },
    { axis: 'h', x: 2450, y: 545, speed: -1.6, color: '#10B981', dir: -1, kind: 'bike' },
    { axis: 'h', x: 400, y: 1055, speed: 2.0, color: '#F39C12', dir: 1, kind: 'truck' },
    { axis: 'h', x: 1320, y: 1068, speed: 3.2, color: '#EC4899', dir: 1, kind: 'moto' },
    { axis: 'h', x: 2150, y: 1115, speed: -2.5, color: '#9B59B6', dir: -1, kind: 'car' },
    { axis: 'h', x: 640, y: 1105, speed: -1.7, color: '#F97316', dir: -1, kind: 'bike' },
    { axis: 'h', x: 520, y: 1680, speed: 2.3, color: '#2563EB', dir: 1, kind: 'car' },
    { axis: 'h', x: 2180, y: 1730, speed: -2.0, color: '#F59E0B', dir: -1, kind: 'bus' },
    { axis: 'v', x: 1215, y: 310, speed: 1.9, color: '#16A085', dir: 1, kind: 'car' },
    { axis: 'v', x: 1232, y: 820, speed: 2.8, color: '#DC2626', dir: 1, kind: 'moto' },
    { axis: 'v', x: 1275, y: 1550, speed: -2.1, color: '#E67E22', dir: -1, kind: 'bus' },
    { axis: 'v', x: 2575, y: 650, speed: 2.2, color: '#38BDF8', dir: 1, kind: 'car' },
    { axis: 'v', x: 2635, y: 1480, speed: -1.9, color: '#10B981', dir: -1, kind: 'truck' }
  ];

  /* ==================== CONTEXTUAL BOTTOM CHAT BAR & WORLD INTERACTABLES ==================== */
  let manualChatForcedUntil = 0;
  let manualChatOrigin: { x: number; y: number; scene: string } | null = null;
  let chatHiddenByUserUntil = 0;
  let lastChatVisibleState = false;

  function openContextualChatBar(placeholderText?: string, presetValue?: string) {
    const me = getCurrentUser();
    manualChatForcedUntil = Date.now() + 30000;
    manualChatOrigin = { x: me.x, y: me.y, scene: me.scene };
    chatHiddenByUserUntil = 0;
    const bar = document.getElementById('rpg-chat-bar');
    const inp = document.getElementById('chat-input') as HTMLInputElement | null;
    if (bar) bar.style.display = 'flex';
    if (inp) {
      if (placeholderText) inp.placeholder = placeholderText;
      if (typeof presetValue === 'string') inp.value = presetValue;
      inp.focus();
    }
    lastChatVisibleState = true;
  }

  w.hideContextualChatBar = () => {
    manualChatForcedUntil = 0;
    manualChatOrigin = null;
    chatHiddenByUserUntil = Date.now() + 8000;
    const inp = document.getElementById('chat-input') as HTMLInputElement | null;
    if (inp && document.activeElement === inp) inp.blur();
    const logPopup = document.getElementById('chat-log-popup');
    if (logPopup) logPopup.style.display = 'none';
    const bar = document.getElementById('rpg-chat-bar');
    if (bar) bar.style.display = 'none';
    lastChatVisibleState = false;
  };

  function updateContextualChatBar(me: Member) {
    const bar = document.getElementById('rpg-chat-bar');
    if (!bar) return;
    const inp = document.getElementById('chat-input') as HTMLInputElement | null;
    const logPopup = document.getElementById('chat-log-popup');
    const now = Date.now();

    if (manualChatOrigin && (me.scene !== manualChatOrigin.scene || Math.hypot(me.x - manualChatOrigin.x, me.y - manualChatOrigin.y) > 110)) {
      manualChatForcedUntil = 0;
      manualChatOrigin = null;
    }

    const visiting = isVisitingWorld();
    const chatCfg = getActivityConfig('english_chat');
    const chatRewardText = !visiting && chatCfg.enabled && chatCfg.reward > 0 ? `+${chatCfg.reward}⭐` : '+0⭐';

    let contextPlaceholder: string | null = null;
    if (!visiting && me.scene === 'neighborhood') {
      const locsNow = resolveNeighborhoodLocations(state);
      const pEngPark = locsNow.find((l) => l.id === 'eng_park');
      const pReadCorner = locsNow.find((l) => l.id === 'reading_corner');
      const epPt = pEngPark ? getLocationEntrancePos(pEngPark) : { x: 175, y: 355 };
      const rcPt = pReadCorner ? getLocationEntrancePos(pReadCorner) : { x: 1540, y: 1400 };
      if (Math.hypot(me.x - epPt.x, me.y - epPt.y) < 95) {
        contextPlaceholder = `💬 Luyện Tiếng Anh tại Công viên (${chatRewardText})...`;
      } else if (Math.hypot(me.x - rcPt.x, me.y - rcPt.y) < 95) {
        contextPlaceholder = `📖 Đọc câu Tiếng Anh (${chatRewardText})...`;
      }
    }

    if (!contextPlaceholder && !visiting) {
      const nearOther = state.members.find(
        (other) => other.id !== me.id && other.scene === me.scene && Math.hypot(me.x - other.x, me.y - other.y) < 85
      );
      if (nearOther) {
        contextPlaceholder = `💬 Nói với ${nearOther.name} (${chatRewardText} nếu dùng Tiếng Anh)...`;
      }
    }

    if (!contextPlaceholder && me.scene === 'neighborhood') {
      const remoteActors = computeRemoteNeighborhoodActors();
      const nearRemote = remoteActors.find((a) => Math.hypot(me.x - a.x, me.y - a.y) < 90);
      if (nearRemote) {
        contextPlaceholder = visiting
          ? `💬 Trò chuyện cùng ${nearRemote.displayName}...`
          : `💬 Nói với khách ${nearRemote.displayName}...`;
      }
    }

    const isInputFocused = document.activeElement === inp;
    const isLogOpen = Boolean(logPopup && logPopup.style.display === 'block');
    const isForced = now < manualChatForcedUntil;
    const shouldShow = isInputFocused || isLogOpen || isForced || (Boolean(contextPlaceholder) && now >= chatHiddenByUserUntil);

    if (shouldShow && contextPlaceholder && inp && !isInputFocused) {
      inp.placeholder = contextPlaceholder;
    }
    if (shouldShow !== lastChatVisibleState) {
      bar.style.display = shouldShow ? 'flex' : 'none';
      const promptEl = document.getElementById('interact-prompt');
      if (promptEl) promptEl.style.bottom = shouldShow ? '132px' : '84px';
      lastChatVisibleState = shouldShow;
    }
  }

  function getWorldInteractables() {
    const me = getCurrentUser();
    const visiting = isVisitingWorld();
    const homeBrand = (state.familyName || 'B2KS').trim() || 'B2KS';
    const activeBrand = visiting && visitingWorld ? visitingWorld.visitFamilyName : homeBrand;
    const items: { x: number; y: number; radius: number; label: string; action: () => void }[] = [];
    const chatCfg = getActivityConfig('english_chat');
    const chatRewardText = !visiting && chatCfg.enabled && chatCfg.reward > 0 ? `+${chatCfg.reward}⭐` : '+0⭐';

    if (visiting) {
      if (me.scene === 'neighborhood') {
        const resolvedLocs = resolveNeighborhoodLocations(getActiveWorldLocationsState());
        const locById = new Map(resolvedLocs.map((l) => [l.id, l]));
        const pPortal = locById.get('magic_portal');
        const pArcade = locById.get('arcade');
        const pSoccer = locById.get('soccer');
        const pFlea = locById.get('flea_market');
        const pGarage = locById.get('mini_garage');
        const pCoffee = locById.get('coffee_shop');

        if (pPortal) {
          const pt = getLocationEntrancePos(pPortal);
          items.push({
            x: pt.x,
            y: pt.y,
            radius: 100,
            label: `🌀 Cánh Cửa Thần Kỳ (Về ${homeBrand} / Đổi phố)`,
            action: () => openReactModal('magic_portal')
          });
        }
        if (pGarage) {
          const pt = getLocationEntrancePos(pGarage);
          items.push({
            x: pt.x,
            y: pt.y,
            radius: 95,
            label: '🔧 Mini Garage',
            action: () => {
              AudioEngine.playError();
              showToast('🚧 Hãy về khu phố của gia đình bạn để vào Xưởng Mini Garage!');
            }
          });
        }
        if (pCoffee) {
          const pt = getLocationEntrancePos(pCoffee);
          items.push({
            x: pt.x,
            y: pt.y,
            radius: 95,
            label: `☕ Ghé Quán Cà Phê Cozy Brew ${activeBrand} (Ngồi uống 0⭐)`,
            action: () => openReactModal('coffee_shop')
          });
        }
        if (pFlea) {
          const pt = getLocationEntrancePos(pFlea);
          items.push({
            x: pt.x,
            y: pt.y,
            radius: 95,
            label: `🎪 Ghé Chợ Trời ${activeBrand} (Xem & Mua hàng)`,
            action: () => openReactModal('flea_market')
          });
        }
        if (pArcade) {
          const pt = getLocationEntrancePos(pArcade);
          items.push({
            x: pt.x,
            y: pt.y,
            radius: 95,
            label: '🕹️ Vào Khu Vui Chơi Online (1⭐/lượt)',
            action: () => openModal('arcade-modal')
          });
        }
        if (pSoccer) {
          const pt = getLocationEntrancePos(pSoccer);
          items.push({
            x: pt.x,
            y: pt.y,
            radius: 145,
            label: `⚽ Sân Bóng Đá ${activeBrand} (1P / 2P / Xem)`,
            action: () => openModal('soccer-modal')
          });
        }

        computeRemoteNeighborhoodActors().forEach((actor) => {
          items.push({
            x: actor.x,
            y: actor.y,
            radius: 68,
            label: `💬 Nói với ${actor.displayName}`,
            action: () => {
              openContextualChatBar(`💬 Trò chuyện cùng ${actor.displayName}...`, `Hi ${actor.name}! Nice to meet you!`);
            }
          });
        });
      }
      return items;
    }

    if (me.scene === 'neighborhood') {
      const resolvedLocs = resolveNeighborhoodLocations(state);
      const locById = new Map(resolvedLocs.map((l) => [l.id, l]));

      const pHouse = locById.get('house');
      const pEngPark = locById.get('eng_park');
      const pSuper = locById.get('supermarket');
      const pCW = locById.get('cross_world');
      const pPetShop = locById.get('pet_shop');
      const pEngCenter = locById.get('english_center');
      const pFashion = locById.get('fashion');
      const pArcade = locById.get('arcade');
      const pLab = locById.get('lab');
      const pSalon = locById.get('salon');
      const pFlea = locById.get('flea_market');
      const pChurch = locById.get('church');
      const pFountain = locById.get('fountain_plaza');
      const pZoo = locById.get('zoo');
      const pRead = locById.get('reading_corner');
      const pSoccer = locById.get('soccer');
      const pPortal = locById.get('magic_portal');
      const pGarage = locById.get('mini_garage');
      const pCoffee = locById.get('coffee_shop');

      if (pHouse) { const pt = getLocationEntrancePos(pHouse); items.push({ x: pt.x, y: pt.y, radius: 75, label: '🏠 Vào nhà', action: () => openModal('house-modal') }); }
      if (pEngPark) { const pt = getLocationEntrancePos(pEngPark); items.push({ x: pt.x, y: pt.y, radius: 82, label: '💬 Luyện Tiếng Anh', action: () => { openContextualChatBar(`💬 Nhập câu tiếng Anh tại Công viên (${chatRewardText})...`); showToast(`💡 Hãy nhập một câu tiếng Anh để nhận ${chatRewardText}!`); } }); }
      if (pSuper) { const pt = getLocationEntrancePos(pSuper); items.push({ x: pt.x, y: pt.y, radius: 88, label: '🏪 Vào Siêu thị', action: () => openModal('shop-modal') }); }
      if (pCW) { const pt = getLocationEntrancePos(pCW); items.push({ x: pt.x, y: pt.y, radius: 92, label: '🌌 Trung Tâm Xuyên Thế Giới', action: () => openReactModal('cross_world') }); }
      if (pEngCenter) { const pt = getLocationEntrancePos(pEngCenter); items.push({ x: pt.x, y: pt.y, radius: 88, label: '🎓 Vào Trung Tâm Tiếng Anh', action: () => openModal('english-center-modal') }); }
      if (pFashion) { const pt = getLocationEntrancePos(pFashion); items.push({ x: pt.x, y: pt.y, radius: 88, label: '👗 Cửa Hàng Thời Trang', action: () => openModal('fashion-modal') }); }
      if (pArcade) { const pt = getLocationEntrancePos(pArcade); items.push({ x: pt.x, y: pt.y, radius: 92, label: '🕹️ Vào Khu Vui Chơi (1⭐/lượt)', action: () => openModal('arcade-modal') }); }
      if (pLab) { const pt = getLocationEntrancePos(pLab); items.push({ x: pt.x, y: pt.y, radius: 90, label: '🧪 Vào Phòng Thí Nghiệm (10⭐)', action: () => openModal('invention-lab-modal') }); }
      if (pGarage) {
        const pt = getLocationEntrancePos(pGarage);
        items.push({
          x: pt.x,
          y: pt.y,
          radius: 95,
          label: '🔧 Vào Mini Garage',
          action: () => openReactModal('mini_garage')
        });
      }
      if (pCoffee) {
        const pt = getLocationEntrancePos(pCoffee);
        items.push({
          x: pt.x,
          y: pt.y,
          radius: 95,
          label: '☕ Vào Quán Cà Phê Cozy Brew (Thử việc)',
          action: () => openReactModal('coffee_shop')
        });
      }
      if (pFlea) { const pt = getLocationEntrancePos(pFlea); items.push({ x: pt.x, y: pt.y, radius: 92, label: `🎪 Vào Chợ Trời ${homeBrand}`, action: () => openReactModal('flea_market') }); }
      if (pChurch) { const pt = getLocationEntrancePos(pChurch); items.push({ x: pt.x, y: pt.y, radius: 95, label: '⛪ Vào Nhà Thờ Tin Lành (Đố Kinh Thánh)', action: () => openReactModal('church_bible') }); }
      if (pSalon) { const pt = getLocationEntrancePos(pSalon); items.push({ x: pt.x, y: pt.y, radius: 88, label: '💇 Salon Tóc', action: () => openModal('salon-modal') }); }
      if (pPortal) { const pt = getLocationEntrancePos(pPortal); items.push({ x: pt.x, y: pt.y, radius: 100, label: '🌀 Cánh Cửa Thần Kỳ (Tham quan phố bạn)', action: () => openReactModal('magic_portal') }); }

      foreignNpcStates.forEach((npc) => {
        items.push({
          x: npc.x,
          y: npc.y,
          radius: 95,
          label: `💬 Giao tiếp với ${npc.name}`,
          action: () => {
            activeSpeakingNpc = { id: npc.id, name: npc.name, gender: npc.gender };
            openReactModal('speaking_practice');
          }
        });
      });

      const parkSt = getActivityStatus(me, 'park_rest');
      const parkLabel = parkSt.canEarn
        ? `⛲ Nghỉ chân Quảng trường (+${parkSt.reward}⭐) [${parkSt.count}/${parkSt.maxPerDay}]`
        : parkSt.onCooldown
        ? `⛲ Nghỉ chân (Chờ ${Math.ceil(parkSt.remainMs / 60000)}p)`
        : '⛲ Nghỉ chân Quảng trường';
      if (pFountain) { const pt = getLocationEntrancePos(pFountain); items.push({ x: pt.x, y: pt.y, radius: 85, label: parkLabel, action: () => performRoutineActivity(me, 'park_rest', 'What a lovely sunny park!') }); }
      if (pZoo) { const pt = getLocationEntrancePos(pZoo); items.push({ x: pt.x, y: pt.y, radius: 98, label: `🦁 Vào Sở Thú Ảo ${homeBrand} Zoo`, action: () => openReactModal('virtual_zoo') }); }
      if (pRead) {
        const pt = getLocationEntrancePos(pRead);
        items.push({
          x: pt.x, y: pt.y, radius: 85, label: '📚 Góc Đọc Sách Tiếng Anh',
          action: () => {
            openContextualChatBar(`📖 Nhập câu Tiếng Anh (${chatRewardText})...`, 'I love reading English books in the park!');
            showToast(`📖 Nhấn Nói để đọc to câu tiếng Anh & nhận ${chatRewardText}!`);
          }
        });
      }
      if (pSoccer) { const pt = getLocationEntrancePos(pSoccer); items.push({ x: pt.x, y: pt.y, radius: 145, label: `⚽ Sân Bóng Đá ${homeBrand} (1P / 2P / Xem)`, action: () => openModal('soccer-modal') }); }
      if (pPetShop) { const pt = getLocationEntrancePos(pPetShop); items.push({ x: pt.x, y: pt.y, radius: 92, label: `🐾 Cửa Hàng Thú Cưng ${homeBrand}`, action: () => { petModalMode = 'shop'; petShopTab = 'eggs'; openModal('pet-shop-modal'); } }); }

      computeRemoteNeighborhoodActors().forEach((actor) => {
        items.push({
          x: actor.x,
          y: actor.y,
          radius: 68,
          label: `💬 Nói với khách ${actor.displayName}`,
          action: () => {
            openContextualChatBar(`💬 Chào đón ${actor.displayName}...`, `Welcome to ${homeBrand}, ${actor.name}!`);
          }
        });
      });
    } else if (me.scene === 'private_room') {
      const room = getActivePrivateRoom();
      const isOwner = Boolean(room && room.ownerIds && room.ownerIds.includes(me.id));
      const exitX = room?.doorSide === 'right' ? PRIVATE_ROOM_WORLD.width - 18 : 18;
      items.push({ x: exitX, y: 310, radius: 64, label: '🚪 Ra hành lang', action: exitPrivateRoomToHallway });
      const sleepSt = getActivityStatus(me, 'sleep');
      const sleepLabel = sleepSt.canEarn
        ? `😴 Đi ngủ / Nghỉ ngơi (+${sleepSt.reward}⭐) [${sleepSt.count}/${sleepSt.maxPerDay}]`
        : sleepSt.onCooldown
        ? `😴 Ngủ nghỉ (Chờ ${Math.ceil(sleepSt.remainMs / 60000)}p)`
        : '😴 Ngủ nghỉ trên giường';
      items.push({ x: 68, y: 68, radius: 95, label: sleepLabel, action: () => performRoutineActivity(me, 'sleep', 'Time to rest and recharge! 😴✨') });
      items.push({
        x: 706, y: 46, radius: 100, label: isOwner ? '🧥 Mở tủ quần áo' : '🔒 Tủ quần áo riêng',
        action: () => {
          if (isOwner && room) { wardrobeOpenedRoomId = room.id; openModal('custom-modal'); w.switchCustomTab('char'); }
          else { AudioEngine.playError(); showToast('🔒 Đây là tủ quần áo riêng của chủ phòng!'); }
        }
      });
      if (isOwner) {
        const owner = (room && room.ownerIds && state.members.find((m) => m.id === room.ownerIds![0])) || me;
        ROOM_DECOR_SLOTS.forEach((slot) => {
          const placedId = owner.roomSlots?.[slot.id];
          const placedName = placedId ? findAnyCatalogItem(placedId)?.name : null;
          items.push({
            x: slot.x, y: slot.y, radius: 46,
            label: placedName ? `🎒 Đổi / Cất: ${placedName}` : `📌 Trang trí: ${slot.label}`,
            action: () => {
              selectedRoomSlotId = slot.id;
              openModal('slot-picker-modal');
              renderPrivateRoomSlotBar(false);
            }
          });
        });
      }
    } else {
      const { yShift } = getHouseLayoutMetrics();
      items.push({
        x: 560, y: 735 + yShift, radius: 58, label: '🚪 Ra ngoài phố',
        action: () => {
          const houseLoc = resolveNeighborhoodLocations(state).find((l) => l.id === 'house');
          const plot = PLOTS[state.house.plotIndex] || PLOTS[1];
          const ent = houseLoc ? getLocationEntrancePos(houseLoc) : { x: plot.x, y: plot.y + 85 };
          const hRot = houseLoc?.rotY || 0;
          controller3d?.clearTapTarget();
          me.scene = 'neighborhood';
          me.x = Math.round(ent.x + Math.sin(hRot) * 18);
          me.y = Math.round(ent.y + Math.cos(hRot) * 18);
          me.dir = 'down';
          AudioEngine.playClick();
          showToast('🏘️ Bạn đã bước ra ngoài Khu phố!');
          updateHUD();
          saveGame();
        }
      });
      items.push({ x: 210, y: 650 + yShift, radius: 75, label: '📋 Nhiệm vụ', action: () => openSmartphoneModal('tasks') });
      items.push({ x: 320, y: 615 + yShift, radius: 68, label: '📺 Bật Tivi YouTube', action: () => openModal('tv-modal') });
      const eatSt = getActivityStatus(me, 'eat');
      items.push({
        x: 830, y: 665 + yShift, radius: 80,
        label: eatSt.canEarn ? `🍽️ Ăn cơm & Đố Tiếng Anh (+${eatSt.reward}⭐) [${eatSt.count}/${eatSt.maxPerDay}]` : '🍽️ Ăn cơm & Đố Tiếng Anh',
        action: () => w.openDiningFoodPuzzleModal()
      });
      const f2Common = getHouseRooms().find((r) => r.id === 'f2_common');
      const bookX = 225;
      const bookY = f2Common ? f2Common.y + 115 : 455 + yShift;
      const readCfg = getActivityConfig('read_comic');
      items.push({
        x: bookX,
        y: bookY,
        radius: 90,
        label: readCfg.enabled && readCfg.reward > 0
          ? `📚 Tủ Sách Truyện Tranh (+${readCfg.reward}⭐)`
          : '📚 Tủ Sách Truyện Tranh Tiếng Anh',
        action: () => openReactModal('comic_library')
      });
      const curRoom = getRoomAtPosition(me.x, me.y);
      if (curRoom?.wardrobe) {
        const isOwner = curRoom.ownerIds?.includes(me.id);
        items.push({
          x: curRoom.wardrobe.x, y: curRoom.wardrobe.y + 42, radius: 75,
          label: isOwner ? '🚪 Mở tủ quần áo' : '🔒 Tủ quần áo riêng',
          action: () => {
            if (isOwner) { wardrobeOpenedRoomId = curRoom.id; openModal('custom-modal'); w.switchCustomTab('char'); }
            else { AudioEngine.playError(); showToast('🔒 Đây là tủ quần áo riêng của chủ phòng!'); }
          }
        });
      }
      const { yShift: legYShift } = getHouseLayoutMetrics();
      (me.roomDecor || []).forEach((dec, idx) => {
        const cat = findAnyCatalogItem(dec.id);
        items.push({
          x: dec.x,
          y: dec.y + legYShift,
          radius: 52,
          label: `🎒 Cất "${cat?.name || dec.id}" vào túi`,
          action: () => w.pickupLegacyRoomDecor(idx)
        });
      });
    }

    state.members.forEach((other) => {
      if (other.id !== me.id && other.scene === me.scene) {
        items.push({
          x: other.x, y: other.y, radius: 60, label: `💬 Nói với ${other.name}`,
          action: () => {
            openContextualChatBar(`💬 Nói với ${other.name} (${chatRewardText} nếu dùng Tiếng Anh)...`, `Hi ${other.name}, how are you?`);
          }
        });
      }
    });
    return items;
  }

  /* ==================== 19. LOAD & PERIODIC CLOUD SYNC ==================== */
  function loadGame(overrideFamilyName?: string) {
    visitingWorld = null;
    visitorPresenceMap = {};
    visitorMessages = [];
    loadSharedEnglishBank();
    loadSharedSpeakingBank();
    loadSharedBibleBank();
    const rawFallbackFam = localStorage.getItem(LAST_FAMILY_KEY) ?? deviceConfig.lastFamilyName ?? 'B2KS';
    const safeFallbackFam = isDemoNeighborhood(normalizeFamilySlug(rawFallbackFam), rawFallbackFam) ? 'B2KS' : rawFallbackFam;
    const famName = (overrideFamilyName ?? safeFallbackFam).trim() || 'B2KS';
    const isDemoTarget = isDemoNeighborhood(normalizeFamilySlug(famName), famName);
    state = createFreshDefaultState(famName);
    hasHydratedRemote = false;
    hasCompletedInitialPull = false;
    dirtyAuthMetaFields.clear();
    dirtySharedKeys.clear();
    dirtyMemberIds.clear();

    const storageKey = getFamilyStorageKey(famName);
    const saved = isDemoTarget ? null : localStorage.getItem(storageKey);
    hasLocalSaveFile = Boolean(saved);

    if (isDemoTarget) {
      try {
        [
          storageKey,
          getDurableSecretsKey(famName),
          getPointsLedgerKey(famName),
          getMemberArchiveKey(famName),
          getBibleProgressStorageKey(famName),
          getVisitorReadStorageKey()
        ].forEach((k) => localStorage.removeItem(k));
      } catch {
        // ignore
      }
    }

    const localPin = isDemoTarget ? null : localStorage.getItem('b2ks_parent_pin');
    const localPinTs = sanitizeSyncTs(isDemoTarget ? '0' : (localStorage.getItem('b2ks_parent_pin_ts') || '0'));
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && typeof parsed === 'object') {
          if (!Array.isArray(parsed.members) || parsed.members.length === 0) delete parsed.members;
          if (!parsed.house || typeof parsed.house !== 'object') delete parsed.house;
          delete parsed.englishQuestions;
          state = { ...state, ...parsed };
          state.englishQuestions = globalEnglishBank;
          state.updatedAt = sanitizeSyncTs(state.updatedAt);
          state.familyNameUpdatedAt = sanitizeSyncTs(state.familyNameUpdatedAt);
          state.gamePasswordUpdatedAt = sanitizeSyncTs(state.gamePasswordUpdatedAt);
          state.parentPinUpdatedAt = sanitizeSyncTs(state.parentPinUpdatedAt);
          state.visitorSettingsUpdatedAt = sanitizeSyncTs(state.visitorSettingsUpdatedAt);
          const parsedPinTs = sanitizeSyncTs(parsed.parentPinUpdatedAt);
          if (localPin && localPin.length >= 4 && localPinTs >= parsedPinTs) {
            state.parentPin = localPin;
            state.parentPinUpdatedAt = localPinTs;
          }
          if (state.house && (state.house.plotIndex < 0 || state.house.plotIndex >= PLOTS.length)) state.house.plotIndex = 1;
          if (Array.isArray(state.members)) {
            state.members.forEach((m) => {
              m.pointsUpdatedAt = sanitizeSyncTs(m.pointsUpdatedAt);
              m.adminPointsUpdatedAt = sanitizeSyncTs(m.adminPointsUpdatedAt);
              m.memberUpdatedAt = sanitizeSyncTs(m.memberUpdatedAt);
              m.positionResetAt = sanitizeSyncTs(m.positionResetAt);
              m.nameUpdatedAt = sanitizeSyncTs(m.nameUpdatedAt);
              if (!m.scene) m.scene = 'neighborhood';
              if (m.scene === 'neighborhood') {
                m.x = Math.max(60, Math.min(STREET_WORLD.width - 60, m.x || 860));
                m.y = Math.max(280, Math.min(STREET_WORLD.height - 60, m.y || 435));
              }
            });
          }
        }
      } catch {
        // ignore corrupt save
      }
    }

    // Restore durable secrets if saved independently (prevents password/pin/visitor-setting resets on updates)
    if (!isDemoTarget) {
      try {
        const secRaw = localStorage.getItem(getDurableSecretsKey(famName));
        if (secRaw) {
          const sec = JSON.parse(secRaw);
          if (sec && typeof sec === 'object') {
            const secFamTs = sanitizeSyncTs(sec.familyNameUpdatedAt);
            const secPwTs = sanitizeSyncTs(sec.gamePasswordUpdatedAt);
            const secPinTs = sanitizeSyncTs(sec.parentPinUpdatedAt);
            const secVisTs = sanitizeSyncTs(sec.visitorSettingsUpdatedAt);
            if (secFamTs >= sanitizeSyncTs(state.familyNameUpdatedAt) && sec.familyName) {
              state.familyName = String(sec.familyName);
              state.familyNameUpdatedAt = secFamTs;
            }
            if (secPwTs >= sanitizeSyncTs(state.gamePasswordUpdatedAt) && sec.gamePassword) {
              state.gamePassword = String(sec.gamePassword);
              state.gamePasswordUpdatedAt = secPwTs;
            }
            if (secPinTs >= sanitizeSyncTs(state.parentPinUpdatedAt) && sec.parentPin) {
              state.parentPin = String(sec.parentPin);
              state.parentPinUpdatedAt = secPinTs;
            }
            if (secVisTs >= sanitizeSyncTs(state.visitorSettingsUpdatedAt)) {
              state.allowVisitors = sec.allowVisitors !== false;
              if (typeof sec.visitorPasscode === 'string') {
                state.visitorPasscode = sec.visitorPasscode;
              }
              state.visitorSettingsUpdatedAt = secVisTs;
            }
            // Scrub any corrupted future timestamps cached locally
            if (
              Number(sec.gamePasswordUpdatedAt) > Date.now() + 86400_000 ||
              Number(sec.parentPinUpdatedAt) > Date.now() + 86400_000
            ) {
              persistDurableSecrets();
            }
          }
        }
      } catch {
        // ignore
      }

      // Restore durable points ledger if any member points timestamp in ledger is strictly newer
      try {
        const ledgerRaw = localStorage.getItem(getPointsLedgerKey(famName));
        if (ledgerRaw) {
          const ledger = JSON.parse(ledgerRaw);
          if (ledger && typeof ledger === 'object') {
            state.members.forEach((m) => {
              const entry = ledger[m.id];
              if (entry && typeof entry.points === 'number') {
                const ePtsTs = sanitizeSyncTs(entry.pointsUpdatedAt);
                const eAdminTs = sanitizeSyncTs(entry.adminPointsUpdatedAt);
                const entryTs = Math.max(ePtsTs, eAdminTs);
                const curTs = Math.max(sanitizeSyncTs(m.pointsUpdatedAt), sanitizeSyncTs(m.adminPointsUpdatedAt));
                if (entryTs > curTs) {
                  m.points = entry.points;
                  m.pointsUpdatedAt = ePtsTs || entryTs;
                  m.adminPointsUpdatedAt = Math.max(sanitizeSyncTs(m.adminPointsUpdatedAt), eAdminTs);
                }
              }
            });
          }
        }
      } catch {
        // ignore
      }

      restoreDurableMemberArchive(famName);
      restoreNeighborhoodBibleProgress(famName);
    }
    ensureStateArrays();
    exitVehicleOnSceneOrMemberChange();
    state.members.forEach((m) => {
      m.isDrivingVehicle = false;
    });
    snapshotSavedPointsMap();
    snapshotPushedMemberTimestamps();
    snapshotSyncedFieldSigs();
    snapshotMemberPersistentSigs();
    syncSeenTasksBaseline();
    pruneExpiredFamilyMessages();
    if (deviceConfig.currentMemberId && state.members.some((m) => m.id === deviceConfig.currentMemberId)) {
      state.currentUserId = deviceConfig.currentMemberId;
    }
    // Restore ONLY vehicles parked inside Parking Lot slots; street-parked cars return to Garage
    syncParkedSlotVehiclesForCurrentUser(getCurrentUser());
    // When Firebase sync is enabled, defer daily allowance until after initial remote pull so multi-device never double-grants or overwrites
    if (!deviceConfig.firebaseUrl) {
      checkDailyAllowance(false);
    }
    const cur = getCurrentUser();
    if (cur && cur.scene === 'house') {
      const startRoom = getRoomAtPosition(cur.x, cur.y);
      if (startRoom && startRoom.ownerIds && startRoom.ownerIds.length > 0) {
        activePrivateRoomId = startRoom.id;
        cur.scene = 'private_room';
        cur.privateRoomId = startRoom.id;
        cur.x = startRoom.doorSide === 'right' ? PRIVATE_ROOM_WORLD.width - 58 : 58;
        cur.y = 310;
      }
    } else if (cur && cur.scene === 'private_room') {
      activePrivateRoomId = cur.privateRoomId || getMemberPrivateRoom(cur)?.id || null;
    }
    if (state.bgmTheme) {
      AudioEngine.setTheme(state.bgmTheme);
    }
    updateNotificationHudUI();
    syncPrivateRoomToolbar();
    syncHudToolsVisibility();
    updateFamilyBrandingDOM();
  }

  function mergeOwnedPets(localPets: OwnedPet[], remotePets: OwnedPet[]): OwnedPet[] {
    const byId = new Map<string, OwnedPet>();
    (remotePets || []).forEach((p) => { if (p && p.id) byId.set(p.id, p); });
    (localPets || []).forEach((lp) => {
      if (!lp || !lp.id) return;
      const rp = byId.get(lp.id);
      if (!rp) {
        byId.set(lp.id, lp);
      } else {
        const lpScore = (lp.hatched ? 100000 : 0) + (lp.stage || 0) * 10000 + (lp.xp || 0) * 10 + (lp.hatchProgress || 0);
        const rpScore = (rp.hatched ? 100000 : 0) + (rp.stage || 0) * 10000 + (rp.xp || 0) * 10 + (rp.hatchProgress || 0);
        if (lpScore > rpScore) {
          byId.set(lp.id, lp);
        } else if (rpScore > lpScore) {
          byId.set(lp.id, rp);
        } else {
          byId.set(lp.id, { ...rp, ...lp, variant: lp.variant || rp.variant, gender: lp.gender || rp.gender, accessoryId: lp.accessoryId ?? rp.accessoryId });
        }
      }
    });
    return Array.from(byId.values()).sort((a, b) => (b.obtainedAt || 0) - (a.obtainedAt || 0));
  }

  function mergeAccessoryLists(a: string[] = [], b: string[] = []): string[] {
    return Array.from(new Set([...(a || []), ...(b || [])]));
  }

  function resolveHouseGateSpawnPosition(slotIndex = 0, totalSlots = 1): { x: number; y: number; dir: 'down' | 'up' | 'left' | 'right' } {
    const allLocs = resolveNeighborhoodLocations(state, true);
    const houseLoc = allLocs.find((l) => l.id === 'house');
    const plot = PLOTS[state.house?.plotIndex ?? 1] || PLOTS[1];
    const ent = houseLoc ? getLocationEntrancePos(houseLoc) : { x: plot.x, y: plot.y + 85 };
    const hRot = houseLoc?.rotY || 0;
    const fwdX = Math.sin(hRot);
    const fwdY = Math.cos(hRot);
    const perpX = Math.cos(hRot);
    const perpY = -Math.sin(hRot);
    const spreadOffset = totalSlots > 1 ? (slotIndex - (totalSlots - 1) / 2) * 26 : 0;

    let gx = Math.round(ent.x + fwdX * 22 + perpX * spreadOffset);
    let gy = Math.round(ent.y + fwdY * 22 + perpY * spreadOffset);
    gx = Math.max(50, Math.min(STREET_WORLD.width - 50, gx));
    gy = Math.max(275, Math.min(STREET_WORLD.height - 50, gy));

    if (isPointInBlockedWater(gx, gy, state.mapTheme)) {
      let foundSafe = false;
      const radii = [0, 24, 48, 76, 110, 150];
      for (const r of radii) {
        const steps = r === 0 ? 1 : 12;
        for (let i = 0; i < steps; i++) {
          const ang = (i / steps) * Math.PI * 2;
          const cx = Math.max(50, Math.min(STREET_WORLD.width - 50, Math.round(ent.x + Math.cos(ang) * r)));
          const cy = Math.max(275, Math.min(STREET_WORLD.height - 50, Math.round(ent.y + Math.sin(ang) * r)));
          if (!isPointInBlockedWater(cx, cy, state.mapTheme)) {
            gx = cx;
            gy = cy;
            foundSafe = true;
            break;
          }
        }
        if (foundSafe) break;
      }
    }

    const dir: 'down' | 'up' | 'left' | 'right' =
      Math.abs(fwdX) > Math.abs(fwdY) ? (fwdX > 0 ? 'right' : 'left') : fwdY >= 0 ? 'down' : 'up';
    return { x: gx, y: gy, dir };
  }

  function applyPositionResetToMember(
    target: Member,
    pos: { x: number; y: number; dir?: string },
    resetTs: number,
    isLocalCurrentUser: boolean
  ) {
    target.scene = 'neighborhood';
    target.privateRoomId = null;
    target.x = Number.isFinite(pos.x) ? pos.x : 1020;
    target.y = Number.isFinite(pos.y) ? pos.y : 680;
    target.dir = pos.dir || 'down';
    target.isDrivingVehicle = false;
    target.altitude = 0;
    target.positionResetAt = resetTs;
    memberMoveState.delete(target.id);

    if (isLocalCurrentUser) {
      if (visitingWorld) {
        visitingWorld = null;
        visitorPresenceMap = {};
        visitorMessages = [];
      }
      activePrivateRoomId = null;
      controller3d?.clearTapTarget?.();
      exitVehicleOnSceneOrMemberChange(target);
      deployedVehicles = deployedVehicles.filter(
        (dv) => dv.ownerMemberId !== target.id || (Boolean(dv.parkedLotId) && !isPointInBlockedWater(dv.x, dv.y, state.mapTheme))
      );
      syncPrivateRoomToolbar();
    }
  }

  function pushResetLivePosToFirebase(target: Member, resetTs: number) {
    if (!deviceConfig.firebaseUrl || isActiveDemoNeighborhood()) return;
    const fbBase = getFirebaseBasePath();
    livePosTimestamps.set(target.id, resetTs);
    fetch(`${deviceConfig.firebaseUrl}/${fbBase}/live_pos/${target.id}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        x: Math.round(target.x),
        y: Math.round(target.y),
        dir: target.dir || 'down',
        scene: target.scene || 'neighborhood',
        privateRoomId: null,
        speech: target.speech || null,
        isDrivingVehicle: false,
        activeVehicle: null,
        altitude: 0,
        positionResetAt: resetTs,
        ts: resetTs
      })
    }).catch(() => {});
  }

  function refreshOpenMemberViews() {
    syncPrivateRoomToolbar();
    const bagModal = document.getElementById('bag-modal');
    if (bagModal && bagModal.style.display === 'flex') renderBagModal(currentBagTab);
    const customModal = document.getElementById('custom-modal');
    if (customModal && customModal.style.display === 'flex') renderCustomModal(false);
    const slotModal = document.getElementById('slot-picker-modal');
    if (slotModal && slotModal.style.display === 'flex') renderPrivateRoomSlotBar(false);
    const tasksModal = document.getElementById('tasks-modal');
    if (tasksModal && tasksModal.style.display === 'flex') renderTasksModal(true);
    const phoneModal = document.getElementById('smartphone-modal');
    if (phoneModal && phoneModal.style.display === 'flex') renderSmartphoneScreen(true);
  }

  function pullFromFirebase(): Promise<void> {
    if (!deviceConfig.firebaseUrl) return Promise.resolve();
    if (activePullPromise) return activePullPromise;
    const isDemoNow = isActiveDemoNeighborhood();
    if (isDemoNow && hasCompletedInitialPull) {
      fetchGlobalAdminAnnouncement(false);
      fetchGlobalActivityConfigs(false);
      refreshGlobalLeaderboardDirectory(false);
      return Promise.resolve();
    }
    const fbBase = getFirebaseBasePath();
    const curId = getCurrentUser().id || deviceConfig.currentMemberId;

    const runPull = async () => {
      const [metaRes, sharedRes, memberRes, bibleRes] = await Promise.allSettled([
        fetch(`${deviceConfig.firebaseUrl}/${fbBase}/auth_meta.json`, { cache: 'no-store' }).then((r) => r.json()),
        fetch(`${deviceConfig.firebaseUrl}/${fbBase}/shared.json`, { cache: 'no-store' }).then((r) => r.json()),
        fetch(`${deviceConfig.firebaseUrl}/${fbBase}/member_data.json`, { cache: 'no-store' }).then((r) => r.json()),
        fetch(`${deviceConfig.firebaseUrl}/${fbBase}/bible_quiz_progress.json`, { cache: 'no-store' }).then((r) => r.json())
      ]);

      const meta = metaRes.status === 'fulfilled' ? metaRes.value : null;
      const remote = sharedRes.status === 'fulfilled' ? sharedRes.value : null;
      const memberMap = memberRes.status === 'fulfilled' ? memberRes.value : null;
      const remoteBibleMap = bibleRes.status === 'fulfilled' ? bibleRes.value : null;
      const sharedFetchedOk = sharedRes.status === 'fulfilled';

      let anyStateChanged = false;
      let anyHudOrBrandingChanged = false;
      let anyCurMemberChanged = false;

      // 1. Apply shared.json atomically
      if (remote && typeof remote === 'object') {
        const remoteUpdatedTs = sanitizeSyncTs(remote.updatedAt);
        const localUpdatedTs = sanitizeSyncTs(state.updatedAt);
        const shouldHydrate =
          Array.isArray(remote.members) &&
          ((!hasLocalSaveFile && !hasHydratedRemote) || remoteUpdatedTs > localUpdatedTs);

        if (!shouldHydrate) {
          if (sanitizeSyncTs(remote.tasksUpdatedAt) > sanitizeSyncTs(state.tasksUpdatedAt) && Array.isArray(remote.tasks)) {
            state.tasks = remote.tasks;
            state.tasksUpdatedAt = sanitizeSyncTs(remote.tasksUpdatedAt);
            detectAndNotifyNewTasks();
            anyStateChanged = true;
          }
          if (sanitizeSyncTs(remote.buildingLayoutsUpdatedAt) > sanitizeSyncTs(state.buildingLayoutsUpdatedAt)) {
            state.buildingLayouts =
              remote.buildingLayouts && typeof remote.buildingLayouts === 'object' ? { ...remote.buildingLayouts } : {};
            state.buildingLayoutsUpdatedAt = sanitizeSyncTs(remote.buildingLayoutsUpdatedAt);
            if (activeNavTargetId && state.buildingLayouts?.[activeNavTargetId]?.hidden) {
              activeNavTargetId = null;
            }
            anyStateChanged = true;
          }
          if (
            sanitizeSyncTs(remote.decorativeBuildingsUpdatedAt) > sanitizeSyncTs(state.decorativeBuildingsUpdatedAt) &&
            Array.isArray(remote.decorativeBuildings)
          ) {
            state.decorativeBuildings = normalizeDecorativeBuildings(remote.decorativeBuildings);
            state.decorativeBuildingsInitialized = true;
            state.decorativeBuildingsUpdatedAt = sanitizeSyncTs(remote.decorativeBuildingsUpdatedAt);
            anyStateChanged = true;
          }
          if (
            sanitizeSyncTs(remote.billboardUpdatedAt) > sanitizeSyncTs(state.billboardUpdatedAt) &&
            typeof remote.billboardText === 'string' &&
            remote.billboardText.trim()
          ) {
            state.billboardText = remote.billboardText.trim();
            state.billboardUpdatedAt = sanitizeSyncTs(remote.billboardUpdatedAt);
            anyStateChanged = true;
          }
          if (
            sanitizeSyncTs(remote.billboardsUpdatedAt) > sanitizeSyncTs(state.billboardsUpdatedAt) &&
            remote.billboards &&
            typeof remote.billboards === 'object'
          ) {
            state.billboards = normalizeBillboardSettings(remote.billboards, state.billboardText);
            state.billboardsUpdatedAt = sanitizeSyncTs(remote.billboardsUpdatedAt);
            anyStateChanged = true;
          }
          if (sanitizeSyncTs(remote.mapThemeUpdatedAt) > sanitizeSyncTs(state.mapThemeUpdatedAt) && remote.mapTheme) {
            state.mapTheme = normalizeMapTerrainTheme(remote.mapTheme);
            state.mapThemeUpdatedAt = sanitizeSyncTs(remote.mapThemeUpdatedAt);
            anyStateChanged = true;
          }
          if (
            sanitizeSyncTs(remote.houseUpdatedAt) > sanitizeSyncTs(state.houseUpdatedAt) &&
            remote.house &&
            typeof remote.house === 'object'
          ) {
            state.house = { ...remote.house };
            state.houseUpdatedAt = sanitizeSyncTs(remote.houseUpdatedAt);
            anyStateChanged = true;
          }
          if (
            sanitizeSyncTs(remote.maxParentPointsUpdatedAt) > sanitizeSyncTs(state.maxParentPointsUpdatedAt) &&
            typeof remote.maxParentPoints === 'number'
          ) {
            state.maxParentPoints = Math.max(0, Math.round(remote.maxParentPoints));
            state.maxParentPointsUpdatedAt = sanitizeSyncTs(remote.maxParentPointsUpdatedAt);
            anyStateChanged = true;
          }
          if (
            typeof remote.dailyParentAllowance === 'number' &&
            remoteUpdatedTs > localUpdatedTs &&
            remote.dailyParentAllowance !== state.dailyParentAllowance
          ) {
            state.dailyParentAllowance = Math.max(0, Math.round(remote.dailyParentAllowance));
            anyStateChanged = true;
          }
          if (
            sanitizeSyncTs(remote.activityConfigsUpdatedAt) > sanitizeSyncTs(state.activityConfigsUpdatedAt) &&
            remote.activityConfigs &&
            typeof remote.activityConfigs === 'object'
          ) {
            state.activityConfigs = normalizeActivityConfigsMap(remote.activityConfigs);
            state.activityConfigsUpdatedAt = sanitizeSyncTs(remote.activityConfigsUpdatedAt);
            anyStateChanged = true;
          }
          if (remote.lastDailyReset === new Date().toDateString() && state.lastDailyReset !== remote.lastDailyReset) {
            state.lastDailyReset = remote.lastDailyReset;
            anyStateChanged = true;
          }
          if (sanitizeSyncTs(remote.familyNameUpdatedAt) > sanitizeSyncTs(state.familyNameUpdatedAt) && remote.familyName) {
            state.familyName = String(remote.familyName);
            state.familyNameUpdatedAt = sanitizeSyncTs(remote.familyNameUpdatedAt);
            anyStateChanged = true;
            anyHudOrBrandingChanged = true;
          }
          if (sanitizeSyncTs(remote.gamePasswordUpdatedAt) > sanitizeSyncTs(state.gamePasswordUpdatedAt) && remote.gamePassword) {
            state.gamePassword = String(remote.gamePassword);
            state.gamePasswordUpdatedAt = sanitizeSyncTs(remote.gamePasswordUpdatedAt);
            anyStateChanged = true;
          }
          if (sanitizeSyncTs(remote.parentPinUpdatedAt) > sanitizeSyncTs(state.parentPinUpdatedAt) && remote.parentPin) {
            state.parentPin = String(remote.parentPin);
            state.parentPinUpdatedAt = sanitizeSyncTs(remote.parentPinUpdatedAt);
            anyStateChanged = true;
          }
          if (sanitizeSyncTs(remote.visitorSettingsUpdatedAt) > sanitizeSyncTs(state.visitorSettingsUpdatedAt)) {
            state.allowVisitors = remote.allowVisitors !== false;
            if (typeof remote.visitorPasscode === 'string') {
              state.visitorPasscode = remote.visitorPasscode;
            }
            state.visitorSettingsUpdatedAt = sanitizeSyncTs(remote.visitorSettingsUpdatedAt);
            anyStateChanged = true;
          }
          if (Array.isArray(remote.familyMessages) && remote.familyMessages.length > 0) {
            const seenMsg = new Set(
              (state.familyMessages || [])
                .map((m: unknown) => (m as { id?: string })?.id)
                .filter((id): id is string => Boolean(id))
            );
            let msgAdded = false;
            remote.familyMessages.forEach((fm: unknown) => {
              const msgObj = fm as { id?: string };
              if (msgObj && msgObj.id && !seenMsg.has(msgObj.id)) {
                seenMsg.add(msgObj.id);
                state.familyMessages.push(fm as never);
                msgAdded = true;
              }
            });
            if (msgAdded) {
              pruneExpiredFamilyMessages();
              anyStateChanged = true;
            }
          }
          if (Array.isArray(remote.members)) {
            remote.members.forEach((rm: Member) => {
              const lm = state.members.find((x) => x.id === rm.id);
              if (!lm) return;
              if (sanitizeSyncTs(rm.nameUpdatedAt) > sanitizeSyncTs(lm.nameUpdatedAt) && rm.name) {
                lm.name = rm.name;
                lm.nameUpdatedAt = sanitizeSyncTs(rm.nameUpdatedAt);
                anyStateChanged = true;
              }
              const rResetTs = sanitizeSyncTs(rm.positionResetAt);
              if (rResetTs > sanitizeSyncTs(lm.positionResetAt)) {
                const fallbackGate = resolveHouseGateSpawnPosition(0, 1);
                applyPositionResetToMember(
                  lm,
                  {
                    x: Number.isFinite(Number(rm.x)) ? Number(rm.x) : fallbackGate.x,
                    y: Number.isFinite(Number(rm.y)) ? Number(rm.y) : fallbackGate.y,
                    dir: rm.dir || fallbackGate.dir
                  },
                  rResetTs,
                  lm.id === curId
                );
                if (lm.id === curId) {
                  pushResetLivePosToFirebase(lm, rResetTs);
                  showToast('🏠 Phụ huynh đã đưa bạn về trước cổng nhà!');
                  AudioEngine.playTone(660, 'sine', 0.14, 0.06);
                  anyCurMemberChanged = true;
                  anyHudOrBrandingChanged = true;
                }
                anyStateChanged = true;
              }
            });
          }
        } else {
          hasHydratedRemote = true;
          const localMembersBackup = state.members.map((m) => ({ ...m }));
          const localMe = localMembersBackup.find((m) => m.id === curId);
          const localPin = state.parentPin;
          const localPinTs = Math.max(
            sanitizeSyncTs(state.parentPinUpdatedAt),
            sanitizeSyncTs(localStorage.getItem('b2ks_parent_pin_ts') || '0')
          );
          const localGamePw = state.gamePassword;
          const localGamePwTs = sanitizeSyncTs(state.gamePasswordUpdatedAt);
          const localFamName = state.familyName;
          const localFamNameTs = sanitizeSyncTs(state.familyNameUpdatedAt);
          const localLayouts = state.buildingLayouts;
          const localLayoutsTs = sanitizeSyncTs(state.buildingLayoutsUpdatedAt);
          const localDecor = state.decorativeBuildings;
          const localDecorInit = state.decorativeBuildingsInitialized;
          const localDecorTs = sanitizeSyncTs(state.decorativeBuildingsUpdatedAt);
          const localBillboardText = state.billboardText;
          const localBillboardTs = sanitizeSyncTs(state.billboardUpdatedAt);
          const localBillboards = state.billboards;
          const localBillboardsTs = sanitizeSyncTs(state.billboardsUpdatedAt);
          const localMapTheme = state.mapTheme;
          const localMapThemeTs = sanitizeSyncTs(state.mapThemeUpdatedAt);
          const localHouse = state.house;
          const localHouseTs = sanitizeSyncTs(state.houseUpdatedAt);
          const localMaxParentPts = state.maxParentPoints;
          const localMaxParentPtsTs = sanitizeSyncTs(state.maxParentPointsUpdatedAt);
          const localActCfg = state.activityConfigs;
          const localActCfgTs = sanitizeSyncTs(state.activityConfigsUpdatedAt);
          const localAllowVisitors = state.allowVisitors;
          const localVisitorPasscode = state.visitorPasscode;
          const localVisitorSettingsTs = sanitizeSyncTs(state.visitorSettingsUpdatedAt);
          const localTasks = state.tasks;
          const localTasksTs = sanitizeSyncTs(state.tasksUpdatedAt);
          const localMsgs = state.familyMessages || [];
          const prevUnread = getUnreadMessageCount(getCurrentUser());

          const { englishQuestions: _ignoreRemoteEq, ...remoteRest } = remote;
          state = { ...state, ...remoteRest };
          state.englishQuestions = globalEnglishBank;
          state.currentUserId = curId;
          state.updatedAt = remoteUpdatedTs;
          ensureStateArrays();

          if (localTasksTs > sanitizeSyncTs(remote.tasksUpdatedAt) && Array.isArray(localTasks)) {
            state.tasks = localTasks;
            state.tasksUpdatedAt = localTasksTs;
          } else {
            state.tasksUpdatedAt = sanitizeSyncTs(remote.tasksUpdatedAt);
          }

          if (localVisitorSettingsTs > sanitizeSyncTs(remote.visitorSettingsUpdatedAt)) {
            state.allowVisitors = localAllowVisitors;
            state.visitorPasscode = localVisitorPasscode;
            state.visitorSettingsUpdatedAt = localVisitorSettingsTs;
          } else {
            state.visitorSettingsUpdatedAt = sanitizeSyncTs(remote.visitorSettingsUpdatedAt);
          }
          if (localActCfg && localActCfgTs > sanitizeSyncTs(remote.activityConfigsUpdatedAt)) {
            state.activityConfigs = localActCfg;
            state.activityConfigsUpdatedAt = localActCfgTs;
          } else {
            state.activityConfigsUpdatedAt = sanitizeSyncTs(remote.activityConfigsUpdatedAt);
          }
          if (localFamNameTs > sanitizeSyncTs(remote.familyNameUpdatedAt) && localFamName) {
            state.familyName = localFamName;
            state.familyNameUpdatedAt = localFamNameTs;
          } else {
            state.familyNameUpdatedAt = sanitizeSyncTs(remote.familyNameUpdatedAt);
          }
          if (localGamePwTs > sanitizeSyncTs(remote.gamePasswordUpdatedAt) && localGamePw) {
            state.gamePassword = localGamePw;
            state.gamePasswordUpdatedAt = localGamePwTs;
          } else {
            state.gamePasswordUpdatedAt = sanitizeSyncTs(remote.gamePasswordUpdatedAt);
          }
          if (localLayoutsTs > sanitizeSyncTs(remote.buildingLayoutsUpdatedAt)) {
            state.buildingLayouts = localLayouts || {};
            state.buildingLayoutsUpdatedAt = localLayoutsTs;
          } else {
            state.buildingLayouts =
              remote.buildingLayouts && typeof remote.buildingLayouts === 'object' ? { ...remote.buildingLayouts } : {};
            state.buildingLayoutsUpdatedAt = sanitizeSyncTs(remote.buildingLayoutsUpdatedAt);
          }
          if (localDecorTs > sanitizeSyncTs(remote.decorativeBuildingsUpdatedAt) && Array.isArray(localDecor)) {
            state.decorativeBuildings = normalizeDecorativeBuildings(localDecor);
            state.decorativeBuildingsInitialized = Boolean(localDecorInit ?? true);
            state.decorativeBuildingsUpdatedAt = localDecorTs;
          } else if (Array.isArray(remote.decorativeBuildings)) {
            state.decorativeBuildings = normalizeDecorativeBuildings(remote.decorativeBuildings);
            state.decorativeBuildingsInitialized = true;
            state.decorativeBuildingsUpdatedAt = sanitizeSyncTs(remote.decorativeBuildingsUpdatedAt);
          }
          if (localBillboardTs > sanitizeSyncTs(remote.billboardUpdatedAt) && localBillboardText) {
            state.billboardText = localBillboardText;
            state.billboardUpdatedAt = localBillboardTs;
          } else if (typeof remote.billboardText === 'string' && remote.billboardText.trim()) {
            state.billboardText = remote.billboardText.trim();
            state.billboardUpdatedAt = sanitizeSyncTs(remote.billboardUpdatedAt);
          }
          if (localBillboardsTs > sanitizeSyncTs(remote.billboardsUpdatedAt) && localBillboards) {
            state.billboards = normalizeBillboardSettings(localBillboards, state.billboardText);
            state.billboardsUpdatedAt = localBillboardsTs;
          } else if (remote.billboards && typeof remote.billboards === 'object') {
            state.billboards = normalizeBillboardSettings(remote.billboards, state.billboardText);
            state.billboardsUpdatedAt = sanitizeSyncTs(remote.billboardsUpdatedAt);
          }
          if (localMapThemeTs > sanitizeSyncTs(remote.mapThemeUpdatedAt) && localMapTheme) {
            state.mapTheme = normalizeMapTerrainTheme(localMapTheme);
            state.mapThemeUpdatedAt = localMapThemeTs;
          } else if (remote.mapTheme) {
            state.mapTheme = normalizeMapTerrainTheme(remote.mapTheme);
            state.mapThemeUpdatedAt = sanitizeSyncTs(remote.mapThemeUpdatedAt);
          }
          if (localHouseTs > sanitizeSyncTs(remote.houseUpdatedAt) && localHouse) {
            state.house = localHouse;
            state.houseUpdatedAt = localHouseTs;
          } else {
            state.houseUpdatedAt = sanitizeSyncTs(remote.houseUpdatedAt);
          }
          if (localMaxParentPtsTs > sanitizeSyncTs(remote.maxParentPointsUpdatedAt) && typeof localMaxParentPts === 'number') {
            state.maxParentPoints = localMaxParentPts;
            state.maxParentPointsUpdatedAt = localMaxParentPtsTs;
          } else {
            state.maxParentPointsUpdatedAt = sanitizeSyncTs(remote.maxParentPointsUpdatedAt);
          }

          const remotePinTs = sanitizeSyncTs(remote.parentPinUpdatedAt);
          if (localPinTs > remotePinTs && String(localPin || '').length >= 4) {
            state.parentPin = localPin;
            state.parentPinUpdatedAt = localPinTs;
          } else if (remote.parentPin && String(remote.parentPin).length >= 4) {
            state.parentPinUpdatedAt = remotePinTs;
            localStorage.setItem('b2ks_parent_pin', String(remote.parentPin));
            localStorage.setItem('b2ks_parent_pin_ts', String(remotePinTs));
          } else {
            state.parentPin = localStorage.getItem('b2ks_parent_pin') || '1234';
          }

          const msgById = new Map<string, any>();
          [...(state.familyMessages || []), ...localMsgs].forEach((fm: any) => {
            if (fm && fm.id) msgById.set(fm.id, fm);
          });
          state.familyMessages = Array.from(msgById.values()).sort((a, b) => (b.ts || 0) - (a.ts || 0));
          pruneExpiredFamilyMessages();
          if (getUnreadMessageCount(getCurrentUser()) > prevUnread) AudioEngine.playTone(784, 'sine', 0.12, 0.06);

          state.members.forEach((rm, idx) => {
            const lm = localMembersBackup.find((x) => x.id === rm.id);
            if (!lm) return;
            ensureMemberProps(rm);
            ensureMemberProps(lm);
            const mergedPets = mergeOwnedPets(lm.pets || [], rm.pets || []);
            const mergedAcc = mergeAccessoryLists(lm.petAccessories, rm.petAccessories);
            const mergedZoo = unionStringLists(lm.unlockedZooAnimals, rm.unlockedZooAnimals);
            const mergedQuiz = mergeQuizHistory(lm.englishQuizHistory, rm.englishQuizHistory);
            const mergedEngProg = mergeEnglishProgressMaps(lm.englishProgress, rm.englishProgress);
            const mergedBibleProg = mergeBibleProgress(lm.bibleProgress, rm.bibleProgress);
            const mergedCoffeeProg = mergeCoffeeShopProgress(lm.coffeeShopProgress, rm.coffeeShopProgress);
            const mergedComics = unionStringLists(
              lm.comicReadStats?.completedIds || [],
              rm.comicReadStats?.completedIds || []
            );
            const lmMemTs = sanitizeSyncTs(lm.memberUpdatedAt);
            const rmMemTs = sanitizeSyncTs(rm.memberUpdatedAt);
            const mergedLab = lmMemTs === 0 && rmMemTs === 0
              ? mergeCustomLabItems(lm.customLabItems, rm.customLabItems)
              : (lmMemTs >= rmMemTs ? (lm.customLabItems || []) : (rm.customLabItems || []));
            const mergedInv = lmMemTs === 0 && rmMemTs === 0
              ? unionStringLists(lm.inventory, rm.inventory)
              : (lmMemTs >= rmMemTs ? (lm.inventory || []) : (rm.inventory || []));
            const mergedAch = mergeAchievementsList(lm.unlockedAchievements, rm.unlockedAchievements);
            const mergedWords = unionStringLists(lm.englishWordsUsed, rm.englishWordsUsed).slice(-2500);
            const maxTasksDone = Math.max(lm.completedTaskCount || 0, rm.completedTaskCount || 0);
            const localIsNewer = lmMemTs >= rmMemTs;
            const lmNameTs = sanitizeSyncTs(lm.nameUpdatedAt);
            const rmNameTs = sanitizeSyncTs(rm.nameUpdatedAt);
            const localNameNewer = lmNameTs >= rmNameTs;
            const resolvedName = localNameNewer ? (lm.name || rm.name) : (rm.name || lm.name);
            const resolvedNameTs = Math.max(lmNameTs, rmNameTs);
            const remotePtsTs = Math.max(sanitizeSyncTs(rm.adminPointsUpdatedAt), sanitizeSyncTs(rm.pointsUpdatedAt));
            const localPtsTs = Math.max(sanitizeSyncTs(lm.adminPointsUpdatedAt), sanitizeSyncTs(lm.pointsUpdatedAt));
            const remotePointsNewer = remotePtsTs > localPtsTs;
            const localPointsNewer = localPtsTs > remotePtsTs;

            const mergedGarageParts =
              lmMemTs === 0 && rmMemTs === 0
                ? unionStringLists(lm.ownedGarageParts, rm.ownedGarageParts)
                : lmMemTs >= rmMemTs
                  ? [...(lm.ownedGarageParts || [])]
                  : [...(rm.ownedGarageParts || [])];
            const protectedLocalVehicles = reconcileGarageVehicleLists(lm.garageVehicles, rm.garageVehicles);
            const protectedRemoteVehicles = reconcileGarageVehicleLists(rm.garageVehicles, lm.garageVehicles);
            if (rm.id === curId && localMe) {
              const rResetTs = sanitizeSyncTs(rm.positionResetAt);
              const lResetTs = sanitizeSyncTs(localMe.positionResetAt);
              if (rResetTs > lResetTs) {
                const fallbackGate = resolveHouseGateSpawnPosition(0, 1);
                applyPositionResetToMember(
                  rm,
                  {
                    x: Number.isFinite(Number(rm.x)) ? Number(rm.x) : fallbackGate.x,
                    y: Number.isFinite(Number(rm.y)) ? Number(rm.y) : fallbackGate.y,
                    dir: rm.dir || fallbackGate.dir
                  },
                  rResetTs,
                  true
                );
                pushResetLivePosToFirebase(rm, rResetTs);
                showToast('🏠 Phụ huynh đã đưa bạn về trước cổng nhà!');
                AudioEngine.playTone(660, 'sine', 0.14, 0.06);
              } else {
                rm.x = localMe.x;
                rm.y = localMe.y;
                rm.dir = localMe.dir;
                rm.scene = localMe.scene;
                rm.privateRoomId = localMe.privateRoomId;
                rm.isDrivingVehicle = localMe.isDrivingVehicle;
                rm.positionResetAt = lResetTs;
              }
              rm.pets = mergedPets;
              rm.petAccessories = mergedAcc;
              rm.unlockedZooAnimals = mergedZoo;
              rm.englishQuizHistory = mergedQuiz;
              rm.englishProgress = mergedEngProg;
              rm.bibleProgress = mergedBibleProg;
              rm.coffeeShopProgress = mergedCoffeeProg;
              rm.customLabItems = mergedLab;
              rm.inventory = mergedInv;
              rm.ownedGarageParts = mergedGarageParts;
              rm.unlockedAchievements = mergedAch;
              rm.englishWordsUsed = mergedWords;
              rm.completedTaskCount = maxTasksDone;
              if ((lm.speakingLevel || 1) >= (rm.speakingLevel || 1)) {
                rm.speakingLevel = lm.speakingLevel;
                rm.speakingStreak = lm.speakingStreak;
              }
              if (lm.helperRobot && (!rm.helperRobot || (lm.helperRobot.updatedAt || 0) >= (rm.helperRobot.updatedAt || 0))) {
                rm.helperRobot = lm.helperRobot;
              }
              if (rm.comicReadStats) rm.comicReadStats.completedIds = mergedComics;
              if (localIsNewer) {
                rm.name = resolvedName;
                rm.nameUpdatedAt = resolvedNameTs;
                rm.age = lm.age;
                rm.role = lm.role;
                rm.activePetId = lm.activePetId;
                rm.petFoodInventory = lm.petFoodInventory;
                rm.garageVehicles = protectedLocalVehicles;
                rm.activeVehicleId = lm.activeVehicleId;
                rm.parkedVehicleSlots = lm.parkedVehicleSlots;
                rm.vouchers = lm.vouchers;
                rm.roomSlots = lm.roomSlots;
                rm.roomSlotSpecs = lm.roomSlotSpecs;
                rm.roomDecor = lm.roomDecor;
                rm.roomDecorSpecs = lm.roomDecorSpecs;
                rm.inventoryConsumedMigrated = lm.inventoryConsumedMigrated;
                rm.roomWall = lm.roomWall;
                rm.roomUnlocked = lm.roomUnlocked;
                rm.englishChatStats = lm.englishChatStats;
                if (lm.comicReadStats) {
                  rm.comicReadStats = { ...lm.comicReadStats, completedIds: mergedComics };
                }
                rm.outfit = lm.outfit;
                rm.hairStyle = lm.hairStyle;
                rm.hairColor = lm.hairColor;
                rm.skinTone = lm.skinTone;
                rm.eyeStyle = lm.eyeStyle;
                rm.eyeColor = lm.eyeColor;
                rm.mouthStyle = lm.mouthStyle;
                rm.cheekStyle = lm.cheekStyle;
                rm.faceAccessory = lm.faceAccessory;
                rm.shirtColor = lm.shirtColor;
                rm.shirtPattern = lm.shirtPattern;
                rm.pantsColor = lm.pantsColor;
                rm.pantsStyle = lm.pantsStyle;
                rm.memberUpdatedAt = lmMemTs;
                if (!remotePointsNewer) {
                  rm.points = lm.points;
                  rm.pointsUpdatedAt = sanitizeSyncTs(lm.pointsUpdatedAt);
                  rm.adminPointsUpdatedAt = sanitizeSyncTs(lm.adminPointsUpdatedAt);
                }
              } else {
                rm.name = resolvedName;
                rm.nameUpdatedAt = resolvedNameTs;
                rm.garageVehicles = protectedRemoteVehicles;
                rm.memberUpdatedAt = rmMemTs;
                if (localPointsNewer) {
                  rm.points = lm.points;
                  rm.pointsUpdatedAt = sanitizeSyncTs(lm.pointsUpdatedAt);
                  rm.adminPointsUpdatedAt = Math.max(sanitizeSyncTs(rm.adminPointsUpdatedAt), sanitizeSyncTs(lm.adminPointsUpdatedAt));
                }
              }
            } else if (localIsNewer) {
              const rResetTs = sanitizeSyncTs(rm.positionResetAt);
              const lResetTs = sanitizeSyncTs(lm.positionResetAt);
              state.members[idx] = {
                ...lm,
                ...(rResetTs > lResetTs
                  ? {
                      x: rm.x,
                      y: rm.y,
                      dir: rm.dir || 'down',
                      scene: rm.scene || 'neighborhood',
                      privateRoomId: rm.privateRoomId ?? null,
                      positionResetAt: rResetTs,
                    }
                  : {}),
                name: resolvedName,
                nameUpdatedAt: resolvedNameTs,
                memberUpdatedAt: lmMemTs,
                pets: mergedPets,
                petAccessories: mergedAcc,
                unlockedZooAnimals: mergedZoo,
                englishQuizHistory: mergedQuiz,
                englishProgress: mergedEngProg,
                bibleProgress: mergedBibleProg,
                coffeeShopProgress: mergedCoffeeProg,
                customLabItems: mergedLab,
                inventory: mergedInv,
                ownedGarageParts: mergedGarageParts,
                garageVehicles: protectedLocalVehicles,
                unlockedAchievements: mergedAch,
                englishWordsUsed: mergedWords,
                completedTaskCount: maxTasksDone
              };
              if (remotePointsNewer) {
                state.members[idx].points = rm.points;
                state.members[idx].pointsUpdatedAt = sanitizeSyncTs(rm.pointsUpdatedAt);
                state.members[idx].adminPointsUpdatedAt = sanitizeSyncTs(rm.adminPointsUpdatedAt);
              }
            } else {
              rm.name = resolvedName;
              rm.nameUpdatedAt = resolvedNameTs;
              rm.memberUpdatedAt = rmMemTs;
              rm.pets = mergedPets;
              rm.petAccessories = mergedAcc;
              rm.unlockedZooAnimals = mergedZoo;
              rm.englishQuizHistory = mergedQuiz;
              rm.englishProgress = mergedEngProg;
              rm.bibleProgress = mergedBibleProg;
              rm.coffeeShopProgress = mergedCoffeeProg;
              rm.customLabItems = mergedLab;
              rm.inventory = mergedInv;
              rm.ownedGarageParts = mergedGarageParts;
              rm.garageVehicles = protectedRemoteVehicles;
              rm.unlockedAchievements = mergedAch;
              rm.englishWordsUsed = mergedWords;
              rm.completedTaskCount = maxTasksDone;
              if (rm.comicReadStats) rm.comicReadStats.completedIds = mergedComics;
              if (localPointsNewer) {
                rm.points = lm.points;
                rm.pointsUpdatedAt = sanitizeSyncTs(lm.pointsUpdatedAt);
                rm.adminPointsUpdatedAt = sanitizeSyncTs(lm.adminPointsUpdatedAt);
              }
            }
            ensureMemberProps(state.members[idx]);
            if (state.members[idx].id !== curId) {
              state.members[idx].isDrivingVehicle = false;
            }
          });

          detectAndNotifyNewTasks();
          anyStateChanged = true;
          anyHudOrBrandingChanged = true;
          anyCurMemberChanged = true;
        }
      }

      // 2. Merge authoritative per-member snapshots for ALL members AFTER shared hydration
      if (memberMap && typeof memberMap === 'object') {
        state.members.forEach((m) => {
          const remoteM = memberMap[m.id] as Member | undefined;
          if (!remoteM) return;
          ensureMemberProps(m);
          ensureMemberProps(remoteM);

          const mergedPets = mergeOwnedPets(m.pets || [], remoteM.pets || []);
          const mergedAcc = mergeAccessoryLists(m.petAccessories, remoteM.petAccessories);
          if (
            petsProgressSignature(mergedPets) !== petsProgressSignature(m.pets || []) ||
            mergedAcc.length !== (m.petAccessories || []).length
          ) {
            m.pets = mergedPets;
            m.petAccessories = mergedAcc;
            anyStateChanged = true;
          }

          const mergedZoo = unionStringLists(m.unlockedZooAnimals, remoteM.unlockedZooAnimals);
          if (mergedZoo.length !== (m.unlockedZooAnimals || []).length) {
            m.unlockedZooAnimals = mergedZoo;
            anyStateChanged = true;
          }
          const mergedEngProg = mergeEnglishProgressMaps(m.englishProgress, remoteM.englishProgress);
          if (JSON.stringify(mergedEngProg) !== JSON.stringify(m.englishProgress)) {
            m.englishProgress = mergedEngProg;
            anyStateChanged = true;
          }
          const mergedBibleProg = mergeBibleProgress(m.bibleProgress, remoteM.bibleProgress);
          if (JSON.stringify(mergedBibleProg) !== JSON.stringify(m.bibleProgress)) {
            m.bibleProgress = mergedBibleProg;
            anyStateChanged = true;
          }
          const mergedCoffeeProg = mergeCoffeeShopProgress(m.coffeeShopProgress, remoteM.coffeeShopProgress);
          if (JSON.stringify(mergedCoffeeProg) !== JSON.stringify(m.coffeeShopProgress)) {
            m.coffeeShopProgress = mergedCoffeeProg;
            anyStateChanged = true;
          }
          const mergedAch = mergeAchievementsList(m.unlockedAchievements, remoteM.unlockedAchievements);
          if (mergedAch.length !== (m.unlockedAchievements || []).length) {
            m.unlockedAchievements = mergedAch;
            anyStateChanged = true;
          }
          const mergedWords = unionStringLists(m.englishWordsUsed, remoteM.englishWordsUsed).slice(-2500);
          if (mergedWords.length !== (m.englishWordsUsed || []).length) {
            m.englishWordsUsed = mergedWords;
            anyStateChanged = true;
          }
          if ((remoteM.completedTaskCount || 0) > (m.completedTaskCount || 0)) {
            m.completedTaskCount = remoteM.completedTaskCount;
            anyStateChanged = true;
          }
          if ((remoteM.speakingLevel || 1) > (m.speakingLevel || 1)) {
            m.speakingLevel = remoteM.speakingLevel;
            m.speakingStreak = remoteM.speakingStreak || 0;
            anyStateChanged = true;
          }
          if (remoteM.helperRobot && (!m.helperRobot || (remoteM.helperRobot.updatedAt || 0) > (m.helperRobot.updatedAt || 0))) {
            m.helperRobot = remoteM.helperRobot;
            anyStateChanged = true;
          }
          const mergedComics = unionStringLists(
            m.comicReadStats?.completedIds || [],
            remoteM.comicReadStats?.completedIds || []
          );
          if (m.comicReadStats && mergedComics.length !== m.comicReadStats.completedIds.length) {
            m.comicReadStats.completedIds = mergedComics;
            anyStateChanged = true;
          }

          const remotePtsTs = Math.max(sanitizeSyncTs(remoteM.adminPointsUpdatedAt), sanitizeSyncTs(remoteM.pointsUpdatedAt));
          const localPtsTs = Math.max(sanitizeSyncTs(m.adminPointsUpdatedAt), sanitizeSyncTs(m.pointsUpdatedAt));
          if (remotePtsTs > localPtsTs && typeof remoteM.points === 'number') {
            m.points = remoteM.points;
            m.pointsUpdatedAt = sanitizeSyncTs(remoteM.pointsUpdatedAt) || remotePtsTs;
            m.adminPointsUpdatedAt = Math.max(sanitizeSyncTs(m.adminPointsUpdatedAt), sanitizeSyncTs(remoteM.adminPointsUpdatedAt));
            anyStateChanged = true;
            if (m.id === curId) anyCurMemberChanged = true;
          }

          const rNameTs = sanitizeSyncTs(remoteM.nameUpdatedAt);
          const lNameTs = sanitizeSyncTs(m.nameUpdatedAt);
          if (rNameTs > lNameTs && remoteM.name) {
            m.name = remoteM.name;
            m.nameUpdatedAt = rNameTs;
            anyStateChanged = true;
            if (m.id === curId) anyCurMemberChanged = true;
          }

          const rMemTs = sanitizeSyncTs(remoteM.memberUpdatedAt);
          const lMemTs = sanitizeSyncTs(m.memberUpdatedAt);
          if (rMemTs > lMemTs) {
            if (remoteM.name && rNameTs >= lNameTs) {
              m.name = remoteM.name;
              if (typeof remoteM.nameUpdatedAt === 'number') m.nameUpdatedAt = rNameTs;
            }
            m.age = remoteM.age || m.age;
            m.role = remoteM.role || m.role;
            m.hairStyle = remoteM.hairStyle || m.hairStyle;
            m.hairColor = remoteM.hairColor || m.hairColor;
            if (remoteM.skinTone !== undefined) m.skinTone = remoteM.skinTone;
            if (remoteM.eyeStyle !== undefined) m.eyeStyle = remoteM.eyeStyle;
            if (remoteM.eyeColor !== undefined) m.eyeColor = remoteM.eyeColor;
            if (remoteM.mouthStyle !== undefined) m.mouthStyle = remoteM.mouthStyle;
            if (remoteM.cheekStyle !== undefined) m.cheekStyle = remoteM.cheekStyle;
            if (remoteM.faceAccessory !== undefined) m.faceAccessory = remoteM.faceAccessory;
            m.shirtColor = remoteM.shirtColor || m.shirtColor;
            m.shirtPattern = remoteM.shirtPattern || m.shirtPattern;
            m.pantsColor = remoteM.pantsColor || m.pantsColor;
            m.pantsStyle = remoteM.pantsStyle || m.pantsStyle;
            m.outfit = remoteM.outfit !== undefined ? remoteM.outfit : m.outfit;
            m.activePetId = remoteM.activePetId ?? null;
            // Explicitly default emptied Firebase arrays/objects so deleted/used/placed items don't resurrect
            m.inventory = Array.isArray(remoteM.inventory) ? [...remoteM.inventory] : [];
            m.vouchers = Array.isArray(remoteM.vouchers) ? [...remoteM.vouchers] : [];
            m.customLabItems = Array.isArray(remoteM.customLabItems) ? [...remoteM.customLabItems] : [];
            m.roomSlots = remoteM.roomSlots && typeof remoteM.roomSlots === 'object' ? { ...remoteM.roomSlots } : {};
            m.roomSlotSpecs = remoteM.roomSlotSpecs && typeof remoteM.roomSlotSpecs === 'object' ? { ...remoteM.roomSlotSpecs } : {};
            m.roomDecor = Array.isArray(remoteM.roomDecor) ? [...remoteM.roomDecor] : [];
            m.roomDecorSpecs = remoteM.roomDecorSpecs && typeof remoteM.roomDecorSpecs === 'object' ? { ...remoteM.roomDecorSpecs } : {};
            m.petFoodInventory =
              remoteM.petFoodInventory && typeof remoteM.petFoodInventory === 'object'
                ? { ...remoteM.petFoodInventory }
                : {};
            if (typeof remoteM.inventoryConsumedMigrated === 'boolean') m.inventoryConsumedMigrated = remoteM.inventoryConsumedMigrated;
            if (remoteM.roomWall) m.roomWall = remoteM.roomWall;
            if (typeof remoteM.roomUnlocked === 'boolean') m.roomUnlocked = remoteM.roomUnlocked;
            m.ownedGarageParts =
              rMemTs === 0 && lMemTs === 0
                ? unionStringLists(m.ownedGarageParts || [], remoteM.ownedGarageParts || [])
                : Array.isArray(remoteM.ownedGarageParts)
                  ? [...remoteM.ownedGarageParts]
                  : [];
            m.garageVehicles = reconcileGarageVehicleLists(remoteM.garageVehicles, m.garageVehicles);
            m.activeVehicleId = remoteM.activeVehicleId ?? null;
            if (remoteM.parkedVehicleSlots && typeof remoteM.parkedVehicleSlots === 'object') {
              m.parkedVehicleSlots = { ...remoteM.parkedVehicleSlots };
            }
            if (m.scene !== 'neighborhood') {
              m.isDrivingVehicle = false;
            }
            m.memberUpdatedAt = rMemTs;
            lastPushedMemberUpdatedAt[m.id] = Math.max(lastPushedMemberUpdatedAt[m.id] || 0, rMemTs);
            if (m.id === curId) anyCurMemberChanged = true;
            anyStateChanged = true;
          } else {
            const protectedVehicles = reconcileGarageVehicleLists(m.garageVehicles, remoteM.garageVehicles);
            if (JSON.stringify(protectedVehicles) !== JSON.stringify(m.garageVehicles || [])) {
              m.garageVehicles = protectedVehicles;
              anyStateChanged = true;
            }
            if (rMemTs === 0 && lMemTs === 0) {
              const mergedGParts = unionStringLists(m.ownedGarageParts || [], remoteM.ownedGarageParts || []);
              if (mergedGParts.length !== (m.ownedGarageParts || []).length) {
                m.ownedGarageParts = mergedGParts;
                anyStateChanged = true;
              }
            }
          }
          const rResetTs = sanitizeSyncTs(remoteM.positionResetAt);
          if (rResetTs > sanitizeSyncTs(m.positionResetAt)) {
            const fallbackGate = resolveHouseGateSpawnPosition(0, 1);
            applyPositionResetToMember(
              m,
              {
                x: Number.isFinite(Number(remoteM.x)) ? Number(remoteM.x) : fallbackGate.x,
                y: Number.isFinite(Number(remoteM.y)) ? Number(remoteM.y) : fallbackGate.y,
                dir: remoteM.dir || fallbackGate.dir
              },
              rResetTs,
              m.id === curId
            );
            if (m.id === curId) {
              pushResetLivePosToFirebase(m, rResetTs);
              showToast('🏠 Phụ huynh đã đưa bạn về trước cổng nhà!');
              AudioEngine.playTone(660, 'sine', 0.14, 0.06);
              anyCurMemberChanged = true;
              anyHudOrBrandingChanged = true;
            }
            anyStateChanged = true;
          }
          ensureMemberProps(m);
        });
      }

      if (remoteBibleMap && typeof remoteBibleMap === 'object') {
        state.members.forEach((m) => {
          const rBible = remoteBibleMap[m.id] as BibleQuizProgress | undefined;
          if (!rBible) return;
          ensureMemberProps(m);
          const merged = mergeBibleProgress(m.bibleProgress, rBible);
          if (JSON.stringify(merged) !== JSON.stringify(m.bibleProgress)) {
            m.bibleProgress = merged;
            if (m.id === curId) anyCurMemberChanged = true;
            anyStateChanged = true;
          }
        });
      }

      // 3. Apply authoritative auth_meta LAST so stale shared.json never overrides passwords/PIN/familyName
      if (meta && typeof meta === 'object') {
        const mFamTs = sanitizeSyncTs(meta.familyNameUpdatedAt);
        const mPwTs = sanitizeSyncTs(meta.gamePasswordUpdatedAt);
        const mPinTs = sanitizeSyncTs(meta.parentPinUpdatedAt);
        const mVisTs = sanitizeSyncTs(meta.visitorSettingsUpdatedAt);
        if (mFamTs > sanitizeSyncTs(state.familyNameUpdatedAt) && meta.familyName) {
          state.familyName = String(meta.familyName);
          state.familyNameUpdatedAt = mFamTs;
          anyStateChanged = true;
          anyHudOrBrandingChanged = true;
        }
        if (mPwTs > sanitizeSyncTs(state.gamePasswordUpdatedAt) && meta.gamePassword) {
          state.gamePassword = String(meta.gamePassword);
          state.gamePasswordUpdatedAt = mPwTs;
          anyStateChanged = true;
        }
        if (mPinTs > sanitizeSyncTs(state.parentPinUpdatedAt) && meta.parentPin) {
          state.parentPin = String(meta.parentPin);
          state.parentPinUpdatedAt = mPinTs;
          anyStateChanged = true;
        }
        if (mVisTs > sanitizeSyncTs(state.visitorSettingsUpdatedAt)) {
          state.allowVisitors = meta.allowVisitors !== false;
          if (typeof meta.visitorPasscode === 'string') {
            state.visitorPasscode = meta.visitorPasscode;
          }
          state.visitorSettingsUpdatedAt = mVisTs;
          anyStateChanged = true;
        }
      }

      if (sharedFetchedOk) {
        hasCompletedInitialPull = true;
      }

      if (anyStateChanged) {
        syncParkedSlotVehiclesForCurrentUser(getCurrentUser(), true);
        snapshotSavedPointsMap();
        snapshotPushedMemberTimestamps();
        snapshotSyncedFieldSigs();
        snapshotMemberPersistentSigs();
        if (!isDemoNow) {
          const { englishQuestions: _omitSyncEq, ...localStatePayload } = state;
          try {
            localStorage.setItem(getFamilyStorageKey(), JSON.stringify(localStatePayload));
          } catch {
            // ignore quota error
          }
          persistPointsLedger();
          persistDurableSecrets();
          persistDurableMemberArchive();
          persistNeighborhoodBibleProgress();
        }
        lastHudSignature = '';
        if (anyHudOrBrandingChanged) updateFamilyBrandingDOM();
        updateHUD();
        if (anyCurMemberChanged) refreshOpenMemberViews();
        notifySubscribers();
      }

      if (isGameUnlocked && hasCompletedInitialPull && !isDemoNow) {
        checkDailyAllowance(true);
      }
    };

    activePullPromise = runPull()
      .catch(() => {})
      .finally(() => {
        activePullPromise = null;
      });

    // Pull shared global English bank metadata only when changed (saves bandwidth on 1,920-question bank)
    const nowMetaCheck = Date.now();
    if (nowMetaCheck - lastSharedEnglishMetaCheckAt >= 15000) {
      lastSharedEnglishMetaCheckAt = nowMetaCheck;
      fetch(`${deviceConfig.firebaseUrl}/b2ks_shared_english_bank_meta.json`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((meta) => {
          if (
            meta &&
            Number(meta.version) >= CURRICULUM_BANK_VERSION &&
            Number(meta.updatedAt || 0) > sharedEnglishBankUpdatedAt
          ) {
            fetch(`${deviceConfig.firebaseUrl}/b2ks_shared_english_bank.json`, { cache: 'no-store' })
              .then((r2) => r2.json())
              .then((fullBank) => {
                if (fullBank && Array.isArray(fullBank.questions) && fullBank.questions.length > 0) {
                  saveSharedEnglishBank(fullBank.questions, Number(fullBank.updatedAt) || Date.now(), false);
                  notifySubscribers();
                }
              })
              .catch(() => {});
          }
        })
        .catch(() => {});
    }

    if (nowMetaCheck - lastSharedSpeakingMetaCheckAt >= 15000) {
      lastSharedSpeakingMetaCheckAt = nowMetaCheck;
      fetch(`${deviceConfig.firebaseUrl}/b2ks_shared_speaking_bank_meta.json`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((meta) => {
          if (
            meta &&
            Number(meta.version) >= SPEAKING_BANK_VERSION &&
            Number(meta.updatedAt || 0) > sharedSpeakingBankUpdatedAt
          ) {
            fetch(`${deviceConfig.firebaseUrl}/b2ks_shared_speaking_bank.json`, { cache: 'no-store' })
              .then((r2) => r2.json())
              .then((fullSpk) => {
                if (fullSpk && Array.isArray(fullSpk.sentences) && fullSpk.sentences.length > 0) {
                  saveSharedSpeakingBank(fullSpk.sentences, Number(fullSpk.updatedAt) || Date.now(), false);
                  notifySubscribers();
                }
              })
              .catch(() => {});
          }
        })
        .catch(() => {});
    }

    if (nowMetaCheck - lastSharedBibleMetaCheckAt >= 15000) {
      lastSharedBibleMetaCheckAt = nowMetaCheck;
      fetch(`${deviceConfig.firebaseUrl}/b2ks_shared_bible_bank_meta.json`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((meta) => {
          if (
            meta &&
            Number(meta.version) >= BIBLE_BANK_VERSION &&
            Number(meta.updatedAt || 0) > sharedBibleBankUpdatedAt
          ) {
            fetch(`${deviceConfig.firebaseUrl}/b2ks_shared_bible_bank.json`, { cache: 'no-store' })
              .then((r2) => r2.json())
              .then((fullBible) => {
                if (fullBible && Array.isArray(fullBible.questions) && fullBible.questions.length > 0) {
                  saveSharedBibleBank(fullBible.questions, Number(fullBible.updatedAt) || Date.now(), false);
                  notifySubscribers();
                }
              })
              .catch(() => {});
          }
        })
        .catch(() => {});
    }

    // Pull global synchronized Flea Market listings & claim pending seller payouts (including cross-neighborhood & any family seller)
    fetchGlobalFleaMarketListings(false);

    const processPayoutsObject = (payMap: unknown, baseDeletePath: string, filterByHomeSlug: boolean) => {
      if (!payMap || typeof payMap !== 'object') return;
      const homeSlug = getActiveFamilySlug();
      const meNow = getCurrentUser();
      const payouts = Object.values(payMap).filter((p): p is FleaMarketPayoutRecord => {
        if (!p || typeof p !== 'object' || !(p as any).id || !(p as any).sellerId) return false;
        if (!filterByHomeSlug) return true;
        const pHome = (p as any).sellerHomeSlug ? normalizeFamilySlug((p as any).sellerHomeSlug) : homeSlug;
        return pHome === homeSlug;
      });
      let anyClaimed = false;
      const now = Date.now();
      payouts.forEach((p) => {
        const sellerM = state.members.find((m) => m.id === p.sellerId);
        if (!sellerM) return;
        ensureMemberProps(sellerM);
        if (!Array.isArray(sellerM.appliedPayoutIds)) sellerM.appliedPayoutIds = [];
        if (sellerM.appliedPayoutIds.includes(p.id) || claimingFleaPayoutIds.has(p.id)) {
          // Ensure orphaned payout already recorded in appliedPayoutIds is cleaned up on Firebase
          if (sellerM.appliedPayoutIds.includes(p.id)) {
            fetch(`${deviceConfig.firebaseUrl}/${baseDeletePath}/${encodeURIComponent(p.id)}.json`, {
              method: 'DELETE'
            }).catch(() => {});
          }
          return;
        }
        claimingFleaPayoutIds.add(p.id);
        sellerM.appliedPayoutIds.push(p.id);
        if (sellerM.appliedPayoutIds.length > 250) {
          sellerM.appliedPayoutIds = sellerM.appliedPayoutIds.slice(-250);
        }
        let actualGain = Math.max(0, Number(p.amount) || 0);
        if (isParent(sellerM)) {
          const cap = getMaxParentPoints();
          if (sellerM.points < cap) {
            actualGain = Math.min(cap - sellerM.points, actualGain);
            sellerM.points += actualGain;
          } else {
            actualGain = 0;
          }
        } else {
          sellerM.points += actualGain;
        }
        sellerM.pointsUpdatedAt = Math.max(now, (sellerM.pointsUpdatedAt || 0) + 1);
        touchMemberData(sellerM, now);
        dirtyMemberIds.add(sellerM.id);
        anyClaimed = true;
        const buyerLabel = p.buyerFamilyName && p.buyerFamilyName !== (state.familyName || 'B2KS')
          ? `${p.buyerName} (${p.buyerFamilyName})`
          : p.buyerName;
        logActivity({
          memberId: sellerM.id,
          memberName: sellerM.name,
          action: 'flea_market',
          detail: `Bán "${p.itemName}" cho ${buyerLabel} nhận +${actualGain}⭐`,
          pointsDelta: actualGain
        });
        showToast(
          sellerM.id === meNow.id
            ? `🎪 "${p.itemName}" đã được ${buyerLabel} mua! Bạn nhận +${actualGain}⭐!`
            : `🎪 "${p.itemName}" của ${sellerM.name} đã được ${buyerLabel} mua (+${actualGain}⭐)!`
        );
        fetch(`${deviceConfig.firebaseUrl}/${baseDeletePath}/${encodeURIComponent(p.id)}.json`, {
          method: 'DELETE'
        })
          .catch(() => {})
          .finally(() => {
            claimingFleaPayoutIds.delete(p.id);
          });
      });
      if (anyClaimed) {
        AudioEngine.playCoin();
        saveGame(true);
        updateHUD();
        refreshOpenMemberViews();
        notifySubscribers();
      }
    };

    if (!isDemoNow) {
      fetch(`${deviceConfig.firebaseUrl}/b2ks_global_flea_market_v1/payouts.json`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((payMap) => processPayoutsObject(payMap, 'b2ks_global_flea_market_v1/payouts', true))
        .catch(() => {});

      // Drain any legacy per-neighborhood payouts seamlessly
      fetch(`${deviceConfig.firebaseUrl}/${fbBase}/flea_market_payouts.json`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((payMap) => processPayoutsObject(payMap, `${fbBase}/flea_market_payouts`, false))
        .catch(() => {});
    }

    fetchGlobalAdminAnnouncement(false);
    fetchGlobalActivityConfigs(false);
    refreshGlobalLeaderboardDirectory(false);

    // Sync active world's visitors & visitor messages (works both at home for incoming guests & while visiting)
    const activeSlugForSync = getActiveWorldSlug();
    const activeFbRootForSync = getActiveWorldFirebaseRoot();
    const mySidForSync = getSessionPlayerId();

    fetch(`${deviceConfig.firebaseUrl}/${activeFbRootForSync}/visitors.json`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((vMap) => {
        const now = Date.now();
        const nextMap: Record<string, VisitorPresence> = {};
        if (vMap && typeof vMap === 'object') {
          Object.entries(vMap).forEach(([sid, vp]: [string, any]) => {
            if (!vp || typeof vp !== 'object' || sid === mySidForSync) return;
            if (typeof vp.ts === 'number' && now - vp.ts < 25000) {
              nextMap[sid] = vp as VisitorPresence;
            }
          });
        }
        visitorPresenceMap = nextMap;
        notifySubscribers();
      })
      .catch(() => {});

    fetch(`${deviceConfig.firebaseUrl}/${activeFbRootForSync}/visitor_messages.json`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((vmMap) => {
        const homeSlugForSync = getActiveFamilySlug();
        const prevUnread = getUnreadMessageCount(getCurrentUser());
        const rawList =
          vmMap && typeof vmMap === 'object'
            ? (Array.isArray(vmMap) ? vmMap : Object.values(vmMap)).filter(
                (m): m is VisitorMessage =>
                  Boolean(
                    m &&
                      typeof m === 'object' &&
                      m.id &&
                      (m.worldSlug === activeSlugForSync ||
                        (!isVisitingWorld() &&
                          (m.toSessionId === mySidForSync ||
                            m.fromSessionId === mySidForSync ||
                            m.fromHomeSlug === homeSlugForSync)))
                  )
              )
            : [];
        const preservedRemote = !isVisitingWorld() && phoneSelectedRemoteSlug
          ? visitorMessages.filter((m) => m.worldSlug === phoneSelectedRemoteSlug)
          : [];
        visitorMessages = mergeVisitorMessages(preservedRemote, rawList);
        const nextUnread = getUnreadMessageCount(getCurrentUser());
        if (nextUnread > prevUnread) {
          AudioEngine.playTone(784, 'sine', 0.12, 0.06);
        }
        const msgSig = `${activeSlugForSync}|${visitorMessages.length}|${visitorMessages[visitorMessages.length - 1]?.id || ''}|${nextUnread}`;
        if (msgSig !== lastVisitorMessagesSig || nextUnread !== prevUnread) {
          lastVisitorMessagesSig = msgSig;
          lastHudSignature = '';
          updateHUD();
          refreshOpenMemberViews();
        }
      })
      .catch(() => {});

    if (!isVisitingWorld() && phoneSelectedRemoteSlug && smartphoneCurrentView === 'messenger') {
      const pmEl = document.getElementById('smartphone-modal');
      if (pmEl && pmEl.style.display === 'flex' && Date.now() - lastRemotePhoneFetchAt > 3000) {
        fetchRemoteNeighborhoodMessages(phoneSelectedRemoteSlug);
      }
    }

    if (isVisitingWorld() && visitingWorld) {
      const visitRef = visitingWorld;
      const visitSlugNow = visitRef.visitSlug;
      fetch(`${deviceConfig.firebaseUrl}/${visitRef.visitFbRoot}/auth_meta.json`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((meta) => {
          if (!visitingWorld || visitingWorld.visitSlug !== visitSlugNow) return;
          if (meta && meta.allowVisitors === false) {
            returnHomeNeighborhood(true);
            AudioEngine.playError();
            showToast('🚪 Gia đình chủ nhà vừa đóng Cánh Cửa Thần Kỳ, bạn đã trở về khu phố nhà mình!');
          }
        })
        .catch(() => {});

      fetch(`${deviceConfig.firebaseUrl}/${visitRef.visitFbRoot}/shared.json`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((remoteHost) => {
          if (!visitingWorld || visitingWorld.visitSlug !== visitSlugNow || !remoteHost || typeof remoteHost !== 'object') return;
          if (typeof remoteHost.familyName === 'string' && remoteHost.familyName.trim()) {
            visitingWorld.visitFamilyName = remoteHost.familyName.trim();
          }
          if (Array.isArray(remoteHost.members)) {
            visitingWorld.hostMembers = remoteHost.members;
          }
          if (remoteHost.house && typeof remoteHost.house === 'object') {
            visitingWorld.hostHouse = remoteHost.house;
          }
          if (remoteHost.buildingLayouts && typeof remoteHost.buildingLayouts === 'object') {
            visitingWorld.hostBuildingLayouts = { ...remoteHost.buildingLayouts };
          }
          if (Array.isArray(remoteHost.decorativeBuildings)) {
            visitingWorld.hostDecorativeBuildings = normalizeDecorativeBuildings(remoteHost.decorativeBuildings);
            visitingWorld.hostDecorativeBuildingsUpdatedAt = remoteHost.decorativeBuildingsUpdatedAt || 0;
          }
          if (remoteHost.billboards && typeof remoteHost.billboards === 'object') {
            visitingWorld.hostBillboards = normalizeBillboardSettings(remoteHost.billboards, remoteHost.billboardText || '');
          }
          if (remoteHost.mapTheme) {
            visitingWorld.hostMapTheme = normalizeMapTerrainTheme(remoteHost.mapTheme);
          }
        })
        .catch(() => {});

      fetch(`${deviceConfig.firebaseUrl}/${visitRef.visitFbRoot}/flea_market.json`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((rawHostFlea) => {
          if (!visitingWorld || visitingWorld.visitSlug !== visitSlugNow) return;
          const parsed = parseFleaMarketPayload(rawHostFlea);
          if (!parsed.hasPayload) return;
          const curSig = (visitingWorld.hostFleaMarketListings || []).map((x) => `${x.id}:${x.price}`).join(',');
          const nextSig = parsed.items.map((x) => `${x.id}:${x.price}`).join(',');
          if (curSig !== nextSig) {
            visitingWorld.hostFleaMarketListings = parsed.items;
            notifySubscribers();
          }
        })
        .catch(() => {});

      fetch(`${deviceConfig.firebaseUrl}/${visitRef.visitFbRoot}/live_pos.json`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((hostPosMap) => {
          if (!visitingWorld || visitingWorld.visitSlug !== visitSlugNow || !hostPosMap || typeof hostPosMap !== 'object') return;
          visitingWorld.hostPosMap = hostPosMap;
          const nextTs: Record<string, number> = {};
          Object.entries(hostPosMap).forEach(([id, entry]: [string, any]) => {
            if (entry && typeof entry.ts === 'number') nextTs[id] = entry.ts;
          });
          visitingWorld.hostPosTimestamps = nextTs;
        })
        .catch(() => {});
    } else if (!isDemoNow) {
      fetch(`${deviceConfig.firebaseUrl}/${fbBase}/live_pos.json`, { cache: 'no-store' })
        .then((r) => r.json())
        .then((posMap) => {
          if (!posMap || typeof posMap !== 'object') return;
          let presenceChanged = false;
          state.members.forEach((m) => {
            const entry = posMap[m.id];
            if (!entry) return;
            if (typeof entry.ts === 'number') {
              livePosTimestamps.set(m.id, entry.ts);
              presenceChanged = true;
            }
            if (m.id !== curId) {
              const entryResetTs = sanitizeSyncTs(entry.positionResetAt);
              const localResetTs = sanitizeSyncTs(m.positionResetAt);
              if (entryResetTs >= localResetTs) {
                if (entryResetTs > localResetTs) m.positionResetAt = entryResetTs;
                m.x = entry.x;
                m.y = entry.y;
                m.dir = entry.dir || 'down';
                m.scene = entry.scene || 'neighborhood';
                m.privateRoomId = entry.privateRoomId || null;
                m.isDrivingVehicle = Boolean(entry.isDrivingVehicle && m.scene === 'neighborhood');
                m.altitude = typeof entry.altitude === 'number' ? entry.altitude : 0;
              }
              if (entry.speech && Date.now() < entry.speech.expiresAt) m.speech = entry.speech;
            }
          });
          if (presenceChanged) notifySubscribers();
        })
        .catch(() => {});
    }
    return activePullPromise;
  }

  window.setInterval(pullFromFirebase, 2500);
  window.setInterval(arcadeEngine.pullArcadeRoomFromFirebase, 800);
  window.setInterval(soccerGame.pullSoccerRoomFromFirebase, 900);
  window.setInterval(() => {
    if (!deviceConfig.firebaseUrl || !isGameUnlocked || isActiveDemoNeighborhood()) return;
    if (isVisitingWorld()) {
      pushVisitorPresence(false);
      return;
    }
    const cur = getCurrentUser();
    const ts = Date.now();
    livePosTimestamps.set(cur.id, ts);
    const liveVeh = cur.isDrivingVehicle && cur.scene === 'neighborhood' ? getActiveMemberVehicle(cur) : null;
    fetch(`${deviceConfig.firebaseUrl}/${getFirebaseBasePath()}/live_pos/${cur.id}.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        x: Math.round(cur.x), y: Math.round(cur.y), dir: cur.dir || 'down',
        scene: cur.scene || 'neighborhood', privateRoomId: cur.privateRoomId || null,
        isDrivingVehicle: Boolean(liveVeh), activeVehicle: liveVeh,
        altitude: liveVeh && isFlyingVehicle(liveVeh) ? Number(flyingAltitude.toFixed(2)) : 0,
        positionResetAt: sanitizeSyncTs(cur.positionResetAt),
        speech: cur.speech || null, ts
      })
    }).catch(() => {});
  }, 1200);

  window.setInterval(() => {
    fetchLiveWeatherInfo(false)
      .then((wInfo) => {
        currentWeather = wInfo;
        updateHUD();
      })
      .catch(() => {});
  }, 15 * 60 * 1000);

  window.addEventListener('storage', (e) => {
    const slug = getActiveWorldSlug();
    if (e.key === `b2ks_arcade_online_room_${slug}` && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue);
        if (parsed && (parsed.updatedAt || 0) > (arcadeEngine.getRoomState()?.updatedAt || 0)) {
          arcadeEngine.onRemoteArcadeRoomUpdate(parsed);
        }
      } catch {
        // ignore
      }
    } else if (e.key === `b2ks_soccer_online_room_${slug}` && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue) as SoccerOnlineRoom;
        if (parsed && (parsed.updatedAt || 0) > (soccerGame.getRoomState()?.updatedAt || 0)) {
          soccerGame.onRemoteSoccerRoomUpdate(parsed);
        }
      } catch {
        // ignore
      }
    } else if (e.key === `b2ks_soccer_p2_input_${slug}` && e.newValue) {
      try {
        const parsed = JSON.parse(e.newValue) as SoccerPlayerInput;
        if (parsed) soccerGame.onRemoteP2InputUpdate(parsed);
      } catch {
        // ignore
      }
    }
  });

  const memberMoveState = new Map<string, { x: number; y: number; scene: string; movingUntil: number }>();
  const helperRobotRuntimeMap = new Map<
    string,
    {
      x: number;
      y: number;
      scene: string;
      privateRoomId: string | null;
      headingX: number;
      headingY: number;
      lastKidX: number;
      lastKidY: number;
      yaw: number;
      trail: Array<{ x: number; y: number }>;
    }
  >();
  let playerWorldAngle = Math.PI / 2;
  let smoothPlayerWorldAngle = Math.PI / 2;
  let lastAngleMemberId = '';
  const cardinalWorldAngle = (dir: Member['dir'] | string): number => {
    if (dir === 'up') return -Math.PI / 2;
    if (dir === 'right') return 0;
    if (dir === 'left') return Math.PI;
    return Math.PI / 2;
  };

  let syncedEntityMapTheme: MapTerrainTheme | '' = '';
  function ensureSyncedThemeEntities(rawTheme?: unknown) {
    const targetTheme = normalizeMapTerrainTheme(rawTheme);
    if (syncedEntityMapTheme === targetTheme) return;
    syncedEntityMapTheme = targetTheme;
    const cfg = getTerrainLayoutConfig(targetTheme);

    streetCars.length = 0;
    cfg.carLanes.forEach((lane) => {
      streetCars.push({ ...lane });
    });

    if (targetTheme === 'winding_paths') {
      foreignNpcPatrols.npc_alex = [
        { x: 160, y: 1060 },
        { x: 1080, y: 1060 },
        { x: 1080, y: 1218 },
        { x: 160, y: 1218 }
      ];
      foreignNpcPatrols.npc_emma = [
        { x: 2050, y: 1060 },
        { x: 3020, y: 1060 },
        { x: 3020, y: 1218 },
        { x: 2050, y: 1218 }
      ];
    } else if (cfg.hRoads.length >= 1) {
      const r0 = cfg.hRoads[0];
      const rx1 = (r0.xStart ?? 0) + 160;
      const rx2 = (r0.xEnd ?? STREET_WORLD.width) - 160;
      const midX = Math.round((rx1 + rx2) / 2);
      const yTop = r0.swTop + 22;
      const yBot = r0.swBot - 22;
      foreignNpcPatrols.npc_alex = [
        { x: rx1, y: yTop },
        { x: Math.max(rx1 + 240, midX - 120), y: yTop },
        { x: Math.max(rx1 + 240, midX - 120), y: yBot },
        { x: rx1, y: yBot }
      ];
      foreignNpcPatrols.npc_emma = [
        { x: Math.min(rx2 - 240, midX + 120), y: yTop },
        { x: rx2, y: yTop },
        { x: rx2, y: yBot },
        { x: Math.min(rx2 - 240, midX + 120), y: yBot }
      ];
    }

    foreignNpcStates.forEach((npc) => {
      const pts = foreignNpcPatrols[npc.id];
      if (pts && pts.length > 0) {
        npc.x = pts[0].x;
        npc.y = pts[0].y;
        npc.waypointIdx = 1;
      }
    });
  }

  const foreignNpcPatrols: Record<string, { x: number; y: number }[]> = {
    npc_alex: [
      { x: 420, y: 440 },
      { x: 1150, y: 440 },
      { x: 1150, y: 995 },
      { x: 680, y: 995 },
      { x: 420, y: 615 }
    ],
    npc_emma: [
      { x: 1340, y: 440 },
      { x: 2090, y: 440 },
      { x: 2090, y: 1000 },
      { x: 1340, y: 1000 },
      { x: 1340, y: 615 }
    ]
  };
  const foreignNpcStates: ForeignNpcState[] = [
    {
      id: 'npc_alex',
      name: 'Mr. Alex',
      gender: 'male',
      x: 560,
      y: 440,
      dir: 'right',
      waypointIdx: 1,
      isPaused: false,
      isMoving: true,
      facingYaw: Math.PI / 2,
      speechText: 'Speak to me! 💬'
    },
    {
      id: 'npc_emma',
      name: 'Ms. Emma',
      gender: 'female',
      x: 1620,
      y: 440,
      dir: 'right',
      waypointIdx: 1,
      isPaused: false,
      isMoving: true,
      facingYaw: Math.PI / 2,
      speechText: 'Speak to me! 💬'
    }
  ];

  let lastGameLoopPerf = performance.now();
  let lastPetHungerSaveAt = 0;

  function gameLoop() {
    if (document.hidden) {
      lastGameLoopPerf = performance.now();
      setTimeout(() => requestAnimationFrame(gameLoop), 350);
      return;
    }

    const nowPerf = performance.now();
    if (nowPerf - lastOverlayCheckAt >= 180) {
      lastOverlayCheckAt = nowPerf;
      cachedOverlayModalOpen =
        !isGameUnlocked || Boolean(document.querySelector('.fixed.inset-0, .modal-overlay[style*="flex"]'));
    }

    const hasActiveInput =
      joyActive ||
      fpSteerHold !== 0 ||
      fpGasHold ||
      fpBrakeHold ||
      Math.abs(fpSpeedPx) > 0.08 ||
      lastWasMeMoving ||
      nowPerf - lastUserActivityAt < 2500;
    const targetMinFrameMs = cachedOverlayModalOpen ? 180 : hasActiveInput ? 22 : 45;
    if (nowPerf - lastLoopRenderAt < targetMinFrameMs) {
      requestAnimationFrame(gameLoop);
      return;
    }
    lastLoopRenderAt = nowPerf;

    const rawDeltaSec = Math.max(0, (nowPerf - lastGameLoopPerf) / 1000);
    const hungerDeltaSec = Math.min(2, rawDeltaSec);
    const deltaSec = Math.min(0.1, rawDeltaSec);
    lastGameLoopPerf = nowPerf;

    const me = getCurrentUser();
    const lighting = getRealTimeLighting();

    // Gentle hunger decay ONLY when accompanying an unlocked user with a hatched companion pet
    if (isGameUnlocked && me.activePetId && me.activePetId !== 'none' && Array.isArray(me.pets)) {
      const compPet = me.pets.find((p) => p.id === me.activePetId && p.hatched);
      if (compPet && compPet.hunger > 0) {
        const sp = getPetSpecies(compPet.speciesId);
        const prevH = compPet.hunger;
        compPet.hunger = Math.max(0, prevH - (sp.hungerDecayPerMin / 60) * hungerDeltaSec);
        const nowHungerTs = Date.now();
        if (prevH > 0 && compPet.hunger <= 0) {
          showToast(`⚠️ ${compPet.nickname} đã đói bụng (0%)! Hãy cho ăn để khôi phục +Tốc độ & +Sao thưởng!`);
          saveGame(true);
          lastPetHungerSaveAt = nowHungerTs;
        } else if (nowHungerTs - lastPetHungerSaveAt >= 30000) {
          lastPetHungerSaveAt = nowHungerTs;
          persistDurableMemberArchive();
          const { englishQuestions: _omitH, ...hPayload } = state;
          try {
            localStorage.setItem(getFamilyStorageKey(), JSON.stringify(hPayload));
          } catch {
            // ignore
          }
        }
      }
    }

    const myPetBonus = getMemberPetBonuses(me);
    const activeVehSpeed =
      me.scene === 'neighborhood' && me.isDrivingVehicle ? getActiveMemberVehicle(me) : null;
    const isDrivingNow = isGameUnlocked && me.scene === 'neighborhood' && Boolean(me.isDrivingVehicle && activeVehSpeed);
    if (!isDrivingNow && drivingViewMode !== 'third_person') {
      exitVehicleOnSceneOrMemberChange(null);
    }

    // Advance active vehicle charging sessions & sync energy back into members + deployedVehicles
    const nowChargeMs = Date.now();
    if (chargingVehicleSessions.size > 0) {
      let anyChargeCompleted = false;
      chargingVehicleSessions.forEach((sess, vehId) => {
        const ownerRec = findVehicleOwnerRecord(vehId, sess.ownerMemberId);
        if (!ownerRec) {
          chargingVehicleSessions.delete(vehId);
          return;
        }
        const elapsed = Math.max(0, nowChargeMs - sess.startedAtMs);
        const ratio = Math.min(1, elapsed / Math.max(1, sess.durationMs));
        const newPct = sess.startPct + (100 - sess.startPct) * ratio;
        const depRec = deployedVehicles.find((dv) => dv.vehicleId === vehId);

        if (ratio >= 1) {
          setVehicleEnergyPersistent(ownerRec.owner, vehId, 100, true);
          chargingVehicleSessions.delete(vehId);
          if (depRec) {
            depRec.isCharging = false;
            depRec.chargeProgressPct = 100;
            depRec.chargeRemainingSec = 0;
          }
          anyChargeCompleted = true;
          AudioEngine.playSuccess();
          showToast(`⚡✅ "${ownerRec.vehicle.name}" đã sạc đầy 100% năng lượng! Có thể chạy tiếp 15 phút.`);
        } else {
          setVehicleEnergyPersistent(ownerRec.owner, vehId, newPct, false);
          if (depRec) {
            depRec.isCharging = true;
            depRec.chargeProgressPct = Math.round(ratio * 100);
            depRec.chargeRemainingSec = Math.max(0, (sess.startedAtMs + sess.durationMs - nowChargeMs) / 1000);
          }
        }
      });
      if (anyChargeCompleted) {
        lastHudSignature = '';
        updateHUD();
        saveGame(true);
        notifySubscribers();
      } else if (nowPerf - lastHudLoopUpdateAt >= 250) {
        updateHUD();
      }
    }

    const activeVehEnergyPct = activeVehSpeed ? getVehicleEnergyPct(activeVehSpeed) : 100;
    const isActiveVehCharging = Boolean(activeVehSpeed && chargingVehicleSessions.has(activeVehSpeed.id));
    const isActiveVehOutOfEnergy = Boolean(activeVehSpeed && activeVehEnergyPct <= 0.005);

    const warnChargingLocked = () => {
      const nowW = Date.now();
      if (nowW - lastChargingLockToastAt > 2400) {
        lastChargingLockToastAt = nowW;
        AudioEngine.playError();
        const sess = activeVehSpeed ? chargingVehicleSessions.get(activeVehSpeed.id) : undefined;
        const remS = sess ? Math.max(1, Math.ceil((sess.startedAtMs + sess.durationMs - nowW) / 1000)) : 1;
        showToast(`⚡ Xe đang sạc từ máy bay năng lượng (còn ${remS}s) — không thể di chuyển! Bạn vẫn có thể bấm Xuống xe.`);
      }
    };

    const warnEmptyEnergy = () => {
      const nowW = Date.now();
      if (nowW - lastEnergyDrainToastAt > 2600) {
        lastEnergyDrainToastAt = nowW;
        AudioEngine.playError();
        const cost = activeVehSpeed ? getVehicleChargeSpec(activeVehSpeed, 0).fullCostStars : 10;
        showToast(`🔋 Xe đã hết năng lượng (0%)! Hãy bấm ⚡ Sạc (${cost}⭐) để tiếp tục di chuyển.`);
      }
    };

    const vehBonus = activeVehSpeed ? getVehicleStats(activeVehSpeed).speedBonus : 0;
    const speed = 3.6 + myPetBonus.speedBonus + vehBonus;
    const houseMetrics = getHouseLayoutMetrics();
    const isFlyingDrivingNow = Boolean(isDrivingNow && activeVehSpeed && isFlyingVehicle(activeVehSpeed));
    const isGroundDrivingNow = Boolean(isDrivingNow && !isFlyingDrivingNow && drivingViewMode !== 'free_3d');
    const curActiveTheme = isVisitingWorld() && visitingWorld ? visitingWorld.hostMapTheme : state.mapTheme;
    const activeWorldLocsForDriving = resolveNeighborhoodLocations(getActiveWorldLocationsState());
    const activeWorldDecorForDriving =
      isVisitingWorld() && visitingWorld ? visitingWorld.hostDecorativeBuildings : state.decorativeBuildings;

    const tryAdvanceDrivingStep = (nx: number, ny: number): { moved: boolean; hitSidewalk: boolean } => {
      const clampedX = Math.max(40, Math.min(STREET_WORLD.width - 40, nx));
      const clampedY = Math.max(265, Math.min(STREET_WORLD.height - 40, ny));
      const isVehicleBlocked = (tx: number, ty: number) =>
        isPointInBlockedWater(tx, ty, curActiveTheme) ||
        isPointOnSidewalk(tx, ty, curActiveTheme, activeWorldLocsForDriving, activeWorldDecorForDriving);

      if (!isVehicleBlocked(clampedX, clampedY)) {
        me.x = clampedX;
        me.y = clampedY;
        return { moved: true, hitSidewalk: false };
      }
      if (!isVehicleBlocked(clampedX, me.y)) {
        me.x = clampedX;
        return { moved: true, hitSidewalk: isPointOnSidewalk(clampedX, clampedY, curActiveTheme, activeWorldLocsForDriving, activeWorldDecorForDriving) };
      }
      if (!isVehicleBlocked(me.x, clampedY)) {
        me.y = clampedY;
        return { moved: true, hitSidewalk: isPointOnSidewalk(clampedX, clampedY, curActiveTheme, activeWorldLocsForDriving, activeWorldDecorForDriving) };
      }
      return { moved: false, hitSidewalk: isPointOnSidewalk(clampedX, clampedY, curActiveTheme, activeWorldLocsForDriving, activeWorldDecorForDriving) };
    };

    const warnSidewalkBlocked = () => {
      const nowW = Date.now();
      if (nowW - lastSidewalkToastAt > 2600) {
        lastSidewalkToastAt = nowW;
        AudioEngine.playError();
        showToast('🚧 Xe không được chạy trên vỉa hè! Hãy chạy dưới lòng đường.');
      }
    };

    let isMeMoving = false;
    let drivingSteerTelemetry = 0;

    if (isFlyingDrivingNow) {
      const keySteer = (isSteerLeftKeyDown() ? -1 : 0) + (isSteerRightKeyDown() ? 1 : 0);
      const joySteer = Math.abs(flightJoyVec.x) > 0.08 ? flightJoyVec.x : 0;
      const rawSteer = Math.max(-1, Math.min(1, keySteer || fpSteerHold || joySteer));
      fpSteerSmoothed += (rawSteer - fpSteerSmoothed) * Math.min(1, deltaSec * 9.5);

      const keyVert = (isFlightClimbKeyDown() ? 1 : 0) + (isFlightDescendKeyDown() ? -1 : 0);
      const joyVert = Math.abs(flightJoyVec.y) > 0.08 ? -flightJoyVec.y : 0;
      const rawVert = Math.max(-1, Math.min(1, keyVert || joyVert));
      const brakePressed = Boolean(fpBrakeHold || isBrakeKeyDown());
      const gasPressed = Boolean(fpGasHold || isGasKeyDown());

      if (isActiveVehCharging) {
        if (gasPressed || brakePressed || Math.abs(rawVert) > 0.12) warnChargingLocked();
        fpSpeedPx = 0;
        isMeMoving = false;
      } else if (isActiveVehOutOfEnergy) {
        if (gasPressed || brakePressed || rawVert > 0.12) warnEmptyEnergy();
        fpSpeedPx = 0;
        // Allow gentle landing descent even if battery hits 0% mid-flight so player isn't trapped in sky
        if (rawVert < -0.1 && flyingAltitude > 0) {
          flyingAltitude = Math.max(0, flyingAltitude + rawVert * 4.8 * deltaSec);
        }
        isMeMoving = false;
      } else {
        const climbRate = 4.8;
        if (rawVert !== 0) {
          const nextAlt = flyingAltitude + rawVert * climbRate * deltaSec;
          if (nextAlt >= MAX_FLY_ALTITUDE) {
            flyingAltitude = MAX_FLY_ALTITUDE;
            const nowCeil = Date.now();
            if (nowCeil - lastCeilingToastAt > 2800 && rawVert > 0.12) {
              lastCeilingToastAt = nowCeil;
              showToast(`🛫 Đã đạt giới hạn độ cao tối đa (${Math.round(MAX_FLY_ALTITUDE * 2)}m)!`);
            }
          } else {
            flyingAltitude = Math.max(0, nextAlt);
          }
        }

        const maxFlyPx = speed * 1.15;
        let targetSpeed = 0;
        if (gasPressed && !brakePressed) {
          targetSpeed = maxFlyPx;
        } else if (brakePressed) {
          targetSpeed = fpSpeedPx > 0.35 ? 0 : -0.48 * maxFlyPx;
        }
        const accelRate = brakePressed ? 7.5 : gasPressed ? 3.8 : 2.2;
        fpSpeedPx += (targetSpeed - fpSpeedPx) * Math.min(1, deltaSec * accelRate);
        if (Math.abs(fpSpeedPx) < 0.03 && targetSpeed === 0) fpSpeedPx = 0;

        fpHeadingYaw -= fpSteerSmoothed * 2.15 * deltaSec;

        const dt60 = Math.max(0.2, Math.min(2.5, deltaSec * 60));
        const fSin = Math.sin(fpHeadingYaw);
        const fCos = Math.cos(fpHeadingYaw);
        if (Math.abs(fSin) > Math.abs(fCos)) me.dir = fSin < 0 ? 'left' : 'right';
        else me.dir = fCos < 0 ? 'up' : 'down';

        if (Math.abs(fpSpeedPx) > 0.04) {
          const nextX = Math.max(40, Math.min(STREET_WORLD.width - 40, me.x + fSin * fpSpeedPx * dt60));
          const nextY = Math.max(265, Math.min(STREET_WORLD.height - 40, me.y + fCos * fpSpeedPx * dt60));
          me.x = nextX;
          me.y = nextY;
        }
        isMeMoving = Math.abs(fpSpeedPx) > 0.1 || Math.abs(rawVert) > 0.08;
      }

      const flySurf = getNeighborhoodSurfaceAt(me.x, me.y, curActiveTheme);
      const minBridgeFlyAlt = flySurf.onBridge ? Math.max(0, flySurf.baseSurfaceY - 0.175) : 0;
      const minWaterFlyAlt = isPointInBlockedWater(me.x, me.y, curActiveTheme) ? 0.85 : 0;
      const minFlyFloor = Math.max(minBridgeFlyAlt, minWaterFlyAlt);
      if (flyingAltitude < minFlyFloor) {
        flyingAltitude = minFlyFloor;
      }
      me.altitude = flyingAltitude;

      const maxFlyRef = speed * 1.15;
      const targetRoll = isActiveVehCharging ? 0 : -fpSteerSmoothed * 0.24;
      const targetPitch = isActiveVehCharging ? 0 : rawVert * 0.22 - (fpSpeedPx / Math.max(1, maxFlyRef)) * 0.08;
      fpRollRad += (targetRoll - fpRollRad) * Math.min(1, deltaSec * 8);
      fpPitchRad += (targetPitch - fpPitchRad) * Math.min(1, deltaSec * 8);

      playerWorldAngle = Math.PI / 2 - fpHeadingYaw;
      smoothPlayerWorldAngle = playerWorldAngle;
      lastWasMeMoving = isMeMoving;
      if (isMeMoving) lastUserActivityAt = nowPerf;
      drivingSteerTelemetry = isActiveVehCharging ? 0 : fpSteerSmoothed;
      syncFpCockpitLiveUI(me);
    } else if (isGroundDrivingNow) {
      flyingAltitude = 0;
      fpPitchRad = 0;
      fpRollRad = 0;
      me.altitude = 0;
      const rawSteer =
        (isSteerLeftKeyDown() ? -1 : 0) + (isSteerRightKeyDown() ? 1 : 0) || fpSteerHold;
      const clampedSteer = Math.max(-1, Math.min(1, rawSteer));
      fpSteerSmoothed += (clampedSteer - fpSteerSmoothed) * Math.min(1, deltaSec * 11);

      const brakePressed = Boolean(fpBrakeHold || isBrakeKeyDown());
      const gasPressed = Boolean(fpGasHold || isGasKeyDown());
      const hasThrottleIntent = Boolean(gasPressed || brakePressed || fpThrottlePct > 2);

      if (isActiveVehCharging) {
        if (gasPressed || brakePressed) warnChargingLocked();
        fpSpeedPx = 0;
        isMeMoving = false;
      } else if (isActiveVehOutOfEnergy) {
        if (gasPressed || brakePressed) warnEmptyEnergy();
        if (fpThrottlePct > 0) fpThrottlePct = 0;
        fpSpeedPx = 0;
        isMeMoving = false;
      } else {
        const maxDrivePx = speed;
        let targetSpeed = (fpThrottlePct / 100) * maxDrivePx;
        if (gasPressed && !brakePressed) {
          targetSpeed = Math.max(targetSpeed, 0.94 * maxDrivePx);
        }
        if (brakePressed) {
          targetSpeed = fpSpeedPx > 0.35 ? 0 : -0.45 * maxDrivePx;
        }
        const accelRate = brakePressed ? 10.5 : gasPressed || targetSpeed > fpSpeedPx ? 4.4 : 2.6;
        fpSpeedPx += (targetSpeed - fpSpeedPx) * Math.min(1, deltaSec * accelRate);
        if (Math.abs(fpSpeedPx) < 0.03 && targetSpeed === 0) fpSpeedPx = 0;

        const steerDirSign = fpSpeedPx < -0.15 ? -fpSteerSmoothed : fpSteerSmoothed;
        const turnSpeedFactor =
          Math.abs(fpSpeedPx) > 0.15 ? 0.45 + 0.55 * Math.min(1, Math.abs(fpSpeedPx) / Math.max(1, maxDrivePx)) : 0.25;
        fpHeadingYaw -= steerDirSign * 2.15 * turnSpeedFactor * deltaSec;

        const dt60 = Math.max(0.2, Math.min(2.5, deltaSec * 60));
        const fSin = Math.sin(fpHeadingYaw);
        const fCos = Math.cos(fpHeadingYaw);
        if (Math.abs(fSin) > Math.abs(fCos)) me.dir = fSin < 0 ? 'left' : 'right';
        else me.dir = fCos < 0 ? 'up' : 'down';

        if (Math.abs(fpSpeedPx) > 0.05) {
          const res = tryAdvanceDrivingStep(me.x + fSin * fpSpeedPx * dt60, me.y + fCos * fpSpeedPx * dt60);
          if (!res.moved) {
            fpSpeedPx *= 0.15;
            if (res.hitSidewalk) warnSidewalkBlocked();
          }
        }
        isMeMoving = Math.abs(fpSpeedPx) > 0.12 && (hasThrottleIntent || Math.abs(fpSpeedPx) > 0.25);
      }
      playerWorldAngle = Math.PI / 2 - fpHeadingYaw;
      smoothPlayerWorldAngle = playerWorldAngle;
      lastWasMeMoving = isMeMoving;
      if (isMeMoving) lastUserActivityAt = nowPerf;
      drivingSteerTelemetry = isActiveVehCharging ? 0 : fpSteerSmoothed;
      syncFpCockpitLiveUI(me);
    } else {
      flyingAltitude = 0;
      fpPitchRad = 0;
      fpRollRad = 0;
      me.altitude = 0;
      fpSteerSmoothed += (0 - fpSteerSmoothed) * Math.min(1, deltaSec * 10);
      const inputVec =
        isGameUnlocked && controller3d
          ? controller3d.computeInputVector({
              keys,
              joyActive,
              joyVector,
              me,
              speed,
              sceneName: me.scene,
              houseHeight: houseMetrics.houseHeight
            })
          : { dx: 0, dy: 0, moving: false, viaTap: false };
      let dx = inputVec.dx;
      let dy = inputVec.dy;
      let wantMove3d = isGameUnlocked && inputVec.moving && (dx !== 0 || dy !== 0);

      if (isDrivingNow && wantMove3d) {
        if (isActiveVehCharging) {
          warnChargingLocked();
          controller3d?.clearTapTarget();
          dx = 0;
          dy = 0;
          wantMove3d = false;
        } else if (isActiveVehOutOfEnergy) {
          warnEmptyEnergy();
          controller3d?.clearTapTarget();
          dx = 0;
          dy = 0;
          wantMove3d = false;
        }
      }

      isMeMoving = wantMove3d;
      lastWasMeMoving = isMeMoving;
      if (isMeMoving) {
        lastUserActivityAt = nowPerf;
        const len = Math.hypot(dx, dy) || 1;
        const ndx = len > 1 ? dx / len : dx;
        const ndy = len > 1 ? dy / len : dy;
        const moveDtScale = Math.min(2.2, Math.max(0.5, deltaSec * 60));
        const nextX = me.x + ndx * speed * moveDtScale;
        const nextY = me.y + ndy * speed * moveDtScale;
        if (Math.abs(ndx) > Math.abs(ndy)) me.dir = ndx < 0 ? 'left' : 'right';
        else me.dir = ndy < 0 ? 'up' : 'down';

        playerWorldAngle = Math.atan2(ndy, ndx);

        if (me.scene === 'neighborhood') {
          if (isDrivingNow) {
            const res = tryAdvanceDrivingStep(nextX, nextY);
            if (res.hitSidewalk && !res.moved) {
              controller3d?.clearTapTarget();
              warnSidewalkBlocked();
            } else if (res.hitSidewalk) {
              warnSidewalkBlocked();
            }
          } else {
            const clampedX = Math.max(40, Math.min(STREET_WORLD.width - 40, nextX));
            const clampedY = Math.max(265, Math.min(STREET_WORLD.height - 40, nextY));
            if (!isPointInBlockedWater(clampedX, clampedY, curActiveTheme)) {
              me.x = clampedX;
              me.y = clampedY;
            } else if (!isPointInBlockedWater(clampedX, me.y, curActiveTheme)) {
              me.x = clampedX;
            } else if (!isPointInBlockedWater(me.x, clampedY, curActiveTheme)) {
              me.y = clampedY;
            }
          }
        } else if (me.scene === 'private_room') {
          me.x = Math.max(12, Math.min(PRIVATE_ROOM_WORLD.width - 12, nextX));
          me.y = Math.max(16, Math.min(PRIVATE_ROOM_WORLD.height - 14, nextY));
          const curPR = getActivePrivateRoom();
          const exitAtRight = curPR?.doorSide === 'right';
          if (
            Math.abs(me.y - 310) <= 52 &&
            ((exitAtRight && me.x >= PRIVATE_ROOM_WORLD.width - 20) || (!exitAtRight && me.x <= 20))
          ) {
            exitPrivateRoomToHallway();
          }
        } else {
          const check = canMoveInsideHouse(me, nextX, nextY);
          if (check.allowed) {
            me.x = nextX;
            me.y = nextY;
            const enteredRoom = getRoomAtPosition(nextX, nextY);
            if (enteredRoom && enteredRoom.ownerIds && enteredRoom.ownerIds.length > 0) enterPrivateRoomScene(enteredRoom);
          } else if (check.blockedRoom) {
            controller3d?.clearTapTarget();
            if (Date.now() - lastDoorToastTime > 2200) {
              lastDoorToastTime = Date.now();
              AudioEngine.playError();
              showToast(
                check.blockedRoom.isDisabled
                  ? `🚫 ${check.blockedRoom.name} chưa có thành viên sử dụng!`
                  : `🔒 ${check.blockedRoom.name} đang khóa! Chủ phòng cần mở khóa cửa trước.`
              );
            }
          }
        }
      } else {
        playerWorldAngle = cardinalWorldAngle(me.dir);
      }

      if (lastAngleMemberId !== me.id) {
        lastAngleMemberId = me.id;
        playerWorldAngle = cardinalWorldAngle(me.dir);
        smoothPlayerWorldAngle = playerWorldAngle;
      } else {
        let angDiff = playerWorldAngle - smoothPlayerWorldAngle;
        while (angDiff > Math.PI) angDiff -= Math.PI * 2;
        while (angDiff < -Math.PI) angDiff += Math.PI * 2;
        drivingSteerTelemetry = isDrivingNow && isMeMoving ? Math.max(-1, Math.min(1, angDiff * 2.2)) : 0;
        smoothPlayerWorldAngle += angDiff * Math.min(1, deltaSec * 14);
      }
    }

    if (isDrivingNow && me.activeVehicleId && activeVehSpeed) {
      const activeDep = deployedVehicles.find((dv) => dv.vehicleId === me.activeVehicleId);
      if (activeDep) {
        activeDep.x = me.x;
        activeDep.y = me.y;
        activeDep.yaw = isGroundDrivingNow || isFlyingDrivingNow ? fpHeadingYaw : Math.PI / 2 - smoothPlayerWorldAngle;
        activeDep.altitude = isFlyingDrivingNow ? flyingAltitude : 0;
        activeDep.config = { ...activeVehSpeed };
      }

      // Consume energy ONLY when actively driving/moving via controls & not charging
      if (isMeMoving && !isActiveVehCharging && getVehicleEnergyPct(activeVehSpeed) > 0) {
        const curPct = getVehicleEnergyPct(activeVehSpeed);
        const nextPct = Math.max(0, curPct - deltaSec * VEHICLE_ENERGY_DRAIN_PER_SEC);
        setVehicleEnergyPersistent(me, activeVehSpeed.id, nextPct, false);
        const nowSaveTs = Date.now();
        if (nextPct <= 0) {
          fpSpeedPx = 0;
          fpThrottlePct = 0;
          setVehicleEnergyPersistent(me, activeVehSpeed.id, 0, true);
          AudioEngine.playError();
          showToast(`🔋 "${activeVehSpeed.name}" đã cạn 0% năng lượng! Hãy bấm ⚡ Sạc để tiếp tục đi.`);
          lastHudSignature = '';
          updateHUD();
          saveGame(true);
          notifySubscribers();
          lastVehicleEnergySaveAt = nowSaveTs;
        } else if (nowSaveTs - lastVehicleEnergySaveAt >= 3000) {
          lastVehicleEnergySaveAt = nowSaveTs;
          me.memberUpdatedAt = Math.max(nowSaveTs, (me.memberUpdatedAt || 0) + 1);
          dirtyMemberIds.add(me.id);
          persistDurableMemberArchive();
          if (!isActiveDemoNeighborhood()) {
            const { englishQuestions: _omitVe, ...vePayload } = state;
            try {
              localStorage.setItem(getFamilyStorageKey(), JSON.stringify(vePayload));
            } catch {
              // ignore quota error
            }
          }
          updateHUD();
        }
      }
    }

    // Check Navigation Arrival on Neighborhood Map
    const navTarget = getResolvedNavTarget();
    if (navTarget && me.scene === 'neighborhood') {
      const distToNav = Math.hypot(me.x - navTarget.x, me.y - navTarget.y);
      if (distToNav <= 95) {
        activeNavTargetId = null;
        AudioEngine.playSuccess();
        showToast(`📍 Bạn đã đến ${navTarget.icon} ${navTarget.name}!`);
        updateHUD();
      }
    }

    const visiting = isVisitingWorld();

    // Update Roaming Foreign NPCs ONLY on home neighborhood (visitors do not interact with host NPCs)
    if (isGameUnlocked && !visiting) {
      foreignNpcStates.forEach((npc) => {
        const distPlayer = me.scene === 'neighborhood' ? Math.hypot(me.x - npc.x, me.y - npc.y) : Infinity;
        if (distPlayer < 95) {
          npc.isPaused = true;
          npc.isMoving = false;
          npc.facingYaw = Math.atan2(me.x - npc.x, me.y - npc.y);
        } else {
          npc.isPaused = false;
          npc.isMoving = true;
          const pts = foreignNpcPatrols[npc.id] || [];
          if (pts.length > 0) {
            const wp = pts[npc.waypointIdx % pts.length];
            const vx = wp.x - npc.x;
            const vy = wp.y - npc.y;
            const d = Math.hypot(vx, vy);
            if (d < 8) {
              npc.waypointIdx = (npc.waypointIdx + 1) % pts.length;
            } else {
              const step = 62 * deltaSec;
              const move = Math.min(d, step);
              npc.x += (vx / d) * move;
              npc.y += (vy / d) * move;
              npc.facingYaw = Math.atan2(vx, vy);
              npc.dir = Math.abs(vx) > Math.abs(vy) ? (vx < 0 ? 'left' : 'right') : (vy < 0 ? 'up' : 'down');
            }
          }
        }
      });
    }

    if (isGameUnlocked) {
      updateContextualChatBar(me);
    }

    const nowZoneMs = Date.now();
    if (isGameUnlocked && nowZoneMs - lastZoneExitCheckAt >= 200) {
      lastZoneExitCheckAt = nowZoneMs;
      arcadeEngine.checkZoneAutoExit();
      soccerGame.checkZoneAutoExit();
    }

    const interactables = getWorldInteractables();
    let nearest: { x: number; y: number; radius: number; label: string; action: () => void } | null = null;
    let minDist = Infinity;
    const hideGroundInteractables = isFlyingDrivingNow && flyingAltitude > GROUND_EXIT_MAX_ALTITUDE;
    interactables.forEach((item) => {
      if (hideGroundInteractables) {
        const allowPortal = item.label.includes('Cánh Cửa Thần Kỳ') && flyingAltitude <= 2.2;
        if (!allowPortal) return;
      }
      const d = Math.hypot(me.x - item.x, me.y - item.y);
      if (d < item.radius && d < minDist) { minDist = d; nearest = item; }
    });

    const promptEl = document.getElementById('interact-prompt');
    const interactBtn = document.getElementById('interact-btn');
    if (isGameUnlocked && nearest && promptEl && interactBtn) {
      currentInteractTarget = nearest;
      promptEl.style.display = 'block';
      interactBtn.innerText = (nearest as { label: string }).label;
    } else if (promptEl) {
      currentInteractTarget = null;
      promptEl.style.display = 'none';
    }

    const nowMs = Date.now();
    const visibleMembers = visiting
      ? state.members.filter((m) => m.id === me.id)
      : state.members.filter((m) => {
          if (m.scene !== me.scene) return false;
          if (me.scene === 'private_room') {
            const myRoomId = me.privateRoomId || activePrivateRoomId;
            return (m.privateRoomId || null) === myRoomId;
          }
          return true;
        });
    const memberMovingMap = new Map<string, boolean>();
    visibleMembers.forEach((m) => {
      if (m.id === me.id) {
        memberMovingMap.set(m.id, isMeMoving);
      } else {
        const prev = memberMoveState.get(m.id);
        if (!prev) {
          memberMoveState.set(m.id, { x: m.x, y: m.y, scene: m.scene, movingUntil: 0 });
          memberMovingMap.set(m.id, false);
        } else {
          const moved = prev.scene === m.scene && Math.hypot(m.x - prev.x, m.y - prev.y) > 0.5;
          if (moved) prev.movingUntil = nowMs + 1350;
          prev.x = m.x;
          prev.y = m.y;
          prev.scene = m.scene;
          memberMovingMap.set(m.id, nowMs < prev.movingUntil);
        }
      }
    });

    // Update Helper Robots for every child (only rendered on home neighborhood/house)
    const helperRobots: HelperRobotRenderItem[] = [];
    if (!visiting) {
      state.members
        .filter((m) => !isParent(m))
        .forEach((kid) => {
          ensureMemberProps(kid);
          const cfg = kid.helperRobot!;
          const activeRem = (cfg.reminders || []).find((r) => nowMs >= r.startAt && nowMs <= r.endAt) || null;
          const myRoom = getMemberPrivateRoom(kid);
          const targetScene = activeRem ? kid.scene : 'private_room';
          const targetPrivateRoomId = activeRem ? (kid.privateRoomId || null) : (myRoom?.id || null);

          const dirAng = cardinalWorldAngle(kid.dir || 'down');
          const dirHx = Math.cos(dirAng);
          const dirHy = Math.sin(dirAng);

          let rt = helperRobotRuntimeMap.get(kid.id);
          const sceneChanged = !rt || rt.scene !== targetScene || rt.privateRoomId !== targetPrivateRoomId;

          if (sceneChanged || !rt) {
            const initHx = dirHx;
            const initHy = dirHy;
            const initX = activeRem ? kid.x - initHx * 48 - initHy * 12 : 185;
            const initY = activeRem ? kid.y - initHy * 48 + initHx * 12 : 112;
            rt = {
              x: initX,
              y: initY,
              scene: targetScene,
              privateRoomId: targetPrivateRoomId,
              headingX: initHx,
              headingY: initHy,
              lastKidX: kid.x,
              lastKidY: kid.y,
              yaw: activeRem ? Math.atan2(kid.x - initX, kid.y - initY) : 0.35,
              trail: [{ x: kid.x, y: kid.y }]
            };
            helperRobotRuntimeMap.set(kid.id, rt);
          }

          // Track subject heading & breadcrumbs inside current scene
          const kidStepDx = kid.x - rt.lastKidX;
          const kidStepDy = kid.y - rt.lastKidY;
          const kidStepDist = Math.hypot(kidStepDx, kidStepDy);
          if (kidStepDist > 0.6 && kidStepDist < 240) {
            const nx = kidStepDx / kidStepDist;
            const ny = kidStepDy / kidStepDist;
            const hBlend = Math.min(1, deltaSec * 12);
            const mx = rt.headingX + (nx - rt.headingX) * hBlend;
            const my = rt.headingY + (ny - rt.headingY) * hBlend;
            const mLen = Math.hypot(mx, my) || 1;
            rt.headingX = mx / mLen;
            rt.headingY = my / mLen;

            const lastPt = rt.trail[rt.trail.length - 1];
            if (!lastPt || Math.hypot(kid.x - lastPt.x, kid.y - lastPt.y) >= 10) {
              rt.trail.push({ x: kid.x, y: kid.y });
              if (rt.trail.length > 28) rt.trail.shift();
            }
          } else if (kidStepDist > 240) {
            rt.trail = [{ x: kid.x, y: kid.y }];
            rt.headingX = dirHx;
            rt.headingY = dirHy;
          }
          rt.lastKidX = kid.x;
          rt.lastKidY = kid.y;

          // Compute follow point behind the subject along breadcrumb path
          let targetX = 185;
          let targetY = 112;
          if (activeRem) {
            const followDist = 48;
            let bx = kid.x - rt.headingX * followDist;
            let by = kid.y - rt.headingY * followDist;

            if (rt.trail.length >= 2) {
              let accDist = 0;
              let curX = kid.x;
              let curY = kid.y;
              let foundOnTrail = false;
              for (let i = rt.trail.length - 1; i >= 0; i--) {
                const pt = rt.trail[i];
                const segLen = Math.hypot(curX - pt.x, curY - pt.y);
                if (accDist + segLen >= followDist && segLen > 0.01) {
                  const remain = followDist - accDist;
                  const t = remain / segLen;
                  bx = curX + (pt.x - curX) * t;
                  by = curY + (pt.y - curY) * t;
                  foundOnTrail = true;
                  break;
                }
                accDist += segLen;
                curX = pt.x;
                curY = pt.y;
              }
              if (!foundOnTrail && accDist > 4) {
                const tail = rt.trail[0];
                const vx = tail.x - kid.x;
                const vy = tail.y - kid.y;
                const vLen = Math.hypot(vx, vy) || 1;
                bx = kid.x + (vx / vLen) * followDist;
                by = kid.y + (vy / vLen) * followDist;
              }
            }

            targetX = bx - rt.headingY * 14;
            targetY = by + rt.headingX * 14;

            if (targetScene === 'neighborhood') {
              targetX = Math.max(40, Math.min(STREET_WORLD.width - 40, targetX));
              targetY = Math.max(260, Math.min(STREET_WORLD.height - 40, targetY));
            } else if (targetScene === 'private_room') {
              targetX = Math.max(20, Math.min(PRIVATE_ROOM_WORLD.width - 20, targetX));
              targetY = Math.max(24, Math.min(PRIVATE_ROOM_WORLD.height - 20, targetY));
            } else {
              targetX = Math.max(36, Math.min(HOUSE_WORLD.width - 36, targetX));
              targetY = Math.max(40, Math.min(houseMetrics.houseHeight - 24, targetY));
            }
          }

          const prevRx = rt.x;
          const prevRy = rt.y;
          const distToTarget = Math.hypot(targetX - rt.x, targetY - rt.y);
          if (distToTarget > 380) {
            rt.x = targetX;
            rt.y = targetY;
          } else if (distToTarget > 0.5) {
            const maxStep = Math.max(195, distToTarget * 5.2) * Math.max(0.008, deltaSec);
            const step = Math.min(distToTarget, maxStep);
            rt.x += ((targetX - rt.x) / distToTarget) * step;
            rt.y += ((targetY - rt.y) / distToTarget) * step;
          }

          if (activeRem) {
            const sepDx = rt.x - kid.x;
            const sepDy = rt.y - kid.y;
            const sepDist = Math.hypot(sepDx, sepDy);
            if (sepDist < 34) {
              const pushX = sepDist > 0.5 ? sepDx / sepDist : -rt.headingX;
              const pushY = sepDist > 0.5 ? sepDy / sepDist : -rt.headingY;
              rt.x = kid.x + pushX * 34;
              rt.y = kid.y + pushY * 34;
            }
          }

          const moveDx = rt.x - prevRx;
          const moveDy = rt.y - prevRy;
          const movedDist = Math.hypot(moveDx, moveDy);
          const isRobotMoving = movedDist > 0.35 && movedDist < 120;

          let desiredYaw = 0.35;
          if (isRobotMoving) {
            desiredYaw = Math.atan2(moveDx, moveDy);
          } else if (activeRem) {
            desiredYaw = Math.atan2(kid.x - rt.x, kid.y - rt.y);
          }
          let yawDelta = desiredYaw - rt.yaw;
          while (yawDelta > Math.PI) yawDelta -= Math.PI * 2;
          while (yawDelta < -Math.PI) yawDelta += Math.PI * 2;
          rt.yaw += yawDelta * Math.min(1, deltaSec * 9);

          helperRobots.push({
            childId: kid.id,
            childName: kid.name,
            skin: cfg.skin,
            x: rt.x,
            y: rt.y,
            scene: targetScene as HelperRobotRenderItem['scene'],
            privateRoomId: targetPrivateRoomId,
            isFollowing: Boolean(activeRem),
            isMoving: isRobotMoving,
            reminderText: activeRem ? activeRem.text : '',
            facingYaw: rt.yaw
          });
        });
    }

    const activeWorldState = getActiveWorldStateView();
    ensureSyncedThemeEntities(activeWorldState.mapTheme);
    const resolvedLocs = resolveNeighborhoodLocations(getActiveWorldLocationsState());
    const remoteActors = me.scene === 'neighborhood' ? computeRemoteNeighborhoodActors() : [];

    // Track collisions against other people and other vehicles while riding
    if (isDrivingNow && activeVehSpeed) {
      drivingHitCurOverlapTmp.clear();
      const myHitR = isFlyingDrivingNow ? 30 : isScooterVehicle(activeVehSpeed) ? 24 : 33;
      const myAltNow = isFlyingDrivingNow ? flyingAltitude : 0;
      const inGrace = nowPerf - drivingBoardedAtPerf < 700;

      const checkHitTarget = (targetId: string, tx: number, ty: number, targetR: number, isPerson: boolean, label: string, targetAlt = 0) => {
        if (Math.abs(myAltNow - targetAlt) > 2.2) return;
        const dist = Math.hypot(me.x - tx, me.y - ty);
        if (dist <= myHitR + targetR) {
          drivingHitCurOverlapTmp.add(targetId);
          if (!inGrace && !drivingHitPrevOverlap.has(targetId)) {
            const lastT = drivingHitLastAt.get(targetId) || 0;
            if (nowPerf - lastT >= 1500) {
              drivingHitLastAt.set(targetId, nowPerf);
              drivingHitCount += 1;
              if (isPerson) drivingPeopleHitCount += 1;
              else drivingVehicleHitCount += 1;
              AudioEngine.playTone(135, 'triangle', 0.14, 0.14);
              lastHudSignature = '';
              if (drivingHitCount === 6) {
                showToast(`⚠️ Bạn đã đụng ${drivingHitCount} lần (${label})! Lái cẩn thận nhé!`);
              }
            }
          }
        }
      };

      if (!visiting) {
        state.members.forEach((other) => {
          if (other.id === me.id || other.scene !== 'neighborhood') return;
          const otherIsCar = Boolean(other.isDrivingVehicle && getActiveMemberVehicle(other));
          checkHitTarget(`member_${other.id}`, other.x, other.y, otherIsCar ? 32 : 16, !otherIsCar, other.name, other.altitude || 0);
        });
        foreignNpcStates.forEach((npc) => {
          checkHitTarget(`npc_${npc.id}`, npc.x, npc.y, 16, true, npc.name, 0);
        });
      }
      remoteActors.forEach((ra) => {
        const raIsCar = Boolean(ra.isDrivingVehicle);
        checkHitTarget(`remote_${ra.sessionId}`, ra.x, ra.y, raIsCar ? 32 : 16, !raIsCar, ra.displayName, ra.altitude || 0);
      });
      streetCars.forEach((sc, idx) => {
        const scR = sc.kind === 'bus' || sc.kind === 'truck' ? 40 : sc.kind === 'car' ? 32 : 22;
        checkHitTarget(`street_${idx}`, sc.x, sc.y, scR, false, 'xe trên phố', 0);
      });
      deployedVehicles.forEach((dv) => {
        if (!dv || dv.vehicleId === me.activeVehicleId) return;
        const dvR = isScooterVehicle(dv.config) ? 22 : 32;
        checkHitTarget(`parked_${dv.vehicleId}`, dv.x, dv.y, dvR, false, dv.config?.name || 'xe đang đỗ', dv.altitude || 0);
      });

      drivingHitPrevOverlap.clear();
      drivingHitCurOverlapTmp.forEach((id) => drivingHitPrevOverlap.add(id));
    }

    // Build multi-page Global Leader Board across all neighborhoods (strictly excluding DEMO)
    const mapMemberToLeaderRow = (m: any) => ({
      name: String(m?.name || 'Thành viên'),
      points: Number(m?.points) || 0,
      unitLabel: typeof m?.unitLabel === 'string' ? m.unitLabel : extractMemberLeaderboardStats(m).unitLabel,
      speakingLevel: typeof m?.speakingLevel === 'number' ? m.speakingLevel : Number(m?.speakingLevel) || 1,
      achievementCount:
        typeof m?.achievementCount === 'number'
          ? m.achievementCount
          : Array.isArray(m?.unlockedAchievements)
            ? m.unlockedAchievements.length
            : 0,
      achievementTotal:
        typeof m?.achievementTotal === 'number' ? m.achievementTotal : ACHIEVEMENT_CATALOG.length
    });

    const pagesBySlug = new Map<string, { slug: string; familyName: string; kids: ReturnType<typeof mapMemberToLeaderRow>[] }>();
    globalLeaderboardDirectoryCache.forEach((fam) => {
      if (isDemoNeighborhood(fam.slug, fam.familyName)) return;
      const famKids = (fam.members || [])
        .filter((m) => m.role !== 'Bố' && m.role !== 'Mẹ')
        .map(mapMemberToLeaderRow)
        .sort((a, b) => b.points - a.points);
      pagesBySlug.set(fam.slug, {
        slug: fam.slug,
        familyName: fam.familyName || fam.slug.toUpperCase(),
        kids: famKids
      });
    });

    const homeSlugForLb = getActiveFamilySlug();
    if (!isDemoNeighborhood(homeSlugForLb, state.familyName)) {
      const homeKids = (state.members || [])
        .filter((m) => !isParent(m))
        .slice()
        .sort((a, b) => b.points - a.points)
        .map(mapMemberToLeaderRow);
      pagesBySlug.set(homeSlugForLb, {
        slug: homeSlugForLb,
        familyName: (state.familyName || 'B2KS').trim() || 'B2KS',
        kids: homeKids
      });
    }

    const leaderboardPages = Array.from(pagesBySlug.values()).sort((a, b) => {
      if (a.slug === 'b2ks') return -1;
      if (b.slug === 'b2ks') return 1;
      return a.familyName.localeCompare(b.familyName);
    });

    const kidsLeaderboard = (activeWorldState.members || [])
      .filter((m) => !isParent(m))
      .slice()
      .sort((a, b) => b.points - a.points)
      .map(mapMemberToLeaderRow);

    const chargingRenderList: Array<{
      vehicleId: string;
      x: number;
      y: number;
      yaw: number;
      altitude: number;
      config: GarageVehicleConfig;
      progressPct: number;
      remainingSec: number;
    }> = [];
    if (me.scene === 'neighborhood' && chargingVehicleSessions.size > 0) {
      chargingVehicleSessions.forEach((sess, vid) => {
        const dep = deployedVehicles.find((dv) => dv.vehicleId === vid);
        const isMeDrivingThis = Boolean(isDrivingNow && me.activeVehicleId === vid);
        const vx = isMeDrivingThis ? me.x : dep?.x;
        const vy = isMeDrivingThis ? me.y : dep?.y;
        if (!Number.isFinite(vx) || !Number.isFinite(vy)) return;
        const vyaw = isMeDrivingThis
          ? isGroundDrivingNow || isFlyingDrivingNow
            ? fpHeadingYaw
            : Math.PI / 2 - smoothPlayerWorldAngle
          : dep?.yaw ?? 0;
        const valt = isMeDrivingThis ? (isFlyingDrivingNow ? flyingAltitude : 0) : dep?.altitude ?? 0;
        const cfg = isMeDrivingThis && activeVehSpeed ? activeVehSpeed : dep?.config;
        if (!cfg) return;
        const progressPct = Math.max(0, Math.min(100, ((nowMs - sess.startedAtMs) / Math.max(1, sess.durationMs)) * 100));
        const remainingSec = Math.max(0, (sess.startedAtMs + sess.durationMs - nowMs) / 1000);
        chargingRenderList.push({
          vehicleId: vid,
          x: vx as number,
          y: vy as number,
          yaw: vyaw,
          altitude: valt,
          config: cfg,
          progressPct,
          remainingSec
        });
      });
    }

    controller3d?.render({
      deltaSec,
      nowMs,
      state: activeWorldState,
      me,
      lighting,
      weather: currentWeather,
      locations: resolvedLocs,
      streetCars,
      arcadeRoom: arcadeEngine.getRoomState(),
      arcadeCatalog: ARCADE_GAME_CATALOG,
      soccerRoom: soccerGame.getRoomState(),
      houseRooms: getHouseRooms(),
      wardrobeOpenedRoomId,
      roomDecorSlots: ROOM_DECOR_SLOTS,
      findAnyCatalogItem,
      memberMovingMap,
      foreignNpcs: visiting ? [] : foreignNpcStates,
      helperRobots,
      kidsLeaderboard,
      leaderboardPages,
      visitingSlug: visiting && visitingWorld ? visitingWorld.visitSlug : null,
      remoteActors,
      deployedVehicles: me.scene === 'neighborhood' ? deployedVehicles : [],
      chargingVehicles: chargingRenderList,
      drivingViewMode: isDrivingNow ? drivingViewMode : 'third_person',
      drivingTelemetry: {
        headingYaw: isDrivingNow ? (isGroundDrivingNow || isFlyingDrivingNow ? fpHeadingYaw : Math.PI / 2 - smoothPlayerWorldAngle) : undefined,
        steer: drivingSteerTelemetry,
        speed: isDrivingNow ? (isGroundDrivingNow || isFlyingDrivingNow ? fpSpeedPx : isMeMoving ? speed : 0) : 0,
        altitude: isFlyingDrivingNow ? flyingAltitude : 0,
        pitch: isFlyingDrivingNow ? fpPitchRad : 0,
        roll: isFlyingDrivingNow ? fpRollRad : 0
      },
      getPetForMember: getActivePet,
      getPetSpecies,
      getPetResolvedColors
    });

    // Render Neighborhood Minimap & Collapse Pill & Active Navigation Banner
    const mmContainer = document.getElementById('minimap-container');
    const mmCollapsedPill = document.getElementById('minimap-collapsed-pill');
    const mmCollapsedNav = document.getElementById('minimap-collapsed-nav');
    const mmCanvas = document.getElementById('minimap-canvas') as HTMLCanvasElement | null;
    const mmBanner = document.getElementById('minimap-nav-banner');
    const mmLabel = document.getElementById('minimap-nav-label');
    const mmZoneLabel = document.getElementById('minimap-zone-label');
    const canShowNeighborhoodMap = isGameUnlocked && me.scene === 'neighborhood' && !document.body.classList.contains('parent-mini-minimized');
    const activeTarget = getResolvedNavTarget();
    if (mmCollapsedPill) {
      mmCollapsedPill.style.display = canShowNeighborhoodMap && minimapCollapsed ? 'inline-flex' : 'none';
      if (mmCollapsedNav) {
        if (activeTarget) {
          const tEnt = getLocationEntrancePos(activeTarget);
          const distM = Math.round(Math.hypot(me.x - tEnt.x, me.y - tEnt.y) / 10);
          mmCollapsedNav.style.display = 'inline';
          mmCollapsedNav.textContent = `${activeTarget.icon}${distM}m`;
        } else {
          mmCollapsedNav.style.display = 'none';
        }
      }
    }
    if (mmContainer) {
      const showMinimap = canShowNeighborhoodMap && !minimapCollapsed;
      mmContainer.style.display = showMinimap ? 'flex' : 'none';
      const curMinimapSig = `${me.scene}|${Math.round(me.x / 4)}|${Math.round(me.y / 4)}|${minimapZoomIdx}|${minimapOrientMode}|${minimapCollapsed}|${activeTarget?.id || ''}|${visiting && visitingWorld ? visitingWorld.visitSlug : ''}`;
      if (showMinimap && mmCanvas && (nowPerf - lastMinimapDrawAt >= 110 || curMinimapSig !== lastMinimapStateSig)) {
        lastMinimapDrawAt = nowPerf;
        lastMinimapStateSig = curMinimapSig;
        const mmCtx = mmCanvas.getContext('2d');
        if (mmCtx) {
          drawNeighborhoodMinimap(
            mmCtx,
            mmCanvas.width,
            mmCanvas.height,
            activeWorldState,
            me,
            activeTarget,
            resolvedLocs,
            {
              camYaw: controller3d?.getCamYaw() ?? Math.PI / 4,
              playerWorldAngle: smoothPlayerWorldAngle,
              orientMode: minimapOrientMode,
              zoomScale: MINIMAP_ZOOM_STEPS[minimapZoomIdx] ?? 1.0,
              streetCars,
              foreignNpcs: visiting ? [] : foreignNpcStates,
              visitingSlug: visiting && visitingWorld ? visitingWorld.visitSlug : null,
              remoteActors,
              outPinHits: minimapPinHits,
              deployedVehicles:
                me.scene === 'neighborhood'
                  ? deployedVehicles.filter((dv) => !(me.isDrivingVehicle && me.activeVehicleId === dv.vehicleId))
                  : []
            }
          );
        }
        if (mmZoneLabel) {
          let nearestLoc: NavDestination | null = null;
          let nearestDist = 170;
          for (const loc of resolvedLocs) {
            const lEnt = getLocationEntrancePos(loc);
            const d = Math.hypot(me.x - lEnt.x, me.y - lEnt.y);
            if (d < nearestDist) {
              nearestDist = d;
              nearestLoc = loc;
            }
          }
          if (nearestLoc) {
            mmZoneLabel.textContent = `${nearestLoc.icon} ${nearestLoc.name}`;
          } else {
            const zoneCfg = getTerrainLayoutConfig(activeWorldState.mapTheme);
            const onBridge = zoneCfg.bridges.find((br) => me.x >= br.x1 && me.x <= br.x2 && me.y >= br.y1 && me.y <= br.y2);
            const inRoundabout =
              zoneCfg.roundabout &&
              Math.hypot(me.x - zoneCfg.roundabout.cx, me.y - zoneCfg.roundabout.cy) <= zoneCfg.roundabout.outerSwR;
            const onHRoad = zoneCfg.hRoads.find(
              (r) => me.x >= (r.xStart ?? 0) && me.x <= (r.xEnd ?? STREET_WORLD.width) && me.y >= r.swTop && me.y <= r.swBot
            );
            const onVRoad = zoneCfg.vRoads.find(
              (vr) => me.y >= (vr.yStart ?? 225) && me.y <= (vr.yEnd ?? STREET_WORLD.height) && me.x >= vr.swLeft && me.x <= vr.swRight
            );
            if (onBridge) {
              mmZoneLabel.textContent = onBridge.style === 'wood' ? '🌉 Cầu Gỗ Bến Hồ' : '🌉 Cầu Đá Bờ Sông';
            } else if (inRoundabout) {
              mmZoneLabel.textContent = '🎡 Vòng Xuyến Hoa';
            } else if (onHRoad) {
              mmZoneLabel.textContent = `🛣️ ${onHRoad.label}`;
            } else if (onVRoad) {
              mmZoneLabel.textContent = `🛣️ ${onVRoad.label}`;
            } else {
              mmZoneLabel.textContent = '🌳 Công viên Khu phố';
            }
          }
        }
        if (mmBanner && mmLabel) {
          if (activeTarget) {
            const tEnt = getLocationEntrancePos(activeTarget);
            const distM = Math.round(Math.hypot(me.x - tEnt.x, me.y - tEnt.y) / 10);
            mmBanner.style.display = 'flex';
            mmLabel.textContent = `${activeTarget.icon} ${activeTarget.name} · ${distM}m`;
          } else {
            mmBanner.style.display = 'none';
          }
        }
      }
    }

    if (nowPerf - lastHudLoopUpdateAt >= 120 || lastHudSignature === '') {
      lastHudLoopUpdateAt = nowPerf;
      updateHUD();
    }
    requestAnimationFrame(gameLoop);
  }

  loadGame();
  fetchLiveWeatherInfo(false)
    .then((wInfo) => {
      currentWeather = wInfo;
      updateHUD();
    })
    .catch(() => {});
  updateHUD();
  renderChatLog();
  requestAnimationFrame(gameLoop);
}
