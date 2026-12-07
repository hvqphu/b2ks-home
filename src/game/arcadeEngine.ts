import { ArcadePlayerMeta, B2KSState, Member, RemoteNeighborhoodActor } from '../types/b2ks';
import { getFamilyFirebaseRoot, normalizeFamilySlug, resolveNeighborhoodLocations } from './constants';
import {
  ChessColor,
  ChessDifficulty,
  ChessEndResult,
  ChessGameState,
  ChessMove,
  ChessPromoType,
  applyChessMove,
  createInitialChessState,
  evaluateChessResult,
  getChessPieceSvg,
  getLegalMovesFrom,
  getMaterialScore,
  getPieceColor,
  getPieceType,
  getPositionKey,
  isInCheck,
  pickBestChessMove
} from './chessEngine';

export const ARCADE_CENTER = { x: 950, y: 790, radius: 135 };

export const ARCADE_PLAYER_THEMES = [
  { color: '#E74C3C', keyLabel: 'Space / Phím Q', keyCode: 'q' },
  { color: '#2980B9', keyLabel: 'Space / Phím P', keyCode: 'p' },
  { color: '#27AE60', keyLabel: 'Space / Phím Z', keyCode: 'z' },
  { color: '#F39C12', keyLabel: 'Space / Phím M', keyCode: 'm' }
];

export const ARCADE_GAME_CATALOG: Record<
  string,
  {
    id: string;
    title: string;
    shortTitle: string;
    minPlayers: number;
    maxPlayers: number;
    bg: string;
    desc: string;
  }
> = {
  chess: {
    id: 'chess',
    title: '♟️ Cờ Vua (vs Máy & 2P Online)',
    shortTitle: 'Cờ Vua',
    minPlayers: 2,
    maxPlayers: 2,
    bg: '#FDF2E9',
    desc: 'Cờ Vua chuẩn quốc tế! Đấu luyện miễn phí với Máy (Dễ / Trung bình / Khó) hoặc mở bàn 2 Người Online (1⭐).'
  },
  tictactoe: {
    id: 'tictactoe',
    title: '❌⭕ Cờ Caro / Tic-Tac-Toe',
    shortTitle: 'Cờ Caro XO',
    minPlayers: 2,
    maxPlayers: 2,
    bg: '#FDEDEC',
    desc: 'Đấu trí 1v1 (đúng 2 người). Mỗi người chơi trên thiết bị riêng theo lượt để xếp 3 ô thẳng hàng!'
  },
  quiz: {
    id: 'quiz',
    title: '⚡ Đố Vui Giành Chuông Online',
    shortTitle: 'Đố Vui Giành Chuông',
    minPlayers: 2,
    maxPlayers: 4,
    bg: '#E8F8F5',
    desc: 'Dành cho 2–4 người. Bấm nút chuông trên máy mình thật nhanh để giành quyền trả lời!'
  },
  shooter: {
    id: 'shooter',
    title: '🚀 Đấu Súng Không Gian Online',
    shortTitle: 'Đấu Trường Vũ Trụ',
    minPlayers: 2,
    maxPlayers: 4,
    bg: '#F5EEF8',
    desc: 'Dành cho 2–4 người. Mỗi người điều khiển tàu của mình trên máy riêng (1 nút xoay & bắn)!'
  }
};

export interface ArcadeHostDeps {
  getState: () => B2KSState;
  getCurrentUser: () => Member;
  isParent: (m: Member) => boolean;
  getFirebaseUrl: () => string;
  getRoleEmoji: (role: string) => string;
  playClick: () => void;
  playCoin: () => void;
  playSuccess: () => void;
  playError: () => void;
  playTone: (freq: number, type?: OscillatorType, duration?: number, vol?: number) => void;
  showToast: (msg: string) => void;
  updateHUD: () => void;
  saveGame: (pushCloud?: boolean) => void;
  triggerSpeechBubble: (m: Member, text: string, isEng: boolean) => void;
  closeModal: (id: string) => void;
  openModal?: (id: string) => void;
  maxParentPoints: number;
  getMaxParentPoints?: () => number;
  getSessionPlayerId?: () => string;
  getSessionPlayerName?: () => string;
  getActiveWorldSlug?: () => string;
  getActiveWorldFirebaseRoot?: () => string;
  getActiveWorldLocationsState?: () => Pick<B2KSState, 'house' | 'buildingLayouts' | 'familyName'>;
  getZoneActors?: () => RemoteNeighborhoodActor[];
  isVisitingWorld?: () => boolean;
}

export interface ArcadeRoomState {
  status: 'idle' | 'lobby' | 'playing' | 'finished';
  rev?: number;
  matchId?: string;
  gameType: string;
  hostId: string | null;
  playerIds: string[];
  playerMeta?: Record<string, ArcadePlayerMeta>;
  readyMap: Record<string, boolean>;
  pot: number;
  matchData: any;
  winnerId: string | null;
  isDraw: boolean;
  updatedAt: number;
}

