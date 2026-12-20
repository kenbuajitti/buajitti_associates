import {test} from 'node:test'
import assert from 'node:assert/strict'
import {vaultSchema,updateSchema} from '../src/lib/schema'
import demo from '../fixtures/demo.json'
const copy=()=>vaultSchema.parse(structuredClone(demo))
test('43 fictional records and 27 extensible types validate',()=>{
 const state=vaultSchema.parse(demo);assert.equal(state.records.length,43);assert.equal(state.types.length,27)
})
test('new category, new type and inactive record validate',()=>{
 const s=copy();s.categories.push({id:'custom',name:'Custom',icon:'▣',desc:''})
 s.types.push({id:'custom-type',cat:'custom',name:'Professional license',version:1,fields:[{key:'License',label:'License',kind:'text'}]})
 s.records.push({...s.records[0],id:'custom-record',type:'custom-type',title:'Test license',values:{License:'Example'},active:false})
 assert.ok(updateSchema.safeParse({revision:0,state:s}).success)
})
test('rejects duplicate IDs, unknown categories/types and malformed dates',()=>{
 for(const edit of [
  (s:ReturnType<typeof copy>)=>s.records.push(s.records[0]),
  (s:ReturnType<typeof copy>)=>s.types[0].cat='missing',
  (s:ReturnType<typeof copy>)=>s.records[0].type='missing',
  (s:ReturnType<typeof copy>)=>s.records[0].created='2026-02-30',
  (s:ReturnType<typeof copy>)=>s.categories[0].icon='<img>',
 ]){const s=copy();edit(s);assert.equal(vaultSchema.safeParse(s).success,false)}
})
test('rejects unrecognized values and invalid revisions',()=>{
 const s=copy();(s.records[0].values as Record<string,unknown>).unknown='x'
 assert.equal(vaultSchema.safeParse(s).success,false)
 assert.equal(updateSchema.safeParse({revision:-1,state:demo}).success,false)
})
test('prototype bulk edits and deletions keep a valid state',()=>{
 const s=copy();s.records[0].active=false;s.records[1].active=false;s.records.splice(2,2)
 assert.ok(vaultSchema.safeParse(s).success)
})

// Small marker-bearing test payloads exercise the transport validation;
// the browser re-encodes actual image files into raster JPEGs.
const testSample='data:image/jpeg;base64,'+Buffer.from([255,216,255,217]).toString('base64')
test('identity document supports independently optional front and back image samples',()=>{
 const s=copy(),r=s.records.find(r=>r.type==='identity-doc')!
 assert.equal(vaultSchema.safeParse(s).success,true)
 r.identityImages={front:testSample}
 assert.deepEqual(vaultSchema.parse(s).records.find(x=>x.id===r.id)?.identityImages,{front:testSample})
 r.identityImages={front:testSample,back:testSample}
 assert.deepEqual(vaultSchema.parse(s).records.find(x=>x.id===r.id)?.identityImages,r.identityImages)
 delete r.identityImages.front
 assert.deepEqual(vaultSchema.parse(s).records.find(x=>x.id===r.id)?.identityImages,{back:testSample})
})
test('identity image schema rejects URLs, SVG, malformed and oversized data, and non-identity records',()=>{
 const s=copy(),r=s.records.find(r=>r.type==='identity-doc')!
 for(const front of ['https://example.test/x.jpg','data:image/svg+xml;base64,PHN2Zz4=','data:image/jpeg;base64,not-jpeg','data:image/jpeg;base64,AAAA','data:image/jpeg;base64,'+'A'.repeat(240004)]){
   r.identityImages={front}
   assert.equal(vaultSchema.safeParse(s).success,false)
 }
 delete r.identityImages
 s.records.find(r=>r.type!=='identity-doc')!.identityImages={back:testSample}
 assert.equal(vaultSchema.safeParse(s).success,false)
})
