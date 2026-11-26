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
  /* ---------- corpo humano: malha base do MakeHuman (CC0) deformada pelo esqueleto do app ---------- */
  const SKIN_HEX='#C8976F',SKIN_OK=lin(SKIN_HEX),SKIN_ERR=lin('#E0907E');
  const REG=[SKIN_HEX,'#2C2C34','#1B1B20','#151517','#F2B323','#16110D','#ECE8E0','#2A1B12'].map(lin);
  const HB=(()=>{
    const raw=atob(HM_B64),u8=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)u8[i]=raw.charCodeAt(i);
    const {nv,nt,lo,hi,bones,rest}=HM_META;let o=0;const take=n=>{const b=u8.buffer.slice(o,o+n);o+=n;return b};
    const q=new Uint16Array(take(nv*6)),ix=new Uint16Array(take(nt*6)),si=new Uint8Array(take(nv*4)),sw=new Uint8Array(take(nv*4)),rg=new Uint8Array(take(nv));
    const BI={};bones.forEach((b,i)=>BI[b]=i);
    const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),bl=b=>dist(rest[b][0],rest[b][1]);
    const s0=(PM_L.t+PM_L.s+PM_L.r)/(bl('thighL')+bl('shinL')+bl('torso'));
    const pos=new Float32Array(nv*3);for(let i=0;i<nv*3;i++){const a=i%3;pos[i]=(lo[a]+q[i]/65535*(hi[a]-lo[a]))*s0}
    const R={};bones.forEach(b=>R[b]=rest[b].map(p=>new T3.Vector3(p[0]*s0,p[1]*s0,p[2]*s0)));
    const wts=new Float32Array(nv*4),idx=new Float32Array(nv*4);
    for(let v=0;v<nv;v++){let s=0;for(let j=0;j<4;j++)s+=sw[v*4+j];for(let j=0;j<4;j++){wts[v*4+j]=s?sw[v*4+j]/s:(j?0:1);idx[v*4+j]=si[v*4+j]}}
    // grupo muscular de cada vértice (para o destaque "trabalhando agora")
    const mg=new Uint8Array(nv),MG={quad:1,ham:2,calf:3,glute:4,back:5,trap:6,delt:7};
    const tH=R.torso[0],tS=R.torso[1],tl=tS.y-tH.y;
    for(let v=0;v<nv;v++){const x=pos[v*3],y=pos[v*3+1],z=pos[v*3+2];let best=0,bw=0;for(let j=0;j<4;j++)if(wts[v*4+j]>bw){bw=wts[v*4+j];best=idx[v*4+j]}
      const b=bones[best],k=b.replace(/[LR]$/,'');
      const along=(bn)=>{const [h,t]=R[bn],d=t.clone().sub(h),L=d.length();d.normalize();const p=new T3.Vector3(x,y,z).sub(h),u=p.dot(d);const perp=p.sub(d.clone().multiplyScalar(u));return {u:u/L,front:perp.x}};
      if(k==='thigh'){const a=along(b);mg[v]=a.front>0?1:(a.u<.18?4:2)}
      else if(k==='shin'){const a=along(b);if(a.front<0&&a.u<.75)mg[v]=3}
      else if(k==='torso'){const back=x<tH.x-.01;if(y<tH.y+.2*tl&&x<tH.x-.03)mg[v]=4;else if(back&&y>tS.y-.18*tl)mg[v]=6;else if(back&&Math.abs(z)<.07&&y<tS.y-.25*tl)mg[v]=5}
      else if(k==='neck'&&x<R.neck[0].x)mg[v]=6;
      else if(k==='clav'){mg[v]=Math.abs(z)>.075?7:(x<tS.x?6:0)}
      else if(k==='uarm'&&along(b).u<.4)mg[v]=7}
    const geo=new T3.BufferGeometry();geo.setAttribute('position',new T3.BufferAttribute(pos,3));geo.setIndex(new T3.BufferAttribute(ix,1));
    geo.setAttribute('skinIndex',new T3.BufferAttribute(idx,4));geo.setAttribute('skinWeight',new T3.BufferAttribute(wts,4));
    const col=new Float32Array(nv*3);geo.setAttribute('color',new T3.BufferAttribute(col,3));geo.computeVertexNormals();
    return {geo,col,rg,mg,MG,R,BI,bones,nv,s0};
  })();
  const bodyMat=new T3.MeshStandardMaterial({vertexColors:true,skinning:true,roughness:.6,metalness:0});
  const boneObjs=HB.bones.map(()=>{const b=new T3.Bone();b.matrixAutoUpdate=false;return b});
  const skeleton=new T3.Skeleton(boneObjs,HB.bones.map(()=>new T3.Matrix4()));
  const body=new T3.SkinnedMesh(HB.geo,bodyMat);body.bind(skeleton,new T3.Matrix4());body.frustumCulled=false;body.castShadow=true;body.receiveShadow=true;scene.add(body);
  let colKey='';
  function paint(err,mus){const key=(err?1:0)+mus.join();if(key===colKey)return;colKey=key;const glow=lin('#F2B323'),on=new Set(mus.map(m=>HB.MG[m]));
    for(let v=0;v<HB.nv;v++){const r=HB.rg[v];let c=r===0?(err?SKIN_ERR:SKIN_OK):REG[r];if(r<3&&on.has(HB.mg[v]))c=c.clone().lerp(glow,.42);HB.col[v*3]=c.r;HB.col[v*3+1]=c.g;HB.col[v*3+2]=c.b}
    HB.geo.attributes.color.needsUpdate=true}
  // pose: cada osso vira uma matriz (repouso → posição atual), com o comprimento ajustado ao esqueleto do app
  const HUM=window.DM_HUM=Object.assign({pro:0,proN:0,curl:1.5,relax:.25,curlSign:-1},window.DM_HUM||{});
  const ZA=new T3.Vector3(0,0,1),XA=new T3.Vector3(1,0,0);
  const tmpM=new T3.Matrix4();
  function frame(dir,ref,tw){const y=dir.clone().normalize();let x=ref?ref.clone():new T3.Vector3().crossVectors(ZA,y);x.sub(y.clone().multiplyScalar(x.dot(y)));if(x.lengthSq()<1e-8)x.set(1,0,0);x.normalize();
    let z=new T3.Vector3().crossVectors(x,y);if(tw){const c=Math.cos(tw),s=Math.sin(tw),x2=x.clone().multiplyScalar(c).add(z.clone().multiplyScalar(s));z=z.multiplyScalar(c).sub(x.clone().multiplyScalar(s));x=x2}
    return new T3.Matrix4().makeBasis(x,y,z)}
  const RESTF={};HB.bones.forEach(b=>{const [h,t]=HB.R[b];const k=b.replace(/[LR]$/,'');RESTF[b]=frame(t.clone().sub(h),k==='torso'?XA:k==='clav'?XA:null).invert()});
  function boneM(b,head,dir,len,ref,tw){const [h,t]=HB.R[b],k=len/h.distanceTo(t);const F=frame(dir,ref,tw);
    return new T3.Matrix4().makeTranslation(head.x,head.y,head.z).multiply(F).multiply(new T3.Matrix4().makeScale(1,k,1)).multiply(RESTF[b]).multiply(new T3.Matrix4().makeTranslation(-h.x,-h.y,-h.z))}
  const app=(M,p)=>p.clone().applyMatrix4(M);
  const rot=(axis,ang,pivot)=>new T3.Matrix4().makeTranslation(pivot.x,pivot.y,pivot.z).multiply(new T3.Matrix4().makeRotationAxis(axis,ang)).multiply(new T3.Matrix4().makeTranslation(-pivot.x,-pivot.y,-pivot.z));
  function poseBody(K){
    const Mx={},R=HB.R,v3=a=>new T3.Vector3(a[0],a[1],a[2]);
    const Hc=v3(K.Hc),tdir=v3(K.Sc).sub(Hc),LT=tdir.length();tdir.normalize();
    const tfront=new T3.Vector3().crossVectors(tdir,ZA);
    Mx.torso=boneM('torso',Hc,tdir,PM_L.r,tfront);
    const Q=frame(tdir,tfront).multiply(RESTF.torso);
    const tlat=new T3.Vector3().crossVectors(tfront,tdir).normalize(),phi=(K.hp||0)*Math.PI/180;
    const piv=(ang,pt,rp)=>new T3.Matrix4().makeTranslation(pt.x,pt.y,pt.z).multiply(new T3.Matrix4().makeRotationAxis(tlat,ang)).multiply(Q).multiply(new T3.Matrix4().makeTranslation(-rp.x,-rp.y,-rp.z));
    Mx.neck=piv(phi*.5,app(Mx.torso,R.neck[0]),R.neck[0]);Mx.head=piv(phi,app(Mx.neck,R.head[0]),R.head[0]);
    const sg=LT-PM_L.r,grip=kind.grip,pull=kind.rig==='pull';
    ['R','L'].forEach(n=>{const sgn=n==='R'?1:-1;
      // ombro e braço
      const cH=app(Mx.torso,R['clav'+n][0]),S=app(Mx.torso,R['clav'+n][1]).add(tdir.clone().multiplyScalar(sg));
      Mx['clav'+n]=boneM('clav'+n,cH,S.clone().sub(cH),cH.distanceTo(S),tfront);
      const Sz=Math.abs(S.z);let Wz=grip==='kb'?.05:grip==='ball'?.1:Math.max(Sz+.02,(kind.gw??.25)*.65);
      const W=v3(K['W'+n]);W.z=sgn*Wz;const G=v3(K['G'+n]);G.z=sgn*Wz;const E=v3(K['E'+n]);E.z=sgn*((Sz+Wz)/2+.025);
      K['S'+n]=[S.x,S.y,S.z];K['E'+n]=[E.x,E.y,E.z];K['W'+n]=[W.x,W.y,W.z];
      Mx['uarm'+n]=boneM('uarm'+n,S,E.clone().sub(S),S.distanceTo(E));
      const fd=W.clone().sub(E),fl=E.distanceTo(W),tw=sgn*(grip?HUM.pro:HUM.proN);
      Mx['farm'+n]=boneM('farm'+n,E,fd,fl);Mx['ftw'+n]=boneM('ftw'+n,E,fd,fl,null,tw*.5);
      const ground=G.y<.035&&!grip&&!pull,rack=grip&&fd.y>.35*fl&&G.y<S.y+.09&&E.x>S.x;
      const hd=ground?new T3.Vector3(1,0,0):rack?S.clone().sub(W).setY(0).normalize().multiplyScalar(.9).add(new T3.Vector3(0,.35,0)):G.clone().sub(W);
      Mx['hand'+n]=boneM('hand'+n,W,hd,R['hand'+n][0].distanceTo(R['hand'+n][1]),ground?new T3.Vector3(0,1,0):null,ground?0:tw);
      const hT=app(Mx['hand'+n],R['hand'+n][1]),curl=rack?HUM.curl*.8:(grip||pull)?HUM.curl:ground?0:HUM.relax;
      const HF=frame(hd,ground?new T3.Vector3(0,1,0):null,ground?0:tw),hz=new T3.Vector3().setFromMatrixColumn(HF,2);
      const fdir=hd.clone().normalize().applyAxisAngle(hz,sgn*curl*HUM.curlSign);
      Mx['fing'+n]=boneM('fing'+n,hT,fdir,R['fing'+n][0].distanceTo(R['fing'+n][1]),ground?new T3.Vector3(0,1,0):null,ground?0:tw);
      // perna
      const Hp=app(Mx.torso,R['thigh'+n][0]),dz=Hp.z-K['H'+n][2],Kn=v3(K['K'+n]),A=v3(K['A'+n]),T=v3(K['T'+n]),Hl=v3(K['Hl'+n]);[Kn,A,T,Hl].forEach(p=>p.z+=dz);
      K['H'+n]=[Hp.x,Hp.y,Hp.z];K['K'+n]=[Kn.x,Kn.y,Kn.z];K['A'+n]=[A.x,A.y,A.z];
      Mx['thigh'+n]=boneM('thigh'+n,Hp,Kn.clone().sub(Hp),Hp.distanceTo(Kn));
      Mx['shin'+n]=boneM('shin'+n,Kn,A.clone().sub(Kn),Kn.distanceTo(A));
      const fdv=T.clone().sub(Hl);Mx['foot'+n]=boneM('foot'+n,A,fdv,R['foot'+n][0].distanceTo(R['foot'+n][1]));
      const ball=app(Mx['foot'+n],R['foot'+n][1]),fl2=fdv.clone().normalize();const toe=fl2.y<-.05&&!K.fr?new T3.Vector3(Math.sign(fl2.x)||1,0,0):fl2;
      Mx['toe'+n]=boneM('toe'+n,ball,toe,R['toe'+n][0].distanceTo(R['toe'+n][1]))});
    HB.bones.forEach((b,i)=>{boneObjs[i].matrixWorld.copy(Mx[b])});
  }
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
  function setKind(mv){kind={grip:mv.grip,rig:mv.rig,gw:mv.gw};bar.visible=mv.grip==='bar';kb.visible=mv.grip==='kb';ballM.visible=mv.grip==='ball';boxM.visible=mv.rig==='box';rig.visible=mv.rig==='pull';wall.visible=mv.rig==='target';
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
    poseBody(K);
    bar.position.set(K.G[0],K.G[1],0);kb.position.set(K.G[0],K.G[1],0);if(o.ball)ballM.position.set(o.ball[0],o.ball[1],0);
    paint(o.err,o.mus||[]);
    if(window.DM_CAM){const c=window.DM_CAM;cam.position.set(...c.p);ctl.target.set(...c.t)}
    ctl.update();renderer.render(scene,cam);overlay(K,o);
  }
  const api={wrap,render,resize,setYaw,setKind,kind:null,dispose(){renderer.dispose()}};return api;
}
