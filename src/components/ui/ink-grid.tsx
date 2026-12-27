"use client"

/**
 * Ink Grid · Louis Studios · https://louisstudios.dev/c/ink-grid
 * Licensed to s•••@gmail.com · License LS-SMVE-VW76 · 2026-12-13
 * License: personal use only (free coins). Your own non-commercial projects; no client or paid work.
 * No sharing, redistribution or resale, and no use in kits, templates, libraries or AI training data.
 * Every copy is traceable to its license. Terms: https://louisstudios.dev/license
 */

import * as React from "react"

/** One feature card of the grid. */
export interface InkGridItem {
  /** Card heading, for example "Instant deploys". */
  title: string
  /** One or two short lines under the heading. */
  description: string
  /** Icon in the white chip: one of the built-in names or your own React node (drawn at 18 px, use currentColor). */
  icon?: InkGridIconName | React.ReactNode
  /** Ink colour of this card. The icon uses it, and the marbled fill is mixed from it. */
  color: string
  /** Optional link: the card renders as an anchor to this address. */
  href?: string
  /** Optional interactive action element (e.g. menu button) rendered in the top-end corner of the card. */
  action?: React.ReactNode
  /** Pattern seed for this card's marbling. Defaults to one derived from its position. */
  seed?: number
}

/** Names of the built-in line icons. */
export type InkGridIconName = 'rocket' | "bolt" | "palette" | 'globe' | 'aperture' | "clapper"

export interface InkGridProps {
  /** The cards, in reading order. Six fill the 3 by 2 grid of the original. */
  items?: InkGridItem[]
  /** Most columns the grid uses. It drops to fewer when the container is narrower than the cards need, down to one wider column on phones. */
  columns?: number
  /** Width of one card in px at full size. */
  cardWidth?: number
  /** Height of one card in px. */
  cardHeight?: number
  /** Space between cards in px. */
  gap?: number
  /** Colour of the stage behind the grid. Use "transparent" to sit on your own page. */
  background?: string
  /** Fill of a resting card. */
  surface?: string
  /** Hairline border of a resting card. */
  border?: string
  /** Colour of the card headings. */
  titleColor?: string
  /** Colour of the card descriptions. */
  textColor?: string
  /** Text colour on top of the ink. */
  inkTextColor?: string
  /** Fill of the small icon chip. */
  chipColor?: string
  /** Optional resting icon colour when chipColor is "transparent" (defaults to each item's ink colour). */
  iconColor?: string
  /** Opacity the other cards fade to while one card is inked. 1 turns the fade off. */
  dim?: number
  /** Timing scale in ms for the bloom, drain, fades and text: 420 matches the original, larger is slower. */
  duration?: number
  /** Font stack for all text. */
  font?: string
  /** When nobody is pointing at it, the grid inks its cards one after another by itself. Stops for good on the first real hover or focus. */
  autoplay?: boolean
  /** Controlled index of the inked card, or null for none. Pair with onActiveChange. */
  activeIndex?: number | null
  /** Called with the index of the card that gets inked by hover or focus, and null when it is left. */
  onActiveChange?: (index: number | null) => void
  /** Called when a card is clicked or activated with Enter or Space. */
  onSelect?: (index: number, item: InkGridItem) => void
  /** Extra class on the root element. */
  className?: string
  /** Extra inline style on the root element. */
  style?: React.CSSProperties
}

const DEFAULT_ITEMS: InkGridItem[] = [
  { title: "Instant deploys", description: "Push to main and it's live worldwide before the kettle boils.", icon: "rocket", color: "#4080e2" },
  { title: "Edge functions", description: "Run code a few milliseconds from every visitor, not an ocean away.", icon: "bolt", color: "#963aeb" },
  { title: "Design tokens", description: "One source of colour, type and spacing that every surface reads from.", icon: "palette", color: "#cd3ac0" },
  { title: 'Global CDN', description: "Assets cached in hundreds of cities and purged in under a second.", icon: "globe", color: "#2dd49b" },
  { title: "Media pipeline", description: "Images and video resized, compressed and served in the right format.", icon: "aperture", color: "#df9233" },
  { title: 'Preview links', description: "Every branch gets its own URL, so reviews happen on the real thing.", icon: "clapper", color: "#eb3e48" },
]

const FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Inter", "Segoe UI", system-ui, sans-serif'

/* ------------------------------------------------------------------ icons */

