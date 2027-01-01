import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const asModule=file=>import('data:text/javascript;base64,'+readFileSync(new URL(file,import.meta.url)).toString('base64'));
const {default:data}=await asModule('../../world/linchuan-data.js');
const {pilotPaths,guideTrip,activityAt,signalState,trafficAt,managedRoad}=await asModule('./living-city.js');
const paths=pilotPaths(data.roads),trip=guideTrip(paths.guide);
assert.equal(paths.guide.total.toFixed(2),'889.29');
assert.equal(trip.duration.toFixed(2),'89.11');
assert.equal(data.buildings.length,775);
function segmentDistance(p,a,b){let dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz||1)));return Math.hypot(p[0]-a[0]-dx*t,p[1]-a[1]-dz*t);}
function inside(p,r){let c=false;for(let i=0,j=r.length-1;i<r.length;j=i++){const a=r[i],b=r[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])c=!c;}return c;}
let minClearance=Infinity;
for(let d=0;d<=paths.guide.total;d+=1){let s=paths.guide.at(d),p=[s.x,s.z];for(const b of data.buildings){if(Math.abs(p[0]-b.x)>b.w/2+20||Math.abs(p[1]-b.z)>b.d/2+20)continue;for(const r of b.rings){assert(!inside(p,r));for(let i=1;i<r.length;i++)minClearance=Math.min(minClearance,segmentDistance(p,r[i-1],r[i]));}}}
assert(minClearance>10);
const a=[paths.arrival.x,paths.arrival.z];const roads=data.roads.flatMap(r=>r.points.slice(1).map((b,i)=>segmentDistance(a,r.points[i],b)-r.width/2));assert(Math.min(...roads)>2);assert(!data.buildings.some(b=>inside(a,b.rings[0])));
for(const fps of [15,30,60,120]){let t=0,prev=trip.at(0),red=0;while(t<trip.duration){t=Math.min(trip.duration,t+1/fps);let now=trip.at(t);assert(now.distance>=prev.distance-1e-6);assert(now.speed<=12.00001);if(now.phase==='red'){assert.equal(signalState(trip.clockStart+t).ew,'red');assert.equal(now.speed,0);red++;}prev=now;}assert.equal(red,5*fps);assert.equal(prev.phase,'arrived');assert.equal(prev.speed,0);}
let minTraffic=Infinity,stops=0,busStops=0,counts=[];
for(const minutes of [480,750,1140,1380]){const act=activityAt(minutes);let count=0;for(let t=-120;t<400;t+=.1){const vs=trafficAt(paths,t,act),sig=signalState(t);assert(!(sig.ew==='green'&&sig.ns==='green'));count+=vs.length;
  for(const v of vs){if(v.phase==='red'){stops++;assert.equal(v.speed,0);}if(v.phase==='bus-stop'){busStops++;assert.equal(v.speed,0);}if(Math.hypot(v.x-852.5,v.z-123.5)<14){assert(v.axis==='south'?sig.ew==='red':sig.ns==='red');}}
  for(let i=0;i<vs.length;i++)for(let j=i+1;j<vs.length;j++){const v=vs[i],w=vs[j],d=Math.hypot(v.x-w.x,v.z-w.z);minTraffic=Math.min(minTraffic,d);assert(d>(v.bus||w.bus?8:5),'scheduled vehicles too close');}
 }
 counts.push(count);
}
assert(counts[0]>counts[1]&&counts[1]>counts[3]);assert(stops>0&&busStops>0);
assert(data.roads.filter(r=>managedRoad(r,paths)).every(r=>['钟岭大道','金柅大道'].includes(r.name)));
console.log('Living city: exact path, clearance, four time profiles, red/green phases, bus dwell and non-overlap passed.',{meters:paths.guide.total,seconds:trip.duration,minClearance,minTraffic,counts,stops,busStops});
