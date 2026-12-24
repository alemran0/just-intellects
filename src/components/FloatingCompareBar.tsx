import React from "react";
import { Link } from "react-router-dom";
import { GitCompareArrows, X } from "lucide-react";
import { usePlanner } from "../context/PlannerContext";
import type { FacultyMember } from "../types";
import { FacultyAvatar } from "./SharedUI";

export const FloatingCompareBar: React.FC<{ faculty: FacultyMember[] }> = ({ faculty }) => {
  const { compareUsernames, toggleCompare, clearCompare } = usePlanner();
  if (!compareUsernames.length) return null;

  const map = new Map(faculty.map((f) => [f.username, f]));
  const selected = compareUsernames.map((u) => map.get(u)).filter(Boolean) as FacultyMember[];
  if (!selected.length) return null;

  return (
    <div className="fixed bottom-4 left-1/2 z-40 w-[calc(100%-2rem)] max-w-2xl -translate-x-1/2 rounded-2xl border border-[#06468F]/25 bg-[#0B1A2E] px-4 py-3 text-white shadow-2xl shadow-[#0B1A2E]/35 no-print">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#06468F] text-white">
            <GitCompareArrows className="h-4 w-4" />
          </span>
          <div className="flex items-center -space-x-2 overflow-hidden">
            {selected.map((s) => (
              <div key={s.id} className="relative group" title={s.name}>
                <FacultyAvatar name={s.name} src={s.image} size="sm" />
                <button
                  type="button"
                  onClick={() => toggleCompare(s.username)}
                  className="absolute -right-1 -top-1 hidden h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-white group-hover:flex"
                  aria-label={`Remove ${s.name}`}
                >
                  <X className="h-2.5 w-2.5" />
                </button>
              </div>
            ))}
          </div>
          <span className="ml-1 truncate text-xs font-semibold text-slate-100">
            {selected.length}/4 selected to compare
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={clearCompare}
            className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-300 hover:bg-white/10 hover:text-white"
          >
            Clear
          </button>
          <Link
            to="/planner?tab=compare"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#4CA9F0] px-4 py-1.5 text-xs font-bold text-[#0B1A2E] transition hover:bg-[#7CC4F8]"
          >
            Compare Table →
          </Link>
        </div>
      </div>
    </div>
  );
};
