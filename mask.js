// The mask stays in image coordinates, independent of display size and perspective.
function wallMask(photo,points,previous){
  const w=photo.width,h=photo.height
  const pixels=photo.getContext('2d').getImageData(0,0,w,h)
  const data=pixels.data
  const view=$('.wall canvas'),ctx=view.getContext('2d')
  const mask=document.createElement('canvas')
  mask.width=w;mask.height=h
  const pen=mask.getContext('2d',{willReadFrequently:true})
  const history=[]
  let mode='corners',seed=null,stroke=null
  const tools=$('.maskTools')
  const path=()=>{
    const shape=new Path2D()
    points.forEach(([x,y],i)=>i?shape.lineTo(x*w,y*h):shape.moveTo(x*w,y*h))
    shape.closePath()
    return shape
  }
  function preview(){
    ctx.drawImage(photo,0,0)
    ctx.save()
    ctx.clip(path())
    ctx.globalAlpha=.48
    ctx.drawImage(mask,0,0)
    ctx.restore()
  }
  function remember(){
    history.push(pen.getImageData(0,0,w,h))
    if(history.length>6)history.shift()
    $('#undoMask').disabled=false
  }
  function restore(){
    pen.fillStyle='#22cab6'
    pen.fillRect(0,0,w,h)
    preview()
  }
  const cursor=document.createElement('span')
  cursor.className='brushCursor'
  cursor.hidden=true
  $('.wall').append(cursor)
  function selectTool(next){
    cursor.hidden=true
    mode=next
    tools.querySelectorAll('[data-tool]').forEach(el=>el.setAttribute('aria-pressed',el.dataset.tool===mode))
    $('.wall').classList.toggle('drawing',mode!=='corners')
    $('#brushRow').hidden=!['erase','add'].includes(mode)
    $('#rangeRow').hidden=mode!=='auto'
    $('#maskHelp').textContent=({corners:'Перетащите точки в углы стены. Бирюзовым отмечена область отделки.',auto:'Нажмите на стену, чтобы выбрать похожие участки. Ползунком уточните границы.',erase:'Проведите по предметам, чтобы сохранить их на фото.',add:'Закрасьте пропущенные участки стены.'})[mode]
  }
  function auto(){
    // Estimate a wall colour from a patch and reject strong colour changes and edges.
    const [x,y]=seed
    const rgb=[0,0,0]
    let n=0
    for(let i=Math.max(0,y-3);i<=Math.min(h-1,y+3);i++)
      for(let j=Math.max(0,x-3);j<=Math.min(w-1,x+3);j++){
        for(let c=0;c<3;c++)rgb[c]+=data[4*(i*w+j)+c]
        n++
      }
    const [r,g,b]=rgb.map(v=>v/n)
    const threshold=+$('#tolerance').value*Math.min(1,.32+(r+g+b)/880)
    const frame=pen.createImageData(w,h),out=frame.data
    for(let i=0;i<data.length;i+=4){
      const dr=data[i]-r,dg=data[i+1]-g,db=data[i+2]-b
      const light=.3*dr+.59*dg+.11*db
      const colour=Math.max(Math.abs(dr-light),Math.abs(dg-light),Math.abs(db-light))
      const edge=Math.abs(data[i+1]-(data[i+5]??data[i+1]))+Math.abs(data[i+1]-(data[i+4*w+1]??data[i+1]))
      const distance=Math.abs(light)*.85+colour*1.6+Math.min(edge,70)*.24
      out[i]=34;out[i+1]=202;out[i+2]=182
      out[i+3]=255*Math.max(0,Math.min(1,(threshold-distance)/10+.5))
    }
    pen.putImageData(frame,0,0)
    preview()
  }
  $('#tolerance').oninput=()=>{if(seed)auto()}
  $('#undoMask').onclick=()=>{
    if(history.length)pen.putImageData(history.pop(),0,0)
    $('#undoMask').disabled=!history.length
    seed=null
    preview()
  }
  $('#resetMask').onclick=()=>{remember();restore();seed=null;selectTool('corners')}
  tools.querySelectorAll('[data-tool]').forEach(el=>el.onclick=()=>selectTool(el.dataset.tool))
  function position(e){
    const rect=view.getBoundingClientRect()
    return [Math.floor((e.clientX-rect.left)*w/rect.width),Math.floor((e.clientY-rect.top)*h/rect.height)]
  }
  function draw(e){
    const [x,y]=position(e)
    pen.save()
    pen.globalCompositeOperation=mode==='erase'?'destination-out':'source-over'
    pen.lineWidth=+$('#brushWidth').value*w/view.getBoundingClientRect().width
    pen.strokeStyle='#22cab6'
    pen.lineCap='round'
    pen.beginPath()
    pen.moveTo(...stroke);pen.lineTo(x+.01,y);pen.stroke()
    pen.restore()
    stroke=[x,y]
    preview()
  }
  view.onpointerdown=e=>{
    if(mode==='corners'||!e.isPrimary)return
    const pos=position(e)
    if(!ctx.isPointInPath(path(),...pos))return
    remember()
    if(mode==='auto'){seed=pos;auto();return}
    seed=null
    view.setPointerCapture(e.pointerId)
    stroke=pos;draw(e)
  }
  view.onpointermove=e=>{
    if(mode==='add'||mode==='erase'){
      cursor.hidden=false
      cursor.style.width=cursor.style.height=$('#brushWidth').value+'px'
      const rect=view.getBoundingClientRect()
      cursor.style.left=e.clientX-rect.left+'px'
      cursor.style.top=e.clientY-rect.top+'px'
    }
    if(stroke&&view.hasPointerCapture(e.pointerId))draw(e)
  }
  view.onpointerleave=()=>cursor.hidden=true
  view.onlostpointercapture=()=>stroke=null
  if(previous){pen.drawImage(previous,0,0);preview()}else restore()
  selectTool('corners')
  return {preview,mask}
}
