import { z } from 'zod'

const id = z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/)
const label = z.string().trim().min(1).max(200)
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(s => !isNaN(Date.parse(s)) && new Date(s).toISOString().slice(0,10)===s)
const fieldKind = z.string().max(1000).refine(s=>['text','number','date','email','url','textarea','checkbox'].includes(s)|| /^select:[^|]+(?:\|[^|]+)*$/.test(s))
const fieldKey = label.refine(s => !['__proto__','constructor','prototype'].includes(s))
const categorySchema = z.object({id,name:label,icon:z.string().max(8).regex(/^[^<>&"'\x00-\x1f]+$/),desc:z.string().max(1000)})
const typeSchema = z.object({id,cat:id,name:label,fields:z.array(z.object({key:fieldKey,label,kind:fieldKind})).min(1).max(80),version:z.number().int().min(1)})
// Prototype-only compressed raster samples. No public URL or SVG is accepted.
// The browser re-encodes every selected image as JPEG before saving.
const imageSchema=z.string().max(240023).refine(value=>{
  const prefix='data:image/jpeg;base64,'
  if(!value.startsWith(prefix))return false
  const encoded=value.slice(prefix.length)
  if(encoded.length%4!==0||!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded))return false
  const bytes=Buffer.from(encoded,'base64')
  return bytes.length>=4&&bytes.length<=180000&&bytes.toString('base64')===encoded&&
    bytes[0]===255&&bytes[1]===216&&bytes[2]===255&&bytes[bytes.length-2]===255&&bytes[bytes.length-1]===217
},'Invalid sample JPEG image')
const identityImagesSchema=z.object({front:imageSchema.optional(),back:imageSchema.optional()}).strict()
const recordSchema = z.object({
  id,type:id,title:label,values:z.record(fieldKey,z.union([z.string().max(20000),z.number().finite(),z.boolean()])),notes:z.string().max(20000),
  executor:z.boolean(),sensitivity:z.enum(['General','Private','Confidential','Restricted']),docs:z.array(z.string().max(2000)).max(20),
  created:date,updated:date,active:z.boolean(),version:z.number().int().min(1),
  identityImages:identityImagesSchema.optional()
})
export const vaultSchema = z.object({
  categories:z.array(categorySchema).min(1).max(100),
  types:z.array(typeSchema).min(1).max(300),
  records:z.array(recordSchema).max(3000),
  checks:z.record(z.string().regex(/^[0-5]$/),z.boolean()),
  backupDate:date.nullable()
}).superRefine((s,ctx)=>{
  const error=(message:string)=>ctx.addIssue({code:'custom',message})
  for(const arr of [s.categories,s.types,s.records]){
    if(new Set(arr.map(x=>x.id)).size!==arr.length)error('Duplicate identifiers')
  }
  const cats=new Set(s.categories.map(c=>c.id)),types=new Map(s.types.map(t=>[t.id,t]))
  for(const t of s.types){
    if(!cats.has(t.cat))error('Unknown category')
    if(new Set(t.fields.map(f=>f.key.toLowerCase())).size!==t.fields.length)error('Duplicate field keys')
  }
  for(const r of s.records){
    const t=types.get(r.type)
    if(!t){error('Unknown record type');continue}
    if(r.identityImages&&r.type!=='identity-doc')error('Identity images are only supported on identity documents')
    if(r.version!==t.version)error('Invalid record schema version')
    if(r.updated<r.created)error('Updated date is before creation')
    const fields=new Map(t.fields.map(f=>[f.key,f]))
    for(const [key,value] of Object.entries(r.values)){
      const f=fields.get(key)
      if(!f){error('Unknown record field');continue}
      if(f.kind==='checkbox'&&typeof value!=='boolean')error('Invalid checkbox')
      if(f.kind==='number'&&value!==''&&typeof value!=='number')error('Invalid number')
      if(f.kind==='date'&&value!==''&&!date.safeParse(value).success)error('Invalid date')
      if(f.kind.startsWith('select:')&&value!==''&&!f.kind.slice(7).split('|').includes(String(value)))error('Invalid choice')
      if(!['checkbox','number'].includes(f.kind)&&typeof value!=='string')error('Invalid text')
    }
  }
})
export type VaultState = z.infer<typeof vaultSchema>
export const updateSchema=z.object({revision:z.number().int().nonnegative(),state:vaultSchema})
