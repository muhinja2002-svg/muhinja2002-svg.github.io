/* No tracking, no network requests. Remembers theme and market choice in this browser only. */
(function(){
  var d=document,r=d.documentElement; r.classList.add('js');
  function get(k){try{return localStorage.getItem(k)}catch(e){return null}}
  function set(k,v){try{localStorage.setItem(k,v)}catch(e){}}
  /* theme */
  var saved=get('theme'); if(saved==='dark'||saved==='light') r.setAttribute('data-theme',saved);
  function current(){var t=r.getAttribute('data-theme'); if(t) return t; return window.matchMedia&&matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';}
  var tb=d.getElementById('themebtn');
  function label(){ if(tb){ var n=current()==='dark'?'light':'dark'; tb.textContent=n==='dark'?'Dark mode':'Light mode'; tb.setAttribute('aria-label','Switch to '+n+' mode'); } }
  if(tb){ tb.addEventListener('click',function(){var n=current()==='dark'?'light':'dark'; r.setAttribute('data-theme',n); set('theme',n); label();}); label(); }
  /* filters */
  var cards=[].slice.call(d.querySelectorAll('.card[data-market]')); if(!cards.length) return;
  var segBtns=[].slice.call(d.querySelectorAll('[data-market-btn]')), role=d.getElementById('f-role'), skill=d.getElementById('f-skill'), reset=d.getElementById('f-reset'), live=d.getElementById('result-count');
  var market='all';
  var q=new URLSearchParams(location.search).get('market'); if(q==='local'||q==='global'||q==='all') market=q; else if(get('market')) market=get('market');
  function apply(){
    var n=0, rv=role?role.value:'', sv=skill?skill.value:'';
    cards.forEach(function(c){
      var m=c.getAttribute('data-market'), ok=(market==='all'||m===market||m==='both');
      if(ok&&rv) ok=(c.getAttribute('data-roles')||'').split('|').indexOf(rv)>-1;
      if(ok&&sv) ok=(c.getAttribute('data-skills')||'').split('|').indexOf(sv)>-1;
      c.hidden=!ok; if(ok) n++;
    });
    segBtns.forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-market-btn')===market?'true':'false');});
    if(live) live.textContent='Showing '+n+' of '+cards.length+' projects'+(market!=='all'?' ('+(market==='local'?'Local, Kenya':'Global')+')':'')+'.';
  }
  segBtns.forEach(function(b){b.addEventListener('click',function(){market=b.getAttribute('data-market-btn'); set('market',market); try{var u=new URL(location.href); u.searchParams.set('market',market); history.replaceState(null,'',u);}catch(e){} apply();});});
  [role,skill].forEach(function(s){if(s) s.addEventListener('change',apply);});
  if(reset) reset.addEventListener('click',function(){ if(role) role.value=''; if(skill) skill.value=''; market='all'; set('market','all'); apply(); });
  apply();
})();
