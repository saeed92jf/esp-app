"use client";

import React from "react";
import { cn } from "@core/ui";
import {
  WELCOME_HIP_ARM_PATHS,
  WELCOME_HEAD_BACK_PATHS,
  WELCOME_LEFT_EYE_PATHS,
  WELCOME_HEAD_MID_PATHS,
  WELCOME_RIGHT_EYE_PATHS,
  WELCOME_HEAD_FRONT_PATHS,
  WELCOME_GROUNDED_LEG_PATHS,
  WELCOME_PELVIS_PATHS,
  WELCOME_TORSO_PATHS,
  WELCOME_STEP_LEG_PATHS,
  WELCOME_WAVING_UPPER_ARM_PATHS,
  WELCOME_WAVING_FOREARM_HAND_PATHS,
} from "../data/welcome-robot-paths";

interface LoginWelcomeMascotProps {
  isFa?: boolean;
  className?: string;
}

const WELCOME_ROBOT_CSS_ANIMATIONS = `
@keyframes espWelcomeEntrance {
  0% { opacity: 0; transform: translate3d(0, 18px, 0) scale(0.95); }
  100% { opacity: 1; transform: translate3d(0, 0px, 0) scale(1); }
}
@keyframes espWelcomeBubbleFloat {
  0%, 100% { transform: translate3d(0, 0px, 0); }
  50% { transform: translate3d(0, -5px, 0); }
}
@keyframes espWelcomeShadow {
  0%, 100% { transform: scaleX(1); opacity: 0.22; }
  50% { transform: scaleX(0.93); opacity: 0.14; }
}
@keyframes espWelcomeGroundedLeg {
  0%, 100% { transform: rotate(0deg); }
  50% { transform: rotate(0.6deg); }
}
@keyframes espWelcomeStepLeg {
  0%, 100% { transform: rotate(-2deg); }
  50% { transform: rotate(2.8deg); }
}
@keyframes espWelcomeUpperBody {
  0%, 100% { transform: translate3d(0, 0px, 0) rotate(-0.8deg); }
  50% { transform: translate3d(0, -6px, 0) rotate(1.1deg); }
}
@keyframes espWelcomeHipArm {
  0%, 100% { transform: rotate(1.4deg); }
  50% { transform: rotate(-2deg); }
}
@keyframes espWelcomeHead {
  0%, 100% { transform: rotate(-2.5deg); }
  35% { transform: rotate(2.3deg); }
  65% { transform: rotate(-1.2deg); }
  85% { transform: rotate(1.8deg); }
}
@keyframes espWelcomeEyes {
  0%, 84%, 100% { transform: translate3d(0px, 0px, 0) scaleY(1); }
  30%, 60% { transform: translate3d(2.2px, -1.5px, 0) scaleY(1); }
  88% { transform: translate3d(0px, 0px, 0) scaleY(0.08); }
  93% { transform: translate3d(0px, 0px, 0) scaleY(1); }
}
@keyframes espWelcomeUpperArm {
  0%, 100% { transform: rotate(-3.5deg); }
  50% { transform: rotate(4deg); }
}
@keyframes espWelcomeForearmWave {
  0%, 100% { transform: rotate(-11deg); }
  20% { transform: rotate(12deg); }
  40% { transform: rotate(-9deg); }
  60% { transform: rotate(11deg); }
  80% { transform: rotate(-6deg); }
}
.esp-welcome-anim {
  will-change: transform;
}
.esp-welcome-enter {
  animation: espWelcomeEntrance 550ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
@media (prefers-reduced-motion: reduce) {
  .esp-welcome-anim,
  .esp-welcome-enter {
    animation: none !important;
    transform: none !important;
    opacity: 1 !important;
  }
}
`;

/**
 * Animated SVG: Friendly Waving Robot Mascot (Extracted from r1_c0 / Asset 1 artwork).
 * Renders purely GPU-composited CSS @keyframes transforms (zero JS frame loop).
 * Mirrors horizontally in English/LTR so the robot always faces and greets toward the Login Card.
 */
