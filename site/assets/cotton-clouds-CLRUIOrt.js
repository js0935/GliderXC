import{Or as e,Pr as t,Vr as n,Wr as r,Xa as i,zr as a}from"./abertura-A0GX5AKb.js";import{$a as o,Ep as s,Gm as c,Hm as l,Hp as u,Im as d,Ip as f,Km as p,Lp as m,Ls as h,Mf as g,Mp as _,Op as v,Qa as y,Qm as b,Qp as x,Sp as S,Up as C,Vs as w,Xa as T,Ya as E,Za as ee,am as D,ao as O,co as te,do as k,eo as ne,fh as A,fo as re,gh as ie,hm as j,io as M,jf as ae,lh as oe,lo as se,mh as N,mm as P,mp as ce,no as F,oo as le,ph as I,ro as ue,so as de,st as fe,to as pe,uh as me,uo as L,up as R,ym as he,yp as ge}from"./jogo-comum-Gy6qNQcZ.js";import{jo as _e}from"./jogo-menu-WZlzL_YG.js";function ve(e,t){return Math.max(0,Math.min(Math.floor(e),18*Math.max(0,t)))}function z(e,t){return ve(4*e,t)}var ye=class{constructor(){i(this,`sink`,O()),i(this,`stats`,{banks:0,detailed:0,impostor:0,budget:0,source:0,cards:0}),i(this,`source`,null),i(this,`farBanks`,[]),i(this,`revision`,0),i(this,`banks`,[]),i(this,`dirty`,!0),i(this,`budget`,-1),i(this,`eye`,new I(1/0,0,0))}reset(e,t,n,r=2,i=!0){let a=new Map(this.banks.map(e=>[e.key,e.far])),o=new Map;for(let t=0;t<e.count;t++){let n=t*4,r=`${Math.floor((e.place[n]+1300)/2600)},${Math.floor((e.place[n+1]+1300)/2600)}`,i=o.get(r);i||(i=[],o.set(r,i)),i.push(t)}this.source=e,this.banks=[];for(let[t,n]of o){if(!n.length)continue;let r=new R;for(let t of n){let n=t*4,i=e.place[n],a=e.place[n+1],o=e.place[n+2];r.expandByPoint(new I(i-o,e.level[n+2]-.3*o,a-o)),r.expandByPoint(new I(i+o,e.level[n+1]+e.place[n+3],a+o))}let i=r.getCenter(new I),o=Math.max(r.max.x-r.min.x,r.max.z-r.min.z)/2;this.banks.push({key:t,indices:n,box:r,center:i,radius:o,far:a.get(t)??!0,distance:0})}this.dirty=!0,this.stats.source=e.count,this.stats.banks=this.banks.length}update(e,t,n,r=4e3,i=5e3){if(!this.source)return!1;let a=this.dirty||n!==this.budget||this.eye.distanceToSquared(e)>200**2;for(let n of this.banks){let o=n.far;n.distance=Math.max(0,Math.hypot(n.center.x+t.x-e.x,n.center.y-e.y,n.center.z+t.z-e.z)-n.radius),n.far=n.distance>(o?r:i),a||=o!==n.far}if(!a)return!1;this.dirty=!1,this.budget=Math.max(0,Math.floor(n)),this.eye.copy(e),this.banks.sort((e,t)=>e.distance-t.distance),this.sink.place.length<this.budget*4&&(this.sink.place=new Float32Array(this.budget*4),this.sink.level=new Float32Array(this.budget*4),this.sink.mass=new Float32Array(this.budget*4)),this.sink.count=0,this.farBanks.length=0,this.stats.detailed=0,this.stats.impostor=0,this.stats.budget=this.budget;for(let e of this.banks){if(e.far){this.sink.count+this.farBanks.length<this.budget&&this.farBanks.push(e);continue}this.stats.detailed++;for(let t of e.indices){if(this.sink.count+this.farBanks.length>=this.budget)break;let e=t*4,n=this.sink.count++*4;for(let t=0;t<4;t++)this.sink.place[n+t]=this.source.place[e+t],this.sink.level[n+t]=this.source.level[e+t],this.sink.mass[n+t]=this.source.mass[e+t]}}return this.stats.impostor=this.farBanks.length,this.stats.cards=this.sink.count+this.farBanks.length,this.revision++,!0}};function be(e){return e*e*8}var xe=new I(0,1,0);function Se(e,t){if(!e.length)return[];let n=e.reduce((e,t)=>e+t.width*t.height,0),r=Math.sqrt(t*t*.7/Math.max(n,1e-9));for(let n of e)r=Math.min(r,(t-4)/n.width,(t-4)/n.height);for(let n=0;n<24;n++,r*=.85){let n=e.map((e,t)=>({index:t,width:Math.max(8,Math.ceil(e.width*r)+4),height:Math.max(8,Math.ceil(e.height*r)+4)})).sort((e,t)=>t.height-e.height||t.width-e.width||e.index-t.index),i=[],a=[],o=0,s=!0;for(let e of n){let n=i.find(n=>n.height>=e.height&&n.x+e.width<=t);if(!n){if(o+e.height>t||e.width>t){s=!1;break}n={x:0,y:o,height:e.height},i.push(n),o+=e.height}a[e.index]={x:n.x+2,y:n.y+2,width:e.width-4,height:e.height-4},n.x+=e.width}if(s)return a}let i=Math.ceil(Math.sqrt(e.length)),a=Math.floor(t/i),o=Math.min(2,(a-1)/2);return e.map((e,t)=>({x:t%i*a+o,y:Math.floor(t/i)*a+o,width:a-2*o,height:a-2*o}))}var Ce=`
attribute vec3 aCenter;
attribute vec2 aHalf;
attribute vec4 aRect;
attribute float aDepth;
flat varying float vOriginalDepth;
flat varying float vPlaneDepth;
varying vec2 vAtlas;
void main(){vec4 p=viewMatrix*modelMatrix*vec4(aCenter,1.0);vOriginalDepth=aDepth;vPlaneDepth=p.z;
// O ladrilho foi desenhado por uma câmera no olho mirando o centro do banco (eixo z = -d): o cartão fica no plano
// perpendicular à visada, com o "para cima" do mundo, igual àquela câmera. Girar a câmera no lugar não muda a imagem.
vec3 d=normalize(p.xyz),upV=(viewMatrix*vec4(0.0,1.0,0.0,0.0)).xyz,x=normalize(cross(upV,-d)),y=cross(-d,x);
p.xyz+=x*position.x*aHalf.x+y*position.y*aHalf.y;gl_Position=projectionMatrix*p;vAtlas=aRect.xy+(position.xy*0.5+0.5)*aRect.zw;}`,we=`
uniform sampler2D uAtlas;
uniform sampler2D uAtlasDepth;
uniform vec2 uBakeProjection;
uniform mat4 projectionMatrix;
flat varying float vOriginalDepth;
flat varying float vPlaneDepth;
varying vec2 vAtlas;
void main(){vec4 c=texture2D(uAtlas,vAtlas);if(c.a<0.45)discard;gl_FragColor=vec4(c.rgb/max(c.a,0.001),1.0);
float depth=texture2D(uAtlasDepth,vAtlas).r*2.0-1.0;
float bakedZ=-uBakeProjection.y/(depth+uBakeProjection.x);
float currentZ=vPlaneDepth+bakedZ-vOriginalDepth;
gl_FragDepth=0.5*(-projectionMatrix[2][2]-projectionMatrix[3][2]/currentZ)+0.5;
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,Te=class{constructor(e,t,n){i(this,`mesh`,void 0),i(this,`stats`,{side:0,textureBytes:0,cards:0,bakes:0,bakeMs:0}),i(this,`target`,null),i(this,`scene`,new c),i(this,`camera`,new ce),i(this,`bubbleMesh`,void 0),i(this,`eye`,new I(1/0,0,0)),i(this,`revision`,-1),i(this,`dirty`,!1),i(this,`tiles`,[]),i(this,`source`,null),i(this,`drift`,new I),i(this,`baseProjection`,new P),i(this,`clearColor`,new ge),i(this,`viewport`,new N),i(this,`scissor`,new N),i(this,`sheet`,void 0),i(this,`upload`,void 0),this.sheet=e,this.upload=n,this.bubbleMesh=new j(e.geometry,t),this.bubbleMesh.frustumCulled=!1,this.scene.add(this.bubbleMesh);let r=new C;r.setIndex([0,1,2,0,2,3]),r.setAttribute(`position`,new _([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)),r.instanceCount=0;let a=new p({uniforms:{uAtlas:{value:null},uAtlasDepth:{value:null},uBakeProjection:{value:new A}},vertexShader:Ce,fragmentShader:we});this.mesh=new j(r,a),this.mesh.name=`cumulos-atlas`,this.mesh.frustumCulled=!1,this.mesh.renderOrder=1,this.mesh.onBeforeRender=(e,t)=>this.bake(e,t),this.camera.matrixAutoUpdate=!1,this.camera.matrixWorldAutoUpdate=!1}update(e,t,n,r){this.mesh.position.copy(n);let i=new I().setFromMatrixPosition(t.matrixWorld);if(e.revision===this.revision&&this.stats.side===r&&this.eye.distanceToSquared(i)<150**2)return;this.revision=e.revision,this.eye.copy(i),this.drift.copy(n),this.source=e.source,(!this.target||this.stats.side!==r)&&(this.target?.dispose(),this.target=new ie(r,r,{type:oe,format:d,depthBuffer:!0,stencilBuffer:!1,generateMipmaps:!1,minFilter:D,magFilter:D}),this.target.depthTexture=new s(r,r,me),this.mesh.material.uniforms.uAtlasDepth.value=this.target.depthTexture,this.mesh.material.uniforms.uAtlas.value=this.target.texture,this.stats.side=r,this.stats.textureBytes=be(r)),this.tiles=[];let a=[],o=[],c=[],l=[],f=[];this.baseProjection.copy(t.projectionMatrix),this.mesh.material.uniforms.uBakeProjection.value.set(this.baseProjection.elements[10],this.baseProjection.elements[14]);for(let t of e.farBanks){let e=t.box,r=t.center.clone().add(n);if(r.distanceToSquared(i)<1)continue;let s=new P().lookAt(i,r,xe).setPosition(i),l=s.clone().invert(),u=1/0,d=1/0,p=-1/0,m=-1/0,h=!1;for(let t=0;t<8;t++){let r=new I(t&1?e.max.x:e.min.x,t&2?e.max.y:e.min.y,t&4?e.max.z:e.min.z).add(n).applyMatrix4(l);if(r.z>=-1){h=!0;break}r.applyMatrix4(this.baseProjection),u=Math.min(u,r.x),p=Math.max(p,r.x),d=Math.min(d,r.y),m=Math.max(m,r.y)}let g=1.4;if(h||p<-1.4||u>g||m<-1.4||d>g)continue;u=Math.max(-1.4,u),p=Math.min(g,p),d=Math.max(-1.4,d),m=Math.min(g,m);let _=(u+p)/2,v=(d+m)/2,y=(p-u)*.51,b=(m-d)*.51;if(!(y>0&&b>0))continue;let x=-r.clone().applyMatrix4(l).z,S=new I(_*x/this.baseProjection.elements[0],v*x/this.baseProjection.elements[5],-x).applyMatrix4(s).sub(n),C=new A(y*x/this.baseProjection.elements[0],b*x/this.baseProjection.elements[5]),w=new N,T=new P().set(1/y,0,0,-_/y,0,1/b,0,-v/b,0,0,1,0,0,0,0,1);this.tiles.push({indices:t.indices,world:s,view:l,rect:w,crop:T,center:S,half:C}),o.push(S.x,S.y,S.z),c.push(C.x,C.y),a.push({width:2*y*this.baseProjection.elements[5]/this.baseProjection.elements[0],height:2*b}),f.push(-x)}let p=Se(a,r);for(let e=0;e<p.length;e++){let t=p[e],n=this.tiles[e].rect;n.set(t.x/r,t.y/r,t.width/r,t.height/r),l.push(n.x,n.y,n.z,n.w)}this.mesh.geometry.dispose();for(let[e,t,n]of[[`aCenter`,o,3],[`aHalf`,c,2],[`aRect`,l,4],[`aDepth`,f,1]])this.mesh.geometry.setAttribute(e,new u(new Float32Array(t),n));this.mesh.geometry.instanceCount=this.tiles.length,this.stats.cards=this.tiles.length,this.dirty=!0}bake(e,t){if(!this.dirty||!this.target||!this.source)return;this.dirty=!1;let n=performance.now(),r=e.getRenderTarget(),i=e.autoClear,a=e.shadowMap.autoUpdate,o=e.getClearAlpha(),s=e.getScissorTest();e.getClearColor(this.clearColor),e.getViewport(this.viewport),e.getScissor(this.scissor);let c=[];t.traverse(e=>{if(e instanceof x){let t=e.clone();t.castShadow=!1,t.matrixAutoUpdate=!1,t.matrix.copy(e.matrixWorld),this.scene.add(t),c.push(t)}}),this.scene.environment=t.environment,this.scene.fog=t.fog,this.bubbleMesh.position.copy(this.drift);try{e.autoClear=!1,e.shadowMap.autoUpdate=!1,e.setRenderTarget(this.target),e.setScissorTest(!1),e.setClearColor(0,0),e.clear(!0,!0,!1);for(let t of this.tiles){let n=this.sheet.sink,r=this.source,i=t.indices.length;n.place.length<i*4&&(n.place=new Float32Array(i*4),n.level=new Float32Array(i*4),n.mass=new Float32Array(i*4)),n.count=i;for(let e=0;e<i;e++){let i=t.indices[e]*4,a=e*4;for(let e=0;e<4;e++)n.place[a+e]=r.place[i+e],n.level[a+e]=r.level[i+e],n.mass[a+e]=r.mass[i+e]}this.upload(this.sheet),this.camera.matrixWorld.copy(t.world),this.camera.matrixWorldInverse.copy(t.view),this.camera.projectionMatrix.multiplyMatrices(t.crop,this.baseProjection),this.camera.projectionMatrixInverse.copy(this.camera.projectionMatrix).invert();let a=t.rect,o=this.stats.side/e.getPixelRatio();e.setViewport(a.x*o,a.y*o,a.z*o,a.w*o),e.setScissor(a.x*o,a.y*o,a.z*o,a.w*o),e.setScissorTest(!0),e.render(this.scene,this.camera),this.stats.bakes++}}finally{for(let e of c)this.scene.remove(e);e.setRenderTarget(r),e.setViewport(this.viewport),e.setScissor(this.scissor),e.setScissorTest(s),e.setClearColor(this.clearColor,o),e.autoClear=i,e.shadowMap.autoUpdate=a,this.stats.bakeMs=performance.now()-n}}dispose(){this.target?.dispose(),this.mesh.geometry.dispose(),this.mesh.material.dispose(),this.sheet.geometry.dispose()}};function Ee(e,t,n,r){if(!e.length||n<=0)return t;let i=new Set;for(let t of e){let e=t.cover+90.88;for(let n=Math.floor((t.y-e)/128);n<=Math.ceil((t.y+e)/128);n++)for(let a=Math.floor((t.x-e)/128);a<=Math.ceil((t.x+e)/128);a++){if(r){let e=Math.hypot(a*128-r.x,n*128-r.y);if(e>r.max+128||e<r.min-128)continue}(a*128-t.x)**2+(n*128-t.y)**2<=e*e&&i.add(`${a},${n}`)}}return Math.max(t,Math.sqrt(i.size*128*128/(.866*n)))}var De=class{constructor(){i(this,`builds`,[M(),M()]),i(this,`tiles`,[new Map,new Map]),i(this,`parts`,[[],[]]),i(this,`phase`,0),i(this,`target`,void 0),i(this,`noise`,void 0),i(this,`peak`,1),i(this,`base`,260),i(this,`cap`,0),i(this,`grouped`,!0),i(this,`eye`,new I),i(this,`work`,0),i(this,`capped`,!1),i(this,`selectedKernels`,0),i(this,`sizes`,[0,0])}start(e,t,n,r,i,a,o,s,c,l){this.parts=[[],[]],this.target=c,c.count=0,c.bridges=0,this.noise=n,this.peak=r,this.base=i,this.cap=Math.max(0,Math.floor(o)),this.grouped=s,this.phase=0,this.work=0,this.capped=!1,this.selectedKernels=0,this.eye.copy(a);for(let n=0;n<t;n++){let t=e[n],r=t.extent+2*i;if(l){let e=new R(new I(t.x-r,t.base-.3*r,-t.y-r),new I(t.x+r,t.base+4*Math.max(t.height,r),-t.y+r));if(!l.intersectsBox(e))continue}this.selectedKernels++,Math.hypot(t.x-a.x,-t.y-a.z)-t.extent<6e3&&this.parts[0].push(t),this.parts[1].push(t)}let u=this.parts[1].length?Math.max(1,Math.floor(this.cap*.22)):0;this.begin(0,this.cap-u)}begin(e,t){let n=this.builds[e],r=this.parts[e];n.grouped=this.grouped,n.maxBubbles=Math.max(0,t),n.region={x:this.eye.x,y:-this.eye.z,min:e===0?0:5e3,max:e===0?5e3:1/0},this.sizes[e]=Ee(r,this.base,t,n.region),T(r,r.length,this.tiles[e]),L(n,r,r.length,this.noise,this.peak,this.sizes[e],this.tiles[e])}append(e){let t=e.sink,n=this.target,r=n.count+t.count;if(n.place.length<r*4){let e=e=>{let t=new Float32Array(this.cap*4);return t.set(e.subarray(0,n.count*4)),t};n.place=e(n.place),n.level=e(n.level),n.mass=e(n.mass)}n.place.set(t.place.subarray(0,t.count*4),n.count*4),n.level.set(t.level.subarray(0,t.count*4),n.count*4),n.mass.set(t.mass.subarray(0,t.count*4),n.count*4),n.count=r,n.bridges+=t.bridges,this.capped||=e.capped}step(e){let t=this.work;for(;this.phase<2;){let n=this.builds[this.phase],r=n.work,i=k(n,Math.max(0,e-(this.work-t)));if(this.work+=n.work-r,!i)return!1;this.append(n),this.phase++,this.phase===1&&this.begin(1,this.cap-this.target.count)}return!0}},Oe=class{constructor(){i(this,`sink`,O(4096)),i(this,`source`,null),i(this,`blocks`,[]),i(this,`sphere`,new b),i(this,`dirty`,!1),i(this,`frame`,0),i(this,`eye`,new I),i(this,`order`,[]),i(this,`distances`,new Float64Array)}reset(e){this.source=e,this.blocks.length=0;let t=new Map;for(let n=0;n<e.count;n++){let r=n*4,i=e.place[r],a=e.place[r+1],o=e.place[r+2],s=`${Math.floor(i/2600)},${Math.floor(a/2600)}`,c=t.get(s);c||(c={box:new R,indices:[]},t.set(s,c));let l=e.level[r+2]-o,u=e.level[r+1]+e.place[r+3];c.box.expandByPoint(new I(i-o,l,a-o)),c.box.expandByPoint(new I(i+o,u,a+o)),c.indices.push(n)}for(let e of t.values())this.blocks.push({sphere:e.box.getBoundingSphere(new b),indices:e.indices,shown:!1});this.dirty=!0}update(e,t,n=this.eye){let r=this.source;if(!r)return!1;let i=this.dirty||++this.frame>=15&&this.eye.distanceToSquared(n)>1;for(let n of this.blocks){this.sphere.copy(n.sphere),this.sphere.center.add(t);let r=e.intersectsSphere(this.sphere);i||=r!==n.shown,n.shown=r}if(!i)return!1;this.dirty=!1,this.frame=0,this.eye.copy(n),this.sink.place.length<r.place.length&&(this.sink.place=new Float32Array(r.place.length),this.sink.level=new Float32Array(r.level.length),this.sink.mass=new Float32Array(r.mass.length)),this.distances.length<r.count&&(this.distances=new Float64Array(r.count)),this.order.length=0;for(let e of this.blocks)if(e.shown)for(let i of e.indices){let e=i*4;this.distances[i]=(r.place[e]+t.x-n.x)**2+(r.level[e+2]-n.y)**2+(r.place[e+1]+t.z-n.z)**2,this.order.push(i)}this.order.sort((e,t)=>this.distances[e]-this.distances[t]||e-t);let a=0;for(let e of this.order){let t=e*4,n=a++*4;for(let e=0;e<4;e++)this.sink.place[n+e]=r.place[t+e],this.sink.level[n+e]=r.level[t+e],this.sink.mass[n+e]=r.mass[t+e]}return this.sink.count=a,!0}},B={inner:12e3,outer:5e4,ratio:1.15,squareMargin:800,widthFrom:.45,widthTo:.75,widthMin:600,widthMax:2800,aspectWeak:.3,aspectStrong:.8,fullWStar:2.6,overshoot:300,depthMin:200,depthMax:1500,fadeTime:120,nearFrom:6e3,nearTo:9e3};function ke(e,n,r=B){let i=t(n),a=(e.west+e.east)/2,o=(e.south+e.north)/2,s=r.ratio-1,c=Math.max(8,Math.round(2*Math.PI/s)),l=[],u=0;for(let t=r.inner;t<r.outer;t*=r.ratio,u++){let n=t*s,d=u%2*.5;for(let s=0;s<c;s++){let u=(s+d+(i()-.5))/c*2*Math.PI,f=t+i()*n,p=a+Math.sin(u)*f,m=o+Math.cos(u)*f,h=i(),g=i(),_=Math.floor(i()*1e6),v=r.squareMargin;p>e.west-v&&p<e.east+v&&m>e.south-v&&m<e.north+v||l.push({x:p,y:m,size:n,threshold:h,fill:g,shape:_})}}return l}function Ae(e){if(!Number.isFinite(e.cloudBase)||!(e.zi>0))return 0;let t=Math.max(1,h.coverZone*e.zi),n=(e.zi+t/2-e.cloudBase)/t,r=Math.min(1,Math.max(0,n));return h.coverMax*r*r}function je(e){let t=e.widthFrom,n=e.widthTo;return Math.PI/4*(n**3-t**3)/(3*Math.max(1e-6,n-t))}function Me(e,t,r,i=B,o={lit:!1,base:1/0,width:0,aspect:0}){let s=a(n(t,r));o.base=t.modelElevation+s.cloudBase;let c=Number.isFinite(s.cloudBase);o.lit=c&&e.threshold<Ae(s)/je(i);let l=Math.min(i.widthMax,Math.max(i.widthMin,e.size*(i.widthFrom+(i.widthTo-i.widthFrom)*e.fill))),u=Math.min(1,Math.max(0,s.wStar/i.fullWStar)),d=c?Math.min(i.depthMax,Math.max(i.depthMin,s.zi-s.cloudBase+i.overshoot)):i.depthMin;return o.width=l,o.aspect=Math.min(i.aspectWeak+(i.aspectStrong-i.aspectWeak)*u,d/l),o}function Ne(e){return{...e,hours:e.hours.map(e=>({...e,wind:[]}))}}function Pe(e,t=B){let n=Math.min(1,Math.max(0,(e-t.nearFrom)/Math.max(1,t.nearTo-t.nearFrom)));return n*n*(3-2*n)}var Fe=50,Ie=.05,V=512,Le=512,Re=4,H=.7,ze=6,Be=150,Ve=2e3,He=5.7,Ue=4,We=.25,Ge=200,Ke=2e3,U=e=>Number.isInteger(e)?e.toFixed(1):String(e),qe=120;function W(){return{long:1,cos:1,sin:0,turrets:0,tx:new Float64Array(6),ty:new Float64Array(6),tr:new Float64Array(6),ta:new Float64Array(6)}}function G(e,n=W()){let r=t(e*7919+17),i=Math.min(1.5,Math.max(0,h.variety));n.long=1+.35*i*(r()*2-1);let a=r()*Math.PI*2;n.cos=Math.cos(a),n.sin=Math.sin(a);let o=r()*Math.PI*2,s=.3*i*r(),c=r(),l=c<1-.55*Math.min(1,i)?1:c<1-.2*Math.min(1,i)?2:3,u=r()*Math.PI*2,d=0,f=(e,t,r,i)=>{n.tx[d]=e+Math.cos(o)*s*r,n.ty[d]=t+Math.sin(o)*s*r,n.tr[d]=i,n.ta[d]=r*r,d++};for(let e=0;e<l;e++){let t=u+e/l*Math.PI*2+.5*(r()-.5),n=e===0?.1*i*r():.24+.2*r(),a=e===0?1:1-i*(.15+.3*r());f(Math.cos(t)*n,Math.sin(t)*n,a,.42+.12*a)}for(let e=0;d<6&&e<3;e++){let t=u+.9+e/3*Math.PI*2+.7*(r()-.5),n=.45+.2*r();f(Math.cos(t)*n,Math.sin(t)*n,.55+.15*r(),.3)}return n.turrets=d,n}function K(e){let n=t(e*104729+7),r=Math.max(0,h.variety),i=Math.max(1e-9,n()),a=n(),o=Math.sqrt(-2*Math.log(i))*Math.cos(2*Math.PI*a),s=Math.sqrt(-2*Math.log(i))*Math.sin(2*Math.PI*a),c=Math.min(1.5,Math.max(.65,Math.exp(.22*r*o))),l=Math.min(1.5,Math.max(.65,Math.exp(.25*r*s))),u=n()*Math.PI*2,d=h.nudge*Math.sqrt(n());return{size:c,tall:l,dx:Math.cos(u)*d,dy:Math.sin(u)*d}}function q(e,t){let n=2166136261,r=`${t.label}|${t.hours[0]?.time??0}|${e}`;for(let e=0;e<r.length;e++)n=Math.imul(n^r.charCodeAt(e),16777619);return(n>>>0)%1000003}var Je=.3,Ye=.35,Xe=3e3,Ze=3300,Qe=`
vec3 bubbleAt = (modelMatrix * vec4(aBubble.x, 0.0, aBubble.y, 1.0)).xyz;
float bubbleR = aBubble.z;
vBubble = vec4(bubbleAt.x, bubbleAt.z, bubbleR, aBubble.w);
vLevel = aLevel;
vMass = aMass;
// a caixa da bolha: da barriga, abaixo da base, ao topo da cabeça
float bubbleLow = aLevel.z - ${U(Je*Math.sqrt(1-E*E))} * aBubble.z;
float bubbleHigh = aLevel.y + aBubble.w;
mat4 bubbleClip = projectionMatrix * viewMatrix;
vec4 bubbleCorner[8];
for (int k = 0; k < 8; k++) {
  vec3 corner = vec3(bubbleAt.x + ((k & 1) == 0 ? -bubbleR : bubbleR), (k & 2) == 0 ? bubbleLow : bubbleHigh, bubbleAt.z + ((k & 4) == 0 ? -bubbleR : bubbleR));
  bubbleCorner[k] = bubbleClip * vec4(corner, 1.0);
}
vec2 bubbleLo = vec2(1e9), bubbleHi = vec2(-1e9);
for (int k = 0; k < 8; k++) {
  vec4 a = bubbleCorner[k];
  float da = a.z + a.w;
  if (da >= 0.0) { bubbleLo = min(bubbleLo, a.xy / a.w); bubbleHi = max(bubbleHi, a.xy / a.w); }
  // as arestas que cruzam o plano de perto entram pelo ponto do corte
  for (int bit = 1; bit < 8; bit *= 2) {
    if ((k & bit) != 0) continue;
    vec4 b = bubbleCorner[k | bit];
    float db = b.z + b.w;
    if ((da >= 0.0) == (db >= 0.0)) continue;
    vec4 cut = mix(a, b, da / (da - db));
    bubbleLo = min(bubbleLo, cut.xy / cut.w);
    bubbleHi = max(bubbleHi, cut.xy / cut.w);
  }
}
bubbleLo = max(bubbleLo, vec2(-1.0));
bubbleHi = min(bubbleHi, vec2(1.0));
vec2 bubbleNdc = mix(bubbleLo, bubbleHi, position.xy * 0.5 + 0.5);
vec4 bubbleRay = inverse(projectionMatrix) * vec4(bubbleNdc, -1.0, 1.0);
vRay = bubbleRay.xyz / bubbleRay.w;
vec4 mvPosition = viewMatrix * vec4(bubbleAt.x, 0.5 * (bubbleLow + bubbleHigh), bubbleAt.z, 1.0);
gl_Position = vec4(bubbleNdc, 0.0, 1.0);
// bolha vazia, toda atrás da câmera ou fora da tela: o retângulo sai do recorte e não chega a ter pixel
if (bubbleR <= 0.0 || bubbleLo.x > bubbleHi.x || bubbleLo.y > bubbleHi.y) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);`,$e=`
{
  vec3 bRayView = normalize(vRay);
  vec3 bRay = transpose(mat3(viewMatrix)) * bRayView;
  float bR = vBubble.z;
  float bBase = vLevel.z;
  // a cabeça e o corpo: centro do equador (y da cena) e as duas meias alturas
  cottonCap = vLevel.y;
  cottonCapHeight = vBubble.w;
  float bHead = max(vBubble.w, 1e-3);
  float bBody = max(vLevel.y - bBase + ${U(1-E)} * bHead, 1e-3);
  vec3 bO = cameraPosition - vec3(vBubble.x, vLevel.y, vBubble.y);
  float bT = 1e30;
  vec3 bN = vec3(0.0, -1.0, 0.0);
  cottonFloor = 0.0;
  // o fundo, de baixo: a barriga (meia lente abaixo da base) vem antes de qualquer coisa acima dela
  if (cameraPosition.y < bBase) {
    float bF = ${U(Math.sqrt(1-E*E))} * bR;
    float bFs = ${U(1/Je)};
    vec3 bOf = cameraPosition - vec3(vBubble.x, bBase, vBubble.y);
    vec3 bOfs = vec3(bOf.x, bOf.y * bFs, bOf.z), bDfs = vec3(bRay.x, bRay.y * bFs, bRay.z);
    float bFa = dot(bDfs, bDfs), bFb = dot(bOfs, bDfs);
    float bFh = bFb * bFb - bFa * (dot(bOfs, bOfs) - bF * bF);
    if (bFh >= 0.0) {
      float bTf = (-bFb - sqrt(bFh)) / bFa;
      vec3 bPf = bOf + bTf * bRay;
      if (bTf > 0.0 && bPf.y <= 0.0) {
        bT = bTf;
        bN = vec3(bPf.x, bPf.y * bFs * bFs, bPf.z);
        cottonFloor = 1.0;
      }
    }
  }
  if (cottonFloor < 0.5) {
    // a entrada no ovo: o primeiro ponto de alguma das metades do lado dela do equador
    for (int bHalf = 0; bHalf < 2; bHalf++) {
      float bS = bR / (bHalf == 0 ? bHead : bBody);
      vec3 bOs = vec3(bO.x, bO.y * bS, bO.z);
      vec3 bDs = vec3(bRay.x, bRay.y * bS, bRay.z);
      float bQa = dot(bDs, bDs), bQb = dot(bOs, bDs);
      float bQh = bQb * bQb - bQa * (dot(bOs, bOs) - bR * bR);
      if (bQh < 0.0) continue;
      float bQs = sqrt(bQh);
      for (int bRoot = 0; bRoot < 2; bRoot++) {
        float bTr = (-bQb + (bRoot == 0 ? -bQs : bQs)) / bQa;
        vec3 bP = bO + bTr * bRay;
        if ((bHalf == 0) != (bP.y >= 0.0) || bTr >= bT) continue;
        bT = bTr;
        bN = vec3(bP.x, bP.y * bS * bS, bP.z);
      }
    }
    // sem entrada, com a câmera dentro, ou abaixo da base (o raio que passa sob o fundo chato não sobe à bolha)
    if (bT > 1e29 || bT <= 0.0 || cameraPosition.y + bT * bRay.y < bBase) discard;
  }
  vec3 bHit = cameraPosition + bT * bRay;
  vec3 bView = bRayView * bT;
  vec4 bClip = projectionMatrix * vec4(bView, 1.0);
  if (bClip.z < -bClip.w) discard;
  float bDepth = 0.5 + 0.5 * bClip.z / bClip.w;
  gl_FragDepth = bDepth;
  // pré-passada (cloud-pixel-pass.ts, #2654): na 1, só a profundidade, com o mesmo vão em volta da câmera que a cor abre
  // (\`cottonReach\`, a distância do ponto achado, é bT); na 2, a bolha atrás da mais próxima sai antes da luz. A folga só
  // deixa passar empates, que o teste de profundidade decide como sempre.
  if (uCloudPrepass > 0.5) {
    if (uCloudPrepass < 1.5) {
      if (bT < uInsideFog.y) discard;
      gl_FragColor = vec4(0.0);
      return;
    }
    if (bDepth > texelFetch(uCloudPrepassDepth, ivec2(gl_FragCoord.xy), 0).r + 1e-6) discard;
  }
  // de longe, a cor pré-iluminada; além da faixa, só ela
  cottonFar = smoothstep(${U(Xe)}, ${U(Ze)}, bT);
  if (cottonFar > 0.0) {
    cottonFarFinal = cottonFarColor(cameraPosition + bT * bRay, normalize(bN), -bRayView * bT, bT);
    if (cottonFar >= 1.0) { gl_FragColor = vec4(cottonFarFinal, 1.0); return; }
  }
  farView = -bView;
  farNormal = normalize((viewMatrix * vec4(normalize(bN), 0.0)).xyz);
  vCottonWorld = bHit;
}`,J=64;function et(e,t,n){let r=e=>e-Math.floor(e),i=17*r(e*.3183099+.1),a=17*r(t*.3183099+.1),o=17*r(n*.3183099+.1);return r(i*a*o*(i+a+o))}var Y=null;function X(){if(Y)return Y;let e=J,t=new Float32Array(4096*e);for(let n=0;n<e;n++)for(let r=0;r<e;r++)for(let i=0;i<e;i++)t[(n*e+r)*e+i]=et(i,r,n);let n=new Uint8Array(256*e*e),r=(n,r,i)=>t[(i%e*e+r%e)*e+n%e];for(let t=0;t<e;t++)for(let i=0;i<e;i++)for(let a=0;a<e;a++){let o=r(a,i,t),s=4*((t*e+i)*e+a);n[s]=Math.round(255*o),n[s+1]=Math.round(127.5*(r(a+1,i,t)-o+1)),n[s+2]=Math.round(127.5*(r(a,i+1,t)-o+1)),n[s+3]=Math.round(127.5*(r(a,i,t+1)-o+1))}let i=new S(n,e,e,e);return i.format=d,i.type=oe,i.minFilter=i.magFilter=D,i.wrapS=i.wrapT=i.wrapR=l,i.generateMipmaps=!1,i.unpackAlignment=1,i.needsUpdate=!0,Y=i,i}function tt(e){let t=new he({color:`#ffffff`,roughness:1,metalness:0,alphaHash:!0});return t.onBeforeCompile=t=>{Object.assign(t.uniforms,e,re),t.uniforms.uCloudFogStretch=fe,t.vertexShader=t.vertexShader.replace(`#include <common>`,`#include <common>
attribute vec4 aBubble;
attribute vec4 aLevel;
attribute vec4 aMass;
varying vec3 vRay;
flat varying vec4 vBubble;
flat varying vec4 vLevel;
flat varying vec4 vMass;`).replace(`#include <project_vertex>`,Qe),t.fragmentShader=t.fragmentShader.replace(`#include <common>`,`#include <common>
varying vec3 vRay;
// a bolha: centro (x, z da cena), raio e meia altura; y do centro das calotas de baixo e de cima, da base e quanto se
// desfez; a inclinação da massa (x, z), a coluna e a altura do cúmulo
flat varying vec4 vBubble;
flat varying vec4 vLevel;
flat varying vec4 vMass;
uniform mat4 projectionMatrix;
uniform vec4 uInsideFog;
uniform float uCloudPrepass;
uniform highp sampler2D uCloudPrepassDepth;
uniform float uBillows;
uniform float uCloudFogStretch;
uniform sampler2D uCottonShade;
uniform vec4 uCottonShadeRect;
uniform float uCottonShadeOn;
uniform vec2 uCottonShadeGauge;
uniform vec2 uCottonDrift;
// camadas visuais (#321, look-uniforms.ts): (lisas, contorno a mais, —, —) e a hora dourada
uniform vec4 uLook;
uniform vec4 uGolden;
uniform vec3 uRimWarm;
vec3 farView;
vec3 vCottonWorld;
#define vViewPosition farView
float cottonLift;
// 0 perto, 1 além de FAR_END: a cor de longe (\`cottonFarColor\`), já com tom, espaço de cor e névoa
float cottonFar = 0.0;
vec3 cottonFarFinal;
// 1 no fundo chato (o plano da base visto de baixo), 0 no corpo da bolha
float cottonFloor;
// y da cena do centro da calota de cima da bolha desenhada e a meia altura dela
float cottonCap;
float cottonCapHeight;
// no fundo, onde o ruído largo da ondulação é lido (x, z da cena, preso à nuvem)
vec2 cottonFrame;
// 1 no fundo e no pé da parede (o rodapé de cada bolha, até 1/5 da altura), 0 acima: o pé tem a cor e a luz do fundo
float cottonSkirt;
// o ruído de valor da grade inteira, lido da textura 3D (\`cottonNoiseTexture\`): R é o valor no nó, G, B e A a diferença
// para o vizinho de cima em x, y e z; a filtragem linear com o passo suave na coordenada dá a mesma interpolação da conta
// (até 26/10, 8 hashes por chamada, uns 2/3 do custo da nuvem no celular médio)
uniform highp sampler3D uCottonNoise;
float cottonNoise(vec3 x) {
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return textureLod(uCottonNoise, (mod(floor(x), ${U(J)}) + f + 0.5) / ${U(J)}, 0.0).r;
}
// o gradiente do mesmo ruído, pela conta (sem derivadas de tela): na direção de cada eixo a derivada da interpolação é a
// diferença dos nós, interpolada nos outros dois eixos
vec3 cottonNoiseSlope(vec3 x) {
  vec3 i = mod(floor(x), ${U(J)});
  vec3 f = fract(x);
  vec3 u = (i + f * f * (3.0 - 2.0 * f) + 0.5) / ${U(J)};
  vec3 e = (i + 0.5) / ${U(J)};
  vec3 du = 6.0 * f * (1.0 - f);
  vec3 d = vec3(textureLod(uCottonNoise, vec3(e.x, u.y, u.z), 0.0).g, textureLod(uCottonNoise, vec3(u.x, e.y, u.z), 0.0).b,
    textureLod(uCottonNoise, vec3(u.x, u.y, e.z), 0.0).a);
  return du * (2.0 * d - 1.0);
}`).replace(`#include <clipping_planes_pars_fragment>`,`#include <clipping_planes_pars_fragment>
// a cor da bolha de longe, já pronta para a tela: \`hit\` o ponto achado (cena), \`n\` a normal dele, \`view\` o vetor do ponto
// à câmera (vista) e \`reach\` a distância
vec3 cottonFarColor(vec3 hit, vec3 n, vec3 view, float reach) {
  float lift = smoothstep(0.0, 0.75 * max(vMass.w, 1.0), hit.y - vLevel.z);
  float skirt = max(cottonFloor, 1.0 - smoothstep(0.0, 0.2, lift));
  // a coluna sobre o fundo, lida na sombra pintada como de perto (com a altura da bolha, o fundo de longe saía escuro)
  float column = vMass.w;
  if (skirt > 0.0 && uCottonShadeOn > 0.5) {
    vec2 shadeUv = (vec2(hit.x, -hit.z) - uCottonShadeRect.xy) * uCottonShadeRect.z;
    float shadeIn = smoothstep(0.0, 0.06, min(min(shadeUv.x, shadeUv.y), min(1.0 - shadeUv.x, 1.0 - shadeUv.y)));
    if (shadeIn > 0.0) column = mix(column, uCottonShadeGauge.y * pow(log(clamp(textureLod(uCottonShade, shadeUv, 0.0).r, 1e-3, 1.0)) / uCottonShadeGauge.x, 0.6), shadeIn);
  }
  float thick = smoothstep(${U(h.bellyThin)}, ${U(h.bellyThick)}, column);
  vec3 belly = mix(vec3(${U(h.underside)}, ${U(h.underside+.03)}, ${U(h.underside+.09)}),
    vec3(${U(h.underside-.14)}, ${U(h.underside-.1)}, ${U(h.underside-.02)}), uLook.x);
  belly *= mix(1.0 + ${U(h.bellyDepth)}, 1.0 - ${U(h.bellyDepth)}, thick);
  belly *= 1.0 - ${U(h.bellyShade)} * thick * skirt * vec3(1.0, 0.93, 0.8);
  // as manchas largas do fundo, só a de 260 m (a fina já sumiu)
  if (skirt > 0.0) belly *= mix(1.0, 0.82 + 0.36 * (0.6 * cottonNoise(vec3((hit.xz - uCottonDrift) / 260.0, 0.5)) + 0.2), skirt);
  vec3 albedo = 0.965 * mix(belly, vec3(1.0), lift);
  albedo *= mix(1.0, mix(0.86, 1.0, smoothstep(-0.5, 0.8, (hit.y - vLevel.y) / max(vBubble.w, 1.0))), 1.0 - cottonFloor);
  vec3 nv = normalize((viewMatrix * vec4(n, 0.0)).xyz);
  vec3 whole = normalize((viewMatrix * vec4(-vMass.x, 1.0, -vMass.y, 0.0)).xyz);
  float cohesion = mix(mix(min(1.0, ${U(h.cohesion)} + 0.2), 0.7 * ${U(h.cohesion)}, lift), mix(1.0, 0.65, lift), uLook.x);
  nv = normalize(mix(nv, whole, cohesion));
  nv = normalize(mix(nv, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz), skirt));
  vec3 viewDir = normalize(view);
  float rim = pow(1.0 - abs(dot(nv, viewDir)), 2.2);
  vec3 glow = albedo * (${U(h.glow)} + ${U(h.rim)} * rim * lift);
  #if NUM_DIR_LIGHTS > 0
  vec3 sunView = directionalLights[0].direction;
  if (uGolden.y > 0.0) {
    float sunSide = smoothstep(-0.2, 0.8, dot(nv, sunView));
    albedo *= mix(vec3(1.0), mix(vec3(1.02, 0.95, 1.42), vec3(1.36, 0.944, 0.48), sunSide * (0.4 + 0.6 * lift)), 0.55 * uGolden.y);
    glow = albedo * (${U(h.glow)} + ${U(h.rim)} * rim * lift);
  }
  float behind = max(0.0, dot(-viewDir, sunView));
  glow += albedo * ${U(h.silver)} * behind * behind * behind * behind * rim;
  if (uLook.y > 0.0 || uLook.w > 0.0) glow += uRimWarm * rim * rim * max(0.0, dot(nv, sunView) + 0.3) * (0.9 * uLook.y + uLook.w * behind);
  #endif
  // a luz simples: a difusa do sol e do céu (Lambert), sem o especular nem a tabela da luz física. No Redmi do Bob a luz
  // física aqui custava 0,5 FPS (r5, 27/10), e nas fotos de calibração a diferença para a cor completa fica em 3%
  vec3 sunlit = vec3(0.0);
  #if NUM_DIR_LIGHTS > 0
  for (int i = 0; i < NUM_DIR_LIGHTS; i++) sunlit += saturate(dot(nv, directionalLights[i].direction)) * directionalLights[i].color;
  #endif
  vec3 skylit = getAmbientLightIrradiance(ambientLightColor);
  #if NUM_HEMI_LIGHTS > 0
  for (int i = 0; i < NUM_HEMI_LIGHTS; i++) skylit += getHemisphereLightIrradiance(hemisphereLights[i], nv);
  #endif
  vec4 color = vec4(BRDF_Lambert(albedo) * (sunlit + skylit) + glow, 1.0);
  #if defined(TONE_MAPPING)
  color.rgb = toneMapping(color.rgb);
  #endif
  color = linearToOutputTexel(color);
  #ifdef USE_FOG
  color.rgb = mix(color.rgb, fogColor, smoothstep(fogNear, fogFar, view.z / uCloudFogStretch));
  color.rgb = mix(color.rgb, fogColor, mix(uInsideFog.x, uInsideFog.w, smoothstep(uInsideFog.z, 2.0 * uInsideFog.z + 1.0, reach)));
  #endif
  return color.rgb;
}`).replace(`#include <normal_pars_fragment>`,`#include <normal_pars_fragment>
vec3 farNormal;
#define vNormal farNormal`).replace(`#include <clipping_planes_fragment>`,`${$e}\n#include <clipping_planes_fragment>`).replace(`#include <color_fragment>`,`#include <color_fragment>
// de dentro da nuvem, a nuvem entre a câmera e a asa não cobre a asa, e a névoa (não a casca opaca) decide o quanto do
// chão aparece
float cottonReach = distance(vCottonWorld, cameraPosition);
if (cottonReach < uInsideFog.y) discard;
diffuseColor.a *= smoothstep(uInsideFog.y, uInsideFog.z, cottonReach);
{
  // fibras: ruído em duas escalas, sombreando pouco, só perto (de longe o fio é menor que o pixel e tremeria; a nuvem lisa,
  // #321, fica no tom médio delas e não paga o ruído)
  float fiberShade = 0.965;
  if (uLook.x < 1.0 && cottonReach < 1500.0) {
    float fibers = 0.6 * cottonNoise(vCottonWorld / 9.0) + 0.4 * cottonNoise(vCottonWorld / 2.5);
    fiberShade = mix(mix(0.93 + 0.07 * fibers, 0.965, uLook.x), 0.965, smoothstep(600.0, 1500.0, cottonReach));
  }
  diffuseColor.rgb *= fiberShade;
  // fundo cinza-azulado, topo branco, pela altura dentro do cúmulo: o degradê vai até 3/4 da altura, e o fundo do cúmulo
  // alto é mais escuro que o do achatado, que a luz atravessa (céu de piloto, 21/10)
  float lift = smoothstep(0.0, 0.75 * max(vMass.w, 1.0), vCottonWorld.y - vLevel.z);
  cottonLift = lift;
  // no fundo chato vale a coluna de nuvem logo acima, lida na sombra que a luz pinta do mesmo campo (a do chão): clara na
  // borda rasa, escura no miolo alto, e a mesma de uma bolha à outra (os fundos das vizinhas estão no mesmo plano: com a
  // coluna de cada bolha, o pixel tremia entre as duas cores); fora da pintura, a altura do cúmulo
  float cottonColumn = vMass.w;
  // o pé da parede leva a cor e a luz do fundo: visto de baixo, de raspão, entre dois bancos aparece a parede do banco de
  // trás, e com a cor de corpo ela lia como retalhos azulados recortados no forro (r2, 25/10)
  cottonSkirt = max(cottonFloor, 1.0 - smoothstep(0.0, 0.2, lift));
  cottonFrame = vCottonWorld.xz - uCottonDrift;
  if (cottonSkirt > 0.0 && uCottonShadeOn > 0.5) {
    vec2 shadeUv = (vec2(vCottonWorld.x, -vCottonWorld.z) - uCottonShadeRect.xy) * uCottonShadeRect.z;
    float shadeIn = smoothstep(0.0, 0.06, min(min(shadeUv.x, shadeUv.y), min(1.0 - shadeUv.x, 1.0 - shadeUv.y)));
    if (shadeIn > 0.0) {
      // a luz que passa é (1 − força)^((h/espessura)^(5/3)) (cloud-shade.ts): daí a altura h da coluna
      float shadeLight = clamp(textureLod(uCottonShade, shadeUv, 0.0).r, 1e-3, 1.0);
      cottonColumn = mix(cottonColumn, uCottonShadeGauge.y * pow(log(shadeLight) / uCottonShadeGauge.x, 0.6), shadeIn);
    }
  }
  float cottonThick = smoothstep(${U(h.bellyThin)}, ${U(h.bellyThick)}, cottonColumn);
  // a nuvem lisa (#321) tem a base mais cinza: sem a sombra de cada calombo, é o fundo chato que dá volume ao cúmulo
  vec3 cottonBelly = mix(vec3(${U(h.underside)}, ${U(h.underside+.03)}, ${U(h.underside+.09)}),
    vec3(${U(h.underside-.14)}, ${U(h.underside-.1)}, ${U(h.underside-.02)}), uLook.x);
  cottonBelly *= mix(1.0 + ${U(h.bellyDepth)}, 1.0 - ${U(h.bellyDepth)}, cottonThick);
  // o fundo perde a luz que a coluna acima segura: escuro no miolo alto, claro na borda rasa
  cottonBelly *= 1.0 - ${U(h.bellyShade)} * cottonThick * cottonSkirt * vec3(1.0, 0.93, 0.8);
  if (cottonSkirt > 0.0) {
    // manchas largas da base, contínuas de bolha a bolha e presas à nuvem (a fina some de longe, onde seria menor que o
    // pixel)
    float floorSpots = 0.6 * cottonNoise(vec3(cottonFrame / 260.0, 0.5))
      + 0.4 * mix(cottonNoise(vec3(cottonFrame / 85.0, 3.5)), 0.5, smoothstep(1500.0, 4000.0, cottonReach));
    cottonBelly *= mix(1.0, 0.82 + 0.36 * floorSpots, cottonSkirt);
  }
  diffuseColor.rgb *= mix(cottonBelly, vec3(1.0), lift);
  // o vinco entre bolhas: a parte de baixo de cada calombo, que a vizinha encobre, recebe menos céu (a couve-flor lê
  // pelos vincos escuros, não por degraus de luz)
  diffuseColor.rgb *= mix(1.0, mix(0.86, 1.0, smoothstep(-0.5, 0.8, (vCottonWorld.y - cottonCap) / max(cottonCapHeight, 1.0))), 1.0 - cottonFloor);
  // borda de algodão: o contorno de cada bolha se desfaz em fiapos (alphaHash), e as de dentro somem umas nas outras; o
  // fundo chato e a borda de baixo não têm fiapo (de baixo a visada é rasante, e o fiapo serrilhava a borda e abria o
  // fundo), nem a nuvem lisa (#321)
  // sem a borda de fiapos (nível Média e abaixo) a transparência não é usada: nada de ruído para ela
#ifdef USE_ALPHAHASH
  float facing = abs(dot(normalize(vNormal), normalize(vViewPosition)));
  if (uLook.x < 1.0) {
    // de longe o fiapo é menor que o pixel: fica a borda que esmaece, sem o ruído
    float fuzz = cottonReach < 3000.0 ? cottonNoise(vCottonWorld / 6.0) : 0.5;
    diffuseColor.a *= mix(smoothstep(0.0, 0.14, facing + 0.12 * (fuzz - 0.5)), 1.0, max(max(uLook.x, cottonFloor), 1.0 - smoothstep(0.05, 0.3, lift)));
  }
  // desfazendo: a transparência avança pelo ruído, das bordas para dentro, e o algodão vira fiapos (o campo já encolhe e
  // quebra a nuvem; aqui só o rasgo fino)
  if (vLevel.w > 0.0) {
    float tatter = 0.6 * cottonNoise(vCottonWorld / 140.0) + 0.3 * cottonNoise(vCottonWorld / 45.0) + 0.1 * cottonNoise(vCottonWorld / 15.0);
    float edge = 1.0 - facing;
    float gone = 0.2 + 0.62 * vLevel.w + 0.2 * edge * vLevel.w;
    // faixa estreita: a transparência parcial vira pontilhado (alphaHash) onde o ruído varia devagar (banca da 0.3.6)
    diffuseColor.a *= 1.0 - smoothstep(tatter - 0.006, tatter + 0.006, gone);
  }
#endif
}`).replace(`#include <normal_fragment_maps>`,`#include <normal_fragment_maps>
{
  // a luz segue em parte a massa da nuvem inteira, não só a bolha: embaixo a massa é uma só e no alto cada bolha mostra o
  // seu calombo, a couve-flor (céu de piloto, 21/10); a nuvem lisa (#321) segue mais a massa
  vec3 cottonWhole = normalize((viewMatrix * vec4(-vMass.x, 1.0, -vMass.y, 0.0)).xyz);
  float cottonCohesion = mix(mix(min(1.0, ${U(h.cohesion)} + 0.2), 0.7 * ${U(h.cohesion)}, cottonLift), mix(1.0, 0.65, cottonLift), uLook.x);
  normal = normalize(mix(normal, cottonWhole, cottonCohesion));
  // couve-flor: relevo fino do topo (13 a 40 m) só na luz, sem polígonos: o gradiente do ruído desvia a normal, só perto
  // (de longe o calombo é menor que o pixel e tremeria) e nunca no fundo
  float cottonAmount = uBillows * (1.0 - uLook.x) * cottonLift * (1.0 - cottonFloor) * (1.0 - smoothstep(800.0, 3000.0, cottonReach));
  if (cottonAmount > 0.0) {
    vec3 cottonSlope = cottonAmount * ((14.0 / 40.0) * cottonNoiseSlope(vCottonWorld / 40.0) + (5.0 / 13.0) * cottonNoiseSlope(vCottonWorld / 13.0));
    vec3 cottonSlopeView = (viewMatrix * vec4(cottonSlope, 0.0)).xyz;
    normal = normalize(normal - (cottonSlopeView - dot(cottonSlopeView, normal) * normal));
  }
}
// o fundo não vê o chão: a luz que chega nele é a que atravessa a nuvem, de cima (virado para baixo, só o rebote marrom da
// mesa o acendia), por uma normal para cima deitada por ondas largas de um ruído preso à nuvem, contínuas de bolha a
// bolha. A normal da lente de cada bolha fazia cada barriga ter a sua volta acesa e a sua volta escura, e o céu fechado
// visto de baixo virava um forro de escamas iguais (r2, 25/10): a lente fica só na forma (a borda recortada da nuvem).
if (cottonSkirt > 0.0 && cottonFar < 1.0) {
  vec3 cottonWave = ${U(Ye)} * cottonNoiseSlope(vec3(cottonFrame / 520.0, 7.5));
  normal = normalize(mix(normal, normalize((viewMatrix * vec4(-cottonWave.x, 1.0, -cottonWave.y, 0.0)).xyz), cottonSkirt * (1.0 - cottonFar)));
}
`).replace(`#include <fog_fragment>`,`#ifdef USE_FOG
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, farView.z / uCloudFogStretch));
  // de dentro da nuvem a casca não vira parede: a nuvem em volta do vão é a própria névoa; os outros cúmulos, mais longe,
  // ficam só com a névoa de distância
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, mix(uInsideFog.x, uInsideFog.w, smoothstep(uInsideFog.z, 2.0 * uInsideFog.z + 1.0, cottonReach)));
#endif
// na faixa da troca, a cor de longe entra pela distância
if (cottonFar > 0.0) gl_FragColor.rgb = mix(gl_FragColor.rgb, cottonFarFinal, cottonFar);`).replace(`#include <emissivemap_fragment>`,`#include <emissivemap_fragment>
{
  // luz que atravessa o algodão e borda clara contra o céu
  vec3 viewDir = normalize(vViewPosition);
  float facing = abs(dot(normalize(normal), viewDir));
  float rim = pow(1.0 - facing, 2.2);
  #if NUM_DIR_LIGHTS > 0
  vec3 sunView = directionalLights[0].direction;
  if (uGolden.y > 0.0) {
    // hora dourada (#321): o lado do sol fica creme-dourado e a barriga lavanda, com o brilho mantido
    float sunSide = smoothstep(-0.2, 0.8, dot(normalize(normal), sunView));
    vec3 tone = mix(vec3(1.02, 0.95, 1.42), vec3(1.36, 0.944, 0.48), sunSide * (0.4 + 0.6 * cottonLift));
    diffuseColor.rgb *= mix(vec3(1.0), tone, 0.55 * uGolden.y);
  }
  #endif
  // a borda clara é do corpo iluminado: nada no fundo e crescendo dele para cima, sem degrau (com degrau, o fundo chato
  // lia como um disco à parte, de borda acesa)
  totalEmissiveRadiance += diffuseColor.rgb * (${U(h.glow)} + ${U(h.rim)} * rim * cottonLift);
  #if NUM_DIR_LIGHTS > 0
  // borda prateada: com o sol atrás do cúmulo, a luz que o atravessa acende o contorno
  float behind = max(0.0, dot(-viewDir, sunView));
  totalEmissiveRadiance += diffuseColor.rgb * ${U(h.silver)} * behind * behind * behind * behind * rim;
  if (uLook.y > 0.0 || uLook.w > 0.0) {
    // contorno de luz (#321): fio quente na borda virada para o sol, mais forte no contraluz da hora dourada
    float toward = max(0.0, dot(normalize(normal), sunView) + 0.3);
    totalEmissiveRadiance += uRimWarm * rim * rim * toward * (0.9 * uLook.y + uLook.w * behind);
  }
  #endif
}`)},t.customProgramCacheKey=()=>`cotton-bubbles`,t}var nt=class t{setNativeCloudObserver(e){this.nativeCloudObserver=e}constructor(e={}){i(this,`nativeCloudObserver`,null),i(this,`group`,new m),i(this,`base`,1/0),i(this,`cover`,0),i(this,`mesh`,void 0),i(this,`sheets`,void 0),i(this,`front`,0),i(this,`cullDraw`,void 0),i(this,`optimized`,void 0),i(this,`grouped`,void 0),i(this,`bankLod`,new ye),i(this,`atlas`,void 0),i(this,`drawCulling`,new Oe),i(this,`clouds`,[]),i(this,`uniforms`,{uInsideFog:{value:new N},uBillows:{value:h.billows},uCottonShade:{value:null},uCottonShadeRect:{value:new N(0,0,1,0)},uCottonShadeOn:{value:0},uCottonShadeGauge:{value:new A(-1,1)},uCottonDrift:{value:new A},uCottonNoise:{value:X()},uCloudPrepass:{value:0},uCloudPrepassDepth:{value:null}}),i(this,`shade`,null),i(this,`dayField`,null),i(this,`scenery`,[]),i(this,`sceneryCells`,[]),i(this,`sceneryDay`,null),i(this,`sceneryOn`,!1),i(this,`sceneryClouds`,0),i(this,`byIndex`,new Map),i(this,`source`,null),i(this,`sources`,new Set),i(this,`freeFrom`,0),i(this,`cameraPosition`,new I),i(this,`frustum`,new f),i(this,`viewProjection`,new P),i(this,`sphere`,new b),i(this,`wanted`,[]),i(this,`merged`,[]),i(this,`nextQuery`,-1/0),i(this,`lastTime`,NaN),i(this,`kernelTime`,-1/0),i(this,`kernelEye`,new I),i(this,`vertical`,void 0),i(this,`probe`,{density:0,height:0}),i(this,`sample`,te()),i(this,`kernels`,Array.from({length:1024},le)),i(this,`kernelCount`,0),i(this,`peak`,2),i(this,`stretch`,1),i(this,`windCos`,1),i(this,`windSin`,0),i(this,`targetStretch`,1),i(this,`targetCos`,1),i(this,`targetSin`,0),i(this,`noise`,de(qe)),i(this,`windU`,0),i(this,`windV`,0),i(this,`snapshot`,Array.from({length:1024},le)),i(this,`buildNoise`,de(qe)),i(this,`shownNoise`,{x:0,y:0}),i(this,`neighbors`,new Int32Array(1024)),i(this,`tiles`,new Map),i(this,`bubbles`,M()),i(this,`boundedBuild`,new De),i(this,`building`,!1),i(this,`built`,!1),i(this,`hurry`,!1),i(this,`buildTime`,NaN),i(this,`buildFrames`,0),i(this,`lastWork`,0),i(this,`buildEye`,new I(NaN,0,0)),i(this,`lastStats`,{kernels:0,bubbles:0,bridges:0,triangles:0,buildFrames:0,buildWork:0}),this.vertical=e.vertical??1,this.cullDraw=e.culling??!0,this.optimized=e.optimize??!0,this.grouped=e.grouped??!0;let n=()=>{let e=O(4096),n=new C;return t.attach(n,e),{geometry:n,sink:e}};this.sheets=[n(),n()],this.mesh=new j(this.sheets[0].geometry,tt(this.uniforms)),this.mesh.name=`cumulos`,this.mesh.frustumCulled=!1,this.group.add(this.mesh),this.atlas=new Te(n(),this.mesh.material,e=>this.publish(e)),this.optimized&&this.group.add(this.atlas.mesh);for(let e=0;e<V;e++)this.clouds.push({source:null,index:-1,x:0,y:0,targetX:0,targetY:0,width:0,targetWidth:0,growth:0,top:0,aspect:0,targetAspect:0,rise:1,look:{size:1,tall:1,dx:0,dy:0},feature:W(),decay:0,alive:!1,seen:!1,distance:1/0})}dispose(){this.atlas.dispose();for(let e of this.sheets)e.geometry.dispose();this.mesh.material.dispose()}static attach(e,t){e.setIndex([0,1,2,0,2,3]),e.setAttribute(`position`,new _([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3)),e.setAttribute(`normal`,new _([0,0,1,0,0,1,0,0,1,0,0,1],3));let n=e=>new u(e,4).setUsage(v);e.setAttribute(`aBubble`,n(t.place)),e.setAttribute(`aLevel`,n(t.level)),e.setAttribute(`aMass`,n(t.mass)),e.instanceCount=0}get visibleCount(){let e=0;for(let t of this.clouds)t.index>=0&&t.growth>0&&e++;return e}get prepassMesh(){return this.mesh.material.alphaHash?null:this.mesh}setPrepass(e,t){this.uniforms.uCloudPrepass.value=e,this.uniforms.uCloudPrepassDepth.value=e===2?t:null,this.mesh.material.colorWrite=e!==1}get triangleCount(){return 2*(this.mesh.geometry.instanceCount+(this.optimized?this.atlas.stats.cards:0))}get drawStats(){return{...this.bankLod.stats,drawn:this.mesh.geometry.instanceCount,sourceCapped:this.boundedBuild.capped,gridSizes:this.boundedBuild.sizes,buildKernels:this.boundedBuild.selectedKernels,atlas:this.atlas.stats}}get sceneryCount(){return this.sceneryClouds}get stats(){let e=this.sheets[this.front].sink;return this.lastStats.kernels=this.kernelCount,this.lastStats.bubbles=e.count,this.lastStats.bridges=e.bridges,this.lastStats.triangles=2*e.count,this.lastStats}setDayField(e){this.dayField=e,this.sceneryDay=null,this.sceneryOn=!1,this.scenery=[],this.sceneryCells=e?ke(e.game.square,Math.floor(e.times[0]??0)).slice(0,Le):[]}horizonCovered(){return this.sceneryOn}sceneryFor(e){let t=this.dayField;if(!t)return!1;if(e!==this.sceneryDay){this.sceneryDay=e;let n=e.hours;if(this.sceneryOn=n.length===t.times.length&&n.every((e,n)=>e.time===t.times[n]),this.sceneryOn&&this.scenery.length===0)for(let e of this.sceneryCells){let n;try{n=_e(t,e.x,e.y)}catch{continue}this.scenery.push({cell:e,day:Ne(n),feature:G(e.shape),look:K(e.shape),state:{lit:!1,base:1/0,width:0,aspect:0},shown:0,target:0,keep:1})}}return this.sceneryOn}queryScenery(e,t){for(let n of this.scenery)Me(n.cell,n.day,e,B,n.state),n.target=+!!n.state.lit,t&&(n.shown=n.target)}setShade(e){this.shade=e,e||(this.uniforms.uCottonShadeOn.value=0)}update(e,t,n,r){this.shade&&(this.uniforms.uCottonShade.value=this.shade.uCloudShade.value,this.uniforms.uCottonShadeRect.value.copy(this.shade.uCloudRect.value),this.uniforms.uCottonShadeOn.value=this.shade.uCloudOn.value,this.uniforms.uCottonShadeGauge.value.set(Math.log(Math.max(.001,1-w.cloudStrength)),Math.max(1,w.cloudThickness)));let i=n-this.lastTime,a=!Number.isFinite(i)||i<-1/60-1e-6||i>120;a?i=0:i<0&&(n=this.lastTime,i=0),this.lastTime=n,r.getWorldPosition(this.cameraPosition),r.updateMatrixWorld(),this.viewProjection.multiplyMatrices(r.projectionMatrix,r.matrixWorldInverse),this.frustum.setFromProjectionMatrix(this.viewProjection);let o=this.sceneryFor(t),s=this.source?.field!==e.thermals;if(s&&(this.source={field:e.thermals,day:t,height:0,windU:0,windV:0}),(a||s||n>=this.nextQuery||n<this.nextQuery-8)&&(this.nextQuery=n+Re,this.query(e,t,n,a),o&&this.queryScenery(n,a)),o){let e=i>0?1-Math.exp(-i/B.fadeTime):0;for(let t of this.scenery)t.shown+=(t.target-t.shown)*e,t.keep=Pe(Math.hypot(t.cell.x-this.cameraPosition.x,t.cell.y+this.cameraPosition.z))}let c=a?1:i>0?1-Math.exp(-i/30):0;this.stretch+=(this.targetStretch-this.stretch)*c,this.windCos+=(this.targetCos-this.windCos)*c,this.windSin+=(this.targetSin-this.windSin)*c;let l=Math.hypot(this.windCos,this.windSin)||1;this.windCos/=l,this.windSin/=l,this.noise.x+=this.windU*i,this.noise.y+=this.windV*i;let u=a?1:1-Math.exp(-i/h.followTau),d=this.base*this.vertical;for(let e of this.clouds){if(e.index<0)continue;e.source&&e.source!==this.source?(e.x+=e.source.windU*i,e.y+=e.source.windV*i):(e.x+=(e.targetX-e.x)*u,e.y+=(e.targetY-e.y)*u),e.width+=(e.targetWidth-e.width)*u,e.aspect+=(e.targetAspect-e.aspect)*u;let t=e.aspect*e.width;if(a)e.top=e.alive?t:0,e.decay=+!e.alive;else if(e.alive){let n=e.rise*i;e.top=e.top<t?Math.min(t,e.top+n):Math.max(t,e.top-n),e.decay=Math.max(0,e.decay-i/h.recoverTime)}else e.decay=Math.min(1,e.decay+i/h.fadeTime);if(e.growth=t>0?Math.min(1,e.top/t):0,e.seen=!1,!e.alive&&(e.decay>=1||e.growth<=0)){e.index=-1,e.source=null;continue}e.distance=Math.hypot(e.x-this.cameraPosition.x,d-this.cameraPosition.y,-e.y-this.cameraPosition.z),this.sphere.center.set(e.x,d+.3*e.width,-e.y),this.sphere.radius=.75*e.width,e.seen=this.frustum.intersectsSphere(this.sphere)}(a||!this.built||!(n-this.kernelTime<We)||n<this.kernelTime||this.cameraPosition.distanceTo(this.kernelEye)>Ge)&&(this.writeKernels(),this.kernelTime=n,this.kernelEye.copy(this.cameraPosition)),this.uniforms.uBillows.value=h.billows;let f=h.fiapos>=.5;this.mesh.material.alphaHash!==f&&(this.mesh.material.alphaHash=f,this.mesh.material.needsUpdate=!0),this.mesh.visible=this.kernelCount>0||this.sheets[this.front].sink.count>0,this.built?a||this.cameraPosition.distanceTo(this.buildEye)>Ke?(this.startBuild(n),this.hurry=!0,this.runBuild(this.jumpBudget())):(!this.building&&n-this.buildTime>=ze&&this.startBuild(n),this.building&&this.runBuild(this.hurry?this.jumpBudget():this.frameBudget(n,i))):(this.startBuild(n),this.runBuild(1/0)),this.mesh.position.set(this.noise.x-this.shownNoise.x,0,this.shownNoise.y-this.noise.y),this.uniforms.uCottonDrift.value.set(this.noise.x,-this.noise.y),this.optimized&&this.bankLod.update(this.cameraPosition,this.mesh.position,z(h.maxCards,this.kernelCount))&&this.publish({geometry:this.mesh.geometry,sink:this.bankLod.sink}),this.optimized&&this.atlas.update(this.bankLod,r,this.mesh.position,h.atlasSide),!this.optimized&&this.cullDraw&&this.drawCulling.update(this.frustum,this.mesh.position,this.cameraPosition)&&this.publish({geometry:this.mesh.geometry,sink:this.drawCulling.sink})}writeKernels(){let e=this.peak=pe(h.reach),t=Math.max(0,h.turrets),n=1/Math.sqrt(1+t),r=.35*(Math.sqrt(this.stretch)-1),i=0;if(Number.isFinite(this.base)){let a=this.base*this.vertical;for(let s of this.clouds){if(s.index<0||i>=this.kernels.length)continue;let c=s.decay*s.decay*(3-2*s.decay),l=.5*s.width*(1+h.decaySpread*c),u=s.aspect*s.width;if(!(l>1)||!(u>1))continue;let d=Math.min(1,s.top/u),f=this.kernels[i++],p=s.feature,m=ue(f,p.long,p.cos,p.sin,this.stretch,this.windCos,this.windSin);f.reach=h.reach*l,f.extent=f.reach*m,f.x=s.x+this.windCos*r*l,f.y=s.y+this.windSin*r*l;let g=s.x-s.look.dx*s.width-f.x,_=s.y-s.look.dy*s.width-f.y;f.amount=o(d,e)*(1-c)+H*c,f.turrets=p.turrets;let v=t*(e-1)*d*d*(1-c);for(let e=0;e<p.turrets;e++)f.tx[e]=g+p.tx[e]*l,f.ty[e]=_+p.ty[e]*l,f.tr[e]=p.tr[e]*l,f.ta[e]=p.ta[e]*v;f.lump=h.lumps+h.fray*c,f.base=a,f.height=u*n,f.decay=s.decay,f.cover=F(f)}}let a=0;if(this.sceneryOn)for(let r of this.scenery){let o=r.shown*r.keep,{base:s}=r.state;if(o<=.02||!Number.isFinite(s)||i>=this.kernels.length)continue;let{look:c,feature:l}=r,u=r.state.width*c.size,d=Math.min(1.3,r.state.aspect*c.tall)*u,f=.5*u*(1+h.decaySpread*(1-o)),p=this.kernels[i++],m=ue(p,l.long,l.cos,l.sin,this.stretch,this.windCos,this.windSin);p.reach=h.reach*f,p.extent=p.reach*m,p.x=r.cell.x+c.dx*u,p.y=r.cell.y+c.dy*u,p.amount=H+(e-H)*o,p.turrets=1,p.tx[0]=0,p.ty[0]=0,p.tr[0]=l.tr[0]*f,p.ta[0]=t*(e-1)*o,p.lump=h.lumps+h.fray*(1-o),p.base=s*this.vertical,p.height=d*n,p.decay=1-o,p.cover=F(p),a++}this.sceneryClouds=a,this.kernelCount=i}startBuild(e){let t=this.kernelCount;for(let e=0;e<t;e++)ee(this.kernels[e],this.snapshot[e]);this.buildNoise.x=this.noise.x,this.buildNoise.y=this.noise.y,this.buildNoise.scale=this.noise.scale,y(this.snapshot,t,this.neighbors);for(let e=0;e<t;e++)this.snapshot[e].cover=F(this.snapshot[e],this.grouped?1+this.neighbors[e]:1);T(this.snapshot,t,this.tiles),this.bubbles.sink=this.sheets[1-this.front].sink,this.bubbles.grouped=this.grouped,this.optimized?(this.bubbles.count=t,this.bubbles.work=0,this.boundedBuild.start(this.snapshot,t,this.buildNoise,this.peak,Math.max(0,h.bubbles),this.cameraPosition,z(h.maxCards,t),this.grouped,this.bubbles.sink)):L(this.bubbles,this.snapshot,t,this.buildNoise,this.peak,Math.max(0,h.bubbles),this.tiles),this.building=!0,this.hurry=!1,this.buildFrames=0,this.buildTime=e,this.buildEye.copy(this.cameraPosition)}frameBudget(e,t){let n=Math.max(Ve,Math.ceil(this.lastWork/Be));if(!(t>0))return n;let r=this.buildTime+He-e;return r<=t?1/0:Math.max(n,Math.ceil(Math.max(0,this.lastWork-this.bubbles.work)/Math.floor(r/t)))}jumpBudget(){return Math.max(Ve,Math.ceil(this.lastWork/Ue))}runBuild(e){this.buildFrames++;let t=this.optimized?this.boundedBuild.step(e):k(this.bubbles,e);if(this.optimized&&(this.bubbles.work=this.boundedBuild.work),!t)return;this.building=!1,this.hurry=!1,this.built=!0,this.lastWork=this.bubbles.work;let n=this.sheets[1-this.front];this.publish(n),this.front=1-this.front,this.mesh.geometry=n.geometry,this.optimized?this.bankLod.reset(n.sink,this.snapshot,this.bubbles.count,2,this.grouped):this.drawCulling.reset(n.sink),this.shownNoise.x=this.buildNoise.x,this.shownNoise.y=this.buildNoise.y,this.lastStats.buildFrames=this.buildFrames,this.lastStats.buildWork=this.bubbles.work}publish(e){let{geometry:n,sink:r}=e;n.getAttribute(`aBubble`).array!==r.place&&(n.dispose(),t.attach(n,r));for(let e of[`aBubble`,`aLevel`,`aMass`]){let t=n.getAttribute(e);t.clearUpdateRanges(),r.count!==0&&(t.addUpdateRange(0,r.count*4),t.needsUpdate=!0)}n.instanceCount=r.count}fogAt(e,t,n,r=ae){let i=this.probe;if(i.density=0,i.height=0,!Number.isFinite(this.base)||this.kernelCount===0)return i;let a=ne(this.kernels,this.kernelCount,e,-n,this.noise,this.sample);if(a.moisture<=0||!(a.height>0))return i;let o=se((a.moisture-1)/Math.max(1e-6,this.peak-1)),s=t-a.base,c=Math.sqrt(s>=0?Math.max(0,(s/a.height)**2+1-o):Math.max(0,1-o)+(s/40)**2),l=Math.min(1,Math.max(0,s/a.height)),u=1-a.decay*a.decay*(3-2*a.decay);return i.density=g(c,l,r)*u,i.height=l,i}setInsideFog(e,t=0,n=t,r=0){this.uniforms.uInsideFog.value.set(e,t,Math.max(n,t+.001),r)}shadowCasters(){return{kernels:this.kernels,count:Number.isFinite(this.base)?this.kernelCount:0,peak:this.peak,base:this.base,noise:this.noise}}query(t,i,o,s){let c=this.source;c.day=i;let l=this.sources;l.clear(),l.add(c);for(let e of this.clouds)e.index>=0&&e.source&&l.add(e.source);for(let e of l){let t=n(e.day,o),i=a(t).cloudBase;Number.isFinite(i)&&(e.height=i);let s=r(t,e.height);e.windU=s.u,e.windV=s.v}let u=n(i,o),d=a(u),f=i.modelElevation+d.cloudBase;if((Number.isFinite(f)||s||!Number.isFinite(this.base)||!this.clouds.some(e=>e.index>=0))&&(this.base=f),Number.isFinite(d.cloudBase)){let e=r(u,d.cloudBase);this.windU=e.u,this.windV=e.v;let t=Math.hypot(e.u,e.v),n=h.streetFrom,i=Math.max(n+.1,h.streetFull),a=Math.min(1,Math.max(0,(t-n)/(i-n)));this.targetStretch=1+Math.max(0,h.streets)*a*a*(3-2*a),t>.1&&(this.targetCos=e.u/t,this.targetSin=e.v/t)}let p=this.wanted;p.length=0;let m=this.byIndex;m.clear();for(let e of this.clouds)e.index>=0&&e.source===c&&m.set(e.index,e);if(Number.isFinite(f)){let n=e(t.thermals,o,this.base-50).filter(e=>e.core>Ie),r=e=>e.core*(m.get(e.index)?.alive?2:1);n.sort((e,t)=>r(t)-r(e)),it(n,this.merged),this.cover=Ae(d),rt(this.merged,this.cover,e=>q(e,i),p,e=>m.get(e)?.alive===!0)}let g=this.cameraPosition.x,_=-this.cameraPosition.z;p.sort((e,t)=>(e.x-g)**2+(e.y-_)**2-((t.x-g)**2+(t.y-_)**2)),p.length>V&&(p.length=V),this.nativeCloudObserver?.({model:t,time:o,baseM:f,sampleZ:f-50,sampledAtMs:performance.now(),intervalSeconds:Re,selected:p[0]??null});for(let e of this.clouds)e.alive=!1;for(let e of p){let t=m.get(e.index);t&&(t.alive=!0)}for(let e of p){let t=this.byIndex.get(e.index),n=!t;if(!t){if(t=this.freeSlot()??this.weakest(),!t)continue;this.byIndex.get(t.index)===t&&this.byIndex.delete(t.index),t.source=c,t.index=e.index,this.byIndex.set(t.index,t);let n=q(e.index,i);t.look=K(n),G(n,t.feature)}let{look:r}=t,a=Z(e)*r.size,o=Math.min(1.3,at(e)*r.tall);n&&(t.x=e.x+r.dx*a,t.y=e.y+r.dy*a,t.width=a,t.aspect=o,t.top=s?t.aspect*a:0,t.growth=+!!s,t.decay=0),t.alive=!0,t.targetX=e.x+r.dx*a,t.targetY=e.y+r.dy*a,t.targetWidth=a,t.targetAspect=o,t.rise=$(e)}}freeSlot(){for(let e=0;e<this.clouds.length;e++){let t=this.clouds[(this.freeFrom+e)%this.clouds.length];if(t.index<0)return this.freeFrom=(this.freeFrom+e+1)%this.clouds.length,t}}weakest(){let e,t=e=>e.seen?e.decay:2+e.decay;for(let n of this.clouds)n.alive||n.seen&&n.decay<.85||(!e||t(n)>t(e))&&(e=n);return e}};function rt(e,n,r,i,a=()=>!1){if(i.length=0,!(n>0))return;if(n>=1){for(let t of e)i.push(t);return}let o=Math.max(1,h.coverCell),s=n*o*o,c=new Map,l=new Float64Array(e.length);for(let n=0;n<e.length;n++){let i=e[n],s=t(r(i.index)*7+3);l[n]=s()*(1-h.coverStrong*Q(i))*(a(i.index)?.7:1);let u=`${Math.floor(i.x/o)},${Math.floor(i.y/o)}`,d=c.get(u);d?d.push(n):c.set(u,[n])}let u=new Uint8Array(e.length);for(let t of c.values()){t.sort((e,t)=>l[e]-l[t]||e-t);let n=0;for(let r of t){let t=Math.PI*(Z(e[r])/2)**2;n+t/2>s||(n+=t,u[r]=1)}}for(let t=0;t<e.length;t++)u[t]&&i.push(e[t])}function it(e,t){let n=[];t.length=0;for(let r of e){let e=Z(r),i=!1;for(let a=0;a<t.length;a++){let o=t[a];if(Math.hypot(o.x-r.x,o.y-r.y)<h.merge*(e+n[a])){i=!0;break}}i||(t.push(r),n.push(e))}}function Z(e){let t=h.weakSize+(1-h.weakSize)*Q(e);return Math.min(h.widthMax,Math.max(h.widthMin,e.radius*h.widthPerRadius))*t}function Q(e){return Math.min(1,Math.max(0,e.core/h.fullCore))}function at(e){return h.aspectWeak+(h.aspectStrong-h.aspectWeak)*Q(e)}function $(e){return h.topSpeed*(h.riseWeak+(h.riseStrong-h.riseWeak)*Q(e))}export{Ie as CLOUD_MIN_CORE,Fe as CLOUD_PROBE_BELOW_BASE,nt as CottonClouds,at as cloudAspect,G as cloudFeature,K as cloudLook,$ as cloudRise,q as cloudSeed,Q as cloudStrength,Z as cloudWidth,X as cottonNoiseTexture,rt as coverCloudThermals,it as mergeCloudThermals,W as newFeature};