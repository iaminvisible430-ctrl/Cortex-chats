import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  Map as GoogleMap,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Car,
  Compass,
  ExternalLink,
  Footprints,
  Maximize2,
  MapPin,
  Minimize2,
  Navigation,
  Star,
  TrainFront,
} from 'lucide-react';
import { useTheme } from '../../../contexts/ThemeContext';
import { sanitizeExternalHref, sanitizeImageUrl } from '../../security/securityBoundary';
import {
  CachedImageItem,
  fetchEntityImages,
  getCachedImagesSync,
} from '../../images/imageCache';

export interface RouteStopInput {
  name?: string;
  title?: string;
  lat?: number;
  lng?: number;
  latitude?: number;
  longitude?: number;
  query?: string;
  src?: string;
  image?: string;
  legLabel?: string;
  eta?: string;
  driveTime?: string;
  category?: string;
  type?: string;
  transportMode?: 'drive' | 'car' | 'walk' | 'transit' | string;
  rating?: number;
  openStatus?: string;
  mapsUrl?: string;
  url?: string;
  address?: string;
}

export interface RouteAppLink {
  label: string;
  kind?: string;
  url?: string;
  href?: string;
  prompt?: string;
  icon?: 'maps' | 'directions' | 'transit' | 'compass';
}

export interface RouteMapProps {
  title?: string;
  subtitle?: string;
  summary?: string;
  stops?: RouteStopInput[];
  city?: string;
  region?: string;
  travelMode?: 'DRIVING' | 'WALKING' | 'TRANSIT' | 'BICYCLING' | string;
  apps?: RouteAppLink[];
  onSendPrompt?: (prompt: string) => void;
  headingFontFamily?: string;
}

interface NormalizedStop {
  id: string;
  index: number;
  name: string;
  query: string;
  src?: string;
  lat?: number;
  lng?: number;
  legLabel?: string;
  category?: string;
  transportMode: string;
  rating?: number;
  openStatus?: string;
  mapsUrl?: string;
  address?: string;
}

interface EnrichedPlaceData {
  lat: number;
  lng: number;
  rating?: number;
  category?: string;
  openStatus?: string;
  mapsUrl?: string;
}

// Module-level deduplication caches (no JS `Map` constructor anywhere in this file)
const placeSearchCache: Record<string, EnrichedPlaceData> = {};
const failedPlaceQueries: Record<string, boolean> = {};
const failedRouteKeys: Record<string, boolean> = {};

function isQuotaErrorLike(err: unknown): boolean {
  const msg = String((err as { message?: string })?.message ?? err ?? '');
  return /OverQuota|QuotaExceeded|RESOURCE_EXHAUSTED|OVER_QUERY_LIMIT|429/i.test(msg);
}

function isFatalApiErrorLike(err: unknown): boolean {
  const msg = String((err as { message?: string })?.message ?? err ?? '');
  return /429|403|400|PERMISSION_DENIED|INVALID_ARGUMENT|REQUEST_DENIED|RESOURCE_EXHAUSTED/i.test(msg);
}

function notifyQuotaExceeded() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

function normalizeStop(raw: RouteStopInput, idx: number, city?: string): NormalizedStop {
  const name = String(raw.name || raw.title || `Stop ${idx + 1}`).trim();
  const rawLat = typeof raw.lat === 'number' ? raw.lat : typeof raw.latitude === 'number' ? raw.latitude : undefined;
  const rawLng = typeof raw.lng === 'number' ? raw.lng : typeof raw.longitude === 'number' ? raw.longitude : undefined;
  const hasValidCoord =
    rawLat !== undefined &&
    rawLng !== undefined &&
    Number.isFinite(rawLat) &&
    Number.isFinite(rawLng) &&
    Math.abs(rawLat) <= 90 &&
    Math.abs(rawLng) <= 180;

  return {
    id: `${idx}-${name}`,
    index: idx,
    name,
    query: String(raw.query || (city ? `${name} ${city}` : name)).trim(),
    src: sanitizeImageUrl(raw.src || raw.image) || undefined,
    lat: hasValidCoord ? rawLat : undefined,
    lng: hasValidCoord ? rawLng : undefined,
    legLabel: raw.legLabel || raw.eta || raw.driveTime || (idx === 0 ? 'Start here' : undefined),
    category: raw.category || raw.type,
    transportMode: String(raw.transportMode || 'drive').toLowerCase(),
    rating: typeof raw.rating === 'number' && Number.isFinite(raw.rating) ? raw.rating : undefined,
    openStatus: raw.openStatus,
    mapsUrl: sanitizeExternalHref(raw.mapsUrl || raw.url) || undefined,
    address: raw.address,
  };
}

