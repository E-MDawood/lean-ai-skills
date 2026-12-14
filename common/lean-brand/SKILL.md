---
name: lean-brand
description: Lean's visual identity (colours, Cairo font, logos, cover/section/closing layouts) as reusable tokens and assets, taken from Lean's Arabic presentation template. Use it whenever another skill or task produces something that represents a Lean project to clients or management - demo videos, title cards, slides, Word or PDF documents, HTML reports or pages - so the output carries Lean's look. Other skills read brand.json and the logos from this folder instead of defining their own theme; change Lean's look here once and every skill follows.
---

# Lean brand

Lean's look, as data and files other skills reuse. It holds no workflow of its own: a skill that makes a video, a deck, a document or a page loads it and applies it.

Source: Lean's Arabic presentation template (`قالب العرض التقديمي - عربي`, 2026). When Lean shares a newer template or brand book, update this folder from it and every skill that reads it follows.

## Files

| File | What | Used by |
| --- | --- | --- |
| `brand.json` | Colours, font, logo paths and the layouts below, as data | Any script: read it with the path of this skill |
| `brand.css` | The same tokens as CSS variables (`--lean-primary` …) and a few classes | HTML pages, reports, title cards |
| `assets/lean-logo-white.svg` / `.png` | White logo, for the brand blue background | Covers, closing cards |
| `assets/lean-logo-color.svg` / `.png` | Colour logo (blue-to-magenta mark, navy lettering), for white backgrounds | Section cards, documents, pages |

Use the SVG in HTML and video; use the PNG in Word, PowerPoint and PDF tools that do not take SVG. Logo paths in `brand.json` are relative to this folder.

## Colours

| Token | Value | Use |
| --- | --- | --- |
| `primary` | `#1A2DA0` | The brand blue: cover and closing backgrounds, titles on white, thin accent rules |
| `navy` | `#00003B` | Dark text and dark surfaces (for example a caption box) |
| `logoNavy` | `#111C4E` | The logo's lettering only |
| `text` | `#000000` | Body text |
| `white` | `#FFFFFF` | Backgrounds, text on blue |
| `grey` | `#F3F3F3` | Panels and cards on a white page |
| `magenta` | `#A905B7` | The end of the logo's gradient; a small point of colour (for example a pointer), never large areas |

`themePalette` lists the template's other theme colours for charts and diagrams. The slides themselves use almost only blue, black, white and grey: keep to those for anything Lean says in its own voice.

## Font

**Cairo** for Arabic and English (`fonts.stack` as the CSS stack, `fonts.webUrl` to load it in HTML). Weights: 400 body, 600 labels and subtitles, 700 headings, 800 titles. In Office documents, use Cairo when installed and fall back to Segoe UI.

## Layouts

As the template's slides, each a full-bleed page:

- **Cover**: brand blue background, white logo in the top corner opposite the text, the title at the bottom on the start side (right in Arabic), white, 800; a white subtitle under it and a short white line below.
- **Section**: white background, colour logo, title in brand blue, navy subtitle, a short blue line.
- **Closing**: brand blue, the title centred in white ("Thank you", "نهاية العرض"), the white logo centred at the bottom.
- **Content**: white page, grey `#F3F3F3` panels, a thin blue rule on the edge of a panel or under a heading, black or navy text, the small logo in a corner.

Arabic pages are right to left: the start side is the right.

## Rules

- Lean appears where Lean speaks: covers, section and closing cards, headers and footers. Do not restyle a client's product screens or screenshots.
- One logo per page or card; never recolour, stretch or crop it. White logo on blue, colour logo on white.
- Keep it plain and modern: flat colour, rounded corners and soft shadows where a box is needed; no gradients behind text, no decorative lines in other colours.
- A skill may keep a functional colour that is not Lean's when it must stand out on any screen (the demo video's amber highlights). Say so in that skill.

## How another skill uses it

- Find this folder next to the skill (`.claude/skills/lean-brand/`), read `brand.json`, and resolve logos relative to it.
- Fall back to neutral colours and the system font when this skill is not installed, and say so in the run's report.
- Let a project override the brand for a non-Lean client in its own config; never edit this skill for one project.
