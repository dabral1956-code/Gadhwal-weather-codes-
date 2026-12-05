import { Cloud, CloudRain, CloudLightning, Moon, Snowflake, Sun } from "lucide-react";
import { cn } from "../lib/utils";

export const WeatherIcon = ({ condition, className }: { condition: string; className?: string }) => {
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
