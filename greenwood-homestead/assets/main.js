(function(){
  var tabs=document.querySelectorAll('.tabs [role="tab"]');
  function activate(btn){
    tabs.forEach(function(b){b.setAttribute('aria-selected','false')});
    btn.setAttribute('aria-selected','true');
    document.querySelectorAll('.tab-panel').forEach(function(p){p.classList.remove('on')});
    var panel=document.getElementById('panel-'+btn.getAttribute('data-tab'));
    if(panel)panel.classList.add('on');
  }
  tabs.forEach(function(btn){ btn.addEventListener('click',function(){activate(btn)}); });
  document.querySelectorAll('.qr').forEach(function(a){
    a.addEventListener('click',function(){
      var map={'DƯ':'du','THIẾU':'thieu','CẦN':'can'};
      var w=a.querySelector('.w');
      if(!w)return;
      var key=w.textContent.trim().charAt(0)==='D'?'du':(w.textContent.trim().indexOf('THIẾU')===0?'thieu':'can');
      tabs.forEach(function(b){ if(b.getAttribute('data-tab')===key) activate(b); });
    });
  });
  var bar=document.getElementById('progress'), top=document.getElementById('toTop');
  var links=document.querySelectorAll('nav.toc a');
  var secs=[];
  links.forEach(function(a){var id=a.getAttribute('href');if(id&&id.charAt(0)==='#'){var el=document.querySelector(id);if(el)secs.push({a:a,el:el});}});
  function onScroll(){
    var h=document.documentElement;
    var max=h.scrollHeight-h.clientHeight;
    bar.style.width=(max>0?(h.scrollTop/max*100):0)+'%';
    top.style.display=h.scrollTop>700?'block':'none';
    var cur=null;
    secs.forEach(function(s){if(s.el.getBoundingClientRect().top<=140)cur=s;});
    links.forEach(function(a){a.classList.remove('active')});
    if(cur)cur.a.classList.add('active');
  }
  window.addEventListener('scroll',onScroll,{passive:true}); onScroll();
  top.addEventListener('click',function(){window.scrollTo({top:0,behavior:'smooth'})});
})();
