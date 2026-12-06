# The Living Atelier — proposed creative system

Karigar should be a contemporary museum + craft documentary + reliable marketplace. Preserve the presentation's handmade-paper, pottery, textile and traditional motif spirit without mimicking slide layouts. Art direction: warm daylight, tactile materials, editorial restraint, artisan dignity, truthful cultural attribution. No generic AI neon/glass/cubes or repeated rounded SaaS cards in public pages. Workspaces use the same tokens but practical density.

## Brand tokens
Canvas #F5F0E6; sandstone #E5D5BC; charcoal #272820; terracotta #A65339; indigo #263E53; olive #626B4C; brass #AC8956. Use darker accessible contrast variants where necessary; test all combinations (brass is decorative, not default small text). Instrument Serif display, Manrope body, Noto Serif/Sans Devanagari for Hindi, optional IBM Plex Mono metadata. Use WOFF2/subsets and system fallbacks. Fluid typography, generous whitespace, restrained radii, SVG craft motifs, consistent Lucide icons. Responsive 12-column desktop/4-column mobile design as proposal. Textures low contrast; no essential content in texture or canvas.

Proposed public copy: “Every piece begins with a pair of hands.” / “Discover the stories, skill and people behind India's handmade work.” / “Let makers create. Let their work travel.” Translate and review with human speakers; no invented testimonials or historical claims.

## Homepage film-like chapters
| Chapter | Composition and interaction | Asset and technology |
|---|---|---|
| H01 Arrival | Full-viewport hero with immediately available nav, left text/right hands, scroll hint, sound toggle; poster before muted video; line reveal | HERO-01; CSS/GSAP SplitText or accessible CSS reveal |
| H02 Earth to art | Pinned canvas, scroll-scrub raw clay to shaped/refined vessel, clearly indicate time jump to fired state; responsive chapter captions | SEQ-01; Blender or consistent frames; ScrollTrigger |
| H03 Explore | Asymmetric magazine grid; featured story, short documentary and smaller cards, linked details; ink-mask reveal and gentle image parallax | IMG-03/VIDEO-02; CSS/GSAP |
| H04 Living gallery | Optional interactive sandstone gallery, 3–4 plinths/objects, camera follows scroll, HTML metadata and direct artwork links; static grid fallback | MODEL-01/02; R3F/Three.js, Blender camera path |
| H05 Shop | Quiet image-first curated collection with four type labels and maker/price; visible shopping entry from header/hero | IMG-04; CSS image alternate hover |
| H06 Makers | Dignified portraits + work-first links, horizontal editorial story on desktop, vertical/swipe on touch | IMG-02; GSAP or native scroll snap |
| H07 Craft atlas | Accurate SVG, Jaipur/Prayagraj demo locations with photo/story and filter links, keyboard alternative list | MAP-01; SVG/D3 Geo |
| H08 Buyer writes, maker speaks | Illustrated asynchronous text→local-language voice→translated reply with original-language context; visual-reference delivery concept | VEC-01; SVG/Rive, not live call |
| H09 Closing | Warm still life, oversized typography, clear calls to explore/shop/contribute; animated thread resolves into wordmark | IMG-05/VEC-02; SVG paths |

