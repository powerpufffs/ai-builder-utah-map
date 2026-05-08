import type { Metadata } from "next";
import { Suspense } from "react";
import { StartupMapApp } from "@/features/startup-map/components/startup-map-app";

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function getSearchParam(
  params: Record<string, string | string[] | undefined>,
  key: string,
) {
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

function titleCaseSlug(value: string) {
  return value
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const params = await searchParams;
  const company = getSearchParam(params, "company");
  const sector = getSearchParam(params, "sector");
  const county = getSearchParam(params, "county");
  const year = getSearchParam(params, "year") ?? "2026";
  const title = company
    ? `${titleCaseSlug(company)} | Startup State Map`
    : "Startup State Map | Utah Startup Ecosystem";
  const description = [
    "Explore Utah startups by geography, sector, stage, and ecosystem signal.",
    sector ? `Sector: ${titleCaseSlug(sector)}.` : "",
    county ? `County: ${titleCaseSlug(county)}.` : "",
    `Year view: ${year}.`,
  ]
    .filter(Boolean)
    .join(" ");
  const ogParams = new URLSearchParams();

  if (company) {
    ogParams.set("company", company);
  }

  if (sector) {
    ogParams.set("sector", sector);
  }

  if (county) {
    ogParams.set("county", county);
  }

  ogParams.set("year", year);

  return {
    alternates: {
      canonical: ogParams.size ? `/?${ogParams.toString()}` : "/",
    },
    description,
    openGraph: {
      description,
      images: [
        {
          alt: title,
          height: 630,
          url: `/api/og?${ogParams.toString()}`,
          width: 1200,
        },
      ],
      siteName: "Startup State",
      title,
      type: "website",
    },
    title,
    twitter: {
      card: "summary_large_image",
      description,
      images: [`/api/og?${ogParams.toString()}`],
      title,
    },
  };
}

export default function Home() {
  return (
    <Suspense
      fallback={
        <main className="grid h-screen place-items-center bg-[#071015] text-[#f7c948]">
          <div className="border border-white/10 px-5 py-3 font-mono text-sm">
            Loading Startup State
          </div>
        </main>
      }
    >
      <StartupMapApp />
    </Suspense>
  );
}
