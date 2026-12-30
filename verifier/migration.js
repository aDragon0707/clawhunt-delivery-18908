const {host,assert,clone}=require('./host')
const {randomInt}=require('node:crypto')
async function migration(root,seed=Number(process.env.CASE_SEED||randomInt(10000,99999))){
  console.log('CASE_SEED',seed)
  const sample=clone()
  const key='X'+seed
  const lesson=sample.lessons.find(x=>x.id==='K22')
  Object.assign(lesson,{id:key,remarks:'保留'+seed,minutes:35})
  const db=await host(root,sample)
  try{
    const read=async v=>(await db.request('/'+v+'/lessons?limit=50&student=S1')).items
    const original=await read('v2')
    assert.equal(original.find(x=>x.id===key).revision,0)
    const head=await db.request('/v2/lessons?limit=2&student=S1')
    const patch={id:key,start:'2026-11-06T23:45',room:'C'}
    await db.request('/v1/move',patch)
    const tail=await db.request('/v2/lessons?student=S1&cursor='+encodeURIComponent(head.next))
    assert.deepEqual(tail.items,original.slice(2))
    await db.restart()
    await db.request('/v2/lessons?student=S1&cursor='+encodeURIComponent(head.next),undefined,400)
    const cross=(await read('v2')).at(-1)
    assert.deepEqual(cross,{...lesson,...patch,revision:1})
    const denied=await db.request('/v2/move',{id:'K31',room:'C',start:'2026-11-07T00:10',revision:0},409)
    assert.equal(denied.code,'OCCUPIED')
    const move={...patch,revision:1,start:'2026-11-07T00:20'}
    await db.request('/v2/move',move)
    await db.restart()
    const back=await read('v1')
    assert.deepEqual(back.at(-1),{...lesson,...move,revision:2})
    assert.deepEqual(back[0].legacy,original[0].legacy)
    console.log('M1 PASS',key,'v1 write -> v2 read -> v2 write -> v1 read, frozen tail, midnight')
  }finally{await db.close()}
}
module.exports=migration
if(require.main===module)migration(process.argv[2])

