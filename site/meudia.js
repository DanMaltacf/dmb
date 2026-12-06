/* ================= MEU DIA: dieta, calorias e rotina do atleta ================= */
const TACO=/*TACO_JSON*/{f:[],m:{}};
const MD_TACO=TACO.f.map(r=>({id:r[0],n:r[1],k:r[2],p:r[3],c:r[4],g:r[5],fi:r[6],cat:r[7]||'o',nn:PL_NORM(r[1])}));
const MD_TACO_ID={};MD_TACO.forEach(t=>MD_TACO_ID[t.id]=t);
const mdId=()=>Math.random().toString(36).slice(2,9);
const mdHoje=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const mdData=(s,n)=>{const d=new Date(s+'T12:00:00');d.setDate(d.getDate()+n);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const mdN=v=>parseFloat(String(v??'').replace(',','.'))||0;
const mdK=v=>Math.round(v).toLocaleString('pt-BR');
const mdMin=h=>{const m=String(h||'').match(/(\d{1,2})\s*[:h]\s*(\d{2})?/);return m?(+m[1])*60+(+(m[2]||0)):null};

/* ---------- alimentos: busca na TACO e medidas caseiras ---------- */
const MD_STOP=new Set(['de','da','do','das','dos','com','sem','e','a','o','em','ao','na','no','tipo','g','gr','gramas','ml','unidade','unidades','fatia','fatias','colher','colheres','sopa','cha','sobremesa','xicara','xicaras','copo','copos','concha','conchas','pedaco','pedacos','porcao','media','medio','pequeno','pequena','grande','cheia','rasa','file','files','scoop','scoops','pote','lata','prato']);
const mdTok=s=>PL_NORM(s).replace(/[^a-z0-9 ]+/g,' ').split(/\s+/).filter(w=>w.length>1&&!MD_STOP.has(w)&&!/^\d/.test(w));
// sinônimos do dia a dia para o nome da TACO
const MD_SIN={frango:'frango',peito:'peito',ovo:'ovo',ovos:'ovo',claras:'clara',banana:'banana',aveia:'aveia',arroz:'arroz',feijao:'feijao',batata:'batata',doce:'doce',pao:'pao',frances:'frances',integral:'integral',leite:'leite',desnatado:'desnatado',iogurte:'iogurte',tapioca:'tapioca',mandioca:'mandioca',macaxeira:'mandioca',aipim:'mandioca',cuscuz:'cuscuz',patinho:'patinho',carne:'carne',tilapia:'tilapia',whey:'whey',creatina:'creatina',salmao:'salmao',mexidos:'',mexido:'',atum:'atum',queijo:'queijo',requeijao:'requeijao',azeite:'azeite',mel:'mel',maca:'maca',mamao:'mamao',morango:'morango',abacate:'abacate',amendoim:'amendoim',castanha:'castanha',granola:'granola',macarrao:'macarrao',salada:'alface',alface:'alface',tomate:'tomate',brocolis:'brocolis',cenoura:'cenoura',abobora:'abobora',batatas:'batata',sucos:'suco'};
// alimentos comuns de atleta que a TACO não tem (fonte indicada no nome)
const MD_EXTRA=[[9001,'Tilápia, filé, grelhada (USDA)',128,26.2,0,2.7,0],[9002,'Whey protein concentrado (média de rótulos)',400,78,10,6,0],[9003,'Pasta de amendoim integral (USDA)',588,25,20,50,6],[9004,'Goma de tapioca, hidratada (média de rótulos)',240,0,60,0,0],[9005,'Creatina monohidratada',0,0,0,0,0],[9006,'Salmão, grelhado (USDA)',206,22,0,12,0],[9007,'Patinho moído, cozido (TACO patinho grelhado)',219,35.9,0,7.3,0],[9008,'Leite, de vaca, desnatado, UHT (média de rótulos)',34,3.1,4.8,0.2,0],[9009,'Leite, de vaca, integral, UHT (média de rótulos)',60,3,4.6,3.2,0],[9010,'Macarrão, trigo, cozido (USDA)',158,5.8,30.9,0.9,1.8],[9011,'Granola (média de rótulos)',420,10,65,13,7],[9012,'Queijo cottage (USDA)',98,11.1,3.4,4.3,0]];
// quando o nome é genérico, o alimento mais comum na dieta
const MD_PREF=[[/frango/,/coxa|asa|coracao|figado|moela|inteiro|caipira|cozid/,'frango, peito, sem pele, grelhado'],[/frango.*cozid/,/coxa|asa|sobrecoxa/,'frango, peito, sem pele, cozido'],[/tomate/,/extrato|molho|pure|seco/,'tomate, com semente, cru'],[/cottage/,null,'queijo cottage'],[/carne moida|patinho moido|moido/,null,'acem, moido, cozido'],[/mussarela|mucarela|mozarela/,null,'queijo, mozarela'],[/atum/,/fresco|cru/,'atum, conserva'],[/^cafe|\bcafe\b/,/po\b/,'cafe, infusao'],[/banana/,/nanica|maca|ouro|terra|pacova/,'banana, prata'],[/tapioca/,/manteiga/,'goma de tapioca'],[/cuscuz/,/paulista/,'cuscuz, de milho'],[/macarrao/,/cru|instantaneo/,'macarrao, trigo, cozido'],[/batata(?! doce)/,/doce|frita|crua|saute/,'batata, inglesa, cozida'],[/salmao/,/cru/,'salmao, sem pele, fresco, grelhado']];
MD_EXTRA.forEach(r=>{const t={id:r[0],n:r[1],k:r[2],p:r[3],c:r[4],g:r[5],fi:r[6],cat:{9001:'c',9006:'c',9007:'c',9008:'l',9009:'l',9012:'l',9010:'g',9011:'g',9004:'g'}[r[0]]||'o',nn:PL_NORM(r[1])};MD_TACO.push(t);MD_TACO_ID[t.id]=t});
// palavras do nome da TACO que não mudam o alimento (não penalizam quando faltam na busca)
const MD_NEUTRO=new Set(['cozido','cozida','cozidos','grelhado','grelhada','cru','crua','inteiro','inteira','natural','tipo','sem','pele','gordura','vaca','galinha','trigo','bovina','carne','uht','fresco','fresca','com','casca','polpa','in','natura','miolo','file','medio','media','10minutos','cozida/10minutos','cozido/10minutos','branco','branca','comum','prata','nanica','carioca','preto','extra','virgem','oliva','flocos','flocos','miudo','graudo']);
const MD_GEN=/^(frutas?|legumes?|verduras?|hortalicas?|proteinas?|carboidratos?|graos?|cereais?|lanche|refeicao|suplemento|vegetais?)$/;
function mdBusca(q,lim=8){const ws=mdTok(q).map(w=>MD_SIN[w]??w).filter(Boolean);if(!ws.length||MD_GEN.test(ws[0]))return [];const qn=PL_NORM(q),qBase=PL_NORM(q.replace(/\s*\((?:[^()]|\([^()]*\))*\)\s*$/,'')).replace(/\s+/g,' ').trim(); // palavra genérica: a pessoa escolhe o alimentoconst qn=PL_NORM(q);
  const r=[];MD_TACO.forEach(t=>{const tw=t.nn.replace(/\(.*?\)/g,'').replace(/[^a-z0-9/ ]+/g,' ').split(/\s+/).filter(w=>w.length>1&&!MD_STOP.has(w));
    const tem=w=>tw.some(x=>x===w||x===w.replace(/s$/,'')||x.replace(/s$/,'')===w||(w.length>4&&x.startsWith(w.slice(0,5))));
    if(!tem(ws[0]))return; // o alimento principal precisa estar no nome
    let sc=tw[0]===ws[0]||tw[0]===ws[0].replace(/s$/,'')?3:1.5;ws.slice(1).forEach(w=>{if(tem(w))sc+=1.2});
    tw.forEach(x=>{if(!ws.some(w=>x===w||x.startsWith(w.slice(0,5)))&&!MD_NEUTRO.has(x))sc-=x.length<=3?.8:.45}); // 'pó' muda muito o alimento
    if(/\bcru|crua/.test(t.nn)&&!/\bcru/.test(qn))sc-=.3;if(/cozid|grelhad/.test(t.nn)&&!/\bcru/.test(qn))sc+=.2;
    if(t.nn===qBase||t.nn.replace(/\s*\(.*?\)/g,'')===qBase)sc+=10; // nome exato da TACO (os programas de nutrição usam)
    else MD_PREF.forEach(([re,nao,alvo])=>{if(re.test(qn)&&!(nao&&nao.test(qn))&&t.nn.includes(alvo))sc+=2.5});
    r.push([sc,t])});
  return r.sort((a,b)=>b[0]-a[0]).slice(0,lim).map(x=>x[1])}
// quantidade em gramas a partir do texto ("150g", "2 colheres de sopa", "1 unidade média")
const MD_UN=[[/colher(es)? de sopa|c\.?\s*sopa|csp?\b/,'colher de sopa',15],[/colher(es)? de sobremesa/,'colher de sobremesa',10],[/colher(es)? de ch[aá]|c\.?\s*ch[aá]/,'colher de chá',5],[/colher(es)? de arroz|colher(es)? de servir/,'colher de arroz (de servir)',45],[/concha/,'concha',100],[/escumadeira/,'escumadeira',60],[/x[ií]cara/,'xícara',120],[/copo/,'copo',200],[/fatia/,'fatia',25],[/unidade|un\b|und\b|ovos?\b/,'unidade',null],[/pote/,'pote',170],[/scoop/,'scoop',30],[/fil[eé]/,'filé',120],[/prato raso/,'prato raso',100],[/pedaço|pedaco/,'pedaço',50]];
const MD_UNI={ovo:50,'ovo, de galinha':50,banana:86,'pao, trigo, frances':50,'pao, de forma':25,maca:130,laranja:180,tangerina:135,'pao, integral':25,tapioca:30,kiwi:70,pera:130};
function mdQtd(txt,t){const s=PL_NORM(txt);let m=s.match(/(\d+(?:[.,]\d+)?)\s*(g|gr|gramas|ml)\b/);if(m)return {g:mdN(m[1]),src:''};
  m=s.match(/(\d+(?:[.,]\d+)?|meia|meio|uma|um|duas|dois|tres)\s*(?:\(.*?\)\s*)?([a-zç]+(?: de [a-zç]+)?)/);
  const nW={meia:.5,meio:.5,uma:1,um:1,duas:2,dois:2,tres:3};
  for(const [re,nome,def] of MD_UN){if(re.test(s)){const q=m?(nW[m[1]]??mdN(m[1])):1;let g=def;
      if(t){const ms=(TACO.m[t.id]||[]).find(x=>PL_NORM(x[0]).startsWith(PL_NORM(nome).split(' (')[0]));if(ms)g=ms[1]}
      if(nome==='unidade'){const k=t&&Object.keys(MD_UNI).find(k=>t.nn.startsWith(k));g=k?MD_UNI[k]:(g||null)}
      return g?{g:Math.round(q*g),src:`${String(q).replace('.',',')} ${nome}`}:null}}
  if(m&&t){const k=Object.keys(MD_UNI).find(k=>t.nn.startsWith(k));const q=nW[m[1]]??mdN(m[1]);if(k&&q&&q<20)return {g:Math.round(q*MD_UNI[k]),src:`${String(q).replace('.',',')} unidade`}}
  return null}
// "(150 Grama )", "(2 Unidade Comercial )", "(1 Colher de Sopa (8g) )", "(Colher de Sobremesa (5g): 1)", "(1 Pote (170g) )"
function mdQtdPar(txt){const m=txt.match(/\(((?:[^()]|\([^()]*\))*)\)\s*$/);if(!m)return null;const inn=m[1].trim();if(!/\d/.test(inn))return null;
  const per=inn.match(/\((\d+(?:[.,]\d+)?)\s*(g|gr|ml)\)/i),resto=(per?inn.replace(per[0],''):inn).trim();
  const qn=resto.match(/(\d+(?:[.,]\d+)?)/);if(!qn)return null;const q=mdN(qn[1]);const un=PL_NORM(resto.replace(qn[0],'').replace(/[:()]/g,'')).trim();
  if(!un||/^(g|gr|grama|gramas|ml|mililitros?)$/.test(un))return {g:q,un:'',q,nome:txt.slice(0,m.index).trim()};
  return {g:per?q*mdN(per[1]):null,un,q,nome:txt.slice(0,m.index).trim()}}
const mdAchou=(nome,t)=>t&&mdTok(nome).some(w=>t.nn.includes((MD_SIN[w]||w).slice(0,5)));
function mdItem(txt){const it={id:mdId(),txt:txt.trim()};const k=PL_NORM(txt).match(/(\d+(?:[.,]\d+)?)\s*kcal/);if(k)it.kcal=mdN(k[1]);
  let nome=txt.replace(/\(.*?kcal.*?\)|\d+(?:[.,]\d+)?\s*kcal/ig,'').trim();const qp=mdQtdPar(nome);if(qp)nome=qp.nome||nome;
  const t=mdBusca(nome,1)[0];
  if(mdAchou(nome,t)){it.tid=t.id;const q=qp&&qp.g?{g:qp.g}:qp?mdQtd(`${qp.q} ${qp.un} ${nome}`,t):mdQtd(nome,t);if(q&&q.g){it.g=Math.round(q.g);if(q.src)it.med=q.src}}
  return it}
function mdNut(it){if(it.kcal!=null&&!it.tid)return {k:it.kcal,p:it.p||0,c:it.c||0,g:it.gd||0};const t=it.tid&&MD_TACO_ID[it.tid];
  if(!t||!it.g)return {k:it.kcal||0,p:0,c:0,g:0};const f=it.g/100;return {k:it.kcal!=null?it.kcal:t.k*f,p:t.p*f,c:t.c*f,g:t.g*f}}
const mdSoma=its=>its.reduce((a,it)=>{const n=mdNut(it);a.k+=n.k;a.p+=n.p;a.c+=n.c;a.g+=n.g;return a},{k:0,p:0,c:0,g:0});

/* ---------- leitura da dieta (PDF, Excel, texto) ---------- */
const MD_REF=/^(?:\d{1,2}\s*[:h]\s*\d{0,2}\s*(?:h|hs|horas)?\s*[-–—|·:]?\s*)?(caf[eé] da manh[aã]|desjejum|cola[cç][aã]o|lanche(?: da (?:manh[aã]|tarde|noite))?|lanche \d|almo[cç]o|jantar|janta|ceia|pr[eé][\s-]?treino|p[oó]s[\s-]?treino|intra[\s-]?treino|refei[cç][aã]o\s*\d+|\d+[ªaº]?\s*refei[cç][aã]o|merenda|antes de dormir)(?![a-z0-9à-ú])/i;
const MD_OPC=/^(op[cç][aã]o|opc\.?)\s*(\d+|[a-e])\b|^substitui[cç](ao|oes|ões)/i;
const MD_RODAPE=/uso exclusivo|confidencial|reprodu[cç][aã]o|proibid|todos os direitos|copyright|gerado (por|em)|impresso em|www\.|\.com\.br|p[aá]gina \d+ de \d+/i;
const MD_LIXO=/^(nutricionista|crn|paciente|nome|data|p[aá]gina|plano alimentar|dieta|orienta[cç]|assinatura|telefone|whats|instagram|e-?mail|consulta|retorno|valido|validade|www\.|https?:)/i;
function mdDietaLinhas(lines,nome){const ref=[];let cur=null,op=0;
  const nova=(n,h)=>{cur={id:mdId(),nome:n,hora:h||'',ops:[[]],obs:''};op=0;ref.push(cur)};
  // junta linhas quebradas no meio de um parêntese: "Frango (35" + "Grama )"
  const ls=[];lines.map(l=>String(l).replace(/\s+/g,' ').replace(/^[-•*·●○▪➢✓]\s*/,'').trim()).filter(Boolean).forEach(l=>{const pv=ls[ls.length-1];
    if(pv&&(pv.split('(').length>pv.split(')').length)&&!MD_REF.test(l))ls[ls.length-1]=pv+' '+l;else ls.push(l)});
  let fim=false;
  ls.forEach(l=>{const n=PL_NORM(l);if(fim)return;
    if(MD_RODAPE.test(n)){if(/uso exclusivo|confidencial|proibid/.test(n)&&cur)fim=false;return}
    const hm=l.match(/(\d{1,2})\s*[:h]\s*(\d{2})?\s*(?:h|hs)?\b/);const hora=hm&&+hm[1]<24?String(hm[1]).padStart(2,'0')+':'+(hm[2]||'00'):'';
    const m=l.match(MD_REF);
    if(m&&l.length<70){let nm=m[1].replace(/\s+/g,' ');nm=nm.charAt(0).toUpperCase()+nm.slice(1).toLowerCase();nova(nm,hora);
      const kc=n.match(/(\d{2,4}(?:[.,]\d+)?)\s*kcal/);if(kc)cur.kcal=mdN(kc[1]);return}
    if(!cur){if(MD_LIXO.test(n))return;const kc=n.match(/total.*?(\d{3,5}(?:[.,]\d+)?)\s*kcal/);return}
    if(MD_OPC.test(n)){if(cur.ops[op].length){cur.ops.push([]);op=cur.ops.length-1}const tt=l.replace(/^(op[cç][aã]o|opc\.?)\s*(\d+|[a-e])\s*[:.\-–)]?\s*/i,'').trim();if(tt&&!/^substitui/i.test(n)){cur.opn=cur.opn||[];cur.opn[op]=tt}return}
    if(/^total|^kcal|^(proteinas?|carboidratos?|gorduras?|lipideos?)\b/.test(n)){const kc=n.match(/(\d{2,4}(?:[.,]\d+)?)\s*kcal/);if(kc&&/^total/.test(n))cur.kcal=mdN(kc[1]);return}
    if(MD_LIXO.test(n))return;
    if(/^(obs|observa|dica|importante)/.test(n)||(l.length>90&&!/\d\s*(g|ml)\b/.test(n))){cur.obs=(cur.obs?cur.obs+' ':'')+l.replace(/^obs[a-z]*\.?:?\s*/i,'');return}
    if(/^ou[:.]?$/.test(n))return;
    if(/^ou\b/.test(n)){const prev=cur.ops[op][cur.ops[op].length-1];const alt=mdItem(l.replace(/^ou\s*/i,''));if(prev){(prev.alt=prev.alt||[]).push(alt)}else cur.ops[op].push(alt);return}
    l.replace(/^[-•*·●○▪➢✓]\s*/,'').split(/\s+\+\s+/).forEach(x=>{if(!x.trim())return;
      // "A (x) ou B (y) ou C (z)": A com substitutos B e C
      const ps=x.split(/\s+ou\s+(?=[A-Za-zÀ-ú])/i);const it=mdItem(ps[0]);if(ps.length>1)it.alt=ps.slice(1).map(mdItem);cur.ops[op].push(it)})});
  ref.forEach(r=>{const keep=r.ops.map((o,i)=>o.length?i:-1).filter(i=>i>=0);if(r.opn)r.opn=keep.map(i=>r.opn[i]||'');r.ops=keep.map(i=>r.ops[i]);if(!r.ops.length)r.ops=[[]]});
  return {nome:nome||'Minha dieta',refeicoes:ref.filter(r=>r.ops[0].length||r.kcal)}}
