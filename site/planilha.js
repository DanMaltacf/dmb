/* ================= MINHA PLANILHA DE TREINO =================
   A pessoa anexa a planilha (Excel, CSV, ODS) ou cola as células do Google Sheets/Excel.
   O leitor reconhece as colunas mais comuns (exercício, séries, repetições, carga, descanso,
   observações, método, RPE/RIR, cadência, vídeo) e o jeito de separar os treinos (uma aba por
   treino, uma coluna "Treino/Dia" ou linhas de título como "Treino A"). Tudo fica salvo na conta
   da pessoa (área privada) e no aparelho. */
const XLSX_URL='https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
let xlsxP=null,pdfP=null;
const PDF_URL='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.min.js',PDFW_URL='https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/build/pdf.worker.min.js';
// o worker do pdf.js roda na própria página (script carregado antes), sem depender de Worker de outro domínio
const loadPdf=()=>{if(!pdfP)pdfP=(window.pdfjsLib?Promise.resolve():loadScript(PDF_URL)).then(()=>window.pdfjsWorker?null:loadScript(PDFW_URL)).then(()=>{pdfjsLib.GlobalWorkerOptions.workerSrc=PDFW_URL});return pdfP};
const loadXlsx=()=>{if(!xlsxP)xlsxP=window.XLSX?Promise.resolve():loadScript(XLSX_URL);return xlsxP};
const PL_NORM=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
const PL_COLS=[ // ordem importa: o primeiro que casar fica com a coluna
 ['treino',/^(treino|dia|sessao|divisao|ficha|rotina)\b/],
 ['video',/(video|link|url|youtube)/],
 ['pct',/(^%|% ?(do )?1 ?rm|percent|^%rm|^pct)/],
 ['obs',/(obs|nota|note|coment|dica|observ|instru)/],
 ['metodo',/(metodo|tecnica|estrategia)/],
 ['rpe',/(rpe|rir|pse|esforco|intensidade)/],
 ['cad',/(cadencia|tempo de exec|^tut)/],
 ['desc',/(descanso|interv|pausa|rest|recup)/],
 ['carga',/(carga|peso|^kg|load|kg$|^weight)/],
 ['ignorar',/(volume|tonnage|tonelagem|total)/],
 ['reps',/(rep|repeti|reps|^rep)/],
 ['series',/(^series?$|^sets?$|^series|^ser\.?$|^sx|^n.? ?series|series)/],
 ['bloco',/(bloco|grupo|musculo|grupamento|regiao|fase)/],
 ['ex',/(exerc|movimento|atividade|^nome|^exercicio|^exercise|^lift$)/]
];
const PL_BLOCO_RE=/^(aquecimento|principal|parte|bloco|alongamento|mobilidade|ativacao|core|finalizador|circuito|conjugad|bi-?set|tri-?set|cardio|resfriamento|volta a calma|preparacao|forca|metcon|wod|skill|tecnica)\b/;
const PL_TREINO_RE=/^(treino|dia|sessao|ficha|rotina|day|workout|session)\s*[\w\d]|^(segunda|terca|quarta|quinta|sexta|sabado|domingo)\b|^(seg|ter|qua|qui|sex|sab|dom)\b|^(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\b/;
const PL_TOTAL_RE=/^(weekly )?totals?\b|^total\b|^totais\b/;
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
function plPct(v){const t=String(v||'').replace('%','').replace(',','.').trim();if(!t)return '';const n=parseFloat(t);if(isNaN(n))return '';return String(Math.round((n<=1.5?n*100:n)*10)/10).replace('.',',')}
function plHeaderMap(row){const map={};let hits=0;
  row.forEach((c,i)=>{const n=PL_NORM(c);if(!n||n.length>40)return;for(const [k,re] of PL_COLS){if(re.test(n)&&map[k]==null){map[k]=i;hits++;break}}});
  return {map,hits}}
// lê uma tabela (linhas x colunas) e devolve treinos
function plParseRows(rows,sheetName,strict){
  rows=rows.map(r=>(r||[]).map(plCell));
  while(rows.length&&rows[rows.length-1].every(c=>!c))rows.pop();
  let hi=-1,best={map:{},hits:0};
  for(let i=0;i<Math.min(rows.length,20);i++){const h=plHeaderMap(rows[i]);if(h.hits>best.hits&&h.map.ex!=null){best=h;hi=i}}
  let map=best.map;
  if(hi<0||best.hits<2){ // sem cabeçalho reconhecível: 1ª coluna com texto é o exercício
    if(strict)return [];hi=-1;map={ex:0,series:1,reps:2,carga:3,desc:4,obs:5}}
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
    if(PL_TOTAL_RE.test(PL_NORM(ex||filled[0])))continue;
    // linha sem nome logo abaixo de um exercício: outra faixa de séries/carga do mesmo exercício (comum em LPO)
    if(!ex){const prev=cur&&cur.itens[cur.itens.length-1];
      if(prev&&prev.tipo==='ex'&&(get(r,'series')||get(r,'reps')||get(r,'carga')||get(r,'pct'))){let se=get(r,'series'),re=get(r,'reps');const sr=plSetsReps(se)||plSetsReps(re);if(sr){se=sr.series;re=sr.reps}
        prev.grupos.push({series:se,reps:re,carga:get(r,'carga'),pct:plPct(get(r,'pct'))})}
      continue}
    // coluna Treino/Dia separa os treinos
    const tn=get(r,'treino');
    if(tn){if(!byName[tn]){byName[tn]=novo(tn)}cur=byName[tn]}else if(!cur)novo();
    const bl=get(r,'bloco');
    if(bl&&cur._bl!==bl){cur._bl=bl;cur.itens.push({id:plId(),tipo:'titulo',nome:bl})}
    let series=get(r,'series'),reps=get(r,'reps');
    const sr=plSetsReps(series)||plSetsReps(reps);if(sr){series=sr.series;reps=reps&&!plSetsReps(reps)?reps:sr.reps}
    const carga=get(r,'carga'),pct=plPct(get(r,'pct'));
    cur.itens.push({id:plId(),tipo:'ex',nome:ex,grupos:[{series,reps,carga,pct}],series,reps,carga,pct,desc:get(r,'desc'),obs:get(r,'obs'),metodo:get(r,'metodo'),rpe:get(r,'rpe'),cad:get(r,'cad'),video:get(r,'video')});
  }
  treinos.forEach(t=>delete t._bl);
  return treinos.filter(t=>t.itens.some(x=>x.tipo==='ex'));
}
// texto colado (do Sheets/Excel vem separado por tab) ou CSV
function plParseText(txt){
  const lines=txt.replace(/\r/g,'').split('\n');
  const sep=lines.some(l=>l.includes('\t'))?'\t':(lines.filter(l=>l.includes(';')).length>lines.filter(l=>l.includes(',')).length?';':',');
  const split=l=>{if(sep==='\t')return l.split('\t');const out=[];let cur='',q=false;for(const ch of l){if(ch==='"'){q=!q;continue}if(ch===sep&&!q){out.push(cur);cur=''}else cur+=ch}out.push(cur);return out};
  const tab=plParseRows(lines.map(split),'Treino');
  // texto corrido ("Back Squat 4x5 @75%"): usa o leitor de linhas se ele achar mais séries
  const sc=ts=>ts.reduce((a,t)=>a+t.itens.filter(i=>i.tipo==='ex'&&(i.grupos||[{}]).some(g=>g.series||g.reps)).length,0);
  if(sep!=='\t'){try{const ln=plParseLines(lines.map(l=>l.trim()).filter(Boolean),'Treino');if(sc(ln)>sc(tab))return ln}catch(e){}}
  return tab;
}
// 1RM no topo da planilha ("Snatch 1RM | 75 | kg") e base de exercícios com a referência de cada um
const plKey=s=>PL_NORM(s).replace(/clean\s*(&|and|e)\s*jerk/g,'c&j').replace(/arremesso/g,'c&j').replace(/arranco/g,'snatch').replace(/\s+/g,' ').trim();
function plFindRM(rows,all){const rm={};
  (all?rows:rows.slice(0,15)).forEach(r=>{r.forEach((c,i)=>{const m=String(c||'').match(/^(.+?)\s*\(?1\s*rm\)?\s*:?$/i);if(m){const v=parseFloat(String(r[i+1]||'').replace(',','.'));if(v>0)rm[m[1].trim()]=v}});
    const txt=r.join('  ');for(const m of txt.matchAll(/([A-Za-zÀ-ú&][A-Za-zÀ-ú &/]*?)\s*\(?1\s*RM\)?\s*:?\s*(\d+(?:[.,]\d+)?)/gi)){const k=m[1].trim().replace(/^(kg|lbs?)\s+/i,'');const v=parseFloat(m[2].replace(',','.'));if(k&&v>0&&rm[k]==null)rm[k]=v}});
  return rm}
