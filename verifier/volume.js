const {host,assert,clone}=require('./host')
const {randomInt}=require('node:crypto')
async function volume(root){
  const seed=Number(process.env.CASE_SEED||randomInt(10000,99999))
  const sample=clone(), ids=[]
  sample.lessons=[]
  for(let i=0;i<1203;i++){
    const id='L'+seed+String(i).padStart(4,'0')
    const start=new Date(Date.UTC(2026,1,1,0,30*Math.floor(i/3))).toISOString().slice(0,16)
    sample.lessons.unshift({id,title:'课次'+i,student:'S'+(i%3+1),start,room:'ABC'[i%3],minutes:30})
    ids.push(id)
  }
  const db=await host(root,sample)
  try{
    const start=performance.now()
    let cursor='', pages=0
    const got=[]
    const size=15+seed%34
    do{
      const result=await db.request('/v2/lessons?limit='+size+'&cursor='+encodeURIComponent(cursor))
      assert.equal(result.items.length,Math.min(ids.length-got.length,size))
      got.push(...result.items.map(x=>x.id))
      cursor=result.next
      assert.ok(++pages<100)
    }while(cursor)
    assert.deepEqual(got,ids)
    const ms=Math.round(performance.now()-start)
    console.log('V1 volume',seed,got.length,pages,'pages',ms,'ms')
    assert.ok(ms<10000,'local 1203-row traversal exceeds 10s')
  }finally{await db.close()}
}
module.exports=volume
if(require.main===module)volume(process.argv[2])

