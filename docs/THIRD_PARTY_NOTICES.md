# Third-party notices

Retain upstream copyright notices and licence text when distributing the associated software or fonts. Review the exact package release in `package-lock.json` and the licence distributed with it. This table covers directly used frameworks, renderers, typefaces, models and testing tools. Review the resolved transitive tree before packaging for public distribution.

| Component | Terms and use |
| --- | --- |
| Next.js, React and Three.js | MIT. Three.js supplies geometry, GLTFExporter and USDZExporter. [Next.js](https://github.com/vercel/next.js/blob/canary/license.md) · [React](https://github.com/facebook/react/blob/main/LICENSE) · [Three.js](https://github.com/mrdoob/three.js/blob/dev/LICENSE) |
| React Three Fiber | MIT. Local demand-driven scenes. [React Three Fiber](https://github.com/pmndrs/react-three-fiber/blob/master/LICENSE) |
| GSAP and ScrollTrigger | GSAP Standard licence as shipped with the installed package. Current scope uses it directly in the local site. [GSAP standard licence](https://gsap.com/standard-license/) |
| PGlite and PostgreSQL | Retain the package and embedded PostgreSQL notices. [PGlite](https://github.com/electric-sql/pglite) · [PostgreSQL licence](https://www.postgresql.org/about/licence/) |
| node-postgres | MIT. Server-side PostgreSQL driver for hosted deployments. [node-postgres licence](https://github.com/brianc/node-postgres/blob/master/LICENSE) |
| Instrument Serif, Manrope, Noto Sans Devanagari and Noto Serif Devanagari | SIL Open Font License 1.1 in the Fontsource packages. Retain authors and reserved font-name conditions where applicable. [Fontsource](https://fontsource.org/) · [OFL](https://openfontlicense.org/) |
| Natural Earth | Public-domain locator geometry, adapted to a simplified two-region map. [Natural Earth terms](https://www.naturalearthdata.com/about/terms-of-use/) |
| Leaflet 1.9.4 | BSD 2-Clause. Browser-only pan/zoom map for local specialties. [Preserved licence](licenses/LEAFLET.txt) · [Upstream](https://github.com/Leaflet/Leaflet/blob/v1.9.4/LICENSE) |
| OpenStreetMap | Standard raster tiles for the interactive regional map, with visible contributor attribution. Normal browser caching, HTTPS, referrer and viewport-only requests; no bulk downloads. [Copyright and attribution](https://www.openstreetmap.org/copyright) · [Tile usage policy](https://operations.osmfoundation.org/policies/tiles/) |
| qrcode and jsQR | Retain the bundled software notices. jsQR is test-only for independent sample decoding. [qrcode](https://github.com/soldair/node-qrcode) · [jsQR](https://github.com/cozmo/jsQR) |
| Playwright and axe | Apache 2.0 Playwright and MPL 2.0 axe Playwright wrapper. QA-only tooling. [Playwright](https://github.com/microsoft/playwright/blob/main/LICENSE) · [axe Playwright](https://www.npmjs.com/package/@axe-core/playwright) |
| FFmpeg | Used locally to derive posters and browser video. The executable is not distributed with the project. Review the actual build licence if redistribution is proposed. [FFmpeg legal information](https://ffmpeg.org/legal.html) |
| Multilingual E5 small | MIT in the pinned model card. Optional locally downloaded weights are outside Git. [Pinned model card](https://huggingface.co/intfloat/multilingual-e5-small/blob/4a4cddf9cf6d77a61cc1c73f824ec2127773db85/README.md) |

Creative reference links in the design and motion spec are used for research. Karigar’s layouts and motion source remain project-authored. Keep packaged licences with distributed dependencies and review any future code adaptation at its source.
