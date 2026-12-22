# Piping hot

The game at https://kvendrik.com/piping-hot/. What is served lives in `public/piping-hot/`; this folder holds the tools around it.

- `sim.js`, `levels.js`, `demos.js`, `draw.js`, `sound.js` and `game.js` are the game as it came out of its one prompt. The splash says so, so keep changes out of them, or change the splash.
- `index.html`, `splash.js` and `phone-sound.js` were added around it for the site: the splash, the share tags, and sound that plays on an iPhone with the ring switch on silent.

Tools (Node, Playwright and ffmpeg; they need network for the fonts):

- `node solve.js` checks that every level can be finished and rewrites `demos.js`. `node sloppy.js all` plays badly on purpose.
- `node film-runs.js` finds good-looking runs for the film. `node film.js og` renders `og.mp4` (1200x630, for link previews, keep it well under 10 MB), `node film.js post` renders `piping-hot.mp4` (1080x1350, to attach to a post).
- `node stills.js` renders `og.jpg` and the icons.
