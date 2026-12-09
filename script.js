'use strict';
const L=2.6,W=1.3,H=0.46,GAP=0.07,LIMIT=10.8,BONUS=20;let TARGET=+(localStorage.getItem('domino.target')||100);
const T=[];for(let a=0;a<7;a++)for(let b=a;b<7;b++)T.push([a,b]);
const PIPS=T.map(t=>t[0]+t[1]);
let NAMES;try{NAMES=JSON.parse(localStorage.getItem('domino.names'))}catch(e){}if(!Array.isArray(NAMES)||NAMES.length!==4)NAMES=['Tú','Rival Este','Compañero','Rival Oeste'];
const $=id=>document.getElementById(id);
let SPEED=1;
const sleep=ms=>new Promise(r=>setTimeout(r,ms*SPEED));
const has=(id,n)=>T[id][0]===n||T[id][1]===n;
const cnt=(h,n,skip)=>{let c=0;for(const x of h)if(x!==skip&&has(x,n))c++;return c};
const pipsOf=h=>{let s=0;for(const x of h)s+=PIPS[x];return s};
function moves(hand,ends){const r=[];if(!ends){for(const id of hand)r.push({id,side:-1});return r}
const[l,rr]=ends;for(const id of hand){const ml=has(id,l),mr=has(id,rr);if(ml)r.push({id,side:0});if(mr&&!(ml&&l===rr))r.push({id,side:1})}return r}
function play(ends,id,side){const[a,b]=T[id];if(side<0)return[a,b];const e=ends.slice(),v=e[side];e[side]=a===v?b:a;return e}
function result(hs,dom){if(dom>=0)return{win:dom%2,pts:pipsOf(hs[(dom+1)%4])+pipsOf(hs[(dom+3)%4])};const t=[pipsOf(hs[0])+pipsOf(hs[2]),pipsOf(hs[1])+pipsOf(hs[3])];if(t[0]===t[1])return{win:-1,pts:0};const w=t[0]<t[1]?0:1;return{win:w,pts:t[1-w]}}
function value(hs,dom,me){const r=result(hs,dom);return r.win<0?0:(r.win===me%2?1:-1)*(r.pts+BONUS)}
const DEF={hw:.25,dw:1.5,kp:1.2,sw:1,kw:.8,nz:1.2};
function canP(h,e){for(const x of h)if(has(x,e[0])||has(x,e[1]))return true;return false}
function choose(p,h,ends,ms,sig,pr,hs){let best=ms[0],bs=-1e9;for(const m of ms){const[a,b]=T[m.id];let s=PIPS[m.id]*pr.hw+(a===b?pr.dw:0);
if(m.side<0)s+=pr.kp*.5*Math.max(cnt(h,a,m.id),cnt(h,b,m.id));else{const lv=ends[m.side]===a?b:a;s+=pr.kp*cnt(h,lv,m.id);if(sig[(p+2)%4]===lv)s+=pr.sw;if(sig[(p+1)%4]===lv||sig[(p+3)%4]===lv)s-=pr.kw}
if(hs&&m.side>=0){const e=play(ends,m.id,m.side);if(!canP(hs[(p+1)%4],e))s+=3;if(canP(hs[(p+2)%4],e))s+=.8}s+=Math.random()*pr.nz;if(s>bs){bs=s;best=m}}return best}
function rollout(hs,ends,turn,sig,prm,me){let passes=0;
while(true){const h=hs[turn],ms=moves(h,ends);if(!ms.length){if(++passes>=4)return value(hs,-1,me);turn=(turn+1)%4;continue}
passes=0;const m=ms.length===1?ms[0]:choose(turn,h,ends,ms,sig,prm[turn],hs);ends=play(ends,m.id,m.side);h.splice(h.indexOf(m.id),1);sig[turn]=ends[m.side<0?0:m.side];
if(!h.length)return value(hs,turn,me);turn=(turn+1)%4}}
const learner={K:'domino.profile.v1',keys:['hands','hO','hY','sO','sY','kO','kY','dO','dY','lN','lH'],
load(){try{this.d=JSON.parse(localStorage.getItem(this.K))}catch(e){}if(!this.d)this.reset(false)},
reset(save=true){this.d={};for(const k of this.keys)this.d[k]=0;if(save)this.save()},
save(){localStorage.setItem(this.K,JSON.stringify(this.d))},
r(y,o){return(this.d[y]+1)/(this.d[o]+2)},
aggr(){return this.r('hY','hO')},sup(){return this.r('sY','sO')},kill(){return this.r('kY','kO')},dbl(){return this.r('dY','dO')},rel(){return this.r('lH','lN')},
role(){if(this.d.sO<3)return'eq';const s=this.sup();return s>.58?'mando':s<.42?'apoyo':'eq'},
endHand(g){const d=this.d;for(const k of this.keys)d[k]*=.97;d.hands++;
const diff=f=>f.some(x=>x)&&f.some(x=>!x);
for(const r of g.log){const p=r.opts.map(o=>PIPS[o.id]);if(Math.max(...p)>Math.min(...p)){d.hO++;if(p[r.ci]===Math.max(...p))d.hY++}
if(r.ps>=0){const f=r.opts.map(o=>o.e.includes(r.ps));if(diff(f)){d.sO++;if(f[r.ci])d.sY++}}
if(r.os>=0&&r.ends&&r.ends.includes(r.os)){const f=r.opts.map(o=>!o.e.includes(r.os));if(diff(f)){d.kO++;if(f[r.ci])d.kY++}}
const f=r.opts.map(o=>T[o.id][0]===T[o.id][1]);if(diff(f)){d.dO++;if(f[r.ci])d.dY++}}
if(g.lead&&g.lead.p===0&&!g.lead.forced){d.lN++;const[a,b]=T[g.lead.id];if(Math.max(cnt(g.init[0],a),cnt(g.init[0],b))>=3)d.lH++}
this.save()}};
class Brain{constructor(s){this.s=s;this.reset()}
reset(){this.void=[0,0,0,0];this.w=[0,1,2,3].map(()=>Array(7).fill(1));this.sig=[-1,-1,-1,-1]}
human(){return this.s===2&&!G.auto}
rel(p){return p===(this.s+2)%4&&this.human()?learner.rel():.5}
see(p,id,side,before,after){this.sig[p]=after[side<0?0:side];if(p===this.s)return;const r=this.rel(p),[a,b]=T[id];
if(side<0){if(a===b)this.w[p][a]*=1+1.4*r;else{this.w[p][a]*=1+.6*r;this.w[p][b]*=1+.6*r}}else this.w[p][after[side]]*=1+.4*r}
pass(p,ends){this.void[p]|=(1<<ends[0])|(1<<ends[1])}
sample(g){const me=this.s,known=new Set([...g.hands[me],...g.played]),unk=[];for(let i=0;i<28;i++)if(!known.has(i))unk.push(i);
const others=[0,1,2,3].filter(p=>p!==me),cap0=others.map(p=>g.hands[p].length);
const ok=(p,t)=>!(this.void[p]&((1<<T[t][0])|(1<<T[t][1])));
for(let att=0;att<40;att++){for(let i=unk.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[unk[i],unk[j]]=[unk[j],unk[i]]}
const ord=unk.slice().sort((x,y)=>others.filter(p=>ok(p,x)).length-others.filter(p=>ok(p,y)).length);
const cap=cap0.slice(),res=[[],[],[],[]];let fail=false;
for(const t of ord){let tot=0;const ws=others.map((p,i)=>{const v=cap[i]>0&&ok(p,t)?this.w[p][T[t][0]]*this.w[p][T[t][1]]:0;tot+=v;return v});
if(!tot){fail=true;break}let x=Math.random()*tot,i=0;while(x>ws[i]){x-=ws[i];i++}res[others[i]].push(t);cap[i]--}
if(!fail)return res}
const res=[[],[],[],[]];let k=0;others.forEach((p,i)=>{for(let c=0;c<cap0[i];c++)res[p].push(unk[k++])});return res}
role(){return this.human()?learner.role():'eq'}
prms(){const prm=[0,1,2,3].map(()=>DEF);if(this.human())prm[0]={hw:.05+learner.aggr()*.6,dw:.5+learner.dbl()*2,kp:1.2,sw:learner.sup()*2.2,kw:learner.kill()*1.6,nz:1.6};return prm}
bonus(m,g,h){const[a,b]=T[m.id];if(m.side<0)return .8*Math.max(cnt(h,a,m.id),cnt(h,b,m.id))+(a===b?1:0);
const lv=play(g.ends,m.id,m.side)[m.side],role=this.role(),p2=(this.s+2)%4;
if(role==='apoyo'){const w=this.w[p2],ps=this.sig[p2]>=0?this.sig[p2]:w.indexOf(Math.max(...w));return lv===ps?2.5:0}
if(role==='mando')return .8*cnt(h,lv,m.id);return 0}
decide(g,budget=140){const me=this.s,h=g.hands[me];let ms0=moves(h,g.ends);if(g.forced!=null)ms0=ms0.filter(m=>m.id===g.forced);this.anal=[{m:ms0[0],v:0,b:0}];this.n=0;if(ms0.length===1)return ms0[0];
const SC=60,C=1,prm=this.prms(),root={k:new Map()},key=m=>m.id*3+m.side+1,t0=performance.now();let it=0;
while(it<20000&&(it<80||performance.now()-t0<budget)){const d=this.sample(g);d[me]=h.slice();const hs=d.map(x=>x.slice()),sig=this.sig.slice();let ends=g.ends,turn=me,passes=0,node=root,path=[],val=null,first=true,expanded=false;
while(true){const hd=hs[turn];let ms=moves(hd,ends);if(first){ms=ms.filter(m=>ms0.some(z=>z.id===m.id&&z.side===m.side));first=false}
if(!ms.length){if(++passes>=4){val=value(hs,-1,0);break}turn=(turn+1)%4;continue}passes=0;
let m;if(!expanded){const un=[];for(const x of ms){const c=node.k.get(key(x));if(c)c.a++;else un.push(x)}
if(un.length){m=un.length===1?un[0]:choose(turn,hd,ends,un,sig,prm[turn],hs);const c={n:0,w:0,a:1,k:new Map(),t:turn%2};node.k.set(key(m),c);node=c;path.push(c);expanded=true}
else{let bs=-1e9;const ln=Math.log;for(const x of ms){const c=node.k.get(key(x)),s=c.w/c.n+C*Math.sqrt(ln(c.a)/c.n);if(s>bs){bs=s;m=x}}node=node.k.get(key(m));path.push(node)}}
else m=ms.length===1?ms[0]:choose(turn,hd,ends,ms,sig,prm[turn],hs);
ends=play(ends,m.id,m.side);hd.splice(hd.indexOf(m.id),1);sig[turn]=ends[m.side<0?0:m.side];if(!hd.length){val=value(hs,turn,0);break}turn=(turn+1)%4}
for(const c of path){c.n++;c.w+=(c.t===0?val:-val)/SC}it++}
this.n=it;const sgn=1;this.anal=ms0.map(m=>{const c=root.k.get(key(m));return{m,v:c&&c.n?c.w/c.n*SC:-99,b:this.bonus(m,g,h),vis:c?c.n:0}});
const mx=Math.max(...this.anal.map(x=>x.vis));this.anal.sort((x,y)=>((y.vis>=mx*.25)-(x.vis>=mx*.25))||(y.v+y.b-x.v-x.b));return this.anal[0].m}

decidePIMC(g,budget=140){const me=this.s,h=g.hands[me];let ms=moves(h,g.ends);if(g.forced!=null)ms=ms.filter(m=>m.id===g.forced);this.anal=[{m:ms[0],v:0,b:0}];this.n=0;if(ms.length===1)return ms[0];
const tot=new Float64Array(ms.length),prm=this.prms(),t0=performance.now();let n=0;
while(n<(budget>500?5000:900)&&(n<60||performance.now()-t0<budget)){const d=this.sample(g);d[me]=h;
for(let i=0;i<ms.length;i++){const m=ms[i],hs=d.map(x=>x.slice()),e=play(g.ends,m.id,m.side);hs[me].splice(hs[me].indexOf(m.id),1);const sg=this.sig.slice();sg[me]=e[m.side<0?0:m.side];
tot[i]+=hs[me].length?rollout(hs,e,(me+1)%4,sg,prm,me):value(hs,me,me)}n++}
this.n=n;this.anal=ms.map((m,i)=>({m,v:tot[i]/n,b:this.bonus(m,g,h)})).sort((x,y)=>y.v+y.b-x.v-x.b);return this.anal[0].m}}
const G={undo:[],place:{},phase:'play',menu:false,paused:false,tutor:false,step:false,lastExpl:'',gen:0,scores:[0,0],handNo:0,lastWinner:-1,auto:false,hands:[[],[],[],[]],ends:null,played:[],playable:null,reveal:false};
const brains=[0,1,2,3].map(s=>new Brain(s));
const R={tweens:[],meshes:[],ghosts:[]};
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;t.anisotropy=8;return t}
const PL=[[],[[1,1]],[[0,0],[2,2]],[[0,0],[1,1],[2,2]],[[0,0],[2,0],[0,2],[2,2]],[[0,0],[2,0],[1,1],[0,2],[2,2]],[[0,0],[0,1],[0,2],[2,0],[2,1],[2,2]]];
function faceTex(a,b){return canvasTex(256,128,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#fbf7ec');g.addColorStop(1,'#ece4d0');c.fillStyle=g;c.fillRect(0,0,w,h);
c.fillStyle='#7d725d';c.fillRect(126,12,4,104);
[a,b].forEach((v,k)=>{for(const[gx,gy]of PL[v]){const x=k*128+30+gx*34,y=30+gy*34,rg=c.createRadialGradient(x-3,y-3,1,x,y,12);rg.addColorStop(0,'#555');rg.addColorStop(1,'#0a0a0a');c.fillStyle=rg;c.beginPath();c.arc(x,y,11,0,7);c.fill()}});
c.fillStyle='#c9a24a';c.beginPath();c.arc(128,64,7,0,7);c.fill()})}
function boxGeo(){const s=new THREE.Shape(),w=L-.1,h=W-.1,r=.12,x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);
const g=new THREE.ExtrudeGeometry(s,{depth:H-.1,bevelEnabled:true,bevelThickness:.05,bevelSize:.05,bevelSegments:3,curveSegments:6});g.rotateX(-Math.PI/2);g.translate(0,-(H-.1)/2,0);g.computeVertexNormals();return g}
function initScene(){const r=R.renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});r.setPixelRatio(Math.min(devicePixelRatio,2));r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;r.outputEncoding=THREE.sRGBEncoding;$('scene').appendChild(r.domElement);
const sc=R.scene=new THREE.Scene();R.camera=new THREE.PerspectiveCamera(40,1,.1,300);
sc.add(new THREE.HemisphereLight(0xfff4e0,0x3a2414,.6));const dl=new THREE.DirectionalLight(0xfff1dc,.95);dl.position.set(9,30,12);dl.castShadow=true;dl.shadow.mapSize.set(2048,2048);Object.assign(dl.shadow.camera,{left:-22,right:22,top:20,bottom:-20,near:5,far:70});dl.shadow.bias=-.0005;sc.add(dl);
const sp=new THREE.SpotLight(0xffe2b0,.5,80,.6,.6);sp.position.set(0,26,0);sc.add(sp);
const felt=canvasTex(1024,820,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,40,w/2,h/2,w*.62);g.addColorStop(0,'#249157');g.addColorStop(1,'#0c4528');c.fillStyle=g;c.fillRect(0,0,w,h);
for(let i=0;i<26000;i++){c.fillStyle=`rgba(${Math.random()<.5?0:255},${Math.random()<.5?40:255},0,${Math.random()*.05})`;c.fillRect(Math.random()*w,Math.random()*h,2,2)}
c.strokeStyle='#e8c56a55';c.lineWidth=5;c.beginPath();c.ellipse(w/2,h/2,190,150,0,0,7);c.stroke();c.lineWidth=2;c.beginPath();c.ellipse(w/2,h/2,175,135,0,0,7);c.stroke();
c.strokeStyle='#e8c56a33';c.lineWidth=3;c.strokeRect(30,30,w-60,h-60)});
const fm=new THREE.Mesh(new THREE.PlaneGeometry(34,27),new THREE.MeshStandardMaterial({map:felt,roughness:.95}));fm.rotation.x=-Math.PI/2;fm.receiveShadow=true;sc.add(fm);
const wood=canvasTex(512,128,(c,w,h)=>{c.fillStyle='#6b3d1f';c.fillRect(0,0,w,h);for(let i=0;i<60;i++){c.strokeStyle=`rgba(${30+Math.random()*60},${15+Math.random()*25},5,${.25+Math.random()*.3})`;c.lineWidth=1+Math.random()*3;c.beginPath();const y=Math.random()*h;c.moveTo(0,y);for(let x=0;x<=w;x+=32)c.lineTo(x,y+Math.sin(x*.02+i)*4);c.stroke()}});
wood.wrapS=wood.wrapT=THREE.RepeatWrapping;wood.repeat.set(4,1);const wm=new THREE.MeshStandardMaterial({map:wood,roughness:.5,metalness:.1});
[[0,-14.2,36.8,1.4],[0,14.2,36.8,1.4],[-17.7,0,1.4,27],[17.7,0,1.4,27]].forEach(([x,z,w,d])=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,1.1,d),wm);m.position.set(x,.25,z);m.castShadow=m.receiveShadow=true;sc.add(m)});
const base=new THREE.Mesh(new THREE.BoxGeometry(38,3,30),wm);base.position.y=-1.8;sc.add(base);
const fl=new THREE.Mesh(new THREE.PlaneGeometry(300,300),new THREE.MeshStandardMaterial({color:0x22160e,roughness:1}));fl.rotation.x=-Math.PI/2;fl.position.y=-12;sc.add(fl);
[[-15.4,-12.2,0xf1c40f],[15.4,-12.2,0x27ae60],[15.4,12.2,0xe74c3c],[-15.4,12.2,0x2e86de]].forEach(([x,z,c])=>{const m=new THREE.Mesh(new THREE.CircleGeometry(1.1,40),new THREE.MeshStandardMaterial({color:c,roughness:.6}));m.rotation.x=-Math.PI/2;m.position.set(x,.01,z);m.receiveShadow=true;sc.add(m)});
[[0,12.4,19,2.6,0x2e6fc4],[0,-12.4,17,2.4,0x2e6fc4],[15.4,0,2.4,17,0xc0392b],[-15.4,0,2.4,17,0xc0392b]].forEach(([x,z,w,d,c])=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,.05,d),new THREE.MeshStandardMaterial({color:c,roughness:.7,transparent:true,opacity:.45}));m.position.set(x,.02,z);m.receiveShadow=true;sc.add(m)});
const bg=boxGeo(),fg=new THREE.PlaneGeometry(L-.14,W-.14);fg.rotateX(-Math.PI/2);const kg=new THREE.PlaneGeometry(L-.18,W-.18);kg.rotateX(Math.PI/2);
const back=canvasTex(256,128,(c,w,h)=>{c.fillStyle='#7a1f1f';c.fillRect(0,0,w,h);c.strokeStyle='#e8c56a';c.lineWidth=4;c.strokeRect(12,12,w-24,h-24);c.fillStyle='#e8c56a';c.beginPath();c.moveTo(128,34);c.lineTo(158,64);c.lineTo(128,94);c.lineTo(98,64);c.closePath();c.fill()});
const km=new THREE.MeshStandardMaterial({map:back,roughness:.5});
T.forEach(([a,b],id)=>{const g=new THREE.Group(),body=new THREE.Mesh(bg,new THREE.MeshStandardMaterial({color:0xf3eddc,roughness:.32,metalness:.04}));body.castShadow=body.receiveShadow=true;
const face=new THREE.Mesh(fg,new THREE.MeshStandardMaterial({map:faceTex(a,b),roughness:.38}));face.position.y=H/2+.004;const bk=new THREE.Mesh(kg,km);bk.position.y=-H/2-.004;
g.add(body,face,bk);g.userData={id,body,face};sc.add(g);R.meshes[id]=g});
for(let i=0;i<2;i++){const m=new THREE.Mesh(new THREE.BoxGeometry(L,H,W),new THREE.MeshStandardMaterial({color:0xf6c453,transparent:true,opacity:.75,emissive:0xb07800}));m.visible=false;sc.add(m);R.ghosts.push(m)}
R.ray=new THREE.Raycaster();R.ptr=new THREE.Vector2();
r.domElement.addEventListener('pointerdown',onPointer);r.domElement.addEventListener('pointermove',onHover);
addEventListener('resize',resize);resize();animate()}
function resize(){const w=innerWidth,h=innerHeight,cam=R.camera;R.renderer.setSize(w,h);cam.aspect=w/h;
const vis=id=>{const e=$(id);return e&&!e.classList.contains('hidden')&&!e.classList.contains('off')&&getComputedStyle(e).display!=='none'},rc=id=>$(id).getBoundingClientRect(),short=h<520&&w>=700;
let T0=rc('top').bottom+4,B0=h-4,L0=4,R0=w-4;const cr=rc('controls');if(short)L0=cr.right+4;else B0=Math.min(B0,cr.top-4);
if(vis('review')){const r=rc('review');if(short)R0=Math.min(R0,r.left-4);else B0=Math.min(B0,r.top-4)}
if(vis('panel')){const r=rc('panel');if(w<800&&h>=520)B0=Math.min(B0,r.top-4);else R0=Math.min(R0,r.left-6)}
let rects=[[L0,T0,R0,B0]];if(vis('coach')){const c=rc('coach');rects=w<800&&h>=520?[[L0,T0,R0,Math.min(B0,c.top-4)]]:[[Math.max(L0,c.right+6),T0,R0,B0],[L0,Math.max(T0,c.bottom+6),R0,B0]]}
const pts=[];for(const x of[-18.6,18.6])for(const z of[-15,15])for(const y of[-.6,.9])pts.push(V(x,y,z));for(const x of[-6.5,6.5]){pts.push(V(x,2.9,-12.3));pts.push(V(x,3.3,11.3))}
const place=k=>{cam.position.set(0,33*k,25*k);cam.lookAt(0,0,1.2);cam.clearViewOffset();cam.updateProjectionMatrix();cam.updateMatrixWorld()};
const bbox=()=>{let a=1e9,b=-1e9,c=1e9,d=-1e9;for(const p of pts){const v=p.clone().project(cam),x=(v.x+1)/2*w,y=(1-v.y)/2*h;a=Math.min(a,x);b=Math.max(b,x);c=Math.min(c,y);d=Math.max(d,y)}return[a,c,b,d]};
let best=null;for(const r of rects){if(r[2]-r[0]<80||r[3]-r[1]<80)continue;let k=1;for(let it=0;it<4;it++){place(k);const bb=bbox(),sc=Math.min((r[2]-r[0])/(bb[2]-bb[0]),(r[3]-r[1])/(bb[3]-bb[1]));k=Math.max(.45,k/sc)}if(!best||k<best.k)best={k,r}}
if(!best)best={k:1,r:[0,0,w,h]};place(best.k);const bb=bbox(),r=best.r;cam.setViewOffset(w,h,(bb[0]+bb[2])/2-(r[0]+r[2])/2,(bb[1]+bb[3])/2-(r[1]+r[3])/2,w,h);cam.updateProjectionMatrix()}
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
function qBasis(x,y){const z=x.clone().cross(y);return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x,y,z))}
const qFlat=r=>new THREE.Quaternion().setFromAxisAngle(V(0,1,0),r);
const Q_HUMAN=qBasis(V(0,.436,-.9),V(0,.9,.436));
const qStand=f=>qBasis(V(0,1,0),f);
function tween(m,pos,q,dur=380,arc=0){R.tweens=R.tweens.filter(t=>t.m!==m);R.tweens.push({m,p0:m.position.clone(),p1:pos,q0:m.quaternion.clone(),q1:q,t0:performance.now(),dur:dur*SPEED,arc})}
function animate(){requestAnimationFrame(animate);const now=performance.now();R.tweens=R.tweens.filter(t=>{let k=Math.min(1,(now-t.t0)/t.dur);const e=k<.5?2*k*k:1-Math.pow(-2*k+2,2)/2;
t.m.position.lerpVectors(t.p0,t.p1,e);t.m.position.y+=Math.sin(Math.PI*e)*t.arc;t.m.quaternion.copy(t.q0).slerp(t.q1,e);return k<1});
R.renderer.render(R.scene,R.camera);placeLabels()}
function layoutHands(){for(let p=0;p<4;p++){const h=G.hands[p],n=h.length;h.forEach((id,i)=>{const o=i-(n-1)/2,m=R.meshes[id],u=m.userData;let pos,q;
const pl=p===0&&G.playable&&G.playable.has(id);u.body.material.emissive.setHex(pl?(G.hint===id?0x5a4000:0x2a1c00):0);u.face.material.color.setHex(p===0&&G.playable&&!pl?0x8f8a80:0xffffff);
if(G.reveal){const s=p%2?1.45:1.6;pos=[V(o*s,H/2,11.4),V(15.3,H/2,-o*s),V(o*s,H/2,-12.3),V(-15.3,H/2,o*s)][p];q=qFlat(p%2?0:Math.PI/2)}
else if(p===0){pos=V(o*1.72,1.75+(pl?.5:0)+(G.hint===id?.4:0),11.3);q=Q_HUMAN}
else{const s=1.45;pos=[null,V(15.3,L/2,-o*s),V(o*s,L/2,-12.3),V(-15.3,L/2,o*s)][p];q=qStand([null,V(1,0,0),V(0,0,-1),V(-1,0,0)][p])}
tween(m,pos,q,420,0)})}}
const rotOf=(dx,dz)=>-Math.atan2(dz,dx);
function layout(arm,id,match){const[a,b]=T[id],dbl=a===b,flip=match!==a?Math.PI:0,{x,z,dx,dz,tz,pdx}=arm;
if(dz===0){const ext=dbl?W:L;if(Math.abs(x+dx*(ext+GAP))>LIMIT){const sx=x+dx*W/2,sz=z-tz*W/2;return{x:sx,z:sz+tz*L/2,r:rotOf(0,tz)+flip,arm:{x:sx,z:sz+tz*(L+GAP),dx:0,dz:tz,tz,pdx:dx}}}
return{x:x+dx*ext/2,z,r:rotOf(dx,0)+(dbl?Math.PI/2:flip),arm:{x:x+dx*(ext+GAP),z,dx,dz:0,tz,pdx}}}
const nd=-pdx,sx=x-nd*W/2,sz=z+dz*W/2;return{x:sx+nd*L/2,z:sz,r:rotOf(nd,0)+flip,arm:{x:sx+nd*(L+GAP),z:sz,dx:nd,dz:0,tz,pdx}}}
function boardSpot(id,side,before){if(side<0){const[a,b]=T[id],dbl=a===b,ext=dbl?W:L;return{x:0,z:0,r:dbl?Math.PI/2:0,arms:[{x:-ext/2-GAP,z:0,dx:-1,dz:0,tz:1,pdx:-1},{x:ext/2+GAP,z:0,dx:1,dz:0,tz:-1,pdx:1}]}}
const s=layout(G.arms[side],id,before[side]),arms=G.arms.slice();arms[side]=s.arm;return{...s,arms}}
function showGhosts(opts){opts.forEach((o,i)=>{const s=boardSpot(o.id,o.side,G.ends),g=R.ghosts[i];g.position.set(s.x,H/2+.05,s.z);g.rotation.set(0,s.r,0);g.visible=true;g.userData={move:o}})}
function hideGhosts(){R.ghosts.forEach(g=>g.visible=false)}
function pick(e){const b=R.renderer.domElement.getBoundingClientRect(),cx=e.clientX-b.left,cy=e.clientY-b.top;R.ptr.set(cx/b.width*2-1,-cy/b.height*2+1);R.ray.setFromCamera(R.ptr,R.camera);
const vis=R.ghosts.filter(g=>g.visible),gh=R.ray.intersectObjects(vis);if(gh.length)return{ghost:gh[0].object};
const near=(objs,max)=>{let best=null,bd=max;for(const o of objs){const v=o.position.clone().project(R.camera),d=Math.hypot((v.x+1)/2*b.width-cx,(1-v.y)/2*b.height-cy);if(d<bd){bd=d;best=o}}return best},tol=Math.max(38,Math.min(b.width,b.height)*.08);
const g=near(vis,tol*1.5);if(g)return{ghost:g};if(!G.playable)return null;
const objs=[...G.playable].map(id=>R.meshes[id]),hit=R.ray.intersectObjects(objs,true);if(hit.length){let o=hit[0].object;while(o&&o.userData.id===undefined)o=o.parent;if(o)return{id:o.userData.id}}
const n=near(objs,tol);if(n)return{id:n.userData.id};
const own=G.hands[0].map(id=>R.meshes[id]);if(R.ray.intersectObjects(own,true).length||near(own,tol))return{bad:true};return null}
function onHover(e){const p=G.resolve&&pick(e);R.renderer.domElement.style.cursor=p?'pointer':'default'}
function onPointer(e){if(!G.resolve)return;const p=pick(e);if(!p){hideGhosts();if(G.hint!=null&&!G.tutor){G.hint=null;layoutHands()}return}if(p.bad){msg('Esa ficha no casa con ningún extremo');buzz(40);return}buzz(12);
if(p.ghost)return finishHuman(p.ghost.userData.move);const opts=G.humanMoves.filter(m=>m.id===p.id);if(opts.length===1)finishHuman(opts[0]);else{G.hint=p.id;layoutHands();showGhosts(opts);msg('Toca el extremo dorado donde colocarla')}}
function finishHuman(m){const r=G.resolve;G.resolve=null;G.playable=null;G.hint=null;hideGhosts();r(m)}
function humanMove(ms){G.tut=null;if(!G.tutor&&ms.length>1){brains[0].decide(G,220);G.tut=brains[0].anal}G.playable=new Set(ms.map(m=>m.id));G.humanMoves=ms;G.hint=null;layoutHands();msg(G.forced!=null?'Sales tú: juega el 6|6':'Tu turno: elige una ficha');if(G.tutor)tutorAdvise();return new Promise(r=>G.resolve=r)}
function buzz(ms){try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}}
function msg(t){$('msg').textContent=t}
function buildLabels(){$('labels').innerHTML=NAMES.map((n,p)=>`<div class="lab t${p%2}" id="lab${p}">${n}<small id="cn${p}"></small><div class="bub" id="bub${p}"></div></div>`).join('')}
function placeLabels(){const w=innerWidth,h=innerHeight;[0,1,2,3].forEach(p=>{const el=$('lab'+p);if(!el)return;const[a,tr]=labPos(p),v=a.clone().project(R.camera);el.style.transform=tr+(el.classList.contains('on')?' scale(1.06)':'');el.style.left=Math.min(w-10,Math.max(10,(v.x+1)/2*w))+'px';el.style.top=Math.min(h-10,Math.max(10,(1-v.y)/2*h))+'px'})}
function updLabels(){for(let p=0;p<4;p++){$('cn'+p).textContent=G.hands[p].length+' fichas';$('lab'+p).classList.toggle('on',G.turn===p&&!G.reveal)}}
function bubble(p,t){const b=$('bub'+p);b.textContent=t;b.classList.add('show');clearTimeout(b._t);b._t=setTimeout(()=>b.classList.remove('show'),1300*SPEED)}
function updScore(){$('s0').textContent=G.scores[0];$('s1').textContent=G.scores[1];$('hand').textContent=`Mano ${G.handNo} · partida a ${TARGET}`}
function updPanel(){const d=learner.d,n=Math.round(d.hands),pc=x=>Math.round(x*100);
const bars=[['Agresividad (suelta gordas)',learner.aggr(),d.hO],['Apoyo a su pareja',learner.sup(),d.sO],['Defensa (tapa al rival)',learner.kill(),d.kO],['Fiabilidad de su salida',learner.rel(),d.lN],['Juega dobles pronto',learner.dbl(),d.dO]];
const tags=[];if(n<3)tags.push('Aún te está conociendo');else{const a=learner.aggr(),s=learner.sup(),k=learner.kill(),r=learner.rel();
if(d.hO>=4)tags.push(a>.6?'Agresivo':a<.4?'Conservador':'Equilibrado con las gordas');if(d.sO>=3)tags.push(s>.58?'Colaborador':s<.42?'Va a lo suyo':'Apoyo variable');if(d.kO>=3&&k>.6)tags.push('Defensivo');if(d.lN>=2)tags.push(r>.6?'Señaliza con la salida':r<.4?'Salida poco fiable':'Salida ambigua')}
$('prof').innerHTML=bars.map(([t,v,o])=>`<div class="bar"><div><span>${t}</span><span>${o<1?'—':pc(v)+'%'}</span></div><i><u style="width:${o<1?0:pc(v)}%"></u></i></div>`).join('')+`<div class="tags">${tags.map(t=>`<span>${t}</span>`).join('')}</div><p style="margin-top:8px;opacity:.7;font-size:12px">Basado en ${n} manos observadas.</p>`;
const role=learner.role();$('role').innerHTML=G.auto?'Modo espectador: no aprende mientras la IA juega por ti.':role==='mando'?'<b>Juego de mando.</b> Como tú sueles mantener sus números, él lleva la iniciativa con su palo fuerte.':role==='apoyo'?'<b>Juego de apoyo.</b> Como tú vas a lo tuyo, él refuerza tus números y defiende.':'<b>Juego equilibrado.</b> Lee tu salida y tus pases, y ajusta según vaya conociéndote.';
const st=stats();$('stats').textContent=`Partidas: ${st.w} ganadas · ${st.l} perdidas`}
function stats(add){let s;try{s=JSON.parse(localStorage.getItem('domino.stats.v1'))}catch(e){}s=s||{w:0,l:0};if(add){s[add]++;localStorage.setItem('domino.stats.v1',JSON.stringify(s))}return s}
const MAX={dom:'Siempre que puedas dominar, domina.',lead:'«Sal por tu fuerza»: la salida es el primer mensaje a tu compañero.',hang:'«Al que pasa, ahórcalo»: si un rival ya pasó a un número, vuelve a ponérselo.',cover:'«Mata el palo del contrario»: tapa el número que el rival quiere jugar.',support:'«Al compañero no se le mata su palo»: respeta y repite su número.',dbl:'«Doble que no sale, doble que se ahorca»: suelta los dobles pronto.',keep:'«No te quedes sin salidas»: procura tener siempre ficha para los dos extremos.',heavy:'«Si el rival va corto, suelta las gordas»: si cierra la mano, cuentan en tu contra.',control:'«Quien cuenta, gana»: lleva la cuenta de las 7 fichas de cada número.',tranque:'Cierra el juego solo si crees que tu pareja suma menos puntos.'};
function feats(p,g,m,br){const h=g.hands[p],[a,b]=T[m.id],before=g.ends,after=play(before,m.id,m.side),rest=h.filter(x=>x!==m.id),pt=(p+2)%4,nx=(p+1)%4,pv=(p+3)%4,f={m,dbl:a===b,pips:a+b,lead:!before,after,dom:!rest.length};
f.lv=before?after[m.side]:null;f.cntLv=before?cnt(rest,f.lv):0;f.suit=a===b?a:cnt(rest,a)>=cnt(rest,b)?a:b;f.suitCnt=cnt(rest,f.suit)+1;
f.nextPlay=rest.filter(x=>has(x,after[0])||has(x,after[1])).length;
const v=br.void;f.hang=!!((v[nx]>>after[0]&1)&&(v[nx]>>after[1]&1));f.pVoid=!!(before&&(v[pt]>>f.lv&1));
const ps=g.sig[pt],os=[g.sig[nx],g.sig[pv]].filter(o=>o>=0);f.ps=ps;
f.support=!!(before&&ps>=0&&after.includes(ps));f.kill=!!(before&&ps>=0&&before.includes(ps)&&!after.includes(ps));
f.cover=!!(before&&os.some(o=>before.includes(o)&&!after.includes(o)));f.open=!!(before&&os.some(o=>!before.includes(o)&&after.includes(o)));
if(before){let out=0;for(let i=0;i<28;i++)if(has(i,f.lv)&&i!==m.id&&!g.played.includes(i)&&!rest.includes(i))out++;f.control=out===0&&f.cntLv>0}
f.tranque=after[0]===after[1]&&T.every((t,i)=>!has(i,after[0])||i===m.id||g.played.includes(i));
f.variety=new Set(rest.flatMap(x=>T[x])).size;f.oppLow=Math.min(g.hands[nx].length,g.hands[pv].length)<=2;return f}
function reasons(f,priv,p){const r=[],add=(k,s,t)=>r.push({k,s,t}),nx=NAMES[(p+1)%4];
if(f.dom)add('dom',1,'Con esta ficha te quedas sin fichas: ¡dominó!');
if(f.lead){if(priv)add('lead',1,`Sales por tu palo fuerte, el ${f.suit} (llevas ${f.suitCnt} fichas de ese número): así le dices a tu compañero qué número llevas${f.dbl?', y con el doble no dejas que el rival cambie de número':''}.`);else add('lead',1,`La salida suele indicar el palo fuerte: probablemente lleva varias fichas del ${f.suit}.`)}
if(f.hang)add('hang',1,`${nx} ya pasó con estos números: con esta jugada le obligas a pasar otra vez.`);
if(f.cover)add('cover',1,'Tapa el número que venía jugando el rival y le quita su salida.');
if(f.support)add('support',1,`Mantiene abierto el ${f.ps}, el número del compañero: le facilita jugar.`);
if(f.kill)add('support',-1,`Tapa el ${f.ps}, el número del compañero.`);
if(f.pVoid)add('support',-1,`El compañero ya pasó al ${f.lv}: dejarlo abierto no le ayuda.`);
if(f.open)add('cover',-1,'Deja abierto un número que el rival ha mostrado.');
if(f.dbl&&!f.lead)add('dbl',1,'Se quita un doble: los dobles solo casan con un número y es fácil quedarse atrapado con ellos.');
if(priv&&f.cntLv>=2)add('keep',1,`Deja el ${f.lv} abierto y aún te quedan ${f.cntLv} fichas de ese número: te aseguras poder jugar.`);
if(priv&&!f.dom&&f.nextPlay===0)add('keep',-1,'Después no te quedaría ninguna ficha que case con los extremos: riesgo de pasar.');
if(f.pips>=9&&f.oppLow)add('heavy',1,`Los rivales van cortos de fichas: suelta una gorda (${f.pips} puntos) por si cierran la mano.`);else if(f.pips>=10)add('heavy',1,`Se quita una ficha gorda (${f.pips} puntos) que contaría en contra.`);
if(priv&&f.control)add('control',1,`Nadie más tiene fichas del ${f.lv}: controlas ese extremo.`);
if(f.tranque)add('tranque',0,'Esta ficha cierra el juego (tranque): gana la pareja que sume menos puntos.');
return r}
const mName=(m,before)=>`${T[m.id][0]}|${T[m.id][1]}`+(m.side<0||!before?' de salida':` sobre el ${before[m.side]}`);
const li=r=>`<li class="${r.s>0?'pos':r.s<0?'neg':''}">${r.t}</li>`;
function coach(t,html){$('ct').innerHTML=t;$('cb').innerHTML=html;$('coach').classList.remove('hidden');resize()}
function tutorAdvise(){const br=brains[0],best=br.decide(G,TUTB),an=br.anal,ms=G.humanMoves;G.hint=best.id;layoutHands();G.tut=an;
if(an.length===1){coach('🎓 Tutor',`<p class="rec">Juega <b>${mName(best,G.ends)}</b>.</p><p>${G.ends?'Es tu única ficha posible.':'En la primera mano es obligatorio salir con el 6|6.'}</p>`);return}
const fb=feats(0,G,best,br),rb=reasons(fb,true,0),k=rb.find(r=>r.s>0);
let h=`<p class="rec">Juega <b>${mName(best,G.ends)}</b>.</p><ul>${rb.map(li).join('')||'<li>Es la que mejor resultado da en las simulaciones.</li>'}</ul>`;
const seen=new Set([best.id+'/'+best.side]),alts=an.filter(x=>!seen.has(x.m.id+'/'+x.m.side)).slice(0,2);
if(alts.length)h+=`<h4>¿Por qué no otra?</h4><ul>${alts.map(x=>{const fa=feats(0,G,x.m,br),ra=reasons(fa,true,0),d=Math.max(0,(an[0].v+an[0].b)-(x.v+x.b));const lacks=rb.filter(r=>r.s>0&&!ra.some(q=>q.t===r.t))[0],worse=ra.filter(r=>r.s<0&&!rb.some(q=>q.t===r.t))[0];
return`<li><b>${mName(x.m,G.ends)}</b>: ${d<1?'casi igual de buena.':`de media ≈${d.toFixed(1)} puntos peor.`}${worse?' '+worse.t:lacks?' No consigue esto: '+lacks.t.charAt(0).toLowerCase()+lacks.t.slice(1):(compareR(fb,fa)[0]?' La recomendada es mejor porque: '+compareR(fb,fa)[0].charAt(0).toLowerCase()+compareR(fb,fa)[0].slice(1):'')}</li>`}).join('')}</ul>`;
if(k)h+=`<p class="max">📜 ${MAX[k.k]}</p>`;h+=`<p class="small">Basado en ${br.n} simulaciones de cómo pueden estar repartidas las fichas que no ves.</p>`;coach('🎓 Tutor',h)}
function tutorJudge(m){const an=G.tut;G.tut=null;if(!an||an.length<2)return;const best=an[0],ch=an.find(x=>x.m.id===m.id&&x.m.side===m.side),d=(best.v+best.b)-(ch.v+ch.b);
let h;if(ch===best)h='<p class="rec">✅ ¡Bien jugado! Era la mejor opción.</p>';else if(d<2)h=`<p class="rec">👍 Buena jugada: casi equivalente a ${mName(best.m,G.ends)}.</p>`;
else{const rb=reasons(feats(0,G,best.m,brains[0]),true,0),rc=reasons(feats(0,G,m,brains[0]),true,0),why=rc.find(r=>r.s<0)||rb.find(r=>r.s>0&&!rc.some(q=>q.t===r.t));h=`<p class="rec">⚠️ El tutor prefería <b>${mName(best.m,G.ends)}</b> (≈${d.toFixed(1)} puntos mejor de media).</p>${why?`<ul>${li(why)}</ul>`:''}`}
coach('🎓 Tu jugada',h)}
function explainAI(p,m){const br=brains[p],an=br.anal||[],priv=p===0,f=feats(p,G,m,br),r=reasons(f,priv,p).filter(x=>priv||x.k!=='keep');
let h=`<p class="rec"><b>${NAMES[p]}</b> juega <b>${mName(m,G.ends)}</b>.</p>`;
if(an.length<=1)h+=`<p>${G.ends?'Era su única ficha posible.':'Primera mano: salida obligatoria con el 6|6.'}</p>`;
else{h+=`<ul>${r.map(li).join('')||`<li>Deja el ${f.lv??f.suit} abierto: suele indicar que le quedan fichas de ese número.</li>`}</ul>`;
if(priv){const top=an.slice(0,4);h+=`<h4>Valoración de las opciones</h4><ul>${top.map(x=>`<li>${mName(x.m,G.ends)}: ${(x.v+x.b)>=0?'+':''}${(x.v+x.b).toFixed(1)}</li>`).join('')}</ul>`}
else h+=`<p class="small">Sus fichas están ocultas: solo se explica lo que se deduce de la mesa.</p>`;
const k=r.find(x=>x.s>0);if(k)h+=`<p class="max">📜 ${MAX[k.k]}</p>`}
return h}
async function waitPause(gen){if(!G.paused&&!G.menu)return;if(G.paused)if(G.lastExpl)coach('⏸ Pausa: última jugada',G.lastExpl);while((G.paused||G.menu)&&gen===G.gen)await new Promise(r=>setTimeout(r,150))}
function setPause(v){G.paused=v;$('pause').innerHTML=v?'▶<span class="tx"> Reanudar</span>':'⏸<span class="tx"> Pausa</span>';if(v&&G.lastExpl)coach('⏸ Pausa: última jugada',G.lastExpl)}

