'use strict';
(() => {
  const $=id=>document.getElementById(id);
  const canvas=document.querySelector('canvas'), ctx=canvas.getContext('2d');
  const scene=document.querySelector('.scene');
  const {shoot,defaults,rim,ball,radius}=Flight;
  const spec=[
    ['speed','出手速度',5,11,0.05,2,' m/s'],
    ['angle','出手仰角',15,80,1,0,'°'],
    ['wind','水平风速',-5,5,0.1,1,' m/s'],
    ['k','阻力系数',0,0.04,0.001,3,' m⁻¹']
  ];
  const controls={};
  let shot, ghost, elapsed=0, playing=false, last=0, frame=0;
  const signed=(n,digits=2)=>(n>0?'+':'')+n.toFixed(digits);
  // Keep the requested two decimals. Show a second reading only when rounding
  // conceals the side of a boundary, or turns a nonzero offset into zero.
  function showOffset(c) {
    const cm=c?c.offset*100:0;
    const nearZero=!!c && cm!==0 && Math.abs(cm).toFixed(2)==='0.00';
    const nearEdge=!!c && Math.abs(cm).toFixed(2)===((radius-ball)*100).toFixed(2);
    $('gap').textContent=c?(nearZero?'0.00':signed(cm))+' cm':'';
    const detail=$('precision');
    detail.hidden=!(nearZero||nearEdge);
    const explanation=nearZero ? (cm<0?'略偏短，仍在窗口内':'略偏长，仍在窗口内')
      : c?.clear?'在窗口内（含边界）':'超出窗口';
    detail.textContent=detail.hidden?'':'舍入前约 '+signed(cm,6)+' cm，'+explanation+'。';
  }
  const fill=el=>el.style.setProperty('--pos',100*(+el.value-el.min)/(el.max-el.min)+'%');

  for(const [id,label,min,max,step,precision,unit] of spec) {
    const wrap=document.createElement('div');
    wrap.innerHTML='<div class="setting"><label for="'+id+'">'+label+'</label><output id="'+id+'Read" for="'+id+'"></output></div>'+
      '<input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+defaults[id]+'">'+
      '<div class="limits" aria-hidden="true"><span>'+min+'</span><span>'+max+'</span></div>';
    $('sliders').append(wrap);
    controls[id]=$(id);
    $(id).addEventListener('input',recompute);
  }
  function pause() {
    playing=false;
    cancelAnimationFrame(frame);
    $('go').dataset.playing='false';
    $('go').textContent=elapsed>=shot?.ground.t?'再投一次':elapsed>0?'继续':'投一次';
  }
  function recompute(){
    const p={};
    for(const [id,label,min,max,step,precision,unit] of spec) {
      p[id]=+controls[id].value;
      $(id+'Read').value=p[id].toFixed(precision)+unit;
      fill(controls[id]);
    }
    shot=shoot(p);
    ghost=shoot({...p,k:0});
    elapsed=0;
    pause();
    $('peak').textContent=shot.top.y.toFixed(3)+' m';
    $('time').textContent=shot.ground.t.toFixed(3)+' s';
    $('range').textContent=shot.ground.x.toFixed(3)+' m';
    const c=shot.crossing;
    scene.classList.toggle('miss',!c?.clear);
    $('zone').textContent= !c ? (Math.abs(shot.top.y-rim)<=1e-12?'相切，未下穿':'未达篮圈高度') : c.clear ? '落入窗口' : c.offset<0 ? '偏短' : '偏长';
    showOffset(c);
    $('cross').textContent=c?'x = '+c.x.toFixed(6)+' m':'无下行交点';
    draw();
  }
  function draw(){
    const W=canvas.clientWidth,H=canvas.clientHeight,dpr=window.devicePixelRatio||1;
    if(!W||!H) return;
    const cw=Math.round(W*dpr),ch=Math.round(H*dpr);
    if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;}
    ctx.setTransform(cw/W,0,0,ch/H,0,0);
    ctx.clearRect(0,0,W,H);
    const compare=$('ref').checked, compact=W<500, base=H-(compact?30:35);
    const xmin=Math.min(0,...shot.points.map(v=>v.x));
    const xmax=Math.max(5.42,shot.ground.x,compare?ghost.ground.x:0);
    const ymax=Math.max(4.2,shot.top.y,compare?ghost.top.y:0);
    const left=compact?34:50, right=W-(compact?17:28);
    const scale=Math.min((right-left)/(xmax-xmin+0.34),(base-34)/(ymax+0.16));
    const X=x=>left+scale*(x-xmin+0.16),Y=y=>base-y*scale;
    const signal=shot.crossing?.clear?'#d4fa80':'#ffad79';
    const hx=X(defaults.distance),hy=Y(rim),hr=scale*radius;
    const labelSize=compact?11:13;
    function line(path,color,width=1,dash=[]){
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.setLineDash(dash);
      ctx.beginPath();
      for(const [x,y] of path)ctx.lineTo(x,y);
      ctx.stroke();ctx.setLineDash([]);
    }
    function circle(x,y,r,color) {
      ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);ctx.fill();
    }
    function label(x,y,t,align='center',color='#b5cbc0',size=labelSize){
      ctx.fillStyle=color;ctx.textAlign=align;
      ctx.font='500 '+size+'px Consolas, monospace';ctx.fillText(t,x,y);
    }
    // Keep metres square across the plot, even when the viewport becomes narrow.
    const stride=Math.max(1,Math.ceil((compact?21:30)/scale));
    for(let x=Math.ceil(xmin/stride)*stride;X(x)<right+1;x+=stride){
      line([[X(x),22],[X(x),base]],'#285047');
      if(X(x)<W-39)label(X(x),base+19,String(x));
    }
    for(let y=stride;Y(y)>30;y+=stride){
      line([[left-4,Y(y)],[right+3,Y(y)]],'#285047');
      label(left-11,Y(y)+4,String(y),'right');
    }
    label(left-8,18,'y/m','right');
    label(W-6,base+19,'x/m','right');
    line([[left-4,base],[right+4,base]],'#749888',1.5);
    // Rim, stanchion, backboard and net.
    const support=hx+hr+scale*.32;
    line([[support,base],[support,hy-hr],[hx+hr+2,hy-hr]],'#709983',Math.max(2,scale*.065));
    line([[hx+hr+3,hy-hr*3.1],[hx+hr+3,hy+hr*.7]],'#f1f3e5',Math.max(2,scale*.048));
    line([[hx-hr,hy],[hx+hr+3,hy]],'#ff8c52',Math.max(2.8,scale*.052));
    for(let j=0;j<=5;j++){
      const f=j/2.5-1;
      for(const sign of [-1,1]){
        line([[hx+hr*f,hy+1],[hx+hr*(f*.64+sign*.22),hy+hr*1.42]],'#bed5c8',0.8);
      }
    }
    // Baseline path uses a different stroke pattern as well as a different colour.
    const path=a=>a.points.map(v=>[X(v.x),Y(v.y)]);
    line(path(shot),signal,compact?2.4:3);
    if(compare)line(path(ghost),Math.abs(+controls.k.value)<1e-10?'#345f53':'#b8d0c3',1.8,[5,5]);
    for(let n=1;n/10<shot.ground.t;n++){
      const p=shot.sample(n/10);
      circle(X(p.x),Y(p.y),compact?1.7:2.4,'#fffef1');
    }
    // A ring marks the descending event; the chart uses no inferred 3D collisions.
    if(shot.crossing) {
      const x=X(shot.crossing.x);
      line([[x,hy+5],[x,base]],signal,1,[3,5]);
      circle(x,hy,compact?4:5,signal);circle(x,hy,2.2,'#153c35');
    }
    const pos=shot.sample(elapsed),r=Math.max(5.5,scale*ball);
    ctx.save();
    ctx.translate(X(pos.x),Y(pos.y));
    ctx.rotate(-elapsed*6);
    circle(0,0,r,'#ff884d');ctx.clip();
    line([[0,-r],[0,r]],'#612c1b',1.2);
    line([[-r,0],[r,0]],'#612c1b',1.2);
    for(const sign of [-1,1]){ctx.beginPath();ctx.arc(sign*r*1.4,0,r,0,2*Math.PI);ctx.stroke();}
    ctx.restore();
    $('clock').textContent=elapsed.toFixed(3)+' s';
    $('seek').value=String(Math.round(1000*elapsed/shot.ground.t));
    $('seek').setAttribute('aria-valuetext',$('clock').textContent);
    fill($('seek'));
  }
  function tick(now){
    if(!playing)return;
    const dt=Math.max(0,now-last);
    last=Math.max(last,now);
    elapsed=Math.min(shot.ground.t,elapsed+dt*($('slow').checked?0.00025:0.001));
    draw();
    if(elapsed<shot.ground.t)frame=requestAnimationFrame(tick);else pause();
  }
  $('go').onclick=()=>{
    if(playing){pause();return;}
    if(elapsed>=shot.ground.t){elapsed=0;draw();}
    playing=true;
    $('go').dataset.playing='true';
    $('go').textContent='暂停';
    last=performance.now();
    frame=requestAnimationFrame(tick);
  };
  $('seek').oninput=()=>{elapsed=shot.ground.t*(+$('seek').value/1000);pause();draw();};
  $('ref').onchange=()=>{$('ghost').hidden=!$('ref').checked;draw();};
  $('reset').onclick=()=>{
    for(const id of Object.keys(controls))controls[id].value=String(defaults[id]);
    $('ref').checked=true;$('ghost').hidden=false;$('slow').checked=false;recompute();
  };
  function pauseAway(){if(playing)pause();}
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pauseAway();});
  document.addEventListener('freeze',pauseAway);
  window.addEventListener('pagehide',pauseAway);
  // Some windows lose focus while the document remains "visible".
  window.addEventListener('blur',()=>{if(!document.hasFocus())pauseAway();});
  window.addEventListener('resize',draw);
  recompute();
  new ResizeObserver(draw).observe(canvas);
})();