function resolveModeIcon(mode: string) {
  if (/walk|foot/.test(mode)) return Footprints;
  if (/transit|train|metro|bus|rail/.test(mode)) return TrainFront;
  return Car;
}

function resolveGoogleTravelMode(mode?: string): google.maps.TravelModeString {
  const m = String(mode || 'DRIVING').toUpperCase();
  if (m === 'WALK' || m === 'WALKING') return 'WALKING';
  if (m === 'TRANSIT') return 'TRANSIT';
  if (m === 'BICYCLE' || m === 'BICYCLING') return 'BICYCLING';
  return 'DRIVING';
}

function buildOfficialMapsRouteUrl(stops: NormalizedStop[]): string {
  if (stops.length === 0) return 'https://www.google.com/maps';
  const toParam = (s: NormalizedStop) =>
    s.lat !== undefined && s.lng !== undefined ? `${s.lat},${s.lng}` : s.query || s.name;
  if (stops.length === 1) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(toParam(stops[0]))}`;
  }
  const origin = encodeURIComponent(toParam(stops[0]));
  const destination = encodeURIComponent(toParam(stops[stops.length - 1]));
  const waypoints = stops
    .slice(1, -1)
    .map((s) => encodeURIComponent(toParam(s)))
    .join('|');
  return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}${
    waypoints ? `&waypoints=${waypoints}` : ''
  }`;
}

/* ---------------- STOP THUMBNAIL ---------------- */

const StopThumb: React.FC<{ query: string; directSrc?: string; alt: string }> = ({
  query,
  directSrc,
  alt,
}) => {
  const cleanQuery = query.replace(/\s+/g, ' ').trim();
  const [list, setList] = useState<CachedImageItem[]>(() =>
    !directSrc && cleanQuery ? getCachedImagesSync(cleanQuery) || [] : []
  );
  const [imgErr, setImgErr] = useState(false);

  useEffect(() => {
    setImgErr(false);
    if (directSrc || !cleanQuery) return;
    const cached = getCachedImagesSync(cleanQuery);
    if (cached && cached.length > 0) {
      setList(cached);
      return;
    }
    const controller = new AbortController();
    fetchEntityImages(cleanQuery, 2, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) setList(res);
      })
      .catch(() => {});
    return () => controller.abort();
  }, [directSrc, cleanQuery]);

  const src = directSrc || list[0]?.src;

  if (!src || imgErr) {
    return (
      <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-white/[0.08] text-white/60">
        <MapPin className="h-5 w-5" strokeWidth={1.7} />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      onError={() => setImgErr(true)}
      className="h-14 w-14 shrink-0 rounded-xl object-cover bg-white/10"
    />
  );
};

/* ---------------- GOOGLE MAPS INNER ROUTE & PLACES CONTROLLERS ---------------- */

