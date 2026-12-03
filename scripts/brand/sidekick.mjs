// Shared vector master. All browser, device and social exports use these paths.
export const sidekickPaths = [
  'M52 367C52 218 111 108 230 76C290 59 341 69 360 111C372 137 373 162 362 183C353 201 335 208 311 221C263 247 237 287 220 339L208 375Q201 398 177 398H85Q52 398 52 367Z',
  'M244 370C254 324 277 283 310 256C337 234 370 224 400 237C430 250 444 277 439 309C434 350 408 380 371 392Q351 398 326 398H269Q238 398 244 370Z',
];

export const palettes = {
  classic: {
    tile: 'hsl(256 82% 53%)',
    tileHex: '#5925e9',
    backgroundHex: '#111117',
    main: 'white',
    buddy: 'hsl(265 75% 93%)',
  },
};

export function mark(palette, mono) {
  return sidekickPaths
    .map(
      (d, i) =>
        `<path fill="${mono ?? (i ? palette.buddy : palette.main)}" d="${d}"/>`
    )
    .join('');
}

export function svg(content, width = 512, height = width) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">${content}</svg>\n`;
}

export function tile(palette, { fullBleed = false, maskable = false } = {}) {
  const inset = maskable
    ? 'translate(64 64) scale(.75)'
    : 'translate(25.6 25.6) scale(.9)';

  return svg(
    `<rect width="512" height="512" rx="${fullBleed ? 0 : 136}" fill="${palette.tile}"/><g transform="${inset}">${mark(palette)}</g>`
  );
}
