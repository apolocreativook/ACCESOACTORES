const loginView=document.getElementById("login-view");
const portalView=document.getElementById("portal-view");
const form=document.getElementById("login-form");
const errorBox=document.getElementById("login-error");
const sectionNames=[
 ["guion","Mi guion","book"],["ensayos","Ensayos","calendar"],
 ["documentacion","Documentación","folder"],["difusion","Difusión","megaphone"],
 ["indicaciones","Indicaciones","notes"],["comunicaciones","Comunicaciones","message"]
];
function escapeHtml(value){return String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));}
async function api(url,options={}){const response=await fetch(url,{credentials:"same-origin",...options});const data=await response.json().catch(()=>({}));if(!response.ok)throw new Error(data.error||"Ocurrió un error.");return data;}
async function loadPortal(){
 const data=await api("/api/me");
 loginView.hidden=true;portalView.hidden=false;
 document.getElementById("production-title").textContent=data.production.title;
 document.getElementById("welcome-text").textContent=data.production.welcome;
 document.getElementById("participant-name").textContent=data.participant.name;
 document.getElementById("participant-role").textContent=data.participant.role;
 const container=document.getElementById("sections");
 container.innerHTML="";
 sectionNames.forEach(([key,title])=>{
   const section=data.production.sections[key]||{};
   const card=document.createElement("article");card.className="section-card";
   card.innerHTML=`<h3>${escapeHtml(title)}</h3><p>${escapeHtml(section.intro||"Material de la producción.")}</p><div class="section-content">${escapeHtml(section.text||"Todavía no hay contenido cargado.")}${key==="guion"&&section.pdf?`\n\n<a href="/api/pdf/${encodeURIComponent(section.pdf)}" target="_blank" rel="noopener">Abrir guion PDF</a>`:""}</div>`;
   container.appendChild(card);
 });
}
form.addEventListener("submit",async event=>{
 event.preventDefault();errorBox.textContent="";
 const button=form.querySelector("button");button.disabled=true;button.textContent="Verificando…";
 try{await api("/api/login",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({code:document.getElementById("code").value})});await loadPortal();}
 catch(error){errorBox.textContent=error.message;}
 finally{button.disabled=false;button.textContent="Ingresar al portal";}
});
document.getElementById("logout").addEventListener("click",async()=>{
 await fetch("/api/logout",{method:"POST",credentials:"same-origin"});location.reload();
});
loadPortal().catch(()=>{});
