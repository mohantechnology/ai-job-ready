import { useEffect, useMemo, useState } from "react";
import { getAdminModelUsage } from "../../lib/api.js";
import { featureLabel, formatExact, formatTokens } from "../../lib/usageFormat.js";
import RangeFilter from "../dashboard/RangeFilter.jsx";

// Global (all-users) admin token usage, filterable by time range and —
// optionally — saved API key, task (feature), model, and provider.
// Used inside AdminUsageModal (Manage models) today; the Admin Dashboard
// visualizer can embed this directly with different `filters`.

function providerLabel(value) {
  if (value === "openai") return "OpenAI";
  if (value === "cursor") return "Cursor";
  return value || "";
}

export default function AdminUsageView({
  filters = {},
  defaultRange = "this_month",
  showModelFilter = true,
  emptyHint = "No usage in this period yet.",
}) {
  const [selection, setSelection] = useState({ range: defaultRange, from: "", to: "" });
  const [model, setModel] = useState(filters.model || "");
  const [modelOptions, setModelOptions] = useState([]);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const apiKeyId = filters.apiKeyId || null;
  const feature = filters.feature || null;
  const provider = filters.provider || null;

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    getAdminModelUsage(selection, { apiKeyId, feature, model: model || null, provider })
      .then((payload) => {
        if (cancelled) return;
        setData(payload);
        if (!model) {
          setModelOptions((payload.byModel || []).map((row) => row.model).filter(Boolean));
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || "Could not load usage.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [selection, apiKeyId, feature, model, provider]);

  const dailyTotals = useMemo(() => {
    const byDay = new Map();
    for (const row of data?.daily || []) {
      byDay.set(row.date, (byDay.get(row.date) || 0) + (row.totalTokens || 0));
    }
    return [...byDay.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, totalTokens]) => ({ date, totalTokens }));
  }, [data]);

  const maxDaily = Math.max(1, ...dailyTotals.map((row) => row.totalTokens));
  const totals = data?.totals;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <RangeFilter
          value={selection}
          onChange={(next) => setSelection(next)}
        />
        {showModelFilter && (
          <label className="flex items-center gap-2 text-xs text-slate-400">
            Model
            <select
              value={model}
              onChange={(event) => setModel(event.target.value)}
              className="max-w-[12rem] rounded-lg border border-white/10 bg-slate-900 px-2.5 py-2 text-xs text-slate-200 outline-none focus:border-indigo-400"
            >
              <option value="">All models</option>
              {modelOptions.map((name) => (
                <option key={name} value={name}>
                  {name}
                </option>
              ))}
            </select>
          </label>
        )}
        {data?.rangeStart && (
          <span className="ml-auto text-xs text-slate-500">
            {formatRange(data.rangeStart, data.rangeEnd)}
          </span>
        )}
      </div>

      {error && <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3 text-sm text-rose-200">{error}</div>}

      {loading && <div className="h-56 animate-pulse rounded-2xl bg-white/[0.04]" />}

      {!loading && data && totals && (
        <>
          {totals.requests === 0 ? (
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-5 py-10 text-center">
              <p className="text-sm text-slate-300">{emptyHint}</p>
              <p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-500">
                New LLM calls are recorded with the saved key, task, and model that served them.
              </p>
            </div>
          ) : (
            <>
              <section className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                <StatCard label="Total tokens" value={formatTokens(totals.totalTokens)} detail={formatExact(totals.totalTokens)} />
                <StatCard label="Input tokens" value={formatTokens(totals.inputTokens)} detail={`${formatExact(totals.cachedInputTokens)} cache read`} />
                <StatCard label="Output tokens" value={formatTokens(totals.outputTokens)} detail={`${formatExact(totals.reasoningTokens)} reasoning`} />
                <StatCard
                  label="Requests"
                  value={formatExact(totals.requests)}
                  detail={`${formatExact(totals.succeeded)} succeeded · ${formatExact(totals.failed)} failed`}
                />
              </section>

              <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-sm font-semibold text-white">Tokens per day</h3>
                  <span className="text-xs text-slate-500">{dailyTotals.length} {dailyTotals.length === 1 ? "day" : "days"}</span>
                </div>
                {dailyTotals.length === 0 ? (
                  <p className="py-10 text-center text-sm text-slate-500">No daily usage in this period.</p>
                ) : (
                  <>
                    <div className="mt-4 flex h-28 items-end gap-[3px]" role="img" aria-label="Tokens per day">
                      {dailyTotals.map((row) => (
                        <div
                          key={row.date}
                          className="min-w-[2px] flex-1 rounded-t bg-indigo-400/70 transition hover:bg-indigo-300"
                          style={{ height: `${Math.max(2, (row.totalTokens / maxDaily) * 100)}%` }}
                          title={`${row.date}: ${formatExact(row.totalTokens)} tokens`}
                        />
                      ))}
                    </div>
                    <div className="mt-2 flex justify-between text-[11px] text-slate-500">
                      <span>{dailyTotals[0]?.date}</span>
                      <span>{dailyTotals[dailyTotals.length - 1]?.date}</span>
                    </div>
                  </>
                )}
              </section>

              <section className="grid gap-3 lg:grid-cols-3">
                <Breakdown title="By model" rows={(data.byModel || []).map((row) => ({ id: row.model, label: row.model, tokens: row.totalTokens, requests: row.requests }))} />
                <Breakdown
                  title="By task"
                  rows={(data.byFeature || []).map((row) => ({ id: row.feature, label: featureLabel(row.feature), tokens: row.totalTokens, requests: row.requests }))}
                />
                <Breakdown
                  title="By API key"
                  rows={(data.byApiKey || []).map((row) => ({
                    id: row.apiKeyId || "server",
                    label: row.label,
                    sub: providerLabel(row.provider),
                    tokens: row.totalTokens,
                    requests: row.requests,
                  }))}
                />
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}

function formatRange(start, end) {
  const opts = { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" };
  const startLabel = start ? new Date(start).toLocaleDateString(undefined, opts) : "…";
  const endDate = end ? new Date(new Date(end).getTime() - 1) : null;
  const endLabel = endDate ? endDate.toLocaleDateString(undefined, opts) : "now";
  return `${startLabel} – ${endLabel}`;
}

function StatCard({ label, value, detail }) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-4">
      <p className="text-xs text-slate-500">{label}</p>
      <p className="mt-1.5 text-2xl font-semibold tracking-tight text-white">{value}</p>
      <p className="mt-0.5 truncate text-xs text-slate-500">{detail}</p>
    </div>
  );
}

function Breakdown({ title, rows }) {
  const max = Math.max(1, ...rows.map((row) => row.tokens || 0));
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
      <h3 className="text-sm font-semibold text-white">{title}</h3>
      {rows.length === 0 ? (
        <p className="mt-3 text-xs text-slate-500">Nothing yet.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {rows.map((row) => (
            <li key={row.id}>
              <div className="flex items-baseline justify-between gap-3 text-xs">
                <span className="min-w-0 truncate text-slate-200" title={row.label}>
                  {row.label}
                  {row.sub && <span className="ml-1.5 text-slate-500">{row.sub}</span>}
                </span>
                <span className="shrink-0 tabular-nums text-slate-300" title={formatExact(row.tokens)}>
                  {formatTokens(row.tokens)}
                  <span className="ml-1.5 text-slate-500">{formatExact(row.requests)} req</span>
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/[0.06]">
                <div className="h-full rounded-full bg-indigo-400/80" style={{ width: `${Math.max(2, ((row.tokens || 0) / max) * 100)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
