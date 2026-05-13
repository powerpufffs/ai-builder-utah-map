"use client";
// oxlint-disable max-lines eslint/max-lines
import { useQuery } from "@tanstack/react-query";
import { throttle, useQueryStates } from "nuqs";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AddBusinessDialog } from "./add-business-dialog";
import type { AddBusinessDialogMode } from "./add-business-dialog";
import { AdminView } from "./admin-view";
import { CommandPalette } from "./command-palette";
import {
  DeckMap,
  type CameraState,
  type CompanyFlyToRequest,
} from "./deck-map";
import { FeedView } from "./feed-view";
import { MapHeightControls } from "./map-height-controls";
import { ProfilesView } from "./profiles-view";
import { ResourcesView } from "./resources-view";
import { StartupMapHudView } from "./startup-map-hud-view";
import { StartupMapStandardView } from "./startup-map-standard-view";
import {
  buildMapDataUrl,
  EMPTY_COMPANIES,
  EMPTY_FACETS,
  EMPTY_TIMELINE_EVENTS,
  fetchMapData,
  loadPersistedMapCanvas,
  persistMapCanvas,
  removeInternalMapUrlState,
  toggleValue,
} from "./startup-map-app-utils";
import {
  hasSourcedHeightData,
  normalizeMapHeightScale,
  startupMapHeightScale,
  type StartupMapHeightMetric,
} from "../map-visualization";
import {
  getTimelineVisibleCompanies,
  TIMELINE_END_YEAR,
  TIMELINE_START_YEAR,
} from "../timeline-scope";
import { useCliffTuning } from "../use-cliff-tuning";
import {
  buildResourceSelection,
  buildResourceSelectionPatch,
  buildFocusedResourceProfilePatch,
  buildMapCompanyViewPatch,
  clearResourceSelectionPatch,
} from "../resource-url-state";
import {
  serializeStartupMapUrl,
  startupMapUrlParsers,
  type StartupMapUrlState,
} from "../url-state";
import type { StartupMapFilterKey } from "../filter-options";
import type {
  ResourceSelection,
  ResourceSelectionDimension,
} from "../resource-taxonomy";
import type { StartupMapCompany, StartupMapView } from "../types";

const DEFAULT_CAMERA: CameraState = {
  bearing: -7,
  lat: 40.45,
  lng: -111.86,
  pitch: 42,
  z: 8.25,
};

const DEFAULT_HEIGHT_METRIC: StartupMapHeightMetric = "headcount";
const DEFAULT_HEIGHT_SCALE = normalizeMapHeightScale(
  startupMapHeightScale.defaultValue,
);

function hrefWithMapSearch(
  pathname: "/" | "/feed" | "/resources",
  state: StartupMapUrlState,
  patch?: Partial<StartupMapUrlState>,
) {
  const query = serializeStartupMapUrl(patch ? { ...state, ...patch } : state);
  return query ? `${pathname}${query}` : pathname;
}

