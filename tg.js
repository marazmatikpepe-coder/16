const K=window.K,{$,el}=K,d=$('#dlg'),mouse=matchMedia('(pointer:fine)');
const clamp=(v,max)=>Math.max(8,Math.min(v,max-8));
// меню чата открывается у курсора
$('#list').addEventListener('contextmenu',e=>{
  if(!mouse.matches||!d.open)return;
  d.classList.add('ctx');
  d.style.left=clamp(e.clientX,innerWidth-d.offsetWidth)+'px';
  d.style.top=clamp(e.clientY,innerHeight-d.offsetHeight)+'px';
});
d.addEventListener('close',()=>{d.classList.remove('ctx');d.style.left=d.style.top=''});
d.addEventListener('pointerdown',e=>{const r=d.getBoundingClientRect();if(d.classList.contains('ctx')&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close()});
// меню сообщения тоже у курсора
$('#msgs').addEventListener('contextmenu',e=>{
  if(!mouse.matches)return;
  const m=$('#menu');m.style.setProperty('--x',clamp(e.clientX,innerWidth-270)+'px');m.style.setProperty('--y',clamp(e.clientY,innerHeight-470)+'px');
});
// круглая кнопка: канал, группа, новое сообщение
const fab=$('.fab'),create=fab.onclick,pop=el('div','pop');pop.hidden=true;document.body.append(pop);
const pick=i=>{create();d.querySelectorAll('button')[i].click()};
for(const [icon,name,f] of [['send','Создать канал',()=>pick(1)],['smile','Создать группу',()=>pick(0)],['edit','Новое сообщение',()=>$('#q').focus()]]){
  const b=el('button','');b.innerHTML=window.icon(icon)+'<span>'+name+'</span>';b.onclick=()=>{pop.hidden=true;f()};pop.append(b)}
fab.onclick=()=>{pop.hidden=!pop.hidden;if(pop.hidden)return;const r=fab.getBoundingClientRect();pop.style.left=clamp(r.right-pop.offsetWidth,innerWidth-pop.offsetWidth)+'px';pop.style.top=r.top-pop.offsetHeight-10+'px'};
addEventListener('pointerdown',e=>{if(!pop.contains(e.target)&&!fab.contains(e.target))pop.hidden=true});
