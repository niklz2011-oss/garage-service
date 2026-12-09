'use strict';
const vinOK=x=>typeof x==='string'&&/^[A-HJ-NPR-Z0-9]{17}$/.test(x);
function parseVehicleDoc(raw){
 const text=raw.replace(/\r/g,'').replace(/[\u00a0\u202f]/g,' ');
 const filter=s=>s.trim().replace(/^[\s:().-]+|[\s:().-]+$/g,'').slice(0,90);
 function field(re){const m=text.match(re);if(!m)return ''; const v=filter(m[1]);return /^[\p{L}\d ./_()+-]{2,90}$/u.test(v)&&!/регистрац|владел|собствен|адрес|идентификац|год выпуска|масса|категори|^тип\s/i.test(v)?v:'';}
 const vins=[...new Set([...text.toUpperCase().matchAll(/(?:^|[^A-Z0-9А-Я])([A-HJ-NPR-Z0-9]{17})(?![A-Z0-9А-Я])/g)].map(x=>x[1]))];
 const explicit=text.toUpperCase().match(/\bVIN\)?[ \t:=]*(?:\n[ \t]*)?([A-HJ-NPR-Z0-9]{17})(?![A-Z0-9])/);
 const years=[...new Set([...text.matchAll(/год\s+(?:выпуска|изготовления)(?:\s+тс)?[\t :]*\n?[\t ]*((?:19|20)\d{2})\b/giu)].map(x=>x[1]))];
 const combined=field(/(?:^|\n)\s*марка\s*(?:,|и(?:\s*\(или\))?|\/)\s*модель(?:\s+тс)?\s*[:=-]?\s*([^\n]+)/iu);
 const brand=field(/(?:^|\n)[ \t]*марка[ \t]*[:= -]*([^\n]+)/iu);
 const model=field(/(?:^|\n)[ \t]*модель[ \t]*[:= -]*([^\n]+)/iu);
 return {vin:explicit?.[1]??(vins.length===1?vins[0]:''),model:combined||[brand,model].filter(Boolean).join(' ').slice(0,90),year:years.length===1?years[0]:''};
}
function seasonForMonth(m){return m===12||m<=2?'winter':m<=5?'spring':m<=8?'summer':'autumn'}