const LOG={a:[],open:false};
function log(type,t){LOG.a.push({h:new Date().toLocaleTimeString(),type,t:String(t)});if(LOG.a.length>400)LOG.a.shift();try{localStorage.setItem('domino.log',JSON.stringify(LOG.a))}catch(_){}if(type==='error')msg('⚠️ Error: revisa el registro (menú)');if(LOG.open)showLog()}
addEventListener('error',e=>log('error',`${e.message} (${(e.filename||'').split('/').pop()}:${e.lineno})`));
addEventListener('unhandledrejection',e=>log('error','Promesa: '+(e.reason&&e.reason.stack||e.reason)));
function showLog(){LOG.open=true;const ic={error:'⚠️',mano:'🏁',juego:'•',sistema:'⚙️'};
showModal('📜 Registro',`<div class="log">${LOG.a.slice(-200).map(e=>`<div class="l-${e.type}"><small>${e.h}</small> ${ic[e.type]||''} ${e.t.replace(/</g,'&lt;')}</div>`).join('')||'<p>Vacío.</p>'}</div><div class="mrow"><button id="lcopy">Copiar</button><button id="lclear">Borrar</button><button id="lback">Volver</button></div>`,null);
const box=document.querySelector('.log');if(box)box.scrollTop=box.scrollHeight;
$('lcopy').onclick=()=>{const t=LOG.a.map(e=>`${e.h} [${e.type}] ${e.t}`).join('\n');(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(()=>$('lcopy').textContent='¡Copiado!',()=>{const ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove();$('lcopy').textContent='¡Copiado!'})};
$('lclear').onclick=()=>{LOG.a=[];localStorage.removeItem('domino.log');showLog()};$('lback').onclick=()=>{LOG.open=false;openMenu()}}
let spd;let SND=localStorage.getItem('domino.sound')!=='0',AC;
function sfx(f=320,d=.05,type='triangle'){if(!SND)return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();const t=AC.currentTime,o=AC.createOscillator(),g=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f*.6,t+d+.05);g.gain.setValueAtTime(.3,t);g.gain.exponentialRampToValueAtTime(.001,t+d+.1);o.connect(g).connect(AC.destination);o.start(t);o.stop(t+d+.12)}catch(e){}}
function updCounter(){const el=$('counter');if(!el)return;let h='';for(let n=0;n<7;n++){let pl=0,mine=0;for(let i=0;i<28;i++)if(has(i,n)){if(G.played.includes(i))pl++;else if(G.hands[0].includes(i))mine++}
h+=`<div class="crow"><b>${n}</b><span>${'<i class="cp"></i>'.repeat(pl)}${'<i class="cm"></i>'.repeat(mine)}${'<i></i>'.repeat(7-pl-mine)}</span><small>${7-pl-mine} fuera</small></div>`}
el.innerHTML=h+'<p class="small"><i class="cp"></i> jugadas · <i class="cm"></i> en tu mano · <i></i> en manos ajenas</p>'}
const SK=['hands','init','ends','played','passes','sig','log','lead','arms','turn','forced','starter','scores','handNo','lastWinner','place'];
function snap(){const g={};for(const k of SK)g[k]=G[k];const cr=curRec();g.rhLen=cr?cr.moves.length:0;return JSON.stringify({g,b:brains.map(b=>({void:b.void,w:b.w,sig:b.sig}))})}
function saveGame(){try{localStorage.setItem('domino.save',JSON.stringify({phase:G.phase,s:snap(),at:Date.now(),hist:G.hist||[],rec:G.rec||[],endArgs:G.endArgs}))}catch(e){log('error','No se pudo guardar: '+e.message)}}
function restore(str){const s=JSON.parse(str),gen=++G.gen;Object.assign(G,{resolve:null,playable:null,hint:null,tut:null,reveal:false,menu:false});hideGhosts();$('modal').classList.add('hidden');Object.assign(G,s.g);{const cr=curRec();if(cr&&s.g.rhLen!=null&&s.g.rhLen<=cr.moves.length&&!(G.reviewing)){cr.moves.length=s.g.rhLen;cr.result=null}}s.b.forEach((x,i)=>Object.assign(brains[i],x));
R.meshes.forEach(m=>{m.userData.body.material.emissive.setHex(0);m.userData.face.material.color.setHex(0xffffff)});
for(const id of G.played){const p=G.place[id];tween(R.meshes[id],V(p.x,H/2,p.z),qFlat(p.r),350,0)}
layoutHands();updScore();updLabels();updCounter();runLoop(gen)}
function undo(){const u=G.undo||[];if(G.resolve?u.length<2:!u.length)return msg('No hay jugadas tuyas que deshacer en esta mano');if(G.resolve)u.pop();log('juego','↶ Deshacer jugada');sfx(500,.04);const x=u.pop();G.hist.length=x.h;restore(x.s);$('coach').classList.add('hidden');resize()}
function resumeSaved(){let d;try{d=JSON.parse(localStorage.getItem('domino.save'))}catch(e){}if(!d)return newMatch();log('sistema','Partida reanudada');
G.hist=d.hist||[];G.rec=d.rec||[];if(d.phase==='end'){G.gen++;Object.assign(G,JSON.parse(d.s).g);startHand()}else{G.undo=[];restore(d.s)}}
function clearBoard(){R.meshes.forEach((m,i)=>{m.position.set((i%7-3)*.4,H/2+(i/7|0)*H,0);m.quaternion.copy(qFlat(Math.PI/2).multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI)))})}
function confirmBox(t,fn){showModal('¿Seguro?',`<p>${t}</p><div class="mrow"><button id="cy">Sí</button><button id="cn">No</button></div>`,null);$('cy').onclick=fn;$('cn').onclick=openMenu}
const inGame=()=>G.handNo>0&&!G.scores.some(s=>s>=TARGET);
function cancelMatch(){G.gen++;Object.assign(G,{resolve:null,playable:null,paused:false,menu:false,handNo:0,scores:[0,0],hands:[[],[],[],[]],played:[],ends:null,turn:-1,lastWinner:-1});setPause(false);localStorage.removeItem('domino.save');hideGhosts();clearBoard();updScore();updLabels();updCounter();$('coach').classList.add('hidden');resize();log('sistema','Partida cancelada');msg('Partida cancelada');startScreen()}
function startScreen(){const sv=localStorage.getItem('domino.save');showModal('Dominó 3D por parejas',`<p>Dominó por parejas estilo español/latino. Tu compañero IA aprende tu forma de jugar y el tutor te enseña.</p><div class="menu">${sv?'<button id="m_res">▶ Reanudar partida guardada</button>':''}<button id="m_new">🆕 Nueva partida</button><button id="m_rules">📖 Reglas</button><button id="m_set">⚙ Ajustes, nombres y copia de seguridad</button></div>`,null);$('m_set').onclick=openMenu;
if(sv)$('m_res').onclick=resumeSaved;$('m_new').onclick=newMatch;$('m_rules').onclick=()=>showModal('Reglas',RULES,'Volver',startScreen)}
function closeMenu(){G.menu=false;$('modal').classList.add('hidden')}
function openMenu(){const ng=!G.handNo;G.menu=!ng;LOG.open=false;
showModal('Menú',`<div class="menu"><button id="m_res">▶ Reanudar</button><button id="m_new">🆕 Nueva partida</button><button id="m_cancel">✖ Cancelar partida</button><button id="m_undo">↶ Deshacer mi última jugada</button><button id="m_rv">🔍 Repasar la mano (rebobinar / avanzar)</button><button id="m_rep">📊 Informe del tutor y exportar partida</button><button id="m_rules">📖 Reglas</button><button id="m_log">📜 Registro${LOG.a.some(e=>e.type==='error')?' ⚠️':''}</button></div>
<h4>Ajustes</h4><div class="opts"><label><input type="checkbox" id="o_auto" ${G.auto?'checked':''}> La IA juega por mí (modo espectador)</label><label><input type="checkbox" id="o_snd" ${SND?'checked':''}> Sonido</label><label>Velocidad 🐢 <input type="range" id="o_spd" min="1" max="10" value="${$('speed').value}"> 🐇</label><label>Partida a <select id="o_tgt">${[100,150,200].map(v=>`<option ${v===TARGET?'selected':''}>${v}</option>`).join('')}</select> puntos</label><button id="o_forget" class="ghost">Olvidar lo aprendido de mí</button></div><h4>Nombres de los jugadores</h4><div class="opts names">${['Tú (abajo)','Rival de la derecha','Compañero (enfrente)','Rival de la izquierda'].map((t,p)=>`<label>${t}<input id="nm${p}" value="${NAMES[p]}" maxlength="14" autocomplete="off"></label>`).join('')}</div><h4>Copia de seguridad</h4><p class="small">Guarda en un archivo lo aprendido de ti, estadísticas, ajustes, nombres y la partida en curso. Úsala para no perder nada al cambiar de móvil o reinstalar.</p><div class="mrow"><button id="b_exp">⬇ Exportar copia</button><button id="b_imp">⬆ Importar copia</button></div>`,null);if(ng){['m_cancel','m_undo','m_rv'].forEach(i=>$(i).style.display='none');$('m_res').textContent='↩ Volver'}
$('m_res').onclick=ng?startScreen:()=>{closeMenu();setPause(false)};$('b_exp').onclick=exportBackup;$('b_imp').onclick=importBackup;[0,1,2,3].forEach(p=>$('nm'+p).oninput=e=>{NAMES[p]=cleanName(e.target.value)||DEFN[p];localStorage.setItem('domino.names',JSON.stringify(NAMES));buildLabels();updLabels()});$('m_new').onclick=()=>inGame()?confirmBox('Se perderá la partida actual.',newMatch):newMatch();$('m_cancel').onclick=()=>confirmBox('Se cancelará la partida y se borrará la partida guardada.',cancelMatch);
$('m_undo').onclick=()=>{closeMenu();undo()};$('m_rules').onclick=()=>showModal('Reglas',RULES,'Volver',openMenu);$('m_log').onclick=showLog;$('m_rv').onclick=review;$('m_rep').onclick=()=>showReport(openMenu);
$('o_auto').onchange=e=>{G.auto=e.target.checked;updPanel();log('sistema',G.auto?'La IA juega por ti':'Vuelves a jugar tú');if(G.auto&&G.resolve){const m=brains[0].decide(G);finishHuman(m)}};
$('o_spd').oninput=e=>spd(+e.target.value);$('o_snd').onchange=e=>{SND=e.target.checked;localStorage.setItem('domino.sound',SND?'1':'0');sfx()};
$('o_tgt').onchange=e=>{TARGET=+e.target.value;localStorage.setItem('domino.target',TARGET);updScore()};
$('o_forget').onclick=()=>{learner.reset();updPanel();$('o_forget').textContent='Perfil borrado'}}

