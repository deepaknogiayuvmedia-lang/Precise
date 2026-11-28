Build a scroll-driven image sequence animation website using the frames in
./image/ (001.png to 187.png, 187 frames,
1920x1080 PNG).

TECH STACK
- Plain HTML + CSS + vanilla JavaScript (no frameworks, no build step).
- Files: index.html, style.css, script.js, and a /frames folder.

STEP 1: Optimize the frames
- Each PNG is about 2-3 MB. Convert all of them to WebP (1280x720 or 1920x1080,
  quality 70-80) into /frames as frame_001.webp ... frame_080.webp.
  Use a script (Python Pillow or ffmpeg) and keep the order and numbering.

STEP 2: Page structure
- A tall scroll track (about 600vh) containing a position: sticky,
  100vh stage.
- Inside the stage: one full-screen <canvas> (do not use <img> tags).
- Also add a thin progress bar at the top, a frame counter (e.g. "24 / 80"),
  and a "Scroll" hint that fades out after the first scroll.

STEP 3: Animation logic (script.js)
- Preload all 80 frames into Image objects and show a loading screen until
  every frame has loaded.
- Map scroll progress (0 to 1) to a frame index (0 to 79).
- Draw the frame on the canvas with "cover" scaling (fill the screen, centered,
  no stretching).
- Use requestAnimationFrame with easing (shown += (target - shown) * 0.18)
  so the scrub feels smooth, not jumpy.
- Only redraw when the frame index changes.
- Handle window resize and devicePixelRatio (cap at 2).

STEP 4: Text overlays
- Add 4 captions (headline + one line) that change as scroll progress passes
  each quarter of the page, with a fade/slide transition.
- Add a subtle dark gradient overlay so the text stays readable.

STEP 5: Polish
- Responsive for mobile (use 100svh and a smaller font via clamp()).
- Respect prefers-reduced-motion (reduce the easing).
- Dark theme, clean modern typography (Inter or system-ui).

Deliver a working project I can open with a local server
(e.g. `npx serve` or `python3 -m http.server`) and explain how to run it.