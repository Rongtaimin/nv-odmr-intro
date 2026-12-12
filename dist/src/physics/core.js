// NV 色心正向物理模型：常量、轴向与共振峰计算。
// H = D·Sz² + E·(Sx²−Sy²) + γB·S，对 4 个 NV 轴向分别对角化。

export const D0 = 2870.0;          // 零场劈裂 (MHz)
export const E_STRAIN = 4.0;       // 横向应变 (MHz)
export const GAMMA = 28.02495;     // 旋磁比 (MHz/mT)
const SQ2 = Math.SQRT2;

// 3x3 Hermitian 本征值（解析三次方程法，已与 numpy 逐位核对）
function eig3(a, b, f, cRe, cIm, dRe, dIm, eRe, eIm) {
  const cc = cRe * cRe + cIm * cIm, dd = dRe * dRe + dIm * dIm, ee = eRe * eRe + eIm * eIm;
  const e1 = a + b + f;
  const trH2 = a * a + b * b + f * f + 2 * (cc + dd + ee);
  const e2 = (e1 * e1 - trH2) / 2;
  const M11 = b * f - ee;
  const m12re = cRe * f - (eRe * dRe + eIm * dIm);
  const m12im = -cIm * f - (eIm * dRe - eRe * dIm);
  const m13re = (cRe * eRe - cIm * eIm) - b * dRe;
  const m13im = -(cRe * eIm + cIm * eRe) + b * dIm;
  const e3 = a * M11 - (cRe * m12re - cIm * m12im) + (dRe * m13re - dIm * m13im);
  const p = e2 - e1 * e1 / 3;
  const q = -2 * e1 * e1 * e1 / 27 + e1 * e2 / 3 - e3;
  const m = 2 * Math.sqrt(-p / 3);
  const arg = Math.max(-1, Math.min(1, (3 * q) / (2 * p) * Math.sqrt(-3 / p)));
  const t = Math.acos(arg);
  const r = [];
  for (let k = 0; k < 3; k++) r.push(m * Math.cos((t - 2 * Math.PI * k) / 3) + e1 / 3);
  return r.sort((x, y) => x - y);
}

function nvEigen(Bx, By, Bz, D = D0, E = E_STRAIN) {
  return eig3(D + GAMMA * Bz, 0, D - GAMMA * Bz,
    GAMMA * Bx / SQ2, -GAMMA * By / SQ2,
    E, 0,
    GAMMA * Bx / SQ2, -GAMMA * By / SQ2);
}

export const NV_AXES = [[1, 1, 1], [-1, -1, 1], [-1, 1, -1], [1, -1, -1]]
  .map(v => { const n = Math.hypot(...v); return v.map(x => x / n); });

const dot3 = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];

// 每个 NV 轴一对峰；返回 [{freqLo, freqHi, bParallel}, ...]
export function calcPeaks(B, thDeg, phDeg, D = D0) {
  const th = thDeg * Math.PI / 180, ph = phDeg * Math.PI / 180;
  const Bv = [B * Math.sin(th) * Math.cos(ph), B * Math.sin(th) * Math.sin(ph), B * Math.cos(th)];
  return NV_AXES.map((z, i) => {
    let x = [-z[1], z[0], 0];
    const nx = Math.hypot(...x);
    if (nx < 1e-12) x = [1, 0, 0]; else x = x.map(v => v / nx);
    const y = [z[1] * x[2] - z[2] * x[1], z[2] * x[0] - z[0] * x[2], z[0] * x[1] - z[1] * x[0]];
    const ev = nvEigen(dot3(Bv, x), dot3(Bv, y), dot3(Bv, z), D);
    return { axis: i, bParallel: dot3(Bv, z), freqLo: ev[1] - ev[0], freqHi: ev[2] - ev[0] };
  });
}

// 单条 NV 轴：磁场与该轴夹角为 thDeg，返回两个 ESR 跃迁频率 (MHz)。
export function calcSingleAxisPeaks(B, thDeg, D = D0) {
  const th = thDeg * Math.PI / 180;
  const ev = nvEigen(B * Math.sin(th), 0, B * Math.cos(th), D, 0);
  return { freqLo: ev[1] - ev[0], freqHi: ev[2] - ev[0] };
}

// 8 个峰（升序），供反演残差使用
export function calc8(B, thRad, phRad, D) {
  const rows = calcPeaks(B, thRad * 180 / Math.PI, phRad * 180 / Math.PI, D);
  const f = [];
  rows.forEach(r => { f.push(r.freqLo, r.freqHi); });
  return f.sort((a, b) => a - b);
}
