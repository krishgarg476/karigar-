# Local accessibility evidence

Production Chrome ran axe rules tagged for WCAG 2.0, 2.1 and 2.2 level A and AA on nineteen states per viewport. Routes include Home, Explore, a journal story, Shop, artwork, maker profile, search, workshop, sign-in, register, recovery, checkout, configurator, commission brief, Buyer inbox and all four workspace landing pages. An initial scan found temporary text contrast loss during the editorial entrance and communication reveal, and undersized transcript controls. Keeping body text opaque during motion and adding 44 px narration-summary targets removed the findings from the repeat scan.

Keyboard browser checks cover the skip link, workshop camera controls and focus restoration, textile options, typed search and native guide controls. Mobile was Chrome emulation with reduced motion. The responsive sweep covers 320, 360, 390, 414, 768, 820, 1024, 1440 and 1920 px for the public routes under test and Hindi tablet layout. The workshop retains a navigable HTML alternative with audio off, and genre-appropriate artwork images and dimensions remain available when native AR is unavailable.

The automated route scan and controlled playback do not establish native assistive-technology conformance, real camera access, real audio output or the experience for every modal and transactional state. Actual iOS, Android, VoiceOver and TalkBack acceptance remains open. [Device checklist](PHYSICAL_DEVICE_ACCEPTANCE.md)

```powershell
$env:PLAYWRIGHT_CHANNEL = 'chrome'
$env:KARIGAR_TEST_PRODUCTION = '1'
$env:KARIGAR_ACCESSIBILITY_SWEEP = '1'
npm.cmd test -- tests/advanced-creative.spec.ts --workers=1 --trace off
```
