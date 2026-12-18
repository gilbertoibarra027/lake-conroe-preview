// The Dauphine (Plan 7030, Elevation A, Lot 16) — interactive 3D study, DRAFT.
// Sources: City Design & Plans Plan 7030 construction drawings dated 12/18/2026 (form plan, main floor, roof plan, elevations)
// + Lot 16 preliminary exterior renderings (Modern Transitional) dated 12/15/2026. Viewer engine adapted from chartres-3d.js.
// Units: 1 = 1 foot. Plan coords: x = feet from LEFT side (as seen from street), y = feet back from the FRONT-most wall.
// World: X = x - CX, Z = CZ - y  (front faces +Z), Y up.
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/OrbitControls.js';
import {mergeGeometries} from 'three/addons/BufferGeometryUtils.js';

const Q = new URLSearchParams(location.search);
if (Q.get('ui') === '0') document.body.classList.add('noui');
const CX = 34.5, CZ = 36.0;
const W = (x) => x - CX, Zp = (y) => CZ - y;
const V = '14';
const mobile = matchMedia('(max-width: 640px)').matches || /Mobi|Android/i.test(navigator.userAgent);

// ---------- renderer / scene ----------
const mount = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({antialias: true, powerPreference: 'high-performance', preserveDrawingBuffer: Q.has('shot')});
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 2 : 1.75));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.0;
renderer.localClippingEnabled = true;
mount.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(mobile ? 50 : 38, innerWidth / innerHeight, 0.5, 1500);
const controls = new OrbitControls(camera, renderer.domElement);
Object.assign(controls, {enableDamping: true, dampingFactor: 0.07, minDistance: 18, maxDistance: 260, maxPolarAngle: Math.PI * 0.485, screenSpacePanning: true});
// (shadowSide set after materials)
if (Q.get('fov')) { camera.fov = +Q.get('fov'); camera.updateProjectionMatrix(); }
const ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy());