async function mdLerDieta(file){const nome=file.name.replace(/\.[^.]+$/,'').replace(/[_]+/g,' ').trim();
  if(/\.pdf$/i.test(file.name)){const {rows,chars}=await plPdfRows(await file.arrayBuffer());if(chars<15){const e=new Error('scan');e.code='scan';throw e}
    return mdDietaLinhas(rows.map(r=>r.cells.join(' ')),nome)}
  if(/\.(xlsx|xls|xlsm|ods)$/i.test(file.name)){await loadXlsx();const wb=XLSX.read(await file.arrayBuffer(),{type:'array'});const L=[];
    wb.SheetNames.forEach(sn=>XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,raw:false,defval:''}).forEach(r=>{const t=r.map(c=>String(c).trim()).filter(Boolean).join(' ');if(t)L.push(t)}));return mdDietaLinhas(L,nome)}
  return mdDietaLinhas((await file.text()).split(/\r?\n/),nome)}

/* ---------- leitura da dieta com IA (Claude, na conta de quem usa) ---------- */
const MD_IA_PROMPT=`Você vai organizar um plano alimentar (dieta) passado por nutricionista para um app que mostra as refeições ao paciente ao longo do dia. Transcreva fielmente o que está no documento: não invente alimentos, quantidades nem calorias, não altere a dieta e não dê conselhos.
Responda somente com JSON neste formato:
{"refeicoes":[{"nome":"Café da manhã","hora":"07:30","kcal":null,"obs":"","opcoes":[{"titulo":"Panqueca de banana","itens":[{"alimento":"Pão francês","quantidade":"2 unidades","gramas":null,"kcal":null,"substitutos":[{"alimento":"Pão de forma integral","quantidade":"2 fatias","gramas":null}]}]}]}],"orientacoes":""}
Regras:
- Uma entrada em "refeicoes" para cada refeição, na ordem do dia. "hora" no formato HH:MM, ou "" se não houver.
- Se a refeição tem opções ou cardápios alternativos (Opção 1, Opção 2…), cada um vira um item de "opcoes", com o "titulo" da opção quando houver (ex.: "Panqueca de banana"); senão "". Sem opções: uma única opção com "titulo" "".
- "A ou B ou C" no mesmo alimento: A é o "alimento" e B, C vão em "substitutos".
- "alimento" com o nome como está no documento (sem a quantidade). "quantidade" como está escrita (ex.: "2 unidades", "1 colher de sopa (8 g)", "150 g", "1 pote (170 g)").
- "gramas" só quando o documento informa o peso ou volume (ex.: "150 Grama" → 150; "1 Pote (170g)" → 170; "2 Colher de Sopa (8g)" → 16; "200 ml" → 200); senão null.
- "kcal" só se o documento mostrar as calorias daquele alimento (no item) ou da refeição (na refeição); senão null.
- "obs": observações e preparo da refeição. "orientacoes": orientações gerais do plano (água, hábitos), em poucas linhas.
- Ignore cabeçalho, rodapé, nome e dados do paciente e do nutricionista, avisos de confidencialidade, gráficos e números de página.`;
function mdItemIA(a){const str=v=>v==null?'':String(v).trim();const nm=str(a&&a.alimento),q=str(a&&a.quantidade);if(!nm)return null;
  const it={id:mdId(),txt:q?`${nm} (${q})`:nm};const t=mdBusca(nm,1)[0],gr=mdN(a.gramas);
  if(mdAchou(nm,t)){it.tid=t.id;const g=gr||((mdQtd(`${q} ${nm}`,t)||{}).g);if(g)it.g=Math.round(g)}
  if(a.kcal!=null&&mdN(a.kcal))it.kcal=mdN(a.kcal);
  const alts=(Array.isArray(a.substitutos)?a.substitutos:[]).map(mdItemIA).filter(Boolean);if(alts.length)it.alt=alts;
  return it}
