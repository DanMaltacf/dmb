/* ================= ATLETA: evolução das cargas, carga de treino, prontidão, corpo, suor e provas ================= */
const atN=v=>parseFloat(String(v??'').replace(',','.'))||0;
const atK=v=>Math.round(v).toLocaleString('pt-BR');
const at1=v=>(Math.round(v*10)/10).toLocaleString('pt-BR');
const atDia=d=>{d=new Date(d);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const atFmt=k=>new Date(k+'T12:00:00').toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'});
const atFmtL=k=>new Date(k+'T12:00:00').toLocaleDateString('pt-BR',{day:'numeric',month:'short',year:'numeric'});
const atId=()=>Math.random().toString(36).slice(2,9);
const atDias=(a,b)=>Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5);

/* ---------- armazenamento: aparelho + área privada da conta ---------- */
const AT={d:{},db:null,uid:null,t:null,
  load(){try{this.d=JSON.parse(localStorage.getItem('dm-atleta')||'null')||{}}catch(e){this.d={}}},
  save(){this.d.atualizado=new Date().toISOString();try{localStorage.setItem('dm-atleta',JSON.stringify(this.d))}catch(e){}
    if(!this.db||!this.uid)return;clearTimeout(this.t);this.t=setTimeout(()=>this.flush(),900)},
  flush(){if(!this.db||!this.uid||!this.t&&this.t!==0)return;clearTimeout(this.t);this.t=null;try{this.db.doc('data/users/'+this.uid+'/atleta').set({json:JSON.stringify(this.d),t:new Date().toISOString()}).catch(()=>{})}catch(e){}},
  async connect(on){if(typeof db==='undefined'||!db||!uid||this.db)return;this.db=db;this.uid=uid;
    try{const s=await db.doc('data/users/'+uid+'/atleta').get();const r=s.exists?JSON.parse(s.data().json||'null'):null;
      if(r&&(r.atualizado||'')>(this.d.atualizado||'')){this.d=r;try{localStorage.setItem('dm-atleta',JSON.stringify(r))}catch(e){}on&&on()}
      else if(this.d.atualizado){this.t=0;this.flush()}}catch(e){this.db=null}},
  where(){return this.db?'Salvo na sua conta (só você vê).':'Salvo neste aparelho.'}};
AT.load();
addEventListener('pagehide',()=>AT.flush());document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')AT.flush()});
document.addEventListener('dm-db',()=>AT.connect(()=>{try{refresh()}catch(e){}}));
// liga à conta também quando uma ferramenta abre (o aviso 'dm-db' pode ter chegado antes)
const atConn=()=>{if(typeof db!=='undefined'&&db&&typeof uid!=='undefined'&&uid&&!AT.db)AT.connect(()=>{try{refresh()}catch(e){}})};

/* ---------- histórico da Minha planilha: séries, 1RM estimado e recordes ---------- */
const atRepsN=r=>{r=String(r||'').toLowerCase();if(/m[aá]x/.test(r))return 0;if(/\+/.test(r))return r.split('+').reduce((a,x)=>a+(parseInt(x)||0),0);const m=r.match(/\d+/);return m?+m[0]:0};
const atPlanoReps=it=>{const gs=it.grupos&&it.grupos.length?it.grupos:[{series:it.series,reps:it.reps}];return gs.flatMap(g=>Array.from({length:Math.max(1,Math.min(12,parseInt(g.series)||1))},()=>g.reps))};
const atKgN=v=>atN(String(v||'').replace(/[^\d.,]/g,''));
// Epley até 12 repetições
const atE1=(kg,reps)=>reps>=1&&reps<=12?kg*(1+(reps-1)/30):null;
const atChave=n=>plKey(String(n||'').replace(/\(.*?\)/g,'')).replace(/\*+/g,'').trim();
function atSeries(){const L=(typeof PL!=='undefined'&&PL.d&&PL.d.log)||[];const itens={};((PL.d&&PL.d.treinos)||[]).forEach(t=>t.itens.forEach(i=>{if(i.tipo==='ex')itens[i.id]=i}));
  const out=[];L.forEach(l=>Object.entries(l.sets||{}).forEach(([iid,arr])=>{const it=itens[iid],nome=(l.nomes&&l.nomes[iid])||(it&&it.nome);if(!nome||!Array.isArray(arr))return;
    const pr=it?atPlanoReps(it):[];arr.forEach((x,k)=>{if(!x||!x.ok)return;const kg=atKgN(x.kg);if(!kg)return;const reps=x.r!=null?atRepsN(x.r):atRepsN(pr[k]);
      out.push({ex:nome,ch:atChave(nome),data:l.data,dia:atDia(l.data),log:l.id||l.data,kg,reps,e1:atE1(kg,reps)})})}));
  return out}
function atPorEx(){const m={};atSeries().forEach(s=>{const e=m[s.ch]=m[s.ch]||{nome:s.ex,ch:s.ch,ses:{},best:null};const d=e.ses[s.log]=e.ses[s.log]||{dia:s.dia,top:0,e1:0,reps:0,vol:0};
    d.vol+=s.kg*(s.reps||1);if(s.kg>d.top||(s.kg===d.top&&s.reps>d.reps)){d.top=s.kg;d.reps=s.reps}if(s.e1&&s.e1>d.e1)d.e1=s.e1});
  Object.values(m).forEach(e=>{e.lista=Object.values(e.ses).sort((a,b)=>a.dia<b.dia?-1:1);e.best=e.lista.reduce((a,d)=>Math.max(a,d.e1||0),0);e.topMax=e.lista.reduce((a,d)=>Math.max(a,d.top),0)});
  return Object.values(m).sort((a,b)=>b.lista.length-a.lista.length)}
