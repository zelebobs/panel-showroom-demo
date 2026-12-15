const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const header = $('header')
function updateHeader(){
  header.classList.toggle('scrolled',scrollY>45)
}
updateHeader()
addEventListener('scroll',updateHeader,{passive:true})
const reveal = new IntersectionObserver(entries=>{
  for(const entry of entries) if(entry.isIntersecting){
    entry.target.classList.add('visible')
    reveal.unobserve(entry.target)
  }
},{rootMargin:'0px 0px -5%'})
document.querySelectorAll('.block h2,.workbench,.services').forEach(el=>{
  el.classList.add('reveal')
  reveal.observe(el)
})
if(matchMedia('(pointer:fine)').matches && !reduced.matches){
  $('.hero').onpointermove=e=>{
    $('.photos').style.translate=(.5-e.clientX/innerWidth)*14+'px '+(.5-e.clientY/innerHeight)*10+'px'
  }
  for(const el of document.querySelectorAll('.circle,.hero .pill')){
    el.onpointermove=e=>{
      const r=el.getBoundingClientRect()
      el.style.translate=(e.clientX-r.left-r.width/2)*.08+'px '+(e.clientY-r.top-r.height/2)*.15+'px'
    }
    el.onpointerleave=()=>el.style.translate='none'
  }
}

