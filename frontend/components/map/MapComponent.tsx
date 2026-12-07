'use client';

import { useEffect, useState, useRef } from 'react';
import '@/lib/maplibre-worker';
import Map, { MapRef } from 'react-map-gl/maplibre';
import type { Location } from '@/types/ui.types';
import 'maplibre-gl/dist/maplibre-gl.css';

interface MapComponentProps {
  location?: Location;
  onMapClick?: () => void;
  interactive?: boolean;
}

export function MapComponent({ location, onMapClick, interactive = false }: MapComponentProps) {
  const [mounted, setMounted] = useState(false);
  const mapRef = useRef<MapRef>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Update map center when location prop changes
  useEffect(() => {
    if (mounted && location && mapRef.current) {
      const map = mapRef.current.getMap();
      const currentCenter = map.getCenter();

      // Only update if location actually changed
      if (
        Math.abs(currentCenter.lat - location.lat) > 0.00001 ||
        Math.abs(currentCenter.lng - location.lng) > 0.00001
      ) {
        map.flyTo({
          center: [location.lng, location.lat],
          zoom: 15,
          duration: 1000
        });
      }
    }
  }, [location, mounted]);

  // NO DEFAULT LOCATION - only show map if valid location provided
  if (!location) {
    return (
      <div className="w-full h-80 bg-gray-50 rounded-xl border border-gray-200 flex items-center justify-center">
        <div className="text-center px-4">
          <svg className="w-16 h-16 text-gray-300 mx-auto mb-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
          </svg>
          <p className="text-sm font-medium text-gray-600">Lokasi peta akan muncul setelah alamat berhasil ditemukan</p>
        </div>
      </div>
    );
  }

  if (!mounted) {
    return (
      <div className="w-full h-80 bg-gray-100 rounded-xl border border-gray-200 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-2"></div>
          <p className="text-sm text-gray-600">Memuat peta...</p>
        </div>
      </div>
    );
  }

  return (
    <div
      className="map-wrapper w-full h-80 rounded-xl border border-gray-200 overflow-hidden shadow-sm hover:shadow-md transition-shadow cursor-pointer relative"
      onClick={onMapClick}
      style={{ isolation: 'isolate' }}
    >
      <Map
        ref={mapRef}
        initialViewState={{
          longitude: location.lng,
          latitude: location.lat,
          zoom: 15
        }}
        mapStyle={{
          version: 8,
          sources: {
            'osm-tiles': {
              type: 'raster',
              tiles: ['https://a.tile.openstreetmap.org/{z}/{x}/{y}.png'],
              tileSize: 256,
              attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            }
          },
          layers: [
            {
              id: 'osm-tiles-layer',
              type: 'raster',
              source: 'osm-tiles',
              minzoom: 0,
              maxzoom: 19
            }
          ]
        }}
        scrollZoom={false}
        dragPan={false}
        dragRotate={false}
        doubleClickZoom={false}
        touchZoomRotate={false}
        touchPitch={false}
        keyboard={false}
        style={{ width: '100%', height: '100%' }}
      />

      {/* Center Pin (Static) */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-full pointer-events-none z-[400]">
        <svg
          width="48"
          height="48"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="drop-shadow-lg"
        >
          <path
            d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"
            fill="#DC2626"
            stroke="#FFF"
            strokeWidth="1"
          />
          <circle cx="12" cy="9" r="2.5" fill="#FFF" />
        </svg>
      </div>

      {/* Overlay untuk mengindikasikan peta adalah clickable */}
      <div className="absolute inset-0 bg-transparent hover:bg-black/5 transition-colors pointer-events-none" />
    </div>
  );
}