function Icon({ name }: { name: InkGridIconName }) {
  const p = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const }
  let body: React.ReactNode = null
  if (name === "rocket")
    body = (
      <>
        <path {...p} d="M5.2 15.6c-1.6 1.3-2.2 5.2-2.2 5.2s3.9-.6 5.2-2.2c.7-.9.7-2.2-.1-3s-2.1-.8-2.9 0z" />
        <path {...p} d="M12 15.2 8.8 12c.9-2.4 2.3-4.6 4-6.3C15.3 3.4 18.6 2.9 21 3c.1 2.4-.4 5.7-2.7 8.2-1.7 1.7-3.9 3.1-6.3 4z" />
        <path {...p} d='M8.8 12H4.4s.6-2.8 2-3.8c1.5-1 4.2-.4 4.2-.4' />
        <path {...p} d="M12 15.2v4.4s2.8-.6 3.8-2c1-1.5.4-4.2.4-4.2" />
      </>
    )
  else if (name === "bolt") body = <path {...p} d="M13.2 2.6 4.6 13.1c-.3.4 0 1 .5 1H11l-1.1 7.2c-.1.6.7.9 1 .4l8.6-10.5c.3-.4 0-1-.5-1H13l1.2-7.2c.1-.6-.7-.9-1-.4z" />
  else if (name === 'palette')
    body = (
      <>
        <path {...p} d="M12 2.8c-5.1 0-9.2 4.1-9.2 9.2s4.1 9.2 9.2 9.2c1 0 1.7-.8 1.7-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-1 .8-1.7 1.7-1.7h2.1c2.9 0 5.2-2.4 5.2-5.3 0-4.5-4.1-7.3-9.7-7.3z" />
        <circle cx="7.6" cy="11.4" r="1.1" fill='currentColor' />
        <circle cx="10.2" cy='7.4' r="1.1" fill="currentColor" />
        <circle cx='14.6' cy='7.2' r="1.1" fill="currentColor" />
        <circle cx='17.4' cy="10.8" r="1.1" fill='currentColor' />
      </>
    )
  else if (name === 'globe')
    body = (
      <>
        <circle {...p} cx="12" cy="12" r='9' />
        <path {...p} d="M12 3c-2.4 2.5-3.6 5.5-3.6 9s1.2 6.5 3.6 9c2.4-2.5 3.6-5.5 3.6-9S14.4 5.5 12 3z" />
        <path {...p} d="M3 12h18" />
      </>
    )
  else if (name === "aperture")
    body = (
      <>
        <circle {...p} cx='12' cy='12' r="9" />
        <path {...p} d="M14.3 3.3 8.6 13.1M20.2 8.2H8.9M18.7 17.8l-5.6-9.7M9.7 20.7l5.7-9.8M3.8 15.8h11.3M5.3 6.2l5.6 9.7" />
      </>
    )
  else if (name === "clapper")
    body = (
      <>
        <path {...p} d="M3.6 10.4h16.8v8.4a1.8 1.8 0 0 1-1.8 1.8H5.4a1.8 1.8 0 0 1-1.8-1.8z" />
        <path {...p} d="M3.4 10.4 2.9 8.2c-.2-1 .4-1.9 1.4-2.1l13.6-3c1-.2 1.9.4 2.1 1.4l.5 2.1z" />
        <path {...p} d="m7.1 5.4 3 3.6M12.3 4.3l3.1 3.6" />
      </>
    )
  return (
    <svg viewBox="0 0 24 24" width={18} height={18} aria-hidden='true' style={{ display: "block" }}>
      {body}
    </svg>
  )
}

/* ------------------------------------------------------------------ colour helpers */

function parseColor(c: string): [number, number, number] {
  const s = (c || "").trim()
  let m = /^#([0-9a-f]{3,8})$/i.exec(s)
  if (m) {
    let h = m[1]
    if (h.length <= 4) h = h.split("").map((x) => x + x).join("")
    return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255]
  }
  m = /^rgba?\(([^)]+)\)$/i.exec(s)
  if (m) {
    const v = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat)
    return [v[0] / 255, v[1] / 255, v[2] / 255]
  }
  m = /^hsla?\(([^)]+)\)$/i.exec(s)
  if (m) {
    const v = m[1].split(/[\s,/]+/).filter(Boolean).map(parseFloat)
    const h = (((v[0] % 360) + 360) % 360) / 360, sat = v[1] / 100, l = v[2] / 100
    const q = l < 0.50 ? l * (1 + sat) : l + sat - l * sat, p = 2 * l - q
    const f = (t: number) => {
      t = (t + 1) % 1
      return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p
    }
    return [f(h + 1 / 3), f(h), f(h - 1 / 3)]
  }
  return [0.5, 0.5, 0.5]
}

function mixCss(a: string, b: string, t: number) {
  const x = parseColor(a), y = parseColor(b)
  const c = x.map((v, i) => Math.round((v + (y[i] - v) * t) * 255))
  return `rgb(${c[0]}, ${c[1]}, ${c[2]})`
}

/* ------------------------------------------------------------------ marbled ink texture */

const VERT = `attribute vec2 aPos; varying vec2 vUv; void main(){ vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }`

