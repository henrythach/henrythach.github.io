# henrythach.github.io

Personal website, at [henrythach.com](https://henrythach.com).

A pixel-art corner room in Three.js. Click the furniture and he goes to use it. The light follows the visitor's clock, or the link, for example `henrythach.com/#night`. The sky, the decor and the window follow the current season in Portsmouth, NH. The Christmas tree is only up in December. On phones, a corner button turns on tilt and shake, and turning the phone upside down flips gravity in the room. Dragging the room back and forth shakes it too.

- `js/main.js` picks the light and the season, and runs the page.
- `js/room.js` is the room: layout, lighting (`DAY` and `NIGHT`) and what he can do (`DO`).
- `js/furniture.js` and `js/kit.js` hold the pieces, including the person and his clothes (`OUTFIT`).
- `js/decor.js` is what changes in the room with the season.
- `js/backdrop.js` paints the sky around the room: sun or moon, branches, clouds and weather.
- `js/tilt.js` reads the phone's angle and shaking, and notices when it's upside down.
- `js/shake.js` is what a shake does: loose things, flurries and how he copes.
- `js/flip.js` is what happens upside down: he hangs on, falls to the ceiling and carries on up there.
- `js/window-view.js` paints the view of Portsmouth for each season.
- `js/engine.js` renders at low resolution and snaps colors to the palettes in `js/palettes.js`.
- `stills/` holds the pictures shown when 3D isn't available, and the link preview.

After changing a script or the styles, raise the `v=` numbers in `index.html` so browsers load the new files.

There is no build step. To run it: `python3 -m http.server`, then open http://localhost:8000.