## Motion registry
| ID | Effect | Placement | Engine | Fallback |
|---|---|---|---|---|
| M01 | Hero poster → ambient loop, staggered headline | Home | CSS/GSAP | poster + static headline |
| M02 | Scroll-driven clay sequence | H02 | canvas/ScrollTrigger | 4 still images with captions |
| M03 | Ink/pigment bleed | H03 / editorial transitions | GLSL noise/displacement or SVG mask | opacity crossfade |
| M04 | Woven strip reveal | selected images | SVG clip/mask, GSAP | static image |
| M05 | Fabric curtain | selected editorial chapter transition | pre-rendered cloth / WebGL optional | immediate transition |
| M06 | Block-print impression | chapter labels/brand | SVG mask | static motif |
| M07 | Sculptural rotation | gallery/inspect | R3F or 360° frames | image gallery |
| M08 | Shared image/page transition | story/artwork links | native View Transition where supported; Motion where suitable | normal navigation |
| M09 | Connecting thread | home/footer | SVG stroke dash | static thread |
| M10 | Scroll camera path | optional 3D gallery | Blender/R3F/GSAP | normal linked collection |
| M11 | Horizontal editorial scroll | featured makers | native snap/GSAP desktop | vertical layout |
| M12 | Image parallax, soft masks, blur reveal | editorial | CSS/GSAP | static image |
| M13 | Map pin/card reveal | atlas | CSS/Motion | accessible region list |
| M14 | Text ↔ waveform | communication explainer | Rive/SVG | illustrated steps |
| M15 | Material/size/finish update | configurator | R3F/PBR / image variants | labelled 2D preview |
| M16 | Zoom/magnify and optional 360 | artwork | image zoom/model-viewer | still gallery |
| M17 | Hover alternate image, save feedback | shop | CSS/Motion | touch-accessible controls |
| M18 | Filters, drawers, tabs, modal, menu, loading | site | Radix/Motion/CSS | immediate state |
| M19 | Real status/proposal/message transitions | workspaces | Motion/CSS | textual status |
| M20 | Opt-in ambience crossfade | public editorial | Howler/Web Audio | silence |
| M21 | Reading/scroll progress and section nav | long story | CSS/observer | normal links |

Timing: button 100–150ms; hover 180–250; menu 200; drawer 250–350; editorial image 600–900; heading 600–1000; page 450–750. Suggested, not gates. No forced preloader, scroll trap, sound on hover, autoplay audio or delays before links. Native scroll by default, Lenis only on tested editorial pages. One animation orchestrator per scene; clean up listeners/RAF/GSAP contexts on unmount; suspend offscreen; honor reduced motion and keyboard focus; preserve back/forward scroll and URL. No full-page WebGL in transactional routes.

### Phase 02 static integration points

- The homepage has named sections for Arrival, Earth to art, Journal, Living gallery, Collection, Makers, Craft atlas, Communication and Closing. Arrival uses a responsive poster, Earth to art uses two D-set clay stills, and Living gallery uses a labelled concept poster.
- Journal and maker cards expose independent image frames for future woven, ink and fabric effects. Artwork galleries read image associations from the catalogue and can later host inspection controls. The made-for-you action resolves to its separate pending configuration route.
- Craft atlas uses real region-filter links in an accessible list. Communication uses an ordered asynchronous relay explanation. Future atlas, waveform, connected thread, video, scroll sequence, WebGL and audio can attach to the named chapters without changing public navigation.
- Phase 02 uses lightweight, reduced-motion-aware CSS entrances, link treatments and image hover states. The 21 motion backlog entries retain their separate implementation and verification gates. The supplied clay, gallery and material images are identified as stills or references in the asset register.

### Creative implementation

- The homepage uses a matching opening-shot desktop poster, the original portrait poster on mobile, an optional muted film layer and independent editorial films. One film plays at a time. Decorative playback is visibility-gated and respects the browser’s reduced-motion and data-saver preferences. Narrow viewports retain the posters with voluntary playback.
- The clay chapter uses 48 sequential WebP frames and a sticky canvas driven by ScrollTrigger. It runs where the viewport can support the full canvas and captions. A four-image version remains readable with animation disabled or unavailable. The continuous source depicts shaping wet clay at the wheel.
- The sandstone room uses procedural meshes, four plinths, a sampled camera path and a demand-driven WebGL2 render loop. The same model geometry supports manual inspection and the maker-approved planter size and finish controls. The static gallery image, HTML artwork labels, artwork illustrations and standard ordering controls support unsupported devices.
- The atlas uses a projected Natural Earth SVG and externally sourced Jaipur and Prayagraj coordinates. Pins, region links and editorial features follow the shared catalogue. The audio layer uses three original synthesized loops that crossfade only after a visitor opts in.
- Scroll-linked CSS uses native timelines as progressive enhancement. Named artwork and journal images use cross-document View Transitions in supporting browsers, with ordinary links as fallback. Artwork details and commerce retain native dialog, focus, source texts and reduced-motion behavior.

#### References reviewed

