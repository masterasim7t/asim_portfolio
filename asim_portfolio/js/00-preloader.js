/* Cinematic preloader: greetings → boot terminal → monogram → roles → decoded name → iris reveal */
(function(){
  var pre=document.getElementById('preloader');
  if(!pre)return;
  var sc=document.getElementById('plSc'),ring=document.getElementById('plRing'),
      hud=pre.querySelector('.pl-hud'),gl=document.getElementById('plGl'),
      pct=document.getElementById('plPct'),lbl=document.getElementById('plLbl');
  var root=document.documentElement,cancels=[],finished=false;

  function lock(){root.style.overflow='hidden';document.body.style.overflow='hidden'}
  function unlock(){root.style.overflow='';document.body.style.overflow=''}
  function finish(){
    if(finished)return;finished=true;
    cancels.forEach(function(c){c()});cancels=[];
    pre.classList.add('gone');ring.style.display='none';unlock();
  }
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return}

  var raf=function(d,f,e){var t0=performance.now(),id;var s=function(n){var p=Math.min(1,(n-t0)/d);f(p);if(p<1)id=requestAnimationFrame(s);else if(e)e()};id=requestAnimationFrame(s);cancels.push(function(){cancelAnimationFrame(id)})};
  var wait=function(ms,f){var id=setTimeout(f,ms);cancels.push(function(){clearTimeout(id)})};
  var every=function(ms,f){var id=setInterval(f,ms);cancels.push(function(){clearInterval(id)})};

  function scene(html,label){
    sc.innerHTML='';sc.style.animation='none';void sc.offsetWidth;sc.style.animation='';
    sc.innerHTML=html;lbl.textContent=label;
  }

  var D=[1900,1900,1700,1700,1900];
  var T0=D.reduce(function(a,b){return a+b},0);

  var CH='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#$%&@*+<>/';
  function decodeName(){
    var spans=sc.querySelectorAll('.n div span');
    spans.forEach(function(sp){
      var final=sp.getAttribute('data-c');
      if(final===' '){sp.style.width='.3em';return}
      sp.style.width=sp.offsetWidth+'px';   // lock width so the row doesn't jitter
    });
    var start=performance.now();
    var tick=setInterval(function(){
      var now=performance.now()-start,done=true;
      spans.forEach(function(sp,i){
        var final=sp.getAttribute('data-c');
        if(final===' ')return;
        var resolveAt=450+i*85;
        if(now>=resolveAt){sp.textContent=final;sp.classList.remove('dc')}
        else{done=false;sp.textContent=CH[Math.floor(Math.random()*CH.length)];sp.classList.add('dc')}
      });
      if(done)clearInterval(tick);
    },45);
    cancels.push(function(){clearInterval(tick)});
  }

  var S=[
    function(){var G=['Hello','नमस्ते','السلام علیکم','Hola','Bonjour','こんにちは'],i=0;
      scene('<div class="g"><s></s><span>'+G[0]+'</span></div>','HELLO');
      every(310,function(){if(i<G.length-1){i++;sc.querySelector('span').textContent=G[i]}})},
    function(){var L=['> booting portfolio.exe','> loading experience … <span class="ok">ok</span>','> loading projects … <span class="ok">ok</span>','> warming up workflows … <span class="ok">ok</span>'],i=0;
      var add=function(){sc.firstChild.innerHTML=L.slice(0,i+1).join('<br>')+' <span class="cur"></span>';i++};
      scene('<div class="t"></div>','BOOTING');add();every(420,function(){if(i<L.length)add()})},
    function(){scene('<div class="m"><svg viewBox="0 0 260 200"><circle cx="130" cy="100" r="92" fill="none" stroke="#2a2a2a" stroke-width="2"/><circle id="plRg" cx="130" cy="100" r="92" fill="none" stroke="#a855f7" stroke-width="3" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" transform="rotate(-90 130 100)"/><text x="130" y="138" text-anchor="middle">SA</text></svg></div>','IDENTITY');
      var r=sc.querySelector('#plRg');raf(1500,function(p){r.style.strokeDashoffset=1-p})},
    function(){var R=['Performance Marketer','Workflow Specialist','Operations Analyst','RevOps Specialist'],i=0;
      scene('<div class="r"><small>I AM A</small><div>'+R[0]+'</div></div>','ROLES');
      every(400,function(){if(i<R.length-1){i++;sc.querySelector('.r div').textContent=R[i]}})},
    function(){
      scene('<div class="n"><div>'+Array.from('SYED ASIM').map(function(c){return '<span data-c="'+(c===' '?' ':c)+'">'+(c===' '?'&nbsp;':c)+'</span>'}).join('')+'</div><small>WELCOME TO MY PORTFOLIO</small></div>','WELCOME');
      decodeName()}
  ];

  function reveal(){
    cancels.forEach(function(c){c()});cancels=[];
    gl.style.width='100%';pct.textContent='100%';
    var w=window.innerWidth,h=window.innerHeight,mx=Math.hypot(w,h);
    ring.style.display='block';ring.style.opacity=1;
    unlock();
    raf(1300,function(p){
      var e=1-Math.pow(1-p,3),r=e*mx/2;
      pre.style.webkitMaskImage=pre.style.maskImage='radial-gradient(circle at 50% 50%,transparent '+r+'px,#000 '+(r+2)+'px)';
      ring.style.width=ring.style.height=2*r+'px';ring.style.opacity=1-p*p;
      hud.style.opacity=1-p;
    },finish);
  }

  lock();
  raf(T0,function(p){gl.style.width=p*100+'%';pct.textContent=Math.round(p*100)+'%'});
  var t=0;S.forEach(function(f,i){wait(t,f);t+=D[i]});
  wait(T0,reveal);
})();
