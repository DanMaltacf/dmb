(()=>{
/* ================= utilidades ================= */
const k1=v=>(+v).toLocaleString('pt-BR',{maximumFractionDigits:1});
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const byId=id=>document.getElementById(id);
const val=id=>byId(id).value;
const num=id=>parseFloat(String(val(id)).replace(',','.'))||0;
const lb=kg=>Math.round(kg*2.20462);
const parseT=s=>{s=String(s||'').trim();if(!s)return NaN;const p=s.split(':').map(x=>+x);if(p.some(x=>isNaN(x)))return NaN;return p.reduce((a,x)=>a*60+x,0)};
const hms=s=>{s=Math.round(s);const h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return h?`${h}:${String(m).padStart(2,'0')}:${String(x).padStart(2,'0')}`:`${m}:${String(x).padStart(2,'0')}`};
const today=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const F=(id,l,a='',h='')=>`<div class="field"><label for="${id}">${l}</label><input id="${id}" ${a}>${h?`<span class="hint">${h}</span>`:''}</div>`;
const S=(id,l,opts,sel)=>`<div class="field"><label for="${id}">${l}</label><select id="${id}">${opts.map(o=>{const[v,t]=Array.isArray(o)?o:[o,o];return `<option value="${v}"${String(v)===String(sel)?' selected':''}>${t}</option>`}).join('')}</select></div>`;
const G=(a,b)=>`<div class="panel-grid"><div>${a}</div><div style="min-width:0">${b}</div></div>`;
const on=(el,sel,fn)=>el.querySelectorAll(sel).forEach(x=>x.addEventListener('input',fn));
const big=(v,u,showLb)=>`${v}<small>${u}</small>${showLb!=null?`<small class="lb">${showLb} lb</small>`:''}`;
const SEX=[['m','Masculino'],['f','Feminino']];

/* ================= dados pessoais (conta ou aparelho) ================= */
const Me={d:{},db:null,uid:null,t:null,
  load(){try{this.d=JSON.parse(localStorage.getItem('dm-me')||'{}')||{}}catch(e){this.d={}}},
  get(k,def){return this.d[k]??def},
  set(k,v){this.d[k]=v;try{localStorage.setItem('dm-me',JSON.stringify(this.d))}catch(e){}this.push()},
  push(){if(!this.db||!this.uid)return;clearTimeout(this.t);this.t=setTimeout(()=>{this.db.doc('data/users/'+this.uid+'/me').set(JSON.parse(JSON.stringify(this.d))).catch(()=>{this.db=null})},800)},
  where(){return this.db?'Salvo na sua conta.':'Salvo neste aparelho.'},
  async connect(){
    if(typeof db==='undefined'||!db||!uid)return;
    this.db=db;this.uid=uid;
    try{const s=await db.doc('data/users/'+uid+'/me').get();
      if(s.exists){this.d={...this.d,...JSON.parse(JSON.stringify(s.data()))};try{localStorage.setItem('dm-me',JSON.stringify(this.d))}catch(e){}refresh()}
      else if(Object.keys(this.d).length)this.push();
    }catch(e){this.db=null}
  }};
Me.load();
document.addEventListener('dm-db',()=>Me.connect());

/* ================= catálogo ================= */
const CATS=[['forca','Força'],['tecnica','Técnica'],['crossfit','Crossfit'],['hyrox','Hyrox'],['cond','Condicionamento'],['retorno','Retorno ao treino'],['comunidade','Comunidade']];
const TOOLS=[
 {id:'1rm',c:'forca',n:'1RM e % de carga',d:'Estime o seu máximo e monte a tabela de cargas.',p:'p-rm'},
 {id:'anilhas',c:'forca',n:'Calculadora de anilhas',d:'Quais anilhas colocar de cada lado da barra.'},
 {id:'rpe',c:'forca',n:'RPE / RIR → carga',d:'A carga certa para um "3×5 @ RPE 8".'},
 {id:'aquecimento',c:'forca',n:'Aquecimento',d:'Séries de aproximação até a carga do dia.'},
 {id:'dots',c:'forca',n:'Força relativa (DOTS)',d:'Compare força entre pesos corporais diferentes.'},
 {id:'volume',c:'forca',n:'Volume semanal',d:'Séries por grupo muscular na semana.'},
 {id:'padrao',c:'tecnica',n:'Padrão de movimento',d:'Corpo humano em 3D em 36 movimentos, com todas as variações de hang e os erros mais comuns.'},
 {id:'timer',c:'crossfit',n:'Timer de WOD',d:'EMOM, AMRAP, Tabata e For Time.',p:'p-timer'},
 {id:'wod',c:'crossfit',n:'Girls & Heroes',d:'Benchmarks com timer e ranking.',p:'p-wod'},
 {id:'gerador',c:'crossfit',n:'Gerador de WOD',d:'Mais de 70 movimentos, 10 formatos e WODs reais do Open, em RX, intermediário ou scaled.'},
 {id:'escalar',c:'crossfit',n:'Escalonar WOD',d:'Versões intermediária e iniciante de um WOD.'},
 {id:'ergo',c:'crossfit',n:'Conversor de ergômetros',d:'Remo, ski, bike e corrida na mesma medida.'},
 {id:'hyrox',c:'hyrox',n:'Tempo-alvo Hyrox',d:'Ritmo de cada corrida e estação para a sua meta.',p:'p-hyrox'},
 {id:'analise',c:'hyrox',n:'Analisador de prova',d:'Onde você ganhou e perdeu tempo na prova.'},
 {id:'simulado',c:'hyrox',n:'Gerador de simulado',d:'Prova completa, meia prova ou só estações.'},
 {id:'pace',c:'hyrox',n:'Pace e zonas de corrida',d:'Ritmos de treino a partir do seu 5 km.'},
 {id:'fc',c:'cond',n:'Zonas de frequência cardíaca',d:'Cinco zonas pela idade e FC de repouso.'},
 {id:'vo2',c:'cond',n:'VO2máx estimado',d:'Pelo teste de Cooper ou de 2,4 km.'},
 {id:'gasto',c:'cond',n:'Gasto calórico',d:'Metabolismo basal e gasto diário estimados.'},
 {id:'dobras',c:'cond',n:'Composição corporal',d:'% de gordura por dobras cutâneas e RCQ.'},
 {id:'lsi',c:'retorno',n:'Índice de simetria (LSI)',d:'Compare o lado lesionado com o outro.'},
 {id:'prontidao',c:'retorno',n:'Prontidão para treinar',d:'Como ajustar o treino de hoje.'},
 {id:'carga',c:'retorno',n:'Controle de carga',d:'PSE × tempo e alerta de pico de carga.'},
 {id:'mobilidade',c:'retorno',n:'Mobilidade',d:'Exercícios por articulação.'},
 {id:'desafio',c:'comunidade',n:'Desafio do mês',d:'O WOD do mês, com ranking próprio.',p:'p-wod'},
 {id:'recordes',c:'comunidade',n:'Meus recordes',d:'Seus PRs e benchmarks num só lugar.'}
];
const catName=c=>(CATS.find(x=>x[0]===c)||[])[1]||'';
const T={};
let cur=null,hubCat='all';
try{hubCat=localStorage.getItem('dm-hubcat')||'all'}catch(e){}

function renderHub(){
  byId('hub-cats').innerHTML=[['all','Todas']].concat(CATS).map(([c,n])=>`<button class="chip" data-hc="${c}" aria-pressed="${c===hubCat}">${n}</button>`).join('');
  byId('hub-cats').querySelectorAll('[data-hc]').forEach(b=>b.onclick=()=>{hubCat=b.dataset.hc;try{localStorage.setItem('dm-hubcat',hubCat)}catch(e){}renderHub()});
  const card=t=>`<button class="card" data-tool="${t.id}"><b>${t.n}</b><span>${t.d}</span></button>`;
  const cats=hubCat==='all'?CATS:CATS.filter(c=>c[0]===hubCat);
  byId('hub-list').innerHTML=cats.map(([c,n])=>{const ts=TOOLS.filter(t=>t.c===c);return `<div class="cat-block">${hubCat==='all'?`<h3>${n}<span>${ts.length} ferramenta${ts.length>1?'s':''}</span></h3>`:''}<div class="cards">${ts.map(card).join('')}</div></div>`}).join('');
  byId('hub-list').querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>openTool(b.dataset.tool));
}
function panelId(t){return t.p||'p-'+t.id}
function ensure(t){
  if(t.p||byId(panelId(t)))return;
  const m=T[t.id],el=document.createElement('div');
  el.className='panel';el.id=panelId(t);el.hidden=true;el.innerHTML=m.html;
  byId('tool-panels').appendChild(el);
  m.init&&m.init(el);
}
function openTool(id,setHash=true){
  const t=TOOLS.find(x=>x.id===id);if(!t)return;
  ensure(t);cur=id;
  document.querySelectorAll('#ferramentas .panel').forEach(p=>p.hidden=p.id!==panelId(t));
  byId('hub').hidden=true;byId('tool-bar').hidden=false;
  byId('tool-crumb').textContent=catName(t.c);byId('tool-name').textContent=t.n;
  if(id==='desafio')document.querySelector('[data-wcat="desafio"]')?.click();
  if(id==='wod'&&typeof wcat!=='undefined'&&wcat==='desafio')document.querySelector('[data-wcat="girls"]')?.click();
  T[id]?.refresh&&T[id].refresh();
  if(setHash&&location.hash!=='#f-'+id)location.hash='f-'+id;
  byId('tool-bar').scrollIntoView({block:'start'});
}
function closeTool(setHash=true){
  cur=null;byId('hub').hidden=false;byId('tool-bar').hidden=true;
  document.querySelectorAll('#ferramentas .panel').forEach(p=>p.hidden=true);
  if(setHash)location.hash='ferramentas';
  byId('ferramentas').scrollIntoView({block:'start'});
}
function fromHash(){const h=location.hash.slice(1);if(h.startsWith('f-')){if(h.slice(2)!==cur)openTool(h.slice(2),false)}else if(cur)closeTool(false)}
function refresh(){if(cur&&T[cur]?.refresh)T[cur].refresh()}
window.DMopenTool=openTool;

/* ================= compartilhar resultado ================= */
function fitText(x,txt,px,y,maxW,size,weight){let s=size;do{x.font=`${weight} ${s}px Saira, "Arial Narrow", sans-serif`;s-=4}while(x.measureText(txt).width>maxW&&s>30);x.fillText(txt,px,y)}
async function shareCard({kicker,title,result,sub}){
  const W=1080,H=1350,c=document.createElement('canvas');c.width=W;c.height=H;const x=c.getContext('2d');
  try{await Promise.all([document.fonts.load('italic 900 120px Saira'),document.fonts.load('700 40px Saira'),document.fonts.load('600 40px Barlow')])}catch(e){}
  x.fillStyle='#08080A';x.fillRect(0,0,W,H);
  x.globalAlpha=.09;x.fillStyle='#F2B323';x.beginPath();x.moveTo(W-200,0);x.lineTo(W-60,0);x.lineTo(W-420,H);x.lineTo(W-560,H);x.closePath();x.fill();x.globalAlpha=1;
  const logo=document.querySelector('.hero .logo');
  if(logo&&logo.complete&&logo.naturalWidth){x.globalCompositeOperation='lighten';x.drawImage(logo,70,70,360,231);x.globalCompositeOperation='source-over'}
  x.fillStyle='#F2B323';x.font='700 42px Saira, sans-serif';x.fillText(kicker.toUpperCase(),80,560);
  x.fillStyle='#F4F3EE';fitText(x,title.toUpperCase(),80,700,W-160,130,'italic 900');
  x.fillStyle='#F2B323';fitText(x,result,80,930,W-160,210,'italic 900');
  x.fillStyle='#A09F97';x.font='600 46px Barlow, sans-serif';x.fillText(sub,80,1030);
  x.fillStyle='#2A2A31';x.fillRect(80,1170,W-160,3);
  x.fillStyle='#F4F3EE';x.font='italic 800 40px Saira, sans-serif';x.fillText('DAN MALTA',80,1250);
  x.fillStyle='#A09F97';x.font='600 34px Barlow, sans-serif';x.textAlign='right';x.fillText('Treino e performance',W-80,1250);x.textAlign='left';
  c.toBlob(b=>showShare(b,title),'image/png');
}
let shareUrl=null;
async function showShare(blob,title){
  let m=byId('sh-modal');
  if(!m){m=document.createElement('div');m.className='modal';m.id='sh-modal';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-label','Compartilhar resultado');
    m.innerHTML=`<div class="modal-box"><img id="sh-img" alt="Imagem do resultado para compartilhar"><button class="btn" id="sh-save" type="button">Salvar imagem</button><button class="btn ghost" id="sh-close" type="button">Fechar</button><p class="hint" id="sh-msg"></p></div>`;
    document.body.appendChild(m);
    byId('sh-close').onclick=()=>{m.hidden=true};m.addEventListener('click',e=>{if(e.target===m)m.hidden=true});
  }
  if(shareUrl)URL.revokeObjectURL(shareUrl);shareUrl=URL.createObjectURL(blob);
  byId('sh-img').src=shareUrl;m.hidden=false;
  byId('sh-msg').textContent='No celular, você também pode pressionar e segurar a imagem para salvar e postar no Instagram.';
  let dl=null;try{dl=window.claude?.use?await claude.use('downloads'):null}catch(e){}
  byId('sh-save').hidden=!dl;
  byId('sh-save').onclick=async()=>{try{const r=await dl.save({filename:'dan-malta-'+title.toLowerCase().replace(/[^a-z0-9]+/g,'-')+'.png',data:blob});if(r?.status==='saved')byId('sh-msg').textContent='Imagem salva. Agora é só postar.'}catch(e){if(e?.code==='unavailable')byId('sh-save').hidden=true}};
}
window.DMshare=shareCard;
window.DMloadTimer=(...a)=>loadTimer(...a);

/* ================= carregar treino no timer ================= */
function loadTimer(title,lines,modeName,values){
  openTool('timer');
  document.querySelector(`[data-mode="${modeName}"]`)?.click();
  Object.entries(values||{}).forEach(([id,v])=>{const i=byId(id);if(i)i.value=v});
  document.dispatchEvent(new Event('input'));
  if(typeof reset==='function')reset();
  const box=byId('tm-wod');
  box.innerHTML=`<div class="loaded-h"><b>${esc(title)}</b><button class="x" type="button" aria-label="Remover treino carregado" id="tm-wod-x">×</button></div><ul>${lines.map(l=>`<li>${esc(l)}</li>`).join('')}</ul>`;
  box.hidden=false;byId('tm-wod-x').onclick=()=>{box.hidden=true};
}

/* ================= FORÇA ================= */
T.anilhas={html:G(
  F('an-t','Carga total','type="number" min="0" step="0.5" value="100"')+
  S('an-u','Unidade',[['kg','Quilos (kg)'],['lb','Libras (lb)']],'kg')+
  S('an-b','Barra',[[20,'20 kg']],20)+
  `<div class="field"><label>Anilhas disponíveis</label><div class="chips" id="an-p"></div><span class="hint">Toque para tirar uma anilha que o seu box não tem.</span></div>`,
  `<p class="eyebrow">Monte cada lado assim</p><div class="barbell" id="an-viz" aria-hidden="true"></div><p class="big" id="an-side" style="font-size:2.2rem"></p><ul class="list" id="an-list" style="margin-top:.8rem"></ul><p class="note" id="an-msg"></p>`),
 init(el){
  const PL={kg:[25,20,15,10,5,2.5,1.25,0.5],lb:[45,35,25,15,10,5,2.5]};
  const BAR={kg:[[20,'20 kg (masculina)'],[15,'15 kg (feminina)'],[10,'10 kg (técnica)']],lb:[[45,'45 lb'],[35,'35 lb'],[15,'15 lb']]};
  const COL={kg:{25:'#D63B3B',20:'#2F6FD6',15:'#F2B323',10:'#3DA35D',5:'#E9E9E4',2.5:'#D63B3B',1.25:'#B9B9B9',0.5:'#B9B9B9'},lb:{45:'#2F6FD6',35:'#F2B323',25:'#3DA35D',15:'#E9E9E4',10:'#E9E9E4',5:'#B9B9B9',2.5:'#B9B9B9'}};
  let off=new Set();
  const setup=()=>{const u=val('an-u');byId('an-b').innerHTML=BAR[u].map(([v,t])=>`<option value="${v}">${t}</option>`).join('');byId('an-t').value=u==='kg'?100:225;off=new Set();chips();calc()};
  const chips=()=>{const u=val('an-u');byId('an-p').innerHTML=PL[u].map(p=>`<button type="button" class="chip" data-p="${p}" aria-pressed="${!off.has(p)}">${k1(p)}</button>`).join('');byId('an-p').querySelectorAll('.chip').forEach(b=>b.onclick=()=>{const p=+b.dataset.p;off.has(p)?off.delete(p):off.add(p);chips();calc()})};
  const calc=()=>{
    const u=val('an-u'),t=num('an-t'),bar=+val('an-b');
    if(t<bar){byId('an-viz').innerHTML='';byId('an-side').textContent='';byId('an-list').innerHTML='';byId('an-msg').textContent=`A carga é menor que a barra (${bar} ${u}).`;return}
    const side=(t-bar)/2;let left=side;const used=[];
    PL[u].filter(p=>!off.has(p)).forEach(p=>{while(left>=p-1e-9){used.push(p);left=+(left-p).toFixed(3)}});
    const h=p=>u==='kg'?(p>=10?100:p>=5?66:p>=2.5?52:40):(p>=25?100:p>=10?66:p>=5?52:40);
    const w=p=>Math.max(6,Math.round((u==='kg'?p:p/2.2)*.95));
    byId('an-viz').innerHTML='<i class="shaft"></i><i class="stop"></i>'+used.map(p=>`<i class="plate" style="background:${COL[u][p]};height:${h(p)}%;width:${w(p)}px"></i>`).join('')+'<i class="sleeve"></i>';
    byId('an-side').innerHTML=big(k1(side-left),u+' por lado');
    const cnt={};used.forEach(p=>cnt[p]=(cnt[p]||0)+1);
    byId('an-list').innerHTML=Object.keys(cnt).sort((a,b)=>b-a).map(p=>`<li><span>${cnt[p]} × anilha de ${k1(p)} ${u}</span><b class="num">${k1(cnt[p]*p)} ${u}</b></li>`).join('')||'<li><span>Só a barra</span></li>';
    byId('an-msg').textContent=left>0.001?`Não fecha exato com essas anilhas: faltam ${k1(left)} ${u} por lado. Carga montada: ${k1(t-2*left)} ${u}.`:`Barra de ${bar} ${u} + ${k1(side)} ${u} de cada lado = ${k1(t)} ${u}.`;
  };
  byId('an-u').onchange=setup;on(el,'#an-t,#an-b',calc);setup();
 }};

const RTS=[100,97.8,95.5,93.9,92.2,90.7,89.2,87.8,86.3,85,83.7,82.4,81.1,79.9,78.6,77.4,76.2,75.1,73.9,72.3,70.7,69.4,68,66.7,65.3,64,62.6];
const rtsPct=(r,e)=>RTS[Math.round((r-1)*2+(10-e)*2)];
T.rpe={html:G(
  F('rp-1','Seu 1RM (kg)','type="number" min="1" step="0.5" value="120"')+
  `<div class="field" id="rp-prw" hidden><label for="rp-pr">Ou use um recorde salvo</label><select id="rp-pr"></select></div>`+
  `<div class="row2">${S('rp-r','Repetições',[1,2,3,4,5,6,7,8,9,10],5)}${S('rp-e','RPE',[10,9.5,9,8.5,8,7.5,7,6.5,6].map(x=>[x,k1(x)]),8)}</div>`+
  `<p class="hint">RPE 10: nenhuma repetição sobrando. RPE 8: sobram 2 (RIR 2). Percentuais da tabela de Tuchscherer.</p>`,
  `<p class="eyebrow">Carga para a série</p><p class="big" id="rp-out"></p><p class="muted" id="rp-sub" style="margin-top:.5rem"></p>
   <div class="table-wrap" style="margin-top:1.2rem"><table class="pct"><thead><tr><th>Reps</th><th>% 1RM</th><th>Kg</th><th>Lb</th></tr></thead><tbody id="rp-tb"></tbody></table></div>`),
 init(el){
  const c=()=>{const m=num('rp-1'),r=+val('rp-r'),e=+val('rp-e'),p=rtsPct(r,e),kg=Math.round(m*p/100*2)/2;
    byId('rp-out').innerHTML=big(k1(kg),'kg',lb(kg));
    byId('rp-sub').textContent=`${r} rep${r>1?'s':''} @ RPE ${k1(e)} = ${k1(p)}% do 1RM · RIR ${k1(10-e)}`;
    byId('rp-tb').innerHTML=[1,2,3,4,5,6,7,8,9,10].map(n=>{const pp=rtsPct(n,e),w=Math.round(m*pp/100*2)/2;return `<tr class="${n===r?'zone-forca':''}"><td>${n}</td><td>${k1(pp)}%</td><td>${k1(w)}</td><td>${lb(w)}</td></tr>`}).join('')};
  this.refresh=()=>{const prs=Me.get('prs',{}),ks=Object.keys(prs);byId('rp-prw').hidden=!ks.length;byId('rp-pr').innerHTML='<option value="">Escolha</option>'+ks.map(x=>`<option value="${esc(x)}">${esc(x)}: ${k1(prs[x].kg)} kg</option>`).join('')};
  byId('rp-pr').onchange=()=>{const p=Me.get('prs',{})[val('rp-pr')];if(p){byId('rp-1').value=p.kg;c()}};
  on(el,'input,select',c);this.refresh();c();
 }};

T.aquecimento={html:G(
  F('aq-c','Carga de trabalho do dia (kg)','type="number" min="0" step="0.5" value="100"')+
  S('aq-b','Barra',[[20,'20 kg'],[15,'15 kg'],[10,'10 kg']],20)+
  S('aq-t','Tipo de treino',[['forca','Força (até 5 reps pesadas)'],['volume','Volume (6 reps ou mais)']],'forca'),
  `<p class="eyebrow">Séries de aproximação</p><div class="table-wrap"><table class="pct"><thead><tr><th>Série</th><th>Carga</th><th>Reps</th></tr></thead><tbody id="aq-tb"></tbody></table></div>
   <p class="note">Descanse de 1 a 2 minutos nas aproximações mais pesadas. Elas preparam o movimento e não devem cansar.</p>`),
 init(el){
  const c=()=>{const w=num('aq-c'),b=+val('aq-b'),f=val('aq-t')==='forca';
    const steps=f?[[0,10],[.4,5],[.6,3],[.75,2],[.85,1]]:[[0,10],[.5,6],[.7,3]];
    const rows=[];let last=0;
    steps.forEach(([p,r])=>{const l=Math.max(b,p?Math.round(w*p/2.5)*2.5:b);if(l>last&&l<w){rows.push([l,r]);last=l}});
    byId('aq-tb').innerHTML=rows.map(([l,r],i)=>`<tr><td>${i+1}</td><td>${l===b?'Só a barra':k1(l)+' kg'}</td><td>${r}</td></tr>`).join('')+`<tr class="zone-forca"><td>Trabalho</td><td>${k1(w)} kg</td><td>Do treino</td></tr>`};
  on(el,'input,select',c);c();
 }};

const DOTSC={m:[-307.75076,24.0900756,-0.1918759221,0.0007391293,-0.000001093],f:[-57.96288,13.6175032,-0.1126655495,0.0005158568,-0.0000010706]};
const dotsOf=(t,bw,s)=>{const c=DOTSC[s],x=Math.min(s==='m'?210:150,Math.max(40,bw));return t*500/(c[0]+c[1]*x+c[2]*x**2+c[3]*x**3+c[4]*x**4)};
T.dots={html:G(
  `<div class="row2">${S('dt-s','Sexo',SEX,'m')}${F('dt-bw','Peso corporal (kg)','type="number" min="35" step="0.1" value="80"')}</div>`+
  F('dt-sq','Agachamento (kg)','type="number" min="0" step="0.5" value="160"')+
  F('dt-bp','Supino (kg)','type="number" min="0" step="0.5" value="110"')+
  F('dt-dl','Levantamento terra (kg)','type="number" min="0" step="0.5" value="190"'),
  `<p class="eyebrow">Pontuação DOTS</p><p class="big" id="dt-out"></p><p class="muted" id="dt-sub" style="margin-top:.4rem"></p>
   <div class="gauge"><i id="dt-g"></i></div><div class="gauge-l"><span>0</span><span>200</span><span>300</span><span>400</span><span>500+</span></div>
   <p class="note">DOTS é a fórmula usada hoje em competições de powerlifting para comparar atletas de pesos diferentes. Níveis aproximados: até 200 iniciante, 200–300 intermediário, 300–400 avançado, 400–500 elite, acima de 500 nível mundial.</p>`),
 init(el){
  const c=()=>{const t=num('dt-sq')+num('dt-bp')+num('dt-dl'),d=dotsOf(t,num('dt-bw'),val('dt-s'));
    const lv=d<200?'Iniciante':d<300?'Intermediário':d<400?'Avançado':d<500?'Elite':'Nível mundial';
    byId('dt-out').innerHTML=big(k1(d),'pontos');byId('dt-sub').textContent=`Total ${k1(t)} kg (${lb(t)} lb) · ${lv}`;
    byId('dt-g').style.left=Math.min(100,d/600*100)+'%'};
  on(el,'input,select',c);c();
 }};

const GR=['Peito','Costas','Ombros','Bíceps','Tríceps','Quadríceps','Posteriores de coxa','Glúteos','Panturrilhas','Abdômen'];
const GREX=[12,14,10,8,8,12,8,8,6,6];
T.volume={html:G(
  `<p class="ex-tag" id="vo-ex">Exemplo: troque pelos seus números</p><div class="grid2">${GR.map((g,i)=>F('vo-'+i,g,'type="number" min="0" max="40"')).join('')}</div>
   <p class="hint">Conte só as séries difíceis, perto da falha. Exercícios compostos contam para os músculos principais (ex.: supino conta para peito).</p>`,
  `<p class="eyebrow">Séries por semana</p><div class="bars" id="vo-bars"></div>
   <div class="legend" style="margin-top:1rem"><span><i style="background:var(--muted)"></i>Manutenção (até 5)</span><span><i style="background:var(--rest)"></i>Mínimo (6–9)</span><span><i style="background:var(--ok)"></i>Produtivo (10–20)</span><span><i style="background:var(--accent)"></i>Alto (20+)</span></div>
   <p class="note">Para hipertrofia, a maior parte dos estudos aponta 10 a 20 séries semanais por músculo como faixa produtiva. Acima disso, observe a recuperação.</p>`),
 init(el){
  const saved=Me.get('vol',null);
  GR.forEach((g,i)=>byId('vo-'+i).value=saved?saved[i]:GREX[i]);byId('vo-ex').hidden=!!saved;
  const c=(save)=>{const a=GR.map((g,i)=>Math.max(0,Math.round(num('vo-'+i))));
    if(save===true){Me.set('vol',a);byId('vo-ex').hidden=true}
    byId('vo-bars').innerHTML=a.map((n,i)=>{const col=n<6?'var(--muted)':n<10?'var(--rest)':n<=20?'var(--ok)':'var(--accent)';return `<div class="b-row"><span>${GR[i]}</span><div class="track"><i style="width:${Math.min(100,n/30*100)}%;background:${col}"></i></div><b>${n}</b></div>`}).join('')};
  on(el,'input',()=>c(true));c();
  this.refresh=()=>{const s=Me.get('vol',null);if(s){GR.forEach((g,i)=>byId('vo-'+i).value=s[i]);byId('vo-ex').hidden=true;c()}};
 }};

/* ================= CROSSFIT ================= */
/* ===== Gerador de WOD com critérios de programação =====
   Base: guia de nível 1 da CrossFit (domínios de tempo, modalidades G/W/M, duplas e trios, escala),
   definição de HIFT (Feito et al., 2018) e princípios de volume e densidade da NSCA.
   1. Estímulo pela duração: curto (até 10 min, sprint), médio (11–20 min, ritmo forte) ou longo (resistência).
   2. Formato define a estrutura: rounds, chipper, escada, EMOM/E2MOM, intervalos, Tabata, Death by e em dupla.
   3. Padrões que não se repetem: dois movimentos nunca usam o mesmo padrão (ex.: thruster + wall ball).
   4. Equilíbrio: depois de empurrar, prioriza puxar; depois de membro superior, prioriza inferior.
   5. Reps calculadas pelo tempo: cada movimento tem um tempo médio por repetição em cada nível.
   6. Carga pelo estímulo: mais pesada no curto, mais leve no longo; cargas e movimentos próprios para
      RX, intermediário e scaled.
   7. Segurança: no máximo um movimento técnico (olímpico ou ginástica avançada) por treino, nenhum no
      scaled de longa duração, e no máximo um movimento de impacto (corrida, saltos, corda).
   8. Variedade: o gerador lembra os últimos treinos neste aparelho e evita repetir os mesmos movimentos. */
const PAT={squat:'agachar',hinge:'quadril',pushV:'empurrar acima da cabeça',pushH:'empurrar à frente',pull:'puxar',core:'core',lunge:'avanço',jump:'salto',olimp:'olímpico',total:'corpo inteiro',cardio:'cardio',carry:'carregar'};
const UPPER=['pushV','pushH','pull'],LOWER=['squat','hinge','lunge','jump'];
/* n: nome (ou {rx,int,ini}); k: peso | gym | mono; t: padrões; s: segundos por rep (RX); mx: reps máx. por série (RX)
   L: cargas RX [pesada, leve] em kg (masc/fem); cx: 1 técnico, 2 ginástica/olímpico avançado; imp: impacto
   u/per: unidade (m ou cal) e segundos por unidade; dl: distâncias possíveis */
const HB2='22,5/15';
const MV=[
 // barra olímpica
 {n:'Thruster',k:'peso',t:['squat','pushV'],s:2.6,mx:15,eq:'barra',L:['43/29','34/24']},
 {n:'Power clean',k:'peso',t:['hinge','olimp'],s:3,mx:10,eq:'barra',L:['61/43','43/29'],cx:1},
 {n:'Hang power clean',k:'peso',t:['hinge','olimp'],s:2.6,mx:12,eq:'barra',L:['61/43','43/29'],cx:1},
 {n:{rx:'Squat clean',int:'Squat clean',ini:'Power clean'},k:'peso',t:['squat','hinge','olimp'],s:3.4,mx:10,eq:'barra',L:['61/43','43/29'],cx:1},
 {n:'Clean & jerk',k:'peso',t:['hinge','olimp','pushV'],s:4.5,mx:8,eq:'barra',L:['61/43','52/34'],cx:1},
 {n:'Power snatch',k:'peso',t:['hinge','olimp','pushV'],s:3,mx:10,eq:'barra',L:['43/29','34/24'],cx:1},
 {n:'Hang power snatch',k:'peso',t:['hinge','olimp','pushV'],s:2.8,mx:10,eq:'barra',L:['43/29','34/24'],cx:1},
 {n:{rx:'Squat snatch',int:'Power snatch',ini:'Hang power snatch'},k:'peso',t:['squat','hinge','olimp','pushV'],s:3.5,mx:8,eq:'barra',L:['43/29','34/24'],cx:2},
 {n:'Levantamento terra',k:'peso',t:['hinge'],s:2.5,mx:15,eq:'barra',L:['102/70','84/57']},
 {n:'Front squat',k:'peso',t:['squat'],s:2.7,mx:12,eq:'barra',L:['61/43','43/29']},
 {n:'Back squat',k:'peso',t:['squat'],s:2.6,mx:15,eq:'barra',L:['61/43','52/34']},
 {n:'Overhead squat',k:'peso',t:['squat','pushV'],s:3,mx:12,eq:'barra',L:['43/29','34/24'],cx:1},
 {n:'Push press',k:'peso',t:['pushV'],s:2.2,mx:15,eq:'barra',L:['52/34','43/29']},
 {n:'Push jerk',k:'peso',t:['pushV'],s:2.4,mx:12,eq:'barra',L:['61/43','52/34'],cx:1},
 {n:'Shoulder-to-overhead',k:'peso',t:['pushV'],s:2.3,mx:15,eq:'barra',L:['52/34','43/29']},
 {n:'Sumo deadlift high pull',k:'peso',t:['hinge','pull'],s:2.3,mx:15,eq:'barra',L:['43/29','34/24']},
 {n:'Ground-to-overhead',k:'peso',t:['hinge','olimp','pushV'],s:3.2,mx:12,eq:'barra',L:['43/29','34/24'],cx:1},
 {n:'Front rack lunge (alternado)',k:'peso',t:['lunge'],s:2.6,mx:20,eq:'barra',L:['43/29','34/24']},
 {n:'Remada curvada',k:'peso',t:['pull'],s:2,mx:15,eq:'barra',L:['61/43','52/34']},
 {n:{rx:'Burpee over the bar',int:'Burpee over the bar',ini:'Burpee sem salto + step-over na barra'},k:'gym',t:['total','pushH'],s:4,mx:15,eq:'barra'},
 // kettlebell
 {n:{rx:'Kettlebell swing americano',int:'Kettlebell swing americano',ini:'Kettlebell swing russo'},k:'peso',t:['hinge'],s:1.6,mx:25,eq:'kb',L:['32/24','24/16']},
 {n:'Goblet squat',k:'peso',t:['squat'],s:2.2,mx:20,eq:'kb',L:['32/24','24/16']},
 {n:'Snatch com kettlebell (alternado)',k:'peso',t:['hinge','olimp','pushV'],s:2.3,mx:20,eq:'kb',L:['24/16','16/12']},
 {n:'Clean & jerk com kettlebell (alternado)',k:'peso',t:['hinge','pushV'],s:3,mx:16,eq:'kb',L:['24/16','16/12']},
 {n:'Lunge com kettlebell (front rack, alternado)',k:'peso',t:['lunge'],s:2.5,mx:20,eq:'kb',L:['24/16','16/12']},
 {n:'Farmer carry com kettlebells',k:'mono',t:['carry'],u:'m',per:.9,dl:[20,30,40,50,60,80,100],eq:'kb',L:['32/24','24/16'],pair:1},
 // halteres
 {n:'Snatch com halter (alternado)',k:'peso',t:['hinge','olimp','pushV'],s:2.2,mx:20,eq:'halter',L:[HB2,'15/10']},
 {n:'Thruster com halteres',k:'peso',t:['squat','pushV'],s:2.6,mx:15,eq:'halter',L:[HB2,'15/10'],pair:1},
 {n:'Hang clean & jerk com halter (alternado)',k:'peso',t:['hinge','pushV'],s:3,mx:16,eq:'halter',L:[HB2,'15/10']},
 {n:'Devil press',k:'peso',t:['total','hinge','pushV','pushH'],s:5.5,mx:10,eq:'halter',L:[HB2,'15/10'],pair:1},
 {n:'Box step-over com halter',k:'peso',t:['lunge'],s:3,mx:20,eq:['halter','caixa'],L:[HB2,'15/10']},
 {n:'Walking lunge com halteres',k:'peso',t:['lunge'],s:2.4,mx:20,eq:'halter',L:[HB2,'15/10'],pair:1},
 {n:'Push press com halteres',k:'peso',t:['pushV'],s:2,mx:15,eq:'halter',L:[HB2,'15/10'],pair:1},
 {n:'Front squat com halteres',k:'peso',t:['squat'],s:2.4,mx:15,eq:'halter',L:[HB2,'15/10'],pair:1},
 {n:'Remada com halter (alternada)',k:'peso',t:['pull'],s:1.8,mx:20,eq:'halter',L:[HB2,'15/10']},
 {n:'Farmer carry com halteres',k:'mono',t:['carry'],u:'m',per:.9,dl:[20,30,40,50,60,80,100],eq:'halter',L:[HB2,'15/10'],pair:1},
 // wall ball / medicine ball
 {n:'Wall ball',k:'peso',t:['squat','pushV'],s:2.3,mx:25,eq:'wallball'},
 {n:'Med ball clean',k:'peso',t:['squat','hinge'],s:2.2,mx:20,eq:'wallball'},
 // ginástica
 {n:{rx:'Pull-up',int:'Pull-up com elástico',ini:'Ring row'},k:'gym',t:['pull'],s:1.6,mx:15,eq:'barrafixa'},
 {n:{rx:'Chest-to-bar',int:'Pull-up',ini:'Ring row'},k:'gym',t:['pull'],s:2,mx:12,eq:'barrafixa'},
 {n:{rx:'Bar muscle-up',int:'Chest-to-bar',ini:'Jumping pull-up'},k:'gym',t:['pull','pushH'],s:4,mx:8,eq:'barrafixa',cx:2},
 {n:{rx:'Ring muscle-up',int:'Chest-to-bar + ring dip',ini:'Ring row + push-up'},k:'gym',t:['pull','pushH'],s:5,mx:6,eq:'argolas',cx:2},
 {n:{rx:'Toes-to-bar',int:'Knee raise na barra',ini:'Abdominal (sit-up)'},k:'gym',t:['core','pull'],s:2,mx:15,eq:'barrafixa'},
 {n:{rx:'Handstand push-up',int:'HSPU com abmat',ini:'Pike push-up'},k:'gym',t:['pushV'],s:3,mx:10,cx:2},
 {n:{rx:'Wall walk',int:'Wall walk (até a metade)',ini:'Inchworm com push-up'},k:'gym',t:['pushV','core'],s:9,mx:6,cx:1},
 {n:{rx:'Push-up',int:'Push-up',ini:'Push-up com joelhos'},k:'gym',t:['pushH'],s:1.6,mx:20},
 {n:{rx:'Hand-release push-up',int:'Push-up',ini:'Push-up com joelhos'},k:'gym',t:['pushH'],s:2.2,mx:20},
 {n:{rx:'Ring dip',int:'Dip com elástico',ini:'Dip no banco'},k:'gym',t:['pushH'],s:2.4,mx:15,eq:'argolas'},
 {n:{rx:'Rope climb (4,5 m)',int:'Rope climb até a metade',ini:'Remada deitado na corda (3 por subida)'},k:'gym',t:['pull'],s:18,mx:4,eq:'escalar',cx:1},
 {n:{rx:'Pistol (alternado)',int:'Pistol até o caixote',ini:'Agachamento livre'},k:'gym',t:['squat'],s:2.6,mx:20,cx:1},
 {n:'Agachamento livre',k:'gym',t:['squat'],s:1.3,mx:30},
 {n:{rx:'Burpee',int:'Burpee',ini:'Burpee sem salto'},k:'gym',t:['total','pushH'],s:3.5,mx:15},
 {n:{rx:'Burpee box jump-over (60/50 cm)',int:'Burpee box jump-over (50/40 cm)',ini:'Burpee + step-over no caixote'},k:'gym',t:['total','jump'],s:5.5,mx:12,eq:'caixa',imp:1},
 {n:{rx:'Box jump (60/50 cm)',int:'Box jump (50/40 cm)',ini:'Step-up no caixote'},k:'gym',t:['jump'],s:2.5,mx:15,eq:'caixa',imp:1},
 {n:{rx:'Box jump-over (60/50 cm)',int:'Box jump-over (50/40 cm)',ini:'Step-over no caixote'},k:'gym',t:['jump'],s:3,mx:15,eq:'caixa',imp:1},
 {n:'Abdominal (sit-up)',k:'gym',t:['core'],s:1.6,mx:25},
 {n:{rx:'V-up',int:'V-up',ini:'Tuck-up'},k:'gym',t:['core'],s:1.8,mx:20},
 {n:'Hollow rock',k:'gym',t:['core'],s:.8,mx:30},
 {n:'Lunge alternado',k:'gym',t:['lunge'],s:1.9,mx:24},
 {n:{rx:'Jumping lunge (alternado)',int:'Jumping lunge (alternado)',ini:'Lunge alternado'},k:'gym',t:['lunge','jump'],s:1.5,mx:24,imp:1},
 {n:{rx:'Broad jump',int:'Broad jump',ini:'Agachamento com salto'},k:'gym',t:['jump'],s:3,mx:10,imp:1},
 {n:{rx:'Tuck jump',int:'Tuck jump',ini:'Polichinelo'},k:'gym',t:['jump'],s:1.5,mx:20,imp:1},
 {n:'Mountain climber (cada perna)',k:'gym',t:['core'],s:.5,mx:40},
 // monoestruturais
 {n:'Corrida',k:'mono',t:['cardio'],u:'m',per:.28,imp:1},
 {n:'Shuttle run',k:'mono',t:['cardio'],u:'m',per:.34,imp:1},
 {n:'Remo',k:'mono',t:['cardio'],u:'m',per:.22,eq:'remo'},
 {n:'Remo',k:'mono',t:['cardio'],u:'cal',per:3.2,eq:'remo'},
 {n:'Bike',k:'mono',t:['cardio'],u:'cal',per:3,eq:'bike'},
 {n:'SkiErg',k:'mono',t:['cardio'],u:'m',per:.24,eq:'ski'},
 {n:'SkiErg',k:'mono',t:['cardio'],u:'cal',per:3.4,eq:'ski'},
 {n:{rx:'Double-under',int:'Double-under',ini:'Single-under'},k:'mono',t:['jump','cardio'],s:.6,mx:60,eq:'corda',x2:true,imp:1}
];
const EQ=[['barra','Barra olímpica'],['kb','Kettlebell'],['halter','Halteres'],['wallball','Wall ball'],['barrafixa','Barra fixa'],['argolas','Argolas'],['caixa','Caixote'],['corda','Corda de pular'],['escalar','Corda de escalar'],['remo','Remo'],['bike','Bike'],['ski','SkiErg']];
const LVR={rx:1,int:.8,ini:.65},LVSLOW={rx:1,int:1.15,ini:1.3},LVLOAD={rx:1,int:.75,ini:.5};
const LVNAME={rx:'RX',int:'intermediário',ini:'scaled'};
const REPS=[1,2,3,4,5,6,7,8,9,10,12,14,15,16,18,20,21,24,25,30,35,40,45,50,60,70,75,80,90,100];
const DIST=[100,150,200,250,300,400,500,600,800,1000,1200,1500,2000];
const near=(x,a)=>a.reduce((b,v)=>Math.abs(v-x)<Math.abs(b-x)?v:b);
const nm=(m,l)=>typeof m.n==='string'?m.n:m.n[l];
const eqOk=(m,eq)=>!m.eq||[].concat(m.eq).every(e=>eq.has(e));
const clash=(a,b)=>a.t.some(t=>t!=='cardio'&&b.t.includes(t))||nm(a,'rx')===nm(b,'rx');
// histórico: movimentos dos últimos treinos gerados (evita repetir)
const GW_HIST='dm-gw-hist';
const histGet=()=>{try{return JSON.parse(localStorage.getItem(GW_HIST)||'[]')}catch(e){return []}};
const histAdd=names=>{try{const h=histGet();h.unshift(names);localStorage.setItem(GW_HIST,JSON.stringify(h.slice(0,4)))}catch(e){}};
function pickW(cands,chosen,recent){
  const has=t=>chosen.some(c=>c.t.some(x=>t.includes(x)));
  const pushed=has(['pushV','pushH']),pulled=has(['pull']),up=has(UPPER),low=has(LOWER);
  const w=cands.map(m=>(1+(pushed&&!pulled&&m.t.includes('pull')?3:0)+(up&&!low&&m.t.some(t=>LOWER.includes(t))?2:0)+(low&&!up&&m.t.some(t=>UPPER.includes(t))?2:0))*(recent.has(nm(m,'rx'))?.2:1));
  let r=Math.random()*w.reduce((a,b)=>a+b,0);for(let i=0;i<cands.length;i++){r-=w[i];if(r<=0)return cands[i]}return cands[0];
}
// contexto de escolha: equipamento, nível, domínio e regras de segurança
function chooser(eq,lvl,dom){
  const recent=new Set(histGet().flat()),ch=[];
  const ok=m=>{
    if(!eqOk(m,eq))return false;
    if(m.cx&&ch.some(c=>c.cx))return false;                       // no máximo um técnico
    if(m.cx&&lvl==='ini'&&dom==='longo')return false;              // scaled longo: nada técnico
    if(m.cx===2&&dom==='longo'&&lvl!=='rx')return false;
    if(m.imp&&ch.some(c=>c.imp))return false;                      // no máximo um de impacto
    return !ch.some(x=>clash(x,m));
  };
  const pick=(kind,extra)=>{const c=MV.filter(m=>(!kind||[].concat(kind).includes(m.k))&&ok(m)&&(!extra||extra(m)));if(!c.length)return null;const m=pickW(c,ch,recent);ch.push(m);return m};
  return {ch,pick};
}
// uma linha do treino; reps em quantidade de repetições (ou metros/calorias)
function line(m,lvl,reps,heavy){
  const name=nm(m,lvl);
  const ld=()=>{if(!m.L)return '';const s=`(${m.pair?'2× ':''}${m.L[heavy?0:1]} kg)`;return lvl==='rx'?' '+s:' '+scaleLoad(s.replace('2× ',''),LVLOAD[lvl],m.eq==='kb').replace('(',m.pair?'(2× ':'(')};
  if(m.u){
    const v=m.dl?near(reps*(lvl==='ini'?.7:1),m.dl):m.u==='m'?near(reps*(lvl==='ini'?.75:1),DIST):Math.max(5,Math.round(reps*LVR[lvl]));
    return `${name} ${v.toLocaleString('pt-BR')} ${m.u}${ld()}`}
  let r=reps;if(m.x2&&lvl==='ini')r*=2;
  if(m.eq==='wallball')return `${r} ${name} (${({rx:'9/6',int:'6/4',ini:'4/3'})[lvl]} kg)`;
  return `${r} ${name}${ld()}`;
}
// reps (ou metros/cal) para ocupar 'sec' segundos
function amount(m,sec,cap=1){
  if(m.u)return m.dl?near(sec/m.per,m.dl):m.u==='m'?near(sec/m.per,DIST):Math.max(5,Math.round(sec/m.per));
  return Math.max(1,Math.min(near(sec/(m.s||1),REPS),near((m.mx||60)*cap,REPS)))}
const secOf=(m,a)=>m.u?a*m.per:a*(m.s||1);
const lvReps=(m,a,lvl)=>m.u?a:Math.max(m.cx===2||m.s>=8?1:3,near(a*LVR[lvl],REPS));
const mmss=s=>{s=Math.round(s);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const rndOf=a=>a[Math.floor(Math.random()*a.length)];
const FMTS=[['any','Surpresa'],['amrap','AMRAP'],['fortime','For Time (rounds)'],['chipper','Chipper'],['ladder','Escada (AMRAP crescente)'],['emom','EMOM / E2MOM'],['intervalos','Intervalos'],['tabata','Tabata'],['deathby','Death by'],['dupla','Em dupla'],['real','WOD real (Open e benchmarks)']];

/* ---------- WODs reais: CrossFit Open (cargas convertidas para kg) ---------- */
const OPEN=[
 {id:'o11-1',n:'Open 11.1 / 14.1',t:'amrap',min:10,m:['AMRAP 10 min:','30 Double-under','15 Power snatch (34/25 kg)']},
 {id:'o12-1',n:'Open 12.1',t:'amrap',min:7,m:['AMRAP 7 min:','Burpee (máximo de repetições)']},
 {id:'o12-3',n:'Open 12.3',t:'amrap',min:18,m:['AMRAP 18 min:','15 Box jump (60/50 cm)','12 Push press (52/34 kg)','9 Toes-to-bar']},
 {id:'o13-2',n:'Open 13.2',t:'amrap',min:10,m:['AMRAP 10 min:','5 Shoulder-to-overhead (52/34 kg)','10 Levantamento terra (52/34 kg)','15 Box jump (60/50 cm)']},
 {id:'o14-5',n:'Open 14.5 / 16.5',t:'time',cap:25,m:['21-18-15-12-9-6-3 repetições:','Thruster (43/29 kg)','Bar-facing burpee']},
 {id:'o15-1',n:'Open 15.1',t:'amrap',min:9,m:['AMRAP 9 min:','15 Toes-to-bar','10 Levantamento terra (52/38 kg)','5 Snatch (52/38 kg)']},
 {id:'o15-5',n:'Open 15.5',t:'time',cap:15,m:['27-21-15-9 repetições:','Remo (cal)','Thruster (43/29 kg)']},
 {id:'o16-1',n:'Open 16.1',t:'amrap',min:20,m:['AMRAP 20 min:','7,5 m de overhead walking lunge (43/29 kg)','8 Bar-facing burpee','7,5 m de overhead walking lunge (43/29 kg)','8 Chest-to-bar']},
 {id:'o16-3',n:'Open 16.3',t:'amrap',min:7,m:['AMRAP 7 min:','10 Power snatch (34/25 kg)','3 Bar muscle-up']},
 {id:'o17-1',n:'Open 17.1 / 21.2',t:'time',cap:20,m:['For Time (limite 20 min):','10 Snatch com halter (22,5/15 kg)','15 Burpee box jump-over (60/50 cm)','20 Snatch com halter (22,5/15 kg)','15 Burpee box jump-over (60/50 cm)','30 Snatch com halter (22,5/15 kg)','15 Burpee box jump-over (60/50 cm)','40 Snatch com halter (22,5/15 kg)','15 Burpee box jump-over (60/50 cm)','50 Snatch com halter (22,5/15 kg)','15 Burpee box jump-over (60/50 cm)']},
 {id:'o17-5',n:'Open 17.5',t:'time',cap:40,m:['10 rounds:','9 Thruster (43/29 kg)','35 Double-under']},
 {id:'o18-1',n:'Open 18.1',t:'amrap',min:20,m:['AMRAP 20 min:','8 Toes-to-bar','10 Hang clean & jerk com halter (22,5/15 kg), 5 de cada braço','14/12 cal de remo']},
 {id:'o18-2',n:'Open 18.2',t:'time',cap:12,m:['1-2-3-4-5-6-7-8-9-10 repetições:','Front squat com halteres (2× 22,5/15 kg)','Bar-facing burpee']},
 {id:'o19-1',n:'Open 19.1',t:'amrap',min:15,m:['AMRAP 15 min:','19 Wall ball (9/6 kg)','19 cal de remo']},
 {id:'o20-1',n:'Open 20.1',t:'time',cap:15,m:['10 rounds:','8 Ground-to-overhead (43/29 kg)','10 Bar-facing burpee']},
 {id:'o20-2',n:'Open 20.2',t:'amrap',min:20,m:['AMRAP 20 min:','4 Thruster com halteres (2× 22,5/15 kg)','6 Toes-to-bar','24 Double-under']},
 {id:'o21-1',n:'Open 21.1',t:'time',cap:15,m:['For Time (limite 15 min):','1 Wall walk','10 Double-under','3 Wall walk','30 Double-under','6 Wall walk','60 Double-under','9 Wall walk','90 Double-under','15 Wall walk','150 Double-under','21 Wall walk','210 Double-under']},
 {id:'o22-1',n:'Open 22.1',t:'amrap',min:15,m:['AMRAP 15 min:','3 Wall walk','12 Snatch com halter (22,5/15 kg)','15 Box jump-over (60/50 cm)']},
 {id:'o22-3',n:'Open 22.3 / 25.2',t:'time',cap:12,m:['For Time (limite 12 min):','21 Pull-up','42 Double-under','21 Thruster (43/29 kg)','18 Chest-to-bar','36 Double-under','18 Thruster (52/34 kg)','15 Bar muscle-up','30 Double-under','15 Thruster (61/43 kg)']},
 {id:'o23-1',n:'Open 23.1 / 14.4',t:'amrap',min:14,m:['AMRAP 14 min:','60 cal de remo','50 Toes-to-bar','40 Wall ball (9/6 kg)','30 Squat clean (61/43 kg)','20 Ring muscle-up']},
 {id:'o23-2a',n:'Open 23.2A',t:'amrap',min:15,m:['AMRAP 15 min:','5 Burpee pull-up','10 Shuttle run (15 m por rep)','Some 5 burpee pull-ups a cada round']},
 {id:'o24-1',n:'Open 24.1',t:'time',cap:15,m:['For Time (limite 15 min):','21 Snatch com halter (braço 1, 22,5/15 kg)','21 Burpee lateral sobre o halter','21 Snatch com halter (braço 2)','21 Burpee lateral sobre o halter','15-15-15-15 e 9-9-9-9 na mesma sequência']},
 {id:'o24-2',n:'Open 24.2',t:'amrap',min:20,m:['AMRAP 20 min:','Remo 300 m','10 Levantamento terra (84/57 kg)','50 Double-under']},
 {id:'o25-1',n:'Open 25.1',t:'amrap',min:15,m:['AMRAP 15 min:','3 Burpee lateral sobre o halter','3 Hang clean-to-overhead com halter (22,5/15 kg)','9 m de walking lunge com halter (front rack)','Some 3 reps de burpee e de clean-to-overhead a cada round']}
];
// equipamento necessário em um WOD escrito (para filtrar o banco)
function eqOfLines(lines){
  const s=lines.join(' | '),need=new Set();
  const lines2=lines.filter(l=>!/halter|kettlebell/i.test(l)).join(' | ');
  if(/thruster|clean|snatch|jerk|terra|deadlift|overhead squat|overhead walking lunge|ground-to-overhead|push press|front squat|shoulder-to-overhead|bar-facing|over the bar/i.test(lines2))need.add('barra');
  if(/halter/i.test(s))need.add('halter');if(/kettlebell/i.test(s))need.add('kb');
  if(/pull-up|chest-to-bar|toes-to-bar|knees to elbows|bar muscle-up/i.test(s))need.add('barrafixa');
  if(/ring|argola|(^|\| )\d* ?Muscle-up/i.test(s))need.add('argolas');
  if(/box|caixote/i.test(s))need.add('caixa');if(/double-under/i.test(s))need.add('corda');if(/rope climb/i.test(s))need.add('escalar');
  if(/remo|\brow\b/i.test(s))need.add('remo');if(/bike/i.test(s))need.add('bike');if(/ski/i.test(s))need.add('ski');if(/wall ball/i.test(s))need.add('wallball');
  return need;
}
function realWod(d,lvl,eq,strict){
  const bank=[...OPEN.map(w=>({...w,src:'CrossFit Open'})),...(typeof W!=='undefined'?[...W.girls.map(w=>({...w,src:'Girl'})),...W.heroes.map(w=>({...w,src:'Hero'}))]:[])];
  const fits=bank.filter(w=>[...eqOfLines(w.m)].every(e=>eq.has(e)));
  if(!fits.length)return null;
  const dur=w=>w.min||w.cap||null;
  const close=fits.filter(w=>dur(w)&&Math.abs(dur(w)-d)<=Math.max(5,d*.4));
  const recent=new Set(histGet().flat());
  if(strict&&!close.length)return null;
  let pool=(close.length?close:fits).filter(w=>!recent.has(w.n));if(!pool.length)pool=close.length?close:fits;
  const w=rndOf(pool);
  const lines=w.m.map(l=>lvl==='rx'?l:scaleLine(l,lvl));
  const mode=w.t==='amrap'?'amrap':w.t==='emom'?'emom':'fortime';
  const vals=mode==='amrap'?{'tm-min':w.min}:mode==='emom'?{'tm-rounds':w.min,'tm-int':60}:{'tm-cap':w.cap||Math.max(d,20)};
  const title=`${w.n} · ${w.t==='amrap'?'AMRAP '+w.min+' min':w.t==='emom'?'EMOM '+w.min+' min':'For Time'+(w.cap?' · limite '+w.cap+' min':'')}`;
  return {title,lines,mode,vals,names:[w.n],
    stim:(w.note?w.note+' ':'')+`WOD real (${w.src}). ${lvl==='rx'?'Versão oficial RX.':'Versão '+LVNAME[lvl]+': movimentos e cargas adaptados para manter o mesmo estímulo.'}`,
    goal:w.t==='amrap'?'Meta: ritmo que você consiga manter até o fim; anote rounds + reps.':w.t==='emom'?'Meta: completar todos os minutos.':'Meta: terminar dentro do limite de tempo.',
    why:'treino oficial, cargas em kg (masculino/feminino)'};
}

function buildWod(d,fmt,lvl,eq){
  const dom=d<=10?'curto':d<=20?'medio':'longo';
  if(fmt==='any'){const opts={curto:['fortime','amrap','ladder','tabata','deathby','emom'],medio:['amrap','fortime','emom','chipper','intervalos','ladder','dupla'],longo:['amrap','fortime','chipper','intervalos','emom','dupla']}[dom];const surpresa=true;fmt=Math.random()<.12?'real':rndOf(opts);if(fmt==='real'){const r=realWod(d,lvl,eq,true);if(r){histAdd(r.names);return r}fmt=rndOf(opts)}}
  if(fmt==='real'){const r=realWod(d,lvl,eq);if(r){histAdd(r.names);return r}fmt='amrap'}
  const heavy=dom!=='longo';const slow=LVSLOW[lvl],fat=1.25;
  const {ch,pick}=chooser(eq,lvl,dom);
  const nolong=m=>!(dom==='longo'&&m.cx);
  let title,lines=[],mode,vals,goal,stim;
  const NAMES=()=>ch.map(m=>nm(m,'rx'));
  const rounds=(R,share=.35)=>{ // reps de um round que dura R segundos
    const mono=ch.filter(m=>m.k==='mono').length,rest=ch.length-mono;const monoSec=mono?R*share/mono:0,other=rest?(R-monoSec*mono)/rest:0;
    const am=ch.map(m=>m.k==='mono'?amount(m,monoSec):amount(m,other));
    return {am,reps:ch.map((m,i)=>lvReps(m,am[i],lvl)),sec:ch.reduce((a,m,i)=>a+secOf(m,am[i]),0)*fat}};

  if(fmt==='tabata'){
    const n=Math.max(2,Math.min(6,Math.floor(d/4)));
    for(let i=0;i<n;i++)pick(i%3===2?['mono','gym']:i%2?'gym':['peso','gym'],m=>!m.cx&&!m.u||m.k==='mono'&&!m.dl&&m.u==='cal'||m.x2);
    const lv=m=>m.L?' '+(lvl==='rx'?`(${m.L[1]} kg)`:scaleLoad(`(${m.L[1]} kg)`,LVLOAD[lvl],m.eq==='kb')):m.eq==='wallball'?` (${({rx:'9/6',int:'6/4',ini:'4/3'})[lvl]} kg)`:'';
    title=`Tabata · ${ch.length} movimentos · ${ch.length*4} min`;mode='tabata';vals={'tm-rounds':8*ch.length,'tm-work':20,'tm-rest':10};
    lines=['8 rodadas de 20 s de esforço e 10 s de descanso em cada movimento, em sequência:'].concat(ch.map((m,i)=>`Rodadas ${i*8+1}–${i*8+8}: ${nm(m,lvl)}${m.u==='cal'?' (cal)':''}${lv(m)}`));
    stim='Esforço máximo em cada 20 s. Carga leve: a técnica não pode cair.';
    goal='Placar: some as reps de todas as rodadas. A rodada mais fraca de cada movimento mostra quanto você segurou o ritmo.';
  }else if(fmt==='deathby'){
    const m=pick(['peso','gym'],x=>!x.cx&&!x.u&&!x.imp&&x.s>=1.5&&x.s<=3.6)||pick('gym',x=>!x.u&&!x.cx);
    const per=(m.s||2)*slow*1.35,step=55/per>d*1.2?2:1,start=lvl==='rx'?1:1,last=Math.min(d,Math.floor((55/per-start)/step)+1);
    title=`Death by ${nm(m,lvl)} · até ${d} min`;mode='emom';vals={'tm-rounds':d,'tm-int':60};
    const ldm=m.L?' '+(lvl==='rx'?`(${m.pair?'2× ':''}${m.L[heavy?0:1]} kg)`:scaleLoad(`(${m.L[heavy?0:1]} kg)`,LVLOAD[lvl],m.eq==='kb')):m.eq==='wallball'?` (${({rx:'9/6',int:'6/4',ini:'4/3'})[lvl]} kg)`:'';
    lines=[`A cada minuto, ${nm(m,lvl)}${ldm}:`,`Minuto 1: ${start} rep; aumente ${step} ${step>1?'reps':'rep'} a cada minuto`,`Continue até não completar as reps dentro do minuto (limite ${d} min)`];
    stim='Começa fácil e fica brutal. Faça as reps de forma contínua, sem pausa no início do minuto.';
    goal=`Meta: chegar ao minuto ${Math.max(3,last-1)} a ${last}.`;
  }else if(fmt==='ladder'){
    pick(['peso','gym'],m=>!m.u&&nolong(m));pick('gym',m=>!m.u);
    const step=ch.some(m=>m.s>=3)?1:2,per=ch.reduce((a,m)=>a+(m.s||1),0)*slow*fat;let R=0,acc=0;while(acc+step*(R+1)*per<=d*60){R++;acc+=step*R*per}
    title=`Escada · AMRAP ${d} min`;mode='amrap';vals={'tm-min':d};
    lines=[`Rodada 1: ${step} ${step>1?'reps':'rep'} de cada; some ${step} a cada rodada (${step}, ${2*step}, ${3*step}…):`].concat(ch.map(m=>line(m,lvl,'',heavy).replace(/^\s*/,'')));
    stim='Começa como aquecimento e vira sprint: as rodadas crescem até ficar no limite.';
    goal=`Meta: chegar à rodada ${Math.max(2,R-1)} a ${R+1} (${(R*step)} reps de cada).`;
  }else if(fmt==='emom'){
    const e2=d>=20&&Math.random()<.5;
    if(e2){pick('peso',nolong)||pick('gym');pick('gym',m=>!m.u);pick('mono',m=>!m.dl)||pick('gym');
      const sec=85;const {am}=rounds(sec,.3);
      title=`E2MOM ${d} min (${d/2} rounds)`;mode='emom';vals={'tm-rounds':d/2,'tm-int':120};
      lines=['A cada 2 minutos, faça:'].concat(ch.map((m,i)=>line(m,lvl,lvReps(m,am[i],lvl),heavy)));
      stim='Cada bloco deve levar de 75 a 95 s, sobrando cerca de 30 s de descanso. Se não sobrar, reduza as reps.';
      goal=`Meta: completar os ${d/2} rounds dentro do tempo.`;
    }else{
      const n=dom==='curto'?2:dom==='medio'?3:4;pick('peso',nolong)||pick('gym');for(let i=1;i<n;i++)pick(i===n-1?['mono','gym']:'gym',m=>!m.dl);
      title=`EMOM ${d} min`;mode='emom';vals={'tm-rounds':d,'tm-int':60};
      lines=[`A cada minuto, alternando entre os ${ch.length} movimentos:`].concat(ch.map((m,i)=>`Minuto ${i+1}: ${line(m,lvl,m.u?amount(m,38):lvReps(m,amount(m,32,.7),lvl),heavy)}`));
      stim='Cada minuto deve ter de 35 a 45 segundos de trabalho, sobrando 15 a 25 de descanso. Se não sobrar descanso, reduza as reps.';
      goal=`Meta: completar todos os ${d} minutos dentro do tempo.`;
    }
  }else if(fmt==='chipper'){
    const n=dom==='curto'?3:dom==='medio'?5:6;
    pick('mono',m=>!m.dl);pick('peso',nolong);for(let i=2;i<n;i++)pick(i%2?'gym':['peso','gym'],m=>!m.u&&nolong(m));
    const per=d*60*.8/ch.length/slow;
    title=`Chipper · For Time · limite ${d} min`;mode='fortime';vals={'tm-cap':d};
    lines=['For Time, um movimento de cada vez, na ordem:'].concat(ch.map(m=>line(m,lvl,m.u?amount(m,per):lvReps(m,Math.min(near(per/(m.s||1)/fat,REPS),m.cx===2?30:100),lvl),heavy)));
    stim='Volume alto de cada movimento: quebre as séries cedo, em blocos que você consiga repetir, em vez de ir até a falha.';
    goal=`Meta: terminar entre ${mmss(d*60*.7)} e ${mmss(d*60*.95)}.`;
  }else if(fmt==='intervalos'){
    const cfg={curto:[3,150,60],medio:d<=15?[4,180,60]:[5,180,60],longo:[6,240,60]}[dom];const [R,wk,rs]=cfg;
    pick('mono',m=>!m.dl)||pick('gym');pick(['peso','gym'],nolong);pick('gym',m=>!m.u);
    const {reps,sec}=rounds(65);
    title=`Intervalos · ${R}× ${mmss(wk)} / ${mmss(rs)} de descanso`;mode='estacoes';
    const body=ch.map((m,i)=>line(m,lvl,reps[i],heavy));
    vals={'tm-rounds':R,'tm-work':wk,'tm-rest':rs,'tm-st':'AMRAP: '+body.join(' · ')};
    lines=[`${R} intervalos. Em cada um, AMRAP de ${mmss(wk)}:`].concat(body).concat([`Descanso de ${mmss(rs)} entre os intervalos.`]);
    const rr=wk/(sec*slow);
    stim='Intensidade alta em cada bloco, com recuperação de verdade no descanso. Pontue rounds + reps de cada intervalo.';
    goal=`Meta: cerca de ${Math.max(1,Math.floor(rr*.85*10)/10).toLocaleString('pt-BR')} a ${(Math.ceil(rr*1.1*10)/10).toLocaleString('pt-BR')} rounds por intervalo, sem cair mais de meio round do primeiro para o último.`;
  }else if(fmt==='dupla'){
    pick('mono',m=>!m.dl)||pick('gym');pick('peso',nolong)||pick('gym');pick('gym',m=>!m.u);
    const {reps,sec}=rounds(dom==='curto'?50:70);
    title=`Em dupla · AMRAP ${d} min`;mode='amrap';vals={'tm-min':d};
    lines=['Em dupla, alternando rounds completos (um trabalha, o outro descansa):'].concat(ch.map((m,i)=>line(m,lvl,reps[i],heavy)));
    const rr=d*60/(sec*slow);
    stim='Rounds curtos e intensos: como cada um descansa enquanto o outro trabalha, o ritmo deve ser quase de sprint.';
    goal=`Meta da dupla: cerca de ${Math.floor(rr*.85)} a ${Math.ceil(rr*1.05)} rounds no total.`;
  }else{
    // AMRAP ou For Time em rounds
    pick('peso',m=>dom==='longo'?!m.cx:true)||pick('gym');pick('gym',m=>!m.u);
    if(dom!=='curto')pick('mono',m=>!m.dl)||pick('gym',m=>!m.u);
    if(dom==='longo')pick(['gym','peso'],m=>!m.cx&&!m.u);
    const R={curto:75,medio:d<=15?150:180,longo:270}[dom];
    const buy=fmt==='fortime'&&dom==='longo'&&Math.random()<.5?MV.find(m=>m.k==='mono'&&!m.dl&&eqOk(m,eq)&&!ch.includes(m)&&!(m.imp&&ch.some(c=>c.imp))&&(m.u==='m'||m.eq)):null;
    const {am,reps,sec:round}=rounds(R);
    const body=ch.map((m,i)=>line(m,lvl,reps[i],heavy));
    if(fmt==='amrap'){
      title=`AMRAP ${d} min`;mode='amrap';vals={'tm-min':d};lines=body;
      const rr=d*60/(round*slow);goal=`Meta: cerca de ${Math.max(1,Math.floor(rr*.85))} a ${Math.ceil(rr*1.1)} rounds.`;
    }else if(dom==='curto'&&ch.length===2&&Math.random()<.6){
      const scheme=ch.some(m=>m.cx||m.s>=4)?[15,12,9]:[21,15,9];
      title=`For Time · limite ${d} min`;mode='fortime';vals={'tm-cap':d};
      lines=[`${scheme.join('-')} repetições:`].concat(ch.map(m=>line(m,lvl,'',heavy).replace(/^\s*/,'')));
      const est=scheme.reduce((a,r)=>a+ch.reduce((b,m)=>b+r*(m.s||1),0),0)*fat*slow;
      goal=`Meta: terminar entre ${mmss(est*.85)} e ${mmss(est*1.15)}.`;
    }else{
      const buySec=buy?d*60*.15:0,bAm=buy?amount(buy,buySec/slow):0;
      const n=Math.max(2,Math.min(10,Math.round((d*60*.8-buySec)/(round*slow))));
      title=`${n} rounds For Time · limite ${d} min`;mode='fortime';vals={'tm-cap':d};
      lines=(buy?[`Buy-in: ${line(buy,lvl,bAm,heavy)}`,`Depois, ${n} rounds:`]:[`${n} rounds:`]).concat(body);
      const tot=n*round*slow+buySec;
      goal=`Meta: terminar entre ${mmss(tot*.9)} e ${mmss(Math.min(d*60,tot*1.1))}.`;
    }
    stim={curto:'Sprint: rounds curtos e rápidos, quebrando o mínimo possível.',medio:'Ritmo forte e constante. Escolha um ritmo que você consiga manter do primeiro ao último round.',longo:'Resistência: ritmo moderado e contínuo, sem parar. Quebre as séries antes da falha.'}[dom];
  }
  histAdd(NAMES());
  const why=ch.map(m=>`${nm(m,lvl)} (${m.t.filter(t=>t!=='olimp'||m.t.length===1).map(t=>PAT[t]).join(' + ')})`).join(', ');
  return {title,lines,mode,vals,stim,goal,why};
}

window.DMgw=buildWod;
T.gerador={html:G(
  `<div class="row2">${S('gw-d','Duração',[[10,'10 min · curto'],[15,'15 min · médio'],[20,'20 min · médio'],[30,'30 min · longo']],15)}${S('gw-f','Formato',FMTS,'any')}</div>`+
  S('gw-l','Nível',[['ini','Scaled'],['int','Intermediário'],['rx','RX']],'int')+
  `<div class="field"><label>Equipamento disponível</label><div class="chips" id="gw-eq"></div><span class="hint">Sem nada marcado, o treino usa só o peso do corpo e corrida.</span></div>`,
  `<div class="wodcard" id="gw-out"></div><div class="verdict" id="gw-info"></div>
   <div class="actions"><button class="btn" type="button" id="gw-go">Abrir no timer</button><button class="btn ghost" type="button" id="gw-new">Gerar outro</button></div>`),
 init(el){
  let eq=new Set(['barra','kb','halter','wallball','barrafixa','caixa','corda','remo']);try{const s=JSON.parse(localStorage.getItem('dm-eq')||'null');if(s)eq=new Set(s)}catch(e){}
  let cur=null;
  const chips=()=>{byId('gw-eq').innerHTML=EQ.map(([k,n])=>`<button type="button" class="chip" data-eq="${k}" aria-pressed="${eq.has(k)}">${n}</button>`).join('');byId('gw-eq').querySelectorAll('.chip').forEach(b=>b.onclick=()=>{const k=b.dataset.eq;eq.has(k)?eq.delete(k):eq.add(k);try{localStorage.setItem('dm-eq',JSON.stringify([...eq]))}catch(e){}chips();gen()})};
  const gen=()=>{const lvl=val('gw-l');const w=buildWod(+val('gw-d'),val('gw-f'),lvl,eq);cur=w;
    byId('gw-out').innerHTML=`<h4>${esc(w.title)}</h4><ul class="wod-mov" style="margin:0">${w.lines.map(l=>`<li class="${/:\s*$/.test(l)?'sep':''}">${esc(l)}</li>`).join('')}</ul><p class="hint" style="margin-top:.8rem">${lvl==='rx'?'Versão RX. Cargas: masculino/feminino.':`Versão ${LVNAME[lvl]}: reps, cargas e movimentos já adaptados. Cargas: masculino/feminino.`}</p>`;
    byId('gw-info').innerHTML=`<b>Estímulo</b><span>${esc(w.stim)}</span><span>${esc(w.goal)}</span><span class="muted">${/^treino oficial/.test(w.why)?esc(w.why[0].toUpperCase()+w.why.slice(1))+'.':'Padrões: '+esc(w.why)+'. Nenhum padrão se repete, então um grupo muscular descansa enquanto o outro trabalha.'}</span>`};
  byId('gw-new').onclick=gen;byId('gw-go').onclick=()=>cur&&loadTimer(cur.title,cur.lines,cur.mode,cur.vals);
  el.querySelectorAll('select').forEach(x=>x.addEventListener('change',gen));chips();gen();
 }};

const SCALE=[
 [/halter|kettlebell/i,null,null],
 [/burpee box jump-over/i,'Burpee box jump-over (50/40 cm)','Burpee + step-over no caixote'],
 [/box jump-over/i,'Box jump-over (50/40 cm)','Step-over no caixote'],
 [/burpee pull-up/i,'Burpee + pull-up com elástico','Burpee + ring row'],
 [/bar-facing burpee/i,'Bar-facing burpee','Burpee sem salto, passando por cima da barra'],
 [/wall walk/i,'Wall walk (até a metade)','Inchworm com push-up'],
 [/bar muscle-up/i,'Chest-to-bar','Jumping pull-up'],
 [/ring muscle-up|muscle-up \(argola\)/i,'Chest-to-bar + ring dip (mesmas reps)','Ring row + push-up (mesmas reps)'],
 [/muscle-up/i,'Chest-to-bar pull-up + dip no banco','Ring row + push-up'],
 [/chest-to-bar/i,'Pull-up','Ring row'],
 [/pull-up/i,'Pull-up com elástico ou jumping pull-up','Ring row'],
 [/handstand push-up|hspu/i,'HSPU com abmat ou pike push-up no caixote','Pike push-up ou desenvolvimento com halteres'],
 [/handstand walk/i,'Wall walk','Prancha com toque no ombro'],
 [/ring dip/i,'Dip no banco ou com elástico','Push-up'],
 [/double-under/i,'Metade em double-under, resto em single-under','Single-under (2× as reps)'],
 [/pistol/i,'Pistol até o caixote','Agachamento livre'],
 [/toes-to-bar|knees to elbows/i,'Knee raise na barra','Abdominal (sit-up)'],
 [/rope climb|subida na corda/i,'Corda com apoio dos pés, até a metade','Remada deitado na corda (3 reps por subida)'],
 [/box jump/i,'Box jump em caixote mais baixo','Step-up no caixote'],
 [/overhead squat/i,'Overhead squat com barra leve','Agachamento com barra nas costas (leve)'],
 [/squat snatch|snatch/i,'Power snatch com carga reduzida','Snatch com halter'],
 [/squat clean|clean/i,'Power clean com carga reduzida','Clean com halteres ou kettlebell'],
 [/burpee/i,'Burpee','Burpee sem salto e sem flexão'],
 [/push-up/i,'Push-up com joelhos no chão','Push-up inclinado no caixote']
];
function scaleLoad(line,f,isKb){return line.replace(/\((2× )?(\d+(?:[.,]\d+)?)\/(\d+(?:[.,]\d+)?) kg\)/,(m,p2,a,b)=>{const r=x=>{const v=parseFloat(x.replace(',','.'))*f;return isKb?Math.max(4,Math.round(v/4)*4):Math.max(5,Math.round(v/2.5)*2.5)};return `(${p2||''}${k1(r(a))}/${k1(r(b))} kg)`})}
function scaleLine(line,lvl){
  if(/:\s*$/.test(line))return line;
  const f=lvl==='int'?.7:.5,kb=/kettlebell|kb/i.test(line);
  const rule=SCALE.find(([re])=>re.test(line));
  let out=line;
  const load=(line.match(/\(([^()]*\d[^()]*) kg\)/)||[])[0];
  if(rule&&rule[1]!=null){const sub=lvl==='int'?rule[1]:rule[2];const reps=(line.match(/^\s*(\d+)\s/)||[])[1];out=(reps?reps+' ':'')+sub;
    if(load&&!/kg/.test(out)&&!/halter|kettlebell|ring row|push-up|pull-up/i.test(sub))out+=' '+load} /* mantém a carga (reduzida) na troca de movimento */
  if(/wall ball/i.test(out))out=out.replace(/\(9\/6 kg\)/,lvl==='int'?'(6/4 kg)':'(4/3 kg)');
  else out=scaleLoad(out,f,kb);
  if(lvl==='ini')out=out.replace(/^(Corrida|Remo|SkiErg) (\d[\d.]*) m/i,(m,n,d)=>`${n} ${Math.round(parseFloat(d.replace('.',''))*.75/50)*50} m`);
  return out;
}
T.escalar={html:G(
  `<div class="field"><label for="es-src">WOD</label><select id="es-src"><option value="">Colar o meu WOD</option>${['girls','heroes'].map(k=>`<optgroup label="${k==='girls'?'Girls':'Heroes'}">${W[k].map(w=>`<option value="${w.id}">${w.n}</option>`).join('')}</optgroup>`).join('')}</select></div>
   <div class="field" id="es-tw"><label for="es-txt">Cole o WOD, um movimento por linha</label><textarea id="es-txt">5 rounds:
Corrida 400 m
15 Pull-up
10 Handstand push-up
20 Kettlebell swing (24/16 kg)</textarea></div>`,
  `<div class="table-wrap"><table class="splits"><thead><tr><th>RX</th><th>Intermediário</th><th>Scaled</th></tr></thead><tbody id="es-tb"></tbody></table></div>
   <p class="note">Regra geral: intermediário com cerca de 70% da carga RX e scaled com cerca de 50%. A ideia é manter o estímulo do WOD (tempo e intensidade parecidos), não só deixar mais fácil.</p>`),
 init(el){
  const c=()=>{const id=val('es-src');byId('es-tw').hidden=!!id;
    const lines=id?ALL.find(w=>w.id===id).m:val('es-txt').split('\n').map(s=>s.trim()).filter(Boolean);
    byId('es-tb').innerHTML=lines.map(l=>/:\s*$/.test(l)?`<tr><td colspan="3" style="color:var(--accent);font-weight:700">${esc(l)}</td></tr>`:`<tr><td>${esc(l)}</td><td>${esc(scaleLine(l,'int'))}</td><td>${esc(scaleLine(l,'ini'))}</td></tr>`).join('')};
  el.querySelectorAll('select,textarea').forEach(x=>x.addEventListener('input',c));c();
 }};

const ERG=[['run','Corrida','m',400,400],['row','Remo','m',500,500],['ski','SkiErg','m',500,500],['bikeerg','BikeErg','m',1000,1000],['rowcal','Remo','cal',20,15],['skical','SkiErg','cal',20,15],['air','Air bike (Assault/Echo)','cal',15,12]];
T.ergo={html:G(
  F('eg-v','Quanto','type="number" min="0" value="400"')+
  S('eg-f','De',ERG.map(e=>[e[0],`${e[1]} (${e[2]})`]),'run')+
  S('eg-s','Sexo (para calorias)',SEX,'m'),
  `<p class="eyebrow">Equivale a</p><ul class="list" id="eg-out"></ul>
   <p class="note">Conversão usual nos boxes: 400 m de corrida ≈ 500 m de remo ou SkiErg ≈ 1.000 m de BikeErg ≈ 20/15 cal de remo ≈ 15/12 cal de air bike. É uma aproximação: o equivalente real depende do atleta.</p>`),
 init(el){
  const c=()=>{const v=num('eg-v'),i=val('eg-s')==='m'?3:4,src=ERG.find(e=>e[0]===val('eg-f')),u=v/src[i];
    byId('eg-out').innerHTML=ERG.filter(e=>e!==src).map(e=>{const x=u*e[i];return `<li><span>${e[1]}</span><b class="num">${e[2]==='m'?(Math.round(x/10)*10).toLocaleString('pt-BR'):Math.round(x)} ${e[2]}</b></li>`}).join('')};
  on(el,'input,select',c);c();
 }};

/* ================= HYROX ================= */
function hxTarget(){const total=((+byId('hx-h').value||0)*60+(+byId('hx-m').value||0))*60,rp=+byId('hx-run').value/100,rx=+byId('hx-rox').value/100,stT=total*(1-rp-rx);return {total,run:total*rp/8,rox:total*rx,st:ST.map(s=>stT*s.w/WSUM)}}
const AN_EX=['5:10','4:30','5:25','3:50','5:30','5:10','5:35','5:40','5:40','4:45','5:45','2:05','5:40','5:15','5:30','7:10'];
T.analise={html:G(
  `<p class="ex-tag" id="an2-ex">Exemplo: troque pelos tempos da sua prova</p>
   <div class="grid2">${Array.from({length:16},(_,i)=>F('ha-'+i,i%2?ST[(i-1)/2].n:`Corrida ${i/2+1}`,'inputmode="numeric" placeholder="mm:ss"')).join('')}</div>`+
  F('ha-rox','Roxzone (total)','inputmode="numeric" placeholder="mm:ss" value="8:00"'),
  `<p class="eyebrow">Tempo de prova</p><p class="big" id="ha-tot"></p><p class="muted" id="ha-vs" style="margin-top:.4rem"></p>
   <div class="verdict warn" id="ha-top"></div>
   <div class="table-wrap" style="margin-top:1.2rem"><table class="splits"><thead><tr><th>Trecho</th><th>Seu</th><th>Meta</th><th>Dif.</th></tr></thead><tbody id="ha-tb"></tbody></table></div>
   <p class="note" id="ha-meta"></p>
   <div class="actions"><button class="btn ghost" type="button" id="ha-goal">Ajustar meta</button><button class="btn" type="button" id="ha-share">Compartilhar resultado</button></div>`),
 init(el){
  for(let i=0;i<16;i++)byId('ha-'+i).value=AN_EX[i];
  let tot=0,tg=null;
  const c=()=>{tg=hxTarget();
    const seg=[];for(let i=0;i<16;i++){const s=parseT(val('ha-'+i));seg.push({n:i%2?ST[(i-1)/2].n:`Corrida ${i/2+1}`,s,t:i%2?tg.st[(i-1)/2]:tg.run})}
    const rox=parseT(val('ha-rox'));seg.push({n:'Roxzone',s:rox,t:tg.rox});
    const ok=seg.filter(x=>!isNaN(x.s));tot=ok.reduce((a,x)=>a+x.s,0);
    byId('ha-tot').innerHTML=hms(tot);
    const diff=tot-tg.total;byId('ha-vs').textContent=`Meta ${hms(tg.total)} · ${diff>0?'+'+hms(diff)+' acima':hms(-diff)+' abaixo'} da meta`;
    const lost=ok.filter(x=>x.s-x.t>5).sort((a,b)=>(b.s-b.t)-(a.s-a.t)).slice(0,3);
    const runs=seg.filter((x,i)=>i<16&&i%2===0&&!isNaN(x.s)).map(x=>x.s);
    const spread=runs.length?Math.max(...runs)-Math.min(...runs):0;
    byId('ha-top').innerHTML=`<b>Onde você mais perdeu tempo</b>${lost.length?lost.map(x=>`<span>${x.n}: +${hms(x.s-x.t)}</span>`).join(''):'<span>Nenhum trecho ficou mais de 5 s acima da meta.</span>'}<span class="muted">Diferença entre a corrida mais rápida e a mais lenta: ${hms(spread)}${spread>60?' (ritmo pouco constante)':''}.</span>`;
    byId('ha-tb').innerHTML=seg.map(x=>{if(isNaN(x.s))return `<tr><td>${x.n}</td><td>–</td><td>${hms(x.t)}</td><td>–</td></tr>`;const d=x.s-x.t;return `<tr class="${x.n.startsWith('Corrida')?'run':x.n==='Roxzone'?'rox':'st'}"><td>${x.n}</td><td>${hms(x.s)}</td><td>${hms(x.t)}</td><td class="${d>0?'delta-pos':'delta-neg'}">${d>0?'+':'−'}${hms(Math.abs(d))}</td></tr>`}).join('');
    byId('ha-meta').textContent=`A meta usa o tempo-alvo de ${hms(tg.total)} e a divisão entre corrida, estações e roxzone da ferramenta Tempo-alvo Hyrox.`;
  };
  on(el,'input',()=>{byId('an2-ex').hidden=true;c()});c();
  byId('ha-goal').onclick=()=>openTool('hyrox');
  byId('ha-share').onclick=()=>shareCard({kicker:'Hyrox · '+byId('hx-cat').selectedOptions[0].text,title:'Minha prova',result:hms(tot),sub:`Meta ${hms(tg.total)} · ${new Date().toLocaleDateString('pt-BR')}`});
  this.refresh=c;
 }};

T.simulado={html:G(
  S('sm-t','Tipo de simulado',[['full','Prova completa (8 × 1 km + estação)'],['half','Meia prova (metade do volume)'],['comp','Corrida comprometida (4 × 1 km + estação)'],['st','Só estações']],'half')+
  S('sm-c','Categoria',[['om','Open masculino'],['of','Open feminino'],['pm','Pro masculino'],['pf','Pro feminino']],'om'),
  `<div class="wodcard"><h4 id="sm-h"></h4><ul class="wod-mov" id="sm-l" style="margin:0"></ul></div>
   <div class="actions"><button class="btn" type="button" id="sm-go">Iniciar no timer</button></div>
   <p class="note">Sem trenó? Sled push: empurre um caixote ou anilha sobre um tapete. Sled pull: puxe com corda uma anilha deslizando no chão. Sem SkiErg: troque por remo na mesma distância.</p>`),
 init(el){
  let cur=null;
  const c=()=>{const t=val('sm-t'),k=CAT[val('sm-c')];let lines=[],h,cap;
    const HALF=['SkiErg 500 m','Sled push 25 m · '+k.push,'Sled pull 25 m · '+k.pull,'Burpee broad jump 40 m','Remo 500 m','Farmers carry 100 m · '+k.farm,'Sandbag lunges 50 m · '+k.bag,'50 Wall balls · '+k.wb];
    if(t==='full'){h='Simulado completo';cap=120;ST.forEach(s=>{lines.push('Corrida 1 km');lines.push(`${s.n} · ${s.d(k)}`)})}
    if(t==='half'){h='Meia prova';cap=60;HALF.forEach(s=>{lines.push('Corrida 500 m');lines.push(s)})}
    if(t==='comp'){h='Corrida comprometida';cap=45;['50 Wall balls · '+k.wb,'Sandbag lunges 50 m · '+k.bag,'Burpee broad jump 40 m','Sled push 50 m · '+k.push].forEach(s=>{lines.push('Corrida 1 km forte');lines.push(s)})}
    if(t==='st'){h='Só estações, 1 min de transição';cap=50;ST.forEach(s=>lines.push(`${s.n} · ${s.d(k)}`))}
    byId('sm-h').textContent=h;byId('sm-l').innerHTML=lines.map(l=>`<li>${esc(l)}</li>`).join('');cur={h,lines,cap}};
  byId('sm-go').onclick=()=>cur&&loadTimer(cur.h,cur.lines,'fortime',{'tm-cap':cur.cap});
  el.querySelectorAll('select').forEach(s=>s.addEventListener('change',c));c();
 }};

T.pace={html:G(
  F('pc-5','Seu tempo em 5 km','inputmode="numeric" placeholder="mm:ss" value="25:00"','Use uma prova ou um teste recente, feito no seu máximo.'),
  `<p class="eyebrow">Ritmos de treino (por km)</p><ul class="list" id="pc-z"></ul>
   <p class="sec-t">Previsão de provas</p><ul class="list" id="pc-p"></ul>
   <p class="note">Ritmos aproximados a partir do 5 km. A previsão usa a fórmula de Riegel e supõe treino específico para a distância.</p>`),
 init(el){
  const c=()=>{const t=parseT(val('pc-5'));if(isNaN(t)||t<600){byId('pc-z').innerHTML='<li><span>Informe o tempo como mm:ss, ex.: 25:00</span></li>';byId('pc-p').innerHTML='';return}
    const p=t/5,r=(a,b)=>`${hms(p+a)}–${hms(p+b)}`;
    byId('pc-z').innerHTML=[['Rodagem leve (Z2)',r(60,90),'Conversa fácil. A maior parte do volume.'],['Limiar',r(15,25),'Desconfortável, mas sustentável por 20–30 min.'],['Intervalado (VO2)',r(-10,0),'Tiros de 400 m a 1 km.'],['Corrida no Hyrox',r(20,45),'Ritmo realista entre estações, com fadiga.']].map(([n,v,d])=>`<li><span>${n}<span class="rank-box">${d}</span></span><b class="num">${v}</b></li>`).join('');
    byId('pc-p').innerHTML=[['10 km',10],['21,1 km',21.0975],['42,2 km',42.195]].map(([n,d])=>`<li><span>${n}</span><b class="num">${hms(t*Math.pow(d/5,1.06))}</b></li>`).join('')};
  on(el,'input',c);c();
 }};

/* ================= CONDICIONAMENTO ================= */
T.fc={html:G(
  F('fc-a','Idade','type="number" min="10" max="90" value="30"')+F('fc-r','FC de repouso (opcional)','type="number" min="30" max="110" placeholder="ex.: 60"','Medida ao acordar, deitado. Com ela, o cálculo usa o método de Karvonen.')+F('fc-m','FC máxima medida (opcional)','type="number" min="120" max="230" placeholder="ex.: 190"'),
  `<p class="eyebrow" id="fc-h"></p><div class="bars" id="fc-z"></div><p class="note">FC máxima estimada pela fórmula de Tanaka (208 − 0,7 × idade). Se você já mediu a sua em teste, use o valor medido.</p>`),
 init(el){
  const Z=[['Z1 · Recuperação',.5,.6,'#6C8EA8'],['Z2 · Base aeróbia',.6,.7,'var(--rest)'],['Z3 · Moderado',.7,.8,'var(--ok)'],['Z4 · Limiar',.8,.9,'var(--accent)'],['Z5 · Máximo',.9,1,'var(--bad)']];
  const c=()=>{const a=num('fc-a'),rest=num('fc-r'),mx=num('fc-m')||Math.round(208-.7*a);
    const bpm=p=>Math.round(rest?rest+(mx-rest)*p:mx*p);
    byId('fc-h').textContent=`FC máxima ${mx} bpm${rest?' · método Karvonen':''}`;
    byId('fc-z').innerHTML=Z.map(([n,a1,b1,col])=>`<div class="b-row" style="grid-template-columns:minmax(0,9.5rem) minmax(0,1fr) 5.5rem"><span>${n}</span><div class="track"><i style="margin-left:${(a1-.5)*200}%;width:${(b1-a1)*200}%;background:${col}"></i></div><b>${bpm(a1)}–${bpm(b1)}</b></div>`).join('')};
  on(el,'input',c);c();
 }};

T.vo2={html:G(
  S('v2-m','Teste',[['cooper','Cooper: distância em 12 min'],['24','2,4 km: tempo para completar']],'cooper')+
  `<div id="v2-cw">${F('v2-d','Distância percorrida (m)','type="number" min="500" value="2600"')}</div><div id="v2-tw" hidden>${F('v2-t','Tempo nos 2,4 km','inputmode="numeric" placeholder="mm:ss" value="11:30"')}</div>`,
  `<p class="eyebrow">VO2máx estimado</p><p class="big" id="v2-out"></p><p class="muted" id="v2-l" style="margin-top:.4rem"></p>
   <p class="note">Referência aproximada para adultos (varia com idade e sexo): abaixo de 35 baixo, 35–45 moderado, 45–55 bom, acima de 55 excelente. O mais útil é comparar com você mesmo ao longo do tempo.</p>`),
 init(el){
  const c=()=>{const co=val('v2-m')==='cooper';byId('v2-cw').hidden=!co;byId('v2-tw').hidden=co;
    let v=co?(num('v2-d')-504.9)/44.73:3.5+483/(parseT(val('v2-t'))/60);if(!isFinite(v)||v<0)v=0;
    byId('v2-out').innerHTML=big(k1(v),'ml/kg/min');byId('v2-l').textContent=v<35?'Baixo':v<45?'Moderado':v<55?'Bom':'Excelente'};
  el.querySelectorAll('input,select').forEach(x=>x.addEventListener('input',c));c();
 }};

T.gasto={html:G(
  `<div class="row2">${S('gs-s','Sexo',SEX,'m')}${F('gs-a','Idade','type="number" min="14" max="90" value="30"')}</div><div class="row2">${F('gs-w','Peso (kg)','type="number" min="30" step="0.1" value="80"')}${F('gs-h','Altura (cm)','type="number" min="120" value="178"')}</div>`+
  S('gs-f','Nível de atividade',[[1.2,'Sedentário'],[1.375,'Leve (1–3 treinos/semana)'],[1.55,'Moderado (3–5 treinos/semana)'],[1.725,'Alto (6–7 treinos/semana)'],[1.9,'Muito alto (atleta, 2× ao dia)']],1.55),
  `<p class="eyebrow">Gasto diário estimado</p><p class="big" id="gs-get"></p><ul class="list" id="gs-l" style="margin-top:1rem"></ul>
   <p class="note">Estimativa pela fórmula de Mifflin-St Jeor. Para montar um plano alimentar, procure um nutricionista.</p>`),
 init(el){
  const c=()=>{const tmb=10*num('gs-w')+6.25*num('gs-h')-5*num('gs-a')+(val('gs-s')==='m'?5:-161),get=tmb*+val('gs-f');
    byId('gs-get').innerHTML=big(Math.round(get).toLocaleString('pt-BR'),'kcal/dia');
    byId('gs-l').innerHTML=`<li><span>Metabolismo basal (em repouso)</span><b class="num">${Math.round(tmb).toLocaleString('pt-BR')} kcal</b></li><li><span>Gasto com atividades</span><b class="num">${Math.round(get-tmb).toLocaleString('pt-BR')} kcal</b></li>`};
  on(el,'input,select',c);c();
 }};

const SITES={m3:['Peitoral','Abdominal','Coxa'],f3:['Tríceps','Supra-ilíaca','Coxa'],x7:['Peitoral','Axilar média','Tríceps','Subescapular','Abdominal','Supra-ilíaca','Coxa']};
const DEX={Peitoral:12,Abdominal:22,Coxa:16,'Tríceps':12,'Supra-ilíaca':15,'Axilar média':12,Subescapular:15};
T.dobras={html:G(
  `<div class="row2">${S('db-s','Sexo',SEX,'m')}${S('db-p','Protocolo',[['3','3 dobras'],['7','7 dobras']],'3')}</div><div class="row2">${F('db-a','Idade','type="number" min="15" max="80" value="30"')}${F('db-w','Peso (kg)','type="number" min="30" step="0.1" value="80"')}</div>
   <p class="ex-tag" id="db-ex">Exemplo: troque pelas suas medidas</p><div class="grid2" id="db-f"></div>
   <p class="sec-t">Relação cintura-quadril</p><div class="row2">${F('db-ci','Cintura (cm)','type="number" min="40" placeholder="ex.: 84"')}${F('db-qu','Quadril (cm)','type="number" min="50" placeholder="ex.: 100"')}</div>`,
  `<p class="eyebrow">Gordura corporal</p><p class="big" id="db-out"></p><ul class="list" id="db-l" style="margin-top:1rem"></ul>
   <p class="note">Protocolo de Jackson & Pollock com a equação de Siri. As dobras são em milímetros, medidas do lado direito, com adipômetro. O resultado depende muito da técnica de quem mede: compare sempre com a mesma pessoa medindo.</p>`),
 init(el){
  const sites=()=>val('db-p')==='7'?SITES.x7:SITES[val('db-s')+'3'];
  const fields=()=>{byId('db-f').innerHTML=sites().map((s,i)=>F('db-'+i,s+' (mm)',`type="number" min="1" step="0.5" value="${DEX[s]}"`)).join('');byId('db-ex').hidden=false};
  const c=()=>{const ss=sites(),S2=ss.reduce((a,s,i)=>a+num('db-'+i),0),a=num('db-a'),m=val('db-s')==='m';
    let D;if(ss.length===7)D=m?1.112-0.00043499*S2+0.00000055*S2*S2-0.00028826*a:1.097-0.00046971*S2+0.00000056*S2*S2-0.00012828*a;
    else D=m?1.10938-0.0008267*S2+0.0000016*S2*S2-0.0002574*a:1.0994921-0.0009929*S2+0.0000023*S2*S2-0.0001392*a;
    const g=Math.max(0,495/D-450),w=num('db-w');
    byId('db-out').innerHTML=big(k1(g),'%');
    const ci=num('db-ci'),qu=num('db-qu'),rcq=ci&&qu?ci/qu:0,lim=m?.9:.85;
    byId('db-l').innerHTML=`<li><span>Massa gorda</span><b class="num">${k1(w*g/100)} kg</b></li><li><span>Massa magra</span><b class="num">${k1(w*(1-g/100))} kg</b></li><li><span>Soma das dobras</span><b class="num">${k1(S2)} mm</b></li>`+(rcq?`<li><span>Relação cintura-quadril</span><b class="num ${rcq>lim?'c-warn':'c-ok'}">${rcq.toFixed(2).replace('.',',')} ${rcq>lim?'(acima de '+String(lim).replace('.',',')+')':''}</b></li>`:'')};
  el.addEventListener('input',e=>{if(e.target.id==='db-s'||e.target.id==='db-p')fields();else if(/^db-\d/.test(e.target.id))byId('db-ex').hidden=true;c()});
  fields();c();
 }};

/* ================= RETORNO AO TREINO ================= */
const LSIT=[['Single hop (cm)',0],['Triple hop (cm)',0],['Crossover hop (cm)',0],['6 m cronometrado (s)',1],['Força de quadríceps (kg ou Nm)',0],['Força de posteriores (kg ou Nm)',0]];
const LSIEX=[[142,160],[450,505],[400,450],[2.4,2.1],[48,58],[30,32]];
T.lsi={html:`<p class="ex-tag" id="ls-ex">Exemplo: troque pelos resultados do aluno</p>
  <div class="table-wrap"><table class="splits"><thead><tr><th>Teste</th><th>Lesionado</th><th>Saudável</th><th>LSI</th></tr></thead><tbody>${LSIT.map(([n],i)=>`<tr><td>${n}</td><td><input id="ls-a${i}" type="number" step="0.1" min="0" aria-label="${n}, lado lesionado" style="max-width:7rem"></td><td><input id="ls-b${i}" type="number" step="0.1" min="0" aria-label="${n}, lado saudável" style="max-width:7rem"></td><td id="ls-r${i}"></td></tr>`).join('')}</tbody></table></div>
  <div class="verdict" id="ls-v"></div>
  <p class="note">LSI = lado lesionado ÷ lado saudável × 100 (no teste cronometrado, o inverso). Muitos protocolos de retorno ao esporte usam LSI de 90% ou mais em todos os testes como um dos critérios. A decisão de alta é da equipe de saúde; este cálculo apoia o acompanhamento após a alta da fisioterapia.</p>`,
 init(el){
  LSIT.forEach((t,i)=>{byId('ls-a'+i).value=LSIEX[i][0];byId('ls-b'+i).value=LSIEX[i][1]});
  const c=()=>{let n=0,pass=0;
    LSIT.forEach(([nm,inv],i)=>{const a=num('ls-a'+i),b=num('ls-b'+i);if(!a||!b){byId('ls-r'+i).textContent='–';return}
      const l=inv?b/a*100:a/b*100;n++;if(l>=90)pass++;
      byId('ls-r'+i).innerHTML=`<span class="pill ${l>=90?'ok':l>=80?'warn':'bad'}">${Math.round(l)}%</span>`});
    const v=byId('ls-v');v.className='verdict '+(n&&pass===n?'ok':pass>=n/2?'warn':'bad');
    v.innerHTML=n?`<b>${pass} de ${n} testes com LSI ≥ 90%</b><span class="muted">${pass===n?'Simetria dentro do critério em todos os testes.':'Ainda há assimetria. Priorize o lado lesionado nos testes abaixo de 90%.'}</span>`:'<b>Preencha os testes</b>'};
  on(el,'input',()=>{byId('ls-ex').hidden=true;c()});c();
 }};

const QS=[['sono','Qualidade do sono','1 = péssima · 5 = ótima',1],['energia','Energia','1 = sem energia · 5 = muita',1],['dorm','Dor muscular','1 = nenhuma · 5 = muita',-1],['estresse','Estresse','1 = tranquilo · 5 = muito',-1],['humor','Humor','1 = ruim · 5 = ótimo',1]];
T.prontidao={html:G(
  QS.map(([k,n,h])=>`<div class="q"><span>${n}</span><div class="seg" data-q="${k}" role="group" aria-label="${n}">${[1,2,3,4,5].map(v=>`<button type="button" data-v="${v}" aria-pressed="${v===3}">${v}</button>`).join('')}</div><small>${h}</small></div>`).join('')+
  `<div class="row2">${F('pr-h','Horas de sono','type="number" min="0" max="14" step="0.5" value="7"')}${F('pr-d','Dor em articulação (0–10)','type="number" min="0" max="10" value="0"')}</div>`,
  `<p class="eyebrow">Prontidão de hoje</p><p class="big" id="pr-s"></p><div class="verdict" id="pr-v"></div>
   <div class="actions"><button class="btn ghost" type="button" id="pr-save">Registrar o dia</button></div><p class="hint" id="pr-msg"></p>
   <p class="sec-t">Últimos registros</p><div class="daybars" id="pr-hist"></div><div class="daybars-l" id="pr-hl"></div>`),
 init(el){
  const ans={sono:3,energia:3,dorm:3,estresse:3,humor:3};let score=0;
  el.querySelectorAll('.seg').forEach(g=>g.querySelectorAll('button').forEach(b=>b.onclick=()=>{ans[g.dataset.q]=+b.dataset.v;g.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b));c()}));
  const c=()=>{const avg=QS.reduce((a,[k,,,d])=>a+(d>0?ans[k]:6-ans[k]),0)/QS.length;
    score=Math.round((avg-1)/4*100);const h=num('pr-h'),dor=num('pr-d');if(h<6)score-=10;score=Math.max(0,Math.min(100,score));
    let lvl=score>=70?'ok':score>=45?'warn':'bad';if(dor>=7)lvl='bad';else if(dor>=4&&lvl==='ok')lvl='warn';
    const txt={ok:['Treine como planejado','Corpo recuperado. Siga o treino do dia.'],warn:['Ajuste o treino','Reduza o volume ou a intensidade em cerca de 20%. Mantenha a técnica e evite buscar recordes hoje.'],bad:['Treino leve hoje','Prefira mobilidade, técnica com carga leve ou descanso ativo.']}[lvl];
    byId('pr-s').innerHTML=big(score,'/ 100');const v=byId('pr-v');v.className='verdict '+lvl;
    v.innerHTML=`<b>${txt[0]}</b><span class="muted">${txt[1]}${dor>=4?' Com dor articular, evite os movimentos que doem e avise seu treinador ou fisioterapeuta.':''}</span>`};
  const hist=()=>{const hs=Me.get('ready',[]).slice(-14);byId('pr-hist').innerHTML=hs.length?hs.map(x=>`<i style="height:${Math.max(4,x.s)}%;background:${x.s>=70?'var(--ok)':x.s>=45?'var(--accent)':'var(--bad)'}" title="${x.d}: ${x.s}"></i>`).join(''):'';byId('pr-hl').innerHTML=hs.length?`<span>${hs[0].d.split('-').reverse().slice(0,2).join('/')}</span><span>${hs.at(-1).d.split('-').reverse().slice(0,2).join('/')}</span>`:'<span>Nenhum registro ainda. Registre o dia para acompanhar a evolução.</span>'};
  byId('pr-save').onclick=()=>{const hs=Me.get('ready',[]).filter(x=>x.d!==today());hs.push({d:today(),s:score});Me.set('ready',hs.slice(-60));byId('pr-msg').textContent='Dia registrado. '+Me.where();hist()};
  on(el,'input',c);c();hist();this.refresh=hist;
 }};

