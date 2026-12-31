'use strict';
const assert=require('node:assert/strict'),M=require('../game/js/mpc-demo');
const init={x:1,v:-.2},u=[.3,-.8,.5,.1,.2];const g=M.gradient(init,u,3,.2);for(let i=0;i<u.length;i++){const a=u.slice(),b=u.slice();a[i]+=1e-5;b[i]-=1e-5;const fd=(M.rollout(init,a,3,.2).cost-M.rollout(init,b,3,.2).cost)/2e-5;assert(Math.abs(fd-g[i])<1e-6,'analytic gradient agrees with finite difference');}
for(const horizon of [3,10,25])for(const bound of [.5,2,4])for(const weight of [.05,.2,1]){const p=M.optimize(init,{horizon,bound,weight,target:8});assert(p.cost<=p.initial+1e-9);assert.equal(p.controls.length,horizon);p.controls.forEach(v=>assert(Number.isFinite(v)&&Math.abs(v)<=bound+1e-12));assert(p.residual<.03,'projected stationarity residual');const zero=M.optimize({x:8,v:0},{horizon,bound,weight,target:8});assert.equal(zero.cost,0);zero.controls.forEach(v=>assert.equal(v,0));}
const s=M.create();M.step(s);assert.equal(s.time,0);assert.equal(s.phase,'execute');const plan=s.plan,expected=M.dynamics(s.mpc,plan.controls[0]);M.step(s);assert.deepEqual(s.mpc,expected);assert.equal(s.time,1);assert.equal(s.phase,'plan');M.step(s);assert.notEqual(s.plan,plan);assert.deepEqual(s.plan.origin,s.mpc);M.finish(s);assert(Math.abs(s.mpc.x-s.target)<.01);s.history.forEach(h=>{assert(Math.abs(h.mu)<=s.bound);assert(Math.abs(h.pu)<=s.bound);});assert.deepEqual(s.history,M.finish(M.create()).history);
const kicked=M.create({disturbance:4}),clean=M.create({disturbance:0});for(let k=0;k<62;k++){M.step(kicked);M.step(clean);}assert.equal(kicked.time,31);assert.equal(kicked.last.disturbance,4);assert(Math.abs(kicked.mpc.x-clean.mpc.x-.08)<1e-8);assert(Math.abs(kicked.pid.x-clean.pid.x-.08)<1e-8);
const sat={x:0,v:0,integral:0};for(let i=0;i<100;i++)assert.equal(M.pidControl(sat,100,1),1);assert.equal(sat.integral,0,'anti-windup freezes saturated integral');
console.log('MPC numerical PASS: analytic gradient, 27 bounded solves, objective descent/stationarity, equilibrium, receding first action, deterministic closed loop, common disturbance, PID anti-windup');
// Long predictions reach beyond the displayed 20-second interval. Clip only the
// prediction overlay; never clip the control bars or change the model state.
{
  const values={horizon:25,target:8,bound:2,weight:.2,disturbance:1}, elements=new Map();
  const doc={getElementById(id){if(!elements.has(id))elements.set(id,{value:values[id.slice(4)],addEventListener(){},setAttribute(){}});return elements.get(id);},addEventListener(){}};
  let clipped=false,dash=[],stack=[],overflow=0,predictions=0;
  const canvas={
    save(){stack.push({clipped,dash:[...dash],strokeStyle:this.strokeStyle,lineWidth:this.lineWidth});},
    restore(){const prev=stack.pop();assert(prev);clipped=prev.clipped;dash=prev.dash;this.strokeStyle=prev.strokeStyle;this.lineWidth=prev.lineWidth;},
    rect(x,y,w,h){assert.deepEqual([x,y,w,h],[65,55,860,245]);},
    clip(){assert(stack.length);clipped=true;},
    setLineDash(v){dash=v;},
    moveTo(x,y){this.lineTo(x,y);},
    lineTo(x,y){if(this.strokeStyle==='#c4b5fd'&&dash.length){predictions++;assert(clipped,'predicted path is clipped to the response plot');if(x>925)overflow++;}},
    fillText(text,x,y){if(y>=368)assert(!clipped,'lower control panel must not be clipped');},
    fillRect(x,y){if(y>=368)assert(!clipped);},strokeRect(){},beginPath(){},stroke(){}
  };
  const original=global.window;
  global.window={DemoKit:{setupCanvas:()=>({ctx:canvas})},addEventListener(){},clearInterval(){},setInterval(){return 1;}};
  try{
    const app=M.mount(doc),expected=M.create(values);
    for(let i=0;i<200;i++){
      app.tick();M.step(expected);assert.deepEqual(app.getState(),expected);
      assert(!clipped&&!stack.length&&!dash.length,'canvas state restored after each draw');
    }
    assert(predictions>0&&overflow>0,'test reaches the end-of-chart prediction case');
    assert.equal(app.getState().phase,'done');
  }finally{if(original===undefined)delete global.window;else global.window=original;}
  console.log('MPC display PASS: long predictions clipped, controls unclipped and all 200 states preserved');
}
(async()=>{const{Window}=await import('happy-dom');const fs=require('node:fs');const window=new Window();window.document.write(fs.readFileSync(require('node:path').join(__dirname,'../game/robot-classic/mpc.html'),'utf8'));const timers=new Map();let next=0;window.setInterval=fn=>{timers.set(++next,fn);return next;};window.clearInterval=id=>timers.delete(id);window.DemoKit={setupCanvas:()=>({ctx:new Proxy({}, {get:(o,k)=>o[k]||(()=>{}),set:(o,k,v)=>(o[k]=v,true)})})};global.window=window;const app=M.mount(window.document),$=id=>window.document.getElementById('mpc-'+id);window.eval(fs.readFileSync(require('node:path').join(__dirname,'../game/js/demo-kit.js'),'utf8'));window.DemoKit.mountRanges();assert.equal($('weight-value').textContent,'0.20','real DemoKit preserves fractional initial weight');$('weight').value='0.35';$('weight').dispatchEvent(new window.Event('input'));assert.equal($('weight-value').textContent,'0.35','real DemoKit preserves fractional changed weight');assert.equal(app.getState().weight,.35);$('bound').value='1.5';$('bound').dispatchEvent(new window.Event('input'));assert.equal($('bound-value').textContent,'1.5');$('disturbance').value='2.5';$('disturbance').dispatchEvent(new window.Event('input'));assert.equal($('disturbance-value').textContent,'2.5');$('step').click();assert.equal(app.getState().phase,'execute');assert.equal(app.getState().time,0);$('step').click();assert.equal(app.getState().time,1);for(let i=0;i<4;i++){$('run').click();assert.equal(timers.size,1);$('run').click();assert.equal(timers.size,0);}$('run').click();$('horizon').value='10';$('horizon').dispatchEvent(new window.Event('input'));assert.equal(timers.size,0);assert.equal(app.getState().time,0);assert.equal(app.getState().horizon,10);M.finish(app.getState());app.tick();assert($('run').disabled);$('reset').click();assert(!$('run').disabled);$('run').click();window.dispatchEvent(new window.Event('pagehide'));assert.equal(timers.size,0);for(const k of ['horizon','target','bound','weight','disturbance'])assert.equal($(k).parentElement.querySelectorAll('.range-val').length,1);app.stop();await window.happyDOM.close();delete global.window;console.log('MPC DOM PASS: separate plan/execute, play/pause, parameter reset, completion, reset, pagehide, outputs');})().catch(e=>{console.error(e);process.exitCode=1;});
