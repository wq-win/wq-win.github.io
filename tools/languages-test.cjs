'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname,'..');
const read = name => fs.readFileSync(path.join(root,name),'utf8');
const byStage = {
  primary: ['g3a','g3b','g4a','g4b','g5a','g5b','g6a','g6b'],
  junior: ['g7a','g7b','g8a','g8b','g9a','g9b'],
  senior: ['g10a','g10b','g11a','g11b','g12a','g12b'],
  college: ['college-bridge','college-reading','college-writing','college-project'],
};
(async()=>{
  const { Window } = await import('happy-dom');
  const w = new Window({settings:{disableJavaScriptFileLoading:true,disableJavaScriptEvaluation:true}});
  try {
    const make = file => new w.DOMParser().parseFromString(read(file),'text/html');
    const hub = make('languages/index.html'), english = make('english/index.html');
    assert.deepEqual([...hub.querySelectorAll('a.language-card')].map(a=>a.getAttribute('href')), ['../english/index.html','ja.html','de.html','ru.html']);
    assert.equal(english.querySelectorAll('[data-course-lesson]').length,171);
    assert.equal(english.querySelector('.course-eyebrow a').getAttribute('href'),'../languages/index.html');
    const index = JSON.parse(read('data/search-index.json')), sitemap=read('sitemap.xml');
    const seen = new Set();
    function checkPage(file){
      const key='languages/'+file;
      assert.equal(index.filter(x=>x.url===key&&x.kind==='course').length,1,key);
      assert(sitemap.includes('/'+key+'</loc>'),key);
      seen.add(key);
      const doc=make(key), ids=[...doc.querySelectorAll('[id]')].map(e=>e.id);
      assert.equal(new Set(ids).size,ids.length,key);
      for(const a of doc.querySelectorAll('a[href^="#"]')) assert(doc.getElementById(a.getAttribute('href').slice(1)),key+': '+a.getAttribute('href'));
      return doc;
    }
    checkPage('index.html');
    const data = JSON.parse(read('languages/lessons.json'));
    let count = 0;
    for(const [slug,c] of Object.entries(data)) {
      const course=checkPage(slug+'.html'), map=JSON.parse(read('languages/content/'+slug+'.json'));
      assert.equal(course.querySelectorAll('article.language-lesson').length,5);
      assert(course.querySelector('#further a[href^="https://"]'));
      let track=5;
      const nativeExamples=new Set();
      const stages = Object.entries(byStage);
      for(const [stageIndex,[stage,groups]] of stages.entries()){
        const upcoming=stages[stageIndex+1];
        const file=slug+'-'+stage+'.html', stageDoc=checkPage(file);
        assert(course.querySelector('#stages a[href="'+file+'"]'));
        assert(stageDoc.querySelector('main > p a[href="'+slug+'.html#stages"]'),file+' separate picker link');
        assert.deepEqual([...stageDoc.querySelectorAll('[data-group]')].map(el=>el.id),groups);
        for(const id of groups) {
          assert(course.querySelector('#grades a[href="'+file+'#'+id+'"]'));
          const section=stageDoc.getElementById(id);
          const lessons=[...section.querySelectorAll('article.language-lesson')];
          assert.equal(lessons.length,2,id);
          assert.equal(map[id].length,2,id);
          const nextGroup=groups[groups.indexOf(id)+1];
          const nav = lesson => lesson.querySelector('.language-lesson-nav a:nth-child(2)');
          assert.equal(nav(lessons[0]).getAttribute('href'),'#'+lessons[1].id, file+' '+id+' next lesson');
          const lastHref=nextGroup?'#'+nextGroup:upcoming?slug+'-'+upcoming[0]+'.html#'+upcoming[1][0]:slug+'.html#stages';
          assert.equal(nav(lessons[1]).getAttribute('href'),lastHref,file+' '+id+' next group or stage');
          if(!nextGroup && upcoming){
            const landing=make('languages/'+lastHref.split('#')[0]).getElementById(upcoming[1][0]);
            assert(landing?.querySelector('article.language-lesson'),lastHref);
            assert.match(nav(lessons[1]).textContent,/^下一学段：/);
          }
          for(const [n,lesson] of lessons.entries()){
            const [slug,title,goal,notes,examples,exercises]=map[id][n];
            assert.equal(lesson.id,'lesson-'+slug);
            assert.equal(lesson.querySelector('h3').textContent,title);
            assert(goal.length>=5 && notes.join('').length>=25);
            assert(examples.length>=2 && exercises.length>=1);
            assert.deepEqual([...lesson.querySelectorAll('[lang="'+c.tag+'"]')].map(x=>x.textContent),examples.map(x=>x[0]));
            for(const [line] of examples) nativeExamples.add(line);
            assert.equal(lesson.querySelectorAll('details').length,exercises.length);
            assert([...lesson.querySelectorAll('details')].every(d=>!d.open && d.querySelector('summary') && d.querySelector('p').textContent.trim().length>0));
            track++;
          }
        }
      }
      assert.equal(track,53);assert(nativeExamples.size>=75,slug);
      count+=track;
    }
    assert.equal(count,159);
    assert.equal(seen.size,16);
    console.log('Language learning: 3 × 53 original lessons, 20 school terms and 4 college modules per track, all links, answer controls, English retention, search and sitemap verified.');
  } finally { await w.happyDOM.close(); }
})().catch(e=>{console.error(e);process.exitCode=1});
