'use strict';
let photo='',photoCar='',running=false,found=[],loadOcr,scanRevision=0;
const scan=el('scan'),out=el('scanStatus'),preview=el('scanPreview'),scanBody=el('scanDocBody');
function cleanScan(){scanRevision++;photo='';photoCar='';found=[];scan.reset();out.textContent='';preview.removeAttribute('src');preview.hidden=true;el('scanResults').hidden=true;}
el('cars').addEventListener('click',e=>{if(e.target.dataset.car)cleanScan()});
function resizeImage(file,max=1850){return new Promise((resolve,reject)=>{const ref=URL.createObjectURL(file),img=new Image();img.onload=()=>{try{const scale=Math.min(1,max/Math.max(img.naturalWidth,img.naturalHeight)),canvas=document.createElement('canvas');canvas.width=Math.round(img.naturalWidth*scale);canvas.height=Math.round(img.naturalHeight*scale);const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);resolve(canvas.toDataURL('image/jpeg',.76))}catch(e){reject(e)}finally{URL.revokeObjectURL(ref)}};img.onerror=()=>{URL.revokeObjectURL(ref);reject(new Error('Формат не поддерживается'))};img.src=ref})}
function applyText(value){const d=draftService(value),f=scan.elements;
 if(!f.date.value)f.date.value=d.date;if(!f.km.value&&d.km!=null)f.km.value=d.km;
 found=d.suggested;f.review.checked=false;f.executed.checked=false;
 el('scanWorks').innerHTML=data().rules.map(r=>'<label class="scanOption"><input type="checkbox" name="works" value="'+esc(r.id)+'">'+esc(r.kind+' · '+r.name)+(found.includes(r.id)?' <small>возможно в документе</small>':'')+'</label>').join('');
 el('scanResults').hidden=false;
 out.textContent=d.suspect?'В тексте есть признаки сметы или рекомендаций. Не отмечай работы выполненными без подтверждения.':'Проверь дату и пробег. Отметь только фактически выполненные работы.';
}
el('scanPhoto').onchange=async e=>{
 const f=e.target.files[0]; if(!f)return; cleanScan();const rev=scanRevision;
 if(f.size>18000000){out.textContent='Фото больше 18 МБ. Сделай отдельный снимок страницы.';return;}
 photoCar=car; try{const jpg=await resizeImage(f);if(rev!==scanRevision)return;photo=jpg;preview.src=photo;preview.hidden=false;out.textContent='Фото готово к распознаванию.';}catch{if(rev===scanRevision)out.textContent='Не удалось открыть фото. Попробуй JPEG или скриншот.';}
};
function script(url){return new Promise((resolve,reject)=>{const n=document.createElement('script');n.src=url;n.onload=resolve;n.onerror=reject;document.head.append(n)})}
el('readPhoto').onclick=async()=>{
 if(running)return;if(!photo){out.textContent='Сначала выбери фото.';return;}
 const rev=scanRevision, input=photo;let worker;running=true;out.textContent='Загружаю распознавание на устройство…';
 try{
  loadOcr??=script('./ocr/tesseract.min.js').catch(e=>{loadOcr=null;throw e});
  await loadOcr;
  const base=new URL('./ocr/',location.href);
  worker=await Tesseract.createWorker('rus+eng',1,{workerPath:new URL('worker.min.js',base).href,corePath:new URL('tesseract-core-lstm.wasm.js',base).href,langPath:base.href,workerBlobURL:false,logger:m=>{if(rev===scanRevision&&m.status==='recognizing text')out.textContent='Распознаю на устройстве: '+Math.round(m.progress*100)+'%';}});
  const {data:ans}=await worker.recognize(input);
  if(rev!==scanRevision||photoCar!==car)return;
  scan.elements.raw.value=ans.text.trim().slice(0,18000);applyText(scan.elements.raw.value);
  if(!ans.text.trim())out.textContent='Не удалось прочитать текст. Сними страницу ровно и при хорошем свете или введи данные вручную.';
 }catch{if(rev===scanRevision){applyText(scan.elements.raw.value);out.textContent='Автораспознавание не сработало. Можно вставить текст с фото или заполнить поля вручную.';}}
 finally{if(worker)await worker.terminate().catch(()=>{});running=false;}
};
el('scanText').onclick=()=>{photoCar||=car;applyText(scan.elements.raw.value)};

