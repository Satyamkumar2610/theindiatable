"use client";

import { useRef } from "react";
import { TableFilm, film } from "@/components/motif/TableFilm";
import { InviteButton } from "@/components/ui/Button";
import { LinkArrow } from "@/components/ui/LinkArrow";
import { Section } from "@/components/ui/Section";
import { engagement, invitation, stages } from "@/content/site";
import type { Film } from "@/lib/film";
import { onFirstInteraction, useMotion } from "@/lib/use-motion";

/** Seconds the scene runs when it plays by itself, and how long it will wait for its pictures before starting. */
const PLAY = 6;
const PATIENCE = 2500;

/**
 * [08] Engagement. "The table is set." The visitor is drawn back along a table
 * for thirty as its candles catch, pair by pair, until the whole room is lit
 * and one chair, at the near end, has been drawn back for them. Only then is
 * the line spoken and the invitation offered.
 * Desktop: the scroll moves the camera. Phones: it plays once.
 */
export function Engagement() {
  const root = useRef<HTMLElement>(null);
  const stage = stages[7];

  useMotion(root, (el, { gsap, ScrollTrigger }, c) => {
    const q = gsap.utils.selector(el);
    const scene = q(".seat-stage")[0] as HTMLElement;
    const box = q(".film")[0] as HTMLElement;
    const canvas = q(".film-canvas")[0] as HTMLCanvasElement;
    const still = q(".film-still")[0] as HTMLImageElement;
    const cta = q(".eng-cta")[0] as HTMLElement;

    // The finished photograph is enough for anyone saving data.
    const thrifty = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    const shape = c.desktop ? film.wide : film.tall;
    canvas.width = shape.width;
    canvas.height = shape.height;
    const camera = { t: 0 };

    // The player and its pictures are fetched once someone is reading, from three screens away.
    let table: Film | undefined;
    let gone = false;
    let asked = false;
    let settled: { ok: () => void; no: (e: unknown) => void };
    const ready = new Promise<void>((ok, no) => (settled = { ok, no }));
    const load = () => {
      if (asked) return;
      asked = true;
      import("@/lib/film")
        .then(({ createFilm }) => {
          if (gone) return;
          table = createFilm(canvas, still, shape.src, shape.lit);
          table.seek(camera.t);
          table.load();
          return table.ready.then(settled.ok);
        })
        .catch((e) => settled.no(e));
    };
    let off = () => {};
    const io = new IntersectionObserver(
      (entries) => {
        if (thrifty || !entries.some((e) => e.isIntersecting)) return;
        io.disconnect();
        off = onFirstInteraction(load);
        if (window.scrollY > 0) load();
      },
      { rootMargin: "300% 0px" },
    );
    io.observe(box);

    // One second long in all: scrubbed across the scene, or stretched to PLAY seconds.
    // The words wait for the last candle; the finished scene then holds for a beat.
    const tl = gsap.timeline({
      defaults: { ease: "power3.out" },
      paused: !c.desktop,
      scrollTrigger: c.desktop
        ? { trigger: scene, start: "top 18%", end: "bottom 108%", scrub: true }
        : undefined,
    });
    if (!c.desktop) tl.timeScale(1 / PLAY);

    tl.fromTo(camera, { t: 0 }, { t: 1, duration: 0.84, ease: c.desktop ? "none" : "sine.inOut", onUpdate: () => table?.seek(camera.t) }, 0)
      .fromTo(q(".film-shade"), { opacity: 0 }, { opacity: 1, duration: 0.16, ease: "none" }, 0.66)
      .fromTo(q(".eng-title"), { opacity: 0, y: 28 }, { opacity: 1, y: 0, duration: 0.13 }, 0.72)
      .fromTo(q(".eng-body"), { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.1 }, 0.77)
      .fromTo(cta, { opacity: 0, y: 18 }, { opacity: 1, y: 0, duration: 0.1 }, 0.81)
      .fromTo(q(".eng-after"), { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.09 }, 0.85)
      .to({}, { duration: 0.06 });

    // No film: the finished photograph stands in, with every word on it. If the scene is still ahead it
    // also gives up its scroll length, so nobody scrolls through a picture that does not move.
    const settleForStill = () => {
      box.dataset.still = "true";
      tl.scrollTrigger?.kill(false, true);
      tl.progress(1);
      if (box.getBoundingClientRect().top < window.innerHeight) return;
      scene.style.setProperty("--scene-h", "100svh");
      ScrollTrigger.refresh();
    };
    if (thrifty) settleForStill();
    else ready.catch(settleForStill);

    let wait = 0;
    if (!c.desktop) {
      ScrollTrigger.create({
        trigger: box,
        start: "top 45%",
        once: true,
        onEnter: () => {
          const start = () => {
            window.clearTimeout(wait);
            tl.play();
          };
          wait = window.setTimeout(start, PATIENCE);
          ready.then(start, start);
        },
      });
    }

    // Reaching for the invitation turns up the lamp over the empty chair.
    const lightOn = () => table?.light(true);
    const lightOff = () => table?.light(false);
    cta.addEventListener("pointerenter", lightOn);
    cta.addEventListener("pointerleave", lightOff);
    cta.addEventListener("focus", lightOn);
    cta.addEventListener("blur", lightOff);

    // A keyboard reaches the button before the scroll does: take the scene to its end, so focus is never on something unseen.
    const settle = (e: FocusEvent) => {
      if (tl.progress() > 0.98 || !(e.target as HTMLElement).matches(":focus-visible")) return;
      if (c.desktop) tl.scrollTrigger?.scroll(tl.scrollTrigger.end);
      else tl.progress(1);
    };
    el.addEventListener("focusin", settle);

    return () => {
      el.removeEventListener("focusin", settle);
      cta.removeEventListener("pointerenter", lightOn);
      cta.removeEventListener("pointerleave", lightOff);
      cta.removeEventListener("focus", lightOn);
      cta.removeEventListener("blur", lightOff);
      window.clearTimeout(wait);
      io.disconnect();
      off();
      gone = true;
      table?.destroy();
    };
  });

  return (
    <Section ref={root} stage={stage} ground="black">
      <div className="seat-stage scene" style={{ ["--scene-h" as string]: "330svh" }}>
        <div className="scene-pin isolate overflow-hidden">
          <TableFilm alt={engagement.tableAlt} />

          <div className="eng-copy">
            <h2 id="engagement-title" className="eng-title font-display text-h2 text-text">
              {engagement.headline}
            </h2>
            <p className="eng-body text-text-soft">{engagement.body}</p>

            <InviteButton href={engagement.cta.href} className="eng-cta">
              {engagement.cta.label}
            </InviteButton>

            <div className="eng-after">
              <ul className="eng-links">
                {engagement.intents.map((i) => (
                  <li key={i.intent}>
                    <LinkArrow href={i.href}>{i.label}</LinkArrow>
                  </li>
                ))}
              </ul>
              <p className="text-[0.95rem] text-text-soft">{invitation.promise}</p>
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}
