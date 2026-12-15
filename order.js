const money=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽'
const units=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:4})
const dimensions=['base','gauge','size','joint']
const basket=[]
const countCart=()=>$('#count').textContent=basket.reduce((n,line)=>n+line.qty,0)||''
const info=v=>[v.base,v.gauge,v.size+' мм',v.joint].join(' · ')
const totals=()=>{
  const cost=basket.reduce((n,l)=>n+l.v.price*l.qty,0)
  const weight=basket.every(l=>l.v.kg!=null)?units(basket.reduce((n,l)=>n+l.v.kg*l.qty,0))+' кг':'Вес указан не для всех листов'
  return money(cost)+' · '+weight
}
async function preview(canvas,id,width){
  try{
    const [room,texture]=await Promise.all([loadPhoto('panel-room'),loadPhoto('t'+id)])
    if(!canvas.isConnected)return
    canvas.width=width
    canvas.height=width*2/3
    paint(canvas,room,texture,scenes[0])
    canvas.classList.add('painted')
  }catch{canvas.replaceWith(Object.assign(new Image(),{src:src('t'+id),alt:'Текстура'}))}
}
function hoverRoom(e){
  const c=e.target.closest('.tile')?.querySelector('canvas:not([width])')
  if(c)preview(c,c.dataset.roomPreview,600)
}
document.addEventListener('pointerover',hoverRoom)
document.addEventListener('focusin',hoverRoom)
function updateHeart(el,id){
  el.classList.toggle('chosen',saved.has(id))
  el.setAttribute('aria-pressed',saved.has(id))
  el.title=saved.has(id)?'Убрать из избранного':'В избранное'
  el.setAttribute('aria-label',el.title)
}
// Respect the most recent choice first. Keep other selections when compatible.
function nearest(rows,old,key,value){
  const score=v=>dimensions.reduce((s,k,i)=>s+(v[k]===old[k]?2**(3-i):0),0)
  return rows.filter(v=>v[key]===value).sort((a,b)=>score(b)-score(a))[0]
}
function product(id){
  const p=item(id),rows=configurations[p.group]
  let v=rows.find(row=>row.stock!==0)||rows[0],byWall=false
  const related=products.filter(q=>q.type===p.type&&q!==p).slice(0,4)
  show(p.type+' · '+p.code,`<div class="detail">
  <div class="photoset">
    <button class="lens" aria-label="Переключить интерьер и фактуру" aria-pressed="false"><canvas aria-label="Визуализация Panel"></canvas>${img('t'+id,p.code)}<span>＋ Фактура</span></button>
    <div class="productLinks"><button data-try="${id}">Примерить ${icon('up')}</button>${action('addBoard','В палитру','')}${action('viewModel','В 3D','')}</div>
    <div class="related">${related.map(q=>`<button data-product="${q.id}">${img('t'+q.id)}${q.code}</button>`).join('')}</div>
  </div>
  <div class="config">
    <div class="priceRow"><div><strong id="rate"></strong> / лист</div><button data-save="${id}">${icon('heart')}</button></div>
    <div class="specs">
    ${['Тип основы','Толщина','Размеры, мм','Соединение'].map((name,i)=>{
      const key=dimensions[i]
      return `<label>${name}<select name="${key}">${[...new Set(rows.map(r=>r[key]))].map(x=>'<option>'+x+'</option>').join('')}</select></label>`
    }).join('')}</div>
    <div class="meta"><span id="weight"></span><span id="square"></span></div>
    <p id="adjusted" role="status"></p>
    <div class="modes"><button aria-pressed="true">По листам</button><button aria-pressed="false">По стене</button></div>
    <div class="wallFields" inert><div><div id="wallSize"><label>Ширина, мм<input type="number" min="1" max="100000" required value="4000"></label><label>Высота, мм<input type="number" min="1" max="100000" required value="2700"></label></div><div class="meta">Вертикальная укладка, без вычета проёмов и запаса</div></div></div>
    <div class="sum"><div class="qty"><button aria-label="Уменьшить">−</button><input id="qty" aria-label="Количество листов" type="number" min="1" max="100000" value="1" required><button aria-label="Увеличить">+</button></div><strong id="amount" aria-live="polite"></strong></div>
    <div class="meta" id="summary"></div>
    <button class="pill black" id="buy">Добавить в корзину ${icon('bag')}</button>
    <p class="note">Предварительные цены за материал. Без доставки и монтажа.</p>
  </div></div>`)
  const lens=$('.lens')
  preview($('.lens canvas'),id,1200)
  lens.onclick=()=>{
    const zoom=lens.classList.toggle('magnify')
    lens.setAttribute('aria-pressed',zoom)
    $('.lens span').textContent=zoom?'− Интерьер':'＋ Фактура'
  }
  lens.onpointermove=e=>{
    const rect=lens.getBoundingClientRect()
    $('.lens img').style.objectPosition='50% '+(e.clientY-rect.y)*100/rect.height+'%'
  }
  updateHeart($('.config [data-save]'),id)
  actions.addBoard=()=>{board[slot]=p;slot=(slot+1)%3;actions.board()}
  actions.viewModel=()=>{setFinish(p);actions.model()}
  const qty=$('#qty'),wall=[...article.querySelectorAll('#wallSize input')]
  const selects=[...article.querySelectorAll('.specs select')]
  const modes=[...article.querySelectorAll('.modes button')]
  const [minus,plus]=article.querySelectorAll('.qty button')
  function recalc(){
    const [w,h]=v.size.split(' × ').map(Number)
    const area=w*h/1e6
    $('#rate').textContent=money(v.price)
    $('#square').textContent=units(area)+' м² / лист'
    $('#weight').textContent='Вес листа · '+(v.kg?units(v.kg)+' кг':'Нет данных')
    if(byWall)qty.value=wall.every(el=>el.validity.valid)?Math.ceil(+wall[0].value/w)*Math.ceil(+wall[1].value/h):''
    const n=qty.valueAsNumber,ok=Number.isInteger(n)&&n>=1&&n<=100000
    const remaining=v.stock===null?Infinity:v.stock-(basket.find(l=>l.v===v)?.qty||0)
    $('#buy').disabled=!ok||n>remaining
    $('#buy').firstChild.textContent=v.stock===0?'Нет в наличии ':n>remaining?'Недостаточно листов ':'Добавить в корзину '
    $('#square').textContent+=' · '+(v.stock===null?'Под заказ':'Остаток '+v.stock+' шт.')
    minus.disabled=byWall||n<=1
    plus.disabled=byWall||n>=100000
    $('#amount').textContent=ok?money(v.price*n):'—'
    $('#summary').textContent=ok?[n+' шт.',units(n*area)+' м²',v.kg?units(n*v.kg)+' кг':'Вес не указан'].join(' · '):'Введите целое число от 1 до 100 000'
  }
  function sync(){
    selects.forEach(el=>{el.value=v[el.name];el.disabled=el.length===1})
    recalc()
  }
  for(const el of selects)el.onchange=()=>{
    const old=v
    v=nearest(rows,v,el.name,el.value)
    const changed=selects.filter(s=>s!==el&&v[s.name]!==old[s.name]).map(s=>s.parentElement.firstChild.textContent.toLowerCase())
    $('#adjusted').textContent=changed.length?'Для совместимости изменены параметры — '+changed.join(', ')+'.':''
    sync()
  }
  let manual=1
  modes.forEach((btn,i)=>btn.onclick=()=>{
    if(!byWall)manual=qty.value||1
    byWall=!!i
    modes.forEach(b=>b.setAttribute('aria-pressed',b===btn))
    const fields=$('.wallFields')
    fields.inert=!byWall
    if(byWall&&matchMedia('(max-width:950px)').matches){
      const bottom=fields.getBoundingClientRect().top+fields.firstElementChild.scrollHeight+85
      const overflow=bottom-dialog.getBoundingClientRect().bottom
      if(overflow>0)dialog.scrollBy({top:overflow,behavior:reduced.matches?'instant':'smooth'})
    }
    qty.readOnly=byWall
    if(!byWall)qty.value=manual
    recalc()
  })
  for(const el of [...wall,qty])el.oninput=recalc
  minus.onclick=()=>{qty.stepDown();recalc()}
  plus.onclick=()=>{qty.stepUp();recalc()}
  $('#buy').onclick=()=>{
    const line=basket.find(l=>l.p===p&&l.v===v)
    if(line)line.qty+=Number(qty.value)
    else basket.push({p,v,qty:Number(qty.value)})
    actions.cart()
  }
  sync()
}
actions.cart=()=>{
  countCart()
  if(!basket.length)return show('Корзина','<p>Выберите фактуру и настройте параметры панели.</p>'+action('catalog','Открыть каталог'))
  show('Корзина',basket.map(({p,v,qty},i)=>`<div class="line">
    ${img('t'+p.id)}<div><strong>${p.code} · ${money(v.price*qty)}</strong><p>${info(v)}</p>
    <div class="controls"><button aria-label="Убрать один лист" data-delta="-1" data-index="${i}">−</button>${qty} шт.<button aria-label="Добавить один лист" data-delta="1" data-index="${i}">+</button><button data-delta="0" data-index="${i}">Удалить</button></div></div></div>`).join('')+
    '<p><strong>Итого · '+totals()+'</strong></p><p class="note">Предварительный расчёт. Корзина доступна до перезагрузки. Скачайте список для согласования с поставщиком.</p>'+action('checkout','Оформить заявку')+action('printOffer','Печать / Сохранить PDF','pill outline-dark')+action('exportCart','Скачать расчёт','pill')+action('catalog','Продолжить выбор','pill'))
  for(const b of article.querySelectorAll('[data-delta="1"]')){
    const line=basket[+b.dataset.index]
    b.disabled=line.qty>=(line.v.stock??100000)
  }
  for(const b of article.querySelectorAll('[data-delta]'))b.onclick=()=>{
    const i=+b.dataset.index
    if(+b.dataset.delta===1&&basket[i].qty>=(basket[i].v.stock??100000))return
    if(+b.dataset.delta===0||(basket[i].qty+=Number(b.dataset.delta))<=0)basket.splice(i,1)
    actions.cart()
  }
}
actions.exportCart=()=>{
  const rows=basket.map(({p,v,qty})=>[p.code,p.type,info(v),qty+' × '+money(v.price),money(qty*v.price),v.kg?units(qty*v.kg)+' кг':'Вес не указан'].join(' | '))
  download('data:text/plain;charset=utf-8,'+encodeURIComponent(['Panel · Предварительный расчёт','Без доставки и монтажа. Цены требуют подтверждения.',...rows,'Итого · '+totals()].join('\n\n')),'Panel-расчёт.txt')
}
actions.poly=()=>{
  show('Полиуретановые панели',img('panel-wave','Волна')+'<p>«Волна» · Концепция Panel. Размеры и цена пока не подтверждены. Для предварительного расчёта укажите свои данные.</p>'+action('polyCalc','Рассчитать по своим размерам'))
}
actions.polyCalc=()=>{
  calc()
  $('#modalTitle').textContent='Расчёт рельефных панелей'
  const fields=article.querySelectorAll('input')
  fields[2].value=fields[3].value=''
  fields[2].oninput()
}

// A shared product URL opens the same configurator as a catalog tile.
const directCode=new URLSearchParams(location.search).get('product')
const directProduct=products.find(p=>p.code===directCode)
if(directProduct)product(directProduct.id)
