"use client";

import React from "react";
import { cn } from "@core/ui";
import {
  FORGOT_PASSWORD_ROBOT_PATHS,
  NOT_FOUND_404_ROBOT_PATHS,
  REGISTER_ROBOT_PATHS,
  RESET_PASSWORD_ROBOT_PATHS,
  WELCOME_CHEER_ROBOT_PATHS,
  type RobotPoseGeometry,
} from "../data/robot-poses-paths";

export type AuthRobotVariant =
  | "forgot"
  | "register"
  | "reset"
  | "welcome"
  | "notFound";

interface AuthRobotMascotProps {
  variant: AuthRobotVariant;
  isFa?: boolean;
  message?: string;
  className?: string;
}

interface PoseConfig {
  paths: RobotPoseGeometry;
  viewBox: string;
  aspectClass: string;
  mirrorTranslateX: number;
  shadow: { cx: number; cy: number; rx: number; ry: number };
  legsOrigin: string;
  torsoOrigin: string;
  headOrigin: string;
  frontArmOrigin: string;
  backArmOrigin: string;
  leftEye: { cx: number; cy: number; angle: number };
  rightEye: { cx: number; cy: number; angle: number };
  headBeforeTorso?: boolean;
  bothArmsFront?: boolean;
  bodyAnim: string;
  headAnim: string;
  frontArmAnim: string;
  backArmAnim: string;
  legsAnim: string;
  eyesAnim: string;
  ariaLabelFa: string;
  ariaLabelEn: string;
}

