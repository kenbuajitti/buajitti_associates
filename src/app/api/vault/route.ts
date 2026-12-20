import config from '@payload-config'
import {getPayload} from 'payload'
import {readVault,writeVault,ConflictError} from '@/lib/service'
import {updateSchema} from '@/lib/schema'
import {json,sameOrigin} from '@/lib/http'

export const dynamic='force-dynamic'
export const runtime='nodejs'

async function authenticated(request:Request){
  const payload=await getPayload({config})
  const {user}=await payload.auth({headers:request.headers,canSetHeaders:false})
  if(!user||user.collection!=='users')return null
  return {payload,owner:user}
}
export async function GET(request:Request){
  try{
    const auth=await authenticated(request)
    if(!auth)return json({error:'Sign in required'},401)
    return json(await readVault(auth.payload,auth.owner))
  }catch{return json({error:'Vault unavailable. Check database and owner setup.'},503)}
}
export async function PUT(request:Request){
  if(!sameOrigin(request))return json({error:'Invalid origin'},403)
  try{
    const auth=await authenticated(request)
    if(!auth)return json({error:'Sign in required'},401)
    if(!request.headers.get('content-type')?.startsWith('application/json'))return json({error:'Expected JSON'},415)
    const body=await request.text()
    if(Buffer.byteLength(body)>2_000_000)return json({error:'Vault exceeds prototype size limit'},413)
    let input:unknown
    try{input=JSON.parse(body)}catch{return json({error:'Invalid JSON'},400)}
    const parsed=updateSchema.safeParse(input)
    if(!parsed.success)return json({error:'Invalid vault: '+parsed.error.issues[0]?.message},400)
    return json(await writeVault(auth.payload,auth.owner,parsed.data.revision,parsed.data.state))
  }catch(e){
    if(e instanceof ConflictError||(typeof e==='object'&&e!==null&&'code' in e&&e.code==='40001'))return json({error:'Another session changed the vault. Reload and retry.'},409)
    return json({error:'Save failed. Please reload and retry.'},503)
  }
}
