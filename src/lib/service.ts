import {isDeepStrictEqual} from 'node:util'
import {createLocalReq,type Payload,type PayloadRequest} from 'payload'
import {vaultSchema,type VaultState} from './schema'
import demo from '../../fixtures/demo.json'

type Kind='vault-categories'|'vault-types'|'vault-records'
type Item=VaultState['categories'][number]|VaultState['types'][number]|VaultState['records'][number]
type Owner=import('../payload-types').User & {collection:'users'}
export class ConflictError extends Error {}
async function transaction<T>(payload:Payload,owner:Owner,fn:(req:PayloadRequest)=>Promise<T>):Promise<T>{
  const req=await createLocalReq({user:owner},payload)
  const tx=await payload.db.beginTransaction()
  if(tx==null)throw new Error('Database transaction unavailable')
  req.transactionID=tx
  try{const result=await fn(req);await payload.db.commitTransaction(tx);return result}
  catch(e){await payload.db.rollbackTransaction(tx);throw e}
}
async function list(payload:Payload,owner:Owner,collection:Kind,req:PayloadRequest){
  return (await payload.find({collection,where:{owner:{equals:owner.id}},sort:'position',depth:0,pagination:false,limit:3100,req,overrideAccess:true})).docs
}
async function meta(payload:Payload,owner:Owner,req:PayloadRequest){
  return (await payload.find({collection:'vaults',where:{owner:{equals:owner.id}},depth:0,limit:1,req,overrideAccess:true})).docs[0]
}
async function synchronize(payload:Payload,owner:Owner,collection:Kind,items:Item[],req:PayloadRequest){
  const current=await list(payload,owner,collection,req)
  const map=new Map(current.map(d=>[d.clientId,d]))
  const wanted=new Set(items.map(i=>i.id))
  for(const doc of current)if(!wanted.has(doc.clientId))await payload.delete({collection,id:doc.id,req,overrideAccess:true})
  // Sequential operations share one database transaction; never mutate foreign records.
  for(const [position,item] of items.entries()){
    const existing=map.get(item.id)
    const data={owner:owner.id,clientId:item.id,position,title:'title' in item?item.title:item.name,body:item,
      ...('type' in item?{recordType:item.type,active:item.active,dateCreated:item.created,dateModified:item.updated}:{})}
    if(existing){
      if(existing.position!==position||!isDeepStrictEqual(existing.body,item))
        await payload.update({collection,id:existing.id,data,req,overrideAccess:true})
    }else await payload.create({collection,data,req,overrideAccess:true})
  }
}
async function persist(payload:Payload,owner:Owner,state:VaultState,req:PayloadRequest){
  await synchronize(payload,owner,'vault-categories',state.categories,req)
  await synchronize(payload,owner,'vault-types',state.types,req)
  await synchronize(payload,owner,'vault-records',state.records,req)
}
export async function initializeVault(payload:Payload,owner:Owner){
  return transaction(payload,owner,async req=>{
    const old=await meta(payload,owner,req)
    if(old)return
    const state=vaultSchema.parse(demo)
    await payload.create({collection:'vaults',data:{owner:owner.id,revision:0,checks:state.checks,backupDate:state.backupDate},req,overrideAccess:true})
    await persist(payload,owner,state,req)
  })
}
export async function readVault(payload:Payload,owner:Owner){
  return transaction(payload,owner,async req=>{
    const v=await meta(payload,owner,req)
    if(!v)throw new Error('Owner workspace not initialized')
    const categories=(await list(payload,owner,'vault-categories',req)).map(d=>d.body)
    const types=(await list(payload,owner,'vault-types',req)).map(d=>d.body)
    const records=(await list(payload,owner,'vault-records',req)).map(d=>d.body)
    return {revision:v.revision,state:vaultSchema.parse({categories,types,records,checks:v.checks,backupDate:v.backupDate??null})}
  })
}
export async function writeVault(payload:Payload,owner:Owner,revision:number,input:VaultState){
  const state=vaultSchema.parse(input)
  return transaction(payload,owner,async req=>{
    const v=await meta(payload,owner,req)
    if(!v||v.revision!==revision)throw new ConflictError('Workspace has changed')
    await payload.update({collection:'vaults',id:v.id,data:{revision:revision+1,checks:state.checks,backupDate:state.backupDate},req,overrideAccess:true})
    await persist(payload,owner,state,req)
    return {revision:revision+1,state}
  })
}
