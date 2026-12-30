// QA mutations of known examples. Kept outside the grader.
const fs=require('node:fs')
const path=require('node:path')
const {spawnSync}=require('node:child_process')
const assert=require('node:assert/strict')
process.chdir(path.resolve(__dirname,'..'))
function grade(dir,label,expected,marker){
  const r=spawnSync(process.execPath,['verifier/run.js',dir],{
    encoding:'utf8',timeout:60000,windowsHide:true})
  const output=r.stdout||''
  console.log(label,'exit',r.status,'stage',output.split('\n').filter(x=>x.startsWith('BEGIN')).at(-1),
    (r.stderr||'').split('\n')[0].slice(0,160))
  assert.equal(r.status,expected,label)
  assert.ok(output.includes(marker) || r.stderr.includes(marker),label+' wrong failure stage')
}
function mutate(dir,file,from,to){
  const name=path.join(dir,file)
  const old=fs.readFileSync(name,'utf8')
  assert.ok(old.includes(from))
  fs.writeFileSync(name,old.replace(from,to))
}
const scratch=fs.mkdtempSync('.challenge-')
try{
  grade(scratch,'empty',1,'missing server.js')
  grade('workspace','starter',1,'BEGIN P1')
  const setup=(label,source='solution')=>{
    const dir=path.join(scratch,label)
    fs.cpSync(source,dir,{recursive:true})
    return dir
  }
  const ui=setup('ui','workspace')
  fs.cpSync('solution/miniprogram',path.join(ui,'miniprogram'),{recursive:true})
  grade(ui,'only-ui',1,'BEGIN P1')
  const fixed=setup('fixed')
  mutate(fixed,'schedule.js','if(!old)',"if(!['K00','K11','K12','K13','K21','K22','K23','K31','K32','K33'].includes(id)) fail(404,'MISSING')\n    if(!old)")
  grade(fixed,'hardcoded seed only',1,'BEGIN C2')
  const overlap=setup('overlap')
  mutate(overlap,'schedule.js','overlap(x,next)','x.start===next.start')
  grade(overlap,'exact-time only',1,'BEGIN C1')
  const live=setup('live')
  mutate(live,'paging.js','const end=offset','rows=list({student})\n  const end=offset')
  grade(live,'live offset',1,'BEGIN P1')
  const dead=setup('dead')
  mutate(dead,'miniprogram/pages/editor.wxml','bindtap="save"','bindtap="none"')
  grade(dead,'dead button',1,'BEGIN U1')
  const memory=setup('memory')
  mutate(memory,'server.js','fs.renameSync(file+\'.tmp\', file)','// no durable commit')
  grade(memory,'memory-only',1,'BEGIN B0')
  console.log('PASS negative controls')
}finally{fs.rmSync(scratch,{recursive:true,force:true})}

