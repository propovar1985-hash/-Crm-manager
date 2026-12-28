/* Мастер мебельщик — Производство и контроль качества v1
   Подключить после crm-orders.js: <script src="./crm-production.js"></script>
   Требует supabase-production.sql.
*/
(() => {
 'use strict';
 const $=id=>document.getElementById(id);
 const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const steps=['Не запущено','Запущено','Готово'];
 const liveSync=window.crmProductionSync||{busy:()=>false,remember:()=>{},create:()=>({start(){},stop(){}})};
 let rows=[],sync=null,boardVersion=0,accountVersion=0,boardSnapshot='',accountSnapshot='',moving=false,pointerActive=false;
 function syncBlocked(){const root=$('production');return !window.__crmAuthenticated||!root||root.classList.contains('hidden')||moving||pointerActive||!!document.querySelector('dialog[open]')||liveSync.busy($('prodBoard'))||liveSync.busy($('prodAccounts'));}
 const stageOf=o=>['Готово','Готово к доставке'].includes(o.production_stage)?'Готово':(!o.production_stage||o.production_stage==='Не запущено'?'Не запущено':'Запущено');
 const css=document.createElement('style');
 css.textContent=`
 #production .prod-board{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;overflow:auto;align-items:start}
 #production .prod-col{border:1px solid var(--prod-border,#dfe6ef);background:var(--prod-bg,#eaf0f7)!important;border-radius:12px;padding:10px;min-height:190px;transition:background .15s,border-color .15s}
 #production .prod-col:nth-child(1){--prod-bg:#b9d5fa;--prod-border:rgba(59,130,246,.58)}
 #production .prod-col:nth-child(2){--prod-bg:#fbd79c;--prod-border:rgba(245,158,11,.60)}
 #production .prod-col:nth-child(3){--prod-bg:#b6dfbf;--prod-border:rgba(22,163,74,.58)}
 #production .prod-col-head{color:#171717}
 #production .prod-col-head span:last-child{background:#ffffffb8;border-radius:20px;min-width:23px;text-align:center;padding:2px 6px;font-size:11px}
 #production .prod-card{touch-action:pan-x pan-y;transition:box-shadow .15s,transform .15s}
 #production .prod-card:hover{box-shadow:0 7px 18px #172b4d18;border-color:#9aafca}
 #production .prod-card h3{touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab}
 #production .prod-col.drop-target{outline:2px dashed #315f9f;outline-offset:-4px;filter:saturate(1.25);box-shadow:inset 0 0 0 999px #ffffff25}
 #production .prod-card{background:#fff;border:1px solid var(--line);border-radius:10px;padding:12px;margin:8px 0;cursor:grab;box-shadow:0 1px 2px #1522380a}
 #production .prod-card.dragging{opacity:.45}
 #production .prod-col-head{font-size:19px;font-weight:800;display:flex;justify-content:space-between;gap:8px;padding:3px 3px 8px}
 #production .prod-card h3{font-size:19px;font-weight:800;margin:0 0 7px}
 #production .prod-card .muted{font-size:12px;line-height:1.5}
 #production .prod-card select{margin-top:9px}
 #production .prod-card button{margin-top:8px}
 #prodAccounts table{width:100%;border-collapse:collapse;min-width:850px;color:#172033}
 #prodAccounts th,#prodAccounts td{padding:10px;border:1px solid #fff;text-align:left}
 #prodAccounts th{background:#b9dafa!important;color:#142b45!important;font:700 15px/1.35 system-ui,sans-serif!important;white-space:normal;padding:12px 10px}
 #prodAccounts td:nth-child(1){background:#dbeafe;font-weight:700} #prodAccounts td:nth-child(2){background:#cffafe} #prodAccounts td:nth-child(3){background:#e0e7ff} #prodAccounts td:nth-child(4){background:#ede9fe} #prodAccounts td:nth-child(5){background:#fef08a} #prodAccounts td:nth-child(6){background:#bbf7d0} #prodAccounts td:nth-child(7){background:#fecaca}
 #prodAccounts input{width:105px;max-width:100%;color:#172033;background:white}
 #production .prod-qc{display:flex;gap:8px;flex-wrap:wrap;margin:12px 0}
 @media(max-width:700px){#production .prod-board{grid-template-columns:repeat(3,minmax(235px,1fr))}}
 `;
 document.head.appendChild(css);
 function ensure(){
  const s=$('production'); if(!s)return;
  s.innerHTML=`<div class="head"><div><h1>Производство</h1><div class="muted">Контроль этапов, сроков и качества по заказам</div></div><button class="btn" id="prodRefresh">Обновить</button></div>
  <div class="panel"><div class="tools"><input id="prodSearch" placeholder="Поиск по номеру, клиенту, изделию"><select id="prodFilter" style="max-width:220px"><option value="">Все этапы</option>${steps.map(x=>`<option>${esc(x)}</option>`).join('')}</select></div><div id="prodStats" class="muted"></div></div>
  <div class="prod-qc"><button class="btn" id="prodQcList">Открыть контроль качества</button><span class="muted">В производство попадают заказы, сохранённые в карточках заказов.</span></div>
  <div id="prodBoard" class="prod-board"><div class="panel">Загрузка…</div></div>
  <div class="panel" id="prodAccounts" style="margin-top:20px;overflow:auto"></div><div class="panel hidden" id="prodQcPanel"><h2>Контроль качества</h2><div id="prodQcRows"></div></div>`;
  $('prodRefresh').onclick=load;
  $('prodSearch').oninput=render;
  $('prodFilter').onchange=render;
  $('prodQcList').onclick=loadQC;
  $('prodBoard').addEventListener('pointerdown',()=>{pointerActive=true;});
  window.addEventListener('pointerup',()=>{pointerActive=false;});window.addEventListener('pointercancel',()=>{pointerActive=false;});window.addEventListener('dragend',()=>{pointerActive=false;});window.addEventListener('blur',()=>{pointerActive=false;});
 }
 async function load(background=false){
  background=background===true;if(background&&syncBlocked())return false;const version=++boardVersion;
  const {data,error}=await db.from('furniture_orders').select('id,order_no,title,client_name,stage,manager,production_stage,production_start,production_due,quality_notes,due_date,documents_url').order('created_at',{ascending:false});
  if(version!==boardVersion||(background&&syncBlocked()))return false;
  if(error&&background)return true;
  if(error){$('prodBoard').innerHTML=`<div class="panel error">Ошибка: ${esc(error.message)}. Проверьте SQL-миграцию.</div>`;return;}
  const next=(data||[]).filter(o=>o.stage==='Производство'),snapshot=JSON.stringify(next);if(!background||snapshot!==boardSnapshot){const x=$('prodBoard').scrollLeft;rows=next;render();$('prodBoard').scrollLeft=x;boardSnapshot=snapshot;}return await accounts(background);
 }
 function render(){
  const q=($('prodSearch')?.value||'').toLocaleLowerCase('ru'),f=$('prodFilter')?.value||'';
  const list=rows.filter(o=>(!f||stageOf(o)===f)&&[o.order_no,o.title,o.client_name,o.manager].join(' ').toLocaleLowerCase('ru').includes(q));
  $('prodStats').textContent=`Заказов: ${list.length} · В производстве: ${list.filter(x=>stageOf(x)==='Запущено').length}`;
  $('prodBoard').innerHTML=steps.map(step=>{
   const group=list.filter(o=>stageOf(o)===step);
   return `<div class="prod-col" data-prod-drop="${esc(step)}"><div class="prod-col-head"><span>${esc(step)}</span><span>${group.length}</span></div>${group.map(o=>`<article class="prod-card" draggable="true" data-prod-drag="${esc(o.id)}">
    <h3><button type="button" class="prod-order-open" data-prod-open="${esc(o.id)}" style="border:0;background:none;color:inherit;font:inherit;font-weight:inherit;text-align:left;cursor:pointer;text-decoration:underline;text-underline-offset:3px">${esc(o.order_no||'Заказ')} — ${esc(o.title||'Без названия')}</button></h3>
    <div>${esc(o.client_name||'Клиент не указан')}</div>
    <div class="muted">Ответственный: ${esc(o.manager||'—')}<br>Срок: ${esc(o.production_due||o.due_date||'не задан')}</div>
    ${window.crmDocumentLinks.href(o.documents_url)?`<a class="btn" href="${esc(window.crmDocumentLinks.href(o.documents_url))}" target="_blank" rel="noopener noreferrer" draggable="false" style="display:block;margin-top:8px;text-decoration:none">Папка заказа ↗</a>`:''}
    <select data-stage="${esc(o.id)}">${steps.map(x=>`<option ${x===stageOf(o)?'selected':''}>${esc(x)}</option>`).join('')}</select>
    <button class="btn" data-prod-edit="${esc(o.id)}">Редактировать</button>\n    
   </article>`).join('')||'<div class="muted small">Нет заказов</div>'}</div>`;
  }).join('');
  $('prodBoard').querySelectorAll('[data-prod-open]').forEach(el=>el.addEventListener('click',()=>{if(typeof window.openFurnitureOrder==='function')window.openFurnitureOrder(el.dataset.prodOpen,true);else alert('Карточка заказа пока недоступна');}));
  $('prodBoard').querySelectorAll('[data-stage]').forEach(el=>el.onchange=()=>move(el.dataset.stage,el.value));
  $('prodBoard').querySelectorAll('[data-prod-edit]').forEach(el=>el.onclick=()=>edit(el.dataset.prodEdit));
  $('prodBoard').querySelectorAll('[data-qc]').forEach(el=>el.onclick=()=>qcPrompt(el.dataset.qc));
  $('prodBoard').querySelectorAll('[data-prod-drag]').forEach(card=>{
   card.addEventListener('dragstart',e=>{e.dataTransfer.setData('text/plain',card.dataset.prodDrag);e.dataTransfer.effectAllowed='move';card.classList.add('dragging');});
   card.addEventListener('dragend',()=>{card.classList.remove('dragging');document.querySelectorAll('#production .drop-target').forEach(c=>c.classList.remove('drop-target'));});
   const handle=card.querySelector('h3');
   let pointer=null, target=null, ghost=null, startX=0,startY=0;
   const board=$('prodBoard');
   const clear=()=>{target?.classList.remove('drop-target');target=null;ghost?.remove();ghost=null;card.classList.remove('dragging');pointer=null;};
   handle.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'||pointer!==null)return;e.preventDefault();pointer=e.pointerId;startX=e.clientX;startY=e.clientY;handle.setPointerCapture(pointer);});
   handle.addEventListener('pointermove',e=>{if(e.pointerId!==pointer)return;if(!ghost&&Math.hypot(e.clientX-startX,e.clientY-startY)<8)return;
    if(!ghost){ghost=card.cloneNode(true);ghost.style.cssText='position:fixed;z-index:99999;pointer-events:none;width:200px;opacity:.85;transform:translate(-50%,-30%);margin:0';document.body.appendChild(ghost);card.classList.add('dragging');}
    ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';
    const b=board.getBoundingClientRect();if(e.clientX>b.right-45)board.scrollLeft+=22;else if(e.clientX<b.left+45)board.scrollLeft-=22;
    const next=document.elementFromPoint(e.clientX,e.clientY)?.closest('#production [data-prod-drop]');if(next!==target){target?.classList.remove('drop-target');target=next;target?.classList.add('drop-target');}
   });
   handle.addEventListener('pointerup',e=>{if(e.pointerId!==pointer)return;const stage=target?.dataset.prodDrop;clear();if(stage)move(card.dataset.prodDrag,stage);});
   handle.addEventListener('pointercancel',clear);handle.addEventListener('lostpointercapture',clear);
  });
  $('prodBoard').querySelectorAll('[data-prod-drop]').forEach(col=>{
   col.addEventListener('dragover',e=>{e.preventDefault();e.dataTransfer.dropEffect='move';col.classList.add('drop-target');});
   col.addEventListener('dragleave',e=>{if(!col.contains(e.relatedTarget))col.classList.remove('drop-target');});
   col.addEventListener('drop',async e=>{e.preventDefault();col.classList.remove('drop-target');const id=e.dataTransfer.getData('text/plain');if(id)await move(id,col.dataset.prodDrop);});
  });
 }
 function visibleProductionTotals(orders,credit,override=null){
  const cents=value=>Math.round((Number(value)||0)*100);
  let cost=0,allocated=0,protectedPaid=0;
  for(const order of orders){cost+=cents(order.materials)+cents(order.labor);const paid=cents(order.paid);allocated+=paid;if(order.active===false)protectedPaid+=paid;}
  const unallocated=cents(credit),actual=allocated+unallocated,paid=override===null?actual:cents(override);
  return {cost:cost/100,allocated:allocated/100,actual:actual/100,paid:paid/100,protectedPaid:protectedPaid/100,unallocated:unallocated/100,debt:Math.max(0,cost-paid)/100,excess:Math.max(0,paid-cost)/100};
 }
 async function accounts(background=false){
 background=background===true;const root=$('prodAccounts');if(!root)return false;if(background&&syncBlocked())return false;const version=++accountVersion;
 const {data,error}=await db.rpc('production_portal_v2');
 if(version!==accountVersion||(background&&syncBlocked()))return false;
 if(error||!data?.admin){if(!background)root.textContent=error?.message||'Нет доступа';return background;}
 const snapshot=JSON.stringify(data);if(background&&snapshot===accountSnapshot)return true;const scroll=root.scrollLeft;const hiddenOpen=root.querySelector('[data-hidden-orders]')?.open||false;
 const fmt=n=>Number(n).toLocaleString('ru-RU',{maximumFractionDigits:2});
 root.innerHTML='<h2>Расчёты с производством</h2><table><thead><tr>'+['Заказ','Плановая готовность','Материалы, ₽','Производство, ₽','К оплате, ₽','Оплачено, ₽','Остаток, ₽'].map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody></tbody></table><p data-all-total style="font-weight:700"></p><p class="muted" style="font-weight:700">Итоги по всем видимым заказам, в том числе завершённым. Скрытые заказы не учитываются.</p><p data-total></p><p role="status"></p>';
 const body=root.querySelector('tbody');const status=root.querySelector('[role=status]');const credit=Number(data.credit||0);const bar=document.createElement('form');bar.style.cssText='display:flex;align-items:end;gap:12px;flex-wrap:wrap;padding:14px;margin:12px 0;background:#e0edff;border-radius:10px;color:#172033';bar.innerHTML='<label style="font-weight:700">Добавить новую оплату, ₽<input name="amount" type="text" inputmode="decimal" placeholder="100 000" required style="display:block;width:200px;margin-top:6px;font-size:20px"></label><button class="btn primary" type="submit">Распределить оплату</button><button class="btn" type="button" data-credit>Распределить переплату</button>';root.querySelector('h2').after(bar);const summary=document.createElement('div');summary.style.cssText='padding:14px;background:#fff1c2;color:#172033;border-radius:10px;margin-bottom:12px;font-weight:700';summary.textContent='Нераспределённая переплата: '+credit.toLocaleString('ru-RU')+' ₽. Автоматически распределяется только на видимые текущие заказы в производстве с указанной стоимостью. Завершённые заказы можно корректировать вручную в строке.';bar.after(summary);
  const pay=bar.querySelector('[type=submit]');const advance=bar.querySelector('[data-credit]');async function allocate(amount){if(moving)return;if(hasDraft()){status.textContent='Сначала нажмите «Сохранить всё» для изменённых сумм.';return;}moving=true;pay.disabled=advance.disabled=true;try{const {error}=await db.rpc('production_allocate_payment',{p_amount:amount});if(error)status.textContent=error.message;else {await accounts();const note=root.querySelector('[role=status]');if(note)note.textContent='Оплата распределена. Смотрите столбец «Оплачено» и остаток переплаты над таблицей.'}}finally{moving=false;pay.disabled=advance.disabled=false}}bar.onsubmit=async e=>{e.preventDefault();const raw=bar.elements.amount.value.replace(/\s/g,'').replace(',','.');const amount=Number(raw);if(!raw||!Number.isFinite(amount)||amount<=0||Math.abs(amount*100-Math.round(amount*100))>0.00001){status.textContent='Введите положительную сумму в рублях';return}if(confirm('Распределить '+amount.toLocaleString('ru-RU')+' ₽ между видимыми текущими заказами?'))await allocate(amount)};advance.onclick=()=>allocate(0);
 const footer=root.querySelector('[data-total]');footer.style.cssText='display:flex;gap:12px;flex-wrap:wrap;align-items:end';
 footer.innerHTML=['К оплате','Оплачено всего','Осталось','Переплата сверх стоимости'].map((label,i)=>'<label style="font-weight:700">'+label+'<input style="display:block;width:145px;font-size:16px" type="number" inputmode="decimal" min="0" max="999999999999" step="0.01" data-total-field="'+i+'" '+(i===0?'readonly':'')+'></label>').join('')+'<button class="btn primary" type="button" style="font-size:16px">Сохранить всё</button><span data-total-status style="width:100%;font-size:13px" role="status"></span>';
 const fields=[...footer.querySelectorAll('input')],footerStatus=footer.querySelector('[data-total-status]');
 const expectedOrders=data.account_orders||data.orders||[];
 let desired=null,base=0,rowPaid=0;
 function rowInputs(tr){return [...tr.querySelectorAll('input[name]')];}
 function dirtyRows(){return [...body.rows].filter(tr=>rowInputs(tr).some(i=>i.value!==i.dataset.savedValue));}
 function hasDraft(){return desired!==null||dirtyRows().length>0;}
 const valid=i=>i.value!==''&&i.checkValidity()&&Number.isFinite(Number(i.value));
 function pasteMoney(input){input.addEventListener('paste',event=>{const raw=event.clipboardData?.getData('text')?.trim().replace(/[\s\u00a0\u202f]/g,'').replace(',','.');if(raw&&/^\d+(?:\.\d{1,2})?$/.test(raw)){event.preventDefault();input.value=raw;input.dispatchEvent(new Event('input',{bubbles:true}));}});}
 fields.slice(1).forEach(pasteMoney);
 function readRows(){return [...body.rows].map(tr=>{const values={order_id:tr.dataset.orderId,active:tr.dataset.productionActive==='true'};for(const i of rowInputs(tr))values[i.name]=i.value===''?null:Number(i.value);return values;});}
 function totals(){
  const entries=readRows();
  for(let i=0;i<entries.length;i++){const o=entries[i],tr=body.rows[i],cost=Number(o.materials||0)+Number(o.labor||0);tr.cells[4].textContent=fmt(cost);tr.cells[6].textContent=fmt(cost-Number(o.paid||0));}
  const actual=visibleProductionTotals(entries,credit);
  base=actual.cost;rowPaid=actual.paid;fields[0].value=base.toFixed(2);fields[1].value=desired===null?rowPaid.toFixed(2):desired;
  const target=desired!==null&&valid(fields[1])?Number(fields[1].value):null;
  const t=visibleProductionTotals(entries,credit,target);
  fields[2].value=t.debt.toFixed(2);fields[3].value=t.excess.toFixed(2);
  const draft=hasDraft();
  root.querySelector('[data-all-total]').textContent=(draft?'Предварительный итог':'Итого')+' по видимым заказам: к оплате '+fmt(t.cost)+' ₽ · оплачено всего '+fmt(t.paid)+' ₽ · осталось '+fmt(t.debt)+' ₽ · переплата сверх стоимости '+fmt(t.excess)+' ₽'+(t.unallocated&&desired===null?' (не распределено '+fmt(t.unallocated)+' ₽)':'');
  if(desired!==null&&!valid(fields[1])){fields[2].value='';fields[3].value='';}
  const n=dirtyRows().length;
  body.querySelectorAll('tr').forEach(tr=>tr.style.outline=dirtyRows().includes(tr)?'2px solid #d59b29':'');
  footerStatus.textContent=draft?('Изменено строк: '+n+(desired!==null?' · установлена новая общая оплата':'')+'. Нажмите «Сохранить всё».'+(desired!==null?' Общая оплата будет перераспределена по текущим заказам; завершённые и скрытые сохранят свои оплаты, кроме внесённых вручную изменений.':'')):'Все изменения сохранены.';
 }
 fields[1].oninput=()=>{desired=fields[1].value;if(valid(fields[1])&&Math.abs(Number(desired)-rowPaid)<0.005)desired=null;totals();};
 fields[2].oninput=()=>{if(!valid(fields[2]))return;desired=Math.max(0,base-Number(fields[2].value)).toFixed(2);totals();};
 fields[3].oninput=()=>{if(!valid(fields[3]))return;desired=(base+Number(fields[3].value)).toFixed(2);totals();};
 footer.querySelector('button').onclick=async e=>{
  const button=e.currentTarget;if(moving||button.disabled)return;
  const changed=dirtyRows();
  if(!changed.length&&desired===null){footerStatus.textContent='Все изменения уже сохранены.';return;}
  if(changed.some(tr=>rowInputs(tr).some(i=>!i.checkValidity()))||(desired!==null&&!valid(fields[1]))){footerStatus.textContent='Проверьте введённые суммы.';return;}
  const target=desired===null?null:Number(fields[1].value);
  const current=visibleProductionTotals(readRows(),credit);
  if(target!==null&&target<current.protectedPaid){footerStatus.textContent='Общая оплата меньше оплаты завершённых и других неактивных заказов ('+fmt(current.protectedPaid)+' ₽). Исправьте их сумму в строках.';return;}
  const changes=changed.map(tr=>{const values={order_id:tr.dataset.orderId};for(const i of rowInputs(tr))values[i.name]=i.value===''?null:Number(i.value);return values;});
  moving=true;button.disabled=true;button.textContent='Сохранение…';
  const enabled=[...root.querySelectorAll('input')].filter(i=>!i.disabled);enabled.forEach(i=>i.disabled=true);
  try{
   const {error}=await db.rpc('production_save_visible_accounts',{p_changes:changes,p_expected_orders:expectedOrders,p_expected_credit:credit,p_target:target});if(error)throw new Error(error.message);
   await accounts();const note=root.querySelector('[data-total-status]');if(note)note.textContent='Все изменения сохранены.';
  }catch(error){footerStatus.textContent='Не удалось сохранить: '+error.message;}
  finally{moving=false;button.disabled=false;button.textContent='Сохранить всё';enabled.forEach(i=>i.disabled=false);}
 };

  async function setHidden(o,hidden,button){
  if(moving)return;
  if(hasDraft()){status.textContent='Сначала нажмите «Сохранить всё» для изменённых сумм.';return;}
  if(hidden&&!confirm('Убрать заказ '+(o.order_no||o.title||'')+' из таблицы расчётов? Оплаты сохранятся, заказ можно вернуть.'))return;
  moving=true;button.disabled=true;
  try{const {data:changed,error}=await db.from('furniture_orders').update({production_accounts_hidden:hidden}).eq('id',o.id).select('id');
   if(error||!changed?.length)throw new Error(error?.message||'Нет доступа к изменению заказа');
   await accounts();const note=root.querySelector('[role=status]');if(note)note.textContent=hidden?'Заказ убран из таблицы.':'Заказ возвращён в таблицу.';
  }catch(error){status.textContent=error.message;}finally{button.disabled=false;moving=false;}
 }
 for(const o of data.account_orders||data.orders||[]){const tr=body.insertRow();tr.dataset.productionActive=String(o.active!==false);tr.dataset.orderId=String(o.id);const orderCell=tr.insertCell();const link=document.createElement('button');link.type='button';link.className='order-open';link.style.cssText='border:0;background:transparent;color:#174b88;text-align:left;font-weight:700;cursor:pointer;text-decoration:underline;padding:0';link.textContent=[o.order_no,o.title].filter(Boolean).join(' — ');link.onclick=()=>{if(typeof window.openFurnitureOrder==='function')window.openFurnitureOrder(o.id,false);};orderCell.append(link);if(o.stage){const stage=document.createElement('div');stage.className='small';stage.style.cssText='font-size:12px;color:#334155;margin-top:3px';stage.textContent=o.stage;orderCell.append(stage);}tr.insertCell().textContent=o.production_due?o.production_due.split('-').reverse().join('.'):'—';
 function field(k){const i=document.createElement('input');i.type='number';i.inputMode='decimal';i.min='0';i.max='999999999999.99';i.step='0.01';i.name=k;i.value=o[k]??'';i.dataset.savedValue=i.value;i.oninput=totals;pasteMoney(i);tr.insertCell().append(i)}
 field('materials');field('labor');tr.insertCell();field('paid');tr.insertCell();const hide=document.createElement('button');hide.type='button';hide.className='btn';hide.style.cssText='display:block;margin-top:8px;padding:5px 9px;font-size:12px;font-weight:700;white-space:nowrap;color:#8a2525;background:#fff;border:1px solid #c77b7b;border-radius:6px;cursor:pointer';hide.textContent='Убрать из таблицы';hide.onclick=()=>setHidden(o,true,hide);orderCell.append(hide);}


 const hiddenOrders=data.hidden_orders||[];
 const hiddenList=document.createElement('details');hiddenList.dataset.hiddenOrders='';hiddenList.open=hiddenOpen;hiddenList.style.cssText='margin:12px 0;padding:10px;border:1px solid #cbd5e1;border-radius:8px';
 const hiddenTitle=document.createElement('summary');hiddenTitle.textContent='Скрытые заказы ('+hiddenOrders.length+')';hiddenTitle.style.cssText='font-weight:700;cursor:pointer;color:#174b88';hiddenList.append(hiddenTitle);
 for(const o of hiddenOrders){const line=document.createElement('div');line.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 0;border-top:1px solid #e2e8f0';const name=document.createElement('span');name.textContent=[o.order_no,o.title,o.stage].filter(Boolean).join(' — ');const restore=document.createElement('button');restore.type='button';restore.className='btn';restore.textContent='Вернуть в таблицу';restore.onclick=()=>setHidden(o,false,restore);line.append(name,restore);hiddenList.append(line);}
 if(!hiddenOrders.length){const empty=document.createElement('p');empty.className='muted';empty.textContent='Нет скрытых заказов';hiddenList.append(empty);}
 root.querySelector('table').before(hiddenList,status);
 totals();liveSync.remember(root);accountSnapshot=snapshot;root.scrollLeft=scroll;return true;
 }
 function edit(id){
  const o=rows.find(x=>String(x.id)===id);if(!o)return;
  const dialog=document.createElement('dialog');
  dialog.style.cssText='width:min(440px,90vw);max-height:85vh;overflow:auto;border:1px solid #ccc;border-radius:12px;padding:20px';
  dialog.innerHTML=`<form><h2>Редактирование производства</h2><p>${esc(o.order_no)} — ${esc(o.title)}</p><label>Ответственный<input name="manager" value="${esc(o.manager)}"></label><label>Дата запуска<input type="date" name="production_start" value="${esc(o.production_start)}"></label><label>Плановая готовность<input type="date" name="production_due" value="${esc(o.production_due)}"></label><label>Этап<select name="production_stage">${steps.map(x=>`<option ${x===stageOf(o)?'selected':''}>${esc(x)}</option>`).join('')}</select></label><label>Комментарий / контроль качества<textarea name="quality_notes">${esc(o.quality_notes)}</textarea></label><p role="alert"></p><button class="btn primary" type="submit">Сохранить и закрыть</button> <button class="btn" type="button" data-cancel>Отмена</button></form>`;
  document.body.appendChild(dialog);const form=dialog.querySelector('form');
  dialog.addEventListener('close',()=>dialog.remove(),{once:true});
  form.querySelector('[data-cancel]').onclick=()=>dialog.close();
  form.onsubmit=async e=>{
   e.preventDefault();const button=form.querySelector('[type=submit]');button.disabled=true;
   try{const values=Object.fromEntries(new FormData(form));for(const k of ['production_start','production_due'])values[k]=values[k]||null;
    const {data,error}=await db.from('furniture_orders').update({...values,updated_at:new Date().toISOString()}).eq('id',id).select('id');
    if(error||!data?.length)throw new Error(error?.message||'Нет доступа к изменению заказа');
    dialog.close();await load();
   }catch(error){form.querySelector('[role=alert]').textContent=error.message;button.disabled=false;}
  };
  dialog.showModal();
 }
 async function move(id,stage){
  if(moving)return;moving=true;try{
  const {data:{user}}=await db.auth.getUser();
  if(!steps.includes(stage)||!rows.some(o=>String(o.id)===id))return;
  const {data,error}=await db.from('furniture_orders').update({production_stage:stage,updated_at:new Date().toISOString()}).eq('id',id).eq('stage','Производство').select('id');
  if(error||!data?.length){alert('Не удалось изменить этап: '+(error?.message||'Заказ недоступен'));load();return;}
  await db.from('furniture_production_events').insert({order_id:id,stage,details:'Этап производства изменён',created_by:user?.id||null});
  await load();
  }finally{moving=false;}
 }
 async function qcPrompt(id){
  const result=prompt('Результат контроля качества: пройдено / есть замечания / не пройдено');
  if(!result)return;
  const notes=prompt('Комментарий или выявленные дефекты (можно оставить пустым):')||'';
  const passed=/пройдено|готово|ok|успешно/i.test(result)&&!/не пройдено|не готово/i.test(result);
  const {data:{user}}=await db.auth.getUser();
  const {error}=await db.from('furniture_quality_checks').insert({order_id:id,result,notes,passed,checked_by:user?.id||null});
  if(error){alert('Не удалось сохранить проверку: '+error.message);return;}
  if(passed){
   const {error:updateError}=await db.from('furniture_orders').update({production_stage:'Готово',quality_notes:notes,updated_at:new Date().toISOString()}).eq('id',id);
   if(updateError)alert('Проверка сохранена, но этап заказа не обновлён: '+updateError.message);
   else await db.from('furniture_production_events').insert({order_id:id,stage:'Готово',details:'Контроль качества пройден. '+notes,created_by:user?.id||null});
  } else {
   await db.from('furniture_orders').update({production_stage:'Запущено',quality_notes:notes,updated_at:new Date().toISOString()}).eq('id',id);
  }
  await load();
 }
 async function loadQC(){
  const panel=$('prodQcPanel');if(!panel)return;panel.classList.toggle('hidden');
  if(panel.classList.contains('hidden'))return;
  const {data,error}=await db.from('furniture_quality_checks').select('*,furniture_orders(order_no,title,client_name)').order('created_at',{ascending:false}).limit(100);
  $('prodQcRows').innerHTML=error?`<p class="error">${esc(error.message)}</p>`:(data?.length?data.map(x=>`<div class="prod-card"><b>${esc(x.furniture_orders?.order_no||'Заказ')} · ${esc(x.furniture_orders?.title||'')}</b><div>${esc(x.result)} — ${esc(x.notes||'Без комментария')}</div><div class="small">${x.created_at?new Date(x.created_at).toLocaleString('ru-RU'):''}</div></div>`).join(''):'Проверок пока нет.');
 }
 let initialized=false;
 function init(){
  if(initialized||typeof db==='undefined'||!$('production'))return;
  initialized=true;
  ensure();
  sync=liveSync.create(db,()=>load(true),syncBlocked);
  const original=window.tab;
  if(typeof original==='function')window.tab=function(id){original(id);if(id==='production'){load();sync.start();}else{sync.stop();boardVersion++;accountVersion++;}};
  if(!$('production').classList.contains('hidden')){load();sync.start();}
 }
 function waitForAuth(){
  if(window.__crmAuthenticated){init();return;}
  window.addEventListener('crm:authenticated',init,{once:true});
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',waitForAuth,{once:true});else waitForAuth();
})();
