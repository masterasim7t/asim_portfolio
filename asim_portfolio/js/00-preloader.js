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


  /* ---- Typing sound (synthesised with Web Audio, no audio file needed; preloader only) ---- */
  ac=null;noise=null;var sndHint=document.getElementById('plSnd');
  try{
    var AC=window.AudioContext||window.webkitAudioContext;
    if(AC){
      ac=new AC();
      noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
      var nd=noise.getChannelData(0);for(var k=0;k<nd.length;k++)nd[k]=Math.random()*2-1;
    }
  }catch(e){ac=null}
  function syncHint(){if(sndHint)sndHint.style.display=(ac&&ac.state==='running')?'none':''}
  function unlockAudio(){
    if(!ac)return;
    if(ac.state!=='running'){ac.resume().then(syncHint,function(){})}
    syncHint();
  }
  gestures=['pointerdown','touchend','click','keydown'];
  gestures.forEach(function(g){document.addEventListener(g,unlockAudio,true)});
  if(ac){ac.onstatechange=syncHint;unlockAudio()}else if(sndHint)sndHint.style.display='none';
  function click(strong){
    if(!ac||ac.state!=='running')return;
    var t=ac.currentTime,vol=(strong?0.5:0.32)*(0.8+Math.random()*0.4);
    var src=ac.createBufferSource();src.buffer=noise;
    var bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1800+Math.random()*2600;bp.Q.value=1.1;
    var g=ac.createGain();g.gain.setValueAtTime(0.0001,t);
    g.gain.exponentialRampToValueAtTime(vol,t+0.002);g.gain.exponentialRampToValueAtTime(0.0001,t+0.045);
    src.connect(bp);bp.connect(g);g.connect(ac.destination);src.start(t,Math.random()*0.5,0.06);
    var o=ac.createOscillator(),og=ac.createGain();
    o.type='sine';o.frequency.setValueAtTime(170,t);o.frequency.exponentialRampToValueAtTime(60,t+0.05);
    og.gain.setValueAtTime(0.0001,t);og.gain.exponentialRampToValueAtTime(strong?0.22:0.12,t+0.003);og.gain.exponentialRampToValueAtTime(0.0001,t+0.06);
    o.connect(og);og.connect(ac.destination);o.start(t);o.stop(t+0.07);
  }

  var raf=function(d,f,e){var t0=performance.now(),id;var s=function(n){var p=Math.min(1,(n-t0)/d);f(p);if(p<1)id=requestAnimationFrame(s);else if(e)e()};id=requestAnimationFrame(s);cancels.push(function(){cancelAnimationFrame(id)})};
  var wait=function(ms,f){var id=setTimeout(f,ms);cancels.push(function(){clearTimeout(id)})};
  var every=function(ms,f){var id=setInterval(f,ms);cancels.push(function(){clearInterval(id)})};

  function scene(html,label){
    sc.innerHTML='';sc.style.animation='none';void sc.offsetWidth;sc.style.animation='';
    sc.innerHTML=html;lbl.textContent=label;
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
      every(310,function(){if(i<G.length-1){i++;sc.querySelector('span').textContent=G[i]}})},
    function(){
      var L=[{t:'> booting portfolio.exe',ok:0},{t:'> loading experience … ',ok:1},{t:'> loading projects … ',ok:1},{t:'> warming up workflows … ',ok:1}];
      var esc=function(x){return x.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')};
      var li=0,c=0,n=0;
      scene('<div class="t"></div>','BOOTING');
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
      every(400,function(){if(i<R.length-1){i++;sc.querySelector('.r div').textContent=R[i]}})},
    function(){
      scene('<div class="n"><div>'+Array.from('SYED ASIM').map(function(c){return '<span data-c="'+(c===' '?' ':c)+'">'+(c===' '?'&nbsp;':c)+'</span>'}).join('')+'</div><small>WELCOME TO MY PORTFOLIO</small></div>','WELCOME');
      decodeName()}
  ];

  function reveal(){
    cancels.forEach(function(c){c()});cancels=[];
    gl.style.transform='scaleX(1)';pct.textContent='100%';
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
  var lastPct=-1;
  raf(T0,function(p){gl.style.transform='scaleX('+p+')';var n=Math.round(p*100);if(n!==lastPct){lastPct=n;pct.textContent=n+'%'}});
  var t=0;S.forEach(function(f,i){wait(t,f);t+=D[i]});
  wait(T0,function(){
    if(document.readyState==='complete'){reveal();return}
    var go=function(){window.removeEventListener('load',go);reveal()};
    window.addEventListener('load',go);wait(4000,go);
  });
})();
