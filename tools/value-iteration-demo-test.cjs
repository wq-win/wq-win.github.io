'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(process.argv[2] || path.join(root, 'game/rl/value-iteration.html'), 'utf8');
assert.match(html, /id="arrival" role="status"/);
const canvasContext = new Proxy({}, { get: (obj, key) => obj[key] ?? (() => {}) });
const c = {
    style: {},
    getContext: () => canvasContext,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 900, height: 540 }),
};
const range = (value, scale = '1') => ({ value, dataset: { scale } });
const nodes = {
    c, status: {}, arrival: {}, step: {}, play: {}, reset: {},
    gamma: range('95', '0.01'), cost: range('4', '0.01'), speed: range('12'),
};
let announcement = '', writes = 0;
Object.defineProperty(nodes.arrival, 'textContent', {
    get: () => announcement,
    set: (value) => { announcement = value; writes += 1; },
});
const timers = new Map();
let nextTimer = 0;
const env = vm.createContext({
    document: { readyState: 'loading', addEventListener() {}, getElementById: (id) => nodes[id] },
    SeriesChrome: { mount() {} },
    setTimeout(fn) { timers.set(++nextTimer, fn); return nextTimer; },
    clearTimeout(id) { timers.delete(id); },
});
env.window = env;
const run = (script) => vm.runInContext(script, env);
run(fs.readFileSync(path.join(root, 'game/js/demo-kit.js'), 'utf8'));
run([...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].at(-1)[1]);
const startValue = () => run('V[key(maze.start.x, maze.start.y)].toFixed(2)');
const step = () => nodes.step.onclick();
const waiting = '终点的影响尚未传到起点';
const arrived = (n) => '第 ' + n + ' 轮：终点的影响首次传到起点';
const clickCell = (x, y) => c.onclick({
    clientX: run('ox + cell * ' + (x + 0.5)),
    clientY: run('oy + cell * ' + (y + 0.5)),
});
assert.equal(announcement, waiting);
for (let i = 0; i < 35; i += 1) step();
assert.equal(startValue(), '-0.67');
assert.equal(announcement, waiting);
assert.equal(writes, 1);
step();
assert.equal(startValue(), '-0.52');
assert.equal(announcement, arrived(36));
assert.equal(writes, 2);
step();
assert.equal(writes, 2, 'do not announce every backup');

nodes.reset.onclick();
assert.equal(announcement, waiting);
assert.equal(nodes.status.textContent, '迭代 0');
clickCell(9, 5);
nodes.play.onclick();
const afterStart = writes;
for (let i = 2; i <= 16; i += 1) {
    const [id, tick] = timers.entries().next().value;
    timers.delete(id);
    if (i === 8) nodes.gamma.value = '55';
    tick();
    assert.equal(announcement, i === 16 ? arrived(16) : waiting);
}
assert.equal(writes, afterStart + 1);
nodes.reset.onclick();
assert.equal(timers.size, 0);
assert.equal(announcement, waiting);
clickCell(2, 1);
step();
assert.equal(announcement, arrived(1));
assert.equal(startValue(), '0.51');

console.log('Value iteration: arrival at 36 sweeps, moved goal and autoplay, reset, slider change, and unchanged Bellman labels passed.');
