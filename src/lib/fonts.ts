/**
 * Resolves once the typefaces have arrived, or cannot be had.
 *
 * They come from another server, which can be slow. index.html therefore loads them without
 * holding up the page, and only what depends on the shape of the letters waits here.
 */
const FACES = ['900 expanded 100px Archivo', '600 100px Archivo', 'italic 400 100px "Bodoni Moda"'];

const listed = new Promise<void>((resolve) => {
  const link = document.querySelector<HTMLLinkElement>('#fonts');
  if (!link || link.sheet) return resolve();
  // The first load event is only the preload; the list itself is there with the next one.
  link.addEventListener('load', () => link.sheet && resolve());
  link.addEventListener('error', () => resolve());
});

export const fontsReady: Promise<unknown> = listed
  .then(() => Promise.all(FACES.map((face) => document.fonts.load(face))))
  .catch(() => {});
