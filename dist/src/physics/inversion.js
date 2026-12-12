// 八峰反演：多起点 Levenberg-Marquardt 最小二乘 (B, θ, φ, D)，E 固定。
import { calc8, D0, GAMMA } from './core.js';

// 4x4 高斯消元解 (JᵀJ + λI)δ = -Jᵀr
function solve4(A, b) {
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < 4; col++) {
    let piv = col;
    for (let r = col + 1; r < 4; r++) if (Math.abs(M[r][col]) > Math.abs(M[piv][col])) piv = r;
    if (Math.abs(M[piv][col]) < 1e-14) return null;
    [M[col], M[piv]] = [M[piv], M[col]];
    for (let r = 0; r < 4; r++) {
      if (r === col) continue;
      const f = M[r][col] / M[col][col];
      for (let c = col; c < 5; c++) M[r][c] -= f * M[col][c];
    }
  }
  return [0, 1, 2, 3].map(i => M[i][4] / M[i][i]);
}

function residuals(p, targets) {
  const calc = calc8(p[0], p[1], p[2], p[3]);
  return calc.map((c, i) => c - targets[i]);
}

function sumSq(r) { return r.reduce((s, v) => s + v * v, 0); }

function lmSolve(targets, seed) {
  let p = [...seed];
  let r = residuals(p, targets);
  let cost = sumSq(r);
  let lambda = 1e-3;
  const BOUNDS = [[0, 50], [0, Math.PI], [-Math.PI, Math.PI], [2850, 2890]];
  const clamp = (v, [lo, hi]) => Math.max(lo, Math.min(hi, v));

  for (let iter = 0; iter < 100; iter++) {
    // 数值雅可比（中心差分）
    const J = [];
    for (let j = 0; j < 4; j++) {
      const h = Math.max(1e-6, Math.abs(p[j]) * 1e-6);
      const pp = [...p], pm = [...p];
      pp[j] += h; pm[j] -= h;
      const rp = residuals(pp, targets), rm = residuals(pm, targets);
      J.push(rp.map((v, i) => (v - rm[i]) / (2 * h)));
    }
    // JᵀJ 与 Jᵀr
    const JTJ = Array.from({ length: 4 }, () => [0, 0, 0, 0]);
    const JTr = [0, 0, 0, 0];
    for (let i = 0; i < 4; i++) {
      for (let j = 0; j < 4; j++) {
        JTJ[i][j] = J[i].reduce((s, v, k) => s + v * J[j][k], 0);
      }
      JTr[i] = J[i].reduce((s, v, k) => s + v * r[k], 0);
    }
    const A = JTJ.map((row, i) => row.map((v, j) => v + (i === j ? lambda : 0)));
    const delta = solve4(A, JTr.map(v => -v));
    if (!delta) return null;
    const pNew = p.map((v, j) => clamp(v + delta[j], BOUNDS[j]));
    const costNew = sumSq(residuals(pNew, targets));
    if (costNew < cost) {
      const rel = (cost - costNew) / (cost + 1e-30);
      p = pNew; cost = costNew; lambda = Math.max(1e-9, lambda * 0.3);
      r = residuals(p, targets);
      if (rel < 1e-12) break;
    } else {
      lambda *= 5;
      if (lambda > 1e9) break;
    }
  }
  return { p, cost };
}

/**
 * 八峰反演磁场。
 * @param {number[]} peaksMhz 8 个共振峰频率 (MHz, 顺序任意)
 * @returns {{B_mT:number, theta_deg:number, phi_deg:number, D_MHz:number,
 *            Bx_mT:number, By_mT:number, Bz_mT:number, rms_MHz:number}}
 */
export function invertField(peaksMhz) {
  const targets = [...peaksMhz].map(Number).sort((a, b) => a - b);
  if (targets.length !== 8 || targets.some(v => !isFinite(v))) {
    throw new Error('需要 8 个有效频率数值');
  }
  const span = targets[7] - targets[0];
  const bEst = Math.min(45, Math.max(0.02, span / (2 * GAMMA)));

  // 丰富多起点：B 缩放 × 极角 × 方位角，覆盖小磁场与近垂直等病态情形
  const seeds = [];
  for (const bMul of [0.5, 1.0, 2.0]) {
    for (const thDeg of [20, 35, 54.7, 75, 90]) {
      for (let phDeg = 0; phDeg < 360; phDeg += 30) {
        seeds.push([bEst * bMul, thDeg * Math.PI / 180, phDeg * Math.PI / 180, D0]);
      }
    }
  }
  let best = null;
  for (const s of seeds) {
    const res = lmSolve(targets, s);
    if (res && (!best || res.cost < best.cost)) best = res;
  }
  if (!best) throw new Error('求解失败，请检查输入数据');

  const [B, th, ph, D] = best.p;
  const rms = Math.sqrt(best.cost / 8);
  return {
    B_mT: B,
    theta_deg: th * 180 / Math.PI,
    phi_deg: ((ph * 180 / Math.PI) % 360 + 360) % 360,
    D_MHz: D,
    Bx_mT: B * Math.sin(th) * Math.cos(ph),
    By_mT: B * Math.sin(th) * Math.sin(ph),
    Bz_mT: B * Math.cos(th),
    rms_MHz: rms,
  };
}
