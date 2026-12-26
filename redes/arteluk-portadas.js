const F=[["quien-soy","Quién soy"],["que-hacemos","Qué hacemos"],["testimonios","Testimonios"],["clase-de-prueba","Clase de prueba"]].map(([a,t])=>["arteluk-portada-"+a+".jpg",t]);
const b=document.querySelector("button"),m=document.querySelector("main");
for(const [u,t] of F){const a=document.createElement("a"),i=new Image,s=document.createElement("span");a.href=u;a.download=t+".jpg";i.src=u;i.alt=t;s.textContent=t;a.append(i,s);m.append(a)}
// Las fotos se bajan antes del toque: el iPhone solo deja compartir justo después de tocar.
Promise.all(F.map(async([u,t])=>{const r=await fetch(u);if(!r.ok)throw u;return new File([await r.blob()],t+".jpg",{type:"image/jpeg"})})).then(fs=>{
  b.disabled=false;b.textContent="Guardar las 4 fotos";
  b.onclick=()=>{if(navigator.canShare&&navigator.canShare({files:fs}))navigator.share({files:fs}).catch(()=>{});else m.querySelectorAll("a").forEach((a,k)=>setTimeout(()=>a.click(),k*400))};
}).catch(()=>{b.textContent="Guárdalas una por una"});