// ---------- seeded random ----------
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// ---------- procedural textures ----------
function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = ANISO;
  return t;
}
function speckle(g, w, h, n, colors, rmin, rmax, alpha) {
  for (let i = 0; i < n; i++) {
    g.globalAlpha = alpha * (0.4 + rnd() * 0.6); g.fillStyle = colors[(rnd() * colors.length) | 0];
    const r = rmin + rnd() * (rmax - rmin), x = rnd() * w, y = rnd() * h;
    g.fillRect(x, y, r, r); // wrap
    if (x + r > w) g.fillRect(x - w, y, r, r); if (y + r > h) g.fillRect(x, y - h, r, r);
  }
  g.globalAlpha = 1;
}
function blotches(g, w, h, n, color, rmax, alpha) {
  for (let i = 0; i < n; i++) {
    const x = rnd() * w, y = rnd() * h, r = rmax * (0.3 + rnd() * 0.7);
    for (const [ox, oy] of [[0,0],[w,0],[-w,0],[0,h],[0,-h]]) {
      const gr = g.createRadialGradient(x+ox, y+oy, 0, x+ox, y+oy, r);
      gr.addColorStop(0, color.replace('A', alpha)); gr.addColorStop(1, color.replace('A', 0));
      g.fillStyle = gr; g.fillRect(x+ox - r, y+oy - r, 2*r, 2*r);
    }
  }
}
// Stucco: warm cream, light sand-finish texture (render reads #e3d6bf in daylight).
const stuccoMap = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#ece7dd'; g.fillRect(0, 0, w, h);
  blotches(g, w, h, 40, 'rgba(200,194,182,A)', 90, 0.10);
  blotches(g, w, h, 30, 'rgba(255,253,248,A)', 80, 0.12);
  speckle(g, w, h, 26000, ['#f8f5ee', '#d6d0c4', '#e0dbd0', '#c9c2b5'], 1, 2.2, 0.40);
});
const stuccoBump = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 14000, ['#ffffff', '#000000', '#a0a0a0', '#505050'], 1, 2, 0.5);
}, false);
// Architectural shingles: dark charcoal, staggered tabs, shadow lines.
function shingleDraw(g, w, h, bump) {
  const rows = 8, rh = h / rows;
  g.fillStyle = bump ? '#707070' : '#3b3d40'; g.fillRect(0, 0, w, h);
  for (let r = 0; r < rows; r++) {
    let x = -rnd() * 60;
    while (x < w) {
      const tw = 30 + rnd() * 50, shade = bump ? 110 + rnd() * 60 : 46 + rnd() * 26;
      const c = bump ? `rgb(${shade},${shade},${shade})` : `rgb(${shade},${shade + 1},${shade + 4})`;
      g.fillStyle = c; g.fillRect(x + 1, r * rh, tw - 2, rh - 3);
      if (!bump && rnd() < 0.5) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x + 1, r * rh + rh * 0.45, tw - 2, rh * 0.5); }
      x += tw;
    }
    g.fillStyle = bump ? '#202020' : 'rgba(10,10,12,0.75)'; g.fillRect(0, r * rh + rh - 3, w, 3);
  }
  if (!bump) speckle(g, w, h, 30000, ['#5a5d61', '#25272a', '#6b6a66', '#444'], 1, 1.6, 0.6);
}
const shingleMap = canvasTex(512, 512, (g, w, h) => shingleDraw(g, w, h, false));
seed = 7; const shingleBump = canvasTex(512, 512, (g, w, h) => shingleDraw(g, w, h, true), false);
const concreteMap = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#c9c5bd'; g.fillRect(0, 0, w, h);
  blotches(g, w, h, 30, 'rgba(150,145,135,A)', 110, 0.14);
  blotches(g, w, h, 20, 'rgba(235,232,225,A)', 90, 0.18);
  speckle(g, w, h, 20000, ['#b5b0a6', '#dcd8d0', '#a39e94'], 1, 2, 0.35);
  g.fillStyle = 'rgba(80,76,70,0.55)'; g.fillRect(0, 0, w, 3); g.fillRect(0, 0, 3, h); // control joints at tile edges
});
const asphaltMap = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#3c3d3f'; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 12000, ['#555659', '#2a2b2d', '#6a6a6a'], 1, 2, 0.5);
});
// Lawn: St. Augustine green with alternating mowing stripes (as in the render). Tile = 24 ft.
const lawnMap = canvasTex(1024, 1024, (g, w, h) => {
  g.fillStyle = '#54902f'; g.fillRect(0, 0, w, h);
  g.fillStyle = 'rgba(170,210,100,0.11)'; g.fillRect(0, 0, w / 2, h);
  blotches(g, w, h, 40, 'rgba(40,80,20,A)', 120, 0.18);
  blotches(g, w, h, 26, 'rgba(190,215,110,A)', 150, 0.10);
  for (let i = 0; i < 60000; i++) {
    const x = rnd() * w, y = rnd() * h, l = 3 + rnd() * 5;
    const s = rnd(); g.strokeStyle = s < 0.33 ? 'rgba(115,170,60,0.55)' : s < 0.66 ? 'rgba(45,95,25,0.55)' : 'rgba(85,140,45,0.5)';
    g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 2, y - l); g.stroke();
  }
});
const mulchMap = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#3a2a1e'; g.fillRect(0, 0, w, h);
  speckle(g, w, h, 6000, ['#5a3f2b', '#2a1d14', '#6b4a32'], 1, 4, 0.7);
});
function woodDraw(base, dark, light) {
  return (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      g.strokeStyle = rnd() < 0.5 ? dark : light; g.globalAlpha = 0.25 + rnd() * 0.3; g.lineWidth = 0.6 + rnd() * 1.6;
      const x = rnd() * w; g.beginPath(); g.moveTo(x, 0);
      for (let y = 0; y <= h; y += 16) g.lineTo(x + Math.sin(y * 0.02 + i) * 2.5, y); g.stroke();
    }
    g.globalAlpha = 1;
  };
}
const woodMap = canvasTex(256, 256, woodDraw('#4a3222', '#2a1a10', '#6a4a32'));
// Garage door (sheet 3 renders): walnut wood-look carriage door, top row of lites, four sections of raised panels, V-grooved grain.
function garageTex(wFt, hFt, groups) {
  const ppf = 32, w = wFt * ppf, h = hFt * ppf;
  const mk = (emis) => canvasTex(w, h, (g) => {
    g.fillStyle = emis ? '#000' : '#5c3a21'; g.fillRect(0, 0, w, h);
    if (!emis) {
      for (let i = 0; i < w / 1.6; i++) { // wood grain
        g.strokeStyle = rnd() < 0.5 ? '#2c190d' : '#8a5a36'; g.globalAlpha = 0.14 + rnd() * 0.22; g.lineWidth = 0.6 + rnd() * 1.3;
        const x = rnd() * w, a = rnd() * 6; g.beginPath(); g.moveTo(x, 0); for (let y = 0; y <= h; y += 12) g.lineTo(x + Math.sin(y * 0.03 + a) * 1.6, y); g.stroke();
      }
      g.globalAlpha = 1;
      const rows = 4, rh = h / rows, cols = groups * 2;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) { // raised panel per section/column (top row is the lite row)
          if (r === 0) continue;
          const x0 = c * w / cols + 9, pw = w / cols - 18, y0 = r * rh + 9, ph = rh - 18;
          g.fillStyle = 'rgba(0,0,0,0.38)'; g.fillRect(x0 - 2, y0 - 2, pw + 4, ph + 4);
          const tone = 0.9 + rnd() * 0.2; g.fillStyle = `rgba(${(120 * tone) | 0},${(78 * tone) | 0},${(44 * tone) | 0},0.35)`; g.fillRect(x0 + 3, y0 + 3, pw - 6, ph - 6);
          g.fillStyle = 'rgba(255,225,180,0.10)'; g.fillRect(x0 + 3, y0 + 3, pw - 6, 2); g.fillRect(x0 + 3, y0 + 3, 2, ph - 6);
        }
        g.fillStyle = 'rgba(15,8,3,0.7)'; g.fillRect(0, r * rh - 1, w, 4); g.fillStyle = 'rgba(255,220,170,0.12)'; g.fillRect(0, r * rh + 3, w, 1.5);
      }
      for (let c = 1; c < cols; c++) { g.fillStyle = 'rgba(15,8,3,0.55)'; g.fillRect(c * w / cols - 1, 0, 3, h); }
      g.strokeStyle = 'rgba(20,10,4,0.75)'; g.lineWidth = 7; g.strokeRect(3, 3, w - 6, h - 6);
    }
    const top = h * 0.065, wh = h * 0.15, gw = w / groups;
    for (let k = 0; k < groups; k++) {
      const gx = k * gw + gw * 0.06, ww = gw * 0.88;
      if (!emis) { g.fillStyle = '#2a1a0e'; g.fillRect(gx - 4, top - 4, ww + 8, wh + 8); }
      for (let q = 0; q < 4; q++) {
        const px = gx + q * ww / 4 + 3, pw = ww / 4 - 6;
        if (emis) { const gr = g.createLinearGradient(0, top, 0, top + wh); gr.addColorStop(0, '#ffd9a0'); gr.addColorStop(1, '#b07a40'); g.fillStyle = gr; }
        else { const gr = g.createLinearGradient(0, top, 0, top + wh); gr.addColorStop(0, '#6c7a86'); gr.addColorStop(1, '#3d4852'); g.fillStyle = gr; }
        g.fillRect(px, top + 3, pw, wh - 6);
      }
    }
  });
  return {map: mk(false), emis: mk(true)};
}
const gdoor2 = garageTex(18, 8, 4), gdoor3 = garageTex(8, 7, 2);
const doorTex = (() => {
  const w = 112, h = 256;
  const map = canvasTex(w, h, (g) => {
    woodDraw('#3f2416', '#22120a', '#5b3824')(g, w, h);
    g.fillStyle = 'rgba(0,0,0,0.35)'; for (let x = w / 4; x < w; x += w / 4) g.fillRect(x - 1, 70, 2, h);
    g.fillStyle = '#1e140e'; g.fillRect(12, 12, w - 24, 52);
    g.fillStyle = '#56616b'; g.fillRect(16, 16, (w - 36) / 2, 44); g.fillRect(20 + (w - 36) / 2, 16, (w - 36) / 2, 44);
  });
  const emis = canvasTex(w, h, (g) => { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffcf8a'; g.fillRect(16, 16, (w - 36) / 2, 44); g.fillRect(20 + (w - 36) / 2, 16, (w - 36) / 2, 44); });
  map.wrapS = map.wrapT = emis.wrapS = emis.wrapT = THREE.ClampToEdgeWrapping;
  return {map, emis};
})();
gdoor2.map.wrapS = gdoor2.map.wrapT = gdoor3.map.wrapS = gdoor3.map.wrapT = THREE.ClampToEdgeWrapping;
// Lot 16 Modern Transitional garage doors: flush charcoal horizontal-panel doors with a vertical stack of 4 frosted glass lites on the right.
function modernGarageTex(wFt, hFt) {
  const ppf = 32, w = Math.round(wFt * ppf), h = Math.round(hFt * ppf);
  const mk = (emis) => canvasTex(w, h, (g) => {
    g.fillStyle = emis ? '#000' : '#2b2b2b'; g.fillRect(0, 0, w, h);
    const rows = 4, rh = h / rows;
    if (!emis) {
      for (let r = 0; r < rows; r++) {
        const tone = 44 + rnd() * 4; g.fillStyle = `rgb(${tone + 4},${tone + 2},${tone - 1})`; g.fillRect(0, r * rh, w, rh);
        const gr = g.createLinearGradient(0, r * rh, 0, (r + 1) * rh); gr.addColorStop(0, 'rgba(255,255,255,0.06)'); gr.addColorStop(1, 'rgba(0,0,0,0.10)');
        g.fillStyle = gr; g.fillRect(0, r * rh, w, rh);
        g.fillStyle = 'rgba(12,12,12,0.75)'; g.fillRect(0, (r + 1) * rh - 2.5, w, 3.5);
        g.fillStyle = 'rgba(255,255,255,0.07)'; g.fillRect(0, (r + 1) * rh + 1, w, 1.5);
      }
      g.strokeStyle = 'rgba(20,20,20,0.8)'; g.lineWidth = 5; g.strokeRect(2, 2, w - 4, h - 4);
    }
    const lw = 1.2 * ppf, lx = w - lw - 0.55 * ppf;
    for (let r = 0; r < rows; r++) {
      const ly = r * rh + rh * 0.1, lh = rh * 0.8;
      if (!emis) { g.fillStyle = '#1c1c1c'; g.fillRect(lx - 4, ly - 4, lw + 8, lh + 8); }
      const gr = g.createLinearGradient(0, ly, 0, ly + lh);
      if (emis) { gr.addColorStop(0, '#ffe2b0'); gr.addColorStop(1, '#c08a4a'); } else { gr.addColorStop(0, '#c9cdd0'); gr.addColorStop(1, '#8e959b'); }
      g.fillStyle = gr; g.fillRect(lx, ly, lw, lh);
    }
  });
  const t = {map: mk(false), emis: mk(true)};
  t.map.wrapS = t.map.wrapT = t.emis.wrapS = t.emis.wrapT = THREE.ClampToEdgeWrapping;
  return t;
}
const mgd2 = modernGarageTex(16.25, 8), mgd1 = modernGarageTex(8.25, 7);
// Double front entry doors (5/0 x 8/0) with divided glass panes.
const entryTex = (() => {
  const w = 240, h = 384;
  const mk = (emis) => canvasTex(w, h, (g) => {
    g.fillStyle = emis ? '#000' : '#23211f'; g.fillRect(0, 0, w, h);
    for (let d = 0; d < 2; d++) for (let r = 0; r < 4; r++) {
      const pw = w / 2, ph = h / 4, x = d * pw + pw * 0.14, y = r * ph + ph * 0.1, ww = pw * 0.72, hh = ph * 0.8;
      const gr = g.createLinearGradient(0, y, 0, y + hh);
      if (emis) { gr.addColorStop(0, '#ffe7bc'); gr.addColorStop(1, '#d39a55'); } else { gr.addColorStop(0, '#7d8a92'); gr.addColorStop(1, '#3c464d'); }
      g.fillStyle = gr; g.fillRect(x, y, ww, hh);
    }
    if (!emis) { g.fillStyle = '#0f0f0f'; g.fillRect(w / 2 - 3, 0, 6, h); g.fillStyle = '#b9b1a3'; g.fillRect(w / 2 - 9, h * 0.5, 3, 26); g.fillRect(w / 2 + 6, h * 0.5, 3, 26); }
  });
  const t = {map: mk(false), emis: mk(true)}; t.map.wrapS = t.map.wrapT = t.emis.wrapS = t.emis.wrapT = THREE.ClampToEdgeWrapping; return t;
})();
// Stacked-stone veneer (light, Lot 16 hero) and dark stacked stone (alternate exterior).
function stoneDraw(pal, mortar) {
  return (g, w, h) => {
    g.fillStyle = mortar; g.fillRect(0, 0, w, h);
    const rows = 14, rh = h / rows;
    for (let r = 0; r < rows; r++) {
      let x = -rnd() * 40;
      while (x < w) {
        const sw = 22 + rnd() * 46, c = pal[(rnd() * pal.length) | 0];
        for (const ox of [0, -w, w]) { g.fillStyle = c; g.fillRect(x + ox + 1.5, r * rh + 1.5, sw - 3, rh - 3);
          g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(x + ox + 1.5, r * rh + 1.5, sw - 3, 2);
          g.fillStyle = 'rgba(0,0,0,0.14)'; g.fillRect(x + ox + 1.5, (r + 1) * rh - 3.5, sw - 3, 2); }
        x += sw;
      }
    }
    speckle(g, w, h, 9000, ['#ffffff', '#000000', pal[0]], 1, 2, 0.12);
  };
}
const stoneLightMap = canvasTex(512, 512, stoneDraw(['#cfc3ae', '#d9cebb', '#c2b59e', '#e0d6c4', '#b8ab95', '#d2c6b1'], '#9d9384'));
const stoneDarkMap = canvasTex(512, 512, stoneDraw(['#6e675e', '#5c564e', '#7d756a', '#4f4a44', '#877d70', '#655e55'], '#3b3733'));

// Warm interior glow for windows at dusk (brighter toward top/center).
const glowTex = canvasTex(128, 128, (g, w, h) => {
  const gr = g.createRadialGradient(w * 0.5, h * 0.35, 4, w * 0.5, h * 0.5, w * 0.75);
  gr.addColorStop(0, '#fff0d0'); gr.addColorStop(0.5, '#e9a860'); gr.addColorStop(1, '#6b4020');
  g.fillStyle = gr; g.fillRect(0, 0, w, h);
});
glowTex.wrapS = glowTex.wrapT = THREE.ClampToEdgeWrapping;
// Uplight "scallop" wash for walls under the soffit lights.
const washTex = canvasTex(128, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  const gr = g.createRadialGradient(w / 2, 0, 2, w / 2, h * 0.05, h * 0.95);
  gr.addColorStop(0, 'rgba(255,214,150,1)'); gr.addColorStop(0.35, 'rgba(255,190,120,0.45)'); gr.addColorStop(1, 'rgba(255,170,100,0)');
  g.fillStyle = gr; g.beginPath(); g.moveTo(w / 2 - 6, 0); g.lineTo(w / 2 + 6, 0); g.lineTo(w, h); g.lineTo(0, h); g.fill();
});
washTex.wrapS = washTex.wrapT = THREE.ClampToEdgeWrapping;

// Interior finishes: wide-plank oak and 24" porcelain tile
const plankMap = canvasTex(512, 512, (g, w, h) => {
  g.fillStyle = '#b48d63'; g.fillRect(0, 0, w, h);
  const bw = w / 12;
  for (let i = 0; i < 12; i++) { let y = -rnd() * 200; while (y < h) { const l = 140 + rnd() * 220, c = 150 + rnd() * 40;
    g.fillStyle = `rgb(${c + 30},${c + 2},${c - 38})`; g.fillRect(i * bw + 1, y + 1, bw - 2, l - 2);
    for (let k = 0; k < 6; k++) { g.strokeStyle = 'rgba(90,60,30,0.18)'; g.lineWidth = 1; const xx = i * bw + 3 + rnd() * (bw - 6); g.beginPath(); g.moveTo(xx, y); g.lineTo(xx + (rnd() - 0.5) * 3, y + l); g.stroke(); }
    g.fillStyle = 'rgba(70,45,25,0.5)'; g.fillRect(i * bw, y, bw, 1.5); y += l; } g.fillStyle = 'rgba(70,45,25,0.45)'; g.fillRect(i * bw, 0, 1.5, h); }
});
const tileMap = canvasTex(256, 256, (g, w, h) => {
  g.fillStyle = '#b9b3aa'; g.fillRect(0, 0, w, h);
  for (const [x, y] of [[0, 0], [w / 2, 0], [0, h / 2], [w / 2, h / 2]]) { const c = 220 + rnd() * 12; g.fillStyle = `rgb(${c},${c - 4},${c - 10})`; g.fillRect(x + 2, y + 2, w / 2 - 4, h / 2 - 4); }
  speckle(g, w, h, 1500, ['#cfc9bf', '#ece8e1'], 1, 2, 0.4);
});
function tiled(t, ft) { const c = t.clone(); c.repeat.set(1 / ft, 1 / ft); c.needsUpdate = true; return c; }

// ---------- materials ----------
const M = {
  stucco: new THREE.MeshStandardMaterial({map: tiled(stuccoMap, 7), bumpMap: tiled(stuccoBump, 3), bumpScale: 0.6, roughness: 0.93}),
  trimStucco: new THREE.MeshStandardMaterial({color: '#f6f3ec', map: tiled(stuccoMap, 7), bumpMap: tiled(stuccoBump, 3), bumpScale: 0.4, roughness: 0.9}),
  base: new THREE.MeshStandardMaterial({color: '#d8d4cb', roughness: 0.85, map: tiled(concreteMap, 6)}),
  roof: new THREE.MeshStandardMaterial({map: tiled(shingleMap, 3.4), bumpMap: tiled(shingleBump, 3.4), bumpScale: 1.6, roughness: 0.92}),
  ridge: new THREE.MeshStandardMaterial({color: '#55585c', roughness: 0.9, map: tiled(shingleMap, 3.4)}),
  fascia: new THREE.MeshStandardMaterial({color: '#2c2b2a', roughness: 0.7}),
  soffit: new THREE.MeshStandardMaterial({color: '#7a6e62', roughness: 0.9}),
  corbel: new THREE.MeshStandardMaterial({map: tiled(woodMap, 3), color: '#8a7060', roughness: 0.75}),
  frame: new THREE.MeshStandardMaterial({color: '#1b1c1e', roughness: 0.45, metalness: 0.3}),
  glass: new THREE.MeshStandardMaterial({color: '#56636e', roughness: 0.06, metalness: 0.35, envMapIntensity: 1.3, emissive: '#000000', emissiveMap: glowTex}),
  shutter: new THREE.MeshStandardMaterial({map: tiled(woodMap, 4), color: '#8a6450', roughness: 0.7}),
  door: new THREE.MeshStandardMaterial({map: doorTex.map, emissiveMap: doorTex.emis, emissive: '#000', roughness: 0.55}),
  gdoor2: new THREE.MeshStandardMaterial({map: gdoor2.map, emissiveMap: gdoor2.emis, emissive: '#000', roughness: 0.55, metalness: 0.0}),
  gdoor3: new THREE.MeshStandardMaterial({map: gdoor3.map, emissiveMap: gdoor3.emis, emissive: '#000', roughness: 0.55, metalness: 0.0}),
  concrete: new THREE.MeshStandardMaterial({map: tiled(concreteMap, 10), roughness: 0.92}),
  walk: new THREE.MeshStandardMaterial({map: tiled(concreteMap, 4), roughness: 0.92}),
  asphalt: new THREE.MeshStandardMaterial({map: tiled(asphaltMap, 6), roughness: 0.95}),
  lawn: new THREE.MeshStandardMaterial({map: tiled(lawnMap, 24), roughness: 1}),
  mulch: new THREE.MeshStandardMaterial({map: tiled(mulchMap, 4), roughness: 1}),
  shrub: new THREE.MeshStandardMaterial({color: '#3f6b2c', roughness: 0.95, flatShading: true}),
  lamp: new THREE.MeshStandardMaterial({color: '#2a2622', roughness: 0.5, metalness: 0.6}),
  lampGlass: new THREE.MeshStandardMaterial({color: '#e8d9b8', emissive: '#000', roughness: 0.3}),
  porchCeil: new THREE.MeshStandardMaterial({color: '#ece2d0', emissive: '#000', roughness: 0.9}),
  wash: new THREE.MeshBasicMaterial({map: washTex, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: true}),
  can: new THREE.MeshBasicMaterial({color: '#fff2d6'}),
  contact: null,
  doorTrim: new THREE.MeshStandardMaterial({map: tiled(woodMap, 3), color: '#8a7060', roughness: 0.75}),
  paint: new THREE.MeshStandardMaterial({color: '#efe9df', roughness: 0.92}),
  cap: new THREE.MeshStandardMaterial({color: '#fbf8f1', roughness: 0.9, emissive: '#3a3833', side: THREE.DoubleSide}),
  wood: new THREE.MeshStandardMaterial({map: tiled(plankMap, 6), roughness: 0.55}),
  tile: new THREE.MeshStandardMaterial({map: tiled(tileMap, 4), roughness: 0.35}),
  garageFloor: new THREE.MeshStandardMaterial({color: '#a9a69f', map: tiled(concreteMap, 12), roughness: 0.6}),
  fabric: new THREE.MeshStandardMaterial({color: '#b8b0a3', roughness: 0.95}),
  linen: new THREE.MeshStandardMaterial({color: '#f4f1ea', roughness: 0.95}),
  throw: new THREE.MeshStandardMaterial({color: '#8a9aa6', roughness: 0.95}),
  woodDark: new THREE.MeshStandardMaterial({map: tiled(woodMap, 3), color: '#a08068', roughness: 0.6}),
  rug: new THREE.MeshStandardMaterial({color: '#d9d0c1', roughness: 1}),
  metal: new THREE.MeshStandardMaterial({color: '#a9adb1', roughness: 0.35, metalness: 0.8}),
  cabinet: new THREE.MeshStandardMaterial({color: '#f2efe9', roughness: 0.6}),
  quartz: new THREE.MeshStandardMaterial({color: '#e9e6e1', roughness: 0.25}),
  porcelain: new THREE.MeshStandardMaterial({color: '#fbfbf9', roughness: 0.2}),
  showerGlass: new THREE.MeshStandardMaterial({color: '#cfe3ea', roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.35}),
  water: new THREE.MeshStandardMaterial({color: '#bfe0ea', roughness: 0.1}),
  stone: new THREE.MeshStandardMaterial({color: '#e2ddd3', map: tiled(stuccoMap, 5), roughness: 0.8}),
  cooktop: new THREE.MeshStandardMaterial({color: '#151515', roughness: 0.3}),
  mgd2: new THREE.MeshStandardMaterial({map: mgd2.map, emissiveMap: mgd2.emis, emissive: '#000', roughness: 0.5, metalness: 0.15}),
  mgd1: new THREE.MeshStandardMaterial({map: mgd1.map, emissiveMap: mgd1.emis, emissive: '#000', roughness: 0.5, metalness: 0.15}),
  entry: new THREE.MeshStandardMaterial({map: entryTex.map, emissiveMap: entryTex.emis, emissive: '#000', roughness: 0.45, metalness: 0.2}),
  stoneL: new THREE.MeshStandardMaterial({map: tiled(stoneLightMap, 6), bumpMap: tiled(stoneLightMap, 6), bumpScale: 0.8, roughness: 0.9}),
  stoneD: new THREE.MeshStandardMaterial({map: tiled(stoneDarkMap, 6), bumpMap: tiled(stoneDarkMap, 6), bumpScale: 0.8, roughness: 0.9}),
  portico: null,
  bronze: new THREE.MeshStandardMaterial({color: '#23201d', roughness: 0.45, metalness: 0.35}),
  firebox: new THREE.MeshStandardMaterial({color: '#1c1b1a', emissive: '#ff8a3a', emissiveIntensity: 0.25, roughness: 0.6}),
  shelf: new THREE.MeshStandardMaterial({color: '#e9e3d8', roughness: 0.8}),
};
// Dollhouse cut plane (keeps y <= constant). 1000 = no cut.
const cutPlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 1000);
for (const k of ['stucco', 'trimStucco', 'base', 'frame', 'glass', 'shutter', 'door', 'gdoor2', 'gdoor3', 'lamp', 'lampGlass', 'porchCeil', 'doorTrim',
  'paint', 'stone', 'shelf', 'cabinet', 'metal', 'showerGlass', 'fabric']) { M[k].clippingPlanes = [cutPlane]; M[k].clipShadows = true; }
