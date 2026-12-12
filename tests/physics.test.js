import test from 'node:test';
import assert from 'node:assert/strict';
import { calcPeaks, calcSingleAxisPeaks } from '../src/physics/core.js';
import { invertField } from '../src/physics/inversion.js';
import * as compatibleApi from '../src/physics.js';

const referenceRows = [
  { axis: 0, bParallel: 2.9150635094610973, freqLo: 2788.4130219241697, freqHi: 2951.999294223183 },
  { axis: 1, bParallel: -1.183012701892219, freqLo: 2839.833303522023, freqHi: 2906.4104618264832 },
  { axis: 2, bParallel: -1.4150635094610973, freqLo: 2832.934613389049, freqHi: 2912.8011091611556 },
  { axis: 3, bParallel: -0.3169872981077808, freqLo: 2863.63007365372, freqHi: 2883.665870127947 },
];

test('正向八峰计算保持基准结果', () => {
  assert.deepEqual(calcPeaks(3, 60, 30), referenceRows);
  assert.deepEqual(calcSingleAxisPeaks(12.5, 45), {
    freqLo: 2655.0456885083076,
    freqHi: 3149.0893468140066,
  });
});

test('八峰反演恢复磁场大小与方向', () => {
  const peaks = referenceRows.flatMap(row => [row.freqLo, row.freqHi]);
  const result = invertField(peaks);
  assert.ok(Math.abs(result.B_mT - 3) < 1e-9);
  assert.ok(Math.abs(result.theta_deg - 60) < 1e-9);
  assert.ok(Math.abs(result.phi_deg - 30) < 1e-9);
  assert.ok(result.rms_MHz < 1e-9);
});

test('原 physics.js 导入路径继续暴露同一套 API', () => {
  assert.equal(compatibleApi.calcPeaks, calcPeaks);
  assert.equal(compatibleApi.calcSingleAxisPeaks, calcSingleAxisPeaks);
  assert.equal(compatibleApi.invertField, invertField);
});