const POSE_CONFIGS: Record<AuthRobotVariant, PoseConfig> = {
  notFound: {
    paths: NOT_FOUND_404_ROBOT_PATHS,
    viewBox: "1632 65 440 855",
    aspectClass: "aspect-[440/855]",
    mirrorTranslateX: 3704,
    shadow: { cx: 1852, cy: 895, rx: 142, ry: 15 },
    legsOrigin: "1852px 890px",
    torsoOrigin: "1852px 645px",
    headOrigin: "1852px 468px",
    frontArmOrigin: "1750px 505px",
    backArmOrigin: "1955px 515px",
    leftEye: { cx: 1790.4, cy: 324.7, angle: 13.4 },
    rightEye: { cx: 1913.1, cy: 325.5, angle: -12.1 },
    bodyAnim: "espPoseBreath 3.6s ease-in-out infinite",
    headAnim: "espPoseHeadCurious 4.6s ease-in-out infinite",
    frontArmAnim: "espPosePonderChin 3.8s ease-in-out infinite",
    backArmAnim: "espPoseArmGentle 3.6s ease-in-out infinite",
    legsAnim: "espPoseLegsSubtle 5s ease-in-out infinite",
    eyesAnim: "espPoseEyesUpward 4.2s ease-in-out infinite",
    ariaLabelFa: "ربات متفکر صفحه ۴۰۴",
    ariaLabelEn: "404 thinking robot",
  },
  forgot: {
    paths: FORGOT_PASSWORD_ROBOT_PATHS,
    viewBox: "970 200 440 725",
    aspectClass: "aspect-[440/725]",
    mirrorTranslateX: 2380,
    shadow: { cx: 1190, cy: 893, rx: 140, ry: 15 },
    legsOrigin: "1185px 885px",
    torsoOrigin: "1188px 635px",
    headOrigin: "1190px 465px",
    frontArmOrigin: "1110px 515px",
    backArmOrigin: "1235px 520px",
    leftEye: { cx: 1102.2, cy: 372.9, angle: 1.0 },
    rightEye: { cx: 1203.9, cy: 350.4, angle: -24.6 },
    headBeforeTorso: true,
    bodyAnim: "espPoseBreath 3.1s ease-in-out infinite",
    headAnim: "espPoseHeadCurious 3.8s ease-in-out infinite",
    frontArmAnim: "espPoseArmGentle 3.1s ease-in-out infinite",
    backArmAnim: "espPosePointForward 2.4s ease-in-out infinite",
    legsAnim: "espPoseLegsSubtle 4.4s ease-in-out infinite",
    eyesAnim: "espPoseEyesBlink 4.2s ease-in-out infinite",
    ariaLabelFa: "ربات راهنمای بازیابی رمز عبور",
    ariaLabelEn: "Forgot password guide robot",
  },
  register: {
    paths: REGISTER_ROBOT_PATHS,
    viewBox: "927 1005 480 725",
    aspectClass: "aspect-[480/725]",
    mirrorTranslateX: 2334,
    shadow: { cx: 1180, cy: 1700, rx: 145, ry: 15 },
    legsOrigin: "1180px 1695px",
    torsoOrigin: "1175px 1445px",
    headOrigin: "1180px 1285px",
    frontArmOrigin: "1070px 1320px",
    backArmOrigin: "1275px 1325px",
    leftEye: { cx: 1123.9, cy: 1186.0, angle: 13.4 },
    rightEye: { cx: 1243.1, cy: 1186.8, angle: -12.2 },
    bodyAnim: "espPoseCheerBounce 2.5s ease-in-out infinite",
    headAnim: "espPoseHeadHappy 3.2s ease-in-out infinite",
    frontArmAnim: "espPoseCheerLeftArm 2.1s ease-in-out infinite",
    backArmAnim: "espPoseCheerRightArm 2.1s ease-in-out infinite",
    legsAnim: "espPoseLegsSubtle 2.5s ease-in-out infinite",
    eyesAnim: "espPoseEyesBlink 3.9s ease-in-out infinite",
    ariaLabelFa: "ربات پرانرژی ساخت اکانت",
    ariaLabelEn: "Account creation robot",
  },
  reset: {
    paths: RESET_PASSWORD_ROBOT_PATHS,
    viewBox: "1609 1005 440 725",
    aspectClass: "aspect-[440/725]",
    mirrorTranslateX: 3658,
    shadow: { cx: 1830, cy: 1700, rx: 142, ry: 15 },
    legsOrigin: "1830px 1695px",
    torsoOrigin: "1830px 1445px",
    headOrigin: "1830px 1285px",
    frontArmOrigin: "1745px 1320px",
    backArmOrigin: "1915px 1320px",
    leftEye: { cx: 1773.3, cy: 1163.1, angle: 13.4 },
    rightEye: { cx: 1889.9, cy: 1163.9, angle: -12.2 },
    bothArmsFront: true,
    bodyAnim: "espPoseBreath 3.2s ease-in-out infinite",
    headAnim: "espPoseHeadHappy 4.0s ease-in-out infinite",
    frontArmAnim: "espPoseHipFlexLeft 3.2s ease-in-out infinite",
    backArmAnim: "espPoseHipFlexRight 3.2s ease-in-out infinite",
    legsAnim: "espPoseLegsSubtle 4.8s ease-in-out infinite",
    eyesAnim: "espPoseEyesBlink 4.4s ease-in-out infinite",
    ariaLabelFa: "ربات محافظ رمز عبور",
    ariaLabelEn: "Password security robot",
  },
  welcome: {
    paths: WELCOME_CHEER_ROBOT_PATHS,
    viewBox: "2240 1005 500 725",
    aspectClass: "aspect-[500/725]",
    mirrorTranslateX: 4980,
    shadow: { cx: 2485, cy: 1700, rx: 148, ry: 15 },
    legsOrigin: "2485px 1695px",
    torsoOrigin: "2490px 1445px",
    headOrigin: "2495px 1285px",
    frontArmOrigin: "2385px 1325px",
    backArmOrigin: "2585px 1320px",
    leftEye: { cx: 2458.1, cy: 1153.9, angle: 29.6 },
    rightEye: { cx: 2571.3, cy: 1187.6, angle: 4.1 },
    bodyAnim: "espPoseCheerBounce 2.2s ease-in-out infinite",
    headAnim: "espPoseHeadHappy 2.9s ease-in-out infinite",
    frontArmAnim: "espPoseCheerLeftArm 1.8s ease-in-out infinite",
    backArmAnim: "espPoseCheerRightArm 1.8s ease-in-out infinite",
    legsAnim: "espPoseLegsSubtle 2.2s ease-in-out infinite",
    eyesAnim: "espPoseEyesBlink 3.8s ease-in-out infinite",
    ariaLabelFa: "ربات خوشحال صفحه خوش‌آمدگویی",
    ariaLabelEn: "Celebration welcome robot",
  },
};

