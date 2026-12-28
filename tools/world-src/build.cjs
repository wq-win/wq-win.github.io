const fs = require('node:fs');
const path = require('node:path');
const { buildSync } = require('esbuild');
const data = buildSync({entryPoints:[path.join(__dirname,'app.js')],bundle:true,minify:true,format:'iife',write:false}).outputFiles[0].text;
const license = fs.readFileSync(path.join(__dirname,'node_modules/suncalc/LICENSE'),'utf8');
const template = fs.readFileSync(path.join(__dirname,'index.template.txt'),'utf8');
if (template.split('/* BUNDLE */').length !== 2) throw new Error('Bundle placeholder must be unique');
fs.writeFileSync(path.join(__dirname,'../../world/neighborhood.html'),template.replace('/* BUNDLE */', () => '/* '+license+' */\n'+data));
