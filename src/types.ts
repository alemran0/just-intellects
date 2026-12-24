export interface StatItem {
  name: string;
  value: string;
  order: number;
}

export interface FacultySummary {
  id: string;
  name: string;
  abbr: string;
  dean: string;
  deanImage: string;
  about: string;
  message: string;
  contact: string;
  order: number;
}

export interface Department {
  id: string;
  name: string;
  abbr: string;
  slug: string;
  facultyId: string;
  facultyName: string;
  facultyAbbr: string;
  order: number;
  website: string;
  facultyCount: number;
  journalCount: number;
  conferenceCount: number;
  bookCount: number;
  projectCount: number;
  thesisCount: number;
  labCount: number;
}

export interface HallOfFameItem {
  id: string;
  name: string;
  image: string;
  reason: string;
  achievements: string[];
  description: string;
}

export interface PortalLink {
  name: string;
  url: string;
  desc: string;
}

export interface OpenAlexSummary {
  id: string;
  ror: string;
  worksCount: number;
  citedByCount: number;
  hIndex: number;
  i10Index: number;
  twoYrMeanCitedness: number;
  oaWorksCount: number;
  closedWorksCount: number;
  oaPercent: number;
  countsByYear: { year: number; works: number; oaWorks: number; citations: number }[];
  topics: { name: string; count: number; field: string; domain: string; subfield: string }[];
  topSources: { name: string; count: number }[];
  topCountries: { code: string; name: string; count: number }[];
  topCollaborators: { name: string; count: number }[];
  typeBreakdown: { type: string; count: number }[];
}

export interface OverviewData {
  scrapedAt: string;
  university: {
    name: string;
    shortName: string;
    established: string;
    location: string;
    area: string;
    coordinates: { lat: number; lng: number };
    website: string;
    ror: string;
    visionMission: string;
    degrees: string;
  };
  odommo71: {
    name: string;
    year: number;
    sculptor: string;
    medium: string;
    location: string;
    height: string;
    raft: string;
    base: string;
    meaning: string;
  };
  stats: StatItem[];
  liveCounts: {
    faculties: number;
    departments: number;
    facultyProfiles: number;
    institutes: number;
    halls: number;
    researchCenters: number;
    offices: number;
    labs: number;
    clubs: number;
    journals: number;
    conferences: number;
    books: number;
    patents: number;
    researches: number;
    fundedProjects: number;
    academicProjects: number;
    theses: number;
    industryCollaborations: number;
    notices: number;
    events: number;
    seminars: number;
    workshops: number;
    thesisGaps: number;
  };
  faculties: FacultySummary[];
  departments: Department[];
  hallOfFame: HallOfFameItem[];
  ticker: { title: string; link: string }[];
  portals: PortalLink[];
  openalex: OpenAlexSummary;
}

export interface FacultyMember {
  id: string;
  username: string;
  name: string;
  designation: string;
  departmentId: string;
  deptName: string;
  deptAbbr: string;
  deptSlug: string;
  facultyId: string;
  facultyName: string;
  facultyAbbr: string;
  qualification: string;
  bio: string;
  image: string;
  studyLeave: boolean;
  researchInterests: string[];
  educations: { degree: string; subject: string; institution: string; year: string }[];
  appointments: { designation: string; organization: string; period: string }[];
  email: string;
  phone: string;
  office: string;
  links: {
    scholar: string;
    researchGate: string;
    website: string;
    linkedin: string;
    twitter: string;
  };
  order: number;
  journalCount: number;
  conferenceCount: number;
  bookCount: number;
  patentCount: number;
  projectCount: number;
  researchCount: number;
  citations?: number | null;
  hIndex?: number | null;
  i10Index?: number | null;
  oaWorksCount?: number | null;
  openAlexId?: string;
  orcid?: string;
  citationMatch?: "exact" | "high" | "topic" | "none";
}

export interface Publication {
  id: string;
  type: "journal" | "conference" | "book" | "patent";
  title: string;
  venue: string;
  year: number | null;
  doi: string;
  link: string;
  authors: string;
  teacherId: string;
  teacherUsername: string;
  teacherName: string;
  deptId: string;
  deptAbbr: string;
  deptName: string;
  facultyAbbr: string;
  citation: string;
}

