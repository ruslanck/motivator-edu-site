/* Browser-local comparison. Only public program IDs are kept in this tab. */
(() => {
  'use strict';
  const limit = 3;
  const storeKey = 'motivator:program-comparison:v1';
  const money = new Intl.NumberFormat('ru-RU');
  const unknown = 'Нет опубликованных данных';
  const clean = value => String(value ?? '').trim();
  const esc = value => clean(value).replace(/[&<>"']/g, ch => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'})[ch]);
  const idOf = p => clean(p?.id || p?.key);
  const titleOf = p => clean(p?.title || p?.titleRu) || 'Программа обучения';
  const icon = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="M4.5 4.5h15v15h-15zM12 5v14"/></svg>';
  const tick = '<svg aria-hidden="true" focusable="false" viewBox="0 0 24 24"><path d="m5 12 4.4 4.4L19 7"/></svg>';
  const entries = new Map();
  let selected = [], fm = {}, dlg, from, initialized = false;

  function readStored() {
    try {
      const raw = JSON.parse(window.sessionStorage.getItem(storeKey) || '[]');
      return Array.isArray(raw) ? [...new Set(raw.filter(k => typeof k === 'string' && entries.has(k)))].slice(0,limit) : [];
    } catch { return []; }
  }
  function persist() {
    try {
      if (selected.length) window.sessionStorage.setItem(storeKey, JSON.stringify(selected));
      else window.sessionStorage.removeItem(storeKey);
    } catch { /* Comparing without storage still works. */ }
  }
  function addLabel(p,yes,atLimit) {
    return yes ? 'Убрать из сравнения: '+titleOf(p)
      : atLimit ? 'Сначала убери одну из трёх программ, чтобы добавить: '+titleOf(p)
      : 'Добавить к сравнению: '+titleOf(p);
  }
  function openLabel() { return 'Сравнить ('+selected.length+' из '+limit+')'; }
  function opener() {
    return '<button type="button" class="pc-open" data-pc-open aria-haspopup="dialog"'+
      (selected.length?'':' disabled')+'>'+openLabel()+'</button>';
  }
  function button(p) {
    if (!p || String(p.key || '').startsWith('universities-') || !idOf(p)) return '';
    const id=idOf(p), yes=selected.includes(id), atLimit=!yes && selected.length>=limit;
    return '<span class="pc-action-group"><button type="button" class="pc-toggle" data-pc-toggle="'+esc(id)+'" aria-pressed="'+yes+
      '" aria-disabled="'+atLimit+'" aria-label="'+esc(addLabel(p,yes,atLimit))+'">'+(yes?tick:icon)+'<span>'+(yes?'В сравнении':'К сравнению')+
      '</span></button><button type="button" class="pc-quick" data-pc-open data-pc-quick="'+esc(id)+'" aria-haspopup="dialog"'+
      (yes?'':' hidden')+'>Сравнить</button></span>';
  }
  function updateTriggers() {
    document.querySelectorAll('[data-pc-toggle]').forEach(el => {
      const p=entries.get(el.dataset.pcToggle);
      if (!p) return;
      const yes=selected.includes(idOf(p)), atLimit=!yes && selected.length>=limit;
      el.setAttribute('aria-pressed',String(yes));
      el.setAttribute('aria-disabled',String(atLimit));
      el.setAttribute('aria-label',addLabel(p,yes,atLimit));
      el.innerHTML=(yes?tick:icon)+'<span>'+(yes?'В сравнении':'К сравнению')+'</span>';
    });
    document.querySelectorAll('[data-pc-open]').forEach(el => {
      if (el.hasAttribute('data-pc-quick')) {
        el.hidden=!selected.includes(el.dataset.pcQuick);
        el.setAttribute('aria-label','Открыть сравнение: выбрано '+selected.length+' из '+limit);
      } else {
        el.textContent=openLabel();
        el.disabled=!selected.length;
      }
    });
    const bar=document.getElementById('programCompareBar');
    if (bar) {
      bar.classList.toggle('pc-active',Boolean(selected.length));
      const summary=bar.querySelector('[data-pc-summary]');
      if(summary) summary.textContent=selected.length===limit ? 'Выбраны три программы. Чтобы добавить другую, убери одну из списка.' :
        selected.length===1 ? 'Можно добавить ещё две программы или посмотреть выбранную.' :
        selected.length===2 ? 'Можно сравнить сейчас или добавить ещё одну программу.' :
        'Выбери до трёх программ в каталоге или в результатах подбора.';
    }
  }
  function speak(msg,el,show=false) {
    document.querySelectorAll('.pc-feedback').forEach(node=>node.remove());
    if (show && el?.parentElement) {
      const note=document.createElement('span');
      note.className='pc-feedback'; note.setAttribute('role','status');
      el.parentElement.append(note); note.textContent=msg;
    } else {
      const modal=el?.closest('dialog[open]');
      const host=modal||document.getElementById('programCompareBar');
      if(!host) return;
      let status=host.querySelector(':scope > [data-pc-status]');
      if(!status){status=document.createElement('span');status.className='sr';status.dataset.pcStatus='';status.setAttribute('role','status');host.append(status);}
      status.textContent=msg;
    }
  }
  function change(id, source) {
    if (!entries.has(id)) return;
    if (selected.includes(id)) {
      selected=selected.filter(k=>k!==id);
    } else {
      if(selected.length>=limit) {
        speak('Уже выбраны три программы. Убери одну из сравнения, чтобы добавить другую.',source,true);
        return;
      }
      selected.push(id);
    }
    persist(); updateTriggers();
    if(dlg?.open) {
      const wasRemove=source?.hasAttribute('data-pc-remove');
      draw();
      if(wasRemove) (dlg.querySelector('[data-pc-remove]') || dlg.querySelector('[data-pc-close]'))?.focus({preventScroll:true});
    }
    speak('В сравнении: '+selected.length+' из трёх.',source?.isConnected ? source : dlg?.open ? dlg : null);
  }
  const realNumber = v => typeof v==='number' && Number.isFinite(v) && v>=0;
  function cost(v,unit) {
    if(!realNumber(v)) return '';
    const amount=fm.formatPrice?fm.formatPrice(v,unit):money.format(v)+' CNY'+(unit?' '+unit:'');
    return unit?amount:amount+' (период не опубликован)';
  }
  function feeText(f) {
    const label=clean(f.labelRu||f.label)||'Сбор';
    let value='';
    if(realNumber(f.amount)){
      value=realNumber(f.maxAmount)&&f.maxAmount!==f.amount ?
        money.format(f.amount)+'–'+cost(f.maxAmount,f.unit) : cost(f.amount,f.unit);
    }
    return label+': '+(value||unknown);
  }
  function fees(p,kind) {
    const records=Array.isArray(p.fees)?p.fees:[];
    return records.filter(f=>f && (/общежити|проживани|accommodat|dormit/i.test(String(f.labelRu||f.label))===(kind==='room'))).map(feeText);
  }
  function show(v) {
    const a=Array.isArray(v)?v.filter(x=>typeof x==='string' && x.trim()):typeof v==='string' && v.trim()?[v]:[];
    if(!a.length) return '<span class="pc-unknown">'+unknown+'</span>';
    const html=a.map(s=>{
      const val=esc(s);return /^(уточнить|не указан|не раскрыт)/i.test(s)?'<span class="pc-unknown">'+val+'</span>':val;
    });
    return html.length===1?html[0]:'<ul class="pc-list">'+html.map(t=>'<li>'+t+'</li>').join('')+'</ul>';
  }
  function requirements(p) {
    const out=window.MotivatorAdmissions?.facts?.(p);
    return out && typeof out==='object' ? out : {};
  }
  const groups=[
    ['Стоимость',[
      ['Обучение без стипендии',p=>cost(p.tuition,p.tuitionUnit)],
      ['Обучение при получении стипендии',p=>cost(p.scholarshipTuition,p.scholarshipTuitionUnit)],
      ['Общежитие',p=>fees(p,'room')],
      ['Прочие сборы',p=>fees(p,'other')]
    ]],
    ['Поступление',[
      ['Срок подачи',(p,a)=>a.deadline || fm.displayDate?.(p.deadline)],
      ['Возраст',(p,a)=>a.age || fm.ageText?.(p)],
      ['Образование',(p,a)=>a.education || p.educationNote],
      ['Требования к языку',(p,a)=>a.language],
      ['Документы',(p,a)=>a.documents]
    ]],
    ['О программе',[
      ['Университет',p=>p.uni || 'Организатор набора не раскрывает название вуза'],
      ['Город',p=>p.city],
      ['Тип программы',p=>p.programType],
      ['Язык обучения',p=>p.language],
      ['Набор',p=>p.intake]
    ]]
  ];
  function stamp(i) { return '<span class="pc-index" aria-hidden="true">'+(i+1)+'</span>'; }
  function draw() {
    if(!dlg) return;
    const out=dlg.querySelector('[data-pc-table]'), summary=dlg.querySelector('[data-pc-count]');
    const list=selected.map(id=>entries.get(id)).filter(Boolean);
    summary.textContent=list.length ? 'Выбрано '+list.length+' из '+limit+'.' : 'Пока ничего не выбрано.';
    if(!list.length) {
      out.innerHTML='<div class="pc-empty"><h3>Добавь программы для сравнения</h3><p>В каталоге или в результатах «Куда я подхожу?» нажми «К сравнению» у нужных программ.</p><button class="button ghost" type="button" data-pc-close>Вернуться к выбору</button></div>';
      return;
    }
    const facts=list.map(requirements);
    const top=list.map((p,i)=>'<th scope="col" role="columnheader" id="pc-choice-'+i+'"><div class="pc-col-title">'+stamp(i)+'<span>'+esc(titleOf(p))+'</span></div><button type="button" class="pc-remove" data-pc-remove="'+esc(idOf(p))+'" aria-label="Убрать из сравнения: '+esc(titleOf(p))+'">Убрать</button></th>').join('');
    const body=groups.map(([group,rows],gIndex)=>'<tbody role="rowgroup"><tr role="row" class="pc-group-row"><th role="columnheader" scope="colgroup" colspan="'+(list.length+1)+'">'+esc(group)+'</th></tr>'+
      rows.map(([heading,get],rIndex)=>'<tr role="row"><th scope="row" role="rowheader" id="pc-row-'+gIndex+'-'+rIndex+'">'+esc(heading)+'</th>'+
        list.map((p,i)=>'<td role="cell" headers="pc-row-'+gIndex+'-'+rIndex+' pc-choice-'+i+'"><span class="pc-value">'+stamp(i)+'<span>'+show(get(p,facts[i]))+'</span></span></td>').join('')+'</tr>').join('')+'</tbody>').join('');
    out.innerHTML='<p class="pc-disclaimer">Цены в юанях, за указанный период. Неизвестные суммы не считаются нулевыми. Стипендия не гарантирована.</p><table class="pc-table" role="table"><caption class="sr">Условия выбранных программ. Номер рядом со значением соответствует номеру программы в списке.</caption><thead role="rowgroup"><tr role="row"><th scope="col" role="columnheader" class="pc-criteria">Программа</th>'+top+'</tr></thead>'+body+'</table>';
  }
  function showDialog(source) {
    if(!dlg || !selected.length || dlg.open) return;
    from=source || document.activeElement;
    draw();
    dlg.showModal();
    dlg.scrollTop=0;
    dlg.querySelector('[data-pc-title]')?.focus({preventScroll:true});
  }
  function handleClick(e) {
    const ctl=e.target?.closest?.('[data-pc-toggle],[data-pc-open],[data-pc-remove],[data-pc-close]');
    if(!ctl) return;
    if(ctl.hasAttribute('data-pc-toggle')) change(ctl.dataset.pcToggle,ctl);
    else if(ctl.hasAttribute('data-pc-remove')) change(ctl.dataset.pcRemove,ctl);
    else if(ctl.hasAttribute('data-pc-close') && dlg?.open) dlg.close();
    else if(ctl.hasAttribute('data-pc-open')) showDialog(ctl);
  }
  function init(programs,formatters={}) {
    entries.clear();
    (Array.isArray(programs)?programs:[]).forEach(p=>{const key=idOf(p);if(key)entries.set(key,p);});
    fm=formatters; selected=readStored();
    if(!initialized) {
      initialized=true;
      const bar=document.getElementById('programCompareBar');
      if(bar) bar.innerHTML='<div class="pc-bar-copy"><span class="pc-emblem" aria-hidden="true">'+icon+'</span><div><h3>Сравнение программ</h3><p data-pc-summary></p></div></div>'+opener();
      dlg=document.createElement('dialog');
      dlg.id='programCompareDialog';dlg.setAttribute('aria-labelledby','pc-dialog-title');
      dlg.innerHTML='<div class="pc-dialog-head"><div><h2 tabindex="-1" data-pc-title id="pc-dialog-title">Сравнение программ</h2><p data-pc-count></p></div><button class="pc-close" type="button" data-pc-close>Закрыть</button></div><div data-pc-table></div>';
      document.body.append(dlg);
      document.addEventListener('click',handleClick);
      dlg.addEventListener('click',e=>{
        if(e.target!==dlg) return;
        const r=dlg.getBoundingClientRect();
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dlg.close();
      });
      dlg.addEventListener('close',()=>{
        let target=from;
        if(!target?.isConnected || target.hidden || target.disabled) {
          const lower=[...document.querySelectorAll('dialog[open]')].pop();
          target=lower?.querySelector('#matchResultTitle,[data-pc-toggle],button') || document.getElementById('programTab');
        }
        target?.focus({preventScroll:true});from=null;
      });
    }
    updateTriggers();
  }
  window.MotivatorCompare=Object.freeze({init,button,opener});
})();