const ROOFMATS = ['roof', 'ridge', 'fascia', 'soffit', 'corbel', 'can'];

M.portico = M.stoneL;
for (const k of ['mgd2', 'mgd1', 'entry', 'stoneL', 'stoneD', 'bronze']) { M[k].clippingPlanes = [cutPlane]; M[k].clipShadows = true; }
M.roof.shadowSide = M.ridge.shadowSide = M.fascia.shadowSide = THREE.DoubleSide;
// ---------- geometry helpers ----------
// Planar UVs in world feet so textures stay continuous and to scale across every mesh.
const UP = new THREE.Vector3(0, 1, 0);
function planarUV(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, uv = new Float32Array(p.count * 2);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3(), e = new THREE.Vector3(), s = new THREE.Vector3();
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2);
    n.subVectors(c, b).cross(e.subVectors(a, b)).normalize();
    if (Math.abs(n.y) > 0.97) { e.set(1, 0, 0); s.set(0, 0, -1); }
    else { e.crossVectors(UP, n).normalize(); s.crossVectors(n, e).normalize(); }
    for (let k = 0; k < 3; k++) { const v = [a, b, c][k]; uv[(i + k) * 2] = v.dot(e); uv[(i + k) * 2 + 1] = v.dot(s); }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}
function add(geo, mat, parent, cast = true, receive = true) {
  const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = receive; parent.add(m); return m;
}
// Box from plan rectangle x0..x1, y0..y1 (front..back), heights h0..h1.
function B(x0, x1, y0, y1, h0, h1, mat, parent, cast = true) {
  const g = new THREE.BoxGeometry(x1 - x0, h1 - h0, y1 - y0);
  g.translate(W((x0 + x1) / 2), (h0 + h1) / 2, Zp((y0 + y1) / 2));
  return add(planarUV(g), mat, parent, cast);
}
// Hip roof over plan rect with overhang; ridge auto-oriented along the long side.
function hipRoof(x0, x1, y0, y1, eave, pitch, over, parent, opt = {}) {
  const X0 = W(x0 - over), X1 = W(x1 + over), Zf = Zp(y0 - (opt.ovF ?? over)), Zb = Zp(y1 + over);
  const w = X1 - X0, d = Zf - Zb, cxw = (X0 + X1) / 2, czw = (Zf + Zb) / 2;
  let half = Math.min(w, d) / 2, top = eave + half * pitch;
  // Optional flat-top ("truncated") hip: common on wide Texas hip roofs; reads as a long ridge from the street.
  if (opt.maxTop && top > opt.maxTop) { top = opt.maxTop; half = (top - eave) / pitch; }
  const c00 = [X0, eave, Zf], c10 = [X1, eave, Zf], c11 = [X1, eave, Zb], c01 = [X0, eave, Zb];
  let r1, r2, tris, caps;
  const flatTop = Math.min(w, d) / 2 - half > 0.05;
  if (flatTop) {
    const i00 = [X0 + half, top, Zf - half], i10 = [X1 - half, top, Zf - half], i11 = [X1 - half, top, Zb + half], i01 = [X0 + half, top, Zb + half];
    tris = [[c00, c10, i10], [c00, i10, i00], [c10, c11, i11], [c10, i11, i10], [c11, c01, i01], [c11, i01, i11], [c01, c00, i00], [c01, i00, i01], [i00, i10, i11], [i00, i11, i01]];
    caps = [[c00, i00], [c10, i10], [c11, i11], [c01, i01], [i00, i10]];
  } else {
    if (w >= d) { r1 = [X0 + half, top, czw]; r2 = [X1 - half, top, czw]; } else { r1 = [cxw, top, Zf - half]; r2 = [cxw, top, Zb + half]; }
    if (w >= d) { tris = [[c00, c10, r2], [c00, r2, r1], [c11, c01, r1], [c11, r1, r2], [c01, c00, r1], [c10, c11, r2]]; caps = [[r1, r2], [c00, r1], [c01, r1], [c10, r2], [c11, r2]]; }
    else { tris = [[c00, c10, r1], [c10, c11, r2], [c10, r2, r1], [c11, c01, r2], [c01, c00, r1], [c01, r1, r2]]; caps = [[r1, r2], [c00, r1], [c10, r1], [c01, r2], [c11, r2]]; }
  }
  const pos = [];
  for (const t of tris) {
    const A = new THREE.Vector3(...t[0]), Bv = new THREE.Vector3(...t[1]), C = new THREE.Vector3(...t[2]);
    const n = new THREE.Vector3().subVectors(C, Bv).cross(new THREE.Vector3().subVectors(A, Bv));
    const ordered = n.y >= 0 ? [A, Bv, C] : [A, C, Bv];
    for (const v of ordered) pos.push(v.x, v.y, v.z);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  add(planarUV(g), M.roof, parent);
  // fascia (deep, stucco-wrapped like the render) + soffit
  const fh = opt.fascia ?? 0.8;
  const fasc = new THREE.Group(); parent.add(fasc);
  const fz = (x0w, x1w, z0w, z1w) => { const gg = new THREE.BoxGeometry(x1w - x0w, fh, z1w - z0w); gg.translate((x0w + x1w) / 2, eave - fh / 2 + 0.02, (z0w + z1w) / 2); add(planarUV(gg), M.fascia, fasc); };
  const t = 0.25; fz(X0, X1, Zf - t, Zf); fz(X0, X1, Zb, Zb + t); fz(X0, X0 + t, Zb, Zf); fz(X1 - t, X1, Zb, Zf);
  const so = new THREE.PlaneGeometry(w, d); so.rotateX(Math.PI / 2); so.translate(cxw, eave - fh + 0.02, czw);
  add(so, M.soffit, parent, false);
  // ridge / hip caps
  const cap = (p, q) => {
    const P = new THREE.Vector3(...p), Qv = new THREE.Vector3(...q), len = P.distanceTo(Qv);
    if (len < 0.1) return;
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, len), M.ridge);
    m.position.copy(P).add(Qv).multiplyScalar(0.5); m.position.y += 0.06; m.lookAt(Qv.x, Qv.y + 0.06, Qv.z); m.castShadow = true; parent.add(m);
  };
  for (const [p1, p2] of caps) cap(p1, p2);
  return {eave, top, fh};
}
// Corbels (rafter-tail brackets) + soffit can lights + wall wash, along a front-facing eave.
const duskLights = [];
function eaveDetail(xa, xb, wallY, eave, over, fh, parent, opt = {}) {
  const sp = opt.spacing ?? 4.6, n = Math.max(2, Math.round((xb - xa) / sp) + 1), step = (xb - xa) / (n - 1);
  const zw = Zp(wallY);
  for (let i = 0; i < n; i++) {
    const x = W(xa + i * step);
    const cg = new THREE.BoxGeometry(0.38, 0.95, over + 0.1); cg.translate(x, eave - fh - 0.4, zw + (over + 0.1) / 2);
    add(planarUV(cg), M.corbel, parent);
    if (i < n - 1 && !opt.noLights) {
      const lx = x + step / 2;
      const can = new THREE.Mesh(new THREE.CircleGeometry(0.22, 12), M.can); can.rotation.x = Math.PI / 2; can.position.set(lx, eave - fh, zw + over * 0.45); parent.add(can);
      const wh = Math.min(eave - fh - 0.3, opt.washH ?? 6.5), ww = 4.2;
      const wsh = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), M.wash); wsh.position.set(lx, eave - fh - wh / 2, zw + 0.06); wsh.renderOrder = 2; parent.add(wsh);
      duskLights.push(new THREE.Vector3(lx, eave - fh - 0.5, zw + 1.2));
    }
  }
}
// Window: built facing +Z at plan (xc, wall y); rotY rotates for side/rear walls.
function windowAt(parent, {x, y, rotY = 0, sill, w, h, cols = 2, rows = 2, shutters = false, surround = true, door = false, transom = 0}) {
  const g = new THREE.Group(); parent.add(g);
  g.position.set(W(x), 0, Zp(y)); g.rotation.y = rotY;
  const L = (geo, mat, cast = true) => add(planarUV(geo), mat, g, cast);
  const bx = (cx, cy, cz, sx, sy, sz, mat) => { const b = new THREE.BoxGeometry(sx, sy, sz); b.translate(cx, cy, cz); return L(b, mat); };
  const yc = sill + h / 2, ft = 0.22, rp = surround ? 0.32 : 0.02; // surround projection makes the window read as recessed
  if (surround) {
    const sw = 0.42;
    bx(-(w / 2 + sw / 2), yc, rp / 2, sw, h + (door ? sw : 2 * sw), rp, M.trimStucco);
    bx(w / 2 + sw / 2, yc, rp / 2, sw, h + (door ? sw : 2 * sw), rp, M.trimStucco);
    bx(0, sill + h + sw / 2, rp / 2, w + 2 * sw, sw, rp, M.trimStucco);
    // inner reveal faces (stucco returns)
    bx(0, sill + h - 0.03, rp / 2, w, 0.06, rp, M.trimStucco);
    if (!door) bx(0, sill - 0.12, rp / 2 + 0.12, w + 2 * sw + 0.3, 0.24, rp + 0.24, M.base); // cast-stone sill
  }
  const gl = new THREE.PlaneGeometry(w - 0.1, h - 0.1); gl.translate(0, yc, 0.06);
  const glass = new THREE.Mesh(gl, M.glass); glass.receiveShadow = true; g.add(glass);
  const fz = 0.14;
  bx(0, sill + ft / 2, fz / 2 + 0.03, w, ft, fz, M.frame); bx(0, sill + h - ft / 2, fz / 2 + 0.03, w, ft, fz, M.frame);
  bx(-w / 2 + ft / 2, yc, fz / 2 + 0.03, ft, h, fz, M.frame); bx(w / 2 - ft / 2, yc, fz / 2 + 0.03, ft, h, fz, M.frame);
  for (let c = 1; c < cols; c++) bx(-w / 2 + c * w / cols, yc, 0.1, c % (cols / (opt2(cols))) ? 0.07 : 0.16, h, 0.1, M.frame);
  for (let r = 1; r < rows; r++) bx(0, sill + r * h / rows, 0.1, w, 0.07, 0.1, M.frame);
  if (transom) bx(0, sill + h * transom, 0.1, w, 0.16, 0.12, M.frame);
  if (shutters) {
    const sw = w * 0.55, sh = h + 0.4;
    for (const sgn of [-1, 1]) {
      const sx = sgn * (w / 2 + 0.42 + sw / 2 + 0.05);
      bx(sx, yc, rp + 0.08, sw, sh, 0.16, M.shutter);
      for (let k = -1; k <= 1; k += 2) bx(sx, yc + k * sh * 0.3, rp + 0.18, sw - 0.12, 0.28, 0.06, M.shutter); // battens
      bx(sx - sgn * (sw / 2 - 0.2), yc + sh * 0.2, rp + 0.2, 0.25, 0.08, 0.05, M.lamp); // strap hinges
      bx(sx - sgn * (sw / 2 - 0.2), yc - sh * 0.2, rp + 0.2, 0.25, 0.08, 0.05, M.lamp);
    }
  }
  return g;
}
function opt2(c) { return c >= 4 ? 2 : 1; }
function sconce(parent, x, y, h, zOff = 0.1, scale = 1, rotY = 0) {
  const g = new THREE.Group(); g.position.set(W(x), h, Zp(y) + zOff); g.rotation.y = rotY; g.scale.setScalar(scale); parent.add(g);
  const b = (sx, sy, sz, px, py, pz, m) => { const mm = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); mm.position.set(px, py, pz); mm.castShadow = true; g.add(mm); };
  b(0.35, 0.6, 0.08, 0, 0, 0.04, M.lamp); b(0.12, 0.12, 0.45, 0, 0.18, 0.25, M.lamp);
  b(0.55, 0.8, 0.55, 0, -0.05, 0.6, M.lampGlass); b(0.7, 0.12, 0.7, 0, 0.42, 0.6, M.lamp); b(0.62, 0.08, 0.62, 0, -0.48, 0.6, M.lamp);
  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.35, 4), M.lamp); cap.rotation.y = Math.PI / 4; cap.position.set(0, 0.64, 0.6); g.add(cap);
  duskLights.push(new THREE.Vector3(W(x), h, Zp(y) + zOff + 0.8));
}