const POSE_CSS_KEYFRAMES = `
@keyframes espPoseEntrance {
  0% { opacity: 0; transform: translate3d(0, 18px, 0) scale(0.95); }
  100% { opacity: 1; transform: translate3d(0, 0px, 0) scale(1); }
}
@keyframes espPoseBubbleFloat {
  0%, 100% { transform: translate3d(0, 0px, 0); }
  50% { transform: translate3d(0, -5px, 0); }
}
@keyframes espPoseShadow {
  0%, 100% { transform: scaleX(1); opacity: 0.22; }
  50% { transform: scaleX(0.93); opacity: 0.14; }
}
@keyframes espPoseLegsSubtle {
  0%, 100% { transform: rotate(0deg); }
  50% { transform: rotate(0.55deg); }
}
@keyframes espPoseBreath {
  0%, 100% { transform: translate3d(0, 0px, 0) rotate(-0.6deg); }
  50% { transform: translate3d(0, -5px, 0) rotate(0.7deg); }
}
@keyframes espPoseCheerBounce {
  0%, 100% { transform: translate3d(0, 0px, 0) rotate(-0.9deg); }
  50% { transform: translate3d(0, -8px, 0) rotate(1.1deg); }
}
@keyframes espPoseHeadCurious {
  0%, 100% { transform: rotate(-2.2deg); }
  45% { transform: rotate(2.4deg); }
  75% { transform: rotate(-1.0deg); }
}
@keyframes espPoseHeadHappy {
  0%, 100% { transform: rotate(-2.4deg); }
  50% { transform: rotate(2.4deg); }
}
@keyframes espPoseArmGentle {
  0%, 100% { transform: rotate(1.5deg); }
  50% { transform: rotate(-2deg); }
}
@keyframes espPosePonderChin {
  0%, 100% { transform: translate3d(0, 0px, 0) rotate(-1.2deg); }
  50% { transform: translate3d(0, -2.5px, 0) rotate(2.0deg); }
}
@keyframes espPosePointForward {
  0%, 100% { transform: translate3d(0px, 0px, 0) rotate(-2.2deg); }
  50% { transform: translate3d(3px, -3px, 0) rotate(3.2deg); }
}
@keyframes espPoseCheerLeftArm {
  0%, 100% { transform: rotate(-5deg); }
  50% { transform: rotate(6.5deg); }
}
@keyframes espPoseCheerRightArm {
  0%, 100% { transform: rotate(5deg); }
  50% { transform: rotate(-6.5deg); }
}
@keyframes espPoseHipFlexLeft {
  0%, 100% { transform: rotate(0deg); }
  50% { transform: rotate(-1.8deg); }
}
@keyframes espPoseHipFlexRight {
  0%, 100% { transform: rotate(0deg); }
  50% { transform: rotate(1.8deg); }
}
@keyframes espPoseEyesBlink {
  0%, 84%, 100% { transform: translate3d(0px, 0px, 0) scaleY(1); }
  30%, 58% { transform: translate3d(1.8px, -1.2px, 0) scaleY(1); }
  88% { transform: translate3d(0px, 0px, 0) scaleY(0.09); }
  93% { transform: translate3d(0px, 0px, 0) scaleY(1); }
}
@keyframes espPoseEyesUpward {
  0%, 84%, 100% { transform: translate3d(0px, -2.2px, 0) scaleY(1); }
  35%, 65% { transform: translate3d(0.5px, -4.0px, 0) scaleY(1); }
  88% { transform: translate3d(0px, -2.2px, 0) scaleY(0.09); }
  93% { transform: translate3d(0px, -2.2px, 0) scaleY(1); }
}
@keyframes espPose404Float {
  0%, 100% { transform: translate3d(0, 0px, 0) rotate(-2.2deg); }
  50% { transform: translate3d(0, -10px, 0) rotate(2.2deg); }
}
.esp-pose-anim {
  will-change: transform;
}
.esp-pose-enter {
  animation: espPoseEntrance 520ms cubic-bezier(0.22, 1, 0.36, 1) both;
}
@media (prefers-reduced-motion: reduce) {
  .esp-pose-anim,
  .esp-pose-enter {
    animation: none !important;
    transform: none !important;
    opacity: 1 !important;
  }
}
`;

