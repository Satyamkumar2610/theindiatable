"use client";

import { useRef } from "react";
import { GradedImage } from "@/components/ui/GradedImage";
import { RunningHead } from "@/components/ui/RunningHead";
import { Section, container } from "@/components/ui/Section";
import { distinction, stages } from "@/content/site";
import { warmImages } from "@/lib/motion";
import { useMotion } from "@/lib/use-motion";
import type { StaticImageData } from "next/image";
import meetingRoom from "@/public/images/castle-meeting-room.jpg";
import library from "@/public/images/library.jpg";
import twoChairs from "@/public/images/two-chairs.jpg";
import redDiningRoom from "@/public/images/red-dining-room.jpg";
import banquetHall from "@/public/images/banquet-hall.jpg";

/** "Not a conference." / "Not a panel." / "A table." */
const LINES = distinction.headline.split(/(?<=\.)\s/);
const pad = (i: number) => String(i + 1).padStart(2, "0");
/** One photograph per principle, in the order of distinction.principles. */
const CARD_PHOTOS: StaticImageData[] = [library, twoChairs, redDiningRoom, banquetHall];
const COUNT = pad(distinction.principles.length - 1);

/**
 * [03] The Distinction. What it is not passes through a single line, while a
 * gold slit beside it parts a step with each line: a letterbox at "Not a
 * panel.", the whole table at "A table."
 *
 * The four principles follow as a React Bits Scroll Stack (pattern, built on
 * CSS sticky + ScrollTrigger rather than its own scroll loop): each card
 * settles on the one before, which steps back a little and dims.
 */
