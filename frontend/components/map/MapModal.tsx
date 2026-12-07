'use client';

import { useEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import '@/lib/maplibre-worker';
import Map, { MapRef } from 'react-map-gl/maplibre';
import type { Location } from '@/types/ui.types';
import { useDebounce } from '@/lib/hooks/useDebounce';
import 'maplibre-gl/dist/maplibre-gl.css';

interface MapModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialLocation?: Location;
  onSave: (location: Location) => void;
}

interface PhotonFeature {
  geometry: {
    coordinates: [number, number];
  };
  properties: {
    name?: string;
    street?: string;
    city?: string;
    state?: string;
    country?: string;
    osm_id: number;
    osm_type: string;
    osm_key: string;
    osm_value: string;
  };
}

interface PhotonResponse {
  features: PhotonFeature[];
}

export function MapModal({ isOpen, onClose, initialLocation, onSave }: MapModalProps) {
  const [mounted, setMounted] = useState(false);
  const [draftLocation, setDraftLocation] = useState<Location>(
    initialLocation || { lat: -6.2088, lng: 106.8456 }
  );
  const [portalElement, setPortalElement] = useState<HTMLElement | null>(null);
  const mapRef = useRef<MapRef>(null);

  // Search functionality
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<PhotonFeature[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const debouncedSearchQuery = useDebounce(searchQuery, 500);

  // Geolocation functionality
  const [isGettingLocation, setIsGettingLocation] = useState(false);
  const [locationError, setLocationError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
    setPortalElement(document.body);
  }, []);

  // Reset location when modal opens
  // Sinkronisasi lokasi ketika modal dibuka atau koordinat berubah
const initialLat = initialLocation?.lat;
const initialLng = initialLocation?.lng;

  useEffect(() => {
    if (!isOpen || initialLat == null || initialLng == null) {
      return;
    }

    const nextLocation = {
      lat: initialLat,
      lng: initialLng,
    };

    setDraftLocation(nextLocation);

    // Sinkronkan posisi kamera MapLibre
    const map = mapRef.current?.getMap();

    if (map) {
      map.jumpTo({
        center: [initialLng, initialLat],
        zoom: 15,
      });
    }
  }, [isOpen, initialLat, initialLng]);

  // Fetch search results from Photon API
  useEffect(() => {
    const fetchSearchResults = async () => {
      if (!debouncedSearchQuery || debouncedSearchQuery.trim().length < 3) {
        setSearchResults([]);
        setShowDropdown(false);
        return;
      }

      setIsSearching(true);
      try {
        const response = await fetch(
          `https://photon.komoot.io/api/?q=${encodeURIComponent(debouncedSearchQuery)}&limit=5`
        );
        const data: PhotonResponse = await response.json();
        setSearchResults(data.features || []);
        setShowDropdown(true);
      } catch (error) {
        console.error('Error fetching search results:', error);
        setSearchResults([]);
      } finally {
        setIsSearching(false);
      }
    };

    fetchSearchResults();
  }, [debouncedSearchQuery]);

  const handleSearchResultClick = (feature: PhotonFeature) => {
    const [lng, lat] = feature.geometry.coordinates;
    const newLocation = { lat, lng };

    setDraftLocation(newLocation);
    setShowDropdown(false);
    setSearchQuery('');

    // Fly to the selected location
    if (mapRef.current) {
      mapRef.current.flyTo({
        center: [lng, lat],
        zoom: 15,
        duration: 1500
      });
    }
  };

  const handleMapMoveEnd = () => {
    if (mapRef.current) {
      const map = mapRef.current.getMap();
      const center = map.getCenter();
      setDraftLocation({ lat: center.lat, lng: center.lng });
    }
  };

  const handleGetCurrentLocation = () => {
    // Check if geolocation is supported
    if (!navigator.geolocation) {
      setLocationError('Browser Anda tidak mendukung fitur lokasi.');
      return;
    }

    setIsGettingLocation(true);
    setLocationError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const newLocation = { lat: latitude, lng: longitude };

        // Update draft location
        setDraftLocation(newLocation);

        // Fly to user's location
        if (mapRef.current) {
          mapRef.current.flyTo({
            center: [longitude, latitude],
            zoom: 16,
            duration: 1500
          });
        }

        setIsGettingLocation(false);
      },
      (error) => {
        setIsGettingLocation(false);

        // Handle different error types
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setLocationError('Izin lokasi ditolak. Aktifkan akses lokasi pada browser untuk menggunakan fitur ini.');
            break;
          case error.POSITION_UNAVAILABLE:
            setLocationError('Lokasi saat ini tidak tersedia.');
            break;
          case error.TIMEOUT:
            setLocationError('Gagal mendapatkan lokasi. Silakan coba lagi.');
            break;
          default:
            setLocationError('Terjadi kesalahan saat mendapatkan lokasi.');
            break;
        }

        // Auto-clear error after 5 seconds
        setTimeout(() => {
          setLocationError(null);
        }, 5000);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
      }
    );
  };

  const handleSave = () => {
    onSave(draftLocation);
    onClose();
  };

  const formatLocationName = (feature: PhotonFeature): string => {
    const { properties } = feature;
    const parts: string[] = [];

    if (properties.name) parts.push(properties.name);
    if (properties.street && properties.street !== properties.name) {
      parts.push(properties.street);
    }
    if (properties.city) parts.push(properties.city);
    if (properties.state) parts.push(properties.state);

    return parts.join(', ') || 'Lokasi tidak diketahui';
  };

  if (!isOpen || !mounted || !portalElement) return null;

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl h-[90vh] bg-white rounded-2xl shadow-2xl overflow-hidden flex flex-col relative z-[9999]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4 bg-white z-10">
          <h2 className="text-2xl font-bold text-gray-800">Pilih Lokasi Pengiriman</h2>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition"
            aria-label="Tutup modal"
            type="button"
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Search Bar */}
        <div className="px-6 py-4 bg-gray-50 border-b border-gray-200 relative z-[5000]">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              placeholder="Cari alamat atau lokasi..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-10 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition"
            />
            {isSearching && (
              <div className="absolute inset-y-0 right-0 pr-3 flex items-center">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary-600"></div>
              </div>
            )}
          </div>

          {/* Search Results Dropdown */}
          {showDropdown && searchResults.length > 0 && (
            <div className="absolute top-full left-6 right-6 mt-2 bg-white border border-gray-200 rounded-lg shadow-lg z-[5001] max-h-64 overflow-y-auto">
              {searchResults.map((feature, index) => (
                <button
                  key={`${feature.properties.osm_id}-${index}`}
                  type="button"
                  onClick={() => handleSearchResultClick(feature)}
                  className="w-full px-4 py-3 text-left hover:bg-gray-50 transition border-b border-gray-100 last:border-b-0"
                >
                  <div className="flex items-start gap-3">
                    <svg className="w-5 h-5 text-primary-600 flex-shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-gray-900 truncate">
                        {formatLocationName(feature)}
                      </p>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {feature.properties.country}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}

          {showDropdown && searchResults.length === 0 && !isSearching && debouncedSearchQuery.length >= 3 && (
            <div className="absolute top-full left-6 right-6 mt-2 bg-white border border-gray-200 rounded-lg shadow-lg z-[5001] px-4 py-3">
              <p className="text-sm text-gray-500 text-center">Tidak ada hasil ditemukan</p>
            </div>
          )}
        </div>

        {/* Map Container */}
        <div className="flex-1 relative min-h-0">
          {!mounted ? (
            <div className="w-full h-full flex items-center justify-center bg-gray-100">
              <div className="text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-600 mx-auto mb-2"></div>
                <p className="text-sm text-gray-600">Memuat peta...</p>
              </div>
            </div>
          ) : (
            <>
              <Map
                ref={mapRef}
                initialViewState={{
                  longitude: initialLocation?.lng ?? draftLocation.lng,
                  latitude: initialLocation?.lat ?? draftLocation.lat,
                  zoom: 15,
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
                onMoveEnd={handleMapMoveEnd}
                scrollZoom={true}
                dragPan={true}
                dragRotate={false}
                doubleClickZoom={true}
                touchZoomRotate={true}
                touchPitch={false}
                keyboard={true}
                style={{ width: '100%', height: '100%' }}
              />

              {/* Center Pin (Gojek Style) */}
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

              {/* Current Location Button */}
              <button
                type="button"
                onClick={handleGetCurrentLocation}
                disabled={isGettingLocation}
                className="absolute bottom-16 right-4 bg-white rounded-lg shadow-lg p-3 z-[401] hover:bg-gray-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
                aria-label="Gunakan lokasi saya"
                title="Gunakan lokasi saya"
              >
                {isGettingLocation ? (
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary-600"></div>
                ) : (
                  <svg className="w-6 h-6 text-gray-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                )}
              </button>

              {/* Location Error Notification */}
              {locationError && (
                <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg shadow-lg z-[401] max-w-md">
                  <div className="flex items-start gap-2">
                    <svg className="w-5 h-5 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                    <p className="text-sm font-medium">{locationError}</p>
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Footer with Info and Actions */}
        <div className="border-t border-gray-200 bg-gray-50 px-6 py-4 z-10">
          <div className="mb-4 p-3 rounded-lg bg-blue-50 border border-blue-100">
            <p className="text-xs text-blue-700 mb-2 font-medium">
              💡 Geser peta untuk memilih titik lokasi pengiriman yang tepat
            </p>
            <p className="text-sm font-medium text-gray-700">
              <span className="text-gray-600">Latitude:</span>{' '}
              <span className="font-mono font-semibold text-gray-900">{draftLocation.lat.toFixed(6)}</span>
            </p>
            <p className="text-sm font-medium text-gray-700">
              <span className="text-gray-600">Longitude:</span>{' '}
              <span className="font-mono font-semibold text-gray-900">{draftLocation.lng.toFixed(6)}</span>
            </p>
          </div>

          <div className="flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 rounded-lg border border-gray-300 px-4 py-3 text-gray-700 font-semibold transition hover:bg-gray-100"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex-1 rounded-lg bg-primary-600 px-4 py-3 text-white font-semibold transition hover:bg-primary-700"
            >
              Simpan Lokasi
            </button>
          </div>
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, portalElement);
}
