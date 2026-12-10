import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Ban,
  Car,
  Check,
  Eraser,
  Factory,
  Gauge,
  Home,
  Lock,
  Palette,
  Save,
  ShoppingCart,
  Sliders,
  Sparkles,
  Trash2,
  Wrench,
  X,
  Zap
} from 'lucide-react';
import { B2KSBridge, GaragePartSlot, GarageVehicleConfig } from '../types/b2ks';
import {
  GARAGE_COLOR_PALETTE,
  GARAGE_MAX_SAVED_VEHICLES,
  GARAGE_PARTS_BY_ID,
  GARAGE_PARTS_CATALOG,
  GARAGE_SIZE_PRESETS,
  GARAGE_SLOT_META,
  createBlankGarageVehicleDraft,
  drawGaragePart2D,
  drawVehicleSidePreview2D,
  getGarageDraftVehicleType,
  getGaragePart,
  getGarageRolloutStatus,
  getVehicleChargeSpec,
  getVehicleEnergyPct,
  getVehicleStats,
  isFlyingVehicle,
  isPartCompatibleWithVehicle,
  isScooterVehicle,
  resolveVehicleColors
} from '../game/garageSystem';
import {
  buildCustomVehicle3D,
  createMaterialCache,
  createProceduralTextures,
  detectSoftwareWebGL
} from '../game/scene3d.js';

interface Props {
  bridge: B2KSBridge;
  onClose: () => void;
}

const SLOT_ORDER: GaragePartSlot[] = ['chassis', 'body', 'wheels', 'engine', 'addon'];

const COLOR_SLOTS: Array<{ key: 'bodyColor' | 'chassisColor' | 'wheelsColor' | 'engineColor' | 'addonColor'; label: string; icon: string }> = [
  { key: 'bodyColor', label: 'Thân vỏ', icon: '🚘' },
  { key: 'chassisColor', label: 'Khung gầm', icon: '🔩' },
  { key: 'wheelsColor', label: 'Mâm bánh', icon: '🛞' },
  { key: 'engineColor', label: 'Động cơ', icon: '⚙️' },
  { key: 'addonColor', label: 'Phụ kiện', icon: '🚨' }
];

const PartThumb2D: React.FC<{
  part: (typeof GARAGE_PARTS_CATALOG)[number];
  colorHex?: string;
  width?: number;
  height?: number;
  dimmed?: boolean;
  className?: string;
}> = ({ part, colorHex, width = 76, height = 52, dimmed = false, className = '' }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const cvs = ref.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;
    drawGaragePart2D(ctx, cvs.width, cvs.height, part, colorHex, 0.4);
  }, [part, colorHex]);

  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      className={`rounded-lg border border-slate-700 bg-slate-900 shrink-0 block ${
        dimmed ? 'grayscale opacity-65' : ''
      } ${className}`}
    />
  );
};

const VehiclePreview3DCanvas: React.FC<{
  vehicle: GarageVehicleConfig;
  isDraft?: boolean;
  unownedSlots?: Partial<Record<GaragePartSlot, boolean>>;
}> = ({ vehicle, isDraft = true, unownedSlots }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const orbitRef = useRef({ yaw: 0.72, pitch: 0.34, dragging: false, lastX: 0, lastY: 0 });
  const sceneRef = useRef<{
    THREE: any;
    renderer: any;
    scene: any;
    camera: any;
    mats: any;
    textures: any;
    holder: any;
    vehMesh: any;
  } | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let disposed = false;
    let rafId = 0;

    const init = async () => {
      try {
        const wAny = window as any;
        const THREE = wAny.THREE || (wAny.__THREE_READY__ ? await wAny.__THREE_READY__ : null);
        if (!THREE || disposed || !canvasRef.current) {
          if (!disposed) setStatus('error');
          return;
        }
        const isSw = detectSoftwareWebGL();
        const renderer = new THREE.WebGLRenderer({
          canvas: canvasRef.current,
          antialias: !isSw,
          alpha: true,
          powerPreference: 'default',
        });
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.05;
        renderer.setPixelRatio(isSw ? 1 : Math.min(window.devicePixelRatio || 1, 1.25));
        renderer.setSize(340, 196, false);

        const scene = new THREE.Scene();
        scene.background = new THREE.Color('#0F172A');
        let envTexture: any = null;
        if (wAny.THREE_ROOM_ENV) {
          const pmrem = new THREE.PMREMGenerator(renderer);
          envTexture = pmrem.fromScene(new wAny.THREE_ROOM_ENV(), 0.04).texture;
          scene.environment = envTexture;
          pmrem.dispose();
        }
        const camera = new THREE.PerspectiveCamera(36, 340 / 196, 0.05, 80);
        scene.add(new THREE.HemisphereLight('#FFFFFF', '#334155', 0.95));
        const keyLight = new THREE.DirectionalLight('#FFFBEB', 1.55);
        keyLight.position.set(4.5, 6.5, 5.2);
        scene.add(keyLight);
        const rimLight = new THREE.DirectionalLight('#38BDF8', 0.85);
        rimLight.position.set(-4.5, 3.0, -4.0);
        scene.add(rimLight);

        const disc = new THREE.Mesh(
          new THREE.CylinderGeometry(1.95, 2.08, 0.14, 36),
          new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.42, metalness: 0.35 })
        );
        disc.position.y = -0.07;
        scene.add(disc);
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(1.86, 1.94, 36),
          new THREE.MeshBasicMaterial({ color: '#38BDF8', side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.005;
        scene.add(ring);

        const mats = createMaterialCache(THREE);
        const textures = createProceduralTextures(THREE, 1);
        const holder = new THREE.Group();
        scene.add(holder);

        sceneRef.current = { THREE, renderer, scene, camera, mats, textures, holder, vehMesh: null };
        setStatus('ready');

        let lastNow = performance.now();
        let lastRenderNow = 0;
        const tick = (now: number) => {
          if (disposed) return;
          rafId = window.requestAnimationFrame(tick);
          if (document.hidden || now - lastRenderNow < 35) return;
          lastRenderNow = now;
          const ctx = sceneRef.current;
          if (!ctx) return;
          const dt = Math.min(0.08, (now - lastNow) / 1000);
          lastNow = now;
          const orb = orbitRef.current;
          if (!orb.dragging) orb.yaw += dt * 0.55;

          const vud = ctx.vehMesh?.userData;
          if (vud?.wheels) {
            vud.wheels.forEach((w: any) => {
              w.rotation.x += dt * 3.4;
            });
          }
          if (vud?.isFlying && ctx.vehMesh) {
            ctx.vehMesh.position.y = Math.sin(now * 0.004) * 0.055;
            if (Array.isArray(vud.thrusterFlames)) {
              vud.thrusterFlames.forEach((fl: any, fi: number) => {
                const s = 0.88 + Math.sin(now * 0.02 + fi) * 0.18;
                fl.scale.set(1, s, 1);
              });
            }
          }
          if (vud?.lightbarL && vud?.lightbarR) {
            const flash = Math.floor(now / 240) % 2 === 0;
            vud.lightbarL.visible = flash;
            vud.lightbarR.visible = !flash;
          }
          const dist = 4.5;
          camera.position.set(
            Math.cos(orb.pitch) * Math.sin(orb.yaw) * dist,
            Math.max(0.28, Math.sin(orb.pitch) * dist + 0.52),
            Math.cos(orb.pitch) * Math.cos(orb.yaw) * dist
          );
          camera.lookAt(0, 0.52, 0);
          renderer.render(scene, camera);
        };
        rafId = window.requestAnimationFrame(tick);

        return () => {
          if (envTexture) envTexture.dispose();
        };
      } catch {
        if (!disposed) setStatus('error');
      }
    };

    init();
    return () => {
      disposed = true;
      if (rafId) window.cancelAnimationFrame(rafId);
      const ctx = sceneRef.current;
      if (ctx) {
        ctx.mats?.disposeAll?.();
        ctx.renderer?.dispose?.();
        sceneRef.current = null;
      }
    };
  }, []);

  useEffect(() => {
    const ctx = sceneRef.current;
    if (!ctx || status !== 'ready') return;
    if (ctx.vehMesh) {
      ctx.holder.remove(ctx.vehMesh);
      ctx.vehMesh.traverse((obj: any) => {
        if (obj.geometry) obj.geometry.dispose();
      });
      ctx.vehMesh = null;
    }
    const vm = buildCustomVehicle3D(ctx.THREE, ctx.mats, ctx.textures?.shadowTex || null, vehicle, false, {
      isDraft,
      unownedSlots
    });
    const box = new ctx.THREE.Box3().setFromObject(vm);
    if (!box.isEmpty()) {
      const sz = new ctx.THREE.Vector3();
      const center = new ctx.THREE.Vector3();
      box.getSize(sz);
      box.getCenter(center);
      const maxDim = Math.max(sz.x, sz.y, sz.z, 0.1);
      const fitScale = 2.65 / maxDim;
      vm.scale.multiplyScalar(fitScale);
      vm.position.set(-center.x * fitScale, -box.min.y * fitScale, -center.z * fitScale);
    }
    ctx.holder.add(vm);
    ctx.vehMesh = vm;
  }, [vehicle, isDraft, unownedSlots, status]);

  return (
    <div className="relative w-full h-[150px] sm:h-[176px] bg-slate-900 select-none">
      <canvas
        ref={canvasRef}
        width={340}
        height={196}
        className="w-full h-full object-contain block cursor-grab active:cursor-grabbing"
        onPointerDown={(e) => {
          orbitRef.current.dragging = true;
          orbitRef.current.lastX = e.clientX;
          orbitRef.current.lastY = e.clientY;
        }}
        onPointerMove={(e) => {
          if (!orbitRef.current.dragging) return;
          const dx = e.clientX - orbitRef.current.lastX;
          const dy = e.clientY - orbitRef.current.lastY;
          orbitRef.current.lastX = e.clientX;
          orbitRef.current.lastY = e.clientY;
          orbitRef.current.yaw -= dx * 0.012;
          orbitRef.current.pitch = Math.max(0.08, Math.min(1.15, orbitRef.current.pitch + dy * 0.01));
        }}
        onPointerUp={() => {
          orbitRef.current.dragging = false;
        }}
        onPointerLeave={() => {
          orbitRef.current.dragging = false;
        }}
      />
      {status === 'loading' && (
        <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-sky-200 bg-slate-900/90">
          Đang tải mô hình 3D...
        </div>
      )}
      {status === 'error' && (
        <div className="absolute inset-0 flex items-center justify-center text-xs font-bold text-rose-300 bg-slate-900/95 px-3 text-center">
          Không thể khởi tạo WebGL 3D. Vui lòng chuyển về chế độ 2D!
        </div>
      )}
      <div className="pointer-events-none absolute bottom-1.5 right-2 rounded px-1.5 py-0.5 text-[10px] font-bold bg-slate-950/75 text-sky-200 border border-sky-500/40">
        Kéo chuột để xoay 360°
      </div>
    </div>
  );
};

