"use client";

import Image from "next/image";

export function ResourcesMountainBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {/* Grid: light surfaces need faint ink lines; dark mode keeps the frost grid */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_78%_22%,rgba(142,203,255,0.15),transparent_40%),radial-gradient(circle_at_28%_18%,rgba(247,201,72,0.05),transparent_34%),linear-gradient(rgb(8_28_48/0.06)_1px,transparent_1px),linear-gradient(90deg,rgb(8_28_48/0.06)_1px,transparent_1px)] bg-size-[auto,auto,32px_32px,32px_32px] dark:bg-[radial-gradient(circle_at_78%_22%,rgba(142,203,255,0.15),transparent_40%),radial-gradient(circle_at_28%_18%,rgba(247,201,72,0.05),transparent_34%),linear-gradient(rgba(255,255,255,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.02)_1px,transparent_1px)]" />

      {/* Mountain banner: multiply reads on light bg; screen keeps the glow on dark */}
      <div className="absolute inset-y-0 right-0 h-full w-full max-w-[1000px] opacity-35 mix-blend-multiply dark:opacity-40 dark:mix-blend-screen">
        <Image
          src="/utah-mountain-banner.png"
          alt="Utah Mountains"
          fill
          className="object-cover object-right mask-[linear-gradient(to_left,white_40%,transparent)]"
          priority
        />
      </div>

      {/* Semantic base tint so hero copy always matches surface (light shell overrides skip gradient stops) */}
      <div className="absolute inset-0 bg-linear-to-r from-(--app-bg) via-(--app-bg)/80 to-(--app-bg)/10" />
      <div className="absolute inset-x-0 bottom-0 h-24 bg-linear-to-t from-(--app-bg) to-transparent" />
      <div className="absolute inset-x-0 top-0 h-12 bg-linear-to-b from-(--app-bg) to-transparent" />
    </div>
  );
}
