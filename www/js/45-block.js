
(()=>{const nav=document.getElementById('hgBottomNav'),st=document.querySelector('[data-bnav="settings"]');if(!nav||!st)return;
const b=st.cloneNode(true);b.removeAttribute('data-bnav');b.dataset.hgAdmin='1';b.setAttribute('aria-label','Админ-панель');b.hidden=true;
const lab=b.querySelector('.hg-bnav-label,span');if(lab)lab.textContent='Админ';const sv=b.querySelector('svg');if(sv)sv.innerHTML='<path d="M12 3l8 3v6c0 4.5-3.2 8.2-8 9-4.8-.8-8-4.5-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/>';
b.classList.remove('active');b.onclick=e=>{e.stopPropagation();window.openAdminModal&&window.openAdminModal()};st.after(b);
const upd=()=>{const h=document.getElementById('btnHeaderAdmin');b.hidden=!h||h.classList.contains('hidden')};upd();setInterval(upd,1500)})();
(()=>{const v=window.visualViewport;if(!v)return;const f=()=>{const r=document.documentElement;r.style.setProperty('--vvh',v.height+'px');const m=document.getElementById('messageInput');if(m&&document.activeElement===m)setTimeout(()=>m.scrollIntoView({block:'nearest'}),50)};v.addEventListener('resize',f);f()})();
