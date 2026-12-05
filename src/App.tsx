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
  RefreshCw,
  Loader2,
  AlertTriangle,
  Info,
  AlertOctagon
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

const AlertItem = ({ title, severity, description }: { title: string; severity: string; description: string }) => {
  const getSeverityStyles = () => {
    switch (severity) {
      case 'Extreme': return { bg: 'bg-red-500/20', border: 'border-red-500/50', text: 'text-red-400', icon: AlertOctagon };
      case 'High': return { bg: 'bg-orange-500/20', border: 'border-orange-500/50', text: 'text-orange-400', icon: AlertTriangle };
      case 'Moderate': return { bg: 'bg-amber-500/20', border: 'border-amber-500/50', text: 'text-amber-400', icon: AlertTriangle };
      default: return { bg: 'bg-blue-500/20', border: 'border-blue-500/50', text: 'text-blue-400', icon: Info };
    }
  };

  const styles = getSeverityStyles();
  const Icon = styles.icon;

  return (
    <motion.div 
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className={cn("p-4 rounded-2xl border flex gap-4", styles.bg, styles.border)}
    >
      <div className={cn("p-2 rounded-xl h-fit", styles.bg)}>
        <Icon className={cn("w-6 h-6", styles.text)} />
      </div>
      <div className="space-y-1">
        <div className="flex items-center gap-2">
          <span className={cn("text-xs font-bold uppercase tracking-widest", styles.text)}>{severity} Alert</span>
          <h4 className="font-bold text-white">{title}</h4>
        </div>
        <p className="text-sm text-white/70 leading-relaxed">{description}</p>
      </div>
    </motion.div>
  );
};

const ForecastCard = ({ day, temp, condition, index }: { day: string; temp: number; condition: string; index: number }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    transition={{ delay: index * 0.1 }}
    className="glass-card p-4 flex flex-col items-center justify-between min-w-[100px] flex-1"
  >
    <span className="text-sm font-medium text-slate-400 uppercase tracking-wider">{day}</span>
    <WeatherIcon condition={condition} className="w-8 h-8 my-3" />
    <span className="text-xl font-bold">{Math.round(temp)}°</span>
  </motion.div>
);

const DetailItem = ({ icon: Icon, label, value, unit }: { icon: any; label: string; value: string | number; unit?: string }) => (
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

export default function App() {
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [weather, setWeather] = useState<WeatherData | null>(null);
  const [error, setError] = useState<string | null>(null);

  const fetchWeather = useCallback(async (location: string, lat?: number, lon?: number) => {
    setLoading(true);
    setError(null);
    try {
      const data = await getWeatherData(location, lat, lon);
      setWeather(data);
    } catch (err) {
      console.error(err);
      setError('Failed to fetch weather data. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const useKaudiaFallback = () => {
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
    if (search.trim()) {
      fetchWeather(search);
    }
  };

  const handleUseMyLocation = () => {
    setError(null);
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
    if (cond.includes('night')) return 'weather-gradient-night';
    if (cond.includes('sunny') || cond.includes('clear')) return 'weather-gradient-sunny';
    if (cond.includes('rain') || cond.includes('storm')) return 'weather-gradient-rainy';
    if (cond.includes('cloudy')) return 'weather-gradient-cloudy';
    return 'weather-gradient-night';
  };

  return (
    <div className={cn("min-h-screen transition-colors duration-1000 flex flex-col items-center p-4 md:p-8", getGradientClass())}>
      <div className="w-full max-w-4xl space-y-8">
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
              {/* Alerts Section */}
              {weather.alerts && weather.alerts.length > 0 && (
                <div className="space-y-4">
                  <h3 className="text-sm font-bold uppercase tracking-[0.2em] text-white/60 ml-1">Weather Alerts</h3>
                  <div className="grid grid-cols-1 gap-4">
                    {weather.alerts.map((alert, i) => (
                      <AlertItem key={i} {...alert} />
                    ))}
                  </div>
                </div>
              )}

              {/* Main Weather Card */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 glass-card p-8 md:p-12 relative overflow-hidden group">
                  <div className="relative z-10 space-y-8">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 text-white/60">
                          <MapPin className="w-4 h-4" />
                          <span className="text-sm font-bold uppercase tracking-widest">{weather.location}</span>
                        </div>
                        <h2 className="text-6xl md:text-8xl font-bold tracking-tighter">
                          {Math.round(weather.temperature)}°
                        </h2>
                        <p className="text-xl md:text-2xl font-medium text-white/80">{weather.condition}</p>
                      </div>
                      <WeatherIcon condition={weather.condition} className="w-24 h-24 md:w-32 md:h-32 drop-shadow-2xl" />
                    </div>

                    <div className="flex flex-wrap gap-6 text-sm font-medium">
                      <div className="flex items-center gap-2 px-4 py-2 bg-white/10 rounded-full">
                        <Thermometer className="w-4 h-4 text-red-400" />
                        <span>H: {Math.round(weather.high)}°</span>
                      </div>
                      <div className="flex items-center gap-2 px-4 py-2 bg-white/10 rounded-full">
                        <Thermometer className="w-4 h-4 text-blue-400" />
                        <span>L: {Math.round(weather.low)}°</span>
                      </div>
                      <div className="flex items-center gap-2 px-4 py-2 bg-white/10 rounded-full">
                        <span className="text-white/60">{format(new Date(), 'EEEE, d MMM')}</span>
                      </div>
                    </div>

                    <div className="pt-8 border-t border-white/10">
                      <p className="text-lg italic text-white/90 leading-relaxed max-w-2xl">
                        "{weather.summary}"
                      </p>
                    </div>
                  </div>
                  
                  {/* Decorative element */}
                  <div className="absolute -bottom-24 -right-24 w-64 h-64 bg-white/5 rounded-full blur-3xl group-hover:bg-white/10 transition-colors duration-700" />
                </div>

                {/* Details Grid */}
                <div className="grid grid-cols-2 lg:grid-cols-1 gap-4">
                  <DetailItem icon={Droplets} label="Humidity" value={weather.humidity} unit="%" />
                  <DetailItem icon={Wind} label="Wind Speed" value={weather.windSpeed} unit=" km/h" />
                  <DetailItem icon={Sun} label="UV Index" value={weather.uvIndex} />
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
