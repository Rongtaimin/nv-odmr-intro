// 八峰交互模拟器：滑块 → 正向物理模型 → 频谱、四面体与数据表。
import { calcPeaks, D0, GAMMA } from './physics/core.js';
import { AXIS_COLORS, setupHiDPI } from './canvas-utils.js';
import { createTetraViewer } from './tetra-viewer.js';

const sldB = document.getElementById('sldB');
if (sldB) {
  const sldT = document.getElementById('sldT');
  const sldP = document.getElementById('sldP');
  const outB = document.getElementById('outB');
  const outT = document.getElementById('outT');
  const outP = document.getElementById('outP');
  const specEl = document.getElementById('spectrum');
  const simTetraEl = document.getElementById('simTetra');
  const tableBody = document.getElementById('peakTable');
  const simTetra = createTetraViewer(simTetraEl);

  const F_MIN = 2650, F_MAX = 3090;

  function drawSpectrum(rows) {
    const { ctx, w, h } = setupHiDPI(specEl);
    ctx.clearRect(0, 0, w, h);
    const padL = 54, padR = 16, padT = 26, padB = 44;
    const X = f => padL + (f - F_MIN) / (F_MAX - F_MIN) * (w - padL - padR);
    const Y = v => padT + (1 - v) * (h - padT - padB);

    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(padL, padT); ctx.lineTo(padL, h - padB); ctx.lineTo(w - padR, h - padB); ctx.stroke();
    ctx.font = '11px sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let f = 2700; f <= 3050; f += 50) {
      ctx.fillText(String(f), X(f) - 12, h - padB + 16);
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.beginPath(); ctx.moveTo(X(f), padT); ctx.lineTo(X(f), h - padB); ctx.stroke();
    }
    ctx.fillText('微波频率 (MHz)', w / 2 - 38, h - 8);
    ctx.fillText('荧光', 8, padT + 4);

    ctx.strokeStyle = 'rgba(231,161,60,0.5)';
    ctx.setLineDash([5, 4]);
    ctx.beginPath(); ctx.moveTo(X(D0), padT); ctx.lineTo(X(D0), h - padB); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(231,161,60,0.8)';
    ctx.fillText('D=2870', X(D0) - 20, padT - 8);

    const all = [];
    rows.forEach(r => {
      all.push({ f: r.freqLo, c: AXIS_COLORS[r.axis] });
      all.push({ f: r.freqHi, c: AXIS_COLORS[r.axis] });
    });

    ctx.beginPath();
    for (let px = 0; px <= w - padL - padR; px++) {
      const f = F_MIN + px / (w - padL - padR) * (F_MAX - F_MIN);
      let y = 1;
      for (const p of all) {
        const g = 2.2;
        y -= 0.16 * g * g / ((f - p.f) ** 2 + g * g);
      }
      const sy = Y(Math.max(0.05, y));
      px === 0 ? ctx.moveTo(padL + px, sy) : ctx.lineTo(padL + px, sy);
    }
    ctx.strokeStyle = 'rgba(216,210,196,0.9)';
    ctx.lineWidth = 2;
    ctx.stroke();

    for (const p of all) {
      const x = X(p.f);
      ctx.strokeStyle = p.c;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x, h - padB); ctx.lineTo(x, h - padB - 12); ctx.stroke();
    }
  }

  function updateTable(rows) {
    tableBody.innerHTML = rows.map(r => `
      <tr>
        <td><span class="dot" style="background:${AXIS_COLORS[r.axis]}"></span>轴 ${r.axis + 1}</td>
        <td>${(GAMMA * r.bParallel).toFixed(2)}</td>
        <td>${r.freqLo.toFixed(2)}</td>
        <td>${r.freqHi.toFixed(2)}</td>
      </tr>`).join('');
  }

  function update() {
    const B = parseFloat(sldB.value);
    const th = parseFloat(sldT.value);
    const ph = parseFloat(sldP.value);
    outB.textContent = `${B.toFixed(2)} mT`;
    outT.textContent = `${th}°`;
    outP.textContent = `${ph}°`;

    const rows = calcPeaks(B, th, ph);
    drawSpectrum(rows);
    updateTable(rows);

    const thr = th * Math.PI / 180, phr = ph * Math.PI / 180;
    simTetra.draw([B * Math.sin(thr) * Math.cos(phr), B * Math.sin(thr) * Math.sin(phr), B * Math.cos(thr)]);
  }

  [sldB, sldT, sldP].forEach(el => el.addEventListener('input', update));
  simTetraEl.addEventListener('pointermove', () => { if (simTetra.state.dragging) update(); });
  new ResizeObserver(update).observe(specEl);
  new ResizeObserver(update).observe(simTetraEl);
  update();
}