export const AuthRobotMascot = React.memo(function AuthRobotMascot({
  variant,
  isFa = true,
  message,
  className,
}: AuthRobotMascotProps) {
  const cfg = POSE_CONFIGS[variant];
  const is404 = variant === "notFound";
  const shouldMirrorLtr = !isFa && !is404;

  const headNode = (
    <g
      className="esp-pose-anim"
      style={{ transformOrigin: cfg.headOrigin, animation: cfg.headAnim }}
    >
      {cfg.paths.headBack.map((p, i) => (
        <path key={`hb-${i}`} d={p.d} fill={p.fill} />
      ))}

      {/* Left Eye aligned along visor tilt axis */}
      <g transform={`rotate(${cfg.leftEye.angle}, ${cfg.leftEye.cx}, ${cfg.leftEye.cy})`}>
        <g
          className="esp-pose-anim"
          style={{
            transformOrigin: `${cfg.leftEye.cx}px ${cfg.leftEye.cy}px`,
            animation: cfg.eyesAnim,
          }}
        >
          <g transform={`rotate(${-cfg.leftEye.angle}, ${cfg.leftEye.cx}, ${cfg.leftEye.cy})`}>
            {cfg.paths.leftEye.map((p, i) => (
              <path key={`le-${i}`} d={p.d} fill={p.fill} />
            ))}
          </g>
        </g>
      </g>

      {cfg.paths.headMid.map((p, i) => (
        <path key={`hm-${i}`} d={p.d} fill={p.fill} />
      ))}

      {/* Right Eye aligned along visor tilt axis */}
      <g transform={`rotate(${cfg.rightEye.angle}, ${cfg.rightEye.cx}, ${cfg.rightEye.cy})`}>
        <g
          className="esp-pose-anim"
          style={{
            transformOrigin: `${cfg.rightEye.cx}px ${cfg.rightEye.cy}px`,
            animation: cfg.eyesAnim,
          }}
        >
          <g transform={`rotate(${-cfg.rightEye.angle}, ${cfg.rightEye.cx}, ${cfg.rightEye.cy})`}>
            {cfg.paths.rightEye.map((p, i) => (
              <path key={`re-${i}`} d={p.d} fill={p.fill} />
            ))}
          </g>
        </g>
      </g>

      {cfg.paths.headFront.map((p, i) => (
        <path key={`hf-${i}`} d={p.d} fill={p.fill} />
      ))}
    </g>
  );

  const torsoNode = (
    <g>
      {cfg.paths.torso.map((p, i) => (
        <path key={`tr-${i}`} d={p.d} fill={p.fill} />
      ))}
    </g>
  );

  const stageWidthClass = is404
    ? "w-[195px] sm:w-[235px] md:w-[270px] lg:w-[295px]"
    : "w-[88px] sm:w-[104px] lg:w-[245px] xl:w-[265px]";

  return (
    <div
      className={cn(
        "relative flex items-center justify-center select-none esp-pose-enter [contain:layout_style]",
        is404 ? "flex-col" : "flex-row lg:flex-col gap-3.5 lg:gap-3",
        className
      )}
    >
      <style>{POSE_CSS_KEYFRAMES}</style>

      {/* Clean Fun Speech Bubble (for Auth forms; zero icons beside text) */}
      {message && (
        <div
          className="relative order-2 lg:order-1 z-20 esp-pose-anim"
          style={{ animation: "espPoseBubbleFloat 3.4s ease-in-out infinite" }}
        >
          <div className="relative inline-flex items-center justify-center rounded-2xl border border-primary/25 bg-card/95 dark:bg-slate-900/90 px-4 py-2 shadow-lg shadow-primary/10 backdrop-blur-md">
            <span className="text-xs sm:text-sm font-bold tracking-tight text-foreground whitespace-nowrap">
              {message}
            </span>
            <span
              aria-hidden="true"
              className="hidden lg:block absolute -bottom-1.5 left-1/2 -translate-x-1/2 size-3 rotate-45 border-e border-b border-primary/25 bg-card/95 dark:bg-slate-900/90"
            />
          </div>
        </div>
      )}

      {/* Robot SVG Stage */}
      <div
        className={cn(
          "relative order-1 lg:order-2 flex items-center justify-center shrink-0",
          stageWidthClass,
          cfg.aspectClass
        )}
      >
        {/* Static Ambient Radial Glow */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute inset-x-2 top-8 bottom-6 rounded-full blur-2xl opacity-25 dark:opacity-35 from-sky-400 via-primary to-indigo-500",
            isFa ? "bg-gradient-to-tr" : "bg-gradient-to-tl"
          )}
        />

        <svg
          viewBox={cfg.viewBox}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="relative z-10 w-full h-full"
          role="img"
          aria-label={isFa ? cfg.ariaLabelFa : cfg.ariaLabelEn}
        >
          <g
            transform={
              shouldMirrorLtr
                ? `translate(${cfg.mirrorTranslateX}, 0) scale(-1, 1)`
                : undefined
            }
          >
            {/* Ground Contact Shadow */}
            <ellipse
              cx={cfg.shadow.cx}
              cy={cfg.shadow.cy}
              rx={cfg.shadow.rx}
              ry={cfg.shadow.ry}
              className="fill-slate-900/15 dark:fill-black/45 esp-pose-anim"
              style={{
                transformOrigin: `${cfg.shadow.cx}px ${cfg.shadow.cy}px`,
                animation: "espPoseShadow 3.2s ease-in-out infinite",
              }}
            />

            {/* Lower Body / Legs */}
            <g
              className="esp-pose-anim"
              style={{ transformOrigin: cfg.legsOrigin, animation: cfg.legsAnim }}
            >
              {cfg.paths.legs.map((p, i) => (
                <path key={`lg-${i}`} d={p.d} fill={p.fill} />
              ))}
            </g>

            {/* Upper Body Hierarchy */}
            <g
              className="esp-pose-anim"
              style={{ transformOrigin: cfg.torsoOrigin, animation: cfg.bodyAnim }}
            >
              {/* Back Arm (unless pose places both hip-resting forearms in front of torso) */}
              {!cfg.bothArmsFront && (
                <g
                  className="esp-pose-anim"
                  style={{
                    transformOrigin: is404 ? cfg.backArmOrigin : cfg.frontArmOrigin,
                    animation: is404 ? cfg.backArmAnim : cfg.frontArmAnim,
                  }}
                >
                  {(is404 ? cfg.paths.backArm : cfg.paths.frontArm).map((p, i) => (
                    <path key={`ba-${i}`} d={p.d} fill={p.fill} />
                  ))}
                </g>
              )}

              {cfg.headBeforeTorso ? (
                <>
                  {headNode}
                  {torsoNode}
                </>
              ) : (
                <>
                  {torsoNode}
                  {headNode}
                </>
              )}

              {cfg.bothArmsFront && (
                <g
                  className="esp-pose-anim"
                  style={{
                    transformOrigin: cfg.frontArmOrigin,
                    animation: cfg.frontArmAnim,
                  }}
                >
                  {cfg.paths.frontArm.map((p, i) => (
                    <path key={`fa-l-${i}`} d={p.d} fill={p.fill} />
                  ))}
                </g>
              )}

              {/* Front Arm */}
              <g
                className="esp-pose-anim"
                style={{
                  transformOrigin: is404 ? cfg.frontArmOrigin : cfg.backArmOrigin,
                  animation: is404 ? cfg.frontArmAnim : cfg.backArmAnim,
                }}
              >
                {(is404 ? cfg.paths.frontArm : cfg.paths.backArm).map((p, i) => (
                  <path key={`fa-${i}`} d={p.d} fill={p.fill} />
                ))}
              </g>
            </g>
          </g>

          {/* Bold Floating Vector "404" Directly Over Head for NotFound Page */}
          {is404 && (
            <g
              className="esp-pose-anim"
              style={{
                transformOrigin: "1852px 138px",
                animation: "espPose404Float 3.4s ease-in-out infinite",
              }}
            >
              {/* Cartoon Deep Ink Outline Layer */}
              <g
                className="stroke-[#14035e] dark:stroke-slate-900"
                strokeWidth="22"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              >
                <path d="M 1805 170 L 1805 106 L 1770 150 L 1815 150" />
                <rect x="1834" y="106" width="36" height="64" rx="18" />
                <path d="M 1924 170 L 1924 106 L 1889 150 L 1934 150" />
              </g>

              {/* Bold Primary Brand Core Layer */}
              <g
                className="stroke-[#004b96] dark:stroke-sky-400"
                strokeWidth="12.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                fill="none"
              >
                <path d="M 1805 170 L 1805 106 L 1770 150 L 1815 150" />
                <rect x="1834" y="106" width="36" height="64" rx="18" />
                <path d="M 1924 170 L 1924 106 L 1889 150 L 1934 150" />
              </g>

              {/* Subtle Glossy Top Highlights */}
              <g
                stroke="#c9e1ff"
                strokeWidth="3.2"
                strokeLinecap="round"
                fill="none"
                opacity="0.85"
              >
                <path d="M 1796 116 L 1781 136" />
                <path d="M 1840 124 C 1840 115 1847 111 1855 111" />
                <path d="M 1915 116 L 1900 136" />
              </g>
            </g>
          )}
        </svg>
      </div>
    </div>
  );
});
