'use strict';

const select = selector => document.querySelector(selector);
const worlds = Array.from(document.querySelectorAll('.world'));
const home = select('.home');
const gallery = select('.gallery');
const sector = select('.sector');
const previous = select('#prev');
const next = select('#next');
const dialog = select('#index');
const compact = matchMedia('(max-width:700px)');
const reduced = matchMedia('(prefers-reduced-motion:reduce)');
const clamp = value => Math.max(0, Math.min(1, value));
let perScene, sectors, stride, progress = 0, current = -1, scrollFrame = 0;

function go(page, instant = false) {
  const bounded = Math.max(0, Math.min(sectors, page));
  window.scrollTo({top: bounded * stride, behavior: instant || reduced.matches ? 'instant' : 'smooth'});
}

function arrange() {
  const firstProject = Math.max(0, (current - 1) * (perScene || 1));
  perScene = compact.matches ? 1 : 2;
  sectors = Math.ceil(worlds.length / perScene);
  stride = Math.max(360, Math.round(innerHeight * .78));
  document.body.style.height = (innerHeight + sectors * stride) + 'px';
  if (current > 0) go(1 + Math.floor(firstProject / perScene), true);
  current = -1;
  paintScene();
}

function paintScene() {
  scrollFrame = 0;
  progress = Math.min(sectors, Math.max(0, scrollY / stride));
  const page = Math.round(progress);
  const p = clamp(progress);
  home.style.opacity = 1 - clamp(p * 1.55);
  home.style.transform = reduced.matches ? '' : 'scale(' + (1 + p * .17) + ')';
  home.inert = page !== 0;
  home.style.visibility = p >= .99 ? 'hidden' : 'visible';
  gallery.style.visibility = progress < .03 ? 'hidden' : 'visible';
  sector.style.opacity = clamp((progress - .3) * 1.7);
  worlds.forEach((world, index) => {
    const distance = progress - (1 + Math.floor(index / perScene));
    const amount = clamp(1 - Math.abs(distance) * 1.25);
    const active = amount > .001;
    world.style.visibility = active ? 'visible' : 'hidden';
    world.inert = page !== 1 + Math.floor(index / perScene);
    if (!active) return;
    const stagger = compact.matches ? 0 : (index % 2 ? 16 : -16);
    const scale = reduced.matches ? 1 : Math.pow(1.53, distance);
    world.style.opacity = amount * amount * (3 - 2 * amount);
    world.style.transform = 'translateY(calc(-50% + ' + stagger + 'px)) scale(' + scale + ')';
    world.style.filter = reduced.matches || amount > .97 ? 'none' : 'blur(' + (1-amount)*5 + 'px)';
  });
  if (current !== page) {
    current = page;
    const position = String(page).padStart(2,'0') + ' / ' + String(sectors).padStart(2,'0');
    select('#flightPos').textContent = page ? 'ОРБИТА  ' + position : 'СТАРТ  ·  14 ПРОЕКТОВ';
    select('#sectorLabel').textContent = page ? 'СЕКТОР  ' + position : '';
    previous.disabled = page === 0;
    next.disabled = page === sectors;
  }
}
function requestScene() {
  if (!scrollFrame) scrollFrame = requestAnimationFrame(paintScene);
}
document.documentElement.classList.add('flightMode');
select('footer').hidden = false;
select('#indexBtn').hidden = false;
arrange();
if (location.hash === '#projects') go(1,true);
addEventListener('resize',arrange);
addEventListener('scroll',requestScene,{passive:true});
previous.onclick = () => go(current-1);
next.onclick = () => go(current+1);
select('.launch').onclick = e => { e.preventDefault(); go(1); };
select('.brand').onclick = e => { e.preventDefault(); go(0); };
select('#indexBtn').onclick = () => dialog.showModal();
select('#closeBtn').onclick = () => dialog.close();
dialog.onclick = e => { if(e.target === dialog && !e.target.closest('li')) {
  const r=dialog.getBoundingClientRect();
  if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) dialog.close();
}};
addEventListener('keydown',e=>{
  if(dialog.open || e.altKey || e.metaKey || e.ctrlKey) return;
  const steps={ArrowDown:1,PageDown:1,ArrowUp:-1,PageUp:-1};
  if(e.key in steps){e.preventDefault();go(current+steps[e.key]);}
});

