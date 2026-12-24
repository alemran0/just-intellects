import React, { createContext, useContext, useEffect, useState } from "react";

export interface SavedPaper {
  id: string;
  title: string;
  venue: string;
  year: number | null;
  doi: string;
  link: string;
  authors: string;
  source: "just" | "openalex" | "thesis" | "project";
}

interface PlannerState {
  shortlistUsernames: string[];
  compareUsernames: string[];
  savedPapers: SavedPaper[];
  savedGapIds: string[];
  notes: string;
  briefTopic: string;
  checklist: Record<string, boolean>;
}

const DEFAULT_STATE: PlannerState = {
  shortlistUsernames: [],
  compareUsernames: [],
  savedPapers: [],
  savedGapIds: [],
  notes: "",
  briefTopic: "",
  checklist: {
    "shortlist-3": false,
    "read-papers": false,
    "check-lab": false,
    "draft-email": false,
    "prepare-proposal": false,
  },
};

const STORAGE_KEY = "just-researchbrain-planner-v1";

interface PlannerContextValue extends PlannerState {
  toggleShortlist: (username: string) => void;
  isShortlisted: (username: string) => boolean;
  toggleCompare: (username: string) => { added: boolean; limitReached: boolean };
  isCompared: (username: string) => boolean;
  clearCompare: () => void;
  togglePaper: (paper: SavedPaper) => void;
  isPaperSaved: (id: string) => boolean;
  toggleGap: (id: string) => void;
  isGapSaved: (id: string) => boolean;
  setNotes: (notes: string) => void;
  setBriefTopic: (topic: string) => void;
  toggleChecklist: (key: string) => void;
  clearAll: () => void;
  totalSavedCount: number;
  correctionModalOpen: boolean;
  correctionTarget: string;
  openCorrectionModal: (target?: string) => void;
  closeCorrectionModal: () => void;
}

const PlannerContext = createContext<PlannerContextValue | null>(null);

export const PlannerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PlannerState>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        return { ...DEFAULT_STATE, ...JSON.parse(raw) };
      }
    } catch {
      // ignore storage errors
    }
    return DEFAULT_STATE;
  });

  const [correctionModalOpen, setCorrectionModalOpen] = useState(false);
  const [correctionTarget, setCorrectionTarget] = useState("");

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage quota errors
    }
  }, [state]);

  const toggleShortlist = (username: string) => {
    setState((prev) => ({
      ...prev,
      shortlistUsernames: prev.shortlistUsernames.includes(username)
        ? prev.shortlistUsernames.filter((u) => u !== username)
        : [...prev.shortlistUsernames, username],
    }));
  };

  const toggleCompare = (username: string) => {
    const already = state.compareUsernames.includes(username);
    if (already) {
      setState((prev) => ({
        ...prev,
        compareUsernames: prev.compareUsernames.filter((u) => u !== username),
      }));
      return { added: false, limitReached: false };
    }
    if (state.compareUsernames.length >= 4) {
      return { added: false, limitReached: true };
    }
    setState((prev) => {
      if (prev.compareUsernames.includes(username) || prev.compareUsernames.length >= 4) {
        return prev;
      }
      return { ...prev, compareUsernames: [...prev.compareUsernames, username] };
    });
    return { added: true, limitReached: false };
  };

  const togglePaper = (paper: SavedPaper) => {
    setState((prev) => ({
      ...prev,
      savedPapers: prev.savedPapers.some((p) => p.id === paper.id)
        ? prev.savedPapers.filter((p) => p.id !== paper.id)
        : [paper, ...prev.savedPapers],
    }));
  };

  const toggleGap = (id: string) => {
    setState((prev) => ({
      ...prev,
      savedGapIds: prev.savedGapIds.includes(id)
        ? prev.savedGapIds.filter((g) => g !== id)
        : [...prev.savedGapIds, id],
    }));
  };

  const value: PlannerContextValue = {
    ...state,
    toggleShortlist,
    isShortlisted: (u) => state.shortlistUsernames.includes(u),
    toggleCompare,
    isCompared: (u) => state.compareUsernames.includes(u),
    clearCompare: () => setState((prev) => ({ ...prev, compareUsernames: [] })),
    togglePaper,
    isPaperSaved: (id) => state.savedPapers.some((p) => p.id === id),
    toggleGap,
    isGapSaved: (id) => state.savedGapIds.includes(id),
    setNotes: (notes) => setState((prev) => ({ ...prev, notes })),
    setBriefTopic: (briefTopic) => setState((prev) => ({ ...prev, briefTopic })),
    toggleChecklist: (key) =>
      setState((prev) => ({
        ...prev,
        checklist: { ...prev.checklist, [key]: !prev.checklist[key] },
      })),
    clearAll: () => setState(DEFAULT_STATE),
    totalSavedCount:
      state.shortlistUsernames.length +
      state.savedPapers.length +
      state.savedGapIds.length,
    correctionModalOpen,
    correctionTarget,
    openCorrectionModal: (target = "") => {
      setCorrectionTarget(target);
      setCorrectionModalOpen(true);
    },
    closeCorrectionModal: () => setCorrectionModalOpen(false),
  };

  return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>;
};

export function usePlanner(): PlannerContextValue {
  const ctx = useContext(PlannerContext);
  if (!ctx) throw new Error("usePlanner must be used inside PlannerProvider");
  return ctx;
}