function mdDeIA(j,nome){const str=v=>v==null?'':String(v).trim();
  const refeicoes=(j&&Array.isArray(j.refeicoes)?j.refeicoes:[]).map(r=>{const ops=(Array.isArray(r.opcoes)&&r.opcoes.length?r.opcoes:[{itens:r.itens||[]}]);
    const hm=str(r.hora).match(/(\d{1,2})\s*[:h]\s*(\d{2})?/);
    return {id:mdId(),nome:str(r.nome)||'Refeição',hora:hm&&+hm[1]<24?String(hm[1]).padStart(2,'0')+':'+(hm[2]||'00'):'',kcal:mdN(r.kcal)||undefined,obs:str(r.obs),
      opn:ops.map(o=>str(o.titulo)),ops:ops.map(o=>(Array.isArray(o.itens)?o.itens:[]).map(mdItemIA).filter(Boolean))}}).filter(r=>r.ops.some(o=>o.length));
  refeicoes.forEach(r=>{const keep=r.ops.map((o,i)=>o.length?i:-1).filter(i=>i>=0);r.ops=keep.map(i=>r.ops[i]);r.opn=keep.map(i=>r.opn[i]);if(!r.opn.some(Boolean))delete r.opn});
  return {nome,refeicoes,orient:str(j&&j.orientacoes),ia:true}}

/* ---------- armazenamento: aparelho + área privada da conta ---------- */
let mdUlt=null;const mdNomeArq=f=>f.name.replace(/\.[^.]+$/,'').replace(/[_]+/g,' ').replace(/\s*\(\d+\)$/,'').trim();
const MD={d:null,db:null,uid:null,t:null,
  load(){try{this.d=JSON.parse(localStorage.getItem('dm-dia')||'null')}catch(e){this.d=null}if(!this.d)this.d={}},
  save(){this.d.atualizado=new Date().toISOString();const ks=Object.keys(this.d.dias||{}).sort();if(ks.length>120)ks.slice(0,ks.length-120).forEach(k=>delete this.d.dias[k]);
    try{localStorage.setItem('dm-dia',JSON.stringify(this.d))}catch(e){}
    if(!this.db||!this.uid)return;clearTimeout(this.t);this.t=setTimeout(()=>this.flush(),900)},
  flush(){if(!this.db||!this.uid)return;clearTimeout(this.t);this.t=null;try{this.db.doc('data/users/'+this.uid+'/meudia').set({json:JSON.stringify(this.d),t:new Date().toISOString()}).catch(()=>{})}catch(e){}},
  async connect(on){if(typeof db==='undefined'||!db||!uid)return;this.db=db;this.uid=uid;
    try{const s=await db.doc('data/users/'+uid+'/meudia').get();const r=s.exists?JSON.parse(s.data().json||'null'):null;
      if(r&&(r.atualizado||'')>(this.d.atualizado||'')){this.d=r;try{localStorage.setItem('dm-dia',JSON.stringify(r))}catch(e){}on&&on()}
      else if(this.d.atualizado)this.flush()}catch(e){this.db=null}},
  where(){return this.db?'Salvo na sua conta (só você vê).':'Salvo neste aparelho.'}};
MD.load();
addEventListener('pagehide',()=>MD.flush());document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')MD.flush()});

const MD_TAREFAS=[
  {tipo:'agua',nome:'Água'},{tipo:'sono',nome:'Sono'},{tipo:'treino',nome:'Treino do dia'},
  {tipo:'sup',nome:'Creatina',hora:''},{tipo:'livre',nome:'Mobilidade / alongamento (10 min)'},{tipo:'livre',nome:'Pesar em jejum',dias:[1]}];
