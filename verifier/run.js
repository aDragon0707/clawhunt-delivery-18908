// Grade only the supplied target. No reading other projects or their test logs.
const fs=require('node:fs')
const path=require('node:path')
const {randomInt}=require('node:crypto')
const {assert}=require('./host')
const cases={B0:'baseline',P1:'paging',C1:'conflicts',C2:'variation',M1:'migration',U1:'journey',
  U2:'recovery',U3:'boundary',U4:'replay',U5:'cache',V1:'volume'}
const target=process.argv[2]
let finished=false
process.on('exit',()=>{if(!finished)process.exitCode=1})
async function run(){
  assert.ok(target,'usage: node verifier/run.js PROJECT')
  process.env.CASE_SEED=process.env.CASE_SEED||String(randomInt(10000,99999))
  assert.match(process.env.CASE_SEED,/^\d{5}$/)
  console.log('Seed',process.env.CASE_SEED,'mode',process.env.WX_COMPILERS?'compiled templates + simulated wx':'simulated wx')
  for(const name of ['server.js','miniprogram/app.js','miniprogram/app.wxss','package-lock.json','project.config.json']){
    assert.ok(fs.existsSync(path.join(target,name)),'missing '+name)
  }
  const project=JSON.parse(fs.readFileSync(path.join(target,'project.config.json')))
  assert.equal(project.compileType,'miniprogram')
  assert.equal(project.miniprogramRoot,'miniprogram/')
  for(const [id,file] of Object.entries(cases)){
    console.log('BEGIN',id)
    await require('./'+file)(target)
  }
  finished=true
  console.log('PASS',Object.keys(cases).length,'contracts')
}
run().catch(e=>{
  console.error('FAIL',e.message.slice(0,750))
  process.exitCode=1
})

