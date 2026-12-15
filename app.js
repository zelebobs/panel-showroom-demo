const $ = s => document.querySelector(s)
const icons = {
  bag:'M4 7h16l1 14H3L4 7M8 9V6a4 4 0 0 1 8 0v3',
  down:'M5 9l7 7 7-7', up:'M5 19 19 5M6 5h13v13',
  heart:'M12 21 3.5 12.5C-2 6 6 0 12 6.4 18 0 26 6 20.5 12.5Z',
  search:'M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0M16 16l6 6',
  left:'M21 12H3m8-8-8 8 8 8',right:'M3 12h18m-8-8 8 8-8 8',
  close:'M5 5l14 14M19 5 5 19', menu:'M2 7h20M2 17h20'
}
const icon = k => `<svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[k]}"/></svg>`
document.querySelectorAll('[data-icon]').forEach(i => i.innerHTML=icon(i.dataset.icon))
const slides = [
  ['panel-room','Стеновые панели','Гладкие листы для отделки стен. Выберите фактуру и сравните её с образцом в интерьере.'],
  [43,'Рифлёные панели','Вертикальные линии создают рельеф. Боковая подсветка подчёркивает глубину рисунка.'],
  [45,'Стеклянные блоки','Светопрозрачные перегородки помогают разделить пространство и сохранить естественный свет.'],
  [44,'Монтажные профили','Профили оформляют углы, края и стыки панелей. При выборе учитывайте толщину листа.'],
  ['panel-wave','Полиуретановые панели','Коллекция в разработке']
]
const src = id => 'assets/'+id+(String(id).startsWith('panel-')?'.png':'.webp')
const img = (id,alt='') => `<img decoding="async" src="${src(id)}" alt="${alt}">`
let current=0
$('.thumbs').innerHTML=slides.map(([id,name],i)=>`<button data-slide="${i}" aria-label="${name}">${img(id)}</button>`).join('')
slides.slice(1).forEach(([id])=>$('.photos').insertAdjacentHTML('beforeend',img(id)))
function slide(n){
  current=(n+slides.length)%slides.length
  document.querySelectorAll('.photos img').forEach((el,i)=>el.classList.toggle('current',i===current))
  document.querySelectorAll('.thumbs button').forEach((el,i)=>el.classList.toggle('active',i===current))
  const title=slides[current][1]
  $('h1').classList.toggle('longTitle',slides[current][0]==='panel-wave')
  $('h1').setAttribute('aria-label',title)
  $('h1').innerHTML=title.split(' ').map(word=>'<span><strong>'+word+'</strong></span>').join(' ')
  document.querySelectorAll('.thumbs button').forEach((el,i)=>el.setAttribute('aria-pressed',i===current))
  $('#number').textContent='0'+(current+1)
  $('.track div').style.width=(current+1)*100/slides.length+'%'
  $('#explore').firstChild.textContent=current?'О материале ':'Смотреть каталог '
  $('#point').hidden=current!==0
  $('#point').title='Рифлёные панели'
}
$('#slideTotal').textContent=String(slides.length).padStart(2,'0')
slide(0)
$('#prev').onclick=()=>slide(current-1)
$('#next').onclick=()=>slide(current+1)
let start
$('.hero').ontouchstart=e=>start=e.touches[0]
$('.hero').ontouchend=e=>{
  const dx=start.clientX-e.changedTouches[0].clientX
  if(Math.abs(dx)>60 && Math.abs(start.clientY-e.changedTouches[0].clientY)<50) slide(current+Math.sign(dx))
}
const dialog=$('dialog'), article=$('article')
function show(title,html){
  dialog.classList.remove('closing')
  article.innerHTML='<h2 id="modalTitle">'+title+'</h2>'+html
  dialog.setAttribute('aria-labelledby','modalTitle')
  if(!dialog.open) dialog.showModal()
  dialog.scrollTop=0
  $('.close').focus({preventScroll:true})
}
async function closeDialog(){
  if(!dialog.open||dialog.classList.contains('closing'))return
  dialog.classList.add('closing')
  const transitions=dialog.getAnimations()
  if(transitions.length)await Promise.allSettled(transitions.map(animation=>animation.finished))
  if(!dialog.classList.contains('closing'))return
  dialog.close()
  dialog.classList.remove('closing')
}
dialog.oncancel=e=>{e.preventDefault();closeDialog()}
dialog.onclick=e=>{if(e.target===dialog)closeDialog()}
const action=(id,label,style='black pill')=>`<button class="${style}" data-action="${id}">${label}</button>`
async function go(id){
  if(dialog.open)await closeDialog()
  $(id).scrollIntoView()
}
function material(i){
  if(slides[i][0]==='panel-wave')return actions.poly()
  const [id,name,desc]=slides[i]
  show(name,img(id,name)+'<p>'+desc+'</p>'+(i===0?action('catalog','Каталог текстур'):action('materials','Все материалы')))
}
$('#explore').onclick=()=>current?material(current):go('#catalog')
$('#point').onclick=()=>go('#studio')
const key='panel.favorites.v1'
let remember=false,saved=new Set()
try{
  const raw=localStorage.getItem(key)
  if(raw!==null){
    const ids=JSON.parse(raw)
    saved=new Set(products.filter(p=>ids.includes(p.id)).map(p=>p.id))
    remember=true
  }
}catch{}
function persist(){
  try{
    if(remember)localStorage.setItem(key,JSON.stringify([...saved]))
    else localStorage.removeItem(key)
    return true
  }catch{return false}
}
const types=['Все','Дерево','Камень','Металл','Ткань','Кожа','Цвет']
let filter='Все',limit=12
const sorted=[...products].sort((a,b)=>(a.id%8-b.id%8)||types.indexOf(a.type)-types.indexOf(b.type))
const cards=list=>list.map(({type,code,id})=>`<div class="card">
<button class="tile" data-product="${id}"><div><img loading="lazy" src="${src('t'+id)}" alt=""><canvas class="preview" data-room-preview="${id}" aria-hidden="true"></canvas></div>${code}<small>${type}</small><span class="from">от ${Math.min(...configurations[products.find(p=>p.id===id).group].map(v=>v.price)).toLocaleString('ru-RU')} ₽ / лист</span></button>
<button aria-label="Избранное ${code}" aria-pressed="${saved.has(id)}" class="fav ${saved.has(id)?'chosen':''}" data-save="${id}">${icon('heart')}</button></div>`).join('')
function render(){
  const q=$('#query').value.toUpperCase().replace(/\s/g,'').replace('АР','AP')
  const list=sorted.filter(p=>(filter==='Все'||filter===p.type)&&p.code.toUpperCase().includes(q))
  $('sup').textContent=list.length
  $('.filters').innerHTML=types.map(t=>`<button class="${t===filter?'active':''}" data-type="${t}">${t}</button>`).join('')
  const previous=new Map([...document.querySelectorAll('#catalog .card')].map(el=>[el.firstElementChild.dataset.product,el.getBoundingClientRect()]))
  $('#catalog .grid').innerHTML=cards(list.slice(0,limit))||action('reset','Сбросить фильтры · ничего не найдено')
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches){
    document.querySelectorAll('#catalog .card').forEach(el=>{
      const from=previous.get(el.firstElementChild.dataset.product)
      if(!from)return
      const to=el.getBoundingClientRect()
      el.style.animation='none'
      el.animate([{transform:'translate('+(from.x-to.x)+'px,'+(from.y-to.y)+'px)'},{transform:'none'}],{duration:480,easing:'cubic-bezier(.2,.8,.2,1)'})
    })
  }
  $('#more').hidden=list.length<=limit
  $('#badge').textContent=saved.size||''
}
$('#more').onclick=()=>{limit+=12;render()}
$('#query').oninput=()=>{limit=12;render()}
render()
const rooms=[[68,'Гостиная'],[69,'Холл'],[75,'Столовая'],[76,'Гардеробная']]
$('.gallery').innerHTML=rooms.map(([id,name],i)=>`<button data-room="${i}"><img loading="lazy" decoding="async" src="${src(id)}" alt="${name}"><span>${name}<i>${icon("up")}</i></span></button>`).join('')
function calc(){
  show('Расчёт панелей',`<p>Одна прямоугольная стена, вертикальная укладка. Укажите размеры в миллиметрах.</p>
  ${['Ширина стены','Высота стены','Ширина панели','Высота панели'].map((name,i)=>`<label>${name}<input type="number" min="1" max="100000" required value="${[4000,2700,1220,2800][i]}"></label>`).join('')}
  <label>Цена за лист, ₽<input type="number" placeholder="по желанию" min="0" step="0.01"></label><output></output><p>Предварительный расчёт без вычета проёмов, запаса и повторного использования обрезков. Размеры листа указаны для примера.</p>`)
  const fields=[...article.querySelectorAll('input')]
  function update(){
    const [w,h,a,b,price]=fields.map(el=>el.valueAsNumber)
    $('output').textContent=fields.every(el=>el.validity.valid)?
      (w*h/1e6).toLocaleString('ru-RU')+' м² · '+Math.ceil(w/a)*Math.ceil(h/b)+' шт.'+(Number.isFinite(price)?' · '+(price*Math.ceil(w/a)*Math.ceil(h/b)).toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽':''):'Укажите целые размеры от 1 до 100 000 мм'
  }
  fields.forEach(el=>el.oninput=update)
  update()
}
const actions={
  close:closeDialog,calc,
  studio:()=>go('#studio'),catalog:()=>go('#catalog'),ideas:()=>go('#ideas'),
  search:async()=>{actions.reset();await go('#catalog');$('#query').focus({preventScroll:true})},
  reset:()=>{filter='Все';$('#query').value='';limit=12;render()},
  materials:()=>show('Материалы',slides.map(([id,name],i)=>`<button class="link" data-material="${i}">${img(id)}${name}<i>${icon('up')}</i></button>`).join('')),
  mount:()=>show('Подготовка к монтажу','<p>1. Замерьте стену в нескольких точках. Отметьте проёмы, углы и розетки на схеме.</p><p>2. Разложите панели по рисунку и согласуйте расположение стыков. Уточните толщину листа и тип профиля.</p><p>3. Проверьте ровность и состояние основания. Способ крепления, подготовку поверхности и зазоры выбирайте по инструкции производителя конкретной панели.</p>'+action('calc','Рассчитать количество')),
  saved:()=>show('Избранное',(saved.size?'<div class="grid">'+cards(products.filter(p=>saved.has(p.id)))+'</div>':'<p>Нажмите на сердце рядом с текстурой, чтобы добавить её сюда.</p>'+action('catalog','К текстурам'))+action('cookies',remember?'Настройки сохранения':'Сохранять между посещениями','pill')),
  privacy:()=>show('Политика конфиденциальности',`<p>Демонстрационная версия Panel. Контакты из форм не сохраняются и не отправляются. Поиск, фотографии комнат, расчёты и выбор текстур обрабатываются в браузере. Загруженное фото не передаётся на сервер и доступно до удаления или перезагрузки страницы. Аналитика и реклама не подключены.</p><p>По вашему выбору браузер хранит номера избранных образцов на устройстве до отключения сохранения или очистки данных сайта. Сайт не отправляет этот список на сервер.</p><p>При открытии сайта браузер запрашивает страницы и изображения у хостинга.</p>`+action('cookies','Настройки cookie')),
  cookies:()=>show('Cookie и хранение данных',`<p>Сайт не устанавливает cookie и не использует счётчики. По умолчанию избранное исчезает при перезагрузке.</p><p>Можно разрешить хранение номеров образцов в localStorage этого браузера (ключ panel.favorites.v1) до отключения. Отключение удалит сохранённый список с устройства, оставив его в открытой вкладке до перезагрузки.</p><p>Сохранение ${remember?'включено':'выключено'}.</p>`+action('allow','Разрешить сохранение')+action('deny','Не сохранять','pill')),
  terms:()=>show('Условия использования','<p>Демонстрационный каталог Panel. Заявки тестовые, оплата недоступна. Сведения и расчёты носят справочный характер и не являются публичной офертой.</p><p>Визуализации в карточках и коллекции «Волна» созданы для Panel. Права на сторонние фотографии и образцы принадлежат их правообладателям. Цвет и масштаб рисунка на экране могут отличаться от оригинала.</p>')
}
document.addEventListener('click',e=>{
  const button=e.target.closest('button')
  if(!button)return
  const d=button.dataset
  if(d.action==='allow'||d.action==='deny'){
    const old=remember
    remember=d.action==='allow'
    if(persist())closeDialog()
    else{remember=old;show('Хранилище недоступно','Проверьте настройки браузера.')}
  }else if(d.action)actions[d.action]()
  if(d.slide)slide(+d.slide)
  if(d.room)openRoom(+d.room)
  if(d.material)material(+d.material)
  if(d.type){filter=d.type;limit=12;render()}
  if(d.try)tryPanel(+d.try)
  if(d.product)product(+d.product)
  if(d.save){
    const id=+d.save
    saved.has(id)?saved.delete(id):saved.add(id)
    if(remember&&!persist()){remember=false;actions.cookies()}
    else if(button.closest('.quizResults'))button.setAttribute('aria-pressed',saved.has(id))
    else if(button.closest('article .grid'))actions.saved()
    else if(button.closest('.detail'))updateHeart(button,id)
    document.querySelectorAll('.fav[data-save="'+id+'"]').forEach(el=>{
      el.classList.toggle('chosen',saved.has(id))
      el.setAttribute('aria-pressed',saved.has(id))
    })
    $('#badge').textContent=saved.size||''
  }
})
