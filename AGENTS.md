# 局部修改导航

目标：先按任务定位，再只读相关文件；不要默认通读整个仓库。

## 修改任务 → 最小阅读范围

| 要改的内容 | 首选文件 | 仅在涉及对应行为时再读 |
| --- | --- | --- |
| 页面文案、章节结构 | `index.html` / `product.html` / `results.html` 中目标章节 | `styles.css` 中目标选择器 |
| 八峰模拟器滑块、频谱、峰表 | `src/spectrum-simulator.js` | `index.html` 的 `#sim`；`src/physics/core.js` |
| 四面体轴向、拖拽、磁场箭头 | `src/tetra-viewer.js` | `src/canvas-utils.js`；`src/spectrum-simulator.js` 的调用处 |
| 微波亮暗开关与荧光动画 | `src/bright-dark-demo.js` | `index.html` 的 `#odmr`；`styles.css` 的 `.switch` / `.bd-*` |
| 单轴 ESR 曲线与 ODMR 双峰 | `src/esr-split.js` | `index.html` 的 `#eight`；`src/physics/core.js` |
| 旋转参考系 SVG 动画 | `src/rotating-frame.js` | `index.html` 的 `#spin-resonance` |
| 物理常量、NV 轴向、正向峰位 | `src/physics/core.js` | 调用它的单个演示模块 |
| 八峰反演、LM 求解 | `src/physics/inversion.js` | `src/physics/core.js` 的 `calc8` |
| 高清画布、减弱动画偏好、轴颜色 | `src/canvas-utils.js` | 使用对应导出值的模块 |
| 产品切换 | `product.html` 末尾的内联脚本 | `styles.css` 的 `.product-*` / `.moke-*` |

`src/main.js` 只是入口，`src/physics.js` 只是兼容旧导入路径的转发层；修改局部功能时通常都不需要阅读。

## 边界与约定

- 源码在根目录和 `src/`；`dist/` 是构建产物，不要手改，也不要为定位源码而阅读。
- HTML 中的画布和控件 `id` 是 JS 的接口。改名时同步修改对应模块，不要搜索无关页面。
- 正向计算与反演已分离；界面只导入 `physics/core.js`，不要为了改界面阅读反演求解器。
- `nv_spin_widget.html` 和 `rotating_frame_resonance.html` 是独立演示，不属于主站模块链；只有明确修改它们时才阅读。
- 新增浏览器运行文件时，同步加入 `build.js` 的复制清单。

## 验证

```sh
npm test
npm run build
python verify_nv_widget.py
python verify_rotating_frame.py
```

前两条用于主站；后两条只在修改对应独立演示时运行。视觉或交互修改后，用浏览器检查主页面及受影响控件。
