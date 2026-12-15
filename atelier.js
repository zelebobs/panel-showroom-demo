const item=id=>products.find(p=>p.id===Number(id))
const shortcuts=[['quiz','Подбор по стилю'],['board','Палитра материалов'],['model','Панель в 3D'],['upload','Своё фото']]
$('.shortcuts').innerHTML=shortcuts.map(([id,text],i)=>action(id,`<small>0${i+1}</small>${text}<i>${icon('up')}</i>`,'')).join('')
actions.model=()=>go('#model')
actions.menu=()=>{
  const links=[['catalog','Каталог текстур','panel-room'],['poly','Полиуретановые панели','panel-wave'],['materials','Материалы',53],['studio','Примерка',43],['quiz','Подбор по стилю',68],['board','Моя палитра',75],['model','Панель в 3D',76],['ideas','Интерьеры',69],['mount','Монтаж',44],['calc','Расчёт проекта',45]]
  show('Panel',`<div class="fullMenu"><div>${links.map(([key,title,id])=>`<button data-action="${key}" data-pic="${id}">${title}<i>${icon('up')}</i></button>`).join('')}</div><div class="menuPhoto">${img("panel-room")}</div></div>`)
  for(const btn of article.querySelectorAll('[data-pic]')){
    btn.onpointerenter=btn.onfocus=()=>$('.menuPhoto').innerHTML=img(btn.dataset.pic)
  }
}
$('#size').onclick=e=>{
  const large=$('#catalog .grid').classList.toggle('large')
  e.target.textContent=large?'Обычная сетка':'Крупные карточки'
}
let board=[item(106),item(138),item(129)],slot=0,collection='Дерево'
actions.board=()=>{
  show('Моя палитра',`<div class="mood">
  <div class="triptych">${board.map((p,i)=>`<button data-slot="${i}" aria-pressed="${i===slot}">${img('t'+p.id)}<span>${p.type}<br>${p.code}</span></button>`).join('')}</div>
  <p>Выберите один из трёх образцов и замените его материалом ниже.</p>
  <select id="group" aria-label="Материал для замены">${types.slice(1).map(t=>'<option>'+t+'</option>').join('')}</select>
  <div class="swatches"></div>
  ${action('exportBoard','Скачать палитру · JPEG')}
  <button class="pill" data-product="${board[slot].id}">Открыть ${board[slot].code}</button></div>`)
  $('#group').value=collection
  function swatches(){
    $('.swatches').innerHTML=products.filter(p=>p.type===collection).map(p=>`<button title="${p.code}" aria-label="${p.code}" data-replace="${p.id}" aria-pressed="${p===board[slot]}">${img('t'+p.id)}</button>`).join('')
  }
  $('#group').onchange=e=>{collection=e.target.value;swatches()}
  swatches()
  $('.mood').onclick=e=>{
    const data=e.target.closest('button')?.dataset
    if(data?.slot){slot=+data.slot;collection=board[slot].type;actions.board()}
    if(data?.replace){board[slot]=item(data.replace);actions.board()}
  }
}
actions.exportBoard=async()=>{
  const layout=board.slice()
  const photos=await Promise.all(layout.map(p=>loadPhoto('t'+p.id)))
  const sheet=document.createElement('canvas')
  sheet.width=1600;sheet.height=1200
  const c=sheet.getContext('2d')
  c.fillStyle='#f8f6f1';c.fillRect(0,0,1600,1200)
  c.fillStyle='#242320';c.font='800 68px Manrope';c.fillText('Panel',70,106)
  c.font='36px Manrope';c.fillText('Палитра материалов',1150,98)
  layout.forEach((p,i)=>{
    const x=i*490+70
    c.drawImage(photos[i],0,46,414,708,x,170,475,810)
    c.font='500 42px Manrope';c.fillText(p.code,x,1056)
    c.font='28px Manrope';c.fillText(p.type,x,1110)
  })
  download(sheet.toDataURL('image/jpeg',.95),'Panel-палитра.jpg')
}

