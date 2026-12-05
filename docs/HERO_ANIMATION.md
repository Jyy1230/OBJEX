# Homepage hero animation

The local homepage animation replaces only the former hero illustration. Its
existing 3:2 frame, rounded corners and responsive layout are preserved.

- Source: user-supplied `gemini_generated_video_aa4195c1.mp4` (original retained
  in the uploaded attachment).
- Delivery: `public/videos/ruang-hero.mp4`, 524,141 bytes, 960 × 540, 24 fps,
  9.5 seconds, H.264 Main / yuv420p with fast-start metadata and no audio track.
- A half-second crossfade blends the end into the beginning. Decoded-frame
  inspection found no black frames; the loop boundary's mean luma difference
  was 1.002, within the normal frame-motion maximum of 1.052.
- `public/images/ruang-hero-poster.webp` matches the first encoded frame.

`HeroAnimation` retains the poster beneath inline video, provides a labelled
44 px pause/play control, and pauses outside the viewport or in a hidden tab.
Manual pause persists after scrolling. Reduced-motion users receive the poster
without downloading the video. Loading errors retain the static poster.
Browser policies that block autoplay can be retried through the play control.

Run `node scripts/verify-hero-animation.mjs` against the running production build.
Set `RUANG_PLAYWRIGHT_MODULE` to an existing Playwright module when it is not on
the module path. The focused check covers autoplay, looping, manual and viewport
pause/resume, failed loading, reduced motion, and 320/390/1280 px layouts at all
three text-size settings. It does not call AI or model-generation services.
Physical iOS Safari and Android Chrome testing remains a device-level check;
the delivered media uses their supported H.264/MP4 format and inline flags.