// recordes batidos no treino que acabou de ser salvo (comparado com o histórico anterior)
function atPRsDoLog(log){const prev=atSeries().filter(s=>s.log!==(log.id||log.data));const melhor={};prev.forEach(s=>{if(s.e1)melhor[s.ch]=Math.max(melhor[s.ch]||0,s.e1)});
  const novos={};atSeries().filter(s=>s.log===(log.id||log.data)&&s.e1).forEach(s=>{if(melhor[s.ch]&&s.e1>melhor[s.ch]+.4&&(!novos[s.ch]||s.e1>novos[s.ch].e1))novos[s.ch]={ex:s.ex,e1:s.e1,kg:s.kg,reps:s.reps,antes:melhor[s.ch]}});
  return Object.values(novos)}
// nome do exercício → levantamento de "Meus recordes"
const AT_LIFT=[[/front squat|agachamento frontal/,'Front squat'],[/overhead squat/,'Overhead squat'],[/back squat|agachamento( livre)?$|^agachamento livre/,'Back squat'],[/deadlift|levantamento terra/,'Levantamento terra'],[/bench press|supino( reto)?$/,'Supino'],[/push press/,'Push press'],[/shoulder press|desenvolvimento militar|strict press/,'Shoulder press'],[/^c&j$|clean & jerk|clean and jerk/,'Clean & Jerk'],[/^snatch$|^squat snatch$|arranco/,'Snatch'],[/^clean$|^squat clean$/,'Clean'],[/^(split |push )?jerk$/,'Jerk']];
const atLift=ch=>{const x=AT_LIFT.find(([re])=>re.test(ch));return x?x[1]:null};

/* ---------- carga de treino (RPE da sessão × minutos) ---------- */
const AT_RPE=[[1,'Muito leve'],[2,'Leve'],[3,'Moderado'],[4,'Um pouco forte'],[5,'Forte'],[6,'Forte+'],[7,'Muito forte'],[8,'Muito forte+'],[9,'Quase máximo'],[10,'Máximo']];
const atRpeMet=met=>met>=8?7:met>=6?5:3;
function atSessoes(){const out=[];
  ((typeof PL!=='undefined'&&PL.d&&PL.d.log)||[]).forEach(l=>{if(l.rpe&&l.min)out.push({dia:atDia(l.data),nome:l.nome||'Treino',rpe:+l.rpe,min:+l.min,ua:l.rpe*l.min,origem:'planilha'})});
  Object.entries((typeof MD!=='undefined'&&MD.d&&MD.d.dias)||{}).forEach(([k,d])=>(d.ativ||[]).forEach(a=>{const rpe=a.rpe||atRpeMet(a.met||6);out.push({dia:k,nome:a.nome,rpe,min:+a.min,ua:rpe*a.min,origem:'meudia'})}));
  (AT.d.sessoes||[]).forEach(s=>out.push({dia:s.dia,nome:s.nome,rpe:+s.rpe,min:+s.min,ua:s.rpe*s.min,origem:'manual',id:s.id}));
  return out.sort((a,b)=>a.dia<b.dia?1:-1)}
function atCarga(ref){ref=ref||mdHoje();const ss=atSessoes(),soma=(a,b)=>ss.filter(s=>s.dia>mdData(ref,-a)&&s.dia<=mdData(ref,-b)).reduce((x,s)=>x+s.ua,0);
  const aguda=soma(7,0),cron=soma(28,0)/4,primeiro=ss.length?ss[ss.length-1].dia:null,diasDados=primeiro?atDias(primeiro,ref)+1:0;
  const daily=Array.from({length:7},(_,i)=>ss.filter(s=>s.dia===mdData(ref,-i)).reduce((x,s)=>x+s.ua,0));
  const media=daily.reduce((a,b)=>a+b,0)/7,dp=Math.sqrt(daily.reduce((a,b)=>a+(b-media)**2,0)/7),monot=dp?media/dp:0;
  const acwr=cron&&diasDados>=21?aguda/cron:null;
  const zona=acwr==null?null:acwr>1.5?['alto','Carga subiu rápido demais: risco de lesão maior. Segure a intensidade e o volume nesta semana.']:acwr>1.3?['atencao','Carga acima do habitual. Dá para manter, mas sem aumentar mais.']:acwr>=.8?['ok','Carga na faixa ideal: o corpo está acostumado com esse volume.']:['baixo','Carga abaixo do habitual: bom para recuperar; por muito tempo, perde condicionamento.'];
  return {aguda,cron,acwr,zona,monot,diasDados,semanas:Array.from({length:8},(_,i)=>({fim:mdData(ref,-7*i),ua:soma(7*(i+1),7*i)})).reverse(),ss}}

/* ---------- prontidão (check-in) ---------- */
const AT_PQ=[['en','Energia',['Esgotado','Baixa','Normal','Boa','Ótima']],['dor','Dor muscular',['Nenhuma','Leve','Moderada','Forte','Muito forte']],['est','Estresse',['Nenhum','Baixo','Moderado','Alto','Muito alto']],['hum','Humor',['Péssimo','Ruim','Normal','Bom','Ótimo']]];
function atProntidao(k){const d=(MD.d.dias||{})[k||mdHoje()]||{},p=d.pr;if(!p||AT_PQ.some(([c])=>!p[c]))return null;
  let h=null;if(d.sono&&d.sono.d&&d.sono.a){let a=mdMin(d.sono.a)-mdMin(d.sono.d);if(a<=0)a+=1440;h=a/60}
  const sono=h!=null?(h>=8?5:h>=7?4:h>=6?3:h>=5?2:1):(p.sq||3);
  const v=[sono,p.en,6-p.dor,6-p.est,p.hum],sc=Math.round((v.reduce((a,b)=>a+b,0)/5-1)/4*100);
  const c=atCarga(k);let txt=sc>=75?'Pronto para treinar forte.':sc>=50?'Treino normal: dá para treinar, sem buscar recorde hoje.':'Dia de pegar leve: técnica, mobilidade ou aeróbico leve.';
  if(c.zona&&c.zona[0]==='alto'&&sc<75)txt+=' Sua carga da semana também está alta.';
  return {sc,txt,h,faixa:sc>=75?'ok':sc>=50?'atencao':'alto'}}