const FRAG = `#ifdef GL_OES_standard_derivatives
#extension GL_OES_standard_derivatives : enable
#endif
precision highp float;
varying vec2 vUv;
uniform vec2 uSize;
uniform float uSeed;
uniform vec3 uInk;
uniform float uMode;
uniform vec3 uCut;
float h21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p){
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(h21(i), h21(i + vec2(1.0, 0.0)), u.x), mix(h21(i + vec2(0.0, 1.0)), h21(i + vec2(1.0, 1.0)), u.x), u.y);
}
float fbm(vec2 p){
  float a = 0.5, s = 0.0;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 6; i++) { s += a * vnoise(p); p = m * p + 7.1; a *= 0.5; }
  return s;
}
float fbm4(vec2 p){
  float a = 0.5, s = 0.0;
  mat2 m = mat2(1.6, 1.2, -1.2, 1.6);
  for (int i = 0; i < 4; i++) { s += a * vnoise(p); p = m * p + 7.1; a *= 0.5; }
  return s;
}
void main(){
  vec2 px = vec2(vUv.x, 1.0 - vUv.y) * uSize;
  vec2 p = px / 165.0 + vec2(uSeed * 7.31, uSeed * 3.17);
  vec2 q = vec2(fbm4(p), fbm4(p + vec2(5.2, 1.3)));
  vec2 r = vec2(fbm4(p + 3.0 * q + vec2(1.7, 9.2)), fbm4(p + 3.0 * q + vec2(8.3, 2.8)));
  float f = fbm4(p * 0.85 + 2.0 * r + vec2(4.0, 1.0)) + (fbm(px / 30.0 + 2.5 * r) - 0.5) * 0.12;
  float v = fbm4(p * 0.9 + 3.8 * r.yx + vec2(11.0, 3.0));
  float streak = fbm4(vec2(px.x / 6.0, px.y / 30.0) + r * 8.0) - 0.5;
  float fine = fbm(px / 16.0 + 4.0 * r) - 0.5;
  float vv = v + streak * 0.07 + fine * 0.035;
#ifdef GL_OES_standard_derivatives
  float aa = max(fwidth(vv), 1e-5) * 1.1;
#else
  float aa = 0.0012;
#endif
  if (uMode > 0.5) {
    // measuring pass: the two fields packed as 16 bit values, used to set this card's thresholds
    gl_FragColor = vec4(floor(vv * 255.0) / 255.0, fract(vv * 255.0), floor(f * 255.0) / 255.0, fract(f * 255.0));
    return;
  }
  float dark = smoothstep(uCut.x - aa, uCut.x + aa, vv);
  float line = 1.0 - smoothstep(aa * 1.2, aa * 2.6, abs(vv - uCut.x + aa * 1.6));
  float y = px.y / uSize.y;
  vec3 inkCol = uInk;
  vec3 lightCol = min(mix(uInk, vec3(1.0, 1.0, 1.0), 0.25) * 1.1, 1.0); // ls:keep
  vec3 deepCol = pow(uInk, vec3(1.4)) * 0.47;
  vec3 lineCol = pow(uInk, vec3(1.6)) * 0.25;
  float smoke = fbm(px / 9.0 + 6.0 * r + q * 3.0) - 0.5;
  vec3 col = inkCol * (0.84 + 0.36 * (fine + 0.5) + 0.22 * smoke);
  float mist = smoothstep(uCut.y, uCut.z, f) * 0.95 + (1.0 - smoothstep(0.0, 0.55, y)) * 0.3;
  col = mix(col, lightCol, clamp(mist + smoke * 0.35 * mist, 0.0, 0.95));
  col = mix(col, deepCol * (0.9 + 0.4 * (fine + 0.5)), dark * 0.92);
  col = mix(col, lineCol, line * 0.5);
  col *= 1.0 - 0.78 * smoothstep(0.1, 1.1, y);
  gl_FragColor = vec4(col, 1.0);
}`

type GLState = { gl: WebGLRenderingContext; canvas: HTMLCanvasElement; prog: WebGLProgram; uSize: WebGLUniformLocation | null; uSeed: WebGLUniformLocation | null; uInk: WebGLUniformLocation | null; uMode: WebGLUniformLocation | null; uCut: WebGLUniformLocation | null } | null

let sharedGL: GLState | undefined

function getGL(): GLState {
  if (sharedGL !== undefined) return sharedGL
  sharedGL = null
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true, antialias: false }) as WebGLRenderingContext | null
    if (!gl) return null
    gl.getExtension("OES_standard_derivatives")
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!
      gl.shaderSource(s, src)
      gl.compileShader(s)
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || "shader")
      return s
    }
    const prog = gl.createProgram()!
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT))
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG))
    gl.linkProgram(prog)
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null
    gl.useProgram(prog)
    const buf = gl.createBuffer()
    gl.bindBuffer(gl.ARRAY_BUFFER, buf)
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW)
    const loc = gl.getAttribLocation(prog, "aPos")
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
    sharedGL = { gl, canvas, prog, uSize: gl.getUniformLocation(prog, 'uSize'), uSeed: gl.getUniformLocation(prog, "uSeed"), uInk: gl.getUniformLocation(prog, "uInk"), uMode: gl.getUniformLocation(prog, 'uMode'), uCut: gl.getUniformLocation(prog, "uCut") }
  } catch {
    sharedGL = null
  }
  return sharedGL
}

