// Original stylized pedestrians: deterministic illustrative sidewalk traffic, never live people data.
export function installPedestrians(THREE,{core,outer,roads,blocked}){
  let seed=129843; const rnd=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
  const routes=[]; const roadSegments=[];
  for(const r of roads)for(let i=1;i<r.points.length;i++){const [x,z]=r.points[i-1],[X,Z]=r.points[i];const L=Math.hypot(X-x,Z-z);if(L>3)roadSegments.push({x,z,X,Z,L,w:r.width,core:r.core});}
  function inOtherRoad(x,z,own){return roadSegments.some(s=>{if(s===own)return false;const dx=s.X-s.x,dz=s.Z-s.z,t=Math.max(0,Math.min(1,((x-s.x)*dx+(z-s.z)*dz)/(s.L*s.L)));return Math.hypot(x-s.x-dx*t,z-s.z-dz*t)<s.w/2+.6;});}
  for(const s of roadSegments){if(s.L<24)continue;const dx=(s.X-s.x)/s.L,dz=(s.Z-s.z)/s.L;
    for(const side of [-1,1]){const offset=side*(s.w/2+1.6);let first=null,last=null;
      for(let d=4;d<s.L-4;d+=3){const x=s.x+dx*d-dz*offset,z=s.z+dz*d+dx*offset;const ok=!blocked(x,z,.5)&&!inOtherRoad(x,z,s)&&(s.core?(x>=-325&&x<=325&&z>=-165&&z<=165):(x>=-650&&x<=1300&&z>=-850&&z<=650));
        if(ok){if(first===null)first=d;last=d;}else if(first!==null){if(last-first>=15)routes.push({x:s.x+dx*first-dz*offset,z:s.z+dz*first+dx*offset,dx,dz,L:last-first,core:s.core});first=last=null;}}
      if(first!==null&&last-first>=15)routes.push({x:s.x+dx*first-dz*offset,z:s.z+dz*first+dx*offset,dx,dz,L:last-first,core:s.core});
    }
  }
  const pedestrians=[];const batches=[];const bodyColor=[0x344c65,0x9e6e61,0x83917d,0xd4c5af,0x5b627e,0x9b9fbb,0x516c6c,0xa78f69];const skins=[0xbe8c70,0xcaa285,0xe3b895,0xa6755d];
  const cube=new THREE.BoxGeometry(1,1,1),headGeo=new THREE.SphereGeometry(1,8,6),mat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.85}),obj=new THREE.Object3D(),col=new THREE.Color();
  for(const isCore of [true,false]){const candidates=routes.filter(r=>r.core===isCore).sort((a,b)=>b.L-a.L);const desired=isCore?18:44;const list=[];if(candidates.length===0)continue;
    const near=(r)=>{const d=Math.max(0,Math.min(r.L,(26-r.x)*r.dx+(106-r.z)*r.dz));return {r,d,dist:Math.hypot(26-r.x-r.dx*d,106-r.z-r.dz*d)}};
    const closest=isCore?candidates.map(near).sort((a,b)=>a.dist-b.dist)[0]:null;
    for(let i=0;i<desired;i++){const route=isCore&&i<2&&closest?closest.r:candidates[i%candidates.length];const speed=.95+rnd()*.55;let phase=rnd()*2*route.L;if(isCore&&i<2&&closest){phase=(Math.max(2,Math.min(route.L-2,closest.d+(i===0?-7:7)))-performance.now()/1000*speed)%(2*route.L);if(phase<0)phase+=2*route.L;}
      const person={route,phase,speed,step:rnd()*Math.PI*2,shirt:bodyColor[i%bodyColor.length],skin:skins[i%skins.length],pants:i%3===0?0x3c444d:0x555a59,x:route.x,z:route.z,core:isCore};list.push(person);pedestrians.push(person)}
    const body=new THREE.InstancedMesh(cube,mat,list.length*5),heads=new THREE.InstancedMesh(headGeo,mat,list.length);body.frustumCulled=false;heads.frustumCulled=false;body.instanceMatrix.setUsage(THREE.DynamicDrawUsage);heads.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    list.forEach((p,i)=>{for(let j=0;j<5;j++)body.setColorAt(i*5+j,col.set(j===0||j>=3?p.shirt:p.pants));heads.setColorAt(i,col.set(p.skin));});body.instanceColor.needsUpdate=true;heads.instanceColor.needsUpdate=true;(isCore?core:outer).add(body,heads);batches.push({list,body,heads,group:isCore?core:outer});
  }
  function put(mesh,i,x,y,z,yaw,sx,sy,sz,swing=0){obj.position.set(x,y,z);obj.rotation.set(0,yaw,0);obj.rotateX(swing);obj.scale.set(sx,sy,sz);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix)}
  function frame(t){const sec=t/1000;for(const {list,body,heads,group} of batches){if(!group.visible)continue;list.forEach((p,i)=>{const r=p.route,q=(p.phase+sec*p.speed)%(r.L*2),sign=q<r.L?1:-1,d=q<r.L?q:r.L*2-q;const dx=r.dx*sign,dz=r.dz*sign;p.x=r.x+r.dx*d;p.z=r.z+r.dz*d;const yaw=Math.atan2(dx,dz),gait=Math.sin(sec*p.speed*5.2+p.step),bob=Math.abs(gait)*.035;const at=(offset,forward)=>[p.x+dz*offset+dx*forward,p.z-dx*offset+dz*forward];
      put(body,i*5,p.x,1.10+bob,p.z,yaw,.38,.55,.20);put(heads,i,p.x,1.48+bob,p.z,yaw,.14,.17,.14);
      for(const side of [-1,1]){let [x,z]=at(side*.105,side*gait*.11);put(body,i*5+(side<0?1:2),x,.37,z,yaw,.15,.69,.15,side*gait*.5);[x,z]=at(side*.245,-side*gait*.08);put(body,i*5+(side<0?3:4),x,1.03+bob,z,yaw,.12,.43,.12,-side*gait*.4);}
    });body.instanceMatrix.needsUpdate=true;heads.instanceMatrix.needsUpdate=true;}}
  return {frame,pedestrians,count:pedestrians.length,coreCount:pedestrians.filter(p=>p.core).length};
}
