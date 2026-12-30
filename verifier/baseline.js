const {host,assert,clone}=require('./host')
async function baseline(root){
  const db=await host(root)
  try{
    const read=async()=> (await db.request('/v1/lessons?student=S1&limit=50')).items
    const old=await read()
    assert.deepEqual(old.map(x=>x.id),['K00','K11','K22','K31'])
    assert.deepEqual(old[0].legacy,{term:'秋季',note:'已结课'})
    const change={id:'K22',start:'2026-11-04T10:00',room:'A'}
    await db.request('/v1/move',change)
    await db.restart()
    const after=await read()
    assert.equal(after.at(-1).start,change.start)
    assert.equal(after.at(-1).room,'A')
    assert.deepEqual(after[0],old[0])
    console.log('B0 PASS',root,old.map(x=>x.id),after.map(x=>x.id))
  }finally{await db.close()}
}
module.exports=baseline
if(require.main===module) baseline(process.argv[2])