function atCheckinHTML(k,aberto){const d=(MD.d.dias||{})[k]||{},p=d.pr||{},r=atProntidao(k);
  if(r&&!aberto)return `<div class="md-row at-pr"><span class="at-sc ${r.faixa}">${r.sc}</span><div class="md-rt"><b>Prontidão</b><span>${esc(r.txt)}</span></div><button type="button" class="md-x" data-prop="1" aria-label="Refazer o check-in">✎</button></div>`;
  const temSono=d.sono&&d.sono.d&&d.sono.a;
  return `<div class="md-row at-pr at-prf"><div class="md-rt"><b>Check-in de prontidão</b><span>Como você está hoje? Leva 15 segundos.</span></div>
    ${(temSono?[]:[['sq','Sono (qualidade)',['Péssimo','Ruim','Normal','Bom','Ótimo']]]).concat(AT_PQ).map(([c,n,ls])=>`<div class="at-q"><span>${n}</span><div class="at-q5">${ls.map((l,i)=>`<button type="button" data-pq="${c}:${i+1}" aria-pressed="${p[c]===i+1}" title="${l}">${i+1}</button>`).join('')}</div><small>${p[c]?esc(ls[p[c]-1]):''}</small></div>`).join('')}</div>`}
function atCheckinBind(root,k,depois){root.querySelectorAll('[data-pq]').forEach(b=>b.onclick=()=>{const [c,v]=b.dataset.pq.split(':');MD.d.dias=MD.d.dias||{};const d=MD.d.dias[k]=MD.d.dias[k]||{};d.pr=d.pr||{};d.pr[c]=+v;MD.save();depois(!atProntidao(k))});
  root.querySelectorAll('[data-prop]').forEach(b=>b.onclick=()=>depois(true))}

/* ---------- gráfico simples (SVG) ---------- */
function atLinha(pts,{h=140,fmt=at1,cor='var(--accent)'}={}){if(pts.length<2)return '';const W=320,pad=30,xs=pts.map((_,i)=>pad+i*(W-2*pad)/(pts.length-1)),vs=pts.map(p=>p.v),mn=Math.min(...vs),mx=Math.max(...vs),rg=mx-mn||1;
  const y=v=>h-18-(v-mn)/rg*(h-40);const d=pts.map((p,i)=>`${i?'L':'M'}${xs[i].toFixed(1)},${y(p.v).toFixed(1)}`).join(' ');
  return `<svg class="at-ch" viewBox="0 0 ${W} ${h}" role="img" aria-label="Gráfico de ${pts.length} pontos, de ${fmt(pts[0].v)} a ${fmt(pts[pts.length-1].v)}"><path d="${d}" fill="none" stroke="${cor}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${pts.map((p,i)=>`<circle cx="${xs[i].toFixed(1)}" cy="${y(p.v).toFixed(1)}" r="3.2" fill="${cor}"/>`).join('')}
    <text x="${xs[0]}" y="${h-2}" class="lb">${esc(p0(pts[0].l))}</text><text x="${xs[xs.length-1]}" y="${h-2}" class="lb" text-anchor="end">${esc(p0(pts[pts.length-1].l))}</text>
    <text x="${W}" y="10" class="lb" text-anchor="end">máx. ${fmt(mx)}</text>${mn!==mx?`<text x="${W}" y="${h-24}" class="lb" text-anchor="end" dy="14">mín. ${fmt(mn)}</text>`:''}</svg>`}
const p0=s=>String(s||'');

