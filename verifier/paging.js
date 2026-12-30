const {host,assert,clone}=require('./host')
async function paging(root){
  const db=await host(root)
  try{
    const get=(cursor='',extra='')=>db.request('/v2/lessons?limit=5&cursor='+encodeURIComponent(cursor)+extra)
    const first=await get()
    assert.deepEqual(first.items.map(x=>x.id),['K00','K11','K12','K13','K21'])
    assert.ok(first.next)
    const item={id:'K20',room:'B',start:'2026-11-02T10:00',title:'陶艺',student:'S3',minutes:45}
    await db.request('/v2/lessons',item)
    const last=await get(first.next)
    assert.deepEqual(last.items.map(x=>x.id),['K22','K23','K31','K32','K33'])
    assert.equal(last.next,null)
    assert.deepEqual((await get(first.next)).items,last.items)
    const fresh=await get()
    assert.deepEqual(fresh.items.map(x=>x.id),['K00','K11','K12','K13','K20'])
    for(const q of ['cursor=unknown','limit=0','limit=51','limit=1.5','student=S2&cursor='+encodeURIComponent(first.next)]){
      await db.request('/v2/lessons?'+q,undefined,400)
    }
    assert.ok(fresh.next)
    const refreshed=fresh.items.slice()
    let cursor=fresh.next
    while(cursor){
      const part=await get(cursor)
      assert.ok(part.items.length>0 && refreshed.length<11)
      refreshed.push(...part.items)
      cursor=part.next
    }
    const expected=['K00','K11','K12','K13','K20','K21','K22','K23','K31','K32','K33']
    assert.deepEqual(refreshed.map(x=>x.id),expected)
    await db.restart()
    const restored=(await db.request('/v2/lessons?limit=50')).items
    assert.deepEqual(restored.map(x=>x.id),expected)
    assert.deepEqual(restored[4],{...item,revision:0})
    console.log('P1 PASS',first.items.map(x=>x.id),last.items.map(x=>x.id),'refresh',fresh.items.map(x=>x.id))
  }finally{await db.close()}
}
module.exports=paging
if(require.main===module)paging(process.argv[2])
