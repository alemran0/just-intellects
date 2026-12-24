import type {
  CampusBundle,
  FacultyMember,
  OpenAlexWork,
  OverviewData,
  ProjectsBundle,
  Publication,
  ThesisGap,
} from "../types";

const cache = new Map<string, Promise<unknown>>();

function loadJson<T>(path: string): Promise<T> {
  if (!cache.has(path)) {
    const p = fetch(path).then((res) => {
      if (!res.ok) throw new Error(`Failed to load ${path}: ${res.status}`);
      return res.json() as Promise<T>;
    });
    cache.set(path, p);
  }
  return cache.get(path) as Promise<T>;
}

export const getOverview = () => loadJson<OverviewData>("/data/overview.json");
export const getFaculty = () => loadJson<FacultyMember[]>("/data/faculty.json");
export const getPublications = () => loadJson<Publication[]>("/data/publications.json");
export const getPublicationsRecent = () => loadJson<Publication[]>("/data/publications-recent.json");
export const getOpenAlexWorks = () => loadJson<OpenAlexWork[]>("/data/openalex-works.json");
export const getProjects = () => loadJson<ProjectsBundle>("/data/projects.json");
export const getCampus = () => loadJson<CampusBundle>("/data/campus.json");
export const getGaps = () => loadJson<ThesisGap[]>("/data/gaps.json");
