/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Search, 
  MapPin, 
  Wind, 
  Droplets, 
  Sun,
  Moon, 
  Cloud, 
  CloudRain, 
  CloudLightning, 
  Snowflake, 
  Navigation,
  Thermometer,
  Eye,
  type LucideIcon,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { getWeatherData, type WeatherData } from './lib/weather';
import { cn } from './lib/utils';
import { format } from 'date-fns';

const WeatherIcon = ({ condition, className }: { condition: string; className?: string }) => {
  const cond = condition.toLowerCase();
  if (cond.includes('night')) return <Moon className={cn("text-slate-200", className)} />;
  if (cond.includes('sunny') || cond.includes('clear')) return <Sun className={cn("text-amber-400", className)} />;
  if (cond.includes('partly cloudy')) return <div className="relative"><Sun className="absolute -top-1 -right-1 w-1/2 h-1/2 text-amber-400" /><Cloud className={cn("text-slate-400", className)} /></div>;
  if (cond.includes('cloudy')) return <Cloud className={cn("text-slate-400", className)} />;
  if (cond.includes('rain')) return <CloudRain className={cn("text-blue-400", className)} />;
  if (cond.includes('storm')) return <CloudLightning className={cn("text-purple-400", className)} />;
  if (cond.includes('snow')) return <Snowflake className={cn("text-sky-200", className)} />;
  return <Cloud className={cn("text-slate-400", className)} />;
};

const ForecastCard = ({
  day,
  high,
  low,
  condition,
  precipitationProbability,
  uvIndex,
  index,
}: {
  day: string;
  high: number;
  low: number;
  condition: string;
  precipitationProbability: number | null;
  uvIndex: number;
  index: number;
}) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: index * 0.1 }}
    className="glass-card p-4 flex flex-col items-center justify-between min-w-[132px] flex-1 gap-2"
  >
    <span className="text-sm font-medium text-slate-300 uppercase tracking-wider">{day}</span>
    <WeatherIcon condition={condition} className="w-8 h-8 my-1" />
    <span className="text-sm text-center text-white/80">{condition}</span>
    <span className="text-lg font-bold">H: {Math.round(high)}°C</span>
    <span className="text-sm text-slate-300">L: {Math.round(low)}°C</span>
    <span className="text-xs text-sky-200">Rain: {precipitationProbability === null ? "—" : `${precipitationProbability}%`}</span>
    <span className="text-xs text-amber-200">UV max: {Math.round(uvIndex)}</span>
  </motion.div>
);

const DetailItem = ({ icon: Icon, label, value, unit }: { icon: LucideIcon; label: string; value: string | number; unit?: string }) => (
  <div className="flex items-center gap-3 p-4 glass-card">
    <div className="p-2 rounded-xl bg-white/5">
      <Icon className="w-5 h-5 text-slate-400" />
    </div>
    <div className="flex flex-col">
      <span className="text-xs text-slate-400 uppercase tracking-widest font-semibold">{label}</span>
      <span className="text-lg font-bold">
        {value}{unit}
      </span>
    </div>
  </div>
);