function plFindRefs(rows){const refs={};let h=-1,ci={};
  for(let i=0;i<Math.min(rows.length,10);i++){const r=rows[i].map(PL_NORM);const ref=r.findIndex(c=>/1 ?rm ref|^ref(erencia)?$|^base$/.test(c));if(ref>=0){h=i;ci.ref=ref;ci.names=r.map((c,j)=>/^(name|nome|exercise|exercicio)/.test(c)?j:-1).filter(j=>j>=0);break}}
  if(h<0)return null;const pt=rows[h].map(PL_NORM).findIndex(c=>/nome ?\(?pt|portugu/.test(c));refs._pt={};
  rows.slice(h+1).forEach(r=>{const ref=String(r[ci.ref]||'').trim();const ptn=pt>=0?String(r[pt]||'').trim():'';ci.names.forEach(j=>{const n=String(r[j]||'').trim();if(n){if(ref&&ref!=='—')refs[plKey(n)]=ref;if(ptn&&plKey(ptn)!==plKey(n))refs._pt[plKey(n)]=ptn}})});
  return refs}
// referência pelo nome do exercício quando a planilha não diz
function plGuessRef(nome,rm){const n=plKey(nome),ks=Object.keys(rm),has=k=>ks.find(x=>plKey(x)===k);
  if(/snatch/.test(n))return has('snatch');
  if(/front squat/.test(n))return has('front squat');
  if(/squat/.test(n))return has('back squat')||has('agachamento');
  if(/clean|jerk|c&j|dip & drive|dip and drive/.test(n))return has('c&j')||has('clean');
  return null}
function plApplyRefs(treinos,rm,refs){const rmk={};Object.keys(rm).forEach(k=>rmk[plKey(k)]=k);
  treinos.forEach(t=>t.itens.forEach(it=>{if(it.tipo!=='ex')return;const pt=refs&&refs._pt&&refs._pt[plKey(it.nome)];if(pt)it.pt=pt;let ref=refs&&refs[plKey(it.nome)];
    ref=ref&&rmk[plKey(ref)]||plGuessRef(it.nome,rm);if(!ref||!(it.grupos||[]).some(g=>g.pct))return;
    // só liga ao 1RM se as cargas da planilha baterem com o % (evita recalcular errado depois)
    const ok=it.grupos.every(g=>{const pc=parseFloat(String(g.pct).replace(',','.')),kg=parseFloat(String(g.carga||'').replace(',','.'));if(!pc||!kg)return true;const calc=pc/100*rm[ref];return Math.abs(calc-kg)<=Math.max(1.5,kg*.03)});
    if(ok)it.ref=ref}))}

/* ---------- PDF ---------- */
// texto do PDF em linhas e colunas, pela posição de cada trecho na página
async function plPdfRows(buf){
  await loadPdf();
  const doc=await pdfjsLib.getDocument({data:buf,isEvalSupported:false}).promise;const rows=[],pages=[];let chars=0;
  for(let pn=1;pn<=Math.min(doc.numPages,40);pn++){const pg=await doc.getPage(pn);const tc=await pg.getTextContent();
    const its=tc.items.filter(i=>i.str&&i.str.trim()).map(i=>({s:i.str,x:i.transform[4],y:i.transform[5],w:i.width||0,h:Math.abs(i.transform[3])||10}));
    chars+=its.reduce((a,i)=>a+i.s.trim().length,0);pages.push({n:pn,W:pg.getViewport({scale:1}).width,items:its.map(i=>({...i}))});
    its.sort((a,b)=>b.y-a.y||a.x-b.x);
    const lines=[];its.forEach(i=>{const L=lines.find(l=>Math.abs(l.y-i.y)<=Math.max(2.5,i.h*.35));if(L)L.it.push(i);else lines.push({y:i.y,it:[i]})});
    lines.sort((a,b)=>b.y-a.y).forEach(l=>{l.it.sort((a,b)=>a.x-b.x);const cells=[];let cur=null;
      l.it.forEach(i=>{const gap=cur?i.x-(cur.x+cur.w):1e9,cw=i.w/Math.max(1,i.s.length)||5;
        const dig=cur&&(/\d$/.test(cur.s.trim())||/^\d/.test(i.s.trim()));
        const cont=cur&&(/^[a-zà-ú.,;:)\]\-–]/.test(i.s)||/[\s\-–(]$/.test(cur.s));
        if(cur&&cont&&!dig&&gap>-.5&&gap<Math.max(cw*.6,1.2)){cur.s+=(gap>cw*.25&&!/\s$/.test(cur.s)?' ':'')+i.s;cur.w=i.x+i.w-cur.x}else{cur={s:i.s,x:i.x,w:i.w};cells.push(cur)}});
      rows.push({cells:cells.map(c=>c.s.trim()),xs:cells.map(c=>c.x),page:pn,y:l.y,h:Math.max(...l.it.map(i=>i.h))})});
    rows.push({cells:[],xs:[]}); // linha em branco entre páginas
  }
  return {rows,chars,pages};
}
// alinha as células às colunas do cabeçalho (PDF não tem colunas de verdade, só posições)
function plPdfTable(rows){
  let hi=-1;for(let i=0;i<rows.length;i++){const h=plHeaderMap(rows[i].cells);if(h.hits>=2&&h.map.ex!=null){hi=i;break}}
  if(hi<0)return null;
  let hx=rows[hi].xs,map=plHeaderMap(rows[hi].cells).map;const R=[];
  const col=x=>{let j=0;hx.forEach((v,k)=>{if(x>=v-6)j=k});return j};
  // páginas seguintes só contam se continuarem a mesma tabela (colunas nas mesmas posições)
  const okPage={};const pages=[...new Set(rows.map(r=>r.page).filter(Boolean))];
  pages.forEach(pg=>{const rs=rows.filter(r=>r.page===pg&&r.cells.length);if(!rs.length)return;
    if(rs.some(r=>{const h=plHeaderMap(r.cells);return h.hits>=2&&h.map.ex!=null})){okPage[pg]=true;return}
    const good=rs.filter(r=>r.cells.length>=2&&new Set(r.xs.map(col)).size>=2&&r.xs[0]<hx[Math.min(1,hx.length-1)]-6).length;okPage[pg]=good/rs.length>=.4});
  let fim=false;
  rows.forEach((r,i)=>{if(fim)return;if(i<hi||!r.cells.length){R.push({arr:r.cells,raw:1});return}
    if(r.page&&!okPage[r.page]){fim=true;return}
    if(PL_TOTAL_RE.test(PL_NORM(r.cells[0]))){fim=true;return}
    const hh=plHeaderMap(r.cells);if(hh.hits>=2&&hh.map.ex!=null){hx=r.xs;map=hh.map;R.push({arr:r.cells,raw:1});return}
    if(r.cells.length===1&&(PL_TREINO_RE.test(PL_NORM(r.cells[0]))||PL_BLOCO_RE.test(PL_NORM(r.cells[0])))){R.push({arr:r.cells,raw:1});return}
    const arr=new Array(hx.length).fill('');
    r.cells.forEach((c,k)=>{const j=col(r.xs[k]);arr[j]=arr[j]?arr[j]+' '+c:c});
    const numCols=['series','reps','carga','pct'].map(k=>map[k]).filter(j=>j!=null);
    R.push({arr,y:r.y,h:r.h,page:r.page,num:numCols.some(j=>arr[j])})});
  // texto que quebrou em mais de uma linha dentro da célula: junta à linha da tabela mais próxima
  R.forEach((r,i)=>{if(r.raw||r.num||r.gone)return;let best=null,bd=1e9;
    for(const d of [-2,-1,1,2]){const o=R[i+d];if(!o||o.raw||!o.num||o.page!==r.page)continue;const dy=Math.abs(o.y-r.y);if(dy<bd){bd=dy;best={o,above:d>0}}}
    if(best&&bd<Math.max(1.7*r.h,14)){r.arr.forEach((c,j)=>{if(!c)return;const cur=best.o.arr[j]||'';best.o.arr[j]=best.above?(c+' '+cur).trim():(cur+' '+c).trim()});r.gone=true}});
  return R.filter(r=>!r.gone).map(r=>r.arr);
}
// treino escrito em texto corrido: "Agachamento 4x10 60kg 90s", "Supino - 3 séries de 12", "TREINO A"
function plParseLines(lines,nome){
  const treinos=[];let cur=null;const novo=n=>{cur={id:plId(),nome:n||nome||'Treino',itens:[]};treinos.push(cur);return cur};
  const limpa=t=>t.replace(/^\s*(\d{1,2}[.)]\s+|[•\-–*·▪►]\s*)/,'').trim();
  for(const raw of lines){const t=String(raw||'').replace(/\s+/g,' ').trim();if(!t)continue;const n=PL_NORM(t);
    let m=t.match(/^(.*?)[\s:–\-|]+(\d{1,2})\s*[x×X]\s*(\d+(?:[\-–+]\d+|\s+a\s+\d+)?(?:\s*(?:reps?|repeti\w*))?|m[aá]x\w*|falha)(.*)$/)
       ||t.match(/^(.*?)[\s:–\-|]+(\d{1,2})\s*s[ée]ries?\s*(?:de|x|com)?\s*(\d+(?:[\-–]\d+|\s+a\s+\d+)?)\s*(?:reps?|repeti\w*)?(.*)$/i);
    if(m&&limpa(m[1]).length>1){const resto=m[4]||'';
      const carga=(resto.match(/(\d+(?:[.,]\d+)?)\s*kg/i)||[])[1]||'',pct=(resto.match(/(\d+(?:[.,]\d+)?)\s*%/)||[])[1]||'';
      const desc=(resto.match(/(?:desc\w*|interv\w*|pausa|rest)\s*:?\s*(\d+\s*(?:[:'´]\s*\d+|s|seg\w*|min\w*|")?)/i)||resto.match(/\b(\d+\s*(?:s|seg|segundos|min|minutos|")|\d+\s*[:'´]\s*\d{2})\b/i)||[])[1]||'';
      const rpe=(resto.match(/\b(R[PI][ER]\s*\d+(?:[.,]\d)?)/i)||[])[1]||'';
      const obs=resto.replace(/(\d+(?:[.,]\d+)?)\s*kg/i,'').replace(/(\d+(?:[.,]\d+)?)\s*%/,'').replace(desc,'').replace(rpe,'').replace(/(desc\w*|interv\w*|carga|peso)\s*:?/ig,'').replace(/\(\s*\)/g,'').replace(/\s[–\-|,;]\s/g,' ').replace(/^[\s,;–\-|@]+|[\s,;–\-|]+$/g,'').replace(/\s+/g,' ').trim();
      const series=m[2],reps=m[3].replace(/\s*(reps?|repeti\w*)$/i,'').trim();
      (cur||novo()).itens.push({id:plId(),tipo:'ex',nome:limpa(m[1]).replace(/[\s:–\-|]+$/,''),series,reps,carga,pct:plPct(pct),desc:desc.trim(),rpe,obs,grupos:[{series,reps,carga,pct:plPct(pct)}]});continue}
    if(t.length<=60&&PL_TREINO_RE.test(n)){novo(t.replace(/:$/,''));continue}
    if(t.length<=50&&(PL_BLOCO_RE.test(n)||/:$/.test(t)||(t===t.toUpperCase()&&/[A-ZÀ-Ú]{3}/.test(t)))){(cur||novo()).itens.push({id:plId(),tipo:'titulo',nome:t.replace(/:$/,'')});continue}
    if(/^\s*(\d{1,2}[.)]\s+|[•\-–*·▪►]\s*)\S/.test(t)&&limpa(t).length>2&&!/^(obs|nota)/i.test(limpa(t))){(cur||novo()).itens.push({id:plId(),tipo:'ex',nome:limpa(t),series:'',reps:'',carga:'',grupos:[{series:'',reps:'',carga:'',pct:''}]});continue}
    // observação logo depois de um exercício
    const prev=cur&&cur.itens[cur.itens.length-1];
    if(prev&&prev.tipo==='ex'&&(/^(obs|nota|dica|\*|→|-)/i.test(t)||/^[a-zà-ú]/.test(t))&&t.length<160){prev.obs=(prev.obs?prev.obs+' ':'')+t.replace(/^(obs\.?|nota|dica)\s*:?\s*/i,'');continue}
  }
  treinos.forEach(t=>{const tt=t.itens;while(tt.length&&tt[tt.length-1].tipo==='titulo')tt.pop()});
  return treinos.filter(t=>t.itens.some(x=>x.tipo==='ex'));
}

