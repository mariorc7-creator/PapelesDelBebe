// Selector compacto de comunidad en Trámites, Guías y Ayudas. Sin seguimiento ni dependencias.
(() => {
  const select = document.getElementById('pb-territory-select');
  const button = document.getElementById('pb-territory-go');
  if (!select || !button) return;
  const go = () => {
    const url = select.value;
    if (!url || !/^\/comunidades\/[a-z0-9-]+\/(?:#[a-z0-9-]+)?$/.test(url)) {
      select.focus();
      return;
    }
    window.location.assign(url);
  };
  button.addEventListener('click', go);
  const error = document.getElementById('pb-region-error');
  const restore = () => {
    const region = window.PBPlan?.getRegion();
    const option = region && Array.from(select.options).find(
      item => item.value.startsWith('/comunidades/' + region + '/')
    );
    select.value = option?.value || '';
    button.disabled = !select.value;
  };
  select.addEventListener('change', () => {
    button.disabled = !select.value;
    const region = select.value.split('/')[2] || '';
    error.hidden = Boolean(window.PBPlan?.setRegion(region));
  });
  window.addEventListener('pageshow', restore);
  window.addEventListener('storage', event => {
    if (!event.key || event.key === window.PBPlan?.regionKey || event.key === window.PBPlan?.answersKey) restore();
  });
  restore();
})();