// Masks use a 600-unit-wide reference photo. Seams, light strips and
// furniture are excluded so the original details stay in the picture.
const scenes=[
  {id:'panel-room',name:'Гостиная',split:50,top:0,light:1.13,
   mask:'M65.5 10H538V296L535 302H474Q472 259 428 254L431 246L401 247L385 245L382 251H162L161 243L143 245L113 243L116 254Q80 256 65.5 271Z'},
  {id:43,name:'Спальня',split:50,top:19,light:1,
   mask:'M130 40H467V235H130Z'},
  {id:75,name:'Столовая',split:73,top:12,light:1.25,
   mask:'M356 49H537V125H356Z M356 128H536V261H433L430 232H411V221H364V237H356Z'}
]
let scene=scenes[0], selected=products.find(p=>p.id===138), fixed=null
let version=0
const surface=$('#surface'), overlay=$('#overlay'), slider=$('#position')
const cache=new Map()
function loadPhoto(id){
  if(!cache.has(id)){
    const photo=new Image()
    photo.src=src(id)
    cache.set(id,photo.decode().then(()=>photo).catch(err=>{cache.delete(id);throw err}))
    if(cache.size>12)cache.delete(cache.keys().next().value)
  }
  return cache.get(id)
}
function paint(canvas,room,texture,scene){
  if(scene.photo)return renderPhoto(canvas,room,texture)
  const ctx=canvas.getContext('2d')
  ctx.save()
  ctx.scale(canvas.width/600,canvas.width/600)
  ctx.translate(0,-scene.top)
  const h=600*room.height/room.width
  ctx.drawImage(room,0,0,600,h)
  ctx.clip(new Path2D(scene.mask))
  // Retain directional light, grooves and cast shadows in the wall.
  ctx.filter='grayscale(80%) brightness('+scene.light+')'
  ctx.drawImage(room,0,0,600,h)
  ctx.filter='none'
  ctx.globalCompositeOperation='multiply'
  const width=scene.id==='panel-room'?182:124
  for(let x=0;x<600;x+=width){
    ctx.save()
    ctx.translate(x,scene.id==='panel-room'?9:27)
    if((x/width)%2){ctx.translate(width,0);ctx.scale(-1,1)}
    ctx.drawImage(texture,0,0,width,scene.id==='panel-room'?350:244)
    ctx.restore()
  }
  ctx.globalCompositeOperation='source-over'
  ctx.fillStyle='rgba(78,48,24,.065)'
  ctx.fillRect(0,0,600,h)
  ctx.restore()
}
function adjustSplit(){
  $('.stage').style.setProperty('--pos',slider.value+'%')
}
slider.oninput=adjustSplit
async function redraw(){
  const request=++version
  $('#download').disabled=true
  $('#download').firstChild.textContent='Скачать изображение '
  try{
    const source=scene.photo||loadPhoto(scene.id)
    const [photo,material,base]=await Promise.all([source,loadPhoto('t'+selected.id),fixed&&(fixed.original?source:loadPhoto('t'+fixed.id))])
    if(request!==version)return
    if(!base)surface.getContext('2d').drawImage(overlay,0,0)
    else if(fixed.original&&scene.photo)surface.getContext('2d').drawImage(photo,0,0)
    else if(fixed.original){
      const offset=scene.top*photo.width/600
      surface.getContext('2d').drawImage(photo,0,offset,photo.width,photo.width*2/3,0,0,surface.width,surface.height)
    }else paint(surface,photo,base,scene)
    paint(overlay,photo,material,scene)
    $('.split').hidden=!base
    overlay.style.clipPath=base?'inset(0 0 0 var(--pos))':'none'
    overlay.getAnimations().forEach(a=>a.cancel())
    if(!reduced.matches&&!base&&request>1)overlay.animate([{opacity:0},{opacity:1}],{duration:480})
    $('.tags').innerHTML=(base?'<span>'+fixed.code+'</span>':'')+'<span>'+selected.code+'</span>'
    $('#download').disabled=false
  }catch{
    if(request===version)$('#download').firstChild.textContent='Не удалось загрузить фото '
  }
}
function refreshStudio(){
  $('.personal').hidden=!scene.photo
  for(const canvas of [surface,overlay]){
    const w=scene.photo?.width||1440,h=scene.photo?.height||960
    if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
  }
  $('.stage').style.aspectRatio=surface.width+'/'+surface.height
  $('.stage').style.setProperty('--photoRatio',surface.width/surface.height)
  $('.stage').classList.toggle('uploaded',!!scene.photo)
  $('.rooms').innerHTML=scenes.map(s=>`<button aria-pressed="${s===scene}" data-scene="${s.id}">${s.name}</button>`).join('')+(!scenes.some(s=>s.photo)?action('upload','＋ Своё фото',''):'')
  $('#choice').textContent=selected.code
  $('#family').value=selected.type
  $('.samples').innerHTML=products.filter(p=>p.type===selected.type).map(p=>`<button title="${p.code}" aria-label="${p.code}" aria-pressed="${selected===p}" data-sample="${p.id}">${img('t'+p.id)}</button>`).join('')
  const fav=$('.palette .fav')
  fav.innerHTML=icon('heart')
  fav.dataset.save=selected.id
  fav.classList.toggle('chosen',saved.has(selected.id))
  fav.setAttribute('aria-pressed',saved.has(selected.id))
  $('#compare').textContent=fixed?'Завершить сравнение':'Сравнить текстуры'
  $('#original').style.visibility=fixed?'hidden':'visible'
  $('.caption').textContent=fixed?'Материал справа':'Материал стены'
  adjustSplit()
  redraw()
}
function tryPanel(id){
  selected=products.find(p=>p.id===id)
  refreshStudio()
  go('#studio')
}
$('.rooms').onclick=e=>{
  const btn=e.target.closest('button')
  if(!btn?.dataset.scene)return
  scene=scenes.find(s=>String(s.id)===btn.dataset.scene)
  slider.value=scene.split
  refreshStudio()
}
$('#family').innerHTML=types.slice(1).map(t=>'<option>'+t+'</option>').join('')
$('#family').onchange=e=>{
  selected=products.find(p=>p.type===e.target.value)
  refreshStudio()
}
$('.samples').onclick=e=>{
  const btn=e.target.closest('button')
  if(!btn)return
  selected=products.find(p=>p.id===+btn.dataset.sample)
  refreshStudio()
  $(`[data-sample="${selected.id}"]`).focus({preventScroll:true})
}
$('#original').onclick=()=>{
  fixed={original:true,code:'До'}
  slider.value=scene.split
  refreshStudio()
}
$('#compare').onclick=()=>{
  if(fixed)fixed=null
  else{
    fixed=selected
    selected=products.find(p=>p.id===(fixed.id===106?138:106))
    slider.value=scene.split
  }
  refreshStudio()
}
function download(url,name){
  const a=document.createElement('a')
  a.href=url
  a.download=name
  a.click()
}
$('#download').onclick=()=>{
  const canvas=document.createElement('canvas')
  canvas.width=surface.width
  canvas.height=surface.height
  const ctx=canvas.getContext('2d')
  if(fixed){
    ctx.drawImage(surface,0,0)
    ctx.beginPath()
    ctx.rect(canvas.width*slider.value/100,0,canvas.width,canvas.height)
    ctx.clip()
  }
  ctx.drawImage(overlay,0,0)
  download(canvas.toDataURL('image/jpeg',.94),'Panel-'+scene.name+'-'+(fixed?fixed.code+'-':'')+selected.code+'.jpg')
}
refreshStudio()

