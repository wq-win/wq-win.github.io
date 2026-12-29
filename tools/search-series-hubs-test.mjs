import assert from 'node:assert/strict';
import fs from 'node:fs';
import { Window } from 'happy-dom';
const read = file => fs.readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const index = JSON.parse(read('data/search-index.json'));
for (const [path, root] of [['/', './'], ['/rl/27-ppo.html', '../'], ['/game/', '../'], ['/game/index.html', '../'], ['/game/?mode=test', '../'], ['/game/index.html?mode=test', '../']]) {
  const w = new Window({url: 'https://mylog.test' + path});
  const d = w.document;
  d.write('<script src="/js/search.js"></script><button id="site-search-button">Search</button><a id="before-search" href="/about">Previous</a><div id="site-search-modal" class="hidden"><input id="site-search-input"><button id="site-search-close" type="button" hidden>Close</button><div id="site-search-results"></div></div><h3 id="friend-rooms-title">好友开房</h3>');
  w.fetch = async () => ({ok: true, json: async () => index});
  w.eval(read('js/search.js'));
  await w.SiteSearch.init(root);
  w.SiteSearch.bind();
  d.getElementById('site-search-button').click();
  for (const [series, label] of [['rl','强化学习'],['llm','大语言模型'],['robot-learn','机器人学习'],['robot-classic','机器人经典基础']]) {
    const input = d.getElementById('site-search-input');
    input.value = label;
    input.dispatchEvent(new w.Event('input'));
    const hit = d.querySelector('.site-search-hit');
    assert.equal(new URL(hit.href).pathname, `/${series}/index.html`, label + ' first result from ' + path);
    assert.ok(hit.textContent.includes(label + ' 系列目录'));
  }
  const input = d.getElementById('site-search-input');
  input.value = 'PPO'; input.dispatchEvent(new w.Event('input'));
  assert.ok([...d.querySelectorAll('.site-search-hit')].some(a => a.href.endsWith('/rl/27-ppo.html')));
  for (const [name, url] of [
    ['贪吃蛇', '/game/snake-arena.html'],
    ['蛇蛇糖果场', '/game/snake-arena.html'],
    ['牧场叠叠消', '/game/sheep-triple.html'],
    ['今天吃什么', '/game/life/food.html'],
    ['强化学习演示', '/game/rl/index.html'],
  ]) {
    input.value = name;
    input.dispatchEvent(new w.Event('input'));
    assert.ok([...d.querySelectorAll('.site-search-hit')].some(a => new URL(a.href).pathname === url),
      name + ' discoverable from ' + path);
  }
  const demoLink = '/game/robot-classic/astar.html';
  input.value = 'A* 与 Dijkstra'; input.dispatchEvent(new w.Event('input'));
  const exactDemo = d.querySelector('.site-search-hit');
  assert.equal(new URL(exactDemo.href).pathname, demoLink, 'exact displayed demo name ranks first from ' + path);
  input.value = 'A* 寻路'; input.dispatchEvent(new w.Event('input'));
  assert.ok([...d.querySelectorAll('.site-search-hit')].some(a => new URL(a.href).pathname === demoLink),
    'previous demo search term remains discoverable from ' + path);
  const results = query => {
    input.value = query;
    input.dispatchEvent(new w.Event('input'));
    return [...d.querySelectorAll('.site-search-hit')];
  };
  for (const query of ['碧桂园临川府', '抚州临川府', '玺园锦园', '小区三维漫游',
    '碧桂园 临川府', '抚州 临川府', '玺园 锦园', '小区 三维漫游', '临川府']) {
    assert.equal(results(query)[0]?.pathname, '/world/linchuan.html', query + ' from ' + path);
  }
  assert.equal(results('三维世界')[0]?.pathname, '/world/index.html', 'generic world section first from ' + path);
  const snakeRoom = '/game/snake-arena.html#friend-room-entry';
  for (const query of ['蛇蛇好友房', '蛇蛇糖果场好友房', '贪吃蛇好友房', '贪吃蛇联机', '好友 联机 贪吃蛇？', '蛇蛇糖果场联机']) {
    const first = results(query)[0];
    assert.equal(first && first.pathname + first.hash, snakeRoom, query + ' from ' + path);
    assert.match(first.textContent, /2–4 人/);
  }
  assert.ok(read('game/snake-arena.html').includes('id="friend-room-entry"'));
  for (const query of ['贪吃蛇', '蛇蛇糖果场', '贪吃蛇单机', '跑得快联机', '南昌麻将联机', '好友联机']) {
    assert.ok(!results(query).some(a => a.pathname + a.hash === snakeRoom), query + ' does not redirect to Snake rooms');
  }
  for (const [queries, url, term] of [
    [['七年级上册名词', '七年级 上册 名词', '７年级上学期名词', '七年级 上 名词'],
      '/english/junior-g7a-02.html', '七年级 · 上'],
    [['八年级下册被动语态', '8年级 下学期 被动语态'],
      '/english/junior-g8b-01.html', '八年级 · 下'],
  ]) {
    for (const query of queries) {
      const hits = results(query);
      assert.equal(hits[0] && new URL(hits[0].href).pathname, url, query + ' first result from ' + path);
      assert.ok(hits.filter(a=>new URL(a.href).pathname.startsWith('/english/')).every(a=>a.textContent.includes(term)), query);
    }
  }
  for (const [series, label] of [['rl','强化学习'],['llm','大语言模型'],['robot-learn','机器人学习'],['robot-classic','机器人经典基础']]) {
    const papers = index.filter(item => item.series === series && item.kind === 'paper');
    assert.equal(papers.length, 100);
    for (const paper of path === '/' ? papers : [papers[60]]) {
      const number = Number(paper.id.split(':')[1].match(/^\d+/)[0]);
      const query = label + '第' + number + '篇';
      assert.deepEqual(results(query).map(a => new URL(a.href).pathname), ['/' + paper.url], query + ' from ' + path);
    }
  }
  for (const query of ['强化学习 第 ６１ 篇', '强化学习系列61篇', 'RL第061篇']) {
    assert.deepEqual(results(query).map(a => new URL(a.href).pathname), ['/rl/61-cpo.html'], query);
  }
  for (const query of ['强化学习第0篇', '大语言模型第101篇']) {
    assert.equal(results(query).length, 0, query);
  }
  const lessonPaths = new Set(index.filter(item => item.kind === 'lesson').map(item => '/' + item.url));
  const lessonHits = hits => hits.filter(a => lessonPaths.has(new URL(a.href).pathname));
  for (const query of ['７年级 名词', '7年级名词', '七年级名词']) {
    const hits = results(query);
    assert.equal(hits[0] && new URL(hits[0].href).pathname, '/english/junior-g7a-02.html', query);
    assert.ok(lessonHits(hits).every(a => a.textContent.includes('七年级 ·')), query);
  }
  const gradeOnly = index.filter(item => item.kind === 'lesson' && item.era === '七年级');
  assert.equal(gradeOnly.length, 18);
  for (const query of ['７年级', '7年级', '七年级']) {
    assert.deepEqual(lessonHits(results(query)).map(a => new URL(a.href).pathname), gradeOnly.map(item => '/' + item.url), query);
  }
  for (const [queries, target] of [
    [['日语三年级上册', '日语 三年级 上册', '日语学习 ３年级 上学期'], '/languages/ja-primary.html#g3a'],
    [['德语七年级下册', '德语 7年级 下'], '/languages/de-junior.html#g7b'],
    [['俄语高三下册', '俄语高 ３ 下学期', '俄语12年级下册'], '/languages/ru-senior.html#g12b'],
  ]) {
    for (const q of queries) {
      assert.deepEqual(results(q).map(a => a.pathname + a.hash), [target], q);
    }
  }
  // Exact directory shortcut: no personal post is indexed or returned as a shortcut.
  for (const q of ['生活动态', '生活 动态', '　生活动态　']) {
    const hit = results(q)[0];
    assert.equal(hit?.pathname, '/life/', q + ' from ' + path);
    assert.ok(hit.textContent.includes('生活动态'));
  }
  assert.ok(!results('生活动态照片').some(a => a.pathname === '/life/'), 'not a fuzzy shortcut');
  // Accept school-term first as well as language first.
  for (const [q,target] of [
    ['七年级下册德语','/languages/de-junior.html#g7b'],
    ['高三下学期俄语','/languages/ru-senior.html#g12b'],
    ['三年级上册日语学习','/languages/ja-primary.html#g3a'],
    ['７年级 下学期 德语','/languages/de-junior.html#g7b']
  ]) {
    assert.deepEqual(results(q).map(a => a.pathname + a.hash), [target], q);
  }
  assert.equal(results('日语二年级上册').length, 0);
  assert.ok(!results('德语七年级下册说明').some(a => /^#g/.test(a.hash)));
  assert.equal(results('小学日语')[0]?.pathname, '/languages/ja-primary.html');
  if (path === '/') {
    const terms = index.filter(x => x.kind === 'course-term');
    assert.equal(terms.length, 60);
    assert.equal(new Set(terms.map(t => t.termKey)).size, terms.length);
    for (const term of terms) {
      const [page, anchor] = term.url.split('#');
      assert.ok(read(page).includes('id="' + anchor + '"'), term.url);
      assert.equal(results(term.title)[0]?.pathname + results(term.title)[0]?.hash, '/' + term.url);
      const key = /^(日语|德语|俄语)g(\d+)([ab])$/.exec(term.termKey);
      assert.ok(key,term.termKey);
      const [, lang, grade, half] = key;
      const g=Number(grade), h=half==='a'?'上':'下';
      const cn = g<=9 ? '一二三四五六七八九'[g-1]+'年级' : '高'+'一二三'[g-10];
      for (const q of [cn+h+'册'+lang, grade+'年级 '+h+'学期 '+lang, cn+' '+h+' '+lang+'学习']) {
        assert.deepEqual(results(q).map(a=>a.pathname+a.hash),['/'+term.url],q);
      }

    }
  }
  const high = lessonHits(results('高一 定语从句'));
  assert.ok(high.length >= 2 && high.every(a => a.textContent.includes('高一 ·')), 'High school grade filters lessons without a term');
  assert.equal(lessonHits(results('七年级尿苷衍生物')).length, 0);
  assert.equal(results('七年级上册尿苷衍生物').filter(a=>new URL(a.href).pathname.startsWith('/english/')).length, 0);
  const roomQueries = ['南昌麻将', '好友开房', '好友联机', '开房间', '房间号', '跑得快联机', '在线跑得快', '跑得快房间', '南昌麻将联机',
    '房间码', '六位房间码', '六位房间号', '6位房间号', '６位 房间号', '好友牌桌', '加入房间', '跑得快 联机', '跑得快 开房', '南昌麻将 开房',
    '6位房间码', '６位 房间码', '输入房间码', '跑得快好友开房', '跑得快房间码', '南昌麻将房间码？',
    '开房间的模式', '手机开房', '怎么加入房间？', '如何开房间', '跑得快怎么开房', '南昌麻将如何开房?', '跑得快怎么和好友玩', '手机版跑得快联机', '怎么加入 跑得快房间？',
    '好友联机南昌麻将', '南昌麻将好友联机', '好友联机跑得快'];
  for (const [label, stage] of [['小学','primary'], ['初中','junior'], ['高中','senior'], ['大学','college']]) {
    for (const q of [label + '英语', '英语 ' + label]) {
      const hit = results(q)[0];
      assert.equal(hit.pathname + hit.search + hit.hash, '/english/index.html?stage=' + stage + '#stage-' + stage, q);
    }
  }
  assert.ok(results('小学英语').some(a => a.pathname === '/english/primary-guide.html'));
  assert.ok(!results('大学英语四级').some(a => a.search.includes('stage=')));
  const modal = d.getElementById('site-search-modal');
  const trigger = d.getElementById('site-search-button');
  const previous = d.getElementById('before-search');
  const key = (key, mods = {}) => d.activeElement.dispatchEvent(new w.KeyboardEvent('keydown', {key, bubbles:true, cancelable:true, ...mods}));
  assert.ok(d.activeElement === input, 'Opening focuses search input');
  key('Escape');
  assert.ok(modal.classList.contains('hidden'));
  assert.ok(d.activeElement === trigger, 'Escape restores trigger focus');
  trigger.click();
  assert.ok(!d.getElementById('site-search-close').hidden, 'Search reveals a wired close button');
  d.getElementById('site-search-close').click();
  assert.ok(modal.classList.contains('hidden'));
  assert.ok(d.activeElement === trigger, 'Close restores trigger focus');
  trigger.click(); modal.click();
  assert.ok(modal.classList.contains('hidden'));
  assert.ok(d.activeElement === trigger, 'Backdrop restores trigger focus');
  previous.focus(); key('k', {ctrlKey:true}); key('k', {metaKey:true}); key('Escape');
  assert.ok(d.activeElement === previous, 'Repeated shortcuts retain the first invoker');
  trigger.click();
  const roomPath = path.startsWith('/game/') ? w.location.pathname : '/game/index.html';
  for (const query of roomQueries) {
    const hits = results(query);
    assert.equal(new URL(hits[0].href).pathname, roomPath, query + ' first result from ' + path);
    assert.equal(hits[0].hash, '#friend-rooms-title', query);
    assert.equal(hits[0].search, path.startsWith('/game/') ? w.location.search : '', query);
    assert.equal(hits.filter(a => ['/game/index.html', '/game/'].includes(new URL(a.href).pathname)).length, 1, query);
  }
  for (const query of ['跑得快','跑得快单机','跑得快 单机']) {
    const first = results(query)[0];
    assert.equal(new URL(first.href).pathname, '/game/paodekuai.html', query);
    assert.ok(first.textContent.includes('（单机）'));
  }
  for (const query of ['邀请码','联机学习','123456','演示与游戏','蜘蛛纸牌','手机如何开房门','跑得快单机房间规则','房间码识别论文']) {
    assert.ok(!results(query).some(a=>a.hash==='#friend-rooms-title'), query);
  }
  for (const [ascii,wide] of [['DQN','ＤＱＮ'],['PPO','ＰＰＯ'],['A*','Ａ＊'],['DMP','ＤＭＰ'],['2024','２０２４'],['  PPO  ','　ＰＰＯ　']]) {
    const narrow=results(ascii).map(a=>a.outerHTML);
    assert.ok(narrow.length, ascii);
    assert.deepEqual(results(wide).map(a=>a.outerHTML),narrow,wide);
  }
  if (path.startsWith('/game/')) {
    const modal=d.getElementById('site-search-modal'), heading=d.getElementById('friend-rooms-title');
    const first = results('好友开房')[0];
    const dispatch = (init, blocked=false) => {
      const event=new w.MouseEvent('click',{button:0,bubbles:true,cancelable:true,...init});
      if(blocked) event.preventDefault();
      return first.firstElementChild.dispatchEvent(event);
    };
    // Keep the default from changing this model window's address, after the controller observes the event.
    d.addEventListener('click', event => { if (first.contains(event.target)) event.preventDefault(); });
    for (const init of [{ctrlKey:true},{metaKey:true},{shiftKey:true},{altKey:true},{button:1}]) {
      dispatch(init);
      assert.ok(!modal.classList.contains('hidden'));
      assert.ok(!heading.hasAttribute('tabindex'));
    }
    dispatch({}, true);
    assert.ok(!modal.classList.contains('hidden'));
    let openerFocus = 0;
    const originalFocus = trigger.focus.bind(trigger);
    trigger.focus = (...args) => { openerFocus++; originalFocus(...args); };
    dispatch({});
    assert.equal(openerFocus, 0, 'Room activation does not focus the search opener first');
    assert.ok(modal.classList.contains('hidden'));
    assert.equal(d.activeElement,heading);
    assert.equal(heading.getAttribute('tabindex'),'-1');
    heading.blur();
    assert.ok(!heading.hasAttribute('tabindex'));
  }
  input.value = ''; input.dispatchEvent(new w.Event('input'));
  assert.equal(d.querySelectorAll('.site-search-hit').length, 0);
  d.dispatchEvent(new w.KeyboardEvent('keydown', {key:'Escape'}));
  assert.ok(d.getElementById('site-search-modal').classList.contains('hidden'));
  await w.happyDOM.close();
}
// The foundation shortcuts link only to existing text lessons. Same-page
// navigation closes the overlay and focuses the destination without changing other searches.
for (const [language, page, anchor, aliases] of [
  ['日语', 'ja', 'kana', ['日语平假名', '日语片假名', '日语　平假名']],
  ['德语', 'de', 'sounds', ['德语字母发音', '德语发音', '德语 发音']],
  ['俄语', 'ru', 'cyrillic', ['俄语西里尔字母', '俄语重音', '俄语　重音']],
]) {
  const target = '/languages/' + page + '.html#' + anchor;
  assert.equal((read('languages/' + page + '.html').match(new RegExp('id="' + anchor + '"', 'g')) || []).length, 1);
  for (const path of ['/', '/languages/' + page + '.html']) {
    const w = new Window({url: 'https://mylog.test' + path});
    const d = w.document;
    d.write('<script src="/js/search.js"></script><button id="site-search-button">Search</button><div id="site-search-modal" class="hidden"><input id="site-search-input"><div id="site-search-results"></div></div><article id="' + anchor + '">Lesson</article>');
    w.fetch = async () => ({ok:true,json:async()=>index});
    w.eval(read('js/search.js'));
    await w.SiteSearch.init(path === '/' ? './' : '../'); w.SiteSearch.bind();
    const trigger = d.getElementById('site-search-button'), modal = d.getElementById('site-search-modal'), input = d.getElementById('site-search-input');
    trigger.click();
    function hits(query) {
      input.value=query; input.dispatchEvent(new w.Event('input'));
      return [...d.querySelectorAll('.site-search-hit')];
    }
    for (const q of aliases) {
      const result = hits(q)[0];
      assert.equal(result.pathname + result.hash, target, q);
      assert.match(result.textContent, /文字课程/);
    }
    for (const q of [language, '发音', '英语音标', language + '发音软件']) {
      assert.ok(!hits(q).some(a=>a.pathname+a.hash===target), q + ' is not the exact shortcut');
    }
    const first = hits(aliases[0])[0], article=d.getElementById(anchor);
    if(path !== '/') {
      const dispatch = (mods = {}) => first.firstElementChild.dispatchEvent(new w.MouseEvent('click',{button:0,bubbles:true,cancelable:true,...mods}));
      d.addEventListener('click', event => { if(first.contains(event.target)) event.preventDefault(); });
      for(const mods of [{ctrlKey:true},{metaKey:true},{shiftKey:true},{altKey:true},{button:1}]) {
        dispatch(mods); assert.ok(!modal.classList.contains('hidden')); assert.ok(!article.hasAttribute('tabindex'));
      }
      dispatch();
      assert.ok(modal.classList.contains('hidden')); assert.equal(d.activeElement,article);
      assert.equal(article.getAttribute('tabindex'),'-1');
      article.blur(); assert.ok(!article.hasAttribute('tabindex'));
    }
    await w.happyDOM.close();
  }
}
// The same search surface distinguishes an unavailable index from genuine no matches.
for (const [path, root] of [['/', './'], ['/rl/27-ppo.html', '../'], ['/game/?ref=search', '../'], ['/game/index.html?ref=search', '../']]) {
 for (const firstResponse of [
  async () => { throw new Error('offline'); },
  async () => ({ok: false}),
  async () => ({ok: true, json: async () => { throw new SyntaxError('malformed index'); }}),
  async () => ({ok: true, json: async () => ({items: index})}),
 ]) {
  const w = new Window({url: 'https://mylog.test' + path, settings: {disableJavaScriptFileLoading:true}});
  try {
   const d = w.document;
   d.write('<script src="/js/search.js"></script><button id="site-search-button">Search</button><div id="site-search-modal" class="hidden"><input id="site-search-input"><div id="site-search-results"></div></div>');
   const input = d.getElementById('site-search-input');
   const results = d.getElementById('site-search-results');
   let requests = 0, resolveRetry;
   w.fetch = () => ++requests === 1 ? firstResponse() : new Promise(resolve => { resolveRetry = resolve; });
   w.eval(read('js/search.js'));
   const initial = w.SiteSearch.init(root);
   assert.equal(w.SiteSearch.init(root), initial, 'parallel initializers share the same request');
   w.SiteSearch.bind();
   d.getElementById('site-search-button').click();
   const loading = results.firstElementChild;
   input.value = '南昌麻将房间码';
   input.dispatchEvent(new w.Event('input'));
   assert.match(results.textContent, /正在加载搜索索引/);
   assert.ok(results.firstElementChild === loading, 'typing while pending does not replace the live message');
   await initial;
   assert.match(results.textContent, /搜索索引加载失败/);
   assert.doesNotMatch(results.textContent, /没有匹配/);
   const retry = d.getElementById('site-search-retry');
   retry.focus();
   retry.click();
   const retried = w.SiteSearch.init(root);
   assert.equal(requests, 2);
   assert.ok(d.activeElement === input, 'retry returns focus to the query');
   assert.equal(input.value, '南昌麻将房间码', 'retry does not clear the query');
   assert.match(results.textContent, /正在加载搜索索引/);
   resolveRetry({ok: true, json: async () => index});
   await retried;
   const hit = results.querySelector('a.site-search-hit');
   const want = path.startsWith('/game/') ? path : '/game/index.html';
   assert.equal(new URL(hit.href).pathname + hit.search + hit.hash, want + '#friend-rooms-title');
   input.value = 'qqxxvvjj';
   input.dispatchEvent(new w.Event('input'));
   assert.match(results.textContent, /没有匹配/);
   await w.SiteSearch.init(root);
   assert.equal(requests, 2);
  } finally {
   await w.happyDOM.close();
  }
 }
}
console.log('Series hub search: four top results, root/nested links, repeated queries, article and lobby search, and dismissal passed.');
