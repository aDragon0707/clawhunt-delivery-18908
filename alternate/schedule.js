const stamp=local=>Date.parse(local+':00Z')/60000
function validStart(local){
  if(typeof local!=='string'||!/^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(local)) return false
  const minutes=stamp(local)
  return Number.isFinite(minutes) && new Date(minutes*60000).toISOString().slice(0,16)===local
}
// Model every occupied minute. Endpoints are exclusive.
function blocked(rows,next){
  const busy=new Set()
  for(const lesson of rows){
    if(lesson.room!==next.room || lesson.id===next.id) continue
    const start=stamp(lesson.start)
    for(let m=0;m<lesson.minutes;m++) busy.add(start+m)
  }
  const target=stamp(next.start)
  for(let m=0;m<next.minutes;m++) if(busy.has(target+m)) return true
  return false
}
module.exports=function change(rows,body,path,fail){
  if(!body || typeof body.id!=='string' || !/^[A-Z0-9]{1,32}$/.test(body.id) ||
      !['A','B','C'].includes(body.room) || !validStart(body.start)) fail(400,'INVALID')
  const {id,room,start,title,minutes,student,revision}=body
  const old=rows.find(x=>x.id===id)
  let next
  if(path==='/v2/lessons'){
    if(old) fail(409,'DUPLICATE')
    if(!Number.isInteger(minutes)||minutes<=0||minutes>240 ||
      !['S1','S2','S3'].includes(student)||typeof title!=='string'||!title.trim()||title.length>40) fail(400,'INVALID')
    next={id,room,start,title,minutes,student,revision:0}
  }else{
    if(!old) fail(404,'MISSING')
    if(old.archived) fail(409,'ARCHIVED')
    if(path==='/v2/move'){
      if(!Number.isSafeInteger(revision)||revision<0) fail(400,'INVALID')
      if(revision!==(old.revision||0)) fail(409,'STALE')
    }
    next={...old,start,room,revision:(old.revision||0)+1}
  }
  if(blocked(rows,next)) fail(409,'OCCUPIED')
  return next
}
