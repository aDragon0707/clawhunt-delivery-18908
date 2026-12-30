const {host,assert}=require('./host')
const device=require('./pages')
async function cache(root){
  const db=await host(root)
  try{
    const d=device(root,db)
    await d.open()
    await d.act('calendar')
    await wx.navigateBack()
    await d.act('more')
    await d.act('edit',null,5)
    await d.act('date','2026-11-05')
    await d.act('save')
    d.network(false)
    await d.act('calendar')
    const stale=d.top().data.rows.find(x=>x.id==='K22')
    assert.ok(!stale || stale.start==='2026-11-05T11:00','obsolete cached schedule after successful move')
    d.network(true)
    await d.act('refresh')
    assert.equal(d.top().data.rows.at(-1).start,'2026-11-05T11:00')
    console.log('U5 PASS successful edit invalidates linked offline views')
  }finally{await db.close()}
}
module.exports=cache
if(require.main===module)cache(process.argv[2])

