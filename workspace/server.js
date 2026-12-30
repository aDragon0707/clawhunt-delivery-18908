const http = require('node:http')
const fs = require('node:fs')
const file = process.argv[2] || 'local.json'
let data = JSON.parse(fs.readFileSync(file,'utf8'))
function save(next) {
  fs.writeFileSync(file+'.tmp', JSON.stringify(next))
  fs.renameSync(file+'.tmp', file)
  data = next
}
function fail(status,code){ throw Object.assign(Error(code),{status}) }
function list(q) {
  return data.lessons.filter(x=>!q.student || x.student===q.student)
    .sort((a,b)=>a.start.localeCompare(b.start)||a.id.localeCompare(b.id))
}
function route(method,path,q,body) {
  if(method==='GET' && path==='/v1/lessons'){
    const offset=Number(q.offset||0)
    const rows=list(q)
    const end=offset+Number(q.limit||4)
    return {items:rows.slice(offset,end),next:end<rows.length?String(end):null}
  }
  if(method==='POST' && path==='/v1/move'){
    const lesson=data.lessons.find(x=>x.id===body.id)
    if(!lesson) fail(404,'MISSING')
    if(lesson.archived) fail(409,'ARCHIVED')
    if(data.lessons.some(x=>x.id!==lesson.id && x.room===body.room && x.start===body.start)) fail(409,'OCCUPIED')
    const item={...lesson,start:body.start,room:body.room}
    save({...data,lessons:data.lessons.map(x=>x.id===item.id?item:x)})
    return item
  }
  fail(404,'NOT_FOUND')
}
const server=http.createServer(async(req,res)=>{
  res.setHeader('content-type','application/json; charset=utf-8')
  try {
    const url=new URL(req.url,'http://localhost')
    let text=''
    req.setEncoding('utf8')
    for await(const part of req){
      text+=part
      if(text.length>8192) fail(413,'TOO_LARGE')
    }
    const result=route(req.method,url.pathname,Object.fromEntries(url.searchParams),JSON.parse(text||'{}'))
    res.end(JSON.stringify(result))
  } catch(e) {
    res.statusCode=e.status || (e instanceof SyntaxError?400:500)
    res.end(JSON.stringify({code:e.status?e.message:'ERROR'}))
  }
})
server.listen(Number(process.argv[3]||41808),'127.0.0.1',()=>console.log(server.address().port))
