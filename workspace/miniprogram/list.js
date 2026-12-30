const api=require('./api')
const decorate=x=>Object.assign({},x,{day:x.start.slice(5,10),time:x.start.slice(11)})
module.exports=student=>({
  data:{student,students:['S1','S2','S3'],rows:[],next:null,busy:false,error:''},
  onShow(){return this.refresh()},
  refresh(){return this.load(false)},
  more(){return this.load(true)},
  choose(e){
    this.setData({student:this.data.students[Number(e.detail.value)],rows:[],next:null})
    return this.refresh()
  },
  async load(append){
    if(this.data.busy) return
    this.setData({busy:true,error:''})
    const key='courses:'+this.data.student
    let rows=append?this.data.rows.slice():[]
    let next=append?this.data.next:null
    const count=append?1:Math.max(1,Math.ceil(this.data.rows.length/4))
    try{
      for(let i=0;i<count;i++){
        const page=await api.list(this.data.student,next)
        rows=rows.concat(page.items.map(decorate))
        next=page.next
        if(!next) break
      }
      this.setData({rows,next})
      wx.setStorageSync(key,{rows,next})
    }catch(err){
      const cached=wx.getStorageSync(key)
      if(cached) this.setData(cached)
      this.setData({error:'连接失败 · 仅显示上次同步结果'})
    }finally{this.setData({busy:false})}
  },
  edit(e){
    const item=this.data.rows[e.currentTarget.dataset.index]
    if(item && !item.archived) return wx.navigateTo({url:'/pages/editor?item='+encodeURIComponent(JSON.stringify(item))})
  },
  calendar(){return wx.navigateTo({url:'/pages/calendar'})}
})
