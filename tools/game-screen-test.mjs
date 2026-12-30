import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Window} from 'happy-dom';
const read=file=>fs.readFileSync(new URL('../'+file,import.meta.url),'utf8');
const source=read('js/game-view.js');
const pageGames=['snake-arena.html','sheep-triple.html','pelvic-rhythm.html','jianghu-slay/index.html','yarn.html'];
const boardGames=['doudizhu','paodekuai','spider','sudoku','snow-camp','tower-defense','net','parking','screws','tile-frontier','hanzi-battle','water-sort','sum-ten'];
for(const game of boardGames){
 const html=read('game/'+game+'.html');
 assert.match(html,/data-game-fullscreen/);
 assert.match(html,/js\/game-view\.js/);
}
for(const game of pageGames){
 const html=read('game/'+game);
 assert.match(html,/js\/game-(?:page-screen|view)\.js\?v=/);
}
for(const folder of ['rl','llm','robot-classic','robot-learn']){
 for(const file of fs.readdirSync(new URL('../game/'+folder+'/',import.meta.url))){
  if(file.endsWith('.html')&&file!=='index.html')assert.ok(read('js/site-chrome.js').includes("'"+folder+'/'+file+"'"));
 }
}
const delay=()=>new Promise(r=>setTimeout(r,0));
async function setup(mode){
 const w=new Window({url:'https://fixture.test/game/snake-arena.html',settings:{disableJavaScriptEvaluation:true,disableJavaScriptFileLoading:true,disableCSSFileLoading:true}});
 const d=w.document;d.write('<body data-game-page-screen><main><canvas id="game"></canvas><button type="button" data-game-fullscreen>⛶</button><span data-game-view-status role="status"></span><dialog id="dialog"></dialog></main></body>');
 w.matchMedia=q=>({matches:q.includes('coarse')||q.includes('portrait')});
 let native=null,locked=0,unlocked=0;
 Object.defineProperty(d,'fullscreenElement',{get:()=>native,configurable:true});
 Object.defineProperty(d,'fullscreenEnabled',{value:mode!=='unavailable',configurable:true});
 Object.defineProperty(w.screen,'orientation',{value:{lock(value){assert.equal(value,'landscape');locked++;return Promise.resolve()},unlock(){unlocked++}},configurable:true});
 d.documentElement.requestFullscreen=()=>{
  if(mode==='denied')return Promise.reject(Error('denied'));
  native=d.documentElement;d.dispatchEvent(new w.Event('fullscreenchange'));return Promise.resolve();
 };
 d.exitFullscreen=()=>{native=null;d.dispatchEvent(new w.Event('fullscreenchange'));return Promise.resolve()};
 const canvas=d.getElementById('game'),button=d.querySelector('[data-game-fullscreen]'),status=d.querySelector('[data-game-view-status]');
 w.eval(source);
 button.click();await delay();
 assert.equal(button.getAttribute('aria-pressed'),'true');
 assert.equal(d.getElementById('game'),canvas,'no DOM replacement');
 if(mode==='native'){assert.equal(locked,1);assert.equal(native,d.documentElement);}
 else {assert.equal(locked,0);assert.ok(status.classList.contains('game-view-landscape-hint'));assert.match(status.textContent,/竖屏锁定/);}
 button.click();await delay();
 assert.equal(button.getAttribute('aria-pressed'),'false');assert.equal(native,null);
 assert.equal(unlocked,mode==='native'?1:0);
 assert.equal(d.getElementById('game'),canvas);
 assert.ok(!status.classList.contains('game-view-landscape-hint'));
 await w.happyDOM.close();
}
await setup('native');await setup('unavailable');await setup('denied');
console.log('Fullscreen: 18 game entry points, demo routes, native landscape lock/unlock, denied and unavailable fallback, no DOM replacement passed.');
