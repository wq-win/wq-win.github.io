'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname,'..');
const read = name => fs.readFileSync(path.join(root,name),'utf8');
(async()=>{
  const { Window } = await import('happy-dom');
  const w = new Window({settings:{disableJavaScriptFileLoading:true,disableJavaScriptEvaluation:true}});
  try {
    const make = file => new w.DOMParser().parseFromString(read(file),'text/html');
    const hub = make('languages/index.html');
    const cards = [...hub.querySelectorAll('a.language-card')];
    assert.deepEqual(cards.map(a=>a.getAttribute('href')), ['../english/index.html','ja.html','de.html','ru.html']);
    const english = make('english/index.html');
    assert.equal(english.querySelectorAll('[data-course-lesson]').length,171);
    assert.equal(english.querySelector('.course-eyebrow a').getAttribute('href'),'../languages/index.html');
    const index = JSON.parse(read('data/search-index.json'));
    const sitemap = read('sitemap.xml');
    for(const slug of ['index','ja','de','ru']) {
      const url = 'languages/'+slug+'.html';
      assert.equal(index.filter(x=>x.url===url&&x.kind==='course').length,1,url);
      assert(sitemap.includes('/'+url+'</loc>'),url);
    }
    const data = JSON.parse(read('languages/lessons.json'));
    for(const [slug,c] of Object.entries(data)) {
      const course = make('languages/'+slug+'.html');
      const lessons = [...course.querySelectorAll('article.language-lesson')];
      const toc = [...course.querySelectorAll('#lesson-list a')].map(a=>a.getAttribute('href'));
      assert.equal(lessons.length,5);
      assert.deepEqual(toc,lessons.map(el=>'#'+el.id));
      assert.equal(new Set(toc).size,5);
      assert.equal(course.querySelector('a[href="index.html"]').textContent,'语言学习');
      lessons.forEach((el,i)=>{
        const [id,title,goal,notes,examples,exercises] = c.lessons[i];
        assert.equal(el.id,id);
        assert.equal(el.querySelector('h2').textContent,title);
        assert(goal.length>8 && notes.length>=2);
        assert.equal(el.querySelectorAll('[lang="'+c.tag+'"]').length,examples.length);
        assert.equal(el.querySelectorAll('details').length,exercises.length);
        assert([...el.querySelectorAll('details')].every(d=>!d.open && d.querySelector('summary') && d.querySelector('p').textContent.trim().length>0));
        const next = el.querySelector('.language-lesson-nav a:last-child').getAttribute('href');
        assert.equal(next,i===4?'#further':toc[i+1]);
      });
      assert(course.querySelector('#further a[href^="https://"]'));
    }
    console.log('Language learning: four routes, 15 lessons, 30 answer disclosures, stable anchors, English back link, search and sitemap verified.');
  } finally { await w.happyDOM.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
