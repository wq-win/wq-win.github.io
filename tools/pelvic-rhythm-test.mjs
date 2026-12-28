import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const page=readFileSync('game/pelvic-rhythm.html','utf8');
const script=page.split('<script>')[1].split('</script>')[0];
const catalog=JSON.parse(script.match(/^const catalog=(.+);$/m)[1]);
assert.equal(catalog.length,159);
assert.equal(catalog.filter(t=>t.category==='classical').length,6);
assert.equal(catalog.filter(t=>t.vocal===true).length,124);
assert.equal(catalog.filter(t=>t.lyrics?.verified===true).length,59);
assert.equal(new Set(catalog.map(t=>t.recordingVersion)).size,159);
assert.equal(catalog.filter(t=>t.category==='pop').length,153);
const sha=b=>createHash('sha256').update(b).digest('hex');
for(const t of catalog){
 assert.equal(t.reviewed,false);
 assert.equal(t.src,'assets/pulse/'+t.id+'.mp3');
 assert.equal(sha(readFileSync('game/'+t.src)),t.recordingVersion);
 assert.equal(t.cueMapVersion,t.recordingVersion);
 assert.match(t.source,/^https:\/\/(commons.wikimedia.org|freemusicarchive.org)\//);
 assert.ok(t.cues.length>0);
 let end=-10;
 for(const c of t.cues){
  assert.ok(c.start>=0&&c.end<=t.duration&&c.end>c.start&&c.start-end>=1.998);
  assert.ok(['short','slow','hold'].includes(c.kind));end=c.end;
 }
}
assert.match(page,/connect-src 'none'/);
assert.match(page,/media-src 'self' blob:/);
assert.match(page,/form-action 'none'/);
assert.ok(!/\b(fetch|XMLHttpRequest|sendBeacon)\s*\(/.test(script));
assert.match(page,/id="localFile" type="file"/);
assert.match(page,/id="removeLocal"/);
const engine=script.slice(0,script.indexOf('// Local waveform analysis only.'));
const result=vm.runInNewContext(engine+`
const ids=catalog.map(t=>t.id);
const b=new TrackBag(ids,()=>0.5);
const seen=[];
for(let i=0;i<ids.length+1;i++){const t=b.random();seen.push(t.id);b.started(t)}
({valid:eligibleTracks(catalog).length, preview:previewTracks(catalog).length, seen})`);
assert.equal(result.valid,0);
assert.equal(result.preview,159);
assert.equal(new Set(result.seen.slice(0,catalog.length)).size,catalog.length);
assert.notEqual(result.seen[catalog.length-1],result.seen[catalog.length]);
console.log('Rhythm preview: 159 verified asset hashes, unreviewed maps, shuffle and local privacy boundaries passed.');

const doc=JSON.parse(readFileSync('game/assets/pulse/hot-songs.json','utf8'));
const refs=Array.isArray(doc)?doc:doc.tracks;
const embedded=JSON.parse(script.match(/^const hotSongs=(.+);$/m)[1]);
assert.deepEqual(embedded,refs);
assert.equal(refs.length,300);
for(let year=2021;year<=2026;year++)assert.equal(refs.filter(r=>Number(r.year)===year).length,50);
const distinct=new Set(refs.map(r=>[r.title,r.artist].join('::').normalize('NFKC').toLowerCase()));
assert.equal(distinct.size,300);
assert.equal(new Set(refs.map(r=>r.title.normalize('NFKC').toLowerCase().replace(/\s+/g,''))).size,300);
for(const t of refs){
 assert.ok(t.title&&t.artist&&t.source_name);
 assert.match(t.source_url,/^https:\/\//);
 for(const k of ['src','audio','audio_url','playbackUrl','previewUrl','lyrics','cues'])assert.ok(!(k in t));
 assert.ok(!catalog.some(c=>c.id===t.id));
}
assert.match(page,/id="hotSearch"/);assert.match(page,/id="hotYear"/);assert.match(page,/id="hotRows"/);
assert.match(page,/不内置音频/);
assert.match(script,/不上传、不保存/);
console.log('Dual library: 300 distinct metadata-only titles, 50 each year, source provenance and separation from shuffle passed.');

// Search the metadata-only catalog by combined title, artist and year, in either order.
const normalizer=script.match(/^const normHot = .+;$/m)[0];
const matcher=script.slice(script.indexOf('function hotMatches(){'),script.indexOf('function renderHot(){'));
const query=(q,y='')=>vm.runInNewContext(normalizer+'\n'+matcher+'\nhotMatches().map(t=>[t.title,t.artist,t.year])',{
  hotSongs:refs,hotYear:{value:y},hotSearch:{value:q}
});
for(const q of ['许嵩 素颜','素颜 许嵩','2025 素颜','许嵩　素颜']){
 const found=query(q);assert.equal(found.length,1,q);assert.match(found[0][0],/^素颜/);
}
for(const [q,title] of [['许嵩 多余的解释','多余的解释'],['周杰伦 稻香','稻香'],['孙燕姿 遇见','遇见']]){
 const found=query(q);assert.equal(found.length,1,q);assert.equal(found[0][0],title);
}
assert.equal(query('许嵩').length,3);
assert.equal(query('素颜').length,1);
assert.equal(query('Taylor Swift').length,7);
assert.equal(query('不存在的测试查询').length,0);
assert.equal(query('许嵩 素颜','2026').length,0);
assert.equal(query('许嵩 素颜','2025').length,1);
assert.equal(query('','2023').length,50);
assert.equal(query('').length,300);
console.log('Combined catalog search: title/artist order, year, whitespace, single-term and year filter passed.');

// New recordings are real built-in media, never metadata-only entries.
const sources=JSON.parse(readFileSync('game/assets/pulse/sources.json','utf8'));
const modern=sources.filter(s=>s.id?.startsWith('fma-'));
assert.equal(modern.length,141);
for(const s of modern){
 const song=catalog.find(t=>t.id===s.id);assert.ok(song, s.id);
 assert.equal(song.recordingVersion,s.render_sha256);
 assert.equal(song.vocal,s.vocal);
 assert.equal(s.license_url,'https://creativecommons.org/publicdomain/zero/1.0/');
 assert.equal(song.lyrics?.verified===true,s.lyrics_published);
 if(song.lyrics){assert.equal(sha(Buffer.from(song.lyrics.lines.join('\n'))),s.lyrics_sha256);assert.equal(song.lyrics.source,s.lyrics_source);
   if(song.lyrics.timedLines){
     assert.equal(song.lyrics.timedVersion,s.render_sha256);
     assert.equal(s.lyric_timing.recording_sha256,s.render_sha256);
     assert.equal(s.lyric_timing.reviewed,false);
     assert.match(s.lyric_timing.asr_sha256,/^[a-f0-9]{64}$/);
     assert.equal(s.lyric_timing.intervals,song.lyrics.timedLines.length);
   }else assert.ok(!s.lyric_timing);
 }
}
assert.ok(page.includes('id="trackSearch"'));
console.log('Expansion: 141 exact CC0 source rows, 124 vocal recordings, 59 original lyric texts, verified playback media.');
