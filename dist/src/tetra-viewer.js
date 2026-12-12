// 四面体 NV 轴向渲染：仅负责拖拽视角与磁场方向可视化。
import { NV_AXES } from './physics/core.js';
import { AXIS_COLORS, reducedMotion, setupHiDPI } from './canvas-utils.js';

export function createTetraViewer(canvas) {
  const state = { yaw: 0.7, pitch: 0.42, dragging: false, autoSpin: !reducedMotion };

  function project(v, w, h) {
    const cy = Math.cos(state.yaw), sy = Math.sin(state.yaw);
    const cp = Math.cos(state.pitch), sp = Math.sin(state.pitch);
    const x1 = v[0] * cy + v[2] * sy;
    const z1 = -v[0] * sy + v[2] * cy;
    const y1 = v[1] * cp - z1 * sp;
    const z2 = v[1] * sp + z1 * cp;
    const scale = Math.min(w, h) * 0.34;
    const persp = 3.2 / (3.2 - z2);
    return { x: w / 2 + x1 * scale * persp, y: h / 2 - y1 * scale * persp, z: z2 };
  }

  function draw(Bv) {
    const { ctx, w, h } = setupHiDPI(canvas);
    ctx.clearRect(0, 0, w, h);

    const pts = NV_AXES.map(v => project(v, w, h));
    const faces = [[0, 1, 2], [0, 1, 3], [0, 2, 3], [1, 2, 3]];
    const faceDepth = faces.map(f => (pts[f[0]].z + pts[f[1]].z + pts[f[2]].z) / 3);
    const order = faces.map((_, i) => i).sort((a, b) => faceDepth[a] - faceDepth[b]);
    for (const fi of order) {
      const f = faces[fi];
      ctx.beginPath();
      ctx.moveTo(pts[f[0]].x, pts[f[0]].y);
      ctx.lineTo(pts[f[1]].x, pts[f[1]].y);
      ctx.lineTo(pts[f[2]].x, pts[f[2]].y);
      ctx.closePath();
      ctx.fillStyle = 'rgba(255,255,255,0.045)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.14)';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    const c = project([0, 0, 0], w, h);

    pts.forEach((p, i) => {
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(p.x, p.y);
      ctx.strokeStyle = AXIS_COLORS[i];
      ctx.lineWidth = 2.2 + p.z * 0.8;
      ctx.globalAlpha = 0.75 + p.z * 0.25;
      ctx.stroke();
      ctx.globalAlpha = 1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5 + p.z * 1.5, 0, Math.PI * 2);
      ctx.fillStyle = AXIS_COLORS[i];
      ctx.fill();
    });

    ctx.beginPath();
    ctx.arc(c.x, c.y, 4, 0, Math.PI * 2);
    ctx.fillStyle = '#d8d2c4';
    ctx.fill();

    if (Bv) {
      const n = Math.hypot(...Bv);
      if (n > 1e-9) {
        const dir = Bv.map(v => v / n);
        const tip3 = dir.map(v => v * 1.28);
        const tip = project(tip3, w, h);
        ctx.beginPath();
        ctx.moveTo(c.x, c.y);
        ctx.lineTo(tip.x, tip.y);
        ctx.strokeStyle = '#ff5c5c';
        ctx.lineWidth = 3;
        ctx.stroke();
        const perp3 = Math.abs(dir[2]) < 0.9 ? [-dir[1], dir[0], 0] : [1, 0, 0];
        const pn = Math.hypot(...perp3);
        const perp = perp3.map(v => v / pn * 0.12);
        const base3 = tip3.map((v, i) => v - dir[i] * 0.16);
        const w1 = project(base3.map((v, i) => v + perp[i]), w, h);
        const w2 = project(base3.map((v, i) => v - perp[i]), w, h);
        ctx.beginPath();
        ctx.moveTo(tip.x, tip.y);
        ctx.lineTo(w1.x, w1.y);
        ctx.lineTo(w2.x, w2.y);
        ctx.closePath();
        ctx.fillStyle = '#ff5c5c';
        ctx.fill();
        ctx.fillStyle = '#ff8a8a';
        ctx.font = '13px Consolas, monospace';
        ctx.fillText('B', tip.x + 8, tip.y - 6);
      }
    }

    const L = 1.45;
    const lab = [[L, 0, 0, 'x'], [0, L, 0, 'y'], [0, 0, L, 'z']];
    ctx.font = '11px Consolas, monospace';
    for (const [lx, ly, lz, name] of lab) {
      const p = project([lx, ly, lz], w, h);
      ctx.beginPath();
      ctx.moveTo(c.x, c.y);
      ctx.lineTo(p.x, p.y);
      ctx.strokeStyle = 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.fillText(name, p.x + 5, p.y + 4);
    }
  }

  let px = 0, py = 0;
  canvas.addEventListener('pointerdown', e => {
    state.dragging = true; state.autoSpin = false;
    px = e.clientX; py = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!state.dragging) return;
    state.yaw += (e.clientX - px) * 0.012;
    state.pitch = Math.max(-1.4, Math.min(1.4, state.pitch + (e.clientY - py) * 0.012));
    px = e.clientX; py = e.clientY;
  });
  const end = () => { state.dragging = false; };
  canvas.addEventListener('pointerup', end);
  canvas.addEventListener('pointercancel', end);

  return { state, draw };
}
