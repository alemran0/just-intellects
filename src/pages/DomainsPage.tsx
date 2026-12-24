import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Globe2, Library, TrendingUp } from "lucide-react";
import { ErrorState, LoadingState, PageHeader } from "../components/SharedUI";
import { getOverview } from "../lib/data";
import { formatNumber } from "../lib/utils";
import type { OverviewData } from "../types";

const COLORS = ["#06468F", "#045CA6", "#1D73C4", "#4CA9F0", "#7CC4F8", "#94A3B8"];

export const DomainsPage: React.FC = () => {
  const [overview, setOverview] = useState<OverviewData | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    getOverview()
      .then(setOverview)
      .catch((e) => setError(e instanceof Error ? e.message : "Failed to load analytics"));
  }, []);

  if (error) return <ErrorState message={error} />;
  if (!overview) return <LoadingState label="Loading JUST bibliometrics & trends…" />;

  const oa = overview.openalex;
  const oaPie = [
    { name: "Open Access", value: oa.oaWorksCount },
    { name: "Closed / Toll", value: oa.closedWorksCount },
  ];

  const topDepts = [...overview.departments]
    .map((d) => ({
      abbr: d.abbr,
      name: d.name,
      slug: d.slug,
      journals: d.journalCount,
      confs: d.conferenceCount,
      total: d.journalCount + d.conferenceCount + d.bookCount,
    }))
    .sort((a, b) => b.total - a.total)
    .slice(0, 14);

  return (
    <div>
      <PageHeader
        eyebrow="Research Analytics · OpenAlex I923003605 + JUST API"
        title="Domains, Trends & Impact"
        subtitle="Explore how Jashore University of Science and Technology's research output, citation velocity, open-access adoption, departments, and international collaborations have evolved."
      />

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {/* KPI Strip */}
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          {[
            { label: "Indexed Works", val: formatNumber(oa.worksCount) },
            { label: "Total Citations", val: formatNumber(oa.citedByCount) },
            { label: "h-index", val: String(oa.hIndex) },
            { label: "i10-index", val: formatNumber(oa.i10Index) },
            { label: "2yr Mean Cited", val: String(oa.twoYrMeanCitedness) },
            { label: "Open Access", val: `${oa.oaPercent}%` },
          ].map((k) => (
            <div key={k.label} className="card-surface rounded-2xl p-4">
              <div className="font-display text-2xl font-extrabold text-[#06468F]">{k.val}</div>
              <div className="mt-0.5 text-xs font-semibold text-slate-600">{k.label}</div>
            </div>
          ))}
        </div>

        {/* Yearly Publications + Citation Curve */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card-surface rounded-2xl p-5">
            <h2 className="flex items-center gap-2 font-display text-sm font-bold text-[#0B1A2E]">
              <TrendingUp className="h-4 w-4 text-[#06468F]" />
              Annual Works &amp; Open Access Growth
            </h2>
            <p className="text-xs text-slate-500">Indexed outputs per year (2012–2026)</p>
            <div className="mt-4 h-[290px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={oa.countsByYear} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="year" tick={{ fontSize: 11, fill: "#64748B" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
                  <Tooltip contentStyle={{ borderRadius: 10, borderColor: "#E2E8F0", fontSize: 12 }} />
                  <Bar dataKey="works" name="Total Works" fill="#06468F" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                  <Bar dataKey="oaWorks" name="Open Access" fill="#4CA9F0" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card-surface rounded-2xl p-5">
            <h2 className="font-display text-sm font-bold text-[#0B1A2E]">
              Citation Velocity by Year
            </h2>
            <p className="text-xs text-slate-500">Total citations accrued each calendar year</p>
            <div className="mt-4 h-[290px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={oa.countsByYear} margin={{ top: 10, right: 12, left: -6, bottom: 0 }}>
                  <defs>
                    <linearGradient id="citeGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#045CA6" stopOpacity={0.34} />
                      <stop offset="95%" stopColor="#045CA6" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="year" tick={{ fontSize: 11, fill: "#64748B" }} />
                  <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
                  <Tooltip contentStyle={{ borderRadius: 10, borderColor: "#E2E8F0", fontSize: 12 }} />
                  <Area
                    type="monotone"
                    dataKey="citations"
                    name="Citations"
                    stroke="#045CA6"
                    strokeWidth={2.5}
                    fill="url(#citeGrad)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Dept Output Leaderboard + OA Breakdown */}
        <div className="grid gap-6 lg:grid-cols-12">
          <div className="card-surface rounded-2xl p-5 lg:col-span-8">
            <h2 className="font-display text-sm font-bold text-[#0B1A2E]">
              Top JUST Departments by Faculty-Reported Publications
            </h2>
            <p className="text-xs text-slate-500">Combined journals, conferences &amp; books from api.v2.just.edu.bd</p>
            <div className="mt-4 h-[340px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topDepts} margin={{ top: 8, right: 12, left: -12, bottom: 20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="abbr" tick={{ fontSize: 11, fill: "#334155" }} angle={-30} textAnchor="end" />
                  <YAxis tick={{ fontSize: 11, fill: "#64748B" }} />
                  <Tooltip
                    contentStyle={{ borderRadius: 10, borderColor: "#E2E8F0", fontSize: 12 }}
                    labelFormatter={(_l, payload) => payload?.[0]?.payload?.name || ""}
                  />
                  <Bar dataKey="journals" stackId="a" name="Journals" fill="#06468F" isAnimationActive={false} />
                  <Bar dataKey="confs" stackId="a" name="Conferences" fill="#4CA9F0" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="card-surface rounded-2xl p-5 lg:col-span-4 flex flex-col justify-between">
            <div>
              <h2 className="font-display text-sm font-bold text-[#0B1A2E]">Open Access &amp; Types</h2>
              <p className="text-xs text-slate-500">Share of OpenAlex works freely readable</p>
              <div className="mt-2 h-[190px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={oaPie} dataKey="value" nameKey="name" innerRadius={48} outerRadius={78} paddingAngle={3} isAnimationActive={false}>
                      <Cell fill="#06468F" />
                      <Cell fill="#CBD5E1" />
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 10, borderColor: "#E2E8F0", fontSize: 12 }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="flex justify-center gap-4 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 text-[#06468F]">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#06468F]" /> OA: {formatNumber(oa.oaWorksCount)}
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-500">
                  <span className="h-2.5 w-2.5 rounded-full bg-slate-300" /> Closed: {formatNumber(oa.closedWorksCount)}
                </span>
              </div>
            </div>

            <div className="mt-5 space-y-1.5 border-t border-slate-100 pt-4 text-xs">
              {oa.typeBreakdown.slice(0, 6).map((t, i) => (
                <div key={t.type} className="flex items-center justify-between">
                  <span className="capitalize text-slate-600 flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full" style={{ backgroundColor: COLORS[i % COLORS.length] }} />
                    {t.type.replace(/-/g, " ")}
                  </span>
                  <span className="font-mono font-bold text-[#0B1A2E]">{formatNumber(t.count)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Topics Cloud / Directory */}
        <div className="card-surface rounded-2xl p-6">
          <h2 className="font-display text-base font-bold text-[#0B1A2E]">
            Top 25 Research Topics at JUST
          </h2>
          <p className="text-xs text-slate-500">Click any topic to explore matching faculty supervisors</p>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {oa.topics.slice(0, 24).map((t) => (
              <Link
                key={t.name}
                to={`/faculty?q=${encodeURIComponent(t.name.split(" ")[0])}`}
                className="flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 transition hover:border-[#06468F]/40 hover:bg-[#EDF5FD]"
              >
                <div className="min-w-0">
                  <div className="truncate text-xs font-bold text-[#0B1A2E]">{t.name}</div>
                  <div className="truncate text-[10.5px] text-slate-500">{t.field}</div>
                </div>
                <span className="shrink-0 rounded-full bg-white px-2 py-0.5 font-mono text-[11px] font-bold text-[#06468F] ring-1 ring-slate-200">
                  {t.count}
                </span>
              </Link>
            ))}
          </div>
        </div>

        {/* Top Journals & International Collaborators */}
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="card-surface rounded-2xl p-6">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#0B1A2E]">
              <Library className="h-4.5 w-4.5 text-[#06468F]" /> Top Publication Venues
            </h2>
            <ul className="mt-4 divide-y divide-slate-100 text-xs">
              {oa.topSources.slice(0, 12).map((s, i) => (
                <li key={s.name} className="flex items-center justify-between gap-3 py-2">
                  <span className="truncate text-slate-700">
                    <span className="mr-2 font-mono text-slate-400">{String(i + 1).padStart(2, "0")}</span>
                    <strong className="font-semibold text-[#0B1A2E]">{s.name}</strong>
                  </span>
                  <span className="shrink-0 font-mono font-bold text-[#06468F]">{s.count}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="card-surface rounded-2xl p-6">
            <h2 className="flex items-center gap-2 font-display text-base font-bold text-[#0B1A2E]">
              <Globe2 className="h-4.5 w-4.5 text-[#045CA6]" /> Global Collaborating Institutions
            </h2>
            <ul className="mt-4 divide-y divide-slate-100 text-xs">
              {oa.topCollaborators.slice(0, 12).map((c, i) => (
                <li key={c.name} className="flex items-center justify-between gap-3 py-2">
                  <span className="truncate text-slate-700">
                    <span className="mr-2 font-mono text-slate-400">{String(i + 1).padStart(2, "0")}</span>
                    <strong className="font-semibold text-[#0B1A2E]">{c.name}</strong>
                  </span>
                  <span className="shrink-0 font-mono font-bold text-[#045CA6]">{c.count}</span>
                </li>
              ))}
            </ul>
            {oa.topCountries.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-1.5 border-t border-slate-100 pt-4">
                {oa.topCountries.slice(0, 12).map((ct) => (
                  <span key={ct.code} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700">
                    {ct.name} <span className="font-mono text-[#06468F]">{ct.count}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
