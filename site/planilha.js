/* ================= MINHA PLANILHA DE TREINO =================
   A pessoa anexa a planilha (Excel, CSV, ODS) ou cola as células do Google Sheets/Excel.
   O leitor reconhece as colunas mais comuns (exercício, séries, repetições, carga, descanso,
   observações, método, RPE/RIR, cadência, vídeo) e o jeito de separar os treinos (uma aba por
   treino, uma coluna "Treino/Dia" ou linhas de título como "Treino A"). Tudo fica salvo na conta
   da pessoa (área privada) e no aparelho. */
const XLSX_URL='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
let xlsxP=null;
const loadXlsx=()=>{if(!xlsxP)xlsxP=window.XLSX?Promise.resolve():loadScript(XLSX_URL);return xlsxP};
const PL_NORM=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
const PL_COLS=[ // ordem importa: o primeiro que casar fica com a coluna
 ['treino',/^(treino|dia|sessao|divisao|ficha|rotina)\b/],
 ['video',/(video|link|url|youtube)/],
 ['obs',/(obs|nota|coment|dica|observ|instru)/],
 ['metodo',/(metodo|tecnica|estrategia)/],
 ['rpe',/(rpe|rir|pse|esforco|intensidade)/],
 ['cad',/(cadencia|tempo de exec|^tut)/],
 ['desc',/(descanso|interv|pausa|rest|recup)/],
 ['carga',/(carga|peso|^kg|load|kg$)/],
 ['reps',/(rep|repeti|reps|^rep)/],
 ['series',/(^series?$|^sets?$|^series|^ser\.?$|^sx|^n.? ?series|series)/],
 ['bloco',/(bloco|grupo|musculo|grupamento|regiao|fase)/],
 ['ex',/(exerc|movimento|atividade|^nome|^exercicio)/]
];
const PL_BLOCO_RE=/^(aquecimento|principal|parte|bloco|alongamento|mobilidade|ativacao|core|finalizador|circuito|conjugad|bi-?set|tri-?set|cardio|resfriamento|volta a calma|preparacao|forca|metcon|wod|skill|tecnica)\b/;
const PL_TREINO_RE=/^(treino|dia|sessao|ficha|rotina)\s*[\w\d]|^(segunda|terca|quarta|quinta|sexta|sabado|domingo)\b|^(seg|ter|qua|qui|sex|sab|dom)\b/;
const plId=()=>Math.random().toString(36).slice(2,9);
function plCell(v){if(v==null)return '';if(typeof v==='number')return String(Math.round(v*100)/100).replace('.',',');return String(v).trim()}
// "3x10", "4 x 8-10", "3×12" → séries e reps
function plSetsReps(s){const m=String(s).match(/^\s*(\d+)\s*[x×X*]\s*(.+)$/);return m?{series:m[1],reps:m[2].trim()}:null}
// descanso em segundos: "60", "60s", "1'30", "1:30", "1 min", "90 seg"
function plRest(s){const t=PL_NORM(s);if(!t)return 0;let m;
  if((m=t.match(/^(\d+)\s*[:'´]\s*(\d{1,2})/)))return +m[1]*60+ +m[2];
  if((m=t.match(/^(\d+(?:[.,]\d+)?)\s*['´’]\s*$/)))return Math.round(parseFloat(m[1].replace(',','.'))*60);
  if((m=t.match(/^(\d+(?:[.,]\d+)?)\s*(min|m\b|minutos?)/)))return Math.round(parseFloat(m[1].replace(',','.'))*60);
  if((m=t.match(/^(\d+)\s*(s|seg|segundos?|")?\b/)))return +m[1];return 0}
function plHeaderMap(row){const map={};let hits=0;
  row.forEach((c,i)=>{const n=PL_NORM(c);if(!n||n.length>40)return;for(const [k,re] of PL_COLS){if(re.test(n)&&map[k]==null){map[k]=i;hits++;break}}});
  return {map,hits}}
// lê uma tabela (linhas x colunas) e devolve treinos
function plParseRows(rows,sheetName){
  rows=rows.map(r=>(r||[]).map(plCell));
  while(rows.length&&rows[rows.length-1].every(c=>!c))rows.pop();
  let hi=-1,best={map:{},hits:0};
  for(let i=0;i<Math.min(rows.length,20);i++){const h=plHeaderMap(rows[i]);if(h.hits>best.hits&&h.map.ex!=null){best=h;hi=i}}
  let map=best.map;
  if(hi<0||best.hits<2){ // sem cabeçalho reconhecível: 1ª coluna com texto é o exercício
    hi=-1;map={ex:0,series:1,reps:2,carga:3,desc:4,obs:5}}
  const treinos=[];let cur=null;const get=(r,k)=>map[k]!=null?(r[map[k]]||''):'';
  const novo=nome=>{cur={id:plId(),nome:nome||sheetName||'Treino',itens:[]};treinos.push(cur);return cur};
  const byName={};
  // título do treino logo acima do cabeçalho (ex.: "TREINO A - Peito")
  for(let k=hi-1;k>=Math.max(0,hi-3);k--){const f=rows[k].filter(Boolean);if(f.length===1&&PL_TREINO_RE.test(PL_NORM(f[0]))){novo(f[0]);break}}
  for(let i=hi+1;i<rows.length;i++){const r=rows[i];const filled=r.filter(Boolean);if(!filled.length)continue;
    // cabeçalho repetido (cada treino com o seu): atualiza as colunas e segue
    const hh=plHeaderMap(r);if(hh.hits>=2&&hh.map.ex!=null){map=hh.map;continue}
    const ex=get(r,'ex');
    // linha com uma célula só: título de treino, título de bloco ou exercício sem detalhes
    if(filled.length===1&&(!ex||ex===filled[0])){const t=filled[0],n=PL_NORM(t);
      if(PL_TREINO_RE.test(n)){if(!(cur&&!cur.itens.length&&treinos.length===1&&cur.nome===sheetName))novo(t);else cur.nome=t;continue}
      if(PL_BLOCO_RE.test(n)||/:$/.test(t)||(t===t.toUpperCase()&&/[A-Z]/.test(t))||!ex){(cur||novo()).itens.push({id:plId(),tipo:'titulo',nome:t.replace(/:$/,'')});continue}}
    if(!ex)continue;
    // coluna Treino/Dia separa os treinos
    const tn=get(r,'treino');
    if(tn){if(!byName[tn]){byName[tn]=novo(tn)}cur=byName[tn]}else if(!cur)novo();
    const bl=get(r,'bloco');
    if(bl&&cur._bl!==bl){cur._bl=bl;cur.itens.push({id:plId(),tipo:'titulo',nome:bl})}
    let series=get(r,'series'),reps=get(r,'reps');
    const sr=plSetsReps(series)||plSetsReps(reps);if(sr){series=sr.series;reps=reps&&!plSetsReps(reps)?reps:sr.reps}
    cur.itens.push({id:plId(),tipo:'ex',nome:ex,series,reps,carga:get(r,'carga'),desc:get(r,'desc'),obs:get(r,'obs'),metodo:get(r,'metodo'),rpe:get(r,'rpe'),cad:get(r,'cad'),video:get(r,'video')});
  }
  treinos.forEach(t=>delete t._bl);
  return treinos.filter(t=>t.itens.some(x=>x.tipo==='ex'));
}
// texto colado (do Sheets/Excel vem separado por tab) ou CSV
function plParseText(txt){
  const lines=txt.replace(/\r/g,'').split('\n');
  const sep=lines.some(l=>l.includes('\t'))?'\t':(lines.filter(l=>l.includes(';')).length>lines.filter(l=>l.includes(',')).length?';':',');
  const split=l=>{if(sep==='\t')return l.split('\t');const out=[];let cur='',q=false;for(const ch of l){if(ch==='"'){q=!q;continue}if(ch===sep&&!q){out.push(cur);cur=''}else cur+=ch}out.push(cur);return out};
  return plParseRows(lines.map(split),'Treino');
}
async function plParseFile(file){
  const name=file.name.replace(/\.[^.]+$/,'');
  if(/\.(csv|tsv|txt)$/i.test(file.name)){return {nome:name,treinos:plParseText(await file.text())}}
  await loadXlsx();
  const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});
  let treinos=[];
  wb.SheetNames.forEach(sn=>{const rows=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,raw:false,defval:''});const ts=plParseRows(rows,sn);
    // aba com um treino só: usa o nome da aba
    if(ts.length===1&&!PL_TREINO_RE.test(PL_NORM(ts[0].nome)))ts[0].nome=sn;treinos=treinos.concat(ts)});
  return {nome:name,treinos};
}

/* ---------- armazenamento: aparelho + área privada da conta ---------- */
const PL={d:null,db:null,uid:null,t:null,
  load(){try{this.d=JSON.parse(localStorage.getItem('dm-planilha')||'null')}catch(e){this.d=null}},
  save(){try{localStorage.setItem('dm-planilha',JSON.stringify(this.d))}catch(e){}
    if(!this.db||!this.uid)return;clearTimeout(this.t);this.t=setTimeout(()=>{this.db.doc('data/users/'+this.uid+'/planilha').set({json:JSON.stringify(this.d||null),t:new Date().toISOString()}).catch(()=>{})},900)},
  async connect(onChange){if(typeof db==='undefined'||!db||!uid)return;this.db=db;this.uid=uid;
    try{const s=await db.doc('data/users/'+uid+'/planilha').get();const remote=s.exists?JSON.parse(s.data().json||'null'):null;
      if(remote&&(!this.d||(remote.atualizado||'')>(this.d.atualizado||''))){this.d=remote;try{localStorage.setItem('dm-planilha',JSON.stringify(remote))}catch(e){}onChange&&onChange()}
      else if(this.d&&!remote)this.save()}catch(e){this.db=null}},
  where(){return this.db?'Salva na sua conta (só você vê).':'Salva neste aparelho.'}
};
PL.load();

T.planilha={html:`<div class="pl" id="pl-root"></div>`,
 init(el){
  const root=byId('pl-root');let ti=0,edit=false,sess={},restT=null;
  const P=()=>PL.d;
  const touch=()=>{P().atualizado=new Date().toISOString();PL.save()};
  document.addEventListener('dm-db',()=>PL.connect(render));if(typeof db!=='undefined'&&db)PL.connect(render);
  const last=(tid,iid)=>{const L=(P().log||[]).filter(l=>l.treino===tid&&l.sets&&l.sets[iid]);return L.length?L[L.length-1]:null};
  function lastTxt(tid,iid){const l=last(tid,iid);if(!l)return '';const s=l.sets[iid].filter(x=>x.ok);if(!s.length)return '';
    const kgs=s.map(x=>x.kg).filter(Boolean);return `Última vez (${new Date(l.data).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})}): ${s.length} série${s.length>1?'s':''}${kgs.length?' · '+[...new Set(kgs)].join(' / ')+' kg':''}`}
  const nSeries=it=>{const n=parseInt(String(it.series).match(/\d+/)?.[0]||'0',10);return Math.max(1,Math.min(12,n||1))};
  const kgOf=s=>String(s||'').match(/\d+(?:[.,]\d+)?/)?.[0]?.replace('.',',')||'';
  // ---- tela vazia: anexar ----
  function renderEmpty(msg){
    root.innerHTML=`<div class="pl-drop" id="pl-drop">
      <b>Anexe a sua planilha de treino</b>
      <span>Excel (.xlsx, .xls), CSV ou OpenDocument. Pode ter uma aba por treino, uma coluna "Treino" ou títulos como "Treino A".</span>
      <label class="btn" for="pl-file">Escolher arquivo</label><input type="file" id="pl-file" accept=".xlsx,.xls,.xlsm,.ods,.csv,.tsv,.txt" hidden>
      <button class="btn ghost" type="button" id="pl-paste-btn">Colar do Google Sheets ou Excel</button>
    </div>
    <div class="field" id="pl-paste" hidden><label for="pl-txt">Selecione as células na planilha, copie e cole aqui (inclua a linha de títulos)</label><textarea id="pl-txt" placeholder="Exercício	Séries	Reps	Carga	Descanso"></textarea><button class="btn" type="button" id="pl-paste-go">Montar treino</button></div>
    <p class="hint" id="pl-msg">${msg?esc(msg):''}</p>
    <div class="verdict"><b>Como a planilha é lida</b><span>Colunas reconhecidas pelo nome: Exercício, Séries, Repetições (ou "3x10"), Carga, Descanso, Método, RPE/RIR, Cadência, Observações e Vídeo. A ordem não importa e colunas a mais são ignoradas.</span><span>Depois de montar, dá para editar tudo aqui mesmo.</span>
      <button class="btn ghost" type="button" id="pl-model">Baixar planilha modelo</button></div>`;
    byId('pl-file').onchange=async e=>{const f=e.target.files[0];if(!f)return;byId('pl-msg').textContent='Lendo a planilha…';
      try{const r=await plParseFile(f);accept(r)}catch(err){byId('pl-msg').textContent='Não consegui ler este arquivo. Tente salvar como .xlsx ou .csv, ou cole as células.'}};
    byId('pl-paste-btn').onclick=()=>{byId('pl-paste').hidden=false;byId('pl-txt').focus()};
    byId('pl-paste-go').onclick=()=>accept({nome:'Minha planilha',treinos:plParseText(val('pl-txt'))});
    byId('pl-model').onclick=baixarModelo;
    const dz=byId('pl-drop');['dragover','dragenter'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('on')}));
    ['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,()=>dz.classList.remove('on')));
    dz.addEventListener('drop',async e=>{e.preventDefault();const f=e.dataTransfer.files[0];if(f){try{accept(await plParseFile(f))}catch(err){byId('pl-msg').textContent='Não consegui ler este arquivo.'}}});
  }
  function accept(r){
    if(!r.treinos.length){byId('pl-msg').textContent='Não encontrei exercícios. Confira se existe uma coluna "Exercício" (ou se a primeira coluna tem os nomes dos exercícios).';return}
    PL.d={nome:r.nome,treinos:r.treinos,log:(PL.d&&PL.d.log)||[],criado:new Date().toISOString()};ti=0;sess={};touch();render();
  }
  // ---- treino ----
  function render(){
    if(!P()||!P().treinos||!P().treinos.length)return renderEmpty();
    const ts=P().treinos;ti=Math.min(ti,ts.length-1);const t=ts[ti];
    const nEx=t.itens.filter(x=>x.tipo==='ex').length,s=sess[t.id]||{};
    const doneSets=Object.values(s).reduce((a,v)=>a+v.filter(x=>x.ok).length,0),totSets=t.itens.filter(x=>x.tipo==='ex').reduce((a,x)=>a+nSeries(x),0);
    root.innerHTML=`<div class="pl-top"><div><p class="eyebrow">Minha planilha</p><h4 class="pl-name">${esc(P().nome)}</h4></div>
       <div class="pl-acts"><button class="chip" type="button" id="pl-edit" aria-pressed="${edit}">${edit?'Concluir edição':'Editar'}</button><button class="chip" type="button" id="pl-more" aria-haspopup="true">Mais</button></div></div>
      <div class="pl-menu" id="pl-menu" hidden><button type="button" data-m="nova">Anexar outra planilha</button><button type="button" data-m="baixar">Baixar como planilha</button><button type="button" data-m="hist">Histórico de treinos</button><button type="button" data-m="apagar">Remover planilha</button></div>
      <div class="pl-tabs" role="tablist">${ts.map((x,i)=>`<button type="button" role="tab" class="chip" data-ti="${i}" aria-pressed="${i===ti}">${esc(x.nome)}</button>`).join('')}${edit?'<button type="button" class="chip" id="pl-addt">+ Treino</button>':''}</div>
      ${edit?`<div class="pl-tname"><input id="pl-tn" value="${esc(t.nome)}" aria-label="Nome do treino">${ts.length>1?'<button class="chip" type="button" id="pl-delt">Excluir treino</button>':''}</div>`:''}
      <div class="pl-prog"><span>${nEx} exercício${nEx!==1?'s':''} · ${doneSets}/${totSets} séries feitas</span><div class="track"><i style="width:${totSets?Math.round(doneSets/totSets*100):0}%"></i></div></div>
      <div class="pl-list">${t.itens.map((it,i)=>it.tipo==='titulo'?titulo(it,i):card(t,it,i)).join('')}</div>
      ${edit?`<div class="pl-add"><button class="btn ghost" type="button" id="pl-addex">+ Exercício</button><button class="btn ghost" type="button" id="pl-addti">+ Título de bloco</button></div>`:
        `<button class="btn" type="button" id="pl-fim" ${doneSets?'':'disabled'}>Concluir treino</button><p class="hint">${esc(PL.where())}</p>`}
      <div class="pl-rest" id="pl-rest" hidden><span>Descanso</span><b id="pl-rest-t">0:00</b><button class="chip" type="button" id="pl-rest-x">Pular</button></div>`;
    bind(t);
  }
  const titulo=(it,i)=>edit?`<div class="pl-ti"><input data-f="nome" data-i="${i}" value="${esc(it.nome)}" aria-label="Título do bloco">${ctl(i)}</div>`:`<p class="pl-ti">${esc(it.nome)}</p>`;
  const ctl=i=>`<span class="pl-ctl"><button type="button" class="chip" data-up="${i}" aria-label="Subir">↑</button><button type="button" class="chip" data-dn="${i}" aria-label="Descer">↓</button><button type="button" class="chip" data-del="${i}" aria-label="Excluir">✕</button></span>`;
  const F=[['series','Séries'],['reps','Reps'],['carga','Carga'],['desc','Descanso'],['metodo','Método'],['rpe','RPE/RIR'],['cad','Cadência'],['obs','Observação'],['video','Link do vídeo']];
  function card(t,it,i){
    if(edit)return `<div class="pl-card ed"><div class="pl-ch"><input class="pl-en" data-f="nome" data-i="${i}" value="${esc(it.nome)}" aria-label="Exercício">${ctl(i)}</div>
      <div class="pl-eg">${F.map(([k,l])=>`<label><span>${l}</span><input data-f="${k}" data-i="${i}" value="${esc(it[k]||'')}"></label>`).join('')}</div></div>`;
    const n=nSeries(it),st=((sess[t.id]||{})[it.id])||Array.from({length:n},()=>({ok:false,kg:kgOf(it.carga)}));
    const chips=[it.series&&it.reps?`${esc(it.series)} × ${esc(it.reps)}`:it.series?esc(it.series)+' séries':it.reps?esc(it.reps)+' reps':'',it.carga?esc(it.carga)+(/\d$/.test(it.carga)?' kg':''):'',it.desc?'⏱ '+esc(it.desc):'',it.metodo?esc(it.metodo):'',it.rpe?'RPE/RIR '+esc(it.rpe):'',it.cad?'Cadência '+esc(it.cad):''].filter(Boolean);
    const vid=/^https:\/\//i.test(it.video||'')?`<a class="chip" href="${esc(it.video)}" target="_blank" rel="noopener">Ver vídeo</a>`:'';
    const lt=lastTxt(t.id,it.id);
    return `<div class="pl-card${st.every(x=>x.ok)?' done':''}"><div class="pl-ch"><b>${esc(it.nome)}</b>${vid}</div>
      ${chips.length?`<div class="pl-tags">${chips.map(c=>`<span>${c}</span>`).join('')}</div>`:''}
      ${it.obs?`<p class="pl-obs">${esc(it.obs)}</p>`:''}
      <div class="pl-sets">${st.map((x,j)=>`<div class="pl-set${x.ok?' ok':''}"><button type="button" class="pl-chk" data-set="${i}:${j}" aria-pressed="${x.ok}" aria-label="Série ${j+1}">${x.ok?'✓':j+1}</button><input inputmode="decimal" data-kg="${i}:${j}" value="${esc(x.kg)}" placeholder="kg" aria-label="Carga da série ${j+1}"></div>`).join('')}</div>
      ${lt?`<p class="hint" style="margin:0">${esc(lt)}</p>`:''}</div>`;
  }
  function bind(t){
    root.querySelectorAll('[data-ti]').forEach(b=>b.onclick=()=>{ti=+b.dataset.ti;render()});
    byId('pl-edit').onclick=()=>{edit=!edit;render()};
    byId('pl-more').onclick=()=>{byId('pl-menu').hidden=!byId('pl-menu').hidden};
    root.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>menu(b.dataset.m));
    if(edit){
      root.querySelectorAll('input[data-f]').forEach(inp=>inp.onchange=()=>{t.itens[+inp.dataset.i][inp.dataset.f]=inp.value.trim();touch()});
      byId('pl-tn').onchange=e=>{t.nome=e.target.value.trim()||t.nome;touch();render()};
      const mv=(i,d)=>{const j=i+d;if(j<0||j>=t.itens.length)return;[t.itens[i],t.itens[j]]=[t.itens[j],t.itens[i]];touch();render()};
      root.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>mv(+b.dataset.up,-1));
      root.querySelectorAll('[data-dn]').forEach(b=>b.onclick=()=>mv(+b.dataset.dn,1));
      root.querySelectorAll('[data-del]').forEach(b=>b.onclick=()=>{if(confirm('Excluir este item?')){t.itens.splice(+b.dataset.del,1);touch();render()}});
      byId('pl-addex').onclick=()=>{t.itens.push({id:plId(),tipo:'ex',nome:'Novo exercício',series:'3',reps:'10',carga:'',desc:'60s'});touch();render()};
      byId('pl-addti').onclick=()=>{t.itens.push({id:plId(),tipo:'titulo',nome:'Novo bloco'});touch();render()};
      byId('pl-addt').onclick=()=>{P().treinos.push({id:plId(),nome:'Treino '+String.fromCharCode(65+P().treinos.length),itens:[]});ti=P().treinos.length-1;touch();render()};
      const dt=byId('pl-delt');if(dt)dt.onclick=()=>{if(confirm('Excluir o treino "'+t.nome+'"?')){P().treinos.splice(ti,1);ti=0;touch();render()}};
      return}
    const S=()=>{sess[t.id]=sess[t.id]||{};return sess[t.id]};
    const ensure=(i)=>{const it=t.itens[i];const s=S();if(!s[it.id])s[it.id]=Array.from({length:nSeries(it)},()=>({ok:false,kg:kgOf(it.carga)}));return s[it.id]};
    root.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>{const [i,j]=b.dataset.set.split(':').map(Number);const st=ensure(i);st[j].ok=!st[j].ok;
      if(st[j].ok){const r=plRest(t.itens[i].desc);if(r)rest(r)}render()});
    root.querySelectorAll('[data-kg]').forEach(inp=>inp.onchange=()=>{const [i,j]=inp.dataset.kg.split(':').map(Number);ensure(i)[j].kg=inp.value.trim()});
    const fim=byId('pl-fim');if(fim)fim.onclick=()=>{const s=S();P().log=(P().log||[]).concat([{treino:t.id,nome:t.nome,data:new Date().toISOString(),sets:JSON.parse(JSON.stringify(s))}]).slice(-120);
      delete sess[t.id];touch();stopRest();render();const h=root.querySelector('.hint');if(h)h.textContent='Treino concluído e salvo no histórico. '+PL.where()};
    byId('pl-rest-x').onclick=stopRest;if(restT)byId('pl-rest').hidden=false;
  }
  // ---- descanso entre séries ----
  let restEnd=0;
  function rest(sec){restEnd=Date.now()+sec*1000;if(typeof audioUnlock==='function')audioUnlock();clearInterval(restT);
    restT=setInterval(()=>{const left=Math.ceil((restEnd-Date.now())/1000),box=byId('pl-rest');if(!box){clearInterval(restT);restT=null;return}
      box.hidden=false;byId('pl-rest-t').textContent=Math.floor(Math.max(0,left)/60)+':'+String(Math.max(0,left)%60).padStart(2,'0');
      if(left<=3&&left>=1&&typeof cueCount==='function'&&box.dataset.l!=left){box.dataset.l=left;cueCount(left)}
      if(left<=0){if(typeof cueGo==='function')cueGo('work','Próxima série');stopRest()}},250)}
  function stopRest(){clearInterval(restT);restT=null;const b=byId('pl-rest');if(b)b.hidden=true}
  // ---- menu ----
  async function menu(m){byId('pl-menu').hidden=true;
    if(m==='nova'){if(confirm('Anexar outra planilha substitui a atual (o histórico continua). Continuar?')){PL.d={...P(),treinos:[]};renderEmpty()}}
    else if(m==='apagar'){if(confirm('Remover a planilha e o histórico deste treino?')){PL.d=null;PL.save();renderEmpty('Planilha removida.')}}
    else if(m==='baixar')baixar();
    else if(m==='hist')hist();
  }
  function hist(){const L=(P().log||[]).slice().reverse();
    root.innerHTML=`<div class="pl-top"><div><p class="eyebrow">Histórico</p><h4 class="pl-name">${esc(P().nome)}</h4></div><div class="pl-acts"><button class="chip" type="button" id="pl-back">← Voltar</button></div></div>
      ${L.length?`<div class="table-wrap"><table class="splits"><thead><tr><th>Data</th><th>Treino</th><th>Séries</th></tr></thead><tbody>${L.map(l=>`<tr><td>${new Date(l.data).toLocaleDateString('pt-BR')}</td><td>${esc(l.nome)}</td><td class="num">${Object.values(l.sets||{}).reduce((a,v)=>a+v.filter(x=>x.ok).length,0)}</td></tr>`).join('')}</tbody></table></div>`:'<p class="hint">Nenhum treino concluído ainda.</p>'}`;
    byId('pl-back').onclick=render}
  // ---- exportar ----
  const ROWHEAD=['Treino','Exercício','Séries','Repetições','Carga','Descanso','Método','RPE/RIR','Cadência','Observações','Vídeo'];
  async function saveFile(name,blob){let dl=null;try{dl=window.claude?.use?await claude.use('downloads'):null}catch(e){}
    if(dl){try{await dl.save({filename:name,data:blob});return}catch(e){}}
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}
  async function toXlsx(rows,name){await loadXlsx();const ws=XLSX.utils.aoa_to_sheet(rows);ws['!cols']=rows[0].map((h,i)=>({wch:i===1?28:i===9?32:12}));
    const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Treinos');
    const out=XLSX.write(wb,{bookType:'xlsx',type:'array'});return new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
  async function baixar(){const rows=[ROWHEAD];P().treinos.forEach(t=>{let bl='';t.itens.forEach(it=>{if(it.tipo==='titulo'){rows.push([t.nome,it.nome]);return}
      rows.push([t.nome,it.nome,it.series,it.reps,it.carga,it.desc,it.metodo,it.rpe,it.cad,it.obs,it.video])})});
    try{await saveFile((P().nome||'treino').replace(/[^\w\- ]+/g,'')+'.xlsx',await toXlsx(rows))}catch(e){alert('Não foi possível gerar o arquivo agora.')}}
  async function baixarModelo(){const rows=[ROWHEAD,
      ['Treino A','Agachamento livre','4','8-10','60','90s','','RIR 2','3-0-1','Desça até abaixo do paralelo',''],
      ['Treino A','Leg press','3','12','140','60s','Drop-set na última','','','',''],
      ['Treino A','Cadeira extensora','3','15','40','45s','','RPE 8','','',''],
      ['Treino B','Supino reto','4','6-8','70','2 min','','RIR 1','','',''],
      ['Treino B','Remada curvada','4','10','50','90s','','','','Coluna neutra',''],
      ['Treino B','Desenvolvimento com halteres','3','12','16','60s','Bi-set com elevação lateral','','','','']];
    try{await saveFile('modelo-planilha-dan-malta-tools.xlsx',await toXlsx(rows))}catch(e){alert('Não foi possível gerar o modelo agora.')}}
  render();
 }};
window.DMplParse={plParseRows,plParseText,plRest,plSetsReps};
