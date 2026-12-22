/* Safe links to order documents: never navigate to an empty or non-HTTPS URL. */
(() => {
  'use strict';
  function href(value) {
    const raw=String(value??'').trim();
    if(!/^https:\/\//i.test(raw))return '';
    try{
      const url=new URL(raw);
      return url.protocol==='https:'&&url.hostname&&!url.username&&!url.password?url.href:'';
    }catch(_){return '';}
  }
  function syncOrderForm(form) {
    if(!form)return;
    form.querySelectorAll('[data-order-url]').forEach(link=>{
      const url=href(form.elements[link.dataset.orderUrl]?.value);
      link.hidden=!url;
      if(url)link.href=url;
      else link.removeAttribute('href');
    });
  }
  window.crmDocumentLinks={href,syncOrderForm};
})();
