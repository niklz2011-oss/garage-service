(()=>{
 const byId=id=>document.getElementById(id);
 const mode=byId('seasonMode'), photo=byId('seasonPhoto'), reset=byId('resetSeasonPhoto'), status=byId('seasonPhotoStatus');
 const mast=document.querySelector('.seasonMast'), modeKey='garage-season-choice';
 const photoKey=season=>'garage-season-photo-v1-'+season;
 const presets={
  winter:['Зимний выпуск','Ели в снежном лесу.','#122740','Зима'],
  spring:['Весенний выпуск','Цветущая вишня.','#193c32','Весна'],
  summer:['Летний выпуск','Белый песок и пальмы на Сейшелах.','#123941','Лето'],
  autumn:['Осенний выпуск','Золотой лес.','#42252c','Осень']
 };
 const known=s=>Object.hasOwn(presets,s);
 const valid=p=>typeof p==='string'&&p.length<=200000&&/^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(p);
 let selected='auto', current;
 try{const stored=localStorage.getItem(modeKey);if(known(stored))selected=stored;}catch{}
 mode.value=selected;
 function update(){
  current=selected==='auto'?seasonForMonth(Number(today().month)):selected;
  const [name,description,tint,label]=presets[current];
  let local=null;
  try{local=localStorage.getItem(photoKey(current));}catch{}
  const custom=valid(local);
  if(custom)mast.style.setProperty('--local-season-art','url("'+local+'")');
  else mast.style.removeProperty('--local-season-art');
  document.body.dataset.season=current;
  byId('seasonName').textContent=name;
  byId('seasonDescription').textContent=custom?'Твоё фото на сезон.':description;
  byId('seasonPhotoLabel').firstChild.textContent='Своё фото · '+label;
  document.querySelector('meta[name="theme-color"]').content=tint;
  reset.hidden=!custom;
 }
 mode.addEventListener('change',()=>{
  if(mode.value!=='auto'&&!known(mode.value))return;
  selected=mode.value;
  try{localStorage.setItem(modeKey,selected);}catch{}
  status.textContent='';update();
 });
 photo.addEventListener('change',async ()=>{
  const f=photo.files[0], season=current;if(!f)return;
  photo.disabled=true;status.textContent='Подготавливаю фото…';
  try{
   const compressed=await loadCarPhoto(f);if(!valid(compressed))throw Error('Не удалось подготовить этот формат.');
   try{localStorage.setItem(photoKey(season),compressed);}catch{throw Error('Не хватило места в браузере. Убери ненужный фон или выбери другой снимок.');}
   update();status.textContent='Свой фон сохранён: '+presets[season][3]+'.';
  }catch(e){status.textContent=e.message||'Фото не открылось. Попробуй JPEG или PNG.';}
  finally{photo.disabled=false;photo.value='';}
 });
 reset.addEventListener('click',()=>{
  try{localStorage.removeItem(photoKey(current));update();status.textContent='Стандартный фон восстановлен.';}
  catch{status.textContent='Не удалось изменить фон.';}
 });
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)update();});
 update();
})();
