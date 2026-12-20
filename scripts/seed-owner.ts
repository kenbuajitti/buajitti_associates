import nextEnv from '@next/env'
nextEnv.loadEnvConfig(process.cwd())
const {getPayload}=await import('payload')
const {default:config}=await import('../src/payload.config')
const {initializeVault}=await import('../src/lib/service')
const email=process.env.VAULT_OWNER_EMAIL?.trim().toLowerCase()
const password=process.env.VAULT_OWNER_PASSWORD
if(!email||!password||password.length<16)throw new Error('Set VAULT_OWNER_EMAIL and a unique 16+ character VAULT_OWNER_PASSWORD locally')
const payload=await getPayload({config})
try{
  const users=await payload.find({collection:'users',limit:2,overrideAccess:true})
  let user=users.docs.find(u=>u.email===email)
  if(!user){
    if(users.totalDocs)throw new Error('A different owner already exists. No account created.')
    user=await payload.create({collection:'users',data:{email,password},overrideAccess:true})
  }
  await initializeVault(payload,{...user,collection:'users'})
  console.log('Owner workspace is initialized. Existing records, if any, were preserved.')
}finally{await payload.destroy()}
