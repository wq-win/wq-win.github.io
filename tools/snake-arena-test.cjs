'use strict';
const A=require('node:assert/strict'),E=require('../game/js/snake-arena-engine');
const random=seed=>()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
const step=(g,input,n)=>{for(let i=0;i<n;i++)E.tick(g,input)};
const clean=(mode='endless')=>{const g=E.create(mode,random(10));for(const s of g.snakes.slice(1)){s.alive=false;s.respawnIn=999;s.best=0;}
 g.food=[];const p=g.snakes[0];place(p,700,700);return [g,p];};
function place(s,x,y,angle=0,size=40){
 Object.assign(s,{x,y,angle,desired:angle,shield:0,mass:size,alive:true,think:999,boost:false,
 body:Array.from({length:24},(_,i)=>({x:x-Math.cos(angle)*7*i,y:y-Math.sin(angle)*7*i}))});
}
A.equal(Object.keys(E.MODES).length,3);
{
 const [g,p]=clean();g.food.push({x:705,y:700,value:5,hue:0});
 E.tick(g);A.equal(p.mass,45);A.equal(p.best,45);A.equal(g.events[0].type,'eat');
 const x=p.x;step(g,{angle:.5,boost:true},27);A.ok(p.x>x+75&&p.y>713);A.ok(p.mass<45);
 A.ok(g.food.some(p=>p.value===1),'boost leaves a small trail');
 p.mass=24;E.tick(g,{boost:true});A.equal(p.boost,false);
}
{
 const [g,p]=clean();const target=g.snakes[1];place(target,768,700,0,300);
 E.tick(g,{angle:0});A.equal(g.ended,true);A.equal(g.result.reason,'out');A.equal(target.kos,1);A.ok(g.food.some(p=>p.loot));A.ok(!p.alive);
 const elapsed=g.elapsed;E.tick(g);A.equal(g.elapsed,elapsed);
}
{
 const [g,p]=clean('timed');place(p,E.W-1,700);E.tick(g);A.ok(!p.alive&&!g.ended);step(g,{},130);A.ok(p.alive&&p.shield>0);
 g.snakes[1].best=120;p.best=112;g.elapsed=180-E.STEP;E.tick(g);
 A.equal(g.result.reason,'time');A.equal(g.result.rank,2);A.equal(g.result.best,112);
}
{
 const [g,p]=clean('timed');
 const rival=g.snakes[1], shorter=g.snakes[2];
 Object.assign(p,{best:720,kos:2});
 Object.assign(rival,{best:720,kos:3});
 Object.assign(shorter,{best:719,kos:8});
 A.deepEqual(E.rank(g,true).slice(0,3).map(s=>s.id),[1,0,2]);
 g.elapsed=g.rules.time-E.STEP;E.tick(g);
 A.equal(g.result.rank,2,'equal peak lengths are separated by knockouts');
 A.equal(g.result.winner,1,'more knockouts win only when peak lengths are equal');
}
{
 const [g,p]=clean('teams'), ally=g.snakes[3], enemy=g.snakes[1];
 place(ally,766,700,0,300);E.tick(g);A.ok(p.alive,'allies are passable');ally.alive=false;ally.respawnIn=999;
 place(enemy,768,700,0,300);E.tick(g);A.ok(!p.alive);A.ok(g.scores[enemy.team]>=35);
 g.scores[0]=1200;E.tick(g);A.equal(g.result.reason,'target');A.equal(g.result.winner,0);A.equal(g.result.rank,1);
}
{
 const [g,p]=clean('teams');g.elapsed=240-E.STEP;g.scores=[77,92,77];E.tick(g);
 A.equal(g.result.reason,'time');A.equal(g.result.rank,2);A.ok(g.result.tied);A.equal(g.result.winner,1);
}
for(const m of Object.keys(E.MODES))for(const seed of [10,37,102]){
 const g=E.create(m,random(seed));for(let i=0;i<1500&&!g.ended;i++)E.tick(g,{angle:Math.sin(i*.003),boost:i%173<32});
 A.ok(g.snakes.every(s=>Number.isFinite(s.x)&&Number.isFinite(s.mass)));
 A.ok(g.food.length<=1200);
}
console.log('Snake arena: growth, costed boost, trails, body/wall rules, loot, AI stability, respawn and all result rules passed.');