// ---------- house ----------
// Groups: mass = solid exterior volumes (roof-on); roofG = roofs + eave details (lift off);
// cutaway = thick-wall shell + interior partitions, floors, furniture (roof-off dollhouse).
const house = new THREE.Group(); scene.add(house);
const mass = new THREE.Group(); house.add(mass);
const roofG = new THREE.Group(); scene.add(roofG);
const cutaway = new THREE.Group(); scene.add(cutaway); cutaway.visible = false;
const PL = 10.0;       // typical top plate (Plan 7030: 10'-0")
const PITCH = 6 / 12;  // 6:12 hip roof
const OV = 1.5;        // eave overhang
const CUT = 8.5;       // dollhouse wall cut height
const PE = 14.0;       // front entry portico plate (14'-0")
// Plan 7030 (12/18/2026) key lines, feet, measured from the sheet at 1/8" = 1'-0".
// x from the LEFT exterior wall, y back from the FRONT face of the entry-portico columns.
const XR = 69.0;                 // right exterior wall (overall width 69'-0")
const LWF = 14.1;                // left-wing front wall (primary closet)
const LWB = 25.0;                // primary closet | primary bath
const PBW = 12.3;                // primary suite east wall (closet 12'-7" wide)
const PBF = 44.5;                // primary bath | primary bedroom
const DGL = 16.4;                // dining / great room west wall (primary bedroom 16'-7" wide)
const REAR = 63.0;               // rear wall of the house
const PATB = 71.42;              // covered patio outer edge (overall depth 71'-5")
const LNF = 5.8, LNL = 12.3, LNR = 27.3;   // lounge front wall, west wall, east wall
const PORCHB = 8.0;              // entry door wall
const PCL = [26.2, 28.45], PCR = [33.95, 36.2]; // portico columns
const ENL = 28.0, ENR = 34.3;    // entry side walls
const GPF = 3.75;                // garage pier front face
const GD2 = 4.2;                 // double garage door plane
const GD1 = 6.1;                 // recessed single garage door plane
const GPL = 35.0, GDR = 38.6;    // garage left exterior wall, entry | garage wall
const GD2A = 38.7, GD2B = 55.0;  // 16'-3" double door
const PIER2 = [55.0, 57.7];      // pier between double and single doors
const GD1A = 58.4, GD1B = 66.65; // 8'-3" single door
const GRB = 29.0;                // garage back wall
const RWL = 47.6;                // great room | right-wing hall wall
const B3L = 50.0;                // bedroom #2/#3 west wall

// ---------- exterior wall masses (roof on) ----------
B(0, PBW, LWF, REAR, 0, PL, M.stucco, mass);                 // left wing: primary closet / bath / bedroom
B(LNL, LNR, LNF, 25.0, 0, PL, M.stucco, mass);               // lounge / optional study
B(DGL - 0.3, B3L + 0.2, 24.8, REAR, 0, PL, M.stucco, mass);  // kitchen / dining / great room core
B(B3L, XR, GRB, REAR, 0, PL, M.stucco, mass);                // right wing: bedrooms #2, #3 + baths
B(GPL, XR, GD1, GRB, 0, PL, M.stucco, mass);                 // 3-car garage
B(GDR, GD2A + 0.1, GPF, GD2 + 0.1, 0, PL, M.stucco, mass);   // garage pier left of double door
B(PIER2[0], PIER2[1], GPF, GD1 + 0.1, 0, PL, M.stucco, mass);// pier between doors
B(GD1B, XR, GPF, GD1 + 0.1, 0, PL, M.stucco, mass);          // right garage pier
B(GD2A, PIER2[1], GD2, GD2 + 0.5, 8.0, PL, M.trimStucco, mass); // header over double door
B(PIER2[1], GD1B, GD1, GD1 + 0.5, 7.0, PL, M.trimStucco, mass); // header over single door
B(PIER2[1], GD1B, GD1 + 0.05, GD1 + 0.5, PL - 0.9, PL, M.trimStucco, mass);
// garage doors (modern charcoal, vertical frosted lites on the right)
{ const g = new THREE.PlaneGeometry(GD2B - GD2A, 8); g.translate(W((GD2A + GD2B) / 2), 4, Zp(GD2) + 0.03); add(g, M.mgd2, house, false); }
{ const g = new THREE.PlaneGeometry(GD1B - GD1A, 7); g.translate(W((GD1A + GD1B) / 2), 3.5, Zp(GD1) + 0.03); add(g, M.mgd1, house, false); }
// recessed cheeks between pier and door planes

// Entry portico: stone-clad front wall (14'-0" plate) with the double-door opening, stone columns, side returns.
const porticoParts = [];
const PT = 0.9; // portico front wall thickness
function porticoBox(x0, x1, y0, y1, h0, h1) { const m = B(x0, x1, y0, y1, h0, h1, M.portico, mass); porticoParts.push(m); return m; }
const DOORW = 5.0, DOORH = 8.0, TRANH = 2.0, ECX = (ENL + ENR) / 2 + 0.2;
porticoBox(PCL[0], ECX - DOORW / 2 - 0.25, 2.3, PORCHB, 0, PE);   // left stone pier (front to door wall)
porticoBox(ECX + DOORW / 2 + 0.25, PCR[1], 2.3, PORCHB, 0, PE);   // right stone pier
porticoBox(ECX - DOORW / 2 - 0.25, ECX + DOORW / 2 + 0.25, PORCHB - 0.6, PORCHB, DOORH + TRANH + 0.35, PE); // header above transom
// columns
porticoBox(PCL[0], PCL[1], 0.3, 2.3, 0, PE);
porticoBox(PCR[0], PCR[1], 0.3, 2.3, 0, PE);
// beam across the portico opening
porticoBox(PCL[1], PCR[0], 0.35, 1.2, 11.6, PE);
// porch ceiling
{ const pc = new THREE.PlaneGeometry(PCR[0] - PCL[1], PORCHB - 1.2); pc.rotateX(Math.PI / 2); pc.translate(W((PCL[1] + PCR[0]) / 2), 11.58, Zp((1.2 + PORCHB) / 2)); add(pc, M.porchCeil, mass, false); }
B(PCL[0] - 0.3, PCR[1] + 0.3, 0.0, PORCHB, 0, 0.35, M.walk, house);  // porch slab
B(PCL[0] - 0.3, PCR[1] + 0.3, -0.9, 0.0, 0, 0.18, M.walk, house);   // step
// double glass-panel entry doors + transom
{ const g = new THREE.PlaneGeometry(DOORW, DOORH); g.translate(W(ECX), 0.35 + DOORH / 2, Zp(PORCHB) + 0.04); add(g, M.entry, house, false);
  const t = new THREE.PlaneGeometry(DOORW, TRANH - 0.2); t.translate(W(ECX), 0.35 + DOORH + 0.1 + (TRANH - 0.2) / 2, Zp(PORCHB) + 0.04); add(t, M.glass, house, false);
  const fr = (sx, sy, px, py) => { const g2 = new THREE.BoxGeometry(sx, sy, 0.2); g2.translate(W(ECX) + px, py, Zp(PORCHB) + 0.1); add(g2, M.bronze, house); };
  fr(0.22, DOORH + TRANH + 0.5, -DOORW / 2 - 0.11, 0.35 + (DOORH + TRANH) / 2); fr(0.22, DOORH + TRANH + 0.5, DOORW / 2 + 0.11, 0.35 + (DOORH + TRANH) / 2);
  fr(DOORW + 0.44, 0.22, 0, 0.35 + DOORH + 0.05); fr(DOORW + 0.44, 0.22, 0, 0.35 + DOORH + TRANH + 0.2);
}
// slim vertical sconces flanking the entry (Lot 16 renderings)
function slimSconce(parent, x, y, h, rotY = 0) {
  const g = new THREE.Group(); g.position.set(W(x), h, Zp(y)); g.rotation.y = rotY; parent.add(g);
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.32, 2.6, 0.3), M.lamp); b.position.z = 0.17; b.castShadow = true; g.add(b);
  const gl = new THREE.Mesh(new THREE.BoxGeometry(0.2, 2.2, 0.04), M.lampGlass); gl.position.z = 0.33; g.add(gl);
  duskLights.push(new THREE.Vector3(W(x), h, Zp(y) + 0.8));
}
slimSconce(house, ECX - 4.0, PORCHB, 7.4);
slimSconce(house, ECX + 4.0, PORCHB, 7.4);
slimSconce(house, GDR - 0.9, GPF, 7.2);
slimSconce(house, PIER2[0] + 1.35, GPF, 7.2);
slimSconce(house, XR - 1.2, GPF, 7.2);

