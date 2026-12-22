# henrythach.github.io

Personal website, at [henrythach.com](https://henrythach.com).

A pixel-art corner room in Three.js. Click the furniture and he goes to use it. The light follows the visitor's clock, or the link, for example `henrythach.com/#night`. The window shows the current season in Portsmouth, NH.

- `js/main.js` picks the light and the season, and runs the page.
- `js/room.js` is the room: layout, lighting (`DAY` and `NIGHT`) and what he can do (`DO`).
- `js/furniture.js` and `js/kit.js` hold the pieces, including the person and his clothes (`OUTFIT`).
- `js/window-view.js` paints the view of Portsmouth for each season.
- `js/engine.js` renders at low resolution and snaps colors to the palettes in `js/palettes.js`.
- `stills/` holds the pictures shown when 3D isn't available, and the link preview.

There is no build step. To run it: `python3 -m http.server`, then open http://localhost:8000.
