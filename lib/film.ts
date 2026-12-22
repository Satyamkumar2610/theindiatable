import { tokens } from "./tokens";

/**
 * Plays a pre-rendered camera move on a canvas, a frame at a time, at whatever
 * position the scroll (or a tween) asks for.
 *
 * All the frames of one shape travel in a single file, coarse to fine: the
 * first few cover the whole move, so the scene works long before the file has
 * finished arriving. Frames stay compressed in memory; only the ones around the
 * playhead are decoded. While the view changes fast, one whole frame is shown at
 * a time: fading between two would show every chair twice. On top of the frames the candles are kept alive: each
 * flame stretches and leans, and its light breathes, while nothing scrolls.
 */
type Header = {
  count: number;
  flames: number;
  /** Where each frame stands along the move, in ten-thousandths. They are closest where the view changes fastest. */
  at: number[];
  /** From this frame on, neighbours are so alike that one can be faded into the next. */
  soft: number;
  /** Frame number and size in bytes, in file order. */
  frames: [number, number][];
};

export type Film = {
  /** 0 to 1 along the camera move. */
  seek: (t: number) => void;
  /** Turns up the lamp over the empty chair in the last frame, where there is a picture of it. */
  light: (on: boolean) => void;
  load: () => void;
  /** Resolves when the whole move can be shown, if only coarsely. Rejects if the file cannot be read. */
  ready: Promise<void>;
  destroy: () => void;
};

/** Decoded frames kept either side of the playhead, and the coarse ones that are never dropped. */
const NEAR = 8;
const ANCHOR = 8;
/** Every fourth frame is enough to begin with. */
const START = 4;
/** Values per flame: x, y, height (ten-thousandths of the picture) and how far it is lit (thousandths). */
const STRIDE = 4;

const glow = (size: number, stops: [number, string][]) => {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const g = c.getContext("2d");
  if (!g) return c;
  const r = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  stops.forEach(([at, colour]) => r.addColorStop(at, colour));
  g.fillStyle = r;
  g.fillRect(0, 0, size, size);
  return c;
};

