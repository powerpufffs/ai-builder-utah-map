import type { ResourceSelection } from "./resource-taxonomy";

export type ResourceJourney = {
  description: string;
  id: string;
  label: string;
  outcome: string;
  selection: ResourceSelection;
};

export const resourceJourneys: ResourceJourney[] = [
  {
    id: "start-from-idea",
    label: "I want to start from an idea",
    description:
      "Find first-step programs, student-friendly support, and idea-stage peer examples.",
    outcome:
      "Sets a founder-first path across startup resources and early peer companies.",
    selection: {
      context: ["founder", "first-time-founder", "any"],
      intent: ["start-company", "get-training"],
      location: ["salt-lake-county"],
      sector: [],
      stage: ["idea", "pre-seed"],
    },
  },
  {
    id: "find-investors",
    label: "I want to find investors / VCs",
    description:
      "Prioritize funds, capital-readiness resources, investor groups, and venture-readable peers.",
    outcome: "Sets an investor and fundraising-oriented ecosystem search.",
    selection: {
      context: ["founder", "investor-vc"],
      intent: ["find-investors", "find-funding"],
      location: ["salt-lake-county"],
      sector: ["saas"],
      stage: ["early-stage", "paying-customers"],
    },
  },
  {
    id: "find-workspace",
    label: "I need workspace or an incubator",
    description:
      "Surface coworking, maker, incubator, innovation-center, and office resources.",
    outcome: "Sets a workspace and local community discovery path.",
    selection: {
      context: ["founder", "small-business-owner", "any"],
      intent: ["find-workspace", "join-community"],
      location: ["salt-lake-county"],
      sector: [],
      stage: ["idea", "early-stage"],
    },
  },
  {
    id: "join-community",
    label: "I want founder community",
    description:
      "Find chambers, associations, events, mentors, and targeted community groups.",
    outcome: "Sets a relationship-first resource search.",
    selection: {
      context: ["founder", "ecosystem-builder", "any"],
      intent: ["join-community", "get-training"],
      location: ["statewide"],
      sector: [],
      stage: ["idea", "early-stage", "growth"],
    },
  },
  {
    id: "find-peer-companies",
    label: "I want to find companies like mine",
    description:
      "Surface nearby peers so founders and operators can understand who is building around them.",
    outcome: "Sets a broad peer-company exploration path.",
    selection: {
      context: ["founder", "company-operator"],
      intent: ["peer-companies"],
      location: ["statewide"],
      sector: [],
      stage: ["early-stage", "growth"],
    },
  },
  {
    id: "find-customers-partners",
    label: "I want to find customers or partners",
    description:
      "Rank companies that may be useful as partners, pilots, buyers, or ecosystem connectors.",
    outcome: "Sets a customer and partnership discovery path.",
    selection: {
      context: ["founder", "company-operator"],
      intent: ["customers-partners"],
      location: ["statewide"],
      sector: [],
      stage: ["growth", "established"],
    },
  },
  {
    id: "workforce-talent",
    label: "I need workforce or talent help",
    description:
      "Find training, apprenticeships, hiring support, and workforce-development programs.",
    outcome: "Sets a workforce and employer-support search.",
    selection: {
      context: ["employer", "small-business-owner"],
      intent: ["workforce-talent", "jobs-hiring", "get-training"],
      location: ["statewide"],
      sector: [],
      stage: ["growth", "late-stage-growth", "established"],
    },
  },
  {
    id: "expand-internationally",
    label: "I want to expand internationally",
    description:
      "Focus on export, trade, market-entry, and growth-stage expansion support.",
    outcome: "Sets a growth and international-expansion resource path.",
    selection: {
      context: ["company-operator"],
      intent: ["expand-international", "scale-business"],
      location: ["utah-county"],
      sector: ["medical-device", "life-sciences"],
      stage: ["growth", "established"],
    },
  },
  {
    id: "commercialize-research",
    label: "I want to commercialize research",
    description:
      "Find university entrepreneurship programs, deep-tech resources, and research-heavy peers.",
    outcome: "Sets a researcher and first-time founder commercialization path.",
    selection: {
      context: ["student-researcher", "first-time-founder"],
      intent: ["commercialize-research", "start-company"],
      location: ["salt-lake-county"],
      sector: ["deep-tech", "ai-data"],
      stage: ["idea", "pre-seed"],
    },
  },
  {
    id: "rural-scale",
    label: "I want to scale a rural business",
    description:
      "Emphasize rural programs, agriculture, southern Utah, and regional growth support.",
    outcome: "Sets a rural scaling and regional resource path.",
    selection: {
      context: ["small-business-owner", "rural-business", "woman-owned"],
      intent: ["scale-business"],
      location: ["washington-county", "rural-utah"],
      sector: ["agriculture"],
      stage: ["growth", "established"],
    },
  },
  {
    id: "find-hiring",
    label: "I want to find companies hiring now",
    description:
      "Filter toward companies with hiring intent and enough profile signal to be useful to job seekers.",
    outcome: "Sets a job-seeker and hiring-signal discovery path.",
    selection: {
      context: ["job-seeker"],
      intent: ["jobs-hiring"],
      location: ["statewide"],
      sector: [],
      stage: ["early-stage", "growth", "established"],
    },
  },
];
