const api=require('./api')
const cache=require('./cache')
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
    if(append && (this.data.busy||!this.data.next)) return
    const epoch=(this.epoch||0)+1
    this.epoch=epoch
    this.setData({busy:true,error:''})
    const student=this.data.student
    let rows=append?this.data.rows.slice():[]
    let next=append?this.data.next:null
    const count=append?1:Math.max(1,Math.ceil(this.data.rows.length/4))
    try{
      for(let i=0;i<count;i++){
        const page=await api.list(student,next)
        if(epoch!==this.epoch) return
        rows=rows.concat(page.items.map(decorate))
        next=page.next
        if(!next) break
      }
      this.setData({rows,next})
      cache.write(student,{rows,next})
    }catch(err){
      if(epoch!==this.epoch) return
      if(append && err.message==='BAD_CURSOR') return this.refresh()
      const cached=cache.read(student)
      this.setData(cached||{rows:[],next:null})
      this.setData({error:'连接失败 · 仅显示上次同步结果'})
    }finally{if(epoch===this.epoch) this.setData({busy:false})}
  },
  edit(e){
    const item=this.data.rows[e.currentTarget.dataset.index]
    if(item && !item.archived) return wx.navigateTo({url:'/pages/editor?item='+encodeURIComponent(JSON.stringify(item))})
  },
  calendar(){return wx.navigateTo({url:'/pages/calendar'})}
})
