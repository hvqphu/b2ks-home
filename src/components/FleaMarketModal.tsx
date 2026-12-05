import React, { useEffect, useRef, useState } from 'react';
import { Lock, ShoppingBag, Tag, Undo2, X } from 'lucide-react';
import {
  B2KSBridge,
  CustomLabItem,
  FleaMarketListing,
  GarageVehicleConfig
} from '../types/b2ks';
import {
  GARAGE_MAX_SAVED_VEHICLES,
  drawVehicleSidePreview2D,
  getVehicleStats,
  isFlyingVehicle,
  isScooterVehicle,
  normalizeGarageVehicleConfig
} from '../game/garageSystem';

interface Props {
  bridge: B2KSBridge;
  onClose: () => void;
}

interface SellableOption {
  uid: string;
  itemKind: 'inventory' | 'lab' | 'vehicle';
  itemId: string;
  invIndex?: number;
  name: string;
  icon: string;
  desc: string;
  defaultPrice?: number;
  isVehicleDeployed?: boolean;
  labItemData?: CustomLabItem;
  vehicleData?: GarageVehicleConfig;
}

const VehicleMiniThumb2D: React.FC<{ vehicle: GarageVehicleConfig; width?: number; height?: number }> = ({
  vehicle,
  width = 80,
  height = 52
}) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const cvs = ref.current;
    if (!cvs) return;
    const ctx = cvs.getContext('2d');
    if (!ctx) return;
    drawVehicleSidePreview2D(ctx, cvs.width, cvs.height, vehicle, 0.25);
  }, [vehicle]);

  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      className="w-full h-full object-cover rounded-md block"
    />
  );
};

