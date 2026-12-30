const version=require('./version')
const key=student=>'courses:'+version+':'+student
// Storage failures must not turn a committed operation into an apparent failure.
const stale={}
exports.read=student=>{
  if(stale[student]) return null
  try{return wx.getStorageSync(key(student))}catch(e){return null}
}
exports.write=(student,page)=>{
  try{
    wx.setStorageSync(key(student),page)
    stale[student]=false
  }catch(e){stale[student]=true}
}
exports.invalidate=student=>{
  for(const id of ['',student]){
    stale[id]=true
    for(const v of ['v1','v2']){
      try{wx.removeStorageSync('courses:'+v+':'+id)}catch(e){/* keep memory guard */}
    }
  }
}
