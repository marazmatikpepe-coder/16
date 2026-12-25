(()=>{
const root=document.querySelector('#auth'),cv=document.querySelector('#fx'),card=root.querySelector('.panel'),gl=cv.getContext('webgl');
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
// пружинная физика наклона
const tilts=[...document.querySelectorAll('.tilt')].map(n=>({n,max:n===card?9:16,x:0,y:0,vx:0,vy:0,tx:0,ty:0}));
const mouse={x:innerWidth/2,y:0};
addEventListener('pointermove',e=>{mouse.x=e.clientX;mouse.y=e.clientY;for(const t of tilts){const r=t.n.getBoundingClientRect(),x=(e.clientX-r.left)/r.width-.5,y=(e.clientY-r.top)/r.height-.5,on=e.pointerType==='mouse'&&Math.abs(x)<.5&&Math.abs(y)<.5;t.tx=on?-y*t.max:0;t.ty=on?x*t.max:0}});
let prog,U={};
if(gl){
const sh=(type,src)=>{const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(s));return s};
prog=gl.createProgram();
gl.attachShader(prog,sh(gl.VERTEX_SHADER,'attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}'));
gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,`precision highp float;
uniform vec2 res,ctr,half_,ang,mouse;uniform float t,k;
vec3 bg(vec2 p){
  vec2 u=p/max(res.x,res.y);
  u+=.06*vec2(sin(u.y*5.+t*.4),cos(u.x*4.-t*.3));
  vec3 c=vec3(.015,.035,.028);
  for(int i=0;i<4;i++){float f=float(i);
    float y=.08+f*.23+.09*sin(u.x*(3.+f)+t*(.25+.07*f)+f*2.)-u.x*.25;
    float d=u.y-y;
    c=mix(c,vec3(0.,.16+.13*f,.09+.07*f),smoothstep(-.004,.004,d)*exp(-d*9.)*.9);
    c+=vec3(.1,1.,.62)*exp(-abs(d)*260.)*.35;}
  return c;
}
void main(){
  vec2 p=vec2(gl_FragCoord.x/k,res.y-gl_FragCoord.y/k);
  vec2 s=p-ctr;float D=1100.,ca=cos(ang.x),sa=sin(ang.x),cb=cos(ang.y),sb=sin(ang.y);
  float a=D*cb-s.x*sb*ca,b=s.x*sa,c=D*sb*sa-s.y*sb*ca,d=D*ca+s.y*sa,det=a*d-b*c;
  vec2 q=vec2(s.x*D*d-b*s.y*D,a*s.y*D-c*s.x*D)/det;
  float R=36.;vec2 w=abs(q)-half_+R;
  float sd=length(max(w,0.))+min(max(w.x,w.y),0.)-R;
  vec3 col=bg(p);
  col*=1.-.55*exp(-max(sd,0.)/34.)*step(0.,sd);
  if(sd<1.){
    vec2 n=sign(q)*(max(w.x,w.y)>0.?normalize(max(w,0.)+1e-4):step(w.yx,w));
    float e=clamp(1.+sd/46.,0.,1.);
    vec2 off=-n*pow(e,2.5)*90.;
    vec3 g=vec3(0.);
    for(int i=0;i<8;i++){float an=float(i)*.785;vec2 j=vec2(cos(an),sin(an))*7.*(1.-e);
      g+=vec3(bg(p+off*.86+j).r,bg(p+off+j).g,bg(p+off*1.16+j).b);}
    g/=8.;
    g=mix(g,vec3(.05,.11,.085),.42*(1.-e))+.035;
    float phase=atan(q.y,q.x)+(mouse.x+mouse.y)*.006+t*.3;
    vec3 iri=.5+.5*cos(phase*2.+vec3(0.,2.1,4.2));
    float rim=exp(-abs(sd+1.2)/1.6);
    float light=exp(-length(p-mouse)/190.);
    g+=rim*(.3+.55*iri+light)+pow(e,5.)*iri*.22+light*.1;
    col=mix(col,g,clamp(.5-sd,0.,1.));
  }
  gl_FragColor=vec4(col,1.);
}`));
gl.linkProgram(prog);
if(gl.getProgramParameter(prog,gl.LINK_STATUS)){
  gl.useProgram(prog);root.classList.add('gl');
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  for(const n of ['res','ctr','half_','ang','mouse','t','k'])U[n]=gl.getUniformLocation(prog,n);
}else prog=null;
}
const frame=ms=>{
  requestAnimationFrame(frame);
  if(root.hidden)return;
  if(!calm)for(const t of tilts)for(const a of ['x','y']){t['v'+a]=(t['v'+a]+(t['t'+a]-t[a])*.07)*.86;t[a]+=t['v'+a];t.n.style.setProperty('--r'+a,t[a].toFixed(3)+'deg')}
  if(!prog)return;
  const k=Math.min(devicePixelRatio,1.25),W=innerWidth,H=innerHeight;
  if(cv.width!==Math.round(W*k)||cv.height!==Math.round(H*k)){cv.width=W*k;cv.height=H*k;gl.viewport(0,0,cv.width,cv.height)}
  const r=root.getBoundingClientRect(),w=card.offsetWidth,h=card.offsetHeight,c=tilts[0],rad=Math.PI/180;
  gl.uniform2f(U.res,W,H);gl.uniform1f(U.k,k);gl.uniform1f(U.t,calm?0:ms/1000);
  gl.uniform2f(U.ctr,r.left+card.offsetLeft+w/2-root.scrollLeft,r.top+card.offsetTop+h/2-root.scrollTop);
  gl.uniform2f(U.half_,w/2,h/2);gl.uniform2f(U.ang,c.x*rad,c.y*rad);gl.uniform2f(U.mouse,mouse.x,mouse.y);
  gl.drawArrays(gl.TRIANGLES,0,3);
};
requestAnimationFrame(frame);
})();
