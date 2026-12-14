/**
 * Hero 3D: two interlocked gold rings, ray-marched in a single WebGL
 * fragment shader. No library (Three.js would add ~150 KB gzip for one object).
 *
 * Performance safeguards:
 *  - bounding-sphere test skips empty pixels;
 *  - fewer ray steps and lower resolution on phones;
 *  - adaptive resolution if frames get slow;
 *  - pauses when the hero is off-screen or the tab is hidden;
 *  - one static frame for prefers-reduced-motion;
 *  - CSS fallback ring (.no-webgl) if WebGL is unavailable.
 */

const VERTEX = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }`;

const fragment = (steps) => `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uMouse;
uniform float uDist;
#define STEPS ${steps}

mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// Wedding-band profile: torus with a rounded-rectangle cross-section.
float sdBand(vec3 p, float R, vec2 size) {
  vec2 q = vec2(length(p.xy) - R, p.z);
  vec2 d = abs(q) - size;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - 0.035;
}
float sdTorus(vec3 p, vec2 t) {
  vec2 q = vec2(length(p.xz) - t.x, p.y);
  return length(q) - t.y;
}

vec3 toGroup(vec3 p) {
  p.y -= sin(uTime * 0.8) * 0.06;
  p.xz *= rot(uTime * 0.28 + uMouse.x * 0.7);
  p.yz *= rot(0.42 + uMouse.y * 0.35);
  p.xy *= rot(-0.35);
  p.x += 0.42;
  return p;
}

float map(vec3 p) {
  p = toGroup(p);
  float band = sdBand(p, 1.0, vec2(0.075, 0.2));
  vec3 q = p - vec3(0.95, 0.0, 0.0);
  float thin = sdTorus(q, vec2(0.78, 0.075));
  return min(band, thin);
}

vec3 normalAt(vec3 p) {
  vec2 e = vec2(0.0015, 0.0);
  return normalize(vec3(
    map(p + e.xyy) - map(p - e.xyy),
    map(p + e.yxy) - map(p - e.yxy),
    map(p + e.yyx) - map(p - e.yyx)));
}

