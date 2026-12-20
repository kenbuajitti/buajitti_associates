import {NextResponse} from 'next/server'
export const json = (body:unknown,status=200) => NextResponse.json(body,{status,headers:{'Cache-Control':'no-store, private','Vary':'Cookie'}})
export function sameOrigin(request:Request){
  const origin=request.headers.get('origin')
  const configured=process.env.VAULT_ORIGIN
  return !!origin&&origin===(configured||new URL(request.url).origin)
}
