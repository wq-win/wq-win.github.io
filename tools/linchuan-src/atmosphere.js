import SunCalc from 'suncalc';
export function installAtmosphere(THREE, scene,camera,sun,hemi,{lat,lon,tz=8,radius=1200}){
 const $=s=>document.getElementById(s);
 const state={weather:'clear',date:'',minutes:0,solar:{},lunar:{},lit:0,precip:0};
 const skyU={sunDir:{value:new THREE.Vector3(0,1,0)},moonDir:{value:new THREE.Vector3(0,-1,0)},day:{value:1},twilight:{value:0},cloud:{value:0},moonPhase:{value:0},time:{value:0}};
 const sky=new THREE.Mesh(new THREE.SphereGeometry(radius,36,18),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:skyU,vertexShader:`varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,fragmentShader:`varying vec3 vDir;uniform vec3 sunDir,moonDir;uniform float day,twilight,cloud,moonPhase,time;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
 void main(){vec3 d=normalize(vDir);float y=clamp(d.y,0.,1.);vec3 n=mix(vec3(.055,.09,.17),vec3(.012,.025,.07),pow(y,.5));vec3 daylight=mix(vec3(.75,.86,.93),vec3(.20,.49,.86),pow(y,.54));vec3 c=mix(n,daylight,day);float hori=pow(1.-y,4.);c=mix(c,vec3(.98,.39,.13),twilight*hori*.62);float se=dot(d,sunDir);float me=dot(d,moonDir);float sd=smoothstep(.99978,.99991,se)*smoothstep(-.04,.0,sunDir.y);c+=vec3(1.,.69,.29)*(pow(max(se,0.),45.)*.4+sd*1.4)*day*(1.-cloud*.8);float md=smoothstep(.99970,.99985,me)*smoothstep(-.03,.0,moonDir.y);c+=vec3(.87,.92,1.)*md*(.16+.84*moonPhase)*(1.-cloud*.85);if(day<.55&&d.y>0.){vec2 q=floor(d.xz/(.0017+d.y*.0015));float stars=step(.997,hash(q));c+=vec3(.68,.79,1.)*stars*(1.-day)*(1.-cloud);}
 if(d.y>.015){vec2 p=d.xz/(d.y+.35)*5.+vec2(time*.009,time*.004);float f=noise(p)*.55+noise(p*2.03)*.30+noise(p*4.1)*.15;float a=smoothstep(.57-cloud*.35,.82-cloud*.22,f)*smoothstep(.015,.12,d.y);vec3 cc=mix(vec3(.13,.18,.26),vec3(.95,.97,1.),day*(1.-cloud*.38));c=mix(c,cc,a*(.58+cloud*.42));}c=mix(c,mix(vec3(.07,.10,.16),vec3(.50,.58,.64),day),cloud*.43);gl_FragColor=vec4(c,1.);}`}));
 sky.renderOrder=-1000;sky.frustumCulled=false;scene.add(sky);
 const climate={clear:{cloud:.05,precip:0,fog:1},cloudy:{cloud:.62,precip:0,fog:.75},rain:{cloud:.92,precip:1,fog:.33},snow:{cloud:.76,precip:2,fog:.48}};
 const pCanvas=$('precip'),ctx=pCanvas.getContext('2d');let particles=[],last=0;let rng=1729;function rand(){rng=(rng*1664525+1013904223)>>>0;return rng/4294967296}
 function resize(){const r=pCanvas.getBoundingClientRect();pCanvas.width=Math.max(1,Math.round(r.width));pCanvas.height=Math.max(1,Math.round(r.height));particles=Array.from({length:Math.min(110,Math.round(pCanvas.width*pCanvas.height/6500))},()=>[rand(),rand(),.55+rand()*.9])}
 new ResizeObserver(resize).observe(pCanvas);resize();
 const vec=(p)=>new THREE.Vector3(-Math.sin(p.azimuth)*Math.cos(p.altitude),Math.sin(p.altitude),Math.cos(p.azimuth)*Math.cos(p.altitude));
 function formatDate(now){const d=new Date(now.getTime()+tz*3600000);return d.toISOString().slice(0,10)}
 function setNow(){const d=new Date(Date.now()+tz*3600000);$('sceneDate').value=d.toISOString().slice(0,10);$('sceneTime').value=d.getUTCHours()*60+d.getUTCMinutes();update()}
 function update(){
  const d=$('sceneDate').value;const m=Number($('sceneTime').value);if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!Number.isFinite(m))return;
  const date=new Date(Date.parse(d+'T00:00:00Z')+(m-tz*60)*60000);if(!Number.isFinite(+date))return;
  const weather=$('weather').value, c=climate[weather]||climate.clear;state.date=d;state.minutes=m;state.weather=weather;
  const sol=SunCalc.getPosition(date,lat,lon),lun=SunCalc.getMoonPosition(date,lat,lon),phase=SunCalc.getMoonIllumination(date);
  const s=vec(sol),l=vec(lun);skyU.sunDir.value.copy(s);skyU.moonDir.value.copy(l);
  const deg=a=>a*180/Math.PI;const az=a=>(deg(a)+180+360)%360;
  state.solar={altitude:deg(sol.altitude),azimuth:az(sol.azimuth)};
  state.lunar={altitude:deg(lun.altitude),azimuth:az(lun.azimuth)};state.lit=phase.fraction;state.precip=c.precip;
  const day=THREE.MathUtils.smoothstep(s.y,-.16,.18), twilight=Math.exp(-Math.pow((s.y+.025)/.12,2));
  skyU.day.value=day;skyU.twilight.value=twilight;skyU.cloud.value=c.cloud;skyU.moonPhase.value=phase.fraction;
  const brightness=day*(1-c.cloud*.57);state.day=day;hemi.intensity=.89+1.23*brightness;hemi.color.set(day>.25?0xd9edff:0x8da5d1);
  sun.intensity=(s.y>0?1.9*brightness:.16*phase.fraction*Math.max(0,l.y));sun.color.set(twilight>.45?0xffb47a:day>.25?0xfff2db:0xb7d0ff);sun.position.copy((s.y>0?s:l).clone().multiplyScalar(400));sun.target.position.set(0,0,0);
  scene.fog.color.setRGB(.05+day*.62,.08+day*.69,.13+day*.73);scene.fog.near=radius*.68*c.fog;scene.fog.far=radius*2.4*c.fog;
  $('sceneClock').textContent=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
  $('astroInfo').textContent='太阳高度 '+state.solar.altitude.toFixed(1)+'° / 方位 '+state.solar.azimuth.toFixed(0)+'°　月亮 '+state.lunar.altitude.toFixed(1)+'° / '+state.lunar.azimuth.toFixed(0)+'°';
  $('weatherSummary').textContent=({clear:'晴天',cloudy:'阴天',rain:'雨天',snow:'雪天'})[weather]+' · '+$('sceneClock').textContent;
  pCanvas.style.opacity=c.precip?'1':'0';
 }
 $('weather').addEventListener('change',update);$('sceneDate').addEventListener('change',update);$('sceneTime').addEventListener('input',update);$('weatherNow').onclick=setNow;
 $('weatherButton').onclick=()=>{const v=$('weatherPanel');v.hidden=!v.hidden;$('weatherButton').setAttribute('aria-expanded',String(!v.hidden))};
 setNow();
 function frame(t,dt){sky.position.copy(camera.position);skyU.time.value=t/1000;if(state.precip){ctx.clearRect(0,0,pCanvas.width,pCanvas.height);ctx.lineWidth=1;ctx.strokeStyle='rgba(201,227,248,.46)';ctx.fillStyle='rgba(244,249,255,.80)';ctx.beginPath();for(const p of particles){p[1]=(p[1]+dt*(state.precip===1?1.5:.16)*p[2])%1;p[0]=(p[0]+dt*(state.precip===1?.10:.035))%1;const x=p[0]*pCanvas.width,y=p[1]*pCanvas.height;if(state.precip===1){ctx.moveTo(x,y);ctx.lineTo(x-5*p[2],y-17*p[2]);}else{ctx.moveTo(x+2*p[2],y);ctx.arc(x,y,2*p[2],0,Math.PI*2)}}if(state.precip===1)ctx.stroke();else ctx.fill()}}
 return {state,frame,update};
}