/* ================= ferramenta: Evolução das cargas ================= */
T.evolucao={html:`<div class="md at" id="ev-root"></div>`,
 init(){atConn();const root=byId('ev-root');let sel=null;
  const lift=(e)=>{const l=atLift(e.ch);if(!l)return '';const prs=Me.get('prs',{}),cur=prs[l]&&prs[l].kg;const kg=Math.round(e.best);
    return cur&&cur>=kg?`<p class="hint">Em Meus recordes: ${l} ${at1(cur)} kg.</p>`:`<button type="button" class="md-comi" data-salvapr="${esc(l)}:${kg}">Salvar ${kg} kg como recorde de ${esc(l)}</button>`};
  function render(){const ex=atPorEx();
    if(!ex.length){root.innerHTML=`<div class="pl-drop"><b>Evolução das suas cargas</b><span>Aparece aqui conforme você treina pela Minha planilha: cada série marcada com a carga entra no histórico, com o 1RM estimado e os recordes batidos.</span><button class="btn" type="button" data-abre="planilha">Abrir a Minha planilha</button></div>`;bind();return}
    const e=sel&&ex.find(x=>x.ch===sel);
    if(e){const pts=e.lista.filter(d=>d.e1||d.top).map(d=>({v:d.e1||d.top,l:atFmt(d.dia)}));const temE1=e.lista.some(d=>d.e1);
      root.innerHTML=`<div class="md-top"><button class="md-ic" type="button" id="ev-back" aria-label="Voltar">‹</button><div class="md-date" style="text-align:left"><b>${esc(e.nome)}</b><span>${e.lista.length} treino${e.lista.length>1?'s':''} registrados</span></div></div>
        <div class="at-kpi"><div><span>${temE1?'Melhor 1RM estimado':'Maior carga'}</span><b class="num">${at1(temE1?e.best:e.topMax)} kg</b></div><div><span>Maior carga</span><b class="num">${at1(e.topMax)} kg</b></div></div>
        ${pts.length>1?`<div class="md-grp at-box">${atLinha(pts,{fmt:v=>at1(v)+' kg'})}<p class="hint" style="margin:.2rem 0 0">${temE1?'1RM estimado (fórmula de Epley) da melhor série de cada treino.':'Maior carga de cada treino.'}</p></div>`:`<p class="hint">O gráfico aparece a partir do segundo treino com este exercício.</p>`}
        ${lift(e)}
        <div class="md-grp">${e.lista.slice().reverse().map(d=>`<div class="md-row"><div class="md-rt"><b>${atFmtL(d.dia)}</b><span>Melhor série: ${at1(d.top)} kg${d.reps?' × '+d.reps:''} · volume ${atK(d.vol)} kg</span></div>${d.e1?`<b class="num md-kc">${at1(d.e1)} kg</b>`:''}</div>`).join('')}</div>`;
      bind();return}
    root.innerHTML=`<p class="hint" style="margin:0">Do seu histórico na Minha planilha. Toque num exercício para ver a evolução.</p>
      <div class="md-grp">${ex.map(e=>{const ult=e.lista[e.lista.length-1],ant=e.lista[e.lista.length-2],up=ant&&ult.e1&&ant.e1?ult.e1-ant.e1:null;
        return `<button type="button" class="md-row at-rowb" data-ev="${esc(e.ch)}"><div class="md-rt"><b>${esc(e.nome)}</b><span>${e.lista.length} treino${e.lista.length>1?'s':''} · última: ${at1(ult.top)} kg${ult.reps?' × '+ult.reps:''}</span></div><div class="at-r"><b class="num">${at1(e.best||e.topMax)} kg</b><small>${e.best?'1RM est.':'máx.'}${up!=null&&Math.abs(up)>=.5?` · <em class="${up>0?'up':'dn'}">${up>0?'▲':'▼'} ${at1(Math.abs(up))}</em>`:''}</small></div></button>`}).join('')}</div>
      <p class="note">O 1RM estimado usa a fórmula de Epley com as repetições da planilha (até 12 repetições). É uma referência, não um teste de carga máxima.</p>`;
    bind()}
  function bind(){root.querySelectorAll('[data-ev]').forEach(b=>b.onclick=()=>{sel=b.dataset.ev;render();scrollTo(0,byId('tool-bar').offsetTop)});
    const bk=byId('ev-back');if(bk)bk.onclick=()=>{sel=null;render()};
    root.querySelectorAll('[data-abre]').forEach(b=>b.onclick=()=>DMopenTool(b.dataset.abre));
    root.querySelectorAll('[data-salvapr]').forEach(b=>b.onclick=()=>{const [l,kg]=b.dataset.salvapr.split(':');const p={...Me.get('prs',{})};p[l]={kg:+kg,at:today()};Me.set('prs',p);render()})}
  render();this.refresh=()=>{atConn();render()}}};

/* ================= ferramenta: Carga de treino ================= */
T.carga={html:`<div class="md at" id="cg-root"></div>`,
 init(){atConn();const root=byId('cg-root');
  function render(){const c=atCarga(),mx=Math.max(1,...c.semanas.map(s=>s.ua));
    root.innerHTML=`<div class="at-kpi"><div><span>Carga dos últimos 7 dias</span><b class="num">${atK(c.aguda)}</b><small>UA</small></div><div><span>Média semanal (4 semanas)</span><b class="num">${atK(c.cron)}</b><small>UA</small></div></div>
      ${c.acwr!=null?`<div class="at-zona ${c.zona[0]}"><b>Relação aguda:crônica ${c.acwr.toFixed(2).replace('.',',')}</b><span>${esc(c.zona[1])}</span></div>`:`<p class="pl-nt">A comparação com o seu habitual aparece depois de 3 semanas de registros (faltam ${Math.max(0,21-c.diasDados)} dias).</p>`}
      <div class="md-grp at-box"><p class="md-h3" style="margin:0 0 .5rem">Carga por semana</p><div class="at-bars">${c.semanas.map((s,i)=>`<div><i style="height:${Math.round(s.ua/mx*100)}%" class="${i===7?'cur':''}"></i><span>${atFmt(mdData(s.fim,-6))}</span></div>`).join('')}</div>
        ${c.monot>2?`<p class="hint">Treinos muito parecidos todo dia (monotonia ${c.monot.toFixed(1).replace('.',',')}): alterne dias fortes e leves.</p>`:''}</div>
      <div class="md-box"><p class="md-h3" style="margin:0">Registrar outro treino</p><div class="md-qr"><label><span>Treino</span><input id="cg-n" placeholder="ex.: WOD, corrida, jiu-jitsu"></label><label><span>Minutos</span><input id="cg-m" inputmode="numeric" placeholder="60"></label></div>
        <label><span>Esforço (RPE)</span><select id="cg-r">${AT_RPE.map(([v,n])=>`<option value="${v}"${v===6?' selected':''}>${v} · ${n}</option>`).join('')}</select></label><button type="button" class="md-comi" id="cg-ok">Registrar</button><p class="hint" id="cg-msg"></p></div>
      <p class="md-h3">Últimos treinos</p>${c.ss.length?`<div class="md-grp">${c.ss.slice(0,15).map(s=>`<div class="md-row"><div class="md-rt"><b>${esc(s.nome)}</b><span>${atFmt(s.dia)} · ${s.min} min · RPE ${s.rpe}${s.origem==='planilha'?' · Minha planilha':s.origem==='meudia'?' · Meu dia':''}</span></div><b class="num md-kc">${atK(s.ua)}</b>${s.origem==='manual'?`<button type="button" class="md-x" data-cgdel="${s.id}" aria-label="Remover">✕</button>`:''}</div>`).join('')}</div>`:'<p class="hint">Nenhum treino com esforço registrado ainda. Ao concluir um treino na Minha planilha, o app pergunta o esforço e a duração.</p>'}
      <p class="note">Carga = esforço da sessão (RPE de 1 a 10) × minutos, em unidades arbitrárias (UA). A relação aguda:crônica compara os últimos 7 dias com a média das 4 semanas; acima de 1,5 o risco de lesão aumenta. É um alerta para conversar com seu treinador, não um diagnóstico. ${esc(AT.where())}</p>`;
    byId('cg-ok').onclick=()=>{const m=atN(val('cg-m'));if(!m||m>600){byId('cg-msg').textContent='Informe os minutos.';return}(AT.d.sessoes=AT.d.sessoes||[]).push({id:atId(),dia:mdHoje(),nome:val('cg-n').trim()||'Treino',min:m,rpe:+val('cg-r')});AT.d.sessoes=AT.d.sessoes.slice(-300);AT.save();render()};
    root.querySelectorAll('[data-cgdel]').forEach(b=>b.onclick=()=>{AT.d.sessoes=(AT.d.sessoes||[]).filter(s=>s.id!==b.dataset.cgdel);AT.save();render()})}
  render();this.refresh=render}};

