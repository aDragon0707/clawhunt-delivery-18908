const http = require('node:http')
const fs = require('node:fs')
const file = process.argv[2] || 'local.json'
let data = JSON.parse(fs.readFileSync(file,'utf8'))
data.lessons=data.lessons.map(row=>({revision:0,...row}))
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
const paginate=require('./paging')
function route(method,path,q,body) {
  if(path==='/v2/lessons' && method==='GET') return paginate(q,list,fail)
  if(method==='POST' && ['/v1/move','/v2/move','/v2/lessons'].includes(path)){
    const item=require('./schedule')(data.lessons,body,path,fail)
    const lessons=path==='/v2/lessons'?data.lessons.concat(item):data.lessons.map(x=>x.id===item.id?item:x)
    save({...data,lessons})
    return item
  }
  if(method==='GET' && path==='/v1/lessons'){
    const offset=Number(q.offset||0)
    const rows=list(q)
    const end=offset+Number(q.limit||4)
    return {items:rows.slice(offset,end),next:end<rows.length?String(end):null}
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
