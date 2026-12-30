const {host,assert,clone}=require('./host')
async function variation(root){
  const seed=Number(process.env.CASE_SEED)
  const sample=clone()
  const [minutes,span]=[15+seed%47,20+seed%25]
  const hour=10+seed%6
  const time=m=>new Date(Date.UTC(2026,9,12,hour,m)).toISOString().slice(0,16)
  const id='Q'+seed, other='P'+seed
  const room='ABC'[seed%3]
  sample.lessons.push({id,title:'练习',student:'S1',start:time(0),room,minutes})
  sample.lessons.push({id:other,title:'研讨',student:'S2',start:time(-120),room,minutes:span})
  const db=await host(root,sample)
  try{
    const patch={id:other,room,revision:0}
    for(const offset of [1-span,minutes-1]){
      const bad=await db.request('/v2/move',{...patch,start:time(offset)},409)
      assert.equal(bad.code,'OCCUPIED')
    }
    const atEnd=await db.request('/v2/move',{...patch,start:time(minutes)})
    assert.equal(atEnd.start,time(minutes))
    const atStart=await db.request('/v2/move',{...patch,start:time(-span),revision:1})
    assert.equal(atStart.start,time(-span))
    await db.restart()
    const list=await db.request('/v2/lessons?limit=50')
    assert.equal(list.items.length,12)
    assert.deepEqual(list.items.slice(0,2).map(x=>x.id),[other,id])
    console.log('C2 PASS dynamic overlap edges',room,minutes,span,atStart.start)
  }finally{await db.close()}
}
module.exports=variation
