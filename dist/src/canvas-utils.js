// 教学页画布共享配置；具体图形由各演示模块自行实现。
export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const AXIS_COLORS = ['#e5484d', '#46a758', '#e7a13c', '#5aa9e6']; // 红/绿/琥珀/蓝

export function setupHiDPI(canvas) {
  const dpr = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const w = Math.max(1, Math.round(rect.width));
  const h = Math.max(1, Math.round(rect.height));
  if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
    canvas.width = w * dpr;
    canvas.height = h * dpr;
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return { ctx, w, h };
}