/* ---------- PDF diagramado (blocos lado a lado: WARM UP | STRENGTH | ACC WORK, METCON...) ---------- */
const PL_SEC_RE=/^(warm ?-?up|aquecimento|mobilidade|ativacao|preparacao|strength|forca|acc(essory)? ?work|acessorios?|metabolic conditioning|metcon|condicionamento|wod|core|skill|tecnica|cardio|finisher|cool ?-?down|alongamento|power|olympic lifting|lpo|gymnastics|ginastica|hyrox|conditioning|engine|bloco [a-z0-9])\b/;
function plPdfLayout(pages,nome){
  const treinos=[];let cur=null;
  const novo=n=>{cur={id:plId(),nome:n,itens:[]};treinos.push(cur);return cur};
  pages.forEach(pg=>{
    // remove texto repetido no mesmo lugar (efeito de sombra)
    const its=[];pg.items.forEach(i=>{if(!its.some(o=>o.s===i.s&&Math.abs(o.x-i.x)<i.h*.3&&Math.abs(o.y-i.y)<i.h*.3))its.push(i)});
    if(!its.length)return;
    const hs=its.map(i=>i.h).sort((a,b)=>a-b),med=hs[Math.floor(hs.length/2)],W=pg.W||Math.max(...its.map(i=>i.x+i.w));
    const N=i=>PL_NORM(i.s).replace(/[*:]/g,'').trim();
    const heads=its.filter(i=>PL_SEC_RE.test(N(i))&&i.h>=med*1.15);
    const tit=its.find(i=>PL_TREINO_RE.test(N(i))&&!heads.includes(i)&&i.h>=med);
    if(!heads.length)return;
    if(tit||!cur)novo(tit?tit.s.trim():(nome||'Treino'));
    // títulos grandes do topo (nome do programa, semana) ficam de fora
    const topHead=Math.max(...heads.map(h=>h.y));
    const body=its.filter(i=>!heads.includes(i)&&i!==tit&&!(i.y>topHead+i.h*.2&&i.h>med*1.15));
    // linhas de títulos de bloco (mesma altura na página)
    const rowsH=[];heads.slice().sort((a,b)=>b.y-a.y).forEach(h=>{const r=rowsH.find(r=>Math.abs(r.y-h.y)<h.h*.6);if(r)r.h.push(h);else rowsH.push({y:h.y,h:[h]})});
    rowsH.forEach((r,ri)=>{const yBot=ri+1<rowsH.length?rowsH[ri+1].y+rowsH[ri+1].h[0].h*.5:-1e9;
      const hsx=r.h.sort((a,b)=>a.x-b.x),cx=hsx.map(h=>h.x+h.w/2);
      hsx.forEach((h,k)=>{const L=k?(cx[k-1]+cx[k])/2:-1e9,Rr=k<hsx.length-1?(cx[k]+cx[k+1])/2:1e9;
        const bi=body.filter(i=>{const c=i.x+i.w/2;return c>=L&&c<Rr&&i.y<h.y-h.h*.2&&i.y>yBot});
        // título do bloco + o que estiver na mesma linha dele (ex.: "(20')")
        const extra=body.filter(i=>Math.abs(i.y-h.y)<h.h*.6&&i.x>h.x&&(i.x+i.w/2)<Rr&&!bi.includes(i));
        cur.itens.push({id:plId(),tipo:'titulo',nome:[h.s.trim()].concat(extra.map(e=>e.s.trim())).join(' ')});
        const larg=Rr-L>W*.55||hsx.length===1;
        plParseBlock(plBlockLines(bi,larg?W:0),cur)})})});
  return treinos.filter(t=>t.itens.some(x=>x.tipo==='ex'));
}
// junta os textos do bloco em linhas; blocos largos são lidos coluna por coluna (esquerda → direita)
function plBlockLines(its,W){
  if(!its.length)return [];
  let cols=[its];
  if(W){const sorted=its.slice().sort((a,b)=>(a.x+a.w/2)-(b.x+b.w/2));cols=[];let c=null,last=-1e9;
    // colunas pela posição central; itens da mesma linha ficam juntos
    const lines=[];its.slice().sort((a,b)=>b.y-a.y||a.x-b.x).forEach(i=>{const l=lines.find(l=>Math.abs(l.y-i.y)<i.h*.5&&(i.x-(l.x1))<i.h*1.2&&i.x>=l.x0-i.h);if(l){l.it.push(i);l.x1=Math.max(l.x1,i.x+i.w)}else lines.push({y:i.y,x0:i.x,x1:i.x+i.w,it:[i]})});
    lines.forEach(l=>l.c=(l.x0+l.x1)/2);lines.sort((a,b)=>a.c-b.c);
    lines.forEach(l=>{if(!c||l.c-last>W*.13){c=[];cols.push(c)}c.push(...l.it.map(i=>Object.assign(i,{_l:l})));last=l.c});}
  const out=[];
  cols.forEach(col=>{const ls=[];col.slice().sort((a,b)=>b.y-a.y||a.x-b.x).forEach(i=>{const l=ls.find(l=>Math.abs(l.y-i.y)<i.h*.5);if(l)l.it.push(i);else ls.push({y:i.y,it:[i]})});
    ls.forEach(l=>{l.it.sort((a,b)=>a.x-b.x);let t=l.it.map(i=>i.s.trim()).join(' ').replace(/\s+/g,' ').trim();
      const prev=out[out.length-1];
      // continuação da linha anterior: parêntese aberto ou começa em minúscula sem número
      if(prev&&((prev.split('(').length>prev.split(')').length)||(/^[a-zà-ú)]/.test(t)&&!/^(rest|descanso|cal |m |x |m[aá]x)/i.test(t)&&/^\(?\d/.test(prev))))out[out.length-1]=prev+' '+t;else out.push(t)})});
  return out;
}
// lê as linhas de um bloco: "(3x)", "10/10 Exercício", "BACK SQUAT*" + "1x8 @70%", "400m run", "3 deadlift #135", "rest 1'"
function plParseBlock(lines,cur){
  let rounds='',pend=null,last=null;const ini=cur.itens.length;
  const add=it=>{cur.itens.push(it);last=it;return it};
  const SET=/^(\d{1,2})\s*x\s*(\d+(?:\s*[\-–~\/]\s*\d+)?|m[aá]x\w*)\s*(?:@\s*([\d.,]+(?:\s*[~\-–]\s*[\d.,]+)?)\s*%)?\s*(.*)$/i;
  const lb=t=>{const m=t.match(/#\s*(\d+(?:[.,]\d+)?)/);return m?{kg:String(Math.round(parseFloat(m[1].replace(',','.'))*.4536)),lb:m[1]+' lb',t:t.replace(m[0],'').trim()}:null};
  const mkEx=(nome,reps,obs)=>{const L=lb(nome);if(L)nome=L.t;const carga=L?L.kg:((nome.match(/(\d+(?:[.,]\d+)?)\s*kg\b/i)||[])[1]||'');if(carga&&!L)nome=nome.replace(/(\d+(?:[.,]\d+)?)\s*kg\b/i,'').trim();
    nome=nome.replace(/\s+/g,' ').trim();nome=nome.charAt(0).toUpperCase()+nome.slice(1);
    return add({id:plId(),tipo:'ex',nome,series:rounds,reps,carga,pct:'',desc:'',obs:[obs,L?L.lb:''].filter(Boolean).join(' · '),grupos:[{series:rounds,reps,carga,pct:''}]})};
  lines.forEach((t,k)=>{const n=PL_NORM(t).replace(/\*/g,'');let m;
    if((m=t.match(/^\(?\s*(\d{1,2})\s*(x|rounds?|rodadas?|voltas?|sets?|series)\s*\)?\s*(.*)$/i))&&!/^\d+\s*x\s*\d/i.test(t)){rounds=m[1];const resto=m[3].trim();
      const tl=cur.itens[cur.itens.length-1];
      if(!resto){if(tl&&tl.tipo==='titulo'&&cur.itens.length-1>=ini-1&&!/\d+ ?(x|rounds?)/i.test(tl.nome))tl.nome+=` · ${rounds} rounds`;else add({id:plId(),tipo:'titulo',nome:`${rounds} ${/round/i.test(m[2])?'rounds':'rounds'}`});return}
      if(/^(super ?set|bi-?set|tri-?set|circuito|giant ?set)/i.test(resto)){add({id:plId(),tipo:'titulo',nome:`${resto} · ${rounds}x`});return}
      t=resto}
    if((m=t.match(SET))){const nm=pend||(last&&last.tipo==='ex'&&last._fromName?null:null);
      const g={series:m[1],reps:m[2].replace(/\s+/g,''),carga:'',pct:m[3]?m[3].replace(/\s+/g,'').replace('~','–'):''};const obs=(m[4]||'').replace(/^[(\s]+|[)\s]+$/g,'');
      if(pend){const it=mkEx(pend,g.reps,obs);it.series=g.series;it.pct=g.pct;it.grupos=[g];it._n=true;pend=null}
      else if(last&&last.tipo==='ex'&&last._n){last.grupos.push(g);if(obs)last.obs=[last.obs,obs].filter(Boolean).join(' · ')}
      else{const it=mkEx('Série',g.reps,obs);it.series=g.series;it.grupos=[g]}
      return}
    if(/^(rest|descanso|realizar|intervalo)\b/i.test(n)||/descanso/i.test(n)){const tm=(t.match(/(\d+(?:\s*[~\-–]\s*\d+)?\s*(?:'|min|s\b|seg|"))/i)||[])[1]||'';
      add({id:plId(),tipo:'nota',nome:t});if(/entre (todas as )?s[eé]ries|between (sets|rounds)/i.test(t)&&tm)cur.itens.slice(ini).forEach(x=>{if(x.tipo==='ex'&&!x.desc)x.desc=tm.replace(/\s+/g,'').replace('~','-')});return}
    if(/^(buy ?-?in|cash ?-?out|running clock)\b/i.test(n)||/^\(?\s*(for time|amrap|emom|e\d+mom|every|tabata|rft|\d+\s*rounds? for time)\b/i.test(n)||/^\(?\d+\s*[-–]\s*\d+\s*'?\s*(for time|amrap|emom)/i.test(t)||/^\(?\s*amrap/i.test(n)){
      rounds='';add({id:plId(),tipo:'titulo',nome:t.replace(/:$/,'').replace(/^\((.*)\)$/,'$1')});return}
    if(/^\*|^(explica|obs|nota|dica)/i.test(n)){add({id:plId(),tipo:'nota',nome:t.replace(/^\*|\*$/g,'').trim()});return}
    // linha toda em maiúsculas sem número: nome do exercício (se vier série depois) ou subtítulo
    if(t===t.toUpperCase()&&/[A-Z]{3}/.test(t)&&!/\d/.test(t.replace(/\(.*?\)/g,''))){const nx=lines[k+1]||'';if(SET.test(nx)){pend=t.replace(/\*+$/,'').trim();return}add({id:plId(),tipo:'titulo',nome:t});return}
    // "10/10 Exercício", "8-10 RDL", "máx wallball", "400m run", "15 cal row", "3 deadlift #135"
    if((m=t.match(/^(\d+(?:[.,]\d+)?\s*(?:m|km|cal|kcal|s|seg|min)\b|\d+(?:\s*[\/\-–]\s*\d+)?|m[aá]x\.?|max)\s+(.+)$/i))){mkEx(m[2],m[1].replace(/\s+/g,'').replace(/(\d)(m|km|cal|kcal)$/i,'$1 $2'),'');return}
    if(last&&last.tipo==='ex'&&/^\(.*\)$/.test(t)){last.obs=[last.obs,t.replace(/^\(|\)$/g,'')].filter(Boolean).join(' · ');return}
    if(last&&last.tipo==='nota'&&/^[a-zà-ú]/.test(t)&&!/[.!:]$/.test(last.nome)){last.nome+=' '+t;return}
    add({id:plId(),tipo:'nota',nome:t});
  });
  // tira títulos vazios no fim
  while(cur.itens.length>ini&&cur.itens[cur.itens.length-1].tipo==='titulo')cur.itens.pop();
}
async function plParsePdf(file,name){
  const {rows,chars,pages}=await plPdfRows(await file.arrayBuffer());
  if(chars<15)throw Object.assign(new Error('scan'),{code:'scan'});
  const tab=plPdfTable(rows);let treinos=[],rm={};
  rm=plFindRM(rows.filter(r=>r.cells.some(c=>/1\s*rm/i.test(c))).map(r=>r.cells),true);
  if(tab){treinos=plParseRows(tab,name,true);if(Object.keys(rm).length)plApplyRefs(treinos,rm,null)}
  if(!treinos.length){const lay=plPdfLayout(pages,name);if(lay.reduce((a,t)=>a+t.itens.filter(x=>x.tipo==='ex').length,0)>=3)treinos=lay}
  if(!treinos.length)treinos=plParseLines(rows.map(r=>r.cells.join(' ')),name);
  return {nome:name,treinos,rm:Object.keys(rm).length?rm:null};
}
const plNomeArq=file=>file.name.replace(/\.[^.]+$/,'').replace(/[_]+/g,' ').replace(/\s*\(?(copy|c[oó]pia)\)?$/i,'').replace(/\s*\(\d+\)$/,'').trim();
async function plParseFile(file){
  const name=plNomeArq(file);
  if(/\.(csv|tsv|txt)$/i.test(file.name)){return {nome:name,treinos:plParseText(await file.text())}}
  if(/\.pdf$/i.test(file.name)||file.type==='application/pdf')return plParsePdf(file,name);
  await loadXlsx();
  const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});
  const sheets=wb.SheetNames.map(sn=>({sn,rows:XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,raw:false,defval:''}).map(r=>r.map(plCell))}));
  let treinos=[],rm={},refs=null;
  sheets.forEach(({sn,rows})=>{Object.assign(rm,plFindRM(rows));refs=refs||plFindRefs(rows);
    const ts=plParseRows(rows,sn,true);
    if(ts.length===1&&!PL_TREINO_RE.test(PL_NORM(ts[0].nome)))ts[0].nome=sn;treinos=treinos.concat(ts)});
  // nenhuma aba com cabeçalho reconhecível: lê a primeira do jeito simples
  if(!treinos.length&&sheets.length){const ts=plParseRows(sheets[0].rows,sheets[0].sn,false);if(ts.length===1)ts[0].nome=sheets[0].sn;treinos=ts}
  if(Object.keys(rm).length)plApplyRefs(treinos,rm,refs);
  return {nome:name,treinos,rm:Object.keys(rm).length?rm:null};
}

/* ---------- leitura com IA: o Claude interpreta o arquivo, na conta de quem usa o app ---------- */
let dmIAp=null,dmIAsim=false;
const dmIA=()=>{if(!dmIAp)dmIAp=(window.claude&&window.claude.use?window.claude.use('sample'):Promise.resolve(null)).then(s=>{dmIAsim=!!s;return s}).catch(()=>null);return dmIAp};
// texto do PDF linha a linha, com " | " entre colunas
async function dmPdfTexto(buf){const {rows,chars}=await plPdfRows(buf);let pg=0;const L=[];
  rows.forEach(r=>{if(r.page!==pg){pg=r.page;L.push('--- página '+pg+' ---')}L.push(r.cells.join(' | '))});return {txt:L.join('\n'),chars}}
// páginas do PDF como imagens (PDF escaneado ou foto)
async function dmPdfImgs(buf,max){await loadPdf();const doc=await pdfjsLib.getDocument({data:buf,isEvalSupported:false}).promise;const out=[];
  for(let i=1;i<=Math.min(doc.numPages,max||5);i++){const pg=await doc.getPage(i);const v0=pg.getViewport({scale:1});const v=pg.getViewport({scale:Math.min(2.2,1800/Math.max(v0.width,v0.height))});
    const c=document.createElement('canvas');c.width=Math.round(v.width);c.height=Math.round(v.height);const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);
    await pg.render({canvasContext:x,viewport:v}).promise;out.push(await new Promise(r=>c.toBlob(r,'image/jpeg',.85)))}
  return out}
const dmEhImg=f=>/^image\//.test(f.type||'')||/\.(jpe?g|png|webp|gif|heic|heif)$/i.test(f.name);
async function dmIAler(file,prompt){const s=await dmIA();if(!s)throw {code:'sem_ia'};
  const lim=await s.limits().catch(()=>null);let txt='',imgs=null;
  if(/\.pdf$/i.test(file.name)||file.type==='application/pdf'){const buf=await file.arrayBuffer();const r=await dmPdfTexto(buf.slice(0));
    if(r.chars>=15)txt=r.txt.slice(0,150000);else{if(!lim||!lim.images)throw {code:'scan'};imgs=await dmPdfImgs(buf.slice(0),lim.images.maxCount)}}
  else if(dmEhImg(file)){if(!lim||!lim.images)throw {code:'sem_img'};imgs=[file]}
  else if(/\.(xlsx|xls|xlsm|ods)$/i.test(file.name)){await loadXlsx();const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});
    txt=wb.SheetNames.map(sn=>'--- aba '+sn+' ---\n'+XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,raw:false,defval:''}).map(r=>r.join(' | ').replace(/( \| )+$/,'')).filter(l=>l.replace(/[ |]/g,'')).join('\n')).join('\n').slice(0,150000)}
  else txt=(await file.text()).slice(0,150000);
  const input=prompt+(txt?'\n\nCONTEÚDO DO ARQUIVO (cada linha é uma linha do documento; " | " separa colunas):\n<<<\n'+txt+'\n>>>':'\n\nO documento está nas imagens anexadas (uma por página).');
  return s.json(input,imgs?{images:imgs}:{})}
