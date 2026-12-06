# Asset production studio

The asset manifest retains the original production targets and records available demo stills, films, frames, procedural scenes and audio. Use original licensed images and footage where possible. AI concept assets accompany fictional records and retain their provenance. Preserve source and processed files and record rights, localized descriptions and the related entity. Production offers require exact-item photos or photogrammetry.

## Source video audit and demo derivatives

All eight source clips in `public/assets/videos/` are 1920 × 1080, 24 fps H.264 High with an AAC-LC track and a container duration of 7.930 seconds. Sampled 0.25, 1.9, 3.8, 5.7 and 7.5 seconds from each clip. The footage is visually coherent across the sampled intervals for the illustrated demo. The clay source shows successive shaping on one wheel through an intact wet vessel. Hero and closing footage use continuous, gently moving compositions. The six other source compositions cover a loom, a repeating block impression, blue paint on a vessel, indigo spreading and fabric movement, alongside the clay sequence source.

FFmpeg 8.1 encoded the seven playback derivatives at 1280 × 720 for the hero and 960 × 540 elsewhere using CRF 22, H.264 with `yuv420p`, 24 fps and `+faststart`. Each has a companion WebP still. The playback clips total 7,504,248 bytes and are muted by construction. The original tracks are retained in their source files. The 48 numbered clay images use 720 × 406 WebP at 6 frames per second and total 612,874 bytes. The three opt-in ambience loops use original synthesis rather than the unverified source soundtracks.

The creative manifest distinguishes playable video, poster stills, procedural scene source and illustrative photographs. Remaining production targets include more hero and material alternatives, workshop footage, formal brand variations and additional audio. The optional model exports and hi-fidelity scans remain separate from the interactive procedural previews.

## Catalogue expansion prompt set

The four new catalogue sources were generated individually using the built-in OpenAI ImageGen tool. Each used the same catalogue brief around its own object description.

> Portrait catalogue image for Karigar, a fictional Indian contemporary craft atelier. Photorealistic AI concept illustration with quiet museum editorial art direction. Subject: [object description]. Dim armagnac and warm stone context, subdued natural side light, warm ivory plaster and sandstone surface as appropriate, restrained natural palette, material detail, mood like a small independent art catalogue. Show the full object, centered with gentle breathing room in a 4:5 portrait composition. One image, no collage, no typography, no labels, no people, no added props, no logos, no historical claims.

| Published WebP | Object description |
|---|---|
| `public/assets/images/catalogue/demo-expansion/brass-ripple-tray.webp` | One very low, broad oval hand-finished brass tray with a softly rolled rim and three subtle concentric ripples in the floor, warm satin metal, tiny hammer marks, no handles. The angle must show the shallow oval and visible ripple detail. |
| `public/assets/images/catalogue/demo-expansion/bookend-arch.webp` | One pair of solid hand-carved medium-brown hardwood bookends cut from a single low arch, shown separated by a narrow gap where two stepped end profiles face each other. Visible end grain and fine chisel texture, no books. |
| `public/assets/images/catalogue/demo-expansion/marigold-print-panel.webp` | A single flat undyed cotton wall panel hanging vertically from a slim unpainted dowel, small ochre marigold-petal block-print repeats interrupted by two thin rust-colour horizontal bands near the lower hem, no other colours, flat and plain lower hem. |
| `public/assets/images/catalogue/demo-expansion/warp-stripe-runner.webp` | One handwoven cotton table runner in unbleached oatmeal, three deep indigo lengthwise stripes grouped along each long edge, calm unpatterned centre and short twisted fringe on each short end. Lay it lengthwise across a dull pale sandstone slab with the near fringe clearly visible. |

## Pipeline
1. Establish palette/lighting/framing from design spec and a consistent reference sheet.
2. Generate keyframes in ChatGPT Images or Google image tools; use matching reference assets for each scene.
3. Google Flow/Veo for atmospheric motion or start/end-frame sequences where available; Blender for precise camera paths, clay geometry, cloth simulation and consistent shape. Validate craft plausibility and anatomy. No embedded text in visuals.
4. Edit/color-grade with DaVinci Resolve or FFmpeg. Produce desktop and mobile framing/posters. Compress and inspect quality. Do not use AI-generated maps; use accurate licensed boundaries.
5. Use Blender/Meshy/Tripo for illustrative models, clean meshes and materials in Blender; GLB/glTF with Meshopt/Draco and KTX2 where supported. Use real exact-item scan for live catalogue.
6. Record/source licensed workshop sound, optional ElevenLabs demo narration; no fake maker interview. Keep silence default. Caption/transcribe meaningful audio/video.
7. Add manifest entries, test performance, and wire into scenes with placeholders/fallbacks until assets approved.