// Procedural jewellery-studio lighting: dark room, warm softboxes, light strip.
vec3 env(vec3 d) {
  vec3 col = mix(vec3(0.03, 0.022, 0.015), vec3(0.45, 0.32, 0.17), smoothstep(-0.6, 0.9, d.y));
  col += vec3(1.0, 0.93, 0.78) * smoothstep(0.8, 0.97, dot(d, normalize(vec3(-0.6, 0.75, 0.45)))) * 4.5;
  col += vec3(1.0, 0.84, 0.58) * smoothstep(0.84, 0.98, dot(d, normalize(vec3(0.85, 0.15, 0.55)))) * 3.0;
  col += vec3(0.95, 0.82, 0.62) * smoothstep(0.1, 0.0, abs(d.y - 0.3)) * smoothstep(-0.4, 0.6, d.z) * 1.6;
  col += vec3(0.35, 0.24, 0.12) * smoothstep(0.6, 1.0, -d.y) * 0.4;
  return col;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  vec3 ro = vec3(0.0, 0.0, uDist);
  vec3 rd = normalize(vec3(uv, -1.6));

  // Bounding sphere (radius 2.05 around origin): cheap early exit.
  float b = dot(ro, rd);
  float c = dot(ro, ro) - 2.05 * 2.05;
  float h = b * b - c;
  if (h < 0.0) { gl_FragColor = vec4(0.0); return; }

  float t = max(-b - sqrt(h), 0.0);
  float tMax = -b + sqrt(h);
  float minD = 1e3;
  bool hit = false;
  for (int i = 0; i < STEPS; i++) {
    float d = map(ro + rd * t);
    minD = min(minD, d);
    if (d < 0.0012) { hit = true; break; }
    t += d * 0.9;
    if (t > tMax) break;
  }

  if (!hit) {
    float glow = exp(-minD * 7.0) * 0.22;
    gl_FragColor = vec4(vec3(0.84, 0.62, 0.28) * glow, glow);
    return;
  }

  vec3 p = ro + rd * t;
  vec3 n = normalAt(p);
  vec3 F0 = vec3(1.0, 0.76, 0.33);                       // gold reflectance
  float ndv = max(dot(n, -rd), 0.0);
  vec3 fres = F0 + (1.0 - F0) * pow(1.0 - ndv, 5.0);
  vec3 r = reflect(rd, n);
  vec3 col = env(r) * fres;

  vec3 l = normalize(vec3(-0.5, 0.8, 0.6));
  col += F0 * 0.05 * max(dot(n, l), 0.0);
  float spec = pow(max(dot(r, l), 0.0), 90.0);
  col += vec3(1.0, 0.95, 0.85) * spec * 1.6;

  float ao = clamp(map(p + n * 0.12) / 0.12, 0.35, 1.0);  // soft contact shadow
  col *= ao;

  col *= 1.4;                                             // exposure
  col = col / (1.0 + col);                                // tone map
  col = pow(col, vec3(0.4545));
  gl_FragColor = vec4(col, 1.0);
}`;

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn("SAIDGOLD hero shader:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function initHero3D({ reducedMotion }) {
  const canvas = document.getElementById("heroCanvas");
  const hero = canvas?.closest(".hero");
  if (!canvas || !hero) return;

  const fallback = () => hero.classList.add("no-webgl");
  const gl = canvas.getContext("webgl", { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: "low-power" });
  if (!gl) { fallback(); return; }

  // Devices without a real GPU render WebGL on the CPU (SwiftShader, llvmpipe):
  // there the ray-marcher would freeze the page, so show the CSS ring instead.
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  const renderer = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : "";
  if (/swiftshader|llvmpipe|software|basic render/i.test(renderer) && !location.search.includes("force3d")) {
    fallback();
    return;
  }

  const isMobile = window.matchMedia("(max-width: 980px), (pointer: coarse)").matches;
  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fs = compile(gl, gl.FRAGMENT_SHADER, fragment(isMobile ? 48 : 80));
  if (!vs || !fs) { fallback(); return; }

  const program = gl.createProgram();
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { fallback(); return; }
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, "aPos");
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const u = {
    res: gl.getUniformLocation(program, "uRes"),
    time: gl.getUniformLocation(program, "uTime"),
    mouse: gl.getUniformLocation(program, "uMouse"),
    dist: gl.getUniformLocation(program, "uDist"),
  };

  // Resolution: capped pixel budget, lowered further if frames are slow.
  let quality = isMobile ? 0.6 : Math.min(window.devicePixelRatio || 1, 1.5);
  const MAX_PIXELS = isMobile ? 350_000 : 1_100_000;

  function resize() {
    const { width, height } = canvas.getBoundingClientRect();
    if (!width || !height) return;
    let scale = quality;
    if (width * height * scale * scale > MAX_PIXELS) scale = Math.sqrt(MAX_PIXELS / (width * height));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(u.res, canvas.width, canvas.height);
    const aspect = width / height;
    gl.uniform1f(u.dist, aspect < 1 ? Math.min(5.4 / aspect, 10) : 5.4);
  }

  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  if (!isMobile && !reducedMotion) {
    hero.addEventListener("pointermove", (event) => {
      mouse.tx = (event.clientX / window.innerWidth - 0.5) * 2;
      mouse.ty = (event.clientY / window.innerHeight - 0.5) * 2;
    }, { passive: true });
  }

  let running = false;
  let frame = 0;
  let last = 0;
  let elapsed = 6; // start at a pleasing angle
  let slowFrames = 0;

  function draw(now) {
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now;
    elapsed += dt;
    mouse.x += (mouse.tx - mouse.x) * 0.05;
    mouse.y += (mouse.ty - mouse.y) * 0.05;
    gl.uniform1f(u.time, elapsed);
    gl.uniform2f(u.mouse, mouse.x, mouse.y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);

    // Adaptive quality: after 20 slow frames (>28 ms) drop resolution.
    if (dt > 0.028) slowFrames += 1;
    if (slowFrames > 20 && quality > 0.45) { quality *= 0.75; slowFrames = 0; resize(); }

    if (running) frame = requestAnimationFrame(draw);
  }

  function start() {
    if (running || reducedMotion) return;
    running = true; last = 0;
    frame = requestAnimationFrame(draw);
  }
  function stop() { running = false; cancelAnimationFrame(frame); }

  resize();
  window.addEventListener("resize", () => { resize(); if (!running) draw(performance.now()); }, { passive: true });
  draw(performance.now());
  canvas.classList.add("is-ready");

  if (reducedMotion) return;
  const observer = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()));
  observer.observe(hero);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
  canvas.addEventListener("webglcontextlost", (event) => { event.preventDefault(); stop(); fallback(); });
}