export function createFilm(canvas: HTMLCanvasElement, still: HTMLImageElement, src: string, litSrc?: string): Film {
  const ctx = canvas.getContext("2d", { alpha: false });
  const { width: W, height: H } = canvas;
  const abort = new AbortController();
  const blobs = new Map<number, Blob>();
  const pictures = new Map<number, ImageBitmap>();
  const decoding = new Set<number>();
  let head: Header | null = null;
  let flames: Int16Array | null = null;
  let finest: ImageBitmap | null = null;
  let lit: ImageBitmap | null = null;
  let dead = false;
  let loading = false;
  let raf = 0;
  let target = 0;
  let moved = 0;
  let pos = 0;
  let last = 0;
  let drawn = 0;
  let lamp = 0;
  let lampOn = false;

  let settle: { ok: () => void; no: (e: unknown) => void };
  const ready = new Promise<void>((ok, no) => (settle = { ok, no }));
  ready.catch(() => {});

  const halo = glow(128, [
    [0, tokens.goldLight],
    [0.25, `${tokens.gold}66`],
    [1, `${tokens.gold}00`],
  ]);

  const decode = (i: number) => {
    const blob = blobs.get(i);
    if (!blob || pictures.has(i) || decoding.has(i)) return;
    decoding.add(i);
    createImageBitmap(blob)
      .then((b) => (dead ? b.close() : void pictures.set(i, b)))
      .catch(() => {})
      .finally(() => decoding.delete(i));
  };

  const read = async () => {
    const res = await fetch(src, { signal: abort.signal });
    if (!res.ok || !res.body) throw new Error(`Film ${res.status}`);
    const reader = res.body.getReader();
    let rest = new Uint8Array(0);
    let next = 0;
    let flamesAt = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      const all = new Uint8Array(rest.length + value.length);
      all.set(rest);
      all.set(value, rest.length);
      rest = all;
      if (!head) {
        if (rest.length < 8) continue;
        const size = new DataView(rest.buffer).getUint32(4, true);
        if (rest.length < 8 + size) continue;
        head = JSON.parse(new TextDecoder().decode(rest.subarray(8, 8 + size))) as Header;
        flamesAt = head.count * head.flames * STRIDE * 2;
        rest = rest.slice(8 + size);
      }
      if (!flames) {
        if (rest.length < flamesAt) continue;
        flames = new Int16Array(rest.slice(0, flamesAt).buffer);
        rest = rest.slice(flamesAt);
      }
      while (next < head.frames.length && rest.length >= head.frames[next][1]) {
        const [i, size] = head.frames[next++];
        blobs.set(i, new Blob([rest.slice(0, size)], { type: "image/webp" }));
        rest = rest.slice(size);
        if (i % ANCHOR === 0 || i === head.count - 1) decode(i);
        if (next === Math.min(head.frames.length, 2 + Math.floor((head.count - 1) / START))) settle.ok();
      }
    }
    if (!head) throw new Error("Film is empty");
    settle.ok();
  };

  /** Which frame, or how far between which two, stands at `t`. */
  const place = (t: number) => {
    if (!head) return 0;
    const { at } = head;
    const i = at.findIndex((a) => a >= t * 1e4);
    if (i < 0) return at.length - 1;
    return i && i - 1 + (t * 1e4 - at[i - 1]) / (at[i] - at[i - 1]);
  };

  /** The frame itself or, until it has arrived, the closest one that has. */
  const nearest = (i: number) => {
    for (let d = 0; head && d < head.count; d++) {
      const f = pictures.has(i - d) ? i - d : pictures.has(i + d) ? i + d : -1;
      if (f >= 0) return f;
    }
    return -1;
  };

  // The last frame is swapped for the photograph in the page: the same picture, sharper. It is decoded from
  // the file, because a responsive <img> reports sizes that are not its real pixels.
  const bitmap = (url: string, use: (b: ImageBitmap) => void) => {
    // Asked for as an image, not with fetch, so that the copy the page already has is used again.
    const img = new Image();
    img.src = url;
    img
      .decode()
      .then(() => createImageBitmap(img))
      .then((b) => (dead ? b.close() : use(b)))
      .catch(() => {});
  };
  const sharpen = () => bitmap(still.currentSrc, (b) => (finest = b));
  if (still.complete && still.naturalWidth) sharpen();
  else still.addEventListener("load", sharpen, { once: true, signal: abort.signal });

  const picture = (i: number) => (head && finest && i === head.count - 1 ? finest : pictures.get(i));

  const draw = (now: number) => {
    if (!ctx || !head || !flames) return;
    const lo = Math.floor(pos);
    const hi = Math.min(head.count - 1, lo + 1);
    const mix = pos - lo;
    const both = lo >= head.soft && pictures.has(lo) && pictures.has(hi);
    const base = both ? lo : nearest(Math.round(pos));
    const under = picture(base);
    if (!under) return;
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1;
    ctx.drawImage(under, 0, 0, W, H);
    // The same room with the lamp over the empty chair turned up.
    if (lit && lamp > 0.01 && pos > head.count - 1.5) {
      ctx.globalAlpha = lamp;
      ctx.drawImage(lit, 0, 0, W, H);
      ctx.globalAlpha = 1;
    }
    const over = both && mix > 0.01 ? picture(hi) : undefined;
    if (over) {
      ctx.globalAlpha = mix;
      ctx.drawImage(over, 0, 0, W, H);
      ctx.globalAlpha = 1;
    }

    const s = now / 1000;
    const a = base * head.flames * STRIDE;
    const b = hi * head.flames * STRIDE;
    const alight: { x: number; y: number; h: number; flame: number; breath: number; lean: number }[] = [];
    for (let c = 0; c < head.flames; c++) {
      const [p, n] = [a + c * STRIDE, b + c * STRIDE];
      const flame = flames[p + 3] / 1000;
      if (!flame) continue;
      const go = over && flames[n + 3] ? mix : 0;
      const at = (k: number) => (flames![p + k] + (flames![n + k] - flames![p + k]) * go) / 1e4;
      alight.push({
        x: at(0) * W,
        y: at(1) * H,
        h: at(2) * H,
        flame,
        breath: 0.5 * Math.sin(s * 6.1 + c * 2.1) + 0.3 * Math.sin(s * 11.3 + c * 5.3) + 0.2 * Math.sin(s * 19.7 + c * 1.7),
        lean: 0.6 * Math.sin(s * 2.3 + c * 3.7) + 0.4 * Math.sin(s * 7.9 + c * 1.3),
      });
    }

    // At rest, the flames themselves: the same pixels, stretched and leaned from the wick.
    // All of them before any light is added, or each would paint over its neighbour's glow.
    if (!over) {
      const [kx, ky] = [under.width / W, under.height / H];
      for (const { x, y, h, breath, lean } of alight) {
        if (h < 7) continue;
        const [w, up] = [h * 0.5, h * 1.35];
        ctx.save();
        ctx.beginPath();
        ctx.rect(x - w, y - up, w * 2, up);
        ctx.clip();
        ctx.transform(1, 0, -0.07 * lean, 1 + 0.09 * breath, x, y);
        ctx.drawImage(under, (x - w) * kx, (y - up) * ky, w * 2 * kx, up * ky, -w, -up, w * 2, up);
        ctx.restore();
      }
    }

    // Their light. Far candles stand close together, so each gives less: it must not add up to a haze.
    ctx.globalCompositeOperation = "lighter";
    for (const { x, y, h, flame, breath } of alight) {
      const r = h * 2.4 * (1 + 0.08 * breath);
      ctx.globalAlpha = Math.max(0, flame * Math.min(1, h / 42) * (0.14 + 0.08 * breath));
      ctx.drawImage(halo, x - r, y - h * 0.5 - r, r * 2, r * 2);
    }
    ctx.globalCompositeOperation = "source-over";

    ctx.globalAlpha = 1;
  };

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    if (!head) return;
    const dt = Math.min(64, now - last);
    last = now;
    const want = place(target);
    // Between frames while it moves; on a whole, sharp frame as soon as it rests.
    const goal = now - moved > 120 ? Math.round(want) : want;
    const step = (goal - pos) * (1 - Math.exp(-dt / 55));
    const moving = Math.abs(goal - pos) > 0.004;
    pos = moving ? pos + step : goal;
    lamp += ((lampOn ? 1 : 0) - lamp) * (1 - Math.exp(-dt / 220));

    // Candlelight alone needs no more than 30 frames a second.
    if (!moving && now - drawn < 31) return;
    drawn = now;
    const mid = Math.round(pos);
    for (let i = mid - 3; i <= mid + 6; i++) decode(i);
    pictures.forEach((p, i) => {
      if (Math.abs(i - mid) <= NEAR || i % ANCHOR === 0 || i === head!.count - 1) return;
      p.close();
      pictures.delete(i);
    });
    draw(now);
  };

  // The last entry is the current one: a fast scroll can deliver several at once.
  const io = new IntersectionObserver((entries) => {
    cancelAnimationFrame(raf);
    if (entries[entries.length - 1].isIntersecting) raf = requestAnimationFrame(tick);
  });
  io.observe(canvas);

  return {
    ready,
    seek(t) {
      if (t === target) return;
      target = t;
      moved = performance.now();
    },
    light(on) {
      lampOn = on;
    },
    load() {
      if (loading) return;
      loading = true;
      read()
        .then(() => {
          if (litSrc && !dead) bitmap(litSrc, (b) => (lit = b));
        })
        .catch((e) => settle.no(e));
    },
    destroy() {
      dead = true;
      abort.abort();
      io.disconnect();
      cancelAnimationFrame(raf);
      pictures.forEach((p) => p.close());
      finest?.close();
      lit?.close();
      finest = lit = null;
      pictures.clear();
      blobs.clear();
    },
  };
}