export function createArcadeEngine(deps: ArcadeHostDeps) {
  let arcadeRoomState: ArcadeRoomState = {
    status: 'idle',
    rev: 0,
    matchId: '',
    gameType: 'tictactoe',
    hostId: null,
    playerIds: [],
    playerMeta: {},
    readyMap: {},
    pot: 0,
    matchData: null,
    winnerId: null,
    isDraw: false,
    updatedAt: 0
  };
  let arcadeAnimFrameId: number | null = null;
  let arcadeLastSyncedShootAt = 0;
  let fastPollTimer: number | null = null;
  let localWriteSeq = 0;
  let pullInFlight = false;
  let pullStartedAt = 0;
  const debitedMatchIds = new Set<string>();
  const settledMatchIds = new Set<string>();

  // Chess state (Solo vs AI + Online local UI state)
  let soloAiTimer: number | null = null;
  let onlineChessSelectedSq = -1;
  let onlineChessFlipped = false;
  let onlineChessFlippedMatchId = '';
  let onlineChessLastSyncKey = '';
  let onlineChessPendingPromo: { from: number; to: number } | null = null;

  let soloChess: {
    phase: 'off' | 'setup' | 'playing' | 'finished';
    difficulty: ChessDifficulty;
    playerColorPref: 'w' | 'b' | 'random';
    playerColor: ChessColor;
    flipped: boolean;
    aiThinking: boolean;
    selectedSq: number;
    pendingPromo: { from: number; to: number } | null;
    game: ChessGameState;
    undoStack: ChessGameState[];
    endReason: ChessEndResult['reason'] | 'resign' | null;
    winner: ChessColor | null;
    isDraw: boolean;
  } = {
    phase: 'off',
    difficulty: 'medium',
    playerColorPref: 'w',
    playerColor: 'w',
    flipped: false,
    aiThinking: false,
    selectedSq: -1,
    pendingPromo: null,
    game: createInitialChessState(),
    undoStack: [],
    endReason: null,
    winner: null,
    isDraw: false
  };

  function getMySessionId(): string {
    return deps.getSessionPlayerId ? deps.getSessionPlayerId() : deps.getCurrentUser().id;
  }

  function getMyDisplayName(): string {
    return deps.getSessionPlayerName ? deps.getSessionPlayerName() : deps.getCurrentUser().name;
  }

  function getActiveSlug(): string {
    return deps.getActiveWorldSlug ? deps.getActiveWorldSlug() : normalizeFamilySlug(deps.getState().familyName);
  }

  function getActiveFbRoot(): string {
    return deps.getActiveWorldFirebaseRoot ? deps.getActiveWorldFirebaseRoot() : getFamilyFirebaseRoot(deps.getState().familyName);
  }

  function getLocationsState(): Pick<B2KSState, 'house' | 'buildingLayouts' | 'familyName'> {
    return deps.getActiveWorldLocationsState ? deps.getActiveWorldLocationsState() : deps.getState();
  }

  function buildMyMeta(): ArcadePlayerMeta {
    const me = deps.getCurrentUser();
    const state = deps.getState();
    const famName = (state.familyName || 'B2KS').trim() || 'B2KS';
    return {
      sessionId: getMySessionId(),
      memberId: me.id,
      name: getMyDisplayName(),
      familyName: famName,
      familySlug: normalizeFamilySlug(famName),
      role: me.role,
      outfit: me.outfit || ''
    };
  }

  function getPlayerDisplay(sessionId: string, r?: ArcadeRoomState): { id: string; name: string; role: string; outfit: string } {
    const meta = r?.playerMeta?.[sessionId];
    if (meta) {
      return { id: sessionId, name: meta.name, role: meta.role, outfit: meta.outfit || '' };
    }
    const remote = deps.getZoneActors?.().find((a) => a.sessionId === sessionId);
    if (remote) {
      return { id: sessionId, name: remote.displayName || remote.name, role: remote.role, outfit: remote.outfit || '' };
    }
    const mySid = getMySessionId();
    if (sessionId === mySid) {
      const me = deps.getCurrentUser();
      return { id: mySid, name: getMyDisplayName(), role: me.role, outfit: me.outfit || '' };
    }
    const state = deps.getState();
    const homeSlug = normalizeFamilySlug(state.familyName);
    const strippedId = sessionId.startsWith(`${homeSlug}__`) ? sessionId.slice(homeSlug.length + 2) : sessionId;
    const localM = state.members.find((m) => m.id === strippedId || m.id === sessionId);
    if (localM) {
      return { id: sessionId, name: localM.name, role: localM.role, outfit: localM.outfit || '' };
    }
    return { id: sessionId, name: strippedId, role: 'kid', outfit: '' };
  }

  function applyLocalMatchEntryDebit(r: ArcadeRoomState) {
    const mySid = getMySessionId();
    if (r.status !== 'playing' || !r.matchId || !r.playerIds.includes(mySid)) return;
    if (debitedMatchIds.has(r.matchId)) return;
    debitedMatchIds.add(r.matchId);
    const me = deps.getCurrentUser();
    me.points = Math.max(0, me.points - 1);
    deps.playCoin();
    deps.updateHUD();
    deps.saveGame();
  }

  function applyLocalMatchSettlement(r: ArcadeRoomState) {
    const mySid = getMySessionId();
    if (r.status !== 'finished' || !r.matchId || !r.playerIds.includes(mySid)) return;
    if (settledMatchIds.has(r.matchId)) return;
    settledMatchIds.add(r.matchId);
    const me = deps.getCurrentUser();
    const parentCap = deps.getMaxParentPoints ? deps.getMaxParentPoints() : deps.maxParentPoints;
    const pot = Math.max(1, r.pot || r.playerIds.length);
    const cat = ARCADE_GAME_CATALOG[r.gameType];
    if (r.isDraw) {
      if (deps.isParent(me)) {
        if (me.points < parentCap) me.points = Math.min(parentCap, me.points + 1);
      } else {
        me.points += 1;
      }
      deps.playClick();
    } else if (r.winnerId === mySid) {
      if (deps.isParent(me)) {
        if (me.points < parentCap) me.points = Math.min(parentCap, me.points + pot);
      } else {
        me.points += pot;
      }
      deps.playSuccess();
      deps.triggerSpeechBubble(me, `Won +${pot}⭐ in ${cat?.shortTitle || 'Arcade'}! 🏆`, true);
    } else {
      deps.playClick();
    }
    deps.updateHUD();
    deps.saveGame();
  }

  function normalizeTicTacToeBoard(rawBoard: any): string[] {
    const out = Array(9).fill('');
    if (Array.isArray(rawBoard)) {
      for (let i = 0; i < 9; i++) {
        out[i] = rawBoard[i] ? String(rawBoard[i]) : '';
      }
    } else if (rawBoard && typeof rawBoard === 'object') {
      for (let i = 0; i < 9; i++) {
        const val = rawBoard[i] ?? rawBoard[String(i)];
        out[i] = val ? String(val) : '';
      }
    }
    return out;
  }

  function normalizeArcadeRoom(raw: ArcadeRoomState): ArcadeRoomState {
    const playerIds = Array.isArray(raw.playerIds)
      ? raw.playerIds.filter(Boolean)
      : raw.playerIds && typeof raw.playerIds === 'object'
      ? (Object.values(raw.playerIds) as string[]).filter(Boolean)
      : [];
    const readyMap =
      raw.readyMap && typeof raw.readyMap === 'object' ? { ...raw.readyMap } : {};
    let matchData = raw.matchData && typeof raw.matchData === 'object' ? { ...raw.matchData } : null;

    if (raw.status === 'playing' || matchData) {
      if (raw.gameType === 'tictactoe') {
        matchData = {
          board: normalizeTicTacToeBoard(matchData?.board),
          turnIdx: typeof matchData?.turnIdx === 'number' ? matchData.turnIdx : 0
        };
      } else if (raw.gameType === 'quiz') {
        const rawScores = Array.isArray(matchData?.scores)
          ? matchData.scores
          : matchData?.scores && typeof matchData.scores === 'object'
          ? Object.values(matchData.scores)
          : [];
        const scores = playerIds.map((_, idx) => Number(rawScores[idx] || 0));
        const questions = Array.isArray(matchData?.questions) ? matchData.questions : [];
        const buzzRaw = matchData?.buzzedPlayerIdx;
        const buzzedPlayerIdx = typeof buzzRaw === 'number' && buzzRaw >= 0 ? buzzRaw : -1;
        matchData = {
          scores,
          questions,
          qIdx: typeof matchData?.qIdx === 'number' ? matchData.qIdx : 0,
          buzzedPlayerIdx
        };
      } else if (raw.gameType === 'shooter') {
        matchData = {
          W: Number(matchData?.W || 580),
          H: Number(matchData?.H || 360),
          ships: Array.isArray(matchData?.ships) ? matchData.ships : [],
          bullets: Array.isArray(matchData?.bullets) ? matchData.bullets : [],
          asteroids: Array.isArray(matchData?.asteroids) ? matchData.asteroids : [],
          powerups: Array.isArray(matchData?.powerups) ? matchData.powerups : [],
          particles: Array.isArray(matchData?.particles) ? matchData.particles : []
        };
      } else if (raw.gameType === 'chess') {
        const init = createInitialChessState();
        const rawBoard = typeof matchData?.boardStr === 'string' && matchData.boardStr.length === 64
          ? matchData.boardStr
          : init.boardStr;
        matchData = {
          boardStr: rawBoard,
          turn: matchData?.turn === 'b' ? 'b' : 'w',
          castling: typeof matchData?.castling === 'string' && matchData.castling ? matchData.castling : '-',
          ep: typeof matchData?.ep === 'number' ? matchData.ep : -1,
          halfmove: typeof matchData?.halfmove === 'number' ? matchData.halfmove : 0,
          fullmove: typeof matchData?.fullmove === 'number' ? matchData.fullmove : 1,
          lastFrom: typeof matchData?.lastFrom === 'number' ? matchData.lastFrom : -1,
          lastTo: typeof matchData?.lastTo === 'number' ? matchData.lastTo : -1,
          capturedW: typeof matchData?.capturedW === 'string' ? matchData.capturedW : '',
          capturedB: typeof matchData?.capturedB === 'string' ? matchData.capturedB : '',
          movesLog: typeof matchData?.movesLog === 'string' ? matchData.movesLog : '',
          posHashes: typeof matchData?.posHashes === 'string' ? matchData.posHashes : '',
          drawOfferBy: typeof matchData?.drawOfferBy === 'string' ? matchData.drawOfferBy : '',
          endReason: typeof matchData?.endReason === 'string' ? matchData.endReason : ''
        };
      }
    }

    const playerMeta =
      raw.playerMeta && typeof raw.playerMeta === 'object' ? { ...raw.playerMeta } : {};
    return {
      status: raw.status || 'idle',
      rev: raw.rev || 0,
      matchId: raw.matchId || '',
      gameType: raw.gameType || 'tictactoe',
      hostId: raw.hostId || null,
      playerIds,
      playerMeta,
      readyMap,
      pot: Number(raw.pot || 0),
      matchData,
      winnerId: raw.winnerId || null,
      isDraw: Boolean(raw.isDraw),
      updatedAt: Number(raw.updatedAt || 0)
    };
  }

  function getRoomState(): ArcadeRoomState {
    return arcadeRoomState;
  }

  function getArcadeZoneCoords() {
    const arcLoc = resolveNeighborhoodLocations(getLocationsState()).find((l) => l.id === 'arcade');
    return {
      x: arcLoc ? arcLoc.x : ARCADE_CENTER.x,
      y: arcLoc ? arcLoc.y : ARCADE_CENTER.y
    };
  }

  function getArcadeZoneRoster(): Array<{
    sessionId: string;
    name: string;
    outfit: string;
    role: string;
    kind: 'local' | 'visitor' | 'host';
    points?: number;
    inZone: boolean;
  }> {
    const state = deps.getState();
    const me = deps.getCurrentUser();
    const mySid = getMySessionId();
    const homeSlug = normalizeFamilySlug(state.familyName);
    const visiting = Boolean(deps.isVisitingWorld?.());
    const { x: ax, y: ay } = getArcadeZoneCoords();

    const map = new Map<string, {
      sessionId: string;
      name: string;
      outfit: string;
      role: string;
      kind: 'local' | 'visitor' | 'host';
      points?: number;
      inZone: boolean;
    }>();

    const localList = visiting ? [me] : state.members;
    localList.forEach((m) => {
      const sid = m.id === me.id ? mySid : `${homeSlug}__${m.id}`;
      const inZone = m.scene === 'neighborhood' && Math.hypot(m.x - ax, m.y - ay) <= ARCADE_CENTER.radius;
      map.set(sid, {
        sessionId: sid,
        name: m.id === me.id ? getMyDisplayName() : m.name,
        outfit: m.outfit || '',
        role: m.role,
        kind: 'local',
        points: m.points,
        inZone
      });
    });

    (deps.getZoneActors?.() || []).forEach((actor) => {
      if (actor.sessionId === mySid) return;
      const inZone = Math.hypot(actor.x - ax, actor.y - ay) <= ARCADE_CENTER.radius;
      const existing = map.get(actor.sessionId);
      if (existing) {
        existing.inZone = existing.inZone || inZone;
      } else {
        map.set(actor.sessionId, {
          sessionId: actor.sessionId,
          name: actor.displayName || actor.name,
          outfit: actor.outfit || '',
          role: actor.role,
          kind: actor.kind,
          inZone
        });
      }
    });

    return Array.from(map.values());
  }

  function getMembersInArcadeZone() {
    return getArcadeZoneRoster().filter((item) => item.inZone);
  }

  function isMemberInArcadeZone(sessionId: string): boolean {
    return getMembersInArcadeZone().some((m) => m.sessionId === sessionId);
  }

  function clearSoloAiTimer() {
    if (soloAiTimer !== null) {
      clearTimeout(soloAiTimer);
      soloAiTimer = null;
    }
    soloChess.aiThinking = false;
  }

  function stopArcadeLoop() {
    if (arcadeAnimFrameId !== null) {
      cancelAnimationFrame(arcadeAnimFrameId);
      arcadeAnimFrameId = null;
    }
    clearSoloAiTimer();
  }

  function ensureFastLobbyPoll() {
    if (fastPollTimer !== null) return;
    fastPollTimer = window.setInterval(() => {
      const modalEl = document.getElementById('arcade-modal');
      const modalOpen = Boolean(modalEl && modalEl.style.display === 'flex');
      if (modalOpen || arcadeRoomState.status === 'lobby' || arcadeRoomState.status === 'playing') {
        pullArcadeRoomFromFirebase();
      } else if (fastPollTimer !== null) {
        clearInterval(fastPollTimer);
        fastPollTimer = null;
      }
    }, 320);
  }

  function closeArcadeModal() {
    stopArcadeLoop();
    deps.closeModal('arcade-modal');
  }

  function pushArcadeRoomToFirebase(roomObj: ArcadeRoomState, revBump = 1) {
    localWriteSeq += 1;
    const prevRev = arcadeRoomState?.rev || 0;
    const prevTs = arcadeRoomState?.updatedAt || 0;
    const nextRoom: ArcadeRoomState = normalizeArcadeRoom({
      ...roomObj,
      rev: Math.max(roomObj.rev || 0, prevRev + revBump),
      updatedAt: Math.max(Date.now(), prevTs + 1)
    });
    arcadeRoomState = nextRoom;
    const slug = getActiveSlug();
    if (slug === 'demo' || slug.startsWith('demo_')) return;
    const fbRoot = getActiveFbRoot();
    try {
      localStorage.setItem(`b2ks_arcade_online_room_${slug}`, JSON.stringify(nextRoom));
    } catch {
      // ignore
    }
    const url = deps.getFirebaseUrl();
    if (!url) return;
    fetch(`${url}/${fbRoot}/arcade_room.json`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(nextRoom)
    }).catch(() => {});
  }

  function shouldAcceptRemoteRoom(remoteRoom: ArcadeRoomState, localRoom: ArcadeRoomState): boolean {
    if (!remoteRoom || typeof remoteRoom !== 'object') return false;
    const rStatus = remoteRoom.status || 'idle';
    const lStatus = localRoom?.status || 'idle';
    if (lStatus === 'idle' && rStatus !== 'idle') return true;
    if (lStatus === 'lobby' && (rStatus === 'playing' || rStatus === 'finished')) {
      return true;
    }
    if (remoteRoom.matchId && remoteRoom.matchId !== localRoom.matchId && rStatus === 'playing') {
      return true;
    }
    const rRev = remoteRoom.rev || 0;
    const lRev = localRoom?.rev || 0;
    if (rRev > lRev) return true;
    if (rRev === lRev && (remoteRoom.updatedAt || 0) > (localRoom?.updatedAt || 0)) return true;
    if (lStatus === 'lobby' && rStatus === 'lobby') {
      const rPlayers = Array.isArray(remoteRoom.playerIds) ? remoteRoom.playerIds.join(',') : '';
      const lPlayers = Array.isArray(localRoom.playerIds) ? localRoom.playerIds.join(',') : '';
      if (rPlayers !== lPlayers) return true;
      if (JSON.stringify(remoteRoom.readyMap || {}) !== JSON.stringify(localRoom.readyMap || {})) return true;
    }
    return false;
  }

  function onRemoteArcadeRoomUpdate(rawRemoteRoom: ArcadeRoomState) {
    const remoteRoom = normalizeArcadeRoom(rawRemoteRoom);
    const prevStatus = arcadeRoomState?.status;
    const prevUpdated = arcadeRoomState?.updatedAt || 0;
    const prevRev = arcadeRoomState?.rev || 0;
    const prevMatchId = arcadeRoomState?.matchId || '';
    const mySid = getMySessionId();
    const isSameMatchPlaying =
      prevStatus === 'playing' &&
      remoteRoom.status === 'playing' &&
      (!remoteRoom.matchId || !prevMatchId || remoteRoom.matchId === prevMatchId);

    if (
      isSameMatchPlaying &&
      remoteRoom.gameType === 'shooter' &&
      arcadeRoomState?.matchData?.ships &&
      remoteRoom.matchData?.ships
    ) {
      const localMd = arcadeRoomState.matchData;
      const remoteMd = remoteRoom.matchData;
      if (!Array.isArray(localMd.bullets)) localMd.bullets = [];
      remoteMd.ships.forEach((rShip: any, idx: number) => {
        const lShip = localMd.ships[idx];
        if (!lShip || rShip.memberId === mySid) return;
        if ((rShip.fireSeq || 0) > (lShip.fireSeq || 0)) {
          lShip.x = rShip.x;
          lShip.y = rShip.y;
          lShip.vx = rShip.vx;
          lShip.vy = rShip.vy;
          lShip.angle = rShip.angle;
          lShip.rotDir = rShip.rotDir;
          lShip.fireSeq = rShip.fireSeq;
          if (rShip.lastBullet) {
            localMd.bullets.push({ ...rShip.lastBullet });
          }
        }
        if (typeof rShip.hp === 'number' && rShip.hp < lShip.hp) {
          lShip.hp = rShip.hp;
        }
      });
      arcadeRoomState.updatedAt = remoteRoom.updatedAt;
      arcadeRoomState.rev = remoteRoom.rev ?? arcadeRoomState.rev;
      return;
    }

    arcadeRoomState = remoteRoom;

    if (arcadeRoomState.status === 'playing') {
      applyLocalMatchEntryDebit(arcadeRoomState);
    } else if (arcadeRoomState.status === 'finished') {
      applyLocalMatchSettlement(arcadeRoomState);
    }

    const isParticipant = arcadeRoomState.playerIds.includes(mySid);
    if (
      arcadeRoomState.status === 'playing' &&
      (prevStatus !== 'playing' || (arcadeRoomState.matchId && arcadeRoomState.matchId !== prevMatchId)) &&
      isParticipant
    ) {
      const modalEl = document.getElementById('arcade-modal');
      if (!modalEl || modalEl.style.display !== 'flex') {
        if (deps.openModal) {
          deps.openModal('arcade-modal');
        } else if (modalEl) {
          modalEl.style.display = 'flex';
        }
      }
      deps.playSuccess();
      deps.showToast('🚀 Trận đấu Khu Vui Chơi đã bắt đầu!');
      ensureFastLobbyPoll();
      renderArcadeLobby();
      return;
    }

    const modalEl = document.getElementById('arcade-modal');
    if (modalEl && modalEl.style.display === 'flex') {
      if (arcadeRoomState.status === 'playing' && arcadeRoomState.gameType === 'shooter') {
        if (prevStatus !== 'playing' || !document.getElementById('arcade-shooter-canvas')) {
          renderArcadeLobby();
        }
      } else if (
        arcadeRoomState.updatedAt !== prevUpdated ||
        (arcadeRoomState.rev || 0) !== prevRev ||
        prevStatus !== arcadeRoomState.status
      ) {
        renderArcadeLobby();
      }
    }
  }

  function pullArcadeRoomFromFirebase() {
    const slug = getActiveSlug();
    if (slug === 'demo' || slug.startsWith('demo_')) return;
    const fbRoot = getActiveFbRoot();
    const url = deps.getFirebaseUrl();
    if (!url) {
      try {
        const localRaw = localStorage.getItem(`b2ks_arcade_online_room_${slug}`);
        if (localRaw) {
          const parsed = normalizeArcadeRoom(JSON.parse(localRaw) as ArcadeRoomState);
          if (shouldAcceptRemoteRoom(parsed, arcadeRoomState)) {
            onRemoteArcadeRoomUpdate(parsed);
          }
        }
      } catch {
        // ignore
      }
      return;
    }
    const now = Date.now();
    if (pullInFlight && now - pullStartedAt < 2500) return;
    pullInFlight = true;
    pullStartedAt = now;
    const seqAtStart = localWriteSeq;
    fetch(`${url}/${fbRoot}/arcade_room.json`, { cache: 'no-store' })
      .then((r) => r.json())
      .then((rawRemote: ArcadeRoomState | null) => {
        if (!rawRemote) return;
        const remoteRoom = normalizeArcadeRoom(rawRemote);
        if (seqAtStart !== localWriteSeq && arcadeRoomState.status === 'playing' && remoteRoom.status === 'lobby') {
          return;
        }
        if (shouldAcceptRemoteRoom(remoteRoom, arcadeRoomState)) {
          onRemoteArcadeRoomUpdate(remoteRoom);
        }
      })
      .catch((err) => {
        console.warn('Arcade poll error:', err);
      })
      .finally(() => {
        pullInFlight = false;
      });
  }

  function createArcadeLobby(gameType: string) {
    const me = deps.getCurrentUser();
    const mySid = getMySessionId();
    const brand = (getLocationsState().familyName || 'B2KS').trim() || 'B2KS';
    if (!isMemberInArcadeZone(mySid)) {
      deps.playError();
      return deps.showToast(`🚶 Bạn cần di chuyển nhân vật đến Khu Vui Chơi ${brand} trước!`);
    }
    if (me.points < 1) {
      deps.playError();
      return deps.showToast('❌ Bạn cần ít nhất 1⭐ để mở bàn chơi!');
    }
    const cat = ARCADE_GAME_CATALOG[gameType];
    if (!cat) return;

    deps.playSuccess();
    const newRoom: ArcadeRoomState = {
      status: 'lobby',
      rev: (arcadeRoomState?.rev || 0) + 1,
      matchId: '',
      gameType,
      hostId: mySid,
      playerIds: [mySid],
      playerMeta: { [mySid]: buildMyMeta() },
      readyMap: { [mySid]: false },
      pot: 0,
      matchData: null,
      winnerId: null,
      isDraw: false,
      updatedAt: Date.now()
    };
    pushArcadeRoomToFirebase(newRoom);
    ensureFastLobbyPoll();
    renderArcadeLobby();
  }

  function joinArcadeLobby() {
    const me = deps.getCurrentUser();
    const mySid = getMySessionId();
    const r = arcadeRoomState;
    if (!r || r.status !== 'lobby') return;
    if (!isMemberInArcadeZone(mySid)) {
      deps.playError();
      return deps.showToast('🚶 Bạn cần đứng tại Khu Vui Chơi để tham gia!');
    }
    if (me.points < 1) {
      deps.playError();
      return deps.showToast('❌ Bạn không đủ 1⭐ để tham gia đặt cược!');
    }
    const cat = ARCADE_GAME_CATALOG[r.gameType];
    if (r.playerIds.includes(mySid)) return;
    if (r.playerIds.length >= cat.maxPlayers) {
      deps.playError();
      return deps.showToast(`⚠️ Bàn đã đủ tối đa ${cat.maxPlayers} người chơi!`);
    }

    deps.playCoin();
    const updated: ArcadeRoomState = {
      ...r,
      playerIds: [...r.playerIds, mySid],
      playerMeta: { ...(r.playerMeta || {}), [mySid]: buildMyMeta() },
      readyMap: { ...(r.readyMap || {}), [mySid]: false },
      updatedAt: Date.now()
    };
    pushArcadeRoomToFirebase(updated);
    ensureFastLobbyPoll();
    renderArcadeLobby();
  }

  function toggleArcadeReady() {
    const mySid = getMySessionId();
    const r = arcadeRoomState;
    if (!r || r.status !== 'lobby' || !r.playerIds.includes(mySid)) return;
    localWriteSeq += 1;
    deps.playClick();
    const nextReady = !(r.readyMap && r.readyMap[mySid]);
    const nextRev = (r.rev || 0) + 1;
    const nextTs = Math.max(Date.now(), (r.updatedAt || 0) + 1);
    const updated: ArcadeRoomState = {
      ...r,
      rev: nextRev,
      readyMap: { ...(r.readyMap || {}), [mySid]: nextReady },
      updatedAt: nextTs
    };
    arcadeRoomState = updated;
    const slug = getActiveSlug();
    if (slug !== 'demo' && !slug.startsWith('demo_')) {
      const fbRoot = getActiveFbRoot();
      try {
        localStorage.setItem(`b2ks_arcade_online_room_${slug}`, JSON.stringify(updated));
      } catch {
        // ignore
      }
      const url = deps.getFirebaseUrl();
      if (url) {
        Promise.all([
          fetch(`${url}/${fbRoot}/arcade_room/readyMap/${encodeURIComponent(mySid)}.json`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(nextReady)
          }),
          fetch(`${url}/${fbRoot}/arcade_room.json`, {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ rev: nextRev, updatedAt: nextTs })
          })
        ]).catch(() => {});
      }
    }
    ensureFastLobbyPoll();
    renderArcadeLobby();
  }

  function leaveArcadeLobby() {
    const mySid = getMySessionId();
    const r = arcadeRoomState;
    if (!r || r.status !== 'lobby') return;
    deps.playClick();
    const nextPlayers = r.playerIds.filter((id) => id !== mySid);
    const nextReady = { ...(r.readyMap || {}) };
    delete nextReady[mySid];
    const nextMeta = { ...(r.playerMeta || {}) };
    delete nextMeta[mySid];

    if (nextPlayers.length === 0) {
      pushArcadeRoomToFirebase({
        status: 'idle',
        gameType: 'tictactoe',
        hostId: null,
        playerIds: [],
        playerMeta: {},
        readyMap: {},
        pot: 0,
        matchData: null,
        winnerId: null,
        isDraw: false,
        updatedAt: Date.now()
      }, 5);
    } else {
      pushArcadeRoomToFirebase({
        ...r,
        hostId: r.hostId && nextPlayers.includes(r.hostId) ? r.hostId : nextPlayers[0],
        playerIds: nextPlayers,
        playerMeta: nextMeta,
        readyMap: nextReady,
        updatedAt: Date.now()
      });
    }
    renderArcadeLobby();
  }

  function resetArcadeToIdle() {
    stopArcadeLoop();
    deps.playClick();
    pushArcadeRoomToFirebase({
      status: 'idle',
      gameType: 'tictactoe',
      hostId: null,
      playerIds: [],
      playerMeta: {},
      readyMap: {},
      pot: 0,
      matchData: null,
      winnerId: null,
      isDraw: false,
      updatedAt: Date.now()
    }, 10);
    renderArcadeLobby();
  }

  function startOnlineArcadeMatch() {
    const state = deps.getState();
    const me = deps.getCurrentUser();
    const mySid = getMySessionId();
    const r = arcadeRoomState;
    if (!r || r.status !== 'lobby') return;
    if (r.hostId !== mySid) {
      deps.playError();
      return deps.showToast('⚠️ Chỉ người tạo phòng mới có thể bấm Bắt Đầu Trận Đấu!');
    }
    const cat = ARCADE_GAME_CATALOG[r.gameType];

    const validPlayerIds = r.playerIds.filter(Boolean);
    if (validPlayerIds.length < cat.minPlayers || validPlayerIds.length > cat.maxPlayers) {
      deps.playError();
      return deps.showToast(`⚠️ Cần từ ${cat.minPlayers} đến ${cat.maxPlayers} người tham gia bàn chơi!`);
    }
    const allReady = validPlayerIds.every((sid) => r.readyMap && r.readyMap[sid]);
    if (!allReady) {
      deps.playError();
      return deps.showToast('⚠️ Tất cả người chơi phải bấm "✅ Sẵn Sàng" trước khi bắt đầu!');
    }
    if (me.points < 1) {
      deps.playError();
      return deps.showToast(`❌ ${me.name} không đủ 1⭐ để đặt cược!`);
    }

    const pot = validPlayerIds.length;
    const validPlayers = validPlayerIds.map((sid) => getPlayerDisplay(sid, r));

    let matchData: any = null;
    if (r.gameType === 'tictactoe') {
      matchData = { board: Array(9).fill(''), turnIdx: 0 };
    } else if (r.gameType === 'quiz') {
      const pool = [...state.englishQuestions].sort(() => Math.random() - 0.5).slice(0, 5);
      matchData = {
        scores: validPlayers.map(() => 0),
        questions: pool,
        qIdx: 0,
        buzzedPlayerIdx: -1
      };
    } else if (r.gameType === 'shooter') {
      const W = 580;
      const H = 360;
      const spawns = [
        { x: 85, y: 80, angle: 0.65 },
        { x: W - 85, y: H - 80, angle: -2.45 },
        { x: W - 85, y: 80, angle: 2.45 },
        { x: 85, y: H - 80, angle: -0.65 }
      ];
      matchData = {
        W,
        H,
        ships: validPlayers.map((p, i) => ({
          memberId: p.id,
          name: p.name,
          color: ARCADE_PLAYER_THEMES[i].color,
          x: spawns[i].x,
          y: spawns[i].y,
          vx: 0,
          vy: 0,
          angle: spawns[i].angle,
          rotDir: i % 2 === 0 ? 1 : -1,
          hp: 5,
          maxHp: 5,
          shield: 0,
          rapidFire: 0,
          cooldown: 0,
          dashCooldown: 0,
          fireSeq: 0,
          lastBullet: null
        })),
        bullets: [],
        asteroids: [
          { x: W * 0.5, y: H * 0.32, r: 22, vx: 0.45, vy: 0.3, rot: 0 },
          { x: W * 0.5, y: H * 0.68, r: 20, vx: -0.4, vy: -0.35, rot: 1.2 }
        ],
        powerups: [{ x: W * 0.5, y: H * 0.5, type: 'shield', active: true, respawn: 0 }],
        particles: []
      };
    } else if (r.gameType === 'chess') {
      const init = createInitialChessState();
      const firstHash = hashChessPos(init);
      matchData = {
        boardStr: init.boardStr,
        turn: init.turn,
        castling: init.castling,
        ep: init.ep,
        halfmove: init.halfmove,
        fullmove: init.fullmove,
        lastFrom: -1,
        lastTo: -1,
        capturedW: '',
        capturedB: '',
        movesLog: '',
        posHashes: firstHash,
        drawOfferBy: '',
        endReason: ''
      };
      onlineChessSelectedSq = -1;
      onlineChessPendingPromo = null;
      onlineChessFlipped = false;
      onlineChessFlippedMatchId = '';
      onlineChessLastSyncKey = '';
    }

    const playingRoom: ArcadeRoomState = {
      ...r,
      status: 'playing',
      matchId: `arc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      playerIds: validPlayerIds,
      pot,
      matchData,
      winnerId: null,
      isDraw: false,
      updatedAt: Date.now()
    };
    pushArcadeRoomToFirebase(playingRoom, 10);
    applyLocalMatchEntryDebit(playingRoom);
    ensureFastLobbyPoll();
    renderArcadeLobby();
  }

  function finishOnlineArcadeMatch(winnerId: string | null, isDraw = false) {
    stopArcadeLoop();
    const r = arcadeRoomState;
    if (!r || r.status !== 'playing') return;

    const finishedRoom: ArcadeRoomState = {
      ...r,
      status: 'finished',
      winnerId: winnerId || null,
      isDraw,
      updatedAt: Date.now()
    };
    pushArcadeRoomToFirebase(finishedRoom);
    applyLocalMatchSettlement(finishedRoom);
    renderArcadeLobby();
  }

  function renderArcadeLobby() {
    ensureFastLobbyPoll();
    const container = document.getElementById('arcade-dynamic-container');
    if (!container) return;

    const me = deps.getCurrentUser();
    const mySid = getMySessionId();
    const myDisplayName = getMyDisplayName();
    const roster = getArcadeZoneRoster();
    const inZoneMembers = roster.filter((item) => item.inZone);
    const meInZone = inZoneMembers.some((item) => item.sessionId === mySid);
    const r = arcadeRoomState || { status: 'idle' };

    const badge = document.getElementById('arcade-online-badge');
    if (badge) {
      const fb = deps.getFirebaseUrl();
      badge.textContent = fb ? '🟢 ONLINE ĐA KHU PHỐ' : '🟡 ĐỒNG BỘ CỤC BỘ';
      badge.style.background = fb ? '#27AE60' : '#F39C12';
    }

    const presenceHtml = `
      <div style="background:#F4F6F7; border:2px solid #BDC3C7; border-radius:10px; padding:8px 12px; margin-bottom:12px;">
        <div style="font-size:12px; font-weight:700; color:#2C3E50; margin-bottom:6px; display:flex; justify-content:space-between; align-items:center;">
          <span>📍 Người chơi đang có mặt tại Khu Vui Chơi (${inZoneMembers.length}):</span>
          <span style="font-size:11px; color:${meInZone ? '#27AE60' : '#E74C3C'};">
            ${meInZone ? `✅ Bạn (${myDisplayName}) đang ở sảnh` : `⚠️ Bạn (${myDisplayName}) đang ở xa`}
          </span>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          ${roster
            .filter((item) => item.inZone || item.kind === 'local')
            .map((item) => {
              const ptsLabel = typeof item.points === 'number' ? ` (${item.points}⭐)` : item.kind === 'visitor' ? ' (Khách)' : ' (Chủ nhà)';
              return `
                <span style="display:inline-flex; align-items:center; gap:4px; padding:3px 8px; border-radius:999px; font-size:12px; font-weight:700; border:1.5px solid ${item.inZone ? '#27AE60' : '#BDC3C7'}; background:${item.inZone ? '#EAFAF1' : '#ECF0F1'}; color:${item.inZone ? '#1E8449' : '#7F8C8D'};">
                  ${item.outfit || deps.getRoleEmoji(item.role)} ${item.name}${ptsLabel} ${item.inZone ? '🟢' : '⚪'}
                </span>
              `;
            })
            .join('')}
        </div>
      </div>
    `;

    const isParticipantInOnline = Array.isArray(r.playerIds) && r.playerIds.includes(mySid);
    if (
      soloChess.phase !== 'off' &&
      (r.status === 'idle' || (r.status === 'lobby' && !isParticipantInOnline))
    ) {
      if (arcadeAnimFrameId !== null) {
        cancelAnimationFrame(arcadeAnimFrameId);
        arcadeAnimFrameId = null;
      }
      if (
        soloChess.phase === 'playing' &&
        soloChess.game.turn !== soloChess.playerColor &&
        soloAiTimer === null
      ) {
        scheduleSoloAiMove();
        return;
      }
      renderSoloChessView(container, meInZone, myDisplayName, r.status === 'lobby' ? r : null);
      return;
    }

    if (r.status === 'idle') {
      stopArcadeLoop();
      const locBrand = (getLocationsState().familyName || 'Gia Đình').trim() || 'Gia Đình';
      const safeBrand = locBrand.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] || c));
      container.innerHTML = `
        ${presenceHtml}
        <div style="background:#FEF9E7; border:2px solid #F39C12; border-radius:10px; padding:10px 12px; margin-bottom:12px; font-size:13px; display:flex; align-items:center; gap:10px;">
          <span style="font-size:26px;">👾</span>
          <div>
            <b>Quản Trò Bin:</b> "Cả chủ nhà lẫn khách tham quan đều có thể di chuyển vào Khu Vui Chơi để luyện Cờ Vua với Máy (0⭐) hoặc tạo phòng thi đấu online cùng nhau (1⭐)! Người không thi đấu có thể vào xem trực tiếp (Spectator)."
          </div>
        </div>
        ${
          !meInZone
            ? `<div style="background:#FDEDEC; border:2px solid #E74C3C; border-radius:10px; padding:10px; margin-bottom:12px; text-align:center; font-size:13px; color:#C0392B; font-weight:700;">
                🚶 Nhân vật <b>${myDisplayName}</b> chưa đứng tại Khu Vui Chơi! Hãy đóng bảng này và di chuyển lại gần Khu Vui Chơi ${safeBrand} để tham gia.
              </div>`
            : ''
        }
        <div class="form-group">
          <label>🎮 Chọn bộ môn giải trí:</label>
          <div class="grid-2">
            ${Object.values(ARCADE_GAME_CATALOG)
              .map((cat) => {
                if (cat.id === 'chess') {
                  return `
                    <div class="card-item" style="background:${cat.bg}; border-color:#D35400;">
                      <div>
                        <b>${cat.title}</b>
                        <div style="font-size:12px; color:#555; margin-top:3px;">${cat.desc}</div>
                      </div>
                      <div style="display:flex; flex-direction:column; gap:6px; margin-top:6px;">
                        <button class="btn btn-sm" style="background:#D35400; color:#FFF;" ${!meInZone ? 'disabled style="opacity:0.5; cursor:not-allowed;"' : ''} onclick="openSoloChessSetup()">
                          🤖 Đấu Với Máy (Miễn phí 0⭐)
                        </button>
                        <button class="btn btn-primary btn-sm" ${!meInZone ? 'disabled style="opacity:0.5; cursor:not-allowed;"' : ''} onclick="createArcadeLobby('chess')">
                          👥 Tạo Phòng 2 Người Online (1⭐)
                        </button>
                      </div>
                    </div>`;
                }
                return `
                  <div class="card-item" style="background:${cat.bg};">
                    <div>
                      <b>${cat.title}</b>
                      <div style="font-size:12px; color:#555; margin-top:3px;">${cat.desc}</div>
                    </div>
                    <button class="btn btn-primary btn-sm" ${!meInZone ? 'disabled style="opacity:0.5; cursor:not-allowed;"' : ''} onclick="createArcadeLobby('${cat.id}')">
                      ➕ Tạo Phòng (${cat.minPlayers === cat.maxPlayers ? cat.minPlayers : cat.minPlayers + '–' + cat.maxPlayers} Người)
                    </button>
                  </div>`;
              })
              .join('')}
          </div>
        </div>
      `;
      return;
    }

    if (r.status === 'lobby') {
      stopArcadeLoop();
      soloChess.phase = 'off';
      const cat = ARCADE_GAME_CATALOG[r.gameType] || ARCADE_GAME_CATALOG.tictactoe;
      const isJoined = r.playerIds.includes(mySid);
      const myReady = !!(r.readyMap && r.readyMap[mySid]);
      const isHost = r.hostId === mySid;
      const validPlayerObjs = r.playerIds.map((sid) => getPlayerDisplay(sid, r));
      const allReady =
        validPlayerObjs.length >= cat.minPlayers &&
        validPlayerObjs.length <= cat.maxPlayers &&
        validPlayerObjs.every((p) => r.readyMap && r.readyMap[p.id]);
      const hostInfo = r.hostId ? getPlayerDisplay(r.hostId, r) : { name: 'Host' };

      container.innerHTML = `
        ${presenceHtml}
        <div style="background:#EBF5FB; border:2.5px solid #2980B9; border-radius:12px; padding:12px; margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:8px;">
            <div>
              <span class="tag" style="background:#2980B9; color:#FFF;">PHÒNG CHỜ ONLINE</span>
              <b style="font-size:15px; margin-left:6px; color:#1B4F72;">${cat.title}</b>
            </div>
            <span class="points-pill">🏆 Quỹ cược dự kiến: ${validPlayerObjs.length}⭐</span>
          </div>
          <div style="font-size:12.5px; color:#2C3E50; margin-bottom:10px;">
            Cần <b>${cat.minPlayers === cat.maxPlayers ? `đúng ${cat.minPlayers}` : `${cat.minPlayers}–${cat.maxPlayers}`} người</b> đứng tại Khu Vui Chơi và cùng bấm <b>Xác nhận Sẵn Sàng</b> để bắt đầu!
          </div>
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:8px; margin-bottom:12px;">
            ${validPlayerObjs
              .map((p, idx) => {
                const ready = !!(r.readyMap && r.readyMap[p.id]);
                const stillHere = isMemberInArcadeZone(p.id);
                const roleMark =
                  r.gameType === 'tictactoe'
                    ? idx === 0
                      ? ' (❌)'
                      : ' (⭕)'
                    : r.gameType === 'chess'
                    ? idx === 0
                      ? ' (⬜ Trắng)'
                      : ' (⬛ Đen)'
                    : ` (P${idx + 1})`;
                return `
                  <div style="background:#FFF; border:2.5px solid ${ready && stillHere ? '#27AE60' : '#F39C12'}; border-radius:10px; padding:8px; display:flex; align-items:center; justify-content:space-between;">
                    <div>
                      <div style="font-weight:700; font-size:13px;">${p.outfit || deps.getRoleEmoji(p.role)} ${p.name}${roleMark}</div>
                      <div style="font-size:11px; color:${stillHere ? '#555' : '#E74C3C'};">
                        ${stillHere ? 'Cược: 1⭐' : '⚠️ Đã rời khu vực!'}
                      </div>
                    </div>
                    <span class="tag" style="background:${ready ? '#27AE60' : '#F39C12'}; color:#FFF;">
                      ${ready ? '✅ Sẵn sàng' : '⏳ Chờ...'}
                    </span>
                  </div>
                `;
              })
              .join('')}
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap; justify-content:center; align-items:center;">
            ${
              !isJoined
                ? validPlayerObjs.length < cat.maxPlayers
                  ? `<button class="btn btn-accent" ${!meInZone ? 'disabled style="opacity:0.5;"' : ''} onclick="joinArcadeLobby()">🙋 Tham Gia Trận Đấu (Cược 1⭐)</button>`
                  : `<span class="tag" style="background:#8E44AD; color:#FFF; padding:8px 12px;">👀 Bàn đã đủ người — Bạn đang ở chế độ Khán Giả</span>`
                : `<button class="btn ${myReady ? 'btn-accent' : 'btn-primary'}" onclick="toggleArcadeReady()">${myReady ? '✅ Đã Sẵn Sàng (Bấm để hủy)' : '✋ Xác Nhận Sẵn Sàng'}</button>
                   <button class="btn" style="background:#7F8C8D;" onclick="leaveArcadeLobby()">🚪 Rời Bàn</button>`
            }
            ${
              isHost
                ? `<button class="btn" ${!allReady ? 'disabled' : ''} style="background:${allReady ? '#16A34A' : '#94A3B8'}; color:#FFF; ${!allReady ? 'opacity:0.45; cursor:not-allowed; filter:grayscale(0.35);' : 'box-shadow:0 3px 0 #14532D;'}" onclick="startOnlineArcadeMatch()">🚀 Vào Game (${validPlayerObjs.length}/${cat.minPlayers})</button>`
                : isJoined
                ? `<span class="tag" style="background:#FEF9C3; color:#854D0E; border:1.5px solid #CA8A04; padding:7px 10px;">⏳ Chờ chủ phòng (${hostInfo.name}) bấm Vào Game khi tất cả Sẵn Sàng...</span>`
                : ''
            }
          </div>
        </div>
      `;
      return;
    }

    if (r.status === 'playing') {
      soloChess.phase = 'off';
      const myPlayerIdx = r.playerIds.indexOf(mySid);
      const isSpectator = myPlayerIdx === -1;
      const spectatorBanner = isSpectator
        ? `<div style="background:#F5EEF8; border:2px solid #8E44AD; border-radius:10px; padding:8px 12px; margin-bottom:10px; display:flex; align-items:center; justify-content:space-between; gap:8px;">
             <span style="font-size:13px; font-weight:700; color:#6C3483;">👀 Chế Độ Khán Giả (Spectator): Bạn đang xem trực tiếp trận đấu!</span>
             <span class="tag" style="background:#8E44AD; color:#FFF;">LIVE 🔴</span>
           </div>`
        : '';

      if (r.gameType === 'tictactoe') {
        stopArcadeLoop();
        renderOnlineTicTacToe(container, r, myPlayerIdx, isSpectator, spectatorBanner);
      } else if (r.gameType === 'chess') {
        stopArcadeLoop();
        renderOnlineChess(container, r, myPlayerIdx, isSpectator, spectatorBanner);
      } else if (r.gameType === 'quiz') {
        stopArcadeLoop();
        renderOnlineBuzzerQuiz(container, r, me, myPlayerIdx, isSpectator, spectatorBanner);
      } else if (r.gameType === 'shooter') {
        renderOnlineSpaceShooter(container, r, myPlayerIdx, isSpectator, spectatorBanner);
      }
      return;
    }

    if (r.status === 'finished') {
      stopArcadeLoop();
      const cat = ARCADE_GAME_CATALOG[r.gameType] || ARCADE_GAME_CATALOG.tictactoe;
      const winnerMember = r.winnerId ? getPlayerDisplay(r.winnerId, r) : null;
      const endReasonText = r.gameType === 'chess' ? formatChessEndReason(r.matchData?.endReason || '') : '';
      container.innerHTML = `
        <div style="text-align:center; background:#FEF9E7; border:3px solid #F39C12; border-radius:14px; padding:20px;">
          <div style="font-size:48px;">${r.isDraw ? '🤝' : '🏆'}</div>
          <h2 style="margin:6px 0; color:#2C3E50;">
            ${r.isDraw ? 'Hòa Nhau! Hoàn Lại 1⭐ Cược' : `Chúc Mừng ${winnerMember ? winnerMember.name : 'Người Thắng'} Chiến Thắng!`}
          </h2>
          <p style="font-size:14px; color:#7F8C8D; margin:4px 0;">Bộ môn: <b>${cat.title}</b>${endReasonText ? ` • <span style="color:#B45309; font-weight:700;">${endReasonText}</span>` : ''}</p>
          <p style="font-size:15px; color:#D35400; font-weight:700;">
            ${r.isDraw ? 'Mỗi người chơi được hoàn lại 1⭐!' : `${winnerMember ? winnerMember.name : 'Người thắng'} ẵm trọn quỹ thưởng +${r.pot}⭐!`}
          </p>
          <div style="display:flex; gap:10px; justify-content:center; margin-top:14px; flex-wrap:wrap;">
            <button class="btn btn-primary" onclick="resetArcadeToIdle()">🔄 Về Sảnh Khu Vui Chơi</button>
            <button class="btn" style="background:#34495E;" onclick="closeArcadeModal()">🚪 Đóng</button>
          </div>
        </div>
      `;
    }
  }

  function renderOnlineTicTacToe(
    container: HTMLElement,
    r: ArcadeRoomState,
    myPlayerIdx: number,
    isSpectator: boolean,
    spectatorBanner: string
  ) {
    const md = r.matchData || {};
    const board = normalizeTicTacToeBoard(md.board);
    const turnIdx = typeof md.turnIdx === 'number' ? md.turnIdx : 0;
    const p0 = r.playerIds[0] ? getPlayerDisplay(r.playerIds[0], r) : { name: 'P1' };
    const p1 = r.playerIds[1] ? getPlayerDisplay(r.playerIds[1], r) : { name: 'P2' };
    const curTurnMember = turnIdx === 0 ? p0 : p1;
    const curMark = turnIdx === 0 ? '❌' : '⭕';
    const isMyTurn = !isSpectator && myPlayerIdx === turnIdx;

    container.innerHTML = `
      ${spectatorBanner}
      <div style="text-align:center;">
        <div style="display:flex; justify-content:space-between; align-items:center; background:#EBF5FB; padding:8px 12px; border-radius:10px; border:2px solid #2C3E50; margin-bottom:10px; flex-wrap:wrap; gap:6px;">
          <span>❌ <b>${p0.name}</b> ${myPlayerIdx === 0 ? '(Bạn)' : ''} vs ⭕ <b>${p1.name}</b> ${myPlayerIdx === 1 ? '(Bạn)' : ''}</span>
          <span class="points-pill">🏆 Quỹ thưởng: ${r.pot}⭐</span>
        </div>
        <div style="font-size:15px; font-weight:700; margin-bottom:10px; padding:6px 12px; border-radius:8px; display:inline-block; background:${isMyTurn ? '#EAFAF1' : '#FEF9E7'}; border:2px solid ${(ARCADE_PLAYER_THEMES[turnIdx] || ARCADE_PLAYER_THEMES[0]).color}; color:${(ARCADE_PLAYER_THEMES[turnIdx] || ARCADE_PLAYER_THEMES[0]).color};">
          ${isMyTurn ? `👉 Tới lượt CỦA BẠN (${curMark})! Hãy bấm chọn 1 ô trống:` : `⏳ Đang chờ lượt của ${curTurnMember.name} (${curMark})...`}
        </div>
        <div style="display:grid; grid-template-columns:repeat(3, 88px); gap:8px; justify-content:center; margin:0 auto 14px auto;">
          ${board
            .map((cell: string, i: number) => {
              const canClick = isMyTurn && !cell;
              return `
                <button type="button" onclick="playOnlineTicTacToeCell(${i})" ${!canClick ? 'disabled' : ''}
                  style="width:88px; height:88px; font-size:38px; border:3px solid #2C3E50; border-radius:12px; background:${cell ? '#F8F9F9' : canClick ? '#FFF' : '#F2F4F4'}; cursor:${canClick ? 'pointer' : 'default'}; box-shadow:0 3px 0 #2C3E50;">
                  ${cell || ''}
                </button>`;
            })
            .join('')}
        </div>
        <div style="display:flex; justify-content:center; gap:8px;">
          ${!isSpectator ? `<button class="btn btn-sm" style="background:#95A5A6;" onclick="forfeitOnlineMatch()">🏳️ Nhận Thua / Hủy Trận</button>` : ''}
        </div>
      </div>
    `;
  }

  function playOnlineTicTacToeCell(idx: number) {
    const mySid = getMySessionId();
    const r = arcadeRoomState;
    if (!r || r.status !== 'playing' || r.gameType !== 'tictactoe') return;
    const myPlayerIdx = r.playerIds.indexOf(mySid);
    const md = r.matchData || {};
    const board = normalizeTicTacToeBoard(md.board);
    const turnIdx = typeof md.turnIdx === 'number' ? md.turnIdx : 0;
    if (myPlayerIdx === -1 || myPlayerIdx !== turnIdx || board[idx]) return;

    deps.playClick();
    const nextBoard = [...board];
    nextBoard[idx] = turnIdx === 0 ? '❌' : '⭕';

    const wins = [
      [0, 1, 2], [3, 4, 5], [6, 7, 8],
      [0, 3, 6], [1, 4, 7], [2, 5, 8],
      [0, 4, 8], [2, 4, 6]
    ];
    const hasWon = wins.some(([a, b, c]) => nextBoard[a] && nextBoard[a] === nextBoard[b] && nextBoard[a] === nextBoard[c]);
    if (hasWon) {
      r.matchData = { ...md, board: nextBoard, turnIdx };
      return finishOnlineArcadeMatch(r.playerIds[turnIdx], false);
    }
    if (nextBoard.every((cell) => Boolean(cell))) {
      r.matchData = { ...md, board: nextBoard, turnIdx };
      return finishOnlineArcadeMatch(null, true);
    }

    pushArcadeRoomToFirebase({
      ...r,
      matchData: { board: nextBoard, turnIdx: 1 - turnIdx },
      updatedAt: Date.now()
    });
    renderArcadeLobby();
  }

  function forfeitOnlineMatch() {
    const mySid = getMySessionId();
    const r = arcadeRoomState;
    if (!r || r.status !== 'playing') return;
    const myIdx = r.playerIds.indexOf(mySid);
    if (myIdx === -1) return;
    const otherWinnerId = r.playerIds.find((id) => id !== mySid) || null;
    finishOnlineArcadeMatch(otherWinnerId, !otherWinnerId);
  }

  function renderOnlineBuzzerQuiz(
    container: HTMLElement,
    r: ArcadeRoomState,
    _me: Member,
    myPlayerIdx: number,
    isSpectator: boolean,
    spectatorBanner: string
  ) {
    const md = r.matchData || {};
    const questions = Array.isArray(md.questions) ? md.questions : [];
    const scores = r.playerIds.map((_, idx) => Number((md.scores && md.scores[idx]) || 0));
    const qIdx = typeof md.qIdx === 'number' ? md.qIdx : 0;
    const buzzIdx = typeof md.buzzedPlayerIdx === 'number' && md.buzzedPlayerIdx >= 0 ? md.buzzedPlayerIdx : -1;
    const players = r.playerIds.map((id) => getPlayerDisplay(id, r));
    const myDisplayName = getMyDisplayName();

    if (qIdx >= questions.length || questions.length === 0) {
      const maxScore = scores.length > 0 ? Math.max(...scores) : 0;
      const topIndices = scores.map((s: number, i: number) => (s === maxScore ? i : -1)).filter((i: number) => i !== -1);
      if (topIndices.length > 1 || topIndices.length === 0) return finishOnlineArcadeMatch(null, true);
      return finishOnlineArcadeMatch(r.playerIds[topIndices[0]], false);
    }

    const qObj = questions[qIdx];
    const letters = ['A', 'B', 'C', 'D'];
    const scoreBarHtml = players
      .map(
        (p, i) =>
          `<div style="background:${(ARCADE_PLAYER_THEMES[i] || ARCADE_PLAYER_THEMES[0]).color}; color:#FFF; padding:4px 10px; border-radius:8px; font-size:12px; font-weight:700;">${p.name}: ${scores[i]}đ</div>`
      )
      .join('');

    let actionAreaHtml = '';
    if (buzzIdx < 0 || buzzIdx >= players.length) {
      const myTheme = ARCADE_PLAYER_THEMES[myPlayerIdx] || ARCADE_PLAYER_THEMES[0];
      actionAreaHtml = !isSpectator
        ? `<div style="margin-top:12px; text-align:center;">
             <button type="button" class="btn" style="background:${myTheme.color}; padding:14px 24px; font-size:16px; width:100%;" onclick="buzzOnlinePlayerIn()">
               🔔 BẤM CHUÔNG GIÀNH QUYỀN TRẢ LỜI! (${myDisplayName})
             </button>
           </div>`
        : `<div style="margin-top:10px; text-align:center; font-size:13px; color:#7F8C8D; font-weight:700;">⏳ Đang chờ người chơi bấm chuông...</div>`;
    } else {
      const buzzedPlayer = players[buzzIdx];
      const isMyBuzz = !isSpectator && buzzIdx === myPlayerIdx;
      actionAreaHtml = isMyBuzz
        ? `<div style="margin-top:10px; padding:10px; background:#FEF9E7; border:2px solid #F39C12; border-radius:10px;">
             <div style="font-weight:700; color:#D35400; margin-bottom:8px;">⚡ Bạn đã giành quyền trả lời! Hãy chọn đáp án:</div>
             <div style="display:grid; grid-template-columns:repeat(2, 1fr); gap:8px;">
               ${qObj.opts
                 .map(
                   (opt: string, idx: number) => `
                   <button type="button" class="btn btn-accent" style="white-space:normal; text-align:left;" onclick="answerOnlineBuzzerQuestion(${idx})">
                     <b>${letters[idx]}.</b>&nbsp;${opt}
                   </button>`
                 )
                 .join('')}
             </div>
           </div>`
        : `<div style="margin-top:10px; padding:10px; background:#FEF9E7; border:2px solid #F39C12; border-radius:10px; text-align:center; font-weight:700; color:#D35400;">
             ⚡ <b>${buzzedPlayer?.name || 'Người chơi'}</b> đã bấm chuông nhanh nhất và đang chọn đáp án...
           </div>`;
    }

    container.innerHTML = `
      ${spectatorBanner}
      <div>
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:10px;">
          <div style="display:flex; gap:6px; flex-wrap:wrap;">${scoreBarHtml}</div>
          <span class="points-pill">🏆 Quỹ thưởng: ${r.pot}⭐</span>
        </div>
        <div style="background:#FFF; border:2.5px solid #2C3E50; border-radius:12px; padding:12px;">
          <div class="tag" style="margin-bottom:6px;">Câu ${qIdx + 1} / ${questions.length}</div>
          <div style="font-size:15px; font-weight:700; color:#2C3E50;">${qObj.q}</div>
          <div style="margin-top:8px; font-size:13px; color:#555;">${qObj.opts.map((o: string, i: number) => `<div><b>${letters[i]}.</b> ${o}</div>`).join('')}</div>
          ${actionAreaHtml}
        </div>
      </div>
    `;
  }

  function buzzOnlinePlayerIn() {
    const mySid = getMySessionId();
    const r = arcadeRoomState;
    if (!r || r.status !== 'playing' || r.gameType !== 'quiz') return;
    const myPlayerIdx = r.playerIds.indexOf(mySid);
    const md = r.matchData || {};
    const curBuzz = typeof md.buzzedPlayerIdx === 'number' ? md.buzzedPlayerIdx : -1;
    if (myPlayerIdx === -1 || curBuzz >= 0) return;

    deps.playTone(880, 'square', 0.12, 0.08);
    pushArcadeRoomToFirebase({
      ...r,
      matchData: { ...md, buzzedPlayerIdx: myPlayerIdx },
      updatedAt: Date.now()
    });
    renderArcadeLobby();
  }

  function answerOnlineBuzzerQuestion(optIdx: number) {
    const mySid = getMySessionId();
    const myDisplayName = getMyDisplayName();
    const r = arcadeRoomState;
    if (!r || r.status !== 'playing' || r.gameType !== 'quiz') return;
    const myPlayerIdx = r.playerIds.indexOf(mySid);
    const md = r.matchData || {};
    const curBuzz = typeof md.buzzedPlayerIdx === 'number' ? md.buzzedPlayerIdx : -1;
    if (myPlayerIdx === -1 || curBuzz !== myPlayerIdx) return;

    const qIdx = typeof md.qIdx === 'number' ? md.qIdx : 0;
    const questions = Array.isArray(md.questions) ? md.questions : [];
    const qObj = questions[qIdx];
    if (!qObj) return;
    const nextScores = r.playerIds.map((_, idx) => Number((md.scores && md.scores[idx]) || 0));
    if (optIdx === qObj.ans) {
      nextScores[myPlayerIdx] += 1;
      deps.playCoin();
      deps.showToast(`✅ ${myDisplayName} trả lời đúng (+1 điểm)!`);
    } else {
      nextScores[myPlayerIdx] = Math.max(0, nextScores[myPlayerIdx] - 1);
      deps.playError();
      deps.showToast(`❌ ${myDisplayName} trả lời sai (-1 điểm)!`);
    }

    pushArcadeRoomToFirebase({
      ...r,
      matchData: { ...md, scores: nextScores, qIdx: qIdx + 1, buzzedPlayerIdx: -1 },
      updatedAt: Date.now()
    });
    renderArcadeLobby();
  }

  function renderOnlineSpaceShooter(
    container: HTMLElement,
    r: ArcadeRoomState,
    myPlayerIdx: number,
    isSpectator: boolean,
    spectatorBanner: string
  ) {
    const md = r.matchData;
    const hudChips = md.ships
      .map(
        (s: any) => `
      <div style="background:rgba(255,255,255,0.12); border:1.5px solid ${s.color}; color:#FFF; padding:3px 9px; border-radius:999px; font-size:12px; font-weight:700; display:inline-flex; align-items:center; gap:5px;">
        <span style="width:10px; height:10px; border-radius:50%; background:${s.color}; display:inline-block;"></span>
        <span>${s.name}:</span>
        <span>${s.hp > 0 ? '❤️'.repeat(s.hp) : '💥 Bị hạ'}</span>
      </div>`
      )
      .join('');

    container.innerHTML = `
      ${spectatorBanner}
      <div style="text-align:center;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:6px; flex-wrap:wrap; gap:6px;">
          <span style="font-size:14px; font-weight:700; color:#2C3E50;">🚀 Đấu Trường Vũ Trụ (5 ❤️ • Khiên & Đạn Đôi)</span>
          <span class="points-pill">🏆 Quỹ thưởng: ${r.pot}⭐</span>
        </div>
        <div style="background:#141E30; padding:6px 8px; border-radius:10px 10px 0 0; display:flex; justify-content:center; gap:8px; flex-wrap:wrap; border:3px solid #2C3E50; border-bottom:none;">
          ${hudChips}
        </div>
        <canvas id="arcade-shooter-canvas" width="${md.W}" height="${md.H}" style="width:100%; max-width:${md.W}px; background:#070B19; border:3px solid #2C3E50; border-radius:0 0 12px 12px; display:block; margin:0 auto;"></canvas>
        ${
          !isSpectator
            ? `<div style="display:grid; grid-template-columns:1fr 1.3fr; gap:8px; margin-top:10px;">
                 <button type="button" class="btn" style="background:#34495E; padding:13px 10px; font-size:14px;"
                   onmousedown="dashOnlineArcadeShip()" ontouchstart="event.preventDefault(); dashOnlineArcadeShip();">
                   ⚡ LƯỚT TĂNG TỐC (Phím W/↑)
                 </button>
                 <button type="button" class="btn" style="background:${ARCADE_PLAYER_THEMES[myPlayerIdx].color}; padding:13px 12px; font-size:14px;"
                   onmousedown="fireOnlineArcadeShip()" ontouchstart="event.preventDefault(); fireOnlineArcadeShip();">
                   🔥 BẮN LASER & ĐỔI HƯỚNG (Space)
                 </button>
               </div>
               <div style="margin-top:6px;">
                 <button type="button" class="btn btn-sm" style="background:#7F8C8D; font-size:11px;" onclick="forfeitOnlineMatch()">🏳️ Thoát / Nhận Thua</button>
               </div>`
            : `<div style="margin-top:8px; font-size:12.5px; color:#6C3483; font-weight:700;">👀 Bạn đang theo dõi trực tiếp trận chiến vũ trụ!</div>`
        }
      </div>
    `;
    runOnlineSpaceShooterLoop();
  }

  function dashOnlineArcadeShip() {
    const mySid = getMySessionId();
    const r = arcadeRoomState;
    if (!r || r.status !== 'playing' || r.gameType !== 'shooter') return;
    const myPlayerIdx = r.playerIds.indexOf(mySid);
    if (myPlayerIdx === -1) return;
    const md = r.matchData;
    const s = md.ships[myPlayerIdx];
    if (!s || s.hp <= 0 || (s.dashCooldown || 0) > 0) return;

    deps.playTone(340, 'triangle', 0.1, 0.06);
    s.vx = Math.cos(s.angle) * 6.2;
    s.vy = Math.sin(s.angle) * 6.2;
    s.dashCooldown = 45;
    s.fireSeq = (s.fireSeq || 0) + 1;
    s.lastBullet = null;
    for (let i = 0; i < 8; i++) {
      md.particles.push({
        x: s.x - Math.cos(s.angle) * 14,
        y: s.y - Math.sin(s.angle) * 14,
        vx: (Math.random() - 0.5) * 2.5 - Math.cos(s.angle) * 2,
        vy: (Math.random() - 0.5) * 2.5 - Math.sin(s.angle) * 2,
        color: '#5DADE2',
        life: 18
      });
    }
    pushArcadeRoomToFirebase({ ...r, matchData: md, updatedAt: Date.now() });
  }

  function fireOnlineArcadeShip() {
    const mySid = getMySessionId();
    const r = arcadeRoomState;
    if (!r || r.status !== 'playing' || r.gameType !== 'shooter') return;
    const myPlayerIdx = r.playerIds.indexOf(mySid);
    if (myPlayerIdx === -1) return;
    const md = r.matchData;
    const s = md.ships[myPlayerIdx];
    if (!s || s.hp <= 0 || s.cooldown > 0) return;

    deps.playTone(680, 'square', 0.08, 0.06);
    s.vx = Math.cos(s.angle) * 3.8;
    s.vy = Math.sin(s.angle) * 3.8;
    s.rotDir *= -1;
    s.cooldown = (s.rapidFire || 0) > 0 ? 9 : 15;
    s.fireSeq = (s.fireSeq || 0) + 1;

    const bulletObj = {
      ownerIdx: myPlayerIdx,
      color: s.color,
      x: s.x + Math.cos(s.angle) * 22,
      y: s.y + Math.sin(s.angle) * 22,
      vx: Math.cos(s.angle) * 7.2,
      vy: Math.sin(s.angle) * 7.2,
      life: 80
    };
    md.bullets.push(bulletObj);
    s.lastBullet = bulletObj;

    if ((s.rapidFire || 0) > 0) {
      const spread = 0.16;
      md.bullets.push({
        ownerIdx: myPlayerIdx,
        color: '#FFE66D',
        x: s.x + Math.cos(s.angle + spread) * 22,
        y: s.y + Math.sin(s.angle + spread) * 22,
        vx: Math.cos(s.angle + spread) * 7.2,
        vy: Math.sin(s.angle + spread) * 7.2,
        life: 75
      });
    }

    if (Date.now() - arcadeLastSyncedShootAt > 120) {
      arcadeLastSyncedShootAt = Date.now();
      pushArcadeRoomToFirebase({ ...r, matchData: md, updatedAt: Date.now() });
    }
  }

  function handleArcadeKeyPress(k: string) {
    const r = arcadeRoomState;
    if (!r || r.status !== 'playing') return;
    if (k === 'w' || k === 'arrowup') {
      if (r.gameType === 'shooter') dashOnlineArcadeShip();
      return;
    }
    if (k === ' ' || k === 'q' || k === 'p' || k === 'z' || k === 'm') {
      if (r.gameType === 'quiz') buzzOnlinePlayerIn();
      else if (r.gameType === 'shooter') fireOnlineArcadeShip();
    }
  }

  function runOnlineSpaceShooterLoop() {
    stopArcadeLoop();
    let matchFinishedTriggered = false;

    function spawnExplosion(md: any, x: number, y: number, color: string, count = 14) {
      if (!md.particles) md.particles = [];
      for (let i = 0; i < count; i++) {
        const a = (Math.PI * 2 * i) / count + Math.random() * 0.4;
        const spd = 1.2 + Math.random() * 3.2;
        md.particles.push({
          x,
          y,
          vx: Math.cos(a) * spd,
          vy: Math.sin(a) * spd,
          color,
          life: 22 + Math.floor(Math.random() * 12)
        });
      }
    }

    function step() {
      const r = arcadeRoomState;
      if (!r || r.status !== 'playing' || r.gameType !== 'shooter') return;
      const sc = document.getElementById('arcade-shooter-canvas') as HTMLCanvasElement | null;
      if (!sc) return;
      const sctx = sc.getContext('2d');
      if (!sctx) return;
      const md = r.matchData;
      if (!Array.isArray(md.ships)) md.ships = [];
      if (!Array.isArray(md.bullets)) md.bullets = [];
      if (!Array.isArray(md.asteroids)) md.asteroids = [];
      if (!Array.isArray(md.powerups)) md.powerups = [];
      if (!Array.isArray(md.particles)) md.particles = [];

      const bgGrad = sctx.createRadialGradient(md.W * 0.5, md.H * 0.5, 20, md.W * 0.5, md.H * 0.5, md.W * 0.7);
      bgGrad.addColorStop(0, '#1B263B');
      bgGrad.addColorStop(1, '#070B19');
      sctx.fillStyle = bgGrad;
      sctx.fillRect(0, 0, md.W, md.H);

      const nowT = Date.now() / 400;
      for (let i = 0; i < 36; i++) {
        const alpha = 0.25 + 0.55 * Math.abs(Math.sin(nowT + i));
        sctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
        sctx.fillRect((i * 83) % md.W, (i * 47) % md.H, i % 3 === 0 ? 2.5 : 1.5, i % 3 === 0 ? 2.5 : 1.5);
      }

      md.powerups.forEach((pw: any) => {
        if (!pw.active) {
          pw.respawn = (pw.respawn || 0) - 1;
          if (pw.respawn <= 0) {
            pw.active = true;
            pw.type = pw.type === 'shield' ? 'rapid' : 'shield';
          }
          return;
        }
        const pulse = Math.sin(Date.now() / 180) * 3;
        sctx.save();
        sctx.translate(pw.x, pw.y);
        sctx.fillStyle = pw.type === 'shield' ? 'rgba(52, 152, 219, 0.28)' : 'rgba(241, 196, 15, 0.28)';
        sctx.beginPath();
        sctx.arc(0, 0, 18 + pulse, 0, Math.PI * 2);
        sctx.fill();
        sctx.font = '18px Arial';
        sctx.textAlign = 'center';
        sctx.textBaseline = 'middle';
        sctx.fillText(pw.type === 'shield' ? '🛡️' : '⚡', 0, 0);
        sctx.restore();
      });

      md.asteroids.forEach((ast: any) => {
        ast.x += ast.vx;
        ast.y += ast.vy;
        ast.rot = (ast.rot || 0) + 0.015;
        if (ast.x < ast.r + 10 || ast.x > md.W - ast.r - 10) ast.vx *= -1;
        if (ast.y < ast.r + 10 || ast.y > md.H - ast.r - 10) ast.vy *= -1;

        sctx.save();
        sctx.translate(ast.x, ast.y);
        sctx.rotate(ast.rot);
        sctx.fillStyle = '#5D6D7E';
        sctx.strokeStyle = '#AEB6BF';
        sctx.lineWidth = 2;
        sctx.beginPath();
        for (let k = 0; k < 8; k++) {
          const ang = (Math.PI * 2 * k) / 8;
          const rad = ast.r * (k % 2 === 0 ? 1 : 0.82);
          if (k === 0) sctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
          else sctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
        }
        sctx.closePath();
        sctx.fill();
        sctx.stroke();
        sctx.restore();
      });

      md.ships.forEach((s: any) => {
        if (s.hp <= 0) return;
        s.angle += 0.052 * s.rotDir;
        s.x += s.vx;
        s.y += s.vy;
        s.vx *= 0.962;
        s.vy *= 0.962;
        if (s.cooldown > 0) s.cooldown--;
        if ((s.dashCooldown || 0) > 0) s.dashCooldown--;
        if ((s.shield || 0) > 0) s.shield--;
        if ((s.rapidFire || 0) > 0) s.rapidFire--;

        if (s.x < 24) { s.x = 24; s.vx *= -0.8; }
        if (s.x > md.W - 24) { s.x = md.W - 24; s.vx *= -0.8; }
        if (s.y < 24) { s.y = 24; s.vy *= -0.8; }
        if (s.y > md.H - 24) { s.y = md.H - 24; s.vy *= -0.8; }

        md.asteroids.forEach((ast: any) => {
          const dist = Math.hypot(s.x - ast.x, s.y - ast.y);
          if (dist < ast.r + 16 && dist > 0) {
            const nx = (s.x - ast.x) / dist;
            const ny = (s.y - ast.y) / dist;
            s.x = ast.x + nx * (ast.r + 17);
            s.y = ast.y + ny * (ast.r + 17);
            s.vx = nx * 2.5;
            s.vy = ny * 2.5;
          }
        });

        md.powerups.forEach((pw: any) => {
          if (pw.active && Math.hypot(s.x - pw.x, s.y - pw.y) < 28) {
            pw.active = false;
            pw.respawn = 360;
            if (pw.type === 'shield') s.shield = 300;
            else s.rapidFire = 300;
            deps.playCoin();
            spawnExplosion(md, pw.x, pw.y, '#FFE66D', 10);
          }
        });

        sctx.save();
        sctx.strokeStyle = 'rgba(255,255,255,0.22)';
        sctx.setLineDash([4, 4]);
        sctx.beginPath();
        sctx.moveTo(s.x, s.y);
        sctx.lineTo(s.x + Math.cos(s.angle) * 44, s.y + Math.sin(s.angle) * 44);
        sctx.stroke();
        sctx.setLineDash([]);

        sctx.translate(s.x, s.y);
        sctx.rotate(s.angle);
        if (Math.hypot(s.vx, s.vy) > 0.8) {
          sctx.fillStyle = '#F39C12';
          sctx.beginPath();
          sctx.moveTo(-10, -5);
          sctx.lineTo(-22 - Math.random() * 6, 0);
          sctx.lineTo(-10, 5);
          sctx.closePath();
          sctx.fill();
        }
        sctx.fillStyle = s.color;
        sctx.strokeStyle = '#FFF';
        sctx.lineWidth = 2.2;
        sctx.beginPath();
        sctx.moveTo(20, 0);
        sctx.lineTo(-12, -13);
        sctx.lineTo(-7, 0);
        sctx.lineTo(-12, 13);
        sctx.closePath();
        sctx.fill();
        sctx.stroke();
        sctx.fillStyle = '#AED6F1';
        sctx.beginPath();
        sctx.arc(3, 0, 4.5, 0, Math.PI * 2);
        sctx.fill();
        sctx.restore();

        if ((s.shield || 0) > 0) {
          sctx.save();
          sctx.strokeStyle = '#5DADE2';
          sctx.lineWidth = 2.5;
          sctx.beginPath();
          sctx.arc(s.x, s.y, 24, 0, Math.PI * 2);
          sctx.stroke();
          sctx.restore();
        }

        sctx.fillStyle = '#FFF';
        sctx.font = 'bold 11px Fredoka, sans-serif';
        sctx.textAlign = 'center';
        sctx.fillText(`${s.name} ${'❤️'.repeat(s.hp)}`, s.x, s.y - 24);
      });

      for (let i = md.bullets.length - 1; i >= 0; i--) {
        const b = md.bullets[i];
        b.x += b.vx;
        b.y += b.vy;
        b.life--;

        sctx.save();
        sctx.fillStyle = b.color;
        sctx.shadowColor = b.color;
        sctx.shadowBlur = 8;
        sctx.beginPath();
        sctx.arc(b.x, b.y, 5, 0, Math.PI * 2);
        sctx.fill();
        sctx.restore();

        let hit = false;
        md.asteroids.forEach((ast: any) => {
          if (!hit && Math.hypot(b.x - ast.x, b.y - ast.y) < ast.r + 4) {
            hit = true;
            spawnExplosion(md, b.x, b.y, '#BDC3C7', 6);
          }
        });

        if (!hit) {
          md.ships.forEach((target: any, tIdx: number) => {
            if (tIdx !== b.ownerIdx && target.hp > 0 && Math.hypot(b.x - target.x, b.y - target.y) < 20) {
              hit = true;
              if ((target.shield || 0) > 0) {
                target.shield = 0;
                deps.playClick();
                spawnExplosion(md, target.x, target.y, '#5DADE2', 12);
              } else {
                target.hp -= 1;
                deps.playError();
                spawnExplosion(md, target.x, target.y, target.color, target.hp <= 0 ? 24 : 10);
              }
            }
          });
        }

        if (hit || b.life <= 0 || b.x < 0 || b.x > md.W || b.y < 0 || b.y > md.H) {
          md.bullets.splice(i, 1);
        }
      }

      for (let i = md.particles.length - 1; i >= 0; i--) {
        const pt = md.particles[i];
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.life--;
        sctx.fillStyle = pt.color;
        sctx.globalAlpha = Math.max(0, pt.life / 30);
        sctx.beginPath();
        sctx.arc(pt.x, pt.y, 3, 0, Math.PI * 2);
        sctx.fill();
        sctx.globalAlpha = 1;
        if (pt.life <= 0) md.particles.splice(i, 1);
      }

      const aliveShips = md.ships.filter((s: any) => s.hp > 0);
      if (aliveShips.length <= 1 && !matchFinishedTriggered) {
        matchFinishedTriggered = true;
        const mySid = getMySessionId();
        if (r.hostId === mySid || r.playerIds.includes(mySid)) {
          const winnerId = aliveShips[0] ? aliveShips[0].memberId : null;
          finishOnlineArcadeMatch(winnerId, !winnerId);
        }
        return;
      }

      arcadeAnimFrameId = requestAnimationFrame(step);
    }
    arcadeAnimFrameId = requestAnimationFrame(step);
  }

  // =========================================================================
  // CHESS (CỜ VUA): SHARED HELPERS, SOLO VS AI & 2P ONLINE
  // =========================================================================

  function hashChessPos(st: Pick<ChessGameState, 'boardStr' | 'turn' | 'castling' | 'ep'>): string {
    const key = getPositionKey(st);
    let h1 = 2166136261;
    for (let i = 0; i < key.length; i++) {
      h1 ^= key.charCodeAt(i);
      h1 = Math.imul(h1, 16777619);
    }
    return (h1 >>> 0).toString(36);
  }

  function parsePosHashesToMap(posHashes: string): Record<string, number> {
    const map: Record<string, number> = {};
    if (!posHashes) return map;
    posHashes.split(',').forEach((h) => {
      if (!h) return;
      map[h] = (map[h] || 0) + 1;
    });
    return map;
  }

  function formatChessEndReason(reason: string): string {
    switch (reason) {
      case 'checkmate': return 'Chiếu bí (Checkmate)';
      case 'stalemate': return 'Hòa thế cờ bí (Stalemate)';
      case '50_move': return 'Hòa luật 50 nước';
      case 'insufficient_material': return 'Hòa do không đủ quân chiếu bí';
      case 'repetition': return 'Hòa do lặp lại thế cờ 3 lần';
      case 'draw_agreed': return 'Hai bên thỏa thuận hòa';
      case 'resign': return 'Xin thua';
      default: return '';
    }
  }

  function getDifficultyMeta(diff: ChessDifficulty): { label: string; badgeBg: string; desc: string } {
    if (diff === 'easy') {
      return {
        label: '🟢 Dễ (Tập sự)',
        badgeBg: '#27AE60',
        desc: 'Phù hợp cho bé mới làm quen luật cờ và luyện nước đi cơ bản.'
      };
    }
    if (diff === 'hard') {
      return {
        label: '🔴 Khó (Cao thủ)',
        badgeBg: '#C0392B',
        desc: 'Máy tính toán sâu 3 nước + chiến thuật bắt quân, thử thách trí tuệ!'
      };
    }
    return {
      label: '🟡 Trung bình (Khá)',
      badgeBg: '#D97706',
      desc: 'Cân bằng, biết phòng thủ và chớp cơ hội ăn quân khi sơ hở.'
    };
  }

  function renderCapturedStrip(chars: string): string {
    if (!chars) return '<span style="opacity:0.45; font-size:11px;">Chưa ăn quân</span>';
    const order: Record<string, number> = { q: 1, r: 2, b: 3, n: 4, p: 5 };
    const sorted = chars
      .split('')
      .sort((a, b) => (order[a.toLowerCase()] || 9) - (order[b.toLowerCase()] || 9));
    return sorted
      .map(
        (c) =>
          `<span style="display:inline-flex; width:19px; height:19px; align-items:center; justify-content:center; vertical-align:middle;">${getChessPieceSvg(c)}</span>`
      )
      .join('');
  }

  function renderMoveHistoryHtml(movesLog: string): string {
    const tokens = movesLog ? movesLog.split(',').filter(Boolean) : [];
    if (tokens.length === 0) {
      return '<div style="font-size:11.5px; color:#64748B; font-style:italic;">Chưa có nước đi nào. Quân Trắng đi trước!</div>';
    }
    const pairs: string[] = [];
    for (let i = 0; i < tokens.length; i += 2) {
      const moveNo = Math.floor(i / 2) + 1;
      const wMove = tokens[i] || '';
      const bMove = tokens[i + 1] || '';
      pairs.push(
        `<span style="display:inline-block; background:#F1F5F9; border:1px solid #CBD5E1; border-radius:6px; padding:2px 6px; font-size:11px; color:#1E293B; margin:2px;"><b>${moveNo}.</b> ${wMove}${bMove ? ` ${bMove}` : ''}</span>`
      );
    }
    return pairs.slice(-14).join('');
  }

  function renderChessBoardHtml(opts: {
    game: ChessGameState;
    flipped: boolean;
    selectedSq: number;
    canInteract: boolean;
    interactColor: ChessColor | null;
    pendingPromo: { from: number; to: number } | null;
  }): string {
    const { game, flipped, selectedSq, canInteract, interactColor, pendingPromo } = opts;
    const board = game.boardStr.split('');
    const legalForSelected =
      canInteract && selectedSq >= 0 && !pendingPromo ? getLegalMovesFrom(game, selectedSq) : [];
    const legalTargets = new Map<number, ChessMove>();
    legalForSelected.forEach((m) => {
      if (!legalTargets.has(m.to)) legalTargets.set(m.to, m);
    });

    const checkColor: ChessColor | null = isInCheck(board, game.turn) ? game.turn : null;
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    let squaresHtml = '';

    for (let vr = 0; vr < 8; vr++) {
      for (let vc = 0; vc < 8; vc++) {
        const r = flipped ? 7 - vr : vr;
        const c = flipped ? 7 - vc : vc;
        const sq = r * 8 + c;
        const isLight = (r + c) % 2 === 0;
        const piece = board[sq];
        const pColor = getPieceColor(piece);
        const pType = getPieceType(piece);
        const isSelected = sq === selectedSq;
        const isLast = sq === game.lastFrom || sq === game.lastTo;
        const targetMove = legalTargets.get(sq);
        const isKingChecked = checkColor !== null && pType === 'k' && pColor === checkColor;

        let bg = isLight ? '#F0D9B5' : '#B58863';
        if (isLast) bg = isLight ? '#F6F682' : '#BBCB44';
        if (isSelected) bg = '#BACA44';
        if (isKingChecked) {
          bg = 'radial-gradient(circle, #EF4444 0%, #B91C1C 72%, #7F1D1D 100%)';
        }

        const isClickable =
          canInteract &&
          !pendingPromo &&
          (Boolean(targetMove) || (piece !== '.' && pColor === interactColor && game.turn === interactColor));

        const coordColor = isLight ? '#7C5A3C' : '#F3E5CF';
        const rankLabel = vc === 0 ? `<span style="position:absolute; top:2px; left:3px; font-size:9px; font-weight:700; color:${coordColor}; pointer-events:none; line-height:1;">${8 - r}</span>` : '';
        const fileLabel = vr === 7 ? `<span style="position:absolute; bottom:1px; right:3px; font-size:9px; font-weight:700; color:${coordColor}; pointer-events:none; line-height:1;">${files[c]}</span>` : '';

        let hintOverlay = '';
        if (targetMove) {
          if (piece !== '.' || targetMove.isEp) {
            hintOverlay = `<span style="position:absolute; inset:3px; border:3.5px solid rgba(22,163,74,0.72); border-radius:50%; pointer-events:none;"></span>`;
          } else {
            hintOverlay = `<span style="position:absolute; width:28%; height:28%; border-radius:50%; background:rgba(22,163,74,0.58); pointer-events:none;"></span>`;
          }
        }

        squaresHtml += `
          <button type="button" onclick="clickChessSquare(${sq})" ${!isClickable ? 'disabled' : ''}
            style="position:relative; width:100%; aspect-ratio:1/1; border:none; padding:0; margin:0; background:${bg}; display:flex; align-items:center; justify-content:center; cursor:${isClickable ? 'pointer' : 'default'}; ${isSelected ? 'box-shadow:inset 0 0 0 3px #15803D;' : ''} overflow:hidden;">
            ${rankLabel}
            ${fileLabel}
            ${hintOverlay}
            ${piece !== '.' ? getChessPieceSvg(piece) : ''}
          </button>
        `;
      }
    }

    const promoColor = game.turn;
    const promoPieces: Array<{ type: ChessPromoType; label: string }> = [
      { type: 'q', label: 'Hậu' },
      { type: 'r', label: 'Xe' },
      { type: 'b', label: 'Tượng' },
      { type: 'n', label: 'Mã' }
    ];
    const promoOverlay = pendingPromo
      ? `
        <div style="position:absolute; inset:0; background:rgba(15,23,42,0.72); display:flex; align-items:center; justify-content:center; z-index:5; padding:10px;">
          <div style="background:#FFF; border:3px solid #D97706; border-radius:14px; padding:12px 14px; text-align:center; max-width:300px; width:100%; box-shadow:0 12px 24px rgba(0,0,0,0.4);">
            <div style="font-weight:800; font-size:14px; color:#1E293B; margin-bottom:8px;">👑 Chọn quân Phong Cấp:</div>
            <div style="display:grid; grid-template-columns:repeat(4,1fr); gap:6px; margin-bottom:8px;">
              ${promoPieces
                .map((p) => {
                  const ch = promoColor === 'w' ? p.type.toUpperCase() : p.type.toLowerCase();
                  return `
                    <button type="button" onclick="confirmChessPromotion('${p.type}')"
                      style="background:#FEF3C7; border:2px solid #D97706; border-radius:10px; padding:6px 4px; cursor:pointer; display:flex; flex-direction:column; align-items:center; gap:2px;">
                      <span style="width:36px; height:36px; display:flex; align-items:center; justify-content:center;">${getChessPieceSvg(ch)}</span>
                      <span style="font-size:11px; font-weight:700; color:#92400E;">${p.label}</span>
                    </button>`;
                })
                .join('')}
            </div>
            <button type="button" class="btn btn-sm" style="background:#64748B;" onclick="confirmChessPromotion('cancel')">Hủy nước đi</button>
          </div>
        </div>
      `
      : '';

    return `
      <div style="position:relative; width:100%; max-width:416px; margin:0 auto; border:4px solid #5D4037; border-radius:8px; overflow:hidden; box-shadow:0 6px 18px rgba(0,0,0,0.22); user-select:none;">
        <div style="display:grid; grid-template-columns:repeat(8, 1fr); width:100%;">
          ${squaresHtml}
        </div>
        ${promoOverlay}
      </div>
    `;
  }

  function openSoloChessSetup() {
    const mySid = getMySessionId();
    const brand = (getLocationsState().familyName || 'B2KS').trim() || 'B2KS';
    if (!isMemberInArcadeZone(mySid)) {
      deps.playError();
      return deps.showToast(`🚶 Bạn cần di chuyển nhân vật đến Khu Vui Chơi ${brand} trước!`);
    }
    deps.playClick();
    clearSoloAiTimer();
    soloChess.phase = 'setup';
    soloChess.aiThinking = false;
    soloChess.pendingPromo = null;
    soloChess.selectedSq = -1;
    renderArcadeLobby();
  }

  function selectSoloChessDifficulty(diff: ChessDifficulty) {
    deps.playClick();
    soloChess.difficulty = diff;
    renderArcadeLobby();
  }

  function selectSoloChessColor(pref: 'w' | 'b' | 'random') {
    deps.playClick();
    soloChess.playerColorPref = pref;
    renderArcadeLobby();
  }

  function startSoloChessMatch() {
    const mySid = getMySessionId();
    const brand = (getLocationsState().familyName || 'B2KS').trim() || 'B2KS';
    if (!isMemberInArcadeZone(mySid)) {
      deps.playError();
      return deps.showToast(`🚶 Bạn cần đứng tại Khu Vui Chơi ${brand} để chơi!`);
    }
    deps.playSuccess();
    clearSoloAiTimer();
    const resolvedColor: ChessColor =
      soloChess.playerColorPref === 'random'
        ? Math.random() < 0.5
          ? 'w'
          : 'b'
        : soloChess.playerColorPref;
    soloChess.phase = 'playing';
    soloChess.playerColor = resolvedColor;
    soloChess.flipped = resolvedColor === 'b';
    soloChess.aiThinking = false;
    soloChess.selectedSq = -1;
    soloChess.pendingPromo = null;
    soloChess.game = createInitialChessState();
    soloChess.undoStack = [];
    soloChess.endReason = null;
    soloChess.winner = null;
    soloChess.isDraw = false;
    renderArcadeLobby();

    if (resolvedColor === 'b') {
      scheduleSoloAiMove();
    }
  }

  function scheduleSoloAiMove() {
    clearSoloAiTimer();
    if (soloChess.phase !== 'playing') return;
    const aiColor: ChessColor = soloChess.playerColor === 'w' ? 'b' : 'w';
    if (soloChess.game.turn !== aiColor) return;
    soloChess.aiThinking = true;

    const delayMs = soloChess.difficulty === 'easy' ? 320 : soloChess.difficulty === 'medium' ? 380 : 420;
    soloAiTimer = window.setTimeout(() => {
      soloAiTimer = null;
      if (soloChess.phase !== 'playing') return;
      const move = pickBestChessMove(soloChess.game, soloChess.difficulty);
      soloChess.aiThinking = false;
      if (!move) {
        finalizeSoloChessIfEnded();
        renderArcadeLobby();
        return;
      }
      soloChess.game = applyChessMove(soloChess.game, move);
      if (move.capturedChar || move.isEp) deps.playCoin();
      else deps.playClick();
      finalizeSoloChessIfEnded();
      renderArcadeLobby();
    }, delayMs);
    renderArcadeLobby();
  }

  function finalizeSoloChessIfEnded(): boolean {
    const res = evaluateChessResult(soloChess.game);
    if (!res.over) return false;
    clearSoloAiTimer();
    soloChess.phase = 'finished';
    soloChess.endReason = res.reason;
    soloChess.winner = res.winner;
    soloChess.isDraw = res.isDraw;
    const me = deps.getCurrentUser();
    const diffLabel = getDifficultyMeta(soloChess.difficulty).label;
    if (res.isDraw) {
      deps.playClick();
      deps.showToast('🤝 Ván Cờ Vua với Máy kết thúc Hòa!');
    } else if (res.winner === soloChess.playerColor) {
      deps.playSuccess();
      deps.triggerSpeechBubble(me, `Checkmate! Beat Chess AI (${diffLabel})! ♟️🏆`, true);
      deps.showToast(`🏆 Xuất sắc! Bạn đã thắng Máy (${diffLabel})!`);
    } else {
      deps.playError();
      deps.showToast(`😅 Máy (${diffLabel}) đã chiếu bí! Thử ván mới nhé!`);
    }
    return true;
  }

  function executeSoloPlayerMove(move: ChessMove) {
    soloChess.undoStack.push(soloChess.game);
    if (soloChess.undoStack.length > 40) soloChess.undoStack.shift();
    soloChess.selectedSq = -1;
    soloChess.pendingPromo = null;
    soloChess.game = applyChessMove(soloChess.game, move);
    if (move.capturedChar || move.isEp) deps.playCoin();
    else deps.playClick();

    const ended = finalizeSoloChessIfEnded();
    renderArcadeLobby();
    if (!ended) {
      scheduleSoloAiMove();
    }
  }

  function undoSoloChessMove() {
    if (soloChess.phase !== 'playing' || soloChess.aiThinking) return;
    if (soloChess.undoStack.length === 0) return;
    deps.playClick();
    clearSoloAiTimer();
    const prev = soloChess.undoStack.pop()!;
    soloChess.game = prev;
    soloChess.selectedSq = -1;
    soloChess.pendingPromo = null;
    soloChess.aiThinking = false;
    renderArcadeLobby();
  }

  function resignSoloChessMatch() {
    if (soloChess.phase !== 'playing') return;
    clearSoloAiTimer();
    deps.playError();
    soloChess.phase = 'finished';
    soloChess.aiThinking = false;
    soloChess.pendingPromo = null;
    soloChess.selectedSq = -1;
    soloChess.endReason = 'resign';
    soloChess.winner = soloChess.playerColor === 'w' ? 'b' : 'w';
    soloChess.isDraw = false;
    renderArcadeLobby();
  }

  function exitSoloChessToLobby() {
    clearSoloAiTimer();
    deps.playClick();
    soloChess.phase = 'off';
    soloChess.aiThinking = false;
    soloChess.pendingPromo = null;
    soloChess.selectedSq = -1;
    renderArcadeLobby();
  }

  function renderSoloChessView(
    container: HTMLElement,
    meInZone: boolean,
    myDisplayName: string,
    waitingOnlineRoom: ArcadeRoomState | null
  ) {
    const onlineNotice = waitingOnlineRoom
      ? `<div style="background:#EBF5FB; border:2px solid #2980B9; border-radius:10px; padding:8px 10px; margin-bottom:10px; display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap; font-size:12px;">
           <span>🎮 Có người đang mở phòng <b>${(ARCADE_GAME_CATALOG[waitingOnlineRoom.gameType] || ARCADE_GAME_CATALOG.chess).shortTitle}</b> Online!</span>
           <button type="button" class="btn btn-sm btn-primary" onclick="exitSoloChessToLobby()">👀 Xem phòng Online</button>
         </div>`
      : '';

    if (soloChess.phase === 'setup') {
      const diffs: ChessDifficulty[] = ['easy', 'medium', 'hard'];
      const diffMeta = getDifficultyMeta(soloChess.difficulty);
      container.innerHTML = `
        ${onlineNotice}
        <div style="background:#FFF8F0; border:2.5px solid #D35400; border-radius:14px; padding:14px;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
            <div>
              <span class="tag" style="background:#D35400; color:#FFF;">1P VS MÁY (0⭐)</span>
              <b style="font-size:16px; color:#7E2F0B; margin-left:6px;">♟️ Cờ Vua Đấu Trí Với Máy</b>
            </div>
            <button type="button" class="btn btn-sm" style="background:#64748B;" onclick="exitSoloChessToLobby()">⬅️ Quay lại</button>
          </div>

          <div style="margin-bottom:12px;">
            <div style="font-weight:700; font-size:13px; color:#2C3E50; margin-bottom:6px;">1️⃣ Chọn độ khó của Máy:</div>
            <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(150px, 1fr)); gap:8px;">
              ${diffs
                .map((d) => {
                  const meta = getDifficultyMeta(d);
                  const active = soloChess.difficulty === d;
                  return `
                    <button type="button" onclick="selectSoloChessDifficulty('${d}')"
                      style="text-align:left; padding:10px; border-radius:10px; cursor:pointer; border:2.5px solid ${active ? meta.badgeBg : '#CBD5E1'}; background:${active ? '#FEF9E7' : '#FFF'}; box-shadow:${active ? '0 3px 0 ' + meta.badgeBg : 'none'};">
                      <div style="font-weight:800; font-size:13.5px; color:#1E293B;">${meta.label}</div>
                      <div style="font-size:11.5px; color:#475569; margin-top:3px; line-height:1.35;">${meta.desc}</div>
                    </button>`;
                })
                .join('')}
            </div>
          </div>

          <div style="margin-bottom:14px;">
            <div style="font-weight:700; font-size:13px; color:#2C3E50; margin-bottom:6px;">2️⃣ Chọn màu quân của bạn (${myDisplayName}):</div>
            <div style="display:grid; grid-template-columns:repeat(3, 1fr); gap:8px;">
              ${[
                { id: 'w', label: '⬜ Quân Trắng', sub: 'Đi trước' },
                { id: 'b', label: '⬛ Quân Đen', sub: 'Đi sau' },
                { id: 'random', label: '🎲 Ngẫu nhiên', sub: 'Tự chọn' }
              ]
                .map((c) => {
                  const active = soloChess.playerColorPref === c.id;
                  return `
                    <button type="button" onclick="selectSoloChessColor('${c.id}')"
                      style="padding:9px 6px; border-radius:10px; cursor:pointer; border:2.5px solid ${active ? '#2980B9' : '#CBD5E1'}; background:${active ? '#EBF5FB' : '#FFF'};">
                      <div style="font-weight:800; font-size:13px; color:#1E293B;">${c.label}</div>
                      <div style="font-size:11px; color:#64748B;">${c.sub}</div>
                    </button>`;
                })
                .join('')}
            </div>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; background:#FEF3C7; border:1.5px solid #F59E0B; border-radius:10px; padding:8px 12px; margin-bottom:12px; font-size:12px; color:#92400E;">
            <span>✨ Mức đang chọn: <b>${diffMeta.label}</b> • Chế độ luyện tập miễn phí <b>0⭐</b></span>
          </div>

          <button type="button" class="btn btn-primary" style="width:100%; justify-content:center; font-size:15px; padding:11px;" ${!meInZone ? 'disabled' : ''} onclick="startSoloChessMatch()">
            ♟️ Bắt Đầu Ván Cờ Ngay!
          </button>
        </div>
      `;
      return;
    }

    const g = soloChess.game;
    const isPlaying = soloChess.phase === 'playing';
    const isPlayerTurn = isPlaying && g.turn === soloChess.playerColor && !soloChess.aiThinking;
    const diffMeta = getDifficultyMeta(soloChess.difficulty);
    const mat = getMaterialScore(g.capturedW, g.capturedB);
    const aiColor: ChessColor = soloChess.playerColor === 'w' ? 'b' : 'w';
    const playerAdvantage =
      soloChess.playerColor === 'w' ? mat.wScore - mat.bScore : mat.bScore - mat.wScore;
    const aiAdvantage = -playerAdvantage;
    const playerInCheck = isInCheck(g.boardStr.split(''), soloChess.playerColor);
    const aiInCheck = isInCheck(g.boardStr.split(''), aiColor);

    const topBarColor = soloChess.flipped ? 'w' : 'b';
    const bottomBarColor = soloChess.flipped ? 'b' : 'w';

    const buildSeatBar = (color: ChessColor) => {
      const isPlayer = color === soloChess.playerColor;
      const adv = isPlayer ? playerAdvantage : aiAdvantage;
      const capStr = color === 'w' ? g.capturedW : g.capturedB;
      const inChk = isPlayer ? playerInCheck : aiInCheck;
      const isTurn = isPlaying && g.turn === color;
      return `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; padding:6px 10px; border-radius:10px; border:2px solid ${isTurn ? '#16A34A' : '#CBD5E1'}; background:${isTurn ? '#F0FDF4' : '#F8FAFC'}; margin:6px auto; max-width:416px;">
          <div style="display:flex; align-items:center; gap:6px; font-size:12.5px; font-weight:700; color:#1E293B;">
            <span>${color === 'w' ? '⬜' : '⬛'}</span>
            <span>${isPlayer ? `${myDisplayName} (Bạn)` : `🤖 Máy ${diffMeta.label}`}</span>
            ${inChk ? '<span class="tag" style="background:#DC2626; color:#FFF; font-size:10px;">CHIẾU!</span>' : ''}
            ${!isPlayer && soloChess.aiThinking ? '<span class="tag" style="background:#F59E0B; color:#FFF; font-size:10px;">💭 Đang nghĩ...</span>' : ''}
          </div>
          <div style="display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
            ${renderCapturedStrip(capStr)}
            ${adv > 0 ? `<span style="font-size:11px; font-weight:800; color:#15803D; background:#DCFCE7; padding:1px 6px; border-radius:999px;">+${adv}</span>` : ''}
          </div>
        </div>
      `;
    };

    const resultBanner =
      soloChess.phase === 'finished'
        ? `<div style="max-width:416px; margin:0 auto 8px auto; background:${soloChess.isDraw ? '#FEF9C3' : soloChess.winner === soloChess.playerColor ? '#DCFCE7' : '#FEE2E2'}; border:2.5px solid ${soloChess.isDraw ? '#CA8A04' : soloChess.winner === soloChess.playerColor ? '#16A34A' : '#DC2626'}; border-radius:12px; padding:10px 12px; text-align:center;">
             <div style="font-size:15px; font-weight:800; color:#1E293B;">
               ${soloChess.isDraw ? '🤝 Ván Cờ Kết Thúc Hòa!' : soloChess.winner === soloChess.playerColor ? '🏆 Chúc Mừng Bạn Đã Chiến Thắng!' : '😅 Máy Đã Giành Chiến Thắng!'}
             </div>
             <div style="font-size:12px; color:#475569; margin-top:2px;">${formatChessEndReason(soloChess.endReason || '')} • ${g.fullmove} nước đi</div>
             <div style="display:flex; gap:8px; justify-content:center; margin-top:8px; flex-wrap:wrap;">
               <button type="button" class="btn btn-primary btn-sm" onclick="startSoloChessMatch()">🔄 Đấu Lại</button>
               <button type="button" class="btn btn-accent btn-sm" onclick="openSoloChessSetup()">⚙️ Đổi Độ Khó</button>
               <button type="button" class="btn btn-sm" style="background:#64748B;" onclick="exitSoloChessToLobby()">⬅️ Sảnh Arcade</button>
             </div>
           </div>`
        : '';

    container.innerHTML = `
      ${onlineNotice}
      <div style="text-align:center;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px; background:#FFF8F0; border:2px solid #D35400; border-radius:10px; padding:6px 10px; margin-bottom:8px;">
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <span class="tag" style="background:${diffMeta.badgeBg}; color:#FFF;">${diffMeta.label}</span>
            <span style="font-size:12px; font-weight:700; color:#7E2F0B;">Luyện tập miễn phí (0⭐)</span>
          </div>
          <div style="font-size:12px; font-weight:700; color:${isPlayerTurn ? '#15803D' : '#B45309'};">
            ${
              soloChess.phase === 'finished'
                ? '🏁 Ván đấu đã kết thúc'
                : isPlayerTurn
                ? `👉 Tới lượt bạn (${soloChess.playerColor === 'w' ? 'Quân Trắng' : 'Quân Đen'})`
                : '⏳ Máy đang tính nước đi...'
            }
          </div>
        </div>

        ${resultBanner}
        ${buildSeatBar(topBarColor)}
        ${renderChessBoardHtml({
          game: g,
          flipped: soloChess.flipped,
          selectedSq: soloChess.selectedSq,
          canInteract: isPlayerTurn,
          interactColor: soloChess.playerColor,
          pendingPromo: soloChess.pendingPromo
        })}
        ${buildSeatBar(bottomBarColor)}

        ${
          isPlaying
            ? `<div style="display:flex; gap:6px; justify-content:center; flex-wrap:wrap; margin-top:8px;">
                 <button type="button" class="btn btn-sm btn-accent" ${soloChess.undoStack.length === 0 || soloChess.aiThinking ? 'disabled style="opacity:0.45;"' : ''} onclick="undoSoloChessMove()">↩️ Đi Lại</button>
                 <button type="button" class="btn btn-sm" style="background:#334155;" onclick="flipChessBoard()">🔄 Xoay Bàn</button>
                 <button type="button" class="btn btn-sm" style="background:#D97706;" onclick="openSoloChessSetup()">⚙️ Đổi Độ Khó</button>
                 <button type="button" class="btn btn-sm btn-danger" onclick="resignSoloChessMatch()">🏳️ Đầu Hàng</button>
                 <button type="button" class="btn btn-sm" style="background:#64748B;" onclick="exitSoloChessToLobby()">⬅️ Về Sảnh</button>
               </div>`
            : ''
        }

        <div style="max-width:416px; margin:8px auto 0 auto; background:#F8FAFC; border:1.5px solid #CBD5E1; border-radius:10px; padding:6px 8px; text-align:left;">
          <div style="font-size:11px; font-weight:700; color:#475569; margin-bottom:3px;">📜 Lịch sử nước đi gần đây:</div>
          <div>${renderMoveHistoryHtml(g.movesLog)}</div>
        </div>
      </div>
    `;
  }

  function roomMatchDataToChessState(md: any): ChessGameState {
    const init = createInitialChessState();
    return {
      boardStr: typeof md?.boardStr === 'string' && md.boardStr.length === 64 ? md.boardStr : init.boardStr,
      turn: md?.turn === 'b' ? 'b' : 'w',
      castling: typeof md?.castling === 'string' && md.castling ? md.castling : '-',
      ep: typeof md?.ep === 'number' ? md.ep : -1,
      halfmove: typeof md?.halfmove === 'number' ? md.halfmove : 0,
      fullmove: typeof md?.fullmove === 'number' ? md.fullmove : 1,
      lastFrom: typeof md?.lastFrom === 'number' ? md.lastFrom : -1,
      lastTo: typeof md?.lastTo === 'number' ? md.lastTo : -1,
      capturedW: typeof md?.capturedW === 'string' ? md.capturedW : '',
      capturedB: typeof md?.capturedB === 'string' ? md.capturedB : '',
      movesLog: typeof md?.movesLog === 'string' ? md.movesLog : '',
      repCounts: {}
    };
  }

  function renderOnlineChess(
    container: HTMLElement,
    r: ArcadeRoomState,
    myPlayerIdx: number,
    isSpectator: boolean,
    spectatorBanner: string
  ) {
    const md = r.matchData || {};
    const g = roomMatchDataToChessState(md);
    const syncKey = `${r.matchId || ''}|${g.movesLog}|${g.turn}`;
    if (onlineChessLastSyncKey !== syncKey) {
      onlineChessLastSyncKey = syncKey;
      onlineChessSelectedSq = -1;
      onlineChessPendingPromo = null;
    }
    if ((r.matchId || '') !== onlineChessFlippedMatchId) {
      onlineChessFlippedMatchId = r.matchId || '';
      onlineChessFlipped = myPlayerIdx === 1;
    }

    const mySid = getMySessionId();
    const myColor: ChessColor | null = myPlayerIdx === 0 ? 'w' : myPlayerIdx === 1 ? 'b' : null;
    const isMyTurn = !isSpectator && myColor !== null && g.turn === myColor;
    const p0 = r.playerIds[0] ? getPlayerDisplay(r.playerIds[0], r) : { id: '', name: 'P1' };
    const p1 = r.playerIds[1] ? getPlayerDisplay(r.playerIds[1], r) : { id: '', name: 'P2' };
    const mat = getMaterialScore(g.capturedW, g.capturedB);
    const boardArr = g.boardStr.split('');
    const wInCheck = isInCheck(boardArr, 'w');
    const bInCheck = isInCheck(boardArr, 'b');

    const drawOfferBy = typeof md.drawOfferBy === 'string' ? md.drawOfferBy : '';
    const incomingDrawOffer = !isSpectator && Boolean(drawOfferBy) && drawOfferBy !== mySid;
    const outgoingDrawOffer = !isSpectator && Boolean(drawOfferBy) && drawOfferBy === mySid;

    const topColor: ChessColor = onlineChessFlipped ? 'w' : 'b';
    const bottomColor: ChessColor = onlineChessFlipped ? 'b' : 'w';

    const buildOnlineSeatBar = (color: ChessColor) => {
      const pInfo = color === 'w' ? p0 : p1;
      const isMe = (color === 'w' && myPlayerIdx === 0) || (color === 'b' && myPlayerIdx === 1);
      const adv = color === 'w' ? mat.wScore - mat.bScore : mat.bScore - mat.wScore;
      const capStr = color === 'w' ? g.capturedW : g.capturedB;
      const inChk = color === 'w' ? wInCheck : bInCheck;
      const isTurn = g.turn === color;
      return `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; padding:6px 10px; border-radius:10px; border:2px solid ${isTurn ? '#16A34A' : '#CBD5E1'}; background:${isTurn ? '#F0FDF4' : '#F8FAFC'}; margin:6px auto; max-width:416px;">
          <div style="display:flex; align-items:center; gap:6px; font-size:12.5px; font-weight:700; color:#1E293B;">
            <span>${color === 'w' ? '⬜' : '⬛'}</span>
            <span>${pInfo.name}${isMe ? ' (Bạn)' : ''}</span>
            ${inChk ? '<span class="tag" style="background:#DC2626; color:#FFF; font-size:10px;">CHIẾU!</span>' : ''}
          </div>
          <div style="display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
            ${renderCapturedStrip(capStr)}
            ${adv > 0 ? `<span style="font-size:11px; font-weight:800; color:#15803D; background:#DCFCE7; padding:1px 6px; border-radius:999px;">+${adv}</span>` : ''}
          </div>
        </div>
      `;
    };

    const drawOfferBanner = incomingDrawOffer
      ? `<div style="max-width:416px; margin:0 auto 8px auto; background:#FEF9C3; border:2px solid #CA8A04; border-radius:10px; padding:8px 10px; display:flex; align-items:center; justify-content:space-between; gap:8px; flex-wrap:wrap;">
           <span style="font-size:12.5px; font-weight:700; color:#854D0E;">🤝 Đối thủ đang đề nghị <b>Hòa cờ</b>!</span>
           <div style="display:flex; gap:6px;">
             <button type="button" class="btn btn-sm" style="background:#16A34A; color:#FFF;" onclick="respondOnlineChessDraw(true)">✅ Đồng ý Hòa</button>
             <button type="button" class="btn btn-sm btn-danger" onclick="respondOnlineChessDraw(false)">❌ Từ chối</button>
           </div>
         </div>`
      : outgoingDrawOffer
      ? `<div style="max-width:416px; margin:0 auto 8px auto; background:#E0F2FE; border:1.5px solid #0284C7; border-radius:10px; padding:6px 10px; font-size:12px; color:#0369A1; font-weight:700;">
           🤝 Bạn đã gửi lời mời Hòa cờ — đang chờ đối thủ phản hồi...
         </div>`
      : '';

    const curTurnName = g.turn === 'w' ? `${p0.name} (⬜ Trắng)` : `${p1.name} (⬛ Đen)`;

    container.innerHTML = `
      ${spectatorBanner}
      <div style="text-align:center;">
        <div style="display:flex; justify-content:space-between; align-items:center; background:#FDF2E9; padding:8px 12px; border-radius:10px; border:2px solid #D35400; margin-bottom:8px; flex-wrap:wrap; gap:6px;">
          <span style="font-size:13px;">⬜ <b>${p0.name}</b> vs ⬛ <b>${p1.name}</b></span>
          <span class="points-pill">🏆 Quỹ thưởng: ${r.pot}⭐</span>
        </div>

        <div style="font-size:13.5px; font-weight:700; margin-bottom:6px; padding:5px 12px; border-radius:8px; display:inline-block; background:${isMyTurn ? '#EAFAF1' : '#FEF9E7'}; border:2px solid ${isMyTurn ? '#16A34A' : '#D97706'}; color:${isMyTurn ? '#15803D' : '#B45309'};">
          ${isMyTurn ? `👉 Tới lượt CỦA BẠN (${myColor === 'w' ? '⬜ Trắng' : '⬛ Đen'})!` : `⏳ Đang chờ lượt của ${curTurnName}...`}
        </div>

        ${drawOfferBanner}
        ${buildOnlineSeatBar(topColor)}
        ${renderChessBoardHtml({
          game: g,
          flipped: onlineChessFlipped,
          selectedSq: onlineChessSelectedSq,
          canInteract: isMyTurn,
          interactColor: myColor,
          pendingPromo: onlineChessPendingPromo
        })}
        ${buildOnlineSeatBar(bottomColor)}

        <div style="display:flex; justify-content:center; gap:8px; flex-wrap:wrap; margin-top:8px;">
          <button type="button" class="btn btn-sm" style="background:#334155;" onclick="flipChessBoard()">🔄 Xoay Bàn</button>
          ${
            !isSpectator
              ? `<button type="button" class="btn btn-sm btn-accent" ${drawOfferBy ? 'disabled style="opacity:0.5;"' : ''} onclick="offerOnlineChessDraw()">🤝 Cầu Hòa</button>
                 <button type="button" class="btn btn-sm btn-danger" onclick="forfeitOnlineMatch()">🏳️ Xin Thua</button>`
              : ''
          }
        </div>

        <div style="max-width:416px; margin:8px auto 0 auto; background:#F8FAFC; border:1.5px solid #CBD5E1; border-radius:10px; padding:6px 8px; text-align:left;">
          <div style="font-size:11px; font-weight:700; color:#475569; margin-bottom:3px;">📜 Lịch sử nước đi gần đây:</div>
          <div>${renderMoveHistoryHtml(g.movesLog)}</div>
        </div>
      </div>
    `;
  }

  function commitOnlineChessMove(move: ChessMove) {
    const mySid = getMySessionId();
    const r = arcadeRoomState;
    if (!r || r.status !== 'playing' || r.gameType !== 'chess') return;
    const myPlayerIdx = r.playerIds.indexOf(mySid);
    const myColor: ChessColor | null = myPlayerIdx === 0 ? 'w' : myPlayerIdx === 1 ? 'b' : null;
    const md = r.matchData || {};
    const g = roomMatchDataToChessState(md);
    if (!myColor || g.turn !== myColor) return;

    const prevPosHashes = typeof md.posHashes === 'string' ? md.posHashes : '';
    g.repCounts = parsePosHashesToMap(prevPosHashes);
    const nextGame = applyChessMove(g, move);
    const nextHash = hashChessPos(nextGame);
    const nextPosHashes = prevPosHashes ? `${prevPosHashes},${nextHash}` : nextHash;
    nextGame.repCounts = parsePosHashesToMap(nextPosHashes);

    if (move.capturedChar || move.isEp) deps.playCoin();
    else deps.playClick();

    onlineChessSelectedSq = -1;
    onlineChessPendingPromo = null;

    const result = evaluateChessResult(nextGame);
    const nextMatchData = {
      boardStr: nextGame.boardStr,
      turn: nextGame.turn,
      castling: nextGame.castling,
      ep: nextGame.ep,
      halfmove: nextGame.halfmove,
      fullmove: nextGame.fullmove,
      lastFrom: nextGame.lastFrom,
      lastTo: nextGame.lastTo,
      capturedW: nextGame.capturedW,
      capturedB: nextGame.capturedB,
      movesLog: nextGame.movesLog,
      posHashes: nextPosHashes,
      drawOfferBy: '',
      endReason: result.over ? result.reason || '' : ''
    };

    if (result.over) {
      r.matchData = nextMatchData;
      const winSid = result.isDraw
        ? null
        : result.winner === 'w'
        ? r.playerIds[0]
        : r.playerIds[1];
      return finishOnlineArcadeMatch(winSid || null, result.isDraw);
    }

    pushArcadeRoomToFirebase({
      ...r,
      matchData: nextMatchData,
      updatedAt: Date.now()
    });
    renderArcadeLobby();
  }

  function clickChessSquare(sq: number) {
    // 1. Solo Chess mode
    const r = arcadeRoomState;
    const mySid = getMySessionId();
    const isParticipant = Array.isArray(r?.playerIds) && r.playerIds.includes(mySid);
    if (soloChess.phase === 'playing' && (r.status === 'idle' || (r.status === 'lobby' && !isParticipant))) {
      if (soloChess.aiThinking || soloChess.pendingPromo) return;
      const g = soloChess.game;
      if (g.turn !== soloChess.playerColor) return;

      const clickedPiece = g.boardStr[sq];
      const clickedColor = getPieceColor(clickedPiece);

      if (soloChess.selectedSq >= 0) {
        const legal = getLegalMovesFrom(g, soloChess.selectedSq);
        const matchingMoves = legal.filter((m) => m.to === sq);
        if (matchingMoves.length > 0) {
          if (matchingMoves.some((m) => Boolean(m.promo))) {
            soloChess.pendingPromo = { from: soloChess.selectedSq, to: sq };
            deps.playClick();
            renderArcadeLobby();
            return;
          }
          executeSoloPlayerMove(matchingMoves[0]);
          return;
        }
      }

      if (clickedPiece !== '.' && clickedColor === soloChess.playerColor) {
        soloChess.selectedSq = soloChess.selectedSq === sq ? -1 : sq;
        deps.playClick();
        renderArcadeLobby();
      } else if (soloChess.selectedSq >= 0) {
        soloChess.selectedSq = -1;
        renderArcadeLobby();
      }
      return;
    }

    // 2. Online 2P Chess mode
    if (!r || r.status !== 'playing' || r.gameType !== 'chess') return;
    if (onlineChessPendingPromo) return;
    const myPlayerIdx = r.playerIds.indexOf(mySid);
    const myColor: ChessColor | null = myPlayerIdx === 0 ? 'w' : myPlayerIdx === 1 ? 'b' : null;
    if (!myColor) return;
    const g = roomMatchDataToChessState(r.matchData);
    if (g.turn !== myColor) return;

    if (onlineChessSelectedSq >= 0) {
      const legal = getLegalMovesFrom(g, onlineChessSelectedSq);
      const matchingMoves = legal.filter((m) => m.to === sq);
      if (matchingMoves.length > 0) {
        if (matchingMoves.some((m) => Boolean(m.promo))) {
          onlineChessPendingPromo = { from: onlineChessSelectedSq, to: sq };
          deps.playClick();
          renderArcadeLobby();
          return;
        }
        commitOnlineChessMove(matchingMoves[0]);
        return;
      }
    }

    const clickedPiece = g.boardStr[sq];
    const clickedColor = getPieceColor(clickedPiece);
    if (clickedPiece !== '.' && clickedColor === myColor) {
      onlineChessSelectedSq = onlineChessSelectedSq === sq ? -1 : sq;
      deps.playClick();
      renderArcadeLobby();
    } else if (onlineChessSelectedSq >= 0) {
      onlineChessSelectedSq = -1;
      renderArcadeLobby();
    }
  }

  function confirmChessPromotion(promo: ChessPromoType | 'cancel') {
    if (soloChess.phase === 'playing' && soloChess.pendingPromo) {
      if (promo === 'cancel') {
        soloChess.pendingPromo = null;
        soloChess.selectedSq = -1;
        deps.playClick();
        renderArcadeLobby();
        return;
      }
      const { from, to } = soloChess.pendingPromo;
      const move = getLegalMovesFrom(soloChess.game, from).find(
        (m) => m.to === to && m.promo === promo
      );
      if (move) executeSoloPlayerMove(move);
      return;
    }

    const r = arcadeRoomState;
    if (r && r.status === 'playing' && r.gameType === 'chess' && onlineChessPendingPromo) {
      if (promo === 'cancel') {
        onlineChessPendingPromo = null;
        onlineChessSelectedSq = -1;
        deps.playClick();
        renderArcadeLobby();
        return;
      }
      const g = roomMatchDataToChessState(r.matchData);
      const { from, to } = onlineChessPendingPromo;
      const move = getLegalMovesFrom(g, from).find((m) => m.to === to && m.promo === promo);
      if (move) commitOnlineChessMove(move);
    }
  }

  function flipChessBoard() {
    deps.playClick();
    if (soloChess.phase === 'playing') {
      soloChess.flipped = !soloChess.flipped;
      renderArcadeLobby();
      return;
    }
    const r = arcadeRoomState;
    if (r && r.status === 'playing' && r.gameType === 'chess') {
      onlineChessFlipped = !onlineChessFlipped;
      renderArcadeLobby();
    }
  }

  function offerOnlineChessDraw() {
    const mySid = getMySessionId();
    const r = arcadeRoomState;
    if (!r || r.status !== 'playing' || r.gameType !== 'chess') return;
    if (!r.playerIds.includes(mySid)) return;
    const md = r.matchData || {};
    if (md.drawOfferBy) return;
    deps.playClick();
    pushArcadeRoomToFirebase({
      ...r,
      matchData: { ...md, drawOfferBy: mySid },
      updatedAt: Date.now()
    });
    renderArcadeLobby();
  }

  function respondOnlineChessDraw(accept: boolean) {
    const mySid = getMySessionId();
    const r = arcadeRoomState;
    if (!r || r.status !== 'playing' || r.gameType !== 'chess') return;
    if (!r.playerIds.includes(mySid)) return;
    const md = r.matchData || {};
    if (!md.drawOfferBy || md.drawOfferBy === mySid) return;
    if (accept) {
      r.matchData = { ...md, drawOfferBy: '', endReason: 'draw_agreed' };
      return finishOnlineArcadeMatch(null, true);
    }
    deps.playClick();
    deps.showToast('❌ Đã từ chối lời mời Hòa cờ.');
    pushArcadeRoomToFirebase({
      ...r,
      matchData: { ...md, drawOfferBy: '' },
      updatedAt: Date.now()
    });
    renderArcadeLobby();
  }

  function checkZoneAutoExit() {
    const r = arcadeRoomState;
    const me = deps.getCurrentUser();
    const mySid = getMySessionId();
    const { x: ax, y: ay } = getArcadeZoneCoords();
    const dist = Math.hypot(me.x - ax, me.y - ay);
    const outOfZone = me.scene !== 'neighborhood' || dist > ARCADE_CENTER.radius + 15;

    if (outOfZone && soloChess.phase !== 'off') {
      clearSoloAiTimer();
      soloChess.phase = 'off';
      soloChess.aiThinking = false;
      closeArcadeModal();
      deps.showToast('🚶 Bạn đã rời Khu Vui Chơi nên tự động thoát bàn Cờ Vua!');
    }

    if (!r || (r.status !== 'lobby' && r.status !== 'playing')) return;
    if (!Array.isArray(r.playerIds) || !r.playerIds.includes(mySid)) return;
    if (outOfZone) {
      if (r.status === 'lobby') {
        leaveArcadeLobby();
      } else {
        forfeitOnlineMatch();
      }
      closeArcadeModal();
      deps.showToast('🚶 Bạn đã rời Khu Vui Chơi nên tự động thoát phòng game!');
    }
  }

  function forceLeaveIfActive() {
    const r = arcadeRoomState;
    const mySid = getMySessionId();
    if (r && (r.status === 'lobby' || r.status === 'playing') && Array.isArray(r.playerIds) && r.playerIds.includes(mySid)) {
      if (r.status === 'lobby') leaveArcadeLobby();
      else forfeitOnlineMatch();
    }
    soloChess.phase = 'off';
    soloChess.aiThinking = false;
    stopArcadeLoop();
    closeArcadeModal();
    arcadeRoomState = {
      status: 'idle',
      rev: 0,
      matchId: '',
      gameType: 'tictactoe',
      hostId: null,
      playerIds: [],
      playerMeta: {},
      readyMap: {},
      pot: 0,
      matchData: null,
      winnerId: null,
      isDraw: false,
      updatedAt: 0
    };
  }

  return {
    getRoomState,
    stopArcadeLoop,
    closeArcadeModal,
    pullArcadeRoomFromFirebase,
    onRemoteArcadeRoomUpdate,
    renderArcadeLobby,
    createArcadeLobby,
    joinArcadeLobby,
    toggleArcadeReady,
    leaveArcadeLobby,
    resetArcadeToIdle,
    startOnlineArcadeMatch,
    playOnlineTicTacToeCell,
    forfeitOnlineMatch,
    buzzOnlinePlayerIn,
    answerOnlineBuzzerQuestion,
    dashOnlineArcadeShip,
    fireOnlineArcadeShip,
    handleArcadeKeyPress,
    openSoloChessSetup,
    selectSoloChessDifficulty,
    selectSoloChessColor,
    startSoloChessMatch,
    clickChessSquare,
    confirmChessPromotion,
    flipChessBoard,
    undoSoloChessMove,
    resignSoloChessMatch,
    exitSoloChessToLobby,
    offerOnlineChessDraw,
    respondOnlineChessDraw,
    checkZoneAutoExit,
    forceLeaveIfActive
  };
}
