import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";

export function deltaInfo(current, previous) {
  if (previous == null) return null;
  const curr = Number(current) || 0;
  const prev = Number(previous) || 0;
  if (prev === 0) {
    if (curr === 0) return { label: "0%", direction: "flat" };
    return { label: "New", direction: "up" };
  }
  const pct = ((curr - prev) / prev) * 100;
  if (Math.abs(pct) < 0.5) return { label: "0%", direction: "flat" };
  return {
    label: `${pct > 0 ? "+" : ""}${pct.toFixed(Math.abs(pct) >= 100 ? 0 : 1)}%`,
    direction: pct > 0 ? "up" : "down",
  };
}

export default function AdminKpiCard({ icon: Icon, label, value, hint, previous, deltaValue, neutralDelta = false, accent = "text-teal-300" }) {
  const delta = deltaInfo(deltaValue ?? value, previous);
  const DeltaIcon = delta?.direction === "down" ? ArrowDownRight : delta?.direction === "flat" ? Minus : ArrowUpRight;
  const deltaClass = !delta || neutralDelta || delta.direction === "flat"
    ? "bg-white/[0.06] text-slate-400"
    : delta.direction === "up"
      ? "bg-emerald-500/15 text-emerald-300"
      : "bg-rose-500/15 text-rose-300";

  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-4 transition hover:border-white/20 hover:bg-white/[0.05]">
      <div className="flex items-start justify-between gap-2">
        <p className="flex min-w-0 items-center gap-1.5 text-[11px] font-medium leading-tight text-slate-400 sm:gap-2 sm:text-xs">
          <Icon className={`h-4 w-4 shrink-0 ${accent}`} />
          <span>{label}</span>
        </p>
        {delta && (
          <span className={`inline-flex shrink-0 items-center gap-0.5 rounded-full px-1 py-0.5 text-[10px] font-semibold tabular-nums sm:px-1.5 sm:text-[11px] ${deltaClass}`} title="Change vs previous period">
            <DeltaIcon className="h-3 w-3" />
            {delta.label}
          </span>
        )}
      </div>
      <p className="mt-2.5 text-[1.7rem] font-semibold leading-none tabular-nums tracking-tight text-white">{value}</p>
      <p className="mt-2 text-[11px] leading-snug text-slate-500 sm:text-xs" title={hint}>{hint}</p>
    </div>
  );
}