const dmIAerro=c=>({not_granted:'Leitura com IA não autorizada.',sampling_disabled:'O Claude não está disponível na sua conta para esta leitura.',rate_limited:'O limite de uso do Claude foi atingido. Tente mais tarde.',session_expired:'Entre de novo na sua conta do Claude.',refused:'O Claude não conseguiu ler este arquivo.',invalid_json:'A leitura com IA veio incompleta.',prompt_too_large:'O arquivo é grande demais para a leitura com IA.',image_rejected:'A imagem não pôde ser lida.',sem_img:'Esta tela não consegue enviar imagens para o Claude.'})[c]||'';

const PL_IA_PROMPT=`Você vai organizar uma planilha ou programa de treino para um app que mostra o treino ao atleta. Transcreva fielmente o que está no documento: não invente exercícios, séries, repetições, cargas nem percentuais, e não dê conselhos.
Responda somente com JSON neste formato:
{"treinos":[{"nome":"Treino A","itens":[{"tipo":"bloco","nome":"WARM UP · 2 rounds"},{"tipo":"exercicio","nome":"Back Squat","faixas":[{"series":"1","reps":"8","pct":"70","carga":""},{"series":"1","reps":"8","pct":"75","carga":""}],"descanso":"90s","obs":""},{"tipo":"nota","texto":"Descanso de 2' entre rounds"}]}],"rm":{"Back Squat":150}}
Regras:
- Um item em "treinos" para cada dia ou sessão (Treino A, Segunda, Day 1, TREINO 1…), na ordem do documento.
- "bloco" para títulos de seção (aquecimento, força, acessórios, condicionamento/metcon) e formatos como "AMRAP 12'", "FOR TIME", "EMOM 10'", "Buy in", "Cash out", "Super set".
- Exercício com várias faixas de carga (ex.: 1x8 @70%, 1x8 @75%) vira um exercício com várias "faixas". "reps" é texto: "8", "10-12", "10/10", "máx", "400 m", "15 cal". "pct" é só o número do % do 1RM ("70" ou "70-80"). "carga" em kg; se estiver em libras (#135, 135 lb), converta (kg = lb × 0,4536, arredondado) e escreva "135 lb" em "obs".
- Rounds de um bloco ("2 rounds", "(3x)", "5 rounds for time") viram "series" de cada exercício daquele bloco.
- Observações e explicações viram "nota". "descanso" só se o documento disser.
- "rm": os 1RM informados (nome do exercício → kg); {} se não houver.
- Ignore cabeçalho, rodapé, nome do treinador e do aluno, logos e números de página.`;
function plDeIA(j,nome){const str=v=>v==null?'':String(v).trim();
  const treinos=(j&&Array.isArray(j.treinos)?j.treinos:[]).map((t,ti)=>({id:plId(),nome:str(t.nome)||'Treino '+String.fromCharCode(65+ti),
    itens:(Array.isArray(t.itens)?t.itens:[]).map(it=>{const tp=str(it.tipo).toLowerCase();
      if(tp==='bloco')return str(it.nome)?{id:plId(),tipo:'titulo',nome:str(it.nome)}:null;
      if(tp==='nota')return str(it.texto||it.nome)?{id:plId(),tipo:'nota',nome:str(it.texto||it.nome)}:null;
      if(!str(it.nome))return null;
      const gs=(Array.isArray(it.faixas)&&it.faixas.length?it.faixas:[{}]).map(g=>({series:str(g.series),reps:str(g.reps),pct:str(g.pct).replace(/%/g,'').replace(/\s*[-–~]\s*/,'–'),carga:str(g.carga).replace(/\s*kg$/i,'')}));
      return {id:plId(),tipo:'ex',nome:str(it.nome),grupos:gs,series:gs[0].series,reps:gs[0].reps,carga:gs[0].carga,pct:gs[0].pct,desc:str(it.descanso),obs:str(it.obs),metodo:'',rpe:'',cad:'',video:''}}).filter(Boolean)}))
    .filter(t=>t.itens.some(x=>x.tipo==='ex'));
  const rm={};if(j&&j.rm&&typeof j.rm==='object')Object.entries(j.rm).forEach(([k,v])=>{const n=parseFloat(String(v).replace(',','.'));if(k&&n>0)rm[k]=n});
  return {nome,treinos,rm:Object.keys(rm).length?rm:null,ia:true}}

/* ---------- armazenamento: aparelho + área privada da conta ---------- */
const PL={d:null,db:null,uid:null,t:null,
  load(){try{this.d=JSON.parse(localStorage.getItem('dm-planilha')||'null')}catch(e){this.d=null}},
  save(){try{localStorage.setItem('dm-planilha',JSON.stringify(this.d))}catch(e){}
    if(!this.db||!this.uid)return;clearTimeout(this.t);this.t=setTimeout(()=>{this.t=null;this.db.doc('data/users/'+this.uid+'/planilha').set({json:JSON.stringify(this.d||null),t:new Date().toISOString()}).catch(()=>{})},900)},
  async connect(onChange){if(typeof db==='undefined'||!db||!uid)return;this.db=db;this.uid=uid;
    try{const s=await db.doc('data/users/'+uid+'/planilha').get();const remote=s.exists?JSON.parse(s.data().json||'null'):null,rt=s.exists?s.data().t||'':'';
      if(remote&&(!this.d||(remote.atualizado||'')>(this.d.atualizado||''))){this.d=remote;try{localStorage.setItem('dm-planilha',JSON.stringify(remote))}catch(e){}onChange&&onChange()}
      // removida em outro aparelho depois da última mudança feita aqui: remove aqui também
      else if(!remote&&rt&&this.d&&(this.d.atualizado||'')<rt){this.d=null;try{localStorage.setItem('dm-planilha','null')}catch(e){}onChange&&onChange()}
      else if(this.d&&(!remote||(this.d.atualizado||'')>(remote.atualizado||'')))this.save()}catch(e){this.db=null}},
  flush(){if(!this.t||!this.db||!this.uid)return;clearTimeout(this.t);this.t=null;try{this.db.doc('data/users/'+this.uid+'/planilha').set({json:JSON.stringify(this.d||null),t:new Date().toISOString()}).catch(()=>{})}catch(e){}},
  where(){return this.db?'Salva na sua conta (só você vê).':'Salva neste aparelho.'}
};
PL.load();
addEventListener('pagehide',()=>PL.flush());document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')PL.flush()});

// ao concluir: esforço da sessão (RPE) e duração, para a Carga de treino
function plFimModal(est){return new Promise(res=>{const m=document.createElement('div');m.className='modal pl-ask';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-labelledby','pl-fim-h');
  const L=['','Muito leve','Leve','Moderado','Um pouco forte','Forte','Forte','Muito forte','Muito forte','Quase máximo','Máximo'];let rpe=0;
  m.innerHTML=`<div class="modal-box pl-fimm"><p id="pl-fim-h"><b>Como foi o treino?</b></p><p class="hint" style="margin:0">Esforço geral da sessão, de 1 (muito leve) a 10 (máximo).</p>
    <div class="pl-rpe">${[1,2,3,4,5,6,7,8,9,10].map(v=>`<button type="button" data-rpe="${v}" aria-pressed="false">${v}</button>`).join('')}</div><small id="pl-rpe-t" class="hint">&nbsp;</small>
    <label class="field"><span>Duração (minutos)</span><input id="pl-min" inputmode="numeric" value="${est}"></label>
    <div class="pl-ask-b"><button type="button" class="btn" data-a="1">Salvar treino</button><button type="button" class="btn ghost" data-a="0">Cancelar</button></div>
    <button type="button" class="pl-skip" data-a="2">Salvar sem informar o esforço</button></div>`;
  const done=v=>{m.remove();document.removeEventListener('keydown',kd);res(v)},kd=e=>{if(e.key==='Escape')done(null)};
  m.addEventListener('click',e=>{const r=e.target.closest('[data-rpe]');if(r){rpe=+r.dataset.rpe;m.querySelectorAll('[data-rpe]').forEach(x=>x.setAttribute('aria-pressed',String(x===r)));m.querySelector('#pl-rpe-t').textContent=L[rpe];return}
    const b=e.target.closest('[data-a]');const mi=Math.max(0,Math.min(600,parseInt(m.querySelector('#pl-min').value)||0));
    if(b){if(b.dataset.a==='1'&&!rpe){m.querySelector('#pl-rpe-t').textContent='Escolha o esforço de 1 a 10, ou salve sem informar.';return}done(b.dataset.a==='0'?null:b.dataset.a==='1'?{rpe,min:mi}:{rpe:null,min:mi})}else if(e.target===m)done(null)});
  document.addEventListener('keydown',kd);document.body.appendChild(m);m.querySelector('[data-rpe="6"]').focus()})}
function plAsk(msg,ok='Confirmar',danger=true){return new Promise(res=>{const m=document.createElement('div');m.className='modal pl-ask';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');
  m.innerHTML=`<div class="modal-box"><p>${esc(msg)}</p><div class="pl-ask-b"><button type="button" class="btn${danger?' pl-danger':''}" data-a="1">${esc(ok)}</button><button type="button" class="btn ghost" data-a="0">Cancelar</button></div></div>`;
  const done=v=>{m.remove();document.removeEventListener('keydown',kd);res(v)},kd=e=>{if(e.key==='Escape')done(false)};
  m.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(b)done(b.dataset.a==='1');else if(e.target===m)done(false)});document.addEventListener('keydown',kd);
  document.body.appendChild(m);m.querySelector('[data-a="0"]').focus()})}