// Windows. Front (Modern Transitional, dark bronze frames): closet window, paired lounge tall windows + transoms.
const WIN = [
  {x: 6.3, y: LWF, sill: 2.6, w: 2.5, h: 5.0, cols: 1, rows: 2, surround: false},                                  // primary closet 2/6x5/0
  {x: 17.6, y: LNF, sill: 0.9, w: 3.0, h: 7.0, cols: 2, rows: 3, surround: false}, {x: 20.75, y: LNF, sill: 0.9, w: 3.0, h: 7.0, cols: 2, rows: 3, surround: false}, // lounge pair
  {x: 17.6, y: LNF, sill: 8.1, w: 3.0, h: 1.6, cols: 2, rows: 1, surround: false}, {x: 20.75, y: LNF, sill: 8.1, w: 3.0, h: 1.6, cols: 2, rows: 1, surround: false}, // transoms 3/0x1/6
  {x: 0, y: 31.5, rotY: -Math.PI / 2, sill: 3.6, w: 3.0, h: 5.0, cols: 1, rows: 2, surround: false},               // primary bath (left elevation)
  // rear
  ...[4.2, 8.35, 12.5].map(x => ({x, y: REAR, rotY: Math.PI, sill: 1.6, w: 3.0, h: 6.0, cols: 2, rows: 2, surround: false})),  // primary bedroom rear (3) 3/0x6/0
  {x: 20.4, y: REAR, rotY: Math.PI, sill: 0.2, w: 6.0, h: 8.0, cols: 2, rows: 2, door: true, surround: false},     // dining 6/0x8/0
  {x: 24.6, y: REAR, rotY: Math.PI, sill: 0.2, w: 2.2, h: 8.0, cols: 1, rows: 2, door: true, surround: false},
  {x: 30.9, y: REAR, rotY: Math.PI, sill: 0.2, w: 10.25, h: 8.0, cols: 2, rows: 1, door: true, surround: false},   // great room slider 10/0x8/0
  {x: 38.6, y: REAR, rotY: Math.PI, sill: 0.2, w: 6.0, h: 8.0, cols: 2, rows: 2, door: true, surround: false},
  {x: 42.0, y: REAR, rotY: Math.PI, sill: 0.2, w: 2.2, h: 8.0, cols: 1, rows: 2, door: true, surround: false},
  ...[50.6, 54.0, 57.4].map(x => ({x, y: REAR, rotY: Math.PI, sill: 1.6, w: 3.0, h: 6.0, cols: 2, rows: 2, surround: false})),  // bedroom #3 rear (3)
  {x: XR, y: 40.0, rotY: Math.PI / 2, sill: 2.0, w: 3.0, h: 5.0, cols: 1, rows: 2, surround: false},               // right elevation
  {x: XR, y: 43.8, rotY: Math.PI / 2, sill: 4.6, w: 2.0, h: 2.0, cols: 1, rows: 1, surround: false},
];
for (const w of WIN) windowAt(house, w);
const opening = (w) => ({a: (w.rotY ? Math.abs(w.rotY) === Math.PI ? w.x : w.y : w.x) - w.w / 2 - 0.1, b: (w.rotY ? Math.abs(w.rotY) === Math.PI ? w.x : w.y : w.x) + w.w / 2 + 0.1, sill: w.sill, head: w.sill + w.h});
const opensOn = (test) => WIN.filter(test).map(opening);

// Covered patio: slab + 3 columns (10½" sq.) + beam
const PATC = [[15.0, 16.0], [30.3, 31.2], [45.4, 46.4]];
B(14.6, 46.9, REAR, PATB, 0, 0.3, M.walk, house);
for (const [a, b] of PATC) B(a, b, PATB - 1.0, PATB, 0, PL, M.stucco, mass);
B(14.6, 46.9, PATB - 1.0, PATB, PL - 0.9, PL, M.stucco, mass);

// ---------- roofs (6:12 hips; massing follows the roof plan, sheet 3) ----------
const R = {};
R.main = hipRoof(0, XR, 20.0, REAR, PL, PITCH, OV, roofG, {maxTop: 24.08});
R.left = hipRoof(0, DGL, LWF, 30.0, PL, PITCH, OV, roofG);
R.lounge = hipRoof(LNL, 34.6, LNF, 24.0, PL, PITCH, OV, roofG);
R.garage = hipRoof(35.6, XR, GPF, 32.0, PL, PITCH, OV, roofG, {maxTop: 19.2});
R.gfront = hipRoof(35.6, 58.0, GPF, 20.0, PL, PITCH, OV, roofG);
R.patio = hipRoof(14.6, 46.9, REAR - 1.5, PATB, PL, PITCH, OV, roofG);
R.portico = hipRoof(PCL[0] - 0.4, PCR[1] + 0.4, -0.4, PORCHB + 0.6, PE, PITCH, 1.2, roofG, {fascia: 0.8});

// ---------- dollhouse cutaway (roof-off) ----------
const ACC = new Map();
function acc(group, mat, geo) {
  const k = group.uuid + mat.uuid; if (!ACC.has(k)) ACC.set(k, {mat, geos: [], group});
  ACC.get(k).geos.push(planarUV(geo));
}
function boxGeo(x0, x1, y0, y1, h0, h1) { const g = new THREE.BoxGeometry(Math.abs(x1 - x0), h1 - h0, Math.abs(y1 - y0)); g.translate(W((x0 + x1) / 2), (h0 + h1) / 2, Zp((y0 + y1) / 2)); return g; }
const cutMain = new THREE.Group(); cutaway.add(cutMain);
const capG = new THREE.Group(); cutaway.add(capG);
const CAPMATS = [];
function SB(x0, x1, y0, y1, h0, h1, mat, grp = cutMain) {
  if (x1 - x0 < 0.01 || y1 - y0 < 0.01 || h1 - h0 < 0.01) return;
  acc(grp, mat, boxGeo(x0, x1, y0, y1, h0, h1));
  if (h0 < CUT && h1 >= 9.4) { const c = new THREE.PlaneGeometry(x1 - x0, y1 - y0); c.rotateX(-Math.PI / 2); c.translate(W((x0 + x1) / 2), 0, Zp((y0 + y1) / 2)); acc(capG, M.cap, c); }
}
function exWall(axis, c, a0, a1, out, opens = [], h = PL, grp = cutMain, t = 0.55) {
  const skin = 0.14, segs = [];
  let p = a0; const os = opens.filter(o => o.b > a0 && o.a < a1).sort((m, n) => m.a - n.a);
  for (const o of os) { if (o.a > p) segs.push([p, o.a, 0, h]); if (o.sill > 0.06) segs.push([Math.max(o.a, a0), Math.min(o.b, a1), 0, o.sill]); if (o.head < h) segs.push([Math.max(o.a, a0), Math.min(o.b, a1), o.head, h]); p = o.b; }
  if (p < a1) segs.push([p, a1, 0, h]);
  const oc0 = out < 0 ? c : c - skin, oc1 = out < 0 ? c + skin : c;
  const ic0 = out < 0 ? c + skin : c - t, ic1 = out < 0 ? c + t : c - skin;
  for (const [s0, s1, h0, h1] of segs) {
    if (axis === 'x') { SB(s0, s1, oc0, oc1, h0, h1, M.stucco, grp); acc(grp, M.paint, boxGeo(s0, s1, ic0, ic1, h0, h1)); }
    else { SB(oc0, oc1, s0, s1, h0, h1, M.stucco, grp); acc(grp, M.paint, boxGeo(ic0, ic1, s0, s1, h0, h1)); }
    if (h0 < CUT && h1 >= 9.4) { const lo = Math.min(oc0, ic0), hi = Math.max(oc1, ic1); const cg = axis === 'x' ? new THREE.PlaneGeometry(s1 - s0, hi - lo) : new THREE.PlaneGeometry(hi - lo, s1 - s0);
      cg.rotateX(-Math.PI / 2); cg.translate(axis === 'x' ? W((s0 + s1) / 2) : W((lo + hi) / 2), 0, axis === 'x' ? Zp((lo + hi) / 2) : Zp((s0 + s1) / 2)); acc(capG, M.cap, cg); }
  }
}
function inW(axis, c, a0, a1, gaps = [], t = 0.42) {
  let p = a0; const segs = [];
  for (const [a, b] of [...gaps].sort((m, n) => m[0] - n[0])) { if (a > p) segs.push([p, a]); p = b; }
  if (p < a1) segs.push([p, a1]);
  for (const [s0, s1] of segs) axis === 'x' ? SB(s0, s1, c - t / 2, c + t / 2, 0, PL, M.paint) : SB(c - t / 2, c + t / 2, s0, s1, 0, PL, M.paint);
}
const onWall = (axis, c) => (w) => axis === 'x' ? (Math.abs(w.y - c) < 0.05 && (!w.rotY || Math.abs(w.rotY) === Math.PI)) : (Math.abs(w.x - c) < 0.05 && Math.abs(Math.abs(w.rotY || 0) - Math.PI / 2) < 0.01);

// --- exterior shell ---
exWall('y', 0, LWF, REAR, -1, opensOn(onWall('y', 0)));                 // left wall
exWall('x', LWF, 0, PBW, -1, opensOn(onWall('x', LWF)));               // left wing front
exWall('y', PBW, LWF, LNF, +1);                                         // closet east wall (front of lounge side)
exWall('x', LNF, LNL, LNR, -1, opensOn(onWall('x', LNF)));             // lounge front
exWall('y', LNR, LNF, PORCHB, +1);                                      // lounge east / entry west
exWall('y', ENL, LNF, PORCHB, -1);
// portico (stone) shell
for (const m of []) {}
SB(PCL[0], PCL[1], 0.3, 2.3, 0, PE, M.portico); SB(PCR[0], PCR[1], 0.3, 2.3, 0, PE, M.portico);
SB(PCL[0], ECX - DOORW / 2 - 0.25, 2.3, PORCHB, 0, PE, M.portico);
SB(ECX + DOORW / 2 + 0.25, PCR[1], 2.3, PORCHB, 0, PE, M.portico);
SB(ECX - DOORW / 2 - 0.25, ECX + DOORW / 2 + 0.25, PORCHB - 0.6, PORCHB, DOORH + TRANH + 0.35, PE, M.portico);
SB(PCL[1], PCR[0], 0.35, 1.2, 11.6, PE, M.portico);
exWall('y', GDR, PORCHB, GRB, -1);                                      // entry | garage? (porch side)
// garage front
SB(GDR, GD2A + 0.1, GPF, GD2, 0, PL, M.stucco); SB(PIER2[0], PIER2[1], GPF, GD1, 0, PL, M.stucco); SB(GD1B, XR, GPF, GD1, 0, PL, M.stucco);
SB(GD2A, PIER2[0] + 0.1, GD2, GD2 + 0.5, 8.0, PL, M.paint); SB(PIER2[1], GD1B, GD1, GD1 + 0.5, 7.0, PL, M.paint);
exWall('y', XR, GPF, REAR, +1, opensOn(onWall('y', XR)));               // right wall
exWall('x', REAR, 0, XR, +1, opensOn(onWall('x', REAR)));               // rear wall
for (const [a, b] of PATC) SB(a, b, PATB - 1.0, PATB, 0, PL, M.stucco);
exWall('y', GPL, GD1, GRB, -1);                                         // garage left wall
// --- interior partitions (centerlines read from the Plan 7030 main floor sheet; gaps = door openings) ---
// Left wing
inW('y', 12.4, LWF, 39.5, [[25.6, 28.2], [36.4, 39.0]]);          // primary closet / bath east wall
inW('x', 25.0, 0, 12.4, [[4.8, 7.6]]);                             // closet | primary bath (doors)
inW('x', 39.5, 0, 16.4, [[2.6, 9.2]]);                             // primary bath | primary bedroom
inW('y', 16.4, 43.9, REAR);                                        // primary bedroom | dining
inW('y', 15.9, 39.5, 43.9, [[40.2, 43.2]]);                        // bedroom entry passage
inW('x', 43.9, 12.4, 15.9);                                        // passage | bedroom closets
inW('y', 12.4, 39.5, 43.9);                                        // bath | passage
// primary bath interior: linen, WC, walk-in shower
inW('y', 8.6, 25.0, 27.4); inW('x', 27.4, 8.6, 12.4);             // linen closet
inW('y', 8.7, 31.5, 34.6); inW('x', 31.5, 8.7, 12.4); inW('x', 34.6, 8.7, 12.4, [[9.6, 11.8]]); // WC
inW('y', 8.4, 35.0, 39.5);                                         // walk-in shower
// Center-front
inW('x', 18.3, 12.4, 22.2);                                        // lounge | pantry
inW('y', 22.2, 18.3, 25.0);                                        // pantry | powder
inW('x', 25.0, 12.4, 28.3, [[12.9, 15.3], [18.8, 21.4]]);          // pantry / powder back wall
inW('y', 27.3, 18.3, 25.0, [[20.0, 22.6]]);                        // powder | entry
inW('y', 27.3, LNF, 18.3, [[10.0, 13.2]]);                         // lounge | entry
inW('y', 28.3, 18.3, PORCHB);                                      // entry east wall
inW('x', 18.3, 27.3, 28.3);                                        // entry back
// Kitchen / service
inW('y', 22.2, 25.0, 38.0);                                        // kitchen west wall (range wall)
inW('x', 38.0, 16.4, 40.0, [[17.0, 20.0], [22.6, 25.0], [33.0, 36.0]]); // kitchen | dining / great room
inW('y', 34.9, PORCHB, 17.5);                                      // entry | garage front
inW('y', 40.0, 21.8, 29.5, [[25.8, 28.4]]);                        // mudroom west wall
inW('x', 21.8, 40.0, RWL, [[42.5, 45.0]]);                         // mudroom | utility
inW('y', RWL, 21.8, REAR, [[39.0, 43.0], [44.5, 47.0]]);           // great room | right-wing hall
inW('y', 35.0, 17.5, GRB, [], 0.55);                               // garage west wall
inW('x', 29.5, 35.0, XR);                                          // garage | bedroom #2
// Right wing
inW('y', 49.4, 29.5, REAR, [[30.2, 32.8], [50.4, 53.0]]);          // hall | bedrooms & baths
inW('x', 42.9, 49.4, XR, [[50.2, 52.8]]);                          // bedroom #2 | bath #2
inW('x', 50.1, 49.4, XR);                                          // baths | bedroom #3
inW('y', 54.3, 42.9, 46.4); inW('x', 46.4, 54.3, 62.6);            // bedroom #2 closet
inW('y', 55.6, 42.9, 50.1);                                        // bath #2 | bath #3
inW('y', 45.4, 55.6, 59.6); inW('x', 45.6, 55.6, 59.6);            // bath #3 tub
inW('y', 62.6, 42.9, 50.1, [[43.4, 45.6], [47.0, 49.4]]);          // baths | right exterior

