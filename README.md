# Cookies Encode website

Static site, built on the Cookies Encode Brand Book (Midnight, Cool White, Pale Champagne; Jost, Inter, JetBrains Mono).

## How it's built
- `src/partials/` holds the shared logo sprite, header (with the menu) and footer.
- `src/pages/` holds one file per page. The `<!--meta {...} -->` block at the top sets the title, description, URL path, active menu item and any extra schema.
- `assets/css/main.css` is the design system. `assets/js/main.js` handles the header, mobile menu and scroll reveals.
- Run `python3 build.py` to generate every page's `index.html` at its URL path (GitHub Pages ready).

Placeholders still to confirm are marked `PLACEHOLDER` in the source.
