/* CRM «Мастер мебельщик» — независимый тест WoodworkingShop.
 * Рабочий просчётник, каталог и Supabase здесь не изменяются.
 */
(() => {
  'use strict';
  const TEST_URL = 'https://rajwanyair.github.io/WoodworkingShop/';
  const BUTTON_LABEL = 'WoodworkingShop · тест';
  const root = document.getElementById('calc');
  if (!root || window.__crmWoodworkingTestMounted) return;
  window.__crmWoodworkingTestMounted = true;

  const style = document.createElement('style');
  style.textContent = `
    .ww-test-actions{display:flex;align-items:center;justify-content:flex-end;gap:8px;flex-wrap:wrap}
    .ww-test-button{border-color:#96b8da!important;background:#edf5ff!important;color:#174675!important}
    #wwTestDialog{position:fixed;inset:0;width:min(1600px,100%);height:100dvh;max-width:none;max-height:none;margin:auto;padding:0;border:0;background:#fff;color:#142033;box-shadow:0 16px 60px #10203655}
    #wwTestDialog[open]{display:flex;flex-direction:column}
    #wwTestDialog::backdrop{background:#142033aa}
    .ww-test-header{flex:0 0 auto;display:flex;gap:14px;align-items:center;justify-content:space-between;flex-wrap:wrap;padding:10px 16px;background:#142033;color:white;border-bottom:1px solid #334155}
    .ww-test-heading{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:17px;font-weight:750}
    .ww-test-tag{background:#dbeafe;color:#1e40af;font-size:12px;border-radius:6px;padding:4px 7px}
    .ww-test-help{font-size:12px;color:#dbe4f4;margin-top:5px}
    .ww-test-header .btn{color:#142033;text-decoration:none;white-space:nowrap;font-size:13px;padding:8px 12px}
    .ww-test-frame{display:block;flex:1;min-height:0;width:100%;border:0;background:#f3f5f9}
    @media(max-width:650px){.ww-test-actions{justify-content:flex-start}.ww-test-header{gap:7px;padding:10px}.ww-test-heading{font-size:15px}.ww-test-help{font-size:11px}#wwTestDialog{height:100dvh}}
  `;
  document.head.append(style);

  let dialog = null;
  let returnFocus = null;
  function createDialog() {
    const el = document.createElement('dialog');
    el.id = 'wwTestDialog';
    el.setAttribute('aria-labelledby', 'wwTestHeading');
    el.innerHTML = `<header class="ww-test-header">
      <div>
        <div id="wwTestHeading" class="ww-test-heading">WoodworkingShop <span class="ww-test-tag">Тестовая версия</span></div>
        <div class="ww-test-help">Независимая песочница: проекты и цены пока не синхронизируются с CRM. Если конструктор не загрузится, откройте его отдельно.</div>
      </div>
      <div class="ww-test-actions">
        <a class="btn" href="${TEST_URL}" target="_blank" rel="noopener noreferrer">Открыть отдельно ↗</a>
        <button type="button" class="btn" data-ww-close>Вернуться в CRM ✕</button>
      </div>
    </header>`;
    const frame = document.createElement('iframe');
    frame.className = 'ww-test-frame';
    frame.title = 'Тестовый 3D-конструктор WoodworkingShop';
    // Отдельный внешний домен: не имеет доступа к сессии и данным CRM.
    frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-downloads allow-forms allow-popups');
    frame.setAttribute('referrerpolicy', 'no-referrer');
    frame.setAttribute('allow', 'fullscreen');
    // Запускаем внешний конструктор только после нажатия кнопки.
    frame.src = TEST_URL;
    el.append(frame);
    el.querySelector('[data-ww-close]').addEventListener('click', () => el.close());
    el.addEventListener('close', () => {
      if (returnFocus?.isConnected) returnFocus.focus();
      returnFocus = null;
      // Не удаляем iframe: открытый тестовый проект остаётся в памяти до перезагрузки CRM.
    });
    document.body.append(el);
    return el;
  }
  function openTest(event) {
    if (!window.__crmAuthenticated) return;
    returnFocus = event.currentTarget;
    if (!dialog) dialog = createDialog();
    if (!dialog.open) dialog.showModal();
  }
  function makeButton() {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn ww-test-button';
    button.dataset.woodworkingTest = '1';
    button.textContent = BUTTON_LABEL;
    button.title = 'Открыть новый конструктор для параллельного тестирования';
    button.addEventListener('click', openTest);
    return button;
  }
  function installButtons() {
    const existingNew = root.querySelector('#cNew');
    if (existingNew && !existingNew.parentElement.querySelector('[data-woodworking-test]')) {
      const group = document.createElement('div');
      group.className = 'ww-test-actions';
      existingNew.before(group);
      group.append(existingNew, makeButton());
    }
    const originalBuilder = root.querySelector('#cWardrobe');
    if (originalBuilder && !originalBuilder.parentElement.querySelector('[data-woodworking-test]')) {
      originalBuilder.after(makeButton());
    }
  }
  // Модуль просчётов перестраивает свою разметку при переходе в него.
  // Наблюдаем только за прямыми детьми секции и восстанавливаем тестовые кнопки.
  new MutationObserver(installButtons).observe(root, { childList: true });
  window.addEventListener('crm:authenticated', installButtons);
  installButtons();
})();