const GoogleMapsRouteController: React.FC<{
  stops: NormalizedStop[];
  activeIdx: number;
  travelMode: google.maps.TravelModeString;
  onEnrichStop: (idx: number, data: EnrichedPlaceData) => void;
  onRouteLegEtas: (etas: Record<number, string>, totalText?: string) => void;
}> = ({ stops, activeIdx, travelMode, onEnrichStop, onRouteLegEtas }) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const placesLib = useMapsLibrary('places');

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastRouteKeyRef = useRef<string | null>(null);
  const lastEnrichedKeyRef = useRef<string | null>(null);
  const inFlightRouteRef = useRef<{
    key: string;
    promise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;
  } | null>(null);

  const onEnrichRef = useRef(onEnrichStop);
  const onEtasRef = useRef(onRouteLegEtas);
  useEffect(() => {
    onEnrichRef.current = onEnrichStop;
    onEtasRef.current = onRouteLegEtas;
  });

  // 1. Enrich stops with verified Places API details + coordinates (once per primitive stopsKey)
  const enrichKey = stops.map((s) => `${s.index}:${s.query}`).join('||');
  useEffect(() => {
    if (!placesLib || stops.length === 0) return;
    if (lastEnrichedKeyRef.current === enrichKey) return;
    lastEnrichedKeyRef.current = enrichKey;

    let cancelled = false;
    const PlaceCtor = (placesLib as unknown as {
      Place?: {
        searchByText: (req: {
          textQuery: string;
          fields: string[];
          maxResultCount?: number;
        }) => Promise<{ places?: Array<Record<string, unknown>> }>;
      };
    }).Place;

    if (!PlaceCtor?.searchByText) return;

    stops.forEach((stop) => {
      const qKey = stop.query.toLowerCase();
      if (placeSearchCache[qKey]) {
        onEnrichRef.current(stop.index, placeSearchCache[qKey]);
        return;
      }
      if (failedPlaceQueries[qKey]) return;

      PlaceCtor.searchByText({
        textQuery: stop.query,
        fields: [
          'displayName',
          'location',
          'rating',
          'regularOpeningHours',
          'googleMapsURI',
          'primaryTypeDisplayName',
        ],
        maxResultCount: 1,
      })
        .then(({ places }) => {
          if (cancelled || !places || places.length === 0) return;
          const place = places[0];
          const loc = place.location as
            | { lat: () => number; lng: () => number }
            | undefined;
          const lat = typeof loc?.lat === 'function' ? loc.lat() : stop.lat;
          const lng = typeof loc?.lng === 'function' ? loc.lng() : stop.lng;
          if (lat === undefined || lng === undefined) return;

          const primaryType = place.primaryTypeDisplayName as
            | string
            | { text?: string }
            | undefined;
          const categoryStr =
            typeof primaryType === 'string'
              ? primaryType
              : typeof primaryType?.text === 'string'
              ? primaryType.text
              : undefined;

          const ratingVal = typeof place.rating === 'number' ? place.rating : undefined;
          const uriVal =
            typeof place.googleMapsURI === 'string' ? place.googleMapsURI : undefined;

          let openLabel: string | undefined;
          const isOpenFn = place.isOpen as (() => Promise<boolean | undefined>) | undefined;
          const applyData = (openState?: string) => {
            const data: EnrichedPlaceData = {
              lat,
              lng,
              rating: ratingVal,
              category: categoryStr,
              openStatus: openState,
              mapsUrl: uriVal,
            };
            placeSearchCache[qKey] = data;
            if (!cancelled) onEnrichRef.current(stop.index, data);
          };

          if (typeof isOpenFn === 'function') {
            isOpenFn.call(place)
              .then((openBool) => {
                openLabel =
                  openBool === true ? 'Open' : openBool === false ? 'Closed' : undefined;
                applyData(openLabel);
              })
              .catch(() => applyData(undefined));
          } else {
            applyData(undefined);
          }
        })
        .catch((err: unknown) => {
          if (isQuotaErrorLike(err)) notifyQuotaExceeded();
          if (isFatalApiErrorLike(err)) {
            failedPlaceQueries[qKey] = true;
          }
        });
    });

    return () => {
      cancelled = true;
    };
  }, [placesLib, enrichKey, stops]);

  // 2. Compute Routes polyline & leg durations via modern routesLib.Route.computeRoutes
  const coordsList = stops.filter(
    (s): s is NormalizedStop & { lat: number; lng: number } =>
      s.lat !== undefined && s.lng !== undefined
  );
  const routeKey = `${coordsList.map((c) => `${c.lat.toFixed(4)},${c.lng.toFixed(4)}`).join('->')}:${travelMode}`;

  useEffect(() => {
    if (!map) return;

    // Fit map bounds around stops if 2+ coords exist
    if (coordsList.length >= 2 && typeof google !== 'undefined' && google.maps?.LatLngBounds) {
      const bounds = new google.maps.LatLngBounds();
      coordsList.forEach((c) => bounds.extend({ lat: c.lat, lng: c.lng }));
      map.fitBounds(bounds, { top: 44, right: 44, bottom: 132, left: 44 });
    } else if (coordsList.length === 1) {
      map.panTo({ lat: coordsList[0].lat, lng: coordsList[0].lng });
      map.setZoom(14);
    }

    if (!routesLib || coordsList.length < 2) return;
    if (failedRouteKeys[routeKey]) return;

    if (lastRouteKeyRef.current === routeKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    const origin = { lat: coordsList[0].lat, lng: coordsList[0].lng };
    const destination = {
      lat: coordsList[coordsList.length - 1].lat,
      lng: coordsList[coordsList.length - 1].lng,
    };
    const intermediates = coordsList.slice(1, -1).map((wp) => ({
      location: { lat: wp.lat, lng: wp.lng },
    }));

    let activePromise: ReturnType<typeof google.maps.routes.Route.computeRoutes>;
    if (inFlightRouteRef.current?.key === routeKey) {
      activePromise = inFlightRouteRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastRouteKeyRef.current = null;

      activePromise = routesLib.Route.computeRoutes({
        origin,
        destination,
        ...(intermediates.length > 0 ? { intermediates } : {}),
        travelMode,
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport', 'legs'],
      });
      inFlightRouteRef.current = { key: routeKey, promise: activePromise };
    }

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRouteRef.current?.key === routeKey) inFlightRouteRef.current = null;
        lastRouteKeyRef.current = routeKey;
        const primaryRoute = routes?.[0];
        if (!primaryRoute) return;

        const created = primaryRoute.createPolylines();
        created.forEach((poly) => {
          poly.setOptions({
            strokeColor: '#38BDF8',
            strokeOpacity: 0.9,
            strokeWeight: 4.5,
          });
          poly.setMap(map);
        });
        polylinesRef.current = created;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, { top: 44, right: 44, bottom: 132, left: 44 });
        }

        const etas: Record<number, string> = { 0: 'Start here' };
        const legs = primaryRoute.legs || [];
        const modeVerb =
          travelMode === 'WALKING'
            ? 'Walk'
            : travelMode === 'TRANSIT'
            ? 'Transit'
            : travelMode === 'BICYCLING'
            ? 'Bike'
            : 'Drive';

        legs.forEach((leg, lIdx) => {
          const mins = Math.max(1, Math.round((leg.durationMillis ?? 0) / 60000));
          if (mins > 0) {
            etas[lIdx + 1] = `${modeVerb} ~${mins} min`;
          }
        });

        const totalKm =
          typeof primaryRoute.distanceMeters === 'number'
            ? `${(primaryRoute.distanceMeters / 1000).toFixed(1)} km`
            : '';
        const totalMin =
          typeof primaryRoute.durationMillis === 'number'
            ? `${Math.max(1, Math.round(primaryRoute.durationMillis / 60000))} min`
            : '';
        const totalText = [totalKm, totalMin].filter(Boolean).join(' · ');

        onEtasRef.current(etas, totalText || undefined);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRouteRef.current?.key === routeKey) inFlightRouteRef.current = null;
        lastRouteKeyRef.current = routeKey;
        if (isQuotaErrorLike(err)) notifyQuotaExceeded();
        if (isFatalApiErrorLike(err)) {
          failedRouteKeys[routeKey] = true;
        }
      });

    return () => {
      cancelled = true;
    };
  }, [map, routesLib, routeKey, travelMode, coordsList.length]);

  // Pan smoothly when user clicks a stop card
  useEffect(() => {
    if (!map) return;
    const stop = stops[activeIdx];
    if (stop && stop.lat !== undefined && stop.lng !== undefined) {
      map.panTo({ lat: stop.lat, lng: stop.lng });
    }
  }, [map, activeIdx, stops]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
};

