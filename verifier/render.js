const {execFileSync}=require('node:child_process')
const path=require('node:path')
const vm=require('node:vm')
const fs=require('node:fs')
const {assert}=require('./host')
module.exports=function compile(dir){
  const config=JSON.parse(fs.readFileSync(path.join(dir,'app.json')))
  const run=(file,args)=>execFileSync(path.join(process.env.WX_COMPILERS,file),args,
    {cwd:dir,windowsHide:true,encoding:'utf8',timeout:12000,maxBuffer:8*1024*1024})
  const code=run('wcc.exe',config.pages.map(p=>'./'+p+'.wxml'))
  const css=run('wcsc.exe',['./app.wxss'])
  assert.ok(code.length && css.length)
  console.log('WX compiler output lengths',code.length,css.length)
  const ctx={window:{},console}
  vm.runInNewContext(code,ctx)
  return (name,data)=>{
    const attrs=[]
    function collect(node){
      if(typeof node==='string'){attrs.push({text:node});return}
      if(node.attr) attrs.push(node.attr)
      for(const child of node.children||[]) collect(child)
    }
    collect(ctx.$gwx('./'+name+'.wxml')(data))
    return attrs
  }
}
