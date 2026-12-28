const fs = require('node:fs'), path = require('node:path');
const {buildSync} = require('esbuild');
const root = path.resolve(__dirname,'../..');
const data = buildSync({entryPoints:[path.join(__dirname,'app.js')],bundle:true,minify:true,format:'esm',external:['./linchuan-data.js'],write:false}).outputFiles[0].text;
const licenses = ['three','suncalc'].map(p=>fs.readFileSync(path.join(__dirname,'node_modules',p,'LICENSE'),'utf8')).join('\n');
fs.writeFileSync(path.join(root,'world/linchuan-app.js'),'/*\n'+licenses+'\n*/\n'+data);
