/* Cinematic preloader: greetings → boot terminal → monogram → roles → decoded name → iris reveal */
(function(){
  var pre=document.getElementById('preloader');
  if(!pre)return;
  var sc=document.getElementById('plSc'),ring=document.getElementById('plRing'),
      hud=pre.querySelector('.pl-hud'),gl=document.getElementById('plGl'),
      pct=document.getElementById('plPct'),lbl=document.getElementById('plLbl');
  var root=document.documentElement,cancels=[],finished=false,gestures,ac,noise;
  var lite=window.matchMedia&&matchMedia('(max-width:768px), (pointer:coarse)').matches;

  function lock(){root.style.overflow='hidden';document.body.style.overflow='hidden'}
  function unlock(){root.style.overflow='';document.body.style.overflow=''}
  function finish(){
    if(finished)return;finished=true;
    cancels.forEach(function(c){c()});cancels=[];
    pre.classList.add('gone');ring.style.display='none';unlock();
    if(gestures)gestures.forEach(function(g){document.removeEventListener(g,unlockAudio,true)});
    if(ac){var a=ac;ac=null;setTimeout(function(){try{a.close()}catch(e){}},400)}
  }
  if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches){finish();return}


  /* ---- Typing sound: synthesised with Web Audio (no file needed), preloader only ---- */
  var master=null,muted=false,everRunning=false,synced=false;
  var sndHint=document.getElementById('plSnd'),muteBtn=document.getElementById('plMute');
  try{
    var AC=window.AudioContext||window.webkitAudioContext;   // webkit prefix = older Safari
    if(AC){
      ac=new AC();
      master=ac.createGain();master.gain.value=1;master.connect(ac.destination);
      noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
      var nd=noise.getChannelData(0);for(var k=0;k<nd.length;k++)nd[k]=Math.random()*2-1;
    }
  }catch(e){ac=null}
  function paintBtn(){
    if(!muteBtn)return;
    muteBtn.classList.toggle('off',muted);
    muteBtn.setAttribute('aria-pressed',muted?'true':'false');
    muteBtn.setAttribute('aria-label',muted?'Unmute sound':'Mute sound');
  }
  function syncHint(){
    var run=!!(ac&&ac.state==='running');
    if(run)everRunning=true;
    if(sndHint)sndHint.style.display=(!ac||run)?'none':'';
  }
  function unlockAudio(){
    if(!ac)return;
    if(ac.state!=='running'){
      try{var pr=ac.resume();if(pr&&pr.then)pr.then(syncHint,function(){})}catch(e){}
      // Safari/iOS only fully unlocks after a sound is started inside a user gesture
      try{var sb=ac.createBuffer(1,1,22050),ss=ac.createBufferSource();ss.buffer=sb;ss.connect(ac.destination);ss.start(0)}catch(e){}
    }
    syncHint();
  }
  gestures=['pointerdown','touchstart','touchend','click','keydown'];
  gestures.forEach(function(g){document.addEventListener(g,unlockAudio,true)});
  if(ac){ac.onstatechange=syncHint;unlockAudio()}else{if(sndHint)sndHint.style.display='none';if(muteBtn)muteBtn.style.display='none'}
  if(muteBtn){
    muteBtn.addEventListener('click',function(e){
      e.stopPropagation();
      if(!ac)return;
      if(!everRunning&&ac.state!=='running'){unlockAudio();return}   // first tap just enables sound
      muted=!muted;paintBtn();
      master.gain.setTargetAtTime(muted?0:1,ac.currentTime,0.02);
    });
    paintBtn();
  }
    var skipBtn=document.getElementById('plSkip'),skipped=false;
  if(skipBtn){
    skipBtn.addEventListener('click',function(e){
      e.stopPropagation();
      if(skipped||finished)return;
      skipped=true;skipBtn.style.display='none';
      reveal();
    });
  }
  function fadeOutAudio(){if(ac&&master)master.gain.setTargetAtTime(0,ac.currentTime,0.18)}
  // Crisp mechanical key: tiny filtered-noise "tick" on press + softer one on release. No low-frequency body.
  function tick(t,vol,freq,q,dur){
    var src=ac.createBufferSource();src.buffer=noise;
    var hp=ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=1200;
    var bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=freq;bp.Q.value=q;
    var g=ac.createGain();
    g.gain.setValueAtTime(0.0001,t);
    g.gain.exponentialRampToValueAtTime(vol,t+0.0007);
    g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
    src.connect(hp);hp.connect(bp);bp.connect(g);g.connect(master);
    src.start(t,Math.random()*0.6,dur+0.02);
  }
  function key(big){
    if(!ac||muted||ac.state!=='running')return;
    var t=ac.currentTime,v=0.75+Math.random()*0.5;
    if(big){tick(t,0.9*v,2300+Math.random()*500,2.2,0.03);tick(t+0.055,0.4*v,1700,1.8,0.02)}
    else{tick(t,0.7*v,3200+Math.random()*1800,2.6,0.014);tick(t+0.045,0.28*v,2400+Math.random()*900,2.2,0.011)}
  }
  var click=function(strong){key(!!strong)};
  // Continuous "someone typing" rhythm for the whole preloader (paused while the terminal scene types in sync)
  function typingLoop(){
    if(finished)return;
    if(!synced)key(Math.random()<0.07);
    var r=Math.random();
    wait(r<0.7?70+Math.random()*70:r<0.92?170+Math.random()*110:330+Math.random()*220,typingLoop);
  }

  var raf=function(d,f,e){var t0=performance.now(),id;var s=function(n){var p=Math.min(1,(n-t0)/d);f(p);if(p<1)id=requestAnimationFrame(s);else if(e)e()};id=requestAnimationFrame(s);cancels.push(function(){cancelAnimationFrame(id)})};
  var wait=function(ms,f){var id=setTimeout(f,ms);cancels.push(function(){clearTimeout(id)})};
  var every=function(ms,f){var id=setInterval(f,ms);cancels.push(function(){clearInterval(id)})};

  function scene(html,label){
    sc.innerHTML='';sc.style.animation='none';void sc.offsetWidth;sc.style.animation='';
    sc.innerHTML=html;lbl.textContent=label;if(label!=='BOOTING')synced=false;
  }

  var D=[1900,2600,1700,1700,1900];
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
        if(now>=resolveAt){if(!sp.getAttribute('data-d')){sp.setAttribute('data-d','1');click(true)}sp.textContent=final;sp.classList.remove('dc')}
        else{done=false;sp.textContent=CH[Math.floor(Math.random()*CH.length)];sp.classList.add('dc')}
      });
      if(done)clearInterval(tick);
    },45);
    cancels.push(function(){clearInterval(tick)});
  }

  var S=[
    function(){var G=['Hello','नमस्ते','السلام علیکم','Hola','Bonjour','こんにちは'],i=0;
      scene('<div class="g"><s></s><span>'+G[0]+'</span></div>','HELLO');
      every(310,function(){var e=sc.querySelector('.g span');if(e&&i<G.length-1){i++;e.textContent=G[i]}})},
    function(){
      var L=[{t:'> booting portfolio.exe',ok:0},{t:'> loading experience … ',ok:1},{t:'> loading projects … ',ok:1},{t:'> warming up workflows … ',ok:1}];
      var esc=function(x){return x.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')};
      var li=0,c=0,n=0;
      synced=true;scene('<div class="t"></div>','BOOTING');
      var box=sc.firstChild;
      var draw=function(){
        var h='';
        for(var i=0;i<li;i++)h+=esc(L[i].t)+(L[i].ok?'<span class="ok">ok</span>':'')+'<br>';
        if(li<L.length){
          var l=L[li];
          if(c<=l.t.length)h+=esc(l.t.slice(0,c));
          else h+=esc(l.t)+'<span class="ok">'+'ok'.slice(0,c-l.t.length)+'</span>';
        }
        box.innerHTML=h+' <span class="cur"></span>';
      };
      draw();
      every(17,function(){
        if(li>=L.length)return;
        var l=L[li],len=l.t.length+(l.ok?2:0);
        c++;n++;
        if(n%2===0)click(false);
        if(c>=len){li++;c=0;click(true)}   // "enter" key at end of each line
        draw();
      });
    },
    function(){scene('<div class="m"><svg viewBox="0 0 260 200"><circle cx="130" cy="100" r="92" fill="none" stroke="#2a2a2a" stroke-width="2"/><circle id="plRg" cx="130" cy="100" r="92" fill="none" stroke="#a855f7" stroke-width="3" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1" transform="rotate(-90 130 100)"/><text x="130" y="138" text-anchor="middle">SA</text></svg></div>','IDENTITY');
      },
    function(){var R=['Performance Marketer','Workflow Specialist','Operations Analyst','RevOps Specialist'],i=0;
      scene('<div class="r"><small>I AM A</small><div>'+R[0]+'</div></div>','ROLES');
      every(400,function(){var e=sc.querySelector('.r div');if(e&&i<R.length-1){i++;e.textContent=R[i]}})},
    function(){
      scene('<div class="n"><div>'+Array.from('SYED ASIM').map(function(c){return '<span data-c="'+(c===' '?' ':c)+'">'+(c===' '?'&nbsp;':c)+'</span>'}).join('')+'</div><small>WELCOME TO MY PORTFOLIO</small></div>','WELCOME');
      decodeName()}
  ];

  function reveal(){
    cancels.forEach(function(c){c()});cancels=[];
       gl.style.transform='scaleX(1)';pct.textContent='100%';fadeOutAudio();
    if(skipBtn)skipBtn.style.display='none';
    if(lite){
      pre.classList.add('lite');void pre.offsetWidth;pre.classList.add('out');
      unlock();wait(650,finish);return;
    }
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
  typingLoop();
  var lastPct=-1;
  raf(T0,function(p){gl.style.transform='scaleX('+p+')';var n=Math.round(p*100);if(n!==lastPct){lastPct=n;pct.textContent=n+'%'}});
  var t=0;S.forEach(function(f,i){wait(t,f);t+=D[i]});
  wait(T0,function(){
    if(document.readyState==='complete'){reveal();return}
    var go=function(){window.removeEventListener('load',go);reveal()};
    window.addEventListener('load',go);wait(4000,go);
  });
})();
