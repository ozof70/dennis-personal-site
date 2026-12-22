// One cloud of 18,400 points is the only material in this deck: 小安's room scan, re-planned into every figure and chart.
(function(){'use strict';
const N=18400,F=1700,FL=10; // from[xyz size rgba] to[same] seed delay
const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
let s=11;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;
const VS=`attribute vec3 a0,a1;attribute vec4 c0,c1;attribute vec4 m;uniform float t,time,sweep,wob,k,swarm;uniform vec2 cam;uniform vec3 piv;varying vec4 vc;varying float vs;
void main(){float e=clamp((t-m.w*.28)/.72,0.,1.);e=1.-pow(1.-e,4.);float hump=sin(3.14159*e);
vec3 p=mix(a0,a1,e);float sd=m.z*6.2831;
p+=swarm*hump*vec3(sin(sd*3.+p.y*.006),cos(sd*5.+p.x*.006),sin(sd*7.))*(40.+90.*m.z);
p+=wob*vec3(sin(time*.9+sd*9.),cos(time*.7+sd*11.),sin(time*.8+sd*5.))*1.6;
vec3 q=p-piv;float cy=cos(cam.x),sy=sin(cam.x),cp=cos(cam.y),sp=sin(cam.y);
float d0=length(q.xz);q=vec3(q.x*cy+q.z*sy,q.y,-q.x*sy+q.z*cy);q=vec3(q.x,q.y*cp-q.z*sp,q.y*sp+q.z*cp);
float s=${F}./max(${F}.+q.z,200.);vec2 r=piv.xy+q.xy*s;
gl_Position=vec4(r.x/960.-1.,1.-r.y/540.,0.,1.);
float w=sweep*exp(-pow((d0-mod(time*330.,1150.))/55.,2.));
vec4 c=mix(c0,c1,e);vc=vec4(mix(c.rgb,vec3(1.),w*.75),c.a*(1.+w*1.6)*(1.-smoothstep(250.,1100.,q.z)*.65));
float z=mix(m.x,m.y,e)*s*(1.+w*.55);vs=z*k;gl_PointSize=max(vs+1.,1.5);}`;
const FS=`precision mediump float;varying vec4 vc;varying float vs;void main(){float d=length(gl_PointCoord-.5)*(vs+1.);float a=1.-smoothstep(vs*.5-.6,vs*.5+.6,d);if(a*vc.a<.01)discard;gl_FragColor=vec4(vc.rgb,min(vc.a,1.)*a);}`;
window.Points=function(cv,still){
 const gl=cv.getContext('webgl',{alpha:true,antialias:false,premultipliedAlpha:false,preserveDrawingBuffer:still,powerPreference:'high-performance'});
 const from=new Float32Array(N*8),to=new Float32Array(N*8),seed=new Float32Array(N*2);
 for(let i=0;i<N;i++){seed[i*2]=rnd();seed[i*2+1]=rnd();to.set([rnd()*1920,rnd()*1080,(rnd()-.5)*900,2,.17,.77,.69,0],i*8)}from.set(to);
 let dur=1700,t0=-1e9,cam=[0,0],camF=[0,0],camT=[0,0],piv=[960,540,0],pivF=piv,pivT=piv,sweep=0,swT=0,wob=0,wT=0,drift=0,swarm=1,ptr=[0,0],raf=0,on=true;
 const ease=x=>1-Math.pow(1-x,4),prog=()=>still?1:Math.min(1,Math.max(0,(performance.now()-t0)/dur));
 const born=performance.now();
 let pr,U={},buf,dirty=true;
 if(gl){const sh=(T,src)=>{const o=gl.createShader(T);gl.shaderSource(o,src);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
  pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);gl.useProgram(pr);
  ['t','time','sweep','wob','k','swarm','cam','piv'].forEach(n=>U[n]=gl.getUniformLocation(pr,n));buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);const S=18*4;
  [['a0',3,0],['c0',4,3],['a1',3,7],['c1',4,10],['m',4,14]].forEach(([n,c,o])=>{const l=gl.getAttribLocation(pr,n);gl.enableVertexAttribArray(l);gl.vertexAttribPointer(l,c,gl.FLOAT,false,S,o*4)});
  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)}
 const data=new Float32Array(N*18);
 function upload(){for(let i=0;i<N;i++){const a=i*8,o=i*18;data[o]=from[a];data[o+1]=from[a+1];data[o+2]=from[a+2];data.set(from.subarray(a+4,a+8),o+3);data[o+7]=to[a];data[o+8]=to[a+1];data[o+9]=to[a+2];data.set(to.subarray(a+4,a+8),o+10);data[o+14]=from[a+3];data[o+15]=to[a+3];data[o+16]=seed[i*2];data[o+17]=seed[i*2+1]}
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW)}
 function freeze(){const t=prog();for(let i=0;i<N;i++){const e=ease(Math.min(1,Math.max(0,(t-seed[i*2+1]*.28)/.72)));for(let j=0;j<8;j++){const k=i*8+j;from[k]+=(to[k]-from[k])*e}}}
 // P: flat list [x,y,z,size,r,g,b,a]*n. Missing points hide on top of existing ones, so nothing pops in from nowhere.
 function go(P,o={}){freeze();const n=P.length/8;const tmp=new Float32Array(N*8);
  for(let i=0;i<N;i++){const j=i<n?i:Math.floor(rnd()*n);for(let q=0;q<8;q++)tmp[i*8+q]=P[j*8+q];if(i>=n){tmp[i*8+7]=0;tmp[i*8+3]*=.5}}
  if(o.keep)to.set(tmp);else{const key=(A,i)=>A[i*8]+A[i*8+1]*.35+((i*7919)%997)/997*260;const A=new Float32Array(N),B=new Float32Array(N);for(let i=0;i<N;i++){A[i]=key(from,i);B[i]=key(tmp,i)}
   const ia=Array.from({length:N},(_,i)=>i).sort((a,b)=>A[a]-A[b]),ib=Array.from({length:N},(_,i)=>i).sort((a,b)=>B[a]-B[b]);for(let i=0;i<N;i++)to.set(tmp.subarray(ib[i]*8,ib[i]*8+8),ia[i]*8);order=null;last=new Int32Array(N);for(let i=0;i<N;i++)last[ib[i]]=ia[i]}
  if(o.keep&&last){const t2=new Float32Array(to);for(let i=0;i<N;i++)to.set(t2.subarray(i*8,i*8+8),last[i]*8)}
  dur=o.dur||1700;swarm=o.swarm??1;camF=cam.slice();camT=o.cam||[0,0];pivF=piv.slice();pivT=o.piv||[960,540,0];swT=o.sweep||0;wT=o.wob||0;drift=o.drift||0;t0=performance.now();dirty=true;if(still)draw()}
 let last=null,order=null;
 function draw(){const now=performance.now(),t=prog(),e=ease(t);const time=still?1.9:(now-born)/1000;const L=(a,b)=>a.map((v,i)=>v+(b[i]-v)*e);
  cam=L(camF,camT);piv=L(pivF,pivT);const f=still?1:.05;sweep+=(swT-sweep)*f;wob+=(wT-wob)*f;
  const yaw=cam[0]+(still?0:Math.sin(time*.16)*drift)+ptr[0]*drift*.6,pit=cam[1]+ptr[1]*drift*.25;
  if(gl){if(dirty){upload();dirty=false}gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform1f(U.t,t);gl.uniform1f(U.time,time);gl.uniform1f(U.sweep,sweep);gl.uniform1f(U.wob,wob);gl.uniform1f(U.k,cv.width/1920);gl.uniform1f(U.swarm,swarm);gl.uniform2f(U.cam,yaw,pit);gl.uniform3f(U.piv,...piv);gl.drawArrays(gl.POINTS,0,N)}
  else flat(t,yaw,pit)}
 // No WebGL: same picture on a 2D canvas.
 let c2;function flat(t,yaw,pit){c2=c2||cv.getContext('2d');if(!c2)return;c2.clearRect(0,0,1920,1080);const cy=Math.cos(yaw),sy=Math.sin(yaw),cp=Math.cos(pit),sp=Math.sin(pit);for(let i=0;i<N;i++){const e=ease(Math.min(1,Math.max(0,(t-seed[i*2+1]*.28)/.72))),k=i*8,g=j=>from[k+j]+(to[k+j]-from[k+j])*e,al=g(7);if(al<.02)continue;let x=g(0)-piv[0],y=g(1)-piv[1],z=g(2)-piv[2];[x,z]=[x*cy+z*sy,-x*sy+z*cy];[y,z]=[y*cp-z*sp,y*sp+z*cp];const s=F/Math.max(F+z,200),w=Math.max(g(3)*s,1.2);c2.globalAlpha=Math.min(al,1);c2.fillStyle=`rgb(${g(4)*255|0},${g(5)*255|0},${g(6)*255|0})`;c2.fillRect(piv[0]+x*s-w/2,piv[1]+y*s-w/2,w,w)}}
 function loop(){if(on)draw();raf=requestAnimationFrame(loop)}if(!still)loop();
 addEventListener('pointermove',e=>{ptr=[e.clientX/innerWidth-.5,e.clientY/innerHeight-.5]});
 return{go,N,hex,rnd,set visible(v){on=v}}};
})();
