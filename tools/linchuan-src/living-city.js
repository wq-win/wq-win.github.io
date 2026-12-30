// Procedural city life. Coordinates follow the open-map centerlines; signals,
// activity patterns, buses and stops are illustrative, not a transport map.
export const junctions=[[851.83,127.03],[853.38,120.03]];
const same=(a,b)=>Math.abs(a[0]-b[0])<1e-6&&Math.abs(a[1]-b[1])<1e-6;
const hypot=(a,b)=>Math.hypot(b[0]-a[0],b[1]-a[1]);
export function makePath(roads,name,vertices){
  const edges=roads.filter(r=>r.name===name).flatMap(r=>r.points.slice(1).map((b,i)=>[r.points[i],b]));
  const on=(p,a,b)=>Math.abs(hypot(a,p)+hypot(p,b)-hypot(a,b))<1e-5;
  if(vertices.slice(1).some((b,i)=>!edges.some(([a,c])=>on(vertices[i],a,c)&&on(b,a,c))))throw Error('Unmapped simulated route: '+name);
  const lengths=[0];
  for(let i=1;i<vertices.length;i++)lengths.push(lengths[i-1]+hypot(vertices[i-1],vertices[i]));
  function at(distance,offset=0){const d=Math.max(0,Math.min(lengths.at(-1),distance));let i=lengths.findIndex((v,j)=>j>0&&v>=d);if(i<1)i=vertices.length-1;const a=vertices[i-1],b=vertices[i],l=lengths[i]-lengths[i-1],t=(d-lengths[i-1])/l,dx=(b[0]-a[0])/l,dz=(b[1]-a[1])/l;return {x:a[0]+(b[0]-a[0])*t-dz*offset,z:a[1]+(b[1]-a[1])*t+dx*offset,dx,dz,yaw:Math.atan2(-dx,-dz),distance:d};}
  return {name,vertices,lengths,total:lengths.at(-1),at};
}
export function distanceProfile(length,max=12,a=2,b=3){
 const v=Math.min(max,Math.sqrt(2*length/(1/a+1/b))),ta=v/a,tb=v/b,da=v*v/(2*a),db=v*v/(2*b),tc=Math.max(0,(length-da-db)/v),duration=ta+tc+tb;
 return {duration,at(time){let t=Math.max(0,Math.min(duration,time));if(t<ta)return {d:a*t*t/2,v:a*t};if(t<ta+tc)return {d:da+v*(t-ta),v};const dt=duration-t;return {d:length-b*dt*dt/2,v:b*dt};}};
}
export const signalCycle=48;
export const phaseAt=t=>((t%signalCycle)+signalCycle)%signalCycle;
export function signalState(t){const p=phaseAt(t);return {phase:p,ew:p<18?'green':p<21?'amber':'red',ns:p>=25&&p<41?'green':p>=41&&p<44?'amber':'red'};}
export function activityAt(minutes){
 if(minutes>=360&&minutes<600)return {name:'清晨 · 上班上学',traffic:1,pedestrians:1,jog:true,breakfast:true,bus:true};
 if(minutes>=600&&minutes<1020)return {name:'白天 · 日常出行',traffic:.72,pedestrians:.74,jog:false,breakfast:false,bus:true};
 if(minutes>=1020&&minutes<1260)return {name:'傍晚 · 下班散步',traffic:.92,pedestrians:1,jog:false,breakfast:false,bus:true};
 return {name:'深夜 · 街道安静',traffic:.30,pedestrians:.36,jog:false,breakfast:false,bus:false};
}
export function pilotPaths(roads){
 const E=[920,127.03+(127.94-127.03)*(920-851.83)/(1135.29-851.83)];
 const east=makePath(roads,'钟岭大道',[[30.73,122.01],[303.35,122.83],[325,122.996],junctions[0],E,[1135.29,127.94]]);
 const west=makePath(roads,'钟岭大道',[[1300,119.42],junctions[1],[572.21,117.57],[325,115.409],[303.39,115.22],[31.83,115.06]]);
 const south=makePath(roads,'金柅大道',[[854.52,-264.63],junctions[1],junctions[0],[852.1,352.37]]);
 const guide=makePath(roads,'钟岭大道',east.vertices.slice(0,5));
 return {east,west,south,guide,arrival:{x:920,z:134.5},parkView:E};
}
export function guideTrip(path){
 const stop=path.lengths[3]-20,first=distanceProfile(stop),second=distanceProfile(path.total-stop),hold=5,duration=first.duration+hold+second.duration;
 // Align the five-second stop to the end of the simulated red phase.
 const clockStart=signalCycle-5-first.duration;
 return {duration,clockStart,at(t){let d,v,phase;if(t<first.duration){({d,v}=first.at(t));phase='approach';}else if(t<first.duration+hold){d=stop;v=0;phase='red';}else if(t<duration){let p=second.at(t-first.duration-hold);d=stop+p.d;v=p.v;phase='depart';}else{d=path.total;v=0;phase='arrived';}return {...path.at(d),speed:v,phase,progress:d/path.total};}};
}
// Each scheduled vehicle uses one lane; a full cycle separates same-lane
// vehicles. Opposing axes enter a conservative 20 m conflict zone only
// during their designated green phase. Bus dwell is beyond the junction.
export function scheduledVehicle(path,axis,cycle,bus=false){
 const cross=path.lengths[axis==='east'?3:1],stop=cross-20,v=bus?8:10;
 const approach=distanceProfile(stop,v,2,3),departStart=cycle*signalCycle+(axis==='south'?25:0);
 const start=departStart-approach.duration-5;
 const finishDistance=bus?path.lengths[4]:path.total;
 const depart=distanceProfile(finishDistance-stop,v,2,3),dwell=bus?6:0;
 const tail=bus?distanceProfile(path.total-finishDistance,v,2,3):null;
 const end=departStart+depart.duration+dwell+(tail?.duration||0);
 function sample(t){if(t<start||t>=end)return null;let d,speed,phase;
  if(t<start+approach.duration){const p=approach.at(t-start);d=p.d;speed=p.v;phase='approach';}
  else if(t<departStart){d=stop;speed=0;phase='red';}
  else if(t<departStart+depart.duration){const p=depart.at(t-departStart);d=stop+p.d;speed=p.v;phase='moving';}
  else if(bus&&t<departStart+depart.duration+dwell){d=finishDistance;speed=0;phase='bus-stop';}
  else if(bus){const p=tail.at(t-departStart-depart.duration-dwell);d=finishDistance+p.d;speed=p.v;phase='moving';}
  else return null;
  return {...path.at(d,1.55),speed,phase,axis,bus,cycle};
 }
 return {start,end,sample};
}
export function trafficAt(paths,time,activity){
 let out=[];const n=Math.floor(time/signalCycle);
 // Need prior/future departures because the long approach begins before green.
 for(let cycle=n-2;cycle<=n+3;cycle++){
  if(activity.traffic<.5&&cycle%3!==0)continue;
  if(activity.traffic<.8&&cycle%2!==0)continue;
  for(const axis of ['east','west','south']){
   const bus=axis==='east'&&activity.bus&&cycle%3===0;
   const p=scheduledVehicle(paths[axis],axis,cycle,bus).sample(time);if(p)out.push(p);
  }
 }
 return out;
}
// Existing generic back-and-forth vehicles on these simulated controlled
// road sections are hidden only in street mode, so they cannot bypass signals.
export function managedRoad(road,paths){
 const segments=Object.values(paths).filter(p=>p.vertices).flatMap(p=>p.vertices.slice(1).map((b,i)=>[p.name,p.vertices[i],b]));
 const on=(p,a,b)=>Math.abs(hypot(a,p)+hypot(p,b)-hypot(a,b))<1e-5;
 return road.points.slice(1).some((b,i)=>segments.some(([name,a,c])=>name===road.name&&(on(road.points[i],a,c)&&on(b,a,c)||on(a,road.points[i],b)&&on(c,road.points[i],b))));
}