/* ---------------- FALLBACK VECTOR ROUTE CANVAS (OFFLINE / QUOTA EXHAUSTED) ---------------- */

const FallbackVectorCanvas: React.FC<{
  stops: NormalizedStop[];
  activeIdx: number;
  onSelect: (idx: number) => void;
}> = ({ stops, activeIdx, onSelect }) => {
  const points = useMemo(() => {
    const withCoords = stops.filter((s) => s.lat !== undefined && s.lng !== undefined);
    if (withCoords.length >= 2) {
      const lats = withCoords.map((s) => s.lat as number);
      const lngs = withCoords.map((s) => s.lng as number);
      const minLat = Math.min(...lats);
      const maxLat = Math.max(...lats);
      const minLng = Math.min(...lngs);
      const maxLng = Math.max(...lngs);
      const latSpan = Math.max(0.015, maxLat - minLat);
      const lngSpan = Math.max(0.015, maxLng - minLng);

      return stops.map((s, i) => {
        if (s.lat !== undefined && s.lng !== undefined) {
          const x = 18 + ((s.lng - minLng) / lngSpan) * 64;
          const y = 66 - ((s.lat - minLat) / latSpan) * 46;
          return { x, y };
        }
        return {
          x: 20 + (i / Math.max(1, stops.length - 1)) * 60,
          y: 26 + (i % 2) * 20,
        };
      });
    }
    return stops.map((_, i) => ({
      x: 22 + (i / Math.max(1, stops.length - 1)) * 56,
      y: 22 + (i / Math.max(1, stops.length - 1)) * 36 + (i % 2 === 0 ? -4 : 5),
    }));
  }, [stops]);

  const pathD = useMemo(() => {
    if (points.length < 2) return '';
    return points
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
  }, [points]);

  return (
    <div className="relative h-full w-full overflow-hidden bg-gradient-to-b from-[#0E1B2E] via-[#0B1626] to-[#08101D]">
      <div
        className="pointer-events-none absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'radial-gradient(circle at 2px 2px, rgba(148,163,184,0.22) 1px, transparent 0)',
          backgroundSize: '24px 24px',
        }}
      />

      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        {pathD && (
          <path
            d={pathD}
            fill="none"
            stroke="#38BDF8"
            strokeWidth="0.65"
            strokeDasharray="1.8 1.4"
            strokeOpacity="0.65"
          />
        )}
      </svg>

      {stops.map((stop, idx) => {
        const pt = points[idx] || { x: 50, y: 40 };
        const isActive = idx === activeIdx;
        return (
          <button
            key={stop.id}
            type="button"
            onClick={() => onSelect(idx)}
            style={{ left: `${pt.x}%`, top: `${pt.y}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center gap-1 cursor-pointer group focus:outline-none"
          >
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full border text-[12px] font-semibold tabular-nums transition-all ${
                isActive
                  ? 'border-[#38BDF8] bg-[#38BDF8] text-[#06080D] ring-4 ring-[#38BDF8]/30 scale-110'
                  : 'border-white/25 bg-[#1B2230]/95 text-white group-hover:border-white/60'
              }`}
            >
              {idx + 1}
            </span>
            <span className="max-w-[116px] truncate rounded px-1 text-[10.5px] font-medium text-white/90 drop-shadow-[0_1px_3px_rgba(0,0,0,0.9)]">
              {stop.name}
            </span>
          </button>
        );
      })}
    </div>
  );
};