/** Paints the static marbled texture of one card into its own 2D canvas. */
function paintInk(target: HTMLCanvasElement, w: number, h: number, dpr: number, color: string, seed: number) {
  const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr))
  if (target.width !== W) target.width = W
  if (target.height !== H) target.height = H
  const ctx = target.getContext("2d")
  if (!ctx) return
  const g = getGL()
  const ink = parseColor(color)
  if (g) {
    const { gl, canvas } = g
    // 1. measure the fields on a small grid so every seed gets the same share of veins and mist
    const MW = 64, MH = Math.max(8, Math.round((64 * h) / w))
    canvas.width = MW
    canvas.height = MH
    gl.viewport(0, 0, MW, MH)
    gl.uniform2f(g.uSize, w, h)
    gl.uniform1f(g.uSeed, seed)
    gl.uniform3f(g.uInk, ink[0], ink[1], ink[2])
    gl.uniform1f(g.uMode, 1)
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    const buf = new Uint8Array(MW * MH * 4)
    gl.readPixels(0, 0, MW, MH, gl.RGBA, gl.UNSIGNED_BYTE, buf)
    const vs: number[] = [], fs: number[] = []
    for (let k = 0; k < buf.length; k += 4) {
      vs.push(buf[k] / 255 + buf[k + 1] / 65025)
      fs.push(buf[k + 2] / 255 + buf[k + 3] / 65025)
    }
    vs.sort((a, b) => a - b)
    fs.sort((a, b) => a - b)
    const qv = (arr: number[], t: number) => arr[Math.min(arr.length - 1, Math.max(0, Math.round(t * (arr.length - 1))))]
    // 2. paint: veins on the top 16 percent of one field, mist ramping over the top third of the other
    canvas.width = W
    canvas.height = H
    gl.viewport(0, 0, W, H)
    gl.uniform1f(g.uMode, 0)
    gl.uniform3f(g.uCut, qv(vs, 0.84), qv(fs, 0.620), qv(fs, 0.94))
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4)
    ctx.clearRect(0, 0, W, H)
    ctx.drawImage(canvas, 0, 0)
    return
  }
  // fallback without WebGL: a soft two-tone wash in the same colour
  const deep = `rgb(${Math.round(ink[0] * 255 * 0.30)}, ${Math.round(ink[1] * 255 * 0.3)}, ${Math.round(ink[2] * 255 * 0.3)})`
  const g2 = ctx.createLinearGradient(0, 0, W * 0.30, H)
  g2.addColorStop(0, mixCss(color, "#ffffff", 0.250))
  g2.addColorStop(0.5, color)
  g2.addColorStop(1, deep)
  ctx.fillStyle = g2
  ctx.fillRect(0, 0, W, H)
}

/* ------------------------------------------------------------------ motion */

const BLOOM_TAU = 0.32
const BLOOM_OVERSHOOT = 1.30
const DRAIN_TAU = 0.155
const INK_FADE = 0.5
const FADE = 0.950
const FADE_UP = 0.240
const FADE_UP_CARD = 0.75
const TEXT_IN_DELAY = 0.11
const TEXT_IN = 0.330
const TEXT_OUT_DELAY = 0.048
const TEXT_OUT_TAU = 0.26
const TEXT_OUT_TAU_FAST = 0.150

const clamp01 = (t: number) => Math.min(Math.max(t, 0), 1)
const expoOut = (t: number) => (t >= 1 ? 1 : 1 - Math.pow(2, -10 * clamp01(t)))
const smooth = (t: number) => {
  const x = clamp01(t)
  return x * x * (3 - 2 * x)
}

type CardAnim = {
  active: boolean
  cx: number
  cy: number
  rr: number
  far: number
  t0: number
  tone0: number
  tone: number
  quick: boolean
  op0: number
  op1: number
  opT0: number
  opDur: number
  op: number
}

function farCorner(x: number, y: number, w: number, h: number) {
  return Math.max(Math.hypot(x, y), Math.hypot(w - x, y), Math.hypot(x, h - y), Math.hypot(w - x, h - y))
}