export const FleaMarketModal: React.FC<Props> = ({ bridge, onClose }) => {
  const [tab, setTab] = useState<'browse' | 'sell'>('browse');
  const [priceMap, setPriceMap] = useState<Record<string, number>>({});
  const [buyingId, setBuyingId] = useState<string | null>(null);
  const [, setTick] = useState(0);

  useEffect(() => {
    const unsub = bridge.subscribe?.(() => setTick((t) => t + 1));
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, [bridge]);

  const state = bridge.getState();
  const user = bridge.getCurrentUser();
  const isVisiting = Boolean(bridge.isVisitingWorld?.());
  const myHomeSlug = bridge.getActiveFamilySlug?.() || 'b2ks';
  const myFamilyName = bridge.getFamilyName?.() || 'B2KS';
  const visitingInfo = isVisiting ? bridge.getVisitingWorld?.() : null;
  const hostFamilyName = visitingInfo?.visitFamilyName || myFamilyName;
  const activeListings = bridge.getActiveFleaMarketListings?.() || state.fleaMarketListings || [];
  const deployedIds = new Set((bridge.getDeployedVehicles?.() || []).map((dv) => dv.vehicleId));
  const forceRefresh = () => setTick((t) => t + 1);

  const getSellableItems = (): SellableOption[] => {
    if (isVisiting) return [];
    const result: SellableOption[] = [];

    (user.garageVehicles || []).forEach((veh, vIdx) => {
      const stats = getVehicleStats(veh);
      const scooter = isScooterVehicle(veh);
      const flying = isFlyingVehicle(veh);
      const isDeployed =
        deployedIds.has(veh.id) ||
        Boolean(user.parkedVehicleSlots && user.parkedVehicleSlots[veh.id] !== undefined) ||
        Boolean(user.isDrivingVehicle && user.activeVehicleId === veh.id);
      result.push({
        uid: `veh:${vIdx}:${veh.id}`,
        itemKind: 'vehicle',
        itemId: veh.id,
        name: veh.name,
        icon: flying ? '🚀' : scooter ? '🛵' : '🚗',
        desc: `${flying ? 'Xe bay không trung' : scooter ? 'Xe Scooter 2 bánh' : 'Ô tô 4 bánh'} · ⚡+${stats.speedBonus} · 📏 ${stats.sizeTag} (Giá gốc ${stats.totalPrice}⭐)`,
        defaultPrice: Math.max(80, stats.totalPrice),
        isVehicleDeployed: isDeployed,
        vehicleData: { ...veh }
      });
    });

    user.inventory.forEach((id, invIndex) => {
      const cat = bridge.findCatalogItem(id);
      if (!cat) return;
      if (cat.icon && user.outfit === cat.icon) return;
      result.push({
        uid: `inv:${invIndex}:${id}`,
        itemKind: 'inventory',
        itemId: id,
        invIndex,
        name: cat.name,
        icon: cat.icon || '📦',
        desc: cat.desc || 'Vật phẩm trong túi đồ',
        defaultPrice: 25
      });
    });

    (user.customLabItems || []).forEach((lab, idx) => {
      result.push({
        uid: `lab:${idx}:${lab.id}`,
        itemKind: 'lab',
        itemId: lab.id,
        name: lab.name,
        icon: lab.icon || '🧪',
        desc: lab.desc,
        defaultPrice: 25,
        labItemData: lab
      });
    });

    return result;
  };

  const handleListForSale = (opt: SellableOption) => {
    if (isVisiting) {
      bridge.playError();
      bridge.showToast('🔒 Bạn chỉ có thể đăng bán vật phẩm tại Chợ Trời khu phố nhà mình!');
      return;
    }
    const maxAsk = opt.itemKind === 'vehicle' ? 9999 : 999;
    const askPrice = Math.max(1, Math.min(maxAsk, Number(priceMap[opt.uid] ?? opt.defaultPrice ?? 25)));

    if (opt.itemKind === 'vehicle') {
      if (
        opt.isVehicleDeployed ||
        deployedIds.has(opt.itemId) ||
        (user.parkedVehicleSlots && user.parkedVehicleSlots[opt.itemId] !== undefined)
      ) {
        bridge.playError();
        bridge.showToast('⚠️ Hãy bấm "Cất xe" trong Mini Garage đưa xe về kho trước khi đăng bán!');
        return;
      }
      const vIdx = (user.garageVehicles || []).findIndex((v) => v.id === opt.itemId);
      if (vIdx === -1) return;
      user.garageVehicles!.splice(vIdx, 1);
      if (user.activeVehicleId === opt.itemId) {
        user.activeVehicleId = user.garageVehicles![0]?.id ?? null;
      }
    } else if (opt.itemKind === 'inventory') {
      const idx =
        user.inventory[opt.invIndex ?? -1] === opt.itemId
          ? (opt.invIndex as number)
          : user.inventory.indexOf(opt.itemId);
      if (idx === -1) return;
      user.inventory.splice(idx, 1);
    } else {
      const lIdx = (user.customLabItems || []).findIndex((x) => x.id === opt.itemId);
      if (lIdx === -1) return;
      user.customLabItems!.splice(lIdx, 1);
    }

    const listing: FleaMarketListing = {
      id: `fm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      sellerId: user.id,
      sellerName: user.name,
      sellerHomeSlug: myHomeSlug,
      sellerFamilyName: myFamilyName,
      itemId: opt.itemId,
      itemName: opt.name,
      itemIcon: opt.icon,
      itemDesc: opt.desc,
      itemKind: opt.itemKind,
      labItemData: opt.labItemData || null,
      vehicleData: opt.vehicleData || null,
      price: askPrice,
      createdAt: Date.now()
    };

    const now = Date.now();
    user.memberUpdatedAt = Math.max(now, (user.memberUpdatedAt || 0) + 1);
    state.fleaMarketListings.unshift(listing);
    bridge.syncFleaMarketToFirebase(state.fleaMarketListings);
    bridge.saveGame(true);
    bridge.playSuccess();
    bridge.showToast(`📢 Đã niêm yết "${opt.name}" lên Chợ Trời với giá ${askPrice}⭐!`);
    setTab('browse');
    forceRefresh();
  };

  const handleBuyListing = async (listing: FleaMarketListing) => {
    if (buyingId) return;
    const isOwnHomeListing =
      listing.sellerId === user.id && (!listing.sellerHomeSlug || listing.sellerHomeSlug === myHomeSlug);
    if (isOwnHomeListing) return;
    if (user.points < listing.price) {
      bridge.playError();
      bridge.showToast(`❌ Bạn cần ${listing.price}⭐ để mua vật phẩm này!`);
      return;
    }

    if (bridge.buyFleaMarketListing) {
      setBuyingId(listing.id);
      try {
        const res = await bridge.buyFleaMarketListing(listing);
        bridge.showToast(res.msg);
      } finally {
        setBuyingId(null);
        forceRefresh();
      }
      return;
    }

    if (listing.itemKind === 'vehicle' && listing.vehicleData) {
      if ((user.garageVehicles || []).length >= GARAGE_MAX_SAVED_VEHICLES) {
        bridge.playError();
        bridge.showToast(`🚗 Bộ sưu tập xe đã đầy (${GARAGE_MAX_SAVED_VEHICLES} xe)! Hãy bán hoặc xóa bớt xe cũ.`);
        return;
      }
      const cleanVeh = normalizeGarageVehicleConfig({
        ...listing.vehicleData,
        id: `veh_fm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        createdAt: Date.now()
      });
      if (cleanVeh) {
        if (!Array.isArray(user.garageVehicles)) user.garageVehicles = [];
        user.garageVehicles.unshift(cleanVeh);
        if (!user.activeVehicleId) user.activeVehicleId = cleanVeh.id;
      }
    } else if (listing.itemKind === 'lab' && listing.labItemData) {
      if (!Array.isArray(user.customLabItems)) user.customLabItems = [];
      user.customLabItems.unshift(listing.labItemData);
    } else {
      user.inventory.push(listing.itemId);
    }

    const now = Date.now();
    user.points -= listing.price;
    user.memberUpdatedAt = Math.max(now, (user.memberUpdatedAt || 0) + 1);
    state.fleaMarketListings = state.fleaMarketListings.filter((x) => x.id !== listing.id);
    bridge.syncFleaMarketToFirebase(state.fleaMarketListings);
    bridge.saveGame(true);
    bridge.updateHUD();
    bridge.playCoin();
    forceRefresh();
  };

  const handleCancelListing = (listing: FleaMarketListing) => {
    const isOwnHomeListing =
      listing.sellerId === user.id && (!listing.sellerHomeSlug || listing.sellerHomeSlug === myHomeSlug);
    if (isVisiting || !isOwnHomeListing) return;

    if (listing.itemKind === 'vehicle' && listing.vehicleData) {
      if ((user.garageVehicles || []).length >= GARAGE_MAX_SAVED_VEHICLES) {
        bridge.playError();
        bridge.showToast(`🚗 Bộ sưu tập xe đã đầy (${GARAGE_MAX_SAVED_VEHICLES} xe), không thể thu hồi thêm!`);
        return;
      }
      const cleanVeh = normalizeGarageVehicleConfig(listing.vehicleData);
      if (cleanVeh) {
        if (!Array.isArray(user.garageVehicles)) user.garageVehicles = [];
        user.garageVehicles.unshift(cleanVeh);
        if (!user.activeVehicleId) user.activeVehicleId = cleanVeh.id;
      }
    } else if (listing.itemKind === 'lab' && listing.labItemData) {
      if (!Array.isArray(user.customLabItems)) user.customLabItems = [];
      user.customLabItems.unshift(listing.labItemData);
    } else {
      user.inventory.push(listing.itemId);
    }
    user.memberUpdatedAt = Math.max(Date.now(), (user.memberUpdatedAt || 0) + 1);
    state.fleaMarketListings = state.fleaMarketListings.filter((x) => x.id !== listing.id);
    bridge.syncFleaMarketToFirebase(state.fleaMarketListings);
    bridge.saveGame(true);
    bridge.playClick();
    bridge.showToast(
      listing.itemKind === 'vehicle'
        ? `↩️ Đã thu hồi xe "${listing.itemName}" về Bộ sưu tập Mini Garage!`
        : `↩️ Đã thu hồi "${listing.itemName}" về Túi đồ!`
    );
    forceRefresh();
  };

  const sellables = getSellableItems();

  return (
    <div className="fixed inset-0 z-[230] flex items-center justify-center bg-black/65 p-3">
      <div className="w-full max-w-3xl max-h-[88dvh] flex flex-col rounded-2xl border-[3px] border-[#2C3E50] bg-[#FFFDF7] text-[#2C3E50] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-[#EA580C] to-[#F59E0B] text-white border-b-[3px] border-[#2C3E50]">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🎪</span>
            <div>
              <h2 className="text-base sm:text-lg font-bold">
                🌐 Chợ Trời Toàn Hệ Thống
              </h2>
              <p className="text-xs text-amber-100">
                Đồng bộ vật phẩm, xe tự chế Mini Garage &amp; mua bán trên tất cả các khu phố
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-1 rounded-full bg-amber-200 text-slate-900 font-bold text-xs border-2 border-[#2C3E50] tabular-nums">
              {user.name}: {user.points}⭐
            </span>
            <button
              type="button"
              onClick={() => {
                bridge.playClick();
                onClose();
              }}
              className="p-1.5 rounded-lg bg-white text-[#2C3E50] hover:bg-amber-50"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="px-4 py-2 bg-emerald-50 border-b-2 border-emerald-200 text-xs font-bold text-emerald-900 flex items-center gap-2">
          <span>{isVisiting ? '🌀' : '🌐'}</span>
          <span>
            {isVisiting
              ? `Đang tham quan khu phố ${hostFamilyName} — Chợ Trời dùng chung toàn hệ thống; bạn vẫn xem và mua vật phẩm / xe trực tiếp bằng sao của mình!`
              : 'Chợ Trời đồng bộ toàn bộ khu phố — Vật phẩm & xe Mini Garage đăng bán đều hiển thị trên LED và giao dịch trực tiếp xuyên khu phố!'}
          </span>
        </div>

        <div className="flex gap-2 px-4 py-2.5 bg-amber-100/70 border-b-2 border-[#2C3E50]">
          <button
            type="button"
            onClick={() => {
              bridge.playClick();
              setTab('browse');
            }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border-2 border-[#2C3E50] flex items-center gap-1.5 ${
              tab === 'browse' ? 'bg-[#EA580C] text-white' : 'bg-white text-[#2C3E50]'
            }`}
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            Gian Hàng Đang Bán ({activeListings.length})
          </button>
          {!isVisiting ? (
            <button
              type="button"
              onClick={() => {
                bridge.playClick();
                setTab('sell');
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border-2 border-[#2C3E50] flex items-center gap-1.5 ${
                tab === 'sell' ? 'bg-[#0D9488] text-white' : 'bg-white text-[#2C3E50]'
              }`}
            >
              <Tag className="w-3.5 h-3.5" />
              Đăng Bán Đồ &amp; Xe ({sellables.length})
            </button>
          ) : (
            <div className="px-3 py-1.5 rounded-lg text-xs font-bold border-2 border-slate-300 bg-slate-100 text-slate-500 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5" />
              Chỉ chủ nhà được đăng bán tại đây
            </div>
          )}
        </div>

        <div className="flex-1 overflow-y-auto p-4">
          {tab === 'browse' || isVisiting ? (
            activeListings.length === 0 ? (
              <div className="text-center py-10 bg-amber-50 rounded-xl border-2 border-dashed border-amber-400">
                <div className="text-4xl mb-2">🎪</div>
                <p className="font-bold text-sm text-amber-900">
                  Chợ Trời toàn khu phố hiện chưa có sạp hàng nào!
                </p>
                <p className="text-xs text-slate-600 mt-1">
                  {isVisiting
                    ? 'Hãy về khu phố nhà mình để đăng bán hoặc chờ bạn bè ở các khu phố khác mở sạp nhé!'
                    : 'Hãy chuyển sang tab "Đăng Bán Đồ & Xe" để mở sạp hàng đầu tiên nhé!'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeListings.map((listing) => {
                  const isMine =
                    !isVisiting &&
                    listing.sellerId === user.id &&
                    (!listing.sellerHomeSlug || listing.sellerHomeSlug === myHomeSlug);
                  const isBusy = buyingId === listing.id;
                  const sellerFamBadge = listing.sellerFamilyName || (listing.sellerHomeSlug ? listing.sellerHomeSlug.toUpperCase() : '');
                  return (
                    <div
                      key={listing.id}
                      className="rounded-xl border-2 border-[#2C3E50] bg-white p-3 flex flex-col justify-between gap-2.5 shadow-sm"
                    >
                      <div className="flex items-start gap-2.5">
                        <div
                          className={`${
                            listing.vehicleData ? 'w-20 h-14' : 'w-14 h-14'
                          } rounded-lg bg-amber-50 border border-amber-300 flex items-center justify-center shrink-0 overflow-hidden`}
                        >
                          {listing.vehicleData ? (
                            <VehicleMiniThumb2D vehicle={listing.vehicleData} width={80} height={56} />
                          ) : listing.labItemData ? (
                            <svg
                              width="46"
                              height="46"
                              viewBox="0 0 64 64"
                              dangerouslySetInnerHTML={{ __html: listing.labItemData.svgMarkup }}
                            />
                          ) : (
                            <span className="text-3xl">{listing.itemIcon}</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1 text-[11px] font-semibold text-amber-700">
                            <span>
                              {listing.sellerName}{sellerFamBadge ? ` (${sellerFamBadge})` : ''}
                            </span>
                            {listing.itemKind === 'vehicle' && (
                              <span className="px-1.5 py-0.2 rounded bg-sky-100 text-sky-800 text-[10px] font-extrabold">
                                🚘 Xe tự chế
                              </span>
                            )}
                          </div>
                          <h3 className="font-bold text-sm text-[#2C3E50] truncate">
                            {listing.itemName}
                          </h3>
                          <p className="text-xs text-slate-600 line-clamp-2">{listing.itemDesc}</p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                        <span className="px-2.5 py-0.5 rounded-full bg-amber-200 border border-[#2C3E50] text-xs font-bold tabular-nums">
                          Giá: {listing.price}⭐
                        </span>
                        {isMine ? (
                          <button
                            type="button"
                            onClick={() => handleCancelListing(listing)}
                            className="btn btn-sm"
                            style={{ background: '#64748B' }}
                          >
                            <Undo2 className="w-3.5 h-3.5" />
                            <span>Thu hồi</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={Boolean(buyingId)}
                            onClick={() => handleBuyListing(listing)}
                            className="btn btn-sm btn-primary disabled:opacity-60"
                          >
                            {isBusy ? '⏳ Đang xử lý...' : '💰 Mua ngay'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : sellables.length === 0 ? (
            <div className="text-center py-10 text-sm text-slate-600">
              Bạn chưa có vật phẩm hoặc xe rảnh để đăng bán. (Đồ đang mặc, đang trưng bày trong phòng hoặc xe đang ngoài đường cần cất về trước).
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {sellables.map((opt) => (
                <div
                  key={opt.uid}
                  className="rounded-xl border-2 border-[#2C3E50] bg-white p-3 flex flex-col justify-between gap-2.5"
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`${
                        opt.vehicleData ? 'w-20 h-12' : 'w-12 h-12'
                      } rounded-lg bg-slate-100 border border-slate-300 flex items-center justify-center shrink-0 overflow-hidden`}
                    >
                      {opt.vehicleData ? (
                        <VehicleMiniThumb2D vehicle={opt.vehicleData} width={80} height={48} />
                      ) : opt.labItemData ? (
                        <svg
                          width="42"
                          height="42"
                          viewBox="0 0 64 64"
                          dangerouslySetInnerHTML={{ __html: opt.labItemData.svgMarkup }}
                        />
                      ) : (
                        <span className="text-2xl">{opt.icon}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h4 className="font-bold text-sm truncate">{opt.name}</h4>
                        {opt.itemKind === 'vehicle' && (
                          <span className="px-1.5 py-0.2 rounded bg-sky-100 text-sky-800 text-[10px] font-extrabold shrink-0">
                            Xe
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 line-clamp-2">{opt.desc}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-200">
                    {opt.isVehicleDeployed ? (
                      <div className="w-full rounded-lg bg-amber-50 border border-amber-300 px-2.5 py-1.5 text-[11px] font-bold text-amber-900 text-center">
                        🚧 Xe đang ở ngoài đường/bãi đỗ — hãy bấm "Cất xe" trong Mini Garage trước khi bán!
                      </div>
                    ) : (
                      <>
                        <label className="text-xs font-bold whitespace-nowrap">Giá (⭐):</label>
                        <input
                          type="number"
                          min={1}
                          max={opt.itemKind === 'vehicle' ? 9999 : 999}
                          value={priceMap[opt.uid] ?? opt.defaultPrice ?? 25}
                          onChange={(e) =>
                            setPriceMap((prev) => ({
                              ...prev,
                              [opt.uid]: Number(e.target.value)
                            }))
                          }
                          className="w-20 px-2 py-1 rounded border-2 border-[#2C3E50] text-xs font-bold"
                        />
                        <button
                          type="button"
                          onClick={() => handleListForSale(opt)}
                          className="btn btn-sm btn-accent flex-1"
                        >
                          📢 Niêm yết
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