export function StartupMapApp() {
  const pathname = usePathname();
  const router = useRouter();
  const isFeedRoute = pathname === "/feed";
  const isResourcesRoute = pathname === "/resources";
  const [urlState, setUrlState] = useQueryStates(startupMapUrlParsers, {
    history: "replace",
    limitUrlUpdates: throttle(180),
    scroll: false,
    shallow: true,
  });
  const effectiveView: StartupMapView = isResourcesRoute
    ? "resources"
    : isFeedRoute
      ? "feed"
      : urlState.view;
  const {
    county,
    founded,
    funding,
    headcount,
    lifecycle,
    q,
    revenue,
    sector,
    signal,
    stage,
  } = urlState;
  const [companyFlyToRequest, setCompanyFlyToRequest] =
    useState<CompanyFlyToRequest | null>(null);
  const [isAddBusinessOpen, setIsAddBusinessOpen] = useState(false);
  const [addBusinessCompany, setAddBusinessCompany] =
    useState<StartupMapCompany | null>(null);
  const [addBusinessMode, setAddBusinessMode] =
    useState<AddBusinessDialogMode>("add");
  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [profileAttentionKey, setProfileAttentionKey] = useState(0);
  const [resetCameraRequest, setResetCameraRequest] = useState(0);
  const { cliffTuning, handleCliffTuningChange } = useCliffTuning();
  const [heightMetric, setHeightMetric] = useState<StartupMapHeightMetric>(
    DEFAULT_HEIGHT_METRIC,
  );
  const [heightScale, setHeightScale] = useState(DEFAULT_HEIGHT_SCALE);
  const [mapInitialCamera, setMapInitialCamera] =
    useState<CameraState>(DEFAULT_CAMERA);
  const cameraRef = useRef<CameraState | null>(null);
  const heightMetricRef = useRef(heightMetric);
  const heightScaleRef = useRef(heightScale);
  const [mapCanvasHydrated, setMapCanvasHydrated] = useState(false);

  useEffect(() => {
    heightMetricRef.current = heightMetric;
  }, [heightMetric]);

  useEffect(() => {
    heightScaleRef.current = heightScale;
  }, [heightScale]);

  useEffect(() => {
    const snap = loadPersistedMapCanvas();

    const hydrationTimer = window.setTimeout(() => {
      if (snap) {
        setHeightMetric(snap.heightMetric);
        setHeightScale(snap.heightScale);
        setMapInitialCamera(snap.camera);
      }
      setMapCanvasHydrated(true);
    }, 0);

    return () => window.clearTimeout(hydrationTimer);
  }, []);

  const persistCanvasSnapshot = useCallback((camera: CameraState) => {
    cameraRef.current = camera;
    persistMapCanvas({
      camera,
      heightMetric: heightMetricRef.current,
      heightScale: heightScaleRef.current,
    });
  }, []);

  useEffect(() => {
    if (!mapCanvasHydrated || !cameraRef.current) {
      return;
    }
    persistCanvasSnapshot(cameraRef.current);
  }, [heightMetric, heightScale, mapCanvasHydrated, persistCanvasSnapshot]);
  const isTimelineMapView = effectiveView === "timeline";
  const isMapCanvasView =
    effectiveView === "map" || effectiveView === "graph" || isTimelineMapView;
  const apiUrl = useMemo(
    () =>
      buildMapDataUrl({
        county,
        founded,
        funding,
        headcount,
        lifecycle,
        q,
        revenue,
        sector,
        signal,
        stage,
      }),
    [
      county,
      founded,
      funding,
      headcount,
      lifecycle,
      q,
      revenue,
      sector,
      signal,
      stage,
    ],
  );
  const unfilteredApiUrl = useMemo(
    () =>
      buildMapDataUrl({
        county: [],
        founded: [],
        funding: [],
        headcount: [],
        lifecycle: [],
        q: "",
        revenue: [],
        sector: [],
        signal: [],
        stage: [],
      }),
    [],
  );
  const mapQuery = useQuery({
    queryFn: () => fetchMapData(apiUrl),
    queryKey: ["startup-map", apiUrl],
    notifyOnChangeProps: ["data", "error", "isError", "isPending"],
    placeholderData: (previousData) => previousData,
  });
  const allMapQuery = useQuery({
    enabled: isMapCanvasView,
    queryFn: () => fetchMapData(unfilteredApiUrl),
    queryKey: ["startup-map", unfilteredApiUrl],
    notifyOnChangeProps: ["data", "error", "isError", "isPending"],
    placeholderData: (previousData) => previousData,
  });
  const companies = mapQuery.data?.companies ?? EMPTY_COMPANIES;
  const submissionFacetCatalogReady = Boolean(
    mapQuery.data?.facets.sectors.length,
  );
  const allCompanies = allMapQuery.data?.companies ?? companies;
  const mapTimelineEvents =
    (isMapCanvasView ? allMapQuery.data : mapQuery.data)?.timeline.events ??
    EMPTY_TIMELINE_EVENTS;
  const mapCompanies = useMemo(() => {
    const baseCompanies = isMapCanvasView ? allCompanies : companies;

    if (!isTimelineMapView) {
      return baseCompanies;
    }

    return getTimelineVisibleCompanies(
      baseCompanies,
      mapTimelineEvents,
      urlState.year,
    );
  }, [
    allCompanies,
    companies,
    isMapCanvasView,
    isTimelineMapView,
    mapTimelineEvents,
    urlState.year,
  ]);
  const hasFundingHeightData = useMemo(
    () => hasSourcedHeightData(mapCompanies, "funding"),
    [mapCompanies],
  );
  const hasRevenueHeightData = useMemo(
    () => hasSourcedHeightData(mapCompanies, "revenue"),
    [mapCompanies],
  );
  const isFilterFocusActive =
    Boolean(q.trim()) ||
    county.length > 0 ||
    founded.length > 0 ||
    funding.length > 0 ||
    headcount.length > 0 ||
    lifecycle.length > 0 ||
    revenue.length > 0 ||
    sector.length > 0 ||
    signal.length > 0 ||
    stage.length > 0;
  const focusedCompanySlugs = useMemo(
    () =>
      isFilterFocusActive
        ? new Set(companies.map((company) => company.slug))
        : null,
    [companies, isFilterFocusActive],
  );
  const selectedCompany =
    mapCompanies.find((company) => company.slug === urlState.company) ?? null;
  const filterState = useMemo(
    () => ({
      county,
      founded,
      funding,
      headcount,
      lifecycle,
      revenue,
      sector,
      signal,
      stage,
    }),
    [
      county,
      founded,
      funding,
      headcount,
      lifecycle,
      revenue,
      sector,
      signal,
      stage,
    ],
  );
  const resourceSelection = useMemo(
    () => buildResourceSelection(urlState),
    [urlState],
  );
  useEffect(() => {
    // Defer stripping camera/cliff params from the URL until after nuqs flushes
    // query updates. A synchronous replaceState here reads a stale location and
    // can re-apply the previous `company` value, undoing the new selection.
    const cleanupTimer = window.setTimeout(removeInternalMapUrlState, 120);

    return () => window.clearTimeout(cleanupTimer);
  }, [urlState]);
  useEffect(() => {
    if (!isPlaying) {
      return undefined;
    }
    const interval = window.setInterval(() => {
      void setUrlState((current) => ({
        year:
          current.year >= TIMELINE_END_YEAR
            ? TIMELINE_START_YEAR
            : current.year + 1,
      }));
    }, 700);
    return () => window.clearInterval(interval);
  }, [isPlaying, setUrlState]);
  const handleToggleArray = useCallback(
    (key: StartupMapFilterKey, value: string, activeValues: string[]) => {
      void setUrlState({
        [key]: toggleValue(activeValues, value),
        company: null,
      });
    },
    [setUrlState],
  );
  const handleCameraChange = useCallback(
    (camera: CameraState) => {
      persistCanvasSnapshot(camera);
    },
    [persistCanvasSnapshot],
  );
  const handleSelectCompany = useCallback(
    (companySlug: string) =>
      void setUrlState({ company: companySlug }, { history: "push" }),
    [setUrlState],
  );
  const handleCloseProfile = useCallback(
    () => void setUrlState({ company: null }, { history: "push" }),
    [setUrlState],
  );

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (!urlState.company) {
        return;
      }
      if (event.key !== "Escape") {
        return;
      }
      if (isCommandOpen || isAddBusinessOpen) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      handleCloseProfile();
    }

    document.addEventListener("keydown", onKeyDown, true);
    return () => document.removeEventListener("keydown", onKeyDown, true);
  }, [handleCloseProfile, isAddBusinessOpen, isCommandOpen, urlState.company]);

  const handleCommandSelectCompany = useCallback(
    (companySlug: string) => {
      setCompanyFlyToRequest((current) => ({
        sequence: (current?.sequence ?? 0) + 1,
        slug: companySlug,
      }));
      setProfileAttentionKey((current) => current + 1);
      void setUrlState(
        {
          company: companySlug,
          view: urlState.view === "admin" ? "map" : urlState.view,
        },
        { history: "push" },
      );
    },
    [setUrlState, urlState.view],
  );
  const handleSelectMapCompany = useCallback(
    (company: StartupMapCompany) => {
      if (company.slug === urlState.company) {
        handleCloseProfile();
        return;
      }

      handleSelectCompany(company.slug);
    },
    [handleCloseProfile, handleSelectCompany, urlState.company],
  );
  const handleYearChange = useCallback(
    (year: number) => void setUrlState({ year }),
    [setUrlState],
  );
  const handleViewChange = useCallback(
    (nextView: StartupMapView) => {
      if (nextView === "resources") {
        router.push(hrefWithMapSearch("/resources", urlState));
        return;
      }
      if (nextView === "feed") {
        router.push(hrefWithMapSearch("/feed", urlState));
        return;
      }
      if (isResourcesRoute || isFeedRoute) {
        if (nextView === "map") {
          router.push(hrefWithMapSearch("/", urlState, { view: "map" }));
          return;
        }
        router.push(hrefWithMapSearch("/", urlState, { view: nextView }));
        return;
      }
      void setUrlState({ view: nextView });
    },
    [isFeedRoute, isResourcesRoute, router, setUrlState, urlState],
  );
  const handleSearchChange = useCallback(
    (query: string) => void setUrlState({ company: null, q: query }),
    [setUrlState],
  );
  const handleClearFilters = useCallback(
    () =>
      void setUrlState({
        company: null,
        county: [],
        founded: [],
        funding: [],
        headcount: [],
        lifecycle: [],
        q: "",
        revenue: [],
        sector: [],
        signal: [],
        stage: [],
      }),
    [setUrlState],
  );
  const handleToggleResourceSelection = useCallback(
    (
      dimension: ResourceSelectionDimension,
      value: string,
      activeValues: string[],
    ) =>
      void setUrlState(
        buildResourceSelectionPatch(dimension, value, activeValues),
      ),
    [setUrlState],
  );
  const handleApplyResourceJourney = useCallback(
    (selection: ResourceSelection) => {
      const patch = {
        company: null,
        resourceContext: selection.context,
        resourceIntent: selection.intent,
        resourceLocation: selection.location,
        resourceSector: selection.sector,
        resourceStage: selection.stage,
      };
      if (isResourcesRoute) {
        void setUrlState(patch, { history: "push" });
        return;
      }
      router.push(hrefWithMapSearch("/resources", urlState, patch));
    },
    [isResourcesRoute, router, setUrlState, urlState],
  );
  const handleCommandToggleFacet = useCallback(
    (key: StartupMapFilterKey, value: string) =>
      void setUrlState((current) => ({
        [key]: toggleValue(current[key], value),
        company: null,
      })),
    [setUrlState],
  );
  const handleResetCamera = useCallback(
    () => setResetCameraRequest((current) => current + 1),
    [],
  );
  const handlePlayToggle = () => setIsPlaying((value) => !value);
  const navigateToFocusedResourceProfile = useCallback(
    (companySlug: string) => {
      if (isResourcesRoute) {
        void setUrlState(buildFocusedResourceProfilePatch(companySlug), {
          history: "push",
        });
        return;
      }
      router.push(
        hrefWithMapSearch(
          "/resources",
          urlState,
          buildFocusedResourceProfilePatch(companySlug),
        ),
      );
    },
    [isResourcesRoute, router, setUrlState, urlState],
  );
  const handleOpenAdmin = useCallback(() => {
    if (isResourcesRoute) {
      router.push(hrefWithMapSearch("/", urlState, { view: "admin" }));
      return;
    }
    void setUrlState({ view: "admin" });
  }, [isResourcesRoute, router, setUrlState, urlState]);
  const handleOpenAddBusiness = (
    company?: StartupMapCompany,
    mode: AddBusinessDialogMode = company ? "claim" : "add",
  ) => {
    setAddBusinessCompany(company ?? null);
    setAddBusinessMode(mode);
    setIsAddBusinessOpen(true);
  };
  const handleCloseAddBusiness = () => {
    setIsAddBusinessOpen(false);
    setAddBusinessCompany(null);
    setAddBusinessMode("add");
  };
  const handleShare = useCallback(() => {
    void navigator.clipboard.writeText(window.location.href);
  }, []);
  function renderWorkspace() {
    if (effectiveView === "admin") {
      return (
        <AdminView
          addBusinessDisabled={!submissionFacetCatalogReady}
          onOpenAddBusiness={handleOpenAddBusiness}
        />
      );
    }
    if (mapQuery.isError) {
      return (
        <div className="grid h-full place-items-center bg-[#050b12] p-8">
          <div className="max-w-md border border-[#375a78]/50 bg-[#07131f] p-6 text-sm text-[#d8e8f7]">
            Map data is unavailable.
          </div>
        </div>
      );
    }
    if (!mapQuery.data) {
      return <div className="h-full bg-[#050b12]" />;
    }
    if (effectiveView === "feed") {
      return (
        <FeedView
          data={mapQuery.data}
          filterState={filterState}
          profileAttentionKey={profileAttentionKey}
          selectedCompany={selectedCompany}
          submissionFormReady={submissionFacetCatalogReady}
          timelineEvents={mapQuery.data.timeline.events}
          onClearFilters={handleClearFilters}
          onCloseProfile={handleCloseProfile}
          onOpenAddBusiness={handleOpenAddBusiness}
          onOpenFocusedProfile={navigateToFocusedResourceProfile}
          onSelectCompany={handleSelectCompany}
          onToggleArray={handleToggleArray}
          onViewTimeline={() => handleViewChange("timeline")}
        />
      );
    }
    if (effectiveView === "profiles") {
      return (
        <ProfilesView
          data={mapQuery.data}
          selectedCompanySlug={urlState.company}
          onSelectCompany={handleSelectCompany}
        />
      );
    }
    if (effectiveView === "resources") {
      return (
        <ResourcesView
          data={mapQuery.data}
          selectedCompanySlug={urlState.company}
          selection={resourceSelection}
          onApplyJourney={handleApplyResourceJourney}
          onBackToRecommendations={() => void setUrlState({ company: null })}
          onClearSelection={() => void setUrlState(clearResourceSelectionPatch)}
          onOpenAddBusiness={handleOpenAddBusiness}
          onSelectCompany={handleSelectCompany}
          onShare={handleShare}
          onToggleSelection={handleToggleResourceSelection}
          onViewCompanyOnMap={(companySlug) => {
            router.push(
              hrefWithMapSearch(
                "/",
                urlState,
                buildMapCompanyViewPatch(companySlug),
              ),
            );
          }}
        />
      );
    }
    if (!mapCanvasHydrated) {
      return <div className="h-full bg-[#050b12]" />;
    }
    return (
      <DeckMap
        cliffTuning={cliffTuning}
        companies={mapCompanies}
        flyToRequest={companyFlyToRequest}
        focusedCompanySlugs={focusedCompanySlugs}
        heightMetric={heightMetric}
        heightScale={heightScale}
        initialCamera={mapInitialCamera}
        resetCameraRequest={resetCameraRequest}
        resetCameraTarget={DEFAULT_CAMERA}
        selectedSlug={urlState.company}
        onCameraChange={handleCameraChange}
        onSelectCompany={handleSelectMapCompany}
      />
    );
  }
  function renderDialogs() {
    return (
      <>
        {isAddBusinessOpen ? (
          <AddBusinessDialog
            facets={mapQuery.data?.facets ?? EMPTY_FACETS}
            initialCompany={addBusinessCompany}
            mode={addBusinessMode}
            open
            onClose={handleCloseAddBusiness}
          />
        ) : null}
        <CommandPalette
          activeCompanySlug={urlState.company}
          activeFilters={filterState}
          addBusinessDisabled={!submissionFacetCatalogReady}
          companies={companies}
          facets={mapQuery.data?.facets ?? EMPTY_FACETS}
          open={isCommandOpen}
          query={urlState.q}
          view={effectiveView}
          year={urlState.year}
          onAddBusiness={handleOpenAddBusiness}
          onClearFilters={handleClearFilters}
          onCopyShare={handleShare}
          onOpenChange={setIsCommandOpen}
          onResetCamera={handleResetCamera}
          onSearchSubmit={handleSearchChange}
          onSelectCompany={handleCommandSelectCompany}
          onToggleFacet={handleCommandToggleFacet}
          onViewChange={handleViewChange}
          onYearChange={handleYearChange}
        />
      </>
    );
  }
  const showFilterChrome = !["admin", "feed", "resources"].includes(
    effectiveView,
  );
  const showProfileChrome = !["admin", "feed", "resources"].includes(
    effectiveView,
  );
  const showTimelineRail =
    showFilterChrome && !["feed", "profiles"].includes(effectiveView);
  const mapHeightChrome = useMemo(
    () =>
      urlState.internal ? (
        <MapHeightControls
          cliffTuning={cliffTuning}
          hasFundingData={hasFundingHeightData}
          hasRevenueData={hasRevenueHeightData}
          metric={heightMetric}
          scale={heightScale}
          onCliffTuningChange={handleCliffTuningChange}
          onMetricChange={setHeightMetric}
          onScaleChange={(value: number) =>
            setHeightScale(normalizeMapHeightScale(value))
          }
        />
      ) : null,
    [
      cliffTuning,
      handleCliffTuningChange,
      hasFundingHeightData,
      hasRevenueHeightData,
      heightMetric,
      heightScale,
      urlState.internal,
    ],
  );
  if (isMapCanvasView) {
    return (
      <div className="startup-state-shell contents">
        <StartupMapHudView
          addBusinessDisabled={!submissionFacetCatalogReady}
          data={mapQuery.data}
          mapHeightChrome={mapHeightChrome}
          filterState={filterState}
          filteredCompanies={companies}
          isFilterFocusActive={isFilterFocusActive}
          isPending={mapQuery.isPending || allMapQuery.isPending}
          isPlaying={isPlaying}
          profileAttentionKey={profileAttentionKey}
          q={urlState.q}
          selectedCompany={selectedCompany}
          timelineEvents={
            mapQuery.data?.timeline.events ?? EMPTY_TIMELINE_EVENTS
          }
          view={effectiveView}
          year={urlState.year}
          onClearFilters={handleClearFilters}
          onCloseProfile={handleCloseProfile}
          onOpenAddBusiness={handleOpenAddBusiness}
          onOpenAdmin={handleOpenAdmin}
          onOpenCommand={() => setIsCommandOpen(true)}
          onOpenFocusedProfile={navigateToFocusedResourceProfile}
          onPlayToggle={handlePlayToggle}
          onSelectFilterResult={handleCommandSelectCompany}
          onToggleArray={handleToggleArray}
          onViewChange={handleViewChange}
          onYearChange={handleYearChange}
        >
          {renderWorkspace()}
        </StartupMapHudView>
        {renderDialogs()}
      </div>
    );
  }
  return (
    <div className="startup-state-shell contents">
      <StartupMapStandardView
        addBusinessDisabled={!submissionFacetCatalogReady}
        data={mapQuery.data}
        filterState={filterState}
        isPending={mapQuery.isPending}
        isPlaying={isPlaying}
        profileAttentionKey={profileAttentionKey}
        q={urlState.q}
        selectedCompany={selectedCompany}
        showFilterChrome={showFilterChrome}
        showProfileChrome={showProfileChrome}
        showTimelineRail={showTimelineRail}
        timelineEvents={mapQuery.data?.timeline.events ?? EMPTY_TIMELINE_EVENTS}
        view={effectiveView}
        year={urlState.year}
        onClearFilters={handleClearFilters}
        onCloseProfile={handleCloseProfile}
        onOpenAddBusiness={handleOpenAddBusiness}
        onOpenAdmin={handleOpenAdmin}
        onOpenCommand={() => setIsCommandOpen(true)}
        onOpenFocusedProfile={navigateToFocusedResourceProfile}
        onPlayToggle={handlePlayToggle}
        onToggleArray={handleToggleArray}
        onViewChange={handleViewChange}
        onYearChange={handleYearChange}
      >
        {renderWorkspace()}
      </StartupMapStandardView>
      {renderDialogs()}
    </div>
  );
}
