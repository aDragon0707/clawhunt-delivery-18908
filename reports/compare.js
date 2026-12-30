const fs=require('node:fs')
const path=require('node:path')
const journey=require('../verifier/journey')
const recovery=require('../verifier/recovery')
const boundary=require('../verifier/boundary')
process.chdir(path.resolve(__dirname,'..'))
async function compare(){
  for(const root of ['workspace','solution']){
    await journey(root)
    await recovery(root,true)
    await boundary(root,true)
  }
  const dir=fs.mkdtempSync('.rollback-')
  try{
    fs.cpSync('solution',dir,{recursive:true})
    fs.writeFileSync(path.join(dir,'miniprogram/version.js'),"module.exports='v1'")
    await journey(dir)
    await recovery(dir,true)
    console.log('rollback via v1 adapter tested with upgraded service')
  }finally{fs.rmSync(dir,{recursive:true,force:true})}
}
compare()
