import { createContext, useContext, useState, useCallback, useEffect, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { getCurrentSeason } from "@shared/schema";
import type { Season } from "@shared/schema";

interface SeasonContextType {
  season: string;
  setSeason: (season: string) => void;
  seasonOptions: string[];
}

const SeasonContext = createContext<SeasonContextType | null>(null);

const STORAGE_KEY = "scoretracker_season";

function getInitialSeason(): string {
  if (typeof window !== "undefined") {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return stored;
  }
  return getCurrentSeason();
}

export function SeasonProvider({ children }: { children: ReactNode }) {
  const [season, setSeasonState] = useState(getInitialSeason);

  const { data: dbSeasons = [] } = useQuery<Season[]>({
    queryKey: ["/api/seasons"],
  });

  const seasonOptions = dbSeasons.length > 0
    ? [...dbSeasons].sort((a, b) => b.label.localeCompare(a.label)).map((s) => s.label)
    : [getCurrentSeason()];

  useEffect(() => {
    if (dbSeasons.length > 0) {
      const currentDb = dbSeasons.find((s) => s.isCurrent === 1);
      const stored = localStorage.getItem(STORAGE_KEY);
      if (!stored && currentDb) {
        setSeasonState(currentDb.label);
      }
      if (stored && !dbSeasons.some((s) => s.label === stored)) {
        const fallback = currentDb?.label || dbSeasons[0].label;
        setSeasonState(fallback);
        localStorage.setItem(STORAGE_KEY, fallback);
      }
    }
  }, [dbSeasons]);

  const setSeason = useCallback((s: string) => {
    setSeasonState(s);
    localStorage.setItem(STORAGE_KEY, s);
  }, []);

  return (
    <SeasonContext.Provider value={{ season, setSeason, seasonOptions }}>
      {children}
    </SeasonContext.Provider>
  );
}

export function useSeason() {
  const ctx = useContext(SeasonContext);
  if (!ctx) throw new Error("useSeason must be used within SeasonProvider");
  return ctx;
}
