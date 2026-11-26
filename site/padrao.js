/* ================= PADRÃO DE MOVIMENTO =================
   Boneco 2D em vista lateral. Cada movimento é uma lista de posições-chave;
   a animação interpola os ângulos entre elas (os segmentos nunca mudam de tamanho).
   Unidades: altura do atleta ≈ 1. Chão em y = 0, y para cima. Frente = +x.
   Ângulos em graus:
     r  = tronco (quadril→ombro) a partir da vertical para cima, + inclina à frente
     th = coxa (quadril→joelho) a partir da vertical para baixo, + à frente
     sh = canela (joelho→tornozelo), mesma convenção
     u  = braço (ombro→cotovelo) a partir da vertical para baixo, + à frente (90 = horizontal, 180 = acima da cabeça)
     f  = antebraço (cotovelo→punho), mesma convenção de u                                        */
const PM_L={t:.245,s:.25,r:.30,u:.17,f:.15,g:.03,plate:.125};
const D2R=Math.PI/180,R2D=180/Math.PI;
const sd=a=>Math.sin(a*D2R),cd=a=>Math.cos(a*D2R);
function ik(P,T,L1,L2,side){ // dois segmentos de P até T; devolve a articulação do meio
  let dx=T[0]-P[0],dy=T[1]-P[1],d=Math.hypot(dx,dy);
  const dmax=L1+L2-1e-4,dmin=Math.abs(L1-L2)+1e-4;
  if(d>dmax){dx*=dmax/d;dy*=dmax/d;d=dmax}if(d<dmin){d=dmin}
  const a=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-a*a));
  const mx=P[0]+a*dx/d,my=P[1]+a*dy/d,px=-dy/d,py=dx/d;
  const c1=[mx+h*px,my+h*py],c2=[mx-h*px,my-h*py];
  if(side==='b')return c1[0]<c2[0]?c1:c2;
  if(side==='d')return c1[1]<c2[1]?c1:c2;
  if(side==='u')return c1[1]>c2[1]?c1:c2;
  return c1[0]>c2[0]?c1:c2;
}
const angDown=(A,B)=>Math.atan2(B[0]-A[0],-(B[1]-A[1]))*R2D; // direção A→B a partir da vertical para baixo
/* Converte a descrição de uma posição em parâmetros numéricos interpoláveis */
function pmSolve(k){
  const p={r:k.r??0,u:k.u??0,f:k.f??0,fa:k.fa??0,fa2:k.fa2??k.fa??0,curve:k.curve??0,air:k.air??0,g:k.g??0};
  let H;
  if(k.m==='pl'){ // prancha: ombro em (sx,sy), corpo reto com elevação e
    const e=k.e;p.r=90-e;H=[k.sx-PM_L.r*cd(e),k.sy-PM_L.r*sd(e)];p.th=p.sh=p.th2=p.sh2=-(90-e);p.fr=1;
  }else if(k.m==='hang'){ // pendurado: ombro em (sx,sy), pernas livres
    H=[k.sx-PM_L.r*sd(p.r),k.sy-PM_L.r*cd(p.r)];p.th=p.th2=k.th??0;p.sh=p.sh2=k.sh??0;p.fit=0;p.fr=1;
  }else{ // em pé: tornozelo da frente em (ax, .045); quadril dado ou calculado pela barra
    if(k.barY!=null){const S=[k.barX??.05,k.barY+PM_L.u+PM_L.f+PM_L.g];H=[S[0]-PM_L.r*sd(p.r),S[1]-PM_L.r*cd(p.r)]}
    else H=[k.hx??-.005,k.hy??.535];
    const A=[k.ax??0,.045],K=ik(H,A,PM_L.t,PM_L.s,'f');p.th=angDown(H,K);p.sh=angDown(K,A);
    const B=k.b2?[k.b2[0],k.b2[1]]:A,K2=ik(H,B,PM_L.t,PM_L.s,k.b2?'d':'f');p.th2=angDown(H,K2);p.sh2=angDown(K2,B);
  }
  p.hx=H[0];p.hy=H[1];
  if(k.hand){ // braços até um ponto fixo (mãos no chão ou na barra)
    const S=[H[0]+PM_L.r*sd(p.r),H[1]+PM_L.r*cd(p.r)],E=ik(S,k.hand,PM_L.u,PM_L.f,k.el||'b');p.u=angDown(S,E);p.f=angDown(E,k.hand)}
  if(k.fit===0)p.fit=0;
  p.handGround=k.handGround?1:0;
  if(k.ball)p.bx=k.ball[0],p.by=k.ball[1];
  return p;
}
function pmFK(p){
  const H=[p.hx,p.hy],leg=(th,sh,fa)=>{const K=[H[0]+PM_L.t*sd(th),H[1]-PM_L.t*cd(th)],A=[K[0]+PM_L.s*sd(sh),K[1]-PM_L.s*cd(sh)];
    const d=[(A[0]-K[0])/PM_L.s,(A[1]-K[1])/PM_L.s];let fd=p.fr?[-d[1],d[0]]:[1,0]; /* pé apoiado fica plano; na prancha e pendurado acompanha a canela */const c=cd(-fa),s=sd(-fa);fd=[fd[0]*c-fd[1]*s,fd[0]*s+fd[1]*c];
    const n=[fd[1],-fd[0]],toe=[A[0]+.135*fd[0]+.045*n[0],A[1]+.135*fd[1]+.045*n[1]],heel=[A[0]-.05*fd[0]+.045*n[0],A[1]-.05*fd[1]+.045*n[1]];return {K,A,toe,heel}};
  const L1=leg(p.th,p.sh,p.fa),L2=leg(p.th2,p.sh2,p.fa2);
  const S=[H[0]+PM_L.r*sd(p.r),H[1]+PM_L.r*cd(p.r)],N=[S[0]+.05*sd(p.r),S[1]+.05*cd(p.r)],Hd=[N[0]+.07*sd(p.r-8),N[1]+.07*cd(p.r-8)];
  const E=[S[0]+PM_L.u*sd(p.u),S[1]-PM_L.u*cd(p.u)],W=[E[0]+PM_L.f*sd(p.f),E[1]-PM_L.f*cd(p.f)],G=[W[0]+PM_L.g*sd(p.f),W[1]-PM_L.g*cd(p.f)];
  return {H,S,N,Hd,E,W,G,K:L1.K,A:L1.A,toe:L1.toe,heel:L1.heel,K2:L2.K,A2:L2.A,toe2:L2.toe,heel2:L2.heel};
}
function pmShift(p,grip){ // deixa o ponto mais baixo encostado no chão (ou no caixote) + altura do salto
  if(p.fit===0)return 0;
  const J=pmFK(p);let low=Math.min(J.toe[1],J.heel[1],J.toe2[1],J.heel2[1],J.K[1]-.03,J.K2[1]-.03,J.H[1]-.06);
  if(p.handGround)low=Math.min(low,J.W[1]-.02);
  if(grip==='bar')low=Math.min(low,J.G[1]-PM_L.plate);
  return (p.g||0)+(p.air||0)-low;
}
const PM_KEYS=['hx','hy','r','th','sh','th2','sh2','u','f','fa','fa2','curve','dy','bx','by','owx','owy','oex','oey'];
function pmBuild(mv,errIdx){
  const er=errIdx>=0?mv.err[errIdx]:null;
  const ks=mv.k.map((k,i)=>{const spec=Object.assign({},mv.base||{},k.p,er&&er.at.includes(i)?er.p:{});const p=pmSolve(spec);p.dy=pmShift(p,mv.grip);{const J=pmFK(p);p.owx=J.W[0]-J.S[0];p.owy=J.W[1]-J.S[1];p.oex=J.E[0]-J.S[0];p.oey=J.E[1]-J.S[1]}return {t:k.t,p,c:k.c,n:k.n,hl:(er&&er.at.includes(i)?er.hl:k.hl)||[],cut:k.cut}});
  if(mv.grip==='ball')ks.forEach(k=>{if(k.p.bx==null){const J=pmFK(k.p);k.p.bx=J.G[0]+.04;k.p.by=J.G[1]+k.p.dy+.02}});
  ks.handLerp=mv.grip==='bar';
  return ks;
}
const ease=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;
function pmAt(ks,t){
  let i=0;while(i<ks.length-1&&t>=ks[i+1].t)i++;
  if(i>=ks.length-1)return {p:ks[ks.length-1].p,i:ks.length-1};
  const a=ks[i],b=ks[i+1];if(b.cut&&t<b.t)return {p:a.p,i};
  const w=ease(Math.min(1,Math.max(0,(t-a.t)/(b.t-a.t))));const p={fit:a.p.fit,fr:w<.5?a.p.fr:b.p.fr};
  PM_KEYS.forEach(k=>{const x=a.p[k],y=b.p[k];p[k]=x==null?y:y==null?x:x+(y-x)*w});
  if(ks.handLerp){ // barra em linha reta em relação ao ombro; o cotovelo segue o lado mais próximo do esperado
    const S=[p.hx+PM_L.r*sd(p.r),p.hy+PM_L.r*cd(p.r)],Wt=[S[0]+p.owx,S[1]+p.owy],Eg=[S[0]+p.oex,S[1]+p.oey];
    const c1=ik(S,Wt,PM_L.u,PM_L.f,'f'),c2=ik(S,Wt,PM_L.u,PM_L.f,'b'),E=Math.hypot(c1[0]-Eg[0],c1[1]-Eg[1])<Math.hypot(c2[0]-Eg[0],c2[1]-Eg[1])?c1:c2;
    p.u=angDown(S,E);p.f=angDown(E,Wt);
  }
  return {p,i:w>.5?i+1:i};
}
const vang=(a,b)=>{const d=(a[0]*b[0]+a[1]*b[1])/(Math.hypot(...a)*Math.hypot(...b));return Math.acos(Math.max(-1,Math.min(1,d)))*R2D};
function pmAngles(J){
  const v=(A,B)=>[B[0]-A[0],B[1]-A[1]];
  return {joelho:vang(v(J.K,J.H),v(J.K,J.A)),quadril:vang(v(J.H,J.S),v(J.H,J.K)),cotovelo:vang(v(J.E,J.S),v(J.E,J.W)),tronco:Math.abs(Math.atan2(J.S[0]-J.H[0],J.S[1]-J.H[1])*R2D)};
}

