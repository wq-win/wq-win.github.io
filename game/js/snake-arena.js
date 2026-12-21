(function(){
'use strict';
const E=window.SnakeArena, $=id=>document.getElementById(id);
const canvas=$('arena'), ctx=canvas.getContext('2d'), menu=$('menu'), play=$('play'), overlay=$('overlay'), stick=$('stick'), knob=$('knob'), boost=$('boost');
const colors=['#9a9aff','#84e6bc','#fec078','#ff92bd','#8bceff','#e1e78a','#ffa982','#ece9ff'];
let g=null, phase='menu', mode='endless', size={w:0,h:0,d:1,z:1}, camera={x:0,y:0}, angle=null, stickId=null, boostId=null, frame=0, last=0, carry=0, hudAt=0, pointerAim=null, keys=new Set(), sound=false, ac=null, lastTone=0, alertUntil=0;
const storage='mylog-sweet-serpents-v1';
function read(){try{const x=JSON.parse(localStorage.getItem(storage));return x&&typeof x==='object'&&!Array.isArray(x)?x:{};}catch{return null;}}
let records=read()||{};
function record(mode,score){
 // Re-read on settlement: another tab may have recorded a higher score or
 // played a different mode since this page opened.
 const latest=read();
 if(latest!==null)records=latest;
 if(!Number.isFinite(score)||score<=(Number(records[mode])||0))return 'none';
 if(latest===null)return 'unsaved';
 const next={...latest,[mode]:score};
 try{localStorage.setItem(storage,JSON.stringify(next));records=next;return 'saved';}catch{return 'unsaved';}
}
function setRecords(){
 const defaults={endless:'开始挑战 →',timed:'开始竞速 →',teams:'加入薄荷队 →'};
 for(const m of Object.keys(E.MODES))$('rec-'+m).textContent=Number.isFinite(records[m])&&records[m]>0?(m==='teams'?'最高队分 ':'最长 ')+records[m]:defaults[m];
}
function tone(hz,dur,vol=.035){
 if(!sound||!ac||ac.state!=='running')return;
 try{
 const o=ac.createOscillator(), v=ac.createGain(), t=ac.currentTime;
 o.type='sine';o.frequency.setValueAtTime(hz,t);o.frequency.exponentialRampToValueAtTime(hz*.74,t+dur);
 v.gain.setValueAtTime(vol,t);v.gain.exponentialRampToValueAtTime(.001,t+dur);
 o.connect(v).connect(ac.destination);o.start(t);o.stop(t+dur);
 }catch{}
}
$('sound').onclick=()=>{
 sound=!sound;$('sound').ariaPressed=String(sound);$('sound').textContent='音效：'+(sound?'开':'关');
 if(sound){try{const C=window.AudioContext||window.webkitAudioContext;ac=ac||new C();ac.resume().catch(()=>{});}catch{}}
};
function resize(){
 const box=canvas.getBoundingClientRect(), d=Math.min(2,devicePixelRatio||1);
 if(!box.width||!box.height)return;
 const w=box.width,h=box.height;
 if(w!==size.w||h!==size.h||d!==size.d){size={w,h,d,z:Math.min(1.12,Math.max(.71,w/740))};canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);}
}
new ResizeObserver(()=>{resize();if(g&&phase!=='menu')draw();}).observe(canvas);
function updateCamera(){
 const p=g.snakes[0];
 const targetZ=Math.max(.56,size.z-(Math.max(0,E.length(p)-70)/900));
 camera.z+= (targetZ-camera.z)*.09;
 if(g.elapsed<.05 || !Number.isFinite(camera.x)){camera.x=p.x;camera.y=p.y;}
 else {camera.x+=(p.x-camera.x)*.20;camera.y+=(p.y-camera.y)*.20;}
}
function dot(x,y,r,color){
 ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
}
function draw(){
 if(!g||!size.w)return;
 const {w,h,d}=size,z=camera.z, left=camera.x-w/(2*z), top=camera.y-h/(2*z),right=left+w/z,bottom=top+h/z;
 ctx.setTransform(d,0,0,d,0,0);
 ctx.fillStyle='#18263d';ctx.fillRect(0,0,w,h);
 ctx.save();ctx.scale(z,z);ctx.translate(-left,-top);
 ctx.fillStyle='#233650';ctx.fillRect(0,0,E.W,E.H);
 ctx.save();ctx.beginPath();ctx.rect(0,0,E.W,E.H);ctx.clip();
 ctx.fillStyle='#425671';
 for(let x=Math.max(0,Math.floor(left/35)*35);x<=Math.min(right,E.W);x+=35)
  for(let y=Math.max(0,Math.floor(top/35)*35);y<=Math.min(bottom,E.H);y+=35)ctx.fillRect(x,y,2,2);
 ctx.restore();ctx.strokeStyle='#f0a78d';ctx.lineWidth=8;ctx.strokeRect(0,0,E.W,E.H);
 const inView=(x,y,m)=>x>=left-m&&x<=right+m&&y>=top-m&&y<=bottom+m;
 for(const p of g.food)if(inView(p.x,p.y,14)){
  const r=p.loot?4.5+Math.min(3,p.value*.12):p.value>=5?4.7:3;
  if(p.loot)dot(p.x,p.y,r+2,'#f8d28055');
  dot(p.x,p.y,r,p.loot?'#ffe192':colors[p.hue]);
  if(p.loot||p.value>=5)dot(p.x-1,p.y-1,1.35,'#fff8db');
 }
 for(const s of [...g.snakes.slice(1),g.snakes[0]])if(s.alive){
  const body=s.body,r=E.radius(s);
  if(!body.some((p,i)=>i%6===0&&inView(p.x,p.y,54)))continue;
  ctx.lineCap='round';ctx.lineJoin='round';
  for(const outline of [true,false]){
   for(let i=body.length-1;i>=1;i--){
    const a=body[i-1],b=body[i];if(!inView(a.x,a.y,32)&&!inView(b.x,b.y,32))continue;
    ctx.lineWidth=(r*(1-.53*(i/body.length)**3)+(outline?2.8:0))*2;
    ctx.strokeStyle=outline?'#131e34':s.color;ctx.beginPath();ctx.moveTo(b.x,b.y);ctx.lineTo(a.x,a.y);ctx.stroke();
   }
  }
  for(let i=6;i<body.length;i+=7)if(inView(body[i].x,body[i].y,20)){
    const p=body[i];dot(p.x,p.y-2,r*.32*(1-i/(body.length*1.5)),s.boost?'#fff3c5ad':'#fff4');
  }
  if(!inView(s.x,s.y,42))continue;
  dot(s.x,s.y,r+2.5,'#121c31');dot(s.x,s.y,r,s.color);
  const c=Math.cos(s.angle),sn=Math.sin(s.angle);
  for(const side of [-1,1]){
    const x=s.x+c*r*.32-sn*side*r*.43,y=s.y+sn*r*.32+c*side*r*.43;
    dot(x,y,r*.34,'#fffdf3');dot(x+c*r*.14,y+sn*r*.14,r*.16,'#131c31');
  }
  if(s.shield>0){ctx.strokeStyle='#f8f5d3a8';ctx.lineWidth=2;ctx.beginPath();ctx.arc(s.x,s.y,r+6,0,Math.PI*2);ctx.stroke();}
  ctx.textAlign='center';ctx.font=(s.id===0?'700 ':'')+'13px system-ui';ctx.lineWidth=3;ctx.strokeStyle='#172135';ctx.strokeText(s.name,s.x,s.y-r-13);ctx.fillStyle='#f4f8ff';ctx.fillText(s.name,s.x,s.y-r-13);
 }
 ctx.restore();
}
const format=t=>Math.floor(t/60)+':'+String(t%60).padStart(2,'0');
function stats(){
 const p=g.snakes[0], t=Number.isFinite(g.rules.time)?Math.max(0,Math.ceil(g.rules.time-g.elapsed)):Math.floor(g.elapsed);
 $('metric').textContent='长度 '+E.length(p)+' · 最长 '+p.best;
 $('clock').textContent=(g.mode==='endless'?'存活 ':'剩余 ')+format(t);
 boost.disabled=!p.alive||p.mass<=24;
 boost.classList.toggle('active',p.boost);
 let entries;
 if(mode==='teams') entries=E.TEAMS.map((team,i)=>[team.name+(i===0?' · 你':''),g.scores[i],i===0]);
 else entries=E.rank(g,mode==='timed').slice(0,4).map(s=>[s.name,mode==='timed'?s.best:E.length(s),s.id===0]);
 const card=$('standing'), title=document.createElement('b');
 title.textContent=mode==='teams'?'队伍积分':mode==='timed'?'峰值排行':'场上排行';
 card.replaceChildren(title);
 for(const [name,score,self] of entries){
   const row=document.createElement('div'), label=document.createElement(self?'em':'span'), val=document.createElement('span');
   label.textContent=name;val.textContent=score;row.append(label,val);card.append(row);
 }
}
function toast(text,hold=1.2){const a=$('announcer');if(a.textContent!==text)a.textContent=text;a.hidden=false;alertUntil=g.elapsed+hold;}
function resetInputs(){angle=null;pointerAim=null;keys.clear();stickId=null;boostId=null;knob.style.transform='';stick.classList.remove('held');boost.classList.remove('active');}
function display(title,summary,action,details=[]){
 overlay.hidden=false;$('pause').disabled=true;stick.inert=true;boost.inert=true;
 $('result-title').textContent=title;$('result-text').textContent=summary;$('primary').textContent=action;
 const stats=$('result-stats');stats.replaceChildren();stats.hidden=!details.length;
 for(const [k,v] of details){const cell=document.createElement('span'), b=document.createElement('b');b.textContent=v;cell.append(b,k);stats.append(cell);}
 $('primary').focus({preventScroll:true});
}
function begin(m){
 cancelAnimationFrame(frame);
 mode=m;g=E.create(m);phase='playing';menu.hidden=true;play.hidden=false;overlay.hidden=true;stick.inert=false;boost.inert=false;
 resetInputs();resize();const p=g.snakes[0];camera={x:p.x,y:p.y,z:size.z};
 last=0;carry=0;hudAt=0;lastTone=0;alertUntil=0;$('announcer').hidden=true;
 $('mode-label').textContent=g.rules.name+' · 单机 AI';$('pause').disabled=false;stats();draw();
 $('pause').focus({preventScroll:true});frame=requestAnimationFrame(loop);
}
function gameOver(){
 phase='ended';resetInputs();
 const p=g.snakes[0],r=g.result, n=record(mode,mode==='teams'?r.scores[0]:r.best);
 setRecords();$('announcer').hidden=true;
 const out=g.events.find(e=>e.type==='out'&&e.id===0);
 const reason=out?.cause==='wall'?'撞到边界了':out?.cause==='head'?'和另一条蛇撞头了':'蛇头碰到对手的身体';
 const title=mode==='endless'?(n==='saved'?'新的最长纪录！':'本局结束'):mode==='timed'?'时间到！':r.rank===1?(r.tied?'薄荷队并列第一！':'薄荷队获胜！'):'团战结束';
 const summary=mode==='endless'?reason+'。'+(n==='saved'?'最长纪录已更新。':'冲刺可以截住对手，也会让自己变短。'):
   mode==='timed'?'先比最高长度，相同再比击倒数。':r.reason==='target'?'有队伍达到目标分数。':'按时间到时的队伍积分排名。';
 display(title,summary+(n==='unsaved'?' 本次成绩未能保存，请以本局结算为准。':''),'再来一局',mode==='teams'?
  r.scores.map((x,i)=>[E.TEAMS[i].name,x]):[['最高长度',p.best],['击倒',p.kos],['峰值排名','第 '+r.rank+' 名']]);
}
function pause(){
 if(phase!=='playing')return;
 phase='paused';cancelAnimationFrame(frame);resetInputs();display('休息一下','暂停时倒计时和对手都不动。','继续游戏');
}
function resume(){
 phase='playing';overlay.hidden=true;stick.inert=false;boost.inert=false;$('pause').disabled=false;
 $('pause').focus({preventScroll:true});last=0;carry=0;frame=requestAnimationFrame(loop);
}
function toMenu(){
 cancelAnimationFrame(frame);phase='menu';g=null;resetInputs();overlay.hidden=true;play.hidden=true;menu.hidden=false;
 menu.querySelector('[data-mode="'+mode+'"]').focus({preventScroll:true});
}
function control(){
 const offset=(a,b)=>Number(keys.has(a))-Number(keys.has(b));
 const x=offset('arrowright','arrowleft')+offset('d','a'),y=offset('arrowdown','arrowup')+offset('s','w');
 let target=angle;
 if(x||y)target=Math.atan2(y,x);
 else if(stickId===null&&pointerAim){
  const p=g.snakes[0], z=camera.z;
  target=Math.atan2(pointerAim.y-size.h/2+(camera.y-p.y)*z,pointerAim.x-size.w/2+(camera.x-p.x)*z);
 }
 return {angle:target,boost:boostId!==null||keys.has(' ')};
}
function loop(ts){
 if(phase!=='playing'||!g)return;
 if(last)carry+=Math.min(.1,(ts-last)/1000);
 last=ts;
 while(carry>=E.STEP&&!g.ended){
  E.tick(g,control());carry-=E.STEP;
  for(const e of g.events){
   if(e.type==='eat'&&g.elapsed-lastTone>.10){tone(e.value>=5?770:550,.075);lastTone=g.elapsed;}
   else if(e.type==='out'&&e.id===0){tone(200,.28);if(!g.ended)toast('出局 · 即将复活',g.snakes[0].respawnIn);}
   else if(e.type==='out'&&e.by===0){tone(860,.17);toast('击倒 · '+g.snakes[e.id].name);}
   else if(e.type==='respawn'&&e.id===0){
    // A released touch direction belongs to the old life.
    if(stickId===null)angle=null;
    toast('回到赛场 · 短暂保护',1.5);
   }
  }
 }
 if(g.elapsed>=hudAt||g.ended){stats();hudAt=g.elapsed+.14;}
 if(g.elapsed>=alertUntil)$('announcer').hidden=true;
 updateCamera();draw();
 if(g.ended){gameOver();return;}
 frame=requestAnimationFrame(loop);
}
function steer(e){
 const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,f=Math.hypot(x,y);
 if(f>=6){angle=Math.atan2(y,x);pointerAim=null;}
 const m=f>0?Math.min(1,r.width*.30/f):0;
 knob.style.transform='translate('+x*m+'px,'+y*m+'px)';
}
stick.onpointerdown=e=>{if(phase!=='playing'||stickId!==null)return;stickId=e.pointerId;stick.setPointerCapture(e.pointerId);stick.classList.add('held');steer(e);};
stick.onpointermove=e=>{if(e.pointerId===stickId)steer(e);};
const stopSteer=e=>{if(e.pointerId===stickId){stickId=null;knob.style.transform='';stick.classList.remove('held');}};
stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=stopSteer;
boost.onpointerdown=e=>{if(phase==='playing'&&boostId===null){boostId=e.pointerId;boost.setPointerCapture(e.pointerId);}};
boost.onpointerup=boost.onpointercancel=boost.onlostpointercapture=e=>{if(e.pointerId===boostId)boostId=null;};
canvas.onpointermove=e=>{if(phase==='playing'&&e.pointerType==='mouse'){const r=canvas.getBoundingClientRect();pointerAim={x:e.clientX-r.left,y:e.clientY-r.top};}};
canvas.onpointerdown=e=>{if(phase==='playing'&&e.pointerType!=='mouse'&&stickId===null){const r=canvas.getBoundingClientRect(), dx=e.clientX-r.left-size.w/2,dy=e.clientY-r.top-size.h/2;if(Math.hypot(dx,dy)>8)angle=Math.atan2(dy,dx);}};
const controls=new Set(['arrowleft','arrowright','arrowup','arrowdown','w','a','s','d',' ']);
document.addEventListener('keydown',e=>{
 const k=e.key.toLowerCase();
 if((phase==='playing'||phase==='paused')&&k==='escape'){
  e.preventDefault();
  if(!e.repeat){if(phase==='playing')pause();else resume();}
  return;
 }
 if((phase==='paused'||phase==='ended')&&k==='tab'){
  if(e.shiftKey&&document.activeElement===$('primary')){e.preventDefault();$('back').focus();}
  else if(!e.shiftKey&&document.activeElement===$('back')){e.preventDefault();$('primary').focus();}
 }
 if(phase!=='playing'||!controls.has(k)||e.ctrlKey||e.metaKey||e.altKey)return;
 e.preventDefault();keys.add(k);
});
document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));
window.addEventListener('blur',()=>{if(phase==='playing')pause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&phase==='playing')pause();});
menu.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>begin(b.dataset.mode));
$('pause').onclick=pause;$('primary').onclick=()=>phase==='paused'?resume():begin(mode);$('back').onclick=toMenu;
setRecords();
})();

