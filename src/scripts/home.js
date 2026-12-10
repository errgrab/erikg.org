const $ = s => document.querySelector(s);
const container = $("#home")
if (!container) throw new Error("Home container not found");

const RAMP_DARK = " .:-=+*#%@";
const RAMP_LIGHT = [...RAMP_DARK].reverse().join("");
const scheme = window.matchMedia("(prefers-color-scheme: dark)");
let RAMP = scheme.matches ? RAMP_DARK : RAMP_LIGHT;
scheme.addEventListener("change", (e) => { RAMP = e.matches ? RAMP_DARK : RAMP_LIGHT; });
/*
const RAMP = " .:-=+*#%@";
*/
const AMBIENT = 0.15;

// ---- vec helpers ----
const sub = (a, b) => [a[0]-b[0], a[1]-b[1], a[2]-b[2]];
const add = (a, b) => [a[0]+b[0], a[1]+b[1], a[2]+b[2]];
const mul = (a, s) => [a[0]*s, a[1]*s, a[2]*s];
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const norm = (a) => mul(a, 1 / (Math.hypot(...a) || 1));

// ---- geometry: { v: [[x,y,z]...], t: [[i,j,k]...] } ----
function torusKnot(radius = 2.5, tube = 0.7, tubSeg = 128, radSeg = 16, p = 2, q = 3) {
  const calc = (u) => {
    const qp = (q / p) * u, cs = Math.cos(qp);
    return [radius * (2 + cs) * 0.5 * Math.cos(u),
            radius * (2 + cs) * 0.5 * Math.sin(u),
            radius * Math.sin(qp) * 0.5];
  };
  const v = [], t = [];
  for (let i = 0; i <= tubSeg; i++) {
    const u = (i / tubSeg) * p * Math.PI * 2;
    const P1 = calc(u), P2 = calc(u + 0.01);
    const T = sub(P2, P1);
    let N = add(P2, P1);
    const B = norm(cross(T, N));
    N = norm(cross(B, T));
    for (let j = 0; j <= radSeg; j++) {
      const a = (j / radSeg) * Math.PI * 2;
      v.push(add(P1, add(mul(N, -tube * Math.cos(a)), mul(B, tube * Math.sin(a)))));
    }
  }
  for (let j = 1; j <= tubSeg; j++) for (let i = 1; i <= radSeg; i++) {
    const a = (radSeg + 1) * (j - 1) + (i - 1), b = (radSeg + 1) * j + (i - 1);
    const c = (radSeg + 1) * j + i,             d = (radSeg + 1) * (j - 1) + i;
    t.push([a, b, d], [b, c, d]);
  }
  return { v, t };
}
function box(s) {
  const h = s / 2, v = [];
  for (let i = 0; i < 8; i++) v.push([i & 1 ? h : -h, i & 2 ? h : -h, i & 4 ? h : -h]);
  const t = [[0,1,3],[0,3,2],[4,5,7],[4,7,6],[0,1,5],[0,5,4],
             [2,3,7],[2,7,6],[0,2,6],[0,6,4],[1,3,7],[1,7,5]];
  return { v, t };
}
function icosa(r) {
  const g = (1 + Math.sqrt(5)) / 2;
  const v = [[-1,g,0],[1,g,0],[-1,-g,0],[1,-g,0],[0,-1,g],[0,1,g],
             [0,-1,-g],[0,1,-g],[g,0,-1],[g,0,1],[-g,0,-1],[-g,0,1]].map(p => mul(norm(p), r));
  const t = [[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],
             [10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],
             [4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
  return { v, t };
}
function tetra(r) {
  const v = [[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]].map(p => mul(norm(p), r));
  return { v, t: [[2,1,0],[0,3,2],[1,3,0],[2,3,1]] };
}

// ---- scene ----
const knot = { ...torusKnot(), pos: [0, 0, 0], rot: [0, 0] };
const makers = [() => box(1.5), () => icosa(1.2), () => tetra(1.5)];
const floaters = Array.from({ length: 8 }, (_, i) => ({
  ...makers[i % 3](),
  pos: [(Math.random() - 0.5) * 15, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 10 - 2],
  rot: [0, 0],
  sx: (Math.random() - 0.5) * 0.04,
  sy: (Math.random() - 0.5) * 0.04,
}));
const objects = [knot, ...floaters];

const L1 = norm([10, 15, 10]), L1i = 1.2;
const L2 = norm([-10, -5, -10]), L2i = 0.4;
const BAYER = [0,8,2,10, 12,4,14,6, 3,11,1,9, 15,7,13,5].map(x => (x + 0.5) / 16);
const FOV = 1 / Math.tan((45 * Math.PI / 180) / 2);

// ---- output element + grid sizing ----
const pre = document.createElement("pre");
pre.setAttribute("aria-hidden", "true");
container.appendChild(pre);

const bg = document.createElement("pre");
bg.className = "bg";
bg.setAttribute("aria-hidden", "true");
container.insertBefore(bg, pre);

function buildBackground() {
  const chars = "·.:'`,";
  const rows = new Array(H);
  for (let y = 0; y < H; y++) {
    let s = "";
    for (let x = 0; x < W; x++) {
      // cheap stable hash, so the texture doesn't reshuffle every frame
      const h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663);
      const r = (h >>> 0) % 100;
      s += r < 14 ? chars[r % chars.length] : " ";
    }
    rows[y] = s;
  }
  bg.style.fontSize = pre.style.fontSize;
  bg.style.lineHeight = pre.style.lineHeight;
  bg.textContent = rows.join("\n");
}

let W = 1, H = 1, aspect = 1, zbuf, lbuf;
function resize() {
  const fontPx = window.innerWidth < 700 ? 14 : 18;
  pre.style.fontSize = fontPx + "px";
  pre.style.lineHeight = fontPx + "px";

  // measure real glyph width for the current font
  pre.innerHTML = "<span>" + "M".repeat(100) + "</span>";
  const cw = pre.firstChild.getBoundingClientRect().width / 100 || fontPx * 0.6;
  pre.textContent = "";

  const pw = container.clientWidth || window.innerWidth;
  const ph = container.clientHeight || window.innerHeight;
  W = Math.max(1, Math.floor(pw / cw));
  H = Math.max(1, Math.floor(ph / fontPx));
  aspect = (W * cw) / (H * fontPx);
  zbuf = new Float32Array(W * H);
  lbuf = new Float32Array(W * H);
}
new ResizeObserver(resize).observe(container);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(resize);
resize();
buildBackground();
// ---- input ----
let mouseX = 0, mouseY = 0;
function updatePointer(cx, cy) {
  mouseX = (cx / window.innerWidth - 0.5) * 2;
  mouseY = (cy / window.innerHeight - 0.5) * 2;
}
window.addEventListener("mousemove", (e) => updatePointer(e.clientX, e.clientY));
window.addEventListener("touchmove", (e) => {
  const t = e.touches[0];
  if (t) updatePointer(t.clientX, t.clientY);
}, { passive: true });

// three's Euler XYZ with rz = 0  =>  v' = Rx(Ry(v))
function rotate(p, rx, ry) {
  const cy = Math.cos(ry), sy = Math.sin(ry);
  const x = p[0] * cy + p[2] * sy, y = p[1], z = -p[0] * sy + p[2] * cy;
  const cx = Math.cos(rx), sx = Math.sin(rx);
  return [x, y * cx - z * sx, y * sx + z * cx];
}

// ---- main loop ----
const cam = [0, 3, 12];
let time = 0;

function frame() {
  requestAnimationFrame(frame);
  time += 0.01;

  knot.rot = [time * 0.5, time * 0.8];
  floaters.forEach((f, i) => {
    f.rot[0] += f.sx;
    f.rot[1] += f.sy;
    f.pos[1] += Math.sin(time * 2 + i) * 0.02;
  });
  cam[0] += (mouseX * 4 - cam[0]) * 0.05;
  cam[1] += (-mouseY * 4 + 3 - cam[1]) * 0.05;

  // camera basis, looking at origin
  const fwd = norm(mul(cam, -1));
  const right = norm(cross(fwd, [0, 1, 0]));
  const up = cross(right, fwd);

  zbuf.fill(0);
  lbuf.fill(0);

  for (const o of objects) {
    const world = o.v.map(p => add(rotate(p, o.rot[0], o.rot[1]), o.pos));
    const proj = world.map(p => {
      const d = sub(p, cam);
      const x = dot(d, right), y = dot(d, up), z = dot(d, fwd);
      return [((x / z) * FOV / aspect * 0.5 + 0.5) * W,
              (0.5 - (y / z) * FOV * 0.5) * H,
              z];
    });

    for (const [ia, ib, ic] of o.t) {
      const A = proj[ia], B = proj[ib], C = proj[ic];
      if (A[2] < 0.1 || B[2] < 0.1 || C[2] < 0.1) continue;

      // flat, two-sided normal
      const wa = world[ia];
      let n = norm(cross(sub(world[ib], wa), sub(world[ic], wa)));
      const toCam = norm(sub(cam, wa));
      if (dot(n, toCam) < 0) n = mul(n, -1);

      let lum = AMBIENT + L1i * Math.max(0, dot(n, L1)) + L2i * Math.max(0, dot(n, L2));
      lum += 0.5 * Math.pow(Math.max(0, dot(n, norm(add(L1, toCam)))), 150);
      lum = Math.min(1, lum);

      const minX = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0])));
      const maxX = Math.min(W - 1, Math.ceil(Math.max(A[0], B[0], C[0])));
      const minY = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1])));
      const maxY = Math.min(H - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
      const area = (B[0]-A[0])*(C[1]-A[1]) - (B[1]-A[1])*(C[0]-A[0]);
      if (Math.abs(area) < 1e-6) continue;
      const invArea = 1 / area;

      for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
        const px = x + 0.5, py = y + 0.5;
        const w0 = ((B[0]-px)*(C[1]-py) - (B[1]-py)*(C[0]-px)) * invArea;
        const w1 = ((C[0]-px)*(A[1]-py) - (C[1]-py)*(A[0]-px)) * invArea;
        const w2 = 1 - w0 - w1;
        if (w0 < 0 || w1 < 0 || w2 < 0) continue;
        const invZ = w0 / A[2] + w1 / B[2] + w2 / C[2]; // perspective-correct 1/z
        const idx = y * W + x;
        if (invZ > zbuf[idx]) { zbuf[idx] = invZ; lbuf[idx] = lum; }
      }
    }
  }

  const rows = new Array(H);
  for (let y = 0; y < H; y++) {
    let s = "";
    for (let x = 0; x < W; x++) {
      const idx = y * W + x;
      if (zbuf[idx] === 0) { s += " "; continue; }
      const d = BAYER[(y & 3) * 4 + (x & 3)] - 0.5;
      const k = Math.floor(lbuf[idx] * (RAMP.length - 1) + d + 0.5);
      s += RAMP[Math.max(0, Math.min(RAMP.length - 1, k))];
    }
    rows[y] = s;
  }
  pre.textContent = rows.join("\n");
}
frame();
