import { ImageResponse } from "next/og";

/**
 * PNG icons for the installed web app and the in-app logo: a balance (scales of justice)
 * on a black rounded square. /app-icon?size=180|192|512, &maskable=1 adds padding for Android masks.
 */
const SIZES = [180, 192, 512];

export async function GET(req: Request) {
  const params = new URL(req.url).searchParams;
  const requested = Number(params.get("size"));
  const size = SIZES.includes(requested) ? requested : 512;
  const maskable = params.get("maskable") === "1";
  const box = Math.round(size * (maskable ? 0.7 : 1));
  const icon = Math.round(box * 0.62);

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: maskable ? "#111111" : "transparent" }}>
        <div style={{ width: box, height: box, borderRadius: box * 0.22, background: "#111111", display: "flex", alignItems: "center", justifyContent: "center" }}>
          <svg width={icon} height={icon} viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
            <path d="M12 3v17" />
            <path d="M7 20h10" />
            <path d="M5 7h14" />
            <path d="M12 3l-1 1.5h2z" fill="#ffffff" />
            <path d="M5 7l-3 7c0 1.66 1.34 2.5 3 2.5s3-.84 3-2.5z" />
            <path d="M19 7l-3 7c0 1.66 1.34 2.5 3 2.5s3-.84 3-2.5z" />
          </svg>
        </div>
      </div>
    ),
    { width: size, height: size, headers: { "Cache-Control": "public, max-age=86400, s-maxage=604800" } },
  );
}
