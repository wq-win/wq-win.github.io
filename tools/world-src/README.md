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
