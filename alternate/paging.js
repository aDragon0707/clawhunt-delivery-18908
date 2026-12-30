const {randomUUID}=require('node:crypto')
const bookmarks=new Map()
function after(row,anchor){
  return row.start>anchor.start || (row.start===anchor.start && row.id>anchor.id)
}
module.exports=function paginate(q,list,fail){
  const student=q.student||''
  const size=Number(q.limit??4)
  if(!Number.isInteger(size)||size<1||size>50||String(size)!==(q.limit??'4')) fail(400,'BAD_PAGE')
  let snapshot,anchor
  if(q.cursor){
    const saved=bookmarks.get(q.cursor)
    if(!saved || saved.student!==student) fail(400,'BAD_CURSOR')
    snapshot=saved.snapshot
    anchor=saved.anchor
  }else{
    snapshot=structuredClone(list({student}))
  }
  const candidates=anchor?snapshot.filter(row=>after(row,anchor)):snapshot
  const items=candidates.slice(0,size)
  let next=null
  if(candidates.length>size){
    next=randomUUID()
    bookmarks.set(next,{snapshot,student,anchor:items.at(-1)})
    if(bookmarks.size>512) bookmarks.delete(bookmarks.keys().next().value)
  }
  return {items,next}
}
