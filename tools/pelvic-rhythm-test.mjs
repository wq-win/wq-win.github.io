import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import vm from 'node:vm';
const page=readFileSync('game/pelvic-rhythm.html','utf8');
const script=page.split('<script>')[1].split('</script>')[0];
const catalog=JSON.parse(script.match(/^const catalog=(.+);$/m)[1]);
assert.equal(catalog.length,9);
assert.equal(catalog.filter(t=>t.category==='classical').length,6);
assert.equal(catalog.filter(t=>t.category==='pop').length,3);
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
assert.equal(result.preview,9);
assert.equal(new Set(result.seen.slice(0,9)).size,9);
assert.notEqual(result.seen[8],result.seen[9]);
console.log('Rhythm preview: nine verified asset hashes, unreviewed maps, shuffle and local privacy boundaries passed.');