const questions=[
 ['Какую комнату оформляем?',['Гостиная','Спальня','Столовая'],[53,43,75]],
 ['Какой стиль вам ближе?',['Минимализм','Мягкая классика','Лофт'],[69,68,76]],
 ['Какие оттенки нравятся?',['Светлые','Средние','Тёмные'],['t101','t102','t105']],
 ['Какая фактура ближе?',[...types.slice(1),'Любая'],['t106','t138','t129','t120','t142','t108',53]]
]
const tones=[2,0,1,1,1,2,1,1, 0,2,1,0,0,0,2,0, 0,0,0,0,1,0,0,0, 1,1,0,1,2,1,0,2, 0,0,1,2,0,2,0,1, 0,1,0,2,0,1,2,1]
const preferences=[
 [[132,113,110,101,124,122],[117,104,121,112,144,133],[135,105,131,109,137,123]],
 [[133,138,103,129,114,140],[101,119,144,142,107,115],[106,132,126,108,116,141]],
 [[139,127,105,125,109,145],[120,146,111,100,128,134],[106,137,135,131,110,147]]
]
let answers=[]
actions.quiz=()=>{answers=[];stepQuiz()}
actions.previous=()=>{answers.pop();stepQuiz()}
function stepQuiz(){
  const n=answers.length
  const progress=`<div class="progress"><div style="width:${(n+1)*20}%"></div></div>`
  if(n<4){
    const [title,options,images]=questions[n]
    show(title,progress+'<div class="options">'+options.map((name,i)=>`<button data-choice="${i}">${img(images[i])}${name}</button>`).join('')+'</div>')
    for(const btn of article.querySelectorAll('[data-choice]'))btn.onclick=()=>{answers.push(+btn.dataset.choice);stepQuiz()}
  }else if(n===4){
    show('Площадь стен',progress+`<form id="area"><label>Площадь, м²<input type="number" step="0.1" min="0.1" max="100000" required value="12"></label><p>Рассчитаем ориентировочное число листов без запаса на раскрой.</p><button class="pill black">Посмотреть подборку</button></form>`)
    $('#area').onsubmit=e=>{e.preventDefault();answers.push($('#area input').valueAsNumber);stepQuiz()}
  }else{
    const [room,style,tone,family,area]=answers
    const score=p=>Math.abs(tones[p.id-100]-tone)*5-(preferences[style][room].includes(p.id)?3:0)-(preferences[style].flat().includes(p.id)?1:0)
    const result=products.filter(p=>family===6||p.type===types[family+1]).sort((a,b)=>score(a)-score(b)).slice(0,3)
    const labels=answers.slice(0,4).map((v,i)=>questions[i][1][v])
    show('Ваша подборка',`<div class="quizResults"><p>${labels.join(' · ')}</p><div class="grid">${cards(result)}</div><p>Для ${area} м² по площади потребуется от ${Math.ceil(area/3.416)} шт. формата 1220 × 2800 мм. Уточните раскрой по размерам стены.</p>${action('usePalette','Собрать палитру')}${action('quiz','Пройти заново','pill')}</div>`)
    actions.usePalette=()=>{board=result;slot=0;collection=board[0].type;actions.board()}
  }
  if(n)article.insertAdjacentHTML('beforeend',action('previous','← Назад','pill'))
}

// Six faces per solid, with the origin on its front surface.
const solids=[['runner',-21,10],['substrate',-11,14],['core',3,10],['finish',6,3],['profile',6,18]]
$('.object').innerHTML=solids.map(([name,z,depth],index)=>`<div class="solid ${name}" style="--z:${z}px;--depth:${depth}px;--layer:${Math.min(index,3)-1.5}"><b></b><b></b><b></b><b></b><b></b><b></b></div>`).join('')
const workshop=$('.workshop'),model=$('.object')
let yaw=-50,pitch=-14,drag,manual=false
function rotate(){
  model.style.transform='rotateX('+pitch+'deg) rotateY('+yaw+'deg)'
}
function separate(){
  model.style.setProperty('--gap',($('#separate').value*.96)+'px')
}
function setFinish(p){
  model.style.setProperty('--finish','url('+src('t'+p.id)+')')
  $('#finishes').innerHTML=[...new Set([p,item(106),item(138),item(137),item(125)])].map(v=>`<button data-finish="${v.id}" aria-pressed="${v===p}" aria-label="${v.code}">${img('t'+v.id)}</button>`).join('')+'<span>'+p.code+'</span>'
}
$('#finishes').onclick=e=>{
  const btn=e.target.closest('button')
  if(btn)setFinish(item(btn.dataset.finish))
}
workshop.onpointerdown=e=>{
  if(e.target.closest('button'))return
  drag=[e.clientX,e.clientY,yaw,pitch]
  workshop.setPointerCapture(e.pointerId)
}
workshop.onpointermove=e=>{
  if(!drag)return
  yaw=drag[2]+(e.clientX-drag[0])*.65
  pitch=Math.max(-75,Math.min(75,drag[3]-(e.clientY-drag[1])*.4))
  rotate()
}
workshop.onlostpointercapture=()=>drag=null
workshop.onkeydown=e=>{
  if(!e.key.startsWith('Arrow'))return
  e.preventDefault()
  yaw+=e.key==='ArrowRight'?10:e.key==='ArrowLeft'?-10:0
  pitch=Math.max(-75,Math.min(75,pitch+(e.key==='ArrowUp'?10:e.key==='ArrowDown'?-10:0)))
  rotate()
}
$('#restore').onclick=()=>{yaw=-50;pitch=-14;rotate();$('#separate').value=65;manual=true;separate()}
$('#separate').oninput=()=>{manual=true;separate()}
function unfold(){
  if(manual||reduced.matches)return
  const top=workshop.getBoundingClientRect().top
  if(top<0||top>innerHeight)return
  $('#separate').value=Math.min(80,Math.max(0,(.96-top/innerHeight)*125))
  separate()
}
addEventListener('scroll',unfold,{passive:true})
setFinish(item(106));rotate();separate()

