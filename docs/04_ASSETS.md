# Asset production studio

All rows in asset-manifest.csv are planned assets. No images/videos/models/audio generated in this kit. Start with hero poster, one craft sequence, one sample maker story, one artwork with all four purchase flows represented via separate listings, then expand the collection. Use original licensed images/footage where possible; AI concept assets are illustrative, never evidence of actual makers/products. Preserve original and processed versions; record provenance, rights, alt/caption and related entity before use. Use exact-item photography/photogrammetry for real offers.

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
