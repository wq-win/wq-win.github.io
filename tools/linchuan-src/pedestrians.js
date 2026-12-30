// Original stylized pedestrians: deterministic illustrative sidewalk traffic, never live people data.
export function installPedestrians(THREE,{core,outer,roads,blocked}){
  let seed=129843; const rnd=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
  const routes=[]; const roadSegments=[];
  for(const r of roads)for(let i=1;i<r.points.length;i++){const [x,z]=r.points[i-1],[X,Z]=r.points[i];const L=Math.hypot(X-x,Z-z);if(L>3)roadSegments.push({x,z,X,Z,L,w:r.width,core:r.core});}
  // A point only intersects a segment's widened corridor inside this AABB.
  // The test remains the original exact projection, excluding the own road.
  const roadCells=new Map(),roadCell=64;
  for(const s of roadSegments){const margin=s.w/2+.6;
    for(let i=Math.floor((Math.min(s.x,s.X)-margin)/roadCell);i<=Math.floor((Math.max(s.x,s.X)+margin)/roadCell);i++)
    for(let j=Math.floor((Math.min(s.z,s.Z)-margin)/roadCell);j<=Math.floor((Math.max(s.z,s.Z)+margin)/roadCell);j++){
      const k=i+','+j;if(!roadCells.has(k))roadCells.set(k,[]);roadCells.get(k).push(s);
    }
  }
  function inOtherRoad(x,z,own){return (roadCells.get(Math.floor(x/roadCell)+','+Math.floor(z/roadCell))||[]).some(s=>{if(s===own)return false;const dx=s.X-s.x,dz=s.Z-s.z,t=Math.max(0,Math.min(1,((x-s.x)*dx+(z-s.z)*dz)/(s.L*s.L)));return Math.hypot(x-s.x-dx*t,z-s.z-dz*t)<s.w/2+.6;});}
  for(const s of roadSegments){if(s.L<24)continue;const dx=(s.X-s.x)/s.L,dz=(s.Z-s.z)/s.L;
    for(const side of [-1,1]){const offset=side*(s.w/2+1.6);let first=null,last=null;
      for(let d=4;d<s.L-4;d+=3){const x=s.x+dx*d-dz*offset,z=s.z+dz*d+dx*offset;const ok=!blocked(x,z,.5)&&!inOtherRoad(x,z,s)&&(s.core?(x>=-325&&x<=325&&z>=-165&&z<=165):(x>=-650&&x<=1300&&z>=-850&&z<=650));
        if(ok){if(first===null)first=d;last=d;}else if(first!==null){if(last-first>=15)routes.push({x:s.x+dx*first-dz*offset,z:s.z+dz*first+dx*offset,dx,dz,L:last-first,core:s.core,side,road:s});first=last=null;}}
      if(first!==null&&last-first>=15)routes.push({x:s.x+dx*first-dz*offset,z:s.z+dz*first+dx*offset,dx,dz,L:last-first,core:s.core,side,road:s});
    }
  }
  const pedestrians=[];const batches=[];const dogWalkers=[];const bodyColor=[0x344c65,0x9e6e61,0x83917d,0xd4c5af,0x5b627e,0x9b9fbb,0x516c6c,0xa78f69];const skins=[0xbe8c70,0xcaa285,0xe3b895,0xa6755d];
  const cube=new THREE.BoxGeometry(1,1,1),headGeo=new THREE.SphereGeometry(1,8,6),mat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85}),obj=new THREE.Object3D(),col=new THREE.Color();
  for(const isCore of [true,false]){const candidates=routes.filter(r=>r.core===isCore).sort((a,b)=>b.L-a.L);const desired=isCore?18:44;const list=[];if(candidates.length===0)continue;
    const near=(r)=>{const d=Math.max(0,Math.min(r.L,(26-r.x)*r.dx+(106-r.z)*r.dz));return {r,d,dist:Math.hypot(26-r.x-r.dx*d,106-r.z-r.dz*d)}};
    const closest=isCore?candidates.map(near).sort((a,b)=>a.dist-b.dist)[0]:null;
    for(let i=0;i<desired;i++){const route=isCore&&i<2&&closest?closest.r:candidates[i%candidates.length];const speed=.95+rnd()*.55;let phase=rnd()*2*route.L;if(isCore&&i<2&&closest){phase=(Math.max(2,Math.min(route.L-2,closest.d+(i===0?-7:7)))-performance.now()/1000*speed)%(2*route.L);if(phase<0)phase+=2*route.L;}
      const person={route,phase,speed,index:i,active:true,behavior:"walk",step:rnd()*Math.PI*2,shirt:bodyColor[i%bodyColor.length],skin:skins[i%skins.length],pants:i%3===0?0x3c444d:0x555a59,x:route.x,z:route.z,core:isCore};list.push(person);pedestrians.push(person)}
    // Keep dogs on the outside of the existing sidewalk route, including while reversing.
    // A conservative full-route clearance test keeps modeled paws/leash off traffic and buildings.
    const dogSafe=p=>{const r=p.route,offset=.78*r.side;const checks=Math.max(1,Math.ceil(r.L/1.25));for(let i=0;i<=checks;i++){const d=r.L*i/checks,x=r.x+r.dx*d-r.dz*offset,z=r.z+r.dz*d+r.dx*offset;if(blocked(x,z,.46)||inOtherRoad(x,z,r.road)||(isCore?(x<-324.5||x>324.5||z<-164.5||z>164.5):(x<-649.5||x>1299.5||z<-849.5||z>649.5)))return false;}return true;};
    const owners=[];const used=new Set();for(const p of list){if(owners.length>=(isCore?4:8))break;if(used.has(p.route))continue;used.add(p.route);if(!dogSafe(p))continue;const coat=[0xbc8e58,0xe4d1ac,0x5d5050,0x9e704c][owners.length%4];p.dog={x:p.x,z:p.z,core:isCore,coat,owner:p};owners.push(p);dogWalkers.push(p.dog);}
    const dogBatch=owners.length?makeDogs(owners,isCore?core:outer):null;
    const body=new THREE.InstancedMesh(cube,mat,list.length*5),heads=new THREE.InstancedMesh(headGeo,mat,list.length);body.frustumCulled=false;heads.frustumCulled=false;body.instanceMatrix.setUsage(THREE.DynamicDrawUsage);heads.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    list.forEach((p,i)=>{for(let j=0;j<5;j++)body.setColorAt(i*5+j,col.set(j===0||j>=3?p.shirt:p.pants));heads.setColorAt(i,col.set(p.skin));});body.instanceColor.needsUpdate=true;heads.instanceColor.needsUpdate=true;(isCore?core:outer).add(body,heads);batches.push({list,body,heads,dogBatch,group:isCore?core:outer});
  }
  // Three dynamic batches per scope, no individual dog draw calls or external assets.
  function makeDogs(owners,group){
    const spheres=new THREE.InstancedMesh(headGeo,mat,owners.length*3),parts=new THREE.InstancedMesh(cube,mat,owners.length*9),leashes=new THREE.InstancedMesh(cube,mat,owners.length);
    for(const mesh of [spheres,parts,leashes]){mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);}
    owners.forEach((p,i)=>{for(let j=0;j<3;j++)spheres.setColorAt(i*3+j,col.set(j===2?0xd2b69d:p.dog.coat));for(let j=0;j<9;j++)parts.setColorAt(i*9+j,col.set(j===6||j===7?0x322c28:p.dog.coat));leashes.setColorAt(i,col.set(0x6e3d35));p.dog.index=i;});
    for(const mesh of [spheres,parts,leashes])mesh.instanceColor.needsUpdate=true;
    group.add(spheres,parts,leashes);return {owners,spheres,parts,leashes};
  }
  const leashY=new THREE.Vector3(0,1,0),leashDir=new THREE.Vector3();
  function poseDog(batch,p,d,sign,yaw,sec,gait,bob){
    const dog=p.dog,r=p.route,i=dog.index,dx=r.dx*sign,dz=r.dz*sign;
    // Half a meter to the side in world space, slightly ahead of the walker.
    const dd=Math.max(0,Math.min(r.L,d+sign*.72)),offset=.78*r.side;
    dog.x=r.x+r.dx*dd-r.dz*offset;dog.z=r.z+r.dz*dd+r.dx*offset;dog.yaw=yaw;
    const at=(side,forward)=>[dog.x+dz*side+dx*forward,dog.z-dx*side+dz*forward],step=Math.sin(sec*p.speed*8.6+p.step),y=.43+Math.abs(step)*.025;
    const part=(j,side,forward,H,sx,sy,sz,swing=0)=>{const [x,z]=at(side,forward);put(batch.parts,i*9+j,x,H,z,yaw,sx,sy,sz,swing);};
    const ball=(j,side,forward,H,sx,sy,sz)=>{const [x,z]=at(side,forward);put(batch.spheres,i*3+j,x,H,z,yaw,sx,sy,sz);};
    if(batch.spheres.visible){ball(0,0,-.03,y,.17,.16,.36);ball(1,0,.31,y+.13,.145,.15,.17);ball(2,0,.44,y+.08,.095,.08,.12);
    for(let j=0;j<4;j++){const side=j%2===0?-1:1,front=j<2?1:-1,phase=side*front*step;part(j,side*.115,front*.20+phase*.055,.22,.085,.39,.085,phase*.45);}
    part(4,-.125,.26,y+.17,.068,.20,.105,.25);part(5,.125,.26,y+.17,.068,.20,.105,.25);part(6,-.095,.419,y+.16,.028,.027,.025);part(7,.095,.419,y+.16,.028,.027,.025);
    part(8,Math.sin(sec*5+p.step)*.08,-.42,y+.14,.07,.33,.07,-.92);}
    // Match the leash endpoint to the same arm swing used for the owner's model.
    const handSide=-r.side*sign,armSwing=-handSide*gait*.4;
    const hx=p.x+dz*handSide*.245+dx*(-handSide*gait*.08-.20*Math.sin(armSwing)),hy=1.03+bob-.20*Math.cos(armSwing),hz=p.z-dx*handSide*.245+dz*(-handSide*gait*.08-.20*Math.sin(armSwing)),[cx,cz]=at(0,.21),cy=y+.15;
    leashDir.set(cx-hx,cy-hy,cz-hz);const len=leashDir.length();dog.leashLength=len;if(!batch.leashes.visible)return;obj.position.set((hx+cx)/2,(hy+cy)/2,(hz+cz)/2);obj.quaternion.setFromUnitVectors(leashY,leashDir.multiplyScalar(1/Math.max(len,.001)));obj.scale.set(.027,len,.027);obj.updateMatrix();batch.leashes.setMatrixAt(i,obj.matrix);
  }
  function put(mesh,i,x,y,z,yaw,sx,sy,sz,swing=0){obj.position.set(x,y,z);obj.rotation.set(0,yaw,0);obj.rotateX(swing);obj.scale.set(sx,sy,sz);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix)}
  let lastFrame=null;
  function frame(t,activity={pedestrians:1,jog:false}){const sec=t/1000,dt=lastFrame===null?0:Math.min(.2,Math.max(0,sec-lastFrame));lastFrame=sec;for(const {list,body,heads,dogBatch,group} of batches){if(!group.visible)continue;list.forEach((p,i)=>{const r=p.route;p.active=!!p.dog||p.index<2||((p.index*37)%100)<activity.pedestrians*100;p.behavior=p.dog?"dog":activity.jog&&p.index%5===2?"jog":"walk";const actualSpeed=p.speed*(p.behavior==="jog"?2.0:1);if(p.travel===undefined)p.travel=p.phase+sec*p.speed;else p.travel+=dt*actualSpeed;const q=((p.travel%(r.L*2))+r.L*2)%(r.L*2),sign=q<r.L?1:-1,d=q<r.L?q:r.L*2-q;const dx=r.dx*sign,dz=r.dz*sign;p.x=r.x+r.dx*d;p.z=r.z+r.dz*d;const yaw=Math.atan2(dx,dz),gait=Math.sin(sec*actualSpeed*5.2+p.step),bob=Math.abs(gait)*(p.behavior==="jog"?.075:.035);const at=(offset,forward)=>[p.x+dz*offset+dx*forward,p.z-dx*offset+dz*forward];
      if(!p.active){for(let j=0;j<5;j++)put(body,i*5+j,p.x,-10,p.z,yaw,0,0,0);put(heads,i,p.x,-10,p.z,yaw,0,0,0);return;}put(body,i*5,p.x,1.10+bob,p.z,yaw,.38,.55,.20);put(heads,i,p.x,1.48+bob,p.z,yaw,.14,.17,.14);
      for(const side of [-1,1]){let [x,z]=at(side*.105,side*gait*.11);put(body,i*5+(side<0?1:2),x,.37,z,yaw,.15,.69,.15,side*gait*.5);[x,z]=at(side*.245,-side*gait*.08);put(body,i*5+(side<0?3:4),x,1.03+bob,z,yaw,.12,.43,.12,-side*gait*.4);}
      if(p.dog)poseDog(dogBatch,p,d,sign,yaw,sec,gait,bob);
    });body.instanceMatrix.needsUpdate=true;heads.instanceMatrix.needsUpdate=true;if(dogBatch?.spheres.visible)for(const mesh of [dogBatch.spheres,dogBatch.parts,dogBatch.leashes])mesh.instanceMatrix.needsUpdate=true;}}
  const setDogDetailVisible=visible=>{for(const {dogBatch} of batches)if(dogBatch)for(const mesh of [dogBatch.spheres,dogBatch.parts,dogBatch.leashes])mesh.visible=visible;};
  return {frame,pedestrians,dogWalkers,setDogDetailVisible,count:pedestrians.length,coreCount:pedestrians.filter(p=>p.core).length};
}
