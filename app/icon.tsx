import { ImageResponse } from "next/og";

export const size = { width: 32, height: 32 };
export const contentType = "image/png";
// Rendered once at build: production is a static export (no server).
export const dynamic = "force-static";

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0F3B2E",
          color: "#F2A93B",
          borderRadius: 6,
          fontSize: 22,
          fontWeight: 800,
        }}
      >
        T
      </div>
    ),
    size
  );
}
