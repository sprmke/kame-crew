# KameCrew Sidekick assets

The approved Sidekick direction uses two rounded companion panels on a violet tile.
`scripts/brand/sidekick.mjs` owns the vector geometry and palette definitions.
Every size comes from that master, with flat fills and no gradients.

Approved palette: **01 Classic violet**, with a white main panel and pale lilac
companion panel on a solid violet tile. This is the only installed palette.

Regenerate all installed assets:

```sh
node scripts/brand/generate.mjs
```

This writes `public/` and `app/favicon.ico`. Add `classic --candidate` to write a
review copy under `generated_images/sidekick-classic/` instead. The generator
uses the Sharp module installed with Next.js.

| Use             | Outputs                                                         |
| --------------- | --------------------------------------------------------------- |
| Primary         | Icon SVG and 512/1024/2048 PNG; `/logo.svg` compatibility alias |
| Marks           | Transparent color, white and dark SVG and 1024 PNG              |
| Wordmarks       | Light/dark SVG and 2200×480 PNG                                 |
| Browser         | SVG favicon; 16/32/48 PNG; ICO with 16/32/48/256 frames         |
| Apple           | 120/152/167/180 touch icons; full-bleed 1024 store artwork      |
| Android/install | 96/192/512 icons; 192/512 maskable icons                        |
| Safari/Windows  | Monochrome pinned tab; Windows tile images and browser config   |
| Sharing         | 1200×630 Open Graph light/dark; 1200×600 Twitter; 1200 square   |
| Review          | `brand/brand-preview.svg` and PNG, including small sizes        |

Native icons are full bleed; maskable icons scale the mark inside the central
safe circle. Notification artwork is a white transparent glyph. Store images are
artwork exports, not store submissions. The manifest supplies install metadata,
without adding offline behavior.

`BrandIcon` in `components/common/logo.tsx` is used by the wordmark on landing
navigation/footer, sign-in and app headers, and by chat empty states and the
landing workspace preview. Feature and pricing sparkles retain their functional
meaning and are not application logos.

The root layout declares icons, manifest, Apple settings, Open Graph and Twitter
metadata. `NEXT_PUBLIC_APP_URL` supplies the public origin; the Vercel production
project origin is the fallback, then localhost for local development.
