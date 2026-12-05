import React, { useEffect, useRef, useState } from "react";

export function WeatherMap({
  latitude,
  longitude,
  location,
  onSelect,
}: {
  latitude: number;
  longitude: number;
  location: string;
  onSelect: (latitude: number, longitude: number) => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<any>(null);
  const markerRef = useRef<any>(null);
  const onSelectRef = useRef(onSelect);
  const [mapError, setMapError] = useState<string | null>(null);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    const L = (window as any).L;
    if (!containerRef.current || !L) {
      setMapError("The map could not load. You can still search for any city above.");
      return;
    }

    const map = L.map(containerRef.current, { scrollWheelZoom: false }).setView([latitude, longitude], 9);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>',
    }).addTo(map);

    const marker = L.marker([latitude, longitude]).addTo(map);
    marker.bindPopup(location);
    map.on("click", (event: any) => {
      const selectedLatitude = Number(event.latlng.lat);
      const selectedLongitude = Number(event.latlng.lng);
      if (!Number.isFinite(selectedLatitude) || !Number.isFinite(selectedLongitude)) return;
      marker.setLatLng([selectedLatitude, selectedLongitude]);
      marker.bindPopup("Loading weather for this point…").openPopup();
      map.setView([selectedLatitude, selectedLongitude], Math.max(map.getZoom(), 9), { animate: true });
      onSelectRef.current(selectedLatitude, selectedLongitude);
    });

    mapRef.current = map;
    markerRef.current = marker;
    const resizeTimer = window.setTimeout(() => map.invalidateSize(), 100);
    return () => {
      window.clearTimeout(resizeTimer);
      map.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // The map is created once; updated coordinates are handled by the next effect.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const marker = markerRef.current;
    if (!map || !marker || !Number.isFinite(latitude) || !Number.isFinite(longitude)) return;
    marker.setLatLng([latitude, longitude]);
    marker.bindPopup(location);
    marker.closePopup();
    map.setView([latitude, longitude], Math.max(map.getZoom(), 9), { animate: true });
  }, [latitude, longitude, location]);

  return (
    <section className="space-y-4">
      <div className="glass-card p-5 md:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h3 className="text-lg font-bold">Explore weather on the map</h3>
            <p className="mt-1 text-sm text-white/70">Click any place on the map to check its weather.</p>
          </div>
          <p className="text-xs text-white/70">Selected: {latitude.toFixed(4)}, {longitude.toFixed(4)}</p>
        </div>
        <div ref={containerRef} className="weather-map mt-4" role="application" aria-label="Interactive world map. Click a point to view its weather." />
        {mapError && <p role="status" className="mt-3 text-sm text-amber-100">{mapError}</p>}
        <p className="mt-3 text-xs leading-5 text-white/60">
          Weather is estimated for the selected coordinates. Map data © OpenStreetMap contributors.
          Mountain weather can vary with elevation and local conditions.
        </p>
      </div>
    </section>
  );
}
