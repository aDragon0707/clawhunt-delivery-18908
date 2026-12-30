const {host,assert}=require('./host')
async function conflicts(root){
  const db=await host(root)
  try {
    const all=async(student='')=>(await db.request('/v2/lessons?limit=50&student='+student)).items
    const before=await all(), calendar=await all('S1')
    const base={id:'K22',room:'A',start:'2026-11-02T09:30',revision:0}
    const reject=async(patch,status,code,path='/v2/move')=>{
      const r=await db.request(path,{...base,...patch},status)
      assert.equal(r.code,code)
    }
    await reject({},409,'OCCUPIED')
    await reject({},409,'OCCUPIED','/v1/move')
    await reject({id:'K00'},409,'ARCHIVED')
    await reject({id:'Z9'},404,'MISSING')
    for(const invalid of [{start:'2026-02-29T11:00'},{room:'Z'},{revision:null},{start:'2026-11-05T24:01'}]){
      await reject(invalid,400,'INVALID')
    }
    const insert={...base,id:'K41',student:'S3',title:'色彩',minutes:10}
    await reject(insert,409,'OCCUPIED','/v2/lessons')
    await reject({...insert,start:'2026-11-02T08:50',minutes:150},409,'OCCUPIED','/v2/lessons')
    await reject({...insert,id:'K22'},409,'DUPLICATE','/v2/lessons')
    await db.restart()
    assert.deepEqual(await all(),before)
    assert.deepEqual(await all('S1'),calendar)
    const adjacent={...base,start:'2026-11-02T11:00'}
    const moved=await db.request('/v2/move',adjacent)
    assert.equal(moved.revision,1)
    assert.equal(moved.room,'A')
    await reject({start:'2026-11-09T10:00'},409,'STALE')
    const free={...base,start:'2026-11-09T10:00',room:'C'}
    const compete=async id=>{
      const r=await fetch(db.origin+'/v2/move',{method:'POST',body:JSON.stringify({...free,id}),signal:AbortSignal.timeout(4000)})
      return r.status
    }
    assert.deepEqual((await Promise.all(['K11','K12'].map(compete))).sort(),[200,409])
    await db.restart()
    const now=await all()
    assert.deepEqual(now.filter(x=>x.start===free.start).length,1)
    assert.deepEqual(now.find(x=>x.id==='K22'),moved)
    assert.deepEqual(now.find(x=>x.id==='K00').legacy,{term:'秋季',note:'已结课'})
    console.log('C1 PASS 409 OCCUPIED ARCHIVED STALE DUPLICATE, invalid 400, race 200/409, restart unchanged')
  }finally{await db.close()}
}
module.exports=conflicts
if(require.main===module) conflicts(process.argv[2])

