import type { LucideIcon } from "lucide-react";

export const DetailItem = ({ icon: Icon, label, value, unit }: { icon: LucideIcon; label: string; value: string | number; unit?: string }) => (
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
