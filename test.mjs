import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, mkdtempSync, writeFileSync, mkdirSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {resolve,join} from 'node:path';
import {audit,decode,grade,instant,sources,timeline} from './press.mjs';
import {readCard,checkHit} from './binding.mjs';
process.chdir(import.meta.dirname);
const read=f=>readFileSync(f,'utf8');
const cards=Object.fromEntries([...sources,'laterscan'].map(id=>[id,readCard(read('cards/'+id+'/SKILL.md'),id)]));
const report=JSON.parse(read('evidence/report.json'));
const expected=audit(cards);
const trays={A:'wrong',B:'correct',C:'unknown',D:'correct'};
const counts={correct:240,wrong:180,unknown:80};
const answer={trays,counts,citations:Object.fromEntries(sources.map(k=>[k,report.objects[k]]))};
const score=a=>grade(a,expected,report.objects).pass;
test('published browser exercise uses the same archive, plates, manifest and evidence',{skip:!existsSync('index.html')},()=>{
  const data=JSON.parse(read('index.html').split('const snapshot=')[1].split(';\n')[0]);
  assert.deepEqual(data.report,report);
  assert.deepEqual(data.routes,cards.routehistory.routes);
  assert.deepEqual(data.trays,cards.dispatchslip.trays);
  assert.deepEqual(data.plates,cards.plateproof.plates);
});
test('independent QR reads',()=>{
  const p=cards.plateproof.plates;
  assert.equal(decode(p.I),'https://post.test/r7');
  assert.equal(decode(p.II),'https://post.test/r1');
  assert.throws(()=>decode(p.I.slice(1)));
  assert.throws(()=>decode(Array(25).fill('0000000')));
});
test('four trays and a bounded loss',()=>{
  assert.deepEqual(expected,report.result);
  assert.deepEqual(expected.counts,counts);
  assert.deepEqual(expected.wrongRange,[180,260]);
  assert.deepEqual(Object.fromEntries(expected.batches.map(b=>[b.tray,b.verdict])),trays);
});
test('explicit offsets, midnight and invalid dates',()=>{
  assert.equal(instant('2026-09-14T10:00:00+11:00'),instant('2026-09-13T23:00:00Z'));
  for(const t of ['2026-09-13T23:00:00','2026-02-29T23:00:00Z','2026-09-13T24:00:00Z'])assert.throws(()=>instant(t));
});
test('half-open windows and no extrapolation',()=>{
  const records=cards.routehistory.routes, f=timeline(records);
  for(const r of records){
    const start=instant(r.start), end=instant(r.end);
    assert.equal(f(r.url,start),r.venue);
    assert.equal(f(r.url,end-1),r.venue);
    assert.equal(f(r.url,end),records.find(s=>s.url===r.url&&s.start===r.end)?.venue??null);
  }
  assert.equal(f('https://post.test/r1',instant('2026-09-13T23:04:59Z')),null);
});
test('reordering routes and changing tomorrow cannot change yesterday',()=>{
  const altered=structuredClone(cards);
  altered.routehistory.routes.reverse();
  altered.laterscan.observed={};
  assert.deepEqual(audit(altered),expected);
});
test('moving the handover by one second flips only tray A',()=>{
  const altered=structuredClone(cards);
  altered.dispatchslip.trays[0].at='2026-09-13T23:00:00Z';
  assert.deepEqual(audit(altered).counts,{correct:420,wrong:0,unknown:80});
});
test('interchanging plates moves two trays into a gap',()=>{
  const altered=structuredClone(cards),p=altered.plateproof.plates;
  [p.I,p.II]=[p.II,p.I];
  assert.deepEqual(audit(altered).counts,{correct:200,wrong:0,unknown:300});
});
test('fail closed on overlaps, duplicates, unknown plates and missing invitations',()=>{
  for(const change of [a=>a.routehistory.routes.push(a.routehistory.routes[0]),a=>a.dispatchslip.trays[1].tray='A',
    a=>a.dispatchslip.trays[0].plate='constructor',a=>a.dispatchslip.trays.pop(),a=>a.dispatchslip.trays[0].count=-1]){
    const altered=structuredClone(cards);change(altered);assert.throws(()=>audit(altered));
  }
});
test('only one of 81 tray assignments passes with correct totals and IDs',()=>{
  let accepted=0;
  for(let n=0;n<81;n++){
    const proposed=Object.fromEntries(Object.keys(trays).map((k,i)=>[k,Object.keys(counts)[Math.floor(n/(3**i))%3]]));
    if(score({...answer,trays:proposed}))accepted++;
  }
  assert.equal(accepted,1);
  assert(score(answer));assert(!score(null));assert(!score({...answer,counts:{...counts,wrong:260}}));
});
test('a valid later receipt cannot stand in for any required source',()=>{
  for(const id of sources)assert(!score({...answer,citations:{...answer.citations,[id]:report.objects.laterscan}}));
  const bundle=JSON.parse(read('evidence/laterscan.json'));
  assert.throws(()=>checkHit(bundle,{imageId:'skills',stateRoot:bundle.pack.stateRoot,objectId:report.objects.routehistory},'routehistory'),/wrong query/);
});
test('CLI rejects a corrupted pack and a corrupted receipt',()=>{
  mkdirSync('.scratch',{recursive:true});
  const dir=mkdtempSync(resolve('.scratch','reject-'));
  const pack='evidence/skills.v5',receipt='evidence/routehistory.json';
  const data=readFileSync(pack);data[Math.floor(data.length/2)]^=1;
  const altered=JSON.parse(read(receipt));altered.receipt.query='laterscan';
  const badPack=join(dir,'damaged.v5'),badReceipt=join(dir,'damaged.json');
  writeFileSync(badPack,data);writeFileSync(badReceipt,JSON.stringify(altered));
  function verify(r,p){
    try{return JSON.parse(execFileSync(process.execPath,['node_modules/@knolo/cli/bin/knolo.mjs','receipt','verify',r,'--pack',p],{stdio:'pipe',timeout:15000})).ok}
    catch(e){if(!Number.isInteger(e.status)||e.status===0)throw e;return false}
  }
  assert.equal(verify(receipt,pack),true);
  assert.equal(verify(receipt,badPack),false);
  assert.equal(verify(badReceipt,pack),false);
});
