"use client";

import { useEffect, useRef } from "react";

/** Size of one pixel of the field, in CSS px, and the gap that keeps each one a separate square. */
const CELL = 8;
const GAP = 0.25;
/** How visible the pixels are: a pale tint of the text colour, like a watermark. */
const STRENGTH = 0.09;

const VERTEX = `#version 300 es
in vec2 a_pos;
void main() { gl_Position = vec4(a_pos, 0.0, 1.0); }`;

/**
 * A slow, softly warped noise field, cut into square cells and turned on or off by a 4x4 ordered-dither
 * threshold. Every cell that shows has the same pale tint, so the page reads as calm grey texture.
 */
// GLSL only accepts ASCII, comments included: no typographic characters in here.
const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 u_res;
uniform float u_time;
uniform float u_cell;
uniform float u_gap;
uniform vec4 u_ink;
out vec4 outColor;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
// Two octaves only: broad, smooth shapes rather than busy detail.
float fbm(vec2 p) { return 0.65 * noise(p) + 0.35 * noise(p * 2.03 + 17.1); }
// Ordered dither threshold, 4x4 Bayer matrix, in [0, 1).
float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(0.5 * a) * 0.25 + bayer2(a); }

void main() {
  vec2 frag = vec2(gl_FragCoord.x, u_res.y - gl_FragCoord.y);
  vec2 cell = floor(frag / u_cell);
  vec2 local = fract(frag / u_cell);
  if (local.x < u_gap || local.y < u_gap) discard;

  float t = u_time * 0.025;
  vec2 p = cell * 0.03;
  vec2 warp = vec2(fbm(p + vec2(t, -t * 0.6)), fbm(p + vec2(5.2 - t * 0.7, 1.3 + t)));
  float v = smoothstep(0.35, 0.75, fbm(p + 1.6 * warp));

  if (v <= bayer4(cell) + 0.02) discard;
  outColor = vec4(u_ink.rgb * u_ink.a, u_ink.a);
}`;

/** A CSS colour (any syntax, var() included) as 0..1 RGB, read back through a 1x1 canvas. */
function readColor(el: HTMLElement, css: string): [number, number, number] {
  el.style.color = css;
  const c = document.createElement("canvas").getContext("2d")!;
  c.fillStyle = getComputedStyle(el).color;
  c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

function compile(gl: WebGL2RenderingContext, type: number, src: string) {
  const s = gl.createShader(type)!;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) ?? "shader");
  return s;
}

/**
 * A quiet background of pixels that slowly drifts and dithers, drawn on the Pixicons grid look
 * (square cells with a gap), in a pale tint of the text colour so it follows the theme. One WebGL2 canvas, no dependency.
 * It pauses when off screen or when the tab is hidden, draws one still frame under reduced motion, and simply
 * shows nothing where WebGL2 is missing.
 */
export function DitherField({ className = "" }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: false });
    if (!gl) return;

    let program: WebGLProgram;
    try {
      program = gl.createProgram()!;
      gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX));
      gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "link");
    } catch (e) {
      console.warn("[DitherField]", e);
      return;
    }
    gl.useProgram(program);
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]), gl.STATIC_DRAW);
    const pos = gl.getAttribLocation(program, "a_pos");
    gl.enableVertexAttribArray(pos);
    gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const U = {
      res: gl.getUniformLocation(program, "u_res"),
      time: gl.getUniformLocation(program, "u_time"),
      cell: gl.getUniformLocation(program, "u_cell"),
      gap: gl.getUniformLocation(program, "u_gap"),
      ink: gl.getUniformLocation(program, "u_ink"),
    };

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    const draw = (now: number) => {
      gl.uniform1f(U.time, still ? 20 : 20 + (now - start) / 1000);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    };

    // The text colour, read again when the viewer picks a colour or the system switches light/dark.
    const probe = document.createElement("span");
    probe.style.display = "none";
    canvas.parentElement!.appendChild(probe);
    const colors = () => {
      gl.uniform4f(U.ink, ...readColor(probe, "var(--foreground)"), STRENGTH);
      if (still) draw(0);
    };
    const themeObserver = new MutationObserver(colors);
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-color", "class"] });
    const dark = window.matchMedia("(prefers-color-scheme: dark)");
    dark.addEventListener("change", colors);

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const { width, height } = canvas.getBoundingClientRect();
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(U.res, canvas.width, canvas.height);
      gl.uniform1f(U.cell, CELL * dpr);
      gl.uniform1f(U.gap, GAP);
      if (still) draw(0);
    };
    resize();
    colors();
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(canvas);

    // Animate only while the field shows and the tab is visible.
    let raf = 0;
    let onScreen = true;
    const loop = (now: number) => {
      draw(now);
      raf = requestAnimationFrame(loop);
    };
    const sync = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      if (!still && onScreen && !document.hidden) raf = requestAnimationFrame(loop);
    };
    const view = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      sync();
    });
    view.observe(canvas);
    document.addEventListener("visibilitychange", sync);
    if (still) draw(0);
    else sync();

    return () => {
      cancelAnimationFrame(raf);
      view.disconnect();
      sizeObserver.disconnect();
      themeObserver.disconnect();
      dark.removeEventListener("change", colors);
      document.removeEventListener("visibilitychange", sync);
      probe.remove();
      // Not loseContext(): React runs effects twice in dev, and the second run would get the same, dead context.
      gl.deleteBuffer(buf);
      gl.deleteProgram(program);
    };
  }, []);

  return (
    <div aria-hidden className={`pointer-events-none ${className}`}>
      <canvas ref={ref} className="block h-full w-full" />
    </div>
  );
}