/* ---------------- INNER GOOGLE MAP SURFACE ---------------- */

const GoogleMapSurface: React.FC<{
  stops: NormalizedStop[];
  activeIdx: number;
  travelMode: google.maps.TravelModeString;
  isDark: boolean;
  onSelect: (idx: number) => void;
  onEnrichStop: (idx: number, data: EnrichedPlaceData) => void;
  onRouteLegEtas: (etas: Record<number, string>, totalText?: string) => void;
}> = ({
  stops,
  activeIdx,
  travelMode,
  isDark,
  onSelect,
  onEnrichStop,
  onRouteLegEtas,
}) => {
  const apiStatus = useApiLoadingStatus();

  useEffect(() => {
    if (apiStatus === APILoadingStatus.AUTH_FAILURE) {
      notifyQuotaExceeded();
    }
  }, [apiStatus]);

  if (apiStatus === APILoadingStatus.FAILED || apiStatus === APILoadingStatus.AUTH_FAILURE) {
    return <FallbackVectorCanvas stops={stops} activeIdx={activeIdx} onSelect={onSelect} />;
  }

  const firstWithCoords = stops.find((s) => s.lat !== undefined && s.lng !== undefined);
  const defaultCenter = firstWithCoords
    ? { lat: firstWithCoords.lat as number, lng: firstWithCoords.lng as number }
    : { lat: 23.7265, lng: 90.4055 };

  return (
    <GoogleMap
      mapId="DEMO_MAP_ID"
      colorScheme={isDark ? 'DARK' : 'LIGHT'}
      defaultCenter={defaultCenter}
      defaultZoom={13}
      gestureHandling="greedy"
      disableDefaultUI
      internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
      className="h-full w-full"
    >
      <GoogleMapsRouteController
        stops={stops}
        activeIdx={activeIdx}
        travelMode={travelMode}
        onEnrichStop={onEnrichStop}
        onRouteLegEtas={onRouteLegEtas}
      />

      {stops.map((stop, idx) => {
        if (stop.lat === undefined || stop.lng === undefined) return null;
        const isActive = idx === activeIdx;
        return (
          <AdvancedMarker
            key={stop.id}
            position={{ lat: stop.lat, lng: stop.lng }}
            title={stop.name}
            onClick={() => onSelect(idx)}
          >
            <div className="flex flex-col items-center gap-0.5 cursor-pointer select-none">
              <div
                className={`flex h-7 w-7 items-center justify-center rounded-full border text-[12px] font-semibold tabular-nums shadow-md transition-transform ${
                  isActive
                    ? 'border-[#38BDF8] bg-[#38BDF8] text-[#06080D] ring-4 ring-[#38BDF8]/30 scale-110'
                    : 'border-white/30 bg-[#1B2230]/95 text-white hover:scale-105'
                }`}
              >
                {idx + 1}
              </div>
              <div className="max-w-[116px] truncate rounded bg-black/55 px-1.5 py-0.5 text-[10.5px] font-medium text-white backdrop-blur-sm">
                {stop.name}
              </div>
            </div>
          </AdvancedMarker>
        );
      })}
    </GoogleMap>
  );
};

