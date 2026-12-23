/* Production realtime: only a protected change signal is subscribed to; data still comes from existing authorized queries. */
(function(){
 'use strict';
 const baseline=new WeakMap();
 function remember(root){if(root)root.querySelectorAll('input:not([readonly]),textarea').forEach(el=>baseline.set(el,el.value));}
 function busy(root){if(!root)return false;const active=document.activeElement;if(active&&root.contains(active)&&active.matches('input,textarea,select'))return true;return Array.from(root.querySelectorAll('input:not([readonly]),textarea')).some(el=>baseline.has(el)&&baseline.get(el)!==el.value)||!!root.querySelector('button:disabled,.dragging,.drop-target');}
 function create(db,refresh,blocked){
  let channel=null,timer=null,queued=null,running=false,needed=false,active=false,generation=0;
  function schedule(delay){if(!active)return;needed=true;if(queued!==null)return;queued=setTimeout(run,delay);}
  async function run(){queued=null;if(!active||!needed||running)return;if(blocked()){schedule(1000);return;}needed=false;running=true;const g=generation;try{const ok=await refresh();if(ok===false&&active&&g===generation)schedule(1000);}catch(e){console.warn('Production sync:',e);if(active&&g===generation)schedule(5000);}finally{running=false;if(needed&&active&&queued===null)schedule(300);}}
  function online(){schedule(0);}
  function visible(){if(!document.hidden)schedule(0);}
  function start(){if(active)return;active=true;generation++;timer=setInterval(()=>schedule(0),30000);window.addEventListener('online',online);document.addEventListener('visibilitychange',visible);
   try{channel=db.channel('crm-production-signal-v1').on('postgres_changes',{event:'UPDATE',schema:'public',table:'production_realtime_signal'},()=>schedule(250)).subscribe(status=>{if(status==='SUBSCRIBED')schedule(0);});}catch(e){console.warn('Production realtime unavailable:',e);}schedule(0);
  }
  function stop(){active=false;generation++;needed=false;if(timer!==null)clearInterval(timer);timer=null;if(queued!==null)clearTimeout(queued);queued=null;window.removeEventListener('online',online);document.removeEventListener('visibilitychange',visible);if(channel){try{Promise.resolve(db.removeChannel(channel)).catch(()=>{});}catch(e){}channel=null;}}
  return {start,stop,request:()=>schedule(0)};
 }
 window.crmProductionSync={create,remember,busy};
})();