function pushHist(d,e,nt){if(!G.hist)G.hist=[];const t=G.turn;G.turn=nt;const s=snap();G.turn=t;G.hist.push({s,d,e})}
function humanExpl(m){const r=reasons(feats(0,G,m,brains[0]),true,0);let h=`<p class="rec"><b>Tú</b> juegas <b>${mName(m,G.ends)}</b>.</p><ul>${r.map(li).join('')}</ul>`;
if(G.tut&&G.tut.length>1){const b=G.tut[0];h+=b.m.id===m.id&&b.m.side===m.side?'<p>✅ Era la jugada que recomendaba el tutor.</p>':`<p>🎓 El tutor prefería <b>${mName(b.m,G.ends)}</b>.</p>`}return h}
function showStep(i){const n=G.hist.length;G.rv=i=Math.max(0,Math.min(n-1,i));const en=G.hist[i],s=JSON.parse(en.s);Object.assign(G,s.g);Object.assign(G,{reveal:G.rvAll,playable:null,hint:null});hideGhosts();
for(const id of G.played){const p=G.place[id];tween(R.meshes[id],V(p.x,H/2,p.z),qFlat(p.r),300,0)}layoutHands();updLabels();updCounter();updScore();
$('rvn').textContent=`${i} / ${n-1}`;$('rvplay').style.display=G.reviewEnd||i===n-1?'none':'';
coach(`🔍 Repaso · paso ${i} de ${n-1}`,(en.e&&en.e.startsWith('<p class="rec">')?'':`<p class="rec">${en.d}</p>`)+(en.e||''));msg(i===n-1?'Repaso: estado actual':`Repaso: paso ${i}`)}
function review(){if(!G.hist||G.hist.length<2)return msg('Aún no hay jugadas que repasar');G.gen++;G.resolve=null;G.menu=false;hideGhosts();G.reviewEnd=G.phase==='end';G.reviewing=true;G.rvAll=G.reviewEnd;$('rva').checked=G.rvAll;
$('modal').classList.add('hidden');$('review').classList.remove('hidden');log('sistema','Repaso de la mano');showStep(G.hist.length-1)}
function exitReview(play){const n=G.hist.length,i=play?G.rv:n-1;G.reviewing=false;$('review').classList.add('hidden');$('coach').classList.add('hidden');resize();
if(G.reviewEnd){G.rvAll=true;showStep(n-1);$('coach').classList.add('hidden');resize();showEnd();return}
if(play){G.hist.length=i+1;G.undo=[];log('juego',`Se juega de nuevo desde el paso ${i}`)}const s=G.hist[i].s;restore(s)}
function showEnd(){showModal(...G.endArgs);$('m_rev').onclick=review;$('m_rep2').onclick=()=>showReport(showEnd)}

