/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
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
import { WeatherIcon } from './components/WeatherIcon';
import { ForecastCard } from './components/ForecastCard';
import { DetailItem } from './components/DetailItem';
import { WeatherMap } from './components/WeatherMap';

export default function App() {
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);
  const [locationPrompt, setLocationPrompt] = useState<"ask" | "blocked" | "unsupported" | null>(null);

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

  const useKaudiaFallback = useCallback((notice?: string) => {
    setLocationNotice(
      notice ??
        "Current location was unavailable, so this page is showing the Kaudia Range fallback. You can search for a place or enable location access.",
    );
    fetchWeather("Kaudia Range, Tehri Garhwal, Uttarakhand, India", 30.411923, 78.343227);
  }, [fetchWeather]);

  const requestMyLocation = useCallback(() => {
    setError(null);
    setSearch("");

    if (!("geolocation" in navigator)) {
      setLoading(false);
      setLocationPrompt("unsupported");
      return;
    }

    setLocationPrompt(null);
    setLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocationPrompt(null);
        setLocationNotice(null);
        fetchWeather("Current Location", position.coords.latitude, position.coords.longitude);
      },
      (locationError) => {
        setLoading(false);
        setError(null);
        if (locationError.code === locationError.PERMISSION_DENIED) {
          setLocationPrompt("blocked");
          useKaudiaFallback(
            "Chrome has blocked location access. Follow the steps in the popup to allow it, then tap retry.",
          );
        } else if (locationError.code === locationError.TIMEOUT) {
          setLocationPrompt("ask");
          useKaudiaFallback(
            "Your exact location took too long to load. Check device location and try again.",
          );
        } else {
          setLocationPrompt("ask");
          useKaudiaFallback(
            "Your browser could not find your location. Check device location and try again.",
          );
        }
      },
      {
        enableHighAccuracy: false,
        timeout: 20000,
        maximumAge: 60000,
      },
    );
  }, [fetchWeather, useKaudiaFallback]);

  useEffect(() => {
    let active = true;

    const initialiseLocation = async () => {
      if (!("geolocation" in navigator)) {
        setLocationPrompt("unsupported");
        useKaudiaFallback("This browser does not support GPS location. Search for your place by name instead.");
        return;
      }

      let permissionState: PermissionState | undefined;
      try {
        if (navigator.permissions?.query) {
          const permission = await navigator.permissions.query({ name: "geolocation" });
          permissionState = permission.state;
        }
      } catch {
        // Some browsers do not expose the Permissions API; offer the location prompt instead.
      }

      if (!active) return;

      if (permissionState === "granted") {
        requestMyLocation();
        return;
      }

      setLocationPrompt(permissionState === "denied" ? "blocked" : "ask");
      useKaudiaFallback(
        permissionState === "denied"
          ? "Location access is blocked in your browser. Follow the popup instructions to enable it."
          : undefined,
      );
    };

    void initialiseLocation();
    return () => {
      active = false;
    };
  }, [requestMyLocation, useKaudiaFallback]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const query = search.trim();
    if (query) {
      setLocationNotice(null);
      setLocationPrompt(null);
      fetchWeather(query);
    }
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
              onClick={requestMyLocation}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-2xl border border-white/20 bg-white/10 px-4 py-3 font-medium text-white hover:bg-white/20 transition-colors disabled:opacity-50 whitespace-nowrap"
              title="Use current GPS location"
            >
              <MapPin className="w-5 h-5" />
              <span>{loading ? "Loading..." : "Use my location"}</span>
            </button>
          </div>
        </div>

        {locationPrompt && (
          <div className="location-modal-backdrop">
            <section className="location-modal-card" role="dialog" aria-modal="true" aria-labelledby="location-modal-title">
              <div className="location-modal-icon">
                <MapPin className="h-7 w-7" />
              </div>
              <h2 id="location-modal-title">
                {locationPrompt === "blocked"
                  ? "Turn on location access"
                  : locationPrompt === "unsupported"
                    ? "Location is not supported"
                    : "Get weather for your location"}
              </h2>
              {locationPrompt === "blocked" ? (
                <div className="location-modal-copy">
                  <p>Chrome has blocked this website from seeing your location. Turn it on in these steps:</p>
                  <ol>
                    <li>Click the site settings icon to the left of the website address.</li>
                    <li>Open <strong>Site settings → Location → Allow</strong>.</li>
                    <li>Return here and tap <strong>Retry location</strong>.</li>
                  </ol>
                </div>
              ) : locationPrompt === "unsupported" ? (
                <p className="location-modal-copy">This browser cannot share GPS location. Search your village or town by name instead.</p>
              ) : (
                <p className="location-modal-copy">Allow your browser to share your location to get weather for where you are, instead of the Kaudia Range fallback.</p>
              )}
              {locationPrompt !== "unsupported" && (
                <button
                  type="button"
                  onClick={requestMyLocation}
                  disabled={loading}
                  className="location-modal-primary"
                >
                  {loading ? "Finding location…" : locationPrompt === "blocked" ? "Retry location" : "Allow my location"}
                </button>
              )}
              <button
                type="button"
                className="location-modal-secondary"
                onClick={() => {
                  setLocationPrompt(null);
                  window.setTimeout(() => {
                    document.querySelector<HTMLInputElement>('input[aria-label="Search weather by city or place"]')?.focus();
                  }, 0);
                }}
              >
                Search for a place instead
              </button>
            </section>
          </div>
        )}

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
