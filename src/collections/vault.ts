import type { Access, CollectionConfig, Field } from 'payload'

// Only the authenticated owner may read. Writes occur exclusively in the
// authenticated vault service (or the local, trusted provisioning script).
const ownerRead:Access = ({req}) => req.user ? {owner:{equals:req.user.id}} : false
const deny:Access = () => false
const ownerField:Field = {name:'owner',type:'relationship',relationTo:'users',required:true,index:true}
export const Users:CollectionConfig = {
  slug:'users',
  auth:{tokenExpiration: 60*60, maxLoginAttempts:5, lockTime:10*60*1000,
    cookies:{secure:process.env.NODE_ENV==='production',sameSite:'Strict'},
    useAPIKey:false},
  admin:{useAsTitle:'email'},
  access:{read:({req})=>req.user?{id:{equals:req.user.id}}:false,create:deny,update:deny,delete:deny},
  fields:[]
}
export const Vaults:CollectionConfig = {
  slug:'vaults', admin:{useAsTitle:'id'},
  access:{read:ownerRead,create:deny,update:deny,delete:deny},
  fields:[
    {...ownerField, unique:true} as Field,
    {name:'revision',type:'number',required:true,defaultValue:0,min:0},
    {name:'checks',type:'json',required:true,defaultValue:{}},
    {name:'backupDate',type:'text'}
  ]
}
function items(slug:'vault-categories'|'vault-types'|'vault-records'):CollectionConfig {
  const fields:Field[]=[
    ownerField,{name:'clientId',type:'text',required:true,index:true},
    {name:'position',type:'number',required:true,min:0},
    {name:'title',type:'text',required:true,index:true},
    {name:'body',type:'json',required:true}
  ]
  if(slug==='vault-records') fields.push(
    {name:'recordType',type:'text',required:true,index:true},
    {name:'active',type:'checkbox',defaultValue:true,index:true},
    {name:'dateCreated',type:'text',required:true,index:true},
    {name:'dateModified',type:'text',required:true,index:true}
  )
  return {slug,admin:{useAsTitle:'title'},access:{read:ownerRead,create:deny,update:deny,delete:deny},
    indexes:[{fields:['owner','clientId'],unique:true}],fields}
}
export const VaultCategories=items('vault-categories')
export const VaultTypes=items('vault-types')
export const VaultRecords=items('vault-records')