export const LoginWelcomeMascot = React.memo(function LoginWelcomeMascot({
  isFa = true,
  className,
}: LoginWelcomeMascotProps) {
  return (
    <div
      className={cn(
        "relative flex flex-row lg:flex-col items-center justify-center gap-3.5 lg:gap-3 select-none esp-welcome-enter [contain:layout_style]",
        className
      )}
    >
      <style>{WELCOME_ROBOT_CSS_ANIMATIONS}</style>

      {/* Greeting Speech Pill: Beside robot on mobile (order-2), floating cleanly above on Desktop (lg:order-1) */}
      <div
        className="relative order-2 lg:order-1 z-20 esp-welcome-anim"
        style={{ animation: "espWelcomeBubbleFloat 3.4s ease-in-out infinite" }}
      >
        <div className="relative inline-flex items-center justify-center rounded-2xl border border-primary/25 bg-card/95 dark:bg-slate-900/90 px-4 py-2 shadow-lg shadow-primary/10 backdrop-blur-md">
          <span className="text-xs sm:text-sm font-bold tracking-tight text-foreground whitespace-nowrap">
            {isFa ? "سلام، خوش آمدید!" : "Hello, Welcome!"}
          </span>
          {/* Desktop downward bubble pointer */}
          <span
            aria-hidden="true"
            className="hidden lg:block absolute -bottom-1.5 left-1/2 -translate-x-1/2 size-3 rotate-45 border-e border-b border-primary/25 bg-card/95 dark:bg-slate-900/90"
          />
        </div>
      </div>

      {/* Waving Robot Character Stage */}
      <div className="relative order-1 lg:order-2 flex items-center justify-center w-[88px] sm:w-[104px] lg:w-[245px] xl:w-[265px] aspect-[440/720] shrink-0">
        {/* Static Ambient Radial Glow (no per-frame blur recalculation) */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-2 top-6 bottom-6 rounded-full blur-2xl opacity-25 dark:opacity-35 from-sky-400 via-primary to-indigo-500",
            isFa ? "bg-gradient-to-tr" : "bg-gradient-to-tl"
          )}
        />

        <svg
          viewBox="285 1015 440 720"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative z-10 w-full h-full"
          role="img"
          aria-label={isFa ? "ربات خوش‌آمدگو" : "Welcoming robot"}
        >
          {/* Mirror entire pose horizontally around viewBox center X=505 (2*505=1010) in LTR so robot turns toward Card */}
          <g transform={!isFa ? "translate(1010, 0) scale(-1, 1)" : undefined}>
            {/* ── 1. Ground Contact Shadow ── */}
            <ellipse
              cx="515"
              cy="1703"
              rx="155"
              ry="16"
              className="fill-slate-900/15 dark:fill-black/45 esp-welcome-anim"
              style={{
                transformOrigin: "515px 1703px",
                animation: "espWelcomeShadow 2.8s ease-in-out infinite",
              }}
            />

            {/* ── 2. Grounded Leg (behind pelvis) ── */}
            <g
              className="esp-welcome-anim"
              style={{
                transformOrigin: "588px 1688px",
                animation: "espWelcomeGroundedLeg 2.8s ease-in-out infinite",
              }}
            >
              {WELCOME_GROUNDED_LEG_PATHS.map((p, i) => (
                <path key={`gl-${i}`} d={p.d} fill={p.fill} />
              ))}
            </g>

            {/* ── 3. Pelvis / Hip Pivot Base ── */}
            <g>
              {WELCOME_PELVIS_PATHS.map((p, i) => (
                <path key={`pv-${i}`} d={p.d} fill={p.fill} />
              ))}
            </g>

            {/* ── 4. Playfully Lifted Stepping Leg ── */}
            <g
              className="esp-welcome-anim"
              style={{
                transformOrigin: "468px 1488px",
                animation: "espWelcomeStepLeg 2.8s ease-in-out infinite",
              }}
            >
              {WELCOME_STEP_LEG_PATHS.map((p, i) => (
                <path key={`sl-${i}`} d={p.d} fill={p.fill} />
              ))}
            </g>

            {/* ── 5. Upper Body (Breathing Torso, Nodding Head, Hip Arm & 2-Joint Waving Arm) ── */}
            <g
              className="esp-welcome-anim"
              style={{
                transformOrigin: "515px 1445px",
                animation: "espWelcomeUpperBody 2.8s ease-in-out infinite",
              }}
            >
              {/* Hip-Resting Far Arm */}
              <g
                className="esp-welcome-anim"
                style={{
                  transformOrigin: "596px 1318px",
                  animation: "espWelcomeHipArm 2.8s ease-in-out infinite",
                }}
              >
                {WELCOME_HIP_ARM_PATHS.map((p, i) => (
                  <path key={`ha-${i}`} d={p.d} fill={p.fill} />
                ))}
              </g>

              {/* Head + Visor + Happy Eyes */}
              <g
                className="esp-welcome-anim"
                style={{
                  transformOrigin: "524px 1280px",
                  animation: "espWelcomeHead 3.6s ease-in-out infinite",
                }}
              >
                {WELCOME_HEAD_BACK_PATHS.map((p, i) => (
                  <path key={`hb-${i}`} d={p.d} fill={p.fill} />
                ))}

                {/* Left Eye (aligned along tilted visor curve ~27deg so blink follows head tilt) */}
                <g transform="rotate(27, 535.4, 1160.7)">
                  <g
                    className="esp-welcome-anim"
                    style={{
                      transformOrigin: "535.4px 1160.7px",
                      animation: "espWelcomeEyes 4.2s ease-in-out infinite",
                    }}
                  >
                    <g transform="rotate(-27, 535.4, 1160.7)">
                      {WELCOME_LEFT_EYE_PATHS.map((p, i) => (
                        <path key={`le-${i}`} d={p.d} fill={p.fill} />
                      ))}
                    </g>
                  </g>
                </g>

                {WELCOME_HEAD_MID_PATHS.map((p, i) => (
                  <path key={`hm-${i}`} d={p.d} fill={p.fill} />
                ))}

                {/* Right Eye (aligned along tilted visor curve ~15deg so blink follows head tilt) */}
                <g transform="rotate(15, 617.1, 1191.6)">
                  <g
                    className="esp-welcome-anim"
                    style={{
                      transformOrigin: "617.1px 1191.6px",
                      animation: "espWelcomeEyes 4.2s ease-in-out infinite",
                    }}
                  >
                    <g transform="rotate(-15, 617.1, 1191.6)">
                      {WELCOME_RIGHT_EYE_PATHS.map((p, i) => (
                        <path key={`re-${i}`} d={p.d} fill={p.fill} />
                      ))}
                    </g>
                  </g>
                </g>

                {WELCOME_HEAD_FRONT_PATHS.map((p, i) => (
                  <path key={`hf-${i}`} d={p.d} fill={p.fill} />
                ))}
              </g>

              {/* Chest Torso & Collar */}
              {WELCOME_TORSO_PATHS.map((p, i) => (
                <path key={`tr-${i}`} d={p.d} fill={p.fill} />
              ))}

              {/* Articulated Waving Arm (Shoulder + Elbow Wave + Motion Accents) */}
              <g
                className="esp-welcome-anim"
                style={{
                  transformOrigin: "422px 1320px",
                  animation: "espWelcomeUpperArm 2.4s ease-in-out infinite",
                }}
              >
                {WELCOME_WAVING_UPPER_ARM_PATHS.map((p, i) => (
                  <path key={`wu-${i}`} d={p.d} fill={p.fill} />
                ))}

                <g
                  className="esp-welcome-anim"
                  style={{
                    transformOrigin: "406px 1295px",
                    animation: "espWelcomeForearmWave 1.9s ease-in-out infinite",
                  }}
                >
                  {WELCOME_WAVING_FOREARM_HAND_PATHS.map((p, i) => (
                    <path key={`wf-${i}`} d={p.d} fill={p.fill} />
                  ))}
                </g>
              </g>
            </g>
          </g>
        </svg>
      </div>
    </div>
  );
});