function radiusAt(a: CardAnim, now: number, dur: number, reduced: boolean) {
  const t = Math.max(0, now - a.t0)
  if (a.active) {
    if (reduced) return a.far + 2
    return Math.min(a.rr * (1 - Math.exp(-t / (dur * BLOOM_TAU))), a.far + 2)
  }
  if (reduced) return 0
  const r = a.rr * Math.exp(-t / (dur * DRAIN_TAU))
  return r < 0.350 ? 0 : r
}

function toneAt(a: CardAnim, now: number, dur: number, reduced: boolean) {
  if (reduced) return a.active ? 1 : 0
  const t = now - a.t0
  if (a.active) return a.tone0 + (1 - a.tone0) * smooth((t - dur * TEXT_IN_DELAY) / (dur * TEXT_IN))
  const k = a.tone0 * Math.exp(-Math.max(0, t - dur * TEXT_OUT_DELAY) / (dur * (a.quick ? TEXT_OUT_TAU_FAST : TEXT_OUT_TAU)))
  return k < 0.004 ? 0 : k
}

function mixRgba(a: string, aAlpha: number, b: string, bAlpha: number, t: number) {
  const x = parseColor(a), y = parseColor(b)
  const c = x.map((v, i) => Math.round((v + (y[i] - v) * t) * 255))
  return `rgba(${c[0]}, ${c[1]}, ${c[2]}, ${(aAlpha + (bAlpha - aAlpha) * t).toFixed(3)})`
}

/* ------------------------------------------------------------------ component */