const page=require('node:fs').readFileSync(require('node:path').join(__dirname,'../game/snake-arena.html'),'utf8');
A.equal([...page.matchAll(/data-mode="([^"]+)"/g)].map(m=>m[1]).join(','),'endless,timed,teams');
A.match(page, /id="friend-room-entry"[^>]*href="https:\/\/mylog-card-rooms\.sweetring22\.chatgpt\.site\/game\/snake-room\.html"/);

// Execute the production keydown handler with held-key events while paused.
{
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
 const source=fs.readFileSync(path.join(__dirname,'../game/js/snake-arena.js'),'utf8');
 const start=source.indexOf("document.addEventListener('keydown',");
 const end=source.indexOf("document.addEventListener('keyup',",start);
 A.ok(start>=0&&end>start,'keydown handler found');
 let handler, prevented=0, transitions=[];
 const env=vm.createContext({phase:'playing',controls:new Set(),
  document:{addEventListener:(name,fn)=>{ A.equal(name,'keydown');handler=fn; }},
  pause:()=>{env.phase='paused';transitions.push('pause');},
  resume:()=>{env.phase='playing';transitions.push('resume');}});
 vm.runInContext(source.slice(start,end),env);
 const esc=repeat=>handler({key:'Escape',repeat,preventDefault(){prevented++;}});
 esc(false);for(let i=0;i<10;i++)esc(true);
 A.equal(env.phase,'paused');
 A.deepEqual(transitions,['pause']);
 esc(false);esc(true);A.equal(env.phase,'playing');A.deepEqual(transitions,['pause','resume']);A.equal(prevented,13);
 env.phase='menu';esc(false);A.equal(prevented,13);
 console.log('Snake arena: held Escape never toggles pause; fresh presses still toggle.');
}

// Run the real persistence helper against storage shared by two isolated page
// contexts. A stale round must never replace a newer record in any mode.
{
 const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
 const source=fs.readFileSync(path.join(__dirname,'../game/js/snake-arena.js'),'utf8');
 const start=source.indexOf("const storage='mylog-sweet-serpents-v1';"), end=source.indexOf('function tone(',start);
 const key='mylog-sweet-serpents-v1';
 let stored=JSON.stringify({endless:80}),readError=false,writeError=false;
 const localStorage={getItem(k){A.equal(k,key);if(readError)throw Error('blocked');return stored;},setItem(k,v){A.equal(k,key);if(writeError)throw Error('quota');stored=v;}};
 function tab(){const nodes={};const env=vm.createContext({localStorage,E:{MODES:{endless:{},timed:{},teams:{}}},$:id=>nodes[id]??=( {textContent:''})});
  vm.runInContext(source.slice(start,end)+'\nglobalThis.api={record,setRecords};',env);return {api:env.api,nodes};}
 const a=tab(),b=tab();
 A.equal(a.api.record('endless',180),'saved');
 A.equal(b.api.record('endless',120),'none');
 A.equal(b.api.record('timed',240),'saved');
 A.equal(a.api.record('teams',300),'saved');
 A.deepEqual(JSON.parse(stored),{endless:180,timed:240,teams:300});
 a.api.setRecords();A.equal(a.nodes['rec-timed'].textContent,'最长 240');
 writeError=true;
 A.equal(a.api.record('endless',400),'unsaved');A.equal(JSON.parse(stored).endless,180);
 a.api.setRecords();A.equal(a.nodes['rec-endless'].textContent,'最长 180');
 writeError=false;readError=true;A.equal(a.api.record('endless',500),'unsaved');A.equal(JSON.parse(stored).endless,180);
 readError=false;
 console.log('Snake arena: stale tabs preserve all modes; failed storage is not reported as saved.');
}
