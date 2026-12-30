const {host,assert}=require('./host')
const device=require('./pages')
async function boundary(root,observe=false){
  const db=await host(root)
  try{
    const d=device(root,db)
    const ids=()=>d.top().data.rows.map(x=>x.id)
    await d.open()
    await db.request('/v1/move',{id:'K33',start:'2026-11-02T08:00',room:'C'})
    await d.act('more')
    await d.act('more')
    console.log('U3 change mid-read',root,ids().join(' '))
    if(observe)return
    assert.deepEqual(ids(),['K00','K11','K12','K13','K21','K22','K23','K31','K32','K33'])
    await d.act('refresh')
    assert.equal(ids()[1],'K33')
    await d.act('edit',null,1)
    await db.request('/v1/move',{id:'K33',start:'2026-11-08T08:00',room:'C'})
    await d.act('time','15:00')
    await d.act('save')
    assert.equal(d.pages.length,2)
    assert.match(d.top().data.error,/变更|刷新/)
    await wx.navigateBack()
    assert.equal(ids().at(-1),'K33')
    await d.act('calendar')
    const switch1=d.act('student','1')
    const switch2=d.act('student','2')
    await Promise.all([switch1,switch2])
    assert.equal(d.top().data.student,'S3')
    assert.deepEqual(ids(),['K13','K23','K33'])
    console.log('U3 PASS refresh after crossing, stale edit, latest student wins')
  }finally{await db.close()}
}
module.exports=boundary
if(require.main===module)boundary(process.argv[2],process.argv[3]==='observe')

