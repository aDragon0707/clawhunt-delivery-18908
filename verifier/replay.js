const {host,assert,clone}=require('./host')
const {randomInt}=require('node:crypto')
const device=require('./pages')
async function replay(root){
  const seed=Number(process.env.CASE_SEED||randomInt(10000,99999))
  const sample=clone()
  const title='陶艺 '+seed
  const id='R'+seed
  Object.assign(sample.lessons.find(x=>x.id==='K22'),{title,id})
  const db=await host(root,sample)
  try{
    const d=device(root,db)
    await d.open()
    await db.restart()
    await d.act('more')
    assert.equal(d.top().data.error,'')
    if(d.top().data.rows.length===4) await d.act('more')
    assert.equal(d.top().data.rows[5].title,title)
    if(process.env.WX_COMPILERS)assert.ok(d.tree().some(a=>a.text===title))
    await d.act('edit',null,5)
    const minute=String(seed%60).padStart(2,'0')
    await d.act('date','2026-11-06')
    await d.act('time','16:'+minute)
    await d.act('room','2')
    const save=d.act('save')
    if(!process.env.WX_COMPILERS)await d.act('save')
    else assert.equal(d.tree().find(a=>a.id==='save').disabled,true)
    await save
    assert.equal(d.requests.filter(r=>r[0]==='POST').length,1)
    assert.equal(d.pages.length,1)
    await db.restart()
    const after=(await db.request('/v2/lessons?student=S1&limit=50')).items
    assert.deepEqual(after.at(-1),{id,title,minutes:60,student:'S1',room:'C',start:'2026-11-06T16:'+minute,revision:1})
    console.log('U4 PASS',id,'restart cursor, duplicate tap, restart read',after.at(-1).start)
  }finally{await db.close()}
}
module.exports=replay
if(require.main===module)replay(process.argv[2])

