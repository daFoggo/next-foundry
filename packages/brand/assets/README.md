# @next-foundry logo kit: Worn lid (Indigo)

The block is the base: a closed, solid foundation. The spark is cut into the lid: it is what you build on top of it. The worn corners keep it calm, with nothing sharp.

## What's in the folder

| Folder                      | Contents                                                                                                                                                                                   |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `svg/`                      | Vector masters. The mark in indigo, white (for dark backgrounds), black and white one-colour versions, and the horizontal and stacked lockups. The word is outlined, so no font is needed. |
| `png/`                      | The mark at 16 to 1024 px in each version (transparent background), plus the lockups at 1x and 2x.                                                                                         |
| `app-icon/`                 | The app icon on a dark and on a light tile, as SVG and as PNG at 1024, 512, 192 and 180 px.                                                                                                |
| `favicon/`                  | `favicon.ico` (16, 32, 48), `favicon.svg`, 16 and 32 px PNGs, `apple-touch-icon.png` (180) and 192/512 icons for a web manifest.                                                           |
| `colors.json`, `colors.css` | The colours, and the rule for making any other colourway from one hue.                                                                                                                     |

## Which file to use

- **On a light background:** `next-foundry-mark-indigo` or `next-foundry-lockup-*-indigo`.
- **On a dark background:** `next-foundry-mark-white` or `next-foundry-lockup-*-white`.
- **One colour only** (print, stamp, engraving): `next-foundry-mark-black` or `next-foundry-mark-mono-white`.
- **Below 24 px:** the indigo mark still reads, but the one-colour mark is crisper.

## Rules

- Keep clear space around the mark of at least a quarter of its width.
- Don't stretch, rotate, outline or add shadows to the mark.
- Don't recolour single faces. To change the colour, make a whole colourway with the rule in `colors.json`.

## Wordmark

The word "@next-foundry" is set in Geist Mono, weight 600, letter spacing -4%, converted to outlines in the lockup SVGs.

## Using it in the apps

`brand/` is the master. Apps hold copies, like any shadcn-style asset: `app/favicon.ico`, `app/icon.svg` and `app/apple-icon.png` (Next file conventions) in `apps/web`, `apps/dashboard` and `apps/docs`; `apps/web/public/logo.svg` for the header; `apps/keycloak-theme/public/favicon.svg`. Change the master first, then copy.
