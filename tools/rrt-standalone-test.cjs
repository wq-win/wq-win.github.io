'use strict';
// Model timer delivery while exercising the shipped RRT page and geometry.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'game/robot-classic/rrt.html'), 'utf8');
const source = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1];
const kit = fs.readFileSync(path.join(root, 'game/js/demo-kit.js'), 'utf8');

function setup(random=()=>0) {
    const timers = [], ctx = new Proxy({}, { get: (o, k) => o[k] || (() => {}) });
    const canvas = {style:{}, getContext:()=>ctx, getBoundingClientRect:()=>({width:900,height:520,left:0,top:0})};
    const nodes = {c:canvas, status:{textContent:''}, run:{}, reset:{}, speed:{value:'36',dataset:{}},
        bias:{value:'12',dataset:{scale:'0.01'}}, stepLen:{value:'16',dataset:{}}};
    let samples=0;
    const env=vm.createContext({document:{readyState:'loading',addEventListener(){},getElementById:id=>nodes[id]},
        Math:Object.assign(Object.create(Math), {random() { samples++; return random(); }}),
        SeriesChrome:{mount(){}},setTimeout:fn=>timers.push(fn)});
    env.window=env;
    vm.runInContext(kit,env);vm.runInContext(source,env);
    const read=code=>vm.runInContext(code,env);
    return {nodes,timers,read, get samples(){return samples;}, point(x,y){canvas.onclick({clientX:x,clientY:y});},
        snapshot(){return JSON.stringify([nodes.status.textContent,read('JSON.stringify({goal,nodes,path,sample,growing})')]);},
        async tick(){assert(timers.length,'pending timer');timers.shift()();await Promise.resolve();},
        async drain(){for(let i=0;timers.length;i++){assert(i<1400,'bounded animation');await this.tick();}}};
}

(async()=>{
    // Speed 36 renders every third attempt, including attempt index 3999.
    const moved=setup();
    moved.nodes.run.onclick();
    while(moved.samples<4000) await moved.tick();
    assert.equal(moved.samples,4000);
    assert.equal(moved.timers.length,1);
    moved.point(175,260);
    moved.nodes.run.onclick();
    assert.equal(moved.samples,4001);
    const stateBeforeOldTimer=moved.snapshot();
    await moved.tick();
    assert.equal(moved.snapshot(),stateBeforeOldTimer,'old final callback cannot end the restarted goal run');
    assert.equal(moved.samples,4001);
    await moved.drain();
    assert.equal(moved.samples,4006);
    assert.match(moved.nodes.status.textContent,/^到达，节点 /);
    assert.equal(moved.read('path[0].x'),175);
    assert.equal(moved.read('path.at(-1).x'),70);
    assert.equal(moved.read('path.slice(1).every((p,i)=>!blocked(p.x,p.y,path[i].x,path[i].y))'),true);
    for(const point of [[233,100],[340,270],[15,260],[885,260],[-1,260]]){
        const before=moved.snapshot();moved.point(...point);assert.equal(moved.snapshot(),before,'blocked goal must not clear success');
    }

    moved.nodes.reset.onclick();
    assert.equal(moved.read('goal.x'),175,'Reset keeps the selected goal');
    assert.equal(moved.read('nodes.length'),1);
    assert.equal(moved.read('path.length'),0);
    assert.equal(moved.nodes.status.textContent,'');
    moved.nodes.run.onclick();await moved.drain();
    assert.match(moved.nodes.status.textContent,/^到达，节点 /);

    const reset=setup();
    reset.nodes.run.onclick();
    reset.nodes.reset.onclick();
    assert.equal(reset.read('nodes.length'),1);
    assert.equal(reset.nodes.status.textContent,'');
    reset.nodes.run.onclick();
    const restarted=reset.snapshot();
    assert.equal(reset.samples,2);
    await reset.tick();
    assert.equal(reset.samples,2,'old intermediate callback cannot add nodes after Reset');
    assert.equal(reset.snapshot(),restarted);
    for(const point of [[233,100],[340,270],[885,260]]){
        reset.point(...point);assert.equal(reset.snapshot(),restarted,'blocked goal must not cancel an active search');
    }
    await reset.drain();
    assert.equal(reset.samples,4001);
    assert.equal(reset.read('growing'),false);
    assert.equal(reset.read('path.length'),0);
    assert.match(reset.nodes.status.textContent,/4000.*未找到/);
    assert.doesNotMatch(reset.nodes.status.textContent,/不可达|生长中/);
    reset.point(175,260);reset.nodes.run.onclick();await reset.drain();
    assert.match(reset.nodes.status.textContent,/^到达，节点 /);
    for(const stepLen of [16,28]){
        const near=setup();near.nodes.stepLen.value=String(stepLen);near.point(72,260);
        near.nodes.run.onclick();
        assert.equal(near.samples,1);
        assert.equal(near.read('nodes.length'),2);
        assert.equal(near.read('path.length'),2);
        assert.equal(near.read('path[0].x'),72);
        assert.equal(near.read('path.at(-1).x'),70);
        assert.equal(near.read('Math.hypot(path[0].x-path[1].x,path[0].y-path[1].y)'),2);
    }
    const zero=setup();zero.point(70,260);zero.nodes.run.onclick();
    assert.equal(zero.samples,0);assert.match(zero.nodes.status.textContent,/重合/);
    assert.equal(zero.read('path.length'),1);assert.equal(zero.read('nodes.length'),1);
    // A repeated sample at an existing vertex must not append a zero-length edge.
    const duplicate=setup();duplicate.read('goal={...start}');
    assert.equal(duplicate.read('step()'),false);assert.equal(duplicate.read('nodes.length'),1);
    // The first wall begins at x=210: extending past the near goal x=205 would hit it.
    const wall=setup();wall.point(205,260);wall.nodes.stepLen.value='28';
    wall.read('nodes.push({x:198,y:260,parent:0})');
    assert.equal(wall.read('blocked(198,260,226,260)'),true);
    assert.equal(wall.read('step()'),true);assert.equal(wall.read('path[0].x'),205);
    assert.equal(wall.read('path.slice(1).every((p,i)=>!blocked(p.x,p.y,path[i].x,path[i].y))'),true);
    for(const stepLen of [16,28]) for(let seed=0;seed<100;seed++){
        let n=seed;const seeded=setup(()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296));
        seeded.nodes.stepLen.value=String(stepLen);
        assert.equal(seeded.read('(()=>{for(let i=0;i<4000;i++)if(step())return true;return false})()'),true);
        assert.equal(seeded.read('nodes.slice(1).every(n=>!blocked(nodes[n.parent].x,nodes[n.parent].y,n.x,n.y))'),true);
        assert.equal(seeded.read('path.slice(1).every((p,i)=>!blocked(p.x,p.y,path[i].x,path[i].y))'),true);
        assert.equal(seeded.read('path[0].x'),830);assert.equal(seeded.read('path.at(-1).x'),70);
    }
    console.log('Standalone RRT: canceled final/intermediate callbacks, blocked goals, sample cap, near goal, zero distance, duplicate samples, near-wall, and 200 seeded collision-checked successes passed (modeled).');
})().catch(error=>{console.error(error);process.exitCode=1;});
