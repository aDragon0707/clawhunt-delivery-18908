function request(path,data){
  return new Promise((resolve,reject)=>{
    wx.request({
      url:getApp().globalData.origin+path,method:data?'POST':'GET',data,
      success:r=>r.statusCode===200?resolve(r.data):reject(Error(r.data.code)),
      fail:()=>reject(Error('OFFLINE'))
    })
  })
}
exports.list=(student,next)=>request('/v1/lessons?limit=4&student='+student+'&offset='+(next||0))
exports.move=body=>request('/v1/move',body)
