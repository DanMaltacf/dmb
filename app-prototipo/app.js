(()=>{
const $=s=>document.querySelector(s);
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const kg=v=>String(v).replace('.',',');
const I={
 home:'<path d="M3 11 12 4l9 7v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
 bar:'<path d="M2 12h3M19 12h3M5 8v8M19 8v8M8 6v12M16 6v12M8 12h8"/>',
 tools:'<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>',
 chart:'<path d="M4 19 9 13l4 3 7-9"/><path d="M15 7h5v5"/>',
 user:'<circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/>',
 cal:'<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 grid:'<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="5" rx="2"/><rect x="13" y="10" width="8" height="11" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/>',
 people:'<circle cx="9" cy="8" r="3.5"/><path d="M2 20c.8-3.5 3.5-5 7-5s6.2 1.5 7 5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14c2.6 0 4.4 1.2 5 4"/>',
 edit:'<path d="M4 20h4L19 9l-4-4L4 16zM14 6l4 4"/>',
 video:'<rect x="2" y="5" width="14" height="14" rx="3"/><path d="m16 10 6-3v10l-6-3"/>',
 bell:'<path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4"/>',
 play:'<path d="M8 5v14l11-7z" fill="currentColor" stroke="none"/>',
 check:'<path d="m5 12 5 5 9-10"/>',
 x:'<path d="M6 6l12 12M18 6 6 18"/>',
 chev:'<path d="m9 6 6 6-6 6"/>',
 upload:'<path d="M12 16V4M7 9l5-5 5 5M4 20h16"/>',
 link:'<path d="M10 14a4 4 0 0 0 6 0l3-3a4 4 0 0 0-6-6l-1 1M14 10a4 4 0 0 0-6 0l-3 3a4 4 0 0 0 6 6l1-1"/>',
 lib:'<path d="M4 4h4v16H4zM10 4h4v16h-4zM16 5l4 1-3 15-4-1z"/>',
 plus:'<path d="M12 5v14M5 12h14"/>',
 msg:'<path d="M4 5h16v11H9l-5 4z"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 trophy:'<path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H4a4 4 0 0 0 4 4M16 6h4a4 4 0 0 1-4 4M12 13v4M8 21h8M9 17h6"/>',
 timer:'<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2 2M9 2h6"/>',
 bolt:'<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
 heart:'<path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.5-7 10-7 10z"/>',
 target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/>',
 search:'<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>'
};
const ic=(n,s=22)=>`<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;
const bolt='<svg width="13" height="19" viewBox="0 0 18 26" aria-hidden="true"><path d="M12 0 2 14h6l-3 12L16 10h-6z" fill="#F2B323"/></svg>';

/* ---------- dados de exemplo ---------- */
const EX=[
 {n:'Back squat',p:'4 × 6 · 75% do 1RM',sets:4,kg:92.5,reps:6,step:2.5,rest:120,v:'own',vl:'Posição e descida',len:'1:42',prev:'90 kg × 6',tip:'Desça até a coxa passar da linha do joelho e suba empurrando o chão. Pés firmes, peito aberto.'},
 {n:'Stiff com barra',p:'3 × 10 · RPE 8',sets:3,kg:60,reps:10,step:2.5,rest:90,v:'yt',vl:'Dobradiça de quadril',len:'4:05',prev:'57,5 kg × 10',tip:'Coluna neutra e joelhos levemente flexionados. Leve o quadril para trás até sentir o posterior.'},
 {n:'Afundo búlgaro',p:'3 × 10 cada perna · halteres',sets:3,kg:14,reps:10,step:2,rest:90,v:'own',vl:'Posição do pé',len:'0:58',prev:'12 kg × 10',tip:'Tronco levemente à frente para mais glúteo. Joelho da frente acompanha o pé.'},
 {n:'Prancha com toque no ombro',p:'3 × 40 s',sets:3,kg:0,reps:40,step:5,rest:60,v:'yt',vl:'Prancha com toque',len:'2:10',prev:'35 s',tip:'Quadril parado. Toques alternados e devagar.'}
];
const ALUNOS=[['Ana','Treinou hoje','ok','Trimestral · Hipertrofia'],['Bruno','3 dias sem treinar','warn','Mensal · Hyrox'],['Carla','Dor no joelho (6/10)','bad','Retorno ao treino'],['Diego','Check-in para responder','info','Semestral · Força'],['Elisa','Treinou hoje','ok','Mensal · Crossfit'],['Felipe','Plano termina em 5 dias','warn','Trimestral · Hipertrofia']];

const VIEWS={
 aluno:{standby:1,n:'Aluno da consultoria',d:'Treino individual, vídeos, registro de cargas e check-in',tabs:[['inicio','Início','home'],['treino','Treino','bar'],['evolucao','Evolução','chart'],['ferramentas','Ferramentas','tools'],['perfil','Perfil','user']]},
 livre:{n:'DMB Performance',d:'Treino da semana, ferramentas, recordes e divulgação da consultoria',tabs:[['inicio','Início','home'],['semana','Semana','cal'],['ferramentas','Ferramentas','tools'],['evolucao','Recordes','chart'],['perfil','Ajustes','user']]},
 coach:{standby:1,n:'Você, treinador',d:'Painel, alunos, montar treinos e biblioteca de vídeos',tabs:[['painel','Painel','grid'],['alunos','Alunos','people'],['montar','Montar','edit'],['videos','Vídeos','video']]}
};
/* Visões em standby (aluno da consultoria e treinador) ficam no código, fora do seletor. Para religar, remova standby:1. */
const ACTIVE=()=>Object.entries(VIEWS).filter(([k,v])=>!v.standby);
let view='livre',scr='inicio',sess=null,sheet=null,toastT=null,tick=null;
const ui={ready:4,rpe:8,evo:'forca',day:'A',vsrc:['lib','yt','own'],wday:0,qa:{},done:{seg:1,ter:1},tog:{0:1,1:1,2:1,3:0}};

/* ---------- peças ---------- */
const thumb=(src,len,small)=>`<div class="thumb${small?' sm':''}" role="button" tabindex="0" aria-label="Assistir vídeo"><span class="src chip ${src==='yt'?'yt':'accent'}">${src==='yt'?'YouTube':'Vídeo DMB'}</span><span class="play">${ic('play',small?12:24)}</span><span class="len">${len}</span></div>`;
const top=()=>`<div class="top"><div class="brand">${bolt}DMB <b>PERFORMANCE</b></div><button class="icb" aria-label="Notificações" data-toast="Treino de hoje liberado · Novo recado do Dan">${ic('bell',20)}<span class="dot"></span></button></div>`;
const row=(icon,title,sub,right,attrs='')=>`<button class="rowi" ${attrs}><span class="ico">${icon}</span><span class="grow"><b>${title}</b><span>${sub}</span></span>${right||''}<span class="chev">${ic('chev',18)}</span></button>`;
const prefs=(noAccount)=>`<div class="sec"><h2 class="h2">Notificações</h2><div class="rows">${(noAccount?['Lembrete do treino do dia','Treino da semana (domingo)','Desafio do mês','Apple Saúde / Health Connect']:['Lembrete do treino do dia','Recados do Dan','Treino da semana (domingo)','Apple Saúde / Health Connect']).map((n,i)=>`<div class="rowi" style="cursor:default"><span class="grow"><b>${n}</b>${i===3?'<span>Em breve</span>':''}</span><button class="toggle" aria-pressed="${!!ui.tog[i]}" aria-label="${n}" data-tog="${i}"></button></div>`).join('')}</div></div>
 <div class="sec"><h2 class="h2">Preferências</h2><div class="surface" style="display:flex;justify-content:space-between;align-items:center"><span>Unidade de carga</span><div class="seg" style="width:130px"><button aria-pressed="true">kg</button><button aria-pressed="false">lb</button></div></div></div>
 ${noAccount?'':'<button class="btn sec2" data-go="login">Sair da conta</button>'}`;

const S={};
/* ======== ALUNO ======== */
S.login=()=>`<div class="login"><img src="LOGO_SRC" alt="DMB Performance">
 <div class="field"><label for="lg-e">E-mail</label><input id="lg-e" type="email" value="aluno@exemplo.com" autocomplete="off"></div>
 <div class="field"><label for="lg-s">Senha</label><input id="lg-s" type="password" value="12345678"></div>
 <button class="btn" data-go="inicio">Entrar</button>
 <div style="display:grid;grid-template-columns:1fr 1fr;gap:.6rem"><button class="btn sec2" data-go="inicio">Apple</button><button class="btn sec2" data-go="inicio">Google</button></div>
 <p class="muted sm" style="text-align:center;margin:.4rem 0 0">Ainda não é aluno? Conheça a consultoria no site.</p></div>`;
S.inicio_aluno=()=>{const wk=[['S','seg'],['T','ter'],['Q','qua'],['Q','qui'],['S','sex'],['S','sab'],['D','dom']];
 return `<div><p class="eyebrow">Quarta, 9 de dezembro</p><h1 class="h1">Bom dia, atleta</h1></div>
 <div class="week" aria-label="Sua semana">${wk.map(([l,k],i)=>{const c=ui.done[k]?'done':k==='qua'?'today':k==='dom'?'off':'';return `<div class="${c}"><span>${l}</span><i>${ui.done[k]?ic('check',16):i+7}</i></div>`}).join('')}</div>
 <div class="hero">
  <div class="meta"><span class="chip accent">Semana 3 de 12 · Força</span></div>
  <div><p class="eyebrow" style="margin:0 0 .2rem">Treino de hoje</p><h2 class="h1" style="font-size:1.45rem">Treino A · Membros inferiores</h2></div>
  <div class="meta"><span class="chip">${ic('clock',14)} 55 min</span><span class="chip">${ic('bar',14)} 4 exercícios</span><span class="chip">${ic('video',14)} com vídeos</span></div>
  ${ui.done.qua?`<button class="btn sec2" data-go="evolucao">${ic('check',18)} Treino concluído · ver evolução</button>`:`<button class="btn" data-start>${ic('play',16)} Começar treino</button>`}
 </div>
 <div class="sec"><h2 class="h2">Para você</h2><div class="rows">
  ${row(ic('cal',20),'Check-in semanal','Peso, fotos e como foi a semana',`<span class="chip warn">Até dom</span>`,'data-go="checkin"')}
  ${row(ic('msg',20),'Recado do Dan','Semana de carga alta no agachamento…','<span class="dot" style="width:8px;height:8px;border-radius:50%;background:var(--accent)"></span>','data-sheet="msg"')}
 </div></div>
 <div class="sec"><div class="sec-h"><h2 class="h2">Seu mês</h2><button class="link" data-go="evolucao">Ver evolução</button></div>
 <div class="stats"><div class="stat"><b>12</b><span>dias seguidos treinando</span></div><div class="stat"><b>18<small style="font-size:.6em;color:var(--muted)">/20</small></b><span>treinos feitos</span></div><div class="stat"><b style="color:var(--ok)">+7,5</b><span>kg no agachamento</span></div></div></div>`};
S.treino=()=>`<div><p class="eyebrow">Treino A · Semana 3 de 12</p><h1 class="h1">Membros inferiores</h1></div>
 <div class="hero" style="gap:.8rem"><div class="meta"><span class="chip">${ic('clock',14)} 55 min</span><span class="chip">13 séries</span><span class="chip accent">Foco: força</span></div>
 <p class="fg2 sm" style="margin:0">Semana de carga alta no agachamento. Aqueça bem e respeite os descansos.</p>
 <button class="btn" data-start>${ic('play',16)} Começar treino</button></div>
 <div class="sec"><h2 class="h2">Exercícios</h2><div class="rows">${EX.map((e,i)=>`<button class="exi rowi" data-start="${i}" style="padding:.8rem 1rem">${thumb(e.v,e.len,1)}<span class="grow"><b>${e.n}</b><span>${e.p}</span></span><span class="chev">${ic('chev',18)}</span></button>`).join('')}</div></div>
 <div class="sec"><h2 class="h2">Finalizador</h2><div class="surface" style="display:grid;gap:.4rem"><b>AMRAP 8 min</b><span class="muted sm">10 Kettlebell swing (24/16 kg) · 10 Box jump · Corrida 200 m</span><button class="btn sec2 small" style="justify-self:start;margin-top:.4rem" data-toast="Timer aberto: AMRAP 8 min">${ic('timer',16)} Abrir timer</button></div></div>`;
S.evolucao=()=>{const tabs=[['forca','Força'],['corpo','Corpo'],['bench','Benchmarks']];let c='';
 if(ui.evo==='forca'){const pts=[110,112.5,112.5,115,117.5,117.5,120,122.5],W=330,H=160,mn=105,mx=125,x=i=>14+i*(W-28)/(pts.length-1),y=v=>H-22-(v-mn)/(mx-mn)*(H-44);
  c=`<div class="surface" style="display:grid;gap:.6rem"><div class="sec-h"><div><p class="eyebrow" style="margin:0">Back squat · 1RM estimado</p><b style="font:800 italic 2rem var(--display)">122,5 <small style="font-size:.5em;color:var(--muted);font-style:normal">kg</small></b></div><span class="chip ok">+12,5 kg</span></div>
  <svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="1RM estimado subiu de 110 para 122,5 kg em 8 semanas">
  ${[110,115,120,125].map(v=>`<line x1="14" x2="${W-14}" y1="${y(v)}" y2="${y(v)}" stroke="#2A2A30" stroke-dasharray="3 4"/>`).join('')}
  <path d="M${pts.map((v,i)=>x(i)+' '+y(v)).join(' L')} L${x(pts.length-1)} ${H-22} L14 ${H-22}Z" fill="rgba(242,179,35,.14)"/>
  <path d="M${pts.map((v,i)=>x(i)+' '+y(v)).join(' L')}" fill="none" stroke="#F2B323" stroke-width="2.5" stroke-linejoin="round"/>
  <circle cx="${x(pts.length-1)}" cy="${y(pts.at(-1))}" r="5" fill="#F2B323" stroke="#141417" stroke-width="3"/>
  <text x="14" y="${H-4}" fill="#8E8D86" font-size="11">8 semanas atrás</text><text x="${W-14}" y="${H-4}" fill="#8E8D86" font-size="11" text-anchor="end">Hoje</text></svg></div>
  <div class="rows">${[['Back squat','122,5 kg','há 2 dias'],['Levantamento terra','150 kg','há 3 semanas'],['Supino','90 kg','há 1 mês'],['Clean','85 kg','há 1 mês']].map(([a,b,d])=>`<div class="rowi" style="cursor:default"><span class="grow"><b>${a}</b><span>${d}</span></span><b class="num" style="font:800 italic 1.15rem var(--display)">${b}</b></div>`).join('')}</div>`}
 else if(ui.evo==='corpo'){c=`<div class="stats"><div class="stat"><b>81,4</b><span>kg · <span style="color:var(--ok)">−1,6</span></span></div><div class="stat"><b>14,8%</b><span>gordura · <span style="color:var(--ok)">−2,1</span></span></div><div class="stat"><b>86</b><span>cm cintura · <span style="color:var(--ok)">−3</span></span></div></div>
  <div class="sec"><h2 class="h2">Fotos de evolução</h2><div class="photos"><div>Set<br>Frente</div><div>Out<br>Frente</div><div>Dez<br>Frente</div></div><p class="muted sm" style="margin:0">Visíveis só para você e para o Dan.</p></div>`}
 else{c=`<div class="rows">${[['Fran','5:42','RX · há 1 mês'],['Helen','10:58','RX · há 2 meses'],['Cindy','18 rounds','há 3 meses'],['Hyrox (simulado)','1:31:20','Open masc. · há 2 meses']].map(([a,b,d])=>`<div class="rowi" style="cursor:default"><span class="grow"><b>${a}</b><span>${d}</span></span><b class="num" style="font:800 italic 1.15rem var(--display)">${b}</b></div>`).join('')}</div>`}
 return `<div><p class="eyebrow">Dados de exemplo</p><h1 class="h1">Sua evolução</h1></div><div class="seg">${tabs.map(([k,n])=>`<button data-evo="${k}" aria-pressed="${ui.evo===k}">${n}</button>`).join('')}</div>${c}`};
S.checkin=()=>`<div><p class="eyebrow">Semana 3 de 12</p><h1 class="h1">Check-in semanal</h1><p class="muted" style="margin:.4rem 0 0">Leva 2 minutos. O Dan responde em até 48 horas.</p></div>
 <div class="field"><label for="ck-p">Peso hoje (kg)</label><input id="ck-p" inputmode="decimal" value="81,4"></div>
 ${[['Como dormiu na semana?','Mal','Muito bem'],['Energia nos treinos','Baixa','Alta'],['Alimentação','Fora do plano','No plano']].map(([n,a,b],qi)=>`<div class="field"><span class="lbl">${n}</span><div class="scale">${[1,2,3,4,5].map(v=>`<button data-qa="${qi}" data-v="${v}" aria-pressed="${(ui.qa[qi]??4)===v}">${v}</button>`).join('')}</div><div class="scale-l"><span>${a}</span><span>${b}</span></div></div>`).join('')}
 <div class="field"><span class="lbl">Fotos</span><div class="photos">${['Frente','Lado','Costas'].map(f=>`<div>${ic('upload',18)}${f}</div>`).join('')}</div></div>
 <div class="field"><label for="ck-m">Algo que o Dan precisa saber?</label><textarea id="ck-m" placeholder="Dor, viagem, rotina diferente…"></textarea></div>
 <button class="btn" data-toast="Check-in enviado. O Dan responde em até 48 h." data-go="inicio">Enviar check-in</button>`;
S.ferramentas=()=>`<div><p class="eyebrow">25 ferramentas</p><h1 class="h1">Ferramentas</h1></div>
 <div class="tools">${[['timer','Timer de WOD','EMOM, AMRAP, Tabata'],['bolt','1RM e % de carga','Básicos e LPO'],['target','Tempo-alvo Hyrox','Ritmo por estação'],['trophy','Girls & Heroes','Com ranking'],['bar','Anilhas','Monta a barra'],['chart','RPE → carga','Carga pelo esforço'],['heart','Prontidão','Ajuste do dia'],['cal','Desafio do mês','Ranking próprio']].map(([i,a,b])=>`<button data-toast="Abre ${a}, igual à do site"><span class="ti">${ic(i,18)}</span><b>${a}</b><span>${b}</span></button>`).join('')}</div>
 <button class="btn sec2" data-toast="Lista completa com as 25 ferramentas">Ver todas as ferramentas</button>`;
S.perfil_aluno=()=>`<div style="display:flex;gap:1rem;align-items:center"><span class="av" style="width:64px;height:64px;font-size:1.3rem">AT</span><div><h1 class="h1" style="font-size:1.4rem">Atleta exemplo</h1><span class="muted sm">aluno@exemplo.com</span></div></div>
 <div class="hero" style="gap:.5rem"><div class="sec-h"><b style="font:700 1.1rem var(--display)">Plano Trimestral</b><span class="chip ok">Ativo</span></div><span class="muted sm">Renova em 14 de fevereiro · pagamento pelo site</span></div>
 ${prefs()}`;

/* ======== GRATUITO ======== */
S.inicio_livre=()=>`<div><p class="eyebrow">Quarta, 9 de dezembro · Ciclo 1 · Base</p><h1 class="h1">Treino de hoje</h1></div>
 <div class="hero"><div class="meta"><span class="chip accent">Quarta · Motor / Hyrox</span></div>
  <b style="font:700 1.2rem var(--display)">4 rounds em ritmo constante</b>
  <span class="fg2 sm">Corrida 800 m · Remo 500 m · 15 Burpee broad jump</span>
  <div style="display:grid;grid-template-columns:1fr 1fr;gap:.6rem"><button class="btn" data-go="semana">Ver treino</button><button class="btn sec2" data-toast="Abre o Timer de WOD já configurado">${ic('timer',18)} Timer</button></div></div>
 <div class="sec"><div class="sec-h"><h2 class="h2">Mais usadas</h2><button class="link" data-go="ferramentas">Ver todas</button></div>
 <div class="tools">${[['bolt','1RM e % de carga','Básicos e LPO'],['target','Tempo-alvo Hyrox','Ritmo por estação'],['trophy','Girls & Heroes','Com ranking'],['bar','Anilhas','Monta a barra']].map(([i,a,b])=>`<button data-toast="Abre ${a}"><span class="ti">${ic(i,18)}</span><b>${a}</b><span>${b}</span></button>`).join('')}</div></div>
 <div class="rows">${row(ic('trophy',20),'Desafio do mês','Raio de Dezembro · você está em 14º de 86','','data-toast="Abre o ranking do desafio"')}${row(ic('chart',20),'Meus recordes','Back squat 122,5 kg · Fran 5:42','','data-go="evolucao"')}</div>
 <div class="surface" style="display:grid;gap:.7rem;background:linear-gradient(135deg,rgba(242,179,35,.16),rgba(242,179,35,.03))"><span class="chip accent" style="justify-self:start">Consultoria DMB</span><b style="font:700 1.2rem var(--display)">Treino feito para você</b><span class="fg2 sm">Avaliação, plano por fases e ajustes toda semana com o Dan.</span><button class="btn small" style="justify-self:start" data-toast="Abre os planos no site">Conhecer planos</button></div>`;
S.semana=()=>{const D=['Seg','Ter','Qua','Qui','Sex','Sáb'];return `<div><p class="eyebrow">30/11 a 05/12 · Ciclo 1 · Base</p><h1 class="h1">Treino da semana</h1></div>
 <div class="daytabs">${D.map((d,i)=>`<button data-wday="${i}" aria-pressed="${i===ui.wday}">${d}</button>`).join('')}</div>
 <div class="sec"><p class="eyebrow" style="margin:0;color:var(--accent);font-weight:700">Warm up</p><div class="surface"><b>2 rounds</b><p class="fg2 sm" style="margin:.3rem 0 0">Remo 300 m leve · 10 agachamentos · 10 glute bridges · 5 inchworms</p></div></div>
 <div class="sec"><p class="eyebrow" style="margin:0;color:var(--accent);font-weight:700">Skill</p><div class="surface" style="display:grid;gap:.7rem"><b>Back squat 4 × 8 @ 65%</b>${thumb('own','1:42')}</div></div>
 <div class="sec"><p class="eyebrow" style="margin:0;color:var(--accent);font-weight:700">WOD</p><div class="hero" style="gap:.6rem"><b style="font:700 1.15rem var(--display)">For Time · limite 10 min</b><span class="fg2 sm">21-15-9: Kettlebell swing (24/16 kg) e Push-up</span><button class="btn" data-toast="Timer aberto: For Time, limite 10 min">${ic('timer',18)} Abrir no timer</button></div></div>`};
S.perfil_livre=()=>`<div><p class="eyebrow">Sem cadastro: seus dados ficam no celular</p><h1 class="h1">Ajustes</h1></div>
 <div class="hero" style="gap:.6rem"><span class="chip accent" style="justify-self:start">Consultoria DMB</span><b style="font:700 1.1rem var(--display)">Quer um treino feito para você?</b><span class="fg2 sm">Avaliação, plano por fases e acompanhamento semanal com o Dan.</span><button class="btn small" style="justify-self:start" data-toast="Abre os planos no site">Conhecer a consultoria</button></div>${prefs(true)}`;

/* ======== TREINADOR ======== */
S.painel=()=>`<div><p class="eyebrow">Quarta, 9 de dezembro</p><h1 class="h1">Olá, Dan</h1></div>
 <div class="stats"><div class="stat"><b>24</b><span>alunos ativos</span></div><div class="stat"><b style="color:var(--warn)">5</b><span>check-ins para responder</span></div><div class="stat"><b style="color:var(--bad)">2</b><span>alertas de dor</span></div></div>
 <div class="sec"><h2 class="h2">Precisa de atenção</h2><div class="rows">${ALUNOS.filter(a=>a[2]!=='ok').map(a=>`<button class="rowi alertrow ${a[2]==='bad'?'':a[2]}" data-toast="Abre ${a[0]}: treinos, cargas e conversa"><span class="av">${a[0][0]}</span><span class="grow"><b>${a[0]}</b><span>${a[1]}</span></span><span class="chev">${ic('chev',18)}</span></button>`).join('')}</div></div>
 <div class="sec"><h2 class="h2">Hoje</h2><div class="surface" style="display:grid;gap:.6rem"><div class="sec-h"><span>Treinaram hoje</span><b class="num">11 de 24</b></div><div class="bar"><i style="width:46%"></i></div></div>
 <div class="rows">${row(ic('cal',20),'Treino da semana','Rascunho da semana 2 pronto','<span class="chip warn">Aprovar</span>','data-toast="Abre o rascunho para aprovar"')}</div></div>
 <p class="muted sm" style="margin:0">Alunos e números de exemplo.</p>`;
S.alunos=()=>`<div><p class="eyebrow">24 alunos</p><h1 class="h1">Alunos</h1></div>
 <div class="field"><input aria-label="Buscar aluno" placeholder="Buscar aluno"></div>
 <div class="rows">${ALUNOS.map(a=>`<button class="rowi" data-toast="Abre ${a[0]}: treinos, cargas, check-ins e conversa"><span class="av">${a[0][0]}</span><span class="grow"><b>${a[0]}</b><span>${a[3]}</span></span><span class="chip ${a[2]}">${a[2]==='ok'?'Em dia':a[2]==='bad'?'Dor':a[2]==='info'?'Check-in':'Atenção'}</span></button>`).join('')}</div>`;
S.montar=()=>`<div><p class="eyebrow">Para: Ana · Hipertrofia</p><h1 class="h1">Montar treino</h1></div>
 <div class="daytabs">${['A','B','C','D'].map(d=>`<button data-day="${d}" aria-pressed="${d===ui.day}">Treino ${d}</button>`).join('')}</div>
 ${EX.slice(0,3).map((e,i)=>`<div class="surface" style="display:grid;gap:.8rem"><div class="sec-h"><b style="font:600 1rem var(--body)">${i+1}. ${e.n}</b><span class="chip">${e.p.split('·')[0].trim()}</span></div>
  <div class="field"><span class="lbl">Vídeo</span><div class="vsrc">
   ${[['lib','Biblioteca','lib'],['yt','YouTube','link'],['own','Enviar','upload']].map(([k,n,i2])=>`<button data-vs="${i}" data-src="${k}" aria-pressed="${ui.vsrc[i]===k}">${ic(i2,18)}${n}</button>`).join('')}</div>
   <span class="muted sm">${ui.vsrc[i]==='yt'?'Cole o link: youtube.com/watch?v=…':ui.vsrc[i]==='own'?'Grave agora ou escolha da galeria':'Escolha um vídeo já salvo'}</span></div></div>`).join('')}
 <button class="btn sec2" data-toast="Busca na biblioteca de exercícios">${ic('plus',18)} Adicionar exercício</button>
 <button class="btn" data-toast="Treino A enviado. A Ana recebeu uma notificação.">Enviar para a Ana</button>`;
S.videos=()=>`<div><p class="eyebrow">Biblioteca</p><h1 class="h1">Vídeos</h1></div>
 <div style="display:grid;grid-template-columns:1fr 1fr;gap:.6rem"><button class="btn" data-toast="Abre a câmera ou a galeria">${ic('upload',18)} Enviar</button><button class="btn sec2" data-toast="Cole o link do YouTube">${ic('link',18)} YouTube</button></div>
 <div class="vgrid">${[['own','Agachamento: posição e descida','1:42'],['yt','Stiff: dobradiça de quadril','4:05'],['own','Búlgaro: posição do pé','0:58'],['yt','Prancha com toque','2:10'],['own','Power clean: segunda puxada','2:31'],['own','Wall ball: ritmo','1:15']].map(([s,l,d])=>`<div class="v">${thumb(s,d)}<b>${l}</b></div>`).join('')}</div>
 <p class="muted sm" style="margin:0">Vídeos do YouTube podem ser seus (até não listados) ou de outros canais que permitam incorporação.</p>`;

/* ======== MODO TREINO ======== */
function startSession(i){sess={ex:i||0,logs:EX.map(e=>Array.from({length:e.sets},()=>({kg:e.kg,reps:e.reps,done:0}))),start:Date.now(),rest:null,phase:'work'};sheet=null;render();runTick()}
const curSet=e=>sess.logs[e].findIndex(s=>!s.done);
const elapsed=()=>{const s=Math.floor((Date.now()-sess.start)/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function focusHTML(){
 if(sess.phase==='summary')return summaryHTML();
 const e=EX[sess.ex],L=sess.logs[sess.ex],ci=curSet(sess.ex),isTime=!e.kg;
 const prog=EX.map((x,i)=>{const d=sess.logs[i].filter(s=>s.done).length;return d===x.sets?'<i class="done"></i>':i===sess.ex?`<i class="cur" style="--p:${d/x.sets*100}%"></i>`:'<i></i>'}).join('');
 const setRows=L.map((s,si)=>{
  if(si===ci){return `<div class="srow cur"><div class="head"><span class="n">${si+1}</span><b class="w">Série ${si+1} de ${L.length}</b><span class="prev">Última: <b>${e.prev}</b></span></div>
   <div class="steppers">${isTime?'':`<div class="stepper"><button data-step="kg" data-d="-1" aria-label="Diminuir carga">−</button><div><b>${kg(s.kg)}</b><span>kg</span></div><button data-step="kg" data-d="1" aria-label="Aumentar carga">+</button></div>`}
   <div class="stepper" ${isTime?'style="grid-column:1/-1"':''}><button data-step="reps" data-d="-1" aria-label="Diminuir">−</button><div><b>${s.reps}</b><span>${isTime?'segundos':'reps'}</span></div><button data-step="reps" data-d="1" aria-label="Aumentar">+</button></div></div></div>`}
  return `<div class="srow ${s.done?'done':''}"><span class="n">${s.done?ic('check',14):si+1}</span><span class="w">${isTime?s.reps+' s':kg(s.kg)+' kg × '+s.reps}</span>${s.done?'<span class="muted sm">feito</span>':''}</div>`}).join('');
 const allDone=ci<0,last=sess.ex===EX.length-1;
 const foot=allDone?(last?`<button class="btn" data-finish>${ic('check',18)} Finalizar treino</button>`:`<button class="btn" data-next>Próximo: ${EX[sess.ex+1].n} ${ic('chev',18)}</button>`)
  :`<button class="btn" data-done>${ic('check',18)} Concluir série ${ci+1} de ${L.length}</button>`;
 return `<div class="focus" role="dialog" aria-label="Modo treino">
  <div class="status"><span>9:41</span><span>5G</span></div>
  <div class="f-top"><button class="icb" data-sheet="exit" aria-label="Sair do treino">${ic('x',20)}</button><span class="muted sm">Exercício ${sess.ex+1} de ${EX.length}</span><span class="elapsed" id="elapsed">${elapsed()}</span></div>
  <div class="f-prog">${prog}</div>
  <div class="f-body" id="fbody">
   ${thumb(e.v,e.len)}
   <div class="f-name"><h1 class="h1" style="font-size:1.55rem">${e.n}</h1><span class="fg2">${e.p} · descanso ${e.rest>=60?e.rest/60+' min':e.rest+' s'}</span></div>
   <details class="surface" style="padding:.85rem 1rem"><summary style="cursor:pointer;font-weight:600">Dica do Dan</summary><p class="fg2 sm" style="margin:.5rem 0 0">${e.tip}</p></details>
   <div class="setlist">${setRows}</div>
   <div style="display:flex;gap:.5rem;justify-content:center">${sess.ex>0?`<button class="btn sec2 small" data-jump="-1">Anterior</button>`:''}${!last?`<button class="btn sec2 small" data-jump="1">Pular exercício</button>`:''}</div>
  </div>
  <div class="f-foot">${foot}</div>
  ${sess.rest?restHTML():''}
 </div>`}
function restHTML(){const r=sess.rest,C=2*Math.PI*100,e=EX[sess.ex],ci=curSet(sess.ex);
 const nxt=ci>=0?`Série ${ci+1} · ${e.kg?kg(sess.logs[sess.ex][ci].kg)+' kg × '+sess.logs[sess.ex][ci].reps:sess.logs[sess.ex][ci].reps+' s'}`:(sess.ex<EX.length-1?EX[sess.ex+1].n:'Finalizar treino');
 return `<div class="restov" role="timer" aria-live="off"><p class="eyebrow" style="margin:0;font-size:1rem">Descanso</p>
 <div class="ring"><svg width="230" height="230" viewBox="0 0 230 230"><circle cx="115" cy="115" r="100" fill="none" stroke="#26262C" stroke-width="12"/><circle id="ringc" cx="115" cy="115" r="100" fill="none" stroke="#F2B323" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C}" stroke-dashoffset="${C*(1-r.left/r.total)}"/></svg><div><b id="restt">${Math.floor(r.left/60)}:${String(r.left%60).padStart(2,'0')}</b><span>de ${r.total>=60?r.total/60+' min':r.total+' s'}</span></div></div>
 <div class="acts"><button class="btn sec2 small" data-rest="-15">−15 s</button><button class="btn sec2 small" data-rest="15">+15 s</button><button class="btn small" data-rest="skip">Pular</button></div>
 <div class="next"><span class="muted sm">A seguir</span><b>${nxt}</b></div></div>`}
function summaryHTML(){const L=sess.logs.flat(),done=L.filter(s=>s.done).length,vol=sess.logs.reduce((a,ls,i)=>a+ls.filter(s=>s.done).reduce((b,s)=>b+(EX[i].kg?s.kg*s.reps:0),0),0);
 return `<div class="focus" role="dialog" aria-label="Resumo do treino"><div class="status"><span>9:41</span><span>5G</span></div>
 <div class="f-body sum" style="padding-top:1.2rem">
  <div><p class="eyebrow">Treino A · Membros inferiores</p><h1 class="h1">Treino concluído</h1></div>
  <div class="stats"><div class="stat"><b>${elapsed()}</b><span>duração</span></div><div class="stat"><b>${done}/${L.length}</b><span>séries</span></div><div class="stat"><b>${(vol/1000).toFixed(1).replace('.',',')}t</b><span>volume total</span></div></div>
  <div class="trophy"><span class="ti">${ic('trophy',22)}</span><div><b>Novo recorde</b><div class="fg2 sm">Back squat: 92,5 kg × 6, +2,5 kg em relação à semana passada</div></div></div>
  <div class="field"><span class="lbl">Quão pesado foi o treino? (RPE)</span><div class="rpe">${[6,7,8,9,10].map(v=>`<button data-rpe="${v}" aria-pressed="${ui.rpe===v}">${v}</button>`).join('')}</div><div class="scale-l"><span>Tranquilo</span><span>No limite</span></div></div>
  <div class="field"><label for="sm-c">Comentário para o Dan</label><textarea id="sm-c" placeholder="Como se sentiu, alguma dor…"></textarea></div>
 </div>
 <div class="f-foot"><button class="btn" data-send>Enviar para o Dan</button></div></div>`}
function runTick(){clearInterval(tick);tick=setInterval(()=>{if(!sess){clearInterval(tick);return}
 const el=$('#elapsed');if(el)el.textContent=elapsed();
 if(sess.rest){sess.rest.left--;if(sess.rest.left<=0){sess.rest=null;render(true);toast('Hora da próxima série');return}
  const t=$('#restt'),c=$('#ringc');if(t)t.textContent=Math.floor(sess.rest.left/60)+':'+String(sess.rest.left%60).padStart(2,'0');if(c)c.setAttribute('stroke-dashoffset',2*Math.PI*100*(1-sess.rest.left/sess.rest.total))}},1000)}

/* ======== SHEETS ======== */
function sheetHTML(){
 if(sheet==='ready')return `<div class="sheet" data-close><div class="in" role="dialog" aria-label="Prontidão"><span class="grab"></span><h2 class="h2" style="font-size:1.25rem">Como você está hoje?</h2>
  <div class="scale">${[1,2,3,4,5].map(n=>`<button data-ready="${n}" aria-pressed="${ui.ready===n}">${n}</button>`).join('')}</div><div class="scale-l"><span>Destruído</span><span>100%</span></div>
  <p class="fg2 sm" style="margin:0">${['Hoje vale um treino leve: só mobilidade e técnica.','Reduza cerca de 30% do volume. O Dan vai ver o seu registro.','Treine normal, sem buscar recorde.','Tudo certo, siga o treino.','Ótimo dia para buscar carga.'][ui.ready-1]}</p>
  <button class="btn" data-go-session>Começar</button></div></div>`;
 if(sheet==='exit')return `<div class="sheet" data-close><div class="in" role="dialog" aria-label="Sair do treino"><span class="grab"></span><h2 class="h2" style="font-size:1.25rem">Sair do treino?</h2><p class="fg2" style="margin:0">As séries que você já fez ficam salvas. Dá para continuar depois.</p><button class="btn" data-close-btn>Continuar treinando</button><button class="btn sec2" data-quit>Sair</button></div></div>`;
 if(sheet==='msg')return `<div class="sheet" data-close><div class="in" role="dialog" aria-label="Recado do Dan"><span class="grab"></span><div style="display:flex;gap:.8rem;align-items:center"><span class="av">D</span><div><b>Dan Malta</b><div class="muted sm">Ontem, 19:40</div></div></div><p style="margin:0">Semana de carga alta no agachamento. Se a dor no quadril voltar, me avise no check-in antes de subir o peso.</p><div class="field"><input aria-label="Responder" placeholder="Responder…"></div><button class="btn" data-toast="Resposta enviada" data-close-btn>Enviar</button></div></div>`;
 return ''}

/* ======== RENDER ======== */
function key(){const k=scr+'_'+(view==='livre'?'livre':'aluno');return S[k]?k:scr}
function render(keep){
 const prevB=keep?($('#body')?.scrollTop||0):0,prevF=keep?($('#fbody')?.scrollTop||0):0;
 const sc=$('#screen');
 if(scr==='login'){sc.innerHTML=`<div class="status"><span>9:41</span><span>5G</span></div>${S.login()}`;bind();nav();return}
 const tabs=VIEWS[view].tabs;
 sc.innerHTML=`<div class="status"><span>9:41</span><span>5G</span></div>${top()}<div class="body" id="body">${S[key()]()}</div>
 <nav class="tabbar" aria-label="Menu">${tabs.map(([id,n,i])=>`<button data-go="${id}" aria-current="${id===scr||(scr==='checkin'&&id==='inicio')}">${ic(i)}${n}</button>`).join('')}</nav>
 ${sess?focusHTML():''}${sheetHTML()}`;
 bind();nav();
 if(prevB&&$('#body'))$('#body').scrollTop=prevB;if(prevF&&$('#fbody'))$('#fbody').scrollTop=prevF;
}
function go(s,fromHash){scr=s;sheet=null;render();try{localStorage.setItem('dmb-proto2',JSON.stringify({view,scr}))}catch(e){}const h=view+'-'+scr;if(!fromHash&&location.hash.slice(1)!==h)location.hash=h}
function toast(m){clearTimeout(toastT);$('.toast')?.remove();const t=document.createElement('div');t.className='toast';t.setAttribute('role','status');t.textContent=m;$('#screen').appendChild(t);toastT=setTimeout(()=>t.remove(),2600)}
function on(sel,fn){$('#screen').querySelectorAll(sel).forEach(b=>b.addEventListener('click',e=>fn(b,e)))}
function bind(){
 on('[data-go]',b=>{go(b.dataset.go);if(b.dataset.toast)toast(b.dataset.toast)});
 on('[data-toast]:not([data-go])',b=>{if(b.hasAttribute('data-close-btn')){sheet=null;render(true)}toast(b.dataset.toast)});
 on('[data-start]',b=>{ui.startAt=b.dataset.start?+b.dataset.start:0;sheet='ready';render(true)});
 on('[data-go-session]',()=>startSession(ui.startAt));
 on('[data-sheet]',b=>{sheet=b.dataset.sheet;render(true)});
 on('[data-close-btn]:not([data-toast])',()=>{sheet=null;render(true)});
 $('#screen').querySelector('.sheet[data-close]')?.addEventListener('click',e=>{if(e.target.classList.contains('sheet')){sheet=null;render(true)}});
 on('[data-quit]',()=>{sess=null;sheet=null;render()});
 on('[data-ready]',b=>{ui.ready=+b.dataset.ready;render(true)});
 on('[data-step]',b=>{const e=EX[sess.ex],s=sess.logs[sess.ex][curSet(sess.ex)];if(b.dataset.step==='kg')s.kg=Math.max(0,+(s.kg+e.step*b.dataset.d).toFixed(2));else s.reps=Math.max(1,s.reps+(e.kg?1:5)*b.dataset.d);
  for(const x of sess.logs[sess.ex])if(!x.done&&x!==s){x.kg=s.kg}render(true)});
 on('[data-done]',()=>{const ls=sess.logs[sess.ex];ls[curSet(sess.ex)].done=1;const more=curSet(sess.ex)>=0||sess.ex<EX.length-1;if(more)sess.rest={left:EX[sess.ex].rest,total:EX[sess.ex].rest};render(true)});
 on('[data-next]',()=>{sess.ex++;sess.rest=null;render();$('#fbody')&&($('#fbody').scrollTop=0)});
 on('[data-jump]',b=>{sess.ex=Math.max(0,Math.min(EX.length-1,sess.ex+ +b.dataset.jump));sess.rest=null;render()});
 on('[data-rest]',b=>{const v=b.dataset.rest;if(v==='skip')sess.rest=null;else{sess.rest.left=Math.max(1,sess.rest.left+ +v);sess.rest.total=Math.max(sess.rest.total,sess.rest.left)}render(true)});
 on('[data-finish]',()=>{sess.phase='summary';sess.rest=null;render()});
 on('[data-rpe]',b=>{ui.rpe=+b.dataset.rpe;render(true)});
 on('[data-send]',()=>{sess=null;ui.done.qua=1;scr='inicio';render();toast('Treino enviado ao Dan. Bom trabalho!')});
 on('[data-evo]',b=>{ui.evo=b.dataset.evo;render(true)});
 on('[data-qa]',b=>{ui.qa[b.dataset.qa]=+b.dataset.v;render(true)});
 on('[data-tog]',b=>{ui.tog[b.dataset.tog]=ui.tog[b.dataset.tog]?0:1;render(true)});
 on('.seg button:not([data-evo])',b=>b.parentNode.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',x===b)));
 on('[data-vs]',b=>{ui.vsrc[b.dataset.vs]=b.dataset.src;render(true)});
 on('[data-day]',b=>{ui.day=b.dataset.day;render(true)});
 on('[data-wday]',b=>{ui.wday=+b.dataset.wday;render(true)});
 $('#screen').querySelectorAll('.thumb').forEach(t=>{const f=ev=>{ev.stopPropagation();if(t.classList.contains('sm')){t.closest('[data-start]')?.click();return}if(t.classList.contains('on'))return;const yt=t.querySelector('.src')?.textContent==='YouTube';t.classList.add('on');t.insertAdjacentHTML('beforeend',`<span class="msg">No app, o vídeo ${yt?'do YouTube':'do Dan'} toca aqui. Toque duas vezes para tela cheia.</span>`)};t.addEventListener('click',f);t.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f(e)}})});
}
function setView(v){view=v;sess=null;sheet=null;go(VIEWS[v].tabs[0][0])}
function nav(){
 const one=ACTIVE().length<2;$('#views').hidden=one;document.querySelector('.mbar').hidden=one;
 $('#views').innerHTML=ACTIVE().map(([k,v])=>`<button data-view="${k}" aria-pressed="${k===view}"><b>${v.n}</b><span>${v.d}</span></button>`).join('');
 $('#views').querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
 const m=$('#mview');m.innerHTML=ACTIVE().map(([k,v])=>`<option value="${k}"${k===view?' selected':''}>${v.n}</option>`).join('');m.onchange=()=>setView(m.value);
}
window.addEventListener('hashchange',()=>{const [v,s]=location.hash.slice(1).split('-');if(VIEWS[v]&&!VIEWS[v].standby&&(S[s]||S[s+'_aluno'])&&(v!==view||s!==scr)){view=v;sess=null;go(s,true)}});
try{const s=JSON.parse(localStorage.getItem('dmb-proto2')||'null');if(s&&VIEWS[s.view]&&!VIEWS[s.view].standby){view=s.view;scr=s.scr}}catch(e){}
{const [v,s]=location.hash.slice(1).split('-');if(VIEWS[v]&&!VIEWS[v].standby&&(S[s]||S[s+'_aluno'])){view=v;scr=s}}
if(!VIEWS[view].tabs.some(t=>t[0]===scr)&&scr!=='login')scr='inicio';
render();
})();
