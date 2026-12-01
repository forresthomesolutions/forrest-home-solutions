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

// Autoplay each project video as the visitor reaches it.
// Pause videos that have scrolled away to avoid exhausting browser media resources.
(function(){
  const videos = Array.from(document.querySelectorAll('video'));
  if (!videos.length) return;

  const visible = new Set();
  const play = video => {
    if (!visible.has(video) || document.hidden || !video.paused) return;
    const result = video.play();
    if (result && typeof result.catch === 'function') {
      result.catch(() => {
        // Unsupported codecs or browser policies can still prevent autoplay.
        // Keep native controls available so playback can be started manually.
      });
    }
  };
  videos.forEach(video => {
    video.autoplay = true;
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    video.setAttribute('muted', '');
    video.setAttribute('autoplay', '');
    video.setAttribute('loop', '');
    video.setAttribute('playsinline', '');
    video.setAttribute('webkit-playsinline', '');
    video.preload = 'metadata';
    video.addEventListener('canplay', () => play(video));
  });

  const update = (video, onScreen) => {
    if (onScreen) {
      visible.add(video);
      if (video.preload !== 'auto') video.preload = 'auto';
      play(video);
    } else {
      visible.delete(video);
      if (!video.paused) video.pause();
    }
  };
  const refresh = () => videos.forEach(video => {
    const box = video.getBoundingClientRect();
    update(video, box.width > 0 && box.height > 0 &&
      box.bottom > 0 && box.top < window.innerHeight);
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => update(entry.target, entry.isIntersecting));
    }, { threshold: 0 });
    videos.forEach(video => observer.observe(video));
  } else {
    window.addEventListener('scroll', refresh, { passive: true });
    window.addEventListener('resize', refresh, { passive: true });
  }
  window.addEventListener('pageshow', refresh);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) videos.forEach(video => video.pause());
    else refresh();
  });
  ['pointerdown', 'keydown'].forEach(event => {
    document.addEventListener(event, () => visible.forEach(play), { passive: true });
  });
  refresh();
})();
