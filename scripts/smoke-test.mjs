// Only run against a disposable test database. Exercises then restores sample records.
import assert from 'node:assert/strict'
const origin=process.env.VAULT_ORIGIN||'http://localhost:3000'
const email=process.env.VAULT_OWNER_EMAIL,password=process.env.VAULT_OWNER_PASSWORD
if(!email||!password)throw Error('Test owner credentials required')
const request=(path,options={})=>fetch(origin+path,{...options,headers:{origin,...options.headers}})
assert.equal((await request('/api/vault')).status,401)
assert.equal((await request('/api/users/first-register',{method:'POST'})).status,404)
const login=await request('/api/users/login',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({email,password})})
assert.equal(login.status,200,await login.clone().text())
const cookie=login.headers.getSetCookie().map(c=>c.split(';')[0]).join('; ')
assert.match(login.headers.get('set-cookie')||'',/httponly/i)
const get=async()=>{const r=await request('/api/vault',{headers:{cookie}});assert.equal(r.status,200,await r.clone().text());return r.json()}
const put=(state,revision)=>request('/api/vault',{method:'PUT',headers:{cookie,'content-type':'application/json'},body:JSON.stringify({revision,state})})
const old=await get()
assert.equal(old.state.records.length,43)
const edited=structuredClone(old.state)
edited.records[0].active=false;edited.records[1].active=false
edited.records[2].title='Smoke test record'
edited.records.splice(3,1)
edited.categories.push({id:'test-cat',name:'Test category',desc:'',icon:'▣'})
edited.types.push({id:'test-type',cat:'test-cat',name:'Test type',version:1,fields:[{key:'Field',label:'Field',kind:'text'}]})
edited.records.push({id:'test-record',type:'test-type',title:'Test extensibility',values:{Field:'sample'},notes:'',docs:[],executor:false,active:true,sensitivity:'Private',created:'2026-12-19',updated:'2026-12-19',version:1})
// A minimal marker-bearing image exercises API transport and persistence.
const testImage='data:image/jpeg;base64,'+Buffer.from([255,216,255,217]).toString('base64')
edited.records[0].identityImages={front:testImage,back:testImage}
const save=await put(edited,old.revision);assert.equal(save.status,200,await save.clone().text())
const persisted=await get()
assert.equal(persisted.revision,old.revision+1)
assert.deepEqual(persisted.state.records[0].identityImages,{front:testImage,back:testImage})
assert.equal(persisted.state.records[0].active,false)
assert.equal(persisted.state.records[1].active,false)
assert.equal(persisted.state.records[2].title,'Smoke test record')
assert.ok(persisted.state.records.some(r=>r.id==='test-record'))
assert.ok(!persisted.state.records.some(r=>r.id===old.state.records[3].id))
assert.equal((await put(old.state,old.revision)).status,409)
assert.equal((await request('/api/vault',{method:'PUT',headers:{origin:'https://invalid.example',cookie,'content-type':'application/json'},body:JSON.stringify({revision:persisted.revision,state:old.state})})).status,403)
assert.equal((await put(old.state,persisted.revision)).status,200)
assert.equal((await get()).state.records[0].active,old.state.records[0].active)
const logout=await request('/api/users/logout',{method:'POST',headers:{cookie}});assert.equal(logout.status,200,await logout.clone().text())
assert.equal((await request('/api/vault',{headers:{cookie}})).status,401)
console.log('PASS: auth, private records, persistence, bulk updates, deletion, type creation, optimistic revision, origin protection, restoration and logout.')
