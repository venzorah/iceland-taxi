import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'
import ts from 'typescript'
import {z} from 'zod'
import * as content from './content'

test('appearance publishing checks permissions, validates colours and exposes normalized public settings',async()=>{
 let appearance:unknown=null, blocked=false, writes=0
 const api={apiHandler:(fn:unknown)=>fn,jsonOk:Response.json,jsonError:(status:number,code:string,message:string)=>Response.json({code,message},{status}),prisma:{themeSettings:{findUnique:async()=>({appearance}),upsert:async({update}:{update:{appearance:unknown}})=>{writes++;appearance=update.appearance;return {appearance}}}}}
 const load=(path:string)=>{
  const exports:Record<string,(req?:Request)=>Promise<Response>>={}
  const source=ts.transpileModule(readFileSync(path,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText
  vm.runInNewContext(source,{exports,process:{env:{DATABASE_URL:'fixture'}},require:(name:string)=>{
   if(name==='zod')return {z}
   if(name==='@/lib/admin/content')return content
   if(name==='@/lib/api')return api
   if(name==='@/lib/auth/admin-access')return {rejectDriverOnly:async()=>blocked?Response.json({ok:false},{status:403}):null}
   throw Error('Unexpected dependency')
  }})
  return exports
 }
 const admin=load('src/app/api/admin/theme/route.ts')
 const save=(value:unknown)=>admin.PATCH(new Request('https://fixture.invalid/api/admin/theme',{method:'PATCH',body:JSON.stringify({appearance:value})}))
 blocked=true;assert.equal((await save({yellow:'#abcdef'})).status,403);assert.equal(writes,0)
 blocked=false
 assert.equal((await save({yellow:'url(private)'})).status,400)
 assert.equal((await save({light:false,dark:false})).status,400);assert.equal(writes,0)
 assert.equal((await save({yellow:'#ABCDEF',light:false,dark:true,surfaces:{'Public website':'light'}})).status,200)
 const response=await load('src/app/api/appearance/route.ts').GET()
 const data=await response.json()
 assert.equal(data.appearance.yellow,'#ABCDEF')
 assert.equal(data.appearance.light,false)
 assert.equal(data.appearance.surfaces['Public website'],'dark')
 assert.equal(writes,1)
})
