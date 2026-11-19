import { useEffect, useMemo, useState } from "react";
import {
  Activity,
  Briefcase,
  ClipboardList,
  Coins,
  Percent,
  Sparkles,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import { getAdminStats } from "../lib/api.js";
import { formatUtcDay, rangeCaption } from "../lib/dateRange.js";
import { featureLabel, formatExact, formatTokens } from "../lib/usageFormat.js";
import PageFrame from "../components/layout/PageFrame.jsx";
import RangeFilter from "../components/dashboard/RangeFilter.jsx";
import AdminKpiCard from "../components/admin/AdminKpiCard.jsx";
import AdminChartCard from "../components/admin/AdminChartCard.jsx";
import {
  ActivityChart,
  BreakdownBars,
  CHART_COLORS,
  StatusDonut,
  TokenChart,
  UserGrowthChart,
} from "../components/admin/AdminDashboardCharts.jsx";

function formatRangeLabel(data, selection) {
  if (!data) return "How people are using JobReady";
  if (data.range === "all" || (!data.rangeStart && !data.rangeEnd)) return "All time · How people are using JobReady";
  if (data.range === "custom") return `${rangeCaption(selection)} · How people are using JobReady`;
  const opts = { month: "short", day: "numeric", year: "numeric" };
  const start = data.rangeStart ? new Date(data.rangeStart).toLocaleDateString(undefined, opts) : "…";
  const endDate = data.rangeEnd ? new Date(new Date(data.rangeEnd).getTime() - 1) : null;
  const end = endDate ? endDate.toLocaleDateString(undefined, opts) : "now";
  return `${start} – ${end}`;
}

function sumSeries(series, keys) {
  return (series || []).reduce((sum, row) => sum + keys.reduce((inner, key) => inner + (Number(row[key]) || 0), 0), 0);
}

export default function AdminDashboard() {
  const [selection, setSelection] = useState({ range: "this_week", from: "", to: "" });
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let cancelled = false;
    if (data) setRefreshing(true);
    else setLoading(true);
    setError("");
    getAdminStats(selection)
      .then((payload) => {
        if (!cancelled) setData(payload);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Could not load admin stats.");
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
          setRefreshing(false);
        }
      });
    return () => {
      cancelled = true;
    };
    // Only refetch when the selected range changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selection]);

  const tokenDaily = useMemo(() => {
    const byDay = new Map();
    for (const row of data?.tokens?.daily || []) {
      const existing = byDay.get(row.date) || { date: row.date, totalTokens: 0, requests: 0 };
      existing.totalTokens += Number(row.totalTokens) || 0;
      existing.requests += Number(row.requests) || 0;
      byDay.set(row.date, existing);
    }
    return [...byDay.values()].sort((a, b) => a.date.localeCompare(b.date));
  }, [data]);

  const summary = data?.summary;
  const previous = data?.previous;
  const totals = data?.tokens?.totals;
  const previousTotals = data?.tokens?.previousTotals;
  const series = data?.series || [];

  const completionRate = summary?.interviewsStarted
    ? Math.min(100, Math.round((summary.interviewsCompleted / summary.interviewsStarted) * 100))
    : 0;
  const previousCompletionRate = previous?.interviewsStarted
    ? Math.min(100, Math.round((previous.interviewsCompleted / previous.interviewsStarted) * 100))
    : previous
      ? 0
      : null;

  const isEmptySeries = sumSeries(series, ["newUsers", "activeUsers", "interviewsStarted", "interviewsCompleted", "appliedJobs"]) === 0;
  const isEmptyActivity = sumSeries(series, ["interviewsStarted", "interviewsCompleted", "appliedJobs"]) === 0;
  const isEmptyTokens = tokenDaily.reduce((sum, row) => sum + row.totalTokens, 0) === 0;

  const interviewDonut = [
    { label: "Created", value: data?.breakdowns?.interviewsByStatus?.created || 0, color: CHART_COLORS.sky },
    { label: "In progress", value: data?.breakdowns?.interviewsByStatus?.in_progress || 0, color: CHART_COLORS.amber },
    { label: "Completed", value: data?.breakdowns?.interviewsByStatus?.completed || 0, color: CHART_COLORS.emerald },
  ];
  const jobDonut = [
    { label: "Applied", value: data?.breakdowns?.jobsByStatus?.applied || 0, color: CHART_COLORS.sky },
    { label: "Interviewed", value: data?.breakdowns?.jobsByStatus?.interviewed || 0, color: CHART_COLORS.amber },
    { label: "Offered", value: data?.breakdowns?.jobsByStatus?.offered || 0, color: CHART_COLORS.emerald },
    { label: "Rejected", value: data?.breakdowns?.jobsByStatus?.rejected || 0, color: CHART_COLORS.rose },
  ];
  const interviewTotal = interviewDonut.reduce((sum, item) => sum + item.value, 0);
  const donutCompletion = interviewTotal ? Math.round(((data?.breakdowns?.interviewsByStatus?.completed || 0) / interviewTotal) * 100) : 0;

  return (
    <div className="min-h-full">
      <PageFrame className="flex flex-col gap-5">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-white">Admin dashboard</h1>
              {refreshing && <span className="rounded-full bg-white/[0.06] px-2 py-0.5 text-[11px] font-medium text-slate-400">Updating…</span>}
            </div>
            <p className="mt-1 text-xs text-slate-500">{formatRangeLabel(data, selection)}</p>
          </div>
          <RangeFilter value={selection} onChange={setSelection} />
        </header>

        {error && (
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</div>
        )}

        {loading && !data && <LoadingSkeleton />}

        {!loading && data && summary && totals && (
          <div className={`flex flex-col gap-5 transition-opacity ${refreshing ? "opacity-70" : "opacity-100"}`}>
            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Key metrics">
              <AdminKpiCard icon={Users} label="Total users" value={formatExact(summary.totalUsers)} hint="All registered accounts" previous={previous?.totalUsers} accent="text-teal-300" />
              <AdminKpiCard icon={UserPlus} label="New users" value={formatExact(summary.newUsers)} hint={`Joined · ${rangeCaption(selection)}`} previous={previous?.newUsers} accent="text-emerald-300" />
              <AdminKpiCard icon={UserCheck} label="Active users" value={formatExact(summary.activeUsers)} hint="Interview or job activity" previous={previous?.activeUsers} accent="text-sky-300" />
              <AdminKpiCard icon={Activity} label="Completion rate" value={`${completionRate}%`} deltaValue={completionRate} hint="Completed vs started interviews" previous={previousCompletionRate} accent="text-violet-300" />
              <AdminKpiCard icon={ClipboardList} label="Interviews started" value={formatExact(summary.interviewsStarted)} hint={`${formatExact(summary.interviewsCompleted)} completed`} previous={previous?.interviewsStarted} accent="text-violet-300" />
              <AdminKpiCard icon={Sparkles} label="Interviews completed" value={formatExact(summary.interviewsCompleted)} hint="Finished sessions" previous={previous?.interviewsCompleted} accent="text-emerald-300" />
              <AdminKpiCard icon={Briefcase} label="Applied jobs" value={formatExact(summary.appliedJobs)} hint="Saved across all users" previous={previous?.appliedJobs} accent="text-amber-300" />
              <AdminKpiCard
                icon={Coins}
                label="Total tokens"
                value={formatTokens(totals.totalTokens)}
                hint={`${formatExact(totals.totalTokens)} tokens · ${formatExact(totals.requests)} requests`}
                previous={previousTotals?.totalTokens}
                neutralDelta
                accent="text-indigo-300"
              />
            </section>

            <section className="grid gap-3 xl:grid-cols-2">
              <AdminChartCard
                title="User growth"
                subtitle={data.bucket === "week" ? "New signups and distinct active users per week" : "New signups and distinct active users per day"}
                empty={isEmptySeries}
              >
                <UserGrowthChart data={series} />
              </AdminChartCard>
              <AdminChartCard title="Platform activity" subtitle="Interviews and saved jobs over time" empty={isEmptyActivity}>
                <ActivityChart data={series} />
              </AdminChartCard>
            </section>

            <AdminChartCard
              title="Total token usage"
              subtitle="Combined LLM tokens across all users, models, and tasks"
              empty={isEmptyTokens}
              emptyMessage="No token usage in this period yet."
            >
              <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                <MiniStat label="Total tokens" value={formatTokens(totals.totalTokens)} detail={formatExact(totals.totalTokens)} />
                <MiniStat label="Input tokens" value={formatTokens(totals.inputTokens)} detail={`${formatExact(totals.cachedInputTokens)} cached`} />
                <MiniStat label="Output tokens" value={formatTokens(totals.outputTokens)} detail={`${formatExact(totals.reasoningTokens)} reasoning`} />
                <MiniStat label="Requests" value={formatExact(totals.requests)} detail={`${formatExact(totals.succeeded)} succeeded · ${formatExact(totals.failed)} failed`} />
              </div>
              <TokenChart data={tokenDaily} />
              <div className="mt-5 grid gap-5 border-t border-white/[0.06] pt-5 lg:grid-cols-2">
                <div>
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">By model</h3>
                  <BreakdownBars rows={(data.tokens.byModel || []).map((row) => ({ id: row.model, label: row.model, tokens: row.totalTokens, requests: row.requests }))} />
                </div>
                <div>
                  <h3 className="mb-3 text-xs font-semibold uppercase tracking-[0.12em] text-slate-400">By task</h3>
                  <BreakdownBars rows={(data.tokens.byFeature || []).map((row) => ({ id: row.feature, label: featureLabel(row.feature), tokens: row.totalTokens, requests: row.requests }))} />
                </div>
              </div>
            </AdminChartCard>

            <section className="grid gap-3 lg:grid-cols-2">
              <AdminChartCard title="Interview status" subtitle="Interviews created in this period, by current status">
                <StatusDonut data={interviewDonut} centerValue={`${donutCompletion}%`} centerLabel="Completed" />
              </AdminChartCard>
              <AdminChartCard title="Job pipeline" subtitle="Jobs saved in this period, by current status">
                <StatusDonut
                  data={jobDonut}
                  centerValue={formatExact(jobDonut.reduce((sum, item) => sum + item.value, 0))}
                  centerLabel="Jobs"
                />
              </AdminChartCard>
            </section>

            <p className="flex items-center gap-1.5 px-1 text-[11px] text-slate-600">
              <Percent className="h-3 w-3" />
              Percentage chips compare the selected period with the previous equal-length period. They are hidden for All time.
              {series[0]?.date && <> Series starts {formatUtcDay(series[0].date, true)}.</>}
            </p>
          </div>
        )}
      </PageFrame>
    </div>
  );
}

function MiniStat({ label, value, detail }) {
  return (
    <div className="rounded-xl bg-slate-900/60 px-3.5 py-3">
      <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1.5 text-xl font-semibold tabular-nums tracking-tight text-white">{value}</p>
      <p className="mt-0.5 truncate text-[11px] tabular-nums text-slate-500" title={detail}>{detail}</p>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="flex animate-pulse flex-col gap-5" aria-label="Loading dashboard">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="h-[6.5rem] rounded-2xl border border-white/10 bg-white/[0.04]" />
        ))}
      </div>
      <div className="grid gap-3 xl:grid-cols-2">
        <div className="h-80 rounded-2xl border border-white/10 bg-white/[0.03]" />
        <div className="h-80 rounded-2xl border border-white/10 bg-white/[0.03]" />
      </div>
      <div className="h-96 rounded-2xl border border-white/10 bg-white/[0.03]" />
      <div className="grid gap-3 lg:grid-cols-2">
        <div className="h-80 rounded-2xl border border-white/10 bg-white/[0.03]" />
        <div className="h-80 rounded-2xl border border-white/10 bg-white/[0.03]" />
      </div>
    </div>
  );
}