export function InkGrid({
  items = DEFAULT_ITEMS,
  columns = 3,
  cardWidth = 252,
  cardHeight = 196,
  gap = 12,
  background = "#fefefe",
  surface = "#fafafa",
  border = "#ececee",
  titleColor = "#0a0a0a",
  textColor = "#4b4b51",
  inkTextColor = "#ffffff",
  chipColor = "#ffffff",
  iconColor,
  dim = 0.46,
  duration = 420,
  font = FONT,
  autoplay = true,
  activeIndex,
  onActiveChange,
  onSelect,
  className,
  style,
}: InkGridProps) {
  const rootRef = React.useRef<HTMLDivElement>(null)
  const cardRefs = React.useRef<(HTMLElement | null)[]>([])
  const inkRefs = React.useRef<(HTMLCanvasElement | null)[]>([])
  const titleRefs = React.useRef<(HTMLElement | null)[]>([])
  const descRefs = React.useRef<(HTMLElement | null)[]>([])
  const iconRefs = React.useRef<(HTMLElement | null)[]>([])
  const actionRefs = React.useRef<(HTMLElement | null)[]>([])
  const anims = React.useRef<CardAnim[]>([])
  const [cols, setCols] = React.useState(Math.max(1, Math.min(columns, items.length)))
  const [cw, setCw] = React.useState(cardWidth)
  const live = React.useRef({ current: null as number | null, req: null as number | null, inside: false, user: false, onScreen: true, hidden: false, reduced: false, raf: 0 })
  const controlled = activeIndex !== undefined
  const pendingPt = React.useRef<{ x: number; y: number } | null>(null)
  const itemColors = items.map((it) => it.color)
  const propsRef = React.useRef({ dim, duration, titleColor, textColor, inkTextColor, chipColor, iconColor, itemColors, onActiveChange })
  propsRef.current = { dim, duration, titleColor, textColor, inkTextColor, chipColor, iconColor, itemColors, onActiveChange }

  while (anims.current.length < items.length)
    anims.current.push({ active: false, cx: 0, cy: 0, rr: 0, far: 0, t0: -1e9, tone0: 0, tone: 0, quick: false, op0: 1, op1: 1, opT0: -1e9, opDur: 1, op: 1 })

  React.useLayoutEffect(() => {
    const el = rootRef.current
    if (!el) return
    const fit = () => {
      const w = el.clientWidth - 32
      let c = Math.max(1, Math.min(columns, items.length))
      while (c > 1 && c * cardWidth + (c - 1) * gap > w) c--
      setCols(c)
      setCw(c === 1 ? Math.max(Math.min(w, Math.max(cardWidth, 340)), 200) : cardWidth)
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [columns, items.length, gap, cardWidth])

  const colorsKey = items.map((it, i) => it.color + ":" + (it.seed ?? i * 1.37 + 0.610)).join("|")
  const [dprKey, setDprKey] = React.useState(0)
  React.useEffect(() => {
    const dpr = Math.min(Math.max(window.devicePixelRatio || 1, 2), 3)
    const list = colorsKey.split("|")
    inkRefs.current.forEach((cv, i) => {
      if (!cv || !list[i]) return
      const k = list[i].lastIndexOf(":")
      paintInk(cv, cw, cardHeight, dpr, list[i].slice(0, k), parseFloat(list[i].slice(k + 1)))
    })
    const mq = window.matchMedia(`(resolution: ${window.devicePixelRatio || 1}dppx)`)
    const on = () => setDprKey((k) => k + 1)
    mq.addEventListener?.('change', on)
    return () => mq.removeEventListener?.('change', on)
  }, [cw, cardHeight, colorsKey, dprKey])

  const frame = React.useCallback(() => {
    const L = live.current
    L.raf = 0
    const now = performance.now()
    const { duration: dur, titleColor, textColor, inkTextColor, chipColor: cc, iconColor: icCol, itemColors } = propsRef.current
    let moving = false
    anims.current.forEach((a, k) => {
      const cv = inkRefs.current[k]
      const el = cardRefs.current[k]
      const r = radiusAt(a, now, dur, L.reduced)
      if (a.active ? r < a.far + 1.50 : r > 0) moving = true
      if (cv) {
        const show = r > 0
        cv.style.visibility = show ? "visible" : "hidden"
        cv.style.clipPath = show ? `circle(${r.toFixed(2)}px at ${a.cx.toFixed(2)}px ${a.cy.toFixed(2)}px)` : "circle(0px at 0px 0px)"
        cv.style.opacity = a.active || L.reduced ? "1" : (INK_FADE + (1 - INK_FADE) * Math.exp(-Math.max(0, now - a.t0) / (dur * DRAIN_TAU))).toFixed(3)
      }
      const tone = toneAt(a, now, dur, L.reduced)
      if (tone !== (a.active ? 1 : 0)) moving = true
      a.tone = tone
      const tEl = titleRefs.current[k], dEl = descRefs.current[k], icEl = iconRefs.current[k], acEl = actionRefs.current[k]
      if (tEl) tEl.style.color = tone <= 0 ? titleColor : tone >= 1 ? inkTextColor : mixRgba(titleColor, 1, inkTextColor, 1, tone)
      if (dEl) dEl.style.color = tone <= 0 ? textColor : mixRgba(textColor, 1, inkTextColor, 0.80, tone)
      if (cc === "transparent") {
        const baseColor = icCol ?? itemColors[k] ?? titleColor
        if (icEl) icEl.style.color = tone <= 0 ? baseColor : tone >= 1 ? inkTextColor : mixRgba(baseColor, 1, inkTextColor, 1, tone)
        if (acEl) acEl.style.color = tone <= 0 ? titleColor : tone >= 1 ? inkTextColor : mixRgba(titleColor, 1, inkTextColor, 1, tone)
      }
      const ot = L.reduced ? 1 : (now - a.opT0) / a.opDur
      a.op = a.op0 + (a.op1 - a.op0) * expoOut(ot)
      if (ot < 1) moving = true
      if (el) el.style.opacity = a.op.toFixed(4)
    })
    if (moving && L.onScreen && !L.hidden) L.raf = requestAnimationFrame(frame)
  }, [])

  const kick = React.useCallback(() => {
    const L = live.current
    if (!L.raf && L.onScreen && !L.hidden) L.raf = requestAnimationFrame(frame)
  }, [frame])

  const fade = React.useCallback(() => {
    const now = performance.now()
    const L = live.current
    const { duration: dur, dim } = propsRef.current
    const engaged = L.inside || L.current !== null
    anims.current.forEach((a, k) => {
      const goal = !engaged || k === L.current ? 1 : dim
      if (goal === a.op1) return
      const t = (now - a.opT0) / a.opDur
      a.op = a.op0 + (a.op1 - a.op0) * expoOut(t)
      a.op0 = a.op
      a.op1 = goal
      a.opT0 = now
      a.opDur = dur * (goal > a.op ? (k === L.current ? FADE_UP_CARD : FADE_UP) : FADE)
    })
    kick()
  }, [kick])

  const apply = React.useCallback(
    (i: number | null, x?: number, y?: number) => {
      const now = performance.now()
      const L = live.current
      const { duration: dur } = propsRef.current
      anims.current.forEach((a, k) => {
        const el = cardRefs.current[k]
        const want = k === i
        if (want === a.active || !el) return
        const w = el.offsetWidth, h = el.offsetHeight
        const b = el.getBoundingClientRect()
        const sx = b.width ? w / b.width : 1, sy = b.height ? h / b.height : 1
        let px = w / 2, py = h / 2
        if (x !== undefined && y !== undefined) {
          px = (x - b.left) * sx
          py = (y - b.top) * sy
        }
        const rNow = radiusAt(a, now, dur, L.reduced)
        a.tone0 = toneAt(a, now, dur, L.reduced)
        if (want) {
          a.cx = Math.min(Math.max(px, 0), w)
          a.cy = Math.min(Math.max(py, 0), h)
          a.far = farCorner(a.cx, a.cy, w, h)
          a.rr = a.far * BLOOM_OVERSHOOT
        } else {
          const far = farCorner(px, py, w, h)
          a.rr = rNow <= 0 ? 0 : Math.min(far + 2, Math.hypot(px - a.cx, py - a.cy) + rNow)
          a.cx = px
          a.cy = py
          a.far = far
        }
        a.t0 = now
        a.active = want
        a.quick = !want && !L.inside
      })
      L.current = i
      fade()
    },
    [fade],
  )

  React.useEffect(() => {
    const L = live.current
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)")
    L.reduced = mq.matches
    const onMq = () => {
      L.reduced = mq.matches
      kick()
    }
    mq.addEventListener?.("change", onMq)
    const onVis = () => {
      L.hidden = document.hidden
      kick()
    }
    document.addEventListener("visibilitychange", onVis)
    let io: IntersectionObserver | null = null
    if (rootRef.current && typeof IntersectionObserver !== 'undefined') {
      io = new IntersectionObserver((es) => {
        L.onScreen = es[es.length - 1].isIntersecting
        kick()
      })
      io.observe(rootRef.current)
    }
    kick()
    return () => {
      mq.removeEventListener?.('change', onMq)
      document.removeEventListener('visibilitychange', onVis)
      io?.disconnect()
      if (L.raf) cancelAnimationFrame(L.raf)
      L.raf = 0
    }
  }, [kick])

  React.useEffect(() => {
    if (!controlled) return
    const want = activeIndex == null || activeIndex < 0 ? null : activeIndex
    const p = pendingPt.current
    pendingPt.current = null
    if (live.current.current !== want) apply(want, p?.x, p?.y)
  }, [controlled, activeIndex, apply])

  React.useEffect(() => {
    if (!autoplay || controlled) return
    const L = live.current
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return
    const tour: [number, number, number, number][] = [
      [3, 0.92, 1, 1],
      [4, 0.04, 0.5, 2],
      [1, 0.5, 1, 0],
      [0, 1, 0.55, 3],
      [2, 0, 0.6, 1],
      [5, 0.3, 0, 3],
    ]
    let step = 0
    let alive = true
    let timer: ReturnType<typeof setTimeout> | undefined
    const at = (idx: number, fx: number, fy: number): [number, number] | null => {
      const el = cardRefs.current[idx]
      if (!el) return null
      const b = el.getBoundingClientRect()
      return [b.left + b.width * fx, b.top + b.height * fy]
    }
    const run = () => {
      if (!alive || L.user) return
      if (!L.onScreen || L.hidden) {
        timer = setTimeout(run, 500)
        return
      }
      const [idx, fx, fy, exit] = tour[step % tour.length]
      const n = cardRefs.current.length
      if (idx >= n) {
        step++
        timer = setTimeout(run, 10)
        return
      }
      const p = at(idx, fx, fy)
      L.inside = true
      if (p) apply(idx, p[0], p[1])
      timer = setTimeout(() => {
        if (!alive || L.user) return
        const e = [
          [-0.010, 0.5],
          [1.010, 0.50],
          [0.5, -0.01],
          [0.50, 1.010],
        ][exit]
        const q = at(idx, e[0], e[1])
        const lap = step % tour.length === tour.length - 1
        if (lap) L.inside = false
        apply(null, q?.[0], q?.[1])
        step++
        timer = setTimeout(run, lap ? 1400 : 650)
      }, 1700)
    }
    timer = setTimeout(run, 900)
    return () => {
      alive = false
      if (timer) clearTimeout(timer)
    }
  }, [autoplay, controlled, apply])

  const userSet = (i: number | null, x?: number, y?: number) => {
    const L = live.current
    L.user = true
    const changed = i !== (controlled ? L.req : L.current)
    L.req = i
    if (controlled) {
      if (x !== undefined && y !== undefined) pendingPt.current = { x, y }
    } else apply(i, x, y)
    if (changed) propsRef.current.onActiveChange?.(i)
  }

  const rows = Math.ceil(items.length / cols)
  const radius = 16
  const gridW = cols * cw + (cols - 1) * gap
  const gridH = rows * cardHeight + (rows - 1) * gap

  return (
    <div
      ref={rootRef}
      className={className}
      style={{
        position: "relative",
        width: '100%',
        height: '100%',
        minHeight: 360,
        background,
        display: "flex",
        overflow: "auto",
        boxSizing: 'border-box',
        padding: 16,
        fontFamily: font,
        ...style,
      }}
    >
      <div style={{ position: 'relative', width: gridW, height: gridH, margin: "auto", flex: 'none' }}>
      <div
        role='list'
        onPointerEnter={(e) => {
          const L = live.current
          L.inside = true
          if (!L.user && !controlled && L.current !== null) {
            L.user = true
            apply(null, e.clientX, e.clientY)
          }
          L.user = true
          fade()
        }}
        onPointerLeave={(e) => {
          live.current.inside = false
          const now = performance.now()
          anims.current.forEach((a) => {
            if (!a.active && now - a.t0 < 60) a.quick = true
          })
          if (live.current.current !== null) userSet(null, e.clientX, e.clientY)
          else fade()
        }}
        style={{
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, ${cw}px)`,
          gridTemplateRows: `repeat(${rows}, ${cardHeight}px)`,
          gap,
          position: "absolute",
          left: 0,
          top: 0,
          width: gridW,
        }}
      >
        {items.map((it, i) => {
          const Tag = (it.href ? 'a' : 'div') as 'a'
          const icon = typeof it.icon === 'string' || it.icon === undefined ? <Icon name={((it.icon as string) || "rocket") as InkGridIconName} /> : it.icon
          return (
            <Tag
              key={i}
              role='listitem'
              href={it.href}
              tabIndex={it.href ? undefined : 0}
              aria-label={`${it.title}. ${it.description}`}
              ref={(el: HTMLElement | null) => {
                cardRefs.current[i] = el
              }}
              onPointerEnter={(e: React.PointerEvent) => userSet(i, e.clientX, e.clientY)}
              onPointerLeave={(e: React.PointerEvent) => {
                if (live.current.current === i || controlled) userSet(null, e.clientX, e.clientY)
              }}
              onFocus={(e: React.FocusEvent) => {
                if (e.target === e.currentTarget && live.current.current !== i) userSet(i)
              }}
              onBlur={(e: React.FocusEvent) => {
                const to = e.relatedTarget as Node | null
                if (!to || !cardRefs.current.some((c) => c && c.contains(to))) userSet(null)
              }}
              onClick={() => onSelect?.(i, it)}
              onKeyDown={(e: React.KeyboardEvent) => {
                if (!it.href && (e.key === "Enter" || e.key === " ")) {
                  e.preventDefault()
                  onSelect?.(i, it)
                }
              }}
              className="lsink-card"
              style={{
                position: 'relative',
                display: 'block',
                borderRadius: radius,
                background: surface,
                boxShadow: `inset 0 0 0 1px ${border}`,
                overflow: 'hidden',
                textDecoration: "none",
                outline: 'none',
                cursor: 'pointer',
                isolation: "isolate",
                WebkitTapHighlightColor: 'transparent',
              }}
            >
              <canvas
                ref={(el) => {
                  inkRefs.current[i] = el
                }}
                aria-hidden='true'
                style={{ position: 'absolute', inset: 0, width: "100%", height: '100%', display: "block", visibility: 'hidden', borderRadius: radius }}
              />
              <div
                style={{
                  position: 'relative',
                  height: "100%",
                  boxSizing: "border-box",
                  padding: '21px 18px 22px 21px',
                  display: 'flex',
                  flexDirection: "column",
                  justifyContent: 'space-between',
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <span
                    ref={(el) => {
                      iconRefs.current[i] = el
                    }}
                    style={{
                      width: chipColor === "transparent" ? "auto" : 36,
                      height: chipColor === "transparent" ? "auto" : 36,
                      borderRadius: chipColor === "transparent" ? 0 : 10,
                      background: chipColor,
                      color: chipColor === "transparent" ? (iconColor ?? it.color) : it.color,
                      display: 'grid',
                      placeItems: "center",
                      flex: "none",
                      boxShadow: chipColor === "transparent" ? "none" : "0 1px 2px rgba(10, 10, 20, 0.06), 0 2px 8px rgba(10, 10, 20, 0.05)",
                    }}
                  >
                    {icon}
                  </span>
                  {it.action ? (
                    <span
                      ref={(el) => {
                        actionRefs.current[i] = el
                      }}
                      style={{ color: chipColor === "transparent" ? titleColor : undefined }}
                      onClick={(e) => e.stopPropagation()}
                      onPointerDown={(e) => e.stopPropagation()}
                    >
                      {it.action}
                    </span>
                  ) : null}
                </div>
                <span style={{ display: 'block', marginLeft: 1 }}>
                  <span
                    ref={(el) => {
                      titleRefs.current[i] = el
                    }}
                    style={{ display: 'block', fontSize: 16.5, lineHeight: '22px', fontWeight: 600, color: titleColor, margin: '0 0 7px' }}
                  >
                    {it.title}
                  </span>
                  <span
                    ref={(el) => {
                      descRefs.current[i] = el
                    }}
                    style={{
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                      minHeight: 36,
                      fontSize: 11,
                      lineHeight: "18px",
                      fontWeight: 400,
                      color: textColor,
                    }}
                  >
                    {it.description}
                  </span>
                </span>
              </div>
            </Tag>
          )
        })}
      </div>
      </div>
      <style>{`.lsink-card:focus-visible{box-shadow:inset 0 0 0 1px ${border},0 0 0 2px ${background === "transparent" ? "#ffffff" : background},0 0 0 4px ${titleColor} !important}`}</style>
    </div>
  )
}

export default InkGrid