const PSE=[[0,'0 · Repouso'],[1,'1 · Muito, muito leve'],[2,'2 · Leve'],[3,'3 · Moderado'],[4,'4 · Um pouco pesado'],[5,'5 · Pesado'],[6,'6'],[7,'7 · Muito pesado'],[8,'8'],[9,'9'],[10,'10 · Máximo']];
T.carga={html:G(
  `<p class="sec-t">Registrar treino</p>${F('cg-d','Data',`type="date" value="${today()}"`)}<div class="row2">${F('cg-m','Duração (min)','type="number" min="1" value="60"')}${S('cg-p','Esforço da sessão (PSE)',PSE,6)}</div>
   <p class="hint">Responda uns 30 minutos depois do treino: quão pesado foi o treino como um todo?</p>
   <div class="actions"><button class="btn" type="button" id="cg-add">Adicionar</button></div><p class="hint" id="cg-msg"></p>`,
  `<div id="cg-empty"><p class="muted">Nenhum treino registrado ainda. Adicione os treinos de cada dia ou veja como funciona com um exemplo.</p><div class="actions"><button class="btn ghost" type="button" id="cg-ex">Ver com exemplo</button></div></div>
   <div id="cg-full" hidden><p class="eyebrow">Relação aguda:crônica (ACWR)</p><p class="big" id="cg-r"></p><div class="verdict" id="cg-v"></div>
   <p class="sec-t">Carga por dia, últimos 28 dias</p><div class="daybars" id="cg-bars"></div><div class="daybars-l"><span>28 dias atrás</span><span>Hoje</span></div>
   <ul class="list" id="cg-l" style="margin-top:1.2rem"></ul><div class="actions"><button class="btn ghost sm" type="button" id="cg-clr">Apagar todos os registros</button></div></div>
   <p class="note">Carga da sessão = minutos × PSE. Aguda = soma dos últimos 7 dias. Crônica = média semanal dos últimos 28 dias. Entre 0,8 e 1,3 é a faixa considerada segura. Acima de 1,5 a carga subiu rápido demais.</p>`),
 init(el){
  const day=s=>new Date(s+'T12:00:00');
  const render=()=>{const ss=Me.get('sessions',[]);byId('cg-empty').hidden=!!ss.length;byId('cg-full').hidden=!ss.length;if(!ss.length)return;
    const now=day(today()),age=s=>Math.round((now-day(s.d))/864e5);
    const ac=ss.filter(s=>age(s)>=0&&age(s)<7).reduce((a,s)=>a+s.m*s.p,0),cr=ss.filter(s=>age(s)>=0&&age(s)<28).reduce((a,s)=>a+s.m*s.p,0)/4;
    const r=cr?ac/cr:0,first=Math.max(...ss.map(age));
    byId('cg-r').innerHTML=big(r.toFixed(2).replace('.',','),'ACWR');
    const lvl=r>1.5?'bad':r>1.3||r<.8?'warn':'ok';const v=byId('cg-v');v.className='verdict '+lvl;
    v.innerHTML=`<b>${r>1.5?'Pico de carga':r>1.3?'Atenção':r<.8?'Carga abaixo do habitual':'Faixa segura'}</b><span class="muted">Semana atual ${Math.round(ac).toLocaleString('pt-BR')} UA · média ${Math.round(cr).toLocaleString('pt-BR')} UA/semana.${first<21?' Com menos de 3 semanas de registros, o índice ainda não é confiável.':''}</span>`;
    const daily=Array(28).fill(0);ss.forEach(s=>{const a=age(s);if(a>=0&&a<28)daily[27-a]+=s.m*s.p});const mx=Math.max(1,...daily);
    byId('cg-bars').innerHTML=daily.map((x,i)=>`<i class="${i>=21?'wk':''}" style="height:${x/mx*100}%" title="${x} UA"></i>`).join('');
    byId('cg-l').innerHTML=ss.slice().sort((a,b)=>b.d.localeCompare(a.d)).slice(0,8).map(s=>`<li><span>${s.d.split('-').reverse().join('/')} · ${s.m} min · PSE ${s.p}</span><span><b class="num">${s.m*s.p} UA</b> <button class="x" type="button" data-del="${s.id}" aria-label="Apagar registro">×</button></span></li>`).join('');
    byId('cg-l').querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{Me.set('sessions',Me.get('sessions',[]).filter(s=>s.id!==b.dataset.del));render()})};
  byId('cg-add').onclick=()=>{const d=val('cg-d')||today(),m=Math.round(num('cg-m')),p=+val('cg-p');if(!m){byId('cg-msg').textContent='Informe a duração em minutos.';return}
    const ss=Me.get('sessions',[]);ss.push({id:Date.now().toString(36),d,m,p});Me.set('sessions',ss.slice(-300));byId('cg-msg').textContent='Treino adicionado. '+Me.where();render()};
  byId('cg-ex').onclick=()=>{const ss=[],now=day(today());for(let a=27;a>=0;a--){if([2,6].includes(a%7))continue;const d=new Date(now-a*864e5),ds=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');ss.push({id:'ex'+a,d:ds,m:a<7?75:55,p:a<7?8:6,ex:1})}Me.set('sessions',ss);render();byId('cg-msg').textContent='Exemplo carregado: a última semana teve um pico de carga. Apague para começar os seus registros.'};
  let arm=null;byId('cg-clr').onclick=e=>{const b=e.currentTarget;if(arm){clearTimeout(arm);arm=null;Me.set('sessions',[]);b.textContent='Apagar todos os registros';render();return}b.textContent='Toque de novo para confirmar';arm=setTimeout(()=>{arm=null;b.textContent='Apagar todos os registros'},4000)};
  render();this.refresh=render;
 }};

const MOB={
 'Tornozelo':[['Joelho à parede','2 × 10 cada lado','Pé a um palmo da parede. Leve o joelho até a parede sem tirar o calcanhar do chão.'],['Panturrilha no degrau','2 × 30 s cada lado','Calcanhar abaixo do degrau. Faça com o joelho estendido e depois flexionado.'],['Agachamento profundo com apoio','3 × 30 s','Segure em algo à frente, peso nos calcanhares e tronco alto.']],
 'Quadril':[['90/90 com rotação','2 × 8 cada lado','Sentado com as pernas em 90°, gire os joelhos para o outro lado sem usar as mãos.'],['Alongamento do flexor do quadril','2 × 45 s cada lado','Joelho de trás apoiado, contraia o glúteo e leve o quadril à frente.'],['Rotação de quadril em quatro apoios','2 × 5 cada direção','Desenhe o maior círculo possível com o joelho, sem mexer a coluna.']],
 'Coluna torácica':[['Rotação em quatro apoios','2 × 8 cada lado','Mão na nuca, gire o cotovelo em direção ao teto acompanhando com o olhar.'],['Extensão no rolo','2 × 10','Rolo na altura das escápulas, mãos na nuca, estenda sobre ele sem arquear a lombar.'],['Livro aberto','2 × 8 cada lado','Deitado de lado com joelhos dobrados, abra o braço de cima até o outro lado.']],
 'Ombro':[['Deslizamento na parede','2 × 10','Costas e braços na parede, deslize os braços para cima sem perder o contato.'],['Rotação externa com elástico','2 × 15 cada lado','Cotovelo junto ao corpo, gire o antebraço para fora devagar.'],['Pendurar na barra','3 × 20–30 s','Pegada na largura dos ombros, deixe o corpo relaxar e os ombros subirem.']],
 'Punho':[['Flexão e extensão em quatro apoios','2 × 10','Mãos no chão, balance o corpo à frente e atrás com os braços estendidos.'],['Alongamento dos flexores','2 × 30 s','Em quatro apoios, dedos apontando para os joelhos, leve o quadril para trás.'],['Front rack com barra leve','3 × 20 s','Segure a posição de front rack com os cotovelos altos.']],
 'Lombar e core':[['Gato-camelo','2 × 10','Em quatro apoios, alterne arredondar e estender a coluna, devagar.'],['Dead bug','2 × 8 cada lado','Lombar colada no chão, estenda braço e perna opostos.'],['Perdigueiro (bird dog)','2 × 8 cada lado','Em quatro apoios, estenda braço e perna opostos sem girar o quadril.']]
};
T.mobilidade={html:`<div class="chips" id="mb-c"></div><div class="mob-grid" id="mb-g"></div><p class="note">Sentiu dor durante algum exercício? Pare e fale com seu treinador ou fisioterapeuta. Vídeos de cada exercício em breve.</p>`,
 init(){
  let j='Tornozelo';
  const r=()=>{byId('mb-c').innerHTML=Object.keys(MOB).map(k=>`<button class="chip" type="button" data-j="${k}" aria-pressed="${k===j}">${k}</button>`).join('');
    byId('mb-c').querySelectorAll('.chip').forEach(b=>b.onclick=()=>{j=b.dataset.j;r()});
    byId('mb-g').innerHTML=MOB[j].map(([n,d,t])=>`<div class="mob"><b>${n}</b><span class="dose">${d}</span><p>${t}</p><span class="soon">Vídeo em breve</span></div>`).join('')};
  r();
 }};

/* ================= COMUNIDADE ================= */
const LIFTS=['Back squat','Front squat','Overhead squat','Levantamento terra','Supino','Shoulder press','Push press','Snatch','Clean','Jerk','Clean & Jerk'];
T.recordes={html:`<div class="panel-grid"><div>
  <p class="sec-t">Novo recorde</p>${S('rc-l','Levantamento',LIFTS,'Back squat')}${F('rc-k','Carga (kg)','type="number" min="1" step="0.5"')}
  <div class="actions"><button class="btn" type="button" id="rc-add">Salvar recorde</button></div>
  <p class="sec-t">Melhor prova Hyrox</p>${F('rc-hx','Tempo','inputmode="numeric" placeholder="h:mm:ss"')}
  <div class="actions"><button class="btn ghost" type="button" id="rc-hxs">Salvar tempo</button></div><p class="hint" id="rc-msg"></p>
 </div><div style="min-width:0">
  <p class="sec-t">Levantamentos</p><ul class="list" id="rc-lifts"></ul>
  <p class="sec-t">Benchmarks</p><ul class="list" id="rc-wods"></ul>
  <p class="sec-t">Hyrox</p><ul class="list" id="rc-hyrox"></ul>
 </div></div>`,
 init(){
  const r=()=>{const prs=Me.get('prs',{});const ks=Object.keys(prs).sort((a,b)=>LIFTS.indexOf(a)-LIFTS.indexOf(b));
    byId('rc-lifts').innerHTML=ks.length?ks.map(k=>`<li><span>${esc(k)}<span class="rank-box">${prs[k].at?prs[k].at.split('-').reverse().join('/'):''}</span></span><span><b class="num">${k1(prs[k].kg)} kg</b> <span class="muted num">${lb(prs[k].kg)} lb</span> <button class="x" type="button" data-rm="${esc(k)}" aria-label="Apagar recorde de ${esc(k)}">×</button></span></li>`).join(''):'<li><span class="muted">Nenhum levantamento salvo. Use o formulário ou o botão "Salvar em Meus recordes" na calculadora de 1RM.</span></li>';
    byId('rc-lifts').querySelectorAll('[data-rm]').forEach(b=>b.onclick=()=>{const p={...Me.get('prs',{})};delete p[b.dataset.rm];Me.set('prs',p);r()});
    const ws=typeof mine==='object'?Object.entries(mine).filter(([id])=>wodById(id)):[];
    byId('rc-wods').innerHTML=ws.length?ws.map(([id,e])=>{const w=wodById(id);return `<li><span>${w.n}</span><span><b class="num">${show(w,e)}</b> <span class="pill ${e.rx?'rx':''}">${e.rx?'RX':'Escalado'}</span></span></li>`}).join(''):'<li><span class="muted">Nenhum benchmark registrado. Faça um em Girls & Heroes.</span></li>';
    const hx=Me.get('hyroxPR',null);byId('rc-hyrox').innerHTML=hx?`<li><span>Melhor tempo<span class="rank-box">${hx.at.split('-').reverse().join('/')}</span></span><b class="num">${hms(hx.s)}</b></li>`:'<li><span class="muted">Nenhum tempo salvo.</span></li>'};
  byId('rc-add').onclick=()=>{const kg=num('rc-k');if(!kg){byId('rc-msg').textContent='Informe a carga.';return}const p={...Me.get('prs',{})};p[val('rc-l')]={kg,at:today()};Me.set('prs',p);byId('rc-msg').textContent='Recorde salvo. '+Me.where();r()};
  byId('rc-hxs').onclick=()=>{const s=parseT(val('rc-hx'));if(isNaN(s)||s<1800){byId('rc-msg').textContent='Informe o tempo como h:mm:ss, ex.: 1:28:40.';return}Me.set('hyroxPR',{s,at:today()});byId('rc-msg').textContent='Tempo salvo. '+Me.where();r()};
  r();this.refresh=r;
 }};

/*PADRAO_JS*/

/* ================= ligações com as ferramentas existentes ================= */
byId('rm-save')?.addEventListener('click',()=>{const ex=byId('rm-ex').value,kg=parseFloat(byId('rm-out').textContent.replace(/\./g,'').replace(',','.'));if(!kg)return;const p={...Me.get('prs',{})};p[ex]={kg,at:today()};Me.set('prs',p);byId('rm-saved').textContent=`${ex}: ${k1(kg)} kg salvo. `+Me.where()});
byId('wd-share')?.addEventListener('click',()=>{const r=window.lastWod;if(!r)return;const cat={girls:'Girl',heroes:'Hero',desafio:'Desafio do mês'}[Object.keys(W).find(k=>W[k].includes(r.w))]||'';shareCard({kicker:`${cat} · ${TL[r.w.t]}`,title:r.w.n,result:show(r.w,r.e),sub:`${r.e.rx?'RX':'Escalado'} · ${new Date().toLocaleDateString('pt-BR')}`})});

/* ================= início ================= */
byId('tool-back').onclick=()=>closeTool();
window.addEventListener('hashchange',fromHash);
renderHub();
if(location.hash.startsWith('#f-'))fromHash();
})();

