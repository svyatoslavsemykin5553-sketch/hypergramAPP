(function(){
const K='hg_custom',R=document.documentElement,$=i=>document.getElementById(i);
let c={};try{c=JSON.parse(localStorage.getItem(K))||{}}catch(e){}
const st=document.createElement('style');document.head.append(st);
const AV='.rounded-full.overflow-hidden:not(.h-1):not(.h-2):not(.w-full),img.rounded-full,[id$="Avatar"]';
function apply(){
 R.style.removeProperty('--hg-user-r'); if(c.r!=null)R.style.setProperty('--hg-user-r',c.r+'%');
 st.textContent=`html:root body :is(${AV}){border-radius:var(--hg-user-r,var(--hg-avatar-r,50%))!important}
 ${c.font?`@font-face{font-family:hgUser;src:url(${c.font})}html:root body,html:root body *:not(svg *){font-family:hgUser,sans-serif!important}`:''}
 ${c.size?`html:root body :is(.hg-msg-text,.hg-ptext,#messageInput){font-size:${c.size}px!important}`:''}
 html.dark:root,html.dark:root body{--md-s:#141414!important;--md-s1:#1c1c1e!important;--md-s2:#242426!important;--md-s3:#2e2e30!important;--surface-0:#141414!important;--surface-1:#1c1c1e!important;--surface-2:#242426!important;--surface-3:#2e2e30!important}
 #createChatModal{z-index:600!important;padding-bottom:calc(12px + env(safe-area-inset-bottom,0px))!important}
 #createChatModal>div{max-height:calc(100dvh - 48px)!important;overflow-y:auto!important}
 body:has(#createChatModal:not(.hidden)) #hgBottomNav{display:none!important}
 #hgCust{display:grid;gap:10px;margin:12px 0;padding:14px;border-radius:16px;background:var(--md-s3);font-size:13px}`;
}
const save=()=>{try{localStorage.setItem(K,JSON.stringify(c))}catch(e){alert('Шрифт слишком большой')}apply()};
apply();
/* настройки */
function ui(){const m=$('settingsModal');if(!m||$('hgCust'))return;
 const t=[...m.querySelectorAll('div,span,b,h3,h4,p')].find(e=>!e.children.length&&e.textContent.trim()==='Форма аватарок');if(!t)return;
 const b=document.createElement('div');b.id='hgCust';
 b.innerHTML=`<label>Свой шрифт (ttf, otf, woff, до 2 МБ)<input type="file" accept=".ttf,.otf,.woff,.woff2"></label><label>Размер текста<input type="range" data-k="size" min="12" max="24" value="${c.size||15}"></label><label>Скругление аватарок<input type="range" data-k="r" min="0" max="50" value="${c.r??50}"></label><button type="button">Сбросить</button>`;
 b.querySelector('[type=file]').onchange=e=>{const f=e.target.files[0];if(!f)return;if(f.size>2e6)return alert('Файл больше 2 МБ');const r=new FileReader();r.onload=()=>{c.font=r.result;save()};r.readAsDataURL(f)};
 b.querySelectorAll('[data-k]').forEach(i=>i.oninput=()=>{c[i.dataset.k]=+i.value;save()});
 b.querySelector('button').onclick=()=>{c={};save();b.remove()};
 t.parentElement.after(b);}
new MutationObserver(ui).observe(document.body,{childList:true,subtree:true});
document.addEventListener('click',e=>{if(e.target.closest('button')&&e.target.closest('#settingsModal')&&/^(Круг|Мягкий|Квадрат)$/.test(e.target.closest('button').textContent.trim())){delete c.r;save()}},true);
/* возврат из комментариев на тот же пост */
let y=0;const open=window.openPostCommentsModal,close=window.closePostComments;
window.openPostCommentsModal=function(id){const s=$('feedScrollArea'),top=s?s.scrollTop:0;const r=open.apply(this,arguments);y=top;return r};
window.closePostComments=function(){const was=$('hgPostCommentsModal');close.apply(this,arguments);if(was){const s=$('feedScrollArea');if(s)requestAnimationFrame(()=>s.scrollTop=y)}};
/* лента: порциями и только когда открыта */
document.addEventListener('scroll',e=>{const s=e.target;if(s.id==='feedScrollArea'&&s.scrollTop+s.clientHeight>s.scrollHeight-600&&!s.__busy){s.__busy=1;window.__hgFeedN=(window.__hgFeedN||8)+8;renderFeedView();setTimeout(()=>s.__busy=0,300)}},true);
const l=$('feedPostsList');if(l)new IntersectionObserver(x=>{if(x[0].isIntersecting&&!l.children.length)renderFeedView()}).observe($('feedContainer')||l);
})();
