import { ImageResponse } from "next/og";

export const runtime = "edge";

export async function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#00275B",
          backgroundImage: "radial-gradient(circle at 25% 25%, #7CB9E8 0%, transparent 50%), radial-gradient(circle at 75% 75%, #FF5C39 0%, transparent 50%)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 24 }}>
          <div
            style={{
              width: 80,
              height: 80,
              borderRadius: 24,
              background: "linear-gradient(135deg, #7CB9E8, #00275B)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "white",
              fontSize: 48,
              fontWeight: 900,
            }}
          >
            M
          </div>
          <div style={{ display: "flex", fontSize: 72, fontWeight: 900, color: "white", letterSpacing: "-0.04em" }}>
            MiLocal<span style={{ color: "#FF5C39" }}>.Ar</span>
          </div>
        </div>
        <div
          style={{
            fontSize: 36,
            fontWeight: 800,
            color: "#7CB9E8",
            textTransform: "uppercase",
            letterSpacing: "0.3em",
          }}
        >
          Conectamos Fábricas, Mayoristas y Minoristas
        </div>
        <div
          style={{
            position: "absolute",
            bottom: 48,
            fontSize: 18,
            fontWeight: 700,
            color: "rgba(255,255,255,0.3)",
            textTransform: "uppercase",
            letterSpacing: "0.4em",
          }}
        >
          milocal.ar
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
