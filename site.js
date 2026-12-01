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

// Autoplay every project video, not only videos currently on screen.
// Muted + playsinline gives browsers the best chance of allowing autoplay.
(function(){
  const videos = Array.from(document.querySelectorAll('video'));
  if(!videos.length) return;
  const start = video => {
    video.autoplay = true;
    video.muted = true;
    video.defaultMuted = true;
    video.loop = true;
    video.playsInline = true;
    video.setAttribute('autoplay', '');
    video.setAttribute('muted', '');
    video.setAttribute('loop', '');
    video.setAttribute('playsinline', '');
    if(!video.paused) return;
    const attempt = video.play();
    if(attempt && typeof attempt.catch === 'function'){
      attempt.catch(() => {
        // Some browser, battery, and data-saving settings block autoplay.
        // Keep controls available as a fallback.
      });
    }
  };
  videos.forEach(video => {
    video.addEventListener('canplay', () => start(video));
    start(video);
  });
  window.addEventListener('pageshow', () => videos.forEach(start));
  document.addEventListener('visibilitychange', () => {
    if(!document.hidden) videos.forEach(start);
  });
})();
