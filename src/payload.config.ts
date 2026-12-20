import {buildConfig} from 'payload'
import {postgresAdapter} from '@payloadcms/db-postgres'
import path from 'node:path'
import {fileURLToPath} from 'node:url'
import {Users,Vaults,VaultCategories,VaultTypes,VaultRecords} from './collections/vault'
const dirname=path.dirname(fileURLToPath(import.meta.url))
const secret=process.env.PAYLOAD_SECRET
if(!secret||secret.length<32) throw new Error('Set PAYLOAD_SECRET to a random secret of at least 32 characters')
export default buildConfig({
  secret,
  serverURL:process.env.VAULT_ORIGIN,
  csrf:process.env.VAULT_ORIGIN?[process.env.VAULT_ORIGIN]:[],
  admin:{user:'users',importMap:{baseDir:dirname}},
  collections:[Users,Vaults,VaultCategories,VaultTypes,VaultRecords],
  db:postgresAdapter({pool:{connectionString:process.env.DATABASE_URL,max:5},push:false,transactionOptions:{isolationLevel:'serializable'}}),
  typescript:{outputFile:path.resolve(dirname,'payload-types.ts')},
  graphQL:{disable:true},
})
