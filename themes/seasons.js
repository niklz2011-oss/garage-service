(()=>{
 const mode=document.getElementById('seasonMode');
 const key='garage-season-choice';
 const names={
  winter:['Зимний выпуск','Снег, хвоя и холодный свет.','#122740'],
  spring:['Весенний выпуск','Цветущий сад и первая зелень.','#193c32'],
  summer:['Летний выпуск','Солнце, море и дорога вдоль берега.','#123941'],
  autumn:['Осенний выпуск','Медные листья и тёплый свет.','#42252c']
 };
 let selected='auto';
 try{const stored=localStorage.getItem(key);if(stored&&Object.hasOwn(names,stored))selected=stored;}catch{}
 mode.value=selected;
 function update(){
  const current=selected==='auto'?seasonForMonth(Number(today().month)):selected;
  const [name,description,tint]=names[current];
  document.body.dataset.season=current;
  document.getElementById('seasonName').textContent=name;
  document.getElementById('seasonDescription').textContent=description;
  document.querySelector('meta[name="theme-color"]').content=tint;
 }
 mode.addEventListener('change',()=>{
  if(mode.value!=='auto'&&!Object.hasOwn(names,mode.value))return;
  selected=mode.value;
  try{localStorage.setItem(key,selected);}catch{}
  update();
 });
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)update();});
 update();
})();
