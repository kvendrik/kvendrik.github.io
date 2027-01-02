# Adding a project to Studio

Add one JSON manifest per project here. Use the [agent guide](../../public/studio/llms.txt) for a complete example and the review workflow.

- Set `game` to the live page. Supply `info.genre`, `info.updated`, `info.description`, `info.cover`, `info.devices` and `info.desktopOnly`. For an experience other than a game, use `info.action` for the link label.
- Set `info.updated` to the latest public release date (YYYY-MM-DD) and update it when the live experience changes. Studio-only edits leave that date alone. Name the genre clearly, for example “First-person shooter”.
- Use an image from the project that reads well in both a wide banner and a square thumbnail. Describe what a visitor actually does in a sentence or two.
- Update the source adapter or generator if one exists. Portals and Piping Hot use the adapters in `studio/`. For They Waved Back, edit `twb/tools/site/manifest.py` and regenerate `twb.json`.
- Run `bun run build` and `bun test studio`. Check the panel, live link, and copy action on desktop and phone, including a direct asset link.
