import {pilotPaths,trafficAt,signalState,activityAt,managedRoad} from './living-city.js';
export function installCity(THREE,{core,outer,roads,blocked,boxGeom}){
 const paths=pilotPaths(roads),root=new THREE.Group(),near=new THREE.Group();outer.add(root);core.add(near);
 const mat=(c,em=0)=>new THREE.MeshStandardMaterial({color:c,roughness:.75,emissive:em,emissiveIntensity:0});
 const steel=mat(0x434e54),cream=mat(0xd0c5a7),teal=mat(0x367c79),yellow=mat(0xe1c66d),red=mat(0xb04c43),glass=mat(0x6d9bb7),warm=mat(0xf0d38f,0xffc76d);
 function box(group,x,y,z,w,h,d,m){const obj=new THREE.Mesh(boxGeom,m);obj.position.set(x,y,z);obj.scale.set(w,h,d);group.add(obj);return obj}
 const roadSegs=roads.flatMap(r=>r.points.slice(1).map((b,i)=>({a:r.points[i],b,w:r.width})));
 function clearance(x,z){return Math.min(...roadSegs.map(({a,b,w})=>{const dx=b[0]-a[0],dz=b[1]-a[1],k=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a[0]-k*dx,z-a[1]-k*dz)-w/2}));}
 const fixtures=[];
 const safe=(x,z,r)=>clearance(x,z)>r+.15&&!blocked(x,z,r)&&fixtures.every(p=>Math.hypot(x-p.x,z-p.z)>r+p.r+.3);
 function place(group,x,z,r,fn){if(!safe(x,z,r))return false;const g=new THREE.Group();g.position.set(x,0,z);group.add(g);fn(g);fixtures.push({x,z,r,group:g});return true}
 function sign(group,words,x,y,z,w,h,color='#24585e'){
  const c=document.createElement('canvas');c.width=256;c.height=80;const ctx=c.getContext('2d');ctx.fillStyle=color;ctx.fillRect(0,0,256,80);ctx.fillStyle='#fff';ctx.font='bold 31px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(words,128,40,245);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const s=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,depthTest:true}));s.position.set(x,y,z);s.scale.set(w,h,1);group.add(s);return s;
 }
 const lights=[];
 function trafficLight(g,axis){if(axis==='ew')g.rotation.y=Math.PI/2;box(g,0,2.15,0,.19,4.3,.19,steel);box(g,0,4.6,0,.66,1.36,.7,steel);
 for(let i=0;i<3;i++){const color=[0xf62228,0xffb82e,0x20e778][i],m=mat(color,color);m.color.setHex(0x354046);const y=5.04-i*.42;box(g,0,y,-.39,.43,.31,.1,m);box(g,0,y,.39,.43,.31,.1,m);lights.push({m,color,phase:['red','amber','green'][i],axis});}}
 // Each axis is a simulated control, not a surveyed signal position.
 const ewPlaced=place(root,843,138,1.0,g=>trafficLight(g,'ew'))||place(root,831,135,1.0,g=>trafficLight(g,'ew'));
 const nsPlaced=place(root,844,109,1.0,g=>trafficLight(g,'ns'))||place(root,867,107,1.0,g=>trafficLight(g,'ns'));
 let breakfast=null;
 for(const x of [85,115,145,175,205])if(place(near,x,136.5,2.4,g=>{breakfast=g;box(g,0,.65,0,3,1.3,1.3,cream);box(g,0,1.4,0,3.35,.17,1.65,teal);for(const a of [-1.4,1.4])box(g,a,2,0,.12,1.8,.12,steel);box(g,0,2.9,0,3.5,.18,2.05,red);box(g,0,1.63,0,1.2,.28,.4,warm);sign(g,'模拟早餐摊',0,3.5,0,4.5,1.4);breakfast.queue=new THREE.Group();g.add(breakfast.queue);for(let i=0;i<3;i++){const px=-1.1+i*1.1,pz=1.65;box(breakfast.queue,px,.8,pz,.4,1.1,.29,[teal,red,cream][i]);box(breakfast.queue,px,1.5,pz,.25,.25,.25,cream);}}))break;
 let stop=null;for(const x of [928,942,955])if(place(root,x,136.5,1.8,g=>{stop=g;box(g,-1.2,1.3,.7,.12,2.6,.12,steel);box(g,1.2,1.3,.7,.12,2.6,.12,steel);box(g,0,2.7,.2,3.4,.16,1.7,teal);box(g,0,1.5,.85,3.0,2.2,.10,glass);box(g,0,.48,.4,2.2,.12,.42,cream);sign(g,'模拟公交站',0,3.3,0,4.6,1.3);}))break;
 for(const [group,x,z] of [[near,50,134.8],[near,228,135.4],[root,950,135.6],[root,1020,136.5]])place(group,x,z,.65,g=>{box(g,0,.45,0,.7,.9,.65,teal);box(g,0,.98,0,.8,.17,.72,steel);});
 for(const [group,x,z] of [[near,244,135.5],[root,971,136.5]])place(group,x,z,.55,g=>{box(g,0,.45,0,.40,.9,.40,red);box(g,0,.92,0,.52,.2,.52,red);box(g,0,.6,0,.74,.20,.26,red);});
 const puddles=new THREE.Group(),puddlesNear=new THREE.Group();root.add(puddles);near.add(puddlesNear);
 const water=new THREE.MeshStandardMaterial({color:0x798d9b,roughness:.12,metalness:.32,transparent:true,opacity:.64,depthWrite:false});
 for(const [group,x,z] of [[puddlesNear,125,125.4],[puddlesNear,265,125.8],[puddles,520,127.7],[puddles,750,129.4],[puddles,980,130.2]]){if(blocked(x,z,1)||clearance(x,z)>0)continue;const m=new THREE.Mesh(new THREE.CircleGeometry(1,16),water);m.rotation.x=-Math.PI/2;m.rotation.z=.33;m.scale.set(2.1,.8,1);m.position.set(x,.087,z);group.add(m);}
 // Instanced colored car/bus boxes: capped pool, no per-car draw calls.
 const pool=new THREE.InstancedMesh(boxGeom,new THREE.MeshStandardMaterial({color:0xffffff,roughness:.73}),18*8);
 pool.instanceMatrix.setUsage(THREE.DynamicDrawUsage);pool.frustumCulled=false;pool.count=0;root.add(pool);
 const obj=new THREE.Object3D(),color=new THREE.Color(),palette=[0xc4dbe4,0xe0b766,0x935d55,0x5886ae,0x416b67];
 let vehicles=[],sig=signalState(0),lastTime=NaN,lastActivity='';
 function updateTraffic(t,act){
  vehicles=trafficAt(paths,t,act);
  let n=0;
  function part(v,x,y,z,w,h,d,c){obj.position.set(v.x+Math.cos(v.yaw)*x+Math.sin(v.yaw)*z,y,v.z-Math.sin(v.yaw)*x+Math.cos(v.yaw)*z);obj.rotation.set(0,v.yaw,0);obj.scale.set(w,h,d);obj.updateMatrix();pool.setMatrixAt(n,obj.matrix);pool.setColorAt(n,color.set(c));n++;}
  for(const v of vehicles){const len=v.bus?8:4.2,W=v.bus?2.48:1.82;part(v,0,v.bus?1.35:.7,0,W,v.bus?2.25:.86,len,v.bus?0x92d4bd:palette[Math.abs(v.cycle)%palette.length]);part(v,0,v.bus?2.37:1.28,-.15,W*.92,v.bus?.61:.60,len*.85,0x6c94a7);for(const x of [-W*.46,W*.46])for(const z of [-len*.31,len*.31])part(v,x,.37,z,.32,.65,.65,0x252a2c);part(v,0,.58,len*.5-.02,W*.8,.15,.1,v.speed===0?0xff392a:0x8c2427);part(v,0,.65,-len*.5+.02,W*.8,.17,.11,0xf8efc2);}
  pool.count=n;pool.instanceMatrix.needsUpdate=true;pool.instanceColor.needsUpdate=true;
 }
 function frame(time,minutes,night,weather,scope,quality){
  const act=activityAt(minutes);sig=signalState(time);
  if(scope==='street'&&(Math.abs(time-lastTime)>.015||!Number.isFinite(lastTime)||lastActivity!==act.name)){updateTraffic(time,act);lastTime=time;lastActivity=act.name;}
  for(const l of lights){const on=sig[l.axis]===l.phase;l.m.color.setHex(on?l.color:0x354046);l.m.emissiveIntensity=on?2.4:0;}
  warm.emissiveIntensity=night*2.1;if(breakfast){breakfast.visible=act.breakfast||night<.5;breakfast.queue.visible=act.breakfast;}
  puddles.visible=puddlesNear.visible=weather==='rain'&&quality!=='low';
  return act;
 }
 const managed=new Set(roads.filter(r=>managedRoad(r,paths)));
 return {paths,frame,managed:r=>managed.has(r),get state(){return {signal:sig,vehicles,signals:Number(ewPlaced)+Number(nsPlaced),breakfast:!!breakfast,breakfastOpen:!!breakfast?.queue.visible,busStop:!!stop,fixtures:fixtures.map(({x,z,r})=>({x,z,r})),puddles:puddles.children.length+puddlesNear.children.length};}};
}