const MD_ROT=[[1.2,'Sentado a maior parte do dia'],[1.35,'Em pé ou andando parte do dia'],[1.5,'Trabalho braçal / muito ativo']];
const MD_INT=[[4,'Leve'],[6,'Moderada'],[8.5,'Intensa']];
const MD_DS=['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];

T.meudia={html:`<div class="md" id="md-root"></div>`,
 init(el){
  dmIA();if(typeof atConn==='function')setTimeout(atConn,0);
  const root=byId('md-root');let dia=mdHoje(),aba='hoje',abreRef=null,nota='',busca=null,prAberto=false;
  const D=()=>MD.d,P=()=>D().perfil||null;
  const DD=k=>{const d=D();d.dias=d.dias||{};return d.dias[k||dia]=d.dias[k||dia]||{}};
  const salva=()=>MD.save();
  document.addEventListener('dm-db',()=>MD.connect(render));if(typeof db!=='undefined'&&db)MD.connect(render);
  const tmb=p=>10*mdN(p.peso)+6.25*mdN(p.altura)-5*mdN(p.idade)+(p.sexo==='f'?-161:5);
  const tarefasDo=k=>{const wd=new Date(k+'T12:00:00').getDay();return (D().tarefas||[]).filter(t=>!t.dias||!t.dias.length||t.dias.includes(wd))};
  // treino concluído na Minha planilha nesse dia
  const treinosPl=k=>((typeof PL!=='undefined'&&PL.d&&PL.d.log)||[]).filter(l=>{const d=new Date(l.data);return mdData(k,0)===d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')});
  function calc(k){const p=P()||{},d=(D().dias||{})[k]||{},peso=mdN(p.peso)||75;
    const ref=(D().dieta&&D().dieta.refeicoes)||[];let cons={k:0,p:0,c:0,g:0};
    ref.forEach(r=>{if(!(d.ref||{})[r.id])return;const oi=(d.op||{})[r.id]||0,op=r.ops[oi]||r.ops[0]||[];const s=mdSoma(op);if(r.kcal&&(!oi||!s.k))s.k=r.kcal; // o total da dieta vale para a opção 1
     ['k','p','c','g'].forEach(x=>cons[x]+=s[x])});
    const ex=mdSoma(d.extras||[]);['k','p','c','g'].forEach(x=>cons[x]+=ex[x]);
    const pl=treinosPl(k);const sets=pl.reduce((a,l)=>a+Object.values(l.sets||{}).reduce((b,v)=>b+v.filter(x=>x.ok).length,0),0);
    const wods=pl.reduce((a,l)=>a+Object.keys(l.wods||{}).length,0);
    // com duração e esforço informados ao concluir: METs pelo esforço; sem isso, estimativa pelas séries
    const treinoEst=Math.round(pl.reduce((a,l)=>{if(l.min){const met=l.rpe>=8?6:l.rpe>=5?5:l.rpe?3.5:5;return a+met*peso*l.min/60}const n=Object.values(l.sets||{}).reduce((b,v)=>b+v.filter(x=>x.ok).length,0),w=Object.keys(l.wods||{}).length;return a+5*peso*Math.min(2,n*2.5/60)+8*peso*(w*15/60)},0));
    const treino=d.treinoK!=null&&d.treinoK!==''?mdN(d.treinoK):treinoEst;
    const ativ=(d.ativ||[]).reduce((a,x)=>a+(x.k!=null?x.k:x.met*peso*x.min/60),0);
    const base=P()?tmb(p):0,rot=base*((mdN(p.rot)||1.2)-1);
    const rel=d.relogio!=null&&d.relogio!==''?mdN(d.relogio):null;
    const gasto=base?(rel!=null?base+rel:base+rot+treino+ativ):0;
    const metaM={p:0,c:0,g:0};const meta=(D().dieta&&D().dieta.refeicoes||[]).reduce((a,r)=>{const s=mdSoma(r.ops[0]||[]);metaM.p+=s.p;metaM.c+=s.c;metaM.g+=s.g;return a+(r.kcal||s.k||0)},0);
    const ts=tarefasDo(k),feitas=ts.filter(t=>tarefaOk(t,k)).length,refs=ref.length,rfeitas=ref.filter(r=>(d.ref||{})[r.id]).length;
    return {cons,base,rot,treino,treinoEst,sets,wods,ativ,rel,gasto,meta,metaM,ts,feitas,refs,rfeitas,tot:ts.length+refs,ok:feitas+rfeitas}}
  function tarefaOk(t,k){const d=(D().dias||{})[k||dia]||{},p=P()||{};
    if(t.tipo==='agua')return (d.agua||0)>=(mdN(p.agua)||Math.round((mdN(p.peso)||70)*35/250)*250);
    if(t.tipo==='sono')return !!(d.sono&&d.sono.d&&d.sono.a);
    if(t.tipo==='treino')return !!(d.tar||{})[t.id]||treinosPl(k||dia).length>0;
    return !!(d.tar||{})[t.id]}
  const metaAgua=()=>mdN((P()||{}).agua)||Math.round((mdN((P()||{}).peso)||70)*35/250)*250;
  const sonoH=s=>{if(!s||!s.d||!s.a)return null;let a=mdMin(s.a)-mdMin(s.d);if(a<=0)a+=1440;return a/60};
  const fmtD=k=>{const d=new Date(k+'T12:00:00');return d.toLocaleDateString('pt-BR',{weekday:'long',day:'numeric',month:'short'})};

  let hojeVisto=mdHoje();
  function render(){
    if(!P())return perfil(true);
    // virou o dia com o app aberto: vai para o dia novo
    if(dia===hojeVisto&&mdHoje()!==hojeVisto){dia=mdHoje();abreRef=null}hojeVisto=mdHoje();
    const c=calc(dia),hoje=dia===mdHoje(),saldo=c.cons.k-c.gasto;
    const alvo=c.meta||c.gasto,pc=alvo?Math.min(1,c.cons.k/alvo):0,falta=Math.round(alvo-c.cons.k),C=2*Math.PI*46;
    const barra=(n,v,m,cor)=>`<div class="md-mb"><div><span>${n}</span><b class="num">${Math.round(v)}${m?`<small>/${Math.round(m)} g</small>`:' g'}</b></div><i><u style="width:${m?Math.min(100,Math.round(v/m*100)):0}%;background:${cor}"></u></i></div>`;
    root.innerHTML=`<div class="md-top"><button class="md-ic" type="button" data-dia="-1" aria-label="Dia anterior">‹</button>
        <div class="md-date"><b>${hoje?'Hoje':esc(fmtD(dia).split(',')[0])}</b><span>${esc(hoje?fmtD(dia):fmtD(dia).split(', ').slice(1).join(', '))} · ${c.ok}/${c.tot} feitos</span></div>
        <button class="md-ic" type="button" data-dia="1" aria-label="Próximo dia"${hoje?' disabled':''}>›</button>
        <button class="md-ic" type="button" id="md-more" aria-haspopup="true" aria-label="Ajustes">⋯</button></div>
      <div class="pl-menu" id="md-menu" hidden><button type="button" data-m="perfil">Meus dados (peso, altura…)</button><button type="button" data-m="dieta">${D().dieta?'Trocar ou editar a dieta':'Anexar a dieta'}</button><button type="button" data-m="tarefas">Tarefas da rotina</button>${D().dieta?'<button type="button" data-m="compras">Lista de compras da dieta</button>':''}<button type="button" data-m="apagar">Apagar meus dados do Meu dia</button></div>
      <p class="pl-note" id="md-note" role="status"${nota?'':' hidden'}>${esc(nota)}</p>
      <div class="md-hero">
        <div class="md-ring" role="img" aria-label="${mdK(c.cons.k)} de ${mdK(alvo)} kcal"><svg viewBox="0 0 104 104" aria-hidden="true"><circle cx="52" cy="52" r="46" class="bg"/><circle cx="52" cy="52" r="46" class="fg" style="stroke-dasharray:${C};stroke-dashoffset:${C*(1-pc)}"/></svg>
          <div><b class="num">${mdK(Math.abs(falta))}</b><span>${falta>=0?(c.meta?'kcal para a meta':'kcal até o gasto'):(c.meta?'kcal acima da meta':'kcal acima do gasto')}</span></div></div>
        <ul class="md-st"><li><span>Consumido</span><b class="num">${mdK(c.cons.k)}</b></li><li><span>${c.meta?'Meta da dieta':'Sem dieta'}</span><b class="num">${c.meta?mdK(c.meta):'–'}</b></li><li><span>Gasto ${c.rel!=null?'(relógio)':hoje?'previsto':'estimado'}</span><b class="num">${mdK(c.gasto)}</b></li><li><span>Saldo${hoje?' parcial':''}</span><b class="num">${saldo>0?'+':''}${mdK(saldo)}</b></li></ul>
      </div>
      <div class="md-macro">${barra('Proteína',c.cons.p,c.metaM.p,'var(--accent)')}${barra('Carboidrato',c.cons.c,c.metaM.c,'color-mix(in srgb,var(--fg) 55%,transparent)')}${barra('Gordura',c.cons.g,c.metaM.g,'color-mix(in srgb,var(--accent) 45%,var(--fg) 25%)')}</div>
      <div class="md-seg" role="tablist">${[['hoje','Rotina'],['refeicoes','Refeições'],['gasto','Gasto'],['semana','Semana']].map(([k,n])=>`<button type="button" role="tab" data-aba="${k}" aria-selected="${aba===k}">${n}</button>`).join('')}</div>
      <div id="md-body">${aba==='hoje'?rotina(c):aba==='refeicoes'?refeicoes(c):aba==='gasto'?gasto(c):semana()}</div>
      <p class="hint">${esc(MD.where())}</p>`;
    bind();
  }
  // ---- rotina ----
  function rotina(c){const d=DD(),ts=c.ts;if(!ts.length&&!c.refs)return `<p class="hint">Nenhuma tarefa para este dia. Toque em ⋯ › Tarefas da rotina.</p>`;
    const prox=proxRef(),rs=prox&&mdSoma(prox.ops[(d.op||{})[prox.id]||0]||prox.ops[0]||[]);
    const chk=(attr,ok,lab)=>`<button type="button" class="md-ck${ok?' ok':''}" ${attr} aria-pressed="${ok}" aria-label="${esc(lab)}">${ok?'✓':''}</button>`;
    const pv=dia===mdHoje()&&typeof atProxProva==='function'?atProxProva():null,pvN=pv?atDias(mdHoje(),pv.data):0;
    return `${pv&&pvN<=120?`<button type="button" class="md-next at-pvl" data-tool="prova"><span>${pvN?pvN+(pvN>1?' dias':' dia')+' para '+esc(pv.nome):'Hoje: '+esc(pv.nome)}</span><b>${esc(atFase(pvN)[0])}</b><em>›</em></button>`:''}${prox?`<button type="button" class="md-next" data-aba="refeicoes" data-abre="${prox.id}"><span>Próxima refeição</span><b>${esc(prox.hora?prox.hora+' · ':'')}${esc(prox.nome)}</b><em class="num">${(prox.kcal||rs.k)?mdK(prox.kcal||rs.k)+' kcal':''} ›</em></button>`:''}
      <div class="md-grp">${dia>=mdData(mdHoje(),-1)?atCheckinHTML(dia,prAberto):''}${ts.map(t=>{const ok=tarefaOk(t);
      if(t.tipo==='agua'){const m=metaAgua(),a=d.agua||0,tx=typeof atTaxaSuor==='function'?atTaxaSuor():null,tl=treinosPl(dia).find(l=>l.min),repo=tx&&tl?Math.round(tx*tl.min/60*.5*10)/10:0;return `<div class="md-row md-agua${ok?' ok':''}"><div class="md-rt"><b>Água</b><span class="num">${(a/1000).toLocaleString('pt-BR')} de ${(m/1000).toLocaleString('pt-BR')} L${repo>=.2?` · +${repo.toLocaleString('pt-BR')} L pelo treino`:''}</span><i class="md-bar"><u style="width:${Math.min(100,Math.round(a/m*100))}%"></u></i></div><div class="md-ag"><button type="button" class="md-pill" data-agua="-250" aria-label="Tirar 250 ml">−</button><button type="button" class="md-pill" data-agua="250">+250</button><button type="button" class="md-pill" data-agua="500">+500</button></div></div>`}
      if(t.tipo==='sono'){const s=d.sono||{},h=sonoH(s);return `<div class="md-row md-sonor${ok?' ok':''}"><div class="md-rt"><b>Sono</b><span class="num">${h!=null?h.toLocaleString('pt-BR',{maximumFractionDigits:1})+' h dormidas':'Quando dormiu e acordou'}</span></div><div class="md-sono"><input type="time" data-sono="d" value="${esc(s.d||'')}" aria-label="Dormiu"><span aria-hidden="true">→</span><input type="time" data-sono="a" value="${esc(s.a||'')}" aria-label="Acordou"></div></div>`}
      if(t.tipo==='treino'){const pl=treinosPl(dia);return `<div class="md-row${ok?' ok':''}">${chk(`data-tar="${t.id}"${pl.length?' disabled':''}`,ok,'Marcar treino')}<div class="md-rt"><b>${esc(t.nome)}</b><span>${pl.length?'Concluído na Minha planilha: '+esc(pl.map(l=>l.nome).join(', ')):`<a href="#f-planilha" data-abrepl>Abrir a Minha planilha</a>`}</span></div></div>`}
      return `<div class="md-row${ok?' ok':''}">${chk(`data-tar="${t.id}"`,ok,'Marcar '+t.nome)}<div class="md-rt"><b>${esc(t.nome)}</b>${t.hora?`<span>${esc(t.hora)}</span>`:''}</div></div>`}).join('')}</div>`}
  function proxRef(){if(dia!==mdHoje()||!D().dieta)return null;const d=DD(),now=new Date().getHours()*60+new Date().getMinutes();
    const rs=D().dieta.refeicoes.filter(r=>!(d.ref||{})[r.id]);return rs.find(r=>{const m=mdMin(r.hora);return m==null||m>=now-60})||rs[0]||null}
  // ---- refeições ----
  function refeicoes(c){const dt=D().dieta,d=DD();
    if(!dt)return `<div class="pl-drop"><b>Anexe a dieta do seu nutricionista</b><span>PDF, Excel ou texto. As refeições aparecem aqui para marcar ao longo do dia, com as calorias.</span><button class="btn" type="button" data-m="dieta">Anexar dieta</button></div>${extras(d)}`;
    const prox=proxRef();
    return `${dt.orient?`<p class="pl-nt">${esc(dt.orient)}</p>`:''}<div class="md-grp md-tl">${dt.refeicoes.map(r=>{const ok=!!(d.ref||{})[r.id],oi=(d.op||{})[r.id]||0,op=r.ops[oi]||r.ops[0],s=mdSoma(op),kc=(oi?0:r.kcal)||s.k||r.kcal||0,ab=abreRef===r.id||(abreRef==null&&prox&&prox.id===r.id);
      return `<div class="md-ref${ok?' done':''}${ab?' open':''}"><div class="md-rh2"><span class="md-tm num">${esc(r.hora||'')}</span><button type="button" class="md-rb" data-ref="${r.id}" aria-expanded="${ab}"><b>${esc(r.nome)}</b><span>${kc?mdK(kc)+' kcal':''}${s.p?` · ${Math.round(s.p)} g proteína`:''}${r.ops.length>1?` · opção ${oi+1}/${r.ops.length}`:''}</span></button><button type="button" class="md-ck${ok?' ok':''}" data-comi="${r.id}" aria-pressed="${ok}" aria-label="${ok?'Desmarcar':'Comi'} ${esc(r.nome)}">${ok?'✓':''}</button></div>
        <div class="md-rd"${ab?'':' hidden'}>${r.ops.length>1?`<div class="md-ops">${r.ops.map((o,i)=>`<button type="button" class="chip" data-op="${r.id}:${i}" aria-pressed="${i===oi}">Opção ${i+1}${r.opn&&r.opn[i]?' · '+esc(r.opn[i]):''}</button>`).join('')}</div>`:''}
          <ul class="md-its">${op.map(it=>{const n=mdNut(it),t=it.tid&&MD_TACO_ID[it.tid];return `<li><span>${esc(it.txt)}${it.alt?`<small>ou ${esc(it.alt.map(a=>a.txt).join(' · ou '))}</small>`:''}${it.g&&!/\d\s*(g|grama)/i.test(it.txt)?`<small>${mdK(it.g)} g</small>`:''}</span><b class="num"${t?` title="TACO: ${esc(t.n)}"`:''}>${n.k?mdK(n.k)+' kcal':'–'}</b></li>`}).join('')}</ul>
          ${r.obs?`<p class="pl-nt">${esc(r.obs)}</p>`:''}
          ${ok?'':`<button type="button" class="md-comi" data-comi="${r.id}">Comi esta refeição</button>`}</div></div>`}).join('')}</div>
      <button type="button" class="btn ghost" data-m="compras">Lista de compras da dieta</button>
      ${extras(d)}`}
  function extras(d){const ex=d.extras||[];
    return `<div class="md-ex"><p class="md-h3">Fora da dieta</p>${ex.length?`<div class="md-grp">${ex.map((it,i)=>{const n=mdNut(it);return `<div class="md-row"><div class="md-rt"><b>${esc(it.txt)}</b>${it.g?`<span>${mdK(it.g)} g</span>`:''}</div><b class="num md-kc">${mdK(n.k)} kcal</b><button type="button" class="md-x" data-exdel="${i}" aria-label="Remover ${esc(it.txt)}">✕</button></div>`}).join('')}</div>`:''}
      <div class="md-add"><label class="md-q"><span>Adicionar alimento</span><input id="md-q" placeholder="ex.: banana, pão francês, whey" autocomplete="off" value="${esc(busca?busca.q:'')}"></label><div id="md-res">${busca?resBusca():''}</div></div></div>`}
  function resBusca(){const r=mdBusca(busca.q,6);const sel=busca.t&&MD_TACO_ID[busca.t];
    if(sel){const ms=TACO.m[sel.id]||[];return `<div class="md-pick"><b>${esc(sel.n)}</b><small>${mdK(sel.k)} kcal · P ${sel.p} · C ${sel.c} · G ${sel.g} (por 100 g)</small>
      <div class="md-qr"><label><span>Quantidade (g)</span><input id="md-g" inputmode="decimal" value="${esc(busca.g||100)}"></label>${ms.length?`<label><span>ou medida</span><select id="md-ms"><option value="">—</option>${ms.slice(0,8).map(m=>`<option value="${m[1]}">${esc(m[0])} (${String(m[1]).replace('.',',')} g)</option>`).join('')}</select></label>`:''}</div>
      <div class="md-qr"><button type="button" class="btn" id="md-addok">Adicionar · <span id="md-kc">${mdK(sel.k*(busca.g||100)/100)}</span> kcal</button><button type="button" class="chip" id="md-addx">Cancelar</button></div></div>`}
    return `${r.length?`<ul class="md-res">${r.map(t=>`<li><button type="button" data-taco="${t.id}"><span>${esc(t.n)}</span><small>${mdK(t.k)} kcal/100 g</small></button></li>`).join('')}</ul>`:busca.q.length>2?'<p class="hint">Nada na TACO com esse nome. Lance pelas calorias do rótulo:</p>':''}
      ${busca.q.length>2?`<div class="md-qr"><label><span>Calorias (kcal)</span><input id="md-kman" inputmode="decimal" placeholder="do rótulo"></label><label><span>Proteína (g)</span><input id="md-pman" inputmode="decimal"></label><button type="button" class="chip" id="md-manok">Lançar</button></div>`:''}`}
  // ---- gasto ----
  function gasto(c){const d=DD(),p=P();
    return `<ul class="list md-gl"><li><span>Metabolismo em repouso</span><b class="num">${mdK(c.base)} kcal</b></li>
      ${c.rel!=null?`<li><span>Calorias ativas do relógio</span><b class="num">${mdK(c.rel)} kcal</b></li>`:`<li><span>Dia a dia (${esc((MD_ROT.find(r=>r[0]===mdN(p.rot))||MD_ROT[0])[1].toLowerCase())})</span><b class="num">${mdK(c.rot)} kcal</b></li>
      <li><span>Treino${(()=>{const L=treinosPl(dia),mi=L.reduce((a,l)=>a+(+l.min||0),0),rp=L.filter(l=>l.rpe).map(l=>l.rpe);return mi?` <small>(${mi} min${rp.length?', esforço '+rp.join('/'):''}, Minha planilha)</small>`:c.sets||c.wods?` <small>(${c.sets} séries${c.wods?` + ${c.wods} metcon`:''} na Minha planilha)</small>`:''})()}</span><b class="num">${mdK(c.treino)} kcal</b></li>
      ${(d.ativ||[]).map((a,i)=>`<li><span>${esc(a.nome)} <small>${a.min} min</small> <button type="button" class="chip" data-atdel="${i}" aria-label="Remover">✕</button></span><b class="num">${mdK(a.k!=null?a.k:a.met*(mdN(p.peso)||75)*a.min/60)} kcal</b></li>`).join('')}`}
      <li class="tot"><span>Total do dia</span><b class="num">${mdK(c.gasto)} kcal</b></li></ul>
      <div class="md-box"><label><span>Calorias ativas do relógio (Apple Watch, Garmin…)</span><input id="md-rel" inputmode="numeric" placeholder="ex.: 650" value="${esc(d.relogio??'')}"></label>
        <p class="hint">No iPhone: app Saúde › Atividade › Energia ativa. Se preencher, ela substitui o dia a dia, o treino e as atividades abaixo, porque o relógio já mede tudo isso.</p></div>
      ${c.rel==null?`<div class="md-box"><label><span>Treino (kcal) <small>estimado: ${mdK(c.treinoEst)}</small></span><input id="md-tk" inputmode="numeric" placeholder="${c.treinoEst}" value="${esc(d.treinoK??'')}"></label></div>
      <div class="md-box"><p class="pl-sub" style="margin:0">Outra atividade</p><div class="md-qr"><label><span>Qual</span><input id="md-an" placeholder="ex.: corrida, futebol"></label><label><span>Minutos</span><input id="md-am" inputmode="numeric" placeholder="30"></label><label><span>Intensidade</span><select id="md-ai">${MD_INT.map(([m,n])=>`<option value="${m}"${m===6?' selected':''}>${n}</option>`).join('')}</select></label></div><button type="button" class="chip" id="md-aok">Adicionar atividade</button></div>`:''}
      <p class="note">Estimativas: repouso pela fórmula de Mifflin-St Jeor; treino e atividades por equivalentes metabólicos (METs). Servem de referência, não de medida exata.</p>`}
  // ---- semana ----
  function semana(){const ks=Array.from({length:7},(_,i)=>mdData(dia,i-6)),cs=ks.map(k=>({k,c:Object.keys((D().dias||{})[k]||{}).length||k===mdHoje()?calc(k):{cons:{k:0,p:0},gasto:0,tot:0,ok:0}})),mx=Math.max(1,...cs.map(x=>Math.max(x.c.cons.k,x.c.gasto)));
    // sequência: dias completos seguidos até ontem (hoje conta se já estiver completo)
    let seq=0;for(let i=0;i<400;i++){const c=calc(mdData(mdHoje(),-i)),ok=c.tot&&c.ok===c.tot;if(ok)seq++;else if(i>0)break}
    const com=cs.filter(x=>x.c.cons.k);const media=f=>com.length?com.reduce((a,x)=>a+f(x.c),0)/com.length:0;
    return `<div class="md-sem">${cs.map(x=>`<div class="md-sd${x.k===dia?' cur':''}"><div class="md-bars"><i class="c" style="height:${Math.round(x.c.cons.k/mx*100)}%"></i><i class="g" style="height:${Math.round(x.c.gasto/mx*100)}%"></i></div><span>${MD_DS[new Date(x.k+'T12:00:00').getDay()]}</span><em class="${x.c.tot&&x.c.ok===x.c.tot?'ok':''}">${x.c.tot?Math.round(x.c.ok/x.c.tot*100)+'%':'–'}</em></div>`).join('')}</div>
      <p class="md-leg"><span><i class="c"></i>consumido</span><span><i class="g"></i>gasto</span><span>% = rotina e refeições feitas</span></p>
      <ul class="list"><li><span>Sequência de dias completos</span><b class="num">${seq}</b></li>
      <li><span>Média consumida (dias lançados)</span><b class="num">${mdK(media(c=>c.cons.k))} kcal</b></li>
      <li><span>Média de saldo</span><b class="num">${mdK(media(c=>c.cons.k-c.gasto))} kcal</b></li>
      <li><span>Média de proteína</span><b class="num">${Math.round(media(c=>c.cons.p))} g</b></li></ul>`}

  // ---- ajustes ----
  function perfil(primeiro){const p=P()||{sexo:'m',rot:1.2};
    root.innerHTML=`${primeiro?`<div class="pl-drop" style="text-align:left"><b>Meu dia</b><span>A sua rotina num lugar só: a dieta do nutricionista, as calorias que você consumiu e gastou, água, sono, suplementos e treino. Para calcular o gasto, preencha os seus dados.</span></div>`:`<div class="pl-top"><div><p class="eyebrow">Ajustes</p><h4 class="pl-name">Meus dados</h4></div><div class="pl-acts"><button class="chip" type="button" id="md-back">← Voltar</button></div></div>`}
      <div class="md-form"><div class="row2"><label class="field"><span>Sexo</span><select id="mp-s"><option value="m"${p.sexo!=='f'?' selected':''}>Masculino</option><option value="f"${p.sexo==='f'?' selected':''}>Feminino</option></select></label><label class="field"><span>Idade</span><input id="mp-i" inputmode="numeric" value="${esc(p.idade||'')}" placeholder="30"></label></div>
      <div class="row2"><label class="field"><span>Peso (kg)</span><input id="mp-p" inputmode="decimal" value="${esc(p.peso||'')}" placeholder="80"></label><label class="field"><span>Altura (cm)</span><input id="mp-a" inputmode="numeric" value="${esc(p.altura||'')}" placeholder="178"></label></div>
      <label class="field"><span>Fora do treino, o seu dia é…</span><select id="mp-r">${MD_ROT.map(([v,n])=>`<option value="${v}"${mdN(p.rot)===v?' selected':''}>${n}</option>`).join('')}</select></label>
      <label class="field"><span>Meta de água (ml) <small>vazio = 35 ml por kg</small></span><input id="mp-ag" inputmode="numeric" value="${esc(p.agua||'')}" placeholder="automática"></label>
      <p class="hint" id="mp-msg"></p><button class="btn" type="button" id="mp-ok">${primeiro?'Começar':'Salvar'}</button></div>`;
    const b=byId('md-back');if(b)b.onclick=render;
    byId('mp-ok').onclick=()=>{const v={sexo:val('mp-s'),idade:mdN(val('mp-i')),peso:mdN(val('mp-p')),altura:mdN(val('mp-a')),rot:mdN(val('mp-r')),agua:mdN(val('mp-ag'))||''};
      if(!(v.idade>=12&&v.idade<=100&&v.peso>=30&&v.peso<=250&&v.altura>=120&&v.altura<=230)){byId('mp-msg').textContent='Confira idade (12 a 100), peso (30 a 250 kg) e altura (120 a 230 cm).';return}
      const novo=!D().perfil;D().perfil=v;if(novo&&!D().tarefas)D().tarefas=MD_TAREFAS.map(t=>({...t,id:mdId()}));salva();nota=novo?'Pronto. Anexe a sua dieta em Refeições, e ajuste as tarefas em Ajustes.':'Dados salvos.';render()}}
  function dietaTela(msg){const dt=D().dieta;
    root.innerHTML=`<div class="pl-top"><div><p class="eyebrow">Ajustes</p><h4 class="pl-name">Dieta</h4></div><div class="pl-acts"><button class="chip" type="button" id="md-back">← Voltar</button></div></div>
      <div class="pl-drop"><b>${dt?'Trocar a dieta':'Anexe a dieta do seu nutricionista'}</b><span>PDF (gerado pelo programa do nutricionista, Word ou Google Docs), Excel ou texto. Qualquer formato, inclusive PDF escaneado e foto: o Claude lê a dieta na sua conta e o app organiza as refeições, as opções e as substituições. As calorias vêm da dieta ou da Tabela TACO.</span>
        <label class="btn" for="md-file">Escolher arquivo ou foto</label><input type="file" id="md-file" accept=".pdf,.xlsx,.xls,.ods,.csv,.txt,application/pdf,image/*" hidden>
        <button class="btn ghost" type="button" id="md-colar">Colar o texto da dieta</button></div>
      <div class="field" id="md-cbox" hidden><label for="md-txt">Cole a dieta (uma refeição com o nome, e embaixo os alimentos)</label><textarea id="md-txt" placeholder="Café da manhã 07:00&#10;2 ovos mexidos&#10;1 pão francês&#10;1 banana&#10;&#10;Almoço 12:30&#10;150 g de arroz branco&#10;100 g de feijão&#10;150 g de peito de frango grelhado"></textarea><button class="btn" type="button" id="md-cok">Montar refeições</button></div>
      <p class="hint" id="md-msg">${esc(msg||'')}</p>
      ${dt&&!dt.ia&&mdUlt&&dmIAsim?`<div class="pl-iaofe"><span>A leitura não ficou certa?</span><button type="button" class="chip" id="md-reia">Ler de novo com IA</button></div>`:''}
      ${dt?editorDieta(dt):`<button class="btn ghost" type="button" id="md-mao">Montar as refeições à mão</button>`}
      <p class="note">O app só mostra a dieta que o nutricionista passou e soma as calorias. Ele não monta nem altera dieta.</p>`;
    byId('md-back').onclick=render;
    const ler=async(f,soIA)=>{const m=t=>{const e=byId('md-msg');if(e)e.textContent=t};mdUlt=f;let aviso='';
      const ia=await dmIA();
      if(ia){m('Lendo a dieta com o Claude… pode levar até 1 minuto.');
        try{const r=mdDeIA(await dmIAler(f,MD_IA_PROMPT),mdNomeArq(f));if(r.refeicoes.length)return aceita(r);aviso='O Claude não encontrou refeições neste arquivo.'}
        catch(e){aviso=dmIAerro(e&&e.code)||'A leitura com IA falhou.';if(e&&e.code==='scan')aviso='Este PDF é uma imagem e a leitura de imagens não está disponível aqui.'}
        if(soIA)return m(aviso)}
      if(dmEhImg(f))return m((aviso?aviso+' ':'')+'Foto de dieta só é lida com IA. Use o PDF original, cole o texto ou monte as refeições à mão.');
      m('Lendo a dieta…');try{const r=await mdLerDieta(f);if(aviso)r.aviso=aviso+' Li com o leitor simples: confira.';aceita(r)}
      catch(e){m((aviso?aviso+' ':'')+(e&&e.code==='scan'?'Este PDF é uma imagem (foto ou escaneado) e não tem texto para ler. Peça ao nutricionista o PDF original, cole o texto ou monte as refeições à mão.':'Não consegui ler este arquivo. Cole o texto da dieta ou monte as refeições à mão.'))}};
    const reIA=byId('md-reia');if(reIA)reIA.onclick=()=>{if(mdUlt)ler(mdUlt,true)};
    byId('md-file').onchange=e=>{const f=e.target.files[0];if(f)ler(f)};
    byId('md-colar').onclick=()=>{byId('md-cbox').hidden=false;byId('md-txt').focus()};
    byId('md-cok').onclick=()=>aceita(mdDietaLinhas(val('md-txt').split(/\r?\n/),'Minha dieta'));
    const mao=byId('md-mao');if(mao)mao.onclick=()=>{D().dieta={nome:'Minha dieta',refeicoes:[['Café da manhã','07:00'],['Almoço','12:30'],['Lanche da tarde','16:00'],['Jantar','20:00']].map(([n,h])=>({id:mdId(),nome:n,hora:h,ops:[[]],obs:''}))};salva();dietaTela('Refeições criadas. Adicione os alimentos de cada uma.')};
    if(dt)bindEditor(dt)}
  function aceita(r){if(!r.refeicoes.length){byId('md-msg').textContent='Não encontrei refeições. Confira se a dieta tem os nomes das refeições (Café da manhã, Almoço, Lanche, Jantar…) ou cole o texto.';return}
    const av=r.aviso;delete r.aviso;D().dieta=r;salva();const semK=r.refeicoes.flatMap(x=>x.ops.flat()).filter(it=>!mdNut(it).k).length;
    dietaTela(`${av?av+' ':''}${r.refeicoes.length} refeições lidas${r.ia?' com IA (Claude)':''}. Confira abaixo${semK?`: ${semK} alimento${semK>1?'s':''} sem calorias (sem quantidade ou não achado na TACO), ajuste a quantidade em gramas`:''}.`)}
  function editorDieta(dt){return `<div class="md-ed">${dt.refeicoes.map((r,ri)=>`<div class="pl-card ed"><div class="md-rh"><label><span>Refeição</span><input data-rn="${ri}" value="${esc(r.nome)}"></label><label class="md-hr"><span>Horário</span><input type="time" data-rh="${ri}" value="${esc(r.hora||'')}"></label><button type="button" class="chip" data-rdel="${ri}" aria-label="Excluir refeição">✕</button></div>
      ${r.ops.map((op,oi)=>`${r.ops.length>1?`<p class="pl-sub">Opção ${oi+1}${r.opn&&r.opn[oi]?' · '+esc(r.opn[oi]):''}</p>`:''}<ul class="md-its ed">${op.map((it,ii)=>{const n=mdNut(it),t=it.tid&&MD_TACO_ID[it.tid];return `<li><span><input data-it="${ri}:${oi}:${ii}" value="${esc(it.txt)}" aria-label="Alimento"><small class="md-tc${n.k?'':' md-sk'}">${t?`TACO: ${esc(t.n)}`:'sem alimento da TACO'}${it.g?` · ${mdK(it.g)} g`:''}${n.k?` · ${mdK(n.k)} kcal`:' · sem calorias'}</small></span><span class="md-ig"><input data-ig="${ri}:${oi}:${ii}" inputmode="decimal" value="${esc(it.g||'')}" placeholder="g" aria-label="Gramas"><button type="button" class="chip" data-idel="${ri}:${oi}:${ii}" aria-label="Excluir">✕</button></span></li>`}).join('')}</ul>`).join('')}
      <div class="md-qr"><input data-inew="${ri}" placeholder="+ alimento (ex.: 120 g de batata doce)" aria-label="Novo alimento"><button type="button" class="chip" data-iok="${ri}">Adicionar</button></div></div>`).join('')}
      <button type="button" class="btn ghost" id="md-radd">+ Refeição</button>
      <button type="button" class="btn ghost pl-danger" id="md-ddel">Remover a dieta</button></div>`}
  function bindEditor(dt){const R=dt.refeicoes,ch=()=>{salva();const y=scrollY;dietaTela();scrollTo(0,y)};
    root.querySelectorAll('[data-rn]').forEach(i=>i.onchange=()=>{R[+i.dataset.rn].nome=i.value.trim()||R[+i.dataset.rn].nome;salva()});
    root.querySelectorAll('[data-rh]').forEach(i=>i.onchange=()=>{R[+i.dataset.rh].hora=i.value;R.sort((a,b)=>(mdMin(a.hora)??9999)-(mdMin(b.hora)??9999));ch()});
    root.querySelectorAll('[data-rdel]').forEach(b=>b.onclick=async()=>{const r=R[+b.dataset.rdel];if(await plAsk(`Excluir a refeição "${r.nome}"?`,'Excluir')){R.splice(R.indexOf(r),1);ch()}});
    const at=s=>{const [a,b,c]=s.split(':').map(Number);return [R[a].ops[b],c]};
    root.querySelectorAll('[data-it]').forEach(i=>i.onchange=()=>{const [op,k]=at(i.dataset.it);const g=op[k].g;const n=mdItem(i.value);if(!n.g&&g)n.g=g;n.id=op[k].id;op[k]=n;ch()});
    root.querySelectorAll('[data-ig]').forEach(i=>i.onchange=()=>{const [op,k]=at(i.dataset.ig);op[k].g=mdN(i.value)||'';if(!op[k].tid){const t=mdBusca(op[k].txt,1)[0];if(t)op[k].tid=t.id}ch()});
    root.querySelectorAll('[data-idel]').forEach(b=>b.onclick=()=>{const [op,k]=at(b.dataset.idel);op.splice(k,1);ch()});
    root.querySelectorAll('[data-iok]').forEach(b=>b.onclick=()=>{const ri=+b.dataset.iok,i=root.querySelector(`[data-inew="${ri}"]`);if(!i.value.trim())return;R[ri].ops[0].push(mdItem(i.value));ch()});
    root.querySelectorAll('[data-inew]').forEach(i=>i.onkeydown=e=>{if(e.key==='Enter')root.querySelector(`[data-iok="${i.dataset.inew}"]`).click()});
    byId('md-radd').onclick=()=>{R.push({id:mdId(),nome:'Nova refeição',hora:'',ops:[[]],obs:''});ch()};
    byId('md-ddel').onclick=async()=>{if(await plAsk('Remover a dieta? As refeições já marcadas nos dias anteriores deixam de contar calorias.','Remover')){delete D().dieta;salva();dietaTela('Dieta removida.')}}}
  // lista de compras: soma os alimentos da dieta (opção escolhida em cada refeição) pelos dias da semana
  let cpDias=7,cpOk={};
  function compras(){const dt=D().dieta;if(!dt)return dietaTela();const ag={},semG=[],opc=((D().dias||{})[mdHoje()]||{}).op||{};
    dt.refeicoes.forEach(r=>{const op=r.ops[opc[r.id]||0]||r.ops[0]||[];op.forEach(it=>{const t=it.tid&&MD_TACO_ID[it.tid];
      if(t&&it.g){const k='t'+t.id;ag[k]=ag[k]||{n:t.n.replace(/\s*\(.*?\)/,'').split(',').map(x=>x.trim()).filter((x,i)=>!i||!/^(cozid|grelhad|cru$|crua$|assad|frit|refogad|.*minutos|com sal|sem sal)/i.test(x)).join(', '),cat:t.cat||'o',g:0,ml:/^(leite|suco|bebida|agua|refrigerante|cha|cafe, infus)/.test(t.nn)||/\d\s*ml\b/i.test(it.txt)};ag[k].g+=it.g}else semG.push(it.txt)})});
    const CAT=[['h','Hortifruti'],['c','Carnes, peixes e ovos'],['l','Laticínios'],['g','Grãos, cereais e oleaginosas'],['o','Outros']];
    const fmtQ=(g,ml)=>{const x=g*cpDias;return x>=1000?(Math.round(x/100)/10).toLocaleString('pt-BR')+(ml?' L':' kg'):Math.round(x/10)*10+(ml?' ml':' g')};
    const linhas=CAT.map(([c,n])=>[n,Object.entries(ag).filter(([k,v])=>v.cat===c).sort((a,b)=>a[1].n<b[1].n?-1:1)]).filter(x=>x[1].length);
    const texto='Lista de compras ('+cpDias+' dias)\n'+linhas.map(([n,its])=>'\n'+n+':\n'+its.map(([k,v])=>'- '+v.n+': '+fmtQ(v.g,v.ml)).join('\n')).join('\n')+(semG.length?'\n\nConferir quantidade:\n'+[...new Set(semG)].map(x=>'- '+x).join('\n'):'');
    root.innerHTML=`<div class="pl-top"><div><p class="eyebrow">Meu dia</p><h4 class="pl-name">Lista de compras</h4></div><div class="pl-acts"><button class="chip" type="button" id="md-back">← Voltar</button></div></div>
      <div class="md-seg at-seg">${[3,5,7,14].map(n=>`<button type="button" data-cpd="${n}" aria-selected="${n===cpDias}">${n} dias</button>`).join('')}</div>
      <p class="hint" style="margin:0">Quantidades da dieta (opção escolhida em cada refeição) multiplicadas pelos dias. Peso do alimento como está na dieta (cozido ou cru).</p>
      ${linhas.map(([n,its])=>`<p class="md-h3">${n}</p><div class="md-grp">${its.map(([k,v])=>`<div class="md-row${cpOk[k]?' ok':''}"><button type="button" class="md-ck${cpOk[k]?' ok':''}" data-cpk="${k}" aria-pressed="${!!cpOk[k]}" aria-label="${esc(v.n)}">${cpOk[k]?'✓':''}</button><div class="md-rt"><b>${esc(v.n)}</b></div><b class="num md-kc">${fmtQ(v.g,v.ml)}</b></div>`).join('')}</div>`).join('')}
      ${semG.length?`<p class="md-h3">Conferir a quantidade</p><div class="md-grp">${[...new Set(semG)].map(x=>`<div class="md-row"><div class="md-rt"><span>${esc(x)}</span></div></div>`).join('')}</div>`:''}
      <div class="md-qr"><button type="button" class="md-comi" id="cp-cp">Copiar lista</button>${navigator.share?'<button type="button" class="chip" id="cp-sh">Compartilhar</button>':''}</div><p class="hint" id="cp-msg"></p>`;
    byId('md-back').onclick=()=>{aba='refeicoes';render()};
    root.querySelectorAll('[data-cpd]').forEach(b=>b.onclick=()=>{cpDias=+b.dataset.cpd;compras()});
    root.querySelectorAll('[data-cpk]').forEach(b=>b.onclick=()=>{cpOk[b.dataset.cpk]=!cpOk[b.dataset.cpk];compras()});
    byId('cp-cp').onclick=async()=>{try{await navigator.clipboard.writeText(texto);byId('cp-msg').textContent='Lista copiada. Cole no WhatsApp ou nas notas.'}catch(e){byId('cp-msg').textContent='Não foi possível copiar aqui. Use Compartilhar ou selecione o texto.'}};
    const sh=byId('cp-sh');if(sh)sh.onclick=()=>navigator.share({title:'Lista de compras',text:texto}).catch(()=>{})}
  function tarefasTela(){const ts=D().tarefas||[];
    root.innerHTML=`<div class="pl-top"><div><p class="eyebrow">Ajustes</p><h4 class="pl-name">Tarefas da rotina</h4></div><div class="pl-acts"><button class="chip" type="button" id="md-back">← Voltar</button></div></div>
      <p class="hint">Água, sono e treino são preenchidos no dia. Suplementos e tarefas livres viram itens para marcar. Escolha os dias da semana (nenhum marcado = todo dia).</p>
      <div class="md-list">${ts.map((t,i)=>`<div class="pl-card ed"><div class="md-rh"><label><span>${{agua:'Água',sono:'Sono',treino:'Treino',sup:'Suplemento',livre:'Tarefa'}[t.tipo]}</span><input data-tn="${i}" value="${esc(t.nome)}"${['agua','sono'].includes(t.tipo)?' disabled':''}></label>${['sup','livre'].includes(t.tipo)?`<label class="md-hr"><span>Horário</span><input type="time" data-th="${i}" value="${esc(t.hora||'')}"></label>`:''}<button type="button" class="chip" data-tdel="${i}" aria-label="Excluir ${esc(t.nome)}">✕</button></div>
        <div class="md-dias">${MD_DS.map((d,w)=>`<button type="button" class="chip" data-tw="${i}:${w}" aria-pressed="${!!(t.dias||[]).includes(w)}">${d}</button>`).join('')}</div></div>`).join('')}</div>
      <div class="md-qr"><select id="mt-t"><option value="livre">Tarefa</option><option value="sup">Suplemento</option>${ts.some(t=>t.tipo==='agua')?'':'<option value="agua">Água</option>'}${ts.some(t=>t.tipo==='sono')?'':'<option value="sono">Sono</option>'}${ts.some(t=>t.tipo==='treino')?'':'<option value="treino">Treino do dia</option>'}</select><input id="mt-n" placeholder="ex.: Whey pós-treino, Ler 20 min"><button type="button" class="chip" id="mt-ok">Adicionar</button></div>`;
    byId('md-back').onclick=render;const ch=()=>{salva();tarefasTela()};
    root.querySelectorAll('[data-tn]').forEach(i=>i.onchange=()=>{ts[+i.dataset.tn].nome=i.value.trim()||ts[+i.dataset.tn].nome;salva()});
    root.querySelectorAll('[data-th]').forEach(i=>i.onchange=()=>{ts[+i.dataset.th].hora=i.value;salva()});
    root.querySelectorAll('[data-tdel]').forEach(b=>b.onclick=()=>{ts.splice(+b.dataset.tdel,1);ch()});
    root.querySelectorAll('[data-tw]').forEach(b=>b.onclick=()=>{const [i,w]=b.dataset.tw.split(':').map(Number),t=ts[i];t.dias=t.dias||[];t.dias.includes(w)?t.dias.splice(t.dias.indexOf(w),1):t.dias.push(w);ch()});
    byId('mt-ok').onclick=()=>{const tp=val('mt-t'),n=val('mt-n').trim();const def={agua:'Água',sono:'Sono',treino:'Treino do dia'}[tp];if(!n&&!def)return;D().tarefas=ts;ts.push({id:mdId(),tipo:tp,nome:def||n});ch()}}

  // ---- eventos ----
  function bind(){
    root.querySelectorAll('[data-dia]').forEach(b=>b.onclick=()=>{dia=mdData(dia,+b.dataset.dia);if(dia>mdHoje())dia=mdHoje();abreRef=null;nota='';render()});
    root.querySelectorAll('[data-aba]').forEach(b=>b.onclick=()=>{aba=b.dataset.aba;if(b.dataset.abre)abreRef=b.dataset.abre;nota='';render()});
    const mn=byId('md-menu'),mb=byId('md-more');mb.onclick=e=>{e.stopPropagation();mn.hidden=!mn.hidden};
    if(!root._fecha){root._fecha=1;document.addEventListener('click',e=>{const m=byId('md-menu');if(m&&!m.hidden&&!e.target.closest('#md-menu,#md-more'))m.hidden=true})}
    root.querySelectorAll('[data-m]').forEach(b=>b.onclick=async()=>{const m=b.dataset.m;if(mn)mn.hidden=true;
      if(m==='perfil')perfil(false);else if(m==='dieta')dietaTela();else if(m==='tarefas')tarefasTela();else if(m==='compras')compras();
      else if(m==='apagar'&&await plAsk('Apagar todos os dados do Meu dia (dados pessoais, dieta, tarefas e o histórico dos dias)? Isso não pode ser desfeito.','Apagar')){MD.d={};salva();nota='';render()}});
    const d=DD();
    atCheckinBind(root,dia,a=>{prAberto=a;render()});
    root.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>DMopenTool(b.dataset.tool));
    root.querySelectorAll('[data-agua]').forEach(b=>b.onclick=()=>{d.agua=Math.max(0,(d.agua||0)+(+b.dataset.agua));salva();render()});
    root.querySelectorAll('[data-sono]').forEach(i=>i.onchange=()=>{d.sono=d.sono||{};d.sono[i.dataset.sono]=i.value;salva();render()});
    root.querySelectorAll('[data-tar]').forEach(b=>b.onclick=()=>{d.tar=d.tar||{};d.tar[b.dataset.tar]=!d.tar[b.dataset.tar];salva();render()});
    const apl=root.querySelector('[data-abrepl]');if(apl)apl.onclick=e=>{e.preventDefault();DMopenTool('planilha')};
    root.querySelectorAll('[data-ref]').forEach(b=>b.onclick=()=>{abreRef=b.getAttribute('aria-expanded')==='true'?'':b.dataset.ref;render()});
    root.querySelectorAll('[data-op]').forEach(b=>b.onclick=()=>{const [r,i]=b.dataset.op.split(':');d.op=d.op||{};d.op[r]=+i;salva();render()});
    root.querySelectorAll('[data-comi]').forEach(b=>b.onclick=()=>{const r=b.dataset.comi;d.ref=d.ref||{};d.ref[r]=!d.ref[r];
      if(d.ref[r]){const rs=D().dieta.refeicoes,i=rs.findIndex(x=>x.id===r),nx=rs.slice(i+1).find(x=>!d.ref[x.id]);abreRef=nx?nx.id:''}salva();render()});
    root.querySelectorAll('[data-exdel]').forEach(b=>b.onclick=()=>{d.extras.splice(+b.dataset.exdel,1);salva();render()});
    const q=byId('md-q');if(q){q.oninput=()=>{busca={q:q.value};byId('md-res').innerHTML=resBusca();bindBusca()};bindBusca()}
    const rel=byId('md-rel');if(rel)rel.onchange=()=>{d.relogio=rel.value.trim()===''?null:mdN(rel.value);salva();render()};
    const tk=byId('md-tk');if(tk)tk.onchange=()=>{d.treinoK=tk.value.trim()===''?null:mdN(tk.value);salva();render()};
    const aok=byId('md-aok');if(aok)aok.onclick=()=>{const mi=mdN(val('md-am'));if(!mi)return;d.ativ=d.ativ||[];d.ativ.push({nome:val('md-an').trim()||'Atividade',min:mi,met:mdN(val('md-ai'))});salva();render()};
    root.querySelectorAll('[data-atdel]').forEach(b=>b.onclick=()=>{d.ativ.splice(+b.dataset.atdel,1);salva();render()});
  }
  function bindBusca(){const d=DD();
    root.querySelectorAll('[data-taco]').forEach(b=>b.onclick=()=>{busca.t=+b.dataset.taco;busca.g=100;byId('md-res').innerHTML=resBusca();bindBusca();byId('md-g').focus()});
    const g=byId('md-g'),ms=byId('md-ms'),kc=()=>{const t=MD_TACO_ID[busca.t];busca.g=mdN(g.value);byId('md-kc').textContent=mdK(t.k*busca.g/100)};
    if(g)g.oninput=kc;if(ms)ms.onchange=()=>{if(ms.value){g.value=String(+ms.value).replace('.',',');kc()}};
    const ok=byId('md-addok');if(ok)ok.onclick=()=>{const t=MD_TACO_ID[busca.t],gr=mdN(g.value);if(!gr)return;const m=ms&&ms.value?ms.options[ms.selectedIndex].text.split(' (')[0]:'';
      d.extras=d.extras||[];d.extras.push({id:mdId(),txt:m?`${t.n.split(',')[0]} (${m})`:t.n.replace(/\s*\(.*?\)/,''),tid:t.id,g:gr});busca=null;salva();render()};
    const x=byId('md-addx');if(x)x.onclick=()=>{busca=null;render()};
    const mo=byId('md-manok');if(mo)mo.onclick=()=>{const k=mdN(val('md-kman'));if(!k)return;d.extras=d.extras||[];d.extras.push({id:mdId(),txt:busca.q.trim(),kcal:k,p:mdN(val('md-pman'))});busca=null;salva();render()};
  }
  const virou=()=>{if(mdHoje()!==hojeVisto&&root.querySelector('.md-top')&&!root.querySelector('input:focus'))render()};
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')virou()});setInterval(virou,30000);
  render();
  T.meudia.refresh=()=>{if(byId('md-root')&&!root.querySelector('#md-q:focus')){nota='';render()}};
 }};
window.DMmd={busca:mdBusca,item:mdItem,dieta:mdDietaLinhas,nut:mdNut};