const DEFN=['Tú','Rival Este','Compañero','Rival Oeste'];
const cleanName=s=>String(s||'').replace(/[<>&"]/g,'').trim().slice(0,14);
function backupData(){const d={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k&&k.startsWith('domino.'))d[k]=localStorage.getItem(k)}return JSON.stringify({app:'domino-3d',v:1,date:new Date().toISOString(),data:d})}
function exportBackup(){const j=backupData(),name=`domino-backup-${new Date().toISOString().slice(0,10)}.json`;log('sistema','Exportando copia de seguridad');
if(window.AndroidBridge)AndroidBridge.exportBackup(j,name);else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([j],{type:'application/json'}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000);onBackupExported(true)}}
function importBackup(){if(window.AndroidBridge)AndroidBridge.importBackup();else{const i=document.createElement('input');i.type='file';i.accept='.json,application/json';i.onchange=()=>{const f=i.files[0];if(f)f.text().then(onBackupImported)};i.click()}}
window.onBackupExported=ok=>{log('sistema',ok?'Copia de seguridad exportada':'Exportación cancelada');const b=$('b_exp');if(b)b.textContent=ok?'✅ Copia guardada':'⬇ Exportar copia'};
window.onBackupError=e=>{log('error','Copia de seguridad: '+e);showModal('No se pudo completar',`<p>${String(e).replace(/</g,'&lt;')}</p>`,'Volver',openMenu)};
window.onBackupImported=t=>{let o;try{o=JSON.parse(t)}catch(e){return onBackupError('El archivo no es una copia válida.')}if(!o||o.app!=='domino-3d'||!o.data)return onBackupError('Ese archivo no es una copia de seguridad de Dominó 3D.');
showModal('Importar copia',`<p>Copia del ${new Date(o.date).toLocaleString()}.</p><p>Se sustituirán lo aprendido, estadísticas, ajustes, nombres, registro y partida guardada actuales.</p><div class="mrow"><button id="iy">Importar</button><button id="in">Cancelar</button></div>`,null);
$('iy').onclick=()=>{G.gen++;Object.keys(localStorage).filter(k=>k.startsWith('domino.')).forEach(k=>localStorage.removeItem(k));for(const[k,v]of Object.entries(o.data))if(k.startsWith('domino.'))localStorage.setItem(k,v);localStorage.setItem('domino.imported',o.date||'1');location.reload()};$('in').onclick=openMenu};
function labPos(p){const n=Math.max(1,G.hands[p].length),rv=G.reveal,sp=p===0?(rv?1.6:1.72):1.45,half=(n-1)/2*sp+.75;
return[[V(-half-.5,rv?.3:1.7,rv?11.4:11.3),'translate(-100%,-50%)'],[V(15.3,.4,-half-.5),'translate(-50%,-100%)'],[V(half+.5,rv?.3:1.3,-12.3),'translate(0,-50%)'],[V(-15.3,.4,half+.5),'translate(-50%,0)']][p]}