export interface OpenAlexWork {
  id: string;
  title: string;
  year: number | null;
  date: string;
  citedBy: number;
  type: string;
  isOA: boolean;
  oaStatus: string;
  oaUrl: string;
  doi: string;
  venue: string;
  authors: string[];
  justAuthors: string[];
  topics: string[];
  abstract: string;
}

export interface OfficialProject {
  id: string;
  title: string;
  startedOn: string;
  endingOn: string;
  teacherId: string;
  teacherUsername: string;
  teacherName: string;
  deptAbbr: string;
  deptName: string;
  kind: "funded";
}

export interface AcademicProject {
  id: string;
  title: string;
  date: string;
  program: string;
  session: string;
  members: string[];
  kind: "academic";
}

export interface AcademicThesis {
  id: string;
  title: string;
  date: string;
  program: string;
  session: string;
  members: string[];
  supervisorName: string;
  supervisorUsername: string;
  deptAbbr: string;
  deptName: string;
}

export interface LabItem {
  id: string;
  name: string;
  location: string;
  description: string;
  coverImage: string;
  deptId: string;
  deptAbbr: string;
  deptName: string;
}

export interface ClubItem {
  id: string;
  name: string;
  description: string;
  coverImage: string;
  deptAbbr: string;
  deptName: string;
}

export interface ProjectsBundle {
  officialProjects: OfficialProject[];
  academicProjects: AcademicProject[];
  theses: AcademicThesis[];
  researches: { id: string; title: string; date: string; coverImage: string }[];
  labs: LabItem[];
  clubs: ClubItem[];
  industry: { id: string; title: string; description: string; link: string }[];
}

export interface OfficeUnit {
  id: string;
  name: string;
  abbr: string;
  category: "institute" | "hall" | "research_center" | "office";
  url: string;
  messageTitle: string;
  description: string;
  order: number;
}

export interface NoticeItem {
  id: string;
  title: string;
  date: string;
  tags: string[];
  pinned: boolean;
  highlight: boolean;
  file: string;
}

export interface NewsItem {
  id: string;
  title: string;
  slug: string;
  date: string;
  summary: string;
  image: string;
  url: string;
}

export interface EventItem {
  id: string;
  title: string;
  subtitle: string;
  date: string;
  pinned: boolean;
  summary: string;
  url: string;
}

export interface SeminarItem {
  id: string;
  title: string;
  date: string;
  venue: string;
  kind: "seminar" | "workshop";
}

export interface CampusBundle {
  institutes: OfficeUnit[];
  halls: OfficeUnit[];
  researchCenters: OfficeUnit[];
  offices: OfficeUnit[];
  notices: NoticeItem[];
  news: NewsItem[];
  events: EventItem[];
  seminars: SeminarItem[];
  workshops: SeminarItem[];
  calendar: { id: string; title: string; date: string }[];
  downloads: { id: string; title: string; file: string; category: string }[];
}

export interface ThesisGap {
  id: string;
  title: string;
  domain: string;
  facultyName: string;
  level: string;
  studyType: string;
  timeline: string;
  difficulty: string;
  deptAbbrs: string[];
  keywords: string[];
  statement: string;
  whyMatters: string;
  researchQuestions: string[];
  sampleTitles: string[];
  methodology: string;
  methodSteps: string[];
  toolsAndDatasets: string[];
  datasets: string[];
  expectedOutcomes: string[];
  starterChecklist: string[];
  supervisors: {
    username: string;
    name: string;
    designation: string;
    deptAbbr: string;
    deptName: string;
    journalCount: number;
    citations?: number | null;
    hIndex?: number | null;
    studyLeave?: boolean;
    image: string;
  }[];
  matchingLabs: {
    name: string;
    deptAbbr: string;
    location: string;
  }[];
  relatedPapers: {
    title: string;
    year: number | null;
    venue: string;
    citedBy: number | null;
    doi: string;
    link: string;
    source: "openalex" | "just";
  }[];
  isCurated: boolean;
}
