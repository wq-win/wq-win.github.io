(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SnakeArena = api;
})(typeof globalThis === 'undefined' ? this : globalThis, function() {
  'use strict';
  const TAU = Math.PI * 2, W = 2400, H = 1800, STEP = 1/60;
  const MODES = {
    endless: { name:'无尽竞技', time:Infinity, count:15, respawn:false },
    timed: { name:'三分钟竞速', time:180, count:13, respawn:true },
    teams: { name:'三队团战', time:240, count:18, respawn:true, target:1200 }
  };
  const PALETTES = ['#69eaa9','#ffc36b','#ab9aff','#ff83b5','#63dfff','#c5eb73','#ff8777','#9baaff'];
  const TEAMS = [{name:'薄荷队',color:'#69eaa9'},{name:'珊瑚队',color:'#ff8e87'},{name:'星蓝队',color:'#73bfff'}];
  const NAMES = ['泡泡','糯米','闪闪','果冻','苏打','月牙','团团','橘子','布丁','莓莓','瓜宝','柚子','粒粒','青柠','阿桃','云朵','年糕','星星'];
  const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
  const dist = (a,b) => (a.x-b.x)**2+(a.y-b.y)**2;
  const length = s => Math.round(s.mass);
  const radius = s => 8.5+Math.min(11,Math.sqrt(s.mass)*.44);
  const normal = x => Math.atan2(Math.sin(x),Math.cos(x));
  const rank = (g, byBest=false) => g.snakes.filter(s=>s.alive || byBest).slice()
    .sort((a,b)=>(byBest ? b.best-a.best : length(b)-length(a)) || b.kos-a.kos || a.id-b.id);
  function grid() {
    const map = new Map(), size = 64, key = (x,y)=>x+y*100;
    return {
      add(o) {const k=key(Math.floor(o.x/size),Math.floor(o.y/size));if(!map.has(k))map.set(k,[]);map.get(k).push(o);},
      near(x,y,r,visit) {
        for(let i=Math.floor((x-r)/size);i<=Math.floor((x+r)/size);i++)
          for(let j=Math.floor((y-r)/size);j<=Math.floor((y+r)/size);j++)
            for(const o of map.get(key(i,j))||[]) visit(o);
      }
    };
  }
  function food(g,x,y,value=2,loot=false) {
    g.food.push({x:clamp(x,15,W-15),y:clamp(y,15,H-15),value,loot,hue:Math.floor(g.rng()*8)});
  }
  function refill(g,n) {
    for(let i=0;i<n;i++) food(g,28+g.rng()*(W-56),28+g.rng()*(H-56),g.rng()<.12?5:2);
  }
  function spawn(g,s,initial=false) {
    let x,y,angle,minSafety=-1;
    for(let j=0;j<30;j++){
      const nx=220+g.rng()*(W-440),ny=220+g.rng()*(H-440),a=Math.atan2(H/2-ny,W/2-nx)+(g.rng()-.5)*1.8;
      let safety=Infinity;
      for(const other of g.snakes) if(other!==s&&other.alive)
        for(let i=0;i<other.body.length;i+=5) safety=Math.min(safety,(other.body[i].x-nx)**2+(other.body[i].y-ny)**2);
      if(safety>minSafety){x=nx;y=ny;angle=a;minSafety=safety;}
      if(safety>250**2)break;
    }
    const amount=initial&&s.id!==0?29+g.rng()*95:36;
    const segments=Math.round(10+amount*.38);
    Object.assign(s,{x,y,angle,desired:angle,mass:amount,alive:true,shield:initial?(s.id===0?2.3:1.0):2.4,boost:false,trail:0,
      think:0.1+g.rng()*.18,respawnIn:0,body:Array.from({length:segments},(_,i)=>({x:x-i*7*Math.cos(angle),y:y-i*7*Math.sin(angle)}))});
    s.best=Math.max(s.best,length(s));
  }
  function create(mode='endless',rng=Math.random) {
    if(!Object.hasOwn(MODES,mode)) throw new RangeError('Unknown mode');
    const rules=MODES[mode], g={mode,rules,rng,snakes:[],food:[],scores:[0,0,0],elapsed:0,ended:false,result:null,events:[]};
    for(let id=0;id<rules.count;id++) {
      const team=mode==='teams'?id%3:-1;
      const s={id,team,name:id===0?'你':NAMES[id-1],color:team<0?PALETTES[id%PALETTES.length]:TEAMS[team].color,best:0,kos:0,alive:false};
      g.snakes.push(s);spawn(g,s,true);
    }
    refill(g,560);
    const p=g.snakes[0];
    for(let j=0;j<15;j++){const a=p.angle+(g.rng()-.5)*1.2,d=45+g.rng()*170;food(g,p.x+d*Math.cos(a),p.y+d*Math.sin(a));}
    return g;
  }
  function move(s,dt) {
    const speed=s.boost?237:126, turn=dt*(s.boost?4.45:5.6);
    s.angle=normal(s.angle+clamp(normal(s.desired-s.angle),-turn,turn));
    s.x+=Math.cos(s.angle)*speed*dt;s.y+=Math.sin(s.angle)*speed*dt;
    const n=Math.min(260,Math.max(10,Math.round(10+s.mass*.38)));
    if(s.body.length>n)s.body.length=n;
    while(s.body.length<n)s.body.push({...s.body.at(-1)});
    s.body[0].x=s.x;s.body[0].y=s.y;
    for(let j=1;j<s.body.length;j++){
      const a=s.body[j-1],b=s.body[j],dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy);
      if(d>0.001){b.x=a.x+dx/d*7;b.y=a.y+dy/d*7;}
      else {b.x=a.x-Math.cos(s.angle)*7;b.y=a.y-Math.sin(s.angle)*7;}
    }
  }
  function cutOff(g,s,owner,cause) {
    s.alive=false;s.boost=false;s.respawnIn= s.id===0?1.7:2.2+g.rng()*1.8;
    if(owner){owner.kos++;if(s.team>=0&&s.team!==owner.team) g.scores[owner.team]+=35+Math.floor(s.mass*.12);}
    for(let i=0;i<s.body.length;i+=3){const b=s.body[i];food(g,b.x+(g.rng()-.5)*15,b.y+(g.rng()-.5)*15,5+Math.min(16,Math.floor(s.mass/15)),true);}
    g.events.push({type:'out',id:s.id,by:owner?.id??null,cause});
  }
  function ai(g,s,fields) {
    let target=null, best=Infinity;
    fields.pellets.near(s.x,s.y,270,o=>{
      const d=dist(s,o), a=Math.atan2(o.y-s.y,o.x-s.x);
      const cost=d*(1+Math.abs(normal(a-s.angle))*.62)/(o.loot?2.6:1);
      if(d>33**2&&cost<best){best=cost;target=o;}
    });
    let pursuit=null;
    if(s.id%3===1&&s.shield<=0&&s.mass>41){
      let nearest=220**2;
      for(const other of g.snakes){
        if(!other.alive||other===s||other.shield>0||(s.team>=0&&other.team===s.team))continue;
        const d=dist(s,other), direction=Math.atan2(other.y-s.y,other.x-s.x);
        if(d>100**2&&d<nearest&&Math.abs(normal(direction-s.angle))<.77){
          nearest=d;pursuit={x:other.x+Math.cos(other.angle)*88,y:other.y+Math.sin(other.angle)*88};
        }
      }
    }
    const aim=pursuit||target;
    let base=aim?Math.atan2(aim.y-s.y,aim.x-s.x):s.angle+(g.rng()-.5)*.9, choice=base, bestValue=-Infinity;
    for(const offset of [0,.6,-.6,1.15,-1.15,1.8,-1.8,2.55,-2.55]){
      const a=base+offset;let value=-Math.abs(offset)*.94-Math.abs(normal(a-s.angle))*.56;
      for(const d of [28,60,100,145]){
        const x=s.x+Math.cos(a)*d,y=s.y+Math.sin(a)*d;
        if(x<43||y<43||x>W-43||y>H-43)value-=14;
        fields.bodies.near(x,y,38,o=>{
          if(o.s===s||(s.team>=0&&o.s.team===s.team)||o.s.shield>0)return;
          if((o.x-x)**2+(o.y-y)**2<(radius(s)+o.r+8)**2)value-=d<70?8:3;
        });
      }
      if(value>bestValue){bestValue=value;choice=a;}
    }
    s.desired=choice;
    s.boost=s.mass>48&&bestValue>-.9&&(pursuit||(target?.loot&&dist(s,target)>95**2));
  }
  function field(g) {
    const bodies=grid(),pellets=grid();
    for(const s of g.snakes) if(s.alive) for(let i=0;i<s.body.length;i+=2){
      const b=s.body[i];b.s=s;b.head=i===0;b.r=radius(s)*(1-.36*(i/(s.body.length-1))**4);bodies.add(b);
    }
    for(const p of g.food)pellets.add(p);
    return {bodies,pellets};
  }
  function finish(g, reason) {
    g.ended=true;
    const p=g.snakes[0], r=rank(g,true), teamOrder=[0,1,2].sort((a,b)=>g.scores[b]-g.scores[a]);
    const teamRank=1+g.scores.filter(v=>v>g.scores[0]).length;
    g.result={reason,best:p.best,kos:p.kos,rank:g.mode==='teams'?teamRank:Math.max(1,r.indexOf(p)+1),scores:g.scores.slice(),
      tied:g.mode==='teams'&&g.scores.filter(score=>score===g.scores[0]).length>1,
      winner:g.mode==='teams'?teamOrder[0]:r[0].id};
  }
  function tick(g,input={},dt=STEP) {
    if(g.ended)return;
    g.elapsed+=dt;g.events=[];
    const before=field(g);
    for(const s of g.snakes){
      if(!s.alive){s.respawnIn-=dt;if(s.respawnIn<=0&&(s.id!==0||g.rules.respawn)){spawn(g,s);if(s.id===0)g.events.push({type:'respawn',id:0});}continue;}
      s.shield=Math.max(0,s.shield-dt);
      if(s.id===0){if(Number.isFinite(input.angle))s.desired=input.angle;s.boost=Boolean(input.boost);}
      else if((s.think-=dt)<=0){ai(g,s,before);s.think=.12+g.rng()*.15;}
      s.boost=Boolean(s.boost&&s.mass>24);
      if(s.boost){
        s.mass=Math.max(24,s.mass-8.4*dt);s.trail+=dt;
        if(s.trail>=.28){s.trail=0;const tip=s.body.at(-1);food(g,tip.x,tip.y,1);}
      }
      move(s,dt);
    }
    const fields=field(g), casualties=new Map(), eaten=new Set();
    for(const s of g.snakes){
      if(!s.alive)continue;
      const r=radius(s);
      if(s.x<r||s.x>W-r||s.y<r||s.y>H-r){casualties.set(s,[null,'wall']);continue;}
      if(s.shield<=0) fields.bodies.near(s.x,s.y,r+20,o=>{
        if(casualties.has(s)||o.s===s||o.s.shield>0||(s.team>=0&&o.s.team===s.team))return;
        if(dist(s,o) < ((r+o.r)*(o.head?.78:.83))**2){
          casualties.set(s,[o.head?null:o.s,o.head?'head':'body']);
          if(o.head&&!casualties.has(o.s))casualties.set(o.s,[null,'head']);
        }
      });
    }
    for(const [s,[owner,cause]] of casualties)cutOff(g,s,owner,cause);
    for(const s of g.snakes){
      if(!s.alive)continue;
      const reach=radius(s)+5;
      let bites=0;
      fields.pellets.near(s.x,s.y,reach,o=>{
        if(eaten.has(o)||dist(s,o)>reach**2)return;
        eaten.add(o);bites+=o.value;s.mass=Math.min(720,s.mass+o.value);
        if(s.team>=0)g.scores[s.team]+=o.value;
      });
      if(bites&&s.id===0)g.events.push({type:'eat',id:0,value:bites});
      s.best=Math.max(s.best,length(s));
    }
    if(eaten.size)g.food=g.food.filter(o=>!eaten.has(o));
    if(g.food.length>1200)g.food.splice(0,g.food.length-1200);
    if(g.food.length<560)refill(g,Math.min(9,560-g.food.length));
    if(!g.snakes[0].alive&&!g.rules.respawn)finish(g,'out');
    else if(g.mode==='teams'&&g.scores.some(n=>n>=g.rules.target))finish(g,'target');
    else if(g.elapsed+1e-7>=g.rules.time)finish(g,'time');
  }
  return {MODES,TEAMS,PALETTES,W,H,STEP,create,tick,rank,length,radius};
});
