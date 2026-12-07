# Aideon AI site design

Every page served from `aideon-ai.github.io` uses this design. That includes this homepage and every project site under it, such as `/engineering/`. A visitor who moves between projects must see one site.

The Engineering site (Starlight) is the reference site, and its `site/src/styles/aideon.css` sets the same values. If you change a value, change it on every site in the same release. Then run the [design check](#check-a-change).

## Colour

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| Ground | `#fbf8f0` | `#17182b` | Page background |
| Navigation | `#fbf8f0` | `#21223a` | Header bar |
| Navigation line | `#f2ead7` | `#17182b` | Header bottom border |
| Text | `#262626` | `#dddddd` | Body text and links |
| Heading | `#262626` | `#f5f5f5` | Headings, brand and header links |
| Secondary | `#5c5a55` | `#a3a5bd` | Supporting text |
| Line | `#d4cbb8` | `#444767` | Dividers |
| Accent | `#243ec3` | `#a9baff` | Primary buttons and focus outlines |
| Accent text | `#ffffff` | `#17182b` | Text on accent |
| Selection | `#d9e0ff` | `#353e75` | Selected text |

All text pairs meet the Web Content Accessibility Guidelines (WCAG) AA contrast ratio of 4.5:1. Links use the text colour with an underline, not the accent.

## Light and dark

Offer Dark, Light and Auto. Auto follows the system setting. Store the choice in `localStorage` under `starlight-theme`, with `dark`, `light` or an empty value for Auto. Set `data-theme` on the `html` element before the first paint. All sites share one origin, so a choice made on one site applies on every site.

## Type

| Element | Face | Size | Weight |
| --- | --- | --- | --- |
| Body | Geist | 1rem, line height 1.75 | 400 |
| Homepage headline | Newsreader | `clamp(3.1rem, 5.9vw, 5.9rem)`, line height 0.99, tracking -0.025em | 500 |
| Page title | Newsreader | `clamp(2.25rem, 4vw, 3.25rem)`, line height 1.08 | 500 |
| Section heading (h2) | Newsreader | `clamp(1.75rem, 2.6vw, 2.25rem)` on content pages | 500 |
| Lower headings (h3 to h6) | Geist | Starlight scale | 600 |
| Code | Geist Mono | 0.875rem | 400 |

## Header

- The header is a full-width bar on the navigation colour, with a 1px navigation-line border. It is 4rem high including the border, or 3.5rem below 50em.
- The content is at most 82rem wide, with 1.5rem side padding, or 1rem below 50em.
- The brand is the Aideon symbol (2rem, transparent ground), then "Aideon AI", at 1.125rem and weight 600. A project site adds its name after a vertical rule, as in "Aideon AI | Engineering". Below 32rem, a project site shows only its own name.
- Navigation links follow the brand, at weight 500, in the heading colour. The current page or section is underlined.
- The end of the bar has the search field if the site has one. The GitHub icon and the theme selector come after it.

## Layout

- The homepage content is at most 76rem wide.
- A page has at most one page menu, on the left. Do not add a second menu, such as "On this page" on the right.
- A project with sections links them in the header. The left menu lists only the pages of the current section, with the current page's headings (h2) nested under it. Every docs page has this menu, including a section with one page.
- A page without a menu, such as a homepage or a not-found page, uses a 45rem column, centred.
- A page title is in a band above a full-width line.
- On narrow screens, a page has one menu button.

## Buttons

Primary buttons use the accent colour, with a 0.4rem radius. They are `0.9375rem 1.25rem` and 1rem text from 50rem up, and `0.4375rem 1.125rem` and 0.875rem text below that. On hover, the button uses the text colour.

## Logo and favicon

Use the Aideon symbol on a transparent ground, 256 × 256 pixels, as the header mark and as the favicon. The organisation profile has full logos for light and dark themes in `aideon-ai/.github/profile/static/`.

## Not-found pages

Each site has a `404.html` with the shared header, a page title "Page not found" and links back. GitHub Pages uses this repository's `404.html` for paths outside the project sites.

## Check a change

`tools/design-check.mjs` serves this repository and each project's built site, as GitHub Pages does. It crawls every linked page at 1440px and 390px wide, in light and dark. The check reports any shared value that differs between pages, horizontal overflow, axe WCAG 2.1 AA violations and theme-sharing failures. It exits with status 1 if it finds anything.

Run it from a folder that has `playwright` and `axe-core` installed, such as Engineering's `site/` folder after `npm run build`:

```sh
node ../../aideon-ai.github.io/tools/design-check.mjs ../../aideon-ai.github.io engineering=dist
```

Add a `<path>=<built folder>` argument for each project site.
