import config from '@payload-config'
import {REST_POST} from '@payloadcms/next/routes'
import {json,sameOrigin} from '@/lib/http'

export const dynamic='force-dynamic'
export const runtime='nodejs'

// Only the two session endpoints are exposed. No public registration,
// password reset, REST collection mutations, or GraphQL endpoints.
const post=REST_POST(config)
export async function POST(request:Request,args:{params:Promise<{slug:string[]}>}){
  const slug=(await args.params).slug.join('/')
  if(!['users/login','users/logout'].includes(slug))return json({error:'Not found'},404)
  if(!sameOrigin(request))return json({error:'Invalid origin'},403)
  const result=await post(request,args)
  result.headers.set('Cache-Control','no-store, private')
  return result
}
