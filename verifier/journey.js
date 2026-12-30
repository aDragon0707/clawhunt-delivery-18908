const {host,assert}=require('./host')
const device=require('./pages')
async function journey(root){
  const db=await host(root)
  try{
    const d=device(root,db)
    await d.open()
    const ids=()=>d.top().data.rows.map(x=>x.id)
    assert.deepEqual(ids(),['K00','K11','K12','K13'])
    await d.act('more')
    assert.equal(ids()[5],'K22')
    await d.act('edit',null,5)
    assert.equal(d.pages.length,2)
    await d.act('date','2026-11-04')
    await d.act('time','10:00')
    await d.act('room','0')
    await d.act('save')
    assert.equal(d.pages.length,1)
    assert.equal(ids().length,8)
    assert.ok(!ids().includes('K22'))
    await d.act('more')
    assert.equal(ids().at(-1),'K22')
    await d.act('calendar')
    assert.deepEqual(ids(),['K00','K11','K31','K22'])
    const last=d.top().data.rows.at(-1)
    assert.equal(last.start,'2026-11-04T10:00')
    assert.equal(last.room,'A')
    console.log('U1 PASS',root,ids(),last.start,last.room)
  }finally{await db.close()}
}
module.exports=journey
if(require.main===module)journey(process.argv[2])