T.planilha={html:`<div class="pl" id="pl-root"></div>`,
 init(el){
  dmIA();
  const root=byId('pl-root');let ti=0,edit=false,sess={},restT=null;const aberto={},fechado={},wres={};
  const P=()=>PL.d;let dRef;
  const guardaSessao=()=>{if(!P())return;P().sessao={ti,sess,wres,t:new Date().toISOString()};touch()};
  const lerSessao=()=>{dRef=P();const S=dRef&&dRef.sessao;sess={};Object.keys(wres).forEach(k=>delete wres[k]);
    if(S){ti=+S.ti||0;sess=S.sess||{};Object.assign(wres,S.wres||{})}};
  const touch=()=>{P().atualizado=new Date().toISOString();PL.save()};
  let note='';const flash=msg=>{note=msg;const n=byId('pl-note');if(n){n.textContent=msg;n.hidden=!msg}};
  document.addEventListener('dm-db',()=>PL.connect(render));if(typeof db!=='undefined'&&db)PL.connect(render);
  const last=(tid,iid)=>{const L=(P().log||[]).filter(l=>l.treino===tid&&l.sets&&l.sets[iid]);return L.length?L[L.length-1]:null};
  function lastTxt(tid,iid){const l=last(tid,iid);if(!l)return '';const s=l.sets[iid].filter(x=>x.ok);if(!s.length)return '';
    const kgs=s.map(x=>x.kg).filter(Boolean);return `Última vez (${new Date(l.data).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})}): ${s.length} série${s.length>1?'s':''}${kgs.length?' · '+[...new Set(kgs)].join(' / ')+' kg':''}`}
  const nInt=v=>parseInt(String(v||'').match(/\d+/)?.[0]||'0',10);
  const repsN=r=>/[a-z]/i.test(String(r||'').replace(/m[aá]x/i,''))?0:String(r||'').split('+').reduce((a,x)=>a+nInt(x),0); // "2+2" = 4 reps
  const grupos=it=>{if(!it.grupos||!it.grupos.length)it.grupos=[{series:it.series||'',reps:it.reps||'',carga:it.carga||'',pct:it.pct||''}];return it.grupos};
  const nSeries=it=>Math.max(1,Math.min(30,grupos(it).reduce((a,g)=>a+(nInt(g.series)||1),0)));
  const plano=it=>grupos(it).flatMap((g,gi)=>Array.from({length:Math.max(1,Math.min(12,nInt(g.series)||1))},()=>({gi,kg:kgOf(g.carga),r:g.reps||''})));
  const num=v=>parseFloat(String(v||'').replace(',','.'))||0;
  const gLabel=g=>[g.series&&g.reps?`${g.series} × ${g.reps}`:g.series?g.series+' séries':g.reps?g.reps+(/[a-z]/i.test(g.reps)?'':' reps'):'',g.pct?g.pct+'%':'',g.carga?g.carga+(/\d$/.test(g.carga)?' kg':''):''].filter(Boolean).join(' · ');
  // 1RM: recalcula as cargas que estão em % (arredonda para 1 kg)
  function recalc(){const rm=P().rm||{};P().treinos.forEach(t=>t.itens.forEach(it=>{if(it.tipo!=='ex'||!it.ref||!rm[it.ref])return;
    grupos(it).forEach(g=>{const ps=(String(g.pct||'').match(/\d+(?:[.,]\d+)?/g)||[]).map(num).filter(x=>x>0).slice(0,2),kg=x=>Math.round(x/100*rm[it.ref]);
      if(ps.length)g.carga=ps.length>1&&ps[1]!==ps[0]?kg(ps[0])+'–'+kg(ps[1]):String(kg(ps[0]))})}))}
  // % sem carga: cria o campo de 1RM do exercício (o mesmo exercício em outros treinos usa o mesmo 1RM)
  function linkPct(){const d=P();if(!d||!d.treinos)return 0;let n=0;
    d.treinos.forEach(t=>t.itens.forEach(it=>{if(it.tipo!=='ex'||it.noref)return;const gs=grupos(it);
      if(!gs.some(g=>num(g.pct)>0))return;
      if(it.ref&&d.rm&&d.rm[it.ref]!=null){if(!num(d.rm[it.ref]))n++;return}
      if(!gs.some(g=>num(g.pct)>0&&!num(g.carga)))return;
      d.rm=d.rm||{};const ks=Object.keys(d.rm);
      let ref=plGuessRef(it.nome,d.rm);
      if(!ref){const base=it.nome.replace(/\(.*?\)/g,'').replace(/[*\s]+$/,'').replace(/\s+/g,' ').trim()||it.nome;
        ref=ks.find(k=>plKey(k)===plKey(base))||(base===base.toUpperCase()?base.toLowerCase().replace(/(^|\s)\S/g,c=>c.toUpperCase()):base.charAt(0).toUpperCase()+base.slice(1));if(d.rm[ref]==null)d.rm[ref]=''}
      it.ref=ref;if(!num(d.rm[ref]))n++}));
    return n}
  const kgOf=s=>String(s||'').match(/\d+(?:[.,]\d+)?/)?.[0]?.replace('.',',')||'';
  // ---- tela vazia: anexar ----
  function renderEmpty(msg,trocar){
    root.innerHTML=`${trocar?`<div class="pl-top"><div><p class="eyebrow">Anexar outra planilha</p><p class="hint" style="margin:.4rem 0 0">A nova planilha substitui "${esc(P().nome)}". O histórico de treinos continua.</p></div><div class="pl-acts"><button class="chip" type="button" id="pl-cancel">← Voltar</button></div></div>`:''}<div class="pl-drop" id="pl-drop">
      <b>Anexe a sua planilha de treino</b>
      <span>Excel (.xlsx, .xls), PDF, CSV ou OpenDocument. Pode ter uma aba por treino, uma coluna "Treino" ou títulos como "Treino A". Em PDF, também lê treino escrito em texto, como "Agachamento 4x10 60 kg 90s". Formatos diferentes, PDF escaneado e foto da planilha são lidos com IA (o Claude, na sua conta).</span>
      <label class="btn" for="pl-file">Escolher arquivo</label><input type="file" id="pl-file" accept=".xlsx,.xls,.xlsm,.ods,.csv,.tsv,.txt,.pdf,application/pdf,image/*" hidden>
      <button class="btn ghost" type="button" id="pl-paste-btn">Colar do Google Sheets ou Excel</button>
    </div>
    <div class="field" id="pl-paste" hidden><label for="pl-txt">Selecione as células na planilha, copie e cole aqui (inclua a linha de títulos)</label><textarea id="pl-txt" placeholder="Exercício	Séries	Reps	Carga	Descanso"></textarea><button class="btn" type="button" id="pl-paste-go">Montar treino</button></div>
    <p class="hint" id="pl-msg">${msg?esc(msg):''}</p>
    <div class="verdict"><b>Como a planilha é lida</b><span>Colunas reconhecidas pelo nome: Exercício, Séries, Repetições (ou "3x10"), Carga, Descanso, Método, RPE/RIR, Cadência, Observações e Vídeo. A ordem não importa e colunas a mais são ignoradas.</span><span>PDF: funciona com PDF gerado pelo Excel, Google Sheets, Word ou outro programa. PDF de foto ou escaneado não tem texto para ler.</span><span>Depois de montar, dá para editar tudo aqui mesmo.</span>
      <button class="btn ghost" type="button" id="pl-model">Baixar planilha modelo</button></div>`;
    const cb=byId('pl-cancel');if(cb)cb.onclick=()=>render();
    byId('pl-file').onchange=e=>{const f=e.target.files[0];if(f)lerArq(f)};
    byId('pl-paste-btn').onclick=()=>{byId('pl-paste').hidden=false;byId('pl-txt').focus()};
    byId('pl-paste-go').onclick=()=>{ultimoArq=null;accept({nome:'Minha planilha',treinos:plParseText(val('pl-txt'))})};
    byId('pl-model').onclick=baixarModelo;
    const dz=byId('pl-drop');['dragover','dragenter'].forEach(ev=>dz.addEventListener(ev,e=>{e.preventDefault();dz.classList.add('on')}));
    ['dragleave','drop'].forEach(ev=>dz.addEventListener(ev,()=>dz.classList.remove('on')));
    dz.addEventListener('drop',e=>{e.preventDefault();const f=e.dataTransfer.files[0];if(f)lerArq(f)});
  }
  // lê o arquivo: leitor próprio primeiro; o Claude quando a leitura sai fraca, é foto/escaneado, ou a pessoa pede
  let ultimoArq=null,ofertaIA=false;
  async function lerArq(f,forcaIA){const msg=t=>{const e=byId('pl-msg');if(e)e.textContent=t;else flash(t)};ultimoArq=f;
    let r=null,erro=null;
    if(!forcaIA&&!dmEhImg(f)){msg('Lendo a planilha…');try{r=await plParseFile(f)}catch(e){erro=e}}
    const nEx=r?r.treinos.reduce((a,t)=>a+t.itens.filter(x=>x.tipo==='ex').length,0):0;
    const ia=await dmIA();
    if((forcaIA||!r||nEx<3)&&ia){msg('Lendo com o Claude… pode levar até 1 minuto.');
      try{const ri=plDeIA(await dmIAler(f,PL_IA_PROMPT),plNomeArq(f));if(ri.treinos.length)return accept(ri);if(forcaIA){msg('O Claude não encontrou exercícios neste arquivo.');return}}
      catch(e){const t=dmIAerro(e&&e.code);if(forcaIA||!r){msg(t||'Não consegui ler este arquivo com IA.');if(!r)return}if(e&&e.code==='scan')erro=e}}
    if(r&&r.treinos.length)return accept(r);
    msg(erro&&erro.code==='scan'?'Este PDF é uma imagem (foto ou escaneado) e não tem texto para ler, e a leitura com IA não está disponível aqui. Use o PDF original, o arquivo do Excel, ou cole as células.':dmEhImg(f)?'Foto de planilha é lida com IA, que não está disponível aqui. Use o arquivo do Excel ou o PDF original.':'Não consegui ler este arquivo. Tente salvar como .xlsx ou .csv, ou cole as células.')}
  function accept(r){
    if(!r.treinos.length){byId('pl-msg').textContent='Não encontrei exercícios. Confira se existe uma coluna "Exercício" (ou se a primeira coluna tem os nomes dos exercícios).';return}
    const troca=!!(PL.d&&PL.d.treinos&&PL.d.treinos.length);
    PL.d={nome:r.nome,treinos:r.treinos,rm:r.rm||null,log:(PL.d&&PL.d.log)||[],criado:new Date().toISOString()};dRef=PL.d;ti=0;sess={};Object.keys(wres).forEach(k=>delete wres[k]);edit=false;stopRest();linkPct();touch();note=troca?'Planilha substituída. O histórico anterior continua em Mais › Histórico.':'';if(r.ia)note=(note?note+' ':'')+'Lida com IA (Claude). Confira os exercícios; para corrigir algo, use Editar.';ofertaIA=!r.ia&&!!ultimoArq&&dmIAsim;const nf=linkPct();if(nf)note=(note?note+' ':'')+'A planilha tem cargas em % sem o seu 1RM. Informe o 1RM no exercício (ou em “Seus 1RM”) e as cargas são calculadas em todos os treinos.';render();
  }
  // ---- treino ----
  function render(){
    if(!P()||!P().treinos||!P().treinos.length)return renderEmpty(note);
    if(P()!==dRef)lerSessao();
    const falta1rm=linkPct();
    const ts=P().treinos;ti=Math.min(ti,ts.length-1);const t=ts[ti];
    const nEx=t.itens.filter(x=>x.tipo==='ex').length,s=sess[t.id]||{};
    const secs=secoes(t),wr=wres[t.id]||{},nWod=secs.filter(x=>x.kind==='wod').length,wDone=secs.filter(x=>x.kind==='wod'&&wr[x.key]).length;
    const doneSets=Object.values(s).reduce((a,v)=>a+v.filter(x=>x.ok).length,0)+wDone,totSets=secs.filter(x=>x.kind!=='wod').reduce((a,x)=>a+x.ex.reduce((b,i)=>b+nSeries(t.itens[i]),0),0)+nWod;
    let vol=0,ton=0;t.itens.forEach(it=>{if(it.tipo!=='ex')return;grupos(it).forEach(g=>{const r=(nInt(g.series)||1)*repsN(g.reps);vol+=r;ton+=r*num(g.carga)})});
    const rm=P().rm,rmBox=rm&&Object.keys(rm).length?`<details class="pl-rm${falta1rm||edit?'':' mini'}"${edit||falta1rm?' open':''}><summary>Seus 1RM <span>${falta1rm?'informe para calcular as cargas em %':'as cargas em % se recalculam'}</span></summary><div class="pl-rmg">${Object.entries(rm).map(([k,v])=>`<label><span>${esc(k)}</span><input inputmode="decimal" data-rm="${esc(k)}" value="${esc(String(v).replace('.',','))}" placeholder="kg"></label>`).join('')}</div></details>`:'';
    root.innerHTML=`<div class="pl-top"><div><p class="eyebrow">Minha planilha</p><h4 class="pl-name">${esc(P().nome)}</h4></div>
       <div class="pl-acts"><button class="chip" type="button" id="pl-edit" aria-pressed="${edit}">${edit?'Concluir edição':'Editar'}</button><button class="chip" type="button" id="pl-more" aria-haspopup="true">Mais</button></div></div>
      <p class="pl-note" id="pl-note" role="status"${note?'':' hidden'}>${esc(note)}</p>
      ${ofertaIA&&!edit?`<div class="pl-iaofe"><span>A leitura não ficou certa?</span><button type="button" class="chip" data-m="ia">Ler de novo com IA</button></div>`:''}
      <div class="pl-menu" id="pl-menu" hidden><button type="button" data-m="nova">Anexar outra planilha</button>${ultimoArq&&dmIAsim?'<button type="button" data-m="ia">Ler de novo com IA</button>':''}<button type="button" data-m="baixar">Baixar como planilha</button><button type="button" data-m="hist">Histórico de treinos</button><button type="button" data-m="apagar">Remover planilha</button></div>
      ${rmBox}
      <div class="pl-stick" id="pl-stick"><div class="pl-tabs" role="tablist">${ts.map((x,i)=>`<button type="button" role="tab" class="chip" data-ti="${i}" aria-pressed="${i===ti}">${esc(x.nome)}</button>`).join('')}${edit?'<button type="button" class="chip" id="pl-addt">+ Treino</button>':''}</div>
      ${edit?`<div class="pl-tname"><input id="pl-tn" value="${esc(t.nome)}" aria-label="Nome do treino">${ts.length>1?'<button class="chip" type="button" id="pl-delt">Excluir treino</button>':''}</div>`:''}
      <div class="pl-prog"><span>${doneSets}/${totSets} ${nWod?'séries e metcon':'séries'} · ${nEx} exercício${nEx!==1?'s':''}${vol?` · ${vol} reps`:''}${ton?` · ${Math.round(ton).toLocaleString('pt-BR')} kg`:''}</span><div class="track"><i style="width:${totSets?Math.round(doneSets/totSets*100):0}%"></i></div></div>
      ${!edit&&secs.filter(x=>x.nome).length>1?`<nav class="pl-nav" aria-label="Blocos do treino">${secs.filter(x=>x.nome).map(x=>`<button type="button" class="chip${secDone(t,x)?' ok':''}" data-go="${x.key}">${esc(curto(x.nome))}</button>`).join('')}</nav>`:''}</div>
      <div class="pl-list">${edit?t.itens.map((it,i)=>it.tipo==='titulo'?titulo(it,i):it.tipo==='nota'?nota(it,i):card(t,it,i)).join(''):secs.map(x=>secao(t,x)).join('')}</div>
      ${edit?`<div class="pl-add"><button class="btn ghost" type="button" id="pl-addex">+ Exercício</button><button class="btn ghost" type="button" id="pl-addti">+ Título de bloco</button></div>`:
        `<button class="btn" type="button" id="pl-fim" ${doneSets?'':'disabled'}>Concluir treino</button><p class="hint">${esc(PL.where())}</p>`}
      <div class="pl-rest" id="pl-rest" hidden><span>Descanso</span><b id="pl-rest-t">0:00</b><button class="chip" type="button" id="pl-rest-x">Pular</button></div>`;
    bind(t);
  }
  // ---- blocos do treino (visualização) ----
  const SEC_TOP=/^(warm ?-?up|aquecimento|mobilidade|ativacao|preparacao|strength|forca|acc|acessorio|metabolic|metcon|condicionamento|wod|core|skill|tecnica|cardio|finisher|cool|alongamento|power|olympic|lpo|gymnastics|ginastica|hyrox|conditioning|engine|bloco|parte|principal|main|accessory|parte)/;
  const FMT=/(for time|amrap|emom|e\d+mom|tabata|every|rft|running clock|buy ?-?in|cash ?-?out|chipper|death by)/;
  const curto=n=>{const x=n.replace(/\s*·.*$/,'').replace(/\(.*?\)/g,'').replace(/[*:]/g,'').trim();const k=PL_NORM(x);
    const y=/^metabolic conditioning$/.test(k)?'Metcon':/^acc(essory)? work$/.test(k)?'Acc work':x.length>16?x.slice(0,15)+'…':x;return y===y.toUpperCase()?y.charAt(0)+y.slice(1).toLowerCase():y};
  function secoes(t){const tops=t.itens.filter(it=>it.tipo==='titulo'&&SEC_TOP.test(PL_NORM(it.nome).replace(/[*:]/g,'').trim()));
    const out=[];let c=null;
    t.itens.forEach((it,i)=>{const top=it.tipo==='titulo'&&(tops.length?tops.includes(it):true);
      if(top||!c){c={key:top?it.id:'pre'+i,nome:top?it.nome:'',itens:[],ex:[]};out.push(c);if(top)return}
      c.itens.push(i);if(it.tipo==='ex')c.ex.push(i)});
    out.forEach(x=>{const k=PL_NORM(x.nome),its=x.itens.map(i=>t.itens[i]),forte=its.some(it=>it.tipo==='ex'&&grupos(it).some(g=>num(g.pct)||num(g.carga))||it.ref);
      x.kind=/warm|aquec|mobil|ativa|prepar|along|cool/.test(k)?'check':/metabolic|metcon|condicion|^wod|conditioning|engine|finisher|hyrox/.test(k)||(!forte&&its.some(it=>it.tipo==='titulo'&&FMT.test(PL_NORM(it.nome))))?'wod':'forca'});
    return out.filter(x=>x.itens.length||x.nome)}
  const exDone=(t,i)=>{const st=((sess[t.id]||{})[t.itens[i].id]);return !!st&&st.length>0&&st.every(x=>x.ok)};
  const secDone=(t,x)=>x.kind==='wod'?!!(wres[t.id]||{})[x.key]:x.ex.length>0&&x.ex.every(i=>exDone(t,i));
  const precisa1rm=it=>it.ref&&!num((P().rm||{})[it.ref])&&grupos(it).some(g=>num(g.pct)>0);
  const simples=it=>!precisa1rm(it)&&!it.ref&&!grupos(it).some(g=>num(g.pct)||num(g.carga));
  // exercícios abertos: o primeiro que falta fazer (e os que pedem 1RM)
  function abertos(t){if(aberto[t.id])return aberto[t.id];const S=new Set();
    secoes(t).forEach(x=>{if(x.kind==='wod')return;x.ex.forEach(i=>{const it=t.itens[i];if(precisa1rm(it))S.add(it.id)})});
    const prox=proxima(t);if(prox)S.add(prox);return aberto[t.id]=S}
  function proxima(t,depois){let passou=!depois,r=null;secoes(t).forEach(x=>{if(x.kind!=='forca')return;x.ex.forEach(i=>{const it=t.itens[i];if(r)return;if(!passou){if(it.id===depois)passou=true;return}if(!exDone(t,i))r=it.id})});
    if(!r&&depois)return proxima(t);return r}
  function secao(t,x){const fe=(fechado[t.id]||new Set()).has(x.key),ok=secDone(t,x);
    const feitos=x.kind==='wod'?(ok?1:0):x.ex.filter(i=>exDone(t,i)).length,tot=x.kind==='wod'?1:x.ex.length;
    const corpo=x.kind==='wod'?wod(t,x):x.itens.map(i=>{const it=t.itens[i];
      if(it.tipo==='titulo')return `<p class="pl-sub">${esc(it.nome)}</p>`;if(it.tipo==='nota')return `<p class="pl-nt">${esc(it.nome)}</p>`;
      return x.kind==='check'&&simples(it)?linha(t,it,i):card(t,it,i)}).join('');
    if(!x.nome)return `<div class="pl-sec" id="sec-${x.key}">${corpo}</div>`;
    return `<section class="pl-sec${ok?' ok':''}" id="sec-${x.key}"><button type="button" class="pl-sh" data-sec="${x.key}" aria-expanded="${!fe}"><span>${esc(x.nome)}</span><small>${ok?'✓ feito':tot?`${feitos}/${tot}`:''}</small><i aria-hidden="true">${fe?'+':'−'}</i></button>
      <div class="pl-sb"${fe?' hidden':''}>${corpo}</div></section>`}
  // aquecimento: uma linha para marcar
  function linha(t,it,i){const ok=exDone(t,i),g=grupos(it)[0]||{},sr=g.series&&g.reps?`${g.series} × ${g.reps}`:g.reps||g.series||'';
    return `<div class="pl-line${ok?' ok':''}"><button type="button" class="pl-chk" data-all="${i}" aria-pressed="${ok}" aria-label="Marcar ${esc(it.nome)}">${ok?'✓':''}</button><span>${sr?`<b>${esc(sr)}</b> `:''}${esc(it.nome)}${it.obs?` <small>${esc(it.obs)}</small>`:''}${it.desc?` <small>⏱ ${esc(it.desc)}</small>`:''}</span></div>`}
  // metcon: o WOD inteiro num cartão, com resultado e timer
  function wodTimer(x,t){const txt=[x.nome].concat(x.itens.map(i=>t.itens[i]).filter(it=>it.tipo==='titulo').map(it=>it.nome)).join(' '),k=PL_NORM(txt);
    const mins=[...txt.matchAll(/(\d+)\s*(?:'|min)/gi)].map(m=>+m[1]).filter(n=>n>0&&n<=90);const mx=mins.length?Math.max(...mins):0;
    if(/amrap/.test(k)&&!/for time/.test(k))return ['amrap',{'tm-min':mx||12}];
    if(/e(\d+)mom|emom/.test(k)){const n=+(k.match(/emom\s*(\d+)/)||[])[1]||mx||10;return ['emom',{'tm-rounds':n,'tm-int':60}]}
    if(/tabata/.test(k))return ['tabata',{}];
    return ['fortime',{'tm-cap':mx||20}]}
  function wodLinhas(t,x){return x.itens.map(i=>{const it=t.itens[i];if(it.tipo==='titulo')return {h:it.nome};if(it.tipo==='nota')return {n:it.nome};
    const g=grupos(it)[0]||{};return {e:[g.reps,it.nome].filter(Boolean).join(' ')+(g.carga?` · ${g.carga}${/\d$/.test(g.carga)?' kg':''}`:'')+(it.obs?` (${it.obs})`:'')}})}
  function wod(t,x){const L=wodLinhas(t,x),r=(wres[t.id]||{})[x.key]||'',k=PL_NORM(x.nome+' '+L.map(l=>l.h||'').join(' '));
    const ph=/amrap/.test(k)&&!/for time/.test(k)?'Rounds + reps (ex.: 5 + 12)':/for time|running clock/.test(k)?'Tempo (ex.: 14:32)':'Seu resultado';
    const ult=(P().log||[]).slice().reverse().find(l=>l.treino===t.id&&l.wods&&l.wods[x.nome]);
    return `<div class="pl-wod">${L.map(l=>l.h?`<b>${esc(l.h)}</b>`:l.n?`<p class="pl-wn">${esc(l.n)}</p>`:`<span>${esc(l.e)}</span>`).join('')}</div>
      <div class="pl-wres"><label><span>Resultado</span><input data-wres="${x.key}" value="${esc(r)}" placeholder="${ph}"></label><button type="button" class="chip" data-wt="${x.key}">Abrir no timer</button></div>
      ${ult?`<p class="hint" style="margin:0">Última vez (${new Date(ult.data).toLocaleDateString('pt-BR',{day:'2-digit',month:'2-digit'})}): ${esc(ult.wods[x.nome])}</p>`:''}`}
  const titulo=(it,i)=>edit?`<div class="pl-ti"><input data-f="nome" data-i="${i}" value="${esc(it.nome)}" aria-label="Título do bloco">${ctl(i)}</div>`:`<p class="pl-ti">${esc(it.nome)}</p>`;
  const nota=(it,i)=>edit?`<div class="pl-ti pl-nt"><input data-f="nome" data-i="${i}" value="${esc(it.nome)}" aria-label="Observação">${ctl(i)}</div>`:`<p class="pl-nt">${esc(it.nome)}</p>`;
  const ctl=i=>`<span class="pl-ctl"><button type="button" class="chip" data-up="${i}" aria-label="Subir">↑</button><button type="button" class="chip" data-dn="${i}" aria-label="Descer">↓</button><button type="button" class="chip" data-del="${i}" aria-label="Excluir">✕</button></span>`;
  const F=[['desc','Descanso'],['metodo','Método'],['rpe','RPE/RIR'],['cad','Cadência'],['obs','Observação'],['video','Link do vídeo']];
  function card(t,it,i){
    const gs=grupos(it);
    if(edit){const refs=Object.keys(P().rm||{});
      return `<div class="pl-card ed"><div class="pl-ch"><input class="pl-en" data-f="nome" data-i="${i}" value="${esc(it.nome)}" aria-label="Exercício">${ctl(i)}</div>
      <div class="pl-gred">${gs.map((g,gi)=>`<div class="pl-grow">${[['series','Séries'],['reps','Reps'],['pct','% 1RM'],['carga','Carga']].map(([k,l])=>`<label><span>${l}</span><input data-g="${i}:${gi}:${k}" value="${esc(g[k]||'')}"></label>`).join('')}${gs.length>1?`<button type="button" class="chip" data-gdel="${i}:${gi}" aria-label="Excluir faixa">✕</button>`:''}</div>`).join('')}
        <button type="button" class="chip" data-gadd="${i}">+ Faixa de carga</button></div>
      ${refs.length?`<label class="pl-refsel"><span>% calculado sobre</span><select data-f="ref" data-i="${i}"><option value="">—</option>${refs.map(r=>`<option${it.ref===r?' selected':''}>${esc(r)}</option>`).join('')}</select></label>`:''}
      <div class="pl-eg">${F.map(([k,l])=>`<label><span>${l}</span><input data-f="${k}" data-i="${i}" value="${esc(it[k]||'')}"></label>`).join('')}</div></div>`}
    const pl=plano(it),st=((sess[t.id]||{})[it.id])||pl.map(x=>({ok:false,kg:x.kg}));
    const extra=[it.desc?'⏱ '+esc(it.desc):'',it.metodo?esc(it.metodo):'',it.rpe?'RPE/RIR '+esc(it.rpe):'',it.cad?'Cadência '+esc(it.cad):'',it.ref?'% de '+esc(it.ref):''].filter(Boolean);
    const vid=/^https:\/\//i.test(it.video||'')?`<a class="chip" href="${esc(it.video)}" target="_blank" rel="noopener">Ver vídeo</a>`:'';
    const lt=lastTxt(t.id,it.id);let j=0;
    const setBtn=(x,k)=>`<div class="pl-set${x.ok?' ok':''}"><button type="button" class="pl-chk" data-set="${i}:${k}" aria-pressed="${x.ok}" aria-label="Série ${k+1}">${x.ok?'✓':k+1}</button><input inputmode="decimal" data-kg="${i}:${k}" value="${esc(x.kg)}" placeholder="kg" aria-label="Carga da série ${k+1}"></div>`;
    const blocos=gs.map((g,gi)=>{const idx=pl.map((p,k)=>p.gi===gi?k:-1).filter(k=>k>=0);
      return `<div class="pl-gs">${gs.length>1||g.pct?`<span class="pl-gl">${esc(gLabel(g))}</span>`:''}<div class="pl-sets">${idx.map(k=>setBtn(st[k]||{ok:false,kg:pl[k].kg},k)).join('')}</div></div>`}).join('');
    const tags=gs.length===1&&!gs[0].pct?[gLabel(gs[0])].filter(Boolean).map(esc).concat(extra):extra;
    const op=abertos(t).has(it.id),feitas=st.filter(x=>x.ok).length,pend=precisa1rm(it);
    const pcts=gs.map(g=>String(g.pct||'')).filter(Boolean),kgs=gs.map(g=>String(g.carga||'')).filter(Boolean);
    const rng=(a,suf)=>{const n=a.flatMap(v=>(v.match(/\d+(?:[.,]\d+)?/g)||[]).map(num));if(!n.length)return '';const lo=Math.min(...n),hi=Math.max(...n);return (lo===hi?String(lo):lo+'–'+hi).replace(/\./g,',')+suf};
    const resumo=(gs.length===1?gLabel(gs[0]):[`${nSeries(it)} séries`,rng(pcts,'%'),rng(kgs,' kg')].filter(Boolean).join(' · '))+(it.desc?' · ⏱ '+it.desc:'');
    return `<div class="pl-card c${op?' open':''}${st.every(x=>x.ok)?' done':''}"><button type="button" class="pl-row" data-open="${it.id}" aria-expanded="${op}"><span class="pl-rn">${esc(it.nome)}${it.pt?`<small class="pl-pt">${esc(it.pt)}</small>`:''}</span><span class="pl-rs">${esc(resumo)}${pend?' <em>· falta 1RM</em>':''}</span><span class="pl-rc">${st.every(x=>x.ok)?'✓':`${feitas}/${st.length}`}</span></button>
      <div class="pl-body"${op?'':' hidden'}>${vid?`<div class="pl-ch">${vid}</div>`:''}
      ${tags.length?`<div class="pl-tags">${tags.map(c=>`<span>${c}</span>`).join('')}</div>`:''}
      ${it.obs?`<p class="pl-obs">${esc(it.obs)}</p>`:''}
      ${it.ref&&!num((P().rm||{})[it.ref])&&gs.some(g=>num(g.pct)>0)?`<label class="pl-rmin"><span>Seu 1RM em <b>${esc(it.ref)}</b> para calcular as cargas</span><input inputmode="decimal" data-rm="${esc(it.ref)}" placeholder="kg" aria-label="1RM em ${esc(it.ref)} (kg)"></label>`:''}
      ${blocos}
      ${lt?`<p class="hint" style="margin:0">${esc(lt)}</p>`:''}</div></div>`;
  }
  function bind(t){
    root.querySelectorAll('[data-ti]').forEach(b=>b.onclick=()=>{ti=+b.dataset.ti;if(!edit)guardaSessao();render()});
    byId('pl-edit').onclick=()=>{edit=!edit;render()};
    const mn=byId('pl-menu'),mb=byId('pl-more');mb.setAttribute('aria-expanded','false');
    mb.onclick=e=>{e.stopPropagation();mn.hidden=!mn.hidden;mb.setAttribute('aria-expanded',String(!mn.hidden))};
    if(!root._fecha){root._fecha=true;document.addEventListener('click',e=>{const m=byId('pl-menu');if(m&&!m.hidden&&!e.target.closest('#pl-menu,#pl-more')){m.hidden=true;byId('pl-more')?.setAttribute('aria-expanded','false')}});
      document.addEventListener('keydown',e=>{const m=byId('pl-menu');if(e.key==='Escape'&&m&&!m.hidden){m.hidden=true;byId('pl-more')?.focus()}})}
    root.querySelectorAll('[data-rm]').forEach(inp=>inp.onchange=()=>{const v=num(inp.value);if(v>0){P().rm=P().rm||{};P().rm[inp.dataset.rm]=v;recalc();const doCard=!!inp.closest('.pl-rmin');
      // cargas das séries ainda não feitas acompanham o novo 1RM
      Object.keys(sess).forEach(tid=>{const tt=P().treinos.find(x=>x.id===tid);if(!tt)return;Object.keys(sess[tid]).forEach(iid=>{const it=tt.itens.find(x=>x.id===iid);if(!it)return;const pl=plano(it);sess[tid][iid].forEach((x,k)=>{if(!x.ok&&pl[k])x.kg=pl[k].kg})})});
      touch();render();const d=root.querySelector('.pl-rm');if(d&&!doCard)d.open=true;if(doCard){note=`Cargas calculadas com seu 1RM de ${String(v).replace('.',',')} kg em ${inp.dataset.rm}. Para mudar, use “Seus 1RM” no topo.`;const nt=byId('pl-note');if(nt){nt.textContent=note;nt.hidden=false}}}});
    root.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>menu(b.dataset.m));
    if(edit){
      root.querySelectorAll('input[data-f],select[data-f]').forEach(inp=>inp.onchange=()=>{const it=t.itens[+inp.dataset.i];it[inp.dataset.f]=inp.value.trim();if(inp.dataset.f==='ref'){it.noref=!it.ref;recalc();render()}touch()});
      root.querySelectorAll('[data-g]').forEach(inp=>inp.onchange=()=>{const [i,gi,k]=inp.dataset.g.split(':');const it=t.itens[+i];const g=grupos(it)[+gi];g[k]=k==='pct'?plPct(inp.value):inp.value.trim();
        if(k==='pct'&&it.ref){recalc();render()}if(+gi===0){it[k]=g[k]}touch()});
      root.querySelectorAll('[data-gadd]').forEach(b=>b.onclick=()=>{const it=t.itens[+b.dataset.gadd];const gs=grupos(it);gs.push({...gs[gs.length-1]});touch();render()});
      root.querySelectorAll('[data-gdel]').forEach(b=>b.onclick=()=>{const [i,gi]=b.dataset.gdel.split(':').map(Number);grupos(t.itens[i]).splice(gi,1);touch();render()});
      byId('pl-tn').onchange=e=>{t.nome=e.target.value.trim()||t.nome;touch();render()};
      const mv=(i,d)=>{const j=i+d;if(j<0||j>=t.itens.length)return;[t.itens[i],t.itens[j]]=[t.itens[j],t.itens[i]];touch();render()};
      root.querySelectorAll('[data-up]').forEach(b=>b.onclick=()=>mv(+b.dataset.up,-1));
      root.querySelectorAll('[data-dn]').forEach(b=>b.onclick=()=>mv(+b.dataset.dn,1));
      root.querySelectorAll('[data-del]').forEach(b=>b.onclick=async()=>{const it=t.itens[+b.dataset.del];if(await plAsk(`Excluir "${it.nome}"?`,'Excluir')){t.itens.splice(t.itens.indexOf(it),1);touch();render()}});
      byId('pl-addex').onclick=()=>{t.itens.push({id:plId(),tipo:'ex',nome:'Novo exercício',series:'3',reps:'10',carga:'',desc:'60s',grupos:[{series:'3',reps:'10',carga:'',pct:''}]});touch();render()};
      byId('pl-addti').onclick=()=>{t.itens.push({id:plId(),tipo:'titulo',nome:'Novo bloco'});touch();render()};
      byId('pl-addt').onclick=()=>{P().treinos.push({id:plId(),nome:'Treino '+String.fromCharCode(65+P().treinos.length),itens:[]});ti=P().treinos.length-1;touch();render()};
      const dt=byId('pl-delt');if(dt)dt.onclick=async()=>{if(await plAsk(`Excluir o treino "${t.nome}" e todos os exercícios dele?`,'Excluir treino')){P().treinos.splice(ti,1);delete sess[t.id];ti=0;touch();render()}};
      return}
    const S=()=>{sess[t.id]=sess[t.id]||{};return sess[t.id]};
    const stick=byId('pl-stick'),hd=[...document.querySelectorAll('header.top,.app-top')].find(h=>h.offsetParent!==null&&getComputedStyle(h).position==='sticky');
    const hh=hd?hd.offsetHeight:0;if(stick){stick.style.top=hh+'px';root.style.setProperty('--pl-off',(hh+stick.offsetHeight+8)+'px')}
    root.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{const A=abertos(t),id=b.dataset.open;A.has(id)?A.delete(id):A.add(id);render()});
    root.querySelectorAll('[data-sec]').forEach(b=>b.onclick=()=>{const F=fechado[t.id]=fechado[t.id]||new Set(),k=b.dataset.sec;F.has(k)?F.delete(k):F.add(k);render()});
    root.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{const k=b.dataset.go;(fechado[t.id]||new Set()).delete(k);render();byId('sec-'+k)?.scrollIntoView({behavior:'smooth',block:'start'})});
    const fechaFeito=i=>{const x=secoes(t).find(x=>x.ex.includes(i));if(x&&x.nome&&secDone(t,x))(fechado[t.id]=fechado[t.id]||new Set()).add(x.key)};
    root.querySelectorAll('[data-all]').forEach(b=>b.onclick=()=>{const i=+b.dataset.all,st=ensure(i),v=!st.every(x=>x.ok);st.forEach(x=>x.ok=v);if(v)fechaFeito(i);guardaSessao();render()});
    root.querySelectorAll('[data-wres]').forEach(inp=>{inp.oninput=()=>{const W=wres[t.id]=wres[t.id]||{};W[inp.dataset.wres]=inp.value.trim();guardaSessao()};inp.onchange=()=>{inp.oninput();render()}});
    root.querySelectorAll('[data-wt]').forEach(b=>b.onclick=()=>{const x=secoes(t).find(x=>x.key===b.dataset.wt);if(!x||typeof window.DMloadTimer!=='function')return;const [m,v]=wodTimer(x,t);
      window.DMloadTimer(x.nome||'WOD',wodLinhas(t,x).map(l=>l.h?'— '+l.h:l.n||l.e),m,v,{txt:'← Voltar à Minha planilha',fn:()=>DMopenTool('planilha')})});
    const ensure=(i)=>{const it=t.itens[i];const s=S();if(!s[it.id])s[it.id]=plano(it).map(x=>({ok:false,kg:x.kg,r:x.r}));const W=wres[t.id]=wres[t.id]||{};if(!W._ini)W._ini=Date.now();return s[it.id]};
    root.querySelectorAll('[data-set]').forEach(b=>b.onclick=()=>{const [i,j]=b.dataset.set.split(':').map(Number);const st=ensure(i);st[j].ok=!st[j].ok;
      if(st[j].ok){const r=plRest(t.itens[i].desc);if(r)rest(r);
        if(st.every(x=>x.ok)){const A=abertos(t),id=t.itens[i].id;A.delete(id);const nx=proxima(t,id);if(nx)A.add(nx);fechaFeito(i)}}guardaSessao();render()});
    root.querySelectorAll('[data-kg]').forEach(inp=>inp.oninput=inp.onchange=()=>{const [i,j]=inp.dataset.kg.split(':').map(Number);ensure(i)[j].kg=inp.value.trim();guardaSessao()});
    const fim=byId('pl-fim');if(fim)fim.onclick=async()=>{const s=S(),nomes={};
      const W=wres[t.id]||{},nSets=Object.values(s).reduce((a,v)=>a+v.filter(x=>x.ok).length,0),nW=secoes(t).filter(x=>x.kind==='wod'&&W[x.key]).length;
      const est=W._ini?Math.round((Date.now()-W._ini)/60000):Math.round(nSets*2.5+nW*15);const fm=await plFimModal(Math.max(10,Math.min(240,est||45)));if(!fm)return;Object.keys(s).forEach(id=>{const it=t.itens.find(x=>x.id===id);if(it)nomes[id]=it.nome});
      const wods={};secoes(t).forEach(x=>{const r=(wres[t.id]||{})[x.key];if(x.kind==='wod'&&r)wods[x.nome||'WOD']=r});
      const reg={id:plId(),treino:t.id,nome:t.nome,data:new Date().toISOString(),sets:JSON.parse(JSON.stringify(s)),nomes,...(Object.keys(wods).length?{wods}:{}),...(fm.rpe?{rpe:fm.rpe,min:fm.min}:fm.min?{min:fm.min}:{})};
      P().log=(P().log||[]).concat([reg]).slice(-120);
      delete sess[t.id];delete wres[t.id];delete aberto[t.id];delete fechado[t.id];P().sessao={ti,sess,wres,t:new Date().toISOString()};touch();stopRest();
      let prs=[];try{prs=atPRsDoLog(reg)}catch(e){}
      note=(prs.length?'Recorde! '+prs.map(x=>`${x.ex}: 1RM estimado ${Math.round(x.e1)} kg (antes ${Math.round(x.antes)} kg)`).join(' · ')+'. ':'')+'Treino concluído e salvo no histórico'+(fm.rpe?' e na Carga de treino':'')+'. '+PL.where();render()};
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
    if(m==='nova'){stopRest();renderEmpty('',true)}
    else if(m==='ia'&&ultimoArq){ofertaIA=false;stopRest();lerArq(ultimoArq,true)}
    else if(m==='apagar'){const n=(P().log||[]).length;
      if(await plAsk(`Remover a planilha "${P().nome}"${n?` e o histórico de ${n} treino${n>1?'s':''}`:''}? Isso não pode ser desfeito.`,'Remover')){stopRest();sess={};edit=false;ti=0;PL.d=null;PL.save();renderEmpty('Planilha removida.')}}
    else if(m==='baixar'){flash('Gerando o arquivo…');const r=await baixar();
      flash(({ok:'Planilha salva no seu aparelho (.xlsx). Dá para editar no Excel ou Google Sheets e anexar de novo.',declined:'Download cancelado.',rate_limited:'Já existe um download aberto. Conclua ou feche e tente de novo.'})[r]||'Não foi possível salvar o arquivo aqui. Tente de novo em instantes.')}
    else if(m==='hist')hist();
  }
  function hist(){const L=(P().log||[]).slice().reverse();
    const nomeEx=(l,id)=>(l.nomes&&l.nomes[id])||P().treinos.flatMap(t=>t.itens).find(x=>x.id===id)?.nome||'Exercício';
    root.innerHTML=`<div class="pl-top"><div><p class="eyebrow">Histórico</p><h4 class="pl-name">${esc(P().nome)}</h4></div><div class="pl-acts"><button class="chip" type="button" id="pl-back">← Voltar</button></div></div>
      ${L.length?`<div class="pl-hist">${L.map(l=>{const ex=Object.entries(l.sets||{}).map(([id,v])=>({n:nomeEx(l,id),f:v.filter(x=>x.ok)})).filter(x=>x.f.length);const tot=ex.reduce((a,x)=>a+x.f.length,0),wd=Object.entries(l.wods||{});
        return `<details class="pl-h"><summary><span><b>${esc(l.nome)}</b><small>${new Date(l.data).toLocaleDateString('pt-BR',{weekday:'short',day:'2-digit',month:'2-digit',year:'numeric'})}</small></span><span class="num">${tot} série${tot!==1?'s':''}</span></summary>
          <ul>${ex.map(x=>`<li><b>${esc(x.n)}</b><span>${x.f.map(y=>y.kg?esc(y.kg)+' kg':'✓').join(' · ')}</span></li>`).join('')}${wd.map(([k,v])=>`<li><b>${esc(k)}</b><span>${esc(v)}</span></li>`).join('')}${ex.length||wd.length?'':'<li><span>Nenhuma série marcada.</span></li>'}</ul>
          <button type="button" class="chip" data-hdel="${esc(l.id||l.data)}">Excluir este registro</button></details>`}).join('')}</div>
        <button type="button" class="btn ghost" id="pl-hclear">Limpar todo o histórico</button>`:'<p class="hint">Nenhum treino concluído ainda. Marque as séries e toque em "Concluir treino".</p>'}`;
    byId('pl-back').onclick=render;
    root.querySelectorAll('[data-hdel]').forEach(b=>b.onclick=async()=>{if(await plAsk('Excluir este registro do histórico?','Excluir')){P().log=(P().log||[]).filter(l=>(l.id||l.data)!==b.dataset.hdel);touch();hist()}});
    const hc=byId('pl-hclear');if(hc)hc.onclick=async()=>{if(await plAsk(`Apagar os ${L.length} registros do histórico? A planilha continua.`,'Apagar histórico')){P().log=[];touch();hist()}};
  }
  // ---- exportar ----
  const ROWHEAD=['Treino','Exercício','Séries','Repetições','% 1RM','Carga','Descanso','Método','RPE/RIR','Cadência','Observações','Vídeo'];
  async function saveFile(name,blob){let dl=null;try{dl=window.claude?.use?await claude.use('downloads'):null}catch(e){}
    if(dl){await dl.save({filename:name,data:blob});return} // rejeita com {code} se a pessoa recusar ou não der
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000)}
  async function toXlsx(rows,name){await loadXlsx();const ws=XLSX.utils.aoa_to_sheet(rows);ws['!cols']=ROWHEAD.map((h,i)=>({wch:i===1?28:i===10?32:12}));
    const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Treinos');
    const out=XLSX.write(wb,{bookType:'xlsx',type:'array'});return new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})}
  async function baixar(){const rows=[];const rm=P().rm||{};
    const rmOk=Object.entries(rm).filter(([k,v])=>num(v)>0);if(rmOk.length){rows.push(rmOk.flatMap(([k,v])=>[k+' 1RM',v]));rows.push([])}
    rows.push(ROWHEAD);P().treinos.forEach(t=>{t.itens.forEach(it=>{if(it.tipo==='titulo'){rows.push([t.nome,it.nome]);return}if(it.tipo==='nota'){rows.push([t.nome,'','','','','','','','','',it.nome]);return}
      grupos(it).forEach((g,gi)=>rows.push(gi?[t.nome,'',g.series,g.reps,g.pct,g.carga]:[t.nome,it.nome,g.series,g.reps,g.pct,g.carga,it.desc,it.metodo,it.rpe,it.cad,it.obs,it.video]))})});
    try{await saveFile((P().nome||'treino').replace(/[^\w\- ]+/g,'').trim()+'.xlsx',await toXlsx(rows));return 'ok'}catch(e){return e&&e.code||'erro'}}
  async function baixarModelo(){const rows=[ROWHEAD,
      ['Treino A','Agachamento livre','4','8-10','','60','90s','','RIR 2','3-0-1','Desça até abaixo do paralelo',''],
      ['Treino A','Leg press','3','12','','140','60s','Drop-set na última','','','',''],
      ['Treino A','Cadeira extensora','3','15','','40','45s','','RPE 8','','',''],
      ['Treino B','Supino reto','4','6-8','','70','2 min','','RIR 1','','',''],
      ['Treino B','Remada curvada','4','10','','50','90s','','','','Coluna neutra',''],
      ['Treino B','Desenvolvimento com halteres','3','12','','16','60s','Bi-set com elevação lateral','','','','']];
    try{await saveFile('modelo-planilha-dan-malta-tools.xlsx',await toXlsx(rows));byId('pl-msg').textContent='Modelo salvo. Preencha e anexe aqui.'}catch(e){byId('pl-msg').textContent=e&&e.code==='declined'?'Download cancelado.':'Não foi possível salvar o modelo agora. Tente de novo em instantes.'}}
  render();
 }};
window.DMplParse={plParseRows,plParseText,plRest,plSetsReps,plParseFile,plParseLines,plPdfRows,plPdfTable};
