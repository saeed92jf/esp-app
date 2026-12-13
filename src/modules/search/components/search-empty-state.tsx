"use client";

import React from "react";
import { MagnifyingGlass as Search } from "@phosphor-icons/react";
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

const ROBOT_CSS_ANIMATIONS = `
@keyframes espRobotShadow {
  0%, 100% { transform: scaleX(1); opacity: 0.24; }
  50% { transform: scaleX(0.94); opacity: 0.16; }
}
@keyframes espRobotLegs {
  0%, 100% { transform: rotate(0deg); }
  25% { transform: rotate(0.45deg); }
  50% { transform: rotate(0deg); }
  75% { transform: rotate(-0.35deg); }
}
@keyframes espRobotLeftArm {
  0%, 100% { transform: rotate(1.4deg); }
  50% { transform: rotate(-1.8deg); }
}
@keyframes espRobotUpperBody {
  0%, 100% { transform: translate3d(0, 0px, 0) rotate(-0.7deg); }
  50% { transform: translate3d(0, -5px, 0) rotate(0.9deg); }
}
@keyframes espRobotHead {
  0%, 100% { transform: rotate(-3deg); }
  25% { transform: rotate(2.2deg); }
  50% { transform: rotate(-1.2deg); }
  75% { transform: rotate(2.6deg); }
}
@keyframes espRobotEyeLookAndBlink {
  0%, 86%, 100% { transform: translate3d(0px, 0px, 0) scaleY(1); }
  28%, 55% { transform: translate3d(3px, -2.5px, 0) scaleY(1); }
  75% { transform: translate3d(-1.5px, -1px, 0) scaleY(1); }
  90% { transform: translate3d(0px, 0px, 0) scaleY(0.08); }
  95% { transform: translate3d(0px, 0px, 0) scaleY(1); }
}
@keyframes espRobotRightArm {
  0%, 100% { transform: translate3d(0, 0px, 0) rotate(-1.4deg); }
  28%, 75% { transform: translate3d(0, -2.5px, 0) rotate(2deg); }
  50% { transform: translate3d(0, -0.5px, 0) rotate(0.4deg); }
}
@keyframes espRobotQuestionMark {
  0%, 100% { transform: translate3d(0, 0px, 0) rotate(-5.5deg); }
  50% { transform: translate3d(0, -10px, 0) rotate(5.5deg); }
}
@keyframes espRobotQuestionMarkLtr {
  0%, 100% { transform: translate3d(0, 0px, 0) rotate(5.5deg); }
  50% { transform: translate3d(0, -10px, 0) rotate(-5.5deg); }
}
.esp-robot-anim {
  will-change: transform;
}
@media (prefers-reduced-motion: reduce) {
  .esp-robot-anim {
    animation: none !important;
    transform: none !important;
  }
}
`;

/**
 * Animated SVG: Thinking Robot Mascot (Extracted from Asset 1 / oktober-05 vector artwork)
 * Uses pure GPU-composited CSS @keyframes transforms (zero JS frame loop, zero layout reflow).
 * In RTL (Persian) the robot faces right; in LTR (English) the entire robot pose & motion mirror to face left.
 */