/* ================= ferramenta: Prontidão ================= */
T.prontidao={html:`<div class="md at" id="pr-root"></div>`,
 init(){atConn();const root=byId('pr-root');let ab=false;
  function render(){const k=mdHoje(),hist=Array.from({length:14},(_,i)=>mdData(k,i-13)).map(d=>({d,r:atProntidao(d)}));const pts=hist.filter(x=>x.r).map(x=>({v:x.r.sc,l:atFmt(x.d)}));
    root.innerHTML=`<div class="md-grp">${atCheckinHTML(k,ab)}</div>
      ${pts.length>1?`<div class="md-grp at-box"><p class="md-h3" style="margin:0 0 .3rem">Últimos 14 dias</p>${atLinha(pts,{fmt:v=>String(Math.round(v))})}</div>`:''}
      <ul class="list"><li><span>Sono de hoje</span><b>${(()=>{const r=atProntidao(k);return r&&r.h!=null?at1(r.h)+' h':'lance no Meu dia'})()}</b></li><li><span>Carga da semana</span><b>${(()=>{const c=atCarga();return c.zona?({ok:'ideal',atencao:'acima do habitual',alto:'alta',baixo:'baixa'})[c.zona[0]]:'sem dados ainda'})()}</b></li></ul>
      <p class="note">A nota junta sono, energia, dor muscular, estresse e humor (0 a 100). Use como guia para ajustar a intensidade do dia. Dor articular ou que não melhora pede avaliação profissional.</p>`;
    atCheckinBind(root,k,a=>{ab=a;render()})}
  render();this.refresh=()=>{ab=false;render()}}};

