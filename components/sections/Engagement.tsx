"use client";

import Image from "next/image";
import { useRef } from "react";
import { InviteButton } from "@/components/ui/Button";
import { LinkArrow } from "@/components/ui/LinkArrow";
import { Section } from "@/components/ui/Section";
import { engagement, invitation, stages } from "@/content/site";
import { useMotion } from "@/lib/use-motion";
import councilRoom from "@/public/images/council-room.jpg";

/**
 * [08] Engagement. "The table is set." One still photograph of a panelled
 * council room, one chair at the near end of the table, and the invitation.
 * The room holds still (client, 2026-12-22); only the words fade in, once.
 */
export function Engagement() {
  const root = useRef<HTMLElement>(null);
  const stage = stages[7];

  useMotion(root, (el, { gsap }) => {
    const q = gsap.utils.selector(el);
    // Opacity alone, never visibility: a keyboard can reach the button before the scroll does.
    gsap.from([".eng-title", ".eng-body", ".eng-cta", ".eng-after"].map((s) => q(s)[0]), {
      opacity: 0,
      y: 16,
      duration: 1,
      stagger: 0.12,
      ease: "power2.out",
      scrollTrigger: { trigger: q(".eng-stage")[0], start: "top 45%" },
    });
  });

  return (
    <Section ref={root} stage={stage} ground="black">
      <div className="eng-stage relative isolate overflow-hidden">
        <div className="eng-photo">
          <div className="eng-room">
            <Image
              src={councilRoom}
              alt={engagement.imageAlt}
              fill
              placeholder="blur"
              // The picture covers the screen, so on tall screens its height decides how wide it is drawn.
              sizes="(max-width: 40rem) 80vh, (max-aspect-ratio: 3/2) 152vh, 100vw"
            />
          </div>
          <span className="eng-shade" aria-hidden="true" />
        </div>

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
    </Section>
  );
}
