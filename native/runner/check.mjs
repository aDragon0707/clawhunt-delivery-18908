import {connect,close,delay,rpc,start,stop,api,wx,assert,log,current,data} from './client.mjs'
import fs from 'node:fs'
import {execFileSync} from 'node:child_process'
const seed=['K00','K11','K12','K13','K21','K22','K23','K31','K32','K33']
const ids=d=>d.rows.map(x=>x.id)
const s1=async()=> (await api('/v2/lessons?student=S1&limit=50')).items
async function wait(name,count,extra=()=>true){
  for(let i=0;i<65;i++){
    const p=await current()
    if(p.path==='pages/'+name){
      const d=await data(p)
      if(!d.busy && !d.saving && (count===null||d.rows?.length===count)&&extra(d))return d
    }
    await delay(200)
  }
  const p=await current(),d=await data(p)
  throw Error('expected '+name+' '+count+' actual '+p.path+' '+JSON.stringify(d.rows?.map(x=>x.id)||d.error))
}
async function action(selector,value){
  const {pageId}=await current()
  const {elements}=await rpc('Page.getElements',{pageId,selector})
  assert.equal(elements.length,1,selector)
  const {elementId,nodeId}=elements[0]
  log(value===undefined?'tap':'change',selector,value??'')
  if(value===undefined)await rpc('Element.tap',{pageId,elementId,nodeId})
  else await rpc('Element.triggerEvent',{pageId,elementId,nodeId,type:'change',detail:{value}})
  await delay(400)
}
async function shot(name,scroll=0){
  if(scroll>=0)await wx('pageScrollTo',{scrollTop:scroll,duration:0})
  await delay(450)
  const p=await current(),d=await data(p)
  const view={name,path:p.path,student:d.student,error:d.error,rows:d.rows?.map(x=>[x.id,x.start,x.room]),draft:d.title?[d.title,d.day,d.time,d.room]:undefined}
  if(view.rows){
    const {elements}=await rpc('Page.getElements',{pageId:p.pageId,selector:'.card'})
    assert.equal(elements.length,view.rows.length,'rendered count')
  }
  log('VIEW',view)
  if(process.env.IDE_HANDLE){
    const message=execFileSync('python',['-B','-X','utf8','capture.py',process.env.IDE_HANDLE,name],{encoding:'utf8',windowsHide:true})
    log(name,message.trim())
  }
}
async function reset(){
  await stop()
  for(const student of ['','S1','S2','S3']) await wx('removeStorageSync','courses:v2:'+student)
  await start(true)
  await wx('reLaunch',{url:'/pages/board'})
  await delay(1050)
  const first=await wait('board',4,d=>!d.error)
  assert.deepEqual(ids(first),seed.slice(0,4))
}
async function more(count){
  await action('#more')
  return wait('board',count)
}
async function editor(index){
  await action("[data-index='"+index+"']")
  const d=await wait('editor',null)
  assert.equal(d.title,'光影实验')
  return d
}
async function fill(day,time,room){
  if(day)await action('#date',day)
  await action('#time',time)
  await action('#room',String(room))
  const d=await wait('editor',null)
  assert.equal(d.time,time)
  assert.equal(d.room,'ABC'[room])
  if(day)assert.equal(d.day,day)
}
async function journey(){
  await reset()
  await shot('01-first')
  assert.deepEqual(ids(await more(8)),seed.slice(0,8))
  await shot('02-more',600)
  await editor(5)
  await fill('2026-11-04','10:00',0)
  await shot('03-edit')
  await action('#save')
  const list=await wait('board',8,d=>!ids(d).includes('K22'))
  assert.deepEqual(ids(list),['K00','K11','K12','K13','K21','K23','K31','K32'])
  assert.equal(ids(await more(10)).at(-1),'K22')
  await shot('04-last',1200)
  await action('#calendar')
  const cal=await wait('calendar',4)
  assert.deepEqual(ids(cal),['K00','K11','K31','K22'])
  assert.equal(cal.rows[3].start,'2026-11-04T10:00')
  assert.equal(cal.rows[3].room,'A')
  await stop()
  await start()
  await action('#refresh')
  assert.deepEqual((await wait('calendar',4,d=>!d.error)).rows,cal.rows)
  assert.equal((await s1()).at(-1).start,'2026-11-04T10:00')
  await shot('05-calendar')
  log('PASS journey and restart')
}
async function paging(){
  await reset()
  await api('/v1/move',{id:'K33',start:'2026-11-02T08:00',room:'C'})
  await more(8)
  assert.deepEqual(ids(await more(10)),seed)
  await shot('06-snapshot',1200)
  await action('#refresh')
  const d=await wait('board',10,x=>x.rows[1].id==='K33')
  assert.deepEqual(ids(d),['K00','K33',...seed.slice(1,-1)])
  await shot('07-refresh')
  await reset()
  const get=c=>api('/v2/lessons?limit=5&cursor='+encodeURIComponent(c||''))
  const first=await get()
  await api('/v2/lessons',{id:'K20',room:'B',start:'2026-11-02T10:00',title:'陶艺',student:'S3',minutes:45})
  const last=await get(first.next)
  assert.deepEqual([...first.items,...last.items].map(x=>x.id),seed)
  const fresh=await get()
  assert.equal(fresh.items[4].id,'K20')
  assert.equal((await get(fresh.next)).items[0].id,'K21')
  await more(8)
  assert.deepEqual(ids(await more(10)),seed)
  await action('#refresh')
  const all=await wait('board',11)
  assert.deepEqual(ids(all),[...seed.slice(0,4),'K20',...seed.slice(4)])
  await shot('08-insertion',280)
  log('PASS frozen pages, v1 move, equal timestamp insert')
}
async function recovery(){
  await reset()
  const before=await s1()
  await more(8)
  await editor(5)
  await fill(null,'09:30',0)
  await action('#save')
  await wait('editor',null,d=>/冲突/.test(d.error))
  assert.deepEqual(await s1(),before)
  await shot('09-conflict')
  await action('#time','13:15')
  await stop()
  await action('#save')
  const failed=await wait('editor',null,d=>/重试/.test(d.error))
  assert.equal(failed.time,'13:15')
  await shot('10-offline')
  await start()
  assert.deepEqual(await s1(),before)
  await action('#save')
  await wait('board',8)
  assert.equal((await s1()).find(x=>x.id==='K22').start,'2026-11-02T13:15')
  await action('#calendar')
  const ok=await wait('calendar',4,d=>d.rows[2].start==='2026-11-02T13:15')
  await shot('11-restored')
  await stop()
  await action('#refresh')
  assert.deepEqual((await wait('calendar',4,d=>!!d.error)).rows,ok.rows)
  await shot('12-cached')
  await action('#student','1')
  await wait('calendar',0,d=>d.student==='S2'&&!!d.error)
  await shot('13-no-cross-cache')
  await start()
  await action('#refresh')
  assert.deepEqual(ids(await wait('calendar',3,d=>!d.error)),['K12','K21','K32'])
  await shot('14-s2')
  log('PASS conflict and network recovery')
}
async function stale(){
  await reset()
  await action('#calendar')
  await wait('calendar',4)
  await delay(900)
  await wx('navigateBack',{})
  await delay(1300)
  await wait('board',4)
  await more(8)
  await editor(5)
  await api('/v1/move',{id:'K22',start:'2026-11-02T11:30',room:'B'})
  await action('#save')
  await wait('editor',null,d=>/变更/.test(d.error))
  await shot('15-stale')
  await delay(900)
  await wx('navigateBack',{})
  await delay(1300)
  await wait('board',8,d=>d.rows[5].time==='11:30')
  await editor(5)
  await fill('2026-11-05','14:30',1)
  await action('#save')
  await wait('board',8,d=>!ids(d).includes('K22'))
  await stop()
  await action('#calendar')
  await wait('calendar',0,d=>!!d.error)
  await shot('16-invalidated')
  await start()
  await action('#refresh')
  await wait('calendar',4,d=>d.rows[3].start==='2026-11-05T14:30')
  await shot('17-final')
  log('PASS stale rejection and post-commit cache')
}
try{
  await connect()
  log('SDK',(await rpc('Tool.getInfo')).SDKVersion)
  const tests={journey,paging,recovery,stale}
  for(const [name,fn] of Object.entries(tests))if(!process.argv[2]||name===process.argv[2])await fn()
  log('PASS run',process.argv[2]||'all')
}catch(e){log('FAIL',e.message);process.exitCode=1}
finally{await stop();close()}
