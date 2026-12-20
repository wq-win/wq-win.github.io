'use strict';
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..', 'languages');
const courses = JSON.parse(fs.readFileSync(path.join(root, 'lessons.json'), 'utf8'));
const esc = text => String(text).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const heading = (category, title, intro) => `<header class="course-hero"><p class="course-eyebrow">${category}</p><h1>${esc(title)}</h1><p class="course-lead">${esc(intro)}</p></header>`;
function shell(title, lead, main) {
  return `<!DOCTYPE html>
<html lang="zh-CN"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)} | MyLog</title><meta name="description" content="${esc(lead)}">
<script>try{if(localStorage.getItem('mylog-theme')==='dark')document.documentElement.classList.add('dark')}catch(e){}</script>
<script src="../js/vendor/tailwind.js"></script>
<link rel="stylesheet" href="../css/font-awesome.min.css"><link rel="stylesheet" href="../css/style.css"><link rel="stylesheet" href="../english/css/course.css"><link rel="stylesheet" href="language.css">
</head><body class="course-page"><a class="course-skip" href="#language-main">跳到正文</a><div id="site-header"></div>
<main id="language-main" class="course-main">${main}</main>
<div id="site-footer"></div>
<script src="../js/site-config.js"></script><script src="../js/site-chrome.js"></script>
<script>SeriesChrome.mount({root:'../',active:'english',seriesLabel:'语言学习'});</script>
</body></html>
`;
}
const school = (start,end) => Array.from({length:end-start+1},(_,i)=>i+start).flatMap(n =>
  ['a','b'].map(half => ['g'+n+half, ['','','','三','四','五','六','七','八','九','高一','高二','高三'][n]+(n<10?'年级':'')+(half==='a'?'上册':'下册')]));