/* ---------- posições comuns ---------- */
const STAND={hx:-.005,hy:.535,r:3,u:4,f:4};
const RACK={u:85,f:238};
const OH={u:180,f:180};
const FLOOR={barY:.125,barX:.05,r:50,u:0,f:0};
const KNEE={barY:.32,barX:.05,r:50,u:0,f:0};
const EXT={barY:.47,barX:.03,r:-8,fa:25,u:0,f:0};
const SFLOOR={barY:.125,barX:.05,r:40,u:0,f:0};
const SKNEE={barY:.32,barX:.05,r:42,u:0,f:0};
const m=(...o)=>Object.assign({},...o);
const ARMS_EARLY={n:'Braços puxam cedo',at:[1,2],p:{u:18,f:115},hl:['elbow']};
const BAR_AWAY={n:'Barra longe do corpo',at:[1,2],p:{barX:.17},hl:['bar']};

const MOVES=[
 {id:'agach',g:'Básicos',n:'Agachamento livre',d:'Base de quase todos os movimentos de perna.',k:[
  {t:0,p:STAND,n:'Início',c:'Em pé, pés na largura dos ombros, peso no meio do pé.'},
  {t:.5,p:STAND},
  {t:1.5,p:{hx:-.11,hy:.24,r:42,u:85,f:85},n:'Fundo',c:'Quadril abaixo da linha do joelho, joelhos na direção da ponta dos pés, calcanhar no chão.',hl:['hip','knee']},
  {t:1.9,p:{hx:-.11,hy:.24,r:42,u:85,f:85}},
  {t:2.8,p:STAND,n:'Subida',c:'Suba empurrando o chão, quadril e ombros juntos.'},{t:3.3,p:STAND}],
  err:[{n:'Calcanhar sai do chão',at:[2,3],p:{fa:22,hx:-.04,r:30},hl:['heel']},{n:'Agachamento raso',at:[2,3],p:{hx:-.17,hy:.37,r:38},hl:['hip']}]},
 {id:'fsq',g:'Básicos',grip:'bar',n:'Front squat',d:'Agachamento com a barra apoiada na frente dos ombros.',k:[
  {t:0,p:m(STAND,RACK,{r:2}),n:'Início',c:'Barra apoiada nos ombros, cotovelos altos e apontando para a frente.'},{t:.5,p:m(STAND,RACK,{r:2})},
  {t:1.5,p:m(RACK,{hx:-.07,hy:.195,r:22}),n:'Fundo',c:'Tronco o mais vertical possível, cotovelos continuam altos.',hl:['elbow','hip']},{t:1.9,p:m(RACK,{hx:-.07,hy:.195,r:22})},
  {t:2.8,p:m(STAND,RACK,{r:2}),n:'Subida',c:'Suba liderando com o peito e os cotovelos.'},{t:3.3,p:m(STAND,RACK,{r:2})}],
  err:[{n:'Cotovelos caem',at:[2,3],p:{u:40,f:172,r:40,hx:-.12},hl:['elbow']}]},
 {id:'terra',g:'Básicos',grip:'bar',n:'Levantamento terra',d:'Dobradiça de quadril com carga saindo do chão.',k:[
  {t:0,p:{barY:.125,barX:.05,r:58},n:'Início',c:'Barra sobre o meio do pé, canelas perto da barra, costas neutras, ombros um pouco à frente da barra.',hl:['back']},
  {t:1,p:{barY:.32,barX:.05,r:42},n:'Saída do chão',c:'Empurre o chão: quadril e ombros sobem juntos, barra raspando a canela.'},
  {t:2,p:{barY:.485,barX:.02,r:-2},n:'Trava',c:'Quadril e joelhos estendem juntos. Não jogue o tronco para trás.',hl:['hip']},
  {t:2.6,p:{barY:.485,barX:.02,r:-2}},
  {t:3.5,p:{barY:.32,barX:.05,r:42},n:'Descida',c:'Desça levando o quadril para trás até passar dos joelhos.'},
  {t:4.3,p:{barY:.125,barX:.05,r:58}}],
  err:[{n:'Lombar arredondada',at:[0,1,4,5],p:{curve:.07},hl:['back']},{n:'Quadril sobe primeiro',at:[1,4],p:{barY:.28,r:64},hl:['hip']}]},
 {id:'pushup',g:'Básicos',n:'Push-up',d:'Flexão de braço com o corpo alinhado.',k:[
  {t:0,p:{m:'pl',e:20,sx:.3,sy:.38,hand:[.3,.025],handGround:1},n:'Prancha',c:'Mãos abaixo dos ombros, corpo alinhado da cabeça aos calcanhares.'},
  {t:.4,p:{m:'pl',e:20,sx:.3,sy:.38,hand:[.3,.025],handGround:1}},
  {t:1.3,p:{m:'pl',e:3,sx:.34,sy:.12,hand:[.3,.025],handGround:1},n:'Fundo',c:'Peito quase no chão, cotovelos a cerca de 45° do corpo.',hl:['elbow']},
  {t:2.2,p:{m:'pl',e:20,sx:.3,sy:.38,hand:[.3,.025],handGround:1}},{t:2.6,p:{m:'pl',e:20,sx:.3,sy:.38,hand:[.3,.025],handGround:1}}],
  err:[{n:'Amplitude curta',at:[2],p:{e:12,sy:.26},hl:['elbow']}]},
 {id:'pullup',g:'Básicos',n:'Pull-up',d:'Barra fixa estrita, do braço estendido ao queixo acima da barra.',rig:'pull',k:[
  {t:0,p:{m:'hang',sx:-.02,sy:.97,r:-3,th:8,sh:10,hand:[0,1.3],el:'f'},n:'Início',c:'Pendurado com os braços estendidos e os ombros ativos.'},
  {t:.4,p:{m:'hang',sx:-.02,sy:.97,r:-3,th:8,sh:10,hand:[0,1.3],el:'f'}},
  {t:1.4,p:{m:'hang',sx:-.07,sy:1.24,r:-6,th:12,sh:16,hand:[0,1.3],el:'f'},n:'Topo',c:'Queixo acima da barra, peito em direção à barra.',hl:['elbow']},
  {t:1.8,p:{m:'hang',sx:-.07,sy:1.24,r:-6,th:12,sh:16,hand:[0,1.3],el:'f'}},
  {t:2.9,p:{m:'hang',sx:-.02,sy:.97,r:-3,th:8,sh:10,hand:[0,1.3],el:'f'},n:'Descida',c:'Desça controlando até estender os braços.'}],
  err:[{n:'Amplitude curta',at:[2,3],p:{sy:1.1,sx:-.04},hl:['elbow']}]},
 {id:'wallball',g:'Básicos',grip:'ball',n:'Wall ball',d:'Agachamento e arremesso da bola no alvo.',rig:'target',k:[
  {t:0,p:{hx:-.005,hy:.535,r:3,u:25,f:165},n:'Início',c:'Bola na altura do queixo, cotovelos para baixo.'},
  {t:.9,p:{hx:-.11,hy:.24,r:35,u:25,f:165},n:'Fundo',c:'Agachamento completo com a bola junto ao corpo.',hl:['hip']},
  {t:1.6,p:{hx:-.005,hy:.535,r:0,u:120,f:160,fa:10},n:'Impulso',c:'Suba com força e use o impulso das pernas para lançar.'},
  {t:1.85,p:{hx:-.005,hy:.535,r:0,u:170,f:175,fa:15}},
  {t:2.35,p:{hx:-.005,hy:.535,r:0,u:160,f:160,ball:[.34,1.74]},n:'Alvo',c:'A bola precisa tocar o alvo: 3 m (masc.) ou 2,7 m (fem.).'},
  {t:3,p:{hx:-.005,hy:.535,r:3,u:25,f:165}},{t:3.4,p:{hx:-.005,hy:.535,r:3,u:25,f:165}}],
  err:[{n:'Agachamento raso',at:[1],p:{hx:-.17,hy:.37,r:32},hl:['hip']}]},
 {id:'kbs',g:'Básicos',grip:'kb',n:'Kettlebell swing',d:'Versão americana, com o kettlebell terminando acima da cabeça.',k:[
  {t:0,p:{hx:-.2,hy:.44,r:62,u:-25,f:-25},n:'Dobradiça',c:'Quadril para trás, canelas quase verticais, kettlebell entre as pernas.',hl:['hip']},
  {t:.55,p:{hx:-.005,hy:.535,r:-2,u:70,f:70},n:'Extensão',c:'Estenda o quadril com força: o kettlebell sobe pelo impulso, não pelos braços.'},
  {t:1,p:{hx:-.005,hy:.535,r:-2,u:178,f:178},n:'Topo',c:'Braços estendidos acima da cabeça, kettlebell de fundo para cima.'},
  {t:1.45,p:{hx:-.005,hy:.535,r:-2,u:70,f:70}},{t:1.9,p:{hx:-.2,hy:.44,r:62,u:-25,f:-25}}],
  err:[{n:'Agacha em vez de dobrar o quadril',at:[0,4],p:{hx:-.12,hy:.33,r:35},hl:['knee']}]},
 {id:'burpee',g:'Básicos',n:'Burpee',d:'Do chão ao salto, com peito e coxas encostando no chão.',k:[
  {t:0,p:STAND,n:'Início',c:'Em pé.'},
  {t:.5,p:{hx:-.08,hy:.28,r:55,hand:[.32,.03],handGround:1},n:'Mãos no chão',c:'Mãos no chão à frente dos pés.'},
  {t:.9,p:{m:'pl',e:22,sx:.32,sy:.38,hand:[.32,.03],handGround:1},c:'Salte os pés para trás até a prancha.'},
  {t:1.5,p:{m:'pl',e:2,sx:.36,sy:.075,hand:[.32,.03],handGround:1},n:'Chão',c:'Peito e coxas encostam no chão.',hl:['hip']},
  {t:2.1,p:{m:'pl',e:22,sx:.32,sy:.38,hand:[.32,.03],handGround:1}},
  {t:2.5,p:{hx:-.08,hy:.28,r:55,hand:[.32,.03],handGround:1}},
  {t:3,p:m(STAND,OH,{r:0,air:.12}),n:'Salto',c:'Salte e bata as mãos acima da cabeça.'},{t:3.4,p:STAND}],err:[]},
 {id:'boxjump',g:'Básicos',n:'Box jump',d:'Salto no caixote de 60 cm (masc.) ou 50 cm (fem.).',rig:'box',k:[
  {t:0,p:STAND,n:'Início',c:'De frente para o caixote, a um passo de distância.'},
  {t:.5,p:{hx:-.08,hy:.42,r:35,u:-40,f:-40},n:'Carga',c:'Quadril para trás e braços para trás para carregar o salto.'},
  {t:.9,p:{ax:.32,hx:.24,hy:.33,r:30,u:90,f:90,air:.42}},
  {t:1.25,p:{ax:.55,hx:.45,hy:.3,r:35,u:70,f:70,g:.34},n:'Aterrissagem',c:'Aterrisse com os dois pés inteiros no caixote e os joelhos flexionados.',hl:['knee']},
  {t:1.8,p:{ax:.55,hx:.545,hy:.535,r:2,u:4,f:4,g:.34},n:'Extensão',c:'Estenda o quadril em cima do caixote.',hl:['hip']},
  {t:2.4,p:{ax:.55,hx:.545,hy:.535,r:2,u:4,f:4,g:.34}},{t:2.42,p:STAND,cut:1},{t:2.9,p:STAND}],
  err:[{n:'Aterrissa com as pernas estendidas',at:[3],p:{hy:.52,r:8,hx:.5},hl:['knee']}]},
 {id:'lunge',g:'Básicos',n:'Afundo',d:'Passo para trás com o joelho de trás descendo até perto do chão.',k:[
  {t:0,p:{hx:-.005,hy:.535,r:2,u:4,f:4,b2:[0,.045]},n:'Início',c:'Em pé, pés na largura do quadril.'},
  {t:.6,p:{hx:-.08,hy:.53,r:2,u:4,f:4,b2:[-.5,.1],fa2:55}},
  {t:1.3,p:{hx:-.15,hy:.3,r:5,u:4,f:4,b2:[-.5,.1],fa2:55},n:'Fundo',c:'Joelho de trás quase toca o chão. Tronco reto, joelho da frente sobre o pé.',hl:['knee']},
  {t:1.7,p:{hx:-.15,hy:.3,r:5,u:4,f:4,b2:[-.5,.1],fa2:55}},
  {t:2.3,p:{hx:-.08,hy:.53,r:2,u:4,f:4,b2:[-.5,.1],fa2:55},c:'Suba empurrando o chão com o pé da frente e volte.'},{t:2.8,p:{hx:-.005,hy:.535,r:2,u:4,f:4,b2:[0,.045]}}],
  err:[{n:'Passo curto',at:[1,2,3,4],p:{b2:[-.28,.1],hx:-.03,fa:12},hl:['knee']}]},
 /* ---------- LPO ---------- */
 {id:'pclean',g:'LPO',grip:'bar',n:'Power clean',d:'Do chão aos ombros, recebendo acima do paralelo.',k:[
  {t:0,p:FLOOR,n:'Início',c:'Barra sobre o meio do pé, ombros um pouco à frente da barra, braços estendidos.',hl:['shoulder']},
  {t:.8,p:KNEE,n:'1ª puxada',c:'A barra sobe raspando a canela, com o mesmo ângulo de costas.'},
  {t:1.25,p:EXT,n:'Extensão',c:'Tornozelos, joelhos e quadril estendem juntos. A barra encosta no quadril.',hl:['hip']},
  {t:1.33,p:{hx:-.01,hy:.52,r:0,hand:[.05,.56],el:'u',fa:15}},{t:1.4,p:{hx:-.02,hy:.5,r:1,hand:[.06,.66],el:'u',fa:8}},{t:1.47,p:{hx:-.03,hy:.48,r:2,hand:[.07,.74],el:'u'}},
  {t:1.7,p:m(RACK,{hx:-.07,hy:.42,r:15}),n:'Recepção',c:'Barra nos ombros, cotovelos altos, quadril acima do joelho.',hl:['elbow']},
  {t:2.6,p:m(STAND,RACK,{r:2}),n:'De pé',c:'Fique em pé com a barra nos ombros.'},{t:3.2,p:m(STAND,RACK,{r:2})},{t:3.22,p:FLOOR,cut:1},{t:3.7,p:FLOOR}],
  err:[ARMS_EARLY,BAR_AWAY]},
 {id:'clean',g:'LPO',grip:'bar',n:'Clean (agachado)',d:'Do chão aos ombros, recebendo no agachamento completo.',k:[
  {t:0,p:FLOOR,n:'Início',c:'Barra sobre o meio do pé, ombros um pouco à frente da barra, braços estendidos.',hl:['shoulder']},
  {t:.8,p:KNEE,n:'1ª puxada',c:'A barra sobe raspando a canela, com o mesmo ângulo de costas.'},
  {t:1.25,p:EXT,n:'Extensão',c:'Extensão completa: a barra encosta no quadril.',hl:['hip']},
  {t:1.33,p:{hx:-.01,hy:.52,r:0,hand:[.05,.56],el:'u',fa:15}},{t:1.4,p:{hx:-.02,hy:.5,r:1,hand:[.06,.66],el:'u',fa:8}},{t:1.47,p:{hx:-.03,hy:.46,r:2,hand:[.07,.72],el:'u'}},
  {t:1.8,p:m(RACK,{hx:-.07,hy:.195,r:22}),n:'Recepção',c:'Receba no agachamento completo, cotovelos altos e tronco firme.',hl:['elbow','hip']},
  {t:2.9,p:m(STAND,RACK,{r:2}),n:'De pé',c:'Suba como num front squat.'},{t:3.4,p:m(STAND,RACK,{r:2})},{t:3.42,p:FLOOR,cut:1},{t:3.9,p:FLOOR}],
  err:[ARMS_EARLY,BAR_AWAY]},
 {id:'psnatch',g:'LPO',grip:'bar',n:'Power snatch',d:'Do chão acima da cabeça num único movimento, recebendo acima do paralelo.',k:[
  {t:0,p:SFLOOR,n:'Início',c:'Pegada larga, quadril mais baixo que no clean, ombros à frente da barra.',hl:['hip']},
  {t:.8,p:SKNEE,n:'1ª puxada',c:'A barra sobe raspando a canela.'},
  {t:1.25,p:EXT,n:'Extensão',c:'Extensão completa com a barra encostando no quadril.',hl:['hip']},
  {t:1.33,p:{hx:-.01,hy:.52,r:0,hand:[.04,.62],el:'u',fa:15}},{t:1.41,p:{hx:-.02,hy:.5,r:1,hand:[.04,.78],el:'u',fa:8}},{t:1.5,p:{hx:-.03,hy:.47,r:2,hand:[.03,.95],el:'u'}},{t:1.6,p:{hx:-.04,hy:.44,r:4,hand:[.0,1.08],el:'u'}},
  {t:1.75,p:m(OH,{hx:-.07,hy:.4,r:12,u:183,f:183}),n:'Recepção',c:'Braços travados acima da cabeça, barra sobre o meio do pé.',hl:['elbow','bar']},
  {t:2.6,p:m(STAND,OH,{r:2}),n:'De pé',c:'Fique em pé mantendo a barra travada.'},{t:3.1,p:m(STAND,OH,{r:2})},{t:3.12,p:SFLOOR,cut:1},{t:3.6,p:SFLOOR}],
  err:[ARMS_EARLY,{n:'Barra à frente na recepção',at:[4,5],p:{u:158,f:158},hl:['bar']}]},
 {id:'snatch',g:'LPO',grip:'bar',n:'Snatch (agachado)',d:'Do chão acima da cabeça, recebendo no overhead squat.',k:[
  {t:0,p:SFLOOR,n:'Início',c:'Pegada larga, quadril mais baixo que no clean, ombros à frente da barra.',hl:['hip']},
  {t:.8,p:SKNEE,n:'1ª puxada',c:'A barra sobe raspando a canela.'},
  {t:1.25,p:EXT,n:'Extensão',c:'Extensão completa com a barra encostando no quadril.',hl:['hip']},
  {t:1.33,p:{hx:-.01,hy:.52,r:0,hand:[.04,.62],el:'u',fa:15}},{t:1.41,p:{hx:-.02,hy:.5,r:1,hand:[.04,.78],el:'u',fa:8}},{t:1.5,p:{hx:-.03,hy:.47,r:2,hand:[.03,.95],el:'u'}},{t:1.6,p:{hx:-.04,hy:.38,r:8,hand:[.0,1.02],el:'u'}},
  {t:1.85,p:{hx:-.06,hy:.185,r:18,u:187,f:187},n:'Recepção',c:'Receba no fundo do overhead squat, braços travados e tronco vertical.',hl:['elbow','hip']},
  {t:3,p:m(STAND,OH,{r:2}),n:'De pé',c:'Suba mantendo a barra sobre o meio do pé.'},{t:3.5,p:m(STAND,OH,{r:2})},{t:3.52,p:SFLOOR,cut:1},{t:4,p:SFLOOR}],
  err:[ARMS_EARLY,{n:'Barra à frente na recepção',at:[4,5],p:{u:160,f:160,r:32,hx:-.1},hl:['bar']}]},
 {id:'ohs',g:'LPO',grip:'bar',n:'Overhead squat',d:'Agachamento com a barra travada acima da cabeça.',k:[
  {t:0,p:m(STAND,OH,{r:2}),n:'Início',c:'Barra travada acima da cabeça, sobre o meio do pé.'},{t:.5,p:m(STAND,OH,{r:2})},
  {t:1.6,p:{hx:-.06,hy:.185,r:18,u:187,f:187},n:'Fundo',c:'Barra alinhada sobre o meio do pé, tronco o mais vertical possível.',hl:['bar','hip']},
  {t:2,p:{hx:-.06,hy:.185,r:18,u:187,f:187}},{t:3,p:m(STAND,OH,{r:2}),n:'Subida',c:'Suba sem deixar a barra ir para a frente.'},{t:3.4,p:m(STAND,OH,{r:2})}],
  err:[{n:'Barra à frente',at:[2,3],p:{u:160,f:160,r:35,hx:-.1},hl:['bar']}]},
 {id:'pushpress',g:'LPO',grip:'bar',n:'Push press',d:'Desenvolvimento com impulso das pernas, sem rebaixar para receber.',k:[
  {t:0,p:m(STAND,RACK,{r:2}),n:'Início',c:'Barra nos ombros, cotovelos levemente à frente da barra.'},
  {t:.6,p:m(RACK,{hx:-.02,hy:.47,r:0}),n:'Dip',c:'Flexione só os joelhos, tronco vertical, peso nos calcanhares.',hl:['knee']},
  {t:.85,p:m(STAND,{r:0,u:120,f:200,fa:15}),n:'Impulso',c:'Estenda as pernas com força e empurre a barra.'},
  {t:1.3,p:m(STAND,OH,{r:0}),n:'Trava',c:'Braços travados, barra sobre o meio do pé.',hl:['elbow']},{t:1.7,p:m(STAND,OH,{r:0})},
  {t:2.5,p:m(STAND,RACK,{r:2})},{t:2.9,p:m(STAND,RACK,{r:2})}],
  err:[{n:'Tronco inclina no dip',at:[1],p:{r:18,hx:-.08},hl:['hip']}]},
 {id:'pushjerk',g:'LPO',grip:'bar',n:'Push jerk',d:'Impulso das pernas e recepção com os joelhos flexionados.',k:[
  {t:0,p:m(STAND,RACK,{r:2}),n:'Início',c:'Barra nos ombros.'},
  {t:.6,p:m(RACK,{hx:-.02,hy:.47,r:0}),n:'Dip',c:'Flexione só os joelhos, tronco vertical.',hl:['knee']},
  {t:.85,p:m(STAND,{r:0,u:100,f:215,fa:20}),n:'Impulso',c:'Estenda as pernas com força.'},
  {t:1.05,p:m(OH,{hx:-.03,hy:.46,r:2}),n:'Recepção',c:'Empurre-se para baixo da barra: braços travados e joelhos flexionados.',hl:['elbow','knee']},
  {t:1.7,p:m(STAND,OH,{r:2}),n:'De pé',c:'Estenda as pernas mantendo os braços travados.'},{t:2.1,p:m(STAND,OH,{r:2})},
  {t:2.9,p:m(STAND,RACK,{r:2})},{t:3.3,p:m(STAND,RACK,{r:2})}],
  err:[{n:'Recebe com braços dobrados',at:[3],p:{u:165,f:118},hl:['elbow']}]},
 {id:'splitjerk',g:'LPO',grip:'bar',n:'Split jerk',d:'Impulso das pernas e recepção em passada.',k:[
  {t:0,p:m(STAND,RACK,{r:2}),n:'Início',c:'Barra nos ombros.'},
  {t:.6,p:m(RACK,{hx:-.02,hy:.47,r:0}),n:'Dip',c:'Flexione só os joelhos, tronco vertical.',hl:['knee']},
  {t:.85,p:m(STAND,{r:0,u:100,f:215,fa:20}),n:'Impulso',c:'Estenda as pernas com força.'},
  {t:1.05,p:m(OH,{ax:.22,hx:.02,hy:.44,r:2,b2:[-.38,.1],fa2:55}),n:'Passada',c:'Pé da frente avança, pé de trás na ponta, quadril entre os dois pés.',hl:['knee']},
  {t:1.7,p:m(OH,{ax:.08,hx:-.02,hy:.5,r:2,b2:[-.2,.08],fa2:40}),n:'Recuperação',c:'Primeiro o pé da frente volta, depois o de trás.'},
  {t:2.2,p:m(STAND,OH,{r:2})},{t:2.6,p:m(STAND,OH,{r:2})},{t:3.4,p:m(STAND,RACK,{r:2})},{t:3.8,p:m(STAND,RACK,{r:2})}],
  err:[{n:'Passada curta',at:[3],p:{ax:.1,b2:[-.2,.1],hy:.47},hl:['knee']}]},
 {id:'thruster',g:'LPO',grip:'bar',n:'Thruster',d:'Front squat emendado num desenvolvimento, sem pausa.',k:[
  {t:0,p:m(STAND,RACK,{r:2}),n:'Início',c:'Barra nos ombros, cotovelos altos.'},
  {t:.9,p:m(RACK,{hx:-.07,hy:.195,r:22}),n:'Fundo',c:'Front squat completo, cotovelos altos.',hl:['hip','elbow']},
  {t:1.6,p:m(STAND,{hy:.5,r:2,u:120,f:215}),n:'Impulso',c:'Sem pausa: a força das pernas leva a barra para cima.'},
  {t:2,p:m(STAND,OH,{r:0}),n:'Trava',c:'Braços travados acima da cabeça.',hl:['elbow']},{t:2.4,p:m(STAND,OH,{r:0})},
  {t:2.9,p:m(STAND,RACK,{r:2})},{t:3.1,p:m(STAND,RACK,{r:2})}],
  err:[{n:'Cotovelos caem no fundo',at:[1],p:{u:40,f:172,r:40,hx:-.12},hl:['elbow']}]}
];

