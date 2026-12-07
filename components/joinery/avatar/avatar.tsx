"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import { AnimatePresence, MotionConfig, motion, type Transition } from "motion/react";
import { cn } from "@/lib/utils";

export type AvatarSize = "xs" | "sm" | "md" | "lg";

export type AvatarProps = Omit<ComponentProps<"span">, "children"> & {
  /** Full name, used for the initials and the accessible label */
  name: string;
  /** Photo URL. Falls back to the initials if it fails to load. */
  src?: string;
  /** 16, 20, 24 or 32 px */
  size?: AvatarSize;
  shape?: "circle" | "square";
  /** An icon instead of the initials (for agents, bots, teams) */
  icon?: ReactNode;
};

const sizes: Record<AvatarSize, string> = {
  xs: "size-4 [&_svg]:size-2.5",
  sm: "size-5 [&_svg]:size-3",
  md: "size-6 [&_svg]:size-3.5",
  lg: "size-8 [&_svg]:size-4",
};

// Kept out of cn(): it would merge a font size away against a text colour.
const fontSizes: Record<AvatarSize, string> = {
  xs: "text-[7px] ",
  sm: "text-[8px] ",
  md: "text-[10px] ",
  lg: "text-small ",
};

const EASE = "ease-[cubic-bezier(0.22,1,0.36,1)]";

// Motion: a photo fades in from a soft blur once it has loaded, the initials holding the place
// until then. Hovering a group spreads the faces a few px apart
// on a spring, the hovered face still lifts above its neighbours, and the +N count rolls when the
// group grows or shrinks. Reduced motion keeps fades only.
const SPREAD: Transition = { type: "spring", stiffness: 520, damping: 34, mass: 0.6 };
const ROLL: Transition = { type: "spring", stiffness: 480, damping: 34, mass: 0.6 };
/** px each face moves away from the one before it when the group is hovered */
const spreadBy: Record<AvatarSize, number> = { xs: 2, sm: 2, md: 3, lg: 4 };

export function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0][0] + parts[parts.length - 1][0] : (parts[0] ?? "").slice(0, 2);
  return letters.toUpperCase();
}

export function Avatar({ name, src, size = "md", shape = "circle", icon, className, ...props }: AvatarProps) {
  const [failed, setFailed] = useState(false);
  // the src that finished loading; a new src fades in again
  const [loaded, setLoaded] = useState<string | null>(null);
  const showImage = src && !failed;
  const ready = showImage && loaded === src;

  return (
    <span
      role="img"
      aria-label={name}
      title={name}
      className={fontSizes[size] + cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-surface font-medium leading-none text-muted-foreground select-none",
        shape === "circle" ? "rounded-full" : size === "lg" ? "rounded-md" : "rounded-sm",
        sizes[size],
        className,
      )}
      {...props}
    >
      {/* soft fill layered on the surface, so overlapping avatars stay opaque */}
      <span aria-hidden className="absolute inset-0 bg-subtle" />
      {/* stays under the photo and fades out as it fades in, so a slow image never flashes empty */}
      <span aria-hidden className={cn("relative transition-opacity duration-300", ready && "opacity-0")}>
        {icon ?? initials(name)}
      </span>
      {showImage ? (
        <MotionConfig reducedMotion="user">
          <motion.img
            src={src}
            alt=""
            // an image already in the cache has loaded before hydration: catch it here
            ref={(el) => {
              if (el?.complete && el.naturalWidth > 0 && loaded !== src) setLoaded(src);
            }}
            initial={false}
            animate={ready ? { opacity: 1, scale: 1, filter: "blur(0px)" } : { opacity: 0, scale: 1.06, filter: "blur(3px)" }}
            transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 size-full object-cover"
            onLoad={() => setLoaded(src)}
            onError={() => setFailed(true)}
          />
        </MotionConfig>
      ) : null}
    </span>
  );
}

export type AvatarGroupProps = Omit<ComponentProps<"div">, "children"> & {
  people: { name: string; src?: string }[];
  /** How many avatars to show before the +N chip */
  max?: number;
  size?: AvatarSize;
};

export function AvatarGroup({ people, max = 3, size = "lg", className, onMouseEnter, onMouseLeave, ...props }: AvatarGroupProps) {
  const shown = people.slice(0, max);
  const rest = people.length - shown.length;
  const overlap = size === "lg" ? "-space-x-1.5" : size === "md" ? "-space-x-1.5" : "-space-x-1";
  const [spread, setSpread] = useState(false);
  const step = spreadBy[size];

  return (
    <MotionConfig reducedMotion="user">
      <div
        className={cn("flex items-center", overlap, className)}
        onMouseEnter={(e) => {
          setSpread(true);
          onMouseEnter?.(e);
        }}
        onMouseLeave={(e) => {
          setSpread(false);
          onMouseLeave?.(e);
        }}
        {...props}
      >
        {shown.map((p, i) => (
          // the wrapper carries the spread (transform), the avatar keeps its own lift (translate)
          <motion.span key={p.name} className="relative inline-flex shrink-0 rounded-full hover:z-10" animate={{ x: spread ? i * step : 0 }} transition={SPREAD}>
            <Avatar
              name={p.name}
              src={p.src}
              size={size}
              // Hovering a face lifts it 2 px above its neighbours
              className={cn("ring-2 ring-background transition-[translate] duration-200 hover:-translate-y-0.5 motion-reduce:transition-none", EASE)}
            />
          </motion.span>
        ))}
        {rest > 0 && (
          <motion.span
            title={people.slice(max).map((p) => p.name).join(", ")}
            animate={{ x: spread ? shown.length * step : 0 }}
            transition={SPREAD}
            className={fontSizes[size] + cn(
              "relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-overlay font-medium text-ink tabular-nums ring-2 ring-background",
              sizes[size],
            )}
          >
            <span className="sr-only">{`${rest} more`}</span>
            <AnimatePresence initial={false} mode="popLayout">
              <motion.span
                key={rest}
                aria-hidden
                initial={{ y: "70%", opacity: 0, filter: "blur(2px)" }}
                animate={{ y: "0%", opacity: 1, filter: "blur(0px)" }}
                exit={{ y: "-70%", opacity: 0, filter: "blur(2px)", transition: { duration: 0.14 } }}
                transition={ROLL}
              >
                +{rest}
              </motion.span>
            </AnimatePresence>
          </motion.span>
        )}
      </div>
    </MotionConfig>
  );
}