/* ================= ferramenta: Evolução do corpo ================= */
const AT_MED=[['peso','Peso','kg'],['cint','Cintura','cm'],['quad','Quadril','cm'],['peito','Peitoral','cm'],['braco','Braço','cm'],['coxa','Coxa','cm'],['gord','Gordura','%']];
function atFoto(file){return new Promise((res,rej)=>{const img=new Image(),u=URL.createObjectURL(file);img.onload=()=>{const s=Math.min(1,520/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=Math.round(img.width*s);c.height=Math.round(img.height*s);c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(u);res(c.toDataURL('image/jpeg',.72))};img.onerror=()=>{URL.revokeObjectURL(u);rej()};img.src=u})}
T.corpo={html:`<div class="md at" id="co-root"></div>`,
 init(){atConn();const root=byId('co-root');let met='peso',msg='';
  function render(){const L=(AT.d.corpo||[]).slice().sort((a,b)=>a.data<b.data?-1:1),fotos=(AT.d.fotos||[]).slice().sort((a,b)=>a.data<b.data?-1:1);
    const comM=L.filter(x=>x[met]),pts=comM.map(x=>({v:x[met],l:atFmt(x.data)})),u=(AT_MED.find(m=>m[0]===met)||[])[2];
    const pri=comM[0],ult=comM[comM.length-1];
    root.innerHTML=`<p class="pl-note"${msg?'':' hidden'}>${esc(msg)}</p>
      <div class="md-box"><p class="md-h3" style="margin:0">Nova medida</p><div class="at-medf"><label><span>Data</span><input type="date" id="co-d" value="${mdHoje()}" max="${mdHoje()}"></label>${AT_MED.map(([k,n,un])=>`<label><span>${n} (${un})</span><input id="co-${k}" inputmode="decimal" placeholder="—"></label>`).join('')}</div>
        <button type="button" class="md-comi" id="co-ok">Salvar medida</button></div>
      ${L.length?`<div class="md-seg at-seg">${AT_MED.filter(([k])=>L.some(x=>x[k])).map(([k,n])=>`<button type="button" data-met="${k}" aria-selected="${k===met}">${n}</button>`).join('')}</div>
        ${pri&&ult&&pri!==ult?`<div class="at-kpi"><div><span>Primeira (${atFmt(pri.data)})</span><b class="num">${at1(pri[met])} ${u}</b></div><div><span>Atual (${atFmt(ult.data)})</span><b class="num">${at1(ult[met])} ${u}</b><small>${ult[met]-pri[met]>0?'+':''}${at1(ult[met]-pri[met])} ${u}</small></div></div>`:''}
        ${pts.length>1?`<div class="md-grp at-box">${atLinha(pts,{fmt:v=>at1(v)+' '+u})}</div>`:''}
        <div class="md-grp">${L.slice().reverse().slice(0,20).map(x=>`<div class="md-row"><div class="md-rt"><b>${atFmtL(x.data)}</b><span>${AT_MED.filter(([k])=>x[k]).map(([k,n,un])=>`${n} ${at1(x[k])} ${un}`).join(' · ')}</span></div><button type="button" class="md-x" data-codel="${x.id}" aria-label="Remover medida">✕</button></div>`).join('')}</div>`:''}
      <p class="md-h3">Fotos de progresso</p>
      <div class="at-fotos">${fotos.map(f=>`<figure><img src="${f.img}" alt="Foto de ${atFmt(f.data)}"><figcaption>${atFmt(f.data)}<button type="button" class="md-x" data-fodel="${f.id}" aria-label="Remover foto">✕</button></figcaption></figure>`).join('')}
        <label class="at-fadd"><input type="file" id="co-f" accept="image/*" hidden><span>+ Foto</span></label></div>
      ${fotos.length>1?`<p class="hint">Compare a primeira e a última: ${atFmt(fotos[0].data)} → ${atFmt(fotos[fotos.length-1].data)}.</p>`:''}
      <p class="note">Fotos e medidas ficam só na sua área privada (no máximo 12 fotos, em tamanho reduzido). O peso mais recente atualiza o gasto calórico do Meu dia. ${esc(AT.where())}</p>`;
    bind()}
  function bind(){
    byId('co-ok').onclick=()=>{const x={id:atId(),data:val('co-d')||mdHoje()};AT_MED.forEach(([k])=>{const v=atN(val('co-'+k));if(v>0)x[k]=v});
      if(Object.keys(x).length<3){msg='Preencha ao menos uma medida.';render();return}
      if(x.peso&&(x.peso<30||x.peso>250)){msg='Confira o peso (30 a 250 kg).';render();return}
      (AT.d.corpo=AT.d.corpo||[]).push(x);AT.save();msg='Medida salva.';
      // o peso mais recente vai para o Meu dia
      const ultP=(AT.d.corpo||[]).filter(m=>m.peso).sort((a,b)=>a.data<b.data?1:-1)[0];
      if(x.peso&&ultP===x&&MD.d.perfil&&MD.d.perfil.peso!==x.peso){MD.d.perfil.peso=x.peso;MD.save();msg+=' O peso do Meu dia foi atualizado.'}
      if(x.peso)met='peso';render()};
    root.querySelectorAll('[data-met]').forEach(b=>b.onclick=()=>{met=b.dataset.met;msg='';render()});
    root.querySelectorAll('[data-codel]').forEach(b=>b.onclick=async()=>{if(await plAsk('Remover esta medida?','Remover')){AT.d.corpo=(AT.d.corpo||[]).filter(x=>x.id!==b.dataset.codel);AT.save();msg='';render()}});
    root.querySelectorAll('[data-fodel]').forEach(b=>b.onclick=async()=>{if(await plAsk('Remover esta foto?','Remover')){AT.d.fotos=(AT.d.fotos||[]).filter(x=>x.id!==b.dataset.fodel);AT.save();msg='';render()}});
    byId('co-f').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{const img=await atFoto(f);AT.d.fotos=(AT.d.fotos||[]).concat([{id:atId(),data:mdHoje(),img}]).slice(-12);AT.save();msg='Foto salva.'}catch(err){msg='Não consegui abrir esta imagem. Tente uma foto em JPEG ou PNG.'}render()}}
  render();this.refresh=()=>{msg='';render()}}};

