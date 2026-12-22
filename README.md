# Courtside 3D

**Open it in your browser: https://amichayfeldman.github.io/courtside-3d/** ([side by side with the video](https://amichayfeldman.github.io/courtside-3d/?compare))

A code-built 3D reconstruction of a 5-second broadcast clip. Three.js (free, MIT) on WebGL2. No video frames.

`src/net.js` simulates the net cords against the ball path; `src/dynamics.js` runs the springs for cloth, hair, wrists, breathing, blinking and gaze. Both are computed once at load.

Player bodies start from the [MakeHuman](https://github.com/makehumancommunity/makehuman) base mesh and shape targets (CC0, public domain). `tools/people.mjs <folder containing makehuman/data>` shapes one body per person and writes `src/people.bin`; `src/people.js` adds skin, eyes, hair and fitted clothes. Faces are generic, not likenesses.

    npm install
    npm run dev

To share it: `npm run build`, then put the `dist` folder on any static web host. It must be served over http(s), not opened as a file.

- `src/broadcast.js` camera position, lens and motion solved from the footage
- `src/tracks.js` player, referee and ball positions over time (edit these to change the play)
- `src/mocap.js` body motion measured from the footage: 20 joints per player, 15 samples a second (generated, do not edit)
- `src/athlete.js` player and referee bodies, hair, kit, and joints-to-skeleton; `src/players.js` uniforms, ball, playback
- `src/human.js` mesh builder and skinning; also the simpler crowd bodies
- `src/court.js` floor and reflections; `src/arena.js` building, baskets, clocks; `src/crowd.js` spectators
- `src/compare.js` side-by-side mode: YouTube's own player next to the 3D view, on one clock (open directly with `?compare`)
- `src/main.js` renderer, camera controls, UI

## Changing the motion
`tools/data/` holds the detected joints (numbers only). Correct a pose in `tools/fixes.mjs`, then run `node tools/solve.mjs [player ids]` to rebuild `src/mocap.js`, and `node tools/motion.mjs` to check for sliding feet, jumps and reversed knees.
`tools/pose.html`, `tint.html`, `check.html` and `pairs()` in `shots.js` compare against video frames, which are not kept here. The joint detector (@mediapipe/pose, Apache-2.0) is a development dependency and is not in the built app.

Units are feet: x along the court (baseline at 47), y up, z across it (+ toward the broadcast camera).