const ThinkingRobotCharacter = React.memo(function ThinkingRobotCharacter({
  isRtl = true,
}: {
  isRtl?: boolean;
}) {
  return (
    <div className="relative flex items-center justify-center w-full max-w-[180px] sm:max-w-[205px] aspect-[420/830] select-none mx-auto [contain:layout_style]">
      <style>{ROBOT_CSS_ANIMATIONS}</style>

      {/* Static Ambient Radial Glow Behind Character (zero per-frame blur recomposite) */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-4 top-20 bottom-12 rounded-full blur-2xl opacity-25 dark:opacity-30 ${
          !isRtl ? "bg-gradient-to-tl" : "bg-gradient-to-tr"
        } from-sky-400 via-blue-500 to-indigo-500`}
      />

      <svg
        viewBox="315 80 420 830"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="relative z-10 w-full h-full"
        role="img"
        aria-label="Thinking robot"
      >
        <defs>
          <clipPath id="thinking-robot-visor-clip">
            <path d={ROBOT_VISOR_CLIP_PATH} />
          </clipPath>
        </defs>

        {/* Mirrored horizontally around viewBox center (x=525 -> 2*525=1050) for English/LTR so robot faces left */}
        <g transform={!isRtl ? "translate(1050, 0) scale(-1, 1)" : undefined}>
          {/* ── 1. Ground Contact Shadow ── */}
        <ellipse
          cx="542"
          cy="892"
          rx="145"
          ry="17"
          className="fill-slate-900/15 dark:fill-black/45 esp-robot-anim"
          style={{
            transformOrigin: "542px 892px",
            animation: "espRobotShadow 3.6s ease-in-out infinite",
          }}
        />

        {/* ── 2. Anchored Legs & Far Hanging Arm ── */}
        <g
          className="esp-robot-anim"
          style={{
            transformOrigin: "535px 885px",
            animation: "espRobotLegs 5.2s ease-in-out infinite",
          }}
        >
          {/* Far Left Arm sits behind torso */}
          <g
            className="esp-robot-anim"
            style={{
              transformOrigin: "618px 515px",
              animation: "espRobotLeftArm 3.6s ease-in-out infinite",
            }}
          >
            {ROBOT_LEFT_ARM_PATHS.map((p, i) => (
              <path key={`la-${i}`} d={p.d} fill={p.fill} />
            ))}
          </g>

          {/* Pelvis, Legs & Boots */}
          {ROBOT_LEGS_PATHS.map((p, i) => (
            <path key={`lg-${i}`} d={p.d} fill={p.fill} />
          ))}
        </g>

        {/* ── 3. Upper Body Group (Breathing Torso, Head & Thinking Hand) ── */}
        <g
          className="esp-robot-anim"
          style={{
            transformOrigin: "525px 650px",
            animation: "espRobotUpperBody 3.6s ease-in-out infinite",
          }}
        >
          {/* Torso & Collar */}
          {ROBOT_TORSO_PATHS.map((p, i) => (
            <path key={`tr-${i}`} d={p.d} fill={p.fill} />
          ))}

          {/* ── 3A. Head + Visor + Blinking & Glancing Eyes ── */}
          <g
            className="esp-robot-anim"
            style={{
              transformOrigin: "522px 468px",
              animation: "espRobotHead 5.2s ease-in-out infinite",
            }}
          >
            {ROBOT_HEAD_BASE_PATHS.map((p, i) => (
              <path key={`hb-${i}`} d={p.d} fill={p.fill} />
            ))}

            {/* Left Eye: aligned along visor tilt (~3deg) + upward thinking glance & blink */}
            <g transform="rotate(3, 534.9, 333)">
              <g
                className="esp-robot-anim"
                style={{
                  transformOrigin: "534.9px 333px",
                  animation: "espRobotEyeLookAndBlink 4.2s ease-in-out infinite",
                }}
              >
                <g transform="rotate(-3, 534.9, 333)">
                  {ROBOT_LEFT_EYE_PATHS.map((p, i) => (
                    <path key={`le-${i}`} d={p.d} fill={p.fill} />
                  ))}
                </g>
              </g>
            </g>

            {/* Neck Base & Side Earpiece */}
            {ROBOT_HEAD_EAR_PATHS.map((p, i) => (
              <path key={`he-${i}`} d={p.d} fill={p.fill} />
            ))}

            {/* Right Eye inside Visor Clip (aligned along visor tilt ~7.5deg) */}
            <g clipPath="url(#thinking-robot-visor-clip)">
              <g transform="rotate(7.5, 622.4, 338.4)">
                <g
                  className="esp-robot-anim"
                  style={{
                    transformOrigin: "622.4px 338.4px",
                    animation: "espRobotEyeLookAndBlink 4.2s ease-in-out infinite",
                  }}
                >
                  <g transform="rotate(-7.5, 622.4, 338.4)">
                    {ROBOT_RIGHT_EYE_PATHS.map((p, i) => (
                      <path key={`re-${i}`} d={p.d} fill={p.fill} />
                    ))}
                  </g>
                </g>
              </g>
            </g>
          </g>

          {/* ── 3B. Thinking Right Arm & Hand Touching Chin ── */}
          <g
            className="esp-robot-anim"
            style={{
              transformOrigin: "432px 508px",
              animation: "espRobotRightArm 4.4s ease-in-out infinite",
            }}
          >
            {ROBOT_RIGHT_ARM_PATHS.map((p, i) => (
              <path key={`ra-${i}`} d={p.d} fill={p.fill} />
            ))}
          </g>
        </g>
        </g>

        {/* ── 4. Bold Floating "?" Directly Above Head ── */}
        <g transform={!isRtl ? "translate(-20, 0)" : undefined}>
          <g
            className="esp-robot-anim"
            style={{
              transformOrigin: "535px 162px",
              animation: `${
                !isRtl ? "espRobotQuestionMarkLtr" : "espRobotQuestionMark"
              } 3.2s ease-in-out infinite`,
            }}
          >
          {/* Cartoon Deep Ink Outline (Matches robot armor outline) */}
          <path
            d="M 514 143 C 514 122 556 121 556 142 C 556 155 535 160 535 174"
            className="stroke-[#14035e] dark:stroke-slate-900"
            strokeWidth="22"
            strokeLinecap="round"
            fill="none"
          />
          <circle
            cx="535"
            cy="197"
            r="11.5"
            className="fill-[#14035e] dark:fill-slate-900"
          />

          {/* Bold Primary Core Fill */}
          <path
            d="M 514 143 C 514 122 556 121 556 142 C 556 155 535 160 535 174"
            className="stroke-[#004b96] dark:stroke-sky-400"
            strokeWidth="13.5"
            strokeLinecap="round"
            fill="none"
          />
          <circle
            cx="535"
            cy="197"
            r="7.2"
            className="fill-[#004b96] dark:fill-sky-400"
          />

          {/* Glossy Highlight Accent */}
          <path
            d="M 518 138 C 522 128 536 125 546 129"
            stroke="#c9e1ff"
            strokeWidth="3.5"
            strokeLinecap="round"
            fill="none"
            opacity="0.85"
          />
          </g>
        </g>
      </svg>
    </div>
  );
});

/**
 * SearchEmptyState Component
 * Displays the original Google-style message box on top,
 * with the animated SVG robot placed cleanly underneath.
 * No extra buttons or keyword tags.
 */
export function SearchEmptyState({
  query,
  isRtl = true,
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
        <ThinkingRobotCharacter isRtl={isRtl} />
      </div>
    </div>
  );
}