function openRoom(index){
  const [id,name]=rooms[index]
  show(name,img(id,name)+'<div class="room-nav">'+action('back','← Назад','')+action('forward','Далее →','')+'</div>'+action('studio','Примерить текстуры'))
  actions.back=()=>openRoom((index+rooms.length-1)%rooms.length)
  actions.forward=()=>openRoom((index+1)%rooms.length)
}
$('#resources').innerHTML=[['samples','Подобрать образцы'],['design','Для дизайнеров'],['calc','Расчёт панелей'],['mount','Подготовка к монтажу']].map(([key,title])=>action(key,title+'<i>'+icon('up')+'</i>','link')).join('')
actions.samples=()=>{
  const list=products.filter(p=>saved.has(p.id))
  show('Подборка образцов',list.length?'<p>Список для запроса образцов у поставщика. Вы можете изменить подборку в избранном.</p>'+list.map(p=>'<p>'+p.type+' · '+p.code+'</p>').join('')+action('request','Скачать запрос')+action('saved','Изменить подборку','pill'):'<p>Добавьте понравившиеся образцы в избранное, затем скачайте список для поставщика.</p>'+action('catalog','Выбрать образцы'))
}
actions.request=()=>{
  const lines=products.filter(p=>saved.has(p.id)).map(p=>p.type+' — '+p.code)
  download('data:text/plain;charset=utf-8,'+encodeURIComponent('Здравствуйте! Подскажите, пожалуйста, стоимость и сроки получения образцов стеновых панелей.\n\n'+lines.join('\n')),'Panel-образцы.txt')
}
actions.design=()=>show('Для дизайнеров','<p>Сравните материалы в трёх комнатах и скачайте визуализацию в формате JPEG. Для согласования физических образцов соберите артикулы в избранном.</p>'+action('studio','Открыть примерку')+action('samples','Список образцов','pill'))

// Map ordinary page scrolling to the gallery. No wheel or touch interception.
const gallery=$('.gallery'), ideas=$('#ideas')
const wideGallery=matchMedia('(min-width: 900px) and (min-height: 650px) and (prefers-reduced-motion: no-preference)')
let galleryFrame=0
function positionGallery(){
  galleryFrame=0
  if(!wideGallery.matches){
    gallery.style.transform=''
    return
  }
  const rect=ideas.getBoundingClientRect()
  const fraction=Math.min(1,Math.max(0,(70-rect.top)/(rect.height-$('.showcase').offsetHeight)))
  gallery.style.transform='translate3d('+(-(gallery.scrollWidth-gallery.clientWidth)*fraction)+'px,0,0)'
  $('.counter').textContent='0'+(Math.round(fraction*(rooms.length-1))+1)+' / 04'
}
function scheduleGallery(){
  if(!galleryFrame)galleryFrame=requestAnimationFrame(positionGallery)
}
addEventListener('scroll',scheduleGallery,{passive:true})
addEventListener('resize',scheduleGallery)
wideGallery.addEventListener('change',scheduleGallery)
new ResizeObserver(scheduleGallery).observe($('#catalog'))
gallery.addEventListener('focusin',e=>{
  if(!wideGallery.matches||!e.target.matches(':focus-visible'))return
  const i=+e.target.closest('button').dataset.room
  window.scrollTo({top:ideas.offsetTop-70+(ideas.offsetHeight-$('.showcase').offsetHeight)*i/(rooms.length-1),behavior:'instant'})
})
positionGallery()
