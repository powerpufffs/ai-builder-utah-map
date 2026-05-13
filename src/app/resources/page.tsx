import type { Metadata } from "next";
import { Suspense } from "react";
import { StartupMapApp } from "@/features/startup-map/components/startup-map-app";

export const metadata: Metadata = {
  alternates: {
    canonical: "/resources",
  },
  description:
    "Navigate Utah startup resources, companies, workspaces, funding paths, workforce support, and trade help by journey and context.",
  title: "Resources | Startup State",
};

export default function ResourcesPage() {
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
