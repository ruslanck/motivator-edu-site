'use strict';
const byId=id=>document.getElementById(id);
const catalogRoot=new URL(document.querySelector('link[rel=canonical]').href).pathname;
const siteRoot=catalogRoot.replace(/catalog\/$/,'');
const pageSlug=value=>str(value).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const anonymousUniversity='Организатор набора не раскрывает название вуза';
const state={tab:'programs',query:'',filters:{},sort:'default',visible:18,data:null,error:false};
const num=new Intl.NumberFormat('ru-RU');
const dateFmt=new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});
const chinaDateFmt=new Intl.DateTimeFormat('en-CA',{year:'numeric',month:'2-digit',day:'2-digit',timeZone:'Asia/Shanghai'});
const archiveLabels={archive:'Архив',other:'Без пометки «Архив»'};
const archiveNotices={closed:'Приём заявок закрыт',deadline:'Срок подачи прошёл',archived:'Архивный набор'};
const collator=new Intl.Collator('ru',{numeric:true,sensitivity:'base'});
const terms={
  degree:{'bachelor':'Бакалавриат','bachelors':'Бакалавриат','undergraduate':'Бакалавриат','master':'Магистратура','masters':'Магистратура','phd':'Докторантура','doctoral':'Докторантура','doctor':'Докторантура','non-degree':'Без присвоения степени','non degree':'Без присвоения степени','foundation':'Подготовительная программа'},
  language:{'english':'Английский','chinese':'Китайский','mandarin':'Китайский','chinese-english bilingual':'Китайский и английский','chinese and english':'Китайский и английский','english and chinese':'Английский и китайский','bilingual':'Двуязычное обучение'}
};
const names={subject:'Направление',city:'Город',province:'Провинция',programType:'Тип программы',language:'Язык обучения',intake:'Набор',scholarship:'Тип стипендии',period:'Период оплаты',limit:'Цена до, CNY'};
function str(value){return typeof value==='string'?value.trim():typeof value==='number'?String(value):''}
function clean(s){return str(s).toLowerCase().replace(/ё/g,'е').normalize('NFKC').replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
function esc(value){return str(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])}
function icon(name){return '<svg aria-hidden="true"><use href="#i-'+name+'"/></svg>'}
function safeUrl(value){try{
 const u=new URL(str(value));const host=u.hostname.toLowerCase().replace(/\.$/,'');
 return u.protocol==='https:'&&!u.username&&!u.password&&!/(^|\.)(?:studyinchinaglobal\.com|jodaedu\.com)$/.test(host)?u.href:''
}catch{return ''}}
function officialLink(href,label,cls=''){const url=safeUrl(href);return url?'<a'+(cls?' class="'+cls+'"':'')+' href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(label)+'</a>':''}
function scgId(p){return [p.scgId,p.id].map(str).find(v=>/^\d+$/.test(v))||''}
function sourceBadge(p){const id=scgId(p);return id?'<span class="source-id" aria-label="Идентификатор '+esc(id)+'">ID: '+esc(id)+'</span>':''}
function translate(k,value){const s=str(value); if(k==='intake')return s.replace(/\bSpring\b/gi,'весна').replace(/\b(Fall|Autumn)\b/gi,'осень').replace(/\bSummer\b/gi,'лето').replace(/\bWinter\b/gi,'зима');if(k==='scholarship')return s.replace(/^type\s+/i,'Тип ');return terms[k]?.[s.toLowerCase()]||s}
function number(v){if(v==null||str(v)==='')return null;const p=str(v).replace(/[\s,]/g,'');const n=Number(p);return Number.isFinite(n)&&n>=0?n:null}
function displayDate(s){if(!s)return '';const time=Date.parse(s);return Number.isFinite(time)?dateFmt.format(time):str(s)}
function todayInChina(now=new Date()){
 const parts=Object.fromEntries(chinaDateFmt.formatToParts(now).map(({type,value})=>[type,value]));
 return parts.year+'-'+parts.month+'-'+parts.day
}
function deadlineRank(day){
 if(!/^\d{4}-\d{2}-\d{2}$/.test(day))return Infinity;
 const ms=Date.parse(day);
 return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===day?ms:Infinity
}
function archiveStatus(p,today=todayInChina()){
 const explicit=str(p.admissionStatus).toLowerCase();
 if(explicit==='closed'||p.closed===true)return 'closed';
 if(p.deadline&&(p.deadlineMs??deadlineRank(p.deadline))!==Infinity&&p.deadline<today)return 'deadline';
 return explicit==='archived'||p.archived===true?'archived':''
}
function archiveBadge(status){return status?'<span class="tag archive-tag">Архив</span>':''}
const trustLabels={confirmed:{short:'Подтверждено',label:'Подтверждено источником Study in China Global'},derived:{short:'Расчёт',label:'Расчёт или пояснение каталога на основе данных источника'},reference:{short:'Справочно',label:'Справочная информация каталога, не подтверждение источника'},missing:{short:'Не указано',label:'Не указано в источнике'},check:{short:'Проверить',label:'Требует проверки в вузе'}};
function trustStatus(p,key){return str(p?.trust?.[key])||'missing'}
function trustBadge(status){const t=trustLabels[status]||trustLabels.missing;return '<span class="trust trust--'+esc(status||'missing')+'" title="'+esc(t.label)+'">'+esc(t.short)+'</span>'}
function verificationBadge(p){
 const t=p?.trust||{};if(!Object.keys(t).length)return '';
 const checked=state.data?.verificationMeta?.checkedAt;
 if(Object.values(t).includes('check'))return '<span class="trust trust--check" title="В карточке есть параметры, требующие проверки">Проверить</span>';
 return '<span class="trust trust--confirmed" title="Данные сверены с Study in China Global'+(checked?' на '+esc(checked):'')+'">Проверено</span>';
}
function verificationPanel(p){
 const t=p?.trust||{};const count={};for(const s of Object.values(t))count[s]=(count[s]||0)+1;
 const meta=state.data?.verificationMeta||{};
 const parts=['confirmed','derived','reference','missing','check'].filter(s=>count[s]).map(s=>'<span class="trust trust--'+s+'">'+esc(trustLabels[s].short)+'</span> '+count[s]);
 const checkedOn=meta.checkedAt?esc(displayDate(meta.checkedAt).replace(/\.$/,'')):'';
 return '<section class="trust-panel" aria-label="Достоверность данных"><h3>Достоверность данных</h3>'+
  '<p>Параметры карточки сверены с источником Study in China Global'+(checkedOn?' на '+checkedOn:'')+'.</p>'+
  (parts.length?'<p class="trust-summary">'+parts.join(' · ')+'</p>':'')+
  '<p class="trust-note">Русскоязычные названия — перевод оригинала. Значение «Не указано» означает, что источник не приводит условие: каталог не дополняет его предположениями.</p></section>';
}
function unit(v){return ({year:'в год',annual:'в год','per year':'в год','/year':'в год','/ year':'в год',semester:'за семестр','per semester':'за семестр','/semester':'за семестр','/ semester':'за семестр',month:'в месяц','per month':'в месяц','/month':'в месяц','год':'в год','семестр':'за семестр','месяц':'в месяц','программа':'за программу',program:'за программу','one-time':'разово',once:'разово'}[str(v).toLowerCase()]||str(v)).replace(/^(?:CNY|RMB)\s*/i,'')}
function normalize(p,i,tab){const isUni=tab==='universities';const original=str(isUni?p.name:p.title);const translated=str(isUni?p.nameRu:p.titleRu);const location=str(p.cityRu||p.city);const uni=str(p.universityRu||p.university); const title=translated||original||(isUni?'Университет':'Программа обучения');
 const type=translate('degree',p.programType||p.degree);
 const rawDeadline=str(p.deadline), deadlineMs=deadlineRank(rawDeadline);
 const a={...p,deadline:deadlineMs===Infinity?'':rawDeadline,deadlineMs,programType:type,key:tab+'-'+i,title,original,translated,location,uni,city:location,province:str(p.provinceRu||p.province),degree:translate('degree',p.degree),language:translate('language',p.language),intake:translate('intake',p.intake),scholarship:translate('scholarship',p.scholarship),period:unit(p.tuitionUnit),tuition:number(p.tuitionCny),scholarshipTuition:number(p.scholarshipTuitionCny)};
 a.search=clean([title,original,location,p.city,uni,p.university,a.province,p.province,a.degree,p.degree,a.programType,a.language,p.language,a.intake,p.intake,a.scholarship,p.scholarship,p.deadline,p.id,p.scgId,p.scgCode,p.subject,p.abbreviation,p.duration].join(' '));return a
}
function isUniversity(record){return record?.key?.startsWith('universities-')}
function institutionType(p){return ({school:'Школа',college:'Колледж','business-school':'Бизнес-школа'})[p?.kind]||'Университет'}
let catalogIndex;
function getCatalogIndex(){
 if(!state.data)return null;
 if(catalogIndex?.data===state.data)return catalogIndex;
 const {universities,programs}=state.data;
 const nameMap=new Map(), idMap=new Map(),codeMap=new Map(),byKey=new Map(),routes=new Map(),universityRoutes=new Map(),campusByProgram=new Map(),coursesByCampus=new Map();
 const setUnique=(map,key,row)=>{if(key)map.set(key,map.has(key)&&map.get(key)!==row?null:row)};
 for(const u of universities){
  setUnique(idMap,str(u.id),u);setUnique(codeMap,str(u.scgCode),u);
  setUnique(nameMap,clean(u.original),u);setUnique(nameMap,clean(u.title),u);
  byKey.set(u.key,u);setUnique(routes,legacyUniversityRoute(u),u);coursesByCampus.set(u.key,[]);
 }
 const schoolCounts=new Map();
 for(const u of universities){const s=pageSlug(u.scgCode);schoolCounts.set(s,(schoolCounts.get(s)||0)+1)}
 for(const u of universities){
  const code=str(u.scgCode), legacy=legacyUniversityRoute(u),s=pageSlug(code);
  const suffix=schoolCounts.get(s)>1?'-'+str(u.scgSchoolIds?.[0]||u.id):'';
  const path=siteRoot+'universities/'+s+suffix+'/';
  universityRoutes.set(u.key,path);routes.set(path,u);
  if(routes.get(legacy)===u)routes.set(legacy,u);
  const codeHash='#university/code/'+encodeURIComponent(code).replace(/'/g,'%27');
  if(!routes.has(codeHash))routes.set(codeHash,u)
 }
 for(const p of programs){
  byKey.set(p.key,p);setUnique(routes,programRoute(p),p);
  const numeric=scgId(p);if(numeric)setUnique(routes,'#program/'+numeric,p);
  const names=new Set([p.university,p.universityRu,p.uni].map(clean).map(n=>nameMap.get(n)).filter(Boolean));
  const u=codeMap.get(str(p.universityCode))||idMap.get(str(p.universityId))||(names.size===1?[...names][0]:null);
  if(u){campusByProgram.set(p.key,u);coursesByCampus.get(u.key).push(p)}
 }
 catalogIndex={data:state.data,byKey,routes,universityRoutes,campusByProgram,coursesByCampus};return catalogIndex
}
function campusOf(p){
 return p&&!isUniversity(p)?getCatalogIndex()?.campusByProgram.get(p.key)||null:null
}
function catalogCourses(u){return getCatalogIndex()?.coursesByCampus.get(u.key)||[]}
function subjectAreas(u){
 return (Array.isArray(u.programAreas)?u.programAreas:[]).filter(v=>v&&str(v.titleRu)&&safeUrl(v.url))
}
function legacyUniversityRoute(u){return '#university/'+encodeURIComponent(clean(u.original||u.title).replaceAll(' ','-'))}
function programRoute(p){return siteRoot+'catalog/programs/'+encodeURIComponent(str(p.id)||p.key)+'/'}
function routeOf(p){return isUniversity(p)?getCatalogIndex()?.universityRoutes.get(p.key)||legacyUniversityRoute(p):programRoute(p)}
function recordFromHash(hash){if(!state.data||!/^#(?:program|university)\//.test(hash))return null;
 const routes=getCatalogIndex()?.routes;
 return routes?.get(hash)||routes?.get(hash.replace(/'/g,'%27'))||null}
function recordFromLocation(){
 const hashed=recordFromHash(location.hash);if(hashed)return hashed;
 const routes=getCatalogIndex()?.routes;
 return routes?.get(location.pathname)||null
}
function recordLink(p,text,cls='',attrs=''){if(!p)return '';return '<a href="'+esc(routeOf(p))+'" data-open-record="'+esc(p.key)+'"'+(cls?' class="'+cls+'"':'')+attrs+'>'+text+'</a>'}
function indexUniversityPrograms(){
 for(const u of state.data.universities){
  const courses=catalogCourses(u),areas=subjectAreas(u);
  u.search=clean([u.search,u.intro,...(Array.isArray(u.highlights)?u.highlights:[]),...areas.map(a=>a.titleRu),
    ...courses.flatMap(p=>[p.title,p.original,p.programType,p.language,p.scgId||p.id])].join(' '))
 }
}
function all(){return state.data?.[state.tab]||[]}
function facetKeys(){const keys=state.tab==='programs'?['city','province','programType','subject','language','intake','scholarship','period']:['city','province'];return keys.filter(k=>all().some(p=>p[k]))}
const cisCountries=['Азербайджан','Армения','Беларусь','Казахстан','Кыргызстан','Молдова','Россия','Таджикистан','Туркменистан','Узбекистан'];
const countryNames=new Map();
function acceptsCountry(p,country){
 return (!p.allowedRegions?.length||p.allowedRegions.includes(country))&&!p.excludedRegions?.includes(country);
}
function updateFilters(){
 const facets=byId('facets');let fieldHTML=facetKeys().map(k=>{const values=[...new Set(all().map(p=>p[k]).filter(Boolean))].sort(collator.compare);return '<label class="field">'+names[k]+'<select data-facet="'+k+'"><option value="">Все</option>'+values.map(v=>'<option value="'+esc(v)+'"'+(state.filters[k]===v?' selected':'')+'>'+esc(v)+'</option>').join('')+'</select></label>'}).join('');
 if(state.tab==='programs'){
  fieldHTML+='<div><label class="match-toggle"><input type="checkbox" data-facet="cis" value="Только граждане СНГ"'+(state.filters.cis?' checked':'')+'> Только граждане СНГ</label><small class="secondary">Приём доступен хотя бы для одной страны СНГ. Свою страну можно указать в подборе.</small></div>';
  const today=todayInChina();
  if(all().some(p=>archiveStatus(p,today))){
   fieldHTML+='<label class="field">Статус набора<select data-facet="archive"><option value="">Все</option>'+
    Object.entries(archiveLabels).map(([v,label])=>'<option value="'+v+'"'+(state.filters.archive===v?' selected':'')+'>'+label+'</option>').join('')+'</select></label>'
  }
 }
 if(state.tab==='programs'&&all().some(p=>p.tuition!==null))fieldHTML+='<label class="field">'+names.limit+'<input type="number" min="0" step="1" inputmode="numeric" data-facet="limit" placeholder="Например, 20000" value="'+esc(state.filters.limit||'')+'"><small class="secondary">За указанный период, без стипендии</small></label>';
 if(state.tab==='programs')fieldHTML+='<label class="field">Мой возраст<input type="number" min="1" max="120" step="1" inputmode="numeric" data-facet="age" placeholder="Например, 17" value="'+esc(state.filters.age||'')+'"><small class="secondary">На момент поступления</small></label>';
 facets.innerHTML=fieldHTML||'<p class="secondary">Для этого раздела пока нет фильтров.</p>';
}
// Map common ways of describing a field to phrases used by the catalog.
const searchTopics=[
 ['программирование програмирование программист программиста программистом программисты программированию программирования программировать кодинг разработчик разработка айти информатика programming coder developer','программир|программная инженерия|программного обеспечения|компьютерные науки|software engineering|computer science'],
 ['художество художества художник художники художника художником художка рисование рисования рисовать живопись рисунок изо рисованию','живопись|изобразительн|художеств|рисунок|графика|иллюстрац|fine arts|painting'],
 ['музыка музыке музыки музыку музыкант музыкантом музыкальный музыкальная музло music','музык|вокал|композиция и теория|фортепиано|дирижир|music'],
 ['дизайнер дизайнера дизайнером дизайн','дизайн|design'],
 ['врач врачи врачом медицина медик медицину','клиническая медицина|лечебное дело|медицина|медицинск'],
 ['стоматолог дантист стоматология','стоматолог|dental medicine|dentistry'],
 ['архитектор архитектора архитектура','архитектур|architecture'],
 ['юрист юриста юристом юриспруденция','юриспруденц|право|юридическ'],
 ['экономист экономика экономики','экономик|экономическ'],
 ['переводчик переводчика перевод','перевод|translation|interpreting'],
 ['психолог психология психологом','психолог|psychology'],
 ['китайского китайскому китайском китайски','китайский|китайского|китайском'],
 ['английского английскому английском английски','английский|английского|английском'],
 ['пекине пекина пекин','пекин|beijing'],['шанхае шанхая шанхай','шанхай|shanghai'],
 ['харбине харбина харбин','харбин|harbin']
];
const topicMap=new Map();
for(const [words,patterns] of searchTopics)for(const w of words.split(' '))topicMap.set(w,patterns.split('|'));
let searchIndex;
function vocabulary(){
 if(searchIndex?.data===state.data)return searchIndex;
 const words=new Set(topicMap.keys()), lengths=new Map();
 for(const p of [...state.data.programs,...state.data.universities]){
  for(const word of p.search.split(' '))if(word.length>=3&&word.length<=36&&/^[а-яa-z]+$/.test(word))words.add(word);
 }
 for(const word of words){
  if(!lengths.has(word.length))lengths.set(word.length,[]);
  lengths.get(word.length).push(word);
 }
 return searchIndex={data:state.data,words,lengths,cache:new Map()};
}
// Bounded edit distance with neighbouring transpositions.
function editCost(a,b,limit){
 let prev2=[],prev=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){
  const row=[i];let best=i;
  for(let j=1;j<=b.length;j++){
   let n=Math.min(prev[j]+1,row[j-1]+1,prev[j-1]+(a[i-1]!==b[j-1]));
   if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])n=Math.min(n,prev2[j-2]+1);
   row[j]=n;best=Math.min(best,n);
  }
  if(best>limit)return limit+1;
  prev2=prev;prev=row;
 }
 return prev[b.length];
}
function searchAlternatives(token){
 const index=vocabulary();
 if(index.cache.has(token))return index.cache.get(token);
 const variants=new Map([[token==='ит'||token==='it'?' '+token+' ':token,0]]);
 const add=(word,score)=>{
  if(word.length>=3)variants.set(word,Math.min(score,variants.get(word)??Infinity));
  for(const pattern of topicMap.get(word)||[])variants.set(pattern,Math.min(score+1,variants.get(pattern)??Infinity));
 };
 add(token,0);
 if(token==='ит'||token==='it')add('айти',1);
 if(token.length>=4&&token.length<=32&&/^[а-яa-z]+$/.test(token)&&!index.words.has(token)){
  const en='qwertyuiop[]asdfghjkl;\'zxcvbnm,.',ru='йцукенгшщзхъфывапролджэячсмитьбю';
  const swap=[...token].map(c=>en.includes(c)?ru[en.indexOf(c)]:en[ru.indexOf(c)]).join('');
  if(index.words.has(swap))add(swap,1);
  let min=token.length>=11?3:token.length>=7?2:1, nearest=[];
  const max=token.length+min;
  for(let len=token.length-min;len<=max;len++)for(const w of index.lengths.get(len)||[]){
   if(Math.abs(w.length-token.length)>min|| (w[0]<'а')!==(token[0]<'а'))continue;
   const cost=editCost(token,w,min);
   if(cost<min){min=cost;nearest=[]}
   if(cost===min)nearest.push(w);
  }
  for(const w of nearest.slice(0,8))add(w,1+min);
 }
 const answer=[...variants].sort((a,b)=>a[1]-b[1]);
 if(index.cache.size>=256)index.cache.clear();
 index.cache.set(token,answer);
 return answer;
}
function queryMatcher(raw){
 const q=clean(raw);
 if(!q)return null;
 const parts=q.split(' '), meaningful=parts.filter(t=>!['в','на','по','и','для','из','the','of','in','and'].includes(t));
 const terms=[...new Set(meaningful.length?meaningful:parts)].map(searchAlternatives);
 return p=>{
  let score=0, corrected='';
  for(const choices of terms){
   let found=false;
   for(const [text,penalty] of choices)if(p.search.includes(text)){
    score+=penalty;corrected=text;found=true;break;
   }
   if(!found)return -1;
  }
  const name=clean(p.title), original=clean(p.original);
  const best=terms.length===1?corrected:q;
  return score*10+(name===best||original===best?0:name.startsWith(best)||original.startsWith(best)?1:p.search.includes(best)?2:3);
 };
}
function filtered(today=todayInChina()){
 const match=queryMatcher(state.query), scores=new Map(), filters=Object.entries(state.filters).filter(([,v])=>v);
 const items=all().filter(p=>{if(match){const score=match(p);if(score<0)return false;scores.set(p,score)}return filters.every(([k,v])=>k==='archive'?
  Boolean(archiveStatus(p,today))===(v==='archive'):k==='limit'?(p.tuition!==null&&p.tuition<=Number(v)):
  k==='cis'?cisCountries.some(country=>acceptsCountry(p,country)):
  k==='age'?ageStatus(p,Number(v))!=='no':p[k]===v)});
 if(match&&state.sort==='default')items.sort((a,b)=>scores.get(a)-scores.get(b));
 if(state.sort==='name')items.sort((a,b)=>collator.compare(a.title,b.title));
 if(state.sort==='deadline')items.sort((a,b)=>a.deadlineMs-b.deadlineMs);
 if(state.sort==='price')items.sort((a,b)=>(a.tuition??Infinity)-(b.tuition??Infinity));return items
}
const agePlural=new Intl.PluralRules('ru');
function ageYears(n){return ({one:'год',few:'года',many:'лет'})[agePlural.select(n)]||'лет'}
function ageText(p){
 const min=Number.isInteger(p.minAge)?p.minAge:null, max=Number.isInteger(p.maxAge)?p.maxAge:null;
 if(min!==null&&max!==null)return min+'–'+max+' '+ageYears(max);
 const n=min??max;
 if(n===null)return '';
 return (min!==null?'с ':'до ')+n+' '+(agePlural.select(n)==='one'?'года':'лет');
}
function ageStatus(p,age){
 const min=Number.isInteger(p.minAge)?p.minAge:null, max=Number.isInteger(p.maxAge)?p.maxAge:null;
 if((min!==null&&age<min)||(max!==null&&age>max))return 'no';
 return min===null&&max===null?'unknown':'yes';
}
function formatPrice(n,u){return num.format(n)+' CNY'+(unit(u)?' '+unit(u):'')}
function meta(which,s){return s?'<div>'+icon(which)+'<span>'+esc(s)+'</span></div>':''}
function costBreakdown(p){
 const fees=(Array.isArray(p.fees)?p.fees:[]).filter(f=>number(f.amount)!==null);
 const housing=fees.filter(f=>/общежити|проживани|accommodat|dormit/i.test(f.labelRu||f.label||''));
 const other=fees.filter(f=>!housing.includes(f));
 const feeValue=f=>number(f.maxAmount)!==null?num.format(number(f.amount))+'–'+formatPrice(number(f.maxAmount),f.unit):formatPrice(number(f.amount),f.unit);
 const feeTrust=trustStatus(p,'fees');
 const showFee=f=>[f.labelRu||f.label||'Сбор',feeValue(f),feeTrust];
 const entries=[...(p.tuition==null?[['Обучение без стипендии','Не указано в источнике',trustStatus(p,'tuitionCny')]]:[['Обучение без стипендии',formatPrice(p.tuition,p.tuitionUnit),trustStatus(p,'tuitionCny')]]),
 ...(p.scholarshipTuition!=null?[['Обучение при получении стипендии',formatPrice(p.scholarshipTuition,p.scholarshipTuitionUnit),trustStatus(p,'scholarshipTuitionCny')]]:(p.scholarship==='Платное обучение'?[]:[['Обучение при получении стипендии','Не указано в источнике',trustStatus(p,'scholarshipTuitionCny')]])),
 ...housing.map(showFee),...other.map(showFee)];
 const missing=[...(!housing.length?['проживание']:[]),...(!other.length?['дополнительные сборы']:[])];
 return '<section class="costs"><h3>Стоимость по пунктам</h3>'+(entries.length?'<dl>'+entries.map(([k,v,s])=>'<dt><span>'+esc(k)+'</span>'+trustBadge(s)+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl>':'')+
 (missing.length?'<small>'+trustBadge('missing')+' Не указаны в источнике и не включены в расчёт: '+missing.join(', ')+'. Это не означает, что они равны нулю.</small>':'')+
 (p.feeNote?'<small>'+trustBadge(trustStatus(p,'feeNote'))+' '+esc(p.feeNote)+'</small>':'')+
 (safeUrl(p.feeSource)?'<small>'+trustBadge('reference')+' '+officialLink(p.feeSource,'Источник тарифов')+'</small>':'')+'</section>';
}
function row(p,i=0,today=todayInChina()){
 const uni=isUniversity(p),type=uni?institutionType(p):p.programType,status=uni?'':archiveStatus(p,today);
 const sub=uni?(p.translated&&p.original!==p.translated?p.original:''):p.uni||anonymousUniversity;
 const city=[p.location,p.province!==p.location?p.province:''].filter(Boolean).join(', ');
 const courses=uni?catalogCourses(p):[], areas=uni?subjectAreas(p):[];
 const count=courses.length?groupText(courses.length,['программа','программы','программ'])+' в каталоге':areas.length?groupText(areas.length,['направление','направления','направлений'])+' в профиле':'Об учебном заведении';
 const title=recordLink(p,esc(p.title),'card-title');
 let content='<div class="card-meta">'+meta('pin',city)+(uni?'':meta('lang',p.language)+meta('age',ageText(p)?'Возраст: '+ageText(p):'')+meta('calendar',[p.intake,archiveNotices[status]||(p.deadline?'до '+displayDate(p.deadline):'')].filter(Boolean).join(' · ')))+'</div>';
 if(uni){
  const first=courses.slice(0,2).map(course=>recordLink(course,esc(course.title)+(archiveStatus(course,today)?' · Архив':''),'mini-course'));
  content+=(p.intro?'<p class="campus-teaser">'+esc(p.intro)+'</p>':'')+
    (first.length?'<div class="course-peek"><span class="section-kicker">Программы каталога</span>'+first.join('')+'</div>':'');
 }
 return '<article class="card'+(uni?' campus-card':'')+'" style="--step:'+Math.min(i%6,5)+'"><div class="card-top"><span class="card-icon">'+icon(uni?'uni':'cap')+'</span><span class="card-badges">'+sourceBadge(p)+(uni?'':verificationBadge(p))+(type?'<span class="tag">'+esc(type)+'</span>':'')+archiveBadge(status)+'</span></div><h3>'+title+'</h3>'+(sub?'<p class="sub">'+esc(sub)+'</p>':'')+content+
 '<div class="card-foot">'+(uni?'<span class="campus-count">'+esc(count)+'</span>':'<div class="price">'+(p.tuition!=null?esc(formatPrice(p.tuition,p.tuitionUnit)):'<span class="secondary">Не указано в источнике</span>')+(p.scholarshipTuition!=null?'<span class="secondary conditional">При получении стипендии: '+esc(formatPrice(p.scholarshipTuition,p.scholarshipTuitionUnit))+'</span>':'')+'</div>')+
 recordLink(p,uni?'В профиль':'Подробнее','button ghost',' aria-label="Подробнее: '+esc(p.title)+'"')+'</div>'+(uni?'':MotivatorCompare.button(p))+'</article>'
}
function groupText(n,forms){const r=n%100,i=n%10;return num.format(n)+' '+forms[(r>=11&&r<=19)?2:i===1?0:i>=2&&i<=4?1:2]}
function render(){
 const count=byId('count'),cards=byId('cards'),more=byId('more'),chips=byId('chips'),fc=byId('filterCount');
 const fs=Object.entries(state.filters).filter(([,v])=>v!=='');fc.hidden=!fs.length;fc.textContent=fs.length;
 chips.innerHTML=(state.query?'<button class="chip" type="button" data-remove="query">«'+esc(state.query)+'» '+icon('close')+'</button>':'')+
 fs.map(([k,v])=>'<button class="chip" type="button" data-remove="'+k+'">'+esc(k==='limit'?'До '+v+' CNY':k==='age'?'Возраст: '+v+' '+ageYears(Number(v)):k==='archive'?archiveLabels[v]:v)+' '+icon('close')+'</button>').join('');
 if(!state.data){
 count.textContent=state.error?'Данные недоступны':'Загрузка…';cards.innerHTML=state.error?'<div class="empty"><h3>Не удалось загрузить каталог</h3><p>Проверь подключение к интернету и попробуй снова.</p><button class="button ghost" data-reload type="button">Загрузить ещё раз</button></div>':'';more.hidden=true;return
 }
 const today=todayInChina(),list=filtered(today),isUni=state.tab==='universities';
 const ageOn=!isUni&&state.filters.age;
 const shown=ageOn?[...list.filter(p=>ageStatus(p,Number(state.filters.age))==='yes'),...list.filter(p=>ageStatus(p,Number(state.filters.age))==='unknown')]:list;
 const verified=ageOn?shown.findIndex(p=>ageStatus(p,Number(state.filters.age))==='unknown'):-1;
 count.textContent='Найдено: '+groupText(list.length,isUni?['учебное заведение','учебных заведения','учебных заведений']:['программа','программы','программ']);
 cards.innerHTML=list.length?shown.slice(0,state.visible).map((p,i)=>(i===verified?'<h3 class="group-heading">Без подтверждённого возрастного диапазона</h3>':'')+row(p,i,today)).join(''):'<div class="empty"><h3>'+(all().length?'Ничего не найдено':isUni?'Названия вузов не подтверждены':'Нет доступных программ')+'</h3><p>'+
 (all().length?'Попробуй другой запрос или сбрось фильтры.':'Новые карточки появятся в этом разделе, когда будут опубликованы условия.')+'</p>'+
 (all().length?'<button class="button ghost" data-reset type="button">Сбросить поиск и фильтры</button>':'')+'</div>';
 more.hidden=list.length<=state.visible;
}
function reset(){state.query='';byId('query').value='';state.filters={};state.visible=18;updateFilters();render()}
function changeTab(tab){if(tab===state.tab)return;state.tab=tab;state.filters={};state.visible=18;
 if(tab==='universities'&&['deadline','price'].includes(state.sort))state.sort='default';
 updateSort();document.querySelectorAll('[data-tab]').forEach(x=>x.setAttribute('aria-pressed',String(x.dataset.tab===tab)));updateFilters();render()
}
function updateSort(){const el=byId('sort'),isUni=state.tab==='universities',price=all().some(x=>x.tuition!=null);el.querySelector('[value=deadline]').hidden=isUni;el.querySelector('[value=price]').hidden=isUni||!price;el.value=state.sort}
function factsList(items){const list=items.filter(([,v])=>v);return list.length?'<dl>'+list.map(([k,v,s])=>'<dt><span>'+esc(k)+'</span>'+(s?trustBadge(s):'')+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl>':''}
function campusProfile(u,today=todayInChina()){
 const courses=catalogCourses(u),areas=subjectAreas(u);
 const highlights=(Array.isArray(u.highlights)?u.highlights:[]).map(str).filter(Boolean);
 const listed=courses.map(p=>{const status=archiveStatus(p,today),desc=[p.programType,p.language,p.intake,p.scholarship,p.tuition==null?'':formatPrice(p.tuition,p.tuitionUnit),archiveNotices[status]].filter(Boolean);
  return '<li>'+recordLink(p,'<span><strong>'+esc(p.title)+'</strong><small>'+esc(desc.join(' · '))+'</small></span>'+archiveBadge(status),'course-route')+'</li>'}).join('');
 return (u.intro?'<section class="profile-intro"><h3>'+({school:'О школе',college:'О колледже','business-school':'О бизнес-школе'}[u.kind]||'Об университете')+'</h3><p>'+esc(u.intro)+'</p></section>':'')+
 (highlights.length?'<ul class="campus-facts">'+highlights.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':'')+
 factsList([['Город',u.location],['Провинция',u.province!==u.location?u.province:''],['Тип учреждения',u.ownership],['Год основания',str(u.founded)],['Кампусы',str(u.campuses)],['Специальности',str(u.majors)],['Студенты',u.students?num.format(u.students):''],['Иностранные студенты',u.foreignStudents?num.format(u.foreignStudents):''],['Преподаватели',u.faculty?num.format(u.faculty):''],['Обозначения SCG',u.labels?.join(', ')],['Код SCG',str(u.scgCode)]])+
 '<section class="profile-courses"><h3>Программы каталога'+(courses.length?' <span class="section-count">'+courses.length+'</span>':'')+'</h3>'+
 (courses.length?'<ul class="course-list">'+listed+'</ul>':'<p>Для этого вуза в каталоге пока нет карточек конкретного набора.</p>')+'</section>'+
 (areas.length?'<section class="official-areas"><h3>Направления на сайте вуза</h3><p>Ссылки на факультеты и направления. Условия набора смотри в описании конкретной программы.</p><ul>'+areas.map(item=>'<li>'+officialLink(item.url,item.titleRu,'area-link')+'</li>').join('')+'</ul></section>':'')+
 (safeUrl(u.officialUrl)?'<div class="detail-actions">'+officialLink(u.officialUrl,'Официальный сайт','button ghost')+'</div>':'')
}
function programProfile(p,today=todayInChina()){
 const u=campusOf(p),status=archiveStatus(p,today),t=k=>trustStatus(p,k);
 return (u?'<div class="program-campus">'+icon('uni')+recordLink(u,esc(u.title))+trustBadge(t('university'))+'</div>':
  '<div class="program-campus">'+icon('uni')+'<span>'+esc(p.uni||anonymousUniversity)+'</span>'+trustBadge(t('university'))+'</div>')+
 verificationPanel(p)+
 factsList([['Город',p.location,t('city')],['Провинция',p.province!==p.location?p.province:'',t('province')],['Тип программы',p.programType,t('programType')],['Направление',p.subject,t('subject')],['Длительность',p.duration,t('duration')],['Язык обучения',p.language,t('language')],['Возраст поступления',ageText(p),t('age')],['Набор',p.intake,t('intake')],['Финансирование',p.scholarship,t('scholarship')],['Срок стипендии',p.scholarshipDuration,t('scholarshipDuration')],['Порядок выплаты',p.awardTiming,t('awardTiming')],['На момент подачи',p.locationRule,t('locationRule')],['Предыдущие поездки',p.visitRule,t('visitRule')],['Набор только из следующих стран и территорий',p.allowedRegions?.join(', '),t('allowedRegions')],['Приём закрыт для следующих стран и территорий',p.excludedRegions?.join(', '),t('excludedRegions')],['Срок подачи',displayDate(p.deadline),t('deadline')],['Статус набора',archiveNotices[status]||'','derived']])+
 (p.ageNote?'<p class="age-note">'+trustBadge(t('ageNote'))+' '+esc(p.ageNote)+'</p>':'')+
 (safeUrl(p.ageSource)?'<p>'+trustBadge('reference')+' '+officialLink(p.ageSource,'Возрастные условия вуза')+'</p>':'')+
 MotivatorCompare.button(p)+MotivatorAdmissions.section(p)+costBreakdown(p)
}
let detailTrail=[],detailTrigger=null;
function detail(p,fromURL=false,back=false){
 if(!p)return;
 const dlg=byId('detail'),isUni=isUniversity(p),wasOpen=dlg.open,hash=routeOf(p),today=todayInChina();
 if(!wasOpen){detailTrigger=document.activeElement;detailTrail=[]}
 if(back&&detailTrail.length>1)detailTrail.pop();
 if(detailTrail.at(-1)?.key!==p.key){
  const before=detailTrail.findIndex(v=>v.key===p.key);
  detailTrail=before>=0?detailTrail.slice(0,before+1):[...detailTrail,p]
 }
 if(!fromURL&&location.hash!==hash){
  const fresh=!wasOpen&&!recordFromLocation();
  try{history[fresh?'pushState':'replaceState'](fresh?{...(history.state||{}),motivatorOverlay:true}:history.state,'',hash)}catch{/* The modal works without URL history. */}
 }
 const prev=detailTrail.at(-2);
 byId('detailBody').innerHTML=(prev?'<a class="profile-back" href="'+esc(routeOf(prev))+'" data-record-back>'+(isUniversity(prev)?'К профилю':'К программе')+'</a>':'')+
 '<div class="detail-label"><span class="card-icon">'+icon(isUni?'uni':'cap')+'</span><span class="section-kicker">'+(isUni?institutionType(p).toUpperCase():'ПРОГРАММА ОБУЧЕНИЯ')+'</span>'+sourceBadge(p)+(isUni?'':archiveBadge(archiveStatus(p,today)))+'</div><h2 id="detailTitle" tabindex="-1">'+esc(p.title)+'</h2>'+
 (p.original&&p.original!==p.title?'<p class="en-name" lang="en">'+esc(p.original)+(isUni?'':' '+trustBadge(trustStatus(p,'title')))+'</p>':'')+
 (isUni?campusProfile(p,today):programProfile(p,today));
 dlg.setAttribute('aria-labelledby','detailTitle');if(!wasOpen)dlg.showModal();
 dlg.scrollTop=0;byId('detailTitle')?.focus({preventScroll:true})
}
function syncRoute(){const p=recordFromLocation();if(p)detail(p,true);else if(byId('detail').open)byId('detail').close()}
byId('query').addEventListener('input',e=>{state.query=e.target.value.trim();state.visible=18;render()});
byId('searchform').addEventListener('submit',e=>{e.preventDefault();byId('results').scrollIntoView({block:'start'});byId('query').blur()});
byId('facets').addEventListener('input',e=>{const k=e.target.dataset.facet;if(!k)return;state.filters[k]=e.target.validity.valid&&(e.target.type!=='checkbox'||e.target.checked)?e.target.value:'';state.visible=18;render()});
byId('clear').addEventListener('click',()=>{state.filters={};state.visible=18;updateFilters();render()});
byId('sort').addEventListener('change',e=>{state.sort=e.target.value;state.visible=18;render()});
byId('more').addEventListener('click',()=>{const old=state.visible;state.visible+=18;render();byId('cards').querySelectorAll('article')[old]?.querySelector('a,button')?.focus({preventScroll:true})});
document.querySelectorAll('[data-tab]').forEach(b=>b.addEventListener('click',()=>changeTab(b.dataset.tab)));
byId('chips').addEventListener('click',e=>{const b=e.target.closest('[data-remove]');if(!b)return;const k=b.dataset.remove;if(k==='query'){state.query='';byId('query').value=''}else delete state.filters[k];state.visible=18;updateFilters();render();if(k==='query')byId('query').focus();else document.querySelector('[data-facet='+k+']')?.focus()});
byId('cards').addEventListener('click',e=>{if(e.target.closest('[data-reset]')){reset();byId('query').focus()}if(e.target.closest('[data-reload]'))location.reload()});
document.addEventListener('click',e=>{
 if(e.defaultPrevented||e.button!==0||e.altKey||e.shiftKey||e.metaKey||e.ctrlKey)return;
 const a=e.target.closest('a[data-open-record],a[data-record-back]');if(!a)return;
 const back=a.hasAttribute('data-record-back');
 const p=back?detailTrail.at(-2):getCatalogIndex()?.byKey.get(a.dataset.openRecord);if(!p)return;
 e.preventDefault();detail(p,false,back)
});
window.addEventListener('hashchange',syncRoute);window.addEventListener('popstate',syncRoute);
byId('detail').addEventListener('close',()=>{
 if(recordFromLocation()){
  try{if(history.state?.motivatorOverlay)history.back();else history.replaceState(history.state,'',catalogRoot+'#catalog')}catch{}
 }
 const from=detailTrigger;detailTrail=[];detailTrigger=null;
 if(from?.isConnected&&from!==document.body)from.focus({preventScroll:true})
});
byId('close').addEventListener('click',()=>byId('detail').close());
byId('detail').addEventListener('click',e=>{if(e.target!==byId('detail'))return;const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()});
if(matchMedia('(max-width: 720px)').matches)byId('filters').open=false;
const loadCatalog=(attempt=0)=>fetch('./catalog.json?v=scg20261230g',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error('catalog');return r.json()}).catch(err=>{if(attempt<2)return new Promise(res=>setTimeout(res,700*(attempt+1))).then(()=>loadCatalog(attempt+1));throw err});loadCatalog().then(data=>{
 state.data={...data,programs:(data.programs||[]).map((p,i)=>normalize({...data.profiles?.[p.profile],...p},i,'programs')).filter(p=>!archiveStatus(p)),universities:(data.universities||[]).map((p,i)=>normalize(p,i,'universities'))};
 indexUniversityPrograms();MotivatorCompare.init(state.data.programs,{ageText,displayDate,formatPrice});initMatcher();updateSort();updateFilters();render();syncRoute()
}).catch(()=>{state.error=true;updateFilters();render()});

function choosePrograms(programs,f,today=todayInChina()){
 const matched=[], review=[];
 for(const p of programs){
  if(archiveStatus(p,today))continue;
  if((f.type&&p.programType!==f.type)||(f.language&&p.language!==f.language)||(f.city&&p.city!==f.city))continue;
  const age=ageStatus(p,f.age), notes=[];
  if(f.country&&!acceptsCountry(p,f.country))continue;
  if(f.unknownCountry&&(p.allowedRegions?.length||p.excludedRegions?.length))notes.push('уточните страну гражданства по списку ограничений');
  if(age==='no')continue;
  const schoolTrack=/^(?:Начальная|Средняя|Старшая) школа$/.test(p.programType);
  if(schoolTrack&&!f.type&&f.education>=1)continue;

  if(age==='unknown')notes.push('нет подтверждённого возрастного диапазона');
  if(f.education!=null){
   if(!Number.isInteger(p.minEducation))notes.push('нет подтверждения уровня образования');
   else if(f.education<p.minEducation)continue;
  }
  if(f.budget!==null){
   if(p.tuition===null||p.period!==f.period)notes.push('нет сопоставимой цены за этот период');
   else if(p.tuition>f.budget)continue;
  }

  if(!p.uni)notes.push('название вуза не раскрыто');
  if(!p.deadline)notes.push('нет опубликованной даты окончания приёма');
  const destination=notes.length?review:matched;
  if(schoolTrack)notes.push('школа уточняет класс по предыдущему обучению');
  if(str(p.eligibilityCheck))notes.push(str(p.eligibilityCheck));
  destination.push({p,notes});
 }
 return {matched,review};
}
function matchGroups(items){
 const groups=new Map();
 for(const x of items){
  const u=campusOf(x.p);
  const key=u?u.key:x.p.uni?'name:'+clean(x.p.uni):(x.p.unnamedGroup||x.p.key);
  if(!groups.has(key))groups.set(key,[]);
  groups.get(key).push(x);
 }
 return [...groups.values()].sort((a,b)=>collator.compare(a[0].p.uni||'яя',b[0].p.uni||'яя'));
}
function matchGroupHtml(group){
 const first=group[0].p;
 return '<article class="match-card"><h4>'+esc(first.uni||anonymousUniversity)+'</h4><p>'+esc(first.city)+'</p><ul>'+group.map(({p,notes})=>
 '<li><button type="button" data-match-detail="'+esc(p.key)+'">'+esc(p.title)+'</button>'+
 '<span class="match-note">'+esc([p.programType,p.language,p.intake,p.scholarship,ageText(p),p.tuition===null?'':formatPrice(p.tuition,p.tuitionUnit)].filter(Boolean).join(' · '))+'</span>'+
 (notes.length?'<span class="match-note">Нужно проверить: '+esc(notes.join(', '))+'.</span>':'')+MotivatorCompare.button(p)+'</li>').join('')+'</ul></article>';
}
function initMatcher(){
 const programs=state.data.programs;
 const countries=new Set([...cisCountries,...programs.flatMap(p=>[...p.allowedRegions||[],...p.excludedRegions||[]])]);
 for(const name of countries)countryNames.set(clean(name),name);
 for(const [name,aliases] of Object.entries({
  Россия:['РФ','Российская Федерация','Russia'],Беларусь:['Белоруссия','РБ','Belarus'],
  Казахстан:['РК','Kazakhstan'],Кыргызстан:['Киргизия','Кыргызская Республика','Kyrgyzstan'],
  Узбекистан:['Uzbekistan'],Армения:['Armenia'],Азербайджан:['Azerbaijan'],Таджикистан:['Tajikistan'],
  Туркменистан:['Туркмения','Turkmenistan'],Молдова:['Молдавия','Moldova'],Украина:['Ukraine']
 }))for(const alias of aliases)countryNames.set(clean(alias),name);
 byId('countryOptions').replaceChildren(...Array.from(countries).sort(collator.compare).map(name=>new Option(name,name)));
 for(const [id,k] of [['matchType','programType'],['matchLanguage','language'],['matchCity','city']]){
  byId(id).innerHTML='<option value="">Не важно</option>'+[...new Set(programs.map(p=>p[k]).filter(Boolean))].sort(collator.compare).map(v=>'<option value="'+esc(v)+'">'+esc(v)+'</option>').join('');
 }
 byId('openMatch').disabled=false;
}
const matcher=byId('matchDialog');
const matchPageSize=32;
let matchPage=null;
function matchSection(items,page,kind){
 const last=Math.max(0,Math.ceil(items.length/matchPageSize)-1);
 const nav=last?'<nav class="match-pagination" aria-label="'+(kind==='matched'?'Страницы совпадений':'Страницы неполных условий')+'">'+
 '<button type="button" class="button ghost" data-match-page="'+kind+'" data-page="'+(page-1)+'"'+(page===0?' disabled':'')+'>Назад</button>'+
 '<span>Страница '+(page+1)+' из '+(last+1)+'</span>'+
 '<button type="button" class="button ghost" data-match-page="'+kind+'" data-page="'+(page+1)+'"'+(page===last?' disabled':'')+'>Дальше</button></nav>':'';
 return '<div id="match-page-'+kind+'" tabindex="-1">'+nav+
 matchGroups(items.slice(page*matchPageSize,(page+1)*matchPageSize)).map(matchGroupHtml).join('')+nav+'</div>';
}
function toggleBudget(){
 const unlimited=byId('matchUnlimited').checked;
 byId('matchBudgetFields').hidden=unlimited;
 byId('matchBudget').disabled=unlimited;
 byId('matchPeriod').disabled=unlimited;
}
byId('openMatch').addEventListener('click',()=>matcher.showModal());
byId('closeMatch').addEventListener('click',()=>matcher.close());
matcher.addEventListener('close',()=>{
 matchPage=null;byId('matchForm').reset();toggleBudget();byId('matchResults').hidden=true;byId('matchCards').replaceChildren();
});
byId('matchUnlimited').addEventListener('change',toggleBudget);
byId('matchForm').addEventListener('input',()=>{byId('matchResults').hidden=true});
byId('matchForm').addEventListener('submit',e=>{
 e.preventDefault();
 const f={age:byId('matchAge').valueAsNumber,education:byId('matchEducation').value===''?null:Number(byId('matchEducation').value),type:byId('matchType').value,language:byId('matchLanguage').value,city:byId('matchCity').value,budget:byId('matchUnlimited').checked?null:byId('matchBudget').valueAsNumber,period:byId('matchPeriod').value};
 if(!Number.isInteger(f.age)||(f.budget!==null&&!Number.isFinite(f.budget)))return;
  const country=clean(byId('matchCountry').value).replace(/^республика /,'');
  f.country=countryNames.get(clean(byId('matchCountry').value))||countryNames.get(country);
  f.unknownCountry=country&&!f.country;
  const {matched,review}=choosePrograms(state.data.programs,f);
 const groups=matchGroups(matched), more=matchGroups(review);
 const totals=(n,u)=>groupText(n,['программа','программы','программ'])+' · '+groupText(u,['учебное заведение','учебных заведения','учебных заведений']);
 byId('matchResultTitle').textContent=matched.length?totals(matched.length,groups.length):'Нет точных совпадений';
 const list=groups.flat();
 matchPage={matched:list,all:list,review:more.flat(),groups};
 const select=groups.length>1?'<label class="field">Учебное заведение<select id="matchSchool"><option value="">Все ('+groups.length+')</option>'+
 groups.map((group,i)=>'<option value="'+i+'">'+esc(group[0].p.uni)+' · '+esc(group[0].p.city)+' ('+group.length+')</option>').join('')+'</select></label>':'';
 byId('matchCards').innerHTML=(matched.length?'<p>Совпали параметры анкеты. Проверь требования к документам, образованию и гражданству в карточке.</p>'+select+matchSection(list,0,'matched'):'')+
 (review.length?'<details class="match-card" '+(matched.length?'':'open')+'><summary>Нужно уточнить условия · '+totals(review.length,more.length)+'</summary>'+matchSection(matchPage.review,0,'review')+'</details>':'')+
 (!review.length&&!matched.length?'<p>Попробуй изменить фильтры.</p>':'');
 byId('matchResults').hidden=false;
 byId('matchResultTitle').focus();
});
byId('matchCards').addEventListener('change',e=>{
 if(e.target.id!=='matchSchool'||!matchPage)return;
 const items=e.target.value===''?matchPage.all:matchPage.groups[Number(e.target.value)];
 if(!items)return;
 matchPage.matched=items;
 byId('match-page-matched').outerHTML=matchSection(items,0,'matched');
});
byId('matchCards').addEventListener('click',e=>{
 const nav=e.target.closest('[data-match-page]');
 if(nav&&matchPage){
  const {matchPage:kind,page}=nav.dataset, n=Number(page), items=matchPage[kind];
  if((kind==='matched'||kind==='review')&&Number.isInteger(n)&&n>=0&&n*matchPageSize<items.length){
   byId('match-page-'+kind).outerHTML=matchSection(items,n,kind);
   byId('match-page-'+kind)?.focus();byId('match-page-'+kind)?.scrollIntoView({block:'start'});
  }
  return
 }
 const b=e.target.closest('[data-match-detail]');
 const program=b&&getCatalogIndex()?.byKey.get(b.dataset.matchDetail);
 if(program)detail(program);
});
