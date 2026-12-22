# henrythach.github.io

Personal website, at [henrythach.com](https://henrythach.com).

One pixel-art Three.js scene per season. The page picks the season from today's date in Portsmouth, NH, or from the link, for example `henrythach.com/#summer`.

- `js/main.js` picks the season and runs the page.
- `js/engine.js` renders at low resolution and snaps colors to a small palette.
- `js/kit.js` holds shared pieces, including the person and his clothes (`OUTFIT`).
- `js/first-snow.js` (home garage gym), `prescott-park.js`, `market-square.js` and `last-leaves.js` (harbor and tugboat) are winter, spring, summer and autumn.
- `stills/` holds the pictures shown when 3D isn't available, and the link preview.

There is no build step. To run it: `python3 -m http.server`, then open http://localhost:8000.
