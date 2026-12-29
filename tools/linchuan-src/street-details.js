// Illustrative only: no street furniture / utility survey or personal data.
// Original low-cost iron cover texture, drawn procedurally. No asset download.
export function installStreetDetails(THREE,{core,outer,roads,blocked}){
  const segments=[];
  for(const road of roads)for(let i=1;i<road.points.length;i++){
    const [x,z]=road.points[i-1],[X,Z]=road.points[i],L=Math.hypot(X-x,Z-z);
    if(L>.1)segments.push({x,z,X,Z,L,w:road.width,core:road.core});
  }
  function edgeDistance(s,x,z){const dx=s.X-s.x,dz=s.Z-s.z,t=Math.max(0,Math.min(1,((x-s.x)*dx+(z-s.z)*dz)/(s.L*s.L)));return Math.hypot(x-s.x-dx*t,z-s.z-dz*t)-s.w/2;}
  const manholes=[];
  for(const s of segments){
    if(s.w<7||s.L<30)continue;
    const dx=(s.X-s.x)/s.L,dz=(s.Z-s.z)/s.L;
    for(let d=15;d<s.L-12;d+=43){
      if(manholes.filter(m=>m.core===s.core).length>=(s.core?42:100))break;
      for(const side of [1,-1]){
        const off=side*s.w*.26,x=s.x+dx*d-dz*off,z=s.z+dz*d+dx*off;
        // Preserve scopes, avoid junction patches and road center markings.
        if((s.core?(x<-324||x>324||z<-164||z>164):(x<-649||x>1299||z<-849||z>649))||
          blocked(x,z,.48)||segments.some(p=>p!==s&&edgeDistance(p,x,z)<.55)||
          manholes.some(m=>Math.hypot(m.x-x,m.z-z)<18))continue;
        manholes.push({x,z,core:s.core,diameter:.76,rotation:(d*.127+s.x*.08)%Math.PI});
        break;
      }
    }
  }
  const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;const ctx=canvas.getContext('2d');
  ctx.fillStyle='#353a39';ctx.fillRect(0,0,128,128);
  const circle=(r,fill,stroke,w=1)=>{ctx.beginPath();ctx.arc(64,64,r,0,Math.PI*2);if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.lineWidth=w;ctx.strokeStyle=stroke;ctx.stroke();}};
  circle(62,'#55534a','#2c302e',3);circle(53,'#4b4c47','#272c2b',4);circle(46,'#444844','#74786f',1.7);
  ctx.save();ctx.beginPath();ctx.arc(64,64,43,0,Math.PI*2);ctx.clip();
  for(let i=-110;i<170;i+=13){ctx.beginPath();ctx.moveTo(i,20);ctx.lineTo(i+88,108);ctx.moveTo(i,108);ctx.lineTo(i+88,20);ctx.strokeStyle='#292d2b';ctx.lineWidth=3.4;ctx.stroke();ctx.translate(1,-.8);ctx.strokeStyle='#74786d';ctx.lineWidth=1.4;ctx.stroke();ctx.translate(-1,.8);}
  ctx.restore();
  for(let i=0;i<6;i++){const a=i*Math.PI/3+.3;ctx.beginPath();ctx.arc(64+Math.cos(a)*57,64+Math.sin(a)*57,1.9,0,Math.PI*2);ctx.fillStyle='#282e2c';ctx.fill();}
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=2;
  const mat=new THREE.MeshStandardMaterial({map:texture,roughness:.9,metalness:.15});
  const geom=new THREE.CircleGeometry(.5,24);geom.rotateX(-Math.PI/2);
  const obj=new THREE.Object3D(),batches=[];
  for(const isCore of [true,false]){
    const items=manholes.filter(m=>m.core===isCore);if(!items.length)continue;
    const mesh=new THREE.InstancedMesh(geom,mat,items.length);
    items.forEach((m,i)=>{obj.position.set(m.x,.101,m.z);obj.scale.set(m.diameter,1,m.diameter);obj.rotation.set(0,m.rotation,0);obj.updateMatrix();mesh.setMatrixAt(i,obj.matrix);});
    mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();(isCore?core:outer).add(mesh);batches.push(mesh);
  }
  return {manholes,setVisible:visible=>{for(const mesh of batches)mesh.visible=visible;}};
}
