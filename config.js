/* THE STAIN TRILOGY — Deployment & Media Configuration
 *
 * 1. Local preview (`python3 serve.py` on 127.0.0.1 / localhost):
 *    Automatically streams from /media/stained2/... and /media/stain3/
 *    via the local byte-range server.
 *
 * 2. Live website (GitHub Pages / Cloudflare Pages + Cloudflare R2):
 *    Upload your prepared R2 media folder to your
 *    Cloudflare R2 bucket (with CORS from r2-cors.json), then paste your
 *    public bucket URL below (no trailing slash), e.g.:
 *      const R2_PUBLIC_BASE = "https://pub-xxxxxxxx.r2.dev";
 *      // or "https://media.yourdomain.com"
 */
(function () {
  "use strict";
  const R2_PUBLIC_BASE = "";
  const isLocal = ["127.0.0.1", "localhost"].includes(window.location.hostname);
  const base = R2_PUBLIC_BASE.replace(/\/+$/, "");

  window.StainTrilogyConfig = {
    mediaConfigured: Boolean(base || isLocal),

    // CH 25 — 30 MB 4.0-channel MP4 (L/R score + MADRiD + Jeremy)
    stained2VideoUrl: base
      ? base + "/stained2/stained2-narrated-v1.mp4"
      : (isLocal ? "/media/stained2/stained2-narrated-v1.mp4" : ""),

    // CH 39 — Directory containing the 109 oriole-07 web-mirror MP4 reels (must end with "/")
    stain3AssetsBase: base
      ? base + "/stain3/"
      : (isLocal ? "/media/stain3/" : ""),

    // CH 39 — Fixed premiere timestamp (UTC) for the synchronized "On Air" broadcast clock.
    // Set to Dec 12, 2026 05:07:00 EST (when oriole-07 finished rendering).
    premiereEpochIso: "2026-12-12T10:07:00Z",

    // Optional front-door gallery passcode ("" to leave open)
    passcode: ""
  };
})();
