const {randomUUID}=require('node:crypto')
const snapshots=new Map()
module.exports=function paginate(query,list,fail){
  const {student='',limit='4',cursor=''}=query
  if(!/^(?:[1-9]|[1-4]\d|50)$/.test(limit)) fail(400,'BAD_PAGE')
  let rows, offset=0, snapshot
  if(cursor){
    const page=snapshots.get(cursor)
    if(!page || page.student!==student) fail(400,'BAD_CURSOR')
    ;({rows,offset,snapshot}=page)
  } else {
    rows=list({student})
    snapshot=randomUUID()
  }
  const end=offset+Number(limit)
  const next=end<rows.length?snapshot+'.'+end:null
  if(next){
    snapshots.set(next,{rows,offset:end,student,snapshot})
    if(snapshots.size>512) snapshots.delete(snapshots.keys().next().value)
  }
  return {items:rows.slice(offset,end),next}
}
