import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatUtcDay } from "../../lib/dateRange.js";
import { formatExact, formatTokens } from "../../lib/usageFormat.js";

export const CHART_COLORS = {
  teal: "#2dd4bf",
  sky: "#38bdf8",
  violet: "#a78bfa",
  indigo: "#818cf8",
  amber: "#fbbf24",
  emerald: "#34d399",
  rose: "#fb7185",
  slate: "#64748b",
};

const tooltipStyle = {
  backgroundColor: "#111827",
  border: "1px solid rgba(255,255,255,0.12)",
  borderRadius: 12,
  color: "#e2e8f0",
  fontSize: 12,
  boxShadow: "0 18px 40px rgba(0,0,0,0.45)",
};

const axisProps = {
  tick: { fill: "#64748b", fontSize: 11 },
  axisLine: { stroke: "rgba(255,255,255,0.08)" },
  tickLine: false,
};

function dayTick(value) {
  if (!value) return "";
  try {
    return formatUtcDay(value);
  } catch {
    return value;
  }
}

function ChartTooltip({ active, payload, label, tokenValues = false }) {
  if (!active || !payload?.length) return null;
  return (
    <div style={tooltipStyle} className="px-3 py-2">
      <p className="mb-1 font-medium text-slate-200">{dayTick(label)}</p>
      {payload.map((item) => (
        <p key={item.dataKey} className="flex items-center gap-2 py-0.5 tabular-nums" style={{ color: item.color || item.payload?.fill }}>
          <span className="h-2 w-2 rounded-full" style={{ backgroundColor: item.color || item.payload?.fill }} />
          <span className="text-slate-400">{item.name}:</span>
          <span className="font-semibold text-white">{tokenValues ? formatExact(item.value) : formatExact(item.value)}</span>
        </p>
      ))}
    </div>
  );
}

export function UserGrowthChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <ComposedChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -14 }}>
        <CartesianGrid stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="date" tickFormatter={dayTick} {...axisProps} minTickGap={28} />
        <YAxis allowDecimals={false} {...axisProps} />
        <Tooltip content={<ChartTooltip />} cursor={{ fill: "rgba(255,255,255,0.04)" }} />
        <Legend wrapperStyle={{ fontSize: 12, color: "#94a3b8" }} />
        <Bar dataKey="newUsers" name="New users" fill={CHART_COLORS.teal} radius={[5, 5, 0, 0]} maxBarSize={22} />
        <Line type="monotone" dataKey="activeUsers" name="Active users" stroke={CHART_COLORS.sky} strokeWidth={2.5} dot={false} activeDot={{ r: 4 }} />
      </ComposedChart>
    </ResponsiveContainer>
  );
}

