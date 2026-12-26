import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const page=readFileSync(process.argv[2]||'game/pelvic-rhythm.html','utf8');
const script=page.split('<script>')[1].split('</script>')[0];
const catalog=JSON.parse(script.match(/^const catalog=(.+);$/m)[1]);
const engine=script.slice(0,script.indexOf('// Local waveform analysis only.'));
const context=vm.createContext({});
vm.runInContext(engine,context);
const inspect=(code)=>vm.runInContext(code,context);
assert.ok(catalog.length>=18);
const count=inspect('catalog.reduce((sum,t)=>sum+previewBeats(t).length,0)');
assert.ok(count>catalog.reduce((sum,t)=>sum+t.cues.length,0),'denser musical marks separate from central cues');
for(const t of catalog){
 assert.equal(t.reviewed,false);
 assert.equal(t.beatsVersion,t.recordingVersion);
 assert.ok(Array.isArray(t.beats)&&t.beats.length);
 assert.ok(t.beats.every((b,i)=>b>=0&&b<t.duration&&(!i||b-t.beats[i-1]>=.19)));
 for(let i=1;i<t.cues.length;i++)assert.ok(t.cues[i].start-t.cues[i-1].end>=1.998);
 if(t.lyrics){
   context.trackFixture=t;
   const lyrics=inspect('lyricsFor(trackFixture)');
   assert.ok(lyrics,'all embedded lyrics have verified license/version and valid lines: '+t.id);
 }
}
assert.equal(inspect('previewBeats({...catalog[0],beatsVersion:"wrong"}).length'),0);
assert.equal(inspect('previewBeats({...catalog[0],beats:[2,1]}).length'),0);
assert.equal(inspect('previewBeats({local:true,duration:8,beats:[1,2]}).length'),2);
const testLyrics = {
 license:'Original',source:'https://example.test/source',verified:true,
 recordingVersion:catalog[0].recordingVersion,lines:['fixture A','fixture B']
};
const fixture={...catalog[0],lyrics:testLyrics};
context.trackFixture=fixture;
assert.equal(inspect('lyricsFor(trackFixture).timed'),false);
assert.equal(inspect('lyricsFor(trackFixture).lines.join(" ")'),'fixture A fixture B');
assert.equal(inspect('lyricsFor({...trackFixture,lyrics:{...trackFixture.lyrics,verified:false}})'),null);
assert.equal(inspect('lyricsFor({...trackFixture,lyrics:{...trackFixture.lyrics,license:"Free listening"}})'),null);
assert.equal(inspect('lyricsFor({...trackFixture,lyrics:{...trackFixture.lyrics,recordingVersion:"wrong"}})'),null);
assert.equal(inspect('lyricsFor({...trackFixture,lyrics:{...trackFixture.lyrics,source:"javascript:alert(1)"}})'),null);
assert.equal(inspect('lyricsFor({...trackFixture,local:true})'),null);
context.trackFixture={...fixture,lyrics:{...testLyrics,lines:[{start:1,end:2,text:"one"},{start:3,end:4,text:"two"}]}};
assert.equal(inspect('lyricsFor(trackFixture).timed'),true);
assert.equal(inspect('lyricLineAt(lyricsFor(trackFixture),1.5)'),'one');
assert.equal(inspect('lyricLineAt(lyricsFor(trackFixture),2.5)'),'');
assert.equal(inspect('lyricLineAt(lyricsFor(trackFixture),3.9)'),'two');
assert.equal(inspect('lyricLineAt(lyricsFor(trackFixture),4)'),'');
assert.equal(inspect('lyricsFor({...trackFixture,lyrics:{...trackFixture.lyrics,lines:[{start:1,end:4,text:"one"},{start:3,end:5,text:"two"}]}})'),null);
assert.match(page,/音乐拍点不是动作指令/);
assert.match(page,/id="beats" aria-hidden="true"/);
assert.match(page,/id="lyricsPanel"/);
assert.match(page,/未校对逐句时间/);
console.log(`Music-only marks ${count}, ${catalog.length} catalog tracks, rest boundaries, authorized lyric source/version, safe static and timed lyrics passed.`);
