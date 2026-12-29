// Retry only a password exchange after a transport failure. Never replay business writes or OTPs.
window.crmLoginFetch = async function(input, options = {}) {
  const url = new URL(input.url || input, location.href);
  if (url.pathname !== '/auth/v1/token' || url.searchParams.get('grant_type') !== 'password' ||
      options.method !== 'POST' || typeof options.body !== 'string' || options.signal?.aborted) {
    return fetch(input, options);
  }
  for (let attempt = 0; attempt < 2; attempt++) {
    const controller = new AbortController();
    const cancel = () => controller.abort();
    options.signal?.addEventListener('abort', cancel);
    const timer = setTimeout(cancel, 12000);
    try {
      return await fetch(input, {...options, signal:controller.signal});
    } catch (error) {
      if (options.signal?.aborted || attempt || !navigator.onLine ||
          !['TypeError','AbortError'].includes(error.name)) throw error;
    } finally {
      clearTimeout(timer);
      options.signal?.removeEventListener('abort', cancel);
    }
    await new Promise(resolve => setTimeout(resolve, 1100));
    if (options.signal?.aborted) throw new DOMException('Cancelled','AbortError');
  }
};
window.crmLoginMessage = error => {
  const message = error?.message || String(error);
  if (/load failed|failed to fetch|networkerror|network request failed|aborted|timed out/i.test(message))
    return navigator.onLine ? 'Нет связи с сервером входа Supabase. Попробуйте другой сервер VPN и повторите вход.' : 'Нет подключения к интернету. Проверьте сеть и VPN.';
  return message;
};
