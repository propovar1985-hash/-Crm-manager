/* Admin / employees. Access is checked again by the reporting function. */
(() => {
  'use strict';
  const root=document.getElementById('team');
  if(!root)return;
  const css=document.createElement('style');
  css.textContent=`
    #team .ea-tools,#team .ea-top{display:flex;align-items:center;gap:12px;flex-wrap:wrap;justify-content:space-between}
    #team .ea-top{margin-bottom:16px}
    #team .ea-tools{justify-content:flex-start;align-items:end;margin:0 0 16px}
    #team .ea-tools label{display:grid;gap:5px;font-size:13px;font-weight:600;min-width:0}
    #team .ea-tools select{font-size:15px;max-width:100%;width:auto;min-width:150px;background:white}
    #team .ea-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-bottom:16px}
    #team .ea-stat{background:white;border:1px solid #e1e7f0;padding:16px;border-radius:14px;min-width:0}
    #team .ea-stat strong{display:block;color:#142d51;font-size:24px;margin-top:8px;line-height:1.2;font-variant-numeric:tabular-nums}
    #team .ea-stat small{display:block;overflow-wrap:anywhere;margin-top:6px;color:#51647c}
    #team .ea-row{display:grid;grid-template-columns:145px 1fr 1fr;gap:10px;align-items:center;border-bottom:1px solid #e7edf5;padding:13px 8px;overflow-wrap:anywhere}
    #team .ea-row time{font-variant-numeric:tabular-nums;font-weight:600;display:grid;gap:3px}
    #team .ea-row time small{color:#60748b;font-weight:400}
    #team .ea-row b{background:#e8f1ff;color:#2156a9;padding:5px 10px;border-radius:10px;font-size:13px;justify-self:start}
    #team .ea-row b.ea-in{background:#def6eb;color:#126346}
    #team .ea-head{color:#52657c;font-size:13px;font-weight:600}
    #team .ea-help{line-height:1.55;font-size:13px;color:#566980}
    #team [hidden]{display:none!important}
    #team .ea-more{margin-top:14px}
    @media(max-width:900px){
      #team .ea-summary{grid-template-columns:1fr 1fr;gap:8px}
      #team .ea-stat:last-child{grid-column:1/-1}
      #team .ea-stat{padding:12px;font-size:13px}
      #team .ea-stat strong{font-size:20px}
      #team .ea-row{grid-template-columns:86px minmax(0,1fr);padding:12px 0;gap:6px}
      #team .ea-row time{grid-row:span 2}
      #team .ea-head{display:none}
      #team .ea-tools label{flex:1 1 165px}
      #team .ea-tools select{width:100%;min-width:0;font-size:16px}
    }`;
  document.head.append(css);
  root.innerHTML=`
    <div class="ea-top"><div><h1>Входы сотрудников</h1><div class="muted">Производство · Московское время</div></div>
      <button class="btn" type="button" id="eaRefresh">Обновить</button></div>
    <div class="ea-tools">
      <label>Сотрудник<select id="eaWho"><option value="">Все сотрудники</option></select></label>
      <label>Период<select id="eaDays"><option value="1">Сегодня</option><option value="7">7 дней</option><option value="30" selected>30 дней</option><option value="90">90 дней</option></select></label>
    </div>
    <div class="ea-summary">
      <div class="ea-stat">Входы в аккаунт<strong id="eaLogins">—</strong></div>
      <div class="ea-stat">Повторные открытия<strong id="eaOpens">—</strong></div>
      <div class="ea-stat">Последнее событие<strong id="eaLast">—</strong><small id="eaName"></small></div>
    </div>
    <div class="panel">
      <div class="ea-top"><h2>Журнал входов</h2><span class="muted" role="status" id="eaState"></span></div>
      <div class="ea-row ea-head"><span>Дата и время</span><span>Сотрудник</span><span>Событие</span></div>
      <div id="eaList"></div>
      <button class="btn ea-more" id="eaMore" type="button" hidden>Показать ещё</button>
      <p class="ea-help">Вход в аккаунт — начало новой сессии. Повторное открытие — загрузка кабинета с сохранённым входом. В течение 5 минут после события повторные открытия не учитываются. Фоновое обновление данных в журнал не попадает.</p>
      <p class="ea-help">До 26.12.2026 доступны только сохранившиеся входы. По журналу нельзя определить продолжительность работы.</p>
    </div>`;
  const el=id=>root.querySelector('#ea'+id);
  const fmt=(options)=>new Intl.DateTimeFormat('ru-RU',{timeZone:'Europe/Moscow',...options});
  const date=fmt({day:'2-digit',month:'2-digit',year:'numeric'});
  const clock=fmt({hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  const visible=()=>window.__crmAuthenticated===true && !document.hidden && !root.classList.contains('hidden');
  let events=[],limit=30,version=0,timer=null;
  function paint(){
    const items=events.filter(e=>!el('Who').value||el('Who').value===e.employee);
    const logins=items.filter(e=>e.kind==='login').length;
    el('Logins').textContent=logins;
    el('Opens').textContent=items.length-logins;
    const last=items[0];
    el('Last').textContent=last?date.format(last.ts)+' · '+clock.format(last.ts):'—';
    el('Name').textContent=last?.employee||'';
    const list=el('List');
    list.replaceChildren();
    if(!items.length)list.textContent='За этот период событий нет.';
    for(const e of items.slice(0,limit)){
      const row=document.createElement('div');
      row.className='ea-row';
      const time=document.createElement('time'),day=document.createElement('small');
      time.dateTime=e.at;
      time.textContent=clock.format(e.ts);
      day.textContent=date.format(e.ts);
      time.append(day);
      const name=document.createElement('span'),badge=document.createElement('b');
      name.textContent=e.employee;
      badge.textContent=e.kind==='login'?'Вход в аккаунт':'Повторное открытие';
      if(e.kind==='login')badge.className='ea-in';
      row.append(time,name,badge);
      list.append(row);
    }
    el('More').hidden=items.length<=limit;
  }
  function clear(){
    events=[];
    for(const id of ['Logins','Opens','Last'])el(id).textContent='—';
    el('Name').textContent='';
    el('More').hidden=true;
    el('List').replaceChildren();
  }
  async function load(){
    if(!visible())return;
    const v=++version;
    el('State').textContent='Загрузка…';
    try{
      const {data,error}=await window.crmDb.rpc('crm_employee_access_report',{p_days:Number(el('Days').value)});
      if(v!==version||!visible())return;
      if(error||!Array.isArray(data?.events))throw Error();
      const who=el('Who'),selected=who.value;
      const staff=data.staff||[];
      if(JSON.stringify(staff)!==who.dataset.staff){
        who.replaceChildren(new Option('Все сотрудники',''),...staff.map(s=>new Option(s,s)));
        who.dataset.staff=JSON.stringify(staff);
        who.value=staff.includes(selected)?selected:'';
      }
      events=data.events.map(e=>({...e,ts:new Date(e.at)}));
      paint();
      el('State').textContent='Обновлено в '+clock.format(new Date());
    }catch{
      if(v!==version)return;
      clear();
      el('State').textContent='Не удалось загрузить журнал. Нажмите «Обновить».';
    }
  }
  document.querySelector('[data-tab="team"]')?.addEventListener('click',event=>{
    const group=event.currentTarget.closest('details');
    if(group&&getComputedStyle(event.currentTarget.parentElement).position==='fixed')group.open=false;
  });
  el('Refresh').onclick=load;
  el('Who').onchange=()=>{limit=30;paint();load()};
  el('Days').onchange=()=>{limit=30;clear();load()};
  el('More').onclick=()=>{limit+=30;paint()};
  function monitor(){
    clearInterval(timer);
    version++;
    if(visible()){load();timer=setInterval(load,30000)}
  }
  new MutationObserver(monitor).observe(root,{attributes:true,attributeFilter:['class']});
  window.addEventListener('crm:authenticated',monitor);
  document.addEventListener('visibilitychange',monitor);
  window.crmDb.auth.onAuthStateChange(event=>{
    if(event==='SIGNED_OUT'){
      version++;clearInterval(timer);clear();
      el('Who').replaceChildren(new Option('Все сотрудники',''));
      delete el('Who').dataset.staff;
      window.__crmAuthenticated=false;
    }
  });
  monitor();
})();
