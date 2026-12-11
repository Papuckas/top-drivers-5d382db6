import React, { useMemo, useState } from "react";
import { Car, Library, PackageOpen } from "lucide-react";
import { CarCard } from "../components/CarCard";
import { CarFilterBar } from "../components/CarFilterBar";
import {
  CarFilterState,
  DEFAULT_CAR_FILTERS,
  matchesCarFilters,
  sortCarSpecs,
} from "../engine/carFilters";
import { CarDetailModal } from "../components/CarDetailModal";
import { PackOpeningModal } from "../components/PackOpeningModal";
import {
  CAR_BY_ID,
  CAR_CATALOG,
  getCarSellValue,
} from "../data/cars";
import { PACK_BY_ID } from "../data/campaign";
import { useGame } from "../state/gameStore";
import { CarSpec, PlayerCar } from "../types/game";
import { Button } from "@/components/ui/button";

const CATALOG_PAGE_SIZE = 60;

export const GaragePage: React.FC = () => {
  const { profile, openUnopenedPack, acceptParkingCar, sellParkingCar } = useGame();
  const [confirmParkingSale, setConfirmParkingSale] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<"garage" | "catalog" | "parking">("garage");
  const [filters, setFilters] = useState<CarFilterState>(DEFAULT_CAR_FILTERS);
  const [catalogLimit, setCatalogLimit] = useState(CATALOG_PAGE_SIZE);
  const [selectedCar, setSelectedCar] = useState<PlayerCar | null>(null);
  const [selectedCatalogCar, setSelectedCatalogCar] = useState<CarSpec | null>(null);
  const [openedPack, setOpenedPack] = useState<{ name: string; cards: CarSpec[] } | null>(null);

  const handleOpenUnopenedPack = (packIndex: number) => {
    const res = openUnopenedPack(packIndex);
    if (!res) return;
    const packMeta = PACK_BY_ID[res.packId];
    setOpenedPack({
      name: packMeta?.name ?? "Balíček kariet",
      cards: res.cars,
    });
  };

  const ownedCountByCarId = useMemo(() => {
    const map = new Map<string, number>();
    profile.garage.forEach((g) => {
      map.set(g.carId, (map.get(g.carId) ?? 0) + 1);
    });
    return map;
  }, [profile.garage]);

  const countries = useMemo(() => {
    const sourceSpecs =
      viewMode === "garage"
        ? profile.garage.map((g) => CAR_BY_ID[g.carId]).filter((c): c is CarSpec => Boolean(c))
        : CAR_CATALOG;
    return Array.from(new Set(sourceSpecs.map((c) => c.country).filter(Boolean))).sort();
  }, [viewMode, profile.garage, profile.customCars, profile.carOverrides]);

  const filteredGarageCars = useMemo(() => {
    return (viewMode === "parking" ? profile.parking : profile.garage)
      .filter((item) => {
        const spec = CAR_BY_ID[item.carId];
        return spec ? matchesCarFilters(spec, filters) : false;
      })
      .sort((a, b) => {
        const sa = CAR_BY_ID[a.carId];
        const sb = CAR_BY_ID[b.carId];
        if (!sa || !sb) return 0;
        return sortCarSpecs(sa, sb, filters.sortBy);
      });
  }, [profile.garage, profile.parking, viewMode, profile.carOverrides, filters]);

  const filteredCatalogCars = useMemo(() => {
    if (viewMode !== "catalog") return [];
    return CAR_CATALOG.filter((spec) => matchesCarFilters(spec, filters)).sort((a, b) =>
      sortCarSpecs(a, b, filters.sortBy)
    );
  }, [viewMode, profile.customCars, profile.carOverrides, filters]);

  const resetFilters = () => {
    setFilters(DEFAULT_CAR_FILTERS);
    setCatalogLimit(CATALOG_PAGE_SIZE);
  };

  const visibleCatalogCars = filteredCatalogCars.slice(0, catalogLimit);
  const activeCount =
    viewMode !== "catalog" ? filteredGarageCars.length : filteredCatalogCars.length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-white/10">
        <div>
          <div className="font-mono text-[11px] uppercase tracking-[0.2em] text-amber-400 font-semibold">
            {viewMode === "garage"
              ? "Paddock garáž · Lineárny tuning a správa áut"
              : viewMode === "parking"
                ? "Čakáreň vozidiel z balíčkov a odmien"
                : `Kompletný herný katalóg · Vlastníš ${ownedCountByCarId.size} z ${CAR_CATALOG.length} modelov`}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold uppercase text-white mt-0.5">
            {viewMode === "garage"
              ? `Moja garáž (${profile.garage.length})`
              : viewMode === "parking"
                ? `Parkovisko (${profile.parking.length})`
                : `Katalóg vozidiel (${CAR_CATALOG.length})`}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-1 p-1 rounded-sm bg-[#0E131B] border border-white/10">
            <button
              type="button"
              onClick={() => setViewMode("garage")}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === "garage"
                  ? "bg-amber-500 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Car className="w-3.5 h-3.5" />
              Moja garáž ({profile.garage.length})
            </button>
            <Button
              variant={viewMode === "parking" ? "default" : "ghost"}
              size="sm"
              onClick={() => setViewMode("parking")}
            >
              <Car />
              Parkovisko ({profile.parking.length})
            </Button>
            <button
              type="button"
              onClick={() => {
                setViewMode("catalog");
                setCatalogLimit(CATALOG_PAGE_SIZE);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-sm text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === "catalog"
                  ? "bg-amber-500 text-slate-950"
                  : "text-slate-300 hover:text-white"
              }`}
            >
              <Library className="w-3.5 h-3.5" />
              Všetky autá ({CAR_CATALOG.length})
            </button>
          </div>

          <div className="font-mono text-xs text-slate-300 border border-white/10 bg-[#0E131B] px-3 py-2 rounded-sm tabular-nums">
            Cash na tuning:{" "}
            <strong className="text-amber-400">${profile.cash.toLocaleString("sk-SK")}</strong>
          </div>
        </div>
      </div>

      {/* Unopened Packs Banner */}
      {profile.unopenedPacks.length > 0 && (
        <div className="rounded-lg border border-amber-500/40 bg-[#15140E] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider font-bold text-amber-300">
              <PackageOpen className="w-4 h-4" />
              <span>Neotvorené balíčky ({profile.unopenedPacks.length})</span>
            </div>
            <span className="text-xs text-slate-300">
              Každý balíček obsahuje 5 kariet s rastúcim RQ.
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {profile.unopenedPacks.map((packId, idx) => {
              const pack = PACK_BY_ID[packId];
              return (
                <button
                  key={`${packId}-${idx}`}
                  type="button"
                  onClick={() => handleOpenUnopenedPack(idx)}
                  className="inline-flex items-center gap-2 px-3.5 py-2 rounded-sm bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
                >
                  <PackageOpen className="w-3.5 h-3.5" />
                  Otvoriť {pack?.name ?? packId}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Filter & Sort Toolbar */}
      <CarFilterBar
        filters={filters}
        countries={countries}
        onChange={(next) => {
          setFilters(next);
          setCatalogLimit(CATALOG_PAGE_SIZE);
        }}
        onReset={resetFilters}
      />

      {/* Cards Grid */}
      {activeCount === 0 ? (
        <div className="rounded-lg border border-white/10 bg-[#0E131B] p-10 text-center space-y-2">
          <div className="font-display text-2xl font-bold uppercase text-white">
            Žiadne vozidlá nezodpovedajú filtrom
          </div>
          <p className="text-sm text-slate-400">
            Skús upraviť kritériá filtrovania alebo otvor nový balíček v Obchode.
          </p>
        </div>
      ) : viewMode !== "catalog" ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
          {filteredGarageCars.map((item) => {
            const spec = CAR_BY_ID[item.carId];
            if (!spec) return null;
            return (
              <div key={item.instanceId} className="space-y-2">
                <CarCard
                  car={spec}
                  tuning={item}
                  settings={profile.settings}
                  actionLabel={viewMode === "parking" ? "Detail auta" : "Detail & Tuning"}
                  onClick={() =>
                    viewMode === "parking" ? setSelectedCatalogCar(spec) : setSelectedCar(item)
                  }
                />
                {viewMode === "parking" && (
                  <div className="flex flex-wrap gap-2">
                    <Button size="sm" onClick={() => acceptParkingCar(item.instanceId)}>
                      <Car />
                      Do garáže
                    </Button>
                    <Button
                      size="sm"
                      variant={confirmParkingSale === item.instanceId ? "destructive" : "secondary"}
                      onClick={() => {
                        if (confirmParkingSale !== item.instanceId) {
                          setConfirmParkingSale(item.instanceId);
                          return;
                        }
                        sellParkingCar(item.instanceId);
                        setConfirmParkingSale(null);
                      }}
                    >
                      {confirmParkingSale === item.instanceId
                        ? "Potvrdiť predaj"
                        : `Predať +$${getCarSellValue(spec, item).toLocaleString("sk-SK")}`}
                    </Button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between font-mono text-xs text-slate-400 tabular-nums">
            <span>
              Nájdených <strong className="text-white">{filteredCatalogCars.length}</strong>{" "}
              vozidiel v katalógu (zobrazených {visibleCatalogCars.length})
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
            {visibleCatalogCars.map((spec) => {
              const ownedQty = ownedCountByCarId.get(spec.id) ?? 0;
              return (
                <CarCard
                  key={spec.id}
                  car={spec}
                  settings={profile.settings}
                  selected={ownedQty > 0}
                  actionLabel={ownedQty > 0 ? `Vlastníš (${ownedQty}×)` : "Katalóg · Detail"}
                  onClick={() => setSelectedCatalogCar(spec)}
                />
              );
            })}
          </div>
          {visibleCatalogCars.length < filteredCatalogCars.length && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setCatalogLimit((prev) => prev + CATALOG_PAGE_SIZE)}
                className="px-5 py-2.5 rounded-sm bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Zobraziť ďalších{" "}
                {Math.min(
                  CATALOG_PAGE_SIZE,
                  filteredCatalogCars.length - visibleCatalogCars.length,
                )}{" "}
                áut
              </button>
              <button
                type="button"
                onClick={() => setCatalogLimit(filteredCatalogCars.length)}
                className="px-4 py-2.5 rounded-sm border border-white/15 bg-white/5 hover:bg-white/10 text-slate-200 text-xs font-semibold uppercase tracking-wider transition-colors cursor-pointer"
              >
                Zobraziť všetky ({filteredCatalogCars.length})
              </button>
            </div>
          )}
        </div>
      )}

      {selectedCar && (
        <CarDetailModal playerCar={selectedCar} onClose={() => setSelectedCar(null)} />
      )}
      {selectedCatalogCar && (
        <CarDetailModal
          catalogCar={selectedCatalogCar}
          onClose={() => setSelectedCatalogCar(null)}
        />
      )}
      {openedPack && (
        <PackOpeningModal
          packName={openedPack.name}
          cards={openedPack.cards}
          settings={profile.settings}
          onClose={() => setOpenedPack(null)}
        />
      )}
    </div>
  );
};