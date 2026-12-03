# Portal Rooms: source

A hyper-real first-person portal game for the browser. Play it at https://kvendrik.com/portals/, tune it in the
workshop at https://kvendrik.com/portals/workshop/. Agents: start at https://kvendrik.com/portals/llms.md.

- `src/main.tsx` is the game, `src/workshop.tsx` the workshop; `src/ours/` holds the systems added to the Codevember base
  in `src/29-portal/` and `src/shared/`.
- `SKILL.md` is the how-to (recreate it, change it, test it, release it); `RESEARCH.md` the reference.
- The built assets live at https://kvendrik.com/portals/assets/ (copy them into `out/` and `ws/` to run locally).

Build:

    npm ci
    npx esbuild src/main.tsx --bundle --format=esm --outfile=out/app.js --jsx=automatic --minify --target=es2022 --define:process.env.NODE_ENV='"production"'
    npx esbuild src/workshop.tsx --bundle --format=esm --outfile=ws/workshop.js --jsx=automatic --minify --target=es2022 --define:process.env.NODE_ENV='"production"'

Code: MIT (see `LICENSE`). Assets keep their own licences (`credits.md`).
