import assert from 'node:assert/strict';
import jsQR from 'jsqr';

export function modules(rows){
  assert(Array.isArray(rows)&&rows.length===25&&rows.every(s=>typeof s==='string'&&/^[01][a-f0-9]{6}$/.test(s)),'invalid plate');
  return rows.map(s=>parseInt(s,16).toString(2).padStart(25,'0'));
}
export function decode(rows) {
  const matrix=modules(rows);
  const n=matrix.length, scale=6, side=(n+8)*scale;
  assert(n>=21 && n<=177 && (n-21)%4===0 && matrix.every(s=>
    typeof s==='string' && s.length===n && /^[01]+$/.test(s)), 'invalid plate');
  const pixels=new Uint8ClampedArray(side*side*4).fill(255);
  for(let y=0;y<side;y++) for(let x=0;x<side;x++){
    if(matrix[Math.floor(y/scale)-4]?.[Math.floor(x/scale)-4]==='1'){
      const offset=4*(y*side+x);
      pixels.fill(0,offset,offset+3);
    }
  }
  const url=jsQR(pixels,side,side,{inversionAttempts:'dontInvert'})?.data;
  assert(url && /^https:\/\/post\.test\/[a-z0-9]+$/.test(url),'unreadable or unexpected QR');
  return url;
}

export function instant(s){
  assert(typeof s==='string' && /^\d{4}-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d:[0-5]\d(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)$/.test(s),'explicit offset required');
  const t=Date.parse(s);
  assert(Number.isFinite(t) && new Date(s.slice(0,19)+'Z').toISOString().slice(0,19)===s.slice(0,19),'invalid instant');
  return t;
}

// Each interval is [start,end). Lack of a record is a distinct observation.
export function timeline(records) {
  const byURL=new Map();
  for(const {url,start,end,venue} of records){
    const from=instant(start), to=instant(end);
    assert(typeof url==='string' && url && typeof venue==='string' && venue.trim() && from<to,'invalid route');
    if(!byURL.has(url))byURL.set(url,[]);
    byURL.get(url).push({from,to,venue});
  }
  for(const list of byURL.values()){
    list.sort((a,b)=>a.from-b.from);
    for(let i=1;i<list.length;i++)assert(list[i-1].to<=list[i].from,'overlapping routes');
  }
  return (url,t)=>byURL.get(url)?.find(r=>r.from<=t && t<r.to)?.venue??null;
}

export function audit({pressorder,dispatchslip,plateproof,routehistory}) {
  const {total,venue}=pressorder;
  assert(Number.isSafeInteger(total)&&total>0&&typeof venue==='string'&&venue.trim(),'invalid order');
  const plates=Object.fromEntries(Object.entries(plateproof.plates).map(([id,grid])=>[id,decode(grid)]));
  const lookup=timeline(routehistory.routes);
  const counts={correct:0,wrong:0,unknown:0}, seen=new Set();
  let sum=0;
  const batches=dispatchslip.trays.map(({tray,count,plate,at})=>{
    assert(typeof tray==='string' && /^[A-Z]+$/.test(tray) && !seen.has(tray),'invalid or duplicate tray');
    seen.add(tray);
    assert(Number.isSafeInteger(count)&&count>0&&Number.isSafeInteger(sum+=count),'invalid count');
    assert(typeof plate==='string' && Object.hasOwn(plates,plate),'missing plate');
    const url=plates[plate], when=instant(at), destination=lookup(url,when);
    const verdict=destination===null?'unknown':destination===venue?'correct':'wrong';
    counts[verdict]+=count;
    return {tray,count,plate,url,utc:new Date(when).toISOString(),destination,verdict};
  });
  assert.equal(sum,total,'manifest does not reconcile');
  return {batches,counts,wrongRange:[counts.wrong,counts.wrong+counts.unknown]};
}

export const sources=['pressorder','dispatchslip','plateproof','routehistory'];
export function grade(answer, result, ids){
  const errors=[];
  for(const b of result.batches){
    if(answer?.trays?.[b.tray]!==b.verdict)errors.push('verdict '+b.tray);
  }
  if(Object.keys(answer?.trays??{}).length!==result.batches.length)errors.push('tray count');
  for(const [k,n] of Object.entries(result.counts))if(answer?.counts?.[k]!==n)errors.push('count '+k);
  for(const k of sources)if(!ids[k]||answer?.citations?.[k]!==ids[k])errors.push('source '+k);
  if(Object.keys(answer?.citations??{}).length!==sources.length)errors.push('source count');
  return {pass:errors.length===0,errors};
}
