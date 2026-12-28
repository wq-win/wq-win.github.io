# Neighborhood walkthrough / 街区漫游
The scene, textures and measurements are entirely fictional. Units are metres; the first 10 buildings maintain identical coordinates and dimensions in the 18-building expansion.
Rebuild the self-contained HTML with Node 20+:
```sh
cd tools/world-src
npm ci
node build.cjs
```
The checked-in dependency lock pins Three.js 0.170.0 and esbuild 0.24.2. The compiled page includes the Three.js MIT copyright and license notice; an additional copy is in `world/THREE-LICENSE.txt`.
No location permissions, map endpoints or externally fetched assets are used at runtime.

## 场景模拟 V2
步行速度 1.5–20 m/s（步行/跑步/快速），Shift 临时加速，碰撞仍以固定米制小步长检查。四种天气、日期和北京时间可调；太阳月亮的位置采用 SunCalc 1.9.0（BSD-2-Clause），参考位置为虚构示范的 30°N、110°E，不代表任何真实小区。植被、车流、道路标线、路灯和鸟均为程序生成，非实时气象/交通。模型范围和原有楼栋尺寸保持不变。SunCalc 完整许可证嵌入发布 HTML；无外部网络请求。
