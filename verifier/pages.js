// Mini Program platform substitute. Executes the submitted App and Page modules.
const path=require('node:path')
const fs=require('node:fs')
const {assert}=require('./host')
module.exports=function device(root,db){
  const dir=path.resolve(root,'miniprogram')
  const config=JSON.parse(fs.readFileSync(path.join(dir,'app.json')))
  const pages=[], cache=new Map(), hits=[], requests=[]
  const render=process.env.WX_COMPILERS?require('./render')(dir):null
  let app, page, offline=false
  for(const name of Object.keys(require.cache)) if(name.startsWith(dir+path.sep)) delete require.cache[name]
  global.App=x=>{app=x}
  global.getApp=()=>app
  global.Page=x=>{page=x}
  global.getCurrentPages=()=>pages
  global.wx={
    getStorageSync:k=>structuredClone(cache.get(k)),
    setStorageSync:(k,v)=>cache.set(k,structuredClone(v)),
    removeStorageSync:k=>cache.delete(k),
    showToast:o=>hits.push(o.title),
    navigateTo:o=>open(o.url),
    navigateBack:()=>{pages.pop();return show()},
    request:async o=>{
      if(offline) {await Promise.resolve();o.fail({errMsg:'request:fail offline'});return}
      const u=new URL(o.url)
      assert.equal(u.origin,'http://127.0.0.1:41808','local service origin')
      requests.push([o.method||"GET",u.pathname])
      const res=await fetch(db.origin+u.pathname+u.search,{
        method:o.method||'GET',body:o.data?JSON.stringify(o.data):undefined,
        headers:{'content-type':'application/json'},signal:AbortSignal.timeout(4000)})
      o.success({statusCode:res.status,data:await res.json()})
    }
  }
  require(path.join(dir,'app.js'))
  function top(){return pages.at(-1)}
  async function show(){if(top().onShow) await top().onShow()}
  async function open(url='/'+config.pages[0]){
    const u=new URL(url,'http://local')
    const name=u.pathname.slice(1)
    assert.ok(config.pages.includes(name))
    const file=path.join(dir,name)
    delete require.cache[require.resolve(file)]
    page=null
    require(file)
    const p={...page,data:structuredClone(page.data),route:name,
      setData(patch){Object.assign(this.data,structuredClone(patch))},
      template:fs.readFileSync(file+'.wxml','utf8')}
    pages.push(p)
    if(p.onLoad) await p.onLoad(Object.fromEntries(u.searchParams))
    await show()
  }
  function tree(){
    const p=top()
    return render?render(p.route,p.data):[]
  }
  function act(id,value,index){
    const p=top()
    if(render){
      const control=tree().find(a=>(a.id===id || a['data-action']===id) && (index===undefined || a['data-index']===index))
      assert.ok(control && !control.disabled,'missing/disabled control '+id)
      return p[control.bindtap||control.bindchange]({detail:{value},currentTarget:{dataset:{index:control['data-index']}}})
    }
    const tag=p.template.match(new RegExp('<[^>]*(?:id|data-action)="'+id+'"[^>]*>'))
    assert.ok(tag,'missing control '+id)
    const handler=tag[0].match(/bind(?:tap|change)="(\w+)"/)
    assert.ok(handler,'missing event '+id)
    return p[handler[1]]({detail:{value},currentTarget:{dataset:{index}}})
  }
  return {top,open,act,show,pages,hits,tree,requests,network:online=>{offline=!online}}
}

