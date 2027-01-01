import { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed, Globe2, Layers, Crosshair } from 'lucide-react';
import { LocationRef } from '../types/airpulse';
import { QUICK_LOCATIONS } from '../data/quickLocations';

type MapLayerStyle = 'satellite' | 'terrain' | 'street' | 'minimal';

interface InteractiveWorldMapProps {
  activeLocation: LocationRef;
  activeAqi: number | null;
  activeColorHex: string;
  isDark: boolean;
  onSelectLocation: (loc: LocationRef) => void;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatCoord(lat: number, lon: number): string {
  const latDir = lat >= 0 ? 'N' : 'S';
  const lonDir = lon >= 0 ? 'E' : 'W';
  return `${Math.abs(lat).toFixed(2)}°${latDir}, ${Math.abs(lon).toFixed(2)}°${lonDir}`;
}

export function InteractiveWorldMap({
  activeLocation,
  activeAqi,
  activeColorHex,
  isDark,
  onSelectLocation,
}: InteractiveWorldMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileGroupRef = useRef<L.LayerGroup | null>(null);
  const presetGroupRef = useRef<L.LayerGroup | null>(null);
  const activeMarkerRef = useRef<L.Marker | null>(null);
  const prevLocIdRef = useRef<string | null>(null);
  const onSelectRef = useRef(onSelectLocation);
  onSelectRef.current = onSelectLocation;

  const [layerStyle, setLayerStyle] = useState<MapLayerStyle>('satellite');
  const [hoverCoord, setHoverCoord] = useState<{ lat: number; lon: number } | null>(null);

  // Initialize Leaflet map once
  useEffect(() => {
    const el = containerRef.current;
    if (!el || mapRef.current) return;

    const map = L.map(el, {
      center: [activeLocation.latitude, activeLocation.longitude],
      zoom: 6,
      minZoom: 2,
      maxZoom: 18,
      worldCopyJump: true,
      zoomControl: false,
      attributionControl: true,
      maxBounds: [
        [-85, -180],
        [85, 180],
      ],
      maxBoundsViscosity: 0.75,
    });

    L.control.zoom({ position: 'bottomright' }).addTo(map);
    L.control.scale({ imperial: false, maxWidth: 110, position: 'bottomleft' }).addTo(map);

    tileGroupRef.current = L.layerGroup().addTo(map);
    presetGroupRef.current = L.layerGroup().addTo(map);

    map.on('mousemove', (e: L.LeafletMouseEvent) => {
      const wrapped = e.latlng.wrap();
      setHoverCoord({ lat: wrapped.lat, lon: wrapped.lng });
    });

    map.on('mouseout', () => {
      setHoverCoord(null);
    });

    // Click anywhere on the map to fetch live Open-Meteo data for those coordinates
    map.on('click', (e: L.LeafletMouseEvent) => {
      const wrapped = e.latlng.wrap();
      const lat = Number(wrapped.lat.toFixed(4));
      const lon = Number(wrapped.lng.toFixed(4));
      if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90) return;

      onSelectRef.current({
        id: `pin-${lat.toFixed(3)}-${lon.toFixed(3)}`,
        name: formatCoord(lat, lon),
        admin1: 'Map Pin',
        country: 'Coordinates',
        latitude: lat,
        longitude: lon,
        timezone: null,
      });
    });

    mapRef.current = map;
    prevLocIdRef.current = activeLocation.id;

    // Force size sync after mount / route transition so all tiles paint cleanly
    const raf = window.requestAnimationFrame(() => map.invalidateSize({ animate: false }));
    const timer = window.setTimeout(() => map.invalidateSize({ animate: false }), 180);

    const ro = new ResizeObserver(() => {
      map.invalidateSize({ animate: false });
    });
    ro.observe(el);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      ro.disconnect();
      map.remove();
      mapRef.current = null;
      tileGroupRef.current = null;
      presetGroupRef.current = null;
      activeMarkerRef.current = null;
    };
  }, []);

  // Swap basemap tiles cleanly when layerStyle or theme changes
  useEffect(() => {
    const group = tileGroupRef.current;
    if (!group) return;
    group.clearLayers();

    if (layerStyle === 'satellite') {
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Imagery &copy; Esri, Maxar, Earthstar Geographics',
          maxZoom: 18,
          crossOrigin: true,
        },
      ).addTo(group);
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 18,
          opacity: 0.9,
          crossOrigin: true,
        },
      ).addTo(group);
    } else if (layerStyle === 'terrain') {
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Tiles &copy; Esri &amp; GIS User Community',
          maxZoom: 18,
          crossOrigin: true,
        },
      ).addTo(group);
    } else if (layerStyle === 'street') {
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 19,
        crossOrigin: true,
      }).addTo(group);
    } else if (isDark) {
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Tiles &copy; Esri &amp; GIS User Community',
          maxZoom: 16,
          crossOrigin: true,
        },
      ).addTo(group);
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 16,
          crossOrigin: true,
        },
      ).addTo(group);
    } else {
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
        {
          attribution: 'Tiles &copy; Esri &amp; GIS User Community',
          maxZoom: 16,
          crossOrigin: true,
        },
      ).addTo(group);
      L.tileLayer(
        'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Reference/MapServer/tile/{z}/{y}/{x}',
        {
          maxZoom: 16,
          crossOrigin: true,
        },
      ).addTo(group);
    }
  }, [layerStyle, isDark]);

  // Render clickable coordinate-only preset pins (zero fabricated AQI)
  useEffect(() => {
    const group = presetGroupRef.current;
    if (!group) return;
    group.clearLayers();

    const useLightHalo = layerStyle === 'satellite' || (layerStyle === 'minimal' && isDark);

    QUICK_LOCATIONS.filter((l) => l.id !== activeLocation.id).forEach((loc) => {
      const icon = L.divIcon({
        className: 'ap-preset-marker-wrapper',
        html: `<div class="ap-preset-dot ${useLightHalo ? 'ap-preset-dark' : 'ap-preset-light'}"></div>`,
        iconSize: [14, 14],
        iconAnchor: [7, 7],
      });

      const marker = L.marker([loc.latitude, loc.longitude], {
        icon,
        title: `${loc.name}, ${loc.country}`,
      });

      marker.bindTooltip(
        `<span class="font-semibold">${escapeHtml(loc.name)}</span><span style="opacity:0.75"> · ${escapeHtml(loc.country)}</span>`,
        {
          direction: 'top',
          offset: [0, -8],
          className: 'ap-map-tooltip',
        },
      );

      marker.on('click', (e) => {
        L.DomEvent.stopPropagation(e);
        onSelectRef.current(loc);
      });

      marker.addTo(group);
    });
  }, [activeLocation.id, isDark, layerStyle]);

  // Render live active location marker + smoothly fly on location change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const labelText =
      activeAqi !== null ? `${activeLocation.name} · ${activeAqi}` : activeLocation.name;
    const textColor = activeColorHex.toUpperCase() === '#E7475D' ? '#FFFFFF' : '#080D18';

    const icon = L.divIcon({
      className: 'ap-active-marker-wrapper',
      html: `
        <div class="ap-active-pin">
          <span class="ap-pin-pill" style="background:${escapeHtml(activeColorHex)};color:${textColor};">${escapeHtml(labelText)}</span>
          <span class="ap-pin-core" style="background:${escapeHtml(activeColorHex)};">
            <span class="ap-pin-pulse" style="border-color:${escapeHtml(activeColorHex)};"></span>
          </span>
        </div>
      `,
      iconSize: [0, 0],
      iconAnchor: [0, 0],
    });

    if (activeMarkerRef.current) {
      activeMarkerRef.current.setLatLng([activeLocation.latitude, activeLocation.longitude]);
      activeMarkerRef.current.setIcon(icon);
    } else {
      activeMarkerRef.current = L.marker([activeLocation.latitude, activeLocation.longitude], {
        icon,
        zIndexOffset: 1000,
        interactive: false,
      }).addTo(map);
    }

    if (prevLocIdRef.current !== activeLocation.id) {
      const targetZoom = Math.max(map.getZoom(), 6);
      map.flyTo([activeLocation.latitude, activeLocation.longitude], Math.min(targetZoom, 9), {
        duration: 0.9,
      });
      prevLocIdRef.current = activeLocation.id;
    }
  }, [activeLocation, activeAqi, activeColorHex]);

  const handleRecenter = () => {
    mapRef.current?.flyTo([activeLocation.latitude, activeLocation.longitude], 7, {
      duration: 0.7,
    });
  };

  const handleWorldView = () => {
    mapRef.current?.flyTo([20, 15], 2, { duration: 0.7 });
  };

  const displayedCoord = hoverCoord ?? {
    lat: activeLocation.latitude,
    lon: activeLocation.longitude,
  };

  return (
    <div className="relative w-full h-full min-h-[380px] sm:min-h-[450px] lg:min-h-[520px] isolate bg-surface-base">
      <div
        ref={containerRef}
        className="absolute inset-0 w-full h-full z-0"
        role="application"
        aria-label="Interactive global air quality map"
      />

      {/* Top-left floating status badge */}
      <div className="absolute top-3 left-3 z-[400] pointer-events-none max-w-[55%]">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface-card/88 backdrop-blur-md border border-border-subtle shadow-lg">
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0"
            style={{ backgroundColor: activeColorHex }}
          />
          <span className="text-[11px] sm:text-xs font-semibold text-text-primary truncate">
            Live Location Map
          </span>
          <span className="hidden md:inline text-[10px] text-text-muted border-l border-border-subtle pl-2 whitespace-nowrap">
            Click anywhere to inspect
          </span>
        </div>
      </div>

      {/* Top-right floating layer switcher & quick camera controls */}
      <div className="absolute top-3 right-3 z-[400] flex flex-col items-end gap-2 pointer-events-none">
        <div className="pointer-events-auto inline-flex items-center gap-0.5 p-1 rounded-xl bg-surface-card/90 backdrop-blur-md border border-border-subtle shadow-lg">
          <Layers className="w-3.5 h-3.5 text-text-muted mx-1.5 shrink-0 hidden sm:block" />
          {(
            [
              { id: 'satellite', label: 'Satellite' },
              { id: 'terrain', label: 'Terrain' },
              { id: 'street', label: 'Street' },
              { id: 'minimal', label: 'Minimal' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setLayerStyle(opt.id)}
              className={`px-2 sm:px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                layerStyle === opt.id
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <div className="pointer-events-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleRecenter}
            title="Focus active city"
            aria-label="Focus active city"
            className="w-8 h-8 rounded-lg bg-surface-card/90 backdrop-blur-md border border-border-subtle shadow-lg flex items-center justify-center text-text-secondary hover:text-primary hover:border-primary transition-colors cursor-pointer"
          >
            <LocateFixed className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleWorldView}
            title="World view"
            aria-label="Zoom out to world view"
            className="w-8 h-8 rounded-lg bg-surface-card/90 backdrop-blur-md border border-border-subtle shadow-lg flex items-center justify-center text-text-secondary hover:text-primary hover:border-primary transition-colors cursor-pointer"
          >
            <Globe2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom-left live coordinate readout pill above scale bar */}
      <div className="absolute bottom-8 left-3 z-[400] pointer-events-none hidden sm:flex">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-surface-card/85 backdrop-blur-md border border-border-subtle text-[10px] font-mono text-text-secondary shadow-md tabular-nums">
          <Crosshair className="w-3 h-3 text-primary" />
          <span>{formatCoord(displayedCoord.lat, displayedCoord.lon)}</span>
        </div>
      </div>
    </div>
  );
}
