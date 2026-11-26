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
  const p={sg:k.sg??0,hp:k.hp??0,r:k.r??0,u:k.u??0,f:k.f??0,fa:k.fa??0,fa2:k.fa2??k.fa??0,curve:k.curve??0,air:k.air??0,g:k.g??0};
  let H;
  if(k.m==='pl'){ // prancha: ombro em (sx,sy), corpo reto com elevação e
    const e=k.e;p.r=90-e;H=[k.sx-PM_L.r*cd(e),k.sy-PM_L.r*sd(e)];p.th=p.sh=p.th2=p.sh2=-(90-e);p.fr=1;
  }else if(k.m==='hang'){ // pendurado: ombro em (sx,sy), pernas livres
    H=[k.sx-PM_L.r*sd(p.r),k.sy-PM_L.r*cd(p.r)];p.th=p.th2=k.th??0;p.sh=p.sh2=k.sh??0;p.fit=0;p.fr=1;
  }else{ // em pé: tornozelo da frente em (ax, .045); quadril dado ou calculado pela barra
    if(k.barY!=null){const LA=PM_L.u+PM_L.f+PM_L.g,aa=k.armA||0,S=[(k.barX??.05)-LA*sd(aa),k.barY+LA*cd(aa)];if(aa){p.u=p.f=aa}H=[S[0]-PM_L.r*sd(p.r),S[1]-PM_L.r*cd(p.r)]}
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
  const LT=PM_L.r+(p.sg||0),S=[H[0]+LT*sd(p.r),H[1]+LT*cd(p.r)],N=[S[0]+.05*sd(p.r),S[1]+.05*cd(p.r)],Hd=[N[0]+.07*sd(p.r-8-(p.hp||0)),N[1]+.07*cd(p.r-8-(p.hp||0))];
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
const PM_KEYS=['hx','hy','r','th','sh','th2','sh2','u','f','fa','fa2','curve','dy','bx','by','owx','owy','oex','oey','sg','hp'];
function pmBuild(mv,errIdx){
  const er=errIdx>=0?mv.err[errIdx]:null;
  const ks=mv.k.map((k,i)=>{const spec=Object.assign({},mv.base||{},k.p,er&&er.at.includes(i)?er.p:{});const p=pmSolve(spec);p.dy=pmShift(p,mv.grip);{const J=pmFK(p);p.owx=J.G[0]-J.S[0];p.owy=J.G[1]-J.S[1];p.oex=J.E[0]-J.S[0];p.oey=J.E[1]-J.S[1];p.hwx=J.W[0];p.hwy=J.W[1]+p.dy}return {t:k.t,p,c:k.c,n:k.n,mus:k.mus||[],hl:(er&&er.at.includes(i)?er.hl:k.hl)||[],cut:k.cut}});
  if(mv.grip==='ball')ks.forEach(k=>{if(k.p.bx==null){const J=pmFK(k.p);k.p.bx=J.G[0]+.04;k.p.by=J.G[1]+k.p.dy+.02}});
  ks.handLerp=mv.grip==='bar';ks.handFix=mv.rig==='pull'||mv.id==='pushup'; /* mãos presas na barra fixa / no chão */
  return ks;
}
const ease=x=>x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2;

/* A barra não entra no corpo: perfil frontal medido no corpo 3D (distância do eixo até a pele, em metros da cena).
   Se a barra ficar dentro da coxa, do quadril ou da canela, ela é empurrada para fora, deslizando pela superfície,
   respeitando o comprimento do braço (como a barra "raspando" a coxa e encostando no quadril). */
const PROF_TH=[.077,.068,.069,.069,.068,.066,.056,.049,.045,.038],BAR_R=.019;
function barClear(p,G,S){
  const J=pmFK(p),caps=[[J.H,J.K,u=>PROF_TH[Math.min(9,Math.max(0,Math.floor(u*10)))]],[J.H,J.K2,u=>PROF_TH[Math.min(9,Math.max(0,Math.floor(u*10)))]],
    [J.K,J.A,()=>.025],[J.K2,J.A2,()=>.025],[J.H,J.S,u=>u<.7?.078:u<.86?.078*(.86-u)/.16:0]];
  const L=PM_L.u+PM_L.f+PM_L.g;let g=[G[0],G[1]];
  for(let it=0;it<4;it++){let moved=false;
    for(const [P,Q,rf] of caps){const dx=Q[0]-P[0],dy=Q[1]-P[1],l2=dx*dx+dy*dy;let u=((g[0]-P[0])*dx+(g[1]-P[1])*dy)/l2;u=Math.max(0,Math.min(1,u));
      const cx=P[0]+u*dx,cy=P[1]+u*dy;let nx=g[0]-cx,ny=g[1]-cy;const d=Math.hypot(nx,ny),rr=rf(u),R=rr+BAR_R;
      if(rr>0&&d<R){if(d<1e-6||nx<0){/* atrás do eixo: sai pela frente */const ln=Math.hypot(dx,dy);nx=dy/ln;ny=-dx/ln;if(nx<0){nx=-nx;ny=-ny}}else{nx/=d;ny/=d}
        g=[cx+nx*R,cy+ny*R];moved=true}}
    if(!moved)break;
    const ex=g[0]-S[0],ey=g[1]-S[1],dd=Math.hypot(ex,ey);if(dd>L){if(ey<0&&ex<L)g=[g[0],S[1]-Math.sqrt(L*L-ex*ex)];else g=[S[0]+ex*L/dd,S[1]+ey*L/dd]}}
  return g;
}
function pmAt(ks,t){
  let i=0;while(i<ks.length-1&&t>=ks[i+1].t)i++;
  if(i>=ks.length-1)return {p:ks[ks.length-1].p,i:ks.length-1};
  const a=ks[i],b=ks[i+1];if(b.cut&&t<b.t)return {p:a.p,i};
  /* Interpolação de Hermite monotônica: a velocidade segue contínua através das posições-chave
     (o movimento não "para" em cada uma), sem passar do ponto (a barra não atravessa o chão). */
  const dt=b.t-a.t,s=Math.min(1,Math.max(0,(t-a.t)/dt)),w=s;
  const prev=i>0&&!a.cut?ks[i-1]:null,next=i+2<ks.length&&!ks[i+2].cut?ks[i+2]:null;
  const s2=s*s,s3=s2*s,h00=2*s3-3*s2+1,h10=s3-2*s2+s,h01=-2*s3+3*s2,h11=s3-s2;
  const p={fit:a.p.fit,fr:s<.5?a.p.fr:b.p.fr};
  const tan=(P0,P1,P2,t0,t2)=>{if(P0==null||P2==null)return 0;const d1=P1-P0,d2=P2-P1;if(d1*d2<=0)return 0;return (P2-P0)/(t2-t0)};
  PM_KEYS.forEach(k=>{const x=a.p[k],y=b.p[k];if(x==null||y==null){p[k]=x==null?y:x;return}
    let m1=prev?tan(prev.p[k],x,y,prev.t,b.t):0,m2=next?tan(x,y,next.p[k],a.t,next.t):0;const dl=(y-x)/dt;
    if(dl===0){m1=m2=0}else{const al=m1/dl,be=m2/dl,r=al*al+be*be;if(r>9){const tau=3/Math.sqrt(r);m1=tau*al*dl;m2=tau*be*dl}}
    p[k]=h00*x+h10*dt*m1+h01*y+h11*dt*m2});
  if(ks.handLerp||ks.handFix){ // barra em linha reta em relação ao ombro (ou mão presa); o cotovelo segue o lado mais próximo do esperado
    const LT=PM_L.r+(p.sg||0),S=[p.hx+LT*sd(p.r),p.hy+LT*cd(p.r)];let Wt=ks.handFix?[a.p.hwx,a.p.hwy-p.dy]:[S[0]+p.owx,S[1]+p.owy];if(ks.handLerp){const W0=Wt;Wt=barClear(p,Wt,S);p.push=Math.hypot(Wt[0]-W0[0],Wt[1]-W0[1])}const Eg=[S[0]+p.oex,S[1]+p.oey];
    const LF=ks.handFix?PM_L.f:PM_L.f+PM_L.g; /* barra = ponta do antebraço + mão: a barra segue contínua mesmo quando o cotovelo troca de lado */
    const c1=ik(S,Wt,PM_L.u,LF,'f'),c2=ik(S,Wt,PM_L.u,LF,'b'),E=Math.hypot(c1[0]-Eg[0],c1[1]-Eg[1])<Math.hypot(c2[0]-Eg[0],c2[1]-Eg[1])?c1:c2;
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
const RACK={u:80,f:243};
const OH={u:180,f:180};
const FLOOR={barY:.125,barX:.065,r:50,u:0,f:0,hp:22};
const KNEE={barY:.32,barX:.05,r:50,u:0,f:0,hp:20};
const EXT={barY:.505,barX:.11,armA:18,r:-4,fa:25,u:0,f:0,sg:.035,hp:12};
const SFLOOR={barY:.125,barX:.065,r:48,u:0,f:0,hp:22};
const SKNEE={barY:.32,barX:.05,r:50,u:0,f:0,hp:20};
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
  {t:0,p:{barY:.125,barX:.065,r:58},n:'Início',c:'Barra sobre o meio do pé, canelas perto da barra, costas neutras, ombros um pouco à frente da barra.',hl:['back']},
  {t:1,p:{barY:.32,barX:.05,r:50},n:'Saída do chão',c:'Empurre o chão: quadril e ombros sobem juntos, barra raspando a canela.'},
  {t:2,p:{barY:.497,barX:.1,armA:16,r:0},n:'Trava',c:'Quadril e joelhos estendem juntos. Não jogue o tronco para trás.',hl:['hip']},
  {t:2.6,p:{barY:.497,barX:.1,armA:16,r:0}},
  {t:3.5,p:{barY:.32,barX:.05,r:50},n:'Descida',c:'Desça levando o quadril para trás até passar dos joelhos.'},
  {t:4.3,p:{barY:.125,barX:.065,r:58}}],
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
 {id:'pclean',g:'LPO',grip:'bar',hq:1,n:'Power clean',d:'Do chão aos ombros, recebendo acima do paralelo.',k:[
  {t:0,p:FLOOR,n:'Início',c:'Barra sobre o meio do pé, ombros um pouco à frente da barra, braços estendidos.',hl:['shoulder'],mus:['quad','glute','back']},
  {t:.95,p:KNEE,n:'1ª puxada',c:'A barra sobe raspando a canela, com o mesmo ângulo de costas. Sem pressa.',mus:['quad','glute','ham','back']},
  {t:1.25,p:EXT,n:'Extensão',c:'Tornozelos, joelhos e quadril estendem juntos e rápido. A barra encosta no quadril.',hl:['hip'],mus:['glute','ham','calf','trap']},
  {t:1.31,p:{hx:-.01,hy:.52,r:0,hand:[.1,.56],el:'u',fa:15},mus:['trap','calf']},{t:1.37,p:{hx:-.02,hy:.5,r:1,hand:[.1,.66],el:'u',fa:8},mus:['trap','delt']},{t:1.43,p:{hx:-.03,hy:.48,r:2,hand:[.1,.74],el:'u'},mus:['delt']},
  {t:1.6,p:m(RACK,{hx:-.07,hy:.42,r:15}),n:'Recepção',c:'Barra nos ombros, cotovelos altos, quadril acima do joelho.',hl:['elbow'],mus:['quad','glute']},
  {t:2.05,p:m(RACK,{hx:-.07,hy:.42,r:15}),mus:['quad','glute']},
  {t:3,p:m(STAND,RACK,{r:2}),n:'De pé',c:'Fique em pé com a barra nos ombros.',mus:['quad','glute']},{t:3.6,p:m(STAND,RACK,{r:2})},{t:3.62,p:FLOOR,cut:1},{t:4.3,p:FLOOR}],
  err:[ARMS_EARLY,BAR_AWAY]},
 {id:'clean',g:'LPO',grip:'bar',n:'Squat clean',d:'Do chão aos ombros, recebendo no front squat completo.',k:[
  {t:0,p:FLOOR,n:'Início',c:'Barra sobre o meio do pé, ombros um pouco à frente da barra, braços estendidos.',hl:['shoulder']},
  {t:.8,p:KNEE,n:'1ª puxada',c:'A barra sobe raspando a canela, com o mesmo ângulo de costas.'},
  {t:1.25,p:EXT,n:'Extensão',c:'Extensão completa: a barra encosta no quadril.',hl:['hip']},
  {t:1.33,p:{hx:-.01,hy:.52,r:0,hand:[.1,.56],el:'u',fa:15}},{t:1.4,p:{hx:-.02,hy:.5,r:1,hand:[.1,.66],el:'u',fa:8}},{t:1.47,p:{hx:-.03,hy:.46,r:2,hand:[.1,.72],el:'u'}},
  {t:1.62,p:m(RACK,{hx:-.06,hy:.27,r:14})},
  {t:1.85,p:m(RACK,{hx:-.07,hy:.185,r:16}),n:'Recepção',c:'Receba e afunde no front squat completo, cotovelos altos e tronco firme.',hl:['elbow','hip']},
  {t:2.9,p:m(STAND,RACK,{r:2}),n:'De pé',c:'Suba como num front squat.'},{t:3.4,p:m(STAND,RACK,{r:2})},{t:3.42,p:FLOOR,cut:1},{t:3.9,p:FLOOR}],
  err:[ARMS_EARLY,BAR_AWAY]},
 {id:'cj',g:'LPO',grip:'bar',n:'Clean & Jerk',d:'Squat clean seguido de split jerk: o movimento completo do levantamento olímpico.',k:[
  {t:0,p:FLOOR,n:'Início',c:'Barra sobre o meio do pé, ombros um pouco à frente da barra, braços estendidos, olhar à frente.',hl:['shoulder'],mus:['quad','glute','back']},
  {t:1,p:KNEE,n:'1ª puxada',c:'A barra sobe raspando a canela, com o mesmo ângulo de costas. Sem pressa.',mus:['quad','glute','ham','back']},
  {t:1.3,p:EXT,n:'Extensão',c:'Tornozelos, joelhos e quadril estendem juntos e rápido. Ombros encolhem e o tronco passa um pouco atrás da barra.',hl:['hip'],mus:['glute','ham','calf','trap']},
  {t:1.36,p:{hx:-.01,hy:.52,r:-4,hand:[.1,.58],el:'u',fa:15,sg:.03,hp:8},mus:['trap']},{t:1.42,p:{hx:-.02,hy:.48,r:2,hand:[.1,.68],el:'u',fa:6,sg:.015},mus:['trap','delt']},{t:1.48,p:{hx:-.03,hy:.42,r:6,hand:[.1,.74],el:'u'},mus:['delt']},
  {t:1.62,p:m(RACK,{hx:-.06,hy:.27,r:12}),n:'Recepção do clean',c:'Cotovelos giram rápido para a frente e a barra assenta nos ombros.',hl:['elbow'],mus:['quad','glute']},
  {t:1.85,p:m(RACK,{hx:-.07,hy:.185,r:14}),n:'Fundo',c:'Afunde no front squat completo, tronco vertical e cotovelos altos. Use o rebote para subir.',hl:['hip'],mus:['quad','glute']},
  {t:2,p:m(RACK,{hx:-.07,hy:.2,r:14}),mus:['quad','glute']},
  {t:3,p:m(STAND,RACK,{r:2}),n:'De pé',c:'Suba como num front squat e respire antes do jerk.',mus:['quad','glute']},
  {t:3.6,p:m(STAND,RACK,{r:2})},
  {t:3.95,p:m(RACK,{hx:-.02,hy:.47,r:0}),n:'Dip',c:'Flexione só os joelhos, tronco vertical, peso nos calcanhares.',hl:['knee'],mus:['quad']},
  {t:4.12,p:m(STAND,{r:0,u:100,f:215,fa:20,sg:.02}),n:'Impulso',c:'Estenda as pernas com força e empurre a barra para cima.',mus:['quad','glute','calf','delt']},
  {t:4.32,p:m(OH,{ax:.22,hx:.02,hy:.44,r:3,b2:[-.38,.1],fa2:55}),n:'Passada',c:'Pé da frente avança, pé de trás na ponta, braços travados.',hl:['knee','elbow'],mus:['quad','delt']},
  {t:4.75,p:m(OH,{ax:.22,hx:.02,hy:.45,r:3,b2:[-.38,.1],fa2:55})},
  {t:5.15,p:m(OH,{ax:.08,hx:-.01,hy:.5,r:2,b2:[-.32,.08],fa2:50}),n:'Recuperação',c:'Primeiro o pé da frente volta, depois o de trás.',mus:['quad','delt']},
  {t:5.5,p:m(OH,{ax:0,hx:-.005,hy:.53,r:2,b2:[-.08,.06],fa2:25})},
  {t:5.8,p:m(STAND,OH,{r:2}),n:'Final',c:'Pés alinhados e barra travada acima da cabeça.',mus:['delt']},{t:6.4,p:m(STAND,OH,{r:2})},
  {t:7.1,p:m(STAND,RACK,{r:2})},{t:7.4,p:m(STAND,RACK,{r:2})},{t:7.42,p:FLOOR,cut:1},{t:7.9,p:FLOOR}],
  err:[ARMS_EARLY,BAR_AWAY,{n:'Passada curta no jerk',at:[13,14],p:{ax:.1,b2:[-.2,.1],hy:.47},hl:['knee']}]},
 {id:'psnatch',g:'LPO',grip:'bar',n:'Power snatch',d:'Do chão acima da cabeça num único movimento, recebendo acima do paralelo.',k:[
  {t:0,p:SFLOOR,n:'Início',c:'Pegada larga, quadril mais baixo que no clean, ombros à frente da barra.',hl:['hip']},
  {t:.8,p:SKNEE,n:'1ª puxada',c:'A barra sobe raspando a canela.'},
  {t:1.25,p:EXT,n:'Extensão',c:'Extensão completa com a barra encostando no quadril.',hl:['hip']},
  {t:1.33,p:{hx:-.01,hy:.52,r:0,hand:[.1,.62],el:'u',fa:15}},{t:1.41,p:{hx:-.02,hy:.5,r:1,hand:[.09,.78],el:'u',fa:8}},{t:1.5,p:{hx:-.03,hy:.47,r:2,hand:[.03,.95],el:'u'}},{t:1.6,p:{hx:-.04,hy:.44,r:4,hand:[.0,1.08],el:'u'}},
  {t:1.75,p:m(OH,{hx:-.07,hy:.4,r:12,u:183,f:183}),n:'Recepção',c:'Braços travados acima da cabeça, barra sobre o meio do pé.',hl:['elbow','bar']},
  {t:2.6,p:m(STAND,OH,{r:2}),n:'De pé',c:'Fique em pé mantendo a barra travada.'},{t:3.1,p:m(STAND,OH,{r:2})},{t:3.12,p:SFLOOR,cut:1},{t:3.6,p:SFLOOR}],
  err:[ARMS_EARLY,{n:'Barra à frente na recepção',at:[7,8],p:{u:158,f:158},hl:['bar']}]},
 {id:'snatch',g:'LPO',grip:'bar',n:'Squat snatch',d:'Do chão acima da cabeça, recebendo no overhead squat completo.',k:[
  {t:0,p:SFLOOR,n:'Início',c:'Pegada larga, quadril mais baixo que no clean, ombros à frente da barra.',hl:['hip']},
  {t:.8,p:SKNEE,n:'1ª puxada',c:'A barra sobe raspando a canela.'},
  {t:1.25,p:EXT,n:'Extensão',c:'Extensão completa com a barra encostando no quadril.',hl:['hip']},
  {t:1.33,p:{hx:-.01,hy:.52,r:0,hand:[.1,.62],el:'u',fa:15}},{t:1.41,p:{hx:-.02,hy:.5,r:1,hand:[.09,.78],el:'u',fa:8}},{t:1.5,p:{hx:-.03,hy:.47,r:2,hand:[.03,.95],el:'u'}},{t:1.6,p:{hx:-.04,hy:.38,r:8,hand:[.0,1.02],el:'u'}},
  {t:1.72,p:{hx:-.05,hy:.27,r:14,u:186,f:186}},
  {t:1.95,p:{hx:-.06,hy:.185,r:18,u:187,f:187},n:'Recepção',c:'Receba e afunde no overhead squat, braços travados e tronco vertical.',hl:['elbow','hip']},
  {t:3,p:m(STAND,OH,{r:2}),n:'De pé',c:'Suba mantendo a barra sobre o meio do pé.'},{t:3.5,p:m(STAND,OH,{r:2})},{t:3.52,p:SFLOOR,cut:1},{t:4,p:SFLOOR}],
  err:[ARMS_EARLY,{n:'Barra à frente na recepção',at:[7,8,9],p:{u:160,f:160,r:32,hx:-.1},hl:['bar']}]},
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

/* Variações de hang: começam em pé com a barra no quadril, descem até a posição de hang e saem explosivas
   para a extensão; daí em diante seguem o mesmo padrão do levantamento do chão. */
const HANG_POS=[
 {id:'hi',n:'quadril (high hang)',c:'Barra no alto da coxa, joelhos levemente flexionados, tronco quase vertical.',p:{barY:.43,barX:.105,armA:9,r:12,u:0,f:0,hp:6}},
 {id:'mid',n:'meio da coxa',c:'Barra no meio da coxa, quadril para trás, ombros à frente da barra.',p:{barY:.38,barX:.095,armA:3,r:26,u:0,f:0,hp:12}},
 {id:'kn',n:'joelho (low hang)',c:'Barra logo acima do joelho, canelas verticais, ombros à frente da barra.',p:{barY:.31,barX:.05,r:40,u:0,f:0,hp:18}},
 {id:'bk',n:'abaixo do joelho',c:'Barra logo abaixo do joelho, quadril alto e costas firmes.',p:{barY:.245,barX:.065,r:50,u:0,f:0,hp:20}}];
const HANG_BASE=[['pclean','Hang power clean'],['clean','Hang squat clean'],['psnatch','Hang power snatch'],['snatch','Hang squat snatch']];
HANG_BASE.forEach(([bid,bn])=>{const B=MOVES.find(x=>x.id===bid),ex=2,cut=B.k.findIndex(k=>k.cut);
  HANG_POS.forEach(h=>{const deep=h.id==='kn'||h.id==='bk',up={barY:.497,barX:.1,armA:16,r:1,hp:4};
    const pre=[{t:0,p:up,n:'Início',c:'Em pé, barra encostada no quadril, braços estendidos.',mus:['back']},{t:.45,p:up},
      {t:1.35,p:h.p,n:'Hang: '+h.n,c:h.c+' Desça controlando, com a barra raspando a coxa.',hl:['hip','shoulder'],mus:['glute','ham','back']},{t:1.6,p:h.p,mus:['glute','ham','back']}];
    const t0=B.k[ex].t,tE=1.6+(deep?.32:h.id==='mid'?.24:.18);
    const post=B.k.slice(ex,cut).map(k=>Object.assign({},k,{t:+(tE+k.t-t0).toFixed(3)}));
    post[0]=Object.assign({},post[0],{c:'Saída explosiva: quadril e joelhos estendem e a barra encosta no quadril.'});
    const tl=post[post.length-1].t;
    const ks=[...pre,...post,{t:+(tl+.9).toFixed(3),p:up},{t:+(tl+1.4).toFixed(3),p:up}];
    const mapI=i=>i-ex+pre.length,err=[{n:'Braços puxam cedo',at:[3,4],p:{u:18,f:115},hl:['elbow']},
      ...B.err.filter(e=>e!==ARMS_EARLY&&e!==BAR_AWAY).map(e=>Object.assign({},e,{at:e.at.map(mapI)})),
      {n:'Barra longe da coxa',at:[2,3],p:{barX:h.p.barX+.12},hl:['bar']}];
    MOVES.push({id:'h'+bid+'-'+h.id,g:'Hang',base:bid,grip:'bar',n:bn+' · '+h.n,d:bn+' saindo da posição de hang com a barra '+(h.id==='hi'?'no quadril':h.id==='mid'?'no meio da coxa':h.id==='kn'?'na altura do joelho':'abaixo do joelho')+'.',k:ks,err})})});

const GW={psnatch:.4,snatch:.4,ohs:.4,pushup:.17,burpee:.17,pullup:.26};
MOVES.forEach(m=>{m.hq=1;m.gw=GW[m.base||m.id]??(m.grip==='bar'?.25:m.grip==='kb'?.05:m.grip==='ball'?.1:.2)});
T.padrao={html:`<div class="pm-grid">
  <div class="pm-stage"><canvas id="pm-c" role="img" aria-label="Animação do movimento"></canvas>
   <div class="pm-read" id="pm-read"></div></div>
  <div class="pm-side">
   <div class="field"><label for="pm-mv">Movimento</label><select id="pm-mv">${['Básicos','LPO','Hang'].map(g=>`<optgroup label="${g==='Hang'?'LPO · variações de hang':g}">${MOVES.filter(x=>x.g===g).map(x=>`<option value="${x.id}">${x.n}</option>`).join('')}</optgroup>`).join('')}</select></div>
   <p class="muted" id="pm-desc" style="margin:-.3rem 0 .9rem"></p>
   <div class="pm-ctrl"><button class="btn" type="button" id="pm-play">Pausar</button>
    <div class="chips" role="group" aria-label="Velocidade"><button class="chip" type="button" data-pms="1" aria-pressed="true">1×</button><button class="chip" type="button" data-pms=".5">0,5×</button><button class="chip" type="button" data-pms=".25">0,25×</button></div></div>
   <input type="range" id="pm-t" min="0" max="1000" value="0" aria-label="Posição na animação" style="margin:.9rem 0 .2rem">
   <div class="field" style="margin-top:.8rem"><label for="pm-err">Comparar com erro comum</label><select id="pm-err"></select></div>
   <ol class="pm-cues" id="pm-cues"></ol>
   <label class="pm-path"><input type="checkbox" id="pm-path" checked> Mostrar trajetória da barra</label>
   <div class="pm-vis" id="pm-vis-w" hidden>
    <div class="field"><label>Visual</label><div class="chips"><button class="chip" type="button" data-vis="2" aria-pressed="true">Humano 3D (prévia)</button><button class="chip" type="button" data-vis="1" aria-pressed="false">3D simples</button><button class="chip" type="button" data-vis="0" aria-pressed="false">Clássico</button></div></div>
    <div class="field" id="pm-cam-w"><label for="pm-yaw">Câmera</label><div class="chips"><button class="chip" type="button" data-cam="0">Lateral</button><button class="chip" type="button" data-cam="30" aria-pressed="true">3/4</button><button class="chip" type="button" data-cam="85">Frente</button></div>
     <input type="range" id="pm-yaw" min="-90" max="90" value="30" aria-label="Girar a câmera" style="margin-top:.5rem"><span class="hint">Arraste para girar. No Humano 3D, dá para girar e aproximar direto na animação.</span></div>
    <label class="pm-path" id="pm-pts-w"><input type="checkbox" id="pm-pts" checked> Pontos e ângulos das articulações</label>
    <label class="pm-path" id="pm-mus-w"><input type="checkbox" id="pm-mus" checked> Músculos em destaque</label>
   </div>
  </div></div>
  <p class="note">Animação ilustrativa, em vista lateral, para mostrar o padrão do movimento. Ajustes de técnica individuais dependem da avaliação de um profissional.</p>`,
 init(el){
  const cv=byId('pm-c'),ctx=cv.getContext('2d');
  let hq=2,box=null,showPts=true,showMus=true,human=null,humanState='',mv=MOVES[0],err=-1,ks=[],ghost=null,dur=1,t=0,speed=1,playing=true,last=0,path=[],raf=0;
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
    byId('pm-vis-w').hidden=!mv.hq;box=mv.hq?(fit=frameBox()):null;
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

  /* ===== visual 3D (prévia no power clean) =====
     O movimento continua calculado em vista lateral (x, y). Para cada articulação
     criamos o lado direito e o esquerdo (profundidade z) e projetamos com uma câmera
     que gira em volta do atleta. As partes são desenhadas da mais distante para a mais próxima. */
  const SKIN='#E8DFD0',SKIN_F='#A79E92',SHIRT='#5B5B66',SHIRT_F='#43434C',SHORTS='#44444E',SHORTS_F='#33333B',SHOE='#16161A',GLOW='rgba(242,179,35,.22)';
  const MUSN={quad:'Quadríceps',glute:'Glúteos',ham:'Posteriores de coxa',calf:'Panturrilhas',back:'Lombar e eretores',trap:'Trapézio',delt:'Ombros'};
  const ZW={hip:.085,knee:.095,ank:.105,toe:.125,heel:.1,sh:.18,el:.22,wr:.25,grip:.25};
  const BAR={half:.64,plateIn:.45,plateOut:.52,collar:.44};
  let cam={yaw:30,pitch:7},fit=null;
  function P3(q,v){ // projeta [x,y,z] na tela
    const th=cam.yaw*D2R,ph=cam.pitch*D2R;
    const x1=q[0]*Math.cos(th)+q[2]*Math.sin(th),z1=-q[0]*Math.sin(th)+q[2]*Math.cos(th);
    const y1=q[1]*Math.cos(ph)-z1*Math.sin(ph),z2=q[1]*Math.sin(ph)+z1*Math.cos(ph),s=5/(5-z2);
    return v?[v.ox+x1*s*v.sc,v.oy-y1*s*v.sc,z2,s]:[x1*s,y1*s,z2,s];
  }
  function skel(p){ // esqueleto 3D a partir da pose lateral
    const J=pmFK(p),dy=p.dy||0,A=(q,z)=>[q[0],q[1]+dy,z],o={};
    [[1,'R'],[-1,'L']].forEach(([s,n])=>{
      const leg=s>0?['K','A','toe','heel']:['K2','A2','toe2','heel2'];
      o['H'+n]=A(J.H,s*ZW.hip);o['K'+n]=A(J[leg[0]],s*ZW.knee);o['A'+n]=A(J[leg[1]],s*ZW.ank);o['T'+n]=A(J[leg[2]],s*ZW.toe);o['Hl'+n]=A(J[leg[3]],s*ZW.heel);
      const gw=mv.gw??.25;o['S'+n]=A(J.S,s*ZW.sh);o['E'+n]=A(J.E,s*Math.max(.14,Math.min(.26,gw*.8+.05)));o['W'+n]=A(J.W,s*Math.max(.045,gw));o['G'+n]=A(J.G,s*Math.max(.045,gw));
    });
    o.hp=p.hp||0;o.fr=p.fr;o.N=A(J.N,0);o.Hd=A(J.Hd,0);o.G=A(J.G,0);o.Hc=A(J.H,0);o.Sc=A(J.S,0);o.J=J;return o;
  }
  function frameBox(){ // enquadramento para o ângulo de câmera atual
    let x0=9,x1=-9,y0=9,y1=-9;const ks0=pmBuild(mv,-1),end=ks0[ks0.length-1].t;
    for(let i=0;i<=60;i++){const {p}=pmAt(ks0,end*i/60),K=skel(p);['HR','HL','SR','SL','Hd','TR','TL','HlR','HlL','WR','WL'].forEach(k=>{const q=P3(K[k]);x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])});
      [-1,1].forEach(s=>{const q=P3([K.G[0],K.G[1]+PM_L.plate,s*BAR.plateOut]),r=P3([K.G[0],K.G[1]-PM_L.plate,s*BAR.plateOut]);x0=Math.min(x0,q[0]-.13,r[0]-.13);x1=Math.max(x1,q[0]+.13);y1=Math.max(y1,q[1]);y0=Math.min(y0,r[1])})}
    [-.9,.9].forEach(x=>[-.6,.6].forEach(z=>{const q=P3([x,0,z]);y0=Math.min(y0,q[1])}));
    const inc=q3=>{const q=P3(q3);x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0]);y0=Math.min(y0,q[1]);y1=Math.max(y1,q[1])};
    if(mv.rig==='pull')[-.5,.5].forEach(z=>inc([0,1.36,z]));
    if(mv.rig==='target')[-.5,.5].forEach(z=>inc([.6,1.85,z]));
    if(mv.rig==='box')[[.35,.34,-.3],[.8,.34,.3],[.8,0,.3],[.35,0,-.3]].forEach(inc);
    if(mv.grip==='ball'){for(let i=0;i<=30;i++){const {p}=pmAt(ks0,end*i/30);inc([p.bx,p.by+.08,0])}}
    return {x0:x0-.08,x1:x1+.08,y0:y0-.02,y1:y1+.1};
  }
  function viewHQ(){const b=fit,sc=Math.min(W/(b.x1-b.x0),(Hh-28)/(b.y1-b.y0));return {sc,ox:(W-(b.x1-b.x0)*sc)/2-b.x0*sc,oy:Hh-14+b.y0*sc}}
  function cap2(a,b,ra,rb,col){ // segmento afinando, já em coordenadas de tela
    const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy)||1,nx=-dy/L,ny=dx/L;
    ctx.fillStyle=col;ctx.beginPath();ctx.moveTo(a[0]+nx*ra,a[1]+ny*ra);ctx.lineTo(b[0]+nx*rb,b[1]+ny*rb);ctx.lineTo(b[0]-nx*rb,b[1]-ny*rb);ctx.lineTo(a[0]-nx*ra,a[1]-ny*ra);ctx.closePath();ctx.fill();
    ctx.beginPath();ctx.arc(a[0],a[1],ra,0,7);ctx.fill();ctx.beginPath();ctx.arc(b[0],b[1],rb,0,7);ctx.fill();
  }
  const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
  function limb(parts,A,B,ra,rb,col,v,glow){const a=P3(A,v),b=P3(B,v);parts.push({z:(a[2]+b[2])/2,draw:()=>{cap2(a,b,ra*v.sc*a[3],rb*v.sc*b[3],col);if(glow){ctx.save();ctx.globalCompositeOperation='lighter';ctx.shadowColor='rgba(242,179,35,.6)';ctx.shadowBlur=10;cap2(a,b,ra*.5*v.sc*a[3],rb*.5*v.sc*b[3],GLOW);ctx.restore()}}})}
  function disc(parts,c,R,thick,v,face,edge,rim){ // anilha: disco no plano x-y, eixo da barra em z
    const pts=(z)=>{const a=[];for(let i=0;i<40;i++){const t=i/40*Math.PI*2;a.push(P3([c[0]+Math.cos(t)*R,c[1]+Math.sin(t)*R,z],v))}return a};
    const back=pts(c[2]-thick/2),front=pts(c[2]+thick/2),cz=P3(c,v)[2];
    parts.push({z:cz,draw:()=>{
      ctx.save();if(Math.abs(cam.yaw)<20&&c[2]>0)ctx.globalAlpha=.55; /* na vista lateral, a anilha da frente fica translúcida para mostrar o atleta */
      const near=P3([c[0],c[1],c[2]+thick/2],v)[2]>P3([c[0],c[1],c[2]-thick/2],v)[2]?front:back,far=near===front?back:front;
      ctx.fillStyle=edge;ctx.beginPath();far.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.closePath();ctx.fill();
      for(let i=0;i<40;i++){const a=far[i],b=far[(i+1)%40],c2=near[(i+1)%40],d=near[i];ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.lineTo(c2[0],c2[1]);ctx.lineTo(d[0],d[1]);ctx.closePath();ctx.fill()}
      ctx.fillStyle=face;ctx.beginPath();near.forEach((q,i)=>i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]));ctx.closePath();ctx.fill();
      if(rim){ctx.strokeStyle=rim;ctx.lineWidth=Math.max(2,R*.11*v.sc);ctx.beginPath();near.forEach((q,i)=>{const k=[q[0]+(P3([c[0],c[1],near===front?c[2]+thick/2:c[2]-thick/2],v)[0]-q[0])*.07,q[1]+(P3([c[0],c[1],near===front?c[2]+thick/2:c[2]-thick/2],v)[1]-q[1])*.07];i?ctx.lineTo(...k):ctx.moveTo(...k)});ctx.closePath();ctx.stroke()}
      const hub=P3([c[0],c[1],near===front?c[2]+thick/2:c[2]-thick/2],v);ctx.fillStyle='#9A9AA0';ctx.beginPath();ctx.ellipse(hub[0],hub[1],R*.17*v.sc*hub[3]*Math.max(.25,Math.abs(Math.cos(cam.yaw*D2R))),R*.17*v.sc*hub[3],0,0,7);ctx.fill();ctx.restore();
    }});
  }
  function barParts(parts,K,v,ghost){
    const G=K.G,seg=(z0,z1,r,col)=>limb(parts,[G[0],G[1],z0],[G[0],G[1],z1],r,r,col,v);
    if(ghost){seg(-BAR.half,BAR.half,.008,'rgba(244,243,238,.2)');return}
    const steel='#C9C9CE',sleeve='#E4E4E8';
    seg(-BAR.collar,-.25,.012,steel);seg(-.25,.25,.012,steel);seg(.25,BAR.collar,.012,steel);
    seg(-BAR.half,-BAR.collar,.02,sleeve);seg(BAR.collar,BAR.half,.02,sleeve);
    [-1,1].forEach(s=>{disc(parts,[G[0],G[1],s*.49],PM_L.plate,.06,v,'#1A1A1E','#0C0C0F','#F2B323');limb(parts,[G[0],G[1],s*(BAR.collar-.005)],[G[0],G[1],s*(BAR.collar+.012)],.03,.03,'#77777D',v)});
  }
  function athleteParts(parts,K,v,o){
    const g=o.ghost,e=o.err,mus=o.mus||[],has=k=>!g&&mus.includes(k);
    const C=(near,far)=>g?'rgba(244,243,238,.13)':e?(near?'#F2B2AA':'#9B5F59'):(near?near:far);
    [['R',1],['L',0]].forEach(([n,near])=>{
      const lit=k=>near&&has(k),sk=C(near?SKIN:0,SKIN_F),sh=C(near?SHIRT:0,SHIRT_F),so=C(near?SHORTS:0,SHORTS_F),shoe=g?'rgba(244,243,238,.1)':SHOE;
      limb(parts,K['H'+n],K['K'+n],.06,.044,sk,v,lit('quad')||lit('ham'));
      limb(parts,K['H'+n],mix(K['H'+n],K['K'+n],.38),.062,.052,so,v);
      limb(parts,K['K'+n],K['A'+n],.043,.03,sk,v,lit('calf'));
      limb(parts,K['Hl'+n],K['T'+n],.03,.022,shoe,v);
      limb(parts,K['S'+n],K['E'+n],.042,.033,sh,v,lit('delt'));
      limb(parts,K['E'+n],K['W'+n],.031,.025,sk,v);
      limb(parts,K['W'+n],K['G'+n],.028,.026,sk,v);
    });
    // tronco: quadrilátero entre quadris e ombros
    const q=[K.HL,K.HR,K.SR,K.SL].map(x=>P3(x,v)),zt=q.reduce((a,b)=>a+b[2],0)/4,col=C(SHIRT,SHIRT),so=C(SHORTS,SHORTS);
    parts.push({z:zt-.02,draw:()=>{ctx.fillStyle=col;ctx.strokeStyle=col;ctx.lineJoin='round';ctx.lineWidth=.09*v.sc*q[0][3];ctx.beginPath();q.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();ctx.fill();ctx.stroke();
      const h=[mix(K.HL,K.SL,.22),mix(K.HR,K.SR,.22)].map(x=>P3(x,v));ctx.fillStyle=so;ctx.strokeStyle=so;ctx.lineWidth=.08*v.sc*q[0][3];ctx.beginPath();ctx.moveTo(q[0][0],q[0][1]);ctx.lineTo(q[1][0],q[1][1]);ctx.lineTo(h[1][0],h[1][1]);ctx.lineTo(h[0][0],h[0][1]);ctx.closePath();ctx.fill();ctx.stroke();
      if(!g&&(has('back')||has('trap')||has('glute'))){ctx.save();ctx.globalCompositeOperation='lighter';ctx.shadowColor='rgba(242,179,35,.6)';ctx.shadowBlur=10;ctx.fillStyle=GLOW;
        const spot=(a,b,t,r)=>{const m=P3(mix(a,b,t),v);ctx.beginPath();ctx.arc(m[0],m[1],r*v.sc*m[3],0,7);ctx.fill()};
        if(has('back'))spot(K.Hc,K.Sc,.35,.045);if(has('trap'))spot(K.Hc,K.Sc,.92,.04);if(has('glute'))spot(K.Hc,K.Sc,.02,.05);ctx.restore()}}});
    limb(parts,K.Sc,K.N,.032,.03,C(SKIN,SKIN),v);
    const hd=P3(K.Hd,v);parts.push({z:hd[2]+.01,draw:()=>{const r=.07*v.sc*hd[3];ctx.fillStyle=C(SKIN,SKIN);ctx.beginPath();ctx.arc(hd[0],hd[1],r,0,7);ctx.fill();
      if(!g){const J=K.J,up=[J.S[0]-J.H[0],J.S[1]-J.H[1]],L=Math.hypot(...up),b=P3([K.Hd[0]-up[1]/L*.06+up[0]/L*.05,K.Hd[1]+up[0]/L*.06+up[1]/L*.05,0],v),ang=Math.atan2(b[1]-hd[1],b[0]-hd[0]);
        ctx.strokeStyle=e?'#3A1F1D':'#1A1714';ctx.lineWidth=r*.45;ctx.lineCap='round';ctx.beginPath();ctx.arc(hd[0],hd[1],r*.85,ang-1.1,ang+1.1);ctx.stroke()}}});
  }
  function jointMarks(K,v,hl,col){ // pontos de articulação do lado de perto + ângulos
    const pts={ankle:K.AR,knee:K.KR,hip:K.HR,shoulder:K.SR,elbow:K.ER,wrist:K.WR};
    Object.entries(pts).forEach(([n,q])=>{const p=P3(q,v),on=hl.includes(n);ctx.fillStyle=on?col:'#F4F3EE';ctx.strokeStyle='#0B0B0D';ctx.lineWidth=2;ctx.beginPath();ctx.arc(p[0],p[1],(on?6:3.8),0,7);ctx.fill();ctx.stroke()});
    const a=pmAngles(K.J);
    const arc=(J,A,B,val,show)=>{if(!show)return;const j=P3(J,v),pa=P3(A,v),pb=P3(B,v);let a1=Math.atan2(pa[1]-j[1],pa[0]-j[0]),a2=Math.atan2(pb[1]-j[1],pb[0]-j[0]);let d=a2-a1;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;
      ctx.strokeStyle='rgba(242,179,35,.9)';ctx.lineWidth=2;ctx.beginPath();ctx.arc(j[0],j[1],24,a1,a1+d,d<0);ctx.stroke();
      const m=a1+d/2,lx=j[0]+Math.cos(m)*42,ly=j[1]+Math.sin(m)*42;ctx.font='700 13px Barlow, sans-serif';const txt=Math.round(val)+'°',w=ctx.measureText(txt).width;
      ctx.fillStyle='rgba(11,11,13,.8)';ctx.fillRect(lx-w/2-4,ly-9,w+8,18);ctx.fillStyle='#F2B323';ctx.fillText(txt,lx-w/2,ly+5)};
    arc(K.KR,K.HR,K.AR,a.joelho,true);arc(K.HR,K.SR,K.KR,a.quadril,true);arc(K.ER,K.SR,K.WR,a.cotovelo,hl.includes('elbow'));
  }
  function drawHQ(cur,G){
    const v=viewHQ(),c=ctx;
    c.clearRect(0,0,W,Hh);const bg=c.createLinearGradient(0,0,0,Hh);bg.addColorStop(0,'#0E0E12');bg.addColorStop(1,'#050506');c.fillStyle=bg;c.fillRect(0,0,W,Hh);
    // plataforma
    const quad=(x0,x1,z0,z1,col)=>{const q=[[x0,0,z0],[x1,0,z0],[x1,0,z1],[x0,0,z1]].map(p=>P3(p,v));c.fillStyle=col;c.beginPath();q.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fill()};
    quad(-.95,.95,-.95,.95,'#1A1A1E');quad(-.5,.5,-.95,.95,'#3A2A18');
    c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=1;for(let i=-4;i<=4;i++){const a=P3([-.5,0,i*.2],v),b=P3([.5,0,i*.2],v);c.beginPath();c.moveTo(a[0],a[1]);c.lineTo(b[0],b[1]);c.stroke()}
    const K=skel(cur.p);
    const face=(pts,col)=>{const q=pts.map(p=>P3(p,v));c.fillStyle=col;c.beginPath();q.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.closePath();c.fill()};
    if(mv.rig==='box'){const X0=.35,X1=.8,Y=.34,Z=.3;face([[X0,0,Z],[X1,0,Z],[X1,Y,Z],[X0,Y,Z]],'#2C2C33');face([[X0,0,-Z],[X0,0,Z],[X0,Y,Z],[X0,Y,-Z]],'#24242A');face([[X0,Y,-Z],[X1,Y,-Z],[X1,Y,Z],[X0,Y,Z]],'#3A3A43')}
    if(mv.rig==='target'){face([[.6,0,-.6],[.6,0,.6],[.6,1.9,.6],[.6,1.9,-.6]],'#1C1C22');[[1.71,'#F2B323'],[1.54,'#8A6A1C']].forEach(([y,col])=>face([[.59,y-.012,-.16],[.59,y-.012,.16],[.59,y+.012,.16],[.59,y+.012,-.16]],col))}
    // sombras
    const sh=(x,z,rx,rz,al)=>{const ctr=P3([x,0,z],v),px=P3([x+rx,0,z],v),pz=P3([x,0,z+rz],v);c.fillStyle=`rgba(0,0,0,${al})`;c.beginPath();c.ellipse(ctr[0],ctr[1],Math.hypot(px[0]-ctr[0],px[1]-ctr[1])+Math.hypot(pz[0]-ctr[0],pz[1]-ctr[1])*.6,Math.max(3,Math.abs(pz[1]-ctr[1])+4),0,0,7);c.fill()};
    sh(K.Hc[0]*.5+K.J.A[0]*.5,0,.22,.2,.5);if(mv.grip==='bar'){const bh=K.G[1]-PM_L.plate;sh(K.G[0],0,.1,.55,Math.max(.12,.45-bh*.3))}
    // trajetória da barra
    if(path.length&&byId('pm-path').checked){c.strokeStyle='rgba(242,179,35,.55)';c.lineWidth=2;c.setLineDash([2,6]);c.beginPath();path.forEach((q,i)=>{const s=P3([q[0],q[1],BAR.plateOut+.04],v);i?c.lineTo(s[0],s[1]):c.moveTo(s[0],s[1])});c.stroke();c.setLineDash([])}
    if(G){const parts=[],KG=skel(G.p);athleteParts(parts,KG,v,{ghost:1});if(mv.grip==='bar')barParts(parts,KG,v,1);parts.sort((a,b)=>a.z-b.z).forEach(p=>p.draw())}
    const k=ks[cur.i],mus=k.mus&&k.mus.length?k.mus:(ks.slice(0,cur.i+1).reverse().find(x=>x.mus&&x.mus.length)||{}).mus||[];
    const parts=[];athleteParts(parts,K,v,{err:err>=0,mus:showMus?mus:[]});if(mv.grip==='bar')barParts(parts,K,v,0);
    if(mv.rig==='pull'){limb(parts,[0,1.3,-.5],[0,1.3,.5],.016,.016,'#C9C9CE',v);[-.5,.5].forEach(z=>limb(parts,[0,0,z],[0,1.3,z],.022,.022,'#55555C',v))}
    const sphere=(q,r,col)=>{const p=P3(q,v);parts.push({z:p[2]+.02,draw:()=>{const g=c.createRadialGradient(p[0]-r*v.sc*p[3]*.35,p[1]-r*v.sc*p[3]*.35,1,p[0],p[1],r*v.sc*p[3]);g.addColorStop(0,col[0]);g.addColorStop(1,col[1]);c.fillStyle=g;c.beginPath();c.arc(p[0],p[1],r*v.sc*p[3],0,7);c.fill()}})};
    if(mv.grip==='kb'){sphere([K.G[0],K.G[1]-.075,0],.065,['#5A5A63','#18181C']);limb(parts,[K.G[0],K.G[1],-.045],[K.G[0],K.G[1],.045],.012,.012,'#2A2A30',v)}
    if(mv.grip==='ball')sphere([cur.p.bx,cur.p.by,0],.075,['#FFD36A','#B07E10']);
    parts.sort((a,b)=>a.z-b.z).forEach(p=>p.draw());
    if(showPts)jointMarks(K,v,k.hl,err>=0?(css('--bad')||'#E5534B'):'#F2B323');
    if(showMus&&mus.length){c.font='600 13px Barlow, sans-serif';c.fillStyle='rgba(242,179,35,.95)';c.fillText('Trabalhando agora: '+mus.map(x=>MUSN[x]).join(', '),14,22)}
    return K.J;
  }
  function ensureHuman(){if(humanState)return;humanState='loading';loadThree().then(()=>{try{human=makeHuman(cv.parentNode);humanState='ready'}catch(e){humanState='fail'}}).catch(()=>{humanState='fail'})}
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
    const cur=pmAt(ks,t);let G=null,J;
    const useH=mv.hq&&hq===2&&human&&humanState==='ready';
    if(human){human.wrap.hidden=!useH}cv.style.visibility=useH?'hidden':'visible';
    if(useH){const k=ks[cur.i],mus=k.mus&&k.mus.length?k.mus:(ks.slice(0,cur.i+1).reverse().find(x=>x.mus&&x.mus.length)||{}).mus||[];
      if(human.kind!==mv.id)human.setKind(mv);human.resize(W,Hh);human.render(skel(cur.p),{t,dur,key:mv.id+'|'+err,sampler:tt=>skel(pmAt(ks,tt).p),ball:mv.grip==='ball'?[cur.p.bx,cur.p.by]:null,err:err>=0,mus:showMus?mus:[],musTxt:showMus&&mus.length?'Trabalhando agora: '+mus.map(x=>MUSN[x]).join(', '):'',hl:k.hl,col:err>=0?bad:acc,showPts,ghostK:ghost?skel(pmAt(ghost,t).p):null,path:byId('pm-path').checked?path:null});
      J=pmFK(cur.p)}
    else if(mv.hq&&hq&&box){if(hq===2)ensureHuman();J=drawHQ(cur,ghost?pmAt(ghost,t):null);
      if(hq===2&&humanState!=='ready'){c.font='600 13px Barlow, sans-serif';c.fillStyle='#F4F3EE';c.fillText(humanState==='fail'?'Não foi possível carregar o humano 3D neste aparelho. Mostrando a versão 3D simples.':'Carregando o humano 3D…',14,Hh-14)}}else{
    if(ghost){G=pmAt(ghost,t);c.globalAlpha=.22;drawFig(G.p,v,{color:fg,far:fg,ghost:1});c.globalAlpha=1}
    J=drawFig(cur.p,v,{color:err>=0?'#F2A49C':fg,far:err>=0?'#8E5550':'#6E6D68'});
    if(mv.grip==='ball'){const b=[cur.p.bx,cur.p.by];c.fillStyle=acc;c.beginPath();c.arc(v.X(b[0]),v.Y(b[1]),v.sc*.07,0,7);c.fill()}
    const k=ks[cur.i];hlDots(J,cur.p,v,k.hl,err>=0?bad:acc);}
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
  const camUI=()=>{['pm-cam-w','pm-pts-w','pm-mus-w'].forEach(id=>byId(id).hidden=!hq);el.querySelectorAll('[data-cam]').forEach(x=>x.setAttribute('aria-pressed',+x.dataset.cam===cam.yaw))};
  const setYaw=y=>{cam.yaw=y;byId('pm-yaw').value=y;if(mv.hq)fit=frameBox();if(human)human.setYaw(y);camUI()};
  el.querySelectorAll('[data-vis]').forEach(b=>b.onclick=()=>{hq=+b.dataset.vis;el.querySelectorAll('[data-vis]').forEach(x=>x.setAttribute('aria-pressed',x===b));camUI()});
  el.querySelectorAll('[data-cam]').forEach(b=>b.onclick=()=>setYaw(+b.dataset.cam));
  byId('pm-yaw').oninput=()=>setYaw(+byId('pm-yaw').value);
  byId('pm-pts').onchange=()=>{showPts=byId('pm-pts').checked};byId('pm-mus').onchange=()=>{showMus=byId('pm-mus').checked};
  window.addEventListener('resize',resize);
  this.refresh=()=>{resize();start()};
  load();resize();start();
 }};
window.DMpm={MOVES,pmBuild,pmAt,pmFK,pmAngles};window.DMpmSolve=pmSolve;
