/* ================= HUMANO 3D (Three.js) =================
   Corpo humano em 3D movido pelo mesmo esqueleto do Padrão de movimento.
   A biblioteca é carregada só quando a pessoa abre a visão "Humano 3D". */
const THREE_URL='https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js';
const ORBIT_URL='https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/controls/OrbitControls.js';
function loadScript(src){return new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>no(new Error('falha ao carregar '+src));document.head.appendChild(s)})}
let threeP=null;
function loadThree(){if(!threeP)threeP=(window.THREE?Promise.resolve():loadScript(THREE_URL)).then(()=>THREE.OrbitControls?null:loadScript(ORBIT_URL));return threeP}

function makeHuman(stage){
  const T3=THREE,wrap=document.createElement('div');wrap.className='pm-h3';stage.prepend(wrap);
  const renderer=new T3.WebGLRenderer({antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1));renderer.shadowMap.enabled=true;renderer.shadowMap.type=T3.PCFSoftShadowMap;
  renderer.outputEncoding=T3.sRGBEncoding;renderer.toneMapping=T3.ACESFilmicToneMapping;renderer.toneMappingExposure=1.1;
  wrap.appendChild(renderer.domElement);
  const ov=document.createElement('canvas');ov.className='pm-h3-ov';wrap.appendChild(ov);const o2=ov.getContext('2d');
  const scene=new T3.Scene();scene.background=new T3.Color('#0B0B0E').convertSRGBToLinear();scene.fog=new T3.Fog(new T3.Color('#0B0B0E').convertSRGBToLinear(),4,9);
  const cam=new T3.PerspectiveCamera(30,1.3,.05,30);
  const ctl=new T3.OrbitControls(cam,renderer.domElement);ctl.target.set(.05,.62,0);ctl.enablePan=false;ctl.enableDamping=true;ctl.minDistance=1.6;ctl.maxDistance=5;ctl.minPolarAngle=.35;ctl.maxPolarAngle=1.62;
  // luzes
  scene.add(new T3.HemisphereLight(0xfff4e0,0x1a1a22,.55));
  const key=new T3.DirectionalLight(0xffffff,1.15);key.position.set(1.6,3.2,2.2);key.castShadow=true;key.shadow.mapSize.set(1024,1024);
  Object.assign(key.shadow.camera,{left:-1.2,right:1.2,top:1.8,bottom:-.2,near:.5,far:8});key.shadow.bias=-.0006;scene.add(key);
  const rim=new T3.DirectionalLight(0xf2b323,.45);rim.position.set(-2,1.6,-1.5);scene.add(rim);
  const fill=new T3.DirectionalLight(0x9fb4ff,.25);fill.position.set(-1,1,2.5);scene.add(fill);
  // chão e plataforma
  const lin=c=>new T3.Color(c).convertSRGBToLinear(); /* cores da marca em sRGB → espaço linear do 3D */
  const mat=(c,o={})=>new T3.MeshStandardMaterial(Object.assign({roughness:.65,metalness:0},o,{color:lin(c)}));
  const floor=new T3.Mesh(new T3.PlaneGeometry(14,14),mat('#121216',{roughness:.95}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
  const wood=new T3.Mesh(new T3.BoxGeometry(1.05,.03,1.75),mat('#6E4A2A',{roughness:.75}));wood.position.y=.015;wood.receiveShadow=true;scene.add(wood);
  [-1,1].forEach(s=>{const r=new T3.Mesh(new T3.BoxGeometry(.42,.03,1.75),mat('#1E1E23',{roughness:.9}));r.position.set(s*.735,.015,0);r.receiveShadow=true;scene.add(r)});
  // materiais do atleta
  const M={skin:mat('#D9BFA3',{roughness:.55}),thigh:mat('#D9BFA3',{roughness:.55}),shin:mat('#D9BFA3',{roughness:.55}),shirt:mat('#3F3F48',{roughness:.8}),shorts:mat('#26262C',{roughness:.85}),shoe:mat('#111113',{roughness:.5}),sole:mat('#F2B323',{roughness:.5}),hair:mat('#1B1612',{roughness:.9})};
  const SKIN_OK=lin('#D9BFA3'),SKIN_ERR=lin('#E39A8E');
  const lathe=(prof)=>{const pts=prof.map(([r,y])=>new T3.Vector2(r,y));const g=new T3.LatheGeometry(pts,28);g.computeVertexNormals();return g};
  const GEO={
    thigh:lathe([[.001,-.02],[.066,0],[.074,.15],[.07,.5],[.058,.82],[.047,1],[.001,1.03]]),
    shortL:lathe([[.001,-.03],[.078,0],[.081,.2],[.078,.42],[.001,.43]]),
    shin:lathe([[.001,-.02],[.046,0],[.053,.22],[.049,.42],[.036,.75],[.03,1],[.001,1.02]]),
    uarm:lathe([[.001,-.02],[.05,0],[.047,.3],[.041,.75],[.036,1],[.001,1.02]]),
    farm:lathe([[.001,-.02],[.037,0],[.039,.2],[.031,.7],[.026,1],[.001,1.02]]),
    torso:lathe([[.001,-.04],[.12,0],[.122,.12],[.112,.34],[.135,.6],[.158,.82],[.15,.93],[.09,1],[.001,1.02]]),
    neck:lathe([[.001,0],[.045,0],[.042,1],[.001,1]]),
    sphere:new T3.SphereGeometry(1,28,20)
  };
  const parts={},add=(name,geo,m,shadow=true)=>{const me=new T3.Mesh(geo,m);me.castShadow=shadow;me.receiveShadow=true;scene.add(me);parts[name]=me;return me};
  ['R','L'].forEach(n=>{add('thigh'+n,GEO.thigh,M.thigh);add('short'+n,GEO.shortL,M.shorts);add('shin'+n,GEO.shin,M.shin);add('knee'+n,GEO.sphere,M.skin);
    add('foot'+n,GEO.sphere,M.shoe);add('sole'+n,GEO.sphere,M.sole);add('uarm'+n,GEO.uarm,M.shirt);add('sh'+n,GEO.sphere,M.shirt);add('farm'+n,GEO.farm,M.skin);add('elb'+n,GEO.sphere,M.skin);add('hand'+n,GEO.sphere,M.skin)});
  add('torso',GEO.torso,M.shirt);add('pelvis',GEO.sphere,M.shorts);add('neck',GEO.neck,M.skin);add('head',GEO.sphere,M.skin);
  const hairG=new T3.SphereGeometry(1,28,16,0,Math.PI*2,0,1.35);add('hair',hairG,M.hair);
  // barra
  const bar=new T3.Group();scene.add(bar);
  const steel=mat('#C8C8CE',{metalness:.85,roughness:.32}),chrome=mat('#E6E6EA',{metalness:.9,roughness:.2}),rubber=mat('#141417',{roughness:.85}),yellow=mat('#F2B323',{roughness:.45});
  const cylZ=(r,len,m,z)=>{const c=new T3.Mesh(new T3.CylinderGeometry(r,r,len,32),m);c.rotation.x=Math.PI/2;c.position.z=z;c.castShadow=true;bar.add(c);return c};
  cylZ(.0145,.88,steel,0);[-1,1].forEach(s=>{cylZ(.025,.2,chrome,s*.54);cylZ(.034,.025,steel,s*.43);cylZ(.125,.055,rubber,s*.485);
    const ring=new T3.Mesh(new T3.TorusGeometry(.118,.0075,10,48),yellow);ring.position.z=s*(.485+.0285);bar.add(ring);
    const hub=new T3.Mesh(new T3.CylinderGeometry(.03,.03,.06,24),chrome);hub.rotation.x=Math.PI/2;hub.position.z=s*.485;bar.add(hub)});
  // implementos: kettlebell, bola, caixote, barra fixa e alvo do wall ball
  const kb=new T3.Group();scene.add(kb);{const iron=mat('#2A2A30',{metalness:.55,roughness:.45});const body=new T3.Mesh(new T3.SphereGeometry(.068,32,24),iron);body.position.y=-.078;body.castShadow=true;kb.add(body);
    const hd=new T3.Mesh(new T3.TorusGeometry(.045,.011,12,32,Math.PI),iron);hd.rotation.y=Math.PI/2;hd.position.y=-.03;hd.castShadow=true;kb.add(hd)}
  const ballM=new T3.Mesh(new T3.SphereGeometry(.078,32,24),mat('#D99A1E',{roughness:.7}));ballM.castShadow=true;scene.add(ballM);
  const boxM=new T3.Mesh(new T3.BoxGeometry(.45,.34,.6),mat('#2E2E35',{roughness:.6}));boxM.position.set(.575,.17,0);boxM.castShadow=true;boxM.receiveShadow=true;scene.add(boxM);
  const rig=new T3.Group();scene.add(rig);{const st=mat('#3A3A42',{metalness:.4,roughness:.5}),ch=mat('#D0D0D5',{metalness:.85,roughness:.25});
    const pb=new T3.Mesh(new T3.CylinderGeometry(.016,.016,1.1,24),ch);pb.rotation.x=Math.PI/2;pb.position.y=1.3;rig.add(pb);
    [-.55,.55].forEach(z=>{const up=new T3.Mesh(new T3.BoxGeometry(.05,1.36,.05),st);up.position.set(0,.68,z);up.castShadow=true;rig.add(up)})}
  const wall=new T3.Group();scene.add(wall);{const w=new T3.Mesh(new T3.BoxGeometry(.05,2.1,1.4),mat('#1E1E24',{roughness:.9}));w.position.set(.63,1.05,0);w.receiveShadow=true;wall.add(w);
    [[1.71,'#F2B323'],[1.54,'#8A6A1C']].forEach(([y,c])=>{const t=new T3.Mesh(new T3.BoxGeometry(.012,.025,.34),mat(c,{roughness:.5}));t.position.set(.6,y,0);wall.add(t)})}
  let kind={grip:'bar',rig:null},focusY=.62;
  // auxiliares de posicionamento
  const V=a=>new T3.Vector3(a[0],a[1],a[2]),UP=new T3.Vector3(0,1,0);
  function seg(m,A,B,scaleR=1){const a=V(A),b=V(B),d=b.clone().sub(a),L=d.length();m.position.copy(a);m.quaternion.setFromUnitVectors(UP,d.normalize());m.scale.set(scaleR,L,scaleR)}
  function ball(m,P,rx,ry,rz,q){m.position.copy(V(P));m.scale.set(rx,ry,rz);if(q)m.quaternion.copy(q);else m.quaternion.identity()}
  function basis(H,S){const y=V(S).sub(V(H)).normalize(),z=new T3.Vector3(0,0,1);z.sub(y.clone().multiplyScalar(z.dot(y))).normalize();const x=new T3.Vector3().crossVectors(y,z);const mtx=new T3.Matrix4().makeBasis(x,y,z);return new T3.Quaternion().setFromRotationMatrix(mtx)}
  function footQ(Hl,T){const x=V(T).sub(V(Hl)).normalize(),z=new T3.Vector3(0,0,1);z.sub(x.clone().multiplyScalar(z.dot(x))).normalize();const y=new T3.Vector3().crossVectors(z,x);return new T3.Quaternion().setFromRotationMatrix(new T3.Matrix4().makeBasis(x,y,z))}
  let W=0,Hh=0;
  function resize(w,h){if(w===W&&h===Hh)return;W=w;Hh=h;renderer.setSize(w,h);cam.aspect=w/h;cam.updateProjectionMatrix();const dpr=window.devicePixelRatio||1;ov.width=w*dpr;ov.height=h*dpr;ov.style.width=w+'px';ov.style.height=h+'px';o2.setTransform(dpr,0,0,dpr,0,0)}
  function setYaw(deg){yawNow=deg;const d=3.3,a=deg*Math.PI/180;cam.position.set(ctl.target.x+Math.sin(a)*d,ctl.target.y+.32,ctl.target.z+Math.cos(a)*d);ctl.update()}
  let yawNow=30;
  function setKind(mv){kind={grip:mv.grip,rig:mv.rig};bar.visible=mv.grip==='bar';kb.visible=mv.grip==='kb';ballM.visible=mv.grip==='ball';boxM.visible=mv.rig==='box';rig.visible=mv.rig==='pull';wall.visible=mv.rig==='target';
    focusY=mv.rig==='pull'?.8:mv.rig==='target'?.85:mv.id==='pushup'||mv.id==='burpee'?.35:.62;ctl.target.set(mv.rig==='box'?.25:.05,focusY,0);api.kind=mv.id;setYaw(yawNow)}
  setYaw(30);
  const scr=P=>{const v=V(P).project(cam);return [(v.x+1)/2*W,(1-v.y)/2*Hh]};
  function overlay(K,o){
    o2.clearRect(0,0,W,Hh);
    if(o.ghostK){const G=o.ghostK;o2.strokeStyle='rgba(244,243,238,.55)';o2.lineWidth=3;o2.lineCap='round';
      [['HR','KR','AR'],['HL','KL','AL'],['SR','ER','WR'],['SL','EL','WL'],['Hc','Sc','Hd']].forEach(ch=>{o2.beginPath();ch.forEach((k,i)=>{const p=scr(G[k]);i?o2.lineTo(...p):o2.moveTo(...p)});o2.stroke()})}
    if(o.showPts){const pts={ankle:K.AR,knee:K.KR,hip:K.HR,shoulder:K.SR,elbow:K.ER,wrist:K.WR};
      Object.entries(pts).forEach(([n,q])=>{const p=scr(q),on=o.hl.includes(n);o2.fillStyle=on?o.col:'#F4F3EE';o2.strokeStyle='#0B0B0D';o2.lineWidth=2;o2.beginPath();o2.arc(p[0],p[1],on?6.5:4,0,7);o2.fill();o2.stroke()});
      const a=pmAngles(K.J),arc=(J,A,B,val)=>{const j=scr(J),pa=scr(A),pb=scr(B);let a1=Math.atan2(pa[1]-j[1],pa[0]-j[0]),d=Math.atan2(pb[1]-j[1],pb[0]-j[0])-a1;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;
        o2.strokeStyle='rgba(242,179,35,.95)';o2.lineWidth=2.2;o2.beginPath();o2.arc(j[0],j[1],26,a1,a1+d,d<0);o2.stroke();
        const m=a1+d/2,lx=j[0]+Math.cos(m)*46,ly=j[1]+Math.sin(m)*46,t=Math.round(val)+'°';o2.font='700 13px Barlow, sans-serif';const w=o2.measureText(t).width;
        o2.fillStyle='rgba(11,11,13,.82)';o2.fillRect(lx-w/2-5,ly-10,w+10,20);o2.fillStyle='#F2B323';o2.fillText(t,lx-w/2,ly+5)};
      arc(K.KR,K.HR,K.AR,a.joelho);arc(K.HR,K.SR,K.KR,a.quadril);if(o.hl.includes('elbow'))arc(K.ER,K.SR,K.WR,a.cotovelo)}
    if(o.musTxt){o2.font='600 13px Barlow, sans-serif';o2.fillStyle='rgba(242,179,35,.95)';o2.fillText(o.musTxt,14,22)}
    if(o.path&&o.path.length){o2.strokeStyle='rgba(242,179,35,.6)';o2.lineWidth=2;o2.setLineDash([2,6]);o2.beginPath();o.path.forEach((q,i)=>{const p=scr([q[0],q[1],.56]);i?o2.lineTo(...p):o2.moveTo(...p)});o2.stroke();o2.setLineDash([])}
  }
  function render(K,o){
    ['R','L'].forEach(n=>{
      seg(parts['thigh'+n],K['H'+n],K['K'+n]);seg(parts['short'+n],K['H'+n],K['K'+n]);seg(parts['shin'+n],K['K'+n],K['A'+n]);ball(parts['knee'+n],K['K'+n],.047,.047,.047);
      const fq=footQ(K['Hl'+n],K['T'+n]),mid=[(K['Hl'+n][0]+K['T'+n][0])/2,(K['Hl'+n][1]+K['T'+n][1])/2+.015,K['A'+n][2]];
      ball(parts['foot'+n],mid,.11,.042,.046,fq);ball(parts['sole'+n],[mid[0],mid[1]-.028,mid[2]],.111,.011,.047,fq);
      seg(parts['uarm'+n],K['S'+n],K['E'+n]);ball(parts['sh'+n],K['S'+n],.055,.055,.055);seg(parts['farm'+n],K['E'+n],K['W'+n]);ball(parts['elb'+n],K['E'+n],.037,.037,.037);
      ball(parts['hand'+n],K['G'+n],.035,.04,.03);
    });
    const tq=basis(K.Hc,K.Sc),tL=V(K.Sc).sub(V(K.Hc)).length();
    parts.torso.position.copy(V(K.Hc));parts.torso.quaternion.copy(tq);parts.torso.scale.set(.72,tL*1.02,1.12);
    ball(parts.pelvis,K.Hc,.1,.1,.15,tq);
    seg(parts.neck,K.Sc,K.Hd,1);parts.neck.scale.y*=.55;
    ball(parts.head,K.Hd,.088,.104,.082,tq);ball(parts.hair,[K.Hd[0]-.004,K.Hd[1]+.008,K.Hd[2]],.092,.108,.086,tq);
    bar.position.set(K.G[0],K.G[1],0);kb.position.set(K.G[0],K.G[1],0);if(o.ball)ballM.position.set(o.ball[0],o.ball[1],0);
    // músculos em destaque e erro
    const glow=lin('#F2B323'),none=new T3.Color(0,0,0),em=(m,on)=>{m.emissive.copy(on?glow:none);m.emissiveIntensity=on?.16:0};
    const mus=o.mus||[];
    [M.skin,M.thigh,M.shin].forEach(m=>m.color.copy(o.err?SKIN_ERR:SKIN_OK));em(M.thigh,mus.includes('quad')||mus.includes('ham'));em(M.shin,mus.includes('calf'));
    em(M.shorts,mus.includes('glute'));em(M.shirt,mus.includes('back')||mus.includes('trap')||mus.includes('delt'));
    ctl.update();renderer.render(scene,cam);overlay(K,o);
  }
  const api={wrap,render,resize,setYaw,setKind,kind:null,dispose(){renderer.dispose()}};return api;
}