// --- floors ---
const FL = (x0, x1, y0, y1, mat) => { const g = new THREE.PlaneGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0)); g.rotateX(-Math.PI / 2); g.translate(W((x0 + x1) / 2), 0.06, Zp((y0 + y1) / 2)); acc(cutMain, mat, g); };
for (const r of [[0, 12.4, LWF, 25.0], [0, 16.4, 39.5, REAR], [12.4, 15.9, 39.5, 43.9], [12.4, 27.3, LNF, 18.3],
  [27.3, 28.3, PORCHB, 18.3], [27.3, 34.9, 18.3, 29.5], [34.9, 35.0, PORCHB, 17.5], [16.4, RWL, 38.0, REAR],
  [40.0, RWL, 21.8, 38.0], [RWL, XR, 29.5, REAR], [RWL, 49.4, 29.5, 62.6]]) FL(...r, M.wood);
for (const r of [[0, 12.4, 25.0, 39.5], [12.4, 28.3, 18.3, 25.0], [22.2, 40.0, 25.0, 38.0], [40.0, RWL, 29.5, 38.0],
  [35.0, 40.0, 21.8, 29.5], [49.4, 62.6, 42.9, 50.1]]) FL(...r, M.tile);
FL(35.0, XR, GD1, 29.5, M.garageFloor); FL(GD2A, PIER2[0], GD2, GD1, M.garageFloor); FL(PIER2[0], GD1B, GD1, GD1, M.garageFloor);
FL(28.3, 34.9, PORCHB, 18.3, M.tile);   // entry
FL(12.4, 22.2, 25.0, 39.5, M.wood);      // primary bath east strip (linen / WC / passage to bedroom)
FL(12.4, 16.4, 38.0, 39.5, M.wood);

// --- furniture (simple, low-poly) ---
const F = (x0, x1, y0, y1, h0, h1, mat) => acc(cutMain, mat, boxGeo(x0, x1, y0, y1, h0, h1));
function bedY(xc, y0, len, wid) { // headboard at y0, bed extends back
  const x0 = xc - wid / 2, x1 = xc + wid / 2, y1 = y0 + len;
  F(x0 - 0.2, x1 + 0.2, y0, y0 + 0.35, 0, 4.2, M.fabric);
  F(x0, x1, y0 + 0.35, y1, 0.3, 1.1, M.woodDark);
  F(x0 + 0.05, x1 - 0.05, y0 + 0.35, y1, 1.1, 2.0, M.linen);
  F(x0 - 0.05, x1 + 0.05, y0 + 2.2, y1 + 0.05, 1.9, 2.15, M.throw);
  F(x0 + 0.4, xc - 0.15, y0 + 0.45, y0 + 1.5, 2.0, 2.55, M.linen); F(xc + 0.15, x1 - 0.4, y0 + 0.45, y0 + 1.5, 2.0, 2.55, M.linen);
  F(x0 - 2.0, x0 - 0.4, y0, y0 + 1.6, 0, 2.1, M.woodDark); F(x1 + 0.4, x1 + 2.0, y0, y0 + 1.6, 0, 2.1, M.woodDark);
}
function bedYb(xc, y1, len, wid) { // headboard at y1, bed extends forward
  const x0 = xc - wid / 2, x1 = xc + wid / 2, y0 = y1 - len;
  F(x0 - 0.2, x1 + 0.2, y1 - 0.35, y1, 0, 4.2, M.fabric);
  F(x0, x1, y0, y1 - 0.35, 0.3, 1.1, M.woodDark);
  F(x0 + 0.05, x1 - 0.05, y0, y1 - 0.35, 1.1, 2.0, M.linen);
  F(x0 - 0.05, x1 + 0.05, y0 - 0.05, y1 - 2.2, 1.9, 2.15, M.throw);
  F(x0 + 0.4, xc - 0.15, y1 - 1.5, y1 - 0.45, 2.0, 2.55, M.linen); F(xc + 0.15, x1 - 0.4, y1 - 1.5, y1 - 0.45, 2.0, 2.55, M.linen);
  F(x0 - 2.0, x0 - 0.4, y1 - 1.6, y1, 0, 2.1, M.woodDark); F(x1 + 0.4, x1 + 2.0, y1 - 1.6, y1, 0, 2.1, M.woodDark);
}
function rug(x0, x1, y0, y1) { F(x0, x1, y0, y1, 0.06, 0.1, M.rug); }
function sofaY(x0, x1, y0, y1, backAtX1) {
  F(x0, x1, y0, y1, 0.3, 1.45, M.fabric); const bx = backAtX1 ? [x1 - 0.7, x1] : [x0, x0 + 0.7]; F(bx[0], bx[1], y0, y1, 1.45, 2.7, M.fabric);
  F(x0, x1, y0, y0 + 0.6, 1.45, 2.1, M.fabric); F(x0, x1, y1 - 0.6, y1, 1.45, 2.1, M.fabric);
}
function sofaX(x0, x1, y0, y1, backAtY1) {
  F(x0, x1, y0, y1, 0.3, 1.45, M.fabric); const by = backAtY1 ? [y1 - 0.7, y1] : [y0, y0 + 0.7]; F(x0, x1, by[0], by[1], 1.45, 2.7, M.fabric);
  F(x0, x0 + 0.6, y0, y1, 1.45, 2.1, M.fabric); F(x1 - 0.6, x1, y0, y1, 1.45, 2.1, M.fabric);
}
function table(x0, x1, y0, y1, h = 2.5, mat = M.woodDark, legMat = M.metal) {
  F(x0, x1, y0, y1, h - 0.12, h, mat);
  for (const [lx, ly] of [[x0 + 0.2, y0 + 0.2], [x1 - 0.35, y0 + 0.2], [x0 + 0.2, y1 - 0.35], [x1 - 0.35, y1 - 0.35]]) F(lx, lx + 0.15, ly, ly + 0.15, 0, h - 0.12, legMat);
}
function chair(xc, yc, s = 1.5, mat = M.fabric) { F(xc - s / 2, xc + s / 2, yc - s / 2, yc + s / 2, 0, 1.55, mat); }
function counter(x0, x1, y0, y1, h = 3.0) { F(x0, x1, y0, y1, 0, h - 0.13, M.cabinet); F(x0 - 0.04, x1 + 0.04, y0 - 0.04, y1 + 0.04, h - 0.13, h, M.quartz); }
function toilet(xc, yc) { F(xc - 0.8, xc + 0.8, yc + 0.5, yc + 0.9, 0, 2.6, M.porcelain); F(xc - 0.6, xc + 0.6, yc - 0.9, yc + 0.5, 0, 1.3, M.porcelain); }
function tub(x0, x1, y0, y1) { F(x0, x1, y0, y1, 0, 1.8, M.porcelain); F(x0 + 0.3, x1 - 0.3, y0 + 0.3, y1 - 0.3, 1.5, 1.82, M.water); }

// Primary closet: shelving on side and front walls
F(0.5, 2.0, 15.0, 24.4, 0, 7, M.shelf); F(10.4, 11.9, 15.0, 24.4, 0, 7, M.shelf); F(4.4, 8.1, 14.6, 16.4, 0, 3.0, M.cabinet);
// Primary bath: dual vanities on the left wall, freestanding tub, walk-in shower, WC
counter(0.6, 2.6, 31.0, 38.6); F(1.0, 2.2, 32.2, 33.6, 3.0, 3.05, M.porcelain); F(1.0, 2.2, 36.0, 37.4, 3.0, 3.05, M.porcelain);
F(4.0, 6.8, 30.0, 35.2, 0, 1.9, M.porcelain); F(4.3, 6.5, 30.5, 34.7, 1.6, 1.92, M.water);
F(8.5, 12.3, 35.1, 39.4, 0.1, 0.25, M.quartz); F(8.4, 8.55, 35.1, 39.4, 0.1, 7, M.showerGlass);
toilet(10.5, 32.6);
// Primary bedroom: king facing the rear windows, bench, dresser
bedYb(8.3, 60.0, 7.2, 6.4); F(5.2, 11.4, 51.6, 53.2, 0, 1.5, M.fabric); rug(2.0, 14.6, 48.5, 61.0); F(14.4, 15.9, 56.0, 60.5, 0, 2.6, M.woodDark);
// Lounge / optional study: built-in cabinet & shelves on the west wall, desk + chairs
F(12.7, 14.0, 7.0, 17.6, 0, 7, M.shelf); table(17.2, 22.2, 11.2, 13.8, 2.5); chair(19.7, 10.0, 1.7); chair(19.7, 15.0, 1.7); rug(15.5, 24.8, 8.5, 17.2);
// Entry console
F(33.2, 34.3, 12.0, 15.5, 0, 2.6, M.woodDark);
// Pantry shelving
F(12.8, 14.0, 18.8, 24.6, 0, 7, M.shelf); F(20.8, 22.0, 18.8, 24.6, 0, 7, M.shelf);
// Powder room
counter(22.6, 24.4, 22.6, 24.6); toilet(25.8, 20.0);
// Kitchen: range on the left wall, island 4'-0" x 7'-3", back counter + built-in bar
counter(22.4, 24.8, 29.0, 37.6); F(22.6, 24.6, 32.2, 34.8, 3.0, 3.05, M.cooktop); F(22.4, 23.6, 28.6, 37.8, 5.0, 8.0, M.cabinet);
counter(28.3, 32.3, 29.6, 36.85); F(29.6, 31.0, 32.2, 33.8, 3.0, 3.02, M.metal);   // island 4'-0" x 7'-3"
for (const yy of [30.6, 33.2, 35.8]) F(32.9, 33.7, yy - 0.4, yy + 0.4, 0, 2.5, M.woodDark);
counter(35.4, 39.6, 27.6, 29.2);
// Dining: 8-seat table
table(21.2, 24.8, 47.5, 55.5, 2.5); for (const yy of [48.8, 51.5, 54.2]) { chair(20.2, yy); chair(25.8, yy); }
chair(23.0, 46.5); chair(23.0, 56.5);
// Great room: sofa facing the rear glass, coffee table, side sofa
sofaX(29.0, 37.5, 44.0, 47.0, false); table(30.5, 36.0, 49.0, 51.5, 1.35, M.woodDark, M.woodDark);
sofaY(40.6, 43.6, 47.0, 54.0, true); rug(28.0, 44.0, 43.0, 56.0);
// Utility: washer/dryer side by side
F(41.2, 43.4, 36.0, 37.6, 0, 3.3, M.porcelain); F(43.6, 45.8, 36.0, 37.6, 0, 3.3, M.porcelain);
// Mudroom bench
F(40.4, 42.0, 23.0, 28.6, 0, 1.5, M.woodDark); F(40.3, 40.6, 23.0, 28.6, 1.5, 5.5, M.cabinet);
// Bedroom #2 and #3
bedY(56.0, 30.4, 6.9, 5.0); rug(52.0, 60.0, 32.0, 39.5);
bedYb(56.0, 62.0, 6.9, 5.0); rug(52.0, 60.0, 52.5, 61.0);
// Baths #2 / #3
counter(49.8, 54.8, 48.0, 49.7); toilet(50.6, 44.2); tub(50.0, 55.0, 45.9, 47.6);
counter(56.2, 61.8, 48.0, 49.7); toilet(61.0, 44.2); tub(55.8, 59.4, 45.8, 48.0);
// Patio seating
sofaX(19.0, 26.0, 67.2, 70.0, true); table(30.0, 35.0, 66.8, 69.8, 2.5); for (const [xx, yy] of [[29.0, 68.3], [36.0, 68.3]]) chair(xx, yy, 1.4, M.woodDark);

