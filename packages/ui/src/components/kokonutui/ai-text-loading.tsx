"use client";

/**
 * AI Text Loading – driven by external state
 * Pass a single `text` prop. When it changes, the previous text exits
 * and the new one enters with the letter wave animation.
 */

import {
  AnimatePresence,
  MotionConfig,
  motion,
  type Variants,
} from "motion/react";
import { cn } from "@ui/lib/utils"; // or your own cn helper
import React from "react";

interface AITextLoadingProps {
  /** Current status text coming from backend / pipeline */
  text: string;
  className?: string;
  /** Stable status for screen readers */
  label?: string;
  /** Show elapsed seconds */
  showElapsed?: boolean;
}

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const WAVE_STEP = 0.07;

const WAVE_CSS = `
@keyframes kokonut-ai-wave { 50% { opacity: 0.3; } }
.kokonut-ai-wave { animation: kokonut-ai-wave 1.6s ease-in-out infinite both; }
@media (prefers-reduced-motion: reduce) { .kokonut-ai-wave { animation: none; } }
`;

const wordVariants = {
  enter: {},
  shown: { transition: { staggerChildren: 0.018 } },
  exit: {
    opacity: 0,
    y: -6,
    filter: "blur(2px)",
    transition: { duration: 0.18, ease: EASE_OUT },
  },
} satisfies Variants;

const letterVariants = {
  enter: { opacity: 0, y: 8, filter: "blur(3px)" },
  shown: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.28, ease: EASE_OUT },
  },
} satisfies Variants;

export function AITextLoading({
  text,
  className,
  label = "Loading",
  showElapsed = false,
}: AITextLoadingProps) {
  const [seconds, setSeconds] = React.useState(0);

  React.useEffect(() => {
    if (!showElapsed) return;
    setSeconds(0);
    const startedAt = Date.now();
    const timer = setInterval(
      () => setSeconds(Math.floor((Date.now() - startedAt) / 1000)),
      500
    );
    return () => clearInterval(timer);
  }, [showElapsed, text]);

  return (
    <output
      aria-live="polite"
      className={cn(
        "flex items-baseline justify-center gap-3 font-bold text-3xl text-neutral-950 dark:text-white",
        className
      )}
    >
      <style href="kokonut-ai-wave" precedence="default">
        {WAVE_CSS}
      </style>

      <span className="sr-only">{label}</span>

      <MotionConfig reducedMotion="user">
        <span aria-hidden="true" className="relative flex justify-center">
          <AnimatePresence initial={false} mode="popLayout">
            <motion.span
              key={text}
              animate="shown"
              className="flex min-w-max justify-center whitespace-pre"
              exit="exit"
              initial="enter"
              variants={wordVariants}
            >
              {Array.from(text).map((char, i) => (
                <motion.span
                  key={`${text}-${i}`}
                  className="inline-block"
                  variants={letterVariants}
                >
                  <span
                    className="kokonut-ai-wave inline-block"
                    style={{ animationDelay: `${i * WAVE_STEP}s` }}
                  >
                    {char}
                  </span>
                </motion.span>
              ))}
            </motion.span>
          </AnimatePresence>
        </span>
      </MotionConfig>

      {showElapsed && (
        <span
          aria-hidden="true"
          className="font-medium text-base text-neutral-400 tabular-nums dark:text-neutral-500"
        >
          {seconds}s
        </span>
      )}
    </output>
  );
}