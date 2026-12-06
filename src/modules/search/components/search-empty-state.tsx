"use client";

import React from "react";
import { motion, useReducedMotion } from "motion/react";
import { Search } from "lucide-react";
import {
  ROBOT_VISOR_CLIP_PATH,
  ROBOT_LEFT_ARM_PATHS,
  ROBOT_LEGS_PATHS,
  ROBOT_TORSO_PATHS,
  ROBOT_HEAD_BASE_PATHS,
  ROBOT_LEFT_EYE_PATHS,
  ROBOT_HEAD_EAR_PATHS,
  ROBOT_RIGHT_EYE_PATHS,
  ROBOT_RIGHT_ARM_PATHS,
} from "../data/thinking-robot-paths";

interface SearchEmptyStateProps {
  query: string;
  isRtl?: boolean;
  t: (key: string, values?: Record<string, string | number>) => string;
}

/**
 * Animated SVG: Thinking Robot Mascot (Extracted from Asset 1 / oktober-05 vector artwork)
 * Layered anatomically: grounded legs, gentle breathing torso, relaxed left arm,
 * curious head tilt, blinking & glancing eyes inside visor, chin-pondering right arm,
 * and floating thought-cloud question mark.
 */
function FunSearchingRobot({ isRtl: _isRtl }: { isRtl?: boolean }) {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div className="relative flex items-center justify-center w-full max-w-[215px] sm:max-w-[245px] aspect-[535/760] select-none mx-auto">
      {/* Soft Ambient Radial Glow Behind Character */}
      <motion.div
        animate={
          prefersReducedMotion
            ? undefined
            : {
                scale: [0.94, 1.06, 0.94],
                opacity: [0.22, 0.36, 0.22],
              }
        }
        transition={{
          duration: 4.2,
          repeat: Infinity,
          ease: "easeInOut",
        }}
        className="pointer-events-none absolute inset-x-6 top-14 bottom-12 rounded-full blur-2xl bg-gradient-to-tr from-sky-400/25 via-blue-500/20 to-indigo-500/20 dark:from-sky-400/30 dark:via-blue-500/25 dark:to-indigo-500/25"
      />

      <svg
        viewBox="245 145 535 760"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 w-full h-full overflow-visible drop-shadow-sm"
        role="img"
        aria-label="Thinking robot"
      >
        <defs>
          <clipPath id="thinking-robot-visor-clip">
            <path d={ROBOT_VISOR_CLIP_PATH} />
          </clipPath>
        </defs>

        {/* ── 1. Ground Contact Shadow ── */}
        <motion.ellipse
          cx="542"
          cy="892"
          rx="145"
          ry="17"
          className="fill-slate-900/15 dark:fill-black/45"
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  scaleX: [1, 0.94, 1],
                  opacity: [0.24, 0.16, 0.24],
                }
          }
          transition={{
            duration: 3.6,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          style={{ transformOrigin: "542px 892px" }}
        />

        {/* ── 2. Anchored Legs & Far Hanging Arm ── */}
        <motion.g
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  rotate: [0, 0.45, 0, -0.35, 0],
                }
          }
          transition={{
            duration: 5.2,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          style={{ transformOrigin: "535px 885px" }}
        >
          {/* Far Left Arm sits behind torso */}
          <motion.g
            animate={
              prefersReducedMotion
                ? undefined
                : {
                    rotate: [1.4, -1.8, 1.4],
                  }
            }
            transition={{
              duration: 3.6,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            style={{ transformOrigin: "618px 515px" }}
          >
            {ROBOT_LEFT_ARM_PATHS.map((p, i) => (
              <path key={`la-${i}`} d={p.d} fill={p.fill} />
            ))}
          </motion.g>

          {/* Pelvis, Legs & Boots */}
          {ROBOT_LEGS_PATHS.map((p, i) => (
            <path key={`lg-${i}`} d={p.d} fill={p.fill} />
          ))}
        </motion.g>

        {/* ── 3. Upper Body Group (Breathing Torso, Head & Thinking Hand) ── */}
        <motion.g
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  y: [0, -5, 0],
                  rotate: [-0.7, 0.9, -0.7],
                }
          }
          transition={{
            duration: 3.6,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          style={{ transformOrigin: "525px 650px" }}
        >
          {/* Torso & Collar */}
          {ROBOT_TORSO_PATHS.map((p, i) => (
            <path key={`tr-${i}`} d={p.d} fill={p.fill} />
          ))}

          {/* ── 3A. Head + Visor + Blinking & Glancing Eyes ── */}
          <motion.g
            animate={
              prefersReducedMotion
                ? undefined
                : {
                    rotate: [-3.0, 2.2, -1.2, 2.6, -3.0],
                  }
            }
            transition={{
              duration: 5.2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            style={{ transformOrigin: "522px 468px" }}
          >
            {ROBOT_HEAD_BASE_PATHS.map((p, i) => (
              <path key={`hb-${i}`} d={p.d} fill={p.fill} />
            ))}

            {/* Left Eye: subtle upward thinking glance + blink */}
            <motion.g
              animate={
                prefersReducedMotion
                  ? undefined
                  : {
                      x: [0, 3, 3, -1.5, 0],
                      y: [0, -2.5, -2.5, -1, 0],
                      scaleY: [1, 1, 0.08, 1, 1],
                    }
              }
              transition={{
                x: { duration: 4.6, repeat: Infinity, ease: "easeInOut" },
                y: { duration: 4.6, repeat: Infinity, ease: "easeInOut" },
                scaleY: {
                  duration: 4.0,
                  repeat: Infinity,
                  times: [0, 0.88, 0.92, 0.96, 1],
                  ease: "easeInOut",
                },
              }}
              style={{ transformOrigin: "534px 330px" }}
            >
              {ROBOT_LEFT_EYE_PATHS.map((p, i) => (
                <path key={`le-${i}`} d={p.d} fill={p.fill} />
              ))}
            </motion.g>

            {/* Neck Base & Side Earpiece */}
            {ROBOT_HEAD_EAR_PATHS.map((p, i) => (
              <path key={`he-${i}`} d={p.d} fill={p.fill} />
            ))}

            {/* Right Eye inside Visor Clip */}
            <g clipPath="url(#thinking-robot-visor-clip)">
              <motion.g
                animate={
                  prefersReducedMotion
                    ? undefined
                    : {
                        x: [0, 3, 3, -1.5, 0],
                        y: [0, -2.5, -2.5, -1, 0],
                        scaleY: [1, 1, 0.08, 1, 1],
                      }
                }
                transition={{
                  x: { duration: 4.6, repeat: Infinity, ease: "easeInOut" },
                  y: { duration: 4.6, repeat: Infinity, ease: "easeInOut" },
                  scaleY: {
                    duration: 4.0,
                    repeat: Infinity,
                    times: [0, 0.88, 0.92, 0.96, 1],
                    ease: "easeInOut",
                  },
                }}
                style={{ transformOrigin: "622px 336px" }}
              >
                {ROBOT_RIGHT_EYE_PATHS.map((p, i) => (
                  <path key={`re-${i}`} d={p.d} fill={p.fill} />
                ))}
              </motion.g>
            </g>
          </motion.g>

          {/* ── 3B. Thinking Right Arm & Hand Touching Chin ── */}
          <motion.g
            animate={
              prefersReducedMotion
                ? undefined
                : {
                    rotate: [-1.4, 2.0, 0.4, 2.0, -1.4],
                    y: [0, -2.5, -0.5, -2.5, 0],
                  }
            }
            transition={{
              duration: 4.4,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            style={{ transformOrigin: "432px 508px" }}
          >
            {ROBOT_RIGHT_ARM_PATHS.map((p, i) => (
              <path key={`ra-${i}`} d={p.d} fill={p.fill} />
            ))}
          </motion.g>
        </motion.g>

        {/* ── 4. Floating Thought Trail & Question Bubble ── */}
        <motion.circle
          cx="648"
          cy="296"
          r="8"
          className="fill-white dark:fill-slate-800 stroke-[#14035e] dark:stroke-sky-300"
          strokeWidth="3.5"
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  scale: [0.82, 1.12, 0.82],
                  opacity: [0.65, 1, 0.65],
                }
          }
          transition={{
            duration: 2.6,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          style={{ transformOrigin: "648px 296px" }}
        />

        <motion.circle
          cx="676"
          cy="266"
          r="12.5"
          className="fill-white dark:fill-slate-800 stroke-[#14035e] dark:stroke-sky-300"
          strokeWidth="3.5"
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  scale: [0.86, 1.14, 0.86],
                  opacity: [0.7, 1, 0.7],
                }
          }
          transition={{
            duration: 2.6,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 0.35,
          }}
          style={{ transformOrigin: "676px 266px" }}
        />

        {/* Thought Cloud + Animated "?" */}
        <motion.g
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  y: [0, -9, 0],
                  rotate: [-2, 2.5, -2],
                }
          }
          transition={{
            duration: 3.4,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          style={{ transformOrigin: "718px 205px" }}
        >
          <path
            d="M 684 242 C 668 242 658 231 660 218 C 652 211 654 195 667 189 C 667 171 686 158 708 162 C 722 152 746 158 751 174 C 767 176 774 191 767 205 C 774 218 765 234 748 236 C 739 245 721 246 708 241 C 700 244 691 244 684 242 Z"
            className="fill-white dark:fill-slate-800 stroke-[#14035e] dark:stroke-sky-300"
            strokeWidth="4"
            strokeLinejoin="round"
          />
          <motion.g
            animate={
              prefersReducedMotion
                ? undefined
                : {
                    scale: [0.92, 1.1, 0.92],
                    rotate: [-5, 6, -5],
                  }
            }
            transition={{
              duration: 2.4,
              repeat: Infinity,
              ease: "easeInOut",
            }}
            style={{ transformOrigin: "713px 202px" }}
          >
            <path
              d="M 702 190 C 702 180 710 175 717 177 C 724 179 727 186 723 192 C 720 197 713 199 713 205 L 713 210"
              stroke="#004b96"
              className="dark:stroke-sky-300"
              strokeWidth="5.5"
              strokeLinecap="round"
              fill="none"
            />
            <circle
              cx="713"
              cy="222"
              r="3.5"
              fill="#004b96"
              className="dark:fill-sky-300"
            />
          </motion.g>
        </motion.g>

        {/* Subtle Twinkle Sparkles */}
        <motion.path
          d="M 326 266 L 330 276 L 340 280 L 330 284 L 326 294 L 322 284 L 312 280 L 322 276 Z"
          fill="#fbbf24"
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  scale: [0.7, 1.15, 0.7],
                  rotate: [0, 45, 0],
                  opacity: [0.45, 0.95, 0.45],
                }
          }
          transition={{
            duration: 3.6,
            repeat: Infinity,
            ease: "easeInOut",
          }}
          style={{ transformOrigin: "326px 280px" }}
        />

        <motion.path
          d="M 744 356 L 747 363 L 754 366 L 747 369 L 744 376 L 741 369 L 734 366 L 741 363 Z"
          fill="#38bdf8"
          animate={
            prefersReducedMotion
              ? undefined
              : {
                  scale: [1, 0.65, 1],
                  opacity: [0.85, 0.3, 0.85],
                }
          }
          transition={{
            duration: 2.8,
            repeat: Infinity,
            ease: "easeInOut",
            delay: 0.5,
          }}
          style={{ transformOrigin: "744px 366px" }}
        />
      </svg>
    </div>
  );
}

/**
 * SearchEmptyState Component
 * Displays the original Google-style message box on top,
 * with the animated SVG robot placed cleanly underneath.
 * No extra buttons or keyword tags.
 */
export function SearchEmptyState({
  query,
  isRtl,
  t,
}: SearchEmptyStateProps) {
  return (
    <div className="w-full max-w-3xl mt-6 flex flex-col gap-6 sm:gap-8">
      {/* ── 1. Google-Style No Results Messages Box ── */}
      <div className="w-full rounded-2xl border border-dashed border-border/90 bg-muted/20 p-6 sm:p-8">
        <div className="flex items-start gap-3 sm:gap-4">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
            <Search className="size-5" />
          </div>
          <div className="space-y-3">
            <h2 className="text-base font-semibold text-foreground">
              {t("noResultsTitle", { query })}
            </h2>
            <p className="text-sm text-muted-foreground">
              {t("noResultsSuggestions")}
            </p>
            <ul className="list-disc space-y-1.5 ps-5 text-sm text-muted-foreground/90">
              <li>{t("suggestion1")}</li>
              <li>{t("suggestion2")}</li>
              <li>{t("suggestion3")}</li>
              <li>{t("suggestion4")}</li>
            </ul>
          </div>
        </div>
      </div>

      {/* ── 2. Animated Robot SVG Underneath ── */}
      <div className="w-full flex justify-center py-2 sm:py-4">
        <FunSearchingRobot isRtl={isRtl} />
      </div>
    </div>
  );
}