function renderDocuments(){const c=data(),docs=c.docs||[];scanBody.innerHTML=docs.length?docs.map((d,i)=>'<details><summary>'+dt(d.date)+(d.km!=null?' · '+fmt(d.km)+' км':'')+' · '+esc(d.num||'Без номера')+'</summary><p>'+ (d.applied?'В историю внесены: '+esc(d.works.map(k=>c.rules.find(r=>r.id===k)?.name||k).join(', ')):'Сохранено только в архив; сроки не изменены.')+'</p><pre class="scanText">'+esc(d.raw)+'</pre>'+(d.photo?'<button type="button" data-photo="'+i+'">Показать фото</button><img class="savedPhoto" alt="Снимок заказ-наряда" hidden>':'')+'</details>').join(''):'<p>Сохранённых документов пока нет.</p>'}
scanBody.onclick=e=>{const i=e.target.dataset.photo;if(i==null)return;const d=data().docs?.[Number(i)];if(d&&validDocument(d)){const img=e.target.nextElementSibling;img.src=d.photo;img.hidden=!img.hidden}};
scan.onsubmit=e=>{e.preventDefault();if(running){out.textContent='Дождись завершения распознавания.';return;}const f=scan.elements,c=data(),applied=f.executed.checked,km=N(f.km.value),date=f.date.value,num=f.num.value.trim(),raw=f.raw.value.trim(),works=[...new FormData(scan).getAll('works')];
 if(!f.review.checked||!dateOK(date)||date>now()||km!==null&&(!Number.isInteger(km)||km<0||km>3000000)){out.textContent='Подтверди проверку, укажи фактическую дату и, если известен, целый пробег.';return;}
 if(!photo&&!raw&&!num&&!works.length){out.textContent='Добавь фото, текст, номер или работы.';return;}
 if(photo&&photoCar!==car){out.textContent='Сначала выбери фото для текущей машины.';return;}
 if(applied&&(!works.length||km==null)){out.textContent='Чтобы обновить сроки, укажи пробег и отметь выполненные работы.';return;}
 if(c.docs?.some(d=>(num&&d.num.toLowerCase()===num.toLowerCase())||d.date===date&&d.km===km&&(photo&&d.photo===photo||raw&&d.raw===raw||works.length&&d.works.slice().sort().join('|')===works.slice().sort().join('|')))){out.textContent='Похоже, этот документ уже сохранён.';return;}
 const entry={date,km,num,raw,works,applied,photo:f.keep.checked?photo:''};
 if(!validDocument(entry)){out.textContent='Документ слишком большой для хранения. Сними галочку «Хранить фото», чтобы сохранить текст.';return;}
 if((c.docs?.length||0)>=60){out.textContent='Достигнут лимит документов. Сохрани резервную копию.';return;}
 const old=JSON.stringify(db);(c.docs??=[]).unshift(entry);
 if(applied){for(const id of works)if(c.rules.some(r=>r.id===id)&&!c.hist.some(h=>h.id===id&&h.date===date&&h.km===km))c.hist.push({id,date,km,note:('Заказ-наряд '+num).slice(0,160)});if(!c.odo||date>=c.odo.date&&km>=c.odo.km)c.odo={date,km};}
 try{localStorage.setItem(KEY,JSON.stringify(db));}catch{db=JSON.parse(old);out.textContent='Не хватило места в браузере. Сними галочку «Хранить фото» и попробуй снова.';return;}
 cleanScan();render();renderDocuments();out.textContent=applied?'Сохранено. Сроки пересчитаны только для подтверждённых операций с заданными интервалами.':'Документ сохранён. Сроки не изменились.';
};
el('cars').addEventListener('click',renderDocuments);el('import').addEventListener('change',()=>setTimeout(renderDocuments,600));renderDocuments();
