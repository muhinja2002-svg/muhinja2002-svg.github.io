/* No tracking, no network requests. Remembers theme and market choice in this browser only. */
(function(){
  var d=document,r=d.documentElement; r.classList.add('js');
  /* Apply the shared RM brand icon on every page using this script. */
  [].slice.call(d.querySelectorAll('link[rel~="icon"]')).forEach(function(n){if(n.parentNode)n.parentNode.removeChild(n);});
  var brandIcon=d.createElement('link');
  brandIcon.rel='icon'; brandIcon.type='image/svg+xml'; brandIcon.href='/favicon.svg';
  d.head.appendChild(brandIcon);
  var touchIcon=d.querySelector('link[rel="apple-touch-icon"]');
  if(touchIcon){touchIcon.href='/assets/rawlings-muhinja-avatar.png';touchIcon.removeAttribute('sizes');}

  function get(k){try{return localStorage.getItem(k)}catch(e){return null}}
  function set(k,v){try{localStorage.setItem(k,v)}catch(e){}}
  /* theme */
  var saved=get('theme'); if(saved==='dark'||saved==='light') r.setAttribute('data-theme',saved);
  function current(){var t=r.getAttribute('data-theme'); if(t) return t; return window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}
  var tb=d.getElementById('themebtn');
  function label(){ if(tb){ var isDark=current()==='dark'; var n=isDark?'light':'dark'; tb.textContent=n==='dark'?'Dark mode':'Light mode'; tb.setAttribute('aria-label','Switch to '+n+' mode'); tb.setAttribute('aria-pressed',isDark?'true':'false'); } }
  if(tb){ tb.addEventListener('click',function(){var n=current()==='dark'?'light':'dark'; r.setAttribute('data-theme',n); set('theme',n); label();}); label(); }
  /* filters */
  var cards=[].slice.call(d.querySelectorAll('.card[data-market]')); if(!cards.length) return;
  var segBtns=[].slice.call(d.querySelectorAll('[data-market-btn]')), role=d.getElementById('f-role'), skill=d.getElementById('f-skill'), search=d.getElementById('f-search'), reset=d.getElementById('f-reset'), live=d.getElementById('result-count'), noResults=d.getElementById('no-results');
  var market='all';
  var q=new URLSearchParams(location.search).get('market'); if(q==='local'||q==='global'||q==='all') market=q; else if(get('market')) market=get('market');
  function apply(){
    var n=0, rv=role?role.value:'', sv=skill?skill.value:'', term=search?search.value.replace(/^\s+|\s+$/g,'').toLowerCase():'';
    cards.forEach(function(c){
      var m=c.getAttribute('data-market'), ok=(market==='all'||m===market||m==='both');
      if(ok&&rv) ok=(c.getAttribute('data-roles')||'').split('|').indexOf(rv)>-1;
      if(ok&&sv) ok=(c.getAttribute('data-skills')||'').split('|').indexOf(sv)>-1;
      if(ok&&term) ok=(c.textContent||'').toLowerCase().indexOf(term)>-1;
      c.hidden=!ok; if(ok) n++;
    });
    segBtns.forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-market-btn')===market?'true':'false');});
    /* counts beside each option, from the cards that would match the other filters; an option that would match nothing is disabled */
    function match(c,m,rv,sv,term){var cm=c.getAttribute('data-market'); if(!(m==='all'||cm===m||cm==='both')) return false; if(rv&&(c.getAttribute('data-roles')||'').split('|').indexOf(rv)<0) return false; if(sv&&(c.getAttribute('data-skills')||'').split('|').indexOf(sv)<0) return false; if(term&&(c.textContent||'').toLowerCase().indexOf(term)<0) return false; return true;}
    function count(m,rv,sv){var k=0; cards.forEach(function(c){if(match(c,m,rv,sv,term)) k++;}); return k;}
    function label(o,n){o.textContent=o.getAttribute('data-label')+' ('+n+')';}
    if(role){[].slice.call(role.options).forEach(function(o){if(!o.value){o.textContent='All roles ('+count(market,'',sv)+')';return;} var n=count(market,o.value,sv); label(o,n); o.disabled=(n===0&&o.value!==rv);});}
    if(skill){[].slice.call(skill.options).forEach(function(o){if(!o.value){o.textContent='All skills ('+count(market,rv,'')+')';return;} var n=count(market,rv,o.value); label(o,n); o.disabled=(n===0&&o.value!==sv);});}
    segBtns.forEach(function(b){var k=b.getAttribute('data-market-btn'); b.textContent=b.getAttribute('data-label')+' ('+count(k,rv,sv)+')';});
    if(live) live.textContent='Showing '+n+' of '+cards.length+' projects'+(market!=='all'?' ('+(market==='local'?'Local, Kenya':'Global')+')':'')+(term?' matching “'+search.value.trim()+'”':'')+'.';
    if(noResults) noResults.hidden=(n!==0);
  }
  segBtns.forEach(function(b){b.addEventListener('click',function(){market=b.getAttribute('data-market-btn'); set('market',market); try{var u=new URL(location.href); u.searchParams.set('market',market); history.replaceState(null,'',u);}catch(e){} apply();});});
  [role,skill].forEach(function(s){if(s) s.addEventListener('change',apply);});
  if(search) search.addEventListener('input',apply);
  if(reset) reset.addEventListener('click',function(){ if(role) role.value=''; if(skill) skill.value=''; if(search) search.value=''; market='all'; set('market','all'); apply(); });
  apply();
})();