T.padrao={html:`<div class="pm-grid">
  <div class="pm-stage"><canvas id="pm-c" role="img" aria-label="Animação do movimento"></canvas>
   <div class="pm-read" id="pm-read"></div></div>
  <div class="pm-side">
   <div class="field"><label for="pm-mv">Movimento</label><select id="pm-mv">${['Básicos','LPO'].map(g=>`<optgroup label="${g}">${MOVES.filter(x=>x.g===g).map(x=>`<option value="${x.id}">${x.n}</option>`).join('')}</optgroup>`).join('')}</select></div>
   <p class="muted" id="pm-desc" style="margin:-.3rem 0 .9rem"></p>
   <div class="pm-ctrl"><button class="btn" type="button" id="pm-play">Pausar</button>
    <div class="chips" role="group" aria-label="Velocidade"><button class="chip" type="button" data-pms="1" aria-pressed="true">1×</button><button class="chip" type="button" data-pms=".5">0,5×</button><button class="chip" type="button" data-pms=".25">0,25×</button></div></div>
   <input type="range" id="pm-t" min="0" max="1000" value="0" aria-label="Posição na animação" style="margin:.9rem 0 .2rem">
   <div class="field" style="margin-top:.8rem"><label for="pm-err">Comparar com erro comum</label><select id="pm-err"></select></div>
   <ol class="pm-cues" id="pm-cues"></ol>
   <label class="pm-path"><input type="checkbox" id="pm-path" checked> Mostrar trajetória da barra</label>
  </div></div>
  <p class="note">Animação ilustrativa, em vista lateral, para mostrar o padrão do movimento. Ajustes de técnica individuais dependem da avaliação de um profissional.</p>`,
 init(el){
  const cv=byId('pm-c'),ctx=cv.getContext('2d');
  let mv=MOVES[0],err=-1,ks=[],ghost=null,dur=1,t=0,speed=1,playing=true,last=0,path=[],raf=0;
  try{const s=localStorage.getItem('dm-pm');const f=MOVES.find(x=>x.id===s);if(f)mv=f}catch(e){}
  byId('pm-mv').value=mv.id;
  const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();
  function load(){
    ks=pmBuild(mv,err);ghost=err>=0?pmBuild(mv,-1):null;dur=ks[ks.length-1].t;t=Math.min(t,dur);
    byId('pm-desc').textContent=mv.d;
    byId('pm-err').innerHTML=`<option value="-1">Nenhum: só o movimento correto</option>`+mv.err.map((e,i)=>`<option value="${i}"${i===err?' selected':''}>${e.n}</option>`).join('');
    byId('pm-err').disabled=!mv.err.length;
    byId('pm-cues').innerHTML=mv.k.map((k,i)=>k.c?`<li data-k="${i}"><b>${k.n||''}</b>${k.n?' · ':''}${k.c}</li>`:'').join('');
    path=[];if(mv.grip==='bar'){const cutAt=(ks.find(k=>k.cut)||{t:dur}).t-.03;for(let i=0;i<=160;i++){const {p}=pmAt(ks,cutAt*i/160);const J=pmFK(p);path.push([J.G[0],J.G[1]+p.dy])}}
    byId('pm-path').parentNode.hidden=mv.grip!=='bar';
  }
  function size(){const w=cv.clientWidth||600,h=Math.round(w*.78),dpr=window.devicePixelRatio||1;cv.width=w*dpr;cv.height=h*dpr;cv.style.height=h+'px';ctx.setTransform(dpr,0,0,dpr,0,0);return [w,h]}
  let W=0,Hh=0;
  function view(){const top=mv.rig==='target'?1.9:mv.rig==='pull'?1.5:1.42,x0=-.75,x1=mv.rig==='box'?1.0:.85;const sc=Math.min(W/(x1-x0),(Hh-24)/top);const ox=(W-(x1-x0)*sc)/2-x0*sc,oy=Hh-14;return {sc,X:x=>ox+x*sc,Y:y=>oy-y*sc}}
  function drawFig(p,v,opt){
    const J=pmFK(p),dy=p.dy||0,P=a=>[v.X(a[0]),v.Y(a[1]+dy)],c=ctx;
    const main=opt.color,far=opt.far,lw=v.sc*.045;
    c.lineCap='round';c.lineJoin='round';
    const seg=(pts,col,w)=>{c.strokeStyle=col;c.lineWidth=w;c.beginPath();pts.forEach((q,i)=>{const s=P(q);i?c.lineTo(...s):c.moveTo(...s)});c.stroke()};
    // perna e braço do fundo
    const off=[-.012,0],o=a=>[a[0]+off[0],a[1]+off[1]];
    seg([o(J.H),o(J.K2),o(J.A2)],far,lw);seg([o(J.heel2),o(J.toe2)],far,lw*.8);
    seg([o(J.S),o(J.E),o(J.W)],far,lw*.85);
    // tronco
    c.strokeStyle=main;c.lineWidth=lw*1.9;c.beginPath();const h=P(J.H),s=P(J.S);c.moveTo(...h);
    if(p.curve){const mx=(J.H[0]+J.S[0])/2,my=(J.H[1]+J.S[1])/2,len=Math.hypot(J.S[0]-J.H[0],J.S[1]-J.H[1]),nx=(J.S[1]-J.H[1])/len,ny=-(J.S[0]-J.H[0])/len;const cp=P([mx-nx*p.curve*-1,my-ny*p.curve*-1]);c.quadraticCurveTo(...cp,...s)}else c.lineTo(...s);c.stroke();
    seg([J.S,J.N],main,lw*1.1);
    // perna da frente
    seg([J.H,J.K,J.A],main,lw*1.15);seg([J.heel,J.toe],main,lw*.9);
    // cabeça
    const hd=P(J.Hd);c.fillStyle=main;c.beginPath();c.arc(...hd,v.sc*.068,0,7);c.fill();
    // implemento
    const g=P(J.G);
    if(mv.grip==='bar'&&!opt.ghost){c.strokeStyle=css('--accent')||'#F2B323';c.lineWidth=v.sc*.022;c.fillStyle='rgba(242,179,35,.12)';c.beginPath();c.arc(...g,v.sc*PM_L.plate,0,7);c.fill();c.stroke();c.fillStyle=main;c.beginPath();c.arc(...g,v.sc*.018,0,7);c.fill()}
    if(mv.grip==='bar'&&opt.ghost){c.strokeStyle=main;c.lineWidth=v.sc*.012;c.beginPath();c.arc(...g,v.sc*PM_L.plate,0,7);c.stroke()}
    if(mv.grip==='kb'){const kb=[J.G[0],J.G[1]-.07];c.fillStyle=opt.ghost?'transparent':'#34343B';c.strokeStyle=main;c.lineWidth=v.sc*.012;c.beginPath();c.arc(...P(kb),v.sc*.06,0,7);c.fill();c.stroke();seg([J.G,[J.G[0],J.G[1]-.02]],main,v.sc*.012)}
    // braço da frente
    seg([J.S,J.E,J.W],main,lw);
    return J;
  }
  function hlDots(J,p,v,names,col){
    const dy=p.dy||0,map={hip:J.H,knee:J.K,ankle:J.A,heel:J.heel,shoulder:J.S,elbow:J.E,wrist:J.W,bar:J.G,back:[(J.H[0]+J.S[0])/2,(J.H[1]+J.S[1])/2]};
    const pulse=.5+.5*Math.sin(performance.now()/220);
    names.forEach(n=>{const q=map[n];if(!q)return;ctx.strokeStyle=col;ctx.lineWidth=2;ctx.globalAlpha=.55+.45*pulse;ctx.beginPath();ctx.arc(v.X(q[0]),v.Y(q[1]+dy),v.sc*(n==='bar'?.16:.05),0,7);ctx.stroke();ctx.globalAlpha=1});
  }
  function draw(){
    const v=view(),c=ctx,fg=css('--fg')||'#F4F3EE',mut=css('--muted')||'#A09F97',line=css('--line')||'#2A2A31',acc=css('--accent')||'#F2B323',bad=css('--bad')||'#E5534B';
    c.clearRect(0,0,W,Hh);
    // chão
    c.strokeStyle=line;c.lineWidth=2;c.beginPath();c.moveTo(0,v.Y(0));c.lineTo(W,v.Y(0));c.stroke();
    if(mv.rig==='box'){c.fillStyle=css('--surface-2')||'#1B1B20';c.strokeStyle=line;c.fillRect(v.X(.35),v.Y(.34),(.45)*v.sc,.34*v.sc);c.strokeRect(v.X(.35),v.Y(.34),(.45)*v.sc,.34*v.sc);c.fillStyle=mut;c.font='12px Barlow, sans-serif';c.fillText('60 cm',v.X(.47),v.Y(.15))}
    if(mv.rig==='pull'){c.strokeStyle=mut;c.lineWidth=v.sc*.02;c.beginPath();c.moveTo(v.X(-.4),v.Y(1.3));c.lineTo(v.X(.4),v.Y(1.3));c.stroke();c.lineWidth=v.sc*.015;c.beginPath();c.moveTo(v.X(.4),v.Y(1.3));c.lineTo(v.X(.4),v.Y(0));c.stroke()}
    if(mv.rig==='target'){c.strokeStyle=acc;c.lineWidth=3;c.setLineDash([6,5]);[[1.71,'3 m'],[1.54,'2,7 m']].forEach(([y,l])=>{c.beginPath();c.moveTo(v.X(.25),v.Y(y));c.lineTo(v.X(.5),v.Y(y));c.stroke();c.fillStyle=mut;c.font='12px Barlow, sans-serif';c.fillText(l,v.X(.52),v.Y(y)+4)});c.setLineDash([]);c.fillStyle=css('--surface-2')||'#1B1B20';c.fillRect(v.X(.5),v.Y(1.85),v.sc*.03,v.sc*1.85)}
    // trajetória da barra
    if(path.length&&byId('pm-path').checked){c.strokeStyle=acc;c.globalAlpha=.45;c.lineWidth=2;c.setLineDash([3,5]);c.beginPath();path.forEach((q,i)=>{const s=[v.X(q[0]),v.Y(q[1])];i?c.lineTo(...s):c.moveTo(...s)});c.stroke();c.setLineDash([]);c.globalAlpha=1}
    const cur=pmAt(ks,t);let G=null;
    if(ghost){G=pmAt(ghost,t);c.globalAlpha=.22;drawFig(G.p,v,{color:fg,far:fg,ghost:1});c.globalAlpha=1}
    const J=drawFig(cur.p,v,{color:err>=0?'#F2A49C':fg,far:err>=0?'#8E5550':'#6E6D68'});
    if(mv.grip==='ball'){const b=[cur.p.bx,cur.p.by];c.fillStyle=acc;c.beginPath();c.arc(v.X(b[0]),v.Y(b[1]),v.sc*.07,0,7);c.fill()}
    const k=ks[cur.i];hlDots(J,cur.p,v,k.hl,err>=0?bad:acc);
    // leituras
    const a=pmAngles(J),show=mv.id==='pushup'||mv.id==='pullup'?['cotovelo','quadril','tronco']:['joelho','quadril','tronco'];
    const lab={joelho:'Joelho',quadril:'Quadril',tronco:'Inclinação do tronco',cotovelo:'Cotovelo'};
    byId('pm-read').innerHTML=show.map(x=>`<span><small>${lab[x]}</small><b class="num">${Math.round(a[x])}°</b></span>`).join('');
    // fase atual
    let ci=-1;for(let i=0;i<=cur.i;i++)if(mv.k[i].c)ci=i;
    byId('pm-cues').querySelectorAll('li').forEach(li=>li.classList.toggle('on',+li.dataset.k===ci));
  }
  function loop(now){
    if(!el.isConnected||el.hidden){raf=0;return}
    const dt=last?(now-last)/1000:0;last=now;
    if(playing){t+=dt*speed;if(t>dur)t=0;byId('pm-t').value=Math.round(t/dur*1000)}
    draw();raf=requestAnimationFrame(loop);
  }
  const start=()=>{if(!raf){last=0;raf=requestAnimationFrame(loop)}};
  const resize=()=>{[W,Hh]=size()};
  byId('pm-mv').onchange=()=>{mv=MOVES.find(x=>x.id===val('pm-mv'));err=-1;t=0;try{localStorage.setItem('dm-pm',mv.id)}catch(e){}load()};
  byId('pm-err').onchange=()=>{err=+val('pm-err');load()};
  byId('pm-play').onclick=()=>{playing=!playing;byId('pm-play').textContent=playing?'Pausar':'Continuar'};
  el.querySelectorAll('[data-pms]').forEach(b=>b.onclick=()=>{speed=+b.dataset.pms;el.querySelectorAll('[data-pms]').forEach(x=>x.setAttribute('aria-pressed',x===b))});
  byId('pm-t').oninput=()=>{t=dur*byId('pm-t').value/1000;playing=false;byId('pm-play').textContent='Continuar'};
  byId('pm-cues').onclick=e=>{const li=e.target.closest('li');if(!li)return;t=mv.k[+li.dataset.k].t;playing=false;byId('pm-play').textContent='Continuar'};
  window.addEventListener('resize',resize);
  this.refresh=()=>{resize();start()};
  load();resize();start();
 }};
window.DMpm={MOVES,pmBuild,pmAt,pmFK,pmAngles};
