import { motion } from "motion/react";
import { WeatherIcon } from "./WeatherIcon";

export const ForecastCard = ({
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