## Reusable visual prompt suffix
Contemporary Indian craft museum editorial, natural textures and authentic tools, warm ivory/terracotta/deep indigo, soft directional daylight, realistic materials, restrained contrast, natural film grain, dignified composition, no stereotypes or exaggerated poverty, no text/logos/watermark, no distorted hands or impossible craft process. Illustrative concept asset, not documentary evidence. Keep reference-object identity consistent. Specify aspect ratio and text-safe framing.

## Prompt A — HERO-01 image then video
Image: widescreen 16:9 cinematic close-up of hands shaping natural terracotta clay on a pottery wheel in a quiet workshop, subject predominantly on right, dark calm negative space on left for HTML text. Soft lateral late-afternoon light, shallow depth of field, realistic wet clay/fingerprints. Apply suffix. Generate a portrait 9:16 crop with subject safe for mobile.
Video (use image reference): slow controlled macro dolly or locked camera; gentle wheel rotation and physically believable hand movement, consistent hands/clay/tools, no cuts, flicker or unnatural morph. 6–10 second target ambient loop after edit; silent export; hero poster from matching frame. Avoid literal text, logos or forced orange grading.

## Prompt B — SEQ-01 scroll-controlled clay
Fixed camera/focal length and warm sandstone environment; raw prepared clay, centred form, gradual shaping, refinement. Consistent object proportions, background and wheel; if moving from wet to dried/fired explicitly separate as passage of time. No camera cuts or moving backdrop. Generate coherent keyframes; use Blender for geometry or validate frame continuity. Render 48–120 optimized frames initially; load progressively, mobile uses stills. Do not assert this stylized sequence is a documentary instructional process.

## Prompt C — VIDEO-02/03/04 craft scenes
Macro handloom threads moving on an appropriate loom; block-print stamp leaving indigo impression on cotton; brush applying cobalt pattern to ceramic; each separate short shot, fixed scene identity, natural material behavior and directional daylight. Confirm technique with real craft references. Use wider documentary workshop scene only as illustrative if generated. 16:9 and mobile crop. No invented cultural facts.

## Prompt D — gallery environment and objects
Create a minimal contemporary exhibition with warm sandstone walls, quiet daylight, three to four simple plinths, restrained Indian material references. No ornate generic palace. Keep architecture modular, camera path clear and object labels external HTML. Build in Blender with baked lighting. Objects: sculptural terracotta vessel, illustrative blue-painted ceramic, brass object and textile display; each optimized and distinct; no fake real maker provenance.

## Prompt E — portraits and catalogue
Environmental portraits showing artisans as skilled professionals in appropriate workshops; natural clothing, tools and posture, no pity narrative. Fictional portrayals labelled illustrative, no named real identity unless consented authentic image. Catalogue: neutral studio background, consistent camera and lighting; front, side and macro detail views per illustrative object, no geometry drift. Use 4:5 and thumbnails. For configurator, generate material variants from identical geometry or render PBR materials; no impossible options.

## Prompt F — organic transitions
Separate material assets: cotton linen gently unfolding; indigo pigment spreading through cotton; block-print impression forming; thin red thread on handmade paper; fine paper texture, clay, brass, sandstone and weave textures. Keep camera fixed and background calm. Export clean alpha/mask where practical; SVG/GLSL procedural version preferred for light effects.

## Audio brief
Clay-wheel ambience, loom rhythm, wooden stamp, paper rustle, workshop room tone; short restrained UI confirmation sounds, optional sparse licensed instrumental. Separate loops, no repetitive hover sounds, explicit opt-in. Record license/source. Simulated phone call audio requires label and transcript; no actual phone contact by default.

## Initial budgets (proposed, measure on real devices)
Hero poster 150–350 KB; thumbnails 40–150 KB; editorial 200–600 KB; background loop 2–5 MB loaded after core UI; compressed single 3D model 0.5–2 MB; texture <100 KB; WOFF2 subset preferably <100 KB. AVIF/WebP, MP4/WebM, GLB, SVG, MP3/Opus. Dynamic imports, lazy-load below fold; LCP poster priority; avoid eager heavy sequences; static fallback for low-end/reduced-motion. LCP ≤2.5 s, INP ≤200 ms, CLS ≤0.1 goals, not claimed results.

Resources: https://labs.google/fx/tools/flow ; https://deepmind.google/models/veo/ ; https://www.blender.org/ ; https://www.meshy.ai/ ; https://www.tripo3d.ai/ ; https://polyhaven.com/ ; https://ambientcg.com/ ; https://sketchfab.com/ ; https://unsplash.com/ ; https://www.pexels.com/ ; https://commons.wikimedia.org/ ; https://mixkit.co/ ; https://freesound.org/ ; https://ffmpeg.org/ ; https://gltf-transform.dev/ . Verify license for each actual asset, even when the site offers free assets.