/* ================= ferramenta: Taxa de suor ================= */
const atTaxaSuor=()=>{const L=AT.d.suor||[];if(!L.length)return null;const r=L.slice(-5);return r.reduce((a,x)=>a+x.taxa,0)/r.length};
T.suor={html:`<div class="md at" id="su-root"></div>`,
 init(){atConn();const root=byId('su-root');let res=null;
  function render(){const L=(AT.d.suor||[]).slice().reverse(),med=atTaxaSuor();
    root.innerHTML=`<p class="hint" style="margin:0">Pese-se sem roupa (ou com a mesma roupa seca) antes e logo depois do treino. Anote o que bebeu durante.</p>
      <div class="md-box"><div class="at-medf"><label><span>Peso antes (kg)</span><input id="su-a" inputmode="decimal"></label><label><span>Peso depois (kg)</span><input id="su-d" inputmode="decimal"></label><label><span>Bebeu durante (ml)</span><input id="su-b" inputmode="numeric" placeholder="0"></label><label><span>Urina durante (ml)</span><input id="su-u" inputmode="numeric" placeholder="0"></label><label><span>Duração (min)</span><input id="su-m" inputmode="numeric"></label><label><span>Treino e clima</span><input id="su-n" placeholder="ex.: Hyrox, 30 °C"></label></div>
        <button type="button" class="md-comi" id="su-ok">Calcular e salvar</button><p class="hint" id="su-msg"></p></div>
      ${res?`<div class="at-kpi"><div><span>Taxa de suor</span><b class="num">${at1(res.taxa)} L/h</b></div><div><span>Perda de peso</span><b class="num">${at1(res.pct)}%</b><small>${res.pct>2?'acima de 2%: desidratou':'até 2%: ok'}</small></div></div>
        <div class="at-zona ${res.pct>2?'alto':'ok'}"><b>Reposição depois do treino: ${at1(res.repo)} L</b><span>Cerca de 1,5 L para cada kg perdido, ao longo das próximas horas. Em treinos parecidos, beba perto de ${at1(Math.max(.4,res.taxa*.7))} L por hora para perder menos de 2% do peso.</span></div>`:''}
      ${med?`<ul class="list"><li><span>Sua taxa média (últimas medidas)</span><b>${at1(med)} L/h</b></li></ul>`:''}
      ${L.length?`<div class="md-grp">${L.slice(0,15).map(x=>`<div class="md-row"><div class="md-rt"><b>${atFmtL(x.dia)}${x.nome?' · '+esc(x.nome):''}</b><span>${x.min} min · perdeu ${at1(x.perda)} kg (${at1(x.pct)}%)</span></div><b class="num md-kc">${at1(x.taxa)} L/h</b><button type="button" class="md-x" data-sudel="${x.id}" aria-label="Remover">✕</button></div>`).join('')}</div>`:''}
      <p class="note">Cálculo: (peso antes − peso depois + líquido ingerido − urina) ÷ horas de treino. A taxa muda com o clima e a intensidade: meça em condições parecidas com as da prova. ${esc(AT.where())}</p>`;
    byId('su-ok').onclick=()=>{const a=atN(val('su-a')),d=atN(val('su-d')),b=atN(val('su-b')),u=atN(val('su-u')),m=atN(val('su-m'));
      if(!(a>=30&&a<=250&&d>=30&&d<=250&&m>=10&&m<=600)){byId('su-msg').textContent='Confira os pesos (30 a 250 kg) e a duração (10 a 600 min).';return}
      const perda=a-d,liq=perda+(b-u)/1000;if(liq<=0||perda<-2){byId('su-msg').textContent='Os números não fecham: o peso depois ficou maior que o antes somado ao que bebeu.';return}
      res={id:atId(),dia:mdHoje(),nome:val('su-n').trim(),min:m,perda,pct:perda/a*100,taxa:liq/(m/60),repo:Math.max(0,perda)*1.5};
      (AT.d.suor=AT.d.suor||[]).push(res);AT.d.suor=AT.d.suor.slice(-60);AT.save();render()};
    root.querySelectorAll('[data-sudel]').forEach(b=>b.onclick=()=>{AT.d.suor=(AT.d.suor||[]).filter(x=>x.id!==b.dataset.sudel);AT.save();res=null;render()})}
  render();this.refresh=render}};

/* ================= ferramenta: Modo prova ================= */
const AT_MALA={hyrox:['Tênis de corrida','Luvas (para trenó e corda)','Roupa da prova e roupa para depois','Documento e ingresso','Garrafa de água','Carboidrato para antes (banana, gel)','Toalha','Fita (tape) para as mãos','Fones e cabo de carregar','Chinelo'],
  crossfit:['Tênis de treino e de LPO','Munhequeira e cinto','Grips e giz','Corda de pular pessoal','Joelheira','Documento e ingresso','Garrafa de água e eletrólito','Lanches de carboidrato','Toalha','Roupa extra'],
  corrida:['Tênis da prova (já usado em treino)','Número de peito e alfinetes','Chip','Relógio carregado','Gel e eletrólito','Roupa testada em treino','Vaselina (contra assaduras)','Boné e protetor solar','Roupa para depois'],
  outro:['Documento e ingresso','Roupa da prova','Calçado','Garrafa de água','Lanches','Toalha','Roupa para depois']};
const AT_TIPO=[['hyrox','Hyrox'],['crossfit','Crossfit'],['corrida','Corrida'],['outro','Outra']];
function atFase(n){if(n<0)return ['Prova realizada','Anote o resultado e descanse: 2 a 5 dias leves antes de voltar ao volume normal.'];
  if(n===0)return ['Dia da prova','Café da manhã conhecido 3 a 4 horas antes, rico em carboidrato. Aqueça 15 a 20 minutos. Nada de novidade hoje.'];
  if(n===1)return ['Véspera','Descanso ou ativação leve de 20 minutos. Carboidrato em todas as refeições, água ao longo do dia, mala pronta e sono cedo.'];
  if(n<=7)return ['Semana da prova','Reduza o volume em 40 a 60% e mantenha estímulos curtos na intensidade da prova. Priorize sono (8 h+) e não teste nada novo.'];
  if(n<=14)return ['Polimento','Reduza o volume em 20 a 30% e mantenha a intensidade. Simule o ritmo e as transições da prova uma última vez.'];
  if(n<=42)return ['Preparação específica','Treinos parecidos com a prova: ritmo-alvo, estações, transições e simulados. Teste a alimentação e a hidratação que vai usar.'];
  return ['Construção','Base de força e condicionamento. Bom momento para medir a taxa de suor e definir a meta.']}
