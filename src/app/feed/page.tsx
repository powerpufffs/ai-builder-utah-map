import type { Metadata } from "next";
import { Suspense } from "react";
import { StartupMapApp } from "@/features/startup-map/components/startup-map-app";

export const metadata: Metadata = {
  alternates: {
    canonical: "/feed",
  },
  description:
    "Follow sourced Utah startup updates across hiring, funding, product launches, and profile freshness.",
  title: "Feed | Startup State",
};

export default function FeedPage() {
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
