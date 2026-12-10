import React, { useEffect, useMemo, useRef, useState } from 'react';
import Chart from 'chart.js/auto';
import {
  AlertTriangle,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Compass,
  Download,
  Eye,
  EyeOff,
  Gift,
  GraduationCap,
  History,
  KeyRound,
  Layers,
  Lock,
  MapPin,
  Megaphone,
  MessageSquare,
  Music2,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  Trophy,
  Upload,
  UserCog,
  UserPlus,
  Users,
  Volume2,
  X,
} from 'lucide-react';
import {
  AchievementCategory,
  B2KSBridge,
  BgmThemeId,
  BibleQuestion,
  BibleQuestionCategory,
  BillboardPanelConfig,
  BillboardSettings,
  BuildingLayoutOverride,
  BuildingShape,
  CrossWorldRequest,
  DecorativeBuildingItem,
  DecorativeBuildingVariant,
  EditableLandmarkItem,
  MapTerrainTheme,
  OtherFamilySummary,
  SpeakingBankQuestion,
  SpeakingLevel,
} from '../types/b2ks';
import {
  BGM_THEME_OPTIONS,
  BUILDING_SHAPE_OPTIONS,
  DECORATIVE_BUILDING_LIBRARY,
  DECORATIVE_COLOR_PALETTES,
  DEFAULT_BILLBOARD_PANEL_1,
  DEFAULT_BILLBOARD_PANEL_2,
  DEFAULT_BILLBOARD_SETTINGS,
  DEFAULT_DECORATIVE_BUILDINGS,
  DEFAULT_MEMBER_AGES,
  MAP_FENCE_Y,
  MAP_TERRAIN_THEMES,
  STREET_WORLD,
  doWorldShapesOverlap,
  doesWorldShapeHitRoadOrFence,
  formatFamilyBrand,
  getAllActiveParkingLots,
  getBuildingFootprint,
  getBuildingWorldBox,
  getLocationVisualCenter,
  getParkingLotAccessRoadRects,
  getRiverCenterYAtX,
  getTerrainLayoutConfig,
  getThemePresetBuildingLayouts,
  getThemePresetDecorativeBuildings,
  isPointInBlockedWater,
  normalizeBillboardSettings,
  normalizeDecorativeBuildings,
  normalizeMapTerrainTheme,
  resolveEditableLandmarks,
  resolveNeighborhoodLocations,
} from '../game/constants';
import {
  getPetAccessoryDef,
  getPetSpecies,
  getPetVariantDef,
  renderPetArtSVG,
} from '../game/petSystem';
import {
  exportEnglishBankToCsv,
  GLOBAL_SUCCESS_UNITS,
  parseEnglishBankCsv,
} from '../game/englishCurriculum';
import {
  ACHIEVEMENT_CATALOG,
  exportSpeakingBankToCsv,
  getAchievementProgress,
  getTotalCompletedTasksForMember,
  parseSpeakingBankCsv,
} from '../game/speakingAndAchievements';
import { BIBLE_BOOK_PAIRS } from '../game/bibleGlossary';
import { exportBibleBankToCsv, parseBibleBankCsv } from '../game/bibleQuizData';

interface Props {
  bridge: B2KSBridge;
  onClose: () => void;
}