export const MiniGarageModal: React.FC<Props> = ({ bridge, onClose }) => {
  const [, setTick] = useState(0);
  const [tab, setTab] = useState<'shop' | 'workshop'>('workshop');
  const [mobilePane, setMobilePane] = useState<'preview' | 'workshop'>('preview');
  const [previewMode, setPreviewMode] = useState<'2d' | '3d'>('2d');
  const [shopSlotFilter, setShopSlotFilter] = useState<'all' | GaragePartSlot>('all');
  const [activeColorSlot, setActiveColorSlot] = useState<'bodyColor' | 'chassisColor' | 'wheelsColor' | 'engineColor' | 'addonColor'>('bodyColor');
  const [banner, setBanner] = useState<{ ok: boolean; msg: string } | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const user = bridge.getCurrentUser();
  const canAccess = Boolean(bridge.canAccessMiniGarage?.());
  const canCraft = Boolean(bridge.canCraftInMiniGarage?.());
  const ownedParts = user.ownedGarageParts || [];
  const savedVehicles = user.garageVehicles || [];
  const allDeployedList = bridge.getDeployedVehicles?.() || [];
  const deployedList = useMemo(
    () => allDeployedList.filter((dv) => dv.ownerMemberId === user.id),
    [allDeployedList, user.id]
  );
  const otherDeployedList = useMemo(
    () => allDeployedList.filter((dv) => dv.ownerMemberId !== user.id),
    [allDeployedList, user.id]
  );
  const deployedById = useMemo(
    () => new Map(deployedList.map((dv) => [dv.vehicleId, dv])),
    [deployedList]
  );

  // Workshop starts as a BLANK page — parts are added ONLY when clicked!
  const [draft, setDraft] = useState<GarageVehicleConfig>(() =>
    createBlankGarageVehicleDraft(`Xe Tự Chế #${savedVehicles.length + 1}`)
  );

  useEffect(() => {
    const unsub = bridge.subscribe?.(() => setTick((t) => t + 1));
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, [bridge]);

  const ownedSet = useMemo(() => new Set(ownedParts), [ownedParts]);

  const editingSavedVehicle = useMemo(
    () => savedVehicles.find((v) => v.id === draft.id) || null,
    [savedVehicles, draft.id]
  );

  const isEditingSavedSameParts = Boolean(
    editingSavedVehicle &&
      editingSavedVehicle.chassisId === draft.chassisId &&
      editingSavedVehicle.bodyId === draft.bodyId &&
      editingSavedVehicle.wheelsId === draft.wheelsId &&
      editingSavedVehicle.engineId === draft.engineId &&
      editingSavedVehicle.addonId === draft.addonId
  );

  // In workshop draft mode, parts not yet purchased render dimmed/grayscale!
  // Saved vehicles being inspected for color/size tuning have already passed rollout so render full color.
  const unownedSlots = useMemo<Partial<Record<GaragePartSlot, boolean>>>(() => {
    if (isEditingSavedSameParts) return {};
    const out: Partial<Record<GaragePartSlot, boolean>> = {};
    if (draft.chassisId && !ownedSet.has(draft.chassisId)) out.chassis = true;
    if (draft.bodyId && !ownedSet.has(draft.bodyId)) out.body = true;
    if (draft.wheelsId && !ownedSet.has(draft.wheelsId)) out.wheels = true;
    if (draft.engineId && !ownedSet.has(draft.engineId)) out.engine = true;
    if (draft.addonId && draft.addonId !== 'ad_none' && !ownedSet.has(draft.addonId)) out.addon = true;
    return out;
  }, [draft, ownedSet, isEditingSavedSameParts]);

  useEffect(() => {
    if (previewMode !== '2d') return;
    let rafId = 0;
    const start = performance.now();
    let lastDraw = 0;
    const render = (now: number) => {
      rafId = window.requestAnimationFrame(render);
      if (document.hidden || (lastDraw !== 0 && now - lastDraw < 45)) return;
      lastDraw = now;
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const phase = (now - start) / 1000;
          drawVehicleSidePreview2D(ctx, canvas.width, canvas.height, draft, phase, unownedSlots);
        }
      }
    };
    rafId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(rafId);
  }, [draft, previewMode, unownedSlots]);

  const stats = useMemo(() => getVehicleStats(draft), [draft]);
  const resolvedColors = useMemo(() => resolveVehicleColors(draft), [draft]);
  const draftVehicleType = useMemo(() => getGarageDraftVehicleType(draft), [draft]);
  const isScooter = useMemo(() => isScooterVehicle(draft), [draft]);
  const isFlying = useMemo(() => isFlyingVehicle(draft), [draft]);
  const rolloutStatus = useMemo(
    () => getGarageRolloutStatus(draft, ownedParts),
    [draft, ownedParts]
  );

  const hasAnySelectedPart = Boolean(
    draft.chassisId || draft.bodyId || draft.wheelsId || draft.engineId || (draft.addonId && draft.addonId !== 'ad_none')
  );

  const canSubmitVehicle = isEditingSavedSameParts || rolloutStatus.ready;

  const missingUnownedPartsList = useMemo(() => {
    if (isEditingSavedSameParts) return [];
    const ids = [draft.chassisId, draft.bodyId, draft.wheelsId, draft.engineId, draft.addonId];
    return ids
      .filter((id) => Boolean(id && id !== 'ad_none' && !ownedSet.has(id)))
      .map((id) => GARAGE_PARTS_BY_ID[id])
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
  }, [draft, ownedSet, isEditingSavedSameParts]);

  const handleClose = () => {
    bridge.playClick();
    onClose();
  };

  if (!canAccess) {
    return (
      <div className="fixed inset-0 z-[260] flex items-center justify-center bg-black/75 p-4">
        <div className="w-full max-w-md rounded-2xl border-[3px] border-[#0F172A] bg-white text-slate-900 shadow-2xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-amber-500 to-orange-600 text-white border-b-[3px] border-[#0F172A]">
            <div className="flex items-center gap-2 font-extrabold text-base">
              <Wrench className="w-5 h-5" />
              <span>Mini Garage</span>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 rounded-lg bg-white text-slate-900 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="p-5 text-center space-y-3 bg-amber-50">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-200 border-2 border-amber-500 flex items-center justify-center">
              <Lock className="w-7 h-7 text-amber-800" />
            </div>
            <h3 className="font-extrabold text-lg text-slate-900">Đang Tham Quan Khu Phố Khác</h3>
            <p className="text-sm text-slate-700 leading-relaxed">
              Vui lòng quay về khu phố của gia đình bạn để mở <b>Mini Garage</b> chế tạo xe và quản lý Bộ sưu tập xe!
            </p>
            <button type="button" onClick={handleClose} className="btn btn-primary w-full justify-center">
              Đã hiểu · Đóng
            </button>
          </div>
        </div>
      </div>
    );
  }

  const selectedForSlot = (slot: GaragePartSlot): string => {
    if (slot === 'chassis') return draft.chassisId;
    if (slot === 'body') return draft.bodyId;
    if (slot === 'wheels') return draft.wheelsId;
    if (slot === 'engine') return draft.engineId;
    return draft.addonId;
  };

  const tryPlaceDraftPart = (slot: GaragePartSlot, partId: string) => {
    bridge.playClick();
    const curVal = selectedForSlot(slot);

    // Clicking the already selected part removes it from blank canvas so user can swap vehicle types easily
    if (curVal === partId && !isEditingSavedSameParts) {
      setDraft((prev) => {
        if (slot === 'chassis') return { ...prev, chassisId: '' };
        if (slot === 'body') return { ...prev, bodyId: '' };
        if (slot === 'wheels') return { ...prev, wheelsId: '' };
        if (slot === 'engine') return { ...prev, engineId: '' };
        return { ...prev, addonId: '' };
      });
      setBanner(null);
      return;
    }

    // Strict Scooter vs Car vs Flying compatibility enforcement
    if (!isPartCompatibleWithVehicle(draft, partId)) {
      bridge.playError();
      const targetPart = getGaragePart(partId);
      const wantLabel =
        targetPart?.compat === 'flying'
          ? '🚀 Xe bay không trung'
          : targetPart?.compat === 'scooter'
            ? '🛵 Scooter 2 bánh'
            : '🚗 Ô tô 4 bánh';
      const curLabel =
        draftVehicleType === 'flying'
          ? '🚀 Xe bay không trung'
          : draftVehicleType === 'scooter'
            ? '🛵 Scooter 2 bánh'
            : '🚗 Ô tô 4 bánh';
      setBanner({
        ok: false,
        msg: `🚫 Không thể ghép "${targetPart?.name}" (${wantLabel}) vào xe đang lắp bộ phận ${curLabel}! Hãy tháo bộ phận cũ hoặc bấm "Làm mới nháp".`
      });
      return;
    }

    setBanner(null);
    setDraft((prev) => {
      if (slot === 'chassis') return { ...prev, chassisId: partId };
      if (slot === 'body') return { ...prev, bodyId: partId };
      if (slot === 'wheels') return { ...prev, wheelsId: partId };
      if (slot === 'engine') return { ...prev, engineId: partId };
      return { ...prev, addonId: partId };
    });
  };

  const handleResetBlankDraft = () => {
    bridge.playClick();
    setDraft(createBlankGarageVehicleDraft(`Xe Tự Chế #${savedVehicles.length + 1}`));
    setBanner({ ok: true, msg: '🧹 Đã làm trống trang thiết kế! Hãy chọn từng bộ phận để bắt đầu lắp ghép.' });
    if (canCraft) setTab('workshop');
  };

  const handleBuyPart = (partId: string) => {
    const res = bridge.buyGaragePart?.(partId);
    if (!res) return;
    setBanner({ ok: res.ok, msg: res.msg });
    if (res.ok) {
      const part = GARAGE_PARTS_BY_ID[partId];
      if (part && isPartCompatibleWithVehicle(draft, part.id)) {
        tryPlaceDraftPart(part.slot, part.id);
      }
    }
  };

  const handleRolloutOrUpdateVehicle = () => {
    const payload: GarageVehicleConfig = {
      ...draft,
      name: draft.name.trim() || `Xe Tự Chế #${savedVehicles.length + 1}`
    };
    const res = bridge.saveGarageVehicle?.(payload, false);
    if (!res) return;
    setBanner({ ok: res.ok, msg: res.msg });
    if (res.ok) {
      if (!isEditingSavedSameParts) {
        // Fresh rollout completed & parts consumed -> reset draft to blank for next vehicle!
        setDraft(createBlankGarageVehicleDraft(`Xe Tự Chế #${savedVehicles.length + 2}`));
      } else if (res.vehicle) {
        setDraft({ ...res.vehicle });
      }
    }
  };

  const handleLoadSaved = (veh: GarageVehicleConfig) => {
    bridge.playClick();
    setDraft({ ...veh });
    setBanner({ ok: true, msg: `✏️ Đang chỉnh sửa màu sắc / kích thước của "${veh.name}".` });
    if (canCraft) setTab('workshop');
  };

  const handleDeploySaved = (vehicleId: string) => {
    const res = bridge.deployGarageVehicleAtGarage?.(vehicleId);
    if (!res) return;
    setBanner({ ok: res.ok, msg: res.msg });
    if (res.ok && user.scene === 'neighborhood') {
      bridge.showToast(res.msg);
      onClose();
    }
  };

  const handleStoreVehicle = (vehicleId: string) => {
    const res = bridge.storeGarageVehicle?.(vehicleId);
    if (!res) return;
    setBanner({ ok: res.ok, msg: res.msg });
    if (res.ok) {
      bridge.showToast(res.msg);
    }
  };

  const handleChargeVehicle = (vehicleId: string) => {
    const res = bridge.chargeActiveVehicle?.(vehicleId);
    if (!res) return;
    setBanner({ ok: res.ok, msg: res.msg });
    if (res.ok && user.scene === 'neighborhood') {
      onClose();
    }
  };

  const handleDeleteSaved = (vehicleId: string) => {
    const res = bridge.deleteGarageVehicle?.(vehicleId);
    if (!res) return;
    setBanner({ ok: res.ok, msg: res.msg });
    if (res.ok && draft.id === vehicleId) {
      setDraft(createBlankGarageVehicleDraft(`Xe Tự Chế #${Math.max(1, savedVehicles.length)}`));
    }
  };

  const filteredCatalog =
    shopSlotFilter === 'all'
      ? GARAGE_PARTS_CATALOG
      : GARAGE_PARTS_CATALOG.filter((p) => p.slot === shopSlotFilter);

  return (
    <div className="fixed inset-0 z-[260] flex items-center justify-center bg-black/80 p-1.5 sm:p-4">
      <div className="w-full max-w-6xl h-[95vh] max-h-[95vh] md:h-[90vh] md:max-h-[92vh] flex flex-col rounded-2xl border-[3px] border-[#0F172A] bg-[#F8FAFC] text-slate-900 shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-2 px-3 py-2 sm:px-4 sm:py-3 bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#334155] text-white border-b-[3px] border-[#0F172A] shrink-0">
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center border-2 border-white shadow shrink-0">
              <Wrench className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <h2 className="text-sm sm:text-lg font-extrabold tracking-tight truncate">
                  🔧 Mini Garage
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] sm:text-[11px] font-extrabold bg-amber-400 text-slate-950 border border-amber-200 shrink-0">
                  <Car className="w-3 h-3" />
                  {canCraft ? 'Xưởng Chế Tạo Xe' : 'Bộ Sưu Tập Xe'}
                </span>
              </div>
              <p className="hidden sm:block text-[11px] text-slate-300 truncate">
                Chọn từng bộ phận (Scooter 2 bánh, Ô tô 4 bánh hoặc Xe bay), mua đủ linh kiện và bấm Xuất xưởng!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="px-2.5 py-0.5 sm:px-3 sm:py-1 rounded-full bg-amber-400 text-slate-950 font-extrabold text-xs sm:text-sm border-2 border-white shadow">
              {user.points}⭐
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 rounded-xl bg-white text-slate-900 hover:bg-slate-200 cursor-pointer"
              aria-label="Đóng Mini Garage"
            >
              <X className="w-4 h-4 sm:w-5 sm:h-5" />
            </button>
          </div>
        </div>

        {/* Mobile Segmented Switcher (< md) so both panels stay 1-tap reachable */}
        <div className="md:hidden grid grid-cols-2 gap-1.5 px-2.5 py-2 bg-slate-200/80 border-b border-slate-300 shrink-0">
          <button
            type="button"
            onClick={() => {
              bridge.playClick();
              setMobilePane('preview');
            }}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center justify-center gap-1.5 border ${
              mobilePane === 'preview'
                ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                : 'bg-white text-slate-700 border-slate-300'
            }`}
          >
            🚘 Xem trước &amp; Xe ({savedVehicles.length})
          </button>
          <button
            type="button"
            onClick={() => {
              bridge.playClick();
              setMobilePane('workshop');
            }}
            className={`px-2.5 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer flex items-center justify-center gap-1.5 border ${
              mobilePane === 'workshop'
                ? 'bg-blue-600 text-white border-blue-800 shadow-sm'
                : 'bg-white text-slate-700 border-slate-300'
            }`}
          >
            🔧 Lắp ghép &amp; Cửa hàng
          </button>
        </div>

        {/* Feedback Banner */}
        {banner && (
          <div
            className={`px-3 sm:px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-bold border-b flex items-center justify-between gap-2 shrink-0 ${
              banner.ok
                ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                : 'bg-rose-50 text-rose-900 border-rose-200'
            }`}
          >
            <span>{banner.msg}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="text-xs underline opacity-75 hover:opacity-100 cursor-pointer shrink-0"
            >
              Ẩn
            </button>
          </div>
        )}

        {/* Body (2 columns starting at md >= 768px; independent scroll per column) */}
        <div className="flex-1 min-h-0 overflow-hidden p-2.5 sm:p-4 grid grid-cols-1 md:grid-cols-[310px_1fr] lg:grid-cols-[360px_1fr] gap-3 sm:gap-4">
          {/* LEFT: Live 2D/3D Workbench Preview + Vehicle Collection */}
          <div className={`${mobilePane === 'preview' ? 'block' : 'hidden md:block'} h-full overflow-y-auto md:pr-1 space-y-3`}>
            {/* Xem Trước Xe Card */}
            <div className="rounded-xl border-2 border-slate-300 bg-white p-3 shadow-sm space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wide text-slate-600 flex items-center gap-1.5">
                  <Car className="w-4 h-4 text-blue-600" />
                  Xem Trước Xe
                </span>
                <div className="flex items-center gap-1.5">
                  <div className="inline-flex rounded-lg border border-slate-300 bg-slate-100 p-0.5 text-[10px] font-extrabold">
                    <button
                      type="button"
                      onClick={() => setPreviewMode('2d')}
                      className={`px-2 py-0.5 rounded-md cursor-pointer transition ${
                        previewMode === '2d' ? 'bg-slate-900 text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      🖼️ 2D
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewMode('3d')}
                      className={`px-2 py-0.5 rounded-md cursor-pointer transition ${
                        previewMode === '3d' ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      🧊 3D
                    </button>
                  </div>
                  {canSubmitVehicle ? (
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-300">
                      ✅ Sẵn sàng
                    </span>
                  ) : hasAnySelectedPart ? (
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300">
                      🔧 Đang lắp
                    </span>
                  ) : (
                    <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-300">
                      📄 Trang trống
                    </span>
                  )}
                </div>
              </div>

              <div className="rounded-xl overflow-hidden border-2 border-slate-800 bg-slate-900 h-[150px] sm:h-[176px] flex items-center justify-center">
                {previewMode === '3d' ? (
                  <VehiclePreview3DCanvas
                    vehicle={draft}
                    isDraft={!isEditingSavedSameParts}
                    unownedSlots={unownedSlots}
                  />
                ) : (
                  <canvas
                    ref={canvasRef}
                    width={340}
                    height={196}
                    className="w-full h-full object-contain block"
                  />
                )}
              </div>

              {/* Stats row */}
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-lg bg-sky-50 border border-sky-200 p-1.5">
                  <div className="text-[10px] font-bold text-sky-700 flex items-center justify-center gap-1">
                    <Gauge className="w-3 h-3" /> Tốc độ
                  </div>
                  <div className="text-xs font-extrabold text-sky-950">
                    {hasAnySelectedPart ? `+${stats.speedBonus}` : '—'}
                  </div>
                </div>
                <div className="rounded-lg bg-violet-50 border border-violet-200 p-1.5">
                  <div className="text-[10px] font-bold text-violet-700">📏 Loại xe</div>
                  <div className="text-xs font-extrabold text-violet-950">
                    {!draftVehicleType
                      ? 'Chưa chọn'
                      : isFlying
                        ? `🚀 Xe bay · ${stats.sizeTag}`
                        : isScooter
                          ? '🛵 Scooter 2B'
                          : `🚗 Ô tô · ${stats.sizeTag}`}
                  </div>
                </div>
                <div className="rounded-lg bg-amber-50 border border-amber-200 p-1.5">
                  <div className="text-[10px] font-bold text-amber-700">💰 Tổng giá</div>
                  <div className="text-xs font-extrabold text-amber-950">{stats.totalPrice}⭐</div>
                </div>
              </div>

              {/* Required slots ownership + blank state indicator */}
              <div className="grid grid-cols-4 gap-1.5">
                {(['chassis', 'body', 'wheels', 'engine'] as GaragePartSlot[]).map((slot) => {
                  if (slot === 'wheels' && isFlying) {
                    return (
                      <div
                        key={slot}
                        className="rounded-lg border px-1.5 py-1 text-center text-[10px] leading-tight bg-sky-50 border-sky-200 text-sky-700"
                      >
                        <div className="font-extrabold">✈️ Không bánh</div>
                        <div className="truncate font-semibold mt-0.5">Động cơ đẩy</div>
                      </div>
                    );
                  }
                  const id = selectedForSlot(slot);
                  const part = GARAGE_PARTS_BY_ID[id];
                  const owned = Boolean(part && (isEditingSavedSameParts || ownedSet.has(id)));
                  return (
                    <div
                      key={slot}
                      className={`rounded-lg border px-1.5 py-1 text-center text-[10px] leading-tight ${
                        !part
                          ? 'bg-slate-50 border-dashed border-slate-300 text-slate-400'
                          : owned
                            ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                            : 'bg-slate-100 border-slate-300 text-slate-600'
                      }`}
                    >
                      <div className="font-extrabold">
                        {GARAGE_SLOT_META[slot].icon} {GARAGE_SLOT_META[slot].label.split(' ')[0]}
                      </div>
                      <div className="truncate font-semibold mt-0.5">
                        {!part ? 'Trống' : owned ? '✅ Đã có' : `🔒 ${part.price}⭐`}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Rollout Readiness / Missing & Unowned Alerts */}
              {canCraft && !isEditingSavedSameParts && (
                <>
                  {!hasAnySelectedPart ? (
                    <div className="rounded-lg bg-sky-50 border border-sky-200 p-2 text-[11px] text-sky-900">
                      👆 Hãy chọn từng bộ phận ở bên phải (<b>Cửa hàng</b> hoặc <b>Xưởng lắp ghép</b>) để thêm vào bản vẽ thiết kế!
                    </div>
                  ) : rolloutStatus.incompatible ? (
                    <div className="rounded-lg bg-rose-50 border border-rose-300 p-2 text-[11px] text-rose-900 font-semibold">
                      🚫 Đang xung đột loại xe (Scooter / Ô tô / Xe bay). Vui lòng làm mới nháp!
                    </div>
                  ) : rolloutStatus.missingSlots.length > 0 || missingUnownedPartsList.length > 0 ? (
                    <div className="rounded-lg bg-amber-50 border border-amber-300 p-2 text-[11px] text-amber-950 space-y-1">
                      {rolloutStatus.missingSlots.length > 0 && (
                        <div>
                          <b>Chưa lắp:</b>{' '}
                          {rolloutStatus.missingSlots.map((s) => `${GARAGE_SLOT_META[s].icon} ${GARAGE_SLOT_META[s].label}`).join(', ')}
                        </div>
                      )}
                      {missingUnownedPartsList.length > 0 && (
                        <div>
                          <b>Chưa sở hữu (đang hiện xám mờ):</b>{' '}
                          {missingUnownedPartsList.map((p) => `${p.name} (${p.price}⭐)`).join(', ')}. Hãy mua trong tab <b>🛒 Cửa hàng</b>!
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="rounded-lg bg-emerald-50 border border-emerald-300 p-2 text-[11px] text-emerald-950">
                      ✅ Đã lắp &amp; sở hữu đầy đủ bộ phận! Khi bấm <b>Xuất xưởng</b>, phụ tùng dùng lắp chiếc xe này sẽ được tiêu hao trong Cửa hàng.
                    </div>
                  )}
                </>
              )}

              {/* Name & Rollout / Reset Actions (NO Mang xe ra đường / Cất xe here) */}
              {canCraft && (
                <div className="space-y-2 pt-1">
                  <label className="block text-xs font-bold text-slate-700">
                    Tên mẫu xe:
                    <input
                      type="text"
                      maxLength={32}
                      value={draft.name}
                      onChange={(e) => setDraft((p) => ({ ...p, name: e.target.value }))}
                      placeholder="Ví dụ: Siêu Xe B2KS"
                      className="mt-1 w-full rounded-lg border-2 border-slate-300 px-2.5 py-1.5 text-sm font-bold text-slate-900 focus:border-blue-500 focus:outline-none"
                    />
                  </label>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleResetBlankDraft}
                      className="px-3 py-2 rounded-xl text-xs font-extrabold border-2 border-slate-300 bg-slate-100 text-slate-700 hover:bg-slate-200 inline-flex items-center gap-1 cursor-pointer shrink-0"
                      title="Xóa hết linh kiện đang lắp để thiết kế lại từ trang trống"
                    >
                      <Eraser className="w-3.5 h-3.5" />
                      Làm mới
                    </button>

                    {isEditingSavedSameParts ? (
                      <button
                        type="button"
                        onClick={handleRolloutOrUpdateVehicle}
                        className="flex-1 btn btn-sm btn-primary justify-center"
                      >
                        <Save className="w-4 h-4" />
                        Lưu màu &amp; cỡ xe
                      </button>
                    ) : rolloutStatus.ready ? (
                      <button
                        type="button"
                        onClick={handleRolloutOrUpdateVehicle}
                        className="flex-1 px-3 py-2 rounded-xl text-xs sm:text-sm font-extrabold bg-gradient-to-r from-emerald-600 to-teal-600 text-white border-2 border-emerald-900 shadow hover:brightness-105 inline-flex items-center justify-center gap-1.5 cursor-pointer"
                      >
                        <Factory className="w-4 h-4" />
                        🏭 Xuất xưởng vào Bộ sưu tập
                      </button>
                    ) : (
                      <div className="flex-1 px-2.5 py-2 rounded-xl text-[11px] font-bold bg-slate-100 text-slate-500 border border-dashed border-slate-300 text-center">
                        🔒 Lắp &amp; mua đủ {isFlying ? '3 món bay' : '4 món'} để mở nút Xuất xưởng
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Bộ Sưu Tập Xe Card (Deployment & Storage buttons live per-car here) */}
            <div className="rounded-xl border-2 border-slate-300 bg-white p-3 shadow-sm space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-700">
                  🚘 Bộ Sưu Tập Xe ({savedVehicles.length}/{GARAGE_MAX_SAVED_VEHICLES})
                </h3>
                <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-sky-100 text-sky-900 border border-sky-300">
                  Ngoài đường: {deployedList.length}/2
                </span>
              </div>

              {savedVehicles.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50 p-3 text-center text-xs text-slate-500">
                  Chưa có xe xuất xưởng nào. Hãy chọn linh kiện từ trang trống, mua đủ tối thiểu <b>100⭐</b> rồi bấm <b>🏭 Xuất xưởng</b> (hoặc mua xe tại <b>🎪 Chợ Trời</b>)!
                </div>
              ) : (
                <div className="space-y-2">
                  {savedVehicles.map((veh) => {
                    const depEntry = deployedById.get(veh.id);
                    const isOutOnStreet = Boolean(depEntry);
                    const rawSavedSlot = user.parkedVehicleSlots?.[veh.id];
                    const parsedSavedSlotIdx =
                      typeof rawSavedSlot === 'number'
                        ? rawSavedSlot
                        : typeof rawSavedSlot === 'string' && rawSavedSlot.includes('::')
                          ? Number(rawSavedSlot.split('::').pop())
                          : null;
                    const parkedSlotIdx =
                      typeof depEntry?.parkedSlotIndex === 'number'
                        ? depEntry.parkedSlotIndex
                        : typeof parsedSavedSlotIdx === 'number' && Number.isInteger(parsedSavedSlotIdx)
                          ? parsedSavedSlotIdx
                          : null;
                    const vStats = getVehicleStats(veh);
                    const vEnergyPct = getVehicleEnergyPct(depEntry?.config || veh);
                    const vEnergyPctInt = Math.round(vEnergyPct);
                    const vChargeSpec = getVehicleChargeSpec(veh, vEnergyPct);
                    const isChargingNow = Boolean(depEntry?.isCharging);
                    return (
                      <div
                        key={veh.id}
                        className={`rounded-lg border p-2.5 space-y-2 ${
                          isOutOnStreet
                            ? 'bg-emerald-50 border-emerald-400'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => handleLoadSaved(veh)}
                            className="text-left flex-1 min-w-0 cursor-pointer"
                            title="Bấm để xem 3D & chỉnh màu / kích thước"
                          >
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span
                                className="w-3 h-3 rounded-full border border-slate-700 shrink-0"
                                style={{ backgroundColor: resolveVehicleColors(veh).bodyColor }}
                              />
                              <span className="font-extrabold text-xs text-slate-900 truncate">
                                {veh.name}
                              </span>
                              {typeof parkedSlotIdx === 'number' ? (
                                <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-sky-600 text-white shrink-0">
                                  🅿️ Đỗ Ô {parkedSlotIdx + 1}
                                </span>
                              ) : isOutOnStreet ? (
                                <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-emerald-600 text-white shrink-0">
                                  🛣️ Ngoài phố
                                </span>
                              ) : (
                                <span className="text-[10px] font-bold px-1.5 py-0.2 rounded bg-slate-200 text-slate-700 shrink-0">
                                  🏠 Trong Garage
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-600 mt-0.5">
                              {vStats.wheelCount === 0
                                ? '🚀 Xe bay'
                                : vStats.wheelCount === 2
                                  ? '🛵 2 bánh'
                                  : '🚗 4 bánh'}{' '}
                              · ⚡ +{vStats.speedBonus} · 📏 {vStats.sizeTag} ·{' '}
                              <span
                                className={`font-extrabold ${
                                  vEnergyPctInt <= 20
                                    ? 'text-rose-600'
                                    : vEnergyPctInt <= 45
                                      ? 'text-amber-600'
                                      : 'text-emerald-700'
                                }`}
                              >
                                🔋 {vEnergyPctInt}%
                              </span>
                            </div>
                            <div className="mt-1 h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${
                                  isChargingNow
                                    ? 'bg-cyan-500 animate-pulse'
                                    : vEnergyPctInt <= 20
                                      ? 'bg-rose-500'
                                      : vEnergyPctInt <= 45
                                        ? 'bg-amber-500'
                                        : 'bg-emerald-500'
                                }`}
                                style={{ width: `${Math.max(0, Math.min(100, vEnergyPct))}%` }}
                              />
                            </div>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteSaved(veh.id)}
                            className="p-1.5 rounded-md bg-rose-100 text-rose-700 hover:bg-rose-200 cursor-pointer shrink-0"
                            title="Xóa mẫu xe"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <button
                            type="button"
                            disabled={user.scene !== 'neighborhood'}
                            onClick={() => handleDeploySaved(veh.id)}
                            className={`flex-1 min-w-[115px] px-2 py-1.5 rounded-lg text-[11px] font-extrabold inline-flex items-center justify-center gap-1 ${
                              user.scene === 'neighborhood'
                                ? 'bg-emerald-600 text-white hover:bg-emerald-700 cursor-pointer'
                                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                            }`}
                            title={
                              isOutOnStreet
                                ? 'Đưa xe về trước cổng Mini Garage'
                                : 'Mang xe ra đường trước cổng Mini Garage (tối đa 2 xe/lần)'
                            }
                          >
                            <Car className="w-3.5 h-3.5" />
                            {isOutOnStreet ? 'Đưa về cổng Garage' : 'Mang xe ra đường'}
                          </button>

                          {isOutOnStreet && (isChargingNow || vEnergyPctInt < 100) && (
                            <button
                              type="button"
                              disabled={isChargingNow || user.scene !== 'neighborhood'}
                              onClick={() => handleChargeVehicle(veh.id)}
                              className={`px-2 py-1.5 rounded-lg text-[11px] font-extrabold inline-flex items-center justify-center gap-1 ${
                                isChargingNow
                                  ? 'bg-cyan-600 text-white cursor-wait'
                                  : user.scene === 'neighborhood'
                                    ? 'bg-amber-400 text-slate-950 hover:bg-amber-300 border border-amber-600 cursor-pointer'
                                    : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                              }`}
                              title={`Sạc 0→100%: ${vChargeSpec.fullCostStars}⭐ (${vChargeSpec.fullDurationSec}s)`}
                            >
                              <Zap className="w-3.5 h-3.5" />
                              {isChargingNow
                                ? `Đang sạc ${Math.ceil(depEntry?.chargeRemainingSec ?? 0)}s`
                                : `Sạc ${vChargeSpec.costStars}⭐`}
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={!isOutOnStreet}
                            onClick={() => handleStoreVehicle(veh.id)}
                            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-extrabold inline-flex items-center justify-center gap-1 ${
                              isOutOnStreet
                                ? 'bg-rose-600 text-white hover:bg-rose-700 cursor-pointer'
                                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
                            }`}
                            title="Cất riêng chiếc xe này về lại Garage"
                          >
                            <Home className="w-3.5 h-3.5" />
                            Cất xe
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Xe của các thành viên khác ở Garage / Bãi đỗ (Chỉ xem, không thể điều khiển) */}
            <div className="rounded-xl border-2 border-slate-300 bg-white p-3 shadow-sm space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-slate-500" />
                  Xe Gia Đình Đang Đỗ ({otherDeployedList.length})
                </h3>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-300">
                  Chỉ xem
                </span>
              </div>
              {otherDeployedList.length === 0 ? (
                <div className="rounded-lg border border-dashed border-slate-200 bg-slate-50 p-2.5 text-center text-[11px] text-slate-500">
                  Hiện chưa có xe của thành viên khác đỗ tại Bãi đỗ / ngoài phố.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {otherDeployedList.map((dv) => {
                    const oStats = getVehicleStats(dv.config);
                    const oEnergyPct = Math.round(getVehicleEnergyPct(dv.config));
                    return (
                      <div
                        key={`other_${dv.vehicleId}`}
                        className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className="w-2.5 h-2.5 rounded-full border border-slate-700 shrink-0"
                              style={{ backgroundColor: resolveVehicleColors(dv.config).bodyColor }}
                            />
                            <span className="font-extrabold text-xs text-slate-800 truncate">
                              {dv.config.name}
                            </span>
                            <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-indigo-100 text-indigo-900 border border-indigo-200 shrink-0">
                              👤 {dv.ownerName || 'Thành viên'}
                            </span>
                            {typeof dv.parkedSlotIndex === 'number' && (
                              <span className="text-[10px] font-extrabold px-1.5 py-0.2 rounded bg-sky-600 text-white shrink-0">
                                🅿️ Ô {dv.parkedSlotIndex + 1}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            {oStats.wheelCount === 0
                              ? '🚀 Xe bay'
                              : oStats.wheelCount === 2
                                ? '🛵 2 bánh'
                                : '🚗 4 bánh'}{' '}
                            · 🔋 {oEnergyPct}%
                          </div>
                        </div>
                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-slate-200 text-slate-700 text-[10px] font-extrabold shrink-0">
                          <Lock className="w-3 h-3" />
                          Chỉ xem
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Parts Store & Preset/Slider Workshop */}
          <div className={`${mobilePane === 'workshop' ? 'flex' : 'hidden md:flex'} h-full overflow-y-auto rounded-xl border-2 border-slate-300 bg-white p-3 sm:p-4 shadow-sm flex-col gap-3`}>
            {!canCraft ? (
              <div className="flex-1 flex flex-col items-center justify-center text-center p-6 bg-amber-50 rounded-xl border-2 border-dashed border-amber-300 space-y-2.5">
                <div className="w-12 h-12 rounded-2xl bg-amber-200 flex items-center justify-center text-2xl">
                  🧪
                </div>
                <h3 className="font-extrabold text-base text-slate-900">
                  Xưởng Chế Tạo Chỉ Mở Tại Khu Phố Nhà Mình
                </h3>
                <p className="text-xs text-slate-600 max-w-md leading-relaxed">
                  Hãy quay về khu phố của gia đình bạn để chế tạo xe mới hoặc dùng <b>Bộ Sưu Tập Xe</b> bên trái để quản lý xe của bạn!
                </p>
              </div>
            ) : (
              <>
                {/* Tab Switcher */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        bridge.playClick();
                        setTab('workshop');
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 border-2 cursor-pointer transition ${
                        tab === 'workshop'
                          ? 'bg-blue-600 text-white border-slate-900 shadow-sm'
                          : 'bg-slate-100 text-slate-700 border-transparent hover:bg-slate-200'
                      }`}
                    >
                      <Sliders className="w-4 h-4" />
                      Xưởng Lắp Ghép &amp; Kích Thước
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        bridge.playClick();
                        setTab('shop');
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-extrabold flex items-center gap-1.5 border-2 cursor-pointer transition ${
                        tab === 'shop'
                          ? 'bg-amber-400 text-slate-950 border-slate-900 shadow-sm'
                          : 'bg-slate-100 text-slate-700 border-transparent hover:bg-slate-200'
                      }`}
                    >
                      <ShoppingCart className="w-4 h-4" />
                      Cửa Hàng Phụ Tùng ({ownedParts.length})
                    </button>
                  </div>
                  <div className="text-[11px] font-bold text-slate-500">
                    Mỗi xe hoàn chỉnh tối thiểu <b className="text-amber-700">100⭐</b>
                  </div>
                </div>

                {tab === 'shop' ? (
                  <div className="space-y-3">
                    {/* Slot Filter Pills */}
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => setShopSlotFilter('all')}
                        className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border cursor-pointer ${
                          shopSlotFilter === 'all'
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                        }`}
                      >
                        Tất cả
                      </button>
                      {SLOT_ORDER.map((slot) => (
                        <button
                          key={slot}
                          type="button"
                          onClick={() => setShopSlotFilter(slot)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-extrabold border cursor-pointer ${
                            shopSlotFilter === slot
                              ? 'bg-slate-900 text-white border-slate-900'
                              : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                          }`}
                        >
                          {GARAGE_SLOT_META[slot].icon} {GARAGE_SLOT_META[slot].label}
                        </button>
                      ))}
                    </div>

                    {/* Parts Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {filteredCatalog
                        .filter((p) => p.price > 0)
                        .map((part) => {
                          const owned = ownedSet.has(part.id);
                          const isPreviewing = selectedForSlot(part.slot) === part.id;
                          const compatible = isPartCompatibleWithVehicle(draft, part.id);
                          const canAfford = user.points >= part.price;
                          return (
                            <div
                              key={part.id}
                              className={`rounded-xl border-2 p-3 flex flex-col justify-between gap-2 transition ${
                                isPreviewing
                                  ? 'border-blue-500 bg-blue-50/70'
                                  : owned
                                    ? 'border-emerald-300 bg-emerald-50/40'
                                    : !compatible
                                      ? 'border-slate-200 bg-slate-50 opacity-75'
                                      : 'border-slate-200 bg-white'
                              }`}
                            >
                              <div>
                                <div className="flex items-start justify-between gap-2">
                                  <div className="flex items-center gap-2.5 min-w-0">
                                    <PartThumb2D
                                      part={part}
                                      colorHex={
                                        part.slot === 'chassis'
                                          ? resolvedColors.chassisColor
                                          : part.slot === 'body'
                                            ? resolvedColors.bodyColor
                                            : part.slot === 'wheels'
                                              ? resolvedColors.wheelsColor
                                              : part.slot === 'engine'
                                                ? resolvedColors.engineColor
                                                : resolvedColors.addonColor
                                      }
                                      dimmed={!owned}
                                      width={76}
                                      height={50}
                                    />
                                    <div className="min-w-0">
                                      <div className="font-extrabold text-sm text-slate-900 truncate">
                                        {part.name}
                                      </div>
                                      <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">
                                        {GARAGE_SLOT_META[part.slot].label}
                                        {part.compat === 'flying'
                                          ? ' · 🚀 Xe bay'
                                          : part.compat === 'scooter'
                                            ? ' · 🛵 Scooter'
                                            : part.compat === 'car'
                                              ? ' · 🚗 Ô tô'
                                              : ''}
                                        {typeof part.speedBonus === 'number' && part.speedBonus > 0
                                          ? ` · ⚡ +${part.speedBonus}`
                                          : ''}
                                      </div>
                                    </div>
                                  </div>
                                  <span className="px-2 py-0.5 rounded-full text-xs font-extrabold bg-amber-100 text-amber-900 border border-amber-300 shrink-0">
                                    {part.price}⭐
                                  </span>
                                </div>
                                <p className="text-xs text-slate-600 mt-1.5 leading-snug">{part.desc}</p>
                              </div>

                              <div className="flex items-center gap-2 pt-1">
                                <button
                                  type="button"
                                  disabled={!compatible && !isPreviewing}
                                  onClick={() => tryPlaceDraftPart(part.slot, part.id)}
                                  className={`flex-1 px-2.5 py-1.5 rounded-lg text-xs font-extrabold border inline-flex items-center justify-center gap-1 ${
                                    isPreviewing
                                      ? 'bg-blue-600 text-white border-blue-700 cursor-pointer'
                                      : !compatible
                                        ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                                        : 'bg-slate-100 text-slate-800 border-slate-300 hover:bg-slate-200 cursor-pointer'
                                  }`}
                                >
                                  {!compatible && !isPreviewing ? (
                                    <>
                                      <Ban className="w-3.5 h-3.5" /> Khác loại xe
                                    </>
                                  ) : isPreviewing ? (
                                    '✅ Đang lắp (Bấm gỡ)'
                                  ) : (
                                    '➕ Lắp vào bản vẽ'
                                  )}
                                </button>

                                {owned ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-extrabold bg-emerald-600 text-white">
                                    <Check className="w-3.5 h-3.5" /> Đã sở hữu
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handleBuyPart(part.id)}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-extrabold border cursor-pointer ${
                                      canAfford
                                        ? 'bg-amber-400 text-slate-950 border-slate-900 hover:bg-amber-300'
                                        : 'bg-slate-200 text-slate-500 border-slate-300'
                                    }`}
                                  >
                                    Mua {part.price}⭐
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* 1. Select Parts per Slot */}
                    <div className="space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-extrabold uppercase tracking-wide text-slate-600 flex items-center gap-1.5">
                          <Wrench className="w-4 h-4 text-blue-600" />
                          1. Lắp Từng Bộ Phận Lên Trang Thiết Kế
                        </div>
                        {draftVehicleType && (
                          <span className="text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-900 border border-indigo-300">
                            Đang khóa theo hệ:{' '}
                            {draftVehicleType === 'flying'
                              ? '🚀 Xe bay không trung'
                              : draftVehicleType === 'scooter'
                                ? '🛵 Scooter 2 bánh'
                                : '🚗 Ô tô 4 bánh'}
                          </span>
                        )}
                      </div>

                      <div className="space-y-2">
                        {SLOT_ORDER.map((slot) => {
                          const options = GARAGE_PARTS_CATALOG.filter((p) => p.slot === slot);
                          const currentId = selectedForSlot(slot);
                          return (
                            <div key={slot} className="rounded-xl border border-slate-200 bg-slate-50 p-2.5">
                              <div className="flex items-center justify-between mb-1.5">
                                <span className="text-xs font-extrabold text-slate-800">
                                  {GARAGE_SLOT_META[slot].icon} {GARAGE_SLOT_META[slot].label}
                                  {slot === 'wheels' && isFlying ? (
                                    <span className="ml-1 text-[10px] text-sky-600">(Không dùng cho Xe bay)</span>
                                  ) : GARAGE_SLOT_META[slot].required ? (
                                    <span className="ml-1 text-[10px] text-rose-600">*Bắt buộc</span>
                                  ) : (
                                    <span className="ml-1 text-[10px] text-slate-500">(Tùy chọn)</span>
                                  )}
                                </span>
                                <span className="text-[10px] text-slate-500">{GARAGE_SLOT_META[slot].hint}</span>
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {options.map((part) => {
                                  const owned = part.price === 0 || isEditingSavedSameParts || ownedSet.has(part.id);
                                  const active = currentId === part.id;
                                  const compatible = isPartCompatibleWithVehicle(draft, part.id);
                                  return (
                                    <button
                                      key={part.id}
                                      type="button"
                                      disabled={!compatible && !active}
                                      onClick={() => tryPlaceDraftPart(slot, part.id)}
                                      className={`px-2 py-1 rounded-lg text-xs font-bold border flex items-center gap-1.5 transition ${
                                        active
                                          ? 'bg-blue-600 text-white border-blue-800 shadow-sm cursor-pointer'
                                          : !compatible
                                            ? 'bg-slate-100 text-slate-400 border-slate-200 opacity-50 cursor-not-allowed'
                                            : owned
                                              ? 'bg-white text-slate-800 border-slate-300 hover:border-blue-400 cursor-pointer'
                                              : 'bg-slate-100 text-slate-500 border-dashed border-slate-300 hover:text-slate-700 cursor-pointer'
                                      }`}
                                      title={
                                        !compatible
                                          ? 'Không tương thích với loại xe hiện tại'
                                          : active
                                            ? 'Bấm lại để tháo bộ phận này'
                                            : owned
                                              ? 'Bấm để lắp vào xe'
                                              : 'Chưa sở hữu (sẽ hiển thị xám mờ trên bản vẽ)'
                                      }
                                    >
                                      <PartThumb2D
                                        part={part}
                                        dimmed={!owned}
                                        colorHex={
                                          slot === 'chassis'
                                            ? resolvedColors.chassisColor
                                            : slot === 'body'
                                              ? resolvedColors.bodyColor
                                              : slot === 'wheels'
                                                ? resolvedColors.wheelsColor
                                                : slot === 'engine'
                                                  ? resolvedColors.engineColor
                                                  : resolvedColors.addonColor
                                        }
                                        width={42}
                                        height={28}
                                      />
                                      <span>{part.name}</span>
                                      {!compatible && !active ? (
                                        <span className="text-[10px] px-1 rounded bg-rose-100 text-rose-700">
                                          Khác hệ
                                        </span>
                                      ) : !owned ? (
                                        <span className="text-[10px] px-1 rounded bg-slate-200 text-slate-700">
                                          🔒 {part.price}⭐
                                        </span>
                                      ) : null}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* 2. Size Presets & 3 Sliders */}
                    <div className="rounded-xl border border-indigo-200 bg-indigo-50/50 p-3 space-y-3">
                      <div className="text-xs font-extrabold uppercase tracking-wide text-indigo-900 flex items-center gap-1.5">
                        <Sparkles className="w-4 h-4 text-indigo-600" />
                        2. Chọn Cỡ Xe Nhanh &amp; Thanh Trượt Tỉ Lệ
                      </div>

                      <div className="grid grid-cols-3 gap-2">
                        {GARAGE_SIZE_PRESETS.map((preset) => {
                          const isPresetMatch =
                            Math.abs(draft.lengthScale - preset.lengthScale) < 0.03 &&
                            Math.abs(draft.heightScale - preset.heightScale) < 0.03 &&
                            Math.abs(draft.wheelScale - preset.wheelScale) < 0.03;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => {
                                bridge.playClick();
                                setDraft((p) => ({
                                  ...p,
                                  lengthScale: preset.lengthScale,
                                  heightScale: preset.heightScale,
                                  wheelScale: preset.wheelScale
                                }));
                              }}
                              className={`rounded-xl border-2 p-2 text-center cursor-pointer transition ${
                                isPresetMatch
                                  ? 'bg-indigo-600 text-white border-indigo-900 shadow'
                                  : 'bg-white text-slate-800 border-indigo-200 hover:border-indigo-400'
                              }`}
                            >
                              <div className="text-xl leading-none">{preset.icon}</div>
                              <div className="text-xs font-extrabold mt-1">{preset.label}</div>
                              <div
                                className={`text-[10px] mt-0.5 ${
                                  isPresetMatch ? 'text-indigo-100' : 'text-slate-500'
                                }`}
                              >
                                {preset.desc}
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                        <label className="block rounded-lg bg-white border border-indigo-200 p-2.5">
                          <div className="flex justify-between text-xs font-extrabold text-slate-800 mb-1">
                            <span>↔️ Độ dài xe</span>
                            <span className="text-indigo-700">{Math.round(draft.lengthScale * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min={0.8}
                            max={1.45}
                            step={0.05}
                            value={draft.lengthScale}
                            onChange={(e) =>
                              setDraft((p) => ({ ...p, lengthScale: Number(e.target.value) }))
                            }
                            className="w-full accent-indigo-600 cursor-pointer"
                          />
                        </label>

                        <label className="block rounded-lg bg-white border border-indigo-200 p-2.5">
                          <div className="flex justify-between text-xs font-extrabold text-slate-800 mb-1">
                            <span>↕️ Độ cao thân/gầm</span>
                            <span className="text-indigo-700">{Math.round(draft.heightScale * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min={0.8}
                            max={1.4}
                            step={0.05}
                            value={draft.heightScale}
                            onChange={(e) =>
                              setDraft((p) => ({ ...p, heightScale: Number(e.target.value) }))
                            }
                            className="w-full accent-indigo-600 cursor-pointer"
                          />
                        </label>

                        <label className="block rounded-lg bg-white border border-indigo-200 p-2.5">
                          <div className="flex justify-between text-xs font-extrabold text-slate-800 mb-1">
                            <span>🛞 Kích cỡ bánh xe</span>
                            <span className="text-indigo-700">{Math.round(draft.wheelScale * 100)}%</span>
                          </div>
                          <input
                            type="range"
                            min={0.75}
                            max={1.5}
                            step={0.05}
                            value={draft.wheelScale}
                            onChange={(e) =>
                              setDraft((p) => ({ ...p, wheelScale: Number(e.target.value) }))
                            }
                            className="w-full accent-indigo-600 cursor-pointer"
                          />
                        </label>
                      </div>
                    </div>

                    {/* 3. Per-Part Colors */}
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs font-extrabold uppercase tracking-wide text-slate-700 flex items-center gap-1.5">
                          <Palette className="w-4 h-4 text-pink-600" />
                          3. Đổi Màu Từng Bộ Phận
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            bridge.playClick();
                            const base = resolvedColors[activeColorSlot];
                            setDraft((p) => ({
                              ...p,
                              primaryColor: base,
                              accentColor: base,
                              bodyColor: base,
                              chassisColor: base,
                              wheelsColor: base,
                              engineColor: base,
                              addonColor: base
                            }));
                          }}
                          className="text-[11px] font-bold px-2 py-0.5 rounded-md bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          🎨 Đồng bộ màu đang chọn cho cả xe
                        </button>
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {COLOR_SLOTS.map((cs) => {
                          const active = activeColorSlot === cs.key;
                          const hex = resolvedColors[cs.key];
                          return (
                            <button
                              key={cs.key}
                              type="button"
                              onClick={() => {
                                bridge.playClick();
                                setActiveColorSlot(cs.key);
                              }}
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-extrabold border flex items-center gap-1.5 cursor-pointer transition ${
                                active
                                  ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                                  : 'bg-white text-slate-700 border-slate-300 hover:border-slate-500'
                              }`}
                            >
                              <span
                                className="w-3.5 h-3.5 rounded-full border border-white/80 shadow-inner shrink-0"
                                style={{ backgroundColor: hex }}
                              />
                              <span>{cs.icon} {cs.label}</span>
                            </button>
                          );
                        })}
                      </div>

                      <div className="bg-white rounded-lg border border-slate-200 p-2.5 flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-slate-600 mr-1">
                          Màu {COLOR_SLOTS.find((s) => s.key === activeColorSlot)?.label}:
                        </span>
                        {GARAGE_COLOR_PALETTE.map((hex) => {
                          const isCurrent = resolvedColors[activeColorSlot].toLowerCase() === hex.toLowerCase();
                          return (
                            <button
                              key={`${activeColorSlot}_${hex}`}
                              type="button"
                              onClick={() => {
                                bridge.playClick();
                                setDraft((p) => ({
                                  ...p,
                                  [activeColorSlot]: hex,
                                  ...(activeColorSlot === 'bodyColor' ? { primaryColor: hex } : {}),
                                  ...(activeColorSlot === 'addonColor' ? { accentColor: hex } : {})
                                }));
                              }}
                              className={`w-7 h-7 rounded-full border-2 cursor-pointer transition ${
                                isCurrent
                                  ? 'border-slate-900 scale-110 ring-2 ring-blue-400'
                                  : 'border-slate-400 hover:scale-105'
                              }`}
                              style={{ backgroundColor: hex }}
                              aria-label={`Chọn màu ${hex} cho ${activeColorSlot}`}
                            />
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
