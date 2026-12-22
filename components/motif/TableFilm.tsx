import { getImageProps } from "next/image";

/** One rendered scene in two shapes. The still is its last frame; the .bin holds the camera move (see lib/film). */
export const film = {
  wide: { src: "/film/table-wide.bin", lit: "/film/table-wide-lit.webp", width: 1920, height: 1080 },
  /** No lit version: it answers a hovering pointer, which phones do not have. */
  tall: { src: "/film/table-tall.bin", lit: undefined, width: 828, height: 1472 },
} as const;

/**
 * The long table by candlelight. What is in the page is a photograph of the
 * finished scene, so it is complete without motion; the canvas over it plays
 * the camera move when the section asks for it. (getImageProps rather than
 * next/image, which cannot switch shape by screen.)
 */
export function TableFilm({ alt }: { alt: string }) {
  const common = { alt, sizes: "100vw" };
  const { props: wide } = getImageProps({ ...common, src: "/film/table-wide.webp", width: 1920, height: 1080 });
  const { props: tall } = getImageProps({ ...common, src: "/film/table-tall.webp", width: 828, height: 1472 });

  return (
    <div className="film">
      <picture>
        <source media="(min-width: 64rem)" srcSet={wide.srcSet} sizes="100vw" />
        <img {...tall} alt={alt} className="film-still" />
      </picture>
      <canvas className="film-canvas" aria-hidden="true" />
      <span className="film-shade" aria-hidden="true" />
    </div>
  );
}
