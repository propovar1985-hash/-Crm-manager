/* Sequential furniture order numbers. Existing order numbers are never renamed. */
(function(){
 'use strict';
 let latest=null,refreshVersion=0;
 const fills=new WeakMap();
 function numberFrom(value){
  const m=String(value??'').trim().match(/^[СCＳS]{2}\s*(\d+)$/iu);
  if(!m)return 0;
  const n=Number(m[1]);return Number.isSafeInteger(n)&&n>=0?n:0;
 }
 function nextNumber(rows){let max=0;for(const row of rows||[])max=Math.max(max,numberFrom(row.order_no));return 'СС'+(max+1);}
 function show(value){latest=value;const box=document.getElementById('nextOrderNumber');if(box)box.textContent=value||'—';}
 async function fetchNext(db){
  const rows=[];const size=500;
  for(let offset=0;;offset+=size){
   const {data,error}=await db.from('furniture_orders').select('order_no').order('id',{ascending:true}).range(offset,offset+size-1);
   if(error)throw new Error('Не удалось получить следующий номер: '+error.message);
   rows.push(...(data||[]));if(!data||data.length<size)break;
  }
  return nextNumber(rows);
 }
 async function refresh(db){
  const version=++refreshVersion;
  try{const value=await fetchNext(db);if(version===refreshVersion)show(value);return value;}
  catch(e){if(version===refreshVersion)show(null);throw e;}
 }
 function cancel(form){if(!form)return;fills.set(form,{});const field=form.elements.order_no;if(field)delete field.dataset.suggestedNumber;}
 function setValue(form,value){const input=form.elements.order_no;if(!input)return;input.value=value;input.dataset.suggestedNumber=value;const header=document.getElementById('orderNumber');if(form.id==='orderForm'&&header)header.textContent=value;}
 async function fill(db,form){
  if(!form?.elements.order_no)return;
  cancel(form);const token=fills.get(form),input=form.elements.order_no;
  if(latest)setValue(form,latest);
  const initial=input.value;
  try{const next=await refresh(db);if(fills.get(form)===token&&!form.elements.id?.value&&input.value===initial)setValue(form,next);}
  catch(e){console.warn(e.message);}
 }
 function isAutomatic(form,value){return !value||form?.elements.order_no?.dataset.suggestedNumber===value;}
 async function insert(db,row,automatic){
  const tries=automatic?4:1;
  for(let attempt=0;attempt<tries;attempt++){
   if(automatic)row.order_no=await refresh(db);
   const result=await db.from('furniture_orders').insert(row).select().single();
   if(!result.error){
    refresh(db).catch(e=>console.warn(e.message));return result;
   }
   const duplicate=result.error.code==='23505'&&/order_no|furniture_orders_order_no_key/i.test((result.error.message||'')+' '+(result.error.details||''));
   if(!automatic||!duplicate||attempt===tries-1)return result;
  }
 }
 window.crmOrderNumbers={nextNumber,fetchNext,refresh,fill,cancel,isAutomatic,insert};
})();
