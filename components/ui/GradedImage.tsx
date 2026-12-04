import Image, { type ImageProps } from "next/image";

type Tone = "warm" | "deep";

/**
 * Photography in the house grade. "warm" (default) keeps the daylight and
 * mutes the colour toward sandstone with a breath of the royal green; "deep"
 * is the original low-key monochrome. The file itself stays untouched.
 */
export function GradedImage({ className = "", alt, tone = "warm", ...props }: ImageProps & { className?: string; tone?: Tone }) {
  return (
    <span className={`graded graded--${tone} relative block overflow-hidden ${className}`}>
      <Image {...props} alt={alt} className="graded-img h-full w-full object-cover" />
      <span className="graded-tint" aria-hidden="true" />
    </span>
  );
}