export function ActivityChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: -14 }}>
        <defs>
          <linearGradient id="adminStarted" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={CHART_COLORS.violet} stopOpacity={0.35} />
            <stop offset="100%" stopColor={CHART_COLORS.violet} stopOpacity={0.02} />
          </linearGradient>
          <linearGradient id="adminCompleted" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={CHART_COLORS.emerald} stopOpacity={0.35} />
            <stop offset="100%" stopColor={CHART_COLORS.emerald} stopOpacity={0.02} />
          </linearGradient>
          <linearGradient id="adminJobs" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={CHART_COLORS.amber} stopOpacity={0.3} />
            <stop offset="100%" stopColor={CHART_COLORS.amber} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="date" tickFormatter={dayTick} {...axisProps} minTickGap={28} />
        <YAxis allowDecimals={false} {...axisProps} />
        <Tooltip content={<ChartTooltip />} cursor={{ stroke: "rgba(255,255,255,0.15)" }} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Area type="monotone" dataKey="interviewsStarted" name="Interviews started" stroke={CHART_COLORS.violet} fill="url(#adminStarted)" strokeWidth={2} />
        <Area type="monotone" dataKey="interviewsCompleted" name="Interviews completed" stroke={CHART_COLORS.emerald} fill="url(#adminCompleted)" strokeWidth={2} />
        <Area type="monotone" dataKey="appliedJobs" name="Applied jobs" stroke={CHART_COLORS.amber} fill="url(#adminJobs)" strokeWidth={2} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function TokenChart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={260}>
      <AreaChart data={data} margin={{ top: 4, right: 4, bottom: 0, left: 2 }}>
        <defs>
          <linearGradient id="adminTokens" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={CHART_COLORS.indigo} stopOpacity={0.4} />
            <stop offset="100%" stopColor={CHART_COLORS.indigo} stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="rgba(148,163,184,0.12)" strokeDasharray="3 3" vertical={false} />
        <XAxis dataKey="date" tickFormatter={dayTick} {...axisProps} minTickGap={28} />
        <YAxis tickFormatter={(value) => formatTokens(value)} {...axisProps} width={48} />
        <Tooltip content={<ChartTooltip tokenValues />} cursor={{ stroke: "rgba(255,255,255,0.15)" }} />
        <Area type="monotone" dataKey="totalTokens" name="Total tokens" stroke={CHART_COLORS.indigo} fill="url(#adminTokens)" strokeWidth={2.5} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function BreakdownBars({ rows, emptyMessage = "Nothing yet." }) {
  const max = Math.max(1, ...rows.map((row) => row.tokens || 0));
  if (!rows.length) return <p className="py-6 text-center text-sm text-slate-500">{emptyMessage}</p>;
  return (
    <ul className="space-y-3.5">
      {rows.slice(0, 7).map((row, index) => (
        <li key={row.id || row.label}>
          <div className="flex items-baseline justify-between gap-3 text-xs">
            <span className="min-w-0 truncate text-slate-200" title={row.label}>{row.label}</span>
            <span className="shrink-0 tabular-nums text-slate-300" title={`${formatExact(row.tokens)} tokens`}>
              {formatTokens(row.tokens)}
              <span className="ml-1.5 text-slate-500">{formatExact(row.requests)} req</span>
            </span>
          </div>
          <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full transition-all"
              style={{
                width: `${Math.max(3, ((row.tokens || 0) / max) * 100)}%`,
                backgroundColor: [CHART_COLORS.indigo, CHART_COLORS.teal, CHART_COLORS.sky, CHART_COLORS.violet, CHART_COLORS.amber, CHART_COLORS.emerald, CHART_COLORS.rose][index % 7],
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export function StatusDonut({ data, centerValue, centerLabel }) {
  const total = data.reduce((sum, item) => sum + (item.value || 0), 0);
  if (!total) return <p className="flex h-[220px] items-center justify-center text-sm text-slate-500">No data in this period yet.</p>;
  return (
    <div>
      <div className="relative mx-auto h-[190px] max-w-[260px]">
        <ResponsiveContainer width="100%" height="100%">
          <PieChart>
            <Pie data={data} dataKey="value" nameKey="label" innerRadius={62} outerRadius={86} paddingAngle={3} stroke="rgba(15,23,42,0.9)" strokeWidth={2}>
              {data.map((item) => (
                <Cell key={item.label} fill={item.color} />
              ))}
            </Pie>
            <Tooltip content={<ChartTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <p className="text-2xl font-semibold tabular-nums text-white">{centerValue}</p>
          <p className="mt-0.5 text-[10px] font-medium uppercase tracking-[0.14em] text-slate-500">{centerLabel}</p>
        </div>
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-2">
        {data.map((item) => (
          <li key={item.label} className="flex items-center justify-between gap-2 rounded-lg bg-white/[0.03] px-2.5 py-2 text-xs">
            <span className="flex min-w-0 items-center gap-1.5 text-slate-300">
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: item.color }} />
              <span className="truncate">{item.label}</span>
            </span>
            <span className="shrink-0 font-semibold tabular-nums text-white">{formatExact(item.value)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
