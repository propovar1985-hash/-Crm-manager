/* CRM «Мастер мебельщик» — просчёты мебели */
(() => {
 'use strict';
 const $=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let estimates=[],orders=[],measurements=[],estimateCatalog=[],active=null,items=[],costLines=[],costLinesLoadError=false,catalogLoadError=false,wardrobePreviewImage='';
 const SHEET_AREA=5.796;
 const css=document.createElement('style');css.textContent=`
 #calc .c-toolbar{display:flex;gap:9px;flex-wrap:wrap;margin:12px 0}
 .c-modal{position:fixed;inset:0;background:#10182888;z-index:1050;display:none;justify-content:flex-end}.c-modal.open{display:flex}.c-summary{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:18px 0;padding-top:14px;border-top:1px solid var(--line)}.c-total{display:flex;flex-direction:column;gap:6px;padding:14px;border-radius:10px;background:#f2f6ff}.c-total b{font-size:20px}.c-total-grand{grid-column:1/-1;background:#e8efff}.c-total-grand b{font-size:26px}@media(max-width:650px){.c-summary{grid-template-columns:1fr}.c-total-grand{grid-column:auto}}.c-catalog-modal{position:fixed;inset:0;background:#10182899;z-index:120;display:none;align-items:center;justify-content:center;padding:16px}.c-catalog-modal.open{display:flex}.c-catalog-card{background:#fff;border-radius:14px;padding:20px;width:min(480px,100%);max-height:90vh;overflow:auto;box-shadow:0 18px 60px #10182844}.c-catalog-card label{display:flex;flex-direction:column;gap:5px;margin:10px 0;font-size:13px;font-weight:600}.c-catalog-card input,.c-catalog-card select{width:100%;padding:10px;border:1px solid var(--line);border-radius:8px}.c-catalog-actions{display:flex;justify-content:flex-end;gap:8px;margin-top:16px}
 .c-panel{background:#fff;width:100%;height:100%;max-width:none;box-sizing:border-box;overflow:auto;padding:22px}
 .c-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}.c-grid label{display:flex;flex-direction:column;gap:5px;font-size:12px;font-weight:700}.c-grid .wide{grid-column:1/-1}
 .c-items{width:100%;border-collapse:collapse;white-space:nowrap}.c-items th,.c-items td{padding:7px;border-bottom:1px solid var(--line)}.c-items input,.c-items select{min-width:85px;padding:7px}.c-items th{white-space:normal;min-width:100px}.c-items th:nth-child(5),.c-items th:nth-child(6){min-width:155px}.c-items td:nth-child(5) input,.c-items td:nth-child(6) input{min-width:125px}
 .c-summary{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:14px 0}.c-total{background:#f2f6ff;border-radius:10px;padding:12px}.c-total b{display:block;font-size:19px;margin-top:5px}
 .c-summary{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;margin:18px 0;padding:14px;background:#f7f9fc;border:1px solid #dce5f3;border-radius:14px}
 .c-total{min-width:0;background:#eaf1ff;border:1px solid #d5e2fb;border-radius:11px;padding:14px 16px;color:#23395d}
 .c-total .small{display:block;color:#526783;font-size:11px;font-weight:700;letter-spacing:.035em}
 .c-total b{display:block;margin-top:7px;font-size:21px;color:#173b70;font-variant-numeric:tabular-nums}
 .c-total-grand{grid-column:1/-1;background:#dce9ff;border-color:#a9c6f5}
 .c-total-grand b{font-size:29px;color:#123d7a}
 .c-manager{display:grid;grid-template-columns:1fr auto;align-items:center;gap:8px 14px}
 .c-manager-label{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:12px;font-weight:700;color:#29466f}
 .c-manager-label input{width:88px;padding:8px;border:1px solid #a9bfdf;border-radius:7px;background:#fff;font:inherit}
 .c-manager-toggle{display:flex;align-items:center;gap:7px;font-size:12px;color:#526783}
 .c-manager .small,.c-manager b{grid-column:1/-1}
 @media(max-width:650px){.c-summary{grid-template-columns:1fr}.c-total-grand{grid-column:auto}.c-manager{grid-template-columns:1fr}.c-manager .small,.c-manager b{grid-column:auto}.c-manager-label{justify-content:space-between}}
 .c-list{display:grid;gap:9px}.c-row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:13px;border:1px solid var(--line);border-radius:10px}.c-row-actions{display:flex;align-items:center;gap:8px;flex-shrink:0}.c-row-actions .danger{color:#b42318;border-color:#f1c7c7;background:#fff}
 @media(max-width:650px){.c-panel{padding:13px}.c-grid{grid-template-columns:1fr}.c-grid .wide{grid-column:auto}.c-summary{grid-template-columns:1fr}.c-row{flex-direction:column;align-items:stretch}.c-row-actions{justify-content:flex-end}}
 `;document.head.appendChild(css);
 function ensure(){
  const s=$('calc');if(!s)return;
  s.innerHTML=`<div class="head"><div><h1>Просчёты мебели</h1><div class="muted">Расчёт материалов, кромки, фурнитуры и стоимости по деталям</div></div><button class="btn primary" id="cNew">＋ Новый просчёт</button></div>
  <div class="panel"><div class="c-toolbar"><input id="cSearch" placeholder="Поиск по клиенту или изделию"><button class="btn" id="cRefresh">Обновить</button></div><div id="cRows" class="c-list">Загрузка…</div></div>
  <div class="c-modal" id="cModal"><div class="c-panel"><div class="head"><div><div class="small" id="cNo">НОВЫЙ ПРОСЧЁТ</div><h2>Расчёт мебели</h2></div><div style="display:flex;gap:8px;flex-wrap:wrap"><button type="button" class="btn" id="cWardrobe">▦ Конструктор шкафа</button><button type="button" class="btn primary" id="cPrint">Печать / PDF</button><button class="btn" id="cClose">Закрыть ✕</button></div></div>
  <form id="cForm"><input type="hidden" name="id"><div class="c-grid">
  <label>Клиент *<input name="client_name" required></label><label>Название изделия *<input name="title" required placeholder="Кухня, шкаф, гардеробная"></label>
  <label>Привязать к заказу<select name="order_id"><option value="">Без привязки</option></select></label><label>Связанный замер<select name="measurement_id"><option value="">Не выбран</option></select></label>
  <label>Статус<select name="status"><option>Черновик</option><option>На согласовании</option><option>Согласован</option><option>Архив</option></select></label>
  
  
  </div><h3>Детали изделия</h3><div class="c-grid" style="margin:10px 0"><label>Материал корпуса для всех деталей<select id="cDefaultMaterial"></select><span class="small">Общая цена за лист, ₽</span><input id="cMaterialPrice" type="number" min="0" step="100"></label><label>Материал фасадов<select id="cDefaultFacade"></select><span class="small">Цена облицовки за 1 м², ₽</span><input id="cFacadePrice" type="number" min="0" step="100"><span class="small">Стоимость считается автоматически: ширина × высота × количество ÷ 1 000 000 × цена за м².</span></label><label>ХДФ для задней стенки<select id="cDefaultHdf"></select><span class="small">Общая цена за лист ХДФ, ₽</span><input id="cHdfPrice" type="number" min="0" step="100"></label><label>Кромка для всех деталей<select id="cDefaultEdge"></select><span class="small">Общая цена за метр, ₽</span><input id="cEdgePrice" type="number" min="0" step="100"></label><label>Формат листа ЛДСП<select id="cSheetFormat"><option value="2800x2070">2800 × 2070 мм</option><option value="2750x1830">2750 × 1830 мм</option></select></label></div><div class="small">Материал корпуса автоматически назначается всем деталям, кроме фасадов. Для фасадов действует отдельный общий выбор. Выбранная кромка применяется ко всем четырём сторонам каждой детали.</div><div class="scroll"><table class="c-items"><thead><tr><th>Деталь</th><th>Материал</th><th>Ширина, мм</th><th>Высота, мм</th><th>Кол-во</th><th></th></tr></thead><tbody id="cItemRows"></tbody></table></div><div class="small" style="margin:7px 0 12px">Цена выбранного материала, облицовки и кромки задаётся один раз в общих полях выше и автоматически применяется ко всем деталям с этим выбором.</div><div id="cCuttingSummary" class="panel" style="margin-top:10px"></div>
  <div class="c-toolbar"><button type="button" class="btn" id="cAddItem">＋ Добавить деталь</button></div><h3>Прайс и деталировка по разделам</h3><div class="small">Выбери позицию из выпадающего списка. Цена и единица измерения подставятся из твоей таблицы.</div><div id="cCostSections"></div>
  <div class="c-grid">
  <label class="wide">Примечание<textarea name="notes"></textarea></label></div>
  <div id="cSummary" class="c-summary"></div><div class="actions"><button type="button" class="btn" id="cCancel">Отмена</button><button class="btn primary">Сохранить просчёт</button></div></form></div></div><div class="c-catalog-modal" id="cCatalogModal" role="dialog" aria-modal="true" aria-labelledby="cCatalogTitle"><div class="c-catalog-card"><div class="head"><h3 id="cCatalogTitle">Новая позиция прайса</h3><button type="button" class="btn" id="cCatalogClose">✕</button></div><form id="cCatalogForm"><label>Раздел<select id="cCatalogCategory" required></select></label><label>Группа<input id="cCatalogSubgroup" maxlength="120" placeholder="Например, направляющие"></label><label>Наименование<input id="cCatalogName" maxlength="200" required placeholder="Введите название позиции"></label><label>Единица измерения<select id="cCatalogUnit" required><option value="шт">шт</option><option value="лист">лист</option><option value="м">м</option><option value="м²">м²</option><option value="компл">компл</option><option value="упак">упак</option><option value="кг">кг</option><option value="услуга">услуга</option></select></label><label>Цена, ₽<input id="cCatalogPrice" type="number" min="0" step="100" value="0" required></label><label>Поставщик<input id="cCatalogSupplier" maxlength="160" placeholder="Необязательно"></label><div id="cCatalogError" class="error" style="display:none"></div><div class="c-catalog-actions"><button type="button" class="btn" id="cCatalogCancel">Отмена</button><button type="submit" class="btn primary" id="cCatalogSave">Создать позицию</button></div></form><div class="c-catalog-existing"><h4>Существующие позиции прайса</h4><div id="cCatalogExistingList" class="small"></div></div></div></div>`;
  $('cNew').type='button';$('cWardrobe').type='button';$('cNew').onclick=()=>open();$('cWardrobe').onclick=()=>{if(!active){$('cForm').reset();items=[blank()];costLines=[];fillSelects();$('cForm').elements.status.value='Черновик';$('cNo').textContent='НОВЫЙ ПРОСЧЁТ';$('cModal').classList.remove('open');}if(typeof window.openWardrobeBuilder==='function'){window.openWardrobeBuilder();}else{window.dispatchEvent(new CustomEvent('crm:open-wardrobe-builder'));}};$('cClose').onclick=close;$('cPrint').onclick=printEstimate;$('cCancel').onclick=close;$('cModal').onclick=e=>{if(e.target.id==='cModal')close()};
  $('cSearch').oninput=render;$('cRefresh').onclick=load;$('cAddItem').onclick=()=>{const x=blank();if($('cDefaultMaterial')?.value)setMaterial(x,$('cDefaultMaterial').value);if($('cDefaultEdge')?.value)setEdge(x,$('cDefaultEdge').value);items.push(x);drawItems()};
  $('cForm').onsubmit=save;$('cForm').oninput=summary;
  $('cCatalogClose').onclick=closeCatalogModal;$('cCatalogCancel').onclick=closeCatalogModal;$('cCatalogModal').onclick=e=>{if(e.target.id==='cCatalogModal')closeCatalogModal()};$('cCatalogForm').onsubmit=createCatalogPosition;$('cCatalogCategory').onchange=renderCatalogExistingList;$('cCatalogExistingList').onclick=handleCatalogExistingAction;
 }
 let commonMaterialPrice=0,commonFacadePrice=0,commonHdfPrice=0,commonEdgePrice=0;
 const blank=()=>({item_name:nextDetailName('Боковина'),material:'',catalog_item_id:'',material_price_sheet:commonMaterialPrice,edge_catalog_item_id:'',edge_name:'',edge_price_per_m:commonEdgePrice,edge_sides:{top:true,right:true,bottom:true,left:true},edge_m:0,width_mm:0,height_mm:0,quantity:1,supplier_id:'',supplier_name:'',supplier_discount_percent:0});
 function selectedCatalog(id){return estimateCatalog.find(p=>p.id===id)||excelHardware.find(p=>p.id===id)||excelFacades.find(p=>p.id===id)||null}
 const detailTypes=['Боковина','Полка','Перегородка','Дно','Крышка','Цоколь','Фасад','Дверь','Задняя стенка','Планка','Деталь ящика','Другое'];
 function detailBase(name){const v=String(name||'').replace(/^Шкаф\s+\d+\s+—\s*/i,'').trim();return detailTypes.find(t=>v===t||v.startsWith(t+' ')||v.startsWith(t+' —'))||v||'Деталь'}
 function nextDetailName(base,skip=-1){return base+' '+(items.filter((x,i)=>i!==skip&&detailBase(x.item_name)===base).length+1)}
 function isFacadeItem(x){const n=String(x?.item_name||'').replace(/^Шкаф\s+\d+\s+—\s*/i,'').trim();return /^(Фасад распашной|Фасад\s+\d+|Дверь)(\s|—|$)/i.test(n)}
 function materialOptions(selected=''){return '<option value="">Выбрать листовой материал…</option>'+estimateCatalog.filter(p=>p.is_active&&p.category==='Материалы'&&p.unit==='лист').map(p=>'<option value="'+esc(p.id)+'" '+(p.id===selected?'selected':'')+'>'+esc(p.item_name)+' · '+money(p.source_price)+'/лист</option>').join('')}
  function hdfOptions(selected=''){return '<option value="">Выбрать ХДФ…</option>'+estimateCatalog.filter(p=>p.is_active&&p.category==='Материалы'&&p.unit==='лист'&&/ХДФ/i.test(p.item_name)).map(p=>'<option value="'+esc(p.id)+'" '+(p.id===selected?'selected':'')+'>'+esc(p.item_name)+' · '+money(p.source_price)+'/лист</option>').join('')}
  function isHdfItem(x){return /ХДФ/i.test(String(x.material||selectedCatalog(x.catalog_item_id)?.item_name||''))}
  function findMaterialCatalog(name){const n=String(name||'').trim().toLocaleUpperCase('ru');return estimateCatalog.find(p=>p.is_active&&p.category==='Материалы'&&p.unit==='лист'&&(String(p.item_name||'').trim().toLocaleUpperCase('ru')===n||(/ХДФ/i.test(n)&&/ХДФ/i.test(p.item_name))))||null}
 const excelFacades=[['ФАСАДЫ КРАШЕНЫЕ ОТ:',16000,'м²'],['ФАСАДЫ ПВХ ПЛЕНКА ОТ:',7500,'шт'],['ФАСАЫ FENIX',20000,'шт'],['ФАСАДЫ AGT СУПРАМАТ ОТ:',0,'шт'],['ШПОН',30000,'м²'],['КРОМКА AGT СУПРАМАТ ОТ:',120,'м'],['ФАСАДЫ АЛЮМИНИЕВЫЕ СТЕКЛО ОТ:',16000,'м²'],['СТОЛЕШНИЦА 3000 ММ КЕДР',5350,'шт'],['КРОМКА СТОЛЕШНИЦЫ КЕДР 3М',1000,'м'],['СТЕНОВАЯ ПАНЕЛЬ КЕДР 3000ММ',1600,'шт'],['ДВЕРИ КУПЕ',200,'шт'],['ЗЕРКАЛО',0,'шт']].map((x,i)=>({id:'excel-facade-'+i,category:'Облицовка и фасады',subgroup:'Облицовка',item_name:x[0],source_price:x[1],unit:x[2],is_active:true,excelFallback:true}));
 function facadeAreaPricing(p){const n=String(p?.item_name||'').toLocaleUpperCase('ru');return /КРАШЕН|ПВХ|FENIX|ШПОН|АЛЮМИНИЕВЫЕ.*СТЕКЛО|СТЕКЛО/.test(n)}
 function facadeUnit(p){return p?.category==='Материалы'?'лист':'м²'}
 function facadeOptions(selected=''){let rows=estimateCatalog.filter(p=>p.is_active&&(p.category==='Облицовка и фасады'||(p.category==='Материалы'&&p.unit==='лист'&&/ЛДСП/i.test(p.item_name))));const names=new Set(rows.map(p=>String(p.item_name||'').trim().toLocaleUpperCase('ru')));rows=rows.concat(excelFacades.filter(p=>!names.has(p.item_name.trim().toLocaleUpperCase('ru'))));return '<option value="">Выбрать материал фасада…</option>'+rows.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===selected?'selected':'')+'>'+esc(p.item_name)+' · '+money(p.source_price)+'/'+esc(facadeUnit(p))+'</option>').join('')}
 function edgeOptions(selected=''){return '<option value="">Без кромки</option>'+estimateCatalog.filter(p=>p.is_active&&p.category==='Материалы'&&p.unit==='м'&&p.item_name.toLocaleUpperCase('ru').includes('КРОМКА')).map(p=>'<option value="'+esc(p.id)+'" '+(p.id===selected?'selected':'')+'>'+esc(p.item_name)+' · '+money(p.source_price)+'/м</option>').join('')}
 function setMaterial(item,id){const p=selectedCatalog(id);item.catalog_item_id=p?.id||'';item.material=p?.item_name||'';const price=p?.category==='Облицовка и фасады'?commonFacadePrice:(/ХДФ/i.test(String(p?.item_name||''))?commonHdfPrice:commonMaterialPrice);item.material_price_sheet=Number(price||p?.source_price||0);item.source_material_price_m2=item.material_price_sheet;item.material_price_m2=item.material_price_sheet}
 function setEdge(item,id){const p=selectedCatalog(id);item.edge_catalog_item_id=p?.id||'';item.edge_name=p?.item_name||'';item.edge_price_per_m=Number(commonEdgePrice||p?.source_price||0);item.edge_sides={top:true,right:true,bottom:true,left:true};item.edge_m=calcEdgeLength(item)}
 function calcEdgeLength(item){const w=Number(item.width_mm||0),h=Number(item.height_mm||0),s=item.edge_sides||{};return ((s.top?w:0)+(s.bottom?w:0)+(s.left?h:0)+(s.right?h:0))*Number(item.quantity||0)/1000}
 function cuttingPlan(){
  const kerf=Math.max(0,Number($('cKerf')?.value||3)),format=$('cSheetFormat')?.value||'2800x2070',[W,H]=format.split('x').map(Number),groups=new Map();
  items.forEach(it=>{
   const width=Number(it.width_mm),height=Number(it.height_mm);
   if(!(width>0&&height>0))return;
   const isFacade=isFacadeItem(it);
   let p=selectedCatalog(it.catalog_item_id);
   if(!p&&(isHdfItem(it)||/ЛДСП/i.test(it.material||'')))p=findMaterialCatalog(it.material)||null;
   const hdf=isHdfItem(it)||/ХДФ/i.test(String(p?.item_name||''));
   const rawLdsp=!p&&/ЛДСП/i.test(it.material||'');if(!p&&!hdf&&!rawLdsp)return;
   if(!hdf&&!rawLdsp&&p?.unit!=='лист')return;
   if(isFacade&&!rawLdsp&&!(p?.category==='Материалы'&&/ЛДСП/i.test(String(p?.item_name||''))))return;
   const key=p?.id||it.catalog_item_id||String(it.material||'ХДФ'),price=Number(it.material_price_sheet||p?.source_price||0),groupKey=key+'|'+price;
   if(!groups.has(groupKey))groups.set(groupKey,{name:p?.item_name||it.material||'ХДФ',price,parts:[],oversized:[]});
   for(let n=0;n<Math.max(1,Number(it.quantity||1));n++)groups.get(groupKey).parts.push({w:width+kerf,h:height+kerf,label:it.item_name});
  });
  const result=[];
  for(const g of groups.values()){
   const sheets=[];
   const prune=free=>{
    for(let i=free.length-1;i>=0;i--){
     let contained=false;
     for(let j=0;j<free.length;j++){if(i===j)continue;const a=free[i],b=free[j];if(a.x>=b.x&&a.y>=b.y&&a.x+a.w<=b.x+b.w&&a.y+a.h<=b.y+b.h){contained=true;break}}
     if(contained)free.splice(i,1);
    }
   };
   const place=(sheet,placed)=>{
    const next=[];
    sheet.free.forEach(r=>{
     if(placed.x>=r.x+r.w||placed.x+placed.w<=r.x||placed.y>=r.y+r.h||placed.y+placed.h<=r.y){next.push(r);return}
     if(placed.x>r.x)next.push({x:r.x,y:r.y,w:placed.x-r.x,h:r.h});
     if(placed.x+placed.w<r.x+r.w)next.push({x:placed.x+placed.w,y:r.y,w:r.x+r.w-(placed.x+placed.w),h:r.h});
     if(placed.y>r.y)next.push({x:r.x,y:r.y,w:r.w,h:placed.y-r.y});
     if(placed.y+placed.h<r.y+r.h)next.push({x:r.x,y:placed.y+placed.h,w:r.w,h:r.y+r.h-(placed.y+placed.h)});
    });
    sheet.free=next.filter(r=>r.w>0&&r.h>0);prune(sheet.free);sheet.parts.push(placed);
   };
   g.parts.sort((a,b)=>Math.max(b.w,b.h)-Math.max(a.w,a.h)||b.w*b.h-a.w*a.h);
   for(const part of g.parts){
    let best=null;
    sheets.forEach((sheet,si)=>sheet.free.forEach(r=>{
     [[part.w,part.h,false],[part.h,part.w,true]].forEach(([pw,ph,rotated])=>{
      if(pw>r.w||ph>r.h)return;
      const short=Math.min(r.w-pw,r.h-ph),long=Math.max(r.w-pw,r.h-ph),score=short*100000+long;
      if(!best||score<best.score)best={si,x:r.x,y:r.y,w:pw,h:ph,rotated,score};
     });
    }));
    if(!best){
     let first=null;
     [[part.w,part.h,false],[part.h,part.w,true]].forEach(([pw,ph,rotated])=>{
      if(pw>W||ph>H)return;
      const short=Math.min(W-pw,H-ph),long=Math.max(W-pw,H-ph),score=short*100000+long;
      if(!first||score<first.score)first={x:0,y:0,w:pw,h:ph,rotated,score};
     });
     if(!first){g.oversized.push({label:part.label,w:part.w-kerf,h:part.h-kerf});continue}
     sheets.push({parts:[],free:[{x:0,y:0,w:W,h:H}]});best={...first,si:sheets.length-1};
    }
    const placed={x:best.x,y:best.y,w:best.w,h:best.h,label:part.label,rotated:best.rotated};
    place(sheets[best.si],placed);
   }
   result.push({name:g.name,price:g.price,sheets:sheets.filter(s=>s.parts.length).map(s=>s.parts),count:sheets.filter(s=>s.parts.length).length,oversized:g.oversized});
  }
  return result;
 }
 function calculateDetailCosts(){
  const plans=cuttingPlan();let sheetsCost=0,edgeMeters=0,edgeCost=0;
  plans.forEach(p=>sheetsCost+=p.count*p.price);
  items.forEach(x=>{const m=calcEdgeLength(x);x.edge_m=m;edgeMeters+=m;edgeCost+=m*Number(x.edge_price_per_m||0)});
   const facadeCost=items.reduce((sum,it)=>{if(!isFacadeItem(it))return sum;const p=selectedCatalog(it.catalog_item_id);if(!p||p.category!=='Облицовка и фасады')return sum;const area=Number(it.width_mm||0)*Number(it.height_mm||0)/1000000*Number(it.quantity||0);return sum+area*Number(it.material_price_sheet||p.source_price||0)},0);
  return {plans,sheetsCost,edgeMeters,edgeCost,facadeCost,total:sheetsCost+edgeCost+facadeCost};
 }
 const costCategories=['Материалы','Облицовка и фасады','Фурнитура','Шкафы-купе','Лицевая фурнитура','Крепёж','Свет','Комплектующие','Работы и доставка'];
 
 const blankCost=()=>({category:'Фурнитура',item_name:'',unit:'шт',quantity:1,unit_price:0,source_unit_price:0});
 const serviceDefaults=[
  ['ДОСТАВКА МАТЕРИАЛА',2000,'услуга'],
  ['ЗАМЕР',0,'услуга'],
  ['ДОСТАВКА',2000,'услуга'],
  ['ПРЕДСБОРКА',0,'услуга'],
  ['СБОРКА НА АДРЕСЕ 10%',4000,'услуга'],
  ['ФОРС-МАЖОР',5000,'услуга']
 ];
 function ensureServiceLines(){
  costLines=costLines.filter(x=>!String(x.item_name||'').trim().toLocaleUpperCase('ru').startsWith('СТОИМОСТЬ РАБОТЫ НА ПРОИЗВОДСТВЕ'));
  costLines.forEach(x=>{if(x.category==='Работы и доставка'){x.unit='услуга';x.unit_price=Number(x.quantity||1)*Number(x.unit_price||0);x.source_unit_price=x.unit_price;x.quantity=1;}});
  serviceDefaults.forEach(([name,price,unit])=>{if(!costLines.some(x=>x.category==='Работы и доставка'&&x.item_name===name))costLines.push({category:'Работы и доставка',item_name:name,unit,quantity:1,unit_price:price,source_unit_price:price});});
 }
 function money(v){return Number(v||0).toLocaleString('ru-RU',{maximumFractionDigits:2})+' ₽'}
 const excelHardware=[
  ['ПЕТЛB BLUM',500,'шт'],['ПЕТЛИ UNIHOPPER',120,'шт'],['ПЕТЛИ БОЯРД',100,'шт'],['ПЕТЛИ HETTICH',380,'шт'],
  ['НАПРАВЛЯЮЩИЕ BLUM',5000,'шт'],['НАПРАВЛЯЮЩИЕ UNIHOPPER',750,'шт'],['НАПРАВЛЯЮЩИЕ БОЯРД',1000,'шт'],['НАПРАВЛЯЮЩИЕ HETTICH',1600,'шт'],
  ['VB',12,'шт'],['ГАЗЛИФТ',0,'шт'],['ПЛАНКА ТОРЦЕВАЯ ДЛЯ СТОЛЕШНИЦЫ КЕДР',180,'шт'],
  ['ПЛАНКА СОЕДИНИТЕЛЬНАЯ ДЛЯ СТОЛЕШНИЦЫ КЕДР',235,'шт'],['СОЕДИНИТЕЛЬ СТЕНОВОЙ ПАНЕЛИ',250,'шт'],
  ['ПЛИНТУС СТОЛЕШНИЦЫ 3 М',700,'шт'],['ОПОРЫ КУХОННЫЕ',30,'шт'],['ЦОКОЛЬ ПЛАСТИКОВЫЙ 4М',1100,'шт'],
  ['ФИТИНГИ ЦОКОЛЯ',45,'шт'],['РЕШЕТКА АЛЮМИННИЕВАЯ',350,'шт'],['ВЕНТИЛЯЦИЯ ТРУБЫ',450,'шт'],
  ['ШТАНГА ДЛЯ ОДЕЖДЫ ОВАЛЬНАЯ 2000ММ',1000,'шт'],['КОМАРЫ ОБЫЧНЫЕ',120,'шт']
 ].map((x,i)=>({id:'excel-hardware-'+i,category:'Фурнитура',subgroup:'Фурнитура',item_name:x[0],source_price:x[1],unit:x[2],is_active:true,excelFallback:true}));
 function catalogOptions(category,selected,unitFilter,selectedName){
  let rows=estimateCatalog.filter(p=>p.is_active&&(!category||p.category===category)&&(!unitFilter||p.unit===unitFilter));
  if(category==='Фурнитура'){
   const names=new Set(rows.map(p=>String(p.item_name||'').trim().toLocaleUpperCase('ru')));
   rows=rows.concat(excelHardware.filter(p=>!names.has(p.item_name.trim().toLocaleUpperCase('ru'))));
  }
  return '<option value="">Выбрать из прайса пользователя…</option>'+rows.map(p=>'<option value="'+esc(p.id)+'" '+(p.id===selected||(!selected&&selectedName&&p.item_name===selectedName)?'selected':'')+'>'+esc(p.subgroup+' · '+p.item_name)+' · '+money(p.source_price)+' / '+esc(p.unit)+'</option>').join('');
 }
 function applyEstimateCatalog(target,id,kind){const p=estimateCatalog.find(x=>x.id===id);if(!p)return;target.catalog_item_id=p.id;target.item_name=p.item_name;target.unit=p.unit||'шт';target.supplier_name=p.supplier_name||'Прайс пользователя';target.supplier_id='';target.supplier_discount_percent=0;target.price_checked_at=p.updated_at||new Date().toISOString();if(kind==='material'){const price=Number(p.source_price||0);target.material=p.item_name;target.source_material_price_m2=price;target.material_price_m2=price}else{target.source_unit_price=Number(p.source_price||0);target.unit_price=Number(p.source_price||0)}}
 let managerCommissionPercent=5,managerCommissionEnabled=true;
 try{const saved=JSON.parse(localStorage.getItem('crmManagerCommissionSettings')||'null');if(saved&&typeof saved==='object'){managerCommissionPercent=Math.min(100,Math.max(0,Number(saved.percent??5)||0));managerCommissionEnabled=saved.enabled!==false}}catch(e){}
 function calc(){
  const sums=Object.fromEntries(costCategories.map(c=>[c,0]));
  costLines.forEach(x=>{const amount=Number(x.quantity||0)*Number(x.unit_price||0);sums[x.category]=(sums[x.category]||0)+amount});
  const detail=calculateDetailCosts();
  const materials=costCategories.filter(c=>c!=='Работы и доставка').reduce((a,c)=>a+(sums[c]||0),0)+detail.total;
  const service=Number(sums['Работы и доставка']||0);
  const base=materials+service,margin=base*0.80,subtotal=base+margin;
  const managerCommission=managerCommissionEnabled?subtotal*managerCommissionPercent/100:0;
  const total=subtotal+managerCommission;
  return {materials,service,base,margin,subtotal,managerCommission,managerCommissionPercent,total,sums,detail};
 }
 function summary(){
  const host=$('cSummary');if(!host)return;
  const x=calc();
  host.innerHTML='<div class="c-total"><span class="small">СТОИМОСТЬ МАТЕРИАЛОВ</span><b>'+money(x.materials)+'</b></div>'+
   '<div class="c-total"><span class="small">СТОИМОСТЬ РАБОТ</span><b>'+money(x.service)+'</b></div>'+
   '<div class="c-total"><span class="small">МАРЖА (80%)</span><b>'+money(x.margin)+'</b></div>'+
   '<div class="c-total c-manager"><label class="c-manager-label">КОЭФФИЦИЕНТ МЕНЕДЖЕРА, %<input id="cManagerCommissionPercent" type="number" min="0" max="100" step="0.1" value="'+managerCommissionPercent+'"></label><label class="c-manager-toggle"><input id="cManagerCommissionEnabled" type="checkbox" '+(managerCommissionEnabled?'checked':'')+'> Учитывать комиссию</label><span class="small">Комиссия менеджера</span><b id="cManagerCommissionAmount">'+money(x.managerCommission)+'</b></div>'+
   '<div class="c-total c-total-grand"><span class="small">ИТОГОВАЯ СТОИМОСТЬ</span><b id="cGrandTotal">'+money(x.total)+'</b></div>';
  const toggle=$('cManagerCommissionEnabled'),percent=$('cManagerCommissionPercent');
  const persist=()=>{try{localStorage.setItem('crmManagerCommissionSettings',JSON.stringify({enabled:managerCommissionEnabled,percent:managerCommissionPercent}))}catch(e){}};
  if(toggle)toggle.onchange=()=>{managerCommissionEnabled=toggle.checked;persist();summary()};
  if(percent)percent.oninput=()=>{managerCommissionPercent=Math.min(100,Math.max(0,Number(percent.value)||0));persist();const z=calc();const amount=$('cManagerCommissionAmount'),total=$('cGrandTotal');if(amount)amount.textContent=money(z.managerCommission);if(total)total.textContent=money(z.total)};
 }
 function drawItems(){
   const defaults=$('cDefaultMaterial'),facades=$('cDefaultFacade'),hdf=$('cDefaultHdf'),defaultEdge=$('cDefaultEdge');
   const facadeItem=isFacadeItem;
   if(defaults){const current=defaults.value||items.find(x=>x.catalog_item_id&&!facadeItem(x)&&!isHdfItem(x))?.catalog_item_id||'';defaults.innerHTML=materialOptions(current);defaults.onchange=()=>{const p=selectedCatalog(defaults.value);commonMaterialPrice=Number(p?.source_price||0);$('cMaterialPrice').value=commonMaterialPrice;items.forEach(x=>{if(!facadeItem(x)&&!isHdfItem(x))setMaterial(x,defaults.value)});drawItems()}}
   if(facades){const current=facades.value||items.find(x=>x.catalog_item_id&&facadeItem(x))?.catalog_item_id||'';facades.innerHTML=facadeOptions(current);facades.onchange=()=>{const p=selectedCatalog(facades.value);commonFacadePrice=Number(p?.source_price||0);$('cFacadePrice').value=commonFacadePrice;items.forEach(x=>{if(facadeItem(x))setMaterial(x,facades.value)});drawItems()}}
   if(hdf){const hdfDetail=items.find(isHdfItem),current=hdf.value||hdfDetail?.catalog_item_id||'';hdf.innerHTML=hdfOptions(current);const selectedHdf=selectedCatalog(current);if(current){commonHdfPrice=Number(hdfDetail?.material_price_sheet)||Number(selectedHdf?.source_price)||commonHdfPrice||0;if(hdfDetail&&(!Number(hdfDetail.material_price_sheet)||!hdfDetail.material_price_sheet))hdfDetail.material_price_sheet=commonHdfPrice;}$('cHdfPrice').value=commonHdfPrice;hdf.onchange=()=>{const p=selectedCatalog(hdf.value);commonHdfPrice=Number(p?.source_price||0);$('cHdfPrice').value=commonHdfPrice;items.forEach(x=>{if(isHdfItem(x))setMaterial(x,hdf.value)});drawItems()}}
    if(defaultEdge){const current=defaultEdge.value||items.find(x=>x.edge_catalog_item_id)?.edge_catalog_item_id||'';defaultEdge.innerHTML=edgeOptions(current);defaultEdge.onchange=()=>{const p=selectedCatalog(defaultEdge.value);commonEdgePrice=Number(p?.source_price||0);$('cEdgePrice').value=commonEdgePrice;items.forEach(x=>setEdge(x,defaultEdge.value));drawItems()}}
   $('cItemRows').innerHTML=items.map((x,i)=>'<tr><td><select data-i="'+i+'" data-k="item_name">'+detailTypes.map(n=>'<option value="'+esc(n)+'" '+(n===detailBase(x.item_name)?'selected':'')+'>'+esc(n)+'</option>').join('')+'</select><div class="small">'+esc(x.item_name)+'</div></td>'+
    '<td><select data-i="'+i+'" data-k="catalog_item_id">'+(isFacadeItem(x)?facadeOptions(x.catalog_item_id):materialOptions(x.catalog_item_id))+'</select><div class="small">'+esc(x.material||'')+'</div></td><td><input data-i="'+i+'" data-k="width_mm" type="number" min="0" step="1" value="'+Number(x.width_mm||0)+'"></td><td><input data-i="'+i+'" data-k="height_mm" type="number" min="0" step="1" value="'+Number(x.height_mm||0)+'"></td><td><input data-i="'+i+'" data-k="quantity" type="number" min="1" step="1" value="'+Number(x.quantity||1)+'"></td><td><button type="button" class="btn danger" data-del="'+i+'">×</button></td></tr>').join('')||'<tr><td colspan="5" class="empty">Добавьте детали изделия.</td></tr>';
   $('cItemRows').querySelectorAll('[data-i]').forEach(el=>{
    el.onchange=()=>{const x=items[Number(el.dataset.i)],k=el.dataset.k;
     if(k==='item_name'){const wasFacade=facadeItem(x);x[k]=nextDetailName(el.value,Number(el.dataset.i));const nowFacade=facadeItem(x);if(wasFacade!==nowFacade){const id=nowFacade?facades?.value:defaults?.value;if(id)setMaterial(x,id)}}
     else if(k==='catalog_item_id'){setMaterial(x,el.value)}
     else x[k]=Number(el.value);drawItems()};
    el.oninput=()=>{const x=items[Number(el.dataset.i)],k=el.dataset.k;if(['width_mm','height_mm','quantity'].includes(k)){x[k]=Number(el.value);summary();renderCuttingSummary()}};
   });
   const bindCommonPrice=(id,key)=>{const input=$(id);if(!input)return;input.value=key==='material'?commonMaterialPrice:key==='facade'?commonFacadePrice:key==='hdf'?commonHdfPrice:commonEdgePrice;input.oninput=()=>{const value=Math.max(0,Number(input.value||0));if(key==='material')commonMaterialPrice=value;else if(key==='facade')commonFacadePrice=value;else if(key==='hdf')commonHdfPrice=value;else commonEdgePrice=value;items.forEach(x=>{if(key==='material'&&x.catalog_item_id&&(!isFacadeItem(x)||selectedCatalog(x.catalog_item_id)?.category==='Материалы')&&!isHdfItem(x))x.material_price_sheet=value;if(key==='facade'&&x.catalog_item_id&&isFacadeItem(x)&&selectedCatalog(x.catalog_item_id)?.category==='Облицовка и фасады')x.material_price_sheet=value;if(key==='hdf'&&x.catalog_item_id&&isHdfItem(x))x.material_price_sheet=value;if(key==='edge'&&(x.edge_catalog_item_id||x.edge_name))x.edge_price_per_m=value;});summary();renderCuttingSummary();};};bindCommonPrice('cMaterialPrice','material');bindCommonPrice('cFacadePrice','facade');bindCommonPrice('cHdfPrice','hdf');bindCommonPrice('cEdgePrice','edge');
   $('cItemRows').querySelectorAll('[data-del]').forEach(el=>el.onclick=()=>{items.splice(Number(el.dataset.del),1);drawItems()});
   if($('cSheetFormat')){const saved=localStorage.getItem('crm-estimate-sheet-format');if(saved)$('cSheetFormat').value=saved;$('cSheetFormat').onchange=()=>{localStorage.setItem('crm-estimate-sheet-format',$('cSheetFormat').value);renderCuttingSummary();summary()}}
   renderCuttingSummary();summary();
  }
  function renderCuttingSummary(){
  const host=$('cCuttingSummary');if(!host)return;const c=calculateDetailCosts(),format=$('cSheetFormat')?.value||'2800x2070';
  const facadeRows=items.filter(isFacadeItem).map(it=>{
   const p=selectedCatalog(it.catalog_item_id),w=Number(it.width_mm||0),h=Number(it.height_mm||0),qty=Math.max(0,Number(it.quantity||0));
   if(!p||p.category!=='Облицовка и фасады'||w<=0||h<=0||qty<=0)return null;
   const areaOne=w*h/1000000,areaTotal=areaOne*qty,price=Number(it.material_price_sheet||p.source_price||0);
   return {name:it.item_name||'Фасад',material:p.item_name||it.material||'Фасад',w,h,qty,areaOne,areaTotal,price,sum:areaTotal*price};
  }).filter(Boolean);
  const facadeArea=facadeRows.reduce((a,x)=>a+x.areaTotal,0),facadeSum=facadeRows.reduce((a,x)=>a+x.sum,0);
  const facadeReport=facadeRows.length
   ?'<section style="padding:12px;margin:10px 0;border:1px solid var(--line);border-radius:10px"><h3 style="margin:0 0 8px">Подробный расчёт фасадов</h3><div class="scroll"><table class="c-items"><thead><tr><th>Фасад</th><th>Материал</th><th>Размер, мм</th><th>Кол-во</th><th>Площадь 1 шт., м²</th><th>Общая площадь, м²</th><th>Цена за м²</th><th>Сумма</th></tr></thead><tbody>'+facadeRows.map(x=>'<tr><td>'+esc(x.name)+'</td><td>'+esc(x.material)+'</td><td>'+x.w+' × '+x.h+'</td><td>'+x.qty+'</td><td>'+x.areaOne.toFixed(3)+'</td><td>'+x.areaTotal.toFixed(3)+'</td><td>'+money(x.price)+'</td><td><b>'+money(x.sum)+'</b></td></tr>').join('')+'</tbody></table></div><div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:10px"><b>Общая площадь фасадов: '+facadeArea.toFixed(3)+' м²</b><b>ИТОГО фасады: '+money(facadeSum)+'</b></div><div class="small" style="margin-top:6px">Расчёт: ширина × высота ÷ 1 000 000 × количество × цена за м².</div></section>'
   :'<section style="padding:12px;margin:10px 0;border:1px solid var(--line);border-radius:10px"><b>Подробный расчёт фасадов</b><div class="small">Фасады не найдены. Проверьте, что для детали выбран материал из раздела «Облицовка и фасады», указаны размеры и количество.</div><b style="display:block;margin-top:8px">ИТОГО фасады: '+money(0)+'</b></section>';
  host.innerHTML=facadeReport+'<b>Раскрой и кромка</b><div class="small">Лист '+format.replace('x',' × ')+' мм · пропил 3 мм · поворот деталей на 90° разрешён.</div>'+
   (c.plans.length?c.plans.map(p=>'<div style="padding:8px 0;border-bottom:1px solid var(--line)"><b>'+esc(p.name)+': '+p.count+' лист. × '+money(p.price)+' = '+money(p.count*p.price)+'</b>'+(p.oversized?.length?'<div style="margin:7px 0;padding:9px;background:#fff1f0;border-radius:8px;color:#a12622"><b>Не помещается в лист '+format.replace('x',' × ')+' мм:</b> '+p.oversized.map(x=>esc(x.label)+' — '+x.w+' × '+x.h+' мм').join('; ')+'. Увеличьте формат листа или разделите деталь на части.</div>':'')+p.sheets.map((parts,si)=>'<div class="small" style="margin-top:8px">Лист '+(si+1)+'</div><svg viewBox="0 0 560 414" role="img" aria-label="Карта раскроя '+esc(p.name)+'" style="width:100%;max-width:560px;border:1px solid var(--line);background:#fff">'+parts.map((r,ri)=>'<rect x="'+(r.x/5)+'" y="'+(r.y/5)+'" width="'+(r.w/5)+'" height="'+(r.h/5)+'" fill="#dbeafe" stroke="#315b8a" stroke-width="1"/><text x="'+(r.x/5+3)+'" y="'+(r.y/5+12)+'" font-size="10" fill="#172b4d">'+esc(r.label)+(r.rotated?' ↻':'')+'</text>').join('')+'</svg>').join('')+'</div>').join(''):'<div class="small">Выбери листовой материал у деталей, чтобы рассчитать раскрой.</div>')+
   '<div style="padding-top:7px">Кромка: '+c.edgeMeters.toFixed(2)+' м · '+money(c.edgeCost)+'</div><b>Материалы деталировки: '+money(c.total)+'</b>';
 }
 const legacyCatalogSeed=[{"category":"Материалы","subgroup":"Материалы","item_name":"ЛМДФ EGGER","unit":"лист","source_price":7200,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Материалы","subgroup":"Материалы","item_name":"ЛДСП EGGER","unit":"лист","source_price":4300,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Материалы","subgroup":"Материалы","item_name":"ЛДСП EXTRAVERT влагостойкий","unit":"лист","source_price":4000,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Материалы","subgroup":"Материалы","item_name":"ЛДСП ЧФМК","unit":"лист","source_price":2600,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Материалы","subgroup":"Материалы","item_name":"ЛДСП EXTRAVERT","unit":"лист","source_price":3200,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Материалы","subgroup":"Материалы","item_name":"КРОМКА EGGER 0,8 ММ","unit":"м","source_price":40,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Материалы","subgroup":"Материалы","item_name":"КРОМКА ЧФМК 1 ММ","unit":"м","source_price":30,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Материалы","subgroup":"Материалы","item_name":"КРОМКА LAMARTY 1 ММ","unit":"м","source_price":30,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Материалы","subgroup":"Материалы","item_name":"КРОМКА EGGER 2 ММ","unit":"м","source_price":130,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Материалы","subgroup":"Материалы","item_name":"КРОМКА ЧФМК 2 ММ","unit":"м","source_price":40,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Материалы","subgroup":"Материалы","item_name":"КРОМКА LAMARTY 2 ММ","unit":"м","source_price":40,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Материалы","subgroup":"Материалы","item_name":"ХДФ","unit":"лист","source_price":1500,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Облицовка и фасады","subgroup":"Облицовка","item_name":"ФАСАДЫ КРАШЕНЫЕ ОТ:","unit":"м²","source_price":16000,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Облицовка и фасады","subgroup":"Облицовка","item_name":"ФАСАДЫ ПВХ ПЛЕНКА ОТ:","unit":"шт","source_price":7500,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Облицовка и фасады","subgroup":"Облицовка","item_name":"ФАСАЫ FENIX","unit":"шт","source_price":20000,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Облицовка и фасады","subgroup":"Облицовка","item_name":"ФАСАДЫ AGT СУПРАМАТ ОТ:","unit":"шт","source_price":0,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Облицовка и фасады","subgroup":"Облицовка","item_name":"ШПОН","unit":"м²","source_price":30000,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Облицовка и фасады","subgroup":"Облицовка","item_name":"КРОМКА AGT СУПРАМАТ ОТ:","unit":"м","source_price":120,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Облицовка и фасады","subgroup":"Облицовка","item_name":"ФАСАДЫ АЛЮМИНИЕВЫЕ СТЕКЛО ОТ:","unit":"м²","source_price":16000,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Облицовка и фасады","subgroup":"Облицовка","item_name":"СТОЛЕШНИЦА 3000 ММ КЕДР","unit":"шт","source_price":5350,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Облицовка и фасады","subgroup":"Облицовка","item_name":"КРОМКА СТОЛЕШНИЦЫ КЕДР 3М","unit":"м","source_price":1000,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Облицовка и фасады","subgroup":"Облицовка","item_name":"СТЕНОВАЯ ПАНЕЛЬ КЕДР 3000ММ","unit":"шт","source_price":1600,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Облицовка и фасады","subgroup":"Облицовка","item_name":"ДВЕРИ КУПЕ","unit":"шт","source_price":200,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Облицовка и фасады","subgroup":"Облицовка","item_name":"ЗЕРКАЛО","unit":"шт","source_price":0,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Фурнитура","subgroup":"Фурнитура","item_name":"ПЕТЛB BLUM","unit":"шт","source_price":500,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Фурнитура","subgroup":"Фурнитура","item_name":"ПЕТЛИ UNIHOPPER","unit":"шт","source_price":120,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Фурнитура","subgroup":"Фурнитура","item_name":"ПЕТЛИ БОЯРД","unit":"шт","source_price":100,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Фурнитура","subgroup":"Фурнитура","item_name":"ПЕТЛИ HETTICH","unit":"шт","source_price":380,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Фурнитура","subgroup":"Фурнитура","item_name":"НАПРАВЛЯЮЩИЕ BLUM","unit":"шт","source_price":5000,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Фурнитура","subgroup":"Фурнитура","item_name":"НАПРАВЛЯЮЩИЕ UNIHOPPER","unit":"шт","source_price":750,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Фурнитура","subgroup":"Фурнитура","item_name":"НАПРАВЛЯЮЩИЕ БОЯРД","unit":"шт","source_price":1000,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Фурнитура","subgroup":"Фурнитура","item_name":"НАПРАВЛЯЮЩИЕ HETTICH","unit":"шт","source_price":1600,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Фурнитура","subgroup":"Фурнитура","item_name":"VB","unit":"шт","source_price":12,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Фурнитура","subgroup":"Фурнитура","item_name":"ГАЗЛИФТ","unit":"шт","source_price":0,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Фурнитура","subgroup":"Фурнитура","item_name":"ПЛАНКА ТОРЦЕВАЯ ДЛЯ СТОЛЕШНИЦЫ КЕДР","unit":"шт","source_price":180,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Фурнитура","subgroup":"Фурнитура","item_name":"ПЛАНКА СОЕДЕНИТЕЛЬНАЯ ДЛЯ СТОЛЕШНИЦЫ КЕДР","unit":"шт","source_price":235,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Фурнитура","subgroup":"Фурнитура","item_name":"СОЕДИНИТЕЛЬ СТЕНОВОЙ ПАНЕЛИ","unit":"шт","source_price":250,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Фурнитура","subgroup":"Фурнитура","item_name":"ПЛИНТУС СТОЛЕШНИЦЫ 3 М","unit":"шт","source_price":700,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Фурнитура","subgroup":"Фурнитура","item_name":"ОПОРЫ КУХОННЫЕ","unit":"шт","source_price":30,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Фурнитура","subgroup":"Фурнитура","item_name":"ЦОКОЛЬ ПЛАСТИКОВЫЙ 4М","unit":"шт","source_price":1100,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Фурнитура","subgroup":"Фурнитура","item_name":"ФИТИНГИ ЦОКОЛЯ","unit":"шт","source_price":45,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Фурнитура","subgroup":"Фурнитура","item_name":"РЕШЕТКА АЛЮМИННИЕВАЯ","unit":"шт","source_price":350,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Фурнитура","subgroup":"Фурнитура","item_name":"ВЕНТИЛЯЦИЯ ТРУБЫ","unit":"шт","source_price":450,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Фурнитура","subgroup":"Фурнитура","item_name":"ШТАНГА ДЛЯ ОДЕЖДЫ ОВАЛЬНАЯ 2000ММ","unit":"шт","source_price":1000,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Фурнитура","subgroup":"Фурнитура","item_name":"КОМАРЫ ОБЫЧНЫЕ","unit":"шт","source_price":120,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Шкафы-купе","subgroup":"Купе","item_name":"Ветрикальный профиль С Золото матовое 5400ММ","unit":"шт","source_price":4000,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Шкафы-купе","subgroup":"Купе","item_name":"Направляющая верхняя двухполозная Золото матовое 3000ММ","unit":"шт","source_price":3000,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Шкафы-купе","subgroup":"Купе","item_name":"Направляющая нижняя двухполозная Золото матовое 3000ММ","unit":"шт","source_price":1400,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Шкафы-купе","subgroup":"Купе","item_name":"Рамка верхняя Золото матовое 6000ММ","unit":"шт","source_price":2700,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Шкафы-купе","subgroup":"Купе","item_name":"Рамка нижняя Золото матовое 6000ММ","unit":"шт","source_price":5500,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Шкафы-купе","subgroup":"Купе","item_name":"Рамка средняя Золото матовое 6000ММ","unit":"шт","source_price":2400,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Шкафы-купе","subgroup":"Купе","item_name":"INTEGRO Доводчик для двери шкафа-купе","unit":"шт","source_price":2000,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Шкафы-купе","subgroup":"Купе","item_name":"INTEGRO верхний ролик с функцией антиподскакивания","unit":"шт","source_price":400,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Шкафы-купе","subgroup":"Купе","item_name":"INTEGRO Комплект роликов на 1 дверь ROL асимм.","unit":"шт","source_price":357,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Шкафы-купе","subgroup":"Купе","item_name":"INTEGRO Уплотнитель для нижней направляющей, прозрачный","unit":"шт","source_price":82,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Шкафы-купе","subgroup":"Купе","item_name":"INTEGRO Щеточный уплотнитель 12 мм","unit":"шт","source_price":82,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Шкафы-купе","subgroup":"Купе","item_name":"INTEGRO Уплотнитель 4+ мм","unit":"шт","source_price":61,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Шкафы-купе","subgroup":"Купе","item_name":"Саморез с цилиндрической головкой и внутренним шестигранником","unit":"шт","source_price":18,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Шкафы-купе","subgroup":"Купе","item_name":"INTEGRO Стопор","unit":"шт","source_price":35,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Лицевая фурнитура","subgroup":"Лицевая фурнитура","item_name":"РУЧКА НАКЛАДНАЯ ОТ:","unit":"шт","source_price":300,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Лицевая фурнитура","subgroup":"Лицевая фурнитура","item_name":"РУЧКА РЕЙЛИНГОВАЯ ОТ:","unit":"шт","source_price":600,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Лицевая фурнитура","subgroup":"Лицевая фурнитура","item_name":"tip-on","unit":"шт","source_price":200,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Лицевая фурнитура","subgroup":"Лицевая фурнитура","item_name":"РУЧКА СКОБА ОТ:","unit":"шт","source_price":200,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Лицевая фурнитура","subgroup":"Лицевая фурнитура","item_name":"РУЧКА GOLA 3000ММ","unit":"шт","source_price":5000,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Лицевая фурнитура","subgroup":"Лицевая фурнитура","item_name":"ФИТИНГ GOLA","unit":"шт","source_price":120,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Лицевая фурнитура","subgroup":"Лицевая фурнитура","item_name":"РУЧКА КНОПКА ОТ:","unit":"шт","source_price":100,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Лицевая фурнитура","subgroup":"Лицевая фурнитура","item_name":"ШТАНГА ЛИЦЕВАЯ","unit":"шт","source_price":0,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Крепёж","subgroup":"Крепёж","item_name":"КОНФИРМАТ","unit":"шт","source_price":2,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Крепёж","subgroup":"Крепёж","item_name":"ЭКСЦЕНТРИК","unit":"шт","source_price":6,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Крепёж","subgroup":"Крепёж","item_name":"САМОРЕЗЫ 45","unit":"шт","source_price":1.5,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Крепёж","subgroup":"Крепёж","item_name":"САМОРЕЗЫ 30","unit":"шт","source_price":1,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Крепёж","subgroup":"Крепёж","item_name":"САМОРЕЗЫ 20","unit":"шт","source_price":1,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Крепёж","subgroup":"Крепёж","item_name":"САМОРЕЗЫ 16","unit":"шт","source_price":0.5,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Крепёж","subgroup":"Крепёж","item_name":"СТЯЖКА МЕБЕЛЬНАЯ","unit":"шт","source_price":10,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Крепёж","subgroup":"Крепёж","item_name":"УГОЛКИ МЕБЕЛЬНЫЕ МОНТАЖНЫЕ","unit":"шт","source_price":20,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Крепёж","subgroup":"Крепёж","item_name":"УГОЛОК БОЛЬШОЙ С ЗАГЛУШКОЙ","unit":"шт","source_price":35,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Свет","subgroup":"Свет","item_name":"ТРАНСФОРМАТОР 30","unit":"шт","source_price":400,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Свет","subgroup":"Свет","item_name":"ТРАНСФОРМАТОР 60","unit":"шт","source_price":600,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Свет","subgroup":"Свет","item_name":"ТРАНСФОРМАТОР 100","unit":"шт","source_price":1000,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Свет","subgroup":"Свет","item_name":"ТРАНСФОРМАТОР 150","unit":"шт","source_price":1300,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Свет","subgroup":"Свет","item_name":"ТРАНСФОРМАТОР 200","unit":"шт","source_price":1600,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Свет","subgroup":"Свет","item_name":"ЛЕНТА СВЕТОДИОДНАЯ 5 М","unit":"шт","source_price":650,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Свет","subgroup":"Свет","item_name":"КАБЕЛЬ СЛАБОТОЧНЫЙ","unit":"м","source_price":10,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Свет","subgroup":"Свет","item_name":"ПРОФИЛЬ ДЛЯ ЛЕНТЫ+ОТРАЖАТЕЛЬ3м","unit":"шт","source_price":1000,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Свет","subgroup":"Свет","item_name":"НАКОНЕЧНИКИ","unit":"шт","source_price":5,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Свет","subgroup":"Свет","item_name":"ДАТЧИК НА ПРЕГРАДУ 1Х 220В","unit":"шт","source_price":2150,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Свет","subgroup":"Свет","item_name":"ДАТЧИК НА ПРЕГРАДУ 2Х 220В","unit":"шт","source_price":1315,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Свет","subgroup":"Свет","item_name":"ДАТЧИК ДВИЖЕНИЯ","unit":"шт","source_price":2000,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Свет","subgroup":"Свет","item_name":"ДАТЧИК НА ВЗМАХ ВРЕЗНОЙ","unit":"шт","source_price":9,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Свет","subgroup":"Свет","item_name":"КНОПКА ВРЕЗНАЯ","unit":"шт","source_price":10,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Свет","subgroup":"Свет","item_name":"ДАТЧИК СЕНСОРНЫЙ ДИМИРУЕМЫЙ","unit":"шт","source_price":850,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Комплектующие","subgroup":"Комплектующие","item_name":"ЛОТОК ПОД ПРИБОРЫ","unit":"шт","source_price":1000,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Комплектующие","subgroup":"Комплектующие","item_name":"СУШИЛКА ДЛЯ ПОСУДЫ","unit":"шт","source_price":5,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Комплектующие","subgroup":"Комплектующие","item_name":"БУТЫЛОЧНИЦА","unit":"шт","source_price":1.5,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Комплектующие","subgroup":"Комплектующие","item_name":"КОРЗИНА ВЫДВИЖНАЯ","unit":"шт","source_price":1,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Комплектующие","subgroup":"Комплектующие","item_name":"МОЙКА","unit":"шт","source_price":1500,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Комплектующие","subgroup":"Комплектующие","item_name":"СМЕСИТЕЛЬ","unit":"шт","source_price":1000,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Комплектующие","subgroup":"Комплектующие","item_name":"клей","unit":"шт","source_price":800,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Комплектующие","subgroup":"Комплектующие","item_name":"ДВЕРИ КУПЕ","unit":"шт","source_price":0,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Работы и доставка","subgroup":"Работы","item_name":"ДОСТАВКА МАТЕРИАЛА","unit":"услуга","source_price":2000,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Работы и доставка","subgroup":"Работы","item_name":"ЗАМЕР","unit":"услуга","source_price":0,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Работы и доставка","subgroup":"Работы","item_name":"ДОСТАВКА","unit":"услуга","source_price":2000,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Работы и доставка","subgroup":"Работы","item_name":"ПРЕДСБОРКА","unit":"услуга","source_price":0,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Работы и доставка","subgroup":"Работы","item_name":"СБОРКА НА АДРЕСЕ 10%","unit":"услуга","source_price":4000,"supplier_name":"Таблица пользователя","is_active":true},{"category":"Работы и доставка","subgroup":"Работы","item_name":"ФОРС МАЖОР","unit":"услуга","source_price":5000,"supplier_name":"Таблица пользователя","is_active":true}];
 async function restoreLegacyCatalogIfNeeded(existing){
  if(existing.length>=legacyCatalogSeed.length)return existing;
  try{
   const seeded=await db.from('furniture_estimate_catalog').upsert(legacyCatalogSeed,{onConflict:'category,subgroup,item_name',ignoreDuplicates:true});
   if(seeded.error)throw seeded.error;
   const refreshed=await db.from('furniture_estimate_catalog').select('id,category,subgroup,item_name,unit,source_price,supplier_name,is_active,updated_at').eq('is_active',true).order('category').order('subgroup').order('item_name');
   if(refreshed.error)throw refreshed.error;
   return refreshed.data||existing;
  }catch(err){console.warn('Не удалось восстановить исходный прайс автоматически:',err.message);return existing;}
 }
 async function load(){
  const [a,b,c,g]=await Promise.all([db.from('furniture_estimates').select('*').order('created_at',{ascending:false}),db.from('furniture_orders').select('id,order_no,title,client_name').order('created_at',{ascending:false}),db.from('furniture_measurements').select('id,client_name,room_name,measured_at').order('created_at',{ascending:false}),db.from('furniture_estimate_catalog').select('id,category,subgroup,item_name,unit,source_price,supplier_name,is_active,updated_at').eq('is_active',true).order('category').order('subgroup').order('item_name')]);
  if(a.error){$('cRows').innerHTML='<div class="error">Ошибка загрузки: '+esc(a.error.message)+'. Проверьте SQL-миграцию.</div>';return}
  estimates=a.data||[];orders=b.data||[];measurements=c.data||[];catalogLoadError=!!g.error;estimateCatalog=g.error?[]:(g.data||[]);if(g.error)console.warn('Каталог пользовательской таблицы не загружен. Выполните supabase-estimate-user-catalog.sql:',g.error.message);else estimateCatalog=await restoreLegacyCatalogIfNeeded(estimateCatalog);render();
 }
 function render(){
  const q=($('cSearch')?.value||'').toLocaleLowerCase('ru');const list=estimates.filter(x=>[x.client_name,x.title,x.estimate_no].join(' ').toLocaleLowerCase('ru').includes(q));
  $('cRows').innerHTML=list.length?list.map(x=>`<div class="c-row"><div><b>${esc(x.estimate_no||'Просчёт')} · ${esc(x.title)}</b><div class="small">${esc(x.client_name)} · ${esc(x.status)} · ${new Date(x.created_at).toLocaleDateString('ru-RU')}</div></div><div class="c-row-actions"><button type="button" class="btn" data-edit="${esc(x.id)}">Открыть</button><button type="button" class="btn danger" data-delete="${esc(x.id)}">Удалить</button></div></div>`).join(''):'<div class="empty">Просчётов пока нет.</div>';
  $('cRows').querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>open(estimates.find(x=>x.id===b.dataset.edit)));
  $('cRows').querySelectorAll('[data-delete]').forEach(b=>b.onclick=()=>deleteEstimate(b.dataset.delete));
 }
 async function deleteEstimate(id){
  const row=estimates.find(x=>x.id===id);if(!row)return;
  const label=[row.estimate_no||'Просчёт',row.title,row.client_name].filter(Boolean).join(' · ');
  const detailDelete=await db.from('furniture_estimate_items').delete().eq('estimate_id',id);
  if(detailDelete.error){alert('Не удалось удалить детали просчёта: '+detailDelete.error.message);return}
  const lineDelete=await db.from('furniture_estimate_lines').delete().eq('estimate_id',id);
  if(lineDelete.error){alert('Не удалось удалить позиции сметы: '+lineDelete.error.message);return}
  const estimateDelete=await db.from('furniture_estimates').delete().eq('id',id);
  if(estimateDelete.error){alert('Не удалось удалить просчёт: '+estimateDelete.error.message);return}
  estimates=estimates.filter(x=>x.id!==id);
  try{localStorage.removeItem('crm-estimate-preview:'+id)}catch(error){console.warn('Не удалось удалить локальную миниатюру просчёта:',error)}
  render();
 }
 function fillSelects(){
  const f=$('cForm');f.elements.order_id.innerHTML='<option value="">Без привязки</option>'+orders.map(o=>`<option value="${esc(o.id)}">${esc(o.order_no||'Заказ')} · ${esc(o.client_name)} · ${esc(o.title)}</option>`).join('');
  f.elements.measurement_id.innerHTML='<option value="">Не выбран</option>'+measurements.map(m=>`<option value="${esc(m.id)}">${esc(m.client_name)} · ${esc(m.room_name||'Замер')} · ${esc(m.measured_at||'')}</option>`).join('');
 }
 async function open(row=null){
  active=row?.id||null;items=[];costLines=[];costLinesLoadError=false;wardrobePreviewImage=row?.id?(localStorage.getItem('crm-estimate-preview:'+row.id)||''):'';commonMaterialPrice=0;commonFacadePrice=0;commonHdfPrice=0;commonEdgePrice=0;$('cForm').reset();$('cForm').elements.id.value=active||'';fillSelects();
  if(row){
   Object.entries(row).forEach(([k,v])=>{if($('cForm').elements[k])$('cForm').elements[k].value=v??''});
   const {data,error}=await db.from('furniture_estimate_items').select('*').eq('estimate_id',row.id).order('created_at');
   if(error){alert('Не удалось загрузить детали: '+error.message);return}items=(data||[]).map(({id,estimate_id,created_at,...x})=>({...x,edge_sides:{top:true,right:true,bottom:true,left:true},material_price_sheet:Number(x.material_price_sheet??x.source_material_price_m2??0)}));
   const mi=items.find(x=>x.catalog_item_id&&!isFacadeItem(x)&&!isHdfItem(x)),fi=items.find(x=>x.catalog_item_id&&isFacadeItem(x)),hi=items.find(isHdfItem),ei=items.find(x=>x.edge_catalog_item_id||x.edge_name);commonMaterialPrice=Number(mi?.material_price_sheet??selectedCatalog(mi?.catalog_item_id)?.source_price??0);commonFacadePrice=Number(fi?.material_price_sheet??selectedCatalog(fi?.catalog_item_id)?.source_price??0);commonHdfPrice=Number(hi?.material_price_sheet??selectedCatalog(hi?.catalog_item_id)?.source_price??0);commonEdgePrice=Number(ei?.edge_price_per_m??selectedCatalog(ei?.edge_catalog_item_id)?.source_price??0);
   const lineResult=await db.from('furniture_estimate_lines').select('*').eq('estimate_id',row.id).order('created_at');
   if(lineResult.error){costLinesLoadError=true;costLines=[];console.error('Не удалось загрузить позиции сметы:',lineResult.error);ensureServiceLines();}else{costLines=(lineResult.data||[]).map(({id,estimate_id,created_at,...x})=>x);ensureServiceLines();}
  }else {items=[blank()];costLines=[];ensureServiceLines();}
  $('cNo').textContent=row?.estimate_no||'НОВЫЙ ПРОСЧЁТ';drawItems();drawCosts();$('cModal').classList.add('open');
 }
 let catalogModalCategory='';
 function openCatalogModal(category){
  catalogModalCategory=category;
  const select=$('cCatalogCategory');
  select.innerHTML=costCategories.filter(x=>x!=='Работы и доставка').map(x=>'<option value="'+esc(x)+'" '+(x===category?'selected':'')+'>'+esc(x)+'</option>').join('');
  $('cCatalogSubgroup').value='';$('cCatalogName').value='';$('cCatalogUnit').value=category==='Материалы'?'лист':category==='Облицовка и фасады'?'м²':'шт';$('cCatalogPrice').value='0';$('cCatalogSupplier').value='';$('cCatalogError').style.display='none';$('cCatalogError').textContent='';$('cCatalogModal').classList.add('open');renderCatalogExistingList();$('cCatalogName').focus();
 }
 function renderCatalogExistingList(){
  const host=$('cCatalogExistingList');if(!host)return;
  const category=$('cCatalogCategory')?.value||catalogModalCategory;
  const rows=estimateCatalog.filter(p=>p.is_active&&p.category===category).sort((a,b)=>String(a.subgroup||'').localeCompare(String(b.subgroup||''),'ru')||String(a.item_name||'').localeCompare(String(b.item_name||''),'ru'));
  if(catalogLoadError){host.innerHTML='<div class="error">Не удалось загрузить старый прайс из базы. Выполните SQL-файл supabase-estimate-user-catalog.sql в Supabase.</div>';return;}
  host.innerHTML=rows.length?rows.map(p=>'<div class="c-catalog-existing-row" style="display:flex;align-items:center;justify-content:space-between;gap:8px;padding:7px 0;border-bottom:1px solid var(--line)"><div style="min-width:0"><b>'+esc(p.item_name)+'</b><div class="small">'+esc(p.subgroup||category)+' · '+esc(p.unit)+' · '+money(p.source_price)+'</div></div><div style="display:flex;gap:6px;flex-shrink:0"><button type="button" class="btn" data-catalog-add="'+esc(p.id)+'">Добавить</button><button type="button" class="btn danger" data-catalog-delete="'+esc(p.id)+'" title="Убрать из общего прайса">Удалить</button></div></div>').join(''):'<div class="small">В этом разделе пока нет сохранённых позиций. Проверьте загрузку старого прайса.</div>';
 }
 async function handleCatalogExistingAction(e){
  const add=e.target.closest('[data-catalog-add]'),del=e.target.closest('[data-catalog-delete]');
  if(add){const p=estimateCatalog.find(x=>x.id===add.dataset.catalogAdd);if(!p)return;costLines.push({...blankCost(),category:p.category,catalog_item_id:p.id,item_name:p.item_name,unit:p.unit||'шт',unit_price:Number(p.source_price||0),source_unit_price:Number(p.source_price||0),supplier_name:p.supplier_name||''});drawCosts();summary();return;}
  if(del){
   const p=estimateCatalog.find(x=>x.id===del.dataset.catalogDelete);if(!p)return;
   if(!confirm('Удалить «'+p.item_name+'» из общего прайса? Уже сохранённые сметы сохранят свою копию позиции.'))return;
   del.disabled=true;
   try{
    const result=await db.from('furniture_estimate_catalog').update({is_active:false,updated_at:new Date().toISOString()}).eq('id',p.id).select('id').single();
    if(result.error)throw result.error;
    estimateCatalog=estimateCatalog.filter(x=>x.id!==p.id);renderCatalogExistingList();drawCosts();summary();
   }catch(err){alert('Не удалось удалить позицию из прайса: '+(err?.message||'ошибка базы данных'));}
   finally{del.disabled=false;}
  }
 }
 function closeCatalogModal(){$('cCatalogModal')?.classList.remove('open');}
 async function createCatalogPosition(e){
  e.preventDefault();
  const category=$('cCatalogCategory').value,name=$('cCatalogName').value.trim(),unit=$('cCatalogUnit').value,price=Number($('cCatalogPrice').value),subgroup=$('cCatalogSubgroup').value.trim()||category,supplier=$('cCatalogSupplier').value.trim();
  const error=$('cCatalogError'),saveButton=$('cCatalogSave');
  if(!category||!name||!unit||!Number.isFinite(price)||price<0){error.textContent='Заполни раздел, наименование, единицу измерения и корректную цену.';error.style.display='block';return;}
  if(estimateCatalog.some(p=>p.is_active&&p.category===category&&String(p.item_name||'').trim().toLocaleLowerCase('ru')===name.toLocaleLowerCase('ru'))){error.textContent='Позиция с таким названием уже есть в этом разделе прайса.';error.style.display='block';return;}
  saveButton.disabled=true;saveButton.textContent='Сохранение…';error.style.display='none';
  try{
   const payload={category,subgroup,item_name:name,unit,source_price:price,supplier_name:supplier||'Пользовательская позиция',is_active:true};
   const result=await db.from('furniture_estimate_catalog').insert(payload).select('id,category,subgroup,item_name,unit,source_price,supplier_name,is_active,updated_at').single();
   if(result.error)throw result.error;
   const p=result.data;estimateCatalog.push(p);renderCatalogExistingList();
   const line={...blankCost(),category:p.category,catalog_item_id:p.id,item_name:p.item_name,unit:p.unit,unit_price:Number(p.source_price||0),source_unit_price:Number(p.source_price||0),supplier_name:p.supplier_name||''};
   costLines.push(line);closeCatalogModal();drawCosts();summary();
  }catch(err){error.textContent='Не удалось создать позицию: '+(err?.message||'ошибка базы данных');error.style.display='block';}
  finally{saveButton.disabled=false;saveButton.textContent='Создать позицию';}
 }
 function drawCosts(){
  const host=$('cCostSections');if(!host)return;
  host.innerHTML=(costLinesLoadError?'<div class="error" role="alert">Не удалось загрузить ранее сохранённые позиции сметы. Разделы доступны для просмотра, но сохранение заблокировано, чтобы не потерять данные. Обновите страницу и откройте смету повторно.</div>':'')+costCategories.map((category,ci)=>{
   const rows=costLines.map((x,i)=>({...x,_i:i})).filter(x=>x.category===category);
   const isService=category==='Работы и доставка';
   const htmlRows=rows.map(x=>{
    const amount=Number(x.unit_price||0);
    if(isService)return '<tr><td><b>'+esc(x.item_name)+'</b></td><td><input data-ci="'+x._i+'" data-ck="service_amount" type="number" min="0" step="100" value="'+amount+'" aria-label="Сумма, ₽" style="width:100%;max-width:180px"></td></tr>';
    return '<tr>'+
     '<td><select data-ci="'+x._i+'" data-ck="catalog_item_id">'+catalogOptions(category,x.catalog_item_id,null,x.item_name)+'</select></td>'+
     '<td><input data-ci="'+x._i+'" data-ck="unit" value="'+esc(x.unit||'шт')+'" style="width:75px" readonly></td>'+
     '<td><input data-ci="'+x._i+'" data-ck="quantity" type="number" min="0" step="1" value="'+Number(x.quantity||0)+'"></td>'+
     '<td><input data-ci="'+x._i+'" data-ck="source_unit_price" type="number" min="0" step="100" value="'+Number(x.unit_price??x.source_unit_price??0)+'"></td>'+
     '<td>'+money(Number(x.quantity||0)*Number(x.unit_price||0))+'</td>'+
     '<td><button type="button" class="btn danger" data-cdel="'+x._i+'" aria-label="Убрать позицию только из текущей сметы" title="Позиция останется в общем прайсе">Убрать из сметы</button></td></tr>';
   }).join('');
   return '<section class="panel" style="padding:12px;margin:10px 0"><div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap"><b>'+esc((ci+1)+'. '+category)+'</b>'+(isService?'<span class="small">Раздел всегда открыт — все строки видны</span>':'<button type="button" class="btn" data-add-category="'+esc(category)+'">＋ Добавить позицию</button>')+'</div>'+
    (rows.length?'<div class="scroll"><table class="c-items"><thead><tr>'+(isService?'<th>Наименование</th><th>Сумма, ₽</th>':'<th>Наименование</th><th>Ед.</th><th>Количество</th><th>Цена, ₽</th><th>Сумма, ₽</th><th></th>')+'</tr></thead><tbody>'+htmlRows+'</tbody></table></div>':'<div class="small" style="padding:10px 0">Пока нет позиций</div>')+'</section>';
  }).join('');
  host.querySelectorAll('[data-add-category]').forEach(el=>el.onclick=()=>openCatalogModal(el.dataset.addCategory));
  host.querySelectorAll('[data-ci]').forEach(el=>el.onchange=()=>{
   const x=costLines[Number(el.dataset.ci)],k=el.dataset.ck;
   if(k==='catalog_item_id'){const fallback=excelHardware.find(p=>p.id===el.value);if(fallback){x.catalog_item_id=fallback.id;x.item_name=fallback.item_name;x.unit=fallback.unit;x.source_unit_price=Number(fallback.source_price);x.unit_price=Number(fallback.source_price);x.supplier_name='Таблица пользователя';}else applyEstimateCatalog(x,el.value,'line');drawCosts();summary();return;}
   if(k==='source_unit_price'){x.source_unit_price=Number(el.value);x.unit_price=Number(el.value);}
   else if(k==='service_amount'){x.unit_price=Math.max(0,Number(el.value)||0);x.source_unit_price=x.unit_price;x.quantity=1;}
   else if(k==='unit')x.unit=el.value;
   else x.quantity=Number(el.value);
   drawCosts();summary();
  });
  host.querySelectorAll('[data-cdel]').forEach(el=>el.onclick=()=>{if(!confirm('Убрать эту позицию только из текущей сметы? В общем прайсе она останется.'))return;costLines.splice(Number(el.dataset.cdel),1);drawCosts();summary()});
 }
  function printEstimate(){
  const f=$('cForm'),value=name=>String(f?.elements[name]?.value||'').trim(),client=value('client_name')||'Не указан',title=value('title')||'Изделие не указано',status=value('status')||'Черновик',notes=value('notes');
  const now=new Date(),date=now.toLocaleDateString('ru-RU'),estimateNo=$('cNo')?.textContent||'Новый просчёт',detail=calculateDetailCosts(),totals=calc(),format=$('cSheetFormat')?.value||'2800x2070';
  const detailRows=items.filter(x=>String(x.item_name||'').trim()).map(x=>{const p=selectedCatalog(x.catalog_item_id),w=Number(x.width_mm||0),h=Number(x.height_mm||0),q=Number(x.quantity||0),isF=isFacadeItem(x)&&p?.category==='Облицовка и фасады',area=w*h/1e6*q,price=Number(x.material_price_sheet||p?.source_price||0),sum=isF&&p?.category==='Облицовка и фасады'?area*price:0;return '<tr><td>'+esc(x.item_name)+'</td><td>'+esc(p?.item_name||x.material||'—')+'</td><td>'+w+' × '+h+'</td><td>'+q+'</td><td>'+(isF?area.toFixed(3)+' м²':'—')+'</td><td>'+(isF?money(price)+'/м²':'—')+'</td><td>'+(isF?money(sum):'—')+'</td></tr>'}).join('');
  const facadeRows=items.filter(x=>isFacadeItem(x)).map(x=>{const p=selectedCatalog(x.catalog_item_id);if(!p||p.category!=='Облицовка и фасады')return '';const w=Number(x.width_mm||0),h=Number(x.height_mm||0),q=Number(x.quantity||0),one=w*h/1e6,area=one*q,price=Number(x.material_price_sheet||p.source_price||0);return '<tr><td>'+esc(x.item_name)+'</td><td>'+esc(p.item_name)+'</td><td>'+w+' × '+h+'</td><td>'+q+'</td><td>'+one.toFixed(3)+'</td><td>'+area.toFixed(3)+'</td><td>'+money(price)+'</td><td>'+money(area*price)+'</td></tr>'}).join('');
  const lineRows=costCategories.map(cat=>{const rows=costLines.filter(x=>x.category===cat&&String(x.item_name||'').trim());if(!rows.length)return '';return '<tr class="group"><th colspan="5">'+esc(cat)+'</th></tr>'+rows.map(x=>cat==='Работы и доставка'?'<tr><td>'+esc(x.item_name)+'</td><td colspan="3"></td><td>'+money(x.unit_price)+'</td></tr>':'<tr><td>'+esc(x.item_name)+'</td><td>'+esc(x.unit||'шт')+'</td><td>'+Number(x.quantity||0)+'</td><td>'+money(x.unit_price)+'</td><td>'+money(Number(x.quantity||0)*Number(x.unit_price||0))+'</td></tr>').join('')}).join('');
  const planRows=detail.plans.map(p=>'<tr><td>'+esc(p.name)+'</td><td>'+p.count+'</td><td>'+money(p.price)+'</td><td>'+money(p.count*p.price)+'</td><td>'+(p.oversized?.length?p.oversized.map(x=>esc(x.label)+' ('+x.w+' × '+x.h+' мм)').join('; '):'—')+'</td></tr>').join('');
  const w=window.open('','_blank');if(!w){alert('Браузер заблокировал окно печати. Разрешите всплывающие окна для CRM и повторите.');return}
  const previewHtml=wardrobePreviewImage?'<div class="preview"><img src="'+wardrobePreviewImage+'" alt="3D-модель шкафа"></div>':'';
  const html='<!doctype html><html lang="ru"><head><meta charset="utf-8"><title>'+esc(estimateNo)+' — '+esc(title)+'</title><style>@page{size:A4;margin:16mm}*{box-sizing:border-box}body{font:12px Arial,sans-serif;color:#17202a;line-height:1.4}h1{font-size:22px;margin:0}h2{font-size:15px;margin:22px 0 8px;border-bottom:1px solid #9aa4b2;padding-bottom:5px}h3{font-size:13px;margin:12px 0 6px}.brand{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #26384a;padding-bottom:12px}.brand-side{display:flex;flex-direction:column;align-items:flex-end;gap:5px}.preview{width:145px;height:96px;display:flex;align-items:center;justify-content:center;overflow:hidden;border:1px solid #d5dbe2;border-radius:5px;background:#fff}.preview img{display:block;max-width:100%;max-height:100%;object-fit:contain}.muted{color:#596579}.meta{display:grid;grid-template-columns:1fr 1fr;gap:7px 20px;margin:16px 0}.meta div{padding:5px 0;border-bottom:1px solid #e2e6eb}.meta b{display:inline-block;min-width:110px}table{width:100%;border-collapse:collapse;margin:7px 0 14px;font-size:10px}th,td{border:1px solid #cbd2da;padding:6px;text-align:left;vertical-align:top}th{background:#edf1f5;font-weight:700}.group th{background:#dfe6ed}.totals{width:65%;margin-left:auto}.totals td:last-child{text-align:right;font-weight:bold}.grand{font-size:14px;background:#edf1f5;font-weight:bold}.note{white-space:pre-wrap;border:1px solid #d5dbe2;padding:9px;min-height:35px}.sign{display:flex;justify-content:space-between;gap:30px;margin-top:40px}.sign div{width:45%;border-top:1px solid #657080;padding-top:6px}.footer{margin-top:24px;padding-top:8px;border-top:1px solid #cbd2da;color:#687386;font-size:10px}@media print{.no-print{display:none}}</style></head><body><header class="brand"><div><div class="muted">КОММЕРЧЕСКОЕ ПРЕДЛОЖЕНИЕ / РАСЧЁТ СТОИМОСТИ</div><h1>МАСТЕР МЕБЕЛЬЩИК</h1><div class="muted">Изготовление мебели на заказ</div></div><div class="brand-side">'+previewHtml+'<div style="text-align:right"><b>'+esc(estimateNo)+'</b><br>'+date+'</div></div></header><section class="meta"><div><b>Клиент:</b> '+esc(client)+'</div><div><b>Изделие:</b> '+esc(title)+'</div><div><b>Статус:</b> '+esc(status)+'</div><div><b>Формат листа:</b> '+format.replace('x',' × ')+' мм</div></section><h2>1. Деталировка изделия</h2><table><thead><tr><th>Деталь</th><th>Материал</th><th>Размер, мм</th><th>Кол-во</th><th>Площадь фасада</th><th>Цена за м²</th><th>Сумма фасада</th></tr></thead><tbody>'+detailRows+'</tbody></table><h2>2. Подробный расчёт фасадов</h2><table><thead><tr><th>Наименование</th><th>Материал</th><th>Размер, мм</th><th>Кол-во</th><th>Площадь 1 шт., м²</th><th>Общая площадь, м²</th><th>Цена за м²</th><th>Сумма</th></tr></thead><tbody>'+facadeRows+'</tbody><tfoot><tr class="grand"><td colspan="5">ИТОГО по фасадам</td><td>'+items.filter(isFacadeItem).reduce((a,x)=>a+Number(x.width_mm||0)*Number(x.height_mm||0)/1e6*Number(x.quantity||0),0).toFixed(3)+' м²</td><td></td><td>'+money(detail.facadeCost)+'</td></tr></tfoot></table><h2>3. Раскрой листовых материалов</h2><table><thead><tr><th>Материал</th><th>Листов</th><th>Цена за лист</th><th>Сумма</th><th>Детали, не помещающиеся в лист</th></tr></thead><tbody>'+planRows+'</tbody></table><p>Кромка: '+detail.edgeMeters.toFixed(2)+' м · '+money(detail.edgeCost)+'. Материалы деталировки: '+money(detail.total)+'.</p><h2>4. Комплектующие, фурнитура и услуги</h2><table><thead><tr><th>Наименование</th><th>Ед.</th><th>Кол-во</th><th>Цена</th><th>Сумма</th></tr></thead><tbody>'+lineRows+'</tbody></table><h2>5. Итоговая стоимость</h2><table class="totals"><tbody><tr><td>Стоимость материалов</td><td>'+money(totals.materials)+'</td></tr><tr><td>Стоимость работ</td><td>'+money(totals.service)+'</td></tr><tr><td>Маржа (80%)</td><td>'+money(totals.margin)+'</td></tr><tr><td>Коэффициент менеджера</td><td>'+Number(totals.managerCommissionPercent).toFixed(1)+'%</td></tr><tr><td>Комиссия менеджера</td><td>'+money(totals.managerCommission)+'</td></tr><tr class="grand"><td>ИТОГО К ОПЛАТЕ</td><td>'+money(totals.total)+'</td></tr></tbody></table><h2>6. Примечания</h2><div class="note">'+(notes?esc(notes):'Не указаны')+'</div><div class="sign"><div>Исполнитель / подпись</div><div>Заказчик / подпись</div></div><div class="footer">Документ сформирован в CRM «Мастер мебельщик» '+date+'. Расчёт носит информационный характер и подлежит согласованию с заказчиком.</div><script>window.onload=function(){setTimeout(function(){window.print()},300)};</script></body></html>';
  w.document.open();w.document.write(html);w.document.close();
 }
 function close(){$('cModal').classList.remove('open');active=null}
 async function save(e){
  e.preventDefault();if(costLinesLoadError){alert('Сохранение остановлено: ранее сохранённые позиции сметы не удалось загрузить. Обновите страницу и откройте смету повторно, чтобы не потерять данные.');return}if(!items.length&&!costLines.length){alert('Добавьте хотя бы одну деталь или позицию сметы.');return}
  const activeItems=items.filter(x=>x.item_name.trim()||Number(x.width_mm)>0||Number(x.height_mm)>0);if(activeItems.some(x=>!x.item_name.trim()||Number(x.width_mm)<=0||Number(x.height_mm)<=0||Number(x.quantity)<1)){alert('Заполните название, размеры и количество каждой добавленной детали.');return}
  const f=Object.fromEntries(new FormData(e.target));const {data:{user}}=await db.auth.getUser();
  const row={client_name:f.client_name.trim(),title:f.title.trim(),order_id:f.order_id||null,measurement_id:f.measurement_id||null,status:f.status,fittings_cost:0,labor_cost:0,other_cost:0,notes:f.notes||null,updated_at:new Date().toISOString()};
  const result=active?await db.from('furniture_estimates').update(row).eq('id',active).select().single():await db.from('furniture_estimates').insert({...row,created_by:user?.id||null}).select().single();
  if(result.error){alert('Не удалось сохранить просчёт: '+result.error.message);return}
  const id=result.data.id;if(wardrobePreviewImage){try{localStorage.setItem('crm-estimate-preview:'+id,wardrobePreviewImage)}catch(storageError){console.warn('Не удалось сохранить миниатюру 3D-модели в браузере:',storageError)}}const del=await db.from('furniture_estimate_items').delete().eq('estimate_id',id);
  if(del.error){alert('Просчёт сохранён, но не удалось обновить детали: '+del.error.message);return}
  const payload=activeItems.map(x=>({...x,catalog_item_id:(String(x.catalog_item_id||'').startsWith('excel-')?'':x.catalog_item_id)||null,edge_catalog_item_id:x.edge_catalog_item_id||null,edge_sides:x.edge_sides||{},edge_m:calcEdgeLength(x),edge_price_per_m:Number(x.edge_price_per_m||0),material_price_sheet:Number(x.material_price_sheet||0),source_material_price_m2:Number(x.material_price_sheet||0),material_price_m2:Number(x.material_price_sheet||0),supplier_discount_percent:0,estimate_id:id}));const ins=payload.length?await db.from('furniture_estimate_items').insert(payload):{error:null};
  if(ins.error){alert('Просчёт сохранён, но детали не записались: '+ins.error.message);return}
  const oldLines=await db.from('furniture_estimate_lines').delete().eq('estimate_id',id);
  if(oldLines.error){alert('Просчёт сохранён, но позиции сметы не обновились: '+oldLines.error.message);return}
  const linePayload=costLines.filter(x=>String(x.item_name||'').trim()).map(x=>({...x,catalog_item_id:String(x.catalog_item_id||'').startsWith('excel-hardware-')?null:(x.catalog_item_id||null),supplier_id:null,supplier_name:null,supplier_discount_percent:0,source_unit_price:Number(x.unit_price||0),unit_price:Number(x.unit_price||0),quantity:x.category==='Работы и доставка'?1:Number(x.quantity||0),price_checked_at:x.price_checked_at||null,supplier_product_id:null,estimate_id:id}));
  const lineInsert=linePayload.length?await db.from('furniture_estimate_lines').insert(linePayload):{error:null};
  if(lineInsert.error){alert('Просчёт сохранён, но позиции сметы не записались: '+lineInsert.error.message);return}
  await load();close();alert('Просчёт сохранён.');
 }
 window.addEventListener('crm:wardrobe-generated',e=>{const d=e.detail||{};if(!Array.isArray(d.items))return;wardrobePreviewImage=typeof d.previewImage==='string'&&d.previewImage.startsWith('data:image/')?d.previewImage:'';active=null;const imported=d.items.map(row=>{const x={...row};const mp=findMaterialCatalog(x.material);if(mp){x.catalog_item_id=mp.id;x.material=mp.item_name;x.material_price_sheet=Number(/ХДФ/i.test(mp.item_name)?commonHdfPrice||mp.source_price:commonMaterialPrice||mp.source_price)}else if(isFacadeItem(x)){const fp=excelFacades.find(p=>String(p.item_name).trim().toLocaleUpperCase('ru')===String(x.material||'').trim().toLocaleUpperCase('ru'))||estimateCatalog.find(p=>p.is_active&&p.category==='Облицовка и фасады'&&String(p.item_name).trim().toLocaleUpperCase('ru')===String(x.material||'').trim().toLocaleUpperCase('ru'));if(fp){x.catalog_item_id=fp.id;x.material=fp.item_name;x.material_price_sheet=Number(fp.source_price||0)}}return x});items=d.append?items.concat(imported):imported;costLines=d.append?costLines:[];ensureServiceLines();if(!d.append)$('cForm').elements.id.value='';if(!d.append){$('cForm').reset();$('cForm').elements.id.value='';fillSelects();$('cForm').elements.status.value='Черновик';}drawItems();if(d.title&&$('cForm')?.elements.title)$('cForm').elements.title.value=d.title;summary();$('cModal').classList.add('open');});
 function init(){
  if(!window.__crmAuthenticated||typeof db==='undefined'||!$('calc'))return;
  if(!window.__calcUI){ensure();window.__calcUI=true}
  load();
 }
 const original=window.tab;if(typeof original==='function'&&!window.__calcTabWrapped){window.tab=function(id){original(id);if(id==='calc')init()};window.__calcTabWrapped=true}
 document.addEventListener('click',e=>{if(e.target.closest('[data-tab="calc"]')){ensure();if(window.__crmAuthenticated)init();}}); 
 ensure(); 
 window.addEventListener('crm:authenticated',init);if(window.__crmAuthenticated)init();
})();