const TUTB=350;
const SEAT=['Sur','Este','Norte','Oeste'];
function compareR(fb,fc){const o=[];if(fb.dom&&!fc.dom)o.push('Con ella dominabas y ganabas la mano.');
if(fb.nextPlay>fc.nextPlay)o.push(`Te deja más fichas que casan con los extremos (${fb.nextPlay} frente a ${fc.nextPlay}): menos riesgo de pasar.`);
if(fb.lv!=null&&fc.lv!=null&&fb.cntLv>fc.cntLv)o.push(`Deja abierto un número del que llevas más fichas (el ${fb.lv}: ${fb.cntLv}, frente al ${fc.lv}: ${fc.cntLv}).`);
if(fb.pips>=fc.pips+3)o.push(`Te quitas una ficha de más puntos (${fb.pips} frente a ${fc.pips}) por si la mano se cierra.`);
if(fb.variety>fc.variety)o.push('Conservas más variedad de números en la mano para responder a lo que salga.');
if(fb.dbl&&!fc.dbl)o.push('Te quitas un doble, que es la ficha más fácil de que se quede atrapada.');return o}
function evalHuman(m){const an=G.tut;if(!an||an.length<2)return{only:true};const best=an[0],ch=an.find(x=>x.m.id===m.id&&x.m.side===m.side)||best,loss=Math.max(0,(best.v+best.b)-(ch.v+ch.b));let why='',because=[],against=[];
if(ch!==best){const rb=reasons(feats(0,G,best.m,brains[0]),true,0),rc=reasons(feats(0,G,m,brains[0]),true,0);because=rb.filter(r=>r.s>0&&!rc.some(q=>q.t===r.t)).map(r=>r.t);for(const t of compareR(feats(0,G,best.m,brains[0]),feats(0,G,m,brains[0])))if(!because.some(b=>b.slice(0,20)===t.slice(0,20)))because.push(t);because=because.slice(0,4);against=rc.filter(r=>r.s<0&&!rb.some(q=>q.t===r.t)).map(r=>r.t);why=against[0]||because[0]||''}
return{played:mName(m,G.ends),because,against,best:mName(best.m,G.ends),ok:ch===best,loss:+loss.toFixed(1),opts:an.slice(0,4).map(x=>[mName(x.m,G.ends),+(x.v+x.b).toFixed(1)]),why}}
const curRec=()=>G.rec&&G.rec.length?G.rec[G.rec.length-1]:null;
function recMove(o){const r=curRec();if(r)r.moves.push(o)}
function decisions(){const out=[];(G.rec||[]).forEach(h=>h.moves.forEach((mv,i)=>{if(mv.p===0&&mv.ev&&!mv.ev.only)out.push({h:h.n,i:i+1,mv})}));return out}
function adviceList(ds){const bad=ds.filter(d=>d.mv.ev.loss>=2),c=re=>bad.filter(d=>re.test([...(d.mv.ev.because||[]),...(d.mv.ev.against||[]),d.mv.ev.why].join(' '))).length,a=[];
if(c(/compañero/i)>=2)a.push('Respeta el número de tu compañero: tapárselo o dejarle números a los que ya pasó le corta el juego.');
if(c(/pasar/i)>=2)a.push('Antes de jugar, mira qué te queda: procura tener ficha para los dos extremos y no quedarte sin salida.');
if(c(/doble/i)>=2)a.push('Suelta los dobles antes: un doble solo casa con un número y es fácil que se quede atrapado.');
if(c(/rival/i)>=2)a.push('Fíjate en el número que juega el rival y tápaselo cuando puedas.');
if(c(/gorda|puntos/i)>=2)a.push('Cuando los rivales van cortos de fichas, suelta las gordas: si cierran, te las cuentan.');
if(c(/pasó|pasar otra vez/i)>=1)a.push('Cuando un rival pasa a un número, apúntalo y vuelve a ponérselo ("ahórcalo").');
if(!a.length&&bad.length)a.push('Revisa tus jugadas marcadas con ⚠️ en el repaso: el tutor explica en cada una qué conseguía la alternativa.');
if(!bad.length&&ds.length)a.push('¡Muy buena partida! Casi todas tus decisiones coinciden con el tutor.');return a}
function matchText(){const d=new Date(),L=[],nm=p=>`${NAMES[p]} (${SEAT[p]})`,ds=decisions();
L.push(`PARTIDA DE DOMINÓ POR PAREJAS — ${d.toLocaleString()}`,'',
'Para el analista (experto o IA): soy el jugador Sur. Analiza mis decisiones mano a mano: dime qué jugadas fueron errores, qué habría jugado un experto y por qué, y qué patrones debo corregir. Ten en cuenta qué podía saber yo en cada momento (solo mis fichas, las jugadas y los pases), no las fichas ocultas.','',
'REGLAS: dominó por parejas, doble seis, estilo español/latino. 4 jugadores, 7 fichas cada uno, sin pozo. Turno antihorario: Sur → Este → Norte → Oeste. Primera mano sale el 6|6 obligatorio; después sale quien ganó la mano anterior. Dominó: la pareja ganadora suma los puntos de la pareja rival. Tranque: gana la pareja con menos puntos y suma los de la rival. Partida a '+TARGET+'.','',
`PAREJAS: ${nm(0)} y ${nm(2)} contra ${nm(1)} y ${nm(3)}.`,`Marcador: Nosotros ${G.scores[0]} – Ellos ${G.scores[1]}.`,'');
(G.rec||[]).forEach(h=>{L.push(`=== MANO ${h.n} · sale ${NAMES[h.starter]} ===`,'Fichas iniciales:');[0,1,2,3].forEach(p=>L.push(`  ${nm(p)}: ${h.init[p].join(' ')}`));L.push('Jugadas (extremos de la mesa tras cada jugada):');
h.moves.forEach((mv,i)=>{let s=`  ${String(i+1).padStart(2)}. ${NAMES[mv.p]}: `+(mv.pass?`pasa (extremos ${mv.ends})`:`${mv.t}${mv.on==null?' de salida':' sobre el '+mv.on} → ${mv.ends}`);
if(mv.ev&&!mv.ev.only){if(mv.ev.ok)s+='   [tutor: ✓ mejor jugada]';else{s+=`\n        TUTOR: Moviste ${mv.ev.played||mv.t}. Debiste mover ${mv.ev.best} (≈${mv.ev.loss} pts mejor de media).`;(mv.ev.because||[]).forEach(t=>s+=`\n          + ${t}`);(mv.ev.against||[]).forEach(t=>s+=`\n          - Tu jugada: ${t}`);if(!(mv.ev.because||[]).length&&!(mv.ev.against||[]).length)s+='\n          + Las simulaciones de las fichas ocultas le dan mejor resultado.'}s+=`\n        opciones valoradas: ${mv.ev.opts.map(o=>o[0]+' ('+(o[1]>=0?'+':'')+o[1]+')').join(', ')}`}L.push(s)});
const r=h.result;if(r){L.push(`Resultado: ${r.type==='dominó'?'dominó de '+r.by:'tranque'}. ${r.win<0?'Empate, nadie suma.':(r.win===0?'Nosotros':'Ellos')+' suman '+r.pts+'.'} Marcador ${r.scores[0]}-${r.scores[1]}.`);L.push('Fichas que quedaron: '+[0,1,2,3].map(p=>`${NAMES[p]}: ${r.left[p].join(' ')||'—'} (${r.pips[p]})`).join(' · '))}else L.push('(mano en curso)');L.push('')});
const ok=ds.filter(x=>x.mv.ev.ok).length,loss=ds.reduce((s,x)=>s+x.mv.ev.loss,0);
L.push('=== RESUMEN DEL TUTOR ===',`Decisiones con alternativa: ${ds.length}. Coinciden con el tutor: ${ok} (${ds.length?Math.round(ok/ds.length*100):0}%). Pérdida total estimada: ${loss.toFixed(1)} puntos.`);
adviceList(ds).forEach(a=>L.push('- '+a));
L.push('',`Estilo detectado por mi compañero IA (tras ${Math.round(learner.d.hands)} manos): agresividad ${Math.round(learner.aggr()*100)}%, apoyo al compañero ${Math.round(learner.sup()*100)}%, defensa ${Math.round(learner.kill()*100)}%, fiabilidad de la salida ${Math.round(learner.rel()*100)}%.`,
'','Nota: las valoraciones del tutor son la media de puntos de miles de simulaciones de las fichas ocultas (Monte Carlo); son estimaciones, no verdades absolutas.');
return L.join('\n')}
function saveText(t,name){if(window.AndroidBridge&&AndroidBridge.saveFile)AndroidBridge.saveFile(t,name,'text/plain');else{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([t],{type:'text/plain;charset=utf-8'}));a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),3000);onFileSaved(true)}}
window.onFileSaved=ok=>{log('sistema',ok?'Partida exportada':'Exportación cancelada');const b=$('r_save');if(b)b.textContent=ok?'✅ Guardada':'⬇ Guardar .txt'};
function shareText(t){if(window.AndroidBridge&&AndroidBridge.shareText)AndroidBridge.shareText(t);else if(navigator.share)navigator.share({title:'Partida de dominó',text:t}).catch(()=>{});else copyText(t,'r_share')}
function copyText(t,id){const done=()=>{const b=$(id);if(b)b.textContent='✅ Copiado'};(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(done,()=>{const ta=document.createElement('textarea');ta.value=t;document.body.appendChild(ta);ta.select();document.execCommand('copy');ta.remove();done()})}
function showReport(back){const ds=decisions(),ok=ds.filter(x=>x.mv.ev.ok).length,loss=ds.reduce((s,x)=>s+x.mv.ev.loss,0),top=ds.filter(x=>x.mv.ev.loss>=2).sort((a,b)=>b.mv.ev.loss-a.mv.ev.loss).slice(0,5);
const pct=ds.length?Math.round(ok/ds.length*100):0;
showModal('📊 Informe del tutor',`<p>Decisiones con alternativa: <b>${ds.length}</b> · coinciden con el tutor: <b>${ok} (${pct}%)</b> · pérdida estimada: <b>${loss.toFixed(1)} pts</b>.</p>
${top.length?`<h4>Tus jugadas más mejorables</h4><ul>${top.map(x=>{const e=x.mv.ev,b=e.because||[],a=e.against||[];return`<li><b>Mano ${x.h}, jugada ${x.i}.</b> Moviste <b>${e.played||x.mv.t}</b>. Debiste mover <b>${e.best}</b> (≈${e.loss} pts mejor de media) porque:<ul>${b.map(t=>`<li class="pos">${t}</li>`).join('')}${a.map(t=>`<li class="neg">Tu jugada: ${t}</li>`).join('')}${!b.length&&!a.length?'<li>Las simulaciones de las fichas ocultas le dan mejor resultado.</li>':''}</ul></li>`}).join('')}</ul>`:''}
<h4>Consejos</h4><ul>${adviceList(ds).map(a=>`<li>${a}</li>`).join('')||'<li>Juega alguna mano para tener informe.</li>'}</ul>
<h4>Exportar para un experto</h4><p class="small">Texto completo de la partida: fichas iniciales, cada jugada y pase, valoración del tutor en tus decisiones y resultado. Puedes enviárselo a un jugador experto o pegarlo en una IA como Claude para que lo analice.</p>
<div class="mrow"><button id="r_save">⬇ Guardar .txt</button><button id="r_share">📤 Compartir</button><button id="r_copy">📋 Copiar</button><button id="r_back">Volver</button></div>`,null);
const name=`domino-partida-${new Date().toISOString().slice(0,16).replace(/[T:]/g,'-')}.txt`;$('r_save').onclick=()=>saveText(matchText(),name);$('r_share').onclick=()=>shareText(matchText());$('r_copy').onclick=()=>copyText(matchText(),'r_copy');$('r_back').onclick=back||openMenu}

function newMatch(){G.menu=false;G.rec=[];setPause(false);log('sistema',`Nueva partida a ${TARGET} puntos`);G.scores=[0,0];G.handNo=0;G.lastWinner=-1;startHand()}
async function startHand(){const gen=++G.gen;$('modal').classList.add('hidden');hideGhosts();G.resolve=null;G.handNo++;updScore();
const deck=[...Array(28).keys()];for(let i=27;i>0;i--){const j=Math.random()*(i+1)|0;[deck[i],deck[j]]=[deck[j],deck[i]]}
G.hands=[0,1,2,3].map(p=>deck.slice(p*7,p*7+7).sort((x,y)=>x-y));G.init=G.hands.map(h=>h.slice());
Object.assign(G,{tut:null,ends:null,played:[],passes:0,sig:[-1,-1,-1,-1],log:[],lead:null,reveal:false,playable:null,hint:null,arms:null,place:{},menu:false});
brains.forEach(b=>b.reset());R.meshes.forEach((m,i)=>{m.position.set((i%7-3)*.3,H/2+(i/7|0)*H,0);m.quaternion.copy(qFlat(Math.PI/2).multiply(new THREE.Quaternion().setFromAxisAngle(V(1,0,0),Math.PI)));m.userData.body.material.emissive.setHex(0);m.userData.face.material.color.setHex(0xffffff)});
if(G.lastWinner<0){G.turn=G.hands.findIndex(h=>h.includes(27));G.forced=27}else{G.turn=G.lastWinner;G.forced=null}
updLabels();msg('Repartiendo…');await sleep(300);layoutHands();await sleep(900);if(gen!==G.gen)return;
msg(G.forced!=null?`Sale ${NAMES[G.turn]} con el 6|6`:`Sale ${NAMES[G.turn]}`);G.starter=G.turn;G.undo=[];G.hist=[];if(!G.rec)G.rec=[];G.rec.push({n:G.handNo,starter:G.turn,init:G.hands.map(h=>h.map(id=>T[id].join('|'))),moves:[],result:null});pushHist('Reparto de fichas',`<p>Sale ${NAMES[G.turn]}${G.forced!=null?' con el 6|6':''}.</p>`,G.turn);log('mano',`Mano ${G.handNo}: sale ${NAMES[G.turn]}`);runLoop(gen)}
async function runLoop(gen){try{while(true){if(gen!==G.gen)return;G.phase='play';saveGame();updCounter();const p=G.turn;let ms=moves(G.hands[p],G.ends);if(G.forced!=null)ms=ms.filter(m=>m.id===G.forced);updLabels();
if(!ms.length){bubble(p,'Paso');msg(`${NAMES[p]} pasa`);log('juego',`${NAMES[p]} pasa (${G.ends.join('-')})`);sfx(160,.08,'sine');brains.forEach(b=>b.pass(p,G.ends));G.passes++;recMove({p,pass:true,ends:G.ends.join('-')});pushHist(p===0?'Pasas':`${NAMES[p]} pasa`,`<p>No tiene ninguna ficha con el ${G.ends[0]} ni con el ${G.ends[1]}. Apúntalo: ya sabes que le faltan esos números.</p>`,(p+1)%4);await sleep(900);if(gen!==G.gen)return;if(G.passes>=4)return endHand(-1);G.turn=(p+1)%4;continue}
let m;if(p===0&&!G.auto){G.undo.push({s:snap(),h:G.hist.length});m=await humanMove(ms);if(gen!==G.gen)return;recordHuman(ms,m);G.evRec=evalHuman(m);G.histE=humanExpl(m);if(G.tutor)tutorJudge(m);G.lastExpl=''}else{await waitPause(gen);if(gen!==G.gen)return;if(p!==0)msg(`Piensa ${NAMES[p]}…`);await sleep(900);if(gen!==G.gen)return;m=brains[p].decide(G);G.lastExpl=explainAI(p,m);G.histE=G.lastExpl}
doPlay(p,m);if(G.lastExpl&&G.step)setPause(true);await sleep(800);if(gen!==G.gen)return;if(!G.hands[p].length)return endHand(p);G.turn=(p+1)%4}}catch(e){log('error','Error en la partida: '+(e.stack||e))}}
function recordHuman(ms,m){if(ms.length<2||G.auto)return;G.log.push({opts:ms.map(o=>({id:o.id,e:play(G.ends,o.id,o.side)})),ci:ms.indexOf(m),ends:G.ends,ps:G.sig[2],os:G.sig[3]})}
function doPlay(p,m){const before=G.ends,spot=boardSpot(m.id,m.side,before);G.ends=play(before,m.id,m.side);G.arms=spot.arms;
if(!before)G.lead={p,id:m.id,forced:G.forced!=null};G.forced=null;G.passes=0;G.hands[p].splice(G.hands[p].indexOf(m.id),1);G.played.push(m.id);G.sig[p]=G.ends[m.side<0?0:m.side];
brains.forEach(b=>b.see(p,m.id,m.side,before,G.ends));G.place[m.id]={x:spot.x,z:spot.z,r:spot.r};setTimeout(()=>sfx(260+Math.random()*60),480*SPEED);log('juego',`${NAMES[p]} juega ${T[m.id].join('|')}${m.side<0?' (salida)':' sobre el '+before[m.side]}`);tween(R.meshes[m.id],V(spot.x,H/2,spot.z),qFlat(spot.r),520,2.2);layoutHands();updLabels();
const[a,b]=T[m.id];msg(`${NAMES[p]} juega ${a}|${b}`);if(p!==0||G.auto)bubble(p,`${a}|${b}`);recMove({p,t:`${a}|${b}`,on:before?before[m.side]:null,ends:G.ends.join('-'),ev:p===0&&!G.auto?G.evRec:null});G.evRec=null;pushHist(`${p===0?'Tú juegas':NAMES[p]+' juega'} ${a}|${b}${before?' sobre el '+before[m.side]:' de salida'}`,G.histE||'',(p+1)%4);G.histE=''}
async function endHand(dom){const r=result(G.hands,dom);G.reveal=true;G.turn=-1;layoutHands();updLabels();
if(r.win>=0)G.scores[r.win]+=r.pts;
if(dom>=0)G.lastWinner=dom;else if(r.win>=0){const a=r.win,b=a+2;G.lastWinner=pipsOf(G.hands[a])<=pipsOf(G.hands[b])?a:b}else G.lastWinner=(G.starter+1)%4;
G.undo=[];{const cr=curRec();if(cr)cr.result={type:dom>=0?'dominó':'tranque',by:dom>=0?NAMES[dom]:null,win:r.win,pts:r.pts,left:G.hands.map(h=>h.map(id=>T[id].join('|'))),pips:G.hands.map(pipsOf),scores:G.scores.slice()}}if(!G.auto)learner.endHand(G);updScore();updCounter();
const over=G.scores.some(s=>s>=TARGET);let title=dom>=0?`¡Dominó de ${NAMES[dom]}!`:'¡Tranque!';
const rows=[0,1,2,3].map(p=>`<tr><td>${NAMES[p]}</td><td>${G.hands[p].map(id=>T[id].join('|')).join('  ')||'—'}</td><td>${pipsOf(G.hands[p])} pts</td></tr>`).join('');
let body=`<table>${rows}</table><p>${r.win<0?'Empate a puntos: nadie suma.':`<b>${r.win===0?'Nosotros':'Ellos'}</b> sumáis ${r.pts} puntos.`}</p>`;
if(!G.auto&&learner.d.hands>=1)body+=`<p style="opacity:.8">Tu compañero ha actualizado lo que sabe de tu forma de jugar.</p>`;
if(over){const won=G.scores[0]>=TARGET;stats(won?'w':'l');title=won?'🏆 ¡Ganáis la partida!':'Perdéis la partida';body+=`<p>Resultado final: ${G.scores[0]} – ${G.scores[1]}</p>`}
G.phase='end';if(over)localStorage.removeItem('domino.save');else saveGame();log('mano',`${title.replace(/<[^>]+>/g,'')} · ${G.scores[0]}-${G.scores[1]}`);sfx(660,.15,'sine');updPanel();await sleep(1100);G.endArgs=[title,body+'<div class="mrow"><button id="m_rev">🔍 Repasar la mano</button><button id="m_rep2">📊 Informe</button></div>',over?'Nueva partida':'Siguiente mano',over?newMatch:startHand];showEnd()}
function showModal(t,b,btn,fn){if(t!=='📜 Registro')LOG.open=false;$('mt').innerHTML=t;$('mb').innerHTML=b;$('mok').style.display=btn?'':'none';$('mok').textContent=btn||'';$('mok').onclick=fn;$('modal').classList.remove('hidden')}
const RULES=`<p>Variante: <b>dominó por parejas, estilo español/latino, doble seis</b>.</p><ul>
<li>4 jugadores en 2 parejas: tú y tu compañero (enfrente) contra los rivales de los lados.</li>
<li>7 fichas por jugador, sin pozo. Se juega en sentido antihorario (hacia la derecha).</li>
<li>Primera mano: sale quien tiene el 6|6 y debe jugarlo. Después sale quien ganó la mano anterior, con la ficha que quiera.</li>
<li>Si puedes jugar, debes hacerlo; si no, pasas.</li>
<li>Dominó: quien se queda sin fichas gana la mano y su pareja suma los puntos de la pareja rival.</li>
<li>Tranque (nadie puede jugar): gana la pareja con menos puntos y suma los de la rival; si empatan, nadie suma.</li>
<li>Gana la primera pareja que llega a los puntos elegidos (100 por defecto; se cambia en el menú).</li></ul><p><b>🔍 Repasar:</b> rebobina y avanza la mano jugada a jugada con su explicación; puedes ver las fichas de todos y volver a jugar desde cualquier punto.</p><p><b>Atajos:</b> ← → en el repaso, espacio = pausa/reanudar, U o Ctrl+Z = deshacer, H = pista, Esc = menú.</p>
<p><b>Para aprender:</b> activa <b>🎓 Tutor</b> y te sugerirá una ficha en cada turno explicando por qué esa y no otra, y valorará tu jugada. Con <b>⏸ Pausa</b> o <b>Paso a paso</b> la partida se detiene y se explica la última jugada de la IA.</p><p>Tu compañero IA cuenta las fichas jugadas, deduce lo que tiene cada uno por sus pases y salidas, y aprende tu estilo (agresivo o conservador, si apoyas sus números, si tu salida indica tu palo fuerte). Lo recuerda entre partidas.</p>`;
function init(){try{LOG.a=JSON.parse(localStorage.getItem('domino.log'))||[]}catch(e){}log('sistema','Juego iniciado');learner.load();buildLabels();initScene();updPanel();updCounter();
$('menu').onclick=openMenu;$('rev').onclick=()=>G.reviewing?exitReview(false):review();$('rv0').onclick=()=>showStep(0);$('rvp').onclick=()=>showStep(G.rv-1);$('rvf').onclick=()=>showStep(G.rv+1);$('rvl').onclick=()=>showStep(G.hist.length-1);$('rva').onchange=e=>{G.rvAll=e.target.checked;showStep(G.rv)};$('rvplay').onclick=()=>exitReview(true);$('rvx').onclick=()=>exitReview(false);$('undo').onclick=undo;$('reset').onclick=()=>{learner.reset();updPanel()};$('ptoggle').onclick=()=>{$('panel').classList.toggle('off');resize()};
spd=v=>{SPEED=3*Math.pow(.7,v-1);$('speed').value=v;$('spv').textContent=['','Muy lento','Muy lento','Lento','Lento','Normal','Normal','Rápido','Rápido','Muy rápido','Muy rápido'][v];localStorage.setItem('domino.speed',v)};spd(+(localStorage.getItem('domino.speed')||4));$('speed').oninput=e=>spd(+e.target.value);
$('hint').onclick=()=>{if(G.resolve)tutorAdvise()};$('tutor').onchange=e=>{G.tutor=e.target.checked;if(G.tutor&&G.resolve)tutorAdvise();if(!G.tutor){$('coach').classList.add('hidden');resize()}};$('pause').onclick=()=>setPause(!G.paused);$('step').onchange=e=>G.step=e.target.checked;$('cclose').onclick=()=>{$('coach').classList.add('hidden');resize()};
addEventListener('keydown',e=>{if(e.target.tagName==='INPUT'||e.target.tagName==='SELECT')return;if(e.key===' '){e.preventDefault();setPause(!G.paused)}else if(e.key==='z'&&(e.ctrlKey||e.metaKey)||e.key==='u')undo();else if(e.key==='Escape')$('modal').classList.contains('hidden')?openMenu():G.menu&&closeMenu();else if(G.reviewing&&e.key==='ArrowLeft')showStep(G.rv-1);else if(G.reviewing&&e.key==='ArrowRight')showStep(G.rv+1);else if(e.key==='h')$('hint').click()});
if(innerWidth<1500||innerHeight<520)$('panel').classList.add('off');const imp=localStorage.getItem('domino.imported');if(imp){localStorage.removeItem('domino.imported');log('sistema','Copia de seguridad importada ('+imp+')')}resize();startScreen()}
init();
