'use strict';
function draftService(text){
 const normalized=text.replace(/[\u00a0\u202f]/g,' ');
 const ownDates=[...normalized.matchAll(/(?:дата(?:\s+(?:выполнения|закрытия|то))?)\s*[:№=]?\s*(\d{1,2})[.\/-](\d{1,2})[.\/-](20\d\d)/giu)];
 const allDates=ownDates.length?ownDates:[...normalized.matchAll(/\b(\d{1,2})[.\/-](\d{1,2})[.\/-](20\d\d)\b/g)];
 const dates=[...new Set(allDates.map(x=>x[3]+'-'+x[2].padStart(2,'0')+'-'+x[1].padStart(2,'0')).filter(dateOK))];
 const km=[...new Set([...normalized.matchAll(/(?:пробег|одометр)[^\d\n]{0,22}(\d(?:[ \t]?\d){0,6})(?!\d)/giu)].map(x=>+x[1].replace(/\s/g,'')).filter(x=>x>=0&&x<=3000000))];
 const tags={
 oil:/моторн\S*\s+масл|замен\S*\s+масла\s+(?:двигателя|двс)|маслян\S*\s+фильтр/iu,
 inspection:/инспекционн\S*\s+сервис|контрольн\S*\s+осмотр/iu,
 air:/воздушн\S*\s+фильтр|фильтр\s+воздушн/iu,
 cabin:/салонн\S*\s+фильтр|фильтр\s+салона/iu,
 fuel:/топливн\S*\s+фильтр|фильтр\s+топливн/iu,
 brake:/тормозн\S*\s+жидкост/iu,
 spark:/свеч\S*\s+зажигания/iu,
 cvt:/жидкост\S*\s+(?:вариатора|cvt)/iu};
 return {date:dates.length===1?dates[0]:'',km:km.length===1?km[0]:null,suspect:/смета|предварительн|коммерческое предложение|рекомендовано|не выполнен/iu.test(normalized),suggested:Object.keys(tags).filter(k=>tags[k].test(normalized))};
}
