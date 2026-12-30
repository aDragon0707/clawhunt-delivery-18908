const fs = require('node:fs')
const path = require('node:path')
const {spawn} = require('node:child_process')
const {once} = require('node:events')
const assert = require('node:assert/strict')
const seed = require('../fixtures/seed.json')
const clone = () => structuredClone(seed)
async function host(root, sample = clone()) {
  const folder = fs.mkdtempSync(path.join(__dirname,'../.run-'))
  const file = path.join(folder,'store.json')
  fs.writeFileSync(file,JSON.stringify(sample))
  let child, origin
  async function start(){
    child = spawn(process.execPath,['server.js',file,'0'],{
      cwd:path.resolve(root),stdio:['ignore','pipe','inherit'],windowsHide:true,
      env:{SystemRoot:process.env.SystemRoot,PATH:process.env.PATH,TMP:folder,TEMP:folder}
    })
    const port = await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>reject(Error('startup timeout')),5000)
      child.once('error',reject)
      child.once('exit',code=>{clearTimeout(timer);reject(Error('server exit '+code))})
      child.stdout.once('data',b=>{clearTimeout(timer);resolve(Number(String(b).trim()))})
    })
    assert.ok(Number.isInteger(port)&&port>0)
    origin='http://127.0.0.1:'+port
  }
  async function stop(){
    if(child && child.exitCode===null && child.signalCode===null){
      const ended=once(child,'exit')
      child.kill()
      await ended
    }
  }
  async function close(){
    await stop()
    fs.rmSync(folder,{recursive:true,force:true})
  }
  async function request(route,body,status=200){
    const response=await fetch(origin+route,{method:body?'POST':'GET',body:JSON.stringify(body),
      headers:{'content-type':'application/json'},signal:AbortSignal.timeout(4000)})
    const result=await response.json()
    assert.equal(response.status,status,route+' '+JSON.stringify(result).slice(0,100))
    return result
  }
  try { await start() } catch(e){await close();throw e}
  return {request,close,restart:async()=>{await stop();await start()},get origin(){return origin}}
}
module.exports={host,clone,assert}