const atProxProva=()=>(AT.d.provas||[]).filter(p=>p.data>=mdHoje()).sort((a,b)=>a.data<b.data?-1:1)[0]||null;
T.prova={html:`<div class="md at" id="pv-root"></div>`,
 init(){atConn();const root=byId('pv-root');let sel=null,novo=false;
  function render(){const ps=(AT.d.provas||[]).slice().sort((a,b)=>a.data<b.data?-1:1),p=sel&&ps.find(x=>x.id===sel);
    if(p){const n=atDias(mdHoje(),p.data),[fase,txt]=atFase(n),mala=(p.mala||AT_MALA[p.tipo]||AT_MALA.outro),ck=p.ck||{},taxa=atTaxaSuor(),peso=atN((MD.d.perfil||{}).peso);
      root.innerHTML=`<div class="md-top"><button class="md-ic" type="button" id="pv-back" aria-label="Voltar">‹</button><div class="md-date" style="text-align:left"><b>${esc(p.nome)}</b><span>${atFmtL(p.data)} · ${esc((AT_TIPO.find(t=>t[0]===p.tipo)||['','Prova'])[1])}${p.meta?' · meta: '+esc(p.meta):''}</span></div><button class="md-ic" type="button" id="pv-del" aria-label="Excluir prova">✕</button></div>
        <div class="at-cd"><b class="num">${n>0?n:n===0?'Hoje':'✓'}</b><span>${n>1?'dias para a prova':n===1?'dia para a prova':n===0?'é o dia da prova':'prova realizada'}</span></div>
        <div class="at-zona ok"><b>${fase}</b><span>${txt}</span></div>
        <p class="md-h3">Hidratação na prova</p><ul class="list">${peso?`<li><span>4 horas antes</span><b>${atK(peso*6)} ml</b></li>`:''}<li><span>Durante (por hora)</span><b>${taxa?at1(Math.max(.4,taxa*.7))+' L':'meça sua taxa de suor'}</b></li><li><span>Depois</span><b>1,5 L por kg perdido</b></li></ul>
        ${taxa?'':'<button type="button" class="md-comi" data-abre="suor">Medir taxa de suor</button>'}
        <p class="md-h3">Mala (${mala.filter(m=>ck[m]).length}/${mala.length})</p><div class="md-grp">${mala.map(m=>`<div class="md-row"><button type="button" class="md-ck${ck[m]?' ok':''}" data-mk="${esc(m)}" aria-pressed="${!!ck[m]}" aria-label="${esc(m)}">${ck[m]?'✓':''}</button><div class="md-rt"><b>${esc(m)}</b></div></div>`).join('')}</div>
        <div class="md-qr"><input id="pv-mi" placeholder="+ item da mala" aria-label="Novo item da mala"><button type="button" class="chip" id="pv-mok">Adicionar</button></div>
        ${p.tipo==='hyrox'?'<button type="button" class="btn ghost" data-abre="hyrox">Calcular o ritmo para a meta (Tempo-alvo Hyrox)</button>':''}
        <p class="note">Orientações gerais de preparação. Ajuste com o seu treinador e, na alimentação, siga o seu nutricionista.</p>`;
      byId('pv-back').onclick=()=>{sel=null;render()};
      byId('pv-del').onclick=async()=>{if(await plAsk(`Excluir a prova "${p.nome}"?`,'Excluir')){AT.d.provas=(AT.d.provas||[]).filter(x=>x.id!==p.id);AT.save();sel=null;render()}};
      root.querySelectorAll('[data-mk]').forEach(b=>b.onclick=()=>{p.ck=p.ck||{};p.ck[b.dataset.mk]=!p.ck[b.dataset.mk];AT.save();render()});
      byId('pv-mok').onclick=()=>{const v=val('pv-mi').trim();if(!v)return;p.mala=(p.mala||mala.slice()).concat([v]);AT.save();render()};
      root.querySelectorAll('[data-abre]').forEach(b=>b.onclick=()=>DMopenTool(b.dataset.abre));return}
    const prox=atProxProva();
    root.innerHTML=`${prox?`<button type="button" class="md-next" data-pv="${prox.id}"><span>Próxima prova</span><b>${esc(prox.nome)} · ${atFmtL(prox.data)}</b><em class="num">${atDias(mdHoje(),prox.data)||'Hoje'}${atDias(mdHoje(),prox.data)?' dias':''} ›</em></button>`:''}
      ${novo||!ps.length?`<div class="md-box"><p class="md-h3" style="margin:0">Nova prova</p><div class="at-medf"><label><span>Nome</span><input id="pv-n" placeholder="ex.: Hyrox Recife"></label><label><span>Data</span><input type="date" id="pv-d" min="${mdHoje()}"></label><label><span>Tipo</span><select id="pv-t">${AT_TIPO.map(([v,n])=>`<option value="${v}">${n}</option>`).join('')}</select></label><label><span>Meta (opcional)</span><input id="pv-m" placeholder="ex.: abaixo de 1h20"></label></div><button type="button" class="md-comi" id="pv-ok">Salvar prova</button><p class="hint" id="pv-msg"></p></div>`:`<button type="button" class="btn ghost" id="pv-novo">+ Nova prova</button>`}
      ${ps.length?`<div class="md-grp">${ps.slice().reverse().map(x=>{const n=atDias(mdHoje(),x.data);return `<button type="button" class="md-row at-rowb" data-pv="${x.id}"><div class="md-rt"><b>${esc(x.nome)}</b><span>${atFmtL(x.data)} · ${esc((AT_TIPO.find(t=>t[0]===x.tipo)||['',''])[1])}</span></div><b class="num md-kc">${n>0?n+' dias':n===0?'Hoje':'Feita'}</b></button>`}).join('')}</div>`:''}
      <p class="note">A próxima prova aparece no Meu dia, com a fase da preparação. ${esc(AT.where())}</p>`;
    root.querySelectorAll('[data-pv]').forEach(b=>b.onclick=()=>{sel=b.dataset.pv;render()});
    const nv=byId('pv-novo');if(nv)nv.onclick=()=>{novo=true;render()};
    const ok=byId('pv-ok');if(ok)ok.onclick=()=>{const n=val('pv-n').trim(),d=val('pv-d');if(!n||!d){byId('pv-msg').textContent='Informe o nome e a data.';return}
      const x={id:atId(),nome:n,data:d,tipo:val('pv-t'),meta:val('pv-m').trim()};(AT.d.provas=AT.d.provas||[]).push(x);AT.save();novo=false;sel=x.id;render()}}
  render();this.refresh=()=>{sel=null;novo=false;render()}}};

window.DMat={series:atSeries,porEx:atPorEx,carga:atCarga,prontidao:atProntidao,prs:atPRsDoLog,taxa:atTaxaSuor,prox:atProxProva,fase:atFase,lift:atLift,chave:atChave};
