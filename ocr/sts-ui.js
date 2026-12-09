'use strict';
const stsInput=el('stsPhoto'),stsStatus=el('stsStatus'),vehicleForm=el('vehicle');
let stsRunning=false;
stsInput.onchange=async()=>{
 const file=stsInput.files[0],current=car,mode=vehicleForm.dataset.mode;
 stsInput.value='';
 if(!file||stsRunning)return;
 if(file.size>18000000){stsStatus.textContent='Фото больше 18 МБ. Сделай отдельный снимок лицевой стороны.';return;}
 stsStatus.textContent='Распознаю фото на устройстве…';
 stsRunning=true;let worker;
 try{
  const jpg=await resizeImage(file);
  loadOcr??=script('./ocr/tesseract.min.js').catch(e=>{loadOcr=null;throw e});
  await loadOcr;
  const b=new URL('./ocr/',location.href);
  worker=await Tesseract.createWorker('rus+eng',1,{workerPath:new URL('worker.min.js',b).href,corePath:new URL('tesseract-core-lstm.wasm.js',b).href,langPath:b.href,workerBlobURL:false});
  const answer=await worker.recognize(jpg);
  if(car!==current||vehicleForm.dataset.mode!==mode){stsStatus.textContent='Карточка изменилась. Открой нужную и повтори.';return;}
  const f=vehicleForm.elements,p=parseVehicleDoc(answer.data.text);
  if(mode==='edit'&&data().profile.vin&&p.vin&&p.vin!==data().profile.vin){stsStatus.textContent='VIN на фото не совпадает с карточкой. Для другой машины нажми «Добавить автомобиль».';return;}
  for(const k of ['model','vin','year'])if(p[k])f[k].value=p[k];
  stsStatus.textContent=Object.values(p).some(Boolean)?'Заполнила только распознанные поля. Сверь их с СТС и нажми «Сохранить карточку».':'Не нашла нужные поля. Заполни вручную или попробуй более чёткое фото лицевой стороны.';
 }catch{stsStatus.textContent='Не удалось прочитать СТС. Попробуй JPEG, скриншот или ручной ввод.';}
 finally{if(worker)await worker.terminate().catch(()=>{});stsRunning=false;}
};
el('garageNav').addEventListener('click',e=>{const a=e.target.closest('a');if(a?.hash==='#cards')el('profileBox').open=true;});
