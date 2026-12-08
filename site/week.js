(()=>{
/* Treino da semana: lê o documento program/current do banco da página */
if(document.getElementById('semana')?.hidden)return; /* seção em standby */
const g=id=>document.getElementById(id);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const ddmm=s=>s?s.split('-').reverse().slice(0,2).join('/'):'';
const SHORT={Segunda:'Seg','Terça':'Ter',Quarta:'Qua',Quinta:'Qui',Sexta:'Sex','Sábado':'Sáb',Domingo:'Dom'};
let prog=null,sel=null;

function state(which,msg){
  g('wk-loading').hidden=which!=='loading';g('wk-empty').hidden=which!=='empty';g('wk-body').hidden=which!=='body';
  if(msg)g('wk-empty-msg').textContent=msg;
}
function block(label,b,isWod){
  if(!b||(!b.titulo&&!(b.itens||[]).length))return '';
  return `<div class="wk-block${isWod?' wod':''}">
    <p class="wk-label">${label}</p>
    ${b.titulo?`<h3>${esc(b.titulo)}</h3>`:''}
    ${(b.itens||[]).length?`<ul class="wod-mov">${b.itens.map(l=>`<li class="${/:\s*$/.test(l)?'sep':''}">${esc(l)}</li>`).join('')}</ul>`:''}
    ${b.obs?`<p class="hint">${esc(b.obs)}</p>`:''}
    ${b.fonte?`<p class="wk-src">Fonte: ${esc(b.fonte)}</p>`:''}
    ${isWod&&b.timer?`<button class="btn sm" type="button" data-wk-timer>Abrir no timer</button>`:''}
  </div>`;
}
function render(){
  const days=prog&&Array.isArray(prog.dias)?prog.dias:[];
  if(!days.length){state('empty','O treino desta semana ainda não foi publicado. Volte no domingo.');return}
  state('body');
  g('wk-range').textContent=prog.semana?`Semana de ${prog.semana}. Atualizado todo domingo.`:'Atualizado todo domingo.';
  g('wk-cycle').hidden=!prog.ciclo;g('wk-cycle').textContent=prog.ciclo||'';
  g('wk-note').hidden=!prog.aviso;g('wk-note').textContent=prog.aviso||'';
  if(sel==null||sel>=days.length){const i=days.findIndex(d=>d.data===iso(new Date()));sel=i>=0?i:0}
  g('wk-days').innerHTML=days.map((d,i)=>`<button class="wk-tab" role="tab" type="button" data-i="${i}" aria-selected="${i===sel}"><b>${esc(SHORT[d.dia]||d.dia)}</b><span>${ddmm(d.data)}</span></button>`).join('');
  g('wk-days').querySelectorAll('[data-i]').forEach(b=>b.onclick=()=>{sel=+b.dataset.i;render()});
  const d=days[sel];
  const head=`<div class="wk-head"><div><p class="eyebrow">${esc(d.dia)}${d.data?' · '+ddmm(d.data):''}${d.data===iso(new Date())?' · Hoje':''}</p>${d.foco?`<h3 class="wk-focus">${esc(d.foco)}</h3>`:''}</div></div>`;
  g('wk-day').innerHTML=d.descanso
    ?head+`<div class="wk-rest"><b>Descanso</b><p class="muted">${esc(d.obs||'Dia de recuperação. Uma caminhada leve ou mobilidade ajudam.')}</p></div>`
    :head+`<div class="wk-grid">${block('Warm up',d.warmup)}${block('Skill',d.skill)}${block('WOD',d.wod,true)}</div>`;
  if(CONSULTORIA)g('wk-day').insertAdjacentHTML('beforeend','<p class="wk-cta">Treino geral, igual para todos. Quer cargas, volume e acessórios ajustados para você? <a href="#consultoria">Conheça a consultoria</a></p>');
  const t=g('wk-day').querySelector('[data-wk-timer]');
  if(t)t.onclick=()=>{const w=d.wod,tm=w.timer||{};const vals={amrap:{'tm-min':tm.min},fortime:{'tm-cap':tm.min},emom:{'tm-rounds':tm.min,'tm-int':tm.intervalo||60},tabata:{'tm-rounds':tm.rounds||8,'tm-work':tm.trabalho||20,'tm-rest':tm.descanso||10}}[tm.modo]||{};window.DMloadTimer&&window.DMloadTimer(`${d.dia} · ${w.titulo||'WOD'}`,w.itens||[],tm.modo||'fortime',vals,{txt:'← Voltar ao Treino da semana',fn:()=>{const tb=document.querySelector('#app-tabs [data-tab="treino"]');if(document.body.classList.contains('app')&&tb)tb.click();else{window.DMcloseTool&&window.DMcloseTool();document.getElementById('semana').scrollIntoView({behavior:'smooth'})}}})};
}

(async()=>{
  state('loading');
  if(!window.claude?.use){state('empty','O treino da semana aparece aqui quando a página está publicada.');return}
  const db=await claude.use('db');
  if(!db){state('empty','Entre na sua conta para ver o treino da semana.');return}
  const to=setTimeout(()=>state('empty','O treino da semana está demorando para carregar. Atualize a página em instantes.'),10000);
  db.doc('program/current').onSnapshot(s=>{clearTimeout(to);prog=s.exists?s.data():null;render()},()=>{clearTimeout(to);state('empty','Não foi possível carregar o treino da semana agora.')});
})();
})();