// merge everything per (group, material)
const porticoCutMeshes = [];
for (const {mat, geos, group} of ACC.values()) {
  const m = new THREE.Mesh(mergeGeometries(geos, false), mat); m.castShadow = mat !== M.cap && mat !== M.rug && mat !== M.water; m.receiveShadow = true; group.add(m);
  if (mat === M.portico) porticoCutMeshes.push(m);
  geos.forEach(g => g.dispose());
}
// Room labels (HTML). Dimensions only where Plan 7030 states them.
const ROOMS = [
  ['Primary Closet', 6.1, 19.8, `12'-7" wide`, 1], ['Primary Bath', 5.2, 30.0], ['Primary Bedroom', 8.0, 50.0, `16'-7" wide`],
  ['Lounge / Optional Study', 20.0, 12.6, `12'-10" × 12'-9"`], ['Entry', 31.0, 13.5, `5'-3" × 10'-7"`, 1], ['Covered Porch', 31.0, 4.6, `66 sq ft`, 1],
  ['Pantry', 17.2, 21.6, `9'-8½" × 6'-7"`, 1], ['Powder', 25.0, 22.0, `6'-2" wide`, 1], ['Kitchen', 31.5, 33.0],
  ['Dining', 23.0, 50.5], ['Great Room', 35.5, 50.5, `29'-3½" wide · vaulted`],
  ['Mudroom', 43.8, 25.6, `5'-8" × 9'-7"`, 1], ['Utility', 43.8, 33.5, `9'-5¾" × 7'-4"`, 1],
  ['Bedroom #2', 56.0, 36.0, `13' × 14'`], ['Bath #2', 52.4, 46.4, '', 1], ['Bath #3', 59.0, 46.4, '', 1], ['Bedroom #3', 56.0, 56.5, `11' × 14'`],
  ['Covered Patio', 30.7, 67.3, `28'-10" × 8'-6½" · 307 sq ft`],
  ['3-Car Garage', 52.0, 16.0, `34'-2" wide · 909 sq ft`],
];
const labelBox = document.createElement('div'); labelBox.id = 'roomlabels'; document.body.appendChild(labelBox);
const LBL = ROOMS.map(([name, x, y, dims = '', small = 0]) => {
  const el = document.createElement('div'); el.className = 'lbl' + (small ? ' sm' : ''); el.innerHTML = `<b>${name}</b>${dims ? `<span>${dims}</span>` : ''}`;
  labelBox.appendChild(el); return {el, p: new THREE.Vector3(W(x), 1.2, Zp(y))};
});

// ---------- site ----------
const site = new THREE.Group(); scene.add(site);
{ const g = new THREE.PlaneGeometry(700, 700); g.rotateX(-Math.PI / 2); const m = add(planarUV(g), M.lawn, site, false); m.position.y = -0.02; }
function flat(poly, y, mat, parent = site) {
  const s = new THREE.Shape(); poly.forEach(([x, yy], i) => i ? s.lineTo(W(x), -Zp(yy)) : s.moveTo(W(x), -Zp(yy)));
  const g = new THREE.ShapeGeometry(s, 8); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return add(planarUV(g), mat, parent, false);
}
// Driveway in front of the 3-car garage (as in the Lot 16 renderings), widening toward the street
flat([[GDR - 0.6, GPF], [XR + 0.4, GPF], [XR + 1.5, -10], [XR + 3, -36], [36.5, -36], [35.5, -10], [GDR - 0.6, -3]], 0.03, M.concrete);
flat([[GD2A - 0.2, GPF - 0.05], [GD2B + 0.2, GPF - 0.05], [GD2B + 0.2, GD2], [GD2A - 0.2, GD2]], 0.035, M.concrete);
flat([[GD1A - 0.2, GPF - 0.05], [GD1B + 0.2, GPF - 0.05], [GD1B + 0.2, GD1], [GD1A - 0.2, GD1]], 0.035, M.concrete);
// Walk from the portico to the driveway
flat([[28.6, -0.9], [34.0, -0.9], [35.6, -4.5], [36.2, -9.0], [GDR, -9.0], [GDR, -4.0], [35.4, -3.6], [34.6, -0.9]], 0.04, M.walk);
flat([[-200, -36], [250, -36], [250, -40], [-200, -40]], 0.04, M.walk);   // public sidewalk
flat([[-200, -42], [250, -42], [250, -66], [-200, -66]], 0.02, M.asphalt); // street
// Planting beds (mulch) along the front, as in the renderings
flat([[-1.5, LWF + 0.3], [LNL, LWF + 0.3], [LNL, LNF + 0.3], [PCL[0] - 0.3, LNF + 0.3], [PCL[0] - 0.3, -0.6], [PCL[0] - 0.3, -4.2], [-1.5, -4.2]], 0.035, M.mulch);
flat([[-4.2, -4.2], [-1.5, -4.2], [-1.5, REAR + 1], [-4.2, REAR + 1]], 0.035, M.mulch);
flat([[XR + 0.3, GPF - 0.2], [XR + 3.0, GPF - 0.2], [XR + 3.0, REAR + 1], [XR + 0.3, REAR + 1]], 0.035, M.mulch);
if (Q.get('shrubs') !== '0') {
  const geo = new THREE.IcosahedronGeometry(1, 2);
  const spots = [];
  for (let x = -0.4; x < 25.4; x += 2.3) spots.push([x, -2.6 - rnd() * 0.4, 0.65 + rnd() * 0.3]);
  for (let y = LWF + 1.5; y < REAR; y += 3.0) spots.push([-2.8, y, 0.7 + rnd() * 0.2]);
  for (let x = 1.0; x < 12.0; x += 2.6) spots.push([x, LWF - 1.4, 0.6 + rnd() * 0.2]);
  for (let x = 13.4; x < 25.8; x += 2.4) if (x < 16.0 || x > 22.4) spots.push([x, LNF - 1.4, 0.6 + rnd() * 0.2]);
  const im = new THREE.InstancedMesh(geo, M.shrub, spots.length); const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color();
  const greens = ['#4b6b3a', '#566f3c', '#435f33', '#5d7640'];
  spots.forEach(([x, y, r], i) => { mx.compose(new THREE.Vector3(W(x), r * 0.75, Zp(y)), q.setFromEuler(new THREE.Euler(0, rnd() * 3, 0)), new THREE.Vector3(r, r * 0.8, r)); im.setMatrixAt(i, mx); im.setColorAt(i, col.set(greens[i % 4])); });
  im.castShadow = true; im.receiveShadow = true; site.add(im);
  // ornamental grasses / blooms
  const bg = new THREE.IcosahedronGeometry(0.15, 0), blooms = [];
  for (const [x, y, r] of spots) for (let k = 0; k < 7; k++) { const a = rnd() * 6.283, e = 0.2 + rnd() * 1.1; blooms.push([x + Math.cos(a) * Math.cos(e) * r * 0.95, r * 0.75 + Math.sin(e) * r * 0.82, y + Math.sin(a) * Math.cos(e) * r * 0.95]); }
  const bm = new THREE.InstancedMesh(bg, new THREE.MeshStandardMaterial({color: '#ffffff', roughness: 0.8}), blooms.length);
  const bc = ['#d9c3d6', '#c9a9cf', '#e6d8ea', '#b99ac4', '#f1e6c8', '#d8b4cf'];
  blooms.forEach(([x, h, y], i) => { mx.compose(new THREE.Vector3(W(x), h, Zp(y)), q.identity(), new THREE.Vector3(1, 0.8, 1).multiplyScalar(0.8 + rnd() * 0.7)); bm.setMatrixAt(i, mx); bm.setColorAt(i, col.set(bc[(rnd() * bc.length) | 0])); });
  site.add(bm);
  // tall narrow evergreens by the portico columns and the lounge corner (Lot 16 renderings)
  const cones = [[PCL[0] - 1.3, -1.6, 1.0], [PCR[1] + 0.0, -2.2, 0.75], [LNL - 0.2, LNF - 1.8, 0.9], [1.0, LWF - 1.6, 0.85]];
  const cone = new THREE.InstancedMesh(new THREE.ConeGeometry(0.8, 4.4, 10), M.shrub, cones.length);
  cones.forEach(([x, y, sc], i) => { mx.compose(new THREE.Vector3(W(x), 2.2 * sc, Zp(y)), q.identity(), new THREE.Vector3(sc, sc, sc)); cone.setMatrixAt(i, mx); cone.setColorAt(i, col.set('#2f4f2a')); });
  cone.castShadow = true; site.add(cone);
}
// Black metal side fences along the lot lines (Lot 16 renderings)
if (Q.get('fence') !== '0') {
  const fm = new THREE.MeshStandardMaterial({color: '#141516', roughness: 0.5, metalness: 0.4});
  const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), ps = [], len = 100, y0 = 2;
  for (const fx of [-7, 76]) for (let y = y0; y <= y0 + len; y += 0.45) ps.push([fx, y]);
  const pk = new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 4.4, 0.07), fm, ps.length);
  ps.forEach(([x, y], i) => { mx.compose(new THREE.Vector3(W(x), 2.2, Zp(y)), q.identity(), new THREE.Vector3(1, 1, 1)); pk.setMatrixAt(i, mx); });
  pk.castShadow = true; site.add(pk);
  for (const fx of [-7, 76]) for (const hh of [0.4, 2.0, 4.3]) { const r = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, len), fm); r.position.set(W(fx), hh, Zp(y0 + len / 2)); site.add(r); }
}
// Soft contact shadow under the house
{
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const sc = 256 / 110; g.translate(256 / 2 - CX * sc, 256 / 2 - CZ * sc);
  g.shadowColor = 'rgba(0,0,0,0.55)'; g.shadowBlur = 14; g.fillStyle = 'rgba(0,0,0,0.55)';
  for (const [x0, x1, y0, y1] of [[0, PBW, LWF, REAR], [LNL, 34.6, LNF, REAR], [34.6, XR, GPF, REAR], [PCL[0], PCR[1], 0, PORCHB], [14.6, 46.9, REAR, PATB]]) g.fillRect(x0 * sc, y0 * sc, (x1 - x0) * sc, (y1 - y0) * sc);
  const t = new THREE.CanvasTexture(c);
  const pg = new THREE.PlaneGeometry(110, 110); pg.rotateX(-Math.PI / 2); pg.translate(0, 0.05, 0);
  const m = new THREE.Mesh(pg, new THREE.MeshBasicMaterial({map: t, transparent: true, depthWrite: false, opacity: 0.35})); m.renderOrder = 1; site.add(m);
}
// ---------- sky + lighting ----------
const skyU = {top: {value: new THREE.Color()}, mid: {value: new THREE.Color()}, hor: {value: new THREE.Color()}, sunDir: {value: new THREE.Vector3()}, sunCol: {value: new THREE.Color()}, cloudCol: {value: new THREE.Color('#ffffff')}, cloud: {value: 0.85}};
const sky = new THREE.Mesh(new THREE.SphereGeometry(800, 32, 16), new THREE.ShaderMaterial({
  side: THREE.BackSide, depthWrite: false, uniforms: skyU,
  vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
  fragmentShader: `varying vec3 vP; uniform vec3 top, mid, hor, sunCol, sunDir, cloudCol;
  uniform float cloud;
  float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float nz(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(hsh(i), hsh(i+vec2(1,0)), f.x), mix(hsh(i+vec2(0,1)), hsh(i+vec2(1,1)), f.x), f.y); }
  float fbm(vec2 p){ float v = 0., a = .5; for (int i = 0; i < 5; i++){ v += a*nz(p); p *= 2.03; a *= .5; } return v; }
  void main(){ float h = max(vP.y, 0.0); vec3 c = mix(hor, mid, smoothstep(0.0, 0.18, h)); c = mix(c, top, smoothstep(0.15, 0.7, h));
  float s = max(dot(normalize(vP), normalize(sunDir)), 0.0); c += sunCol * (pow(s, 6.0) * 0.35 + pow(s, 400.0) * 1.5);
  if (vP.y > 0.02) { vec2 uv = vP.xz / (vP.y + 0.12) * 1.6; float cl = smoothstep(0.52, 0.85, fbm(uv + vec2(3.1, 7.7))); c = mix(c, cloudCol, cl * cloud * smoothstep(0.02, 0.25, vP.y)); }
  if (vP.y < 0.0) c = hor * 0.85; gl_FragColor = vec4(c, 1.0);
  #include <colorspace_fragment>
  }`
}));
sky.renderOrder = -1; scene.add(sky);
const hemi = new THREE.HemisphereLight('#d6e6ff', '#5e5a44', 1.0); scene.add(hemi);
const sun = new THREE.DirectionalLight('#fff1dc', 3.2); sun.castShadow = true;
sun.shadow.mapSize.set(mobile ? 2048 : 4096, mobile ? 2048 : 4096);
Object.assign(sun.shadow.camera, {left: -70, right: 70, top: 70, bottom: -70, near: 10, far: 400});
sun.shadow.bias = -0.0003; sun.shadow.normalBias = 0.04; sun.shadow.radius = 3;
scene.add(sun); scene.add(sun.target);
const fill = new THREE.DirectionalLight('#cfe0f5', 0.5); fill.position.set(90, 40, -60); scene.add(fill);
const pts = [];
const pmrem = new THREE.PMREMGenerator(renderer);
let envRT = null;
function bakeEnv() {
  const es = new THREE.Scene(); const s2 = sky.clone(); s2.material = sky.material; es.add(s2);
  const gnd = new THREE.Mesh(new THREE.CircleGeometry(700, 32), new THREE.MeshBasicMaterial({color: isDusk ? '#26301f' : '#8a9a78'})); gnd.rotation.x = -Math.PI / 2; gnd.position.y = -5; es.add(gnd);
  if (envRT) envRT.dispose(); envRT = pmrem.fromScene(es, 0.02, 1, 2000); scene.environment = envRT.texture;
}
let isDusk = false, hemiBase = 1, sunBase = 3;
function setMode(dusk) {
  isDusk = dusk; document.getElementById('dusk').setAttribute('aria-pressed', String(dusk));
  if (!dusk) {
    skyU.top.value.set('#3f7cc4'); skyU.mid.value.set('#8db7e3'); skyU.hor.value.set('#dfe9f0'); skyU.sunCol.value.set('#fff2d0'); skyU.cloudCol.value.set('#f4f6f8');
    sun.position.set(-70, 95, 110); sun.color.set('#fff1dc'); sun.intensity = 3.0;
    hemi.intensity = 0.9; hemi.color.set('#d6e6ff'); fill.intensity = 0.45; renderer.toneMappingExposure = 1.0;
renderer.localClippingEnabled = true;
    M.glass.emissive.set('#000'); M.door.emissive.set('#000'); M.mgd2.emissive.set('#000'); M.mgd1.emissive.set('#000'); M.entry.emissive.set('#000');
    M.lampGlass.emissive.set('#000'); M.porchCeil.emissive.set('#000'); M.wash.opacity = 0; M.can.color.set('#f2ead8');
    scene.environmentIntensity = 0.55; M.roof.emissive.set('#000');
  } else {
    skyU.top.value.set('#14295a'); skyU.mid.value.set('#4f6fa8'); skyU.hor.value.set('#f0a56a'); skyU.sunCol.value.set('#ff9a50'); skyU.cloudCol.value.set('#f2a77a');
    sun.position.set(-60, 14, -120); sun.color.set('#ffb07a'); sun.intensity = 0.55;
    hemi.intensity = 1.0; hemi.color.set('#7f95cf'); fill.intensity = 0.15; renderer.toneMappingExposure = 1.05;
    M.glass.emissive.set('#ffbe78'); M.glass.emissiveIntensity = 1.1; M.door.emissive.set('#ffcf8a'); M.mgd2.emissive.set('#ffffff'); M.mgd1.emissive.set('#ffffff'); M.entry.emissive.set('#ffcf8a');
    M.mgd2.emissiveIntensity = M.mgd1.emissiveIntensity = 0.8;
    M.lampGlass.emissive.set('#ffb35a'); M.lampGlass.emissiveIntensity = 2.2; M.porchCeil.emissive.set('#ffcf8f'); M.porchCeil.emissiveIntensity = 0.35;
    M.wash.opacity = 0.62; M.can.color.set('#fff1d0');
    scene.environmentIntensity = 0.7; M.roof.emissive.set('#2a2f3c');
  }
  skyU.sunDir.value.copy(sun.position).normalize(); hemiBase = hemi.intensity; sunBase = sun.intensity; lastRoofT = -1;
  pts.forEach(p => p.visible = dusk);
  bakeEnv();
}
// a handful of warm point lights for dusk (subset of fixture positions to stay fast on phones)
duskLights.filter((_, i) => i % 2 === 0).slice(0, mobile ? 6 : 12).forEach(p => { const l = new THREE.PointLight('#ffc27a', 9, 16, 1.6); l.position.copy(p); l.visible = false; scene.add(l); pts.push(l); });