export function Distinction() {
  const root = useRef<HTMLElement>(null);
  const stage = stages[2];

  useMotion(root, (el, { gsap }, c) => {
    const q = gsap.utils.selector(el);
    const lines = q(".dist-line") as HTMLElement[];
    const slot = q(".dist-lines")[0] as HTMLElement;

    warmImages(q(".dist-window img"));

    if (c.desktop) {
      slot.classList.add("is-slot");
      gsap.set(lines.slice(1), { yPercent: 115 });
      gsap.set(lines, { opacity: 1 });
      // Every line moves the window on by one step, so the scroll never runs
      // through a stretch where only the type is moving: the slit draws under
      // "Not a conference.", parts to a letterbox under "Not a panel." and
      // opens onto the table with "A table."
      const win = q(".dist-window");
      const img = q(".dist-window img");
      gsap
        .timeline({
          defaults: { ease: "none" },
          scrollTrigger: { trigger: q(".dist-stage")[0], start: "top top", end: "bottom bottom", scrub: true },
        })
        .fromTo(q(".dist-slit"), { scaleX: 0 }, { scaleX: 1, duration: 0.16, ease: "power2.inOut" }, 0)
        .fromTo(img, { scale: 1.32 }, { scale: 1, duration: 0.86, ease: "power1.out" }, 0.1)
        .to(lines[0], { yPercent: -115, duration: 0.12, ease: "power2.inOut" }, 0.22)
        .to(lines[1], { yPercent: 0, duration: 0.12, ease: "power2.inOut" }, 0.22)
        .fromTo(win, { clipPath: "inset(50% 0% 50% 0%)" }, { clipPath: "inset(41% 0% 41% 0%)", duration: 0.16, ease: "power2.inOut" }, 0.22)
        .to(q(".dist-slit"), { autoAlpha: 0, duration: 0.08 }, 0.24)
        .to(lines[1], { yPercent: -115, duration: 0.12, ease: "power2.inOut" }, 0.46)
        .to(lines[2], { yPercent: 0, duration: 0.12, ease: "power2.inOut" }, 0.46)
        .to(win, { clipPath: "inset(0% 0% 0% 0%)", duration: 0.3, ease: "power2.inOut" }, 0.46)
        .to({}, { duration: 0.04 });
      return () => slot.classList.remove("is-slot");
    }

    gsap
      .timeline({ scrollTrigger: { trigger: q(".dist-window")[0], start: "top 80%" } })
      .fromTo(q(".dist-window"), { clipPath: "inset(50% 0% 50% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: 1.4, ease: "power3.inOut" })
      .fromTo(q(".dist-window img"), { scale: 1.25 }, { scale: 1, duration: 1.8, ease: "power2.out" }, 0);
  });

  useMotion(root, (el, { gsap }, c) => {
    const q = gsap.utils.selector(el);
    const cards = q(".stack-card") as HTMLElement[];

    if (c.desktop) {
      // Each card steps back as the next one lands on it: scale and a veil of the green,
      // both compositor-only. The cards themselves hold still with position: sticky (CSS).
      cards.slice(0, -1).forEach((card, i) => {
        const next = cards[i + 1];
        gsap
          .timeline({
            defaults: { ease: "none" },
            scrollTrigger: {
              trigger: next,
              start: "top 55%",
              end: () => `top ${parseFloat(getComputedStyle(next).top) || 0}px`,
              scrub: true,
              invalidateOnRefresh: true,
            },
          })
          .to(card.querySelector(".stack-face"), { scale: 0.94, duration: 1 }, 0)
          .to(card.querySelector(".stack-veil"), { opacity: 0.34, duration: 1 }, 0);
      });
      // Inside each card the body follows the title in.
      cards.forEach((card) =>
        gsap.from(card.querySelectorAll(".stack-in"), {
          y: 18,
          autoAlpha: 0,
          duration: 0.9,
          ease: "power2.out",
          stagger: 0.08,
          scrollTrigger: { trigger: card, start: "top 70%" },
        }),
      );
      return;
    }

    gsap.from(cards, {
      y: 24,
      autoAlpha: 0,
      duration: 0.9,
      ease: "power2.out",
      stagger: 0.12,
      scrollTrigger: { trigger: q(".stack")[0], start: "top 80%" },
    });
  });

  return (
    <Section ref={root} stage={stage} ground="green">
      <div className="dist-stage scene relative" style={{ ["--scene-h" as string]: "220svh" }}>
        <div className="scene-pin py-32 lg:flex lg:h-svh lg:items-center lg:py-0">
          <div className={`${container} grid gap-16 lg:grid-cols-12 lg:items-center lg:gap-10`}>
            <div className="lg:col-span-7">
              <RunningHead stage={stage} />
              <h2 id="distinction-title" className="sr-only">
                {distinction.headline}
              </h2>
              <p className="dist-lines mt-10 font-display text-h2 text-text lg:whitespace-nowrap" aria-hidden="true">
                {LINES.map((l, i) => (
                  <span key={l} className={`dist-line block ${i < 2 ? "dist-not" : ""}`}>
                    {l}
                  </span>
                ))}
              </p>
            </div>

            <div className="relative lg:col-span-5 lg:col-start-8 xl:col-span-4 xl:col-start-9">
              <span className="dist-slit absolute inset-x-0 top-1/2 z-10 hidden h-px bg-gold lg:block" aria-hidden="true" />
              <GradedImage
                src={meetingRoom}
                alt={distinction.imageAlt}
                sizes="(min-width: 1024px) 40vw, 100vw"
                placeholder="blur"
                className="dist-window aspect-[4/5] w-full"
              />
            </div>
          </div>
        </div>
      </div>

      <div className={`${container} pt-12 pb-40 lg:pb-56`}>
        <ol className="stack">
          {distinction.principles.map((p, i) => (
            <li key={p.title} className="stack-card" style={{ ["--i" as string]: i }}>
              <article className="stack-face relative grid overflow-hidden lg:min-h-[60svh] lg:grid-cols-12">
                {/* The photograph takes one side of the card, alternating left and right down the stack. */}
                <div className={`relative aspect-[16/10] lg:col-span-5 lg:aspect-auto ${i % 2 ? "" : "lg:order-2"}`}>
                  <GradedImage
                    src={CARD_PHOTOS[i]}
                    alt={p.imageAlt}
                    fill
                    sizes="(min-width: 1024px) 36vw, 100vw"
                    placeholder="blur"
                    className="h-full w-full"
                  />
                </div>
                <div className="flex flex-col justify-between gap-12 p-8 md:p-14 lg:col-span-7 lg:p-16">
                  <p className="stack-in label flex items-center gap-4 text-primary-raised" aria-hidden="true">
                    <span className="tabular-nums">{pad(i)}</span>
                    <span className="h-px w-10 bg-gold" />
                    <span className="tabular-nums opacity-60">{COUNT}</span>
                  </p>
                  <div>
                    <h3 className="stack-in max-w-[14ch] font-display text-statement text-balance text-primary">
                      {/* Non-breaking hyphen: "two-way" never splits across lines. */}
                      {p.title.replace(/-/g, "\u2011")}
                    </h3>
                    <p className="stack-in mt-8 max-w-[44ch] text-primary-raised">{p.body}</p>
                  </div>
                </div>
                <span className="stack-veil pointer-events-none absolute inset-0 bg-primary opacity-0" aria-hidden="true" />
              </article>
            </li>
          ))}
        </ol>
      </div>
    </Section>
  );
}