// Project the texture onto a quadrilateral using the inverse of the
// unit-square-to-wall homography. Mirror adjacent strips at their seams.
function renderPhoto(canvas,photo,texture){
  const c=canvas.getContext('2d')
  const {width:w,height:h}=photo
  c.drawImage(photo,0,0)
  const frame=c.getImageData(0,0,w,h)
  const pixels=frame.data
  const sample=document.createElement('canvas')
  sample.width=texture.width;sample.height=texture.height
  const t=sample.getContext('2d')
  t.drawImage(texture,0,0)
  const tex=t.getImageData(0,0,texture.width,texture.height).data
  const [a,b,d,f]=scene.points.map(([x,y])=>[x*w,y*h])
  const sub=(p,q)=>[p[0]-q[0],p[1]-q[1]]
  const cross=(p,q)=>p[0]*q[1]-p[1]*q[0]
  const bd=sub(b,d),fd=sub(f,d),delta=sub(sub(a,b),sub(f,d))
  const g=cross(delta,fd)/cross(bd,fd),k=cross(bd,delta)/cross(bd,fd)
  const bx=(1+g)*(b[0]-a[0]),by=(1+g)*(b[1]-a[1])
  const fx=(1+k)*(f[0]-a[0]),fy=(1+k)*(f[1]-a[1])
  const ratio=Math.hypot(...sub(b,a))/Math.hypot(...sub(f,a))
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const dx=x-a[0],dy=y-a[1]
    const det=(bx-g*dx)*(fy-k*dy)-(fx-k*dx)*(by-g*dy)
    const u=(dx*fy-dy*fx)/det,v=(dy*bx-dx*by)/det
    if(!(u>=0&&u<=1&&v>=0&&v<=1))continue
    const stripe=u*ratio*scene.density
    const sx=Math.floor((1-Math.abs(stripe%2-1))*(texture.width-1))
    const offset=(Math.floor(v*(texture.height-1))*texture.width+sx)*4
    const i=(y*w+x)*4
    const light=.36+(pixels[i]*.3+pixels[i+1]*.6+pixels[i+2]*.1)/320
    for(let n=0;n<3;n++)pixels[i+n]=tex[offset+n]*light
  }
  c.putImageData(frame,0,0)
  if(scene.maskCanvas){
    c.globalCompositeOperation='destination-in'
    c.drawImage(scene.maskCanvas,0,0)
    c.globalCompositeOperation='destination-over'
    c.drawImage(photo,0,0)
    c.globalCompositeOperation='source-over'
  }
}
actions.upload=()=>show('Своя комната','<p>Выберите фото в формате JPEG, PNG или WebP. Отметьте четыре угла свободного участка стены. Для исключения предметов используйте автовыделение и ластик.</p><p>Фото останется в этой вкладке до удаления или перезагрузки. Новый снимок заменит предыдущий после применения.</p>'+action('pick','Выбрать фотографию'))
actions.pick=()=>$('#file').click()
$('#file').onchange=async e=>{
  const file=e.target.files[0]
  if(!file)return
  e.target.value=''
  const url=URL.createObjectURL(file)
  try{
    if(!['image/jpeg','image/webp','image/png'].includes(file.type))throw Error()
    const image=new Image()
    image.src=url
    await image.decode()
    const photo=document.createElement('canvas')
    const scale=Math.min(1,1600/Math.max(image.width,image.height))
    photo.width=image.width*scale;photo.height=image.height*scale
    if(Math.min(photo.width,photo.height)<50)throw Error()
    photo.getContext('2d').drawImage(image,0,0,photo.width,photo.height)
    editWall(photo,[[.14,.12],[.86,.12],[.86,.66],[.14,.66]],2)
  }catch{show('Фото не открылось','Выберите другое изображение JPEG, PNG или WebP.'+action('pick','Выбрать файл'))}
  finally{URL.revokeObjectURL(url)}
}
function editWall(photo,coords,density,previous){
  const points=coords.map(p=>p.slice())
  show('Границы стены',`<div class="wallEditor"><div class="maskTools"><button data-tool="corners">Углы</button><button data-tool="auto">Автовыделение</button><button data-tool="erase">Ластик</button><button data-tool="add">Кисть</button><button id="undoMask" disabled>Отменить</button><button id="resetMask">Сбросить</button></div><p id="maskHelp"></p><div class="wall"><canvas></canvas><svg viewBox="0 0 100 100" preserveAspectRatio="none"><polygon/></svg>${points.map((_,i)=>`<button aria-label="Угол ${i+1}"></button>`).join('')}</div>
  <label id="rangeRow" hidden>Допуск цвета<input id="tolerance" type="range" min="8" max="145" value="44"></label>
  <label id="brushRow" hidden>Размер кисти<input id="brushWidth" type="range" min="2" max="80" value="19"></label>
  <label>Ширина рисунка<input id="repeat" type="range" min="1" max="6" step=".1" value="${7-density}"></label>
  <button id="applyWall" class="pill black">Применить текстуру</button></div>`)
  const canvas=$('.wall canvas')
  canvas.width=photo.width;canvas.height=photo.height
  canvas.getContext('2d').drawImage(photo,0,0)
  const editor=wallMask(photo,points,previous)
  const handles=[...article.querySelectorAll('.wall button')]
  function move(i,x,y){
    const old=points[i]
    points[i]=[x,y].map(n=>Math.max(0,Math.min(1,n)))
    if(points.some(([x,y],j)=>{
      const [a,b]=points[(j+1)%4],[c,d]=points[(j+2)%4]
      return (a-x)*(d-y)-(b-y)*(c-x)<.002
    }))points[i]=old
    editor.preview()
    handles[i].style.left=points[i][0]*100+'%'
    handles[i].style.top=points[i][1]*100+'%'
    $('.wall polygon').setAttribute('points',points.map(([x,y])=>x*100+','+y*100).join(' '))
  }
  handles.forEach((btn,i)=>{
    move(i,...points[i])
    btn.onpointerdown=e=>btn.setPointerCapture(e.pointerId)
    btn.onpointermove=e=>{
      if(!btn.hasPointerCapture(e.pointerId))return
      const r=canvas.getBoundingClientRect()
      move(i,(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height)
    }
    btn.onkeydown=e=>{
      if(!e.key.startsWith('Arrow'))return
      e.preventDefault()
      move(i,points[i][0]+(e.key==='ArrowRight'?.005:e.key==='ArrowLeft'?-.005:0),points[i][1]+(e.key==='ArrowDown'?.005:e.key==='ArrowUp'?-.005:0))
    }
  })
  $('#applyWall').onclick=async()=>{
    scene={id:0,name:'Моё фото',photo,points,maskCanvas:editor.mask,density:7-Number($('#repeat').value),split:50}
    scenes.splice(3,1,scene)
    fixed=null
    refreshStudio()
    await go('#studio')
    if(!dialog.open)article.replaceChildren()
  }
}
$('#editPhoto').onclick=()=>editWall(scene.photo,scene.points,scene.density,scene.maskCanvas)
$('#discard').onclick=()=>{
  scenes.splice(3,1)
  scene=scenes[0]
  fixed=null
  surface.width=overlay.width=1440
  article.replaceChildren()
  refreshStudio()
}
