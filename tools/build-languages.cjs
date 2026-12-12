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
const englishCount = JSON.parse(fs.readFileSync(path.join(root, '../english/catalog.json'), 'utf8')).length;
const links = [
  ['../english/index.html','英语','English',englishCount + ' 课 · 小学到大学','按学段和能力模块学习词汇、语法、读写与翻译。','en'],
  ...Object.entries(courses).map(([code,c])=>[code+'.html',c.name,c.native,c.lessons.length+' 课 · 零基础入门',c.intro,c.tag])
];
const cards = links.map(([href,title,native,badge,desc,tag]) => `<li><a class="language-card" href="${esc(href)}"><span class="language-badge">${esc(badge)}</span><strong>${esc(title)} <span lang="${esc(tag)}">${esc(native)}</span></strong><span>${esc(desc)}</span><span class="language-enter">进入课程 →</span></a></li>`).join('\n');
const intro = '从英语、日语、德语、俄语中选一门。英语保留原有分阶段课程，另外三门从认读和常用表达开始。';
const hub = heading('MyLog / Language Learning','语言学习',intro) + `<section aria-labelledby="choose-language"><h2 id="choose-language">选一门开始</h2><ul class="language-grid">${cards}</ul></section><div class="course-callout"><p><strong>怎样学：</strong>先读例句，再盖住答案做题。日、德、俄三条路线是零基础起步课，不是完整考纲或听说训练；各课程底部有可继续练习的官方资料。</p></div>`;
fs.writeFileSync(path.join(root,'index.html'),shell('语言学习：英语、日语、德语、俄语',intro,hub));
for (const [code,c] of Object.entries(courses)) {
  const toc = c.lessons.map(([id,title])=>`<li><a href="#${esc(id)}">${esc(title)}</a></li>`).join('');
  const articles = c.lessons.map(([id,title,goal,notes,examples,exercises],index) => {
    const ex = examples.map(([phrase,meaning])=>`<li><strong lang="${esc(c.tag)}">${esc(phrase)}</strong><span>${esc(meaning)}</span></li>`).join('');
    const practice = exercises.map(([prompt,answer],i)=>`<li><p>${esc(prompt)}</p><details><summary>查看第 ${i+1} 题答案</summary><p>${esc(answer)}</p></details></li>`).join('');
    const next = c.lessons[index+1];
    return `<article class="course-article language-lesson" id="${esc(id)}"><p class="course-eyebrow">第 ${index+1} 课</p><h2>${esc(title)}</h2><p><strong>学完能做什么：</strong>${esc(goal)}</p><h3>讲解</h3>${notes.map(t=>`<p>${esc(t)}</p>`).join('')}<h3>例句与场景</h3><ul class="language-examples">${ex}</ul><h3>练习</h3><ol>${practice}</ol><nav class="language-lesson-nav" aria-label="第 ${index+1} 课导航"><a href="#lesson-list">回到课表</a>${next?`<a href="#${esc(next[0])}">下一课：${esc(next[1])} →</a>`:'<a href="#further">下一步：继续自学 →</a>'}</nav></article>`;
  }).join('\n');
  const lead = heading('<a href="index.html">语言学习</a> / 零基础入门',c.name+'入门',c.intro);
  const further = `<section id="further" class="course-callout"><h2>继续自学</h2><p>本页文字讲解、例句和练习为本站编写。发音、听力和系统训练请用外部课程：</p><p><a href="${esc(c.source[1])}">${esc(c.source[0])}</a></p><p><a href="index.html">返回语言学习</a></p></section>`;
  fs.writeFileSync(path.join(root,code+'.html'),shell(c.name+'入门',c.intro,lead+`<nav aria-label="课程目录" id="lesson-list" class="language-toc"><h2>课程目录 · ${c.lessons.length} 课</h2><ol>${toc}</ol></nav>`+articles+further));
}
console.log('Language hub and 15 starter lessons generated.');
