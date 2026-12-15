actions.checkout=()=>basket.length?contactForm(false):actions.cart()
actions.callback=()=>contactForm(true)
function contactForm(callback){

  const title=callback?'Обратный звонок':'Оформление заявки'
  show(title,`<form id="checkout" class="${callback?'callback':''}">
  <p>${callback?'Оставьте номер для консультации по материалам и расчёту стоимости.':totals()}</p>
  <small>Демонстрация формы. Используйте вымышленные данные. Контакты не отправляются.</small>
  <label>Имя<input name="name" required maxlength="70" placeholder="Имя для связи"></label>
  <label>Телефон<input type="tel" name="phone" required maxlength="24" placeholder="+7 999 000 00 00"></label>
  <details><summary>Обработка данных</summary><p>Форма работает в режиме предварительного просмотра. Данные не отправляются и не сохраняются.</p></details>
  <label class="agree"><input type="checkbox" name="consent" required>Даю согласие на обработку данных для этой заявки.</label>
  <p class="error" role="alert"></p><button class="pill black" type="submit">${callback?'Заказать звонок':'Отправить заявку'}</button>
  ${callback?'':'<button type="button" class="pill" data-action="cart">Вернуться в корзину</button>'}</form>`)
  const form=$('#checkout')
  form.onsubmit=async e=>{
    e.preventDefault()
    const fields=form.elements,error=form.querySelector('.error')
    const phone=fields.phone.value.replace(/[\s()+-]/g,'').replace(/^8/,'7')
    if(!/^7\d{10}$/.test(phone)){error.textContent='Введите российский номер с +7 или 8 и десятью цифрами.';return}
    show('Проверка пройдена','<p>Демонстрационный режим. Заявка не отправлена, контакты не сохранены.</p>'+action('close','Закрыть'))
  }
}
actions.printOffer=()=>{
  const page=document.createElement('section')
  page.id='offer'
  page.innerHTML='<h1>Panel</h1><h2>Коммерческое предложение</h2><p>'+new Date().toLocaleDateString('ru-RU')+'</p>'+
    basket.map(({p,v,qty})=>'<div class="line">'+img('t'+p.id)+'<div><strong>'+p.code+' · '+p.type+'</strong><p>'+info(v)+'</p>'+qty+' × '+money(v.price)+' = '+money(qty*v.price)+'</div></div>').join('')+
    '<h3>Итого · '+totals()+'</h3><p>Предварительный расчёт без доставки и монтажа. Цены и наличие требуют подтверждения. Не является публичной офертой.</p>'
  document.body.append(page)
  const cleanup=()=>{page.remove();window.removeEventListener('afterprint',cleanup)}
  window.addEventListener('afterprint',cleanup)
  window.print()
}