const sky = select('#sky');
const ink = sky.getContext('2d');
const stars = Array.from({length:280},()=>({
  x:Math.random(),y:Math.random(),depth:.15+Math.random()*.85,phase:Math.random()*6.28
}));
const sparks = [];
let width, height, pointerX=0, pointerY=0, driftX=0, driftY=0, skyFrame=0, lastPaint=-100;
const start = performance.now();
function fitSky(){
  width=innerWidth;height=innerHeight;
  const pixelRatio=Math.min(2,devicePixelRatio || 1);
  sky.width=Math.round(width*pixelRatio);sky.height=Math.round(height*pixelRatio);
  ink.setTransform(pixelRatio,0,0,pixelRatio,0,0);
  drawSky(performance.now());
}
function drawSky(time){
  ink.clearRect(0,0,width,height);
  const warp=reduced.matches?0:Math.pow(clamp(1-(time-start)/1450),2);
  const cx=width*(compact.matches?.62:.66),cy=height*(compact.matches?.32:.48);
  driftX+=(pointerX-driftX)*.12;driftY+=(pointerY-driftY)*.12;
  for(const star of stars){
    const d=star.depth;
    const travel=reduced.matches?0:progress*17*d;
    const x=((star.x*width+driftX*d+travel+width)%width-cx)*(1+warp*.8)+cx;
    const y=((star.y*height+driftY*d+height)%height-cy)*(1+warp*.8)+cy;
    const glow=reduced.matches?.85:.78+.22*Math.sin(time*.0008+star.phase);
    ink.globalAlpha=(.22+d*.67)*glow;
    ink.fillStyle=d>.88?'#d5b8ff':'#e3e4f4';
    if(warp>.015){
      ink.strokeStyle=ink.fillStyle;ink.lineWidth=.6+d;
      ink.beginPath();ink.moveTo(x,y);ink.lineTo(x+(x-cx)*warp*.28,y+(y-cy)*warp*.28);ink.stroke();
    }else{
      const r=d>.95?1.8:.6+d*.7;ink.fillRect(x,y,r,r);
      if(d>.976){ink.fillRect(x-2,y+.6,6,.6);ink.fillRect(x+.7,y-2,.6,6);}
    }
  }
  ink.globalAlpha=1;
  for(const s of sparks){
    const x=s.x*width,y=s.y*height,age=reduced.matches?2:Math.max(0,(time-s.born)/1000);
    const r=4+15*Math.exp(-age*2);
    const haze=ink.createRadialGradient(x,y,0,x,y,r*3);
    haze.addColorStop(0,'#f4deff');haze.addColorStop(.18,'#bc89ffb0');haze.addColorStop(1,'#9b68ff00');
    ink.fillStyle=haze;ink.fillRect(x-r*3,y-r*3,r*6,r*6);
    ink.strokeStyle='#eed9ff';ink.lineWidth=1;ink.beginPath();ink.moveTo(x-r,y);ink.lineTo(x+r,y);ink.moveTo(x,y-r);ink.lineTo(x,y+r);ink.stroke();
    if(age<.9){ink.strokeStyle='rgba(200,160,255,'+(1-age/.9)*.6+')';ink.beginPath();ink.arc(x,y,2+age*46,0,Math.PI*2);ink.stroke();}
  }
}
function tick(t){
  if(t-lastPaint>32){lastPaint=t;drawSky(t);}
  skyFrame=requestAnimationFrame(tick);
}
function syncSky(){
  cancelAnimationFrame(skyFrame);
  if(!document.hidden && !reduced.matches) skyFrame=requestAnimationFrame(tick);
  else drawSky(performance.now());
}
addEventListener('resize',fitSky);
addEventListener('pointermove',e=>{
  if(reduced.matches)return;
  pointerX=(e.clientX/width-.5)*18;pointerY=(e.clientY/height-.5)*14;
},{passive:true});
addEventListener('click',e=>{
  if(dialog.open || e.target.closest('a,button,header,footer,dialog'))return;
  sparks.push({x:e.clientX/width,y:e.clientY/height,born:performance.now()});
  if(sparks.length>32)sparks.shift();
  drawSky(performance.now());
});
document.addEventListener('visibilitychange',syncSky);
reduced.addEventListener('change',()=>{paintScene();syncSky()});
fitSky();syncSky();
