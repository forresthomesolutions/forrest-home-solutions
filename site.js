(function(){
 const menu=document.querySelector('[data-menu]');const nav=document.querySelector('[data-nav]');
 if(menu&&nav){menu.addEventListener('click',()=>{let open=nav.classList.toggle('open');menu.setAttribute('aria-expanded',String(open));});nav.addEventListener('click',e=>{if(e.target.closest('a')){nav.classList.remove('open');menu.setAttribute('aria-expanded','false');}});}
 const modal=document.querySelector('#lightbox');if(modal){const target=modal.querySelector('img');document.querySelectorAll('[data-large]').forEach(el=>el.addEventListener('click',()=>{target.src=el.dataset.large;target.alt=el.dataset.alt||'Expanded project image';modal.showModal();}));modal.querySelector('.close').addEventListener('click',()=>modal.close());modal.addEventListener('click',e=>{if(e.target===modal)modal.close();});}
 const form=document.querySelector('#estimate-form');if(form){form.addEventListener('submit',e=>{e.preventDefault();if(!form.reportValidity())return;const fd=new FormData(form);const lines=['NEW ESTIMATE REQUEST',''];for(const [key,val] of fd.entries())lines.push(key+': '+val);lines.push('','Please attach any project photos before sending.');location.href='mailto:justin@forresthomesolutions.com?subject='+encodeURIComponent('Free Estimate Request - Forrest Home Solutions')+'&body='+encodeURIComponent(lines.join('\n'));});}
})();

// Older gallery image files may live at the repository root rather than gallery-photos/.
// Keep them visible without forcing the customer to reorganize prior uploads.
(function(){
  const oldImgs=Array.from(document.querySelectorAll('img[src^="gallery-photos/"]'));
  oldImgs.forEach(img=>{
    if(img.getAttribute('src').includes('/updates/'))return;
    let stage=0;
    img.addEventListener('error',()=>{
      if(stage===0){
        stage=1;
        const root=img.getAttribute('src').split('/').pop();
        img.src=root;
      }else{
        const tile=img.closest('button.photo');
        if(tile){tile.hidden=true;} else {img.hidden=true;}
      }
    });
    img.addEventListener('load',()=>{
      const tile=img.closest('button.photo');
      if(tile)tile.dataset.large=img.getAttribute('src');
    });
  });
})();

// Start muted, looping project videos when they become visible on screen.
// Mobile browsers may block initial autoplay, so also retry on a normal page touch.
(function(){
  const videos = Array.from(document.querySelectorAll('video'));
  if(!videos.length) return;
  const isVisible = video => {
    const rect = video.getBoundingClientRect();
    return rect.bottom > 0 && rect.top < window.innerHeight && rect.width > 0 && rect.height > 0;
  };
  const start = video => {
    if(!video.paused) return;
    const attempt = video.play();
    if(attempt && typeof attempt.catch === 'function') attempt.catch(() => {});
  };
  const startVisible = () => {
    videos.forEach(video => { if(isVisible(video)) start(video); });
  };
  videos.forEach(video => {
    video.autoplay = true;
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    video.setAttribute('autoplay', '');
    video.setAttribute('muted', '');
    video.setAttribute('loop', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.addEventListener('loadedmetadata', () => { if(isVisible(video)) start(video); });
    video.addEventListener('canplay', () => { if(isVisible(video)) start(video); });
  });
  if('IntersectionObserver' in window){
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if(entry.isIntersecting) start(entry.target);
      });
    }, {rootMargin: '160px 0px', threshold: 0});
    videos.forEach(video => observer.observe(video));
  } else {
    window.addEventListener('scroll', startVisible, {passive:true});
  }
  // A normal tap/scroll gesture can enable playback on phones that block initial autoplay.
  ['touchstart','pointerdown','keydown'].forEach(eventName => {
    document.addEventListener(eventName, startVisible, {capture:true, passive:true});
  });
  document.addEventListener('visibilitychange', () => { if(!document.hidden) startVisible(); });
  window.addEventListener('pageshow', startVisible);
  window.addEventListener('load', startVisible);
  startVisible();
})();