- [Codrops Creative Hub](https://tympanus.net/codrops/hub/) for expressive mask and material studies and [GSAP ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/) for timeline and cleanup behavior. The installed GSAP library uses its [standard license](https://gsap.com/community/standard-license/).
- React Bits publishes an MIT-plus-Commons-Clause license. Aceternity Pro publishes product-specific license terms. Motion Primitives and Magic UI publish MIT licenses. These libraries served as references for interaction patterns. Karigar's effects use original HTML, CSS, SVG and React. [React Bits](https://github.com/DavidHDev/react-bits/blob/main/LICENSE.md), [Aceternity UI](https://ui.aceternity.com/licence), [Motion Primitives](https://github.com/ibelick/motion-primitives/blob/main/LICENCE.md), [Magic UI](https://github.com/magicuidesign/magicui)
- [React Three Fiber installation](https://r3f.docs.pmnd.rs/getting-started/installation) documents React 19 compatibility with Fiber 9. [View Transition API](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API/Using) documents the progressive-enhancement behavior for cross-document navigation.
- [Natural Earth terms](https://www.naturalearthdata.com/about/terms-of-use/), [the v5.1.2 vector data](https://github.com/nvkelso/natural-earth-vector/blob/v5.1.2/geojson/ne_110m_admin_0_countries.geojson), the [Jaipur factsheet](https://pinkcity.jaipurmcheritage.org/PDF/Download/SAHDP_2041_Draft.pdf#page=26) and the [Prayagraj city plan](https://cerca.iitd.ac.in/app/assets/cities-plan-pdf/UP/Allahabad.pdf#page=2) supply geography.

## Page-specific visual direction
Explore: cultural journal with attributed features, subject/format/trust filters, accessible media, inline related artwork. Shop: compact editorial catalogue, persistent URL filters, mobile drawers, hover alternate views. Artwork: continuous order specified in architecture, gallery/price/type/action first; magnifier/size diagram optional 3D; maker preview, piece story, specs/terms, related work. Maker profile: portrait and work before long biography. Buyer: calm status cards/timelines. Studio: touch-friendly actions, regional script and precise money/availability. Coordinator: field-oriented tasks/assigned context, fast on mobile. Admin: dense table/search/notifications/record drawers. Commission: chat-first with expandable project details, source-language labels, versioned proposal cards and real state feedback. Checkout: immediate and quiet.

## Reference library (study, do not copy wholesale; confirm links/licenses/API versions)
Art direction: https://craftprize.loewe.com/ ; https://www.homofaber.com/en ; https://gaatha.com/ ; https://www.the-citizenry.com/ ; https://artsandculture.google.com/ ; https://www.apple.com/ ; https://www.aesop.com/ ; https://www.1stdibs.com/ ; https://www.jaipurrugs.com/ ; https://www.goodearth.in/ ; https://www.awwwards.com/ ; https://land-book.com/ .
Creative code: https://tympanus.net/codrops/hub/ ; https://tympanus.net/codrops/2026/07/07/building-a-scroll-driven-3d-gallery-using-a-blender-camera-path-with-three-js-and-gsap/ ; https://tympanus.net/codrops/2026/07/15/the-architecture-behind-trionn-coordinating-gsap-three-js-lenis-and-web-audio/ ; https://tympanus.net/Demos/InkShader/ ; https://tympanus.net/Tutorials/ShaderImageReveal/ ; https://tympanus.net/Tutorials/ShaderOnScroll/ . These are links from the previous design discussion, not freshly tested in this kit; search the hub if a deep link changes.
Components: https://reactbits.dev/ (galleries/image trails/reveals); https://ui.aceternity.com/ (sticky scroll/gallery/tracing); https://magicui.design/ (small visual details); https://21st.dev/ (section ideas); https://motion-primitives.com/ (layout transitions); https://ui.shadcn.com/ (forms, command, dialogs, filters, tables); https://rive.app/ ; https://lottiefiles.com/ ; https://gsap.com/ ; https://motion.dev/ ; https://lenis.darkroom.engineering/ ; https://threejs.org/ ; https://r3f.docs.pmnd.rs/ ; https://modelviewer.dev/ ; https://spline.design/ . Adapt only selected behavior to Karigar tokens, not every dependency.
Optional experiments tracked separately: AR placement, workshop panorama, procedural textile, museum audio guide, QR artwork story, semantic discovery. No complex AI shopping chatbot.
