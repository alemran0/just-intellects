import React, { useState } from "react";
import { Check, Copy, Loader2, X } from "lucide-react";
import { copyToClipboard, formatCitationAPA, formatCitationBibtex, getInitials, safeImageUrl } from "../lib/utils";
import type { OpenAlexWork, Publication } from "../types";

export const FacultyAvatar: React.FC<{
  name: string;
  src?: string;
  size?: "sm" | "md" | "lg" | "xl";
}> = ({ name, src, size = "md" }) => {
  const [failed, setFailed] = useState(false);
  const url = safeImageUrl(src);
  const dims =
    size === "sm"
      ? "h-9 w-9 text-xs"
      : size === "md"
      ? "h-12 w-12 text-sm"
      : size === "lg"
      ? "h-16 w-16 text-lg"
      : "h-28 w-28 text-2xl";

  if (url && !failed) {
    return (
      <img
        src={url}
        alt={name}
        loading="lazy"
        onError={() => setFailed(true)}
        className={`${dims} shrink-0 rounded-full object-cover object-top ring-2 ring-slate-100 bg-slate-100`}
      />
    );
  }
  return (
    <div
      className={`${dims} shrink-0 inline-flex items-center justify-center rounded-full bg-gradient-to-br from-[#06468F] to-[#4CA9F0] font-display font-bold text-white ring-2 ring-slate-100`}
      aria-label={name}
    >
      {getInitials(name)}
    </div>
  );
};

export const PageHeader: React.FC<{
  eyebrow: string;
  title: string;
  subtitle: string;
  actions?: React.ReactNode;
}> = ({ eyebrow, title, subtitle, actions }) => (
  <div className="border-b border-slate-200 bg-white">
    <div className="mx-auto flex max-w-7xl flex-col justify-between gap-4 px-4 py-8 sm:px-6 md:flex-row md:items-end lg:px-8">
      <div className="max-w-3xl">
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-1.5 rounded-full bg-[#06468F]" />
          <span className="text-xs font-bold uppercase tracking-wider text-[#06468F]">
            {eyebrow}
          </span>
        </div>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-[#0B1A2E] sm:text-4xl">
          {title}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">{subtitle}</p>
      </div>
      {actions && <div className="shrink-0">{actions}</div>}
    </div>
  </div>
);

export const LoadingState: React.FC<{ label?: string }> = ({ label = "Loading JUST data…" }) => (
  <div className="flex min-h-[45vh] flex-col items-center justify-center gap-3 px-4 text-slate-500">
    <Loader2 className="h-6 w-6 animate-spin text-[#06468F]" />
    <span className="text-sm font-medium">{label}</span>
  </div>
);

export const ErrorState: React.FC<{ message: string }> = ({ message }) => (
  <div className="mx-auto max-w-xl px-4 py-16 text-center">
    <div className="rounded-2xl border border-rose-200 bg-rose-50/70 p-6">
      <h2 className="font-display text-lg font-bold text-rose-900">Unable to load dataset</h2>
      <p className="mt-1.5 text-sm text-rose-700">{message}</p>
    </div>
  </div>
);

export const EmptyState: React.FC<{ title: string; subtitle: string; action?: React.ReactNode }> = ({
  title,
  subtitle,
  action,
}) => (
  <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
    <h3 className="font-display text-base font-bold text-[#0B1A2E]">{title}</h3>
    <p className="mx-auto mt-1 max-w-md text-sm text-slate-500">{subtitle}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const CitationModal: React.FC<{
  item: Publication | OpenAlexWork | null;
  onClose: () => void;
}> = ({ item, onClose }) => {
  const [tab, setTab] = useState<"apa" | "bibtex">("apa");
  const [copied, setCopied] = useState(false);

  if (!item) return null;
  const text = tab === "apa" ? formatCitationAPA(item) : formatCitationBibtex(item);

  const handleCopy = async () => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B1A2E]/60 p-4 backdrop-blur-sm"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Export citation"
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <h3 className="font-display text-lg font-extrabold text-[#0B1A2E]">Cite Publication</h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 p-1 text-slate-500 hover:bg-slate-50"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 flex gap-2">
          {(["apa", "bibtex"] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => {
                setTab(t);
                setCopied(false);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold uppercase ${
                tab === t
                  ? "bg-[#06468F] text-white"
                  : "border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        <pre className="mt-3 max-h-56 overflow-auto whitespace-pre-wrap rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-xs leading-relaxed text-slate-800">
          {text}
        </pre>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#06468F] px-4 py-2 text-xs font-semibold text-white hover:bg-[#053875]"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied!" : `Copy ${tab.toUpperCase()}`}
          </button>
        </div>
      </div>
    </div>
  );
};