/* ---------------- EXPORTED ROUTE MAP WIDGET ---------------- */

export const RouteMapWidget: React.FC<RouteMapProps> = ({
  title,
  subtitle,
  summary,
  stops = [],
  city,
  region,
  travelMode,
  apps,
  onSendPrompt,
  headingFontFamily,
}) => {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const baseStops = useMemo(
    () =>
      Array.isArray(stops)
        ? stops
            .slice(0, 14)
            .filter((s) => s && typeof s === 'object' && (s.name || s.title))
            .map((s, idx) => normalizeStop(s, idx, city || region))
        : [],
    [stops, city, region]
  );

  const [enrichedMap, setEnrichedMap] = useState<Record<number, EnrichedPlaceData>>({});
  const [legEtas, setLegEtas] = useState<Record<number, string>>({});
  const [computedSummary, setComputedSummary] = useState<string | undefined>(undefined);
  const [activeIdx, setActiveIdx] = useState(0);
  const [isExpanded, setIsExpanded] = useState(false);

  const cardRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const mapsApiKey = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
  const gTravelMode = resolveGoogleTravelMode(travelMode);

  const mergedStops = useMemo(() => {
    return baseStops.map((s) => {
      const enr = enrichedMap[s.index];
      const legText = legEtas[s.index] || s.legLabel;
      if (!enr) return { ...s, legLabel: legText };
      return {
        ...s,
        lat: enr.lat ?? s.lat,
        lng: enr.lng ?? s.lng,
        rating: enr.rating ?? s.rating,
        category: enr.category ?? s.category,
        openStatus: enr.openStatus ?? s.openStatus,
        mapsUrl: enr.mapsUrl ?? s.mapsUrl,
        legLabel: legText,
      };
    });
  }, [baseStops, enrichedMap, legEtas]);

  const handleEnrichStop = useCallback((idx: number, data: EnrichedPlaceData) => {
    setEnrichedMap((prev) => ({ ...prev, [idx]: data }));
  }, []);

  const handleRouteEtas = useCallback((etas: Record<number, string>, totalText?: string) => {
    setLegEtas(etas);
    if (totalText) setComputedSummary(totalText);
  }, []);

  const handleSelectStop = useCallback((idx: number) => {
    setActiveIdx(idx);
    const el = cardRefs.current[idx];
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, []);

  useEffect(() => {
    if (!isExpanded) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsExpanded(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isExpanded]);

  if (baseStops.length === 0) return null;

  const mapsDirUrl = buildOfficialMapsRouteUrl(mergedStops);
  const effectiveApps: RouteAppLink[] =
    Array.isArray(apps) && apps.length > 0
      ? apps.slice(0, 4)
      : [
          {
            label: 'Open in Google Maps',
            url: mapsDirUrl,
            icon: 'directions',
          },
          ...(onSendPrompt
            ? [
                {
                  label: 'Optimize route order',
                  prompt: `Reorder these stops for minimum travel time and best traffic timing: ${baseStops
                    .map((s) => s.name)
                    .join(', ')}.`,
                  icon: 'compass' as const,
                },
                {
                  label: 'Public transit option',
                  prompt: `Adapt this ${baseStops.length}-stop route using public transit and walking segments.`,
                  icon: 'transit' as const,
                },
              ]
            : []),
        ];

  const renderMapViewport = (expanded: boolean) => (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-[var(--border)] bg-[#0A1322] ${
        expanded ? 'h-[72vh]' : 'h-[360px] sm:h-[400px]'
      }`}
    >
      {mapsApiKey ? (
        <APIProvider apiKey={mapsApiKey} libraries={['marker', 'places', 'routes']}>
          <GoogleMapSurface
            stops={mergedStops}
            activeIdx={activeIdx}
            travelMode={gTravelMode}
            isDark={isDark}
            onSelect={handleSelectStop}
            onEnrichStop={handleEnrichStop}
            onRouteLegEtas={handleRouteEtas}
          />
        </APIProvider>
      ) : (
        <FallbackVectorCanvas
          stops={mergedStops}
          activeIdx={activeIdx}
          onSelect={handleSelectStop}
        />
      )}

      {/* Top-right expand / collapse circular pill */}
      <button
        type="button"
        onClick={() => setIsExpanded((v) => !v)}
        aria-label={expanded ? 'Exit expanded map' : 'Expand map'}
        className="absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/70 text-white backdrop-blur-md hover:bg-black/85 transition-colors cursor-pointer"
      >
        {expanded ? (
          <Minimize2 className="h-4 w-4" strokeWidth={1.8} />
        ) : (
          <Maximize2 className="h-4 w-4" strokeWidth={1.8} />
        )}
      </button>

      {/* Bottom horizontally scrollable stop carousel */}
      <div className="absolute bottom-3 inset-x-3 z-10 flex gap-2.5 overflow-x-auto snap-x snap-mandatory pb-0.5">
        {mergedStops.map((stop, idx) => {
          const isActive = idx === activeIdx;
          const ModeIcon = resolveModeIcon(stop.transportMode);
          const stopMapsHref =
            stop.mapsUrl ||
            `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(stop.query)}`;

          return (
            <button
              key={stop.id}
              ref={(el) => {
                cardRefs.current[idx] = el;
              }}
              type="button"
              onClick={() => handleSelectStop(idx)}
              className={`group min-w-[258px] sm:min-w-[280px] max-w-[295px] shrink-0 snap-start rounded-xl border p-2.5 text-left backdrop-blur-xl transition-all cursor-pointer flex items-center gap-2.5 ${
                isActive
                  ? 'border-[#38BDF8]/80 bg-[#121826]/95 ring-1 ring-[#38BDF8]/35'
                  : 'border-white/15 bg-[#11151E]/90 hover:border-white/30'
              }`}
            >
              <StopThumb query={stop.query} directSrc={stop.src} alt={stop.name} />

              <div className="min-w-0 flex-1 space-y-0.5">
                {stop.legLabel && (
                  <div className="text-[11px] font-medium text-white/65 truncate">
                    {stop.legLabel}
                  </div>
                )}
                <div className="flex items-center justify-between gap-1.5">
                  <span className="text-[13.5px] font-semibold text-white truncate">
                    {stop.name}
                  </span>
                  <a
                    href={stopMapsHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    aria-label={`Open ${stop.name} in Google Maps`}
                    className="shrink-0 text-white/55 hover:text-[#38BDF8] transition-colors"
                  >
                    <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <div className="flex items-center gap-1.5 text-[11.5px] text-white/75 truncate">
                  {stop.rating !== undefined && (
                    <span className="inline-flex items-center gap-0.5 font-medium tabular-nums text-white/90">
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                      <span>{stop.rating.toFixed(1)}</span>
                    </span>
                  )}
                  <ModeIcon className="h-3 w-3 text-white/65 shrink-0" />
                  {stop.category && <span className="truncate">· {stop.category}</span>}
                </div>
                {stop.openStatus && (
                  <div
                    className={`text-[11px] font-medium ${
                      /closed/i.test(stop.openStatus) ? 'text-rose-400' : 'text-emerald-400'
                    }`}
                  >
                    {stop.openStatus}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="space-y-2.5 text-[var(--foreground)]">
      {(title || subtitle) && (
        <div className="space-y-0.5">
          {title && (
            <h3
              className="text-[19px] sm:text-[21px] font-bold tracking-tight text-[var(--foreground)]"
              style={headingFontFamily ? { fontFamily: headingFontFamily } : undefined}
            >
              {title}
            </h3>
          )}
          {subtitle && (
            <p className="text-[13px] leading-relaxed text-[var(--muted)]">{subtitle}</p>
          )}
        </div>
      )}

      {renderMapViewport(false)}

      {/* Summary & Connected App Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
        {(summary || computedSummary) && (
          <p className="text-[12.5px] text-[var(--muted)]">
            {summary || `Calculated route: ${computedSummary}`}
          </p>
        )}

        <div className="flex flex-wrap items-center gap-1.5">
          {effectiveApps.map((app, idx) => {
            const explicitUrl = sanitizeExternalHref(app.url || app.href);
            const isGoogleMapsApp =
              app.kind === 'google_maps' ||
              app.icon === 'maps' ||
              /google\s*maps/i.test(app.label || '');
            const safeUrl = explicitUrl || (isGoogleMapsApp && !app.prompt ? mapsDirUrl : undefined);
            const Icon =
              app.icon === 'directions' || isGoogleMapsApp
                ? Navigation
                : app.icon === 'transit'
                ? TrainFront
                : app.icon === 'compass'
                ? Compass
                : MapPin;

            if (safeUrl) {
              return (
                <a
                  key={idx}
                  href={safeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--foreground)] hover:bg-[var(--surface-secondary)] transition-colors"
                >
                  <Icon className="h-3.5 w-3.5 text-[#0284C7] dark:text-[#38BDF8]" />
                  <span>{app.label}</span>
                  <ExternalLink className="h-2.5 w-2.5 opacity-65" />
                </a>
              );
            }

            if (app.prompt && onSendPrompt) {
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSendPrompt(app.prompt!)}
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1 text-[11.5px] font-medium text-[var(--foreground)] hover:bg-[var(--surface-secondary)] transition-colors cursor-pointer"
                >
                  <Icon className="h-3.5 w-3.5 text-[var(--muted)]" />
                  <span>{app.label}</span>
                </button>
              );
            }
            return null;
          })}
        </div>
      </div>

      {/* Expanded Fullscreen Map Dialog */}
      {isExpanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={title || 'Expanded interactive map'}
          className="fixed inset-0 z-[105] flex items-center justify-center bg-black/85 p-3 sm:p-6 backdrop-blur-md"
          onClick={() => setIsExpanded(false)}
        >
          <div className="w-full max-w-5xl" onClick={(e) => e.stopPropagation()}>
            {renderMapViewport(true)}
          </div>
        </div>
      )}
    </div>
  );
};