/* ===== Referências dos benchmarks: níveis (Mangine et al., 2018) + atletas ===== */
(()=>{
const P=[90,80,70,60,50,40,30,20,10];
const NORM={ // segundos, colunas 90º→10º percentil (Tabela de percentis, atletas individuais)
 fran:{m:[114,166,195,223,250,277,306,334,386],f:[98,187,236,284,331,377,425,474,563]},
 grace:{m:[64,108,133,157,180,203,227,252,296],f:[89,136,163,188,213,238,263,290,337]}
};
const ATH=[ // tempos informados pelo atleta no perfil oficial do CrossFit Games (consulta: nov/2026)
 {n:'James Sprague',p:'EUA',g:'Campeão do CrossFit Games 2026',t:{fran:130,grace:65,helen:422}},
 {n:'Guilherme Malheiros',p:'Brasil',g:'9º no CrossFit Games 2026',t:{fran:146,grace:146}},
 {n:'Kalyan Souza',p:'Brasil',g:'23º no CrossFit Games 2026',t:{fran:142,grace:119,helen:454}}
];
const mm=s=>Math.floor(s/60)+':'+String(Math.round(s%60)).padStart(2,'0');
function pct(id,sex,sec){const v=NORM[id][sex];if(sec<=v[0])return 91;if(sec>=v[8])return 9;for(let i=0;i<8;i++){if(sec>=v[i]&&sec<=v[i+1])return P[i]-(sec-v[i])/(v[i+1]-v[i])*10}return 50}
const level=p=>p>=90?'Top 10%':p>=70?'Top 30%':p>=40?'Top 60%':'Abaixo do top 60%';
let sex='m';try{sex=localStorage.getItem('dm-sex')||'m'}catch(e){}
function renderRefs(){
  const box=document.getElementById('wd-refs');if(!box)return;
  const id=typeof wod!=='undefined'&&wod.id;if(!NORM[id]){box.innerHTML='';box.hidden=true;return}
  box.hidden=false;const v=NORM[id][sex],my=typeof mine==='object'&&mine[id];
  const ath=ATH.filter(a=>a.t[id]!=null);
  let me='';
  if(my&&my.rx&&typeof my.v==='number'){const p=pct(id,sex,my.v);me=`<div class="verdict ${p>=70?'ok':p>=40?'warn':''}"><b>Seu melhor: ${mm(my.v)} · ${level(p)}</b><span class="muted">${p>90?'Entre os 10% mais rápidos':p<10?'Abaixo dos 10% mais lentos':'Mais rápido que '+Math.round(p)+'%'} ${sex==='m'?'dos homens':'das mulheres'} que registraram o ${wod.n} (versão RX).</span></div>`}
  else if(my)me=`<p class="hint">Os níveis valem para a versão RX. Registre um resultado RX para ver o seu nível.</p>`;
  else me=`<p class="hint">Registre um resultado RX para ver em que nível você está.</p>`;
  const lo=v[0]*0.8,hi=v[8]*1.1,x=s=>Math.max(0,Math.min(100,(s-lo)/(hi-lo)*100));
  box.innerHTML=`<div class="sec-h" style="display:flex;justify-content:space-between;align-items:baseline;gap:1rem;flex-wrap:wrap"><h3>Referências</h3>
   <div class="chips"><button class="chip" type="button" data-rsex="m" aria-pressed="${sex==='m'}">Masculino</button><button class="chip" type="button" data-rsex="f" aria-pressed="${sex==='f'}">Feminino</button></div></div>
   ${me}
   <div class="lvl-bar" aria-hidden="true"><i class="z1" style="left:${x(v[0])}%;width:${x(v[2])-x(v[0])}%"></i><i class="z2" style="left:${x(v[2])}%;width:${x(v[5])-x(v[2])}%"></i><i class="z3" style="left:${x(v[5])}%;width:${100-x(v[5])}%"></i><i class="z0" style="left:0;width:${x(v[0])}%"></i>
    ${my&&my.rx?`<b class="me" style="left:${x(my.v)}%"></b>`:''}</div>
   <div class="lvl-l"><span>mais rápido</span><span>mais lento</span></div>
   <table class="splits" style="margin-top:.6rem"><thead><tr><th>Posição entre quem registrou</th><th>Tempo RX</th></tr></thead><tbody>
    <tr><td><span class="pill ok">Top 10%</span></td><td class="num">até ${mm(v[0])}</td></tr>
    <tr><td><span class="pill rx">Top 30%</span></td><td class="num">até ${mm(v[2])}</td></tr>
    <tr><td><span class="pill warn">Top 60%</span></td><td class="num">até ${mm(v[5])}</td></tr>
    <tr><td><span class="pill">Demais</span></td><td class="num">acima de ${mm(v[5])}</td></tr></tbody></table>
   ${ath.length?`<p class="sec-t">Atletas de elite (masculino)</p><p class="hint" style="margin:-.3rem 0 .4rem">Tempos informados pelos próprios atletas no perfil oficial, que muitas vezes não é atualizado. Por isso, nem sempre batem com a tabela acima.</p><ul class="list">${ath.map(a=>`<li><span>${a.n} · ${a.p}<span class="rank-box">${a.g}</span></span><b class="num">${mm(a.t[id])}</b></li>`).join('')}</ul>`:''}
   <p class="note">Tabela: Mangine e colegas (2018), <i>Sports Medicine – Open</i>, com 10.000 perfis do CrossFit Games. Os tempos são informados pelas próprias pessoas, sem conferência oficial, então use como referência aproximada. Atletas: perfil oficial do CrossFit Games, consulta em novembro de 2026.</p>`;
  box.querySelectorAll('[data-rsex]').forEach(b=>b.onclick=()=>{sex=b.dataset.rsex;try{localStorage.setItem('dm-sex',sex)}catch(e){}renderRefs()});
}
if(typeof pick==='function'){const _p=pick;pick=function(w){_p(w);renderRefs()}}
if(typeof renderRank==='function'){const _r=renderRank;renderRank=async function(){const r=await _r.apply(this,arguments);renderRefs();return r}}
renderRefs();
})();
