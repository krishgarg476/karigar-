# KARIGAR — web image pack

Extract this ZIP into the existing project root, merging `public/assets/` with the existing directory. Do not overwrite existing approved assets. All files are separate optimized WebP images, not collages. `image-manifest.csv` lists their exact paths, dimensions, original crop sizes, provenance and intended use.

## Start with these
- Desktop hero: `public/assets/images/hero/hero-01-b01-potter-hands.webp` (1280×720)
- Mobile hero: `public/assets/images/hero/hero-01-b01-potter-hands-mobile.webp` (540×960)
- Clay sequence: `public/assets/sequences/clay/keyframes/seq-01-d02-prepared-clay.webp` and `seq-01-d03-formed-vessel.webp` in the same folder (960×800 each). These are still references, not a continuous sequence. Use a crossfade fallback until validated animation exists.
- Featured artwork: `public/assets/images/catalogue/img-04-d-terracotta-vessel.webp` (640×800)
- Maker portrait: `public/assets/images/makers/img-02-b04-potter-portrait.webp` (640×800)
- Indigo texture: `public/assets/textures/tex-01-e05-indigo-cotton.webp` (768×768)
- Gallery poster: `public/assets/images/gallery/model-02-d06-sandstone-gallery.webp` (960×540)

## Quality and provenance
These are AI-generated concept images extracted from seven previously generated boards. Native panel resolutions are limited; resizing improves consistency, not native detail. The smaller montage panels are designated thumbnails or references, not full-size hero/product detail photos. Wide variants retain their proportions where possible. All makers, catalogue pieces and locations shown are illustrative; do not imply actual identity, partnership or available inventory. Images do not replace videos, actual 3D models or verified documentary assets.

The original development kit's `docs/asset-manifest.csv` is a category-level tracker. This pack adds a per-file manifest; do not replace the original tracker or mark all target counts complete.

## Prompt for Codex
Read `image-manifest.csv` and `docs/04_ASSETS.md`. Audit the files and wire the recommended assets into existing Karigar pages, respecting provenance and responsive aspect ratios. Choose matching catalogue/maker assets by visual content, not filename guesses. Use the desktop and mobile hero variants, preserve existing layout and functional flows, and use the gallery image as a static poster until a real 3D environment exists. Use small reference images only as thumbnails or generation inputs. Keep original source images separate from rendered website assets. Update `docs/asset-manifest.csv` with actual paths/status for available stills; keep missing videos, 3D and sequence frames pending. Run the existing build and visual checks.