export const ParentalDashboardModal: React.FC<Props> = ({ bridge, onClose }) => {
  const [tab, setTab] = useState<'charts' | 'achievements' | 'rewards' | 'quests' | 'english' | 'speaking' | 'bible' | 'family' | 'map' | 'billboard'>('charts');
  const [, setTick] = useState(0);
  const [pointInputs, setPointInputs] = useState<Record<string, string>>({});
  const [pointReasons, setPointReasons] = useState<Record<string, string>>({});

  // Family & Map Editor state
  const [familyNameDraft, setFamilyNameDraft] = useState(() => bridge.getFamilyName?.() || bridge.getState().familyName || 'B2KS');
  const [billboardsDraft, setBillboardsDraft] = useState<BillboardSettings>(() =>
    bridge.getBillboardSettings?.() ||
    normalizeBillboardSettings(bridge.getState().billboards, bridge.getState().billboardText)
  );
  const [gamePwDraft, setGamePwDraft] = useState(() => bridge.getState().gamePassword || '1111');
  const [parentPinDraft, setParentPinDraft] = useState(() => bridge.getState().parentPin || '1234');
  const [pwFeedback, setPwFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [allowVisitorsDraft, setAllowVisitorsDraft] = useState<boolean>(() =>
    bridge.getVisitorSettings?.().allowVisitors ?? true
  );
  const [visitorPasscodeDraft, setVisitorPasscodeDraft] = useState<string>(() =>
    bridge.getVisitorSettings?.().visitorPasscode || ''
  );
  const [visitorFeedback, setVisitorFeedback] = useState<{ ok: boolean; msg: string } | null>(null);
  const [memberDrafts, setMemberDrafts] = useState<Record<string, { name: string; age: string; role: string }>>(() => {
    const out: Record<string, { name: string; age: string; role: string }> = {};
    bridge.getState().members.forEach((m) => {
      out[m.id] = {
        name: m.name,
        age: String(m.age ?? DEFAULT_MEMBER_AGES[m.id] ?? 12),
        role: m.role || 'Con gái',
      };
    });
    return out;
  });
  const [newMemberName, setNewMemberName] = useState('');
  const [newMemberRole, setNewMemberRole] = useState<'Bố' | 'Mẹ' | 'Con gái' | 'Con trai'>('Con gái');
  const [newMemberAge, setNewMemberAge] = useState('10');
  const [confirmDeleteMemberId, setConfirmDeleteMemberId] = useState<string | null>(null);
  const [otherFamilies, setOtherFamilies] = useState<OtherFamilySummary[]>([]);
  const [loadingOtherFamilies, setLoadingOtherFamilies] = useState(false);
  const [otherFamiliesLoadedOnce, setOtherFamiliesLoadedOnce] = useState(false);
  const [draftLayouts, setDraftLayouts] = useState<Record<string, BuildingLayoutOverride>>(() => ({
    ...(bridge.getState().buildingLayouts || {}),
  }));
  const [draftDecor, setDraftDecor] = useState<DecorativeBuildingItem[]>(() =>
    normalizeDecorativeBuildings(bridge.getState().decorativeBuildings)
  );
  const [draftMapTheme, setDraftMapTheme] = useState<MapTerrainTheme>(() =>
    normalizeMapTerrainTheme(bridge.getMapTheme?.() || bridge.getState().mapTheme)
  );
  const [selectedMapKind, setSelectedMapKind] = useState<'functional' | 'decor' | 'landmark'>('functional');
  const [selectedLocId, setSelectedLocId] = useState<string>('house');
  const [selectedDecorId, setSelectedDecorId] = useState<string>('');
  const [selectedLandmarkId, setSelectedLandmarkId] = useState<string>('billboard_1');
  const [refreshingWeather, setRefreshingWeather] = useState(false);
  const draggingItemRef = useRef<{ kind: 'functional' | 'decor' | 'landmark'; id: string } | null>(null);
  const mapBoardRef = useRef<HTMLDivElement | null>(null);

  // Family Quest form state
  const [questTitle, setQuestTitle] = useState('');
  const [questReward, setQuestReward] = useState(30);
  const [questDeadline, setQuestDeadline] = useState('');

  // Shared Global Success English Bank Summary + CSV state
  const [selectedEngGrade, setSelectedEngGrade] = useState<4 | 5 | 6 | 7 | 8 | 9>(4);
  const [csvImportMode, setCsvImportMode] = useState<'merge' | 'replace'>('merge');
  const [confirmResetBank, setConfirmResetBank] = useState(false);
  const csvFileInputRef = useRef<HTMLInputElement | null>(null);

  // Shared Speaking Bank Management state (Level 1..5)
  const [selectedSpeakLv, setSelectedSpeakLv] = useState<SpeakingLevel>(1);
  const [newSpeakTopic, setNewSpeakTopic] = useState('Daily Life');
  const [newSpeakSentence, setNewSpeakSentence] = useState('');
  const [newSpeakMeaning, setNewSpeakMeaning] = useState('');
  const [speakCsvMode, setSpeakCsvMode] = useState<'merge' | 'replace'>('merge');
  const [confirmResetSpeak, setConfirmResetSpeak] = useState(false);
  const speakCsvInputRef = useRef<HTMLInputElement | null>(null);

  // Shared Bible Quiz Bank state (NIV & Truyền Thống 1925)
  const [bibleCatFilter, setBibleCatFilter] = useState<'all' | BibleQuestionCategory>('all');
  const [bibleSearch, setBibleSearch] = useState('');
  const [selectedBibleMemberId, setSelectedBibleMemberId] = useState<string>('');
  const [bibleMemberFilter, setBibleMemberFilter] = useState<'solved' | 'unsolved' | 'all'>('solved');
  const [confirmResetMemberBibleId, setConfirmResetMemberBibleId] = useState<string | null>(null);
  const [bibleCsvMode, setBibleCsvMode] = useState<'merge' | 'replace'>('merge');
  const [confirmResetBible, setConfirmResetBible] = useState(false);
  const bibleCsvInputRef = useRef<HTMLInputElement | null>(null);
  const [newBibleCat, setNewBibleCat] = useState<BibleQuestionCategory>('fact');
  const [newBibleQ, setNewBibleQ] = useState('');
  const [newBibleOptA, setNewBibleOptA] = useState('');
  const [newBibleOptB, setNewBibleOptB] = useState('');
  const [newBibleOptC, setNewBibleOptC] = useState('');
  const [newBibleOptD, setNewBibleOptD] = useState('');
  const [newBibleAns, setNewBibleAns] = useState<0 | 1 | 2 | 3>(0);
  const [newBibleBookEn, setNewBibleBookEn] = useState('Genesis');
  const [newBibleRef, setNewBibleRef] = useState('');
  const [newBibleVerseEn, setNewBibleVerseEn] = useState('');
  const [newBibleVerseVi, setNewBibleVerseVi] = useState('');

  // Kid Achievements view state inside Parental Dashboard
  const [achKidId, setAchKidId] = useState<string>('');
  const [achCatFilter, setAchCatFilter] = useState<'all' | AchievementCategory>('all');

  const completionChartRef = useRef<HTMLCanvasElement | null>(null);
  const englishChartRef = useRef<HTMLCanvasElement | null>(null);

  const state = bridge.getState();
  const user = bridge.getCurrentUser();
  const sharedEnglishBank = bridge.getGlobalEnglishBank?.() || state.englishQuestions || [];
  const sharedSpeakingBank: SpeakingBankQuestion[] = bridge.getGlobalSpeakingBank?.() || [];
  const sharedBibleBank: BibleQuestion[] = bridge.getGlobalBibleBank?.() || [];
  const kids = state.members.filter((m) => !bridge.isParent(m));
  const pendingRequests = state.crossWorldRequests.filter((r) => r.status === 'pending');

  useEffect(() => {
    if (!draggingItemRef.current) {
      setDraftLayouts({ ...(bridge.getState().buildingLayouts || {}) });
    }
  }, [state.buildingLayoutsUpdatedAt]);

  useEffect(() => {
    if (!draggingItemRef.current) {
      setDraftDecor(normalizeDecorativeBuildings(bridge.getState().decorativeBuildings));
    }
  }, [state.decorativeBuildingsUpdatedAt]);

  useEffect(() => {
    setDraftMapTheme(normalizeMapTerrainTheme(bridge.getMapTheme?.() || bridge.getState().mapTheme));
  }, [state.mapThemeUpdatedAt]);

  useEffect(() => {
    setBillboardsDraft(
      bridge.getBillboardSettings?.() ||
        normalizeBillboardSettings(bridge.getState().billboards, bridge.getState().billboardText)
    );
  }, [state.billboardsUpdatedAt]);

  useEffect(() => {
    const vs = bridge.getVisitorSettings?.();
    if (vs) {
      setAllowVisitorsDraft(vs.allowVisitors !== false);
      setVisitorPasscodeDraft(vs.visitorPasscode || '');
    }
  }, [state.visitorSettingsUpdatedAt]);

  useEffect(() => {
    setFamilyNameDraft(bridge.getFamilyName?.() || bridge.getState().familyName || 'B2KS');
  }, [state.familyNameUpdatedAt]);

  useEffect(() => {
    setGamePwDraft(bridge.getState().gamePassword || '1111');
  }, [state.gamePasswordUpdatedAt]);

  useEffect(() => {
    setParentPinDraft(bridge.getState().parentPin || '1234');
  }, [state.parentPinUpdatedAt]);

  const handleAdjustKidPoints = (kidId: string, nextPointsRaw: number, reasonText?: string) => {
    const kid = state.members.find((m) => m.id === kidId);
    if (!kid) return;
    const prev = kid.points;
    const nextPoints = Math.max(0, Math.round(nextPointsRaw));
    const delta = nextPoints - prev;
    if (delta === 0) return;
    const now = Date.now();
    kid.points = nextPoints;
    kid.adminPointsUpdatedAt = now;
    kid.memberUpdatedAt = now;
    const reason = (reasonText || '').trim();
    state.activityLogs.unshift({
      id: `log_admin_${now}_${kid.id}`,
      memberId: kid.id,
      memberName: kid.name,
      action: 'admin_points',
      detail: `${user.name} điều chỉnh điểm: ${prev}⭐ → ${nextPoints}⭐ (${delta > 0 ? '+' : ''}${delta}⭐)${reason ? ` — Lý do: ${reason}` : ''}`,
      ts: now,
      pointsDelta: delta,
    });
    if (state.activityLogs.length > 200) state.activityLogs.length = 200;
    bridge.saveGame(true);
    bridge.updateHUD();
    bridge.playClick();
    bridge.showToast(
      `⚖️ Đã cập nhật điểm của ${kid.name}: ${nextPoints}⭐ (${delta > 0 ? `+${delta}` : delta}⭐)`
    );
    forceRefresh();
  };

  const forceRefresh = () => setTick((t) => t + 1);

  // Build 7-day labels (Mon..Sun or last 7 days)
  const weeklyData = useMemo(() => {
    const days: { key: string; label: string }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date(Date.now() - i * 86400000);
      days.push({
        key: d.toDateString(),
        label: d.toLocaleDateString('vi-VN', { weekday: 'short', day: 'numeric' }),
      });
    }

    const taskRatesByKid = kids.map((kid, idx) => {
      const colors = ['#FF6B6B', '#4ECDC4', '#F59E0B', '#8B5CF6'];
      const values = days.map((day) => {
        const assigned = state.tasks.filter((t) => {
          const isForKid = t.assigneeId === kid.id || (t.participantIds || []).includes(kid.id);
          const createdDay = new Date(t.createdAt || t.id).toDateString();
          return isForKid && createdDay === day.key;
        });
        if (assigned.length === 0) {
          // Check activity logs on that day for fallback
          const doneLogs = state.activityLogs.filter(
            (l) =>
              l.memberId === kid.id &&
              (l.action === 'task_done' || l.action === 'quest_part') &&
              new Date(l.ts).toDateString() === day.key
          );
          return doneLogs.length > 0 ? 100 : 0;
        }
        const doneCount = assigned.filter((t) => t.status === 'completed').length;
        return Math.round((doneCount / assigned.length) * 100);
      });
      return {
        label: kid.name,
        data: values,
        backgroundColor: colors[idx % colors.length],
        borderColor: colors[idx % colors.length],
      };
    });

    const englishScoresByKid = kids.map((kid, idx) => {
      const colors = ['#E11D48', '#0284C7', '#D97706', '#7C3AED'];
      const hist = kid.englishQuizHistory || [];
      const values = days.map((day) => {
        const dayRecords = hist.filter((h) => h.date === day.key);
        if (dayRecords.length === 0) return 0;
        const avgPct =
          dayRecords.reduce((acc, cur) => acc + (cur.score / Math.max(1, cur.total)) * 10, 0) /
          dayRecords.length;
        return Number(avgPct.toFixed(1));
      });
      return {
        label: `${kid.name} (Thang 10)`,
        data: values,
        borderColor: colors[idx % colors.length],
        backgroundColor: colors[idx % colors.length],
        tension: 0.3,
      };
    });

    return {
      labels: days.map((d) => d.label),
      taskRatesByKid,
      englishScoresByKid,
    };
  }, [kids, state.tasks, state.activityLogs]);

  useEffect(() => {
    if (tab !== 'charts') return;
    let c1: Chart | null = null;
    let c2: Chart | null = null;

    if (completionChartRef.current) {
      c1 = new Chart(completionChartRef.current, {
        type: 'bar',
        data: {
          labels: weeklyData.labels,
          datasets: weeklyData.taskRatesByKid,
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: { beginAtZero: true, max: 100, title: { display: true, text: '% Hoàn thành' } },
          },
          plugins: {
            title: { display: true, text: 'Tỷ lệ hoàn thành nhiệm vụ theo tuần (%)' },
          },
        },
      });
    }

    if (englishChartRef.current) {
      c2 = new Chart(englishChartRef.current, {
        type: 'line',
        data: {
          labels: weeklyData.labels,
          datasets: weeklyData.englishScoresByKid,
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          scales: {
            y: { beginAtZero: true, max: 10, title: { display: true, text: 'Điểm TB (0-10)' } },
          },
          plugins: {
            title: { display: true, text: 'Điểm Tiếng Anh trung bình theo tuần' },
          },
        },
      });
    }

    return () => {
      c1?.destroy();
      c2?.destroy();
    };
  }, [tab, weeklyData]);

  // Rapid completion detection (< 60s between consecutive task completions by same kid)
  const rapidAlertIds = useMemo(() => {
    const flagged = new Set<string>();
    const lastByMember: Record<string, number> = {};
    // Process ascending by timestamp
    const sorted = [...state.activityLogs]
      .filter((l) => l.action === 'task_done' || l.action === 'quest_part')
      .sort((a, b) => a.ts - b.ts);

    sorted.forEach((entry) => {
      const prevTs = lastByMember[entry.memberId];
      if (prevTs && entry.ts - prevTs < 60000) {
        flagged.add(entry.id);
      }
      lastByMember[entry.memberId] = entry.ts;
    });
    return flagged;
  }, [state.activityLogs]);

  const handleApproveRequest = (req: CrossWorldRequest) => {
    req.status = 'approved';
    req.approvedAt = Date.now();
    req.approvedBy = user.name;
    bridge.syncCrossWorldRequestsToFirebase(state.crossWorldRequests);
    bridge.saveGame(true);
    bridge.playSuccess();
    bridge.triggerConfetti();
    bridge.showToast(`✅ Đã duyệt trao thưởng "${req.itemName}" cho ${req.childName}!`);
    forceRefresh();
  };

  const handleRejectRequest = (req: CrossWorldRequest) => {
    req.status = 'rejected';
    req.approvedAt = Date.now();
    req.approvedBy = user.name;
    const child = state.members.find((m) => m.id === req.childId);
    if (child) {
      child.points += req.pointsCost;
    }
    bridge.syncCrossWorldRequestsToFirebase(state.crossWorldRequests);
    bridge.saveGame(true);
    bridge.updateHUD();
    bridge.playClick();
    bridge.showToast(`↩️ Đã hoàn lại +${req.pointsCost}⭐ cho ${req.childName}.`);
    forceRefresh();
  };

  const handleCreateFamilyQuest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!questTitle.trim()) {
      bridge.playError();
      bridge.showToast('⚠️ Nhập tên Nhiệm Vụ Đồng Đội!');
      return;
    }
    const participantIds = kids.map((k) => k.id);
    if (participantIds.length < 2) {
      bridge.playError();
      bridge.showToast('⚠️ Cần ít nhất 2 bé để giao Nhiệm Vụ Đồng Đội!');
      return;
    }
    const reward = Math.max(5, Number(questReward) || 30);
    const totalCost = reward * participantIds.length;
    if (user.points < totalCost) {
      bridge.playError();
      bridge.showToast(`❌ Cần ${totalCost}⭐ ngân sách (${reward}⭐/bé)!`);
      return;
    }

    user.points -= totalCost;
    const progressMap: Record<string, 'pending' | 'done'> = {};
    participantIds.forEach((id) => {
      progressMap[id] = 'pending';
    });

    let parsedDeadline: number | null = null;
    if (questDeadline) {
      const ts = new Date(questDeadline).getTime();
      if (Number.isFinite(ts) && ts > 0) parsedDeadline = ts;
    }

    state.tasks.push({
      id: Date.now(),
      type: 'family_quest',
      title: questTitle.trim(),
      creatorId: user.id,
      assigneeId: participantIds[0],
      participantIds,
      progressMap,
      reward,
      status: 'pending',
      createdAt: Date.now(),
      completedAt: null,
      deadline: parsedDeadline,
    });
    state.tasksUpdatedAt = Date.now();

    setQuestTitle('');
    setQuestDeadline('');
    bridge.saveGame(true);
    bridge.updateHUD();
    bridge.playSuccess();
    bridge.triggerSpeechBubble(user, `Nhiệm vụ đồng đội mới: ${questTitle.trim()}! 🤝`, false);
    bridge.showToast(`🤝 Đã giao Nhiệm Vụ Đồng Đội (+${reward}⭐ mỗi bé khi cả hai hoàn thành)!`);
    forceRefresh();
  };

  const handleApproveFamilyQuest = (taskId: number) => {
    bridge.approveFamilyQuest?.(taskId);
    forceRefresh();
  };

  const handleExportEnglishCsv = () => {
    const csvContent = exportEnglishBankToCsv(sharedEnglishBank);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `b2ks-english-bank-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 10000);
    bridge.playSuccess();
    bridge.showToast(`📤 Đã xuất ${sharedEnglishBank.length} câu hỏi Tiếng Anh ra file CSV (UTF-8)!`);
  };

  const handleImportEnglishCsvFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseEnglishBankCsv(text);
      if (parsed.questions.length === 0) {
        bridge.playError();
        bridge.showToast('⚠️ File CSV không có câu hỏi hợp lệ nào! Kiểm tra lại các cột id,grade,unit,cat,q,optA..D,ans,exp.');
        return;
      }
      const res = bridge.importEnglishBankQuestions?.(parsed.questions, csvImportMode);
      if (res) {
        bridge.showToast(res.msg + (parsed.errors > 0 ? ` (Bỏ qua ${parsed.errors} dòng lỗi)` : ''));
        if (res.ok) bridge.playSuccess();
        else bridge.playError();
        forceRefresh();
      }
    } catch {
      bridge.playError();
      bridge.showToast('❌ Không thể đọc file CSV đã chọn!');
    }
  };

  const handleExportSpeakingCsv = () => {
    const csvContent = exportSpeakingBankToCsv(sharedSpeakingBank);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `b2ks-speaking-bank-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 10000);
    bridge.playSuccess();
    bridge.showToast(`📤 Đã xuất ${sharedSpeakingBank.length} câu Speaking ra file CSV (UTF-8)!`);
  };

  const handleImportSpeakingCsvFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseSpeakingBankCsv(text);
      if (parsed.questions.length === 0) {
        bridge.playError();
        bridge.showToast('⚠️ File CSV Speaking không có câu hợp lệ! Cần các cột id,level,topic,sentence,meaningVi.');
        return;
      }
      const res = bridge.importSpeakingBankSentences?.(parsed.questions, speakCsvMode);
      if (res) {
        bridge.showToast(res.msg + (parsed.errors > 0 ? ` (Bỏ qua ${parsed.errors} dòng lỗi)` : ''));
        if (res.ok) bridge.playSuccess();
        else bridge.playError();
        forceRefresh();
      }
    } catch {
      bridge.playError();
      bridge.showToast('❌ Không thể đọc file CSV Speaking đã chọn!');
    }
  };

  const handleAddSpeakingSentence = (e: React.FormEvent) => {
    e.preventDefault();
    const res = bridge.addSpeakingSentence?.({
      level: selectedSpeakLv,
      topic: newSpeakTopic.trim() || 'Daily Life',
      sentence: newSpeakSentence.trim(),
      meaningVi: newSpeakMeaning.trim(),
    });
    if (res) {
      bridge.showToast(res.msg);
      if (res.ok) {
        bridge.playSuccess();
        setNewSpeakSentence('');
        setNewSpeakMeaning('');
        forceRefresh();
      } else {
        bridge.playError();
      }
    }
  };

  const handleExportBibleCsv = () => {
    const csvContent = exportBibleBankToCsv(sharedBibleBank);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `b2ks-bible-quiz-bank-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    window.setTimeout(() => URL.revokeObjectURL(url), 10000);
    bridge.playSuccess();
    bridge.showToast(`📤 Đã xuất ${sharedBibleBank.length} câu Đố Kinh Thánh ra file CSV (UTF-8)!`);
  };

  const handleImportBibleCsvFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseBibleBankCsv(text);
      if (parsed.questions.length === 0) {
        bridge.playError();
        bridge.showToast('⚠️ File CSV Đố Kinh Thánh không có câu hợp lệ! Cần các cột id,category,q,optA..D,ans,bookEn,bookVi,ref,verseEn,verseVi.');
        return;
      }
      const res = bridge.importBibleBankQuestions?.(parsed.questions, bibleCsvMode);
      if (res) {
        bridge.showToast(res.msg + (parsed.errors > 0 ? ` (Bỏ qua ${parsed.errors} dòng lỗi)` : ''));
        if (res.ok) bridge.playSuccess();
        else bridge.playError();
        forceRefresh();
      }
    } catch {
      bridge.playError();
      bridge.showToast('❌ Không thể đọc file CSV Đố Kinh Thánh đã chọn!');
    }
  };

  const handleAddBibleQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    const pair = BIBLE_BOOK_PAIRS.find((b) => b.en === newBibleBookEn);
    const res = bridge.addBibleQuestion?.({
      category: newBibleCat,
      q: newBibleQ.trim(),
      opts: [newBibleOptA.trim(), newBibleOptB.trim(), newBibleOptC.trim(), newBibleOptD.trim()],
      ans: newBibleAns,
      bookEn: newBibleBookEn,
      bookVi: pair?.vi || newBibleBookEn,
      ref: newBibleRef.trim() || '1:1',
      verseEn: newBibleVerseEn.trim(),
      verseVi: newBibleVerseVi.trim(),
    });
    if (res) {
      bridge.showToast(res.msg);
      if (res.ok) {
        bridge.playSuccess();
        setNewBibleQ('');
        setNewBibleOptA('');
        setNewBibleOptB('');
        setNewBibleOptC('');
        setNewBibleOptD('');
        setNewBibleRef('');
        setNewBibleVerseEn('');
        setNewBibleVerseVi('');
        forceRefresh();
      } else {
        bridge.playError();
      }
    }
  };

  const familyBrand = bridge.getFamilyName?.() || state.familyName || 'B2KS';
  const weatherInfo = bridge.getWeatherInfo?.() || null;
  const activeBgmTheme = bridge.getBgmTheme?.() || state.bgmTheme || 'sunny_town';
  const isMuted = bridge.isAudioMuted?.() ?? false;

  const draftTerrainCfg = useMemo(() => getTerrainLayoutConfig(draftMapTheme), [draftMapTheme]);

  const previewLocations = useMemo(() => {
    return resolveNeighborhoodLocations(
      {
        house: state.house,
        buildingLayouts: draftLayouts,
        familyName: familyBrand,
        mapTheme: draftMapTheme,
      },
      true
    );
  }, [state.house, draftLayouts, familyBrand, draftMapTheme]);

  const hiddenFunctionalLocations = previewLocations.filter((l) => l.hidden);

  const previewLandmarks: EditableLandmarkItem[] = useMemo(
    () => resolveEditableLandmarks({ buildingLayouts: draftLayouts, mapTheme: draftMapTheme }),
    [draftLayouts, draftMapTheme]
  );

  const selectedLocation =
    previewLocations.find((l) => l.id === selectedLocId) || previewLocations[0];
  const selectedDecor =
    draftDecor.find((d) => d.id === selectedDecorId) || null;
  const selectedLandmark =
    previewLandmarks.find((lm) => lm.id === selectedLandmarkId) || previewLandmarks[0];

  const mapOverlapInfo = useMemo(() => {
    const items = [
      ...previewLocations
        .filter((loc) => !loc.hidden)
        .map((loc) => {
          const fp = getBuildingFootprint(loc.id, 'functional');
          const vc = getLocationVisualCenter(loc);
          return {
            key: `func:${loc.id}`,
            name: loc.name.replace(/B2KS/gi, familyBrand),
            box: getBuildingWorldBox(vc.x, vc.y, fp, loc.rotY || 0),
          };
        }),
      ...draftDecor.map((dec) => {
        const fp = getBuildingFootprint(dec.variant, 'decor');
        return {
          key: `decor:${dec.id}`,
          name: dec.name,
          box: getBuildingWorldBox(dec.x, dec.y, fp, dec.rotY || 0),
        };
      }),
      ...previewLandmarks.map((lm) => {
        const fp = getBuildingFootprint(lm.id, 'landmark');
        return {
          key: `landmark:${lm.id}`,
          name: lm.name,
          box: getBuildingWorldBox(lm.x, lm.y, fp, lm.rotY || 0),
        };
      }),
    ];

    const overlappingKeys = new Set<string>();
    const warnings: Array<{ key: string; name: string; reasons: string[] }> = [];

    items.forEach((item, idx) => {
      const reasons: string[] = [];
      const env = doesWorldShapeHitRoadOrFence(item.box, draftMapTheme);
      if (env.hitRoad) reasons.push('vỉa hè / đường phố');
      if (env.hitFence) reasons.push('hàng rào / mép bản đồ');
      if (env.hitWater) reasons.push('mặt nước hồ / sông');

      for (let j = 0; j < items.length; j++) {
        if (j === idx) continue;
        if (doWorldShapesOverlap(item.box, items[j].box, 2)) {
          reasons.push(items[j].name);
        }
      }

      if (reasons.length > 0) {
        overlappingKeys.add(item.key);
        warnings.push({ key: item.key, name: item.name, reasons: Array.from(new Set(reasons)) });
      }
    });

    return { overlappingKeys, warnings };
  }, [previewLocations, draftDecor, previewLandmarks, familyBrand, draftMapTheme]);

  const updateFunctionalDraft = (
    loc: (typeof previewLocations)[number],
    patch: Partial<BuildingLayoutOverride>
  ) => {
    setDraftLayouts((prev) => ({
      ...prev,
      [loc.id]: {
        ...(prev[loc.id] || {}),
        x: loc.x,
        y: loc.y,
        shape: loc.shape,
        hidden: loc.hidden,
        rotY: loc.rotY || 0,
        ...patch,
      },
    }));
  };

  const updateLandmarkDraft = (
    lm: EditableLandmarkItem,
    patch: Partial<BuildingLayoutOverride>
  ) => {
    setDraftLayouts((prev) => ({
      ...prev,
      [lm.id]: {
        ...(prev[lm.id] || {}),
        x: lm.x,
        y: lm.y,
        rotY: lm.rotY || 0,
        ...patch,
      },
    }));
  };

  const handleMapPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = draggingItemRef.current;
    if (!drag || !mapBoardRef.current) return;
    const rect = mapBoardRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const relX = Math.max(0.03, Math.min(0.97, (e.clientX - rect.left) / rect.width));
    const relY = Math.max(0.11, Math.min(0.95, (e.clientY - rect.top) / rect.height));
    const worldX = Math.round(relX * STREET_WORLD.width);
    const worldY = Math.round(relY * STREET_WORLD.height);
    if (drag.kind === 'functional') {
      const fp = getBuildingFootprint(drag.id, 'functional');
      const nextX = Math.max(120, Math.min(STREET_WORLD.width - 120, worldX));
      const nextY = Math.max(300, Math.min(STREET_WORLD.height - 90, worldY + fp.baseOffsetY));
      setDraftLayouts((prev) => ({
        ...prev,
        [drag.id]: {
          ...(prev[drag.id] || {}),
          x: nextX,
          y: nextY,
        },
      }));
    } else if (drag.kind === 'landmark') {
      const nextX = Math.max(90, Math.min(STREET_WORLD.width - 90, worldX));
      const nextY = Math.max(245, Math.min(STREET_WORLD.height - 70, worldY));
      setDraftLayouts((prev) => ({
        ...prev,
        [drag.id]: {
          ...(prev[drag.id] || {}),
          x: nextX,
          y: nextY,
        },
      }));
    } else {
      const nextX = Math.max(110, Math.min(STREET_WORLD.width - 110, worldX));
      const nextY = Math.max(290, Math.min(STREET_WORLD.height - 90, worldY));
      setDraftDecor((prev) =>
        prev.map((item) => (item.id === drag.id ? { ...item, x: nextX, y: nextY } : item))
      );
    }
  };

  const handleSaveBuildingLayouts = () => {
    bridge.setBuildingLayouts?.(draftLayouts);
    bridge.setDecorativeBuildings?.(draftDecor);
    bridge.setMapTheme?.(draftMapTheme);
    bridge.playSuccess();
    bridge.showToast('🗺️ Đã lưu bản đồ, dạng địa hình, 2 bảng LED, bảng vàng & công trình!');
    forceRefresh();
  };

  const handleResetBuildingLayouts = () => {
    setDraftLayouts({});
    setDraftDecor(DEFAULT_DECORATIVE_BUILDINGS.map((d) => ({ ...d })));
    setDraftMapTheme('classic');
    bridge.resetBuildingLayouts?.();
    bridge.resetDecorativeBuildings?.();
    bridge.setMapTheme?.('classic');
    bridge.playClick();
    bridge.showToast('↺ Đã khôi phục bản đồ, địa hình & toàn bộ công trình mặc định!');
    forceRefresh();
  };

  const handleToggleFunctionalHidden = (loc: (typeof previewLocations)[number]) => {
    if (loc.id === 'magic_portal') return;
    const nextHidden = !loc.hidden;
    updateFunctionalDraft(loc, { hidden: nextHidden });
    bridge.playClick();
    bridge.showToast(
      nextHidden
        ? `🙈 Đã đánh dấu ẩn "${loc.name.replace(/B2KS/gi, familyBrand)}" (dữ liệu thành viên vẫn giữ nguyên). Bấm "Lưu bản đồ" để áp dụng!`
        : `👁️ Đã thêm lại "${loc.name.replace(/B2KS/gi, familyBrand)}" vào bản đồ. Bấm "Lưu bản đồ" để áp dụng!`
    );
  };

  const findOpenDecorativeSpot = (variant: DecorativeBuildingVariant): { x: number; y: number } => {
    const fp = getBuildingFootprint(variant, 'decor');
    const existingBoxes = [
      ...previewLocations
        .filter((l) => !l.hidden)
        .map((l) => getBuildingWorldBox(getLocationVisualCenter(l).x, getLocationVisualCenter(l).y, getBuildingFootprint(l.id, 'functional'), l.rotY || 0)),
      ...draftDecor.map((d) => getBuildingWorldBox(d.x, d.y, getBuildingFootprint(d.variant, 'decor'), d.rotY || 0)),
      ...previewLandmarks.map((lm) => getBuildingWorldBox(lm.x, lm.y, getBuildingFootprint(lm.id, 'landmark'), lm.rotY || 0)),
    ];
    for (let cy = 420; cy <= STREET_WORLD.height - 160; cy += 120) {
      for (let cx = 240; cx <= STREET_WORLD.width - 220; cx += 140) {
        const box = getBuildingWorldBox(cx, cy, fp, 0);
        const env = doesWorldShapeHitRoadOrFence(box, draftMapTheme);
        if (env.hitRoad || env.hitFence || env.hitWater) continue;
        const hitsAny = existingBoxes.some((eb) => doWorldShapesOverlap(box, eb, 18));
        if (!hitsAny) {
          return { x: cx, y: cy };
        }
      }
    }
    const offset = (draftDecor.length % 6) * 65;
    return {
      x: Math.min(STREET_WORLD.width - 170, 2680 + (offset % 320)),
      y: Math.min(STREET_WORLD.height - 140, 620 + offset * 2),
    };
  };

  const handleAddParkingLot = () => {
    const currentLots = getAllActiveParkingLots(previewLocations, draftDecor);
    const nextNum = currentLots.length + 1;
    const spot = findOpenDecorativeSpot('parking_lot');
    const newId = `dec_parking_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const newItem: DecorativeBuildingItem = {
      id: newId,
      name: `Bãi Đỗ Xe #${nextNum}`,
      icon: '🅿️',
      variant: 'parking_lot',
      paletteId: 'sky',
      x: spot.x,
      y: spot.y,
      rotY: 0,
      floors: 1,
    };
    setDraftDecor((prev) => [...prev, newItem]);
    setSelectedMapKind('decor');
    setSelectedDecorId(newId);
    bridge.playSuccess();
    bridge.showToast(`🅿️ Đã thêm "${newItem.name} (4 Ô)" vào bản đồ — kéo thả / xoay hướng rồi bấm "Lưu bản đồ" để áp dụng!`);
  };

  const handleAddDecorativeFromLibrary = (tmpl: (typeof DECORATIVE_BUILDING_LIBRARY)[number]) => {
    if (tmpl.id === 'parking_lot') {
      handleAddParkingLot();
      return;
    }
    const spot = findOpenDecorativeSpot(tmpl.id);
    const newId = `dec_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const newItem: DecorativeBuildingItem = {
      id: newId,
      name: tmpl.name,
      icon: tmpl.icon,
      variant: tmpl.id,
      paletteId: tmpl.defaultPaletteId,
      x: spot.x,
      y: spot.y,
      rotY: 0,
      floors: tmpl.defaultFloors,
    };
    setDraftDecor((prev) => [...prev, newItem]);
    setSelectedMapKind('decor');
    setSelectedDecorId(newId);
    bridge.playSuccess();
    bridge.showToast(`➕ Đã thêm "${tmpl.icon} ${tmpl.name}" vào bản đồ — hãy kéo tới vị trí mong muốn rồi bấm "Lưu bản đồ"!`);
  };

  const loadOtherFamilies = async () => {
    if (!bridge.fetchOtherFamiliesDirectory) return;
    setLoadingOtherFamilies(true);
    try {
      const list = await bridge.fetchOtherFamiliesDirectory();
      setOtherFamilies(list);
      setOtherFamiliesLoadedOnce(true);
    } finally {
      setLoadingOtherFamilies(false);
    }
  };

  useEffect(() => {
    if (tab === 'family' && !otherFamiliesLoadedOnce) {
      loadOtherFamilies();
    }
  }, [tab, otherFamiliesLoadedOnce]);

  return (
    <div className="fixed inset-0 z-[240] flex items-center justify-center bg-black/70 p-3">
      <div className="w-full max-w-4xl max-h-[90dvh] flex flex-col rounded-2xl border-[3px] border-[#2C3E50] bg-[#F8FAFC] text-[#2C3E50] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-[#1E293B] to-[#0F766E] text-white border-b-[3px] border-[#2C3E50]">
          <div className="flex items-center gap-2.5">
            <span className="text-2xl">📊</span>
            <div>
              <h2 className="text-base sm:text-lg font-bold">
                {formatFamilyBrand('Bảng Điều Khiển Phụ Huynh B2KS', familyBrand)}
              </h2>
              <p className="text-xs text-teal-100">
                MK vào game: <code className="bg-black/25 px-1.5 py-0.2 rounded font-bold">{state.gamePassword || '1111'}</code>
                {' · '}PIN Phụ huynh: <code className="bg-black/25 px-1.5 py-0.2 rounded font-bold">{state.parentPin || '1234'}</code>
                {weatherInfo ? ` · ${weatherInfo.icon} ${weatherInfo.tempC}°C (${weatherInfo.label})` : ''}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              bridge.playClick();
              onClose();
            }}
            className="p-1.5 rounded-lg bg-white text-[#2C3E50] hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation */}
        <div className="flex flex-wrap gap-1.5 px-4 py-2.5 bg-slate-200 border-b-2 border-[#2C3E50]">
          <button
            type="button"
            onClick={() => setTab('charts')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
              tab === 'charts' ? 'bg-[#0F766E] text-white' : 'bg-white text-[#2C3E50]'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            Biểu Đồ &amp; Đua Top
          </button>
          <button
            type="button"
            onClick={() => setTab('achievements')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
              tab === 'achievements' ? 'bg-[#D97706] text-white' : 'bg-white text-[#2C3E50]'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            Thành Tựu ({kids.reduce((acc, k) => acc + (k.unlockedAchievements || []).length, 0)})
          </button>
          <button
            type="button"
            onClick={() => setTab('rewards')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
              tab === 'rewards' ? 'bg-[#D97706] text-white' : 'bg-white text-[#2C3E50]'
            }`}
          >
            <Gift className="w-3.5 h-3.5" />
            Duyệt Đổi Quà
            {pendingRequests.length > 0 && (
              <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px]">
                {pendingRequests.length}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setTab('quests')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
              tab === 'quests' ? 'bg-[#7C3AED] text-white' : 'bg-white text-[#2C3E50]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Nhiệm Vụ Đồng Đội
          </button>
          <button
            type="button"
            onClick={() => setTab('english')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
              tab === 'english' ? 'bg-[#0284C7] text-white' : 'bg-white text-[#2C3E50]'
            }`}
          >
            <GraduationCap className="w-3.5 h-3.5" />
            Ngân Hàng Tiếng Anh ({sharedEnglishBank.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('speaking')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
              tab === 'speaking' ? 'bg-[#059669] text-white' : 'bg-white text-[#2C3E50]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            Ngân Hàng Speaking ({sharedSpeakingBank.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('bible')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
              tab === 'bible' ? 'bg-[#0369A1] text-white' : 'bg-white text-[#2C3E50]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            Đố Kinh Thánh ({sharedBibleBank.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('family')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
              tab === 'family' ? 'bg-[#2563EB] text-white' : 'bg-white text-[#2C3E50]'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            Gia Đình &amp; Nhật Ký
          </button>
          <button
            type="button"
            onClick={() => setTab('map')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
              tab === 'map' ? 'bg-[#0D9488] text-white' : 'bg-white text-[#2C3E50]'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            Bản Đồ
          </button>
          <button
            type="button"
            onClick={() => setTab('billboard')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
              tab === 'billboard' ? 'bg-[#4F46E5] text-white' : 'bg-white text-[#2C3E50]'
            }`}
          >
            <Megaphone className="w-3.5 h-3.5" />
            Bảng Quảng Cáo (2 LED)
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {(() => {
            const stuckInWaterMembers = state.members.filter(
              (m) => m.scene === 'neighborhood' && isPointInBlockedWater(m.x, m.y, state.mapTheme)
            );
            if (stuckInWaterMembers.length === 0) return null;
            return (
              <div className="rounded-xl border-2 border-rose-500 bg-rose-50 p-3 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex items-start gap-2 min-w-0">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div className="text-xs text-rose-950">
                    <div className="font-extrabold">
                      Phát hiện thành viên đang ở vùng sông / hồ:{' '}
                      {stuckInWaterMembers.map((m) => m.name).join(', ')}
                    </div>
                    <div className="text-[11px] text-rose-800">
                      Bấm nút bên cạnh để đưa nhân vật quay về đứng an toàn trước cổng nhà ngay.
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {stuckInWaterMembers.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        const res = bridge.resetMemberPosition?.(m.id);
                        if (res) {
                          bridge.showToast(res.msg);
                          forceRefresh();
                        }
                      }}
                      className="btn btn-sm btn-primary shrink-0"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Đưa {m.name} về cổng nhà</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })()}

          {tab === 'charts' && (
            <>
              {/* Friendly Sibling Leaderboard */}
              <div className="rounded-xl border-2 border-[#2C3E50] bg-amber-50 p-3.5">
                <h3 className="text-sm font-bold text-amber-900 mb-2.5">
                  🏆 Bảng Đua Top Nhẹ Gia Đình (Khuyến khích thi đua lành mạnh)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[...kids]
                    .sort((a, b) => b.points - a.points)
                    .map((kid, idx) => {
                      const doneTasks = state.tasks.filter(
                        (t) =>
                          t.status === 'completed' &&
                          (t.assigneeId === kid.id || (t.participantIds || []).includes(kid.id))
                      ).length;
                      const zooCount = (kid.unlockedZooAnimals || []).length;
                      const unlockedIds = new Set((kid.unlockedAchievements || []).map((u) => u.id));
                      const unlockedDefs = ACHIEVEMENT_CATALOG.filter((a) => unlockedIds.has(a.id));
                      return (
                        <div
                          key={kid.id}
                          className="rounded-xl border-2 border-[#2C3E50] bg-white p-3 space-y-2"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2.5">
                              <span className="text-2xl">{idx === 0 ? '🥇' : '🥈'}</span>
                              <div>
                                <div className="font-bold text-sm">{kid.name}</div>
                                <div className="text-xs text-slate-500">
                                  Việc xong: {doneTasks} · Sở thú: {zooCount} loài · 🗣️ Speaking Lv.{kid.speakingLevel || 1} ({kid.speakingStreak || 0}/5)
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => {
                                  const res = bridge.resetMemberPosition?.(kid.id);
                                  if (res) {
                                    bridge.showToast(res.msg);
                                    forceRefresh();
                                  }
                                }}
                                title={`Đưa ${kid.name} về trước cổng nhà`}
                                className="px-2 py-1 rounded-lg border border-sky-400 bg-sky-50 hover:bg-sky-100 text-sky-900 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                              >
                                <MapPin className="w-3 h-3" />
                                <span>Về cổng nhà</span>
                              </button>
                              <span className="text-base font-bold text-amber-600 tabular-nums">
                                {kid.points}⭐
                              </span>
                            </div>
                          </div>
                          <div className="flex flex-wrap gap-1 pt-1 border-t border-slate-100">
                            {([4, 5, 6, 7, 8, 9] as const).map((g) => {
                              const prog = kid.englishProgress?.[g] || { unit: 1, highScoreStreak: 0 };
                              return (
                                <span
                                  key={g}
                                  className="px-1.5 py-0.5 rounded bg-sky-50 border border-sky-200 text-[10px] font-bold text-sky-900"
                                  title={`Lớp ${g}: Đang học Unit ${prog.unit}/12 (Chuỗi >8đ: ${prog.highScoreStreak}/3)`}
                                >
                                  📘 L{g}: U.{prog.unit} ({prog.highScoreStreak}/3)
                                </span>
                              );
                            })}
                          </div>
                          {/* Unlocked Achievement Badges */}
                          <div className="pt-1.5 border-t border-slate-100 space-y-1">
                            <div className="flex items-center gap-1 text-[10.5px] font-extrabold text-amber-900">
                              <Award className="w-3.5 h-3.5 text-amber-600" />
                              <span>
                                Thành tựu đã đạt ({unlockedDefs.length}/{ACHIEVEMENT_CATALOG.length}):
                              </span>
                            </div>
                            {unlockedDefs.length === 0 ? (
                              <div className="text-[10px] text-slate-400 italic">
                                Chưa mở khóa huy hiệu nào — hoàn thành nhiệm vụ &amp; luyện nói Tiếng Anh để nhận!
                              </div>
                            ) : (
                              <div className="flex flex-wrap gap-1">
                                {unlockedDefs.map((badge) => (
                                  <span
                                    key={badge.id}
                                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md border text-[10px] font-bold text-slate-800"
                                    style={{
                                      background: `${badge.color}1F`,
                                      borderColor: badge.color,
                                    }}
                                    title={badge.description}
                                  >
                                    <span>{badge.icon}</span>
                                    <span>{badge.title}</span>
                                  </span>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>

              {/* Chart.js Weekly Charts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border-2 border-[#2C3E50] bg-white p-3 h-64">
                  <canvas ref={completionChartRef} />
                </div>
                <div className="rounded-xl border-2 border-[#2C3E50] bg-white p-3 h-64">
                  <canvas ref={englishChartRef} />
                </div>
              </div>

              {/* Children's Owned Pets Overview */}
              <div className="rounded-xl border-2 border-[#2C3E50] bg-purple-50 p-3.5 space-y-2.5">
                <h3 className="font-bold text-sm text-purple-950">
                  🐾 Thú Cưng Các Bé Đang Nuôi Trong Nhà
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {kids.map((kid) => {
                    const pets = kid.pets || [];
                    return (
                      <div key={kid.id} className="rounded-xl border-2 border-[#2C3E50] bg-white p-3 space-y-2">
                        <div className="flex items-center justify-between font-bold text-xs">
                          <span>
                            {kid.outfit || '🙂'} {kid.name}
                          </span>
                          <span className="text-purple-700">{pets.length} thú cưng</span>
                        </div>
                        {pets.length === 0 ? (
                          <div className="text-[11px] text-slate-400">Chưa nhận trứng thú cưng nào.</div>
                        ) : (
                          <div className="space-y-1.5">
                            {pets.map((p) => {
                              const sp = getPetSpecies(p.speciesId);
                              const varDef = getPetVariantDef(p.variant);
                              const accDef = getPetAccessoryDef(p.accessoryId);
                              const svg = renderPetArtSVG(p.speciesId, p.hatched ? p.stage : 0, 42, {
                                variant: p.variant,
                                gender: p.gender,
                                accessoryId: p.accessoryId,
                              });
                              return (
                                <div
                                  key={p.id}
                                  className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 flex items-center gap-2 text-xs"
                                >
                                  <div
                                    className="w-10 h-10 shrink-0 rounded-lg bg-white border border-slate-200 flex items-center justify-center"
                                    dangerouslySetInnerHTML={{ __html: svg }}
                                  />
                                  <div className="min-w-0 flex-1">
                                    <div className="font-bold truncate">
                                      {p.nickname}{' '}
                                      <span className="text-[10px] text-slate-500">
                                        ({sp.name} · {p.gender === 'female' ? '♀️ Cái' : '♂️ Đực'})
                                      </span>
                                    </div>
                                    <div className="text-[10.5px] text-slate-600 flex flex-wrap gap-1.5">
                                      <span>{p.hatched ? `Lv.${p.level} (GĐ ${p.stage}/4)` : `🥚 Ấp ${Math.round(p.hatchProgress)}%`}</span>
                                      {p.hatched && (
                                        <span className={p.hunger <= 0 ? 'font-bold text-rose-600' : 'text-emerald-700 font-semibold'}>
                                          • No: {Math.round(p.hunger)}%
                                        </span>
                                      )}
                                      <span style={{ color: varDef.badgeColor }} className="font-bold">
                                        • {varDef.label}
                                      </span>
                                      {accDef && <span>• {accDef.icon} {accDef.name}</span>}
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}

          {tab === 'achievements' && (() => {
            const activeKid = kids.find((k) => k.id === achKidId) || kids[0];
            if (!activeKid) {
              return (
                <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
                  Chưa có tài khoản các con để theo dõi thành tựu.
                </div>
              );
            }
            const unlockedMap = new Map<string, number>();
            (activeKid.unlockedAchievements || []).forEach((u) => {
              unlockedMap.set(u.id, u.unlockedAt);
            });
            const unlockedCount = ACHIEVEMENT_CATALOG.filter((a) => unlockedMap.has(a.id)).length;
            const totalCount = ACHIEVEMENT_CATALOG.length;
            const pct = Math.round((unlockedCount / Math.max(1, totalCount)) * 100);
            const visibleBadges = ACHIEVEMENT_CATALOG.filter(
              (b) => achCatFilter === 'all' || b.category === achCatFilter
            );
            const completedTasks = getTotalCompletedTasksForMember(activeKid, state.tasks);
            const distinctWords = (activeKid.englishWordsUsed || []).length;
            const speakingLv = activeKid.speakingLevel || 1;
            const streak = activeKid.speakingStreak || 0;

            return (
              <div className="space-y-3">
                <div className="rounded-xl border-2 border-[#2C3E50] bg-amber-50 p-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {kids.map((k) => {
                      const active = k.id === activeKid.id;
                      const kUnlocked = (k.unlockedAchievements || []).length;
                      return (
                        <button
                          key={k.id}
                          type="button"
                          onClick={() => setAchKidId(k.id)}
                          className={`px-3 py-1 rounded-full text-xs font-bold border-2 cursor-pointer transition ${
                            active
                              ? 'bg-[#0F172A] text-white border-[#0F172A]'
                              : 'bg-white text-slate-700 border-slate-300 hover:border-amber-500'
                          }`}
                        >
                          {k.outfit || '🙂'} {k.name} ({kUnlocked}/{totalCount})
                        </button>
                      );
                    })}
                  </div>
                  <div className="px-3 py-1 rounded-full bg-amber-500 text-white text-xs font-extrabold border-2 border-[#0F172A]">
                    🏆 Đã mở {unlockedCount}/{totalCount} ({pct}%)
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div className="rounded-xl bg-white border-2 border-[#2C3E50] px-3 py-2 text-center">
                    <div className="text-[10.5px] font-bold text-slate-500">✅ Nhiệm vụ xong</div>
                    <div className="text-base font-extrabold text-emerald-700">{completedTasks}</div>
                  </div>
                  <div className="rounded-xl bg-white border-2 border-[#2C3E50] px-3 py-2 text-center">
                    <div className="text-[10.5px] font-bold text-slate-500">🔤 Từ Tiếng Anh</div>
                    <div className="text-base font-extrabold text-sky-700">{distinctWords} từ</div>
                  </div>
                  <div className="rounded-xl bg-white border-2 border-[#2C3E50] px-3 py-2 text-center">
                    <div className="text-[10.5px] font-bold text-slate-500">🗣️ Speaking Level</div>
                    <div className="text-base font-extrabold text-violet-700">
                      Lv.{speakingLv} ({streak}/5)
                    </div>
                  </div>
                  <div className="rounded-xl bg-white border-2 border-[#2C3E50] px-3 py-2 text-center">
                    <div className="text-[10.5px] font-bold text-slate-500">⭐ Điểm hiện tại</div>
                    <div className="text-base font-extrabold text-amber-600">{activeKid.points}⭐</div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {([
                    { id: 'all', label: '🌟 Tất cả' },
                    { id: 'tasks', label: '📋 Nhiệm vụ' },
                    { id: 'english', label: '🗣️ Tiếng Anh' },
                    { id: 'world', label: '🎨 Thế giới & Thú cưng' },
                  ] as Array<{ id: 'all' | AchievementCategory; label: string }>).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setAchCatFilter(t.id)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold border-2 cursor-pointer ${
                        achCatFilter === t.id
                          ? 'bg-amber-600 text-white border-[#0F172A]'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {visibleBadges.map((badge) => {
                    const unlockedAt = unlockedMap.get(badge.id);
                    const isUnlocked = unlockedAt !== undefined;
                    const prog = getAchievementProgress(badge.id, activeKid, state.tasks);
                    const progPct = Math.min(100, Math.round((prog.current / Math.max(1, prog.target)) * 100));

                    return (
                      <div
                        key={badge.id}
                        className={`rounded-2xl border-2 p-3 flex flex-col justify-between gap-2 transition ${
                          isUnlocked
                            ? 'border-[#0F172A] shadow-[0_3px_0_#0F172A]'
                            : 'border-slate-300 bg-slate-200/80 grayscale opacity-75'
                        }`}
                        style={
                          isUnlocked
                            ? { background: `linear-gradient(135deg, #FFFFFF 0%, ${badge.color}22 100%)` }
                            : undefined
                        }
                      >
                        <div className="flex items-start gap-2.5">
                          <div
                            className={`w-11 h-11 rounded-2xl border-2 flex items-center justify-center text-2xl shrink-0 ${
                              isUnlocked ? 'border-[#0F172A] shadow-sm' : 'border-slate-400 bg-slate-300'
                            }`}
                            style={isUnlocked ? { background: `${badge.color}28` } : undefined}
                          >
                            {badge.icon}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-1">
                              <div className="font-extrabold text-xs sm:text-sm text-slate-900 leading-tight">
                                {badge.title}
                              </div>
                              {isUnlocked ? (
                                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                              ) : (
                                <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                              )}
                            </div>
                            <div className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                              {badge.description}
                            </div>
                          </div>
                        </div>

                        <div>
                          <div className="flex items-center justify-between text-[10.5px] font-bold mb-1">
                            <span className={isUnlocked ? 'text-emerald-700' : 'text-slate-600'}>
                              {isUnlocked ? '✅ Đã mở khóa!' : `Tiến độ: ${prog.current}/${prog.target}`}
                            </span>
                            {isUnlocked && unlockedAt > 0 ? (
                              <span className="text-slate-500">
                                {new Date(unlockedAt).toLocaleDateString('vi-VN')}
                              </span>
                            ) : (
                              <span className="text-slate-500">{progPct}%</span>
                            )}
                          </div>
                          <div className="h-2 w-full rounded-full bg-slate-300 overflow-hidden border border-slate-400">
                            <div
                              className="h-full rounded-full transition-all"
                              style={{
                                width: `${isUnlocked ? 100 : progPct}%`,
                                background: isUnlocked ? badge.color : '#64748B',
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })()}

          {tab === 'rewards' && (
            <div className="space-y-3">
              <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
                Khi bé đổi quà tại <strong>Trung Tâm Giao Dịch Xuyên Thế Giới</strong>, yêu cầu sẽ hiển thị tại đây. Sau khi Bố/Mẹ trao tiền mặt hoặc đặc quyền ngoài đời thực, hãy bấm <strong>Duyệt</strong>!
              </div>
              {state.crossWorldRequests.length === 0 ? (
                <div className="text-center py-8 text-sm text-slate-500">
                  Chưa có yêu cầu đổi quà nào.
                </div>
              ) : (
                state.crossWorldRequests.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-xl border-2 border-[#2C3E50] bg-white p-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{req.itemIcon}</span>
                      <div>
                        <div className="font-bold text-sm">
                          {req.childName} muốn đổi: {req.itemName}
                        </div>
                        <div className="text-xs text-slate-600">
                          Giá trị thực: <strong>{req.realValue}</strong> · Đã trừ:{' '}
                          <strong>{req.pointsCost}⭐</strong> ·{' '}
                          {new Date(req.createdAt).toLocaleString('vi-VN')}
                        </div>
                      </div>
                    </div>
                    {req.status === 'pending' ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleApproveRequest(req)}
                          className="btn btn-sm"
                          style={{ background: '#16A34A' }}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Duyệt (Đã trao quà)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRejectRequest(req)}
                          className="btn btn-sm btn-danger"
                        >
                          ↩️ Hoàn điểm
                        </button>
                      </div>
                    ) : (
                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-lg ${
                          req.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {req.status === 'approved'
                          ? `✅ Đã duyệt (${req.approvedBy || 'Phụ huynh'})`
                          : '❌ Đã hoàn điểm'}
                      </span>
                    )}
                  </div>
                ))
              )}
            </div>
          )}

          {tab === 'quests' && (
            <div className="space-y-4">
              <form
                onSubmit={handleCreateFamilyQuest}
                className="rounded-xl border-2 border-[#2C3E50] bg-violet-50 p-3.5 space-y-3"
              >
                <h3 className="font-bold text-sm text-violet-900">
                  🤝 Giao Nhiệm Vụ Đồng Đội (Yêu cầu các con cùng hoàn thành)
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <input
                    type="text"
                    placeholder="VD: Các con cùng dọn sạch phòng khách"
                    value={questTitle}
                    onChange={(e) => setQuestTitle(e.target.value)}
                    className="sm:col-span-2 px-3 py-1.5 rounded-lg border-2 border-[#2C3E50] bg-white text-sm"
                  />
                  <input
                    type="number"
                    min={5}
                    max={200}
                    value={questReward}
                    onChange={(e) => setQuestReward(Number(e.target.value))}
                    className="px-3 py-1.5 rounded-lg border-2 border-[#2C3E50] bg-white text-sm"
                    title="Điểm thưởng cho mỗi bé"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <label className="font-bold text-violet-900">
                    ⏰ Hạn chót (tùy chọn — Trễ nhận 1/3 điểm):
                  </label>
                  <input
                    type="datetime-local"
                    value={questDeadline}
                    onChange={(e) => setQuestDeadline(e.target.value)}
                    className="px-2.5 py-1 rounded-lg border-2 border-[#2C3E50] bg-white text-xs font-semibold"
                  />
                </div>
                <div className="flex items-center justify-between gap-2 text-xs text-violet-800">
                  <span>
                    Áp dụng cho: <strong>{kids.map((k) => k.name).join(' + ')}</strong> (Mỗi bé +{questReward}⭐)
                  </span>
                  <button type="submit" className="btn btn-sm btn-purple">
                    🤝 Phát Nhiệm Vụ Đồng Đội
                  </button>
                </div>
              </form>

              <div className="space-y-2.5">
                {state.tasks
                  .filter((t) => t.type === 'family_quest')
                  .slice()
                  .reverse()
                  .map((q) => {
                    const pIds = q.participantIds || [];
                    const pMap = q.progressMap || {};
                    const allDone = pIds.length > 0 && pIds.every((id) => pMap[id] === 'done');
                    const hasDeadline = typeof q.deadline === 'number' && q.deadline > 0;
                    const refTime = q.completedAt || Date.now();
                    const isLate = hasDeadline && refTime > (q.deadline || 0);
                    const finalPerKid = isLate ? Math.max(0, Math.floor(q.reward / 3)) : q.reward;
                    return (
                      <div
                        key={q.id}
                        className="rounded-xl border-2 border-[#2C3E50] bg-white p-3 space-y-2"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="font-bold text-sm">🤝 {q.title}</div>
                          <span className="text-xs font-bold text-amber-700">
                            +{finalPerKid}⭐ / bé {isLate ? '(Quá hạn 1/3)' : ''}
                          </span>
                        </div>
                        {hasDeadline && (
                          <div
                            className={`text-[11px] font-bold ${
                              isLate ? 'text-rose-600' : 'text-sky-700'
                            }`}
                          >
                            {isLate ? '⚠️ Đã quá hạn:' : '⏰ Hạn chót:'}{' '}
                            {new Date(q.deadline!).toLocaleString('vi-VN')}
                          </div>
                        )}
                        <div className="flex flex-wrap gap-2 text-xs">
                          {pIds.map((pid) => {
                            const km = state.members.find((m) => m.id === pid);
                            const done = pMap[pid] === 'done';
                            return (
                              <span
                                key={pid}
                                className={`px-2 py-0.5 rounded border ${
                                  done
                                    ? 'bg-emerald-100 border-emerald-500 text-emerald-800 font-bold'
                                    : 'bg-amber-50 border-amber-400 text-amber-800'
                                }`}
                              >
                                {km?.name || pid}: {done ? '✅ Đã xong phần mình' : '⏳ Chưa xong'}
                              </span>
                            );
                          })}
                        </div>
                        {q.status !== 'completed' && allDone && (
                          <button
                            type="button"
                            onClick={() => handleApproveFamilyQuest(q.id)}
                            className="btn btn-sm btn-primary"
                          >
                            🎉 Duyệt &amp; Trao Thưởng (+{finalPerKid}⭐/bé)!
                          </button>
                        )}
                        {q.status === 'completed' && (
                          <div className="text-xs font-bold text-emerald-700">
                            ✅ Đã hoàn thành &amp; trao thưởng đồng đội!
                          </div>
                        )}
                      </div>
                    );
                  })}
              </div>
            </div>
          )}

          {tab === 'english' && (
            <div className="space-y-4">
              {/* Shared Global Bank Banner + CSV Actions */}
              <div className="rounded-xl border-2 border-[#2C3E50] bg-sky-50 p-3.5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-extrabold text-sm text-sky-950">
                      🎓 Ngân Hàng Tiếng Anh Dùng Chung (MOET Global Success Lớp 4–9)
                    </h3>
                    <p className="text-xs text-sky-800 mt-0.5">
                      Cơ sở dữ liệu Tiếng Anh này được <b>dùng chung cho tất cả khu phố trên toàn hệ thống</b> (hiện có{' '}
                      <b>{sharedEnglishBank.length}</b> câu hỏi). Mọi chỉnh sửa qua CSV sẽ tự đồng bộ lên kho chung Firebase.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-white border-2 border-sky-400 text-xs font-extrabold text-sky-900 tabular-nums shrink-0">
                    📚 {sharedEnglishBank.length} câu
                  </span>
                </div>

                {/* CSV Export / Import / Reset Controls */}
                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-sky-200">
                  <button
                    type="button"
                    onClick={handleExportEnglishCsv}
                    className="btn btn-sm btn-primary"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Xuất CSV ({sharedEnglishBank.length} câu)</span>
                  </button>

                  <div className="flex items-center gap-1.5 bg-white border-2 border-[#2C3E50] rounded-lg px-2 py-1">
                    <select
                      value={csvImportMode}
                      onChange={(e) => setCsvImportMode(e.target.value as 'merge' | 'replace')}
                      className="text-[11px] font-bold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
                    >
                      <option value="merge">Chế độ: Gộp &amp; cập nhật theo ID</option>
                      <option value="replace">Chế độ: Thay thế toàn bộ bộ đề</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => csvFileInputRef.current?.click()}
                      className="btn btn-sm btn-accent"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Nhập CSV</span>
                    </button>
                    <input
                      ref={csvFileInputRef}
                      type="file"
                      accept=".csv,text/csv"
                      onChange={handleImportEnglishCsvFile}
                      className="hidden"
                    />
                  </div>

                  {confirmResetBank ? (
                    <div className="flex items-center gap-1 ml-auto">
                      <button
                        type="button"
                        onClick={() => {
                          const res = bridge.resetEnglishBankToDefault?.();
                          setConfirmResetBank(false);
                          if (res) {
                            bridge.showToast(res.msg);
                            bridge.playSuccess();
                            forceRefresh();
                          }
                        }}
                        className="btn btn-sm btn-danger"
                      >
                        Xác nhận khôi phục 2.880 câu
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmResetBank(false)}
                        className="btn btn-sm"
                        style={{ background: '#64748B' }}
                      >
                        Hủy
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmResetBank(true)}
                      className="btn btn-sm ml-auto"
                      style={{ background: '#475569' }}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Khôi phục bộ chuẩn 2.880 câu</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Grade Filter Tabs */}
              <div className="flex flex-wrap gap-2">
                {([4, 5, 6, 7, 8, 9] as const).map((g) => {
                  const gradeCount = sharedEnglishBank.filter((q) => (q.grade ?? 6) === g).length;
                  const active = selectedEngGrade === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => {
                        bridge.playClick();
                        setSelectedEngGrade(g);
                      }}
                      className={`px-3.5 py-1.5 rounded-xl border-2 text-xs font-extrabold cursor-pointer transition ${
                        active
                          ? 'bg-[#0284C7] border-[#2C3E50] text-white shadow'
                          : 'bg-white border-slate-300 text-slate-700 hover:border-sky-400'
                      }`}
                    >
                      📘 Lớp {g} ({gradeCount} câu · 12 Units)
                    </button>
                  );
                })}
              </div>

              {/* Grade Summary Table by Unit 1..12 */}
              <div className="rounded-xl border-2 border-[#2C3E50] bg-white overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-100 border-b-2 border-[#2C3E50] text-slate-700">
                        <th className="py-2 px-3 font-extrabold w-20">Unit</th>
                        <th className="py-2 px-3 font-extrabold">Chủ đề Global Success Lớp {selectedEngGrade}</th>
                        <th className="py-2 px-3 font-extrabold">Ngữ pháp trọng tâm</th>
                        <th className="py-2 px-3 font-extrabold text-center w-20">Từ vựng</th>
                        <th className="py-2 px-3 font-extrabold text-center w-20">Ngữ pháp</th>
                        <th className="py-2 px-3 font-extrabold text-center w-20">Tổng</th>
                      </tr>
                    </thead>
                    <tbody>
                      {GLOBAL_SUCCESS_UNITS.filter((u) => u.grade === selectedEngGrade).map((u) => {
                        const unitQs = sharedEnglishBank.filter(
                          (q) => (q.grade ?? 6) === u.grade && (q.unit ?? 1) === u.unit
                        );
                        const vocabCount = unitQs.filter((q) => q.cat === 'vocab').length;
                        const grammarCount = unitQs.filter((q) => q.cat === 'grammar').length;
                        return (
                          <tr key={`${u.grade}_${u.unit}`} className="border-b border-slate-200 hover:bg-sky-50/50">
                            <td className="py-2 px-3 font-extrabold text-sky-800">Unit {u.unit}</td>
                            <td className="py-2 px-3 font-bold text-slate-800">{u.title}</td>
                            <td className="py-2 px-3 text-[11px] text-slate-600">{u.grammarFocus}</td>
                            <td className="py-2 px-3 text-center font-bold text-emerald-700 tabular-nums">{vocabCount}</td>
                            <td className="py-2 px-3 text-center font-bold text-indigo-700 tabular-nums">{grammarCount}</td>
                            <td className="py-2 px-3 text-center font-extrabold text-slate-900 tabular-nums">
                              {vocabCount + grammarCount}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {tab === 'speaking' && (
            <div className="space-y-4">
              {/* Shared Speaking Bank Header + CSV */}
              <div className="rounded-xl border-2 border-[#2C3E50] bg-emerald-50 p-3.5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-extrabold text-sm text-emerald-950">
                      🗣️ Ngân Hàng Dữ Liệu Speaking Dùng Chung (Level 1 – Level 5)
                    </h3>
                    <p className="text-xs text-emerald-800 mt-0.5">
                      Bộ câu luyện phát âm cho 2 NPC nước ngoài <b>Mr. Alex</b> &amp; <b>Ms. Emma</b>. Mọi chỉnh sửa hoặc nhập CSV sẽ đồng bộ toàn khu phố qua Firebase.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-white border-2 border-emerald-500 text-xs font-extrabold text-emerald-900 tabular-nums shrink-0">
                    🎙️ {sharedSpeakingBank.length} câu
                  </span>
                </div>

                {/* CSV Controls */}
                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-emerald-200">
                  <button
                    type="button"
                    onClick={handleExportSpeakingCsv}
                    className="btn btn-sm btn-primary"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Xuất CSV ({sharedSpeakingBank.length} câu)</span>
                  </button>

                  <div className="flex items-center gap-1.5 bg-white border-2 border-[#2C3E50] rounded-lg px-2 py-1">
                    <select
                      value={speakCsvMode}
                      onChange={(e) => setSpeakCsvMode(e.target.value as 'merge' | 'replace')}
                      className="text-[11px] font-bold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
                    >
                      <option value="merge">Chế độ: Gộp &amp; cập nhật theo ID</option>
                      <option value="replace">Chế độ: Thay thế toàn bộ</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => speakCsvInputRef.current?.click()}
                      className="btn btn-sm btn-accent"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Nhập CSV</span>
                    </button>
                    <input
                      ref={speakCsvInputRef}
                      type="file"
                      accept=".csv,text/csv"
                      onChange={handleImportSpeakingCsvFile}
                      className="hidden"
                    />
                  </div>

                  {confirmResetSpeak ? (
                    <div className="flex items-center gap-1 ml-auto">
                      <button
                        type="button"
                        onClick={() => {
                          const res = bridge.resetSpeakingBankToDefault?.();
                          setConfirmResetSpeak(false);
                          if (res) {
                            bridge.showToast(res.msg);
                            bridge.playSuccess();
                            forceRefresh();
                          }
                        }}
                        className="btn btn-sm btn-danger"
                      >
                        Xác nhận khôi phục mặc định
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmResetSpeak(false)}
                        className="btn btn-sm"
                        style={{ background: '#64748B' }}
                      >
                        Hủy
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmResetSpeak(true)}
                      className="btn btn-sm ml-auto"
                      style={{ background: '#475569' }}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Khôi phục mặc định</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Add Sentence Form */}
              <form
                onSubmit={handleAddSpeakingSentence}
                className="rounded-xl border-2 border-[#2C3E50] bg-white p-3.5 space-y-2.5"
              >
                <div className="font-bold text-xs sm:text-sm text-emerald-950 flex items-center gap-1.5">
                  <PlusCircle className="w-4 h-4 text-emerald-600" />
                  <span>Thêm Câu Speaking Mới Vào Level {selectedSpeakLv}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <select
                    value={selectedSpeakLv}
                    onChange={(e) => setSelectedSpeakLv(Number(e.target.value) as SpeakingLevel)}
                    className="px-2.5 py-1.5 rounded-lg border-2 border-[#2C3E50] bg-white text-xs font-bold"
                  >
                    {([1, 2, 3, 4, 5] as SpeakingLevel[]).map((lv) => (
                      <option key={lv} value={lv}>
                        Level {lv}
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newSpeakTopic}
                    onChange={(e) => setNewSpeakTopic(e.target.value)}
                    placeholder="Chủ đề (VD: Travel)"
                    className="px-2.5 py-1.5 rounded-lg border-2 border-[#2C3E50] text-xs font-semibold"
                  />
                  <input
                    type="text"
                    value={newSpeakSentence}
                    onChange={(e) => setNewSpeakSentence(e.target.value)}
                    placeholder="Câu tiếng Anh (VD: Nice to meet you!)"
                    className="sm:col-span-2 px-2.5 py-1.5 rounded-lg border-2 border-[#2C3E50] text-xs font-bold"
                  />
                </div>
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={newSpeakMeaning}
                    onChange={(e) => setNewSpeakMeaning(e.target.value)}
                    placeholder="Nghĩa tiếng Việt (tùy chọn)..."
                    className="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-lg border border-slate-400 text-xs"
                  />
                  <button type="submit" className="btn btn-sm btn-primary">
                    ➕ Thêm Câu Speaking
                  </button>
                </div>
              </form>

              {/* Level Filter Tabs */}
              <div className="flex flex-wrap gap-2">
                {([1, 2, 3, 4, 5] as SpeakingLevel[]).map((lv) => {
                  const lvCount = sharedSpeakingBank.filter((q) => q.level === lv).length;
                  const active = selectedSpeakLv === lv;
                  return (
                    <button
                      key={lv}
                      type="button"
                      onClick={() => {
                        bridge.playClick();
                        setSelectedSpeakLv(lv);
                      }}
                      className={`px-3.5 py-1.5 rounded-xl border-2 text-xs font-extrabold cursor-pointer transition ${
                        active
                          ? 'bg-[#059669] border-[#2C3E50] text-white shadow'
                          : 'bg-white border-slate-300 text-slate-700 hover:border-emerald-400'
                      }`}
                    >
                      🗣️ Level {lv} ({lvCount} câu)
                    </button>
                  );
                })}
              </div>

              {/* Sentences List for Selected Level */}
              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                {sharedSpeakingBank
                  .filter((q) => q.level === selectedSpeakLv)
                  .map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border-2 border-[#2C3E50] bg-white px-3 py-2.5 flex items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 mb-0.5">
                          <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 text-[10px] font-extrabold">
                            Lv.{item.level} · {item.topic}
                          </span>
                          {item.custom && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                              ✨ Tự thêm
                            </span>
                          )}
                        </div>
                        <div className="font-bold text-xs sm:text-sm text-slate-900">
                          &ldquo;{item.sentence}&rdquo;
                        </div>
                        {item.meaningVi && (
                          <div className="text-[11px] text-slate-500 mt-0.5">{item.meaningVi}</div>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => bridge.speakEnglish(item.sentence, 0.85)}
                          className="p-1.5 rounded-lg border-2 border-[#2C3E50] bg-sky-100 text-sky-900 hover:bg-sky-200 cursor-pointer"
                          title="Nghe phát âm mẫu"
                        >
                          <Volume2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const res = bridge.deleteSpeakingSentence?.(item.id);
                            if (res) {
                              bridge.showToast(res.msg);
                              if (res.ok) bridge.playClick();
                              else bridge.playError();
                              forceRefresh();
                            }
                          }}
                          className="p-1.5 rounded-lg border-2 border-[#2C3E50] bg-rose-100 text-rose-800 hover:bg-rose-200 cursor-pointer"
                          title="Xóa câu này"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {tab === 'bible' && (() => {
            const bibleCfg = bridge.getBibleQuizConfig?.() || { reward: 1, maxPerDay: 10, enabled: true };
            const activeNeighborhoodName = bridge.getFamilyName?.() || state.familyName || 'B2KS';
            const orderedBibleMembers = [...kids, ...state.members.filter((m) => bridge.isParent(m))];
            const inspectedBibleMember =
              orderedBibleMembers.find((m) => m.id === selectedBibleMemberId) ||
              kids[0] ||
              orderedBibleMembers[0] ||
              null;
            const todayDateStr = new Date().toDateString();
            const getMemberSolvedSet = (memberObj: typeof orderedBibleMembers[number] | null) => {
              const s = new Set<string>(memberObj?.bibleProgress?.answeredCorrectIds || []);
              Object.entries(memberObj?.bibleProgress?.correctCounts || {}).forEach(([qid, cnt]) => {
                if ((cnt || 0) >= 1) s.add(qid);
              });
              return s;
            };
            const inspectedSolvedSet = getMemberSolvedSet(inspectedBibleMember);
            const inspectedHistory = inspectedBibleMember?.bibleProgress?.answeredHistory || {};
            const inspectedSolvedCount = sharedBibleBank.filter((q) => inspectedSolvedSet.has(q.id)).length;
            const inspectedUnsolvedCount = Math.max(0, sharedBibleBank.length - inspectedSolvedCount);
            const inspectedFilteredList = sharedBibleBank.filter((q) => {
              const isSolved = inspectedSolvedSet.has(q.id);
              if (bibleMemberFilter === 'solved' && !isSolved) return false;
              if (bibleMemberFilter === 'unsolved' && isSolved) return false;
              if (bibleCatFilter !== 'all' && q.category !== bibleCatFilter) return false;
              const term = bibleSearch.trim().toLowerCase();
              if (!term) return true;
              return (
                String(q.id || '').toLowerCase().includes(term) ||
                String(q.q || '').toLowerCase().includes(term) ||
                String(q.bookEn || '').toLowerCase().includes(term) ||
                String(q.bookVi || '').toLowerCase().includes(term) ||
                String(q.ref || '').toLowerCase().includes(term)
              );
            });
            const formatSolvedTime = (ts?: number) => {
              if (!ts || ts <= 0) return 'Đã hoàn thành';
              const d = new Date(ts);
              const hh = String(d.getHours()).padStart(2, '0');
              const mm = String(d.getMinutes()).padStart(2, '0');
              const dd = String(d.getDate()).padStart(2, '0');
              const mo = String(d.getMonth() + 1).padStart(2, '0');
              return `${hh}:${mm} ${dd}/${mo}`;
            };

            return (
            <div className="space-y-4">
              {/* Bible Bank Header & CSV Controls */}
              <div className="rounded-xl border-2 border-[#2C3E50] bg-sky-50 p-3.5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <h3 className="font-extrabold text-sm text-sky-950">
                      ⛪ Ngân Hàng &amp; Theo Dõi Đố Kinh Thánh (NIV &amp; Truyền Thống 1925)
                    </h3>
                    <p className="text-xs text-sky-800 mt-0.5">
                      Đúng mỗi câu +{bibleCfg.reward}⭐, đúng 3 câu liên tiếp thưởng +1⭐ (tối đa <b>{bibleCfg.maxPerDay} câu có thưởng/ngày</b>). Câu đã trả lời đúng sẽ được <b>lưu theo khu phố &amp; không hỏi lại</b> thành viên đó nữa.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <span className="px-2.5 py-1 rounded-lg bg-white border-2 border-emerald-500 text-xs font-extrabold text-emerald-900">
                      🏘️ Khu phố: {activeNeighborhoodName}
                    </span>
                    <span className="px-2.5 py-1 rounded-lg bg-white border-2 border-sky-500 text-xs font-extrabold text-sky-900 tabular-nums">
                      📖 {sharedBibleBank.length} câu
                    </span>
                  </div>
                </div>

                {/* Per-Member Bible Progress Summary Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {orderedBibleMembers.map((member) => {
                    const bp = member.bibleProgress || { correctCounts: {}, answeredCorrectIds: [], streak: 0, totalCorrect: 0, totalAnswered: 0 };
                    const solvedSet = getMemberSolvedSet(member);
                    const solvedCount = sharedBibleBank.filter((q) => solvedSet.has(q.id)).length;
                    const pct = sharedBibleBank.length > 0 ? Math.round((solvedCount / sharedBibleBank.length) * 100) : 0;
                    const dailyCount = bp.dailyDate === todayDateStr ? bp.dailyRewardCount || 0 : 0;
                    const dailyStars = bp.dailyDate === todayDateStr ? bp.dailyStarsEarned || 0 : 0;
                    const isSelected = inspectedBibleMember?.id === member.id;
                    return (
                      <button
                        key={member.id}
                        type="button"
                        onClick={() => {
                          setSelectedBibleMemberId(member.id);
                          setConfirmResetMemberBibleId(null);
                        }}
                        className={`text-left rounded-xl border-2 px-3 py-2.5 text-xs transition-all cursor-pointer space-y-1.5 ${
                          isSelected
                            ? 'border-[#0369A1] bg-white ring-2 ring-sky-200 shadow-sm'
                            : 'border-sky-200 bg-white/85 hover:border-sky-400'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="font-extrabold text-slate-900 truncate">
                            {member.name}{' '}
                            <span className="text-[10px] font-bold text-slate-500">({member.role})</span>
                          </div>
                          <div className="font-extrabold text-sky-800 tabular-nums shrink-0">
                            {solvedCount}/{sharedBibleBank.length} câu ({pct}%)
                          </div>
                        </div>
                        <progress
                          value={solvedCount}
                          max={Math.max(1, sharedBibleBank.length)}
                          className="w-full h-1.5 rounded-full overflow-hidden accent-emerald-600"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-slate-600">
                          <span>
                            Hôm nay: <b className="text-sky-800">{dailyCount}/{bibleCfg.maxPerDay}</b> (+{dailyStars}⭐)
                          </span>
                          <span>
                            Đúng {bp.totalCorrect || 0}/{bp.totalAnswered || 0} lượt · Chuỗi: {bp.streak || 0}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Detailed Per-Member Answered Questions Inspector */}
                {inspectedBibleMember && (
                  <div className="rounded-xl border-2 border-sky-300 bg-white p-3 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="text-xs font-extrabold text-sky-950">
                          📋 Chi tiết câu Đố Kinh Thánh của {inspectedBibleMember.name} ({activeNeighborhoodName})
                        </div>
                        <div className="text-[11px] text-slate-600">
                          Đã trả lời đúng <b>{inspectedSolvedCount}</b> câu · Còn lại <b>{inspectedUnsolvedCount}</b> câu chưa hỏi hoặc chưa trả lời đúng
                        </div>
                      </div>

                      {confirmResetMemberBibleId === inspectedBibleMember.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              const res = bridge.resetMemberBibleProgress?.(inspectedBibleMember.id);
                              setConfirmResetMemberBibleId(null);
                              if (res) {
                                bridge.showToast(res.msg);
                                if (res.ok) bridge.playSuccess();
                                else bridge.playError();
                                forceRefresh();
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-bold hover:bg-rose-700 cursor-pointer"
                          >
                            Xác nhận đặt lại
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmResetMemberBibleId(null)}
                            className="px-2.5 py-1 rounded-lg bg-slate-200 text-slate-800 text-[11px] font-bold hover:bg-slate-300 cursor-pointer"
                          >
                            Hủy
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmResetMemberBibleId(inspectedBibleMember.id)}
                          className="px-2.5 py-1 rounded-lg border border-amber-400 bg-amber-50 text-amber-900 text-[11px] font-bold hover:bg-amber-100 cursor-pointer flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Đặt lại tiến độ của {inspectedBibleMember.name}</span>
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() => setBibleMemberFilter('solved')}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                            bibleMemberFilter === 'solved'
                              ? 'bg-emerald-600 text-white border-emerald-700'
                              : 'bg-slate-50 text-slate-700 border-slate-300'
                          }`}
                        >
                          ✅ Đã trả lời đúng ({inspectedSolvedCount})
                        </button>
                        <button
                          type="button"
                          onClick={() => setBibleMemberFilter('unsolved')}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                            bibleMemberFilter === 'unsolved'
                              ? 'bg-sky-700 text-white border-sky-800'
                              : 'bg-slate-50 text-slate-700 border-slate-300'
                          }`}
                        >
                          ⏳ Chưa trả lời đúng ({inspectedUnsolvedCount})
                        </button>
                        <button
                          type="button"
                          onClick={() => setBibleMemberFilter('all')}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                            bibleMemberFilter === 'all'
                              ? 'bg-[#2C3E50] text-white border-[#2C3E50]'
                              : 'bg-slate-50 text-slate-700 border-slate-300'
                          }`}
                        >
                          Tất cả ({sharedBibleBank.length})
                        </button>
                      </div>
                      <span className="text-[11px] text-slate-500 font-semibold">
                        Hiển thị {Math.min(inspectedFilteredList.length, 60)}/{inspectedFilteredList.length} câu
                      </span>
                    </div>

                    <div className="max-h-[210px] overflow-y-auto space-y-1.5 pr-1">
                      {inspectedFilteredList.length === 0 ? (
                        <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-xs text-slate-500">
                          {bibleMemberFilter === 'solved'
                            ? `${inspectedBibleMember.name} chưa trả lời đúng câu Kinh Thánh nào trong khu phố ${activeNeighborhoodName}.`
                            : 'Không có câu hỏi nào khớp với bộ lọc hiện tại.'}
                        </div>
                      ) : (
                        inspectedFilteredList.slice(0, 60).map((qItem) => {
                          const isDone = inspectedSolvedSet.has(qItem.id);
                          const histEntry = inspectedHistory[qItem.id];
                          return (
                            <div
                              key={qItem.id}
                              className={`rounded-lg border px-2.5 py-2 text-xs flex items-start justify-between gap-2 ${
                                isDone ? 'border-emerald-200 bg-emerald-50/60' : 'border-slate-200 bg-slate-50/70'
                              }`}
                            >
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold">
                                  <span className={isDone ? 'text-emerald-800' : 'text-slate-600'}>
                                    {isDone ? '✅' : '⏳'} #{qItem.id}
                                  </span>
                                  <span className="text-sky-900">
                                    {qItem.bookEn} ({qItem.bookVi}) {qItem.ref}
                                  </span>
                                </div>
                                <div className="font-semibold text-slate-900 leading-snug">{qItem.q}</div>
                                <div className="text-[11px] text-slate-600">
                                  Đáp án {['A', 'B', 'C', 'D'][qItem.ans]}: <b>{qItem.opts[qItem.ans]}</b>
                                </div>
                              </div>
                              <div className="text-right shrink-0 text-[10px] font-bold">
                                {isDone ? (
                                  <div className="text-emerald-800 space-y-0.5">
                                    <div>{formatSolvedTime(histEntry?.answeredAt)}</div>
                                    {histEntry && histEntry.starsEarned > 0 && (
                                      <div className="text-amber-700">+{histEntry.starsEarned}⭐</div>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-slate-500">Chưa xong</span>
                                )}
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                {/* CSV Controls */}
                <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-sky-200">
                  <button
                    type="button"
                    onClick={handleExportBibleCsv}
                    className="btn btn-sm btn-primary"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Xuất CSV ({sharedBibleBank.length} câu)</span>
                  </button>

                  <div className="flex items-center gap-1.5 bg-white border-2 border-[#2C3E50] rounded-lg px-2 py-1">
                    <select
                      value={bibleCsvMode}
                      onChange={(e) => setBibleCsvMode(e.target.value as 'merge' | 'replace')}
                      className="text-[11px] font-bold text-slate-700 bg-transparent focus:outline-none cursor-pointer"
                    >
                      <option value="merge">Chế độ: Gộp &amp; cập nhật theo ID</option>
                      <option value="replace">Chế độ: Thay thế toàn bộ</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => bibleCsvInputRef.current?.click()}
                      className="btn btn-sm btn-accent"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Nhập CSV</span>
                    </button>
                    <input
                      ref={bibleCsvInputRef}
                      type="file"
                      accept=".csv,text/csv"
                      onChange={handleImportBibleCsvFile}
                      className="hidden"
                    />
                  </div>

                  {confirmResetBible ? (
                    <div className="flex items-center gap-1 ml-auto">
                      <button
                        type="button"
                        onClick={() => {
                          const res = bridge.resetBibleBankToDefault?.();
                          setConfirmResetBible(false);
                          if (res) {
                            bridge.showToast(res.msg);
                            bridge.playSuccess();
                            forceRefresh();
                          }
                        }}
                        className="btn btn-sm btn-danger"
                      >
                        Xác nhận khôi phục 200 câu
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmResetBible(false)}
                        className="btn btn-sm"
                        style={{ background: '#64748B' }}
                      >
                        Hủy
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmResetBible(true)}
                      className="btn btn-sm ml-auto"
                      style={{ background: '#475569' }}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Khôi phục 200 câu chuẩn</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Add Question Form */}
              <form
                onSubmit={handleAddBibleQuestion}
                className="rounded-xl border-2 border-[#2C3E50] bg-white p-3.5 space-y-2.5"
              >
                <div className="font-bold text-xs sm:text-sm text-sky-950 flex items-center gap-1.5">
                  <PlusCircle className="w-4 h-4 text-sky-600" />
                  <span>Thêm Câu Hỏi Kinh Thánh Mới</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  <select
                    value={newBibleCat}
                    onChange={(e) => setNewBibleCat(e.target.value as BibleQuestionCategory)}
                    className="px-2.5 py-1.5 rounded-lg border-2 border-[#2C3E50] bg-white text-xs font-bold"
                  >
                    <option value="fact">Dữ kiện (fact)</option>
                    <option value="verse">Câu gốc (verse)</option>
                    <option value="parable">Ẩn dụ (parable)</option>
                    <option value="image">Hình ảnh (image)</option>
                  </select>
                  <select
                    value={newBibleBookEn}
                    onChange={(e) => setNewBibleBookEn(e.target.value)}
                    className="px-2.5 py-1.5 rounded-lg border-2 border-[#2C3E50] bg-white text-xs font-bold"
                  >
                    {BIBLE_BOOK_PAIRS.map((b) => (
                      <option key={b.en} value={b.en}>
                        {b.en} ({b.vi})
                      </option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={newBibleRef}
                    onChange={(e) => setNewBibleRef(e.target.value)}
                    placeholder="Địa chỉ (VD: 3:16)"
                    className="px-2.5 py-1.5 rounded-lg border-2 border-[#2C3E50] text-xs font-semibold"
                  />
                  <select
                    value={newBibleAns}
                    onChange={(e) => setNewBibleAns(Number(e.target.value) as 0 | 1 | 2 | 3)}
                    className="px-2.5 py-1.5 rounded-lg border-2 border-[#2C3E50] bg-white text-xs font-bold"
                  >
                    <option value={0}>Đáp án đúng: A</option>
                    <option value={1}>Đáp án đúng: B</option>
                    <option value={2}>Đáp án đúng: C</option>
                    <option value={3}>Đáp án đúng: D</option>
                  </select>
                </div>
                <input
                  type="text"
                  value={newBibleQ}
                  onChange={(e) => setNewBibleQ(e.target.value)}
                  placeholder="Câu hỏi tiếng Anh (có tên riêng tiếng Việt trong ngoặc, VD: Who was Moses (Môi-se)?)"
                  className="w-full px-2.5 py-1.5 rounded-lg border-2 border-[#2C3E50] text-xs font-bold"
                />
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input type="text" value={newBibleOptA} onChange={(e) => setNewBibleOptA(e.target.value)} placeholder="Đáp án A" className="px-2.5 py-1.5 rounded-lg border border-slate-400 text-xs" />
                  <input type="text" value={newBibleOptB} onChange={(e) => setNewBibleOptB(e.target.value)} placeholder="Đáp án B" className="px-2.5 py-1.5 rounded-lg border border-slate-400 text-xs" />
                  <input type="text" value={newBibleOptC} onChange={(e) => setNewBibleOptC(e.target.value)} placeholder="Đáp án C" className="px-2.5 py-1.5 rounded-lg border border-slate-400 text-xs" />
                  <input type="text" value={newBibleOptD} onChange={(e) => setNewBibleOptD(e.target.value)} placeholder="Đáp án D" className="px-2.5 py-1.5 rounded-lg border border-slate-400 text-xs" />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <input type="text" value={newBibleVerseEn} onChange={(e) => setNewBibleVerseEn(e.target.value)} placeholder="Trưng dẫn câu Kinh Thánh (NIV)..." className="px-2.5 py-1.5 rounded-lg border border-slate-400 text-xs" />
                  <input type="text" value={newBibleVerseVi} onChange={(e) => setNewBibleVerseVi(e.target.value)} placeholder="Trưng dẫn câu Kinh Thánh (Truyền Thống 1925)..." className="px-2.5 py-1.5 rounded-lg border border-slate-400 text-xs" />
                </div>
                <div className="flex justify-end">
                  <button type="submit" className="btn btn-sm btn-primary">
                    ➕ Thêm Câu Kinh Thánh
                  </button>
                </div>
              </form>

              {/* Filter & Search Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-1.5">
                  {(
                    [
                      ['all', 'Tất cả'],
                      ['fact', 'Dữ kiện'],
                      ['image', 'Hình ảnh'],
                      ['verse', 'Câu gốc'],
                      ['parable', 'Ẩn dụ'],
                    ] as const
                  ).map(([cid, label]) => (
                    <button
                      key={cid}
                      type="button"
                      onClick={() => setBibleCatFilter(cid)}
                      className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer border ${
                        bibleCatFilter === cid
                          ? 'bg-[#0369A1] text-white border-[#0369A1]'
                          : 'bg-white text-slate-700 border-slate-300'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  value={bibleSearch}
                  onChange={(e) => setBibleSearch(e.target.value)}
                  placeholder="Tìm sách, từ khóa, ID..."
                  className="px-3 py-1.5 rounded-lg border-2 border-[#2C3E50] bg-white text-xs min-w-[200px]"
                />
              </div>

              {/* Question List */}
              <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
                {sharedBibleBank
                  .filter((q) => {
                    if (bibleCatFilter !== 'all' && q.category !== bibleCatFilter) return false;
                    const term = bibleSearch.trim().toLowerCase();
                    if (!term) return true;
                    return (
                      String(q.id || '').toLowerCase().includes(term) ||
                      String(q.q || '').toLowerCase().includes(term) ||
                      String(q.bookEn || '').toLowerCase().includes(term) ||
                      String(q.bookVi || '').toLowerCase().includes(term)
                    );
                  })
                  .slice(0, 80)
                  .map((item) => (
                    <div
                      key={item.id}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-2.5 flex items-start justify-between gap-2.5"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="text-[11px] font-bold text-sky-900 flex flex-wrap gap-1.5">
                          <span>#{item.id}</span>
                          <span>·</span>
                          <span>{item.category}</span>
                          <span>·</span>
                          <span>
                            {item.bookEn} ({item.bookVi}) {item.ref}
                          </span>
                          {item.custom && <span className="text-amber-700">· Tự thêm</span>}
                        </div>
                        <div className="text-xs font-bold text-slate-900">{item.q}</div>
                        <div className="text-[11px] text-slate-600">
                          Đáp án đúng <b>{['A', 'B', 'C', 'D'][item.ans]}</b>: {item.opts[item.ans]}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const res = bridge.deleteBibleQuestion?.(item.id);
                          if (res) {
                            bridge.showToast(res.msg);
                            if (res.ok) bridge.playClick();
                            else bridge.playError();
                            forceRefresh();
                          }
                        }}
                        className="p-1.5 rounded-lg border border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100 cursor-pointer shrink-0"
                        title="Xóa câu hỏi này"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
              </div>
            </div>
            );
          })()}

          {tab === 'family' && (
            <div className="space-y-4">
              {/* 1. Custom Family Name + Dual Password Display & Editor */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border-2 border-[#2C3E50] bg-teal-50 p-3.5 space-y-2.5">
                  <h3 className="font-bold text-sm text-teal-950 flex items-center gap-1.5">
                    <span>🏡 Tên Gia Đình &amp; Thương Hiệu Khu Phố</span>
                  </h3>
                  <p className="text-xs text-teal-800 leading-snug">
                    Đổi tên sẽ tự động áp dụng lên toàn bộ công trình, bản đồ, smartphone và các cửa hàng. Nếu share mã nguồn cho gia đình khác, gia đình đó chỉ cần đổi tên gia đình &amp; link Firebase riêng.
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      maxLength={24}
                      value={familyNameDraft}
                      onChange={(e) => setFamilyNameDraft(e.target.value)}
                      placeholder="VD: Gia Đình Hạnh Phúc"
                      className="flex-1 px-3 py-1.5 rounded-lg border-2 border-[#2C3E50] bg-white text-sm font-bold"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const res = bridge.setFamilyName?.(familyNameDraft);
                        if (res) {
                          bridge.showToast(res.msg);
                          forceRefresh();
                        }
                      }}
                      className="btn btn-sm btn-primary"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>Lưu tên</span>
                    </button>
                  </div>
                </div>

                {/* Dual Password Box */}
                <div className="rounded-xl border-2 border-[#2C3E50] bg-amber-50 p-3.5 space-y-2.5">
                  <h3 className="font-bold text-sm text-amber-950 flex items-center gap-1.5">
                    <KeyRound className="w-4 h-4 text-amber-700" />
                    <span>Quản Lý 2 Mật Khẩu (Hiển thị rõ để tránh quên)</span>
                  </h3>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="rounded-lg border border-amber-400 bg-white px-2.5 py-1.5">
                      <div className="text-[10.5px] text-slate-500 font-semibold">MK vào Khu Phố (Cả nhà):</div>
                      <div className="font-mono font-extrabold text-sm text-sky-700 select-all">
                        {state.gamePassword || '1111'}
                      </div>
                    </div>
                    <div className="rounded-lg border border-amber-400 bg-white px-2.5 py-1.5">
                      <div className="text-[10.5px] text-slate-500 font-semibold">Passcode Phụ Huynh:</div>
                      <div className="font-mono font-extrabold text-sm text-rose-700 select-all">
                        {state.parentPin || '1234'}
                      </div>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={24}
                        value={gamePwDraft}
                        onChange={(e) => {
                          setGamePwDraft(e.target.value);
                          setPwFeedback(null);
                        }}
                        placeholder="MK vào game (>= 4 ký tự)"
                        className="flex-1 px-2.5 py-1 rounded-lg border-2 border-[#2C3E50] bg-white text-xs font-mono font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const res = bridge.setGamePassword?.(gamePwDraft);
                          if (res) {
                            setPwFeedback(res);
                            bridge.showToast(res.msg);
                            forceRefresh();
                          }
                        }}
                        className="btn btn-sm btn-accent"
                      >
                        Đổi MK Game
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        maxLength={12}
                        value={parentPinDraft}
                        onChange={(e) => {
                          setParentPinDraft(e.target.value);
                          setPwFeedback(null);
                        }}
                        placeholder="Passcode Phụ huynh (>= 4 ký tự)"
                        className="flex-1 px-2.5 py-1 rounded-lg border-2 border-[#2C3E50] bg-white text-xs font-mono font-bold"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const res = bridge.setParentPin?.(parentPinDraft);
                          if (res) {
                            setPwFeedback(res);
                            bridge.showToast(res.msg);
                            forceRefresh();
                          }
                        }}
                        className="btn btn-sm btn-danger"
                      >
                        Đổi Passcode PH
                      </button>
                    </div>
                    {pwFeedback && (
                      <div
                        className={`text-[11px] font-bold px-2 py-1 rounded ${
                          pwFeedback.ok ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}
                      >
                        {pwFeedback.msg}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* 1a-bis. Magic Portal Visitor Privacy Settings */}
              <div className="rounded-xl border-2 border-[#2C3E50] bg-purple-50 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-sm text-purple-950 flex items-center gap-1.5">
                    <span>🌀</span>
                    <span>Cánh Cửa Thần Kỳ &amp; Quyền Ghé Thăm Khu Phố</span>
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10.5px] font-extrabold ${
                      allowVisitorsDraft ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                    }`}
                  >
                    {allowVisitorsDraft ? '🟢 Đang mở cửa đón khách' : '🔒 Đang đóng cửa'}
                  </span>
                </div>
                <p className="text-[11px] text-purple-900 leading-snug">
                  Khi bật, thành viên từ khu phố gia đình khác có thể bước qua <b>Cánh Cửa Thần Kỳ</b> để dạo phố, trò chuyện ngoài trời, nhắn tin điện thoại, chơi Arcade &amp; đá bóng cùng nhà bạn (tuyệt đối không vào nhà riêng hay ảnh hưởng dữ liệu gia đình).
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="inline-flex items-center gap-2 text-xs font-bold text-purple-950 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={allowVisitorsDraft}
                      onChange={(e) => {
                        setAllowVisitorsDraft(e.target.checked);
                        setVisitorFeedback(null);
                      }}
                      className="w-4 h-4 accent-purple-700"
                    />
                    <span>Cho phép khu phố khác ghé thăm khu phố nhà mình</span>
                  </label>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1.5 flex-1 min-w-[210px]">
                    <KeyRound className="w-4 h-4 text-purple-700 shrink-0" />
                    <input
                      type="text"
                      maxLength={16}
                      disabled={!allowVisitorsDraft}
                      value={visitorPasscodeDraft}
                      onChange={(e) => {
                        setVisitorPasscodeDraft(e.target.value);
                        setVisitorFeedback(null);
                      }}
                      placeholder="Mật khẩu khách (để trống = mở tự do)"
                      className="flex-1 px-2.5 py-1.5 rounded-lg border-2 border-[#2C3E50] bg-white text-xs font-mono font-bold disabled:opacity-50"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const res = bridge.setVisitorSettings?.({
                        allowVisitors: allowVisitorsDraft,
                        visitorPasscode: visitorPasscodeDraft,
                      });
                      if (res) {
                        bridge.playSuccess();
                        bridge.showToast(res.msg);
                        setVisitorFeedback(res);
                        forceRefresh();
                      }
                    }}
                    className="btn btn-sm btn-purple shrink-0"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Lưu quyền ghé thăm</span>
                  </button>
                </div>
                {visitorFeedback && (
                  <div className="text-[11px] font-bold px-2.5 py-1 rounded bg-emerald-100 text-emerald-900">
                    {visitorFeedback.msg}
                  </div>
                )}
              </div>

              {/* 1b. Quick Shortcut to Dedicated 2-Board LED Billboard Tab */}
              <div className="rounded-xl border-2 border-[#2C3E50] bg-indigo-50 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5">
                  <h3 className="font-bold text-sm text-indigo-950 flex items-center gap-1.5">
                    <Megaphone className="w-4 h-4 text-indigo-700" />
                    <span>Bảng Quảng Cáo LED Khu Phố (2 Bảng Trái &amp; Phải)</span>
                  </h3>
                  <p className="text-xs text-indigo-900">
                    Cài đặt nội dung chạy chữ riêng cho 2 bảng, cỡ chữ, màu chữ, màu nền và viền Neon tại mục <b>Bảng Quảng Cáo (2 LED)</b>.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    bridge.playClick();
                    setTab('billboard');
                  }}
                  className="btn btn-sm btn-purple shrink-0"
                >
                  <Megaphone className="w-3.5 h-3.5" />
                  <span>Mở Cài Đặt 2 Bảng LED</span>
                </button>
              </div>

              {/* 2. Member Add / Remove / Profile Editor (Parent-only) */}
              <div className="rounded-xl border-2 border-[#2C3E50] bg-white p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-sm text-[#2C3E50] flex items-center gap-1.5">
                    <UserCog className="w-4 h-4 text-indigo-600" />
                    <span>Quản Lý Thành Viên Gia Đình (Thêm / Bớt / Sửa Hồ Sơ / Reset Vị Trí)</span>
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold text-slate-500">
                      Tổng cộng: {state.members.length} thành viên
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        const res = bridge.resetAllMemberPositions?.();
                        if (res) {
                          bridge.showToast(res.msg);
                          forceRefresh();
                        }
                      }}
                      title="Đưa tất cả thành viên về đứng trước cổng nhà"
                      className="btn btn-sm bg-sky-100 text-sky-900 border border-sky-400 hover:bg-sky-200 text-[11px]"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset vị trí cả nhà về cổng</span>
                    </button>
                  </div>
                </div>

                {/* Add New Member Bar */}
                <div className="rounded-xl border-2 border-emerald-300 bg-emerald-50/80 p-2.5 flex flex-wrap items-end gap-2">
                  <div className="flex-1 min-w-[140px]">
                    <label className="block text-[10.5px] font-bold text-emerald-950 mb-0.5">
                      Tên thành viên mới
                    </label>
                    <input
                      type="text"
                      maxLength={20}
                      value={newMemberName}
                      onChange={(e) => setNewMemberName(e.target.value)}
                      placeholder="VD: Bé Bông, Ông Nội..."
                      className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-500 bg-white text-xs font-bold"
                    />
                  </div>
                  <div className="w-28">
                    <label className="block text-[10.5px] font-bold text-emerald-950 mb-0.5">
                      Vai trò
                    </label>
                    <select
                      value={newMemberRole}
                      onChange={(e) => {
                        const r = e.target.value as 'Bố' | 'Mẹ' | 'Con gái' | 'Con trai';
                        setNewMemberRole(r);
                        setNewMemberAge(r === 'Bố' || r === 'Mẹ' ? '36' : '10');
                      }}
                      className="w-full px-2 py-1.5 rounded-lg border border-emerald-500 bg-white text-xs font-bold"
                    >
                      <option value="Con gái">👧 Con gái</option>
                      <option value="Con trai">👦 Con trai</option>
                      <option value="Mẹ">👩 Mẹ</option>
                      <option value="Bố">👨 Bố</option>
                    </select>
                  </div>
                  <div className="w-16">
                    <label className="block text-[10.5px] font-bold text-emerald-950 mb-0.5">
                      Tuổi
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={120}
                      value={newMemberAge}
                      onChange={(e) => setNewMemberAge(e.target.value)}
                      className="w-full px-2 py-1.5 rounded-lg border border-emerald-500 bg-white text-xs font-bold text-center"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const res = bridge.addMember?.(newMemberName, newMemberRole, Number(newMemberAge) || undefined);
                      if (res) {
                        bridge.showToast(res.msg);
                        if (res.ok && res.member) {
                          const nm = res.member;
                          setMemberDrafts((prev) => ({
                            ...prev,
                            [nm.id]: {
                              name: nm.name,
                              age: String(nm.age ?? 10),
                              role: nm.role,
                            },
                          }));
                          setNewMemberName('');
                          forceRefresh();
                        } else {
                          bridge.playError();
                        }
                      }
                    }}
                    className="btn btn-sm btn-primary shrink-0"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>Thêm thành viên</span>
                  </button>
                </div>

                {/* Member Cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
                  {state.members.map((m) => {
                    const draft = memberDrafts[m.id] || {
                      name: m.name,
                      age: String(m.age ?? DEFAULT_MEMBER_AGES[m.id] ?? 12),
                      role: m.role || 'Con gái',
                    };
                    const isSelf = m.id === state.currentUserId;
                    const parentCount = state.members.filter((x) => bridge.isParent(x)).length;
                    const isLastParent = bridge.isParent(m) && parentCount <= 1;
                    const canRemove = !isSelf && !isLastParent && state.members.length > 1;
                    const isConfirmingDel = confirmDeleteMemberId === m.id;
                    const isStuckWater = m.scene === 'neighborhood' && isPointInBlockedWater(m.x, m.y, state.mapTheme);
                    const locLabel = bridge.getMemberLocationLabel?.(m) || (m.scene === 'neighborhood' ? '🏘️ Khu phố' : '🏠 Trong nhà');
                    return (
                      <div key={m.id} className="rounded-xl border-2 border-slate-300 bg-slate-50 p-2.5 space-y-1.5">
                        <div className="flex items-center justify-between text-xs font-bold gap-1">
                          <span className="truncate">
                            {m.outfit || '🙂'} {m.name} {isSelf ? <span className="text-[10px] text-emerald-700">(Bạn)</span> : null}
                          </span>
                          <span className="text-[10.5px] text-amber-700 shrink-0">{m.points}⭐</span>
                        </div>
                        <div className="flex items-center justify-between gap-1 text-[10.5px]">
                          <span className="truncate text-slate-600" title={`${locLabel} (${Math.round(m.x)}, ${Math.round(m.y)})`}>
                            📍 {locLabel}
                          </span>
                          {isStuckWater && (
                            <span className="px-1.5 py-0.2 rounded bg-rose-100 text-rose-800 border border-rose-300 font-bold text-[9.5px] shrink-0">
                              ⚠️ Kẹt nước
                            </span>
                          )}
                        </div>
                        <input
                          type="text"
                          maxLength={20}
                          value={draft.name}
                          onChange={(e) =>
                            setMemberDrafts((prev) => ({
                              ...prev,
                              [m.id]: { ...draft, name: e.target.value },
                            }))
                          }
                          placeholder="Tên hiển thị"
                          className="w-full px-2 py-1 rounded border border-[#2C3E50] bg-white text-xs font-bold"
                        />
                        <div className="flex items-center gap-1.5">
                          <select
                            value={draft.role}
                            onChange={(e) =>
                              setMemberDrafts((prev) => ({
                                ...prev,
                                [m.id]: { ...draft, role: e.target.value },
                              }))
                            }
                            className="flex-1 min-w-0 px-1.5 py-1 rounded border border-[#2C3E50] bg-white text-[11px] font-bold"
                          >
                            <option value="Bố">👨 Bố</option>
                            <option value="Mẹ">👩 Mẹ</option>
                            <option value="Con gái">👧 Con gái</option>
                            <option value="Con trai">👦 Con trai</option>
                          </select>
                          <label className="text-[10.5px] font-semibold text-slate-600 shrink-0">Tuổi:</label>
                          <input
                            type="number"
                            min={1}
                            max={120}
                            value={draft.age}
                            onChange={(e) =>
                              setMemberDrafts((prev) => ({
                                ...prev,
                                [m.id]: { ...draft, age: e.target.value },
                              }))
                            }
                            className="w-14 px-1.5 py-1 rounded border border-[#2C3E50] bg-white text-xs font-bold text-center"
                          />
                        </div>
                        <div className="flex items-center gap-1.5 pt-0.5">
                          <button
                            type="button"
                            onClick={() => {
                              const res = bridge.updateMemberProfile?.(m.id, {
                                name: draft.name,
                                age: Number(draft.age) || m.age || 12,
                                role: draft.role,
                              });
                              if (res) {
                                bridge.showToast(res.msg);
                                forceRefresh();
                              }
                            }}
                            className="btn btn-sm btn-primary flex-1 justify-center text-[11px]"
                          >
                            💾 Lưu
                          </button>
                          {isConfirmingDel ? (
                            <button
                              type="button"
                              onClick={() => {
                                const res = bridge.removeMember?.(m.id);
                                setConfirmDeleteMemberId(null);
                                if (res) {
                                  bridge.showToast(res.msg);
                                  forceRefresh();
                                }
                              }}
                              className="btn btn-sm btn-danger text-[10.5px] px-2"
                              title="Bấm lần nữa để xóa thành viên"
                            >
                              Xác nhận xóa
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={!canRemove}
                              onClick={() => setConfirmDeleteMemberId(m.id)}
                              title={
                                isSelf
                                  ? 'Không thể xóa tài khoản đang đăng nhập'
                                  : isLastParent
                                    ? 'Cần giữ lại ít nhất 1 Phụ Huynh'
                                    : `Xóa ${m.name}`
                              }
                              className="btn btn-sm bg-rose-100 text-rose-700 border border-rose-300 disabled:opacity-40 disabled:cursor-not-allowed px-2"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const res = bridge.resetMemberPosition?.(m.id);
                            if (res) {
                              bridge.showToast(res.msg);
                              forceRefresh();
                            }
                          }}
                          title={`Đưa ${m.name} về đứng trước cổng nhà`}
                          className={`btn btn-sm w-full justify-center text-[11px] ${
                            isStuckWater
                              ? 'bg-rose-600 text-white border border-rose-800 hover:bg-rose-700'
                              : 'bg-sky-100 text-sky-900 border border-sky-400 hover:bg-sky-200'
                          }`}
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          <span>{isStuckWater ? '🆘 Giải cứu về cổng nhà' : 'Reset vị trí về cổng nhà'}</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 2A. Adjust Kids Points (Thưởng Thêm / Phạt / Sửa Điểm) */}
              {kids.length > 0 && (
                <div className="rounded-xl border-2 border-[#2C3E50] bg-rose-50 p-3.5 space-y-3">
                  <div>
                    <h3 className="font-bold text-sm text-rose-900">
                      ⚖️ Điều Chỉnh Điểm Hiện Tại Của Các Con (Thưởng Thêm / Phạt / Sửa Điểm)
                    </h3>
                    <p className="text-xs text-rose-800 mt-0.5">
                      Dùng khi cần cộng/trừ điểm phạt hoặc điều chỉnh lại số điểm sao cho công bằng. Mọi thay đổi được ghi vào Nhật ký &amp; đồng bộ sang máy các con. (Riêng cấu hình điểm thưởng chung từng hoạt động do Admin quản lý đồng bộ mọi khu phố).
                    </p>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {kids.map((kid) => {
                      const inputVal = pointInputs[kid.id] ?? String(kid.points);
                      const reasonVal = pointReasons[kid.id] ?? '';
                      return (
                        <div
                          key={kid.id}
                          className="rounded-xl border-2 border-[#2C3E50] bg-white p-3 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="font-bold text-sm">
                              {kid.role === 'Con trai' ? '👦' : '👧'} {kid.name}
                            </div>
                            <span className="points-pill text-xs">{kid.points}⭐</span>
                          </div>
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleAdjustKidPoints(kid.id, kid.points - 10, reasonVal)}
                              className="px-2 py-1 rounded bg-rose-600 text-white text-xs font-bold cursor-pointer"
                            >
                              -10⭐
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAdjustKidPoints(kid.id, kid.points - 5, reasonVal)}
                              className="px-2 py-1 rounded bg-rose-500 text-white text-xs font-bold cursor-pointer"
                            >
                              -5⭐
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAdjustKidPoints(kid.id, kid.points + 5, reasonVal)}
                              className="px-2 py-1 rounded bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                            >
                              +5⭐
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAdjustKidPoints(kid.id, kid.points + 10, reasonVal)}
                              className="px-2 py-1 rounded bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                            >
                              +10⭐
                            </button>
                          </div>
                          <input
                            type="text"
                            placeholder="Lý do thưởng / phạt (tùy chọn)..."
                            value={reasonVal}
                            onChange={(e) =>
                              setPointReasons((prev) => ({ ...prev, [kid.id]: e.target.value }))
                            }
                            className="w-full px-2.5 py-1 rounded border border-slate-300 text-xs"
                          />
                          <div className="flex gap-1.5">
                            <input
                              type="number"
                              min={0}
                              max={99999}
                              value={inputVal}
                              onChange={(e) =>
                                setPointInputs((prev) => ({ ...prev, [kid.id]: e.target.value }))
                              }
                              className="flex-1 px-2.5 py-1 rounded border-2 border-[#2C3E50] text-xs font-bold"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                handleAdjustKidPoints(kid.id, Number(inputVal) || 0, reasonVal);
                                setPointInputs((prev) => {
                                  const copy = { ...prev };
                                  delete copy[kid.id];
                                  return copy;
                                });
                              }}
                              className="btn btn-sm btn-primary"
                            >
                              💾 Đặt điểm
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* 2B. Other Families Directory (Read-Only) */}
              <div className="rounded-xl border-2 border-[#2C3E50] bg-amber-50/70 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-bold text-sm text-amber-950 flex items-center gap-1.5">
                      <Eye className="w-4 h-4 text-amber-700" />
                      <span>🏘️ Các Gia Đình Khác Đang Tham Gia (Chỉ Xem)</span>
                    </h3>
                    <p className="text-[11px] text-amber-900/80">
                      Hiển thị danh sách thành viên các gia đình khác (nếu có) trên cùng máy chủ — chỉ xem, không thể chỉnh sửa hay truy cập mật khẩu.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={loadingOtherFamilies}
                    onClick={loadOtherFamilies}
                    className="btn btn-sm btn-accent"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${loadingOtherFamilies ? 'animate-spin' : ''}`} />
                    <span>{loadingOtherFamilies ? 'Đang tải...' : 'Làm mới danh sách'}</span>
                  </button>
                </div>

                {loadingOtherFamilies && otherFamilies.length === 0 ? (
                  <div className="text-xs text-slate-500 italic py-2">Đang tìm kiếm các gia đình khác trên hệ thống...</div>
                ) : otherFamilies.length === 0 ? (
                  <div className="rounded-lg border border-amber-200 bg-white/80 p-3 text-xs text-slate-600">
                    Chưa phát hiện gia đình nào khác trên cơ sở dữ liệu dùng chung (hoặc máy chưa kết nối Internet/Firebase).
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {otherFamilies.map((fam) => (
                      <div key={fam.slug} className="rounded-xl border-2 border-amber-300 bg-white p-3 space-y-2 shadow-sm">
                        <div className="flex items-center justify-between gap-2 border-b border-amber-100 pb-1.5">
                          <div className="font-extrabold text-xs text-[#2C3E50]">
                            🏡 Gia đình {fam.familyName}
                          </div>
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 border border-slate-300 text-[10px] font-bold text-slate-600">
                            👁️ Chỉ xem · {fam.members.length} thành viên
                          </span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {fam.members.map((fm) => (
                            <div
                              key={fm.id || fm.name}
                              className="px-2 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] flex items-center gap-1.5"
                            >
                              <span>{fm.outfit || (fm.role === 'Bố' ? '👨' : fm.role === 'Mẹ' ? '👩' : fm.role === 'Con trai' ? '👦' : '👧')}</span>
                              <span className="font-bold text-slate-800">{fm.name}</span>
                              <span className="text-[10px] text-slate-500">
                                ({fm.role}{fm.age ? `, ${fm.age}t` : ''})
                              </span>
                              <span className="text-[10px] font-bold text-amber-600">{fm.points}⭐</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* 3. BGM Sound Themes & Live Real-World Weather */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border-2 border-[#2C3E50] bg-emerald-50 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-bold text-sm text-emerald-950 flex items-center gap-1.5">
                      <Music2 className="w-4 h-4 text-emerald-700" />
                      <span>Chủ Đề Âm Thanh Nền</span>
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        bridge.toggleAudioMuted?.();
                        forceRefresh();
                      }}
                      className={`px-2.5 py-1 rounded-lg text-xs font-bold border-2 cursor-pointer ${
                        isMuted
                          ? 'bg-rose-100 border-rose-500 text-rose-800'
                          : 'bg-emerald-600 border-emerald-800 text-white'
                      }`}
                    >
                      {isMuted ? '🔇 Đang tắt tiếng' : '🔊 Đang phát nhạc'}
                    </button>
                  </div>
                  <div className="space-y-1.5">
                    {BGM_THEME_OPTIONS.map((t) => {
                      const active = t.id === activeBgmTheme;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            bridge.setBgmTheme?.(t.id as BgmThemeId);
                            bridge.playClick();
                            bridge.showToast(`🎵 Đã chuyển nhạc nền: ${t.icon} ${t.name}`);
                            forceRefresh();
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg border-2 text-xs transition cursor-pointer ${
                            active
                              ? 'bg-white border-emerald-600 font-bold text-emerald-950 shadow-sm'
                              : 'bg-white/70 border-slate-200 hover:border-emerald-400 text-slate-700'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span>
                              {t.icon} {t.name}
                            </span>
                            {active && <span className="text-[10px] text-emerald-700">✓ Đang chọn</span>}
                          </div>
                          <div className="text-[10.5px] font-normal text-slate-500">{t.desc}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border-2 border-[#2C3E50] bg-sky-50 p-3.5 space-y-2.5 flex flex-col justify-between">
                  <div className="space-y-2">
                    <h3 className="font-bold text-sm text-sky-950 flex items-center gap-1.5">
                      <Compass className="w-4 h-4 text-sky-700" />
                      <span>Thời Tiết Thực Tế Ngoài Đời (Live Weather)</span>
                    </h3>
                    <p className="text-xs text-sky-800 leading-snug">
                      Bầu trời, mưa, sấm chớp, tuyết hay sương mù trong Khu phố tự động đồng bộ theo thời tiết thực tế khu vực bạn đang sinh sống.
                    </p>
                    <div className="rounded-xl border-2 border-sky-300 bg-white p-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <span className="text-3xl">{weatherInfo?.icon || '🌤️'}</span>
                        <div>
                          <div className="font-extrabold text-sm text-slate-900">
                            {weatherInfo ? `${weatherInfo.label} · ${weatherInfo.tempC}°C` : 'Đang tải thời tiết...'}
                          </div>
                          <div className="text-[11px] text-slate-500">
                            {weatherInfo
                              ? `${weatherInfo.locationLabel} · Gió ${weatherInfo.windKmh} km/h`
                              : 'Múi giờ trình duyệt'}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={refreshingWeather}
                      onClick={async () => {
                        setRefreshingWeather(true);
                        try {
                          const w = await bridge.refreshWeather?.(false);
                          if (w) bridge.showToast(`🌦️ Thời tiết: ${w.icon} ${w.label} (${w.tempC}°C)`);
                        } finally {
                          setRefreshingWeather(false);
                          forceRefresh();
                        }
                      }}
                      className="btn btn-sm btn-accent flex-1 justify-center"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${refreshingWeather ? 'animate-spin' : ''}`} />
                      <span>Cập nhật lại</span>
                    </button>
                    <button
                      type="button"
                      disabled={refreshingWeather}
                      onClick={async () => {
                        setRefreshingWeather(true);
                        try {
                          const w = await bridge.refreshWeather?.(true);
                          if (w) bridge.showToast(`📍 Đã lấy thời tiết GPS: ${w.icon} ${w.tempC}°C`);
                        } finally {
                          setRefreshingWeather(false);
                          forceRefresh();
                        }
                      }}
                      className="btn btn-sm btn-primary flex-1 justify-center"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Lấy theo GPS thực</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* 4. Family Activity Logs (moved into Family menu) */}
              <div className="rounded-xl border-2 border-[#2C3E50] bg-white p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold text-sm text-[#2C3E50] flex items-center gap-1.5">
                    <History className="w-4 h-4 text-slate-700" />
                    <span>Nhật Ký Gia Đình (Tự động phát hiện bấm hoàn thành dồn dập &lt; 60s)</span>
                  </h3>
                  <span className="text-[11px] font-semibold text-slate-500">
                    Hiển thị {Math.min(60, state.activityLogs.length)}/{state.activityLogs.length} mục gần nhất
                  </span>
                </div>
                {state.activityLogs.length === 0 ? (
                  <p className="text-xs text-slate-500">Chưa có nhật ký hoạt động nào.</p>
                ) : (
                  <div className="max-h-80 overflow-y-auto space-y-2 pr-1">
                    {state.activityLogs.slice(0, 60).map((log) => {
                      const isRapid = rapidAlertIds.has(log.id);
                      return (
                        <div
                          key={log.id}
                          className={`rounded-lg border p-2.5 text-xs flex items-center justify-between gap-2 ${
                            isRapid
                              ? 'bg-rose-50 border-rose-400 text-rose-900'
                              : 'bg-slate-50 border-slate-300 text-slate-700'
                          }`}
                        >
                          <div>
                            <strong>{log.memberName}</strong>: {log.detail}
                            {isRapid && (
                              <span className="ml-2 inline-flex items-center gap-1 font-bold text-rose-700">
                                <AlertTriangle className="w-3.5 h-3.5" />
                                Cảnh báo: Bấm hoàn thành liên tiếp quá nhanh (&lt; 60s)!
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-500 shrink-0 tabular-nums">
                            {new Date(log.ts).toLocaleString('vi-VN')}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'map' && (
            <div className="space-y-4">
              {/* Map Toolbar & Data Guarantee Banner */}
              <div className="rounded-xl border-2 border-[#2C3E50] bg-teal-50 p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-extrabold text-sm text-teal-950 flex items-center gap-1.5">
                      <Layers className="w-4 h-4 text-teal-700" />
                      <span>Tùy Chỉnh Bản Đồ Khu Phố (Công Trình Chức Năng &amp; Trang Trí)</span>
                    </h3>
                    <p className="text-xs text-teal-900 mt-0.5">
                      Kéo thả bất kỳ tòa nhà nào để dời vị trí. Bố mẹ có thể <b>ẩn / thêm lại</b> công trình chức năng (<b>dữ liệu điểm, túi đồ, thú cưng &amp; bài học của thành viên vẫn giữ nguyên 100%</b>), hoặc <b>thêm / xóa / tùy biến kiến trúc trang trí</b> từ thư viện bên dưới.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handleAddParkingLot}
                      className="btn btn-sm text-white"
                      style={{ background: '#0284C7' }}
                      title="Thêm một Bãi Đỗ Xe 4 Ô mới lên bản đồ (tự nối đường nhựa ra phố)"
                    >
                      <PlusCircle className="w-3.5 h-3.5" />
                      <span>🅿️ Thêm bãi đỗ xe</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setDraftLayouts((prev) => getThemePresetBuildingLayouts(draftMapTheme, prev));
                        setDraftDecor(getThemePresetDecorativeBuildings(draftMapTheme));
                        bridge.playClick();
                        bridge.showToast('✨ Đã sắp xếp lại toàn bộ công trình theo bố cục chuẩn của địa hình đang chọn!');
                      }}
                      className="btn btn-sm"
                      style={{ background: '#0F766E' }}
                      title="Xếp lại công trình theo bố cục chuẩn của địa hình đang chọn"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>Xếp mẫu địa hình này</span>
                    </button>
                    <button type="button" onClick={handleResetBuildingLayouts} className="btn btn-sm" style={{ background: '#64748B' }}>
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Mặc định gốc</span>
                    </button>
                    <button type="button" onClick={handleSaveBuildingLayouts} className="btn btn-sm btn-primary">
                      <Save className="w-3.5 h-3.5" />
                      <span>Lưu bản đồ</span>
                    </button>
                  </div>
                </div>

                {/* Quick Legend + Hidden Buildings Restore Strip */}
                <div className="flex flex-wrap items-center gap-2 pt-1.5 border-t border-teal-200 text-[11px]">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-white border border-[#2C3E50] font-bold text-[#2C3E50]">
                    🏛️ Công trình chức năng ({previewLocations.length - hiddenFunctionalLocations.length}/{previewLocations.length} đang hiện)
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-100 border border-sky-700 font-bold text-sky-950">
                    🅿️ Bãi đỗ xe ({getAllActiveParkingLots(previewLocations, draftDecor).length} bãi)
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-100 border border-emerald-700 font-bold text-emerald-950">
                    🌳 Trang trí &amp; Kiến trúc ({draftDecor.filter((d) => d.variant !== 'parking_lot').length} mục)
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-100 border border-amber-700 font-bold text-amber-950">
                    📺 2 Bảng LED &amp; Bảng Vàng (có thể dời &amp; xoay)
                  </span>
                  {hiddenFunctionalLocations.length > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-rose-100 border border-rose-400 font-bold text-rose-800">
                      🙈 Đang ẩn: {hiddenFunctionalLocations.length}
                    </span>
                  )}
                </div>

                {hiddenFunctionalLocations.length > 0 && (
                  <div className="rounded-lg border border-rose-300 bg-rose-50/90 p-2 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="font-extrabold text-rose-900 mr-1">Công trình đang ẩn khỏi map (bấm để thêm lại):</span>
                    {hiddenFunctionalLocations.map((hl) => (
                      <button
                        key={hl.id}
                        type="button"
                        onClick={() => handleToggleFunctionalHidden(hl)}
                        className="px-2 py-0.5 rounded-lg bg-white border border-rose-400 hover:bg-emerald-50 hover:border-emerald-500 text-rose-900 font-bold cursor-pointer inline-flex items-center gap-1"
                      >
                        <span>{hl.icon}</span>
                        <span>{hl.name.replace(/B2KS/gi, familyBrand)}</span>
                        <span className="text-emerald-700">➕ Hiện lại</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Map Terrain Theme Selector */}
              <div className="rounded-xl border-2 border-[#2C3E50] bg-white p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-extrabold text-sm text-[#2C3E50]">
                      🏞️ Chọn Dạng Địa Hình Bản Đồ Khu Phố (5 Phong Cách)
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Thay đổi cảnh quan đồi cỏ, hồ nước, bờ sông hay lối đá uốn lượn — tạo bản sắc riêng khác biệt cho khu phố nhà bạn!
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-teal-50 border border-teal-300 text-[11px] font-bold text-teal-900">
                    Đang chọn: {MAP_TERRAIN_THEMES.find((t) => t.id === draftMapTheme)?.icon}{' '}
                    {MAP_TERRAIN_THEMES.find((t) => t.id === draftMapTheme)?.name}
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
                  {MAP_TERRAIN_THEMES.map((theme) => {
                    const active = draftMapTheme === theme.id;
                    return (
                      <button
                        key={theme.id}
                        type="button"
                        onClick={() => {
                          bridge.playClick();
                          setDraftMapTheme(theme.id);
                          setDraftLayouts((prev) => getThemePresetBuildingLayouts(theme.id, prev));
                          setDraftDecor(getThemePresetDecorativeBuildings(theme.id));
                          bridge.showToast(`🏞️ Đã đổi bố cục sang "${theme.name}" — hãy xem trước & bấm "Lưu bản đồ" để áp dụng!`);
                        }}
                        className={`text-left rounded-xl border-2 p-2.5 transition cursor-pointer flex flex-col justify-between gap-1.5 ${
                          active
                            ? 'bg-teal-600 border-slate-950 text-white shadow-md'
                            : 'bg-slate-50 border-slate-300 text-slate-800 hover:border-teal-500'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-lg">{theme.icon}</span>
                          <span
                            className="w-4 h-4 rounded-full border border-white/80 shrink-0"
                            style={{ backgroundColor: theme.previewColor }}
                          />
                        </div>
                        <div className="text-xs font-extrabold leading-tight">{theme.name}</div>
                        <div className={`text-[10px] leading-snug line-clamp-2 ${active ? 'text-teal-50' : 'text-slate-500'}`}>
                          {theme.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Interactive 1:1 Scaled 2D Map Editor Canvas */}
              <div className="rounded-xl border-2 border-[#2C3E50] bg-white p-3 space-y-3">
                {/* Scale & Live Overlap Diagnostic Strip */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 border border-slate-300 font-bold text-slate-700">
                    📐 Tỉ lệ 1:1 chuẩn bản đồ 3D ({STREET_WORLD.width}×{STREET_WORLD.height}px) • Mũi tên <span className="text-sky-700 font-black">▼</span> là mặt cửa chính
                  </span>
                  {mapOverlapInfo.warnings.length === 0 ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-100 border border-emerald-400 font-extrabold text-emerald-900">
                      ✅ Không có công trình nào bị đè lên nhau hay vỉa hè
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-100 border border-rose-500 font-extrabold text-rose-900">
                      ⚠️ Có {mapOverlapInfo.warnings.length} công trình bị chạm / đè (viền đỏ)
                    </span>
                  )}
                </div>

                {mapOverlapInfo.warnings.length > 0 && (
                  <div className="rounded-lg border border-rose-300 bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-900 flex flex-wrap gap-x-3 gap-y-1">
                    {mapOverlapInfo.warnings.slice(0, 4).map((w) => (
                      <span key={w.key}>
                        <b>• {w.name}</b> đè lên: {w.reasons.slice(0, 2).join(', ')}
                      </span>
                    ))}
                    {mapOverlapInfo.warnings.length > 4 && (
                      <span className="font-bold">+{mapOverlapInfo.warnings.length - 4} mục khác...</span>
                    )}
                  </div>
                )}

                <div
                  ref={mapBoardRef}
                  onPointerMove={handleMapPointerMove}
                  onPointerUp={() => {
                    draggingItemRef.current = null;
                  }}
                  onPointerLeave={() => {
                    draggingItemRef.current = null;
                  }}
                  className="relative w-full aspect-[3900/2700] rounded-xl border-2 border-[#2C3E50] overflow-hidden select-none touch-none"
                  style={{
                    background:
                      draftMapTheme === 'low_hills'
                        ? 'linear-gradient(180deg, #BAE6FD 0%, #BAE6FD 8.33%, #BEF264 8.33%, #84CC16 100%)'
                        : draftMapTheme === 'winding_paths'
                          ? 'linear-gradient(180deg, #BAE6FD 0%, #BAE6FD 8.33%, #BBF7D0 8.33%, #6EE7B7 100%)'
                          : 'linear-gradient(180deg, #BAE6FD 0%, #BAE6FD 8.33%, #A7F3D0 8.33%, #86EFAC 100%)',
                  }}
                >
                  {/* Terrain Theme Visual Overlay on 1:1 Editor */}
                  {draftMapTheme === 'lake_park' && draftTerrainCfg.lake && (
                    <>
                      <div
                        className="absolute rounded-full bg-sky-400/90 border-[3px] border-amber-200 pointer-events-none"
                        style={{
                          left: `${(draftTerrainCfg.lake.cx / STREET_WORLD.width) * 100}%`,
                          top: `${(draftTerrainCfg.lake.cy / STREET_WORLD.height) * 100}%`,
                          width: `${((draftTerrainCfg.lake.lakeRx * 2) / STREET_WORLD.width) * 100}%`,
                          height: `${((draftTerrainCfg.lake.lakeRy * 2) / STREET_WORLD.height) * 100}%`,
                          transform: 'translate(-50%, -50%)',
                        }}
                      />
                      <div
                        className="absolute rounded-full bg-emerald-400 border-[3px] border-amber-200 pointer-events-none"
                        style={{
                          left: `${(draftTerrainCfg.lake.cx / STREET_WORLD.width) * 100}%`,
                          top: `${(draftTerrainCfg.lake.cy / STREET_WORLD.height) * 100}%`,
                          width: `${((draftTerrainCfg.lake.islandRx * 2) / STREET_WORLD.width) * 100}%`,
                          height: `${((draftTerrainCfg.lake.islandRy * 2) / STREET_WORLD.height) * 100}%`,
                          transform: 'translate(-50%, -50%)',
                        }}
                      />
                    </>
                  )}
                  {draftMapTheme === 'riverside' && draftTerrainCfg.midRiver && (() => {
                    const rv = draftTerrainCfg.midRiver;
                    const buildRivPts = (halfW: number) => {
                      const topPts: string[] = [];
                      const botPts: string[] = [];
                      for (let x = 0; x <= STREET_WORLD.width; x += 80) {
                        const cy = getRiverCenterYAtX(x);
                        topPts.push(`${x},${Math.round(cy - halfW)}`);
                        botPts.unshift(`${x},${Math.round(cy + halfW)}`);
                      }
                      return [...topPts, ...botPts].join(' ');
                    };
                    return (
                      <svg
                        viewBox={`0 0 ${STREET_WORLD.width} ${STREET_WORLD.height}`}
                        preserveAspectRatio="none"
                        className="absolute inset-0 w-full h-full pointer-events-none"
                      >
                        <polygon points={buildRivPts(rv.bankHalfW)} fill="#FDE68A" />
                        <polygon points={buildRivPts(rv.waterHalfW)} fill="#0EA5E9" />
                      </svg>
                    );
                  })()}
                  {draftMapTheme === 'low_hills' && (
                    <>
                      <div
                        className="absolute rounded-2xl bg-lime-400/55 border-2 border-stone-500/70 pointer-events-none"
                        style={{
                          left: `${(670 / STREET_WORLD.width) * 100}%`,
                          top: `${(900 / STREET_WORLD.height) * 100}%`,
                          width: `${(2560 / STREET_WORLD.width) * 100}%`,
                          height: `${(960 / STREET_WORLD.height) * 100}%`,
                        }}
                      />
                      {(draftTerrainCfg.hillMounds || []).map((m, hi) => (
                        <div
                          key={hi}
                          className="absolute rounded-full bg-lime-700/25 border border-lime-800/35 pointer-events-none"
                          style={{
                            left: `${(m.x / STREET_WORLD.width) * 100}%`,
                            top: `${(m.y / STREET_WORLD.height) * 100}%`,
                            width: `${((m.rx * 2) / STREET_WORLD.width) * 100}%`,
                            height: `${((m.ry * 2) / STREET_WORLD.height) * 100}%`,
                            transform: 'translate(-50%, -50%)',
                          }}
                        />
                      ))}
                    </>
                  )}
                  {draftMapTheme === 'winding_paths' && (
                    <svg
                      viewBox={`0 0 ${STREET_WORLD.width} ${STREET_WORLD.height}`}
                      preserveAspectRatio="none"
                      className="absolute inset-0 w-full h-full pointer-events-none"
                    >
                      <path
                        d="M420,680 C860,740 1280,920 1620,1180 M2280,1180 C2620,920 3040,740 3440,680 M460,1840 C880,1860 1280,1780 1620,1690 M2280,1690 C2620,1780 3020,1860 3440,1840"
                        fill="none"
                        stroke="#E7E5E4"
                        strokeWidth="26"
                        strokeDasharray="28 16"
                        strokeLinecap="round"
                      />
                    </svg>
                  )}

                  {/* Bridges Layer */}
                  {draftTerrainCfg.bridges.map((br) => (
                    <div
                      key={br.id}
                      className={`absolute pointer-events-none border-2 flex flex-col items-center justify-between ${
                        br.style === 'wood' ? 'bg-amber-700 border-amber-950' : 'bg-white border-sky-600 shadow-sm'
                      }`}
                      style={{
                        left: `${(br.x1 / STREET_WORLD.width) * 100}%`,
                        top: `${(br.y1 / STREET_WORLD.height) * 100}%`,
                        width: `${((br.x2 - br.x1) / STREET_WORLD.width) * 100}%`,
                        height: `${((br.y2 - br.y1) / STREET_WORLD.height) * 100}%`,
                      }}
                    >
                      {br.style !== 'wood' && (
                        <>
                          <div className="w-2.5 h-1.5 rounded-full bg-amber-400 border border-sky-700 -mt-1" />
                          <div className="w-full h-[2px] bg-sky-400/80" />
                          <div className="w-2.5 h-1.5 rounded-full bg-amber-400 border border-sky-700 -mb-1" />
                        </>
                      )}
                    </div>
                  ))}

                  {/* Northern Fence Line (y = MAP_FENCE_Y = 225) */}
                  <div
                    className="absolute left-0 right-0 border-b-[2px] border-dashed border-white/95 pointer-events-none"
                    style={{ top: 0, height: `${(MAP_FENCE_Y / STREET_WORLD.height) * 100}%` }}
                  />

                  {/* Roundabout Layer (winding_paths) */}
                  {draftTerrainCfg.roundabout && (() => {
                    const rb = draftTerrainCfg.roundabout;
                    return (
                      <>
                        <div
                          className="absolute rounded-full bg-[#E7E5E4] pointer-events-none"
                          style={{
                            left: `${(rb.cx / STREET_WORLD.width) * 100}%`,
                            top: `${(rb.cy / STREET_WORLD.height) * 100}%`,
                            width: `${((rb.outerSwR * 2) / STREET_WORLD.width) * 100}%`,
                            height: `${((rb.outerSwR * 2) / STREET_WORLD.height) * 100}%`,
                            transform: 'translate(-50%, -50%)',
                          }}
                        />
                        <div
                          className="absolute rounded-full bg-stone-600 border-2 border-amber-200 pointer-events-none"
                          style={{
                            left: `${(rb.cx / STREET_WORLD.width) * 100}%`,
                            top: `${(rb.cy / STREET_WORLD.height) * 100}%`,
                            width: `${((rb.roadOuterR * 2) / STREET_WORLD.width) * 100}%`,
                            height: `${((rb.roadOuterR * 2) / STREET_WORLD.height) * 100}%`,
                            transform: 'translate(-50%, -50%)',
                          }}
                        />
                        <div
                          className="absolute rounded-full bg-[#E7E5E4] pointer-events-none"
                          style={{
                            left: `${(rb.cx / STREET_WORLD.width) * 100}%`,
                            top: `${(rb.cy / STREET_WORLD.height) * 100}%`,
                            width: `${((rb.roadInnerR * 2) / STREET_WORLD.width) * 100}%`,
                            height: `${((rb.roadInnerR * 2) / STREET_WORLD.height) * 100}%`,
                            transform: 'translate(-50%, -50%)',
                          }}
                        />
                        <div
                          className="absolute rounded-full bg-emerald-400 pointer-events-none"
                          style={{
                            left: `${(rb.cx / STREET_WORLD.width) * 100}%`,
                            top: `${(rb.cy / STREET_WORLD.height) * 100}%`,
                            width: `${((rb.innerSwR * 2) / STREET_WORLD.width) * 100}%`,
                            height: `${((rb.innerSwR * 2) / STREET_WORLD.height) * 100}%`,
                            transform: 'translate(-50%, -50%)',
                          }}
                        />
                      </>
                    );
                  })()}

                  {/* Brick Sidewalks Layer (1:1 exact world pixel bounds from active theme) */}
                  {draftTerrainCfg.hRoads.map((hr) => {
                    const x1 = hr.xStart ?? 0;
                    const x2 = hr.xEnd ?? STREET_WORLD.width;
                    return (
                      <div
                        key={`sw_${hr.id}`}
                        className="absolute pointer-events-none"
                        style={{
                          backgroundColor: draftTerrainCfg.roadSurface === 'country' ? '#E7D3B0' : draftTerrainCfg.roadSurface === 'cobble' ? '#E7E5E4' : '#E6C29F',
                          left: `${(x1 / STREET_WORLD.width) * 100}%`,
                          width: `${((x2 - x1) / STREET_WORLD.width) * 100}%`,
                          top: `${(hr.swTop / STREET_WORLD.height) * 100}%`,
                          height: `${((hr.swBot - hr.swTop) / STREET_WORLD.height) * 100}%`,
                        }}
                      />
                    );
                  })}
                  {draftTerrainCfg.vRoads.map((vr) => {
                    const y1 = vr.yStart ?? MAP_FENCE_Y;
                    const y2 = vr.yEnd ?? STREET_WORLD.height;
                    return (
                      <div
                        key={`sw_${vr.id}`}
                        className="absolute pointer-events-none"
                        style={{
                          backgroundColor: draftTerrainCfg.roadSurface === 'country' ? '#E7D3B0' : draftTerrainCfg.roadSurface === 'cobble' ? '#E7E5E4' : '#E6C29F',
                          top: `${(y1 / STREET_WORLD.height) * 100}%`,
                          height: `${((y2 - y1) / STREET_WORLD.height) * 100}%`,
                          left: `${(vr.swLeft / STREET_WORLD.width) * 100}%`,
                          width: `${((vr.swRight - vr.swLeft) / STREET_WORLD.width) * 100}%`,
                        }}
                      />
                    );
                  })}

                  {/* Asphalt / Cobble / Country Roads Layer */}
                  {draftTerrainCfg.hRoads.map((hr) => {
                    const x1 = hr.xStart ?? 0;
                    const x2 = hr.xEnd ?? STREET_WORLD.width;
                    return (
                      <div
                        key={`rd_${hr.id}`}
                        className="absolute border-y border-amber-300/80 pointer-events-none flex items-center"
                        style={{
                          backgroundColor: draftTerrainCfg.roadSurface === 'waterfront' ? '#1E293B' : draftTerrainCfg.roadSurface === 'cobble' ? '#57534E' : '#475569',
                          left: `${(x1 / STREET_WORLD.width) * 100}%`,
                          width: `${((x2 - x1) / STREET_WORLD.width) * 100}%`,
                          top: `${(hr.roadTop / STREET_WORLD.height) * 100}%`,
                          height: `${(hr.roadH / STREET_WORLD.height) * 100}%`,
                        }}
                      >
                        <div className="w-full border-t border-dashed border-amber-200/85" />
                      </div>
                    );
                  })}
                  {draftTerrainCfg.vRoads.map((vr) => {
                    const y1 = vr.yStart ?? MAP_FENCE_Y;
                    const y2 = vr.yEnd ?? STREET_WORLD.height;
                    return (
                      <div
                        key={`rd_${vr.id}`}
                        className="absolute border-x border-amber-300/80 pointer-events-none flex justify-center"
                        style={{
                          backgroundColor: draftTerrainCfg.roadSurface === 'waterfront' ? '#1E293B' : draftTerrainCfg.roadSurface === 'cobble' ? '#57534E' : '#475569',
                          top: `${(y1 / STREET_WORLD.height) * 100}%`,
                          height: `${((y2 - y1) / STREET_WORLD.height) * 100}%`,
                          left: `${(vr.roadLeft / STREET_WORLD.width) * 100}%`,
                          width: `${(vr.roadW / STREET_WORLD.width) * 100}%`,
                        }}
                      >
                        <div className="h-full border-l border-dashed border-amber-200/85" />
                      </div>
                    );
                  })}

                  {/* Auto-Generated Parking Lot Connecting Spur Roads (Primary + Added Lots) */}
                  {(() => {
                    const activeLots = getAllActiveParkingLots(previewLocations, draftDecor);
                    if (activeLots.length === 0) return null;
                    const swColor = draftTerrainCfg.roadSurface === 'country' ? '#E7D3B0' : draftTerrainCfg.roadSurface === 'cobble' ? '#E7E5E4' : '#E6C29F';
                    const rdColor = draftTerrainCfg.roadSurface === 'waterfront' ? '#1E293B' : draftTerrainCfg.roadSurface === 'cobble' ? '#57534E' : '#475569';
                    const allSpurs = activeLots.flatMap((lot) =>
                      getParkingLotAccessRoadRects(lot, draftMapTheme).map((sp, si) => ({
                        key: `${lot.id}_${si}`,
                        sp,
                      }))
                    );
                    return (
                      <>
                        {allSpurs.map(({ key, sp }) => (
                          <div
                            key={`p_sw_${key}`}
                            className="absolute pointer-events-none"
                            style={{
                              backgroundColor: swColor,
                              left: `${((sp.cx - sp.swWidth / 2) / STREET_WORLD.width) * 100}%`,
                              width: `${(sp.swWidth / STREET_WORLD.width) * 100}%`,
                              top: `${((sp.cy - sp.swHeight / 2) / STREET_WORLD.height) * 100}%`,
                              height: `${(sp.swHeight / STREET_WORLD.height) * 100}%`,
                            }}
                          />
                        ))}
                        {allSpurs.map(({ key, sp }) => (
                          <div
                            key={`p_rd_${key}`}
                            className="absolute pointer-events-none border border-amber-300/70"
                            style={{
                              backgroundColor: rdColor,
                              left: `${((sp.cx - sp.width / 2) / STREET_WORLD.width) * 100}%`,
                              width: `${(sp.width / STREET_WORLD.width) * 100}%`,
                              top: `${((sp.cy - sp.height / 2) / STREET_WORLD.height) * 100}%`,
                              height: `${(sp.height / STREET_WORLD.height) * 100}%`,
                            }}
                          />
                        ))}
                      </>
                    );
                  })()}

                  {/* Editable Landmarks (Leaderboard & 2 LED Billboards at exact 1:1 scale, draggable & rotatable) */}
                  {previewLandmarks.map((lm) => {
                    const rotY = lm.rotY || 0;
                    const deg = Math.round((rotY * 180) / Math.PI);
                    const isSelected = selectedMapKind === 'landmark' && selectedLandmarkId === lm.id;
                    const hasOverlap = mapOverlapInfo.overlappingKeys.has(`landmark:${lm.id}`);
                    return (
                      <div
                        key={lm.id}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          draggingItemRef.current = { kind: 'landmark', id: lm.id };
                          setSelectedMapKind('landmark');
                          setSelectedLandmarkId(lm.id);
                          (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
                        }}
                        style={{
                          left: `${(lm.x / STREET_WORLD.width) * 100}%`,
                          top: `${(lm.y / STREET_WORLD.height) * 100}%`,
                          width: `${(lm.widthPx / STREET_WORLD.width) * 100}%`,
                          height: `${(lm.depthPx / STREET_WORLD.height) * 100}%`,
                          transform: `translate(-50%, -50%) rotate(${-deg}deg)`,
                        }}
                        className={`absolute cursor-grab active:cursor-grabbing border-2 rounded flex items-center justify-center gap-0.5 text-[8.5px] font-bold shadow-sm transition-shadow ${
                          hasOverlap
                            ? isSelected
                              ? 'bg-rose-300/95 border-rose-900 ring-2 ring-rose-600 text-rose-950 z-30'
                              : 'bg-rose-200/90 border-rose-700 ring-2 ring-rose-500 text-rose-950 z-20'
                            : isSelected
                              ? 'bg-amber-300 border-slate-950 ring-2 ring-amber-500 text-slate-950 z-30'
                              : 'bg-amber-100/95 border-amber-800 text-amber-950 z-15 hover:bg-amber-200'
                        }`}
                        title={`${lm.name} (${lm.widthPx}×${lm.depthPx}px • X=${lm.x}, Y=${lm.y}, Xoay=${((deg % 360) + 360) % 360}°)`}
                      >
                        <div style={{ transform: `rotate(${deg}deg)` }} className="flex items-center gap-0.5 pointer-events-none truncate px-0.5">
                          <span>{hasOverlap ? '⚠️' : lm.icon}</span>
                          <span className="hidden md:inline truncate">{lm.name}</span>
                        </div>
                        <span
                          className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 text-[8px] leading-none font-black text-amber-900 bg-white/95 rounded-full px-0.5 border border-amber-700 pointer-events-none"
                          title="Mặt hiển thị chính"
                        >
                          ▼
                        </span>
                      </div>
                    );
                  })}

                  {/* Decorative Buildings (1:1 scaled rotated footprints) */}
                  {draftDecor.map((dec) => {
                    const fp = getBuildingFootprint(dec.variant, 'decor');
                    const rotY = dec.rotY || 0;
                    const deg = Math.round((rotY * 180) / Math.PI);
                    const box = getBuildingWorldBox(dec.x, dec.y, fp, rotY);
                    const isSelected = selectedMapKind === 'decor' && selectedDecorId === dec.id;
                    const hasOverlap = mapOverlapInfo.overlappingKeys.has(`decor:${dec.id}`);
                    return (
                      <div
                        key={dec.id}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          draggingItemRef.current = { kind: 'decor', id: dec.id };
                          setSelectedMapKind('decor');
                          setSelectedDecorId(dec.id);
                          (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
                        }}
                        style={{
                          left: `${(box.cx / STREET_WORLD.width) * 100}%`,
                          top: `${(box.cy / STREET_WORLD.height) * 100}%`,
                          width: `${(fp.widthPx / STREET_WORLD.width) * 100}%`,
                          height: `${(fp.depthPx / STREET_WORLD.height) * 100}%`,
                          transform: `translate(-50%, -50%) rotate(${-deg}deg)`,
                        }}
                        className={`absolute cursor-grab active:cursor-grabbing border-2 flex items-center justify-center shadow-sm transition-shadow ${
                          fp.isRound ? 'rounded-full' : 'rounded-md'
                        } ${
                          hasOverlap
                            ? isSelected
                              ? 'bg-rose-300/95 border-rose-900 ring-2 ring-rose-600 text-rose-950 z-30'
                              : 'bg-rose-200/90 border-rose-700 ring-2 ring-rose-500 text-rose-950 z-20'
                            : isSelected
                              ? dec.variant === 'parking_lot'
                                ? 'bg-sky-300/95 border-slate-950 ring-2 ring-sky-600 text-slate-950 z-30'
                                : 'bg-emerald-300/95 border-slate-950 ring-2 ring-amber-400 text-slate-950 z-30'
                              : dec.variant === 'parking_lot'
                                ? 'bg-sky-100/95 border-sky-800 text-sky-950 z-15 hover:bg-sky-200/95'
                                : 'bg-emerald-100/90 border-emerald-800 text-emerald-950 z-10 hover:bg-emerald-200/95'
                        }`}
                        title={`[${dec.variant === 'parking_lot' ? 'Bãi đỗ xe' : 'Trang trí'}] ${dec.name} (${fp.widthPx}×${fp.depthPx}px • X=${dec.x}, Y=${dec.y}, Xoay=${((deg % 360) + 360) % 360}°)`}
                      >
                        <div
                          style={{ transform: `rotate(${deg}deg)` }}
                          className="flex flex-col items-center justify-center leading-tight px-0.5 pointer-events-none max-w-full"
                        >
                          <span className="text-[11px] sm:text-xs">{hasOverlap ? '⚠️' : dec.icon}</span>
                          <span className="hidden lg:block text-[7.5px] font-extrabold max-w-[54px] truncate">
                            {dec.name}
                          </span>
                        </div>
                        {!fp.isRound && (
                          <span
                            className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 text-[8px] leading-none font-black text-emerald-950 bg-white/90 rounded-full px-0.5 border border-emerald-700 pointer-events-none"
                            title="Mặt trước / Cửa chính"
                          >
                            ▼
                          </span>
                        )}
                      </div>
                    );
                  })}

                  {/* Functional Buildings (1:1 scaled rotated footprints) */}
                  {previewLocations.map((loc) => {
                    const fp = getBuildingFootprint(loc.id, 'functional');
                    const vc = getLocationVisualCenter(loc);
                    const rotY = loc.rotY || 0;
                    const deg = Math.round((rotY * 180) / Math.PI);
                    const box = getBuildingWorldBox(vc.x, vc.y, fp, rotY);
                    const isSelected = selectedMapKind === 'functional' && loc.id === selectedLocId;
                    const hasOverlap = !loc.hidden && mapOverlapInfo.overlappingKeys.has(`func:${loc.id}`);
                    const shortLabel = loc.name.replace(/B2KS/gi, familyBrand);
                    return (
                      <div
                        key={loc.id}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          draggingItemRef.current = { kind: 'functional', id: loc.id };
                          setSelectedMapKind('functional');
                          setSelectedLocId(loc.id);
                          (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
                        }}
                        style={{
                          left: `${(box.cx / STREET_WORLD.width) * 100}%`,
                          top: `${(box.cy / STREET_WORLD.height) * 100}%`,
                          width: `${(fp.widthPx / STREET_WORLD.width) * 100}%`,
                          height: `${(fp.depthPx / STREET_WORLD.height) * 100}%`,
                          transform: `translate(-50%, -50%) rotate(${-deg}deg)`,
                        }}
                        className={`absolute cursor-grab active:cursor-grabbing border-2 flex items-center justify-center shadow-sm transition-shadow ${
                          fp.isRound ? 'rounded-full' : 'rounded-md'
                        } ${
                          loc.hidden
                            ? isSelected
                              ? 'bg-rose-200/85 border-dashed border-rose-900 text-rose-950 opacity-85 z-30'
                              : 'bg-slate-200/75 border-dashed border-rose-600 text-slate-600 opacity-70 z-10'
                            : hasOverlap
                              ? isSelected
                                ? 'bg-rose-300/95 border-rose-900 ring-2 ring-rose-600 text-rose-950 z-30'
                                : 'bg-rose-100/95 border-rose-700 ring-2 ring-rose-500 text-rose-950 z-20'
                              : isSelected
                                ? 'bg-amber-300/95 border-slate-950 ring-2 ring-indigo-600 text-slate-950 z-30'
                                : 'bg-white/90 border-[#2C3E50] text-[#2C3E50] z-10 hover:bg-amber-50'
                        }`}
                        title={`${shortLabel}${loc.hidden ? ' [ĐANG ẨN]' : ''} (${fp.widthPx}×${fp.depthPx}px • Cửa X=${loc.x}, Y=${loc.y}, Xoay=${((deg % 360) + 360) % 360}°)`}
                      >
                        <div
                          style={{ transform: `rotate(${deg}deg)` }}
                          className="flex flex-col items-center justify-center leading-tight px-0.5 pointer-events-none max-w-full"
                        >
                          <span className="text-[12px] sm:text-sm">
                            {loc.hidden ? '🚫' : hasOverlap ? '⚠️' : loc.icon}
                          </span>
                          <span
                            className={`hidden md:block text-[7.5px] font-extrabold max-w-[66px] truncate ${
                              loc.hidden ? 'line-through' : ''
                            }`}
                          >
                            {shortLabel}
                          </span>
                        </div>
                        {!fp.isRound && !loc.hidden && (
                          <span
                            className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 text-[8.5px] leading-none font-black text-sky-800 bg-white rounded-full px-0.5 border border-[#2C3E50] pointer-events-none"
                            title="Hướng cửa chính / lối vào"
                          >
                            ▼
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Inspector Panel: Functional Building */}
                {selectedMapKind === 'functional' && selectedLocation && (() => {
                  const selFp = getBuildingFootprint(selectedLocation.id, 'functional');
                  const selDeg = ((Math.round(((selectedLocation.rotY || 0) * 180) / Math.PI) % 360) + 360) % 360;
                  const dirHint =
                    selDeg === 0 ? '⬇️ Nam (0°)' : selDeg === 90 ? '➡️ Đông (90°)' : selDeg === 180 ? '⬆️ Bắc (180°)' : selDeg === 270 ? '⬅️ Tây (270°)' : `🧭 ${selDeg}°`;
                  const isOverlapping = !selectedLocation.hidden && mapOverlapInfo.overlappingKeys.has(`func:${selectedLocation.id}`);
                  return (
                  <div className={`rounded-xl border-2 p-3 space-y-2.5 ${isOverlapping ? 'border-rose-500 bg-rose-50/75' : 'border-indigo-200 bg-indigo-50/70'}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs">
                        <div className="font-extrabold text-indigo-950 flex items-center gap-1.5 flex-wrap">
                          <span>
                            {selectedLocation.icon} Công trình chức năng: {selectedLocation.name.replace(/B2KS/gi, familyBrand)}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-white border border-slate-300 text-[10px] font-bold text-slate-700 tabular-nums">
                            {selFp.widthPx}×{selFp.depthPx}px
                          </span>
                          {selectedLocation.hidden && (
                            <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px]">
                              Đang ẩn khỏi bản đồ
                            </span>
                          )}
                          {isOverlapping && (
                            <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px]">
                              ⚠️ Đang đè vật thể / vỉa hè
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-600 tabular-nums">
                          Tọa độ gốc: X = <b>{selectedLocation.x}</b> · Y = <b>{selectedLocation.y}</b> · Hướng cửa: <b>{dirHint}</b>
                        </div>
                      </div>
                      {selectedLocation.id === 'magic_portal' ? (
                        <span className="px-2.5 py-1 rounded-md bg-purple-100 border border-purple-300 text-purple-900 text-[11px] font-extrabold">
                          🌀 Cổng liên khu phố luôn hiển thị
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleToggleFunctionalHidden(selectedLocation)}
                          className={`btn btn-sm ${
                            selectedLocation.hidden
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'bg-rose-600 hover:bg-rose-700 text-white'
                          }`}
                        >
                          {selectedLocation.hidden ? (
                            <>
                              <Eye className="w-3.5 h-3.5" />
                              <span>Thêm lại vào bản đồ</span>
                            </>
                          ) : (
                            <>
                              <EyeOff className="w-3.5 h-3.5" />
                              <span>Ẩn khỏi bản đồ</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>

                    {/* Precision Position Nudge & Rotation Controls */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 rounded-lg border border-indigo-200 bg-white/90 p-2.5 text-xs">
                      <div className="space-y-1.5">
                        <div className="font-bold text-slate-700">📍 Tinh chỉnh tọa độ chính xác (±10px):</div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-slate-500">X:</span>
                          <button type="button" onClick={() => updateFunctionalDraft(selectedLocation, { x: Math.max(120, selectedLocation.x - 10) })} className="px-2 py-1 rounded border border-slate-300 bg-slate-50 hover:bg-slate-200 font-bold cursor-pointer">◀ -10</button>
                          <input
                            type="number"
                            value={selectedLocation.x}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              if (Number.isFinite(v)) updateFunctionalDraft(selectedLocation, { x: Math.max(120, Math.min(STREET_WORLD.width - 120, Math.round(v))) });
                            }}
                            className="w-16 px-1.5 py-1 rounded border border-indigo-400 font-bold text-center tabular-nums"
                          />
                          <button type="button" onClick={() => updateFunctionalDraft(selectedLocation, { x: Math.min(STREET_WORLD.width - 120, selectedLocation.x + 10) })} className="px-2 py-1 rounded border border-slate-300 bg-slate-50 hover:bg-slate-200 font-bold cursor-pointer">+10 ▶</button>
                          <span className="font-bold text-slate-500 ml-1">Y:</span>
                          <button type="button" onClick={() => updateFunctionalDraft(selectedLocation, { y: Math.max(300, selectedLocation.y - 10) })} className="px-2 py-1 rounded border border-slate-300 bg-slate-50 hover:bg-slate-200 font-bold cursor-pointer">▲ -10</button>
                          <input
                            type="number"
                            value={selectedLocation.y}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              if (Number.isFinite(v)) updateFunctionalDraft(selectedLocation, { y: Math.max(300, Math.min(STREET_WORLD.height - 90, Math.round(v))) });
                            }}
                            className="w-16 px-1.5 py-1 rounded border border-indigo-400 font-bold text-center tabular-nums"
                          />
                          <button type="button" onClick={() => updateFunctionalDraft(selectedLocation, { y: Math.min(STREET_WORLD.height - 90, selectedLocation.y + 10) })} className="px-2 py-1 rounded border border-slate-300 bg-slate-50 hover:bg-slate-200 font-bold cursor-pointer">+10 ▼</button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between font-bold text-slate-700">
                          <span>🔄 Xoay hướng công trình:</span>
                          <span className="text-indigo-700 tabular-nums">{dirHint}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1">
                          <button type="button" onClick={() => updateFunctionalDraft(selectedLocation, { rotY: (((selDeg - 90 + 360) % 360) * Math.PI) / 180 })} className="px-2 py-1 rounded border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 font-bold cursor-pointer">↺ -90°</button>
                          {[
                            { deg: 0, label: '⬇️ Nam' },
                            { deg: 90, label: '➡️ Đông' },
                            { deg: 180, label: '⬆️ Bắc' },
                            { deg: 270, label: '⬅️ Tây' },
                          ].map((preset) => (
                            <button
                              key={preset.deg}
                              type="button"
                              onClick={() => updateFunctionalDraft(selectedLocation, { rotY: (preset.deg * Math.PI) / 180 })}
                              className={`px-2 py-1 rounded border font-bold cursor-pointer ${
                                selDeg === preset.deg
                                  ? 'bg-indigo-600 border-indigo-900 text-white'
                                  : 'bg-white border-slate-300 text-slate-700 hover:border-indigo-400'
                              }`}
                            >
                              {preset.label}
                            </button>
                          ))}
                          <button type="button" onClick={() => updateFunctionalDraft(selectedLocation, { rotY: (((selDeg + 90) % 360) * Math.PI) / 180 })} className="px-2 py-1 rounded border border-indigo-300 bg-indigo-50 hover:bg-indigo-100 font-bold cursor-pointer">↻ +90°</button>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10.5px] text-slate-500 font-semibold shrink-0">Góc tự do:</span>
                          <input
                            type="range"
                            min={0}
                            max={345}
                            step={15}
                            value={selDeg}
                            onChange={(e) => updateFunctionalDraft(selectedLocation, { rotY: (Number(e.target.value) * Math.PI) / 180 })}
                            className="flex-1 accent-indigo-600 cursor-pointer"
                          />
                          <span className="text-[11px] font-extrabold text-indigo-800 w-9 text-right tabular-nums">{selDeg}°</span>
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
                      {BUILDING_SHAPE_OPTIONS.map((opt) => {
                        const activeShape = (selectedLocation.shape || 'classic') === opt.id;
                        const isChurch = selectedLocation.id === 'church';
                        const churchLabels: Record<string, { label: string; desc: string }> = {
                          classic: { label: '⛪ Cổ Điển (Tháp Trắng)', desc: 'Cột cổng trắng trang nghiêm + Thập tự giá vàng' },
                          modern: { label: '🏛️ Hiện Đại Kính & Gỗ', desc: 'Mái nghiêng thanh lịch + mặt kính sáng thoáng' },
                          pavilion: { label: '🕌 Đài Vòm Colonial', desc: 'Hành lang cột vòm cổ + tháp bát giác trắng' },
                          castle: { label: '🏰 Lễ Đường Tháp Đôi', desc: 'Hai tháp chuông đối xứng + đại sảnh trang trọng' },
                          christmas: { label: '🎄 Thánh Đường Giáng Sinh', desc: 'Mái phủ tuyết trắng, vòng thông xanh & đèn ấm áp' },
                        };
                        const labelText = isChurch ? churchLabels[opt.id]?.label || opt.label : `${opt.icon} ${opt.label}`;
                        const descText = isChurch ? churchLabels[opt.id]?.desc || opt.desc : opt.desc;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => updateFunctionalDraft(selectedLocation, { shape: opt.id })}
                            className={`text-left px-2.5 py-2 rounded-xl border-2 cursor-pointer transition ${
                              activeShape
                                ? 'bg-indigo-600 border-indigo-900 text-white shadow-sm'
                                : 'bg-white border-slate-300 text-slate-700 hover:border-indigo-400'
                            }`}
                          >
                            <div className="text-xs font-extrabold">{labelText}</div>
                            <div className={`text-[10px] mt-0.5 ${activeShape ? 'text-indigo-100' : 'text-slate-500'}`}>
                              {descText}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  );
                })()}

                {/* Inspector Panel: Decorative Building */}
                {selectedMapKind === 'decor' && selectedDecor && (() => {
                  const decFp = getBuildingFootprint(selectedDecor.variant, 'decor');
                  const decDeg = ((Math.round(((selectedDecor.rotY || 0) * 180) / Math.PI) % 360) + 360) % 360;
                  const dirHint =
                    decDeg === 0 ? '⬇️ Nam (0°)' : decDeg === 90 ? '➡️ Đông (90°)' : decDeg === 180 ? '⬆️ Bắc (180°)' : decDeg === 270 ? '⬅️ Tây (270°)' : `🧭 ${decDeg}°`;
                  const isOverlapping = mapOverlapInfo.overlappingKeys.has(`decor:${selectedDecor.id}`);
                  const updateDecorItem = (patch: Partial<DecorativeBuildingItem>) => {
                    setDraftDecor((prev) =>
                      prev.map((d) => (d.id === selectedDecor.id ? { ...d, ...patch } : d))
                    );
                  };
                  return (
                  <div className={`rounded-xl border-2 p-3 space-y-3 ${isOverlapping ? 'border-rose-500 bg-rose-50/75' : 'border-emerald-400 bg-emerald-50/75'}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs">
                        <div className="font-extrabold text-emerald-950 flex items-center gap-1.5 flex-wrap">
                          <span>{selectedDecor.icon} Công trình trang trí: {selectedDecor.name}</span>
                          <span className="px-2 py-0.5 rounded-md bg-white border border-slate-300 text-[10px] font-bold text-slate-700 tabular-nums">
                            {decFp.widthPx}×{decFp.depthPx}px
                          </span>
                          {isOverlapping && (
                            <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px]">
                              ⚠️ Đang đè vật thể / vỉa hè
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-600 tabular-nums">
                          Tọa độ: X = <b>{selectedDecor.x}</b> · Y = <b>{selectedDecor.y}</b> · Hướng: <b>{dirHint}</b>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setDraftDecor((prev) => prev.filter((item) => item.id !== selectedDecor.id));
                          setSelectedDecorId('');
                          setSelectedMapKind('functional');
                          bridge.playClick();
                          bridge.showToast(`🗑️ Đã xóa "${selectedDecor.name}" khỏi bản đồ. Bấm "Lưu bản đồ" để áp dụng!`);
                        }}
                        className="btn btn-sm btn-danger"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Xóa khỏi bản đồ</span>
                      </button>
                    </div>

                    {/* Precision Position Nudge & Rotation Controls */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 rounded-lg border border-emerald-200 bg-white/90 p-2.5 text-xs">
                      <div className="space-y-1.5">
                        <div className="font-bold text-slate-700">📍 Tinh chỉnh tọa độ chính xác (±10px):</div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-slate-500">X:</span>
                          <button type="button" onClick={() => updateDecorItem({ x: Math.max(110, selectedDecor.x - 10) })} className="px-2 py-1 rounded border border-slate-300 bg-slate-50 hover:bg-slate-200 font-bold cursor-pointer">◀ -10</button>
                          <input
                            type="number"
                            value={selectedDecor.x}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              if (Number.isFinite(v)) updateDecorItem({ x: Math.max(110, Math.min(STREET_WORLD.width - 110, Math.round(v))) });
                            }}
                            className="w-16 px-1.5 py-1 rounded border border-emerald-500 font-bold text-center tabular-nums"
                          />
                          <button type="button" onClick={() => updateDecorItem({ x: Math.min(STREET_WORLD.width - 110, selectedDecor.x + 10) })} className="px-2 py-1 rounded border border-slate-300 bg-slate-50 hover:bg-slate-200 font-bold cursor-pointer">+10 ▶</button>
                          <span className="font-bold text-slate-500 ml-1">Y:</span>
                          <button type="button" onClick={() => updateDecorItem({ y: Math.max(290, selectedDecor.y - 10) })} className="px-2 py-1 rounded border border-slate-300 bg-slate-50 hover:bg-slate-200 font-bold cursor-pointer">▲ -10</button>
                          <input
                            type="number"
                            value={selectedDecor.y}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              if (Number.isFinite(v)) updateDecorItem({ y: Math.max(290, Math.min(STREET_WORLD.height - 90, Math.round(v))) });
                            }}
                            className="w-16 px-1.5 py-1 rounded border border-emerald-500 font-bold text-center tabular-nums"
                          />
                          <button type="button" onClick={() => updateDecorItem({ y: Math.min(STREET_WORLD.height - 90, selectedDecor.y + 10) })} className="px-2 py-1 rounded border border-slate-300 bg-slate-50 hover:bg-slate-200 font-bold cursor-pointer">+10 ▼</button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between font-bold text-slate-700">
                          <span>🔄 Xoay hướng công trình:</span>
                          <span className="text-emerald-700 tabular-nums">{dirHint}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1">
                          <button type="button" onClick={() => updateDecorItem({ rotY: (((decDeg - 90 + 360) % 360) * Math.PI) / 180 })} className="px-2 py-1 rounded border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 font-bold cursor-pointer">↺ -90°</button>
                          {[
                            { deg: 0, label: '⬇️ Nam' },
                            { deg: 90, label: '➡️ Đông' },
                            { deg: 180, label: '⬆️ Bắc' },
                            { deg: 270, label: '⬅️ Tây' },
                          ].map((preset) => (
                            <button
                              key={preset.deg}
                              type="button"
                              onClick={() => updateDecorItem({ rotY: (preset.deg * Math.PI) / 180 })}
                              className={`px-2 py-1 rounded border font-bold cursor-pointer ${
                                decDeg === preset.deg
                                  ? 'bg-emerald-700 border-emerald-950 text-white'
                                  : 'bg-white border-slate-300 text-slate-700 hover:border-emerald-500'
                              }`}
                            >
                              {preset.label}
                            </button>
                          ))}
                          <button type="button" onClick={() => updateDecorItem({ rotY: (((decDeg + 90) % 360) * Math.PI) / 180 })} className="px-2 py-1 rounded border border-emerald-300 bg-emerald-50 hover:bg-emerald-100 font-bold cursor-pointer">↻ +90°</button>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10.5px] text-slate-500 font-semibold shrink-0">Góc tự do:</span>
                          <input
                            type="range"
                            min={0}
                            max={345}
                            step={15}
                            value={decDeg}
                            onChange={(e) => updateDecorItem({ rotY: (Number(e.target.value) * Math.PI) / 180 })}
                            className="flex-1 accent-emerald-700 cursor-pointer"
                          />
                          <span className="text-[11px] font-extrabold text-emerald-800 w-9 text-right tabular-nums">{decDeg}°</span>
                        </div>
                      </div>
                    </div>

                    {selectedDecor.variant === 'parking_lot' ? (
                      <div className="space-y-2.5 text-xs">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Tên Bãi Đỗ Xe:</label>
                          <input
                            type="text"
                            maxLength={40}
                            value={selectedDecor.name}
                            onChange={(e) => updateDecorItem({ name: e.target.value })}
                            className="w-full sm:w-80 px-2.5 py-1.5 rounded-lg border border-sky-600 bg-white font-bold"
                          />
                        </div>
                        <div className="rounded-lg border border-sky-300 bg-sky-50/90 px-3 py-2 text-[11px] text-sky-950 font-semibold">
                          🅿️ <b>Bãi Đỗ Xe 4 Ô tiêu chuẩn</b>: tự động nối đường nhựa &amp; vỉa hè ra tuyến phố gần nhất, hỗ trợ đỗ &amp; lưu giữ vị trí tối đa 4 xe.
                        </div>
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Tên gọi:</label>
                            <input
                              type="text"
                              maxLength={40}
                              value={selectedDecor.name}
                              onChange={(e) => updateDecorItem({ name: e.target.value })}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-600 bg-white font-bold"
                            />
                          </div>

                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Mẫu kiến trúc:</label>
                            <select
                              value={selectedDecor.variant}
                              onChange={(e) => {
                                const nextVar = e.target.value as DecorativeBuildingVariant;
                                const tmpl = DECORATIVE_BUILDING_LIBRARY.find((t) => t.id === nextVar);
                                updateDecorItem({
                                  variant: nextVar,
                                  icon: tmpl?.icon || selectedDecor.icon,
                                  floors: tmpl?.defaultFloors || selectedDecor.floors,
                                });
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-600 bg-white font-bold"
                            >
                              {DECORATIVE_BUILDING_LIBRARY.map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.icon} {t.name}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label className="block font-bold text-slate-700 mb-1">Số tầng:</label>
                            <select
                              value={selectedDecor.floors}
                              onChange={(e) => updateDecorItem({ floors: Number(e.target.value) })}
                              className="w-full px-2.5 py-1.5 rounded-lg border border-emerald-600 bg-white font-bold"
                            >
                              {[1, 2, 3, 4, 5, 6].map((f) => (
                                <option key={f} value={f}>
                                  {f} tầng
                                </option>
                              ))}
                            </select>
                          </div>
                        </div>

                        {/* Color Palette Selector */}
                        <div className="space-y-1">
                          <div className="text-xs font-bold text-slate-700">Bảng màu công trình:</div>
                          <div className="flex flex-wrap gap-1.5">
                            {DECORATIVE_COLOR_PALETTES.map((pal) => {
                              const activePal = selectedDecor.paletteId === pal.id;
                              return (
                                <button
                                  key={pal.id}
                                  type="button"
                                  onClick={() => updateDecorItem({ paletteId: pal.id })}
                                  className={`px-2.5 py-1 rounded-lg border-2 text-[11px] font-bold flex items-center gap-1.5 cursor-pointer ${
                                    activePal
                                      ? 'bg-emerald-700 border-slate-950 text-white shadow'
                                      : 'bg-white border-slate-300 text-slate-700 hover:border-emerald-500'
                                  }`}
                                >
                                  <span
                                    className="w-3.5 h-3.5 rounded-full border border-slate-800 inline-block"
                                    style={{ backgroundColor: pal.accent }}
                                  />
                                  <span>{pal.label}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                  );
                })()}
                {/* Inspector Panel: Landmark (Billboards & Leaderboard) */}
                {selectedMapKind === 'landmark' && selectedLandmark && (() => {
                  const lmDeg = ((Math.round(((selectedLandmark.rotY || 0) * 180) / Math.PI) % 360) + 360) % 360;
                  const dirHint =
                    lmDeg === 0 ? '⬇️ Nam (0°)' : lmDeg === 90 ? '➡️ Đông (90°)' : lmDeg === 180 ? '⬆️ Bắc (180°)' : lmDeg === 270 ? '⬅️ Tây (270°)' : `🧭 ${lmDeg}°`;
                  const isOverlapping = mapOverlapInfo.overlappingKeys.has(`landmark:${selectedLandmark.id}`);
                  return (
                  <div className={`rounded-xl border-2 p-3 space-y-2.5 ${isOverlapping ? 'border-rose-500 bg-rose-50/75' : 'border-amber-400 bg-amber-50/80'}`}>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs">
                        <div className="font-extrabold text-amber-950 flex items-center gap-1.5 flex-wrap">
                          <span>{selectedLandmark.icon} Bảng Khu Phố: {selectedLandmark.name}</span>
                          <span className="px-2 py-0.5 rounded-md bg-white border border-slate-300 text-[10px] font-bold text-slate-700 tabular-nums">
                            {selectedLandmark.widthPx}×{selectedLandmark.depthPx}px
                          </span>
                          {isOverlapping && (
                            <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-[10px]">
                              ⚠️ Đang đè vật thể / vỉa hè
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-600 tabular-nums">
                          Tọa độ: X = <b>{selectedLandmark.x}</b> · Y = <b>{selectedLandmark.y}</b> · Hướng mặt chính: <b>{dirHint}</b>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setDraftLayouts((prev) => {
                            const next = { ...prev };
                            delete next[selectedLandmark.id];
                            return next;
                          });
                          bridge.playClick();
                          bridge.showToast(`↺ Đã đặt lại vị trí mặc định cho "${selectedLandmark.name}". Bấm "Lưu bản đồ" để áp dụng!`);
                        }}
                        className="btn btn-sm bg-white border border-amber-500 text-amber-900"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Về vị trí gốc</span>
                      </button>
                    </div>

                    {/* Precision Position Nudge & Rotation Controls */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 rounded-lg border border-amber-200 bg-white/90 p-2.5 text-xs">
                      <div className="space-y-1.5">
                        <div className="font-bold text-slate-700">📍 Tinh chỉnh tọa độ (±10px):</div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-bold text-slate-500">X:</span>
                          <button type="button" onClick={() => updateLandmarkDraft(selectedLandmark, { x: Math.max(90, selectedLandmark.x - 10) })} className="px-2 py-1 rounded border border-slate-300 bg-slate-50 hover:bg-slate-200 font-bold cursor-pointer">◀ -10</button>
                          <input
                            type="number"
                            value={selectedLandmark.x}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              if (Number.isFinite(v)) updateLandmarkDraft(selectedLandmark, { x: Math.max(90, Math.min(STREET_WORLD.width - 90, Math.round(v))) });
                            }}
                            className="w-16 px-1.5 py-1 rounded border border-amber-500 font-bold text-center tabular-nums"
                          />
                          <button type="button" onClick={() => updateLandmarkDraft(selectedLandmark, { x: Math.min(STREET_WORLD.width - 90, selectedLandmark.x + 10) })} className="px-2 py-1 rounded border border-slate-300 bg-slate-50 hover:bg-slate-200 font-bold cursor-pointer">+10 ▶</button>
                          <span className="font-bold text-slate-500 ml-1">Y:</span>
                          <button type="button" onClick={() => updateLandmarkDraft(selectedLandmark, { y: Math.max(245, selectedLandmark.y - 10) })} className="px-2 py-1 rounded border border-slate-300 bg-slate-50 hover:bg-slate-200 font-bold cursor-pointer">▲ -10</button>
                          <input
                            type="number"
                            value={selectedLandmark.y}
                            onChange={(e) => {
                              const v = Number(e.target.value);
                              if (Number.isFinite(v)) updateLandmarkDraft(selectedLandmark, { y: Math.max(245, Math.min(STREET_WORLD.height - 70, Math.round(v))) });
                            }}
                            className="w-16 px-1.5 py-1 rounded border border-amber-500 font-bold text-center tabular-nums"
                          />
                          <button type="button" onClick={() => updateLandmarkDraft(selectedLandmark, { y: Math.min(STREET_WORLD.height - 70, selectedLandmark.y + 10) })} className="px-2 py-1 rounded border border-slate-300 bg-slate-50 hover:bg-slate-200 font-bold cursor-pointer">+10 ▼</button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between font-bold text-slate-700">
                          <span>🔄 Xoay hướng bảng:</span>
                          <span className="text-amber-800 tabular-nums">{dirHint}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-1">
                          <button type="button" onClick={() => updateLandmarkDraft(selectedLandmark, { rotY: (((lmDeg - 90 + 360) % 360) * Math.PI) / 180 })} className="px-2 py-1 rounded border border-amber-300 bg-amber-50 hover:bg-amber-100 font-bold cursor-pointer">↺ -90°</button>
                          {[
                            { deg: 0, label: '⬇️ Nam' },
                            { deg: 90, label: '➡️ Đông' },
                            { deg: 180, label: '⬆️ Bắc' },
                            { deg: 270, label: '⬅️ Tây' },
                          ].map((preset) => (
                            <button
                              key={preset.deg}
                              type="button"
                              onClick={() => updateLandmarkDraft(selectedLandmark, { rotY: (preset.deg * Math.PI) / 180 })}
                              className={`px-2 py-1 rounded border font-bold cursor-pointer ${
                                lmDeg === preset.deg
                                  ? 'bg-amber-600 border-amber-900 text-white'
                                  : 'bg-white border-slate-300 text-slate-700 hover:border-amber-500'
                              }`}
                            >
                              {preset.label}
                            </button>
                          ))}
                          <button type="button" onClick={() => updateLandmarkDraft(selectedLandmark, { rotY: (((lmDeg + 90) % 360) * Math.PI) / 180 })} className="px-2 py-1 rounded border border-amber-300 bg-amber-50 hover:bg-amber-100 font-bold cursor-pointer">↻ +90°</button>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[10.5px] text-slate-500 font-semibold shrink-0">Góc tự do:</span>
                          <input
                            type="range"
                            min={0}
                            max={345}
                            step={15}
                            value={lmDeg}
                            onChange={(e) => updateLandmarkDraft(selectedLandmark, { rotY: (Number(e.target.value) * Math.PI) / 180 })}
                            className="flex-1 accent-amber-600 cursor-pointer"
                          />
                          <span className="text-[11px] font-extrabold text-amber-800 w-9 text-right tabular-nums">{lmDeg}°</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  );
                })()}
              </div>

              {/* Architectural & Park Decorative Library */}
              <div className="rounded-xl border-2 border-[#2C3E50] bg-white p-3.5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="font-extrabold text-sm text-[#2C3E50]">
                      🏗️ Thư Viện Tòa Nhà &amp; Kiến Trúc Trang Trí ({DECORATIVE_BUILDING_LIBRARY.length} mẫu)
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      Bấm &ldquo;+ Thêm vào bản đồ&rdquo; để đặt công trình trang trí mới lên khu phố, sau đó kéo thả và đổi màu/tầng theo ý thích.
                    </p>
                  </div>
                  <span className="text-[11px] font-bold text-teal-800 bg-teal-50 px-2.5 py-1 rounded-full border border-teal-200">
                    Đang đặt trên map: {draftDecor.length} công trình
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {DECORATIVE_BUILDING_LIBRARY.map((tmpl) => (
                    <div
                      key={tmpl.id}
                      className="rounded-xl border-2 border-slate-200 hover:border-emerald-500 bg-slate-50 p-2.5 flex items-center justify-between gap-2 transition"
                    >
                      <div className="min-w-0">
                        <div className="font-extrabold text-xs text-slate-900 flex items-center gap-1.5">
                          <span className="text-base">{tmpl.icon}</span>
                          <span className="truncate">{tmpl.name}</span>
                        </div>
                        <div className="text-[10.5px] text-slate-500 line-clamp-2 mt-0.5">
                          {tmpl.desc}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleAddDecorativeFromLibrary(tmpl)}
                        className="btn btn-sm btn-accent shrink-0 text-[11px]"
                      >
                        <PlusCircle className="w-3.5 h-3.5" />
                        <span>Thêm</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {tab === 'billboard' && (
            <div className="space-y-4">
              {/* Top Action Bar */}
              <div className="rounded-xl border-2 border-[#2C3E50] bg-gradient-to-r from-indigo-50 via-sky-50 to-violet-50 p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <h3 className="font-extrabold text-sm sm:text-base text-indigo-950 flex items-center gap-2">
                    <Megaphone className="w-4 h-4 text-indigo-700" />
                    <span>Cài Đặt 2 Bảng Quảng Cáo LED Khu Phố (Đồng bộ mọi thành viên)</span>
                  </h3>
                  <p className="text-xs text-slate-700 leading-snug">
                    Bố mẹ có thể chạy <b>2 nội dung khác nhau</b> cùng lúc trên <b>Bảng Số 1 (bên trái)</b> và <b>Bảng Số 2 (bên phải)</b>, tùy chỉnh cỡ chữ, màu chữ, màu nền, viền Neon và tốc độ chạy.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const res = bridge.setBillboardSettings?.(billboardsDraft);
                      if (res) {
                        bridge.showToast(res.msg);
                        if (res.ok) {
                          bridge.playSuccess();
                          forceRefresh();
                        } else {
                          bridge.playError();
                        }
                      }
                    }}
                    className="btn btn-sm btn-purple"
                  >
                    <Save className="w-3.5 h-3.5" />
                    <span>Lưu &amp; Đồng bộ cả 2 Bảng LED</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      bridge.playClick();
                      setBillboardsDraft((prev) => ({
                        ...prev,
                        board2: { ...prev.board1 },
                      }));
                      bridge.showToast('📋 Đã chép kiểu & nội dung từ Bảng 1 sang Bảng 2 (bấm Lưu để áp dụng)');
                    }}
                    className="btn btn-sm bg-white text-indigo-800 border-2 border-indigo-300 hover:bg-indigo-50"
                  >
                    <span>📋 Chép Bảng 1 ➔ Bảng 2</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const resetVal = normalizeBillboardSettings(DEFAULT_BILLBOARD_SETTINGS);
                      setBillboardsDraft(resetVal);
                      const res = bridge.setBillboardSettings?.(resetVal);
                      if (res?.ok) {
                        bridge.playClick();
                        bridge.showToast('↺ Đã khôi phục mặc định cho cả 2 bảng quảng cáo');
                        forceRefresh();
                      }
                    }}
                    className="btn btn-sm bg-white text-slate-700 border-2 border-slate-300 hover:bg-slate-50"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Khôi phục mặc định</span>
                  </button>
                </div>
              </div>

              {/* Two Independent Board Editors */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {(
                  [
                    {
                      key: 'board1' as const,
                      title: 'Bảng LED Số 1 — Phía Trái Khu Phố',
                      subtitle: 'Nằm sát hàng rào phía Bắc bên trái (tách biệt hẳn khỏi Nhà Phố)',
                      fallback: DEFAULT_BILLBOARD_PANEL_1,
                      presets: [
                        DEFAULT_BILLBOARD_PANEL_1.text,
                        '🏆 Hoàn thành việc nhà & bài tập hôm nay để nhận Sao thưởng cùng cả nhà!',
                        '📚 Ôn bài Tiếng Anh mỗi ngày để nâng hạng & mở khóa vật phẩm mới!',
                      ],
                    },
                    {
                      key: 'board2' as const,
                      title: 'Bảng LED Số 2 — Phía Phải Khu Phố',
                      subtitle: 'Nằm sát hàng rào phía Bắc bên phải (phía khu Nhà Thờ & Siêu Thị)',
                      fallback: DEFAULT_BILLBOARD_PANEL_2,
                      presets: [
                        DEFAULT_BILLBOARD_PANEL_2.text,
                        '⛪ Ghé Nhà Thờ Tin Lành chơi Đố Kinh Thánh & nhận thưởng chuỗi 3 câu đúng!',
                        '🐾 Cho thú cưng ăn no đầy đủ để nhận tối đa +Tốc độ và +Sao thưởng!',
                      ],
                    },
                  ] as const
                ).map((meta) => {
                  const cfg: BillboardPanelConfig = billboardsDraft[meta.key];
                  const updateBoard = (patch: Partial<BillboardPanelConfig>) => {
                    setBillboardsDraft((prev) => ({
                      ...prev,
                      [meta.key]: {
                        ...prev[meta.key],
                        ...patch,
                      },
                    }));
                  };
                  const fontSizeVal = cfg.fontSize ?? meta.fallback.fontSize ?? 108;
                  const textColorVal = cfg.textColor || meta.fallback.textColor || '#FEF08A';
                  const bgColorVal = cfg.bgColor || meta.fallback.bgColor || '#0F172A';
                  const borderColorVal = cfg.borderColor || meta.fallback.borderColor || '#38BDF8';
                  const speedVal = cfg.scrollSpeed ?? meta.fallback.scrollSpeed ?? 1;
                  const headerDisplay = (cfg.headerText || '').trim() || `★ ${formatFamilyBrand('B2KS', state.familyName).toUpperCase()} ★`;
                  const previewPx = Math.max(13, Math.min(26, Math.round(fontSizeVal * 0.18)));

                  return (
                    <div
                      key={meta.key}
                      className="rounded-xl border-2 border-[#2C3E50] bg-white p-4 space-y-3.5 shadow-sm"
                    >
                      <div className="flex items-start justify-between gap-2 border-b border-slate-200 pb-2.5">
                        <div>
                          <h4 className="font-extrabold text-sm text-[#0F172A]">{meta.title}</h4>
                          <p className="text-[11px] text-slate-500">{meta.subtitle}</p>
                        </div>
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-300 text-[10.5px] font-bold text-slate-700 shrink-0 tabular-nums">
                          {(cfg.text || '').trim().length}/140 ký tự
                        </span>
                      </div>

                      {/* Live Visual LED Preview */}
                      <div className="space-y-1">
                        <div className="text-[11px] font-bold text-slate-600 flex items-center justify-between">
                          <span>Xem trước bảng LED 3D:</span>
                          <span className="tabular-nums text-[10px] text-slate-500">
                            Cỡ chữ {fontSizeVal}px · Tốc độ {speedVal}×
                          </span>
                        </div>
                        <div
                          className="rounded-xl p-2.5 border-[3px] shadow-inner overflow-hidden"
                          style={{
                            backgroundColor: bgColorVal,
                            borderColor: borderColorVal,
                            boxShadow: `0 0 14px ${borderColorVal}55 inset, 0 2px 8px rgba(15,23,42,0.25)`,
                          }}
                        >
                          <div
                            className="text-center text-[10px] font-extrabold tracking-wider uppercase pb-1 mb-1.5 border-b"
                            style={{
                              color: borderColorVal,
                              borderColor: `${borderColorVal}55`,
                            }}
                          >
                            {headerDisplay}
                          </div>
                          <div
                            className="font-extrabold whitespace-nowrap overflow-hidden text-ellipsis py-1 px-1 text-center"
                            style={{
                              color: textColorVal,
                              fontSize: `${previewPx}px`,
                              lineHeight: 1.25,
                              textShadow: `0 0 8px ${textColorVal}88`,
                            }}
                            title={cfg.text}
                          >
                            {cfg.text || meta.fallback.text}
                          </div>
                        </div>
                      </div>

                      {/* Scrolling Text Input */}
                      <div className="space-y-1.5">
                        <label className="block text-xs font-bold text-slate-800">
                          Nội dung chạy chữ trên {meta.key === 'board1' ? 'Bảng 1' : 'Bảng 2'}:
                        </label>
                        <textarea
                          rows={2}
                          maxLength={140}
                          value={cfg.text}
                          onChange={(e) => updateBoard({ text: e.target.value })}
                          placeholder="Nhập thông báo chạy chữ trên bảng quảng cáo..."
                          className="w-full px-3 py-2 rounded-lg border-2 border-slate-300 focus:border-indigo-600 bg-white text-sm font-bold text-[#0F172A] resize-none"
                        />
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="text-[10.5px] font-bold text-slate-500 mr-1">Gợi ý:</span>
                          {meta.presets.map((preset, idx) => (
                            <button
                              key={idx}
                              type="button"
                              onClick={() => {
                                bridge.playClick();
                                updateBoard({ text: preset });
                              }}
                              className="px-2 py-0.5 rounded bg-indigo-50 border border-indigo-200 hover:bg-indigo-100 text-[10.5px] font-semibold text-indigo-900 truncate max-w-[230px]"
                              title={preset}
                            >
                              {preset}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Optional Top Header Title */}
                      <div className="space-y-1">
                        <label className="block text-xs font-bold text-slate-800">
                          Tiêu đề đầu bảng (tuỳ chọn — để trống sẽ dùng tên gia đình):
                        </label>
                        <input
                          type="text"
                          maxLength={44}
                          value={cfg.headerText || ''}
                          onChange={(e) => updateBoard({ headerText: e.target.value })}
                          placeholder={`Mặc định: ★ ${formatFamilyBrand('B2KS', state.familyName).toUpperCase()} ★`}
                          className="w-full px-3 py-1.5 rounded-lg border border-slate-300 focus:border-indigo-600 bg-white text-xs font-bold text-[#0F172A]"
                        />
                      </div>

                      {/* Font Size & Scroll Speed */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                            <span>Cỡ chữ LED</span>
                            <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-900 tabular-nums text-[11px]">
                              {fontSizeVal}px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={64}
                            max={144}
                            step={4}
                            value={fontSizeVal}
                            onChange={(e) => updateBoard({ fontSize: Number(e.target.value) })}
                            className="w-full accent-indigo-600 cursor-pointer"
                          />
                          <div className="flex justify-between text-[10px] text-slate-500 font-semibold">
                            <span>Nhỏ (64)</span>
                            <span>Chuẩn (108)</span>
                            <span>Lớn (144)</span>
                          </div>
                        </div>

                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 space-y-1.5">
                          <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                            <span>Tốc độ chạy chữ</span>
                            <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-900 tabular-nums text-[11px]">
                              {speedVal}×
                            </span>
                          </div>
                          <div className="grid grid-cols-4 gap-1">
                            {[
                              { val: 0.5, label: '0.5×' },
                              { val: 1, label: '1×' },
                              { val: 1.5, label: '1.5×' },
                              { val: 2, label: '2×' },
                            ].map((sp) => (
                              <button
                                key={sp.val}
                                type="button"
                                onClick={() => {
                                  bridge.playClick();
                                  updateBoard({ scrollSpeed: sp.val });
                                }}
                                className={`py-1 rounded border text-[11px] font-bold cursor-pointer ${
                                  Math.abs(speedVal - sp.val) < 0.08
                                    ? 'bg-indigo-600 border-indigo-800 text-white'
                                    : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                {sp.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Colors: Text, Background, Neon Border */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                        {/* Text Color */}
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] font-bold text-slate-800">
                            <span>Màu chữ</span>
                            <input
                              type="color"
                              value={textColorVal}
                              onChange={(e) => updateBoard({ textColor: e.target.value.toUpperCase() })}
                              className="w-6 h-5 rounded border border-slate-300 cursor-pointer bg-transparent p-0"
                              title="Chọn màu chữ tùy ý"
                            />
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {['#FEF08A', '#FFFFFF', '#7DD3FC', '#86EFAC', '#F9A8D4', '#FDBA74'].map((c) => (
                              <button
                                key={c}
                                type="button"
                                onClick={() => updateBoard({ textColor: c })}
                                style={{ backgroundColor: c }}
                                className={`w-5 h-5 rounded border-2 cursor-pointer ${
                                  textColorVal.toUpperCase() === c ? 'border-slate-950 scale-110' : 'border-slate-300'
                                }`}
                                title={c}
                              />
                            ))}
                          </div>
                        </div>

                        {/* Background Color */}
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] font-bold text-slate-800">
                            <span>Màu nền bảng</span>
                            <input
                              type="color"
                              value={bgColorVal}
                              onChange={(e) => updateBoard({ bgColor: e.target.value.toUpperCase() })}
                              className="w-6 h-5 rounded border border-slate-300 cursor-pointer bg-transparent p-0"
                              title="Chọn màu nền tùy ý"
                            />
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {['#0F172A', '#1E1B4B', '#064E3B', '#4C0519', '#1E293B', '#3B0764'].map((c) => (
                              <button
                                key={c}
                                type="button"
                                onClick={() => updateBoard({ bgColor: c })}
                                style={{ backgroundColor: c }}
                                className={`w-5 h-5 rounded border-2 cursor-pointer ${
                                  bgColorVal.toUpperCase() === c ? 'border-amber-400 scale-110' : 'border-slate-400'
                                }`}
                                title={c}
                              />
                            ))}
                          </div>
                        </div>

                        {/* Neon Border Color */}
                        <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 space-y-1.5">
                          <div className="flex items-center justify-between text-[11px] font-bold text-slate-800">
                            <span>Màu viền Neon</span>
                            <input
                              type="color"
                              value={borderColorVal}
                              onChange={(e) => updateBoard({ borderColor: e.target.value.toUpperCase() })}
                              className="w-6 h-5 rounded border border-slate-300 cursor-pointer bg-transparent p-0"
                              title="Chọn màu viền Neon tùy ý"
                            />
                          </div>
                          <div className="flex flex-wrap gap-1">
                            {['#38BDF8', '#F43F5E', '#FBBF24', '#34D399', '#A855F7', '#FB923C'].map((c) => (
                              <button
                                key={c}
                                type="button"
                                onClick={() => updateBoard({ borderColor: c })}
                                style={{ backgroundColor: c }}
                                className={`w-5 h-5 rounded border-2 cursor-pointer ${
                                  borderColorVal.toUpperCase() === c ? 'border-slate-950 scale-110' : 'border-slate-300'
                                }`}
                                title={c}
                              />
                            ))}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 px-3.5 py-2.5 text-xs text-indigo-950 flex flex-wrap items-center justify-between gap-2">
                <span>
                  💡 Mẹo: Sau khi bấm <b>Lưu &amp; Đồng bộ cả 2 Bảng LED</b>, bảng quảng cáo 3D trên khu phố sẽ cập nhật ngay lập tức và đồng bộ tới mọi thành viên trong gia đình.
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const res = bridge.setBillboardSettings?.(billboardsDraft);
                    if (res) {
                      bridge.showToast(res.msg);
                      if (res.ok) {
                        bridge.playSuccess();
                        forceRefresh();
                      } else {
                        bridge.playError();
                      }
                    }
                  }}
                  className="btn btn-sm btn-purple shrink-0"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Áp dụng ngay</span>
                </button>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