// ---------- exterior finish (Lot 16 preliminary renderings) ----------
M.portico = M.stoneL;
const FIN = {
  light: {label: 'Light stone', portico: () => M.stoneL, body: '#ffffff'},
  white: {label: 'All-white', portico: () => M.trimStucco, body: '#ffffff'},
  dark: {label: 'Dark stone', portico: () => M.stoneD, body: '#ffffff'},
};
const FIN_ORDER = ['light', 'white', 'dark'];
let finish = 'light';
const finBtn = document.getElementById('finish');
function setFinish(name) {
  if (!FIN[name]) name = 'light';
  finish = name; const f = FIN[name];
  const pm = f.portico();
  for (const m of porticoParts) m.material = pm;
  for (const m of porticoCutMeshes) m.material = pm;
  finBtn.textContent = f.label; finBtn.dataset.finish = name;
}
finBtn.onclick = () => setFinish(FIN_ORDER[(FIN_ORDER.indexOf(finish) + 1) % FIN_ORDER.length]);

// ---------- views ----------
const VIEWS = mobile ? {
  threeq: [[-32, 12, 200], [4, 8, 10]], front: [[2, 9, 180], [2, 9, 18]], aerial: [[-120, 150, 170], [4, 0, 6]], rear: [[60, 16, -165], [0, 6, 4]], interior: [[-43, 178, 119], [2, 0, 2]], interiorR: [[75, 120, 120], [2, -2, 2]], top: [[0, 178, -1.4], [0, 0, -1.5]], plan: [[0, 250, -1.4], [0, 0, -1.5]]
} : {
  threeq: [[-22, 5.5, 100], [8, 8.5, 20]], front: [[2, 6, 104], [2, 9, 20]], aerial: [[-92, 98, 118], [4, 0, 6]], rear: [[40, 12, -92], [0, 6, 0]], interior: [[-46, 90, 82], [4, -4, 2]], interiorR: [[62, 62, 78], [2, -4, 4]], top: [[0, 142, 2.6], [0, 0, 2.5]], plan: [[0, 250, 2.6], [0, 0, 2.5]]
};
let tween = null;
function view(name, instant = false) {
  const [p, t] = VIEWS[name];
  document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === name)));
  if (instant) { camera.position.set(...p); controls.target.set(...t); controls.update(); tween = null; }
  else tween = {f: camera.position.clone(), to: new THREE.Vector3(...p), ft: controls.target.clone(), tt: new THREE.Vector3(...t), k: 0};
}
controls.addEventListener('start', () => { tween = null; document.querySelectorAll('[data-view]').forEach(b => b.setAttribute('aria-pressed', 'false')); });
document.querySelectorAll('[data-view]').forEach(b => b.onclick = () => view(roofOff && b.dataset.view === 'aerial' ? 'interior' : b.dataset.view));
document.getElementById('reset').onclick = () => { if (roofOff) setRoof(false); view('threeq'); };
// ---------- roof-off dollhouse ----------
let roofOff = false, roofT = 0, labelsOn = Q.get('labels') !== '0';
const roofBtn = document.getElementById('roof'), lblBtn = document.getElementById('labels');
function setRoof(off, instant = false) {
  roofOff = off; roofBtn.setAttribute('aria-pressed', String(off)); roofBtn.textContent = off ? 'Show roof' : 'Remove roof';
  lblBtn.hidden = !off; document.body.classList.toggle('roofoff', off);
  if (instant) roofT = off ? 1 : 0;
  if (off) view('interior', instant); else if (!instant) view('threeq');
}
function setLabels(on) { labelsOn = on; lblBtn.setAttribute('aria-pressed', String(on)); document.body.classList.toggle('labels-on', on); }
roofBtn.onclick = () => setRoof(!roofOff); lblBtn.onclick = () => setLabels(!labelsOn);
const ease = (k) => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
let lastRoofT = -1;
function applyRoof() {
  if (roofT === lastRoofT) return; lastRoofT = roofT;
  const e = ease(roofT), on = roofT === 0;
  mass.visible = on; cutaway.visible = !on;
  roofG.visible = roofT < 1; roofG.position.y = e * 30;
  const op = 1 - sstep(0.05, 0.75, e);
  for (const k of ROOFMATS) { const m = M[k]; const tr = op < 0.999; if (m.transparent !== tr) { m.transparent = tr; m.needsUpdate = true; } m.opacity = op; }
  M.wash.userData.k = op;
  cutPlane.constant = on ? 1000 : THREE.MathUtils.lerp(PE + 2, CUT, sstep(0.0, 0.8, e));
  for (const cg of [capG]) { cg.visible = cutPlane.constant <= 9.4; cg.position.y = cutPlane.constant + 0.01; }
  hemi.intensity = hemiBase * (1 + 0.6 * e); sun.intensity = sunBase * (1 - 0.4 * e);
}
document.getElementById('dusk').onclick = () => setMode(!isDusk);

setFinish(Q.get('finish') || 'light');
setMode(Q.get('mode') === 'dusk');
setLabels(labelsOn);
view(Q.get('view') && VIEWS[Q.get('view')] ? Q.get('view') : 'threeq', true);
if (Q.get('roof') === 'off') { setRoof(true, true); if (Q.get('view')) view(Q.get('view'), true); }

const clock = new THREE.Clock();
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  if (tween) { tween.k = Math.min(1, tween.k + dt * 1.2); const e = tween.k < 0.5 ? 2 * tween.k * tween.k : 1 - Math.pow(-2 * tween.k + 2, 2) / 2;
    camera.position.lerpVectors(tween.f, tween.to, e); controls.target.lerpVectors(tween.ft, tween.tt, e); if (tween.k === 1) tween = null; }
  const goal = roofOff ? 1 : 0;
  if (roofT !== goal) roofT = goal > roofT ? Math.min(1, roofT + dt / 1.5) : Math.max(0, roofT - dt / 1.2);
  applyRoof();
  const wk = M.wash.userData.k ?? 1; M.wash.opacity = (isDusk ? 0.62 : 0) * wk;
  controls.update(); renderer.render(scene, camera);
  const elev = (camera.position.y - controls.target.y) / camera.position.distanceTo(controls.target);
  document.body.style.setProperty('--lblop', String(sstep(0.8, 1, roofT) * sstep(0.42, 0.6, elev)));
  if (roofT > 0.8 && labelsOn && elev > 0.42) {
    const hw = innerWidth / 2, hh = innerHeight / 2, v = new THREE.Vector3();
    for (const l of LBL) { v.copy(l.p).project(camera); const vis = v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1 && !l.el.dataset.off;
      l.el.style.display = vis ? '' : 'none'; if (vis) l.el.style.transform = `translate3d(${(v.x * hw + hw).toFixed(1)}px,${(-v.y * hh + hh).toFixed(1)}px,0) translate(-50%,-50%)`; }
  }
}
renderer.setAnimationLoop(frame);
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });
requestAnimationFrame(() => requestAnimationFrame(() => { document.getElementById('loading').classList.add('done'); window.__ready = true; }));
window.dauphine = {get drawCalls() { return renderer.info.render.calls; }, view: (n) => view(n, true), setMode, setFinish, setRoof, setLabels, get roofT() { return roofT; }};
