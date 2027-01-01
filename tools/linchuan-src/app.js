import * as THREE from 'three';
import data from './linchuan-data.js';
import {installAtmosphere} from './atmosphere.js';
import {installScenery} from './scenery.js';
import {installPedestrians} from './pedestrians.js';
import {installStreetDetails} from './street-details.js';
import {installCity} from './city-visuals.js';
import {guideTrip,activityAt} from './living-city.js';
const $=id=>document.getElementById(id);
const renderer=new THREE.WebGLRenderer({canvas:$('world'),antialias:true,alpha:false,powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.65));renderer.shadowMap.enabled=false;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.14;
const scene=new THREE.Scene();scene.background=new THREE.Color('#b7d7e8');scene.fog=new THREE.Fog('#c6dce7',1600,3500);
const camera=new THREE.PerspectiveCamera(55,1,.15,6500);const hemi=new THREE.HemisphereLight(0xd9edff,0x727868,2.25);scene.add(hemi);
const sun=new THREE.DirectionalLight(0xfff3d6,2.7);sun.position.set(-155,230,140);sun.castShadow=true;sun.shadow.mapSize.set(1536,1536);Object.assign(sun.shadow.camera,{left:-180,right:180,top:180,bottom:-180,near:2,far:550});sun.shadow.bias=-.00022;scene.add(sun);
const core=new THREE.Group(), outer=new THREE.Group();scene.add(core,outer);outer.visible=false;
const materials={grass:new THREE.MeshStandardMaterial({color:0x91b476,roughness:1}),road:new THREE.MeshStandardMaterial({color:0x515960,roughness:1}),walk:new THREE.MeshStandardMaterial({color:0xc9c6bd,roughness:1}),roof:new THREE.MeshStandardMaterial({color:0x7c8a91,roughness:1}),glass:new THREE.MeshStandardMaterial({color:0x426679,roughness:.45}),line:new THREE.MeshBasicMaterial({color:0xf2e7c9}),wood:new THREE.MeshStandardMaterial({color:0x735940}),trunk:new THREE.MeshStandardMaterial({color:0x80634a}),leaf:new THREE.MeshStandardMaterial({color:0x78a158,roughness:1}),leaf2:new THREE.MeshStandardMaterial({color:0x497a4e,roughness:1})};
const boxGeom=new THREE.BoxGeometry(1,1,1),treeGeom=new THREE.IcosahedronGeometry(1,1);
const buildings=[...data.buildings];const pickables=[];let selected=null,mode='overview',scope='estate';
function box(group,x,y,z,w,h,d,mat,shadow=true){const a=new THREE.Mesh(boxGeom,mat);a.position.set(x,y,z);a.scale.set(w,h,d);a.castShadow=shadow;a.receiveShadow=true;group.add(a);return a}
function slab(g,x,z,w,d,mat,e=.04){return box(g,x,e-.1,z,w,.20,d,mat,false)}
function texCanvas(name,fn,w=256,h=256){const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');fn(ctx,w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t}
const paving=texCanvas('paving',(ctx,w,h)=>{ctx.fillStyle='#c4c0b2';ctx.fillRect(0,0,w,h);for(let y=0;y<h;y+=48){for(let x=-48;x<w;x+=64){ctx.fillStyle=((x+y)%3===0)?'#d3cbbc':'#c6c3b8';ctx.fillRect(x+(y%96?32:0)+1,y+1,62,46)}}});paving.repeat.set(14,14);const paved=new THREE.MeshStandardMaterial({map:paving,roughness:1});
const palettes=[['#ded4bb','#bca88d','#738c9e'],['#d7d9d7','#aebbbd','#5e7889'],['#d5b7a0','#aa826e','#5c778a'],['#ebe6db','#c7b9a5','#7996a3']];
function facadeMat(style,w,floors){const [base,band,glass]=palettes[style%palettes.length];const tex=texCanvas('facade',(c,W,H)=>{c.fillStyle=base;c.fillRect(0,0,W,H);c.fillStyle=band;c.fillRect(0,0,14,H);c.fillRect(W-14,0,14,H);c.fillRect(0,H-9,W,9);c.fillStyle='#b3b1a5';c.fillRect(0,8,W,5);c.fillStyle='#36515f';c.fillRect(30,27,196,142);c.fillStyle=glass;c.fillRect(36,33,184,130);let grad=c.createLinearGradient(30,27,220,168);grad.addColorStop(0,'rgba(224,245,255,.46)');grad.addColorStop(1,'rgba(14,35,58,.28)');c.fillStyle=grad;c.fillRect(36,33,184,130);c.fillStyle='#e0dfd8';c.fillRect(126,34,6,130);c.fillRect(36,97,184,4);c.fillStyle='#a09f95';c.fillRect(20,174,216,10);c.fillStyle='rgba(65,66,62,.25)';c.fillRect(20,184,216,5);c.fillStyle='#cabda8';c.fillRect(183,197,40,36);c.fillStyle='#716d66';for(let i=0;i<5;i++)c.fillRect(188,202+i*5,30,2);},256,256);tex.repeat.set(Math.max(1,Math.round(w/3.2)),floors);return new THREE.MeshStandardMaterial({map:tex,roughness:.83})}
function label(g,name,x,y,z,col='#1d4859'){const t=texCanvas('label', (c,w,h)=>{c.clearRect(0,0,w,h);c.fillStyle=col;c.beginPath();c.roundRect(3,6,w-6,h-12,16);c.fill();c.font='bold 40px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle='white';c.fillText(name,w/2,h/2,w-20)},256,90);const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,depthTest:false,transparent:true}));s.position.set(x,y,z);s.scale.set(15,5.3,1);s.renderOrder=3;g.add(s);return s}
function building(g,id,x,z,w,d,floors,style,kind='住宅楼'){const height=floors*3.0;const front=facadeMat(style,w,floors),side=facadeMat(style,d,floors);const m=new THREE.Mesh(boxGeom,[side,side,materials.roof,materials.roof,front,front]);m.position.set(x,height/2,z);m.scale.set(w,height,d);m.castShadow=true;m.receiveShadow=true;g.add(m);
box(g,x,height+.45,z,w+.7,.9,d+.7,materials.roof);box(g,x,height+1.45,z,Math.min(w*.38,8),2,Math.min(d*.36,6),materials.roof);
const entrance=new THREE.MeshStandardMaterial({color:0x374c56,roughness:.5});box(g,x,1.55,z+d/2+.23,3.3,3.1,.5,entrance);box(g,x,3.2,z+d/2+1.1,4.2,.22,2.2,materials.roof);
const info={id,x,z,w,d,floors,height,kind,outer:g===outer,mesh:m,sprite:label(g,id,x,height+6,z)};m.userData.info=info;buildings.push(info);pickables.push(m);return info}
function tree(g,x,z,scale=1){box(g,x,1.4*scale,z,.45*scale,2.8*scale,.45*scale,materials.trunk);const a=new THREE.Mesh(treeGeom,materials.leaf);a.position.set(x,3.2*scale,z);a.scale.set(1.8*scale,2.0*scale,1.7*scale);a.castShadow=true;g.add(a);const b=new THREE.Mesh(treeGeom,materials.leaf2);b.position.set(x+.6*scale,3.7*scale,z+.3*scale);b.scale.set(1.3*scale,1.55*scale,1.3*scale);b.castShadow=true;g.add(b)}
function road(g,x,z,w,d){slab(g,x,z,w,d,materials.road,.12);let vertical=d>w;const span=vertical?d:w;for(let i=-span/2+4;i<span/2;i+=8)slab(g,x+(vertical?0:i),z+(vertical?i:0),vertical?.16:3.2,vertical?3.2:.16,materials.line,.24)}
function lamp(g,x,z){box(g,x,2.1,z,.14,4.2,.14,materials.roof);box(g,x+.28,4.15,z,.65,.16,.3,materials.roof)}
function parking(g,x,z){slab(g,x,z,32,16,materials.road,.16);for(let i=-14;i<=14;i+=3.5)slab(g,x+i,z,0.11,13,materials.line,.27)}
// Every vertex is in meters from the same UTM origin. No rescaling on extension.
function shapeOf(rings){const sh=new THREE.Shape(rings[0].map(([x,z])=>new THREE.Vector2(x,-z)));for(const ring of rings.slice(1))sh.holes.push(new THREE.Path(ring.map(([x,z])=>new THREE.Vector2(x,-z))));return sh}
function land(group,rings,mat,y){const geo=new THREE.ShapeGeometry(shapeOf(rings));geo.rotateX(-Math.PI/2);const m=new THREE.Mesh(geo,mat);m.position.y=y;group.add(m)}
slab(core,325,0,1970,1550,materials.grass,-.15).position.z=-100;
const boundaryMat=new THREE.MeshStandardMaterial({color:0x9fbf85,roughness:1});
for(const p of data.boundary)land(core,p,boundaryMat,.02);
const areaMat=new THREE.MeshStandardMaterial({color:0xa0b6a1,roughness:1}), schoolMat=new THREE.MeshStandardMaterial({color:0x8cbaab,roughness:1}), industryMat=new THREE.MeshStandardMaterial({color:0xb4b2ae,roughness:1}), parkMat=new THREE.MeshStandardMaterial({color:0x7fba79,roughness:1});
const sites=[];const siteColors={'小区':'#356b57','学校':'#2d6588','商场':'#ad6436','产业园':'#74618e','公园':'#437b3f','示意入口':'#8e7043'};
function site(name,x,z,category,group,basis,height=35){let l=label(group,name,x,height,z,siteColors[category]);l.scale.set(category==='产业园'?130:54,category==='产业园'?22:13,1);l.material.depthTest=false;const site={name,x,z,category,basis,height,sprite:l,group};sites.push(site);return site;}
for(const a of data.areas){const category=a.kind==='education'?'学校':a.kind==='developed'?'产业园':a.kind==='park'?'公园':'小区';for(const p of a.polys)land(outer,p,category==='学校'?schoolMat:category==='产业园'?industryMat:category==='公园'?parkMat:areaMat,.01);site(a.name,a.x,a.z,category,outer,'开放地图用地范围；楼栋及立面仍为示意',45);}
function path(g,r){for(let i=1;i<r.points.length;i++){const [x,z]=r.points[i-1], [X,Z]=r.points[i],len=Math.hypot(X-x,Z-z);if(len<.01)continue;let m=box(g,(x+X)/2,.025,(z+Z)/2,r.width,.11,len+.3,materials.road,false);m.rotation.y=Math.atan2(X-x,Z-z)}}
for(const r of data.roads)path(r.core?core:outer,r);
const namedRoads=new Set();
for(const r of data.roads){if(!r.name||namedRoads.has(r.name)||!r.core||!['钟岭大道','金巢大道','伍塘路'].includes(r.name))continue;namedRoads.add(r.name);let [x,z]=r.points[Math.floor(r.points.length/2)];let l=label(core,r.name,x,7,z,'#55666b');l.scale.set(35,12,1)}
const fsMats=palettes.map((_,i)=>facadeMat(i,3.2,1));for(const m of fsMats){const tex=texCanvas('night-window',(c,w,h)=>{c.fillStyle='#000';c.fillRect(0,0,w,h);c.fillStyle='#ddbc74';c.fillRect(39,37,62,56);c.fillStyle='#927547';c.fillRect(147,102,67,57)},256,256);m.emissive.set(0xffd080);m.emissiveMap=tex;m.emissiveIntensity=0;} 
function buildReal(b){const g=b.outer?outer:core;let m=new THREE.Mesh(new THREE.ExtrudeGeometry(shapeOf(b.rings),{depth:b.height,bevelEnabled:false}),[materials.roof,fsMats[b.style]]);m.geometry.rotateX(-Math.PI/2);
// ExtrudeGeometry's default UVs are world meters: remap to facade-width/floor-height tiles.
const pos=m.geometry.attributes.position,uv=m.geometry.attributes.uv;
for(const group of m.geometry.groups){if(group.materialIndex!==1)continue;for(let i=group.start;i<group.start+group.count;i+=6){const x0=pos.getX(i),z0=pos.getZ(i);let j=i+1;for(;j<i+3;j++)if(Math.hypot(pos.getX(j)-x0,pos.getZ(j)-z0)>.001)break;
const dx=pos.getX(j)-x0,dz=pos.getZ(j)-z0,L=Math.hypot(dx,dz)||1;
for(let k=i;k<Math.min(i+6,group.start+group.count);k++)uv.setXY(k,((pos.getX(k)-x0)*dx+(pos.getZ(k)-z0)*dz)/(L*3.2),pos.getY(k)/3);
}}uv.needsUpdate=true;m.userData.info=b;g.add(m);b.mesh=m;b.sprite=null;
pickables.push(m);
if(!b.outer)installWallSigns(b,g);

}
// Unmatched data indices are NOT the official building numbers. Keep the face clear.
function displayName(b){return b.outer?b.id:b.id.replace(/^园区轮廓 (\d+)$/,'$1')}
const wallSigns=[];
function installWallSigns(b,g){const r=b.rings[0];let area=0;const edges=[];for(let i=1;i<r.length;i++){const [x,z]=r[i-1],[X,Z]=r[i],dx=X-x,dz=Z-z,L=Math.hypot(dx,dz);area+=x*Z-X*z;if(L>2)edges.push({x:(x+X)/2,z:(z+Z)/2,dx,dz,L});}if(!edges.length)return;edges.sort((a,b)=>b.L-a.L);const first=edges[0];const chosen=[first,...edges.filter(e=>e!==first&&Math.abs((e.dx*first.dx+e.dz*first.dz)/(e.L*first.L))<.3).slice(0,1)];if(chosen.length<2){let e=edges.find(e=>e!==first&&(e.dx*first.dx+e.dz*first.dz)/(e.L*first.L)<-.8);if(e)chosen.push(e)}
const t=texCanvas('wall-sign',(c,w,h)=>{c.fillStyle='#2a4248';c.fillRect(0,0,w,h);c.strokeStyle='#e9d6b1';c.lineWidth=5;c.strokeRect(3,3,w-6,h-6);c.fillStyle='#fff4df';c.font='bold 82px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(displayName(b),w/2,h/2,w-15)},256,128);
const mat=new THREE.MeshBasicMaterial({map:t,side:THREE.FrontSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
for(const e of chosen){const sign=area>0?1:-1,nx=sign*e.dz/e.L,nz=-sign*e.dx/e.L,W=Math.min(3.8,e.L*.55,b.height*.9),H=W*.5,Y=Math.min(b.height-H*.55,Math.max(H*.6,Math.min(3.8,b.height*.27)));const m=new THREE.Mesh(new THREE.PlaneGeometry(W,H),mat);m.position.set(e.x+nx*.045,Y,e.z+nz*.045);m.rotation.y=Math.atan2(nx,nz);g.add(m);wallSigns.push({id:b.id,x:m.position.x,y:m.position.y,z:m.position.z,nx,nz,width:W,height:H});}
}
// The initial two-estate view never draws outer buildings. Keep their exact data
// available for collision, scenery placement and the index, but stage GPU geometry.
const pendingOuter=buildings.filter(b=>b.outer);let outerBuilt=0,outerWarmup=0;
for(const b of buildings){if(!b.outer)buildReal(b);if(b.id==='硕果时代')site('硕果时代购物中心',b.x,b.z,'商场',outer,'开放地图建筑名称；外立面为示意',b.height+12)}
function prepareOuter(){if(outerWarmup&&window.cancelIdleCallback)cancelIdleCallback(outerWarmup);outerWarmup=0;while(outerBuilt<pendingOuter.length)buildReal(pendingOuter[outerBuilt++]);}
function warmOuter(deadline){
 outerWarmup=0;const start=performance.now();
 while(outerBuilt<pendingOuter.length&&deadline.timeRemaining()>2&&performance.now()-start<8)buildReal(pendingOuter[outerBuilt++]);
 if(outerBuilt<pendingOuter.length&&window.requestIdleCallback)outerWarmup=requestIdleCallback(warmOuter);
}
// A western entrance is supported by a public business address. Exact position and architecture are approximate.
const gate={x:-205,z:-65};const gateStone=new THREE.MeshStandardMaterial({color:0xb6a18a,roughness:.8});
for(const side of [-1,1]){box(core,gate.x,2.3,gate.z+side*5,1.8,4.6,1.6,gateStone);box(core,gate.x,4.65,gate.z+side*5,2.2,.35,2.1,materials.roof)}
box(core,gate.x,4.55,gate.z,1.8,.7,11.6,gateStone);const signCanvas=texCanvas('gate-wall',(c,w,h)=>{c.fillStyle='#32494a';c.fillRect(0,0,w,h);c.fillStyle='#eee3cc';c.font='bold 38px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText('西门',w/2,h/2)},256,80);const gateSign=new THREE.Mesh(new THREE.PlaneGeometry(7,.8),new THREE.MeshBasicMaterial({map:signCanvas}));gateSign.rotation.y=-Math.PI/2;gateSign.position.set(gate.x-.92,4.55,gate.z);core.add(gateSign);slab(core,gate.x-16,gate.z,32,8.2,materials.walk,.10);
const gateSite=site('西门（位置待核）',gate.x,gate.z,'示意入口',core,'公开地址确认有西门；门的位置和造型仍为近似示意',12);gateSite.sprite.scale.set(18,5,1);
const zoneLabels=[];for(const [n,x,z] of [['玺园方向（待核）',-125,-110],['锦园方向（待核）',145,-20]]){let l=label(core,n,x,110,z,'#356d64');l.scale.set(86,30,1);zoneLabels.push(l)}
const selectionMat=new THREE.MeshBasicMaterial({color:0x00e9cc,wireframe:true,transparent:true,opacity:.62});const highlight=new THREE.Mesh(boxGeom,selectionMat);scene.add(highlight);highlight.visible=false;
const orbit={azimuth:.79,elevation:.63,distance:575,target:new THREE.Vector3(0,10,0)};
const player={x:26,z:125,yaw:0,pitch:0};let watchDog=null,detailInspect=false,tour=null;let walkSpeed=6,measureMode=false,measurePoints=[];let pointer=null,dragged=false;const keys=new Set();const directions={KeyW:'w',ArrowUp:'w',KeyS:'s',ArrowDown:'s',KeyA:'a',ArrowLeft:'a',KeyD:'d',ArrowRight:'d'};
const map=$('map'),mapctx=map.getContext('2d');const ray=new THREE.Raycaster();
function activeBuildings(){return buildings.filter(b=>scope==='street'||!b.outer)}
// Preserve the south-side approach where possible. Never commit an invalid spawn.
function findWalkSpawn(b,blocked){
  for(const [dx,dz] of [[0,1],[0,-1],[1,0],[-1,0]]){
    const span=dx?b.w:b.d;
    for(let i=0;i<=40;i++){
      const step=span/2+8+3*i,x=b.x+dx*step,z=b.z+dz*step;
      if(!blocked(x,z))return {x,z};
    }
  }
  return null;
}
function choose(b,focus=false){if(focus&&tour)endTour(false);if(focus)stopDogWatch();selected=b||null;highlight.visible=!!b;if(!b){$('detailName').textContent='选择一栋建筑';$('detailInfo').textContent='点击地图或列表查看尺寸';return}
 highlight.position.set(b.x,b.height/2,b.z);highlight.scale.set(b.w+.6,b.height+.6,b.d+.6);
 $('detailName').textContent=b.outer?displayName(b):'模型编号 '+displayName(b);$('detailInfo').textContent=`${b.kind} · 约 ${b.height.toFixed(1)}m
${b.basis}\n底面东西/南北跨度 ${b.w} × ${b.d}m · ${b.area}m²`;if(focus){if(mode==='overview'){orbit.target.set(b.x,b.height*.35,b.z);orbit.distance=Math.max(100,b.height*2.2)}else{const spawn=findWalkSpawn(b,collision);if(spawn){player.x=spawn.x;player.z=spawn.z;player.yaw=Math.atan2(b.x-spawn.x,spawn.z-b.z);player.pitch=.08}else{modeSet('overview');orbit.target.set(b.x,b.height*.35,b.z);orbit.distance=Math.max(100,b.height*2.2);$('detailInfo').textContent+='\n附近没有可行走位置，已切换鸟瞰。'}}}
 document.querySelectorAll('[data-id]').forEach(el=>el.classList.toggle('active',el.dataset.id===b.id))}
function populate(){const l=$('buildingList');l.replaceChildren(...activeBuildings().map(b=>{let x=document.createElement('button');x.dataset.id=b.id;x.textContent=(b.outer?'':'模型 ')+displayName(b)+' · 约'+b.height+'m';x.onclick=()=>choose(b,true);return x}));$('extent').textContent=scope==='estate'?`${data.boundaryMetrics.width.toFixed(1)} × ${data.boundaryMetrics.depth.toFixed(1)}m`:'1950 × 1500m';$('buildingCount').textContent=activeBuildings().length+' 个轮廓';if(selected&&selected.outer&&scope==='estate')choose(null)}
function focusSite(st){if(st.group===outer&&scope!=='street')changeScope('street');modeSet('overview');choose(null);orbit.target.set(st.x,5,st.z);orbit.distance=st.category==='示意入口'?75:st.category==='产业园'?300:190;$('detailName').textContent=st.name;$('detailInfo').textContent=st.category+' · '+st.basis;}
function renderSites(){const q=$('siteSearch').value.trim().toLowerCase(),cat=$('siteCategory').value;const rows=sites.filter(st=>(!cat||st.category===cat)&&(!q||st.name.toLowerCase().includes(q)));$('siteList').replaceChildren(...rows.map(st=>{const b=document.createElement('button');b.textContent=st.category+' · '+st.name;b.type='button';b.dataset.site=st.name;b.onclick=()=>focusSite(st);return b}));$('siteCount').textContent=rows.length+' 处';}
$('siteSearch').oninput=renderSites;$('siteCategory').onchange=renderSites;renderSites();
function changeScope(s){if(tour)endTour(false);stopDogWatch();if(s==='street')prepareOuter();scope=s;measurePoints=[];$('measureText').textContent='在平面图上任选两点。';outer.visible=s==='street';$('estate').classList.toggle('active',s==='estate');$('street').classList.toggle('active',s==='street');orbit.target.set(s==='street'?325:0,10,s==='street'?-100:0);orbit.distance=s==='street'?2050:575;if(s==='estate'){player.x=26;player.z=125}populate()}
function modeSet(s){if(tour)endTour(false);stopDogWatch();mode=s;keys.clear();$('overview').classList.toggle('active',s==='overview');$('walk').classList.toggle('active',s==='walk');$('pad').hidden=s!=='walk';$('speedPanel').hidden=s!=='walk';$('modeText').textContent=s==='walk'?'行人视角 · 1.7 m':'鸟瞰视角 · 可拖动旋转';$('hint').textContent=s==='walk'?'WASD / 方向键行走 · 拖动屏幕转向 · 建筑碰撞':'拖动旋转 · 滚轮 / ＋－缩放 · 点击建筑';$('zoom').hidden=s==='walk'}
function inside(r,x,z){let c=false; for(let i=0,j=r.length-1;i<r.length;j=i++){const [a,b]=r[i],[p,q]=r[j];if((b>z)!==(q>z)&&x<(p-a)*(z-b)/(q-b)+a)c=!c}return c}
function contains(b,x,z){return inside(b.rings[0],x,z)&&!b.rings.slice(1).some(r=>inside(r,x,z))}
function collision(x,z){if(scope==='estate'?(Math.abs(x)>325||Math.abs(z)>165):(x< -650||x>1300||z< -850||z>650))return true;if(Math.abs(x-gate.x)<1.4&&Math.abs(Math.abs(z-gate.z)-5)<1.35)return true;return activeBuildings().some(b=>Math.abs(x-b.x)<b.w+1&&Math.abs(z-b.z)<b.d+1&&[[0,0],[.5,0],[-.5,0],[0,.5],[0,-.5]].some(([dx,dz])=>contains(b,x+dx,z+dz)))}
function movement(dt){if(mode!=='walk')return;let f=(keys.has('w')?1:0)-(keys.has('s')?1:0),r=(keys.has('d')?1:0)-(keys.has('a')?1:0);if(!f&&!r)return;let n=Math.hypot(f,r),speed=(keys.has('shift')?Math.min(25,Math.max(10,walkSpeed*1.5)):walkSpeed)*dt/n;let dx=(Math.sin(player.yaw)*f+Math.cos(player.yaw)*r)*speed,dz=(-Math.cos(player.yaw)*f+Math.sin(player.yaw)*r)*speed;const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.18));for(let j=0;j<steps;j++){if(!collision(player.x+dx/steps,player.z))player.x+=dx/steps;if(!collision(player.x,player.z+dz/steps))player.z+=dz/steps}}
function mapLim(){return scope==='estate'?{x:330,z:165,cx:0,cz:0}:{x:975,z:750,cx:325,cz:-100}}
function mapScale(){const l=mapLim();return Math.min((map.width-16)/(l.x*2),(map.height-16)/(l.z*2))}
const mapBackground=document.createElement('canvas'),bgctx=mapBackground.getContext('2d');let mapCacheScope=null,mapCacheSelected=null;
function drawMap(){let w=map.width,h=map.height,k=mapScale();const lim=mapLim(),px=x=>w/2+(x-lim.cx)*k,pz=z=>h/2+(z-lim.cz)*k;
if(mapCacheScope!==scope||mapCacheSelected!==selected||mapBackground.width!==w||mapBackground.height!==h){
 mapCacheScope=scope;mapCacheSelected=selected;mapBackground.width=w;mapBackground.height=h;
 bgctx.fillStyle='#88a97a';bgctx.fillRect(0,0,w,h);
function poly(r,col){bgctx.beginPath();r.forEach(([x,z],i)=>i?bgctx.lineTo(px(x),pz(z)):bgctx.moveTo(px(x),pz(z)));bgctx.closePath();bgctx.fillStyle=col;bgctx.fill()}
for(const r of data.boundary)poly(r[0],'#c4d5aa');
for(const r of data.roads){if(!r.core&&scope==='estate')continue;bgctx.beginPath();r.points.forEach(([x,z],i)=>i?bgctx.lineTo(px(x),pz(z)):bgctx.moveTo(px(x),pz(z)));bgctx.strokeStyle='#667178';bgctx.lineWidth=Math.max(1,r.width*k);bgctx.stroke()}
for(const b of activeBuildings())poly(b.rings[0],b===selected?'#00e9cc':'#536c7a');for(const st of sites){if(st.group===outer&&scope==='estate')continue;bgctx.fillStyle=siteColors[st.category];bgctx.beginPath();bgctx.arc(px(st.x),pz(st.z),3.4,0,Math.PI*2);bgctx.fill();}
}
mapctx.drawImage(mapBackground,0,0);
if(tour&&scope==="street"){mapctx.strokeStyle="#ffdc85";mapctx.lineWidth=2.6;mapctx.beginPath();city.paths.guide.vertices.forEach(([x,z],i)=>i?mapctx.lineTo(px(x),pz(z)):mapctx.moveTo(px(x),pz(z)));mapctx.stroke();}
if(measurePoints.length){mapctx.strokeStyle='#ffdb6e';mapctx.fillStyle='#ffdb6e';mapctx.lineWidth=2;mapctx.beginPath();measurePoints.forEach(([x,z],i)=>i?mapctx.lineTo(px(x),pz(z)):mapctx.moveTo(px(x),pz(z)));mapctx.stroke();for(const [x,z] of measurePoints){mapctx.beginPath();mapctx.arc(px(x),pz(z),3,0,Math.PI*2);mapctx.fill()}}mapctx.save();mapctx.translate(px(player.x),pz(player.z));mapctx.rotate(player.yaw);mapctx.fillStyle='#fff1a4';mapctx.beginPath();mapctx.moveTo(0,-6);mapctx.lineTo(4,5);mapctx.lineTo(-4,5);mapctx.fill();mapctx.restore();mapctx.fillStyle='#fff';mapctx.font='bold 11px sans-serif';mapctx.fillText('N ↑',9,13);mapctx.fillRect(9,h-10,100*k,2);mapctx.fillText('100m',12,h-13)}
map.addEventListener('pointerup',e=>{if(tour)endTour(false);const r=map.getBoundingClientRect(),k=mapScale(),x=((e.clientX-r.left)/r.width*map.width-map.width/2)/k+mapLim().cx,z=((e.clientY-r.top)/r.height*map.height-map.height/2)/k+mapLim().cz;if(measureMode){if(measurePoints.length===2)measurePoints=[];measurePoints.push([x,z]);$('measureText').textContent=measurePoints.length===2?'直线距离 '+Math.hypot(measurePoints[1][0]-measurePoints[0][0],measurePoints[1][1]-measurePoints[0][1]).toFixed(1)+' 米':'请选择第二点';return}let st=sites.find(st=>(scope==='street'||st.group===core)&&Math.hypot(st.x-x,st.z-z)<5/k);if(st){focusSite(st);return}let hit=activeBuildings().find(b=>contains(b,x,z));if(hit)choose(hit,true);else if(mode==='overview')orbit.target.set(x,6,z)});
function resize(){const r=$('viewport').getBoundingClientRect();renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.fov=camera.aspect<1?75:55;camera.updateProjectionMatrix()}
const cv=$('world');cv.addEventListener('pointerdown',e=>{if(tour)return;stopDogWatch();pointer={x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY};dragged=false;cv.setPointerCapture(e.pointerId)});
cv.addEventListener('pointermove',e=>{if(!pointer)return;const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;if(Math.abs(e.clientX-pointer.startX)+Math.abs(e.clientY-pointer.startY)>6)dragged=true;pointer.x=e.clientX;pointer.y=e.clientY;if(mode==='overview'){orbit.azimuth-=dx*.007;orbit.elevation=THREE.MathUtils.clamp(orbit.elevation+dy*.006,.18,1.35)}else{player.yaw+=dx*.004;player.pitch=THREE.MathUtils.clamp(player.pitch-dy*.004,-1.50,1.50)}});
cv.addEventListener('pointerup',e=>{if(tour){pointer=null;return;}if(!dragged&&mode==='overview'){const r=cv.getBoundingClientRect();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),camera);const stHit=ray.intersectObjects(sites.filter(st=>st.group===core||scope==='street').map(st=>st.sprite))[0];if(stHit){focusSite(sites.find(st=>st.sprite===stHit.object));pointer=null;return}const hit=ray.intersectObjects(activeBuildings().map(b=>b.mesh))[0];if(hit)choose(hit.object.userData.info)}pointer=null});cv.addEventListener('pointercancel',()=>pointer=null);
cv.addEventListener('wheel',e=>{if(mode==='overview'){e.preventDefault();orbit.distance=THREE.MathUtils.clamp(orbit.distance*Math.exp(e.deltaY*.001),45,2400)}},{passive:false});
window.addEventListener('keydown',e=>{if(['INPUT','SELECT','TEXTAREA'].includes(e.target.tagName))return;if(directions[e.code]){if(tour)endTour(false);stopDogWatch();e.preventDefault();keys.add(directions[e.code])}if(e.code==='ShiftLeft'||e.code==='ShiftRight')keys.add('shift')});window.addEventListener('keyup',e=>{keys.delete(directions[e.code]);if(e.code==='ShiftLeft'||e.code==='ShiftRight')keys.delete('shift')});window.addEventListener('blur',()=>keys.clear());
for(const btn of document.querySelectorAll('[data-dir]')){const clear=()=>keys.delete(btn.dataset.dir);btn.addEventListener('pointerdown',e=>{stopDogWatch();e.preventDefault();btn.setPointerCapture(e.pointerId);keys.add(btn.dataset.dir)});btn.addEventListener('pointerup',clear);btn.addEventListener('pointercancel',clear);btn.addEventListener('lostpointercapture',clear)}
$('estate').onclick=()=>changeScope('estate');$('street').onclick=()=>changeScope('street');$('overview').onclick=()=>modeSet('overview');$('walk').onclick=()=>modeSet('walk');
$('plus').onclick=()=>orbit.distance=Math.max(45,orbit.distance*.82);$('minus').onclick=()=>orbit.distance=Math.min(2400,orbit.distance*1.22);$('reset').onclick=()=>{if(tour)endTour(false);stopDogWatch();player.x=26;player.z=125;player.yaw=0;player.pitch=0;orbit.target.set(scope==='street'?325:0,10,scope==='street'?-100:0);orbit.distance=scope==='street'?2050:575;orbit.azimuth=.79;orbit.elevation=.63;choose(null)};
function setSpeed(v){walkSpeed=Math.max(1.5,Math.min(20,Number(v)||6));$('speedRange').value=walkSpeed;$('speedValue').textContent=walkSpeed+'m/s';for(const x of document.querySelectorAll('[data-speed]'))x.classList.toggle('active',Number(x.dataset.speed)===walkSpeed)}
$('speedRange').oninput=e=>setSpeed(e.target.value);for(const x of document.querySelectorAll('[data-speed]'))x.onclick=()=>setSpeed(x.dataset.speed);setSpeed(6);$('measure').onclick=()=>{measureMode=!measureMode;measurePoints=[];$('measure').classList.toggle('active',measureMode);$('measure').setAttribute('aria-pressed',String(measureMode));$('measureText').textContent=measureMode?'请选择第一点':'在平面图上任选两点。'};
const atmosphere=installAtmosphere(THREE,scene,camera,sun,hemi,{lat:27.9518,lon:116.3638,tz:8,radius:2600});
$('weatherButton').addEventListener('click',()=>{if(!$('weatherPanel').hidden)closeCityPanel();});
function lookBody(which){const p=which==='solar'?atmosphere.state.solar:atmosphere.state.lunar;if(p.altitude<=0){$('astroHint').textContent='该天体目前在地平线以下。请调整时间。';return}modeSet('walk');player.yaw=p.azimuth*Math.PI/180;player.pitch=Math.min(1.54,p.altitude*Math.PI/180);$('weatherPanel').hidden=true;$('weatherButton').setAttribute('aria-expanded','false');$('astroHint').textContent=''}
$('lookSun').onclick=()=>lookBody('solar');$('lookMoon').onclick=()=>lookBody('lunar');
// Static footprint candidates indexed on 64 m cells. Every caller still uses
// the original exact AABB predicate; the index only discards distant buildings.
const footprintGrid=new Map(),gridSize=64;
const key=(i,j)=>i+','+j;
for(const b of buildings){
 for(let i=Math.floor((b.x-b.w/2-5)/gridSize);i<=Math.floor((b.x+b.w/2+5)/gridSize);i++)
 for(let j=Math.floor((b.z-b.d/2-5)/gridSize);j<=Math.floor((b.z+b.d/2+5)/gridSize);j++){
  const k=key(i,j);if(!footprintGrid.has(k))footprintGrid.set(k,[]);footprintGrid.get(k).push(b);
 }
}
function footprintBlocked(x,z,r,padding){
 const candidates=r+padding<=5?(footprintGrid.get(key(Math.floor(x/gridSize),Math.floor(z/gridSize)))||[]):buildings;
 return candidates.some(b=>Math.abs(x-b.x)<b.w/2+r+padding&&Math.abs(z-b.z)<b.d/2+r+padding)
}
const scenery=installScenery(THREE,{core,outer,roads:data.roads,insideCore:(x,z)=>data.boundary.some(r=>inside(r[0],x,z)&&!r.slice(1).some(h=>inside(h,x,z))),blocked:(x,z,r)=>footprintBlocked(x,z,r,2),boxGeom,roadMaterial:materials.road});
const pedestrians=installPedestrians(THREE,{core,outer,roads:data.roads,blocked:(x,z,r)=>footprintBlocked(x,z,r,.6)});
const streetDetails=installStreetDetails(THREE,{core,outer,roads:data.roads,blocked:(x,z,r)=>footprintBlocked(x,z,r,.6)});
const city=installCity(THREE,{core,outer,roads:data.roads,blocked:(x,z,r)=>footprintBlocked(x,z,r,.6),boxGeom});
const trip=guideTrip(city.paths.guide);
let cityClock=0,quality='high',activity=activityAt(atmosphere.state.minutes),qualityPref='auto';
let prepId=0,cityUIAt=-1;
function setQuality(pref){
 qualityPref=['auto','low','medium','high'].includes(pref)?pref:'auto';
 quality=qualityPref==='auto'?((matchMedia('(pointer:coarse)').matches||innerWidth<760)?'low':'high'):qualityPref;
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,{low:1,medium:1.3,high:1.65}[quality]));$('quality').value=qualityPref;resize();
}
$('quality').onchange=()=>setQuality($('quality').value);setQuality('auto');
function setTime(minutes){$('sceneTime').value=minutes;atmosphere.update();}
for(const b of document.querySelectorAll('[data-city-hour]'))b.onclick=()=>setTime(Number(b.dataset.cityHour)*60);
$('cityButton').onclick=()=>{const p=$('cityPanel');p.hidden=!p.hidden;$('cityButton').setAttribute('aria-expanded',String(!p.hidden));$('weatherPanel').hidden=true;$('weatherButton').setAttribute('aria-expanded','false');};
function showTourUI(show){$('tourHUD').hidden=!show;$('viewport').classList.toggle('city-tour',show);$('tourStart').disabled=show;}
function closeCityPanel(){$('cityPanel').hidden=true;$('cityButton').setAttribute('aria-expanded','false');}
function restoreTourSnapshot(saved){
 changeScope(saved.scope);modeSet(saved.mode);Object.assign(player,saved.player);orbit.target.copy(saved.target);orbit.distance=saved.distance;orbit.azimuth=saved.azimuth;orbit.elevation=saved.elevation;
}
function endTour(restore=true){
 const old=tour;if(!old)return;
 tour=null;prepId++;showTourUI(false);
 if(restore)restoreTourSnapshot(old.saved);else modeSet('walk');if(old.preparing&&outerBuilt<pendingOuter.length&&window.requestIdleCallback&&!outerWarmup)outerWarmup=requestIdleCallback(warmOuter);
 $('tourStart').textContent='一键导览 · 迎凤公园';
}
async function startTour(){
 if(tour)return;const token=++prepId;
 const saved={scope,mode,player:{...player},target:orbit.target.clone(),distance:orbit.distance,azimuth:orbit.azimuth,elevation:orbit.elevation};
 stopDogWatch();closeCityPanel();$('weatherPanel').hidden=true;$('weatherButton').setAttribute('aria-expanded','false');
 tour={saved,elapsed:0,paused:false,preparing:true,position:null};showTourUI(true);
 $('tourStatus').textContent='正在准备街区…';$('tourProgress').value=0;$('tourPause').disabled=true;$('tourPause').textContent='暂停';
 $('viewport').scrollIntoView({block:'start',behavior:'instant'});
 // Chunks yield to input/rendering. Do not expose half-built pickables.
 if(outerWarmup&&window.cancelIdleCallback)cancelIdleCallback(outerWarmup);outerWarmup=0;
 while(outerBuilt<pendingOuter.length&&tour&&token===prepId){
  const until=performance.now()+8;
  do{buildReal(pendingOuter[outerBuilt++]);}while(outerBuilt<pendingOuter.length&&performance.now()<until);
  await new Promise(resolve=>requestAnimationFrame(resolve));
 }
 if(!tour||token!==prepId)return;
 const current=tour;tour=null;changeScope('street');modeSet('walk');tour=current;
 mode='guide';$('pad').hidden=true;$('speedPanel').hidden=true;$('zoom').hidden=true;keys.clear();
 cityClock=trip.clockStart;cityUIAt=-1;tour.preparing=false;tour.position=trip.at(0);
 $('tourPause').disabled=false;$('tourStatus').textContent='两园附近 → 迎凤公园旁';
}
$('tourStart').onclick=startTour;
$('tourPause').onclick=()=>{if(!tour||tour.preparing)return;tour.paused=!tour.paused;$('tourPause').textContent=tour.paused?'继续':'暂停';};
$('tourExit').onclick=()=>endTour(true);
function tickTour(dt){
 if(!tour||tour.preparing)return;
 if(!tour.paused)tour.elapsed=Math.min(trip.duration,tour.elapsed+dt);
 cityClock=trip.clockStart+tour.elapsed;const p=trip.at(tour.elapsed);tour.position=p;
 player.x=p.x;player.z=p.z;const stop=city.paths.guide.lengths[3]-20,pan=Math.max(0,1-Math.abs(p.distance-stop)/12);player.yaw=Math.atan2(p.dx,-p.dz)+pan*.49;player.pitch=-.025+pan*.12;
 $('tourProgress').value=p.progress*100;
 const label=p.phase==='red'?'模拟红灯 · 等待通行':p.phase==='depart'?'绿灯通行 · 即将到达':'沿钟岭大道漫游';
 $('tourStatus').textContent=(tour.paused?'已暂停 · ':'')+label+' · '+Math.round(p.distance)+' / '+Math.round(city.paths.guide.total)+'m';
 if(p.phase==='arrived'){
  tour=null;showTourUI(false);modeSet('walk');
  const a=city.paths.arrival;if(!collision(a.x,a.z)){player.x=a.x;player.z=a.z;player.yaw=Math.PI;player.pitch=0;}else{modeSet('overview');orbit.target.set(a.x,5,a.z);orbit.distance=65;}
  $('hint').textContent='已到达迎凤公园旁 · 可自由漫游（模拟导览）';$('tourStart').textContent='再走一次 · 迎凤公园';
 }
}

// Sub-meter details are invisible in the default distant overview. Preserve every
// coordinate, animate positions, and only send these extra meshes to the GPU near street level.
let detailVisible=false;pedestrians.setDogDetailVisible(false);streetDetails.setVisible(false);
function updateDetailVisibility(){const visible=mode==='walk'||mode==='guide'||orbit.distance<170;if(visible===detailVisible)return;detailVisible=visible;pedestrians.setDogDetailVisible(visible);streetDetails.setVisible(visible);}

$('pedestrianCount').textContent=pedestrians.count+' 位模拟行人（两园周边 '+pedestrians.coreCount+' 位），其中 '+pedestrians.dogWalkers.length+' 组牵狗散步';
$('streetDetailCount').textContent='全街区 '+streetDetails.manholes.length+' 个示意井盖 · 路面纹理和位置非实测';
function beginDetailInspect(label){detailInspect=true;$('viewport').classList.add('detail-inspecting');$('modeText').textContent=label;$('hint').textContent='移动、拖动或点步行漫游可退出观察';$('weatherPanel').hidden=true;$('weatherButton').setAttribute('aria-expanded','false');}
function stopDogWatch(){if(!watchDog&&!detailInspect)return;watchDog=null;detailInspect=false;$('viewport').classList.remove('detail-inspecting');$('modeText').textContent='行人视角 · 1.7 m';$('hint').textContent='WASD / 方向键行走 · 拖动屏幕转向 · 建筑碰撞';}
function lookAtStreetDetail(x,z,height,distance){for(let i=0;i<12;i++){const a=i*Math.PI/6,X=x+Math.sin(a)*distance,Z=z-Math.cos(a)*distance;if(collision(X,Z)||[.25,.5,.75].some(k=>collision(X+(x-X)*k,Z+(z-Z)*k)))continue;modeSet('walk');player.x=X;player.z=Z;player.yaw=Math.atan2(x-X,Z-z)+(camera.aspect<1?.23:0);player.pitch=Math.atan2(height-1.7,distance);$('viewport').scrollIntoView({block:'start',behavior:'instant'});return true;}return false;}
$('lookDog').onclick=()=>{const options=pedestrians.dogWalkers.filter(d=>scope==='street'||d.core).sort((a,b)=>Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z));for(const d of options){const x=(d.x+d.owner.x)*.5,z=(d.z+d.owner.z)*.5;if(!lookAtStreetDetail(x,z,1.45,4))continue;watchDog={dog:d,dx:player.x-x,dz:player.z-z};beginDetailInspect('跟随牵狗行人');return;}};
$('lookManhole').onclick=()=>{const options=streetDetails.manholes.filter(d=>scope==='street'||d.core).sort((a,b)=>Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z));for(const d of options)if(lookAtStreetDetail(d.x,d.z,.95,2.65)){beginDetailInspect('近看道路井盖');return;}};
function trackDog(){if(!watchDog)return;const {dog,dx,dz}=watchDog,x=(dog.x+dog.owner.x)*.5,z=(dog.z+dog.owner.z)*.5,X=x+dx,Z=z+dz,travel=Math.hypot(X-player.x,Z-player.z);if(travel>12){stopDogWatch();return;}const n=Math.max(1,Math.ceil(travel/.4)),vx=(X-player.x)/n,vz=(Z-player.z)/n;for(let i=0;i<n;i++){if(collision(player.x+vx,player.z+vz))break;player.x+=vx;player.z+=vz;}const d=Math.hypot(x-player.x,z-player.z);if(d>12){stopDogWatch();return;}player.yaw=Math.atan2(x-player.x,player.z-z)+(camera.aspect<1?.23:0);player.pitch=Math.atan2(1.45-1.7,d);}

$('lookPedestrian').onclick=()=>{const active=pedestrians.pedestrians.filter(p=>p.active&&(scope==='street'||p.core));active.sort((a,b)=>Math.hypot(a.x-player.x,a.z-player.z)-Math.hypot(b.x-player.x,b.z-player.z));for(const p of active){for(let i=0;i<8;i++){const a=i*Math.PI/4,x=p.x+Math.sin(a)*6,z=p.z-Math.cos(a)*6;if(collision(x,z))continue;modeSet('walk');player.x=x;player.z=z;player.yaw=Math.atan2(p.x-x,z-p.z);player.pitch=-.03;$('viewport').scrollIntoView({block:'start',behavior:'instant'});return}}};
const music=$('backgroundMusic'),musicBtn=$('musicToggle'),volume=$('musicVolume'),musicStatus=$('musicStatus');music.volume=.35;volume.oninput=()=>{music.volume=Number(volume.value)/100;music.muted=Number(volume.value)===0;};musicBtn.onclick=async()=>{if(!music.paused){music.pause();return}try{await music.play();}catch{musicStatus.textContent='音频无法播放，请重试'}};music.addEventListener('playing',()=>{musicBtn.textContent='暂停音乐';musicBtn.setAttribute('aria-pressed','true');musicStatus.textContent='街角微风 · 原创'});music.addEventListener('pause',()=>{musicBtn.textContent='播放音乐';musicBtn.setAttribute('aria-pressed','false');musicStatus.textContent='音乐已暂停'});music.addEventListener('error',()=>{musicStatus.textContent='音频加载失败'});
let screenExpanded=false,screenScroll=0;
document.body.addEventListener('gameviewchange',e=>{const expanded=!!e.detail?.expanded;if(expanded===screenExpanded)return;screenExpanded=expanded;if(expanded){screenScroll=window.scrollY;$('viewport').scrollIntoView({block:'start',behavior:'instant'});}else window.scrollTo({top:screenScroll,behavior:'instant'});resize();});
new ResizeObserver(resize).observe($('viewport'));resize();populate();modeSet('overview');let last=performance.now();
let readyShown=false;
function frame(t){let dt=Math.min(.2,Math.max(0,(t-last)/1000));last=t;if(tour&&!tour.preparing)tickTour(dt);else cityClock+=dt;movement(dt);updateDetailVisibility();activity=activityAt(atmosphere.state.minutes);const following=!!watchDog;if(following){pedestrians.frame(t,activity);trackDog();}
 if(mode==='overview'){const c=Math.cos(orbit.elevation);camera.position.set(orbit.target.x+Math.sin(orbit.azimuth)*orbit.distance*c,orbit.target.y+Math.sin(orbit.elevation)*orbit.distance,orbit.target.z+Math.cos(orbit.azimuth)*orbit.distance*c);camera.lookAt(orbit.target)}else{const eye=mode==='guide'?2.7:1.7;camera.position.set(player.x,eye,player.z);camera.lookAt(player.x+Math.sin(player.yaw)*Math.cos(player.pitch),eye+Math.sin(player.pitch),player.z-Math.cos(player.yaw)*Math.cos(player.pitch))}
 $('coords').textContent=mode==='walk'?`E ${player.x.toFixed(1)}m · N ${(-player.z).toFixed(1)}m`:'单位：1 场景单位 = 1 米';drawMap();atmosphere.frame(t,dt);scenery.frame(t,dt,1-atmosphere.state.day,activity.traffic,scope==='street'?city.managed:null,quality);if(!following)pedestrians.frame(t,activity);city.frame(cityClock,atmosphere.state.minutes,1-atmosphere.state.day,atmosphere.state.weather,scope,quality);materials.road.roughness=atmosphere.state.weather==='rain'?.37:1;if(t-cityUIAt>250){cityUIAt=t;const active=pedestrians.pedestrians.filter(p=>p.active&&(scope==='street'||p.core));$('citySummary').textContent=activity.name.split(' · ')[0]+' · '+active.length+' 位行人';$('cityTraffic').textContent=scope==='street'?'模拟路口：东西 '+({green:'绿灯',red:'红灯',amber:'黄灯'})[city.state.signal.ew]+' / 南北 '+({green:'绿灯',red:'红灯',amber:'黄灯'})[city.state.signal.ns]:'周边街区可看模拟红绿灯和公交';}for(const l of zoneLabels)l.visible=mode==='overview';for(const b of buildings){if(!b.sprite)continue;b.sprite.visible=mode==='overview'||Math.hypot(player.x-b.x,player.z-b.z)<100;}for(const st of sites)st.sprite.visible=mode==='overview'||Math.hypot(player.x-st.x,player.z-st.z)<130;for(const m of fsMats)m.emissiveIntensity=(1-atmosphere.state.day)*.65;renderer.render(scene,camera);
 if(!readyShown){readyShown=true;const loading=$('mapLoading');if(loading)loading.hidden=true;if(window.requestIdleCallback)outerWarmup=requestIdleCallback(warmOuter);}
 requestAnimationFrame(frame)}
window.__demo={get state(){return {scope,mode,city:{...city.state,activity,quality,clock:cityClock,tour:tour?{elapsed:tour.elapsed,paused:tour.paused,preparing:tour.preparing,position:tour.position,duration:trip.duration}:null,renderPixelRatio:renderer.getPixelRatio()},position:{...player},watchingDog:!!watchDog,detailInspect,detailVisible,buildings:activeBuildings().map(({id,x,z,w,d,height})=>({id,x,z,w,d,height})),selected:selected?.id,speed:walkSpeed,atmosphere:{...atmosphere.state},scenery:{...scenery.stats,pedestrians:pedestrians.count,corePedestrians:pedestrians.coreCount,dogWalkers:pedestrians.dogWalkers.length,manholes:streetDetails.manholes.length},dogWalkers:pedestrians.dogWalkers.map(d=>({x:d.x,z:d.z,ownerX:d.owner.x,ownerZ:d.owner.z,core:d.core,yaw:d.yaw,leashLength:d.leashLength})),manholes:streetDetails.manholes.map(d=>({...d})),pedestrians:pedestrians.pedestrians.map(p=>({x:p.x,z:p.z,core:p.core,active:p.active,behavior:p.behavior})),wallSigns:wallSigns.map(s=>({...s})),sites:sites.map(({name,x,z,category,basis})=>({name,x,z,category,basis})),vehicles:scenery.vehicles.map(v=>({x:v.g.position.x,z:v.g.position.z,visible:v.visible&&v.group.visible})),birds:scenery.birds.map(v=>({x:v.g.position.x,z:v.g.position.z})),measurePoints:measurePoints.map(p=>p.slice())}},collision};
requestAnimationFrame(frame);