const stages = [
  ['primary','小学',school(3,6),'从音形、词句和课堂表达开始。'],
  ['junior','初中',school(7,9),'读懂短文，并用常见句式描述、提问和交流。'],
  ['senior','高中',school(10,12),'从细读文本走向有结构的写作和论证。'],
  ['college','大学',[
    ['college-bridge','读写衔接'],['college-reading','学术阅读'],['college-writing','实用写作'],['college-project','综合应用']
  ],'用真实体裁的简短任务练阅读、写作和综合应用。'],
];
const ids = stages.flatMap(([, ,groups])=>groups.map(g=>g[0]));
const note = '本站按学习难度划分学段和年级，不对应指定教材或官方考纲；课程以读写为主，音频和听说训练请另用推荐资源。';
const englishCount = JSON.parse(fs.readFileSync(path.join(root, '../english/catalog.json'), 'utf8')).length;
function write(name,body) { fs.writeFileSync(path.join(root,name+'.html'),body); }
function data(code,c) {
  const groups=JSON.parse(fs.readFileSync(path.join(root,'content',code+'.json'),'utf8'));
  if (Object.keys(groups).length!==ids.length || ids.some(id=> !Array.isArray(groups[id]) || groups[id].length!==2)) throw Error(code+': expected 2 lessons per each of 24 groups');
  const lessons=ids.flatMap(id=>groups[id]), slugs=[...c.lessons,...lessons].map(l=>l[0]);
  if(new Set(slugs).size!==slugs.length || slugs.some(x=>!(/^[a-z0-9-]+$/).test(x)))throw Error(code+': invalid or duplicate lesson slug');
  for(const l of lessons)if(l.length!==6||!l[1]||!l[2]||!l[3]?.length||l[4]?.length<2||!l[5]?.length)throw Error(code+': incomplete lesson '+l[0]);
  return [code,c,groups,c.lessons.length+lessons.length];
}
const tracks=Object.entries(courses).map(([code,c])=>data(code,c));
function articles(c,lessons,prefix,back,after){
  return lessons.map(([id,title,goal,notes,examples,exercises],index) => {
    const ex = examples.map(([phrase,meaning])=>`<li><strong lang="${esc(c.tag)}">${esc(phrase)}</strong><span>${esc(meaning)}</span></li>`).join('');
    const practice = exercises.map(([prompt,answer],i)=>`<li><p>${esc(prompt)}</p><details><summary>查看第 ${i+1} 题答案</summary><p>${esc(answer)}</p></details></li>`).join('');
    const next = lessons[index+1];
    return `<article class="course-article language-lesson" id="${esc(prefix+id)}"><p class="course-eyebrow">第 ${index+1} 课</p><h3>${esc(title)}</h3><p><strong>学完能做什么：</strong>${esc(goal)}</p><h4>讲解</h4>${notes.map(t=>`<p>${esc(t)}</p>`).join('')}<h4>例句与场景</h4><ul class="language-examples">${ex}</ul><h4>练习</h4><ol>${practice}</ol><nav class="language-lesson-nav" aria-label="${esc(title)}导航"><a href="${esc(back)}">回到目录</a>${next?`<a href="#${esc(prefix+next[0])}">下一课：${esc(next[1])} →</a>`:after}</nav></article>`;
  }).join('\n');
}
const links = [
  ['../english/index.html','英语','English',englishCount+' 课 · 小学到大学','按学段和能力模块学习词汇、语法、读写与翻译。','en'],
  ...tracks.map(([code,c,,count])=>[code+'.html',c.name,c.native,count+' 课 · 零基础到大学',c.intro,c.tag])
];
const cards = links.map(([href,title,native,badge,desc,tag]) => `<li><a class="language-card" href="${esc(href)}"><span class="language-badge">${esc(badge)}</span><strong>${esc(title)} <span lang="${esc(tag)}">${esc(native)}</span></strong><span>${esc(desc)}</span><span class="language-enter">进入课程 →</span></a></li>`).join('\n');
const intro='从英语、日语、德语、俄语中选一门。日语、德语、俄语均可从零基础起步，按小学、初中、高中、大学依次学习。';
write('index',shell('语言学习：英语、日语、德语、俄语',intro,heading('MyLog / Language Learning','语言学习',intro)+`<section aria-labelledby="choose-language"><h2 id="choose-language">选一门开始</h2><ul class="language-grid">${cards}</ul></section><div class="course-callout"><p><strong>怎样学：</strong>先读例句，再盖住答案做题。零基础可先做准备课，已有基础可直接选年级或能力模块。</p><p>${esc(note)}</p></div>`));
for (const [code,c,map,count] of tracks) {
  const breadcrumb='<a href="index.html">语言学习</a>';
  const route = (key)=>code+'-'+key+'.html';
  const stageLinks = stages.map(([key,label,groups,desc])=>`<li><a class="language-card" href="${route(key)}"><strong>${label}</strong><span>${groups.length*2} 课 · ${desc}</span><span class="language-enter">查看目录 →</span></a></li>`).join('');
  const shortcuts=stages.map(([key,label,groups])=>`<section class="language-toc"><h3>${label}</h3><ul class="language-jumps">${groups.map(([id,group])=>`<li><a href="${route(key)}#${id}">${group}</a></li>`).join('')}</ul></section>`).join('');
  const further = `<section id="further" class="course-callout"><h2>继续自学</h2><p>本页文字讲解、例句和练习为本站编写。发音、听力和系统训练请用外部课程：</p><p><a href="${esc(c.source[1])}">${esc(c.source[0])}</a></p><p><a href="index.html">返回语言学习</a></p></section>`;
  const toc = c.lessons.map(([id,title])=>`<li><a href="#${esc(id)}">${esc(title)}</a></li>`).join('');
  write(code,shell(c.name+'学习：小学到大学',c.intro,heading(breadcrumb,c.name+'学习',c.intro)+`<p class="course-callout">共 ${count} 课，含 5 节零基础准备课。 ${esc(note)}</p><section id="stages"><h2>按学段学</h2><ul class="language-grid">${stageLinks}</ul></section><section id="grades"><h2>直接选年级或大学模块</h2>${shortcuts}</section><section id="lesson-list"><h2>零基础准备 · 5 课</h2><nav aria-label="准备课目录" class="language-toc"><ol>${toc}</ol></nav>${articles(c,c.lessons,'','#lesson-list','<a href="'+route('primary')+'">去小学课程 →</a>')}</section>`+further));
  for (const [stageIndex,[key,label,groups,desc]] of stages.entries()) {
    const upcoming=stages[stageIndex+1];
    const groupLinks=groups.map(([id,group])=>`<li><a href="#${id}">${group}</a></li>`).join('');
    const units=groups.map(([id,group],i)=>{
      const lessons=map[id], prefix='lesson-';
      const listing=lessons.map(([slug,title])=>`<li><a href="#${prefix+esc(slug)}">${esc(title)}</a></li>`).join('');
      const next=groups[i+1];
      const nextHref=next?'#'+next[0]:upcoming?route(upcoming[0])+'#'+upcoming[2][0][0]:code+'.html#stages';
      const nextLabel=next?'下一组：'+next[1]:upcoming?'下一学段：'+upcoming[1]:'返回全部学段';
      return `<section class="language-group" id="${id}" data-group="${id}"><h2>${group}</h2><ol class="language-jumps">${listing}</ol>${articles(c,lessons,prefix,'#'+id,'<a href="'+nextHref+'">'+nextLabel+' →</a>')}</section>`;
    }).join('\n');
    write(code+'-'+key,shell(c.name+'学习 · '+label,desc,heading(breadcrumb+' / <a href="'+code+'.html">'+c.name+'学习</a>',c.name+' · '+label,desc)+`<nav id="lesson-list" class="language-toc" aria-label="年级或模块目录"><h2>课程目录 · ${groups.length*2} 课</h2><ul class="language-jumps">${groupLinks}</ul></nav>${units}<p><a href="${code}.html#further">发音与进阶资料</a> · <a href="${code}.html#stages">返回全部学段</a></p>`));
  }
}
console.log('Built language hub, 3 course directories, 12 stage pages and '+tracks.reduce((n,t)=>n+t[3],0)+' original non-English lessons.');
