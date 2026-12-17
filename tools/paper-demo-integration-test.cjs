'use strict';
const fs=require('fs'),path=require('path'),assert=require('assert'),vm=require('vm');
const root=path.resolve(__dirname,'..');
const demos=[['rl','dyna-q','03-dyna','game:rl-dyna',7],['llm','lora','047-lora','game:llm-lora',7],['robot-classic','prm','035-prm','game:classic-prm',9],['robot-learn','promp','008-promp','game:learn-promp',6]];
const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(root,'js/site-config.js'),'utf8'),ctx);vm.runInNewContext(fs.readFileSync(path.join(root,'js/related-data.js'),'utf8'),ctx);
const search=JSON.parse(fs.readFileSync(path.join(root,'data/search-index.json')));
for(const [cat,id,paper,searchid,count] of demos){
 const url=`game/${cat}/${id}.html`,file=path.join(root,url),html=fs.readFileSync(file,'utf8');
 assert(html.includes('viewport'),'responsive viewport');assert(html.includes(`../../${cat}/${paper}.html`),'paper link');
 assert(fs.readFileSync(path.join(root,`game/${cat}/index.html`),'utf8').includes(`href="${id}.html"`),'category entry');
 assert(ctx.window.SITE.demos.some(x=>x.href===url),'site navigation');
 assert.equal(ctx.window.SITE.demos.filter(x=>x.cat===cat).length,count,'category demo count');
 assert(search.some(x=>x.id===searchid&&x.url===url),'search index');
 assert(ctx.window.RELATED_PAPERS[`${cat}:${paper}`].some(x=>x.url===url),'article related demo');
 assert(fs.readFileSync(path.join(root,'sitemap.xml'),'utf8').includes(url),'sitemap');
 for(const m of html.matchAll(/(?:src|href)=["']([^"'#]+)["']/g)){
  const u=m[1];if(/^(https?:|data:|mailto:)/.test(u))continue;
  const dest=u.startsWith('/')?path.join(root,u):path.resolve(path.dirname(file),u.split('?')[0]);
  assert(fs.existsSync(dest),`broken local asset ${url}: ${u}`);
 }
}
assert.equal(ctx.window.SITE.demos.filter(x=>x.cat).length,29,'29 paper demos');
console.log('paper-demo integration: 4 pages, catalogs, article links, search, related maps, assets and 29 total PASS');

// Execute the actual inline controller while controlling animation ticks.
(async()=>{
 const html=fs.readFileSync(path.join(root,'game/robot-learn/domain-rand.html'),'utf8');
 const timers=[], labels=[];const status={textContent:''}, canvas={};
 const inputs=Object.fromEntries(Object.entries({mass:3.4,wind:14,kp:1.2}).map(([id,value])=>
   [id,{value,addEventListener(type,fn){this.input=fn;}}]));
 const run={}, el={c:canvas,status,run,...inputs};
 const ctx2={fillText:(v)=>labels.push(v),arc(){},fill(){},strokeRect(){},lineTo(){},moveTo(){},stroke(){},beginPath(){}};
 const model={SeriesChrome:{mount(){}},window:{matchMedia:()=>({matches:false})},
   document:{getElementById:id=>el[id]},
   DemoKit:{setupCanvas:()=>({ctx:ctx2}),rangeValue:id=>inputs[id].value,
     clamp:(v,a,b)=>Math.min(Math.max(v,a),b),drawPanel(){},roundRect(){},
     strokeLabel(){},pointer:(canvas,event)=>event},
   Math:Object.assign(Object.create(Math),{random:()=>0.5}),
   setTimeout:fn=>timers.push(fn)};
 vm.runInNewContext([...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1],model);
 const settle=async()=>{for(let n=0;timers.length;n++){assert(n<100);timers.shift()();await Promise.resolve();}};
 assert.match(status.textContent,/正在/);
 await settle();assert.match(status.textContent,/红终点距 142 · 绿终点距 87 · 这次绿线更靠近目标/);
 for(const [id,v] of Object.entries({mass:6,wind:0,kp:2.4})){inputs[id].value=v;inputs[id].input();}
 assert.match(status.textContent,/红终点距 11 · 绿终点距 117 · 这次红线更靠近目标/);
 assert.ok(labels.at(-1).includes('红线更靠近目标'));

 run.onclick();canvas.onclick({x:300,y:340});canvas.onclick({x:390,y:280});
 assert.match(status.textContent,/正在/);
 await settle();const latest=status.textContent;
 run.onclick();await settle();assert.equal(status.textContent,latest,'latest tap is the one measured');
 run.onclick();inputs.wind.value=22;inputs.wind.input();const slider=status.textContent, label=labels.at(-1);
 await settle();assert.equal(status.textContent,slider,'old animation must not replace slider result');
 assert.equal(labels.at(-1),label,'old animation must not redraw');
 model.window.matchMedia=()=>({matches:true});
 run.onclick();assert.equal(timers.length,0);assert.match(status.textContent,/红终点距/);
 console.log('Domain randomization UI: both outcomes, latest of rapid taps, slider interruption and reduced motion passed.');
})().catch(e=>{console.error(e);process.exitCode=1});

// The sampling counters and previous highlight belong to the current temperature only.
{
 const html=fs.readFileSync(path.join(root,'game/llm/softmax.html'),'utf8');
 const inline=[...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
 const elements={c:{},temp:{value:'2'},sample:{},status:{textContent:''}};
 const canvas=new Proxy({},{get:(obj,key)=>obj[key]||(()=>{})});
 const globals=vm.createContext({
   document:{getElementById:id=>elements[id]},
   SeriesChrome:{mount(){}},
   DemoKit:{setupCanvas:()=>({ctx:canvas}), rangeValue:id=>Number(elements[id].value)/10, drawPanel(){}, roundRect(){}}
 });
 vm.runInContext(inline,globals);
 elements.sample.onclick();elements.sample.onclick();
 assert.equal(vm.runInContext('hist.reduce((a,b)=>a+b,0)',globals),2);
 assert.ok(elements.status.textContent);
 elements.temp.value='40';elements.temp.oninput();
 assert.equal(vm.runInContext('hist.reduce((a,b)=>a+b,0)',globals),0);
 assert.equal(vm.runInContext('last',globals),-1);
 assert.equal(elements.status.textContent,'');
 elements.sample.onclick();
 assert.equal(vm.runInContext('hist.reduce((a,b)=>a+b,0)',globals),1);
 console.log('Softmax: changing temperature clears samples and highlight (modeled).');
}
