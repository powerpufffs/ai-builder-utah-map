export type ResourceSelectionDimension =
  | "context"
  | "intent"
  | "location"
  | "sector"
  | "stage";

export type ResourceChipOption = {
  description: string;
  label: string;
  slug: string;
};

export type ResourceChipGroup = {
  dimension: ResourceSelectionDimension;
  label: string;
  prompt: string;
  options: ResourceChipOption[];
};

export type ResourceSelection = Record<ResourceSelectionDimension, string[]>;

export type CuratedResource = {
  category: string;
  id: string;
  nextStep: string;
  summary: string;
  tags: ResourceSelection;
  title: string;
  trustLabel: string;
  url: string;
};

export const emptyResourceSelection: ResourceSelection = {
  context: [],
  intent: [],
  location: [],
  sector: [],
  stage: [],
};

export const resourceChipGroups: ResourceChipGroup[] = [
  {
    dimension: "intent",
    label: "Intent",
    prompt: "What are you trying to do?",
    options: [
      {
        description: "Turn an idea into first concrete steps.",
        label: "Start a company",
        slug: "start-company",
      },
      {
        description: "Find grants, loans, angels, or capital readiness help.",
        label: "Find funding",
        slug: "find-funding",
      },
      {
        description: "Find angel groups, VCs, and investor-readiness paths.",
        label: "Find investors / VCs",
        slug: "find-investors",
      },
      {
        description: "Find adjacent companies and ecosystem neighbors.",
        label: "Find peer companies",
        slug: "peer-companies",
      },
      {
        description: "Identify likely customers, pilots, and partners.",
        label: "Find customers / partners",
        slug: "customers-partners",
      },
      {
        description: "Move from operating business to larger market reach.",
        label: "Scale my business",
        slug: "scale-business",
      },
      {
        description: "Prepare for export and international expansion.",
        label: "Expand internationally",
        slug: "expand-international",
      },
      {
        description: "Move university or lab technology toward a company.",
        label: "Commercialize research",
        slug: "commercialize-research",
      },
      {
        description: "Find companies with current hiring signals.",
        label: "Hire / find jobs",
        slug: "jobs-hiring",
      },
      {
        description: "Make a company profile more visible and trustworthy.",
        label: "Claim or update a profile",
        slug: "claim-update",
      },
    ],
  },
  {
    dimension: "context",
    label: "Context",
    prompt: "What best describes you?",
    options: [
      {
        description: "Building or validating a company.",
        label: "Founder",
        slug: "founder",
      },
      {
        description: "Looking for deal flow, thesis maps, or market scans.",
        label: "Investor / VC",
        slug: "investor-vc",
      },
      {
        description: "Commercializing research or exploring a student venture.",
        label: "Student / researcher",
        slug: "student-researcher",
      },
      {
        description: "Operating a small business and looking to grow.",
        label: "Small business owner",
        slug: "small-business-owner",
      },
      {
        description: "Maintaining a profile, hiring, or showing momentum.",
        label: "Company operator",
        slug: "company-operator",
      },
      {
        description: "Looking for Utah companies and opportunities.",
        label: "Job seeker",
        slug: "job-seeker",
      },
      {
        description: "Supporting regional growth and ecosystem visibility.",
        label: "Ecosystem builder",
        slug: "ecosystem-builder",
      },
      {
        description: "Military-connected entrepreneur or veteran founder.",
        label: "Veteran founder",
        slug: "veteran-founder",
      },
      {
        description:
          "Operating outside the Wasatch Front or serving rural markets.",
        label: "Rural business",
        slug: "rural-business",
      },
      {
        description: "Woman-owned or woman-led business context.",
        label: "Woman-owned business",
        slug: "woman-owned",
      },
      {
        description: "New to business formation and startup process.",
        label: "First-time founder",
        slug: "first-time-founder",
      },
    ],
  },
  {
    dimension: "location",
    label: "Location",
    prompt: "Where should the system anchor recommendations?",
    options: [
      {
        description: "Programs and companies available across Utah.",
        label: "Statewide",
        slug: "statewide",
      },
      {
        description: "Salt Lake City and Salt Lake County.",
        label: "Salt Lake County",
        slug: "salt-lake-county",
      },
      {
        description: "Provo, Lehi, and Utah County.",
        label: "Utah County",
        slug: "utah-county",
      },
      {
        description: "Ogden and Weber County.",
        label: "Weber County",
        slug: "weber-county",
      },
      {
        description: "St. George and Washington County.",
        label: "Washington County",
        slug: "washington-county",
      },
      {
        description: "Rural Utah communities and regional programs.",
        label: "Rural Utah",
        slug: "rural-utah",
      },
    ],
  },
  {
    dimension: "sector",
    label: "Sector",
    prompt: "What kind of company or market matters?",
    options: [
      {
        description: "Software, cloud, and B2B digital products.",
        label: "SaaS",
        slug: "saas",
      },
      {
        description: "Food, farms, agtech, and producer operations.",
        label: "Agriculture",
        slug: "agriculture",
      },
      {
        description: "Fabrication, industrial, hardware, and production.",
        label: "Manufacturing",
        slug: "manufacturing",
      },
      {
        description: "Biotech, healthcare, and life sciences.",
        label: "Life sciences",
        slug: "life-sciences",
      },
      {
        description: "Regulated devices, medtech, and healthcare hardware.",
        label: "Medical device",
        slug: "medical-device",
      },
      {
        description: "Research-heavy technology and university spinouts.",
        label: "Deep tech",
        slug: "deep-tech",
      },
      {
        description: "AI, analytics, data infrastructure, and automation.",
        label: "AI / data",
        slug: "ai-data",
      },
      {
        description: "Defense, space, aviation, and dual-use markets.",
        label: "Aerospace / defense",
        slug: "aerospace-defense",
      },
    ],
  },
  {
    dimension: "stage",
    label: "Stage",
    prompt: "Where are you in the journey?",
    options: [
      {
        description: "Idea, research, or concept before formation.",
        label: "Idea",
        slug: "idea",
      },
      {
        description: "Earliest company-building and validation.",
        label: "Pre-seed",
        slug: "pre-seed",
      },
      {
        description: "Early operating company or first launch.",
        label: "Early-stage",
        slug: "early-stage",
      },
      {
        description: "Customer traction and revenue signals.",
        label: "Paying customers",
        slug: "paying-customers",
      },
      {
        description: "Scaling team, market, capital, or sales.",
        label: "Growth",
        slug: "growth",
      },
      {
        description: "Established business looking to expand or modernize.",
        label: "Established",
        slug: "established",
      },
    ],
  },
];

function buildResourceOptionLabels() {
  const labels: Record<ResourceSelectionDimension, Record<string, string>> = {
    context: {},
    intent: {},
    location: {},
    sector: {},
    stage: {},
  };

  for (const group of resourceChipGroups) {
    for (const option of group.options) {
      labels[group.dimension][option.slug] = option.label;
    }
  }

  return labels;
}

export const resourceOptionLabels = buildResourceOptionLabels();
