# Production Chrome performance diagnostics

The lab script sampled 23 page or interaction states in each Chrome project. Desktop used 1440 × 900, 25 ms network latency, 18 Mbps down and 1× CPU. Mobile used a 320 × 800 Pixel emulation, reduced motion, 80 ms latency, 4 Mbps down and 4× CPU throttling. Cold samples disabled the HTTP cache, and warm samples enabled it and reused the same browser context. Measurements are single local samples. They do not establish field Core Web Vitals.

| Page | Desktop cold LCP | Mobile cold LCP | Desktop warm LCP | Mobile warm LCP |
| --- | ---: | ---: | ---: | ---: |
| Home | 500 ms | 1,412 ms | 152 ms | 484 ms |
| Explore | 300 ms | 1,208 ms | 124 ms | 368 ms |
| Shop | 352 ms | 408 ms | 140 ms | 316 ms |
| Artwork | 540 ms | 1,644 ms | 112 ms | 524 ms |
| Maker | 280 ms | 752 ms | 104 ms | 300 ms |
| Search | 208 ms | 432 ms | 92 ms | 296 ms |
| Workshop | 160 ms | 456 ms | 120 ms | 240 ms |
| Buyer | 488 ms | 596 ms | — | — |
| Artisan | 248 ms | 676 ms | — | — |
| Coordinator | 164 ms | 412 ms | — | — |
| Central Admin | 228 ms | 532 ms | — | — |
| Configurator | 552 ms | 1,604 ms | — | — |
| Buyer inbox | 172 ms | 436 ms | — | — |
| Commission list | 164 ms | 484 ms | — | — |

The largest observed desktop shift sum was .0163 in the configurator. All mobile samples recorded zero layout shift in the measured window. The measured cold homepage transferred about 709 KB desktop and 541 KB mobile. Warm homepage transfers were about 28 KB desktop and 17 KB mobile. These include the browser-reported resource transfer window up to the capture.

| Interaction | Desktop observed event | Mobile observed event | Desktop post-paint blocking | Mobile post-paint blocking |
| --- | ---: | ---: | ---: | ---: |
| Open and move in the workshop | 48 ms | 184 ms | 6 ms | 134 ms |
| Open the gallery | 32 ms | 96 ms | 540 ms | 1,628 ms |
| Change a planter option | 16 ms | 32 ms | 0 ms | 33 ms |

The post-paint column sums each observed long task’s duration beyond 50 ms after first contentful paint. It is an interaction-window diagnostic. The gallery remains the heaviest on-demand operation, especially in the throttled mobile profile. The homepage preserves static material, the accessible artwork list and explicit opt-in for both scenes. Workshop rendering is demand-driven and releases its canvas offscreen.

The preceding run with the same nominal throttling sampled cold Home at 516 ms desktop and 1,848 ms mobile, and mobile gallery blocking at 1,071 ms. The two runs show local timing variation and continued gallery cost. The older unthrottled probe had different browser settings. Heap profiling, per-frame WebGL speed, a fully populated commission or message detail under throttling, representative physical devices and field INP remain open.

```powershell
$env:PLAYWRIGHT_CHANNEL = 'chrome'
$env:KARIGAR_TEST_PRODUCTION = '1'
$env:KARIGAR_TEST_PORT = '3178'
$env:KARIGAR_MEASURE_RELEASE = '1'
npm.cmd test -- tests/performance-release.spec.ts --workers=1 --trace off
```
