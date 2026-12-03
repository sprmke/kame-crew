import { mkdir, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

import { mark, palettes, svg, tile } from './sidekick.mjs';

const selected = process.argv[2] ?? 'classic';
if (!Object.hasOwn(palettes, selected ?? '')) {
  throw new Error(
    'The approved palette is Classic violet: node scripts/brand/generate.mjs classic'
  );
}
const palette = palettes[selected];
const candidate = process.argv.includes('--candidate');
const root = new URL(
  candidate ? `../../generated_images/sidekick-${selected}/` : '../../public/',
  import.meta.url
);
const brand = new URL('brand/', root);
await mkdir(brand, { recursive: true });
const save = (name, data) => writeFile(new URL(name, root), data);
const png = (source, width, height = width) =>
  sharp(Buffer.from(source)).resize(width, height).png().toBuffer();
const icon = tile(palette);
const full = tile(palette, { fullBleed: true });
const masked = tile(palette, { fullBleed: true, maskable: true });
await save('brand/kame-crew-icon.svg', icon);
await save('logo.svg', icon);
await save('favicon.svg', icon);
for (const size of [512, 1024, 2048])
  await save(`brand/kame-crew-icon-${size}.png`, await png(icon, size));
for (const [name, color] of [
  ['color', undefined],
  ['white', 'white'],
  ['dark', 'hsl(240 10% 12%)'],
]) {
  const source = svg(mark(palette, color));
  await save(`brand/kame-crew-mark-${name}.svg`, source);
  await save(`brand/kame-crew-mark-${name}-1024.png`, await png(source, 1024));
}
for (const size of [16, 32, 48])
  await save(`favicon-${size}x${size}.png`, await png(icon, size));
const sizes = [16, 32, 48, 256];
const frames = await Promise.all(sizes.map((size) => png(icon, size)));
const header = Buffer.alloc(6 + frames.length * 16);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(frames.length, 4);
let offset = header.length;
frames.forEach((frame, i) => {
  const entry = 6 + i * 16;
  header[entry] = sizes[i] === 256 ? 0 : sizes[i];
  header[entry + 1] = header[entry];
  header.writeUInt16LE(1, entry + 4);
  header.writeUInt16LE(32, entry + 6);
  header.writeUInt32LE(frame.length, entry + 8);
  header.writeUInt32LE(offset, entry + 12);
  offset += frame.length;
});
await writeFile(
  candidate
    ? new URL('favicon.ico', root)
    : new URL('../../app/favicon.ico', import.meta.url),
  Buffer.concat([header, ...frames])
);
for (const size of [120, 152, 167, 180])
  await save(`brand/apple-touch-icon-${size}.png`, await png(full, size));
await save('apple-touch-icon.png', await png(full, 180));
await save('brand/kame-crew-app-store-1024.png', await png(full, 1024));
for (const size of [96, 192, 512])
  await save(`icon-${size}.png`, await png(full, size));
for (const size of [192, 512])
  await save(`icon-maskable-${size}.png`, await png(masked, size));
await save('safari-pinned-tab.svg', svg(mark(palette, 'black')));
await save(
  'notification-badge.png',
  await png(svg(mark(palette, 'white')), 96)
);
for (const size of [150, 310])
  await save(`mstile-${size}x${size}.png`, await png(full, size));
await save(
  'browserconfig.xml',
  `<?xml version="1.0" encoding="utf-8"?><browserconfig><msapplication><tile><square150x150logo src="/mstile-150x150.png"/><square310x310logo src="/mstile-310x310.png"/><TileColor>${palette.tileHex}</TileColor></tile></msapplication></browserconfig>`
);
await save(
  'site.webmanifest',
  JSON.stringify(
    {
      id: '/',
      name: 'KameCrew',
      short_name: 'KameCrew',
      description: 'A team of AI companions',
      lang: 'en',
      dir: 'ltr',
      start_url: '/',
      scope: '/',
      display: 'standalone',
      categories: ['productivity', 'utilities'],
      background_color: palette.backgroundHex,
      theme_color: palette.tileHex,
      icons: [96, 192, 512].flatMap((size) => [
        {
          src: `/icon-${size}.png`,
          sizes: `${size}x${size}`,
          type: 'image/png',
          purpose: 'any',
        },
        ...(size === 96
          ? []
          : [
              {
                src: `/icon-maskable-${size}.png`,
                sizes: `${size}x${size}`,
                type: 'image/png',
                purpose: 'maskable',
              },
            ]),
      ]),
      shortcuts: [
        {
          name: 'Open workspace',
          short_name: 'Workspace',
          url: '/workspace',
          icons: [{ src: '/icon-96.png', sizes: '96x96' }],
        },
        {
          name: 'Choose companions',
          short_name: 'Companions',
          url: '/assistants',
          icons: [{ src: '/icon-96.png', sizes: '96x96' }],
        },
      ],
    },
    null,
    2
  ) + '\n'
);
function lockup(dark) {
  return svg(
    `${dark ? '<rect width="1100" height="240" fill="hsl(240 15% 8%)"/>' : ''}<g transform="translate(20 20) scale(.390625)">${icon.replace(/<\/?svg[^>]*>/g, '')}</g><text x="260" y="156" fill="${dark ? 'white' : 'hsl(240 10% 12%)'}" font-family="Arial,Helvetica,sans-serif" font-size="100" font-weight="700" letter-spacing="-4">KameCrew</text>`,
    1100,
    240
  );
}
for (const mode of ['light', 'dark']) {
  const source = lockup(mode === 'dark');
  await save(`brand/kame-crew-lockup-${mode}.svg`, source);
  await save(
    `brand/kame-crew-lockup-${mode}.png`,
    await png(source, 2200, 480)
  );
}
function social(width, height, dark = false) {
  return svg(
    `<rect width="${width}" height="${height}" fill="${dark ? 'hsl(240 15% 8%)' : 'hsl(240 20% 99%)'}"/><g transform="translate(80 80) scale(.32)">${icon.replace(/<\/?svg[^>]*>/g, '')}</g><text x="80" y="${height / 2 + 68}" font-family="Arial,Helvetica,sans-serif" font-size="96" font-weight="700" fill="${dark ? 'white' : 'hsl(240 10% 12%)'}" letter-spacing="-4">KameCrew</text><text x="84" y="${height / 2 + 132}" font-family="Arial,Helvetica,sans-serif" font-size="34" fill="${dark ? 'hsl(240 12% 80%)' : 'hsl(240 5% 46%)'}">A team of AI companions</text>`,
    width,
    height
  );
}
for (const [name, width, height, dark] of [
  ['og-image.png', 1200, 630, false],
  ['brand/og-image-dark.png', 1200, 630, true],
  ['brand/twitter-card.png', 1200, 600, false],
  ['brand/social-square.png', 1200, 1200, false],
])
  await save(name, await png(social(width, height, dark), width, height));
const embedded = icon.replace(/<\/?svg[^>]*>/g, '');
const preview = svg(
  `<rect width="1400" height="1000" fill="hsl(240 20% 99%)"/><text x="72" y="90" font-family="Arial,Helvetica,sans-serif" font-size="42" font-weight="700">KameCrew · Sidekick</text><g transform="translate(72 150) scale(.7)">${embedded}</g><rect x="560" y="150" width="768" height="390" rx="24" fill="hsl(240 15% 8%)"/><g transform="translate(610 205) scale(.45)">${embedded}</g><text x="890" y="345" font-family="Arial,Helvetica,sans-serif" font-size="48" fill="white">KameCrew</text><text x="72" y="620" font-family="Arial,Helvetica,sans-serif" font-size="28">Browser and device sizes</text>${[16, 32, 48, 96, 180].map((size, i) => `<g transform="translate(${72 + i * 240} 680) scale(${size / 512})">${embedded}</g><text x="${72 + i * 240}" y="920" font-family="Arial,Helvetica,sans-serif" font-size="22">${size}px</text>`).join('')}`,
  1400,
  1000
);
await save('brand/brand-preview.svg', preview);
await save('brand/brand-preview.png', await png(preview, 1400, 1000));
console.log(`Generated Sidekick brand assets (${selected}).`);
