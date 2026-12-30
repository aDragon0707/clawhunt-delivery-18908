function request(path,data){
  return new Promise((resolve,reject)=>{
    wx.request({
      url:getApp().globalData.origin+path,method:data?'POST':'GET',data,
      success:r=>r.statusCode===200?resolve(r.data):reject(Error(r.data.code)),
      fail:()=>reject(Error('OFFLINE'))
    })
  })
}
const version=require('./version')
exports.list=(student,next)=>{
  const position=version==='v2'?'cursor='+encodeURIComponent(next||''):'offset='+(next||0)
  return request('/'+version+'/lessons?limit=4&student='+student+'&'+position)
}
exports.move=body=>request('/'+version+'/move',body)