function WeatherMap({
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

export default function App() {
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  const fetchWeather = useCallback(async (location: string, lat?: number, lon?: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getWeatherData(location, lat, lon);
      setWeather(data);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : "Weather data could not be loaded. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const useKaudiaFallback = () => {
      setLocationNotice(
        "Current location was unavailable, so this page is showing the Kaudia Range fallback location. Use “Use my location” or search for a city to change it.",
      );
      fetchWeather(
        "Kaudia Range, Tehri Garhwal, Uttarakhand, India",
        30.411923,
        78.343227,
      );
    };

    if (!("geolocation" in navigator)) {
      useKaudiaFallback();
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocationNotice(null);
        fetchWeather(
          "Current Location",
          position.coords.latitude,
          position.coords.longitude,
        );
      },
      () => {
        useKaudiaFallback();
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 300000,
      },
    );
  }, [fetchWeather]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const query = search.trim();
    if (query) {
      setLocationNotice(null);
      fetchWeather(query);
    }
  };

  const handleUseMyLocation = () => {
    setError(null);
    setLocationNotice(null);
    setSearch("");

    if (!("geolocation" in navigator)) {
      setError("This browser does not support location detection. Search your area by name instead.");
      return;
    }

    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        fetchWeather(
          "Current Location",
          position.coords.latitude,
          position.coords.longitude,
        );
      },
      (locationError) => {
        setLoading(false);
        if (locationError.code === locationError.PERMISSION_DENIED) {
          setError("Location permission is blocked. Allow location access for this website in Chrome settings, then try again.");
        } else if (locationError.code === locationError.TIMEOUT) {
          setError("Finding your location took too long. Please try again or search your area by name.");
        } else {
          setError("Your location could not be detected. Turn on device location and try again.");
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 0,
      },
    );
  };

  const getGradientClass = () => {
    if (!weather) return 'weather-gradient-night';
    const cond = weather.condition.toLowerCase();
    if (cond.includes('storm')) return 'weather-gradient-storm';
    if (cond.includes('snow')) return 'weather-gradient-snow';
    if (cond.includes('rain')) return 'weather-gradient-rainy';
    if (cond.includes('fog')) return 'weather-gradient-foggy';
    if (cond.includes('night')) return 'weather-gradient-night';
    if (weather.windSpeed >= 30) return 'weather-gradient-windy';
    if (cond.includes('sunny') || cond.includes('clear')) return 'weather-gradient-sunny';
    if (cond.includes('cloudy')) return 'weather-gradient-cloudy';
    return 'weather-gradient-night';
  };

  return (
    <div className={cn(
      "weather-scene min-h-screen transition-colors duration-1000 flex flex-col items-center p-4 md:p-8",
      getGradientClass(),
      weather && weather.windSpeed >= 25 && "weather-windy",
    )}>
      <div className="weather-art" aria-hidden="true">
        <span className="scene-sun">☀</span>
        <span className="scene-cloud scene-cloud-one">☁</span>
        <span className="scene-cloud scene-cloud-two">☁</span>
        <span className="scene-rain" />
        <span className="scene-snow">❄　✦　❄　✦　❄</span>
        <span className="scene-wind">〰　〰　〰</span>
        <span className="scene-lightning">⚡</span>
        <span className="scene-fog" />
      </div>
      <div className="weather-surface relative z-10 w-full max-w-4xl space-y-8">
        {/* Header & Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <motion.div 
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3"
          >
            <div className="p-3 bg-white/20 backdrop-blur-xl rounded-2xl">
              <Navigation className="w-6 h-6 text-white fill-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight">Gadhwal Weather</h1>
              <p className="text-xs text-white/60 font-medium uppercase tracking-widest">Himalayan Weather Intelligence</p>
            </div>
          </motion.div>

          <div className="flex w-full md:w-auto flex-col sm:flex-row items-stretch gap-3">
            <form onSubmit={handleSearch} className="relative group w-full md:w-96">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search city..."
                aria-label="Search weather by city or place"
                className="w-full bg-white/10 backdrop-blur-xl border border-white/20 rounded-2xl py-3 pl-12 pr-4 outline-none focus:ring-2 focus:ring-white/30 transition-all placeholder:text-white/40"
              />
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-white/40 group-focus-within:text-white transition-colors" />
              <button
                type="submit"
                disabled={loading}
                aria-label="Search weather"
                title="Search weather"
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 bg-white/20 rounded-xl hover:bg-white/30 transition-colors disabled:opacity-50"
              >
                {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              </button>
            </form>
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 font-medium text-white hover:bg-white/20 transition-colors disabled:opacity-50 whitespace-nowrap"
              title="Use current GPS location"
            >
              <MapPin className="w-5 h-5" />
              <span>{loading ? "Loading..." : "Use my location"}</span>
            </button>
          </div>
        </div>

        {locationNotice && (
          <div role="status" className="rounded-2xl border border-amber-200/30 bg-amber-200/10 px-4 py-3 text-sm leading-6 text-amber-50">
            {locationNotice}
          </div>
        )}

        <AnimatePresence mode="wait">
          {loading && !weather ? (
            <motion.div 
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex flex-col items-center justify-center py-32 space-y-4"
            >
              <Loader2 className="w-12 h-12 animate-spin text-white/50" />
              <p className="text-white/50 font-medium animate-pulse">Gathering atmospheric data...</p>
            </motion.div>
          ) : error ? (
            <motion.div 
              key="error"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass-card p-12 text-center space-y-4"
              role="alert"
            >
              <div className="inline-flex p-4 bg-red-500/20 rounded-full">
                <CloudLightning className="w-8 h-8 text-red-400" />
              </div>
              <p className="text-xl font-semibold text-red-100">{error}</p>
              <button 
                onClick={() => fetchWeather("Pauri Garhwal")}
                className="px-6 py-2 bg-white/10 hover:bg-white/20 rounded-xl transition-colors"
              >
                Try Garhwal
              </button>
            </motion.div>
          ) : weather && (
            <motion.div
              key="content"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-8"
            >
              {/* Main Weather Card */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 glass-card p-8 md:p-12 relative overflow-hidden group">
                  <div className="relative z-10 space-y-8">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="flex items-start gap-2 text-white/60">
                          <MapPin className="w-4 h-4 mt-0.5 shrink-0" />
                          <span className="text-sm font-bold tracking-wide break-words">{weather.location}</span>
                        </div>
                        <h2 className="text-6xl md:text-8xl font-bold tracking-tighter">
                          {Math.round(weather.temperature)}°C
                        </h2>
                        <p className="text-xl md:text-2xl font-medium text-white/80">{weather.condition}</p>
                      </div>
                      <WeatherIcon condition={weather.condition} className="w-24 h-24 md:w-32 md:h-32 drop-shadow-2xl" />
                    </div>

                    <div className="flex flex-wrap gap-6 text-sm font-medium">
                      <div className="flex items-center gap-2 px-4 py-2 bg-white/10 rounded-full">
                        <Thermometer className="w-4 h-4 text-red-400" />
                        <span>High: {Math.round(weather.high)}°C</span>
                      </div>
                      <div className="flex items-center gap-2 px-4 py-2 bg-white/10 rounded-full">
                        <Thermometer className="w-4 h-4 text-blue-400" />
                        <span>Low: {Math.round(weather.low)}°C</span>
                      </div>
                      <div className="flex flex-col gap-1 px-4 py-2 bg-white/10 rounded-2xl">
                        <span className="text-white/80">
                          {format(new Date(`${weather.updatedAt.slice(0, 10)}T12:00:00`), 'EEEE, d MMM')}
                        </span>
                        <span className="text-xs text-white/50">
                          Local time: {weather.updatedAt.includes("T") ? weather.updatedAt.split("T")[1].slice(0, 5) : "—"} · {weather.timezone}
                        </span>
                      </div>
                    </div>

                    <div className="pt-6 border-t border-white/10 space-y-3">
                      <p className="text-lg text-white/90 leading-relaxed max-w-2xl">
                        {weather.summary}
                      </p>
                      {(weather.sunrise || weather.sunset) && (
                        <p className="text-sm text-white/60">
                          {weather.sunrise ? `Sunrise: ${weather.sunrise.split("T")[1]?.slice(0, 5) ?? "—"}` : "Sunrise: —"}
                          {" · "}
                          {weather.sunset ? `Sunset: ${weather.sunset.split("T")[1]?.slice(0, 5) ?? "—"}` : "Sunset: —"}
                          {" · "}
                          local time
                        </p>
                      )}
                    </div>
                  </div>
                  
                  {/* Decorative element */}
                  <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-white/5 rounded-full blur-3xl group-hover:bg-white/10 transition-colors duration-700" />
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-1 gap-4">
                  <DetailItem icon={Droplets} label="Humidity" value={weather.humidity} unit="%" />
                  <DetailItem icon={Wind} label="Wind Speed" value={weather.windSpeed} unit=" km/h" />
                  <DetailItem icon={Thermometer} label="Feels Like" value={Math.round(weather.feelsLike)} unit="°C" />
                  <DetailItem icon={CloudRain} label="Precipitation" value={weather.precipitation.toFixed(1)} unit=" mm" />
                  <DetailItem icon={Sun} label="Daily Max UV" value={weather.uvIndex} />
                  <DetailItem icon={Eye} label="Visibility" value={weather.visibility} />
                </div>
              </div>

              {/* Forecast */}
              <div className="space-y-4">
                <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-white/60 ml-1">5-Day Forecast</h3>
                <div className="flex gap-4 overflow-x-auto pb-4 no-scrollbar">
                  {weather.forecast.map((f, i) => (
                    <ForecastCard key={i} {...f} index={i} />
                  ))}
                </div>
              </div>
              <WeatherMap
                latitude={weather.latitude}
                longitude={weather.longitude}
                location={weather.location}
                onSelect={(latitude, longitude) => {
                  setLocationNotice(null);
                  setSearch("");
                  fetchWeather("Map Selection", latitude, longitude);
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>

        <footer className="pt-12 pb-8 text-center space-y-4">
          <p className="mx-auto max-w-2xl text-sm leading-6 text-white/60">
            Check local weather for Gadhwal and Tehri Garhwal, Uttarakhand, or search for another city in India.
            View current temperature, humidity, wind speed, UV index, visibility, and a five-day forecast in one simple dashboard.
          </p>
          <p className="text-xs text-white/30 font-medium uppercase tracking-[0.2em]">
            Weather data by <a href="https://open-meteo.com/" target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-white/60">Open-Meteo</a> · Location names © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="underline underline-offset-4 hover:text-white/60">OpenStreetMap contributors</a>
          </p>
        </footer>
      </div>
    </div>
  );
}
