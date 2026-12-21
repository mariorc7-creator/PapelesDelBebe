document.addEventListener('DOMContentLoaded', () => {
  const nav = document.getElementById('panel-nav');
  const links = Array.from(nav.querySelectorAll('a'));
  const sections = links.map(a => document.getElementById(a.hash.slice(1)));
  if (sections.some(el => !el)) return;
  const reminders = document.getElementById('pbReminders');
  const family = document.getElementById('fn-panel');
  function show(hash) {
    if (hash === '#mis-ayudas-madrid') hash = '#mis-ayudas';
    const current = links.find(a => a.hash === hash) || links[0];
    links.forEach((a,i) => {
      if (current === a) a.setAttribute('aria-current','location');
      else a.removeAttribute('aria-current');
      sections[i].classList.toggle('panel-inactive',current !== a);
    });
    const onFamily = current.hash === '#fn-panel';
    reminders.classList.toggle('panel-inactive',current !== links[0] && !onFamily);
    if (onFamily && reminders.previousElementSibling !== family) family.after(reminders);
    if (!onFamily && reminders.previousElementSibling !== nav) nav.after(reminders);
  }
  nav.addEventListener('click',event=>{
    const a=event.target.closest('a');
    if (!a || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button) return;
    event.preventDefault();
    if (location.hash!==a.hash) history.pushState(null,'',a.hash);
    show(a.hash);
    if (a.hash === '#moreSteps') {
      const heading = document.getElementById('allStepsHeading');
      heading.tabIndex = -1;
      heading.focus({preventScroll:true});
      sections[0].scrollIntoView({block:'start'});
      return;
    }
    if (nav.getBoundingClientRect().top < 70) nav.scrollIntoView({block:'start'});
  });
  const sync=()=>{
    show(location.hash);
    if (location.hash==='#pbReminders') reminders.scrollIntoView();
    if (location.hash==='#mis-ayudas') nav.scrollIntoView();
  };
  window.addEventListener('popstate',sync);
  window.addEventListener('hashchange',sync);
  window.addEventListener('pageshow',sync);
  nav.hidden=false;
  sync();
  if (links.some(a=>a.hash===location.hash) || location.hash==='#mis-ayudas-madrid') {
    requestAnimationFrame(()=>nav.scrollIntoView({block:'start'}));
  }
});
