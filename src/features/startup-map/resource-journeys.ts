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
      "Find idea-stage peers, first-time founder signals, and early Salt Lake ecosystem examples.",
    outcome: "Sets a founder-first, idea/pre-seed discovery path.",
    selection: {
      context: ["founder", "first-time-founder"],
      intent: ["start-company"],
      location: ["salt-lake-county"],
      sector: [],
      stage: ["idea", "pre-seed"],
    },
  },
  {
    id: "find-investors",
    label: "I want to find investors / VCs",
    description:
      "Prioritize venture-readable companies, funding signals, SaaS peers, and investable momentum.",
    outcome: "Sets an investor and fundraising-oriented company search.",
    selection: {
      context: ["founder", "investor-vc"],
      intent: ["find-investors", "find-funding"],
      location: ["salt-lake-county"],
      sector: ["saas"],
      stage: ["early-stage", "paying-customers"],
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
    id: "expand-internationally",
    label: "I want to expand internationally",
    description:
      "Focus on growth-stage companies and sectors where export, trade, and scale signals matter.",
    outcome: "Sets a growth and international-expansion path.",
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
      "Find deep-tech, AI/data, and research-heavy Utah companies that make commercialization concrete.",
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
      "Emphasize rural, woman-owned, agriculture, and southern Utah scale patterns.",
    outcome: "Sets a rural scaling and regional peer-discovery path.",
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
