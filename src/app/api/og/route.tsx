import { ImageResponse } from "next/og";

export const runtime = "edge";

function titleCaseSlug(value: string | null) {
  if (!value) {
    return null;
  }

  return value
    .split("-")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const company = titleCaseSlug(searchParams.get("company"));
  const sector = titleCaseSlug(searchParams.get("sector"));
  const county = titleCaseSlug(searchParams.get("county"));
  const year = searchParams.get("year") ?? "2026";
  const headline = company ?? "Startup State Map";
  const context = [sector, county, year].filter(Boolean).join(" · ");

  return new ImageResponse(
    <div
      style={{
        alignItems: "stretch",
        background: "#071015",
        color: "#f8fafc",
        display: "flex",
        flexDirection: "column",
        height: "100%",
        justifyContent: "space-between",
        padding: 64,
        width: "100%",
      }}
    >
      <div
        style={{
          background:
            "linear-gradient(90deg, rgba(247,201,72,0.35), rgba(99,210,198,0.2), rgba(184,74,43,0.22))",
          height: 4,
          width: "100%",
        }}
      />
      <div style={{ display: "flex", gap: 32 }}>
        <div
          style={{
            border: "2px solid #f7c948",
            height: 84,
            width: 84,
          }}
        />
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              color: "#63d2c6",
              fontSize: 28,
              fontWeight: 700,
            }}
          >
            STARTUP STATE
          </div>
          <div
            style={{
              fontSize: 82,
              fontWeight: 800,
              lineHeight: 0.95,
              maxWidth: 840,
            }}
          >
            {headline}
          </div>
          <div style={{ color: "#cbd5e1", fontSize: 32 }}>{context}</div>
        </div>
      </div>
      <div
        style={{
          alignItems: "center",
          borderTop: "1px solid rgba(255,255,255,0.18)",
          display: "flex",
          justifyContent: "space-between",
          paddingTop: 28,
        }}
      >
        <div style={{ color: "#f7c948", fontSize: 28 }}>
          Utah startup ecosystem intelligence
        </div>
        <div style={{ color: "#94a3b8", fontSize: 24 }}>startup-state</div>
      </div>
    </div>,
    {
      height: 630,
      width: 1200,
    },
  );
}
