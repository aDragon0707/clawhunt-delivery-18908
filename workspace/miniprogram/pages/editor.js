const api=require('../api')
Page({
  data:{rooms:['A','B','C'],day:'',time:'',room:'',title:'',error:'',saving:false},
  onLoad(options){
    const item=JSON.parse(decodeURIComponent(options.item))
    this.item=item
    this.setData({day:item.start.slice(0,10),time:item.start.slice(11),room:item.room,roomIndex:this.data.rooms.indexOf(item.room),title:item.title})
  },
  date(e){this.setData({day:e.detail.value})},
  time(e){this.setData({time:e.detail.value})},
  room(e){this.setData({roomIndex:Number(e.detail.value),room:this.data.rooms[Number(e.detail.value)]})},
  async save(){
    if(this.data.saving) return
    const {day,time,room}=this.data
    this.setData({saving:true,error:''})
    try{
      await api.move({id:this.item.id,start:day+'T'+time,room})
      return wx.navigateBack({delta:1})
    }catch(err){
      this.setData({saving:false,error:err.message==='OCCUPIED'?'教室冲突，请换时段':'未能同步，请重试'})
    }
  }
})

