window.icon=n=>`<svg class="i"><use href="#i-${n}"/></svg>`;
window.voice=url=>{
  const box=document.createElement('span'),a=new Audio(url),b=document.createElement('button'),w=document.createElement('span');
  box.className='voice';b.type='button';w.className='wave';b.innerHTML=icon('play');
  for(let i=0;i<32;i++){const s=document.createElement('i');s.style.height=6+Math.abs(Math.sin(i*1.7+url.length))*20+'px';w.append(s)}
  b.onclick=()=>a.paused?a.play():a.pause();a.onplay=()=>b.innerHTML=icon('pause');a.onpause=()=>b.innerHTML=icon('play');
  a.ontimeupdate=()=>{const p=a.currentTime/a.duration*32;[...w.children].forEach((s,i)=>s.className=i<p&&!a.ended?'p':'')};
  box.append(b,w);return box;
};
// жидкое стекло: преломление фона у краёв (Chrome/Edge; в остальных остаётся размытие)
if(navigator.userAgentData){
  const NS='http://www.w3.org/2000/svg',defs=document.createElementNS(NS,'svg');defs.style.cssText='position:absolute;width:0;height:0';document.body.append(defs);
  let n=0;
  const ro=new ResizeObserver(list=>list.forEach(({target:t})=>{
    const w=t.offsetWidth,h=t.offsetHeight;if(!w||!h)return;
    const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),d=x.createImageData(w,h),R=Math.min(26,h/2),E=18;
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const px=i-w/2,py=j-h/2,qx=Math.abs(px)-w/2+R,qy=Math.abs(py)-h/2+R,mx=Math.max(qx,0),my=Math.max(qy,0),l=Math.hypot(mx,my);
      const sd=l+Math.min(Math.max(qx,qy),0)-R,e=Math.max(0,1+sd/E)**2,nx=l?mx/l:+(qx>qy),ny=l?my/l:+(qy>=qx),k=(j*w+i)*4;
      d.data[k]=128-Math.sign(px)*nx*e*127;d.data[k+1]=128-Math.sign(py)*ny*e*127;d.data[k+2]=128;d.data[k+3]=255;
    }
    x.putImageData(d,0,0);
    t.dataset.lg??='lg'+n++;document.getElementById(t.dataset.lg)?.remove();
    defs.insertAdjacentHTML('beforeend',`<filter id="${t.dataset.lg}" x="0" y="0" width="${w}" height="${h}" filterUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${c.toDataURL()}" width="${w}" height="${h}" result="m"/><feDisplacementMap in="SourceGraphic" in2="m" scale="36" xChannelSelector="R" yChannelSelector="G"/></filter>`);
    t.style.backdropFilter=`url(#${t.dataset.lg}) blur(3px) saturate(1.8)`;
  }));
  document.querySelectorAll('.liquid').forEach(e=>ro.observe(e));
}
