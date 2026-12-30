export function installScenery(THREE,{core,outer,roads,insideCore,blocked,boxGeom,roadMaterial}){
 let seed=8271;const R=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};const obj=new THREE.Object3D();
 const stats={trees:0,shrubs:0,flowers:0,grass:0,cars:0,bikes:0,birds:0,lamps:0};
 const routeSegments=[];
 for(const r of roads){for(let i=1;i<r.points.length;i++){const [x,z]=r.points[i-1],[X,Z]=r.points[i];if(Math.hypot(X-x,Z-z)>.1)routeSegments.push({x,z,X,Z,w:r.width,core:r.core})}}
 // All comparisons use cutoffs <=28 m. Distant segments cannot change
 // any placement decision; retain the original projection/clearance calculation.
 const roadCells=new Map(),roadCell=64;
 for(const s of routeSegments){const margin=s.w/2+28;
  for(let i=Math.floor((Math.min(s.x,s.X)-margin)/roadCell);i<=Math.floor((Math.max(s.x,s.X)+margin)/roadCell);i++)
  for(let j=Math.floor((Math.min(s.z,s.Z)-margin)/roadCell);j<=Math.floor((Math.max(s.z,s.Z)+margin)/roadCell);j++){
   const k=i+','+j;if(!roadCells.has(k))roadCells.set(k,[]);roadCells.get(k).push(s);
  }
 }
 function roadDistance(x,z){let min=Infinity;for(const s of roadCells.get(Math.floor(x/roadCell)+','+Math.floor(z/roadCell))||[]){const dx=s.X-s.x,dz=s.Z-s.z,t=Math.max(0,Math.min(1,((x-s.x)*dx+(z-s.z)*dz)/(dx*dx+dz*dz)));min=Math.min(min,Math.hypot(x-s.x-dx*t,z-s.z-dz*t)-s.w/2)}return min}
 const material=c=>new THREE.MeshStandardMaterial({color:c,roughness:.86});
 const trunk=new THREE.CylinderGeometry(.22,.32,1,6),leaf=new THREE.IcosahedronGeometry(1,1),low=new THREE.IcosahedronGeometry(1,0),stem=new THREE.ConeGeometry(.25,1,3);
 function inst(group,geo,mat,items){if(!items.length)return;const mesh=new THREE.InstancedMesh(geo,mat,items.length);for(let i=0;i<items.length;i++){const [x,y,z,sx,sy,sz,rot=0]=items[i];obj.position.set(x,y,z);obj.scale.set(sx,sy,sz);obj.rotation.set(0,rot,0);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix)}mesh.instanceMatrix.needsUpdate=true;group.add(mesh)}
 // Illustrative plants are deliberately placed away from mapped road lanes/building polygons.
 function plantGroup(group,isCore){
  let trunks=[],canopy=[],canopy2=[],shrubs=[],flowers=[],grass=[];const points=[];
  const limit=isCore?88:210,tries=isCore?1900:3000;
  for(let i=0;i<tries&&trunks.length<limit;i++){
   const x=isCore?-270+R()*570:-640+R()*1280,z=isCore?-125+R()*260:-830+R()*1460;
   if(insideCore(x,z)!==isCore||blocked(x,z,2.5)||roadDistance(x,z)<2.3||points.some(p=>Math.hypot(p[0]-x,p[1]-z)<10))continue;
   // Ring vegetation near mapped road edge rather than an unlimited random forest.
   if(!isCore&&roadDistance(x,z)>28)continue;
   points.push([x,z]);const h=3.1+R()*3.9,rad=1.6+R()*1.6;trunks.push([x,h*.38,z,.75,h*.76,.75]);canopy.push([x,h*.83,z,rad,rad*1.1,rad,R()*6.28]);canopy2.push([x+rad*.45,h*.88,z+.42,rad*.65,rad*.8,rad*.65]);
   for(let j=0;j<3;j++){const bx=x+(R()-.5)*6,bz=z+(R()-.5)*6;if(blocked(bx,bz,.7)||roadDistance(bx,bz)<1)continue;shrubs.push([bx,.45,bz,.75,.5,.7]);for(let k=0;k<3;k++){let xx=bx+(R()-.5)*2,zz=bz+(R()-.5)*2;flowers.push([xx,.18,zz,.12,.18,.12]);grass.push([xx+.3,.24,zz-.3,.65,.5,.75,R()*6.28]);}}
  }
  inst(group,trunk,material(0x775b3e),trunks);inst(group,leaf,material(0x5b944b),canopy);inst(group,leaf,material(0x75a650),canopy2);inst(group,low,material(0x467c44),shrubs);
  inst(group,low,material(0xf2bc4d),flowers.filter((_,i)=>i%3===0));inst(group,low,material(0xe9809d),flowers.filter((_,i)=>i%3===1));inst(group,low,material(0xf0eee2),flowers.filter((_,i)=>i%3===2));
  inst(group,stem,material(0x5e9e4e),grass);
  stats.trees+=trunks.length;stats.shrubs+=shrubs.length;stats.flowers+=flowers.length;stats.grass+=grass.length;
 }
 plantGroup(core,true);plantGroup(outer,false);
 // Dashed road marks are illustrative; don't imply measured lane counts.
 const mark=material(0xd4d6c7);
 const marksCore=[],marksOuter=[];
 for(const s of routeSegments){if(s.w<7)continue;const dx=s.X-s.x,dz=s.Z-s.z,L=Math.hypot(dx,dz);for(let t=4;t<L-2;t+=12)(s.core?marksCore:marksOuter).push([s.x+dx*t/L,.104,s.z+dz*t/L,.13,.03,Math.min(3,L-t),Math.atan2(dx,dz)])}
 inst(core,boxGeom,mark,marksCore);inst(outer,boxGeom,mark,marksOuter);
 // Traffic is fictional, follows actual downloaded centerline segments, no live data.
 const lampMat=new THREE.MeshStandardMaterial({color:0xffe6b1,emissive:0xffca75,emissiveIntensity:0});const lampCore=[],lampOuter=[],postCore=[],postOuter=[];
 for(const s of routeSegments){if(s.w<7)continue;const dx=s.X-s.x,dz=s.Z-s.z,L=Math.hypot(dx,dz);for(let t=17;t<L-10;t+=36){const x=s.x+dx*t/L-dz/L*(s.w/2+1.1),z=s.z+dz*t/L+dx/L*(s.w/2+1.1);if(blocked(x,z,.7))continue;(s.core?postCore:postOuter).push([x,2.35,z,.14,4.7,.14]);(s.core?lampCore:lampOuter).push([x,4.76,z,.55,.13,.35]);stats.lamps++}}
 inst(core,boxGeom,material(0x657176),postCore);inst(outer,boxGeom,material(0x657176),postOuter);inst(core,boxGeom,lampMat,lampCore);inst(outer,boxGeom,lampMat,lampOuter);
 const vehicles=[];const glass=material(0x7595aa),tire=material(0x24272a),skin=material(0xb79578);
 const colors=[0xdde2e6,0x466f98,0xc16652,0x4c565e,0xcfb57d,0x7c9b8c];
 function cuboid(g,x,y,z,w,h,d,mat){const m=new THREE.Mesh(boxGeom,mat);m.position.set(x,y,z);m.scale.set(w,h,d);g.add(m);return m}
 function vehicle(bike){const g=new THREE.Group();const mat=material(colors[Math.floor(R()*colors.length)]);if(bike){
   cuboid(g,0,.45,0,.35,.40,1.25,mat);cuboid(g,0,.67,.13,.48,.14,.56,tire);cuboid(g,0,.40,-.64,.2,.63,.6,tire);cuboid(g,0,.4,.64,.2,.63,.6,tire);cuboid(g,0,1.08,-.04,.46,.57,.37,mat);cuboid(g,0,1.49,-.05,.30,.30,.30,skin);cuboid(g,0,1.68,-.05,.35,.18,.35,tire);cuboid(g,0,.98,-.55,.57,.08,.08,tire);
  }else{cuboid(g,0,.62,0,1.82,.75,4.2,mat);cuboid(g,0,1.23,-.06,1.5,.62,2.25,glass);cuboid(g,0,1.56,-.05,1.52,.09,2.12,mat);for(const X of [-.84,.84])for(const Z of [-1.32,1.32])cuboid(g,X,.39,Z,.34,.58,.64,tire)}
  return g}
 for(const r of roads){if(r.width<7)continue;const parts=[];let total=0;for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);if(L<.01)continue;parts.push({a,b,L,start:total});total+=L}if(total<42)continue;
  const count=Math.min(r.core?3:4,Math.max(1,Math.floor(total/85)));
  for(let i=0;i<count;i++){const bike=(i%3===1)||(count===1&&R()<.30);const g=vehicle(bike);vehicles.push({g,group:r.core?core:outer,visible:true,road:r,index:vehicles.length,parts,total,phase:R()*total*2,speed:bike?5.2+R()*2.2:8+R()*3,offset:Math.min(2.1,r.width*.23)});stats[bike?'bikes':'cars']++}
 }
 // Shared dynamic batches instead of a draw call for every wheel/window.
 const fleetMaterial=material(0xffffff);
 const fleetBatches=[core,outer].map(group=>{
  const members=vehicles.filter(v=>v.group===group);
  const mesh=new THREE.InstancedMesh(boxGeom,fleetMaterial,members.reduce((sum,v)=>sum+v.g.children.length,0));
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);mesh.count=0;group.add(mesh);
  return {group,members,mesh};
 });
 const birds=[];
 for(let i=0;i<12;i++){const g=new THREE.Group();const mat=material(0x414a4e);const body=cuboid(g,0,0,0,.23,.20,.62,mat);const l=new THREE.Group(),r=new THREE.Group();cuboid(l,-.47,0,0,1.02,.07,.28,mat);cuboid(r,.47,0,0,1.02,.07,.28,mat);g.add(l,r);core.add(g);birds.push({g,l,r,phase:R()*6.28,rad:18+R()*45,y:31+R()*35,x:-100+R()*220,z:-40+R()*100});stats.birds++}
 function frame(t,dt,night=0,activity=1,managed=null,quality="high"){const seconds=t/1000;lampMat.emissiveIntensity=night*3.8;
  for(const v of vehicles){v.visible=(!managed||!managed(v.road))&&((v.index*37)%100)<activity*100;if(!v.group.visible||!v.visible)continue;let q=(v.phase+seconds*v.speed)%(2*v.total),sign=q<v.total?1:-1;let s=q<v.total?q:2*v.total-q;const part=v.parts.find(p=>s<=p.start+p.L)||v.parts[v.parts.length-1],k=Math.max(0,Math.min(1,(s-part.start)/part.L)),dx=(part.b[0]-part.a[0])/part.L*sign,dz=(part.b[1]-part.a[1])/part.L*sign;v.g.position.set(part.a[0]+(part.b[0]-part.a[0])*k-dz*v.offset,.06,part.a[1]+(part.b[1]-part.a[1])*k+dx*v.offset);v.g.rotation.y=Math.atan2(-dx,-dz)}
  for(const {group,members,mesh} of fleetBatches){if(!group.visible)continue;let n=0;for(const v of members){if(!v.visible)continue;v.g.updateMatrixWorld(true);for(const part of v.g.children){mesh.setMatrixAt(n,part.matrixWorld);mesh.setColorAt(n,part.material.color);n++;}}mesh.count=n;mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;}
  for(let i=0;i<birds.length;i++){const b=birds[i];b.g.visible=quality!=="low"||i<4;if(!b.g.visible)continue;const a=b.phase+seconds*.24;b.g.position.set(b.x+Math.cos(a)*b.rad,b.y+Math.sin(a*2)*2,b.z+Math.sin(a)*b.rad);b.g.rotation.y=-a;const flap=Math.sin(seconds*6+b.phase)*.55;b.l.rotation.z=flap;b.r.rotation.z=-flap}
 }
 return {stats,frame,vehicles,birds};
}
