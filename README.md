# THE STAIN TRILOGY

Minimal dark gallery index presenting three looping 4:3 broadcasts from MADRiD TV:

- **CH 23 — STAIN** (generative SVG & Web Audio, 5:47 loop)
- **CH 25 — STAINED 2** (4-channel interactive audio film, 2:00 loop)
- **CH 39 — STAIN 3** (recursive living channel, 2:34:51 premiere → endless procedural mutation)

## Connecting Cloudflare R2 Video Media

CH 23 runs 100% live from static files. To enable CH 25 and CH 39 video streaming:

1. Upload your `stained2/` and `stain3/` folders to a Cloudflare R2 bucket with public access enabled.
2. Apply `r2-cors.json` to the bucket's CORS policy.
3. Set `R2_PUBLIC_BASE` in `config.js` to your bucket's public URL (e.g. `https://pub-xxxxxxxx.r2.dev` or your custom R2 domain) and push.
