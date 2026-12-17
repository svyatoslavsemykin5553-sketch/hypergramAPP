(function(){
/* кнопка отправки всегда той же высоты, что и поле ввода */
let seen=null;
const ro=new ResizeObserver(([e])=>{
  const h=Math.min(e.target.offsetHeight,60),b=document.getElementById('btnMainSend');
  if(!h||!b)return;
  for(const p of ['width','height','min-width','min-height'])b.style.setProperty(p,h+'px','important');
});
setInterval(()=>{const i=document.getElementById('messageInput'),p=i&&i.parentElement;if(p&&p!==seen){ro.disconnect();ro.observe(p);seen=p}},500);
})();