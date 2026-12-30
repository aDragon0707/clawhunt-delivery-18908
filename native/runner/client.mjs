import fs from 'node:fs'
import {randomUUID} from 'node:crypto'
import {setTimeout as delay} from 'node:timers/promises'
import {once} from 'node:events'
import {spawn} from 'node:child_process'
import assert from 'node:assert/strict'
export {delay,assert}
const sockets=new Map()
export const log=(...args)=>{
  const line=[new Date().toISOString(),...args].map(x=>typeof x==='string'?x:JSON.stringify(x)).join(' ')
  fs.appendFileSync('events.log',line+'\n')
  console.log(line)
}
let conn
export async function connect(){
  conn=new WebSocket('ws://127.0.0.1:41809')
  conn.addEventListener('message',event=>{
    const msg=JSON.parse(event.data)
    if(sockets.has(msg.id)) sockets.get(msg.id)(msg)
  })
  await once(conn,'open',{signal:AbortSignal.timeout(7000)})
}
export function close(){conn?.close()}
export function rpc(method,params={}){
  return new Promise((resolve,reject)=>{
    const id=randomUUID()
    const timer=setTimeout(()=>{sockets.delete(id);reject(Error(method+' timeout'))},15000)
    sockets.set(id,msg=>{
      clearTimeout(timer)
      sockets.delete(id)
      if(msg.error)reject(Error(method+' '+String(msg.error.message||msg.error).slice(0,160)))
      else resolve(msg.result)
    })
    conn.send(JSON.stringify({method,params,id}))
  })
}
export const current=()=>rpc('App.getCurrentPage')
export const data=async({pageId})=>(await rpc('Page.getData',{pageId})).data
export const wx=(method,...args)=>rpc('App.callWxMethod',{method,args})
export async function snap(name){
  const p=await current()
  assert.ok(['pages/board','pages/calendar','pages/editor'].includes(p.path),p.path)
  const d=await data(p)
  const f='shots/'+name+'.png'
  fs.mkdirSync('shots',{recursive:true})
  const img=Buffer.from((await rpc('App.captureScreenshot')).data,'base64')
  assert.ok(img.length>5000)
  fs.writeFileSync(f,img)
  log(name,p.path,img.length,d.rows?.map(x=>[x.id,x.start,x.room])||[d.title,d.day,d.time,d.room],d.error)
}
let server
export async function start(reset=false){
  if(reset) fs.copyFileSync('fixtures/seed.json','solution/local.json')
  server=spawn(process.execPath,['server.js'],{cwd:'solution',windowsHide:true,stdio:['ignore','pipe','inherit']})
  const [b]=await once(server.stdout,'data',{signal:AbortSignal.timeout(5000)})
  assert.equal(Number(b),41808)
  log('service started',41808,{reset})
}
export async function stop(){
  if(server && server.exitCode===null && !server.signalCode){
    const ended=once(server,'exit')
    server.kill()
    await ended
    log('service stopped')
  }
}
export async function api(route,body){
  const r=await fetch('http://127.0.0.1:41808'+route,{method:body?'POST':'GET',body:JSON.stringify(body),headers:{'content-type':'application/json'}})
  const result=await r.json()
  log(route.split('?')[0],body||'read',r.status,result.items?.map(x=>x.id)||result.id)
  assert.equal(r.status,200)
  return result
}
