'use strict';
const tau = Math.PI * 2;
const {sin, cos} = Math;
const canvas = document.querySelector('#object');
const ctx = canvas.getContext('2d');
const forms = ['Трилистник', 'Орбита', 'Волна'];
let shape = 0, yaw = -.34, pitch = .54, faces = [], frame = 0, last = 0;
let drag = null, visible = true;
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let paused = motion.matches;

function center(t) {
  if (shape === 1) return [1.62*cos(t), 1.62*sin(t), .48*sin(3*t)];
  if (shape === 2) return [(1.2+.35*cos(5*t))*cos(t), (1.2+.35*cos(5*t))*sin(t), .6*sin(5*t)];
  const r = 1.16 + .59*cos(3*t);
  return [r*cos(2*t), r*sin(2*t), .83*sin(3*t)];
}
function unit(v) { const n = Math.hypot(...v); return v.map(x => x/n); }
function cross(a,b) { return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; }
function mesh() {
  const rings = [], count = 100, sides = 16;
  for (let i=0;i<count;i++) {
    const t = tau*i/count, p = center(t), ahead = center(t+.001);
    const tangent = unit(ahead.map((v,k)=>v-p[k]));
    const normal = unit(cross(tangent,[0,0,1])), binormal = cross(tangent,normal);
    const radius = shape===1 ? .47 : .32;
    rings.push(Array.from({length:sides},(_,j)=>p.map((v,k)=>v+radius*(normal[k]*cos(tau*j/sides)+binormal[k]*sin(tau*j/sides)))));
  }
  faces = rings.flatMap((ring,i)=>ring.map((p,j)=>{
    const next = rings[(i+1)%count], k = (j+1)%sides;
    return [p,next[j],next[k],ring[k]];
  }));
}
function sizeCanvas(el) {
  const w=el.clientWidth, h=el.clientHeight, d=Math.min(devicePixelRatio||1,2);
  el.width=Math.round(w*d); el.height=Math.round(h*d);
  el.getContext('2d').setTransform(d,0,0,d,0,0);
  return [w,h];
}
let width=0,height=0;
function render() {
  ctx.clearRect(0,0,width,height);
  const scale=Math.min(width*.224,height*.219), cy=cos(yaw),sy=sin(yaw),cx=cos(pitch),sx=sin(pitch);
  const vertices=new Map();
  function project(p) {
    if(vertices.has(p)) return vertices.get(p);
    const x=p[0]*cy-p[2]*sy, z=p[0]*sy+p[2]*cy, y=p[1]*cx-z*sx;
    const projected=[width*.5+x*scale,height*.485+y*scale,p[1]*sx+z*cx];
    vertices.set(p,projected); return projected;
  }
  const panels=faces.map(face=>{
    const v=face.map(project);
    return {v,depth:v.reduce((n,p)=>n+p[2],0)/4};
  }).sort((a,b)=>a.depth-b.depth);
  ctx.strokeStyle='#263bb6';ctx.lineWidth=.78;
  for(const {v,depth} of panels) {
    ctx.fillStyle='hsl(228 91% '+(78+depth*8)+'%)';
    ctx.beginPath();v.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
    ctx.closePath();ctx.fill();ctx.stroke();
  }
}
function animate(time) {
  frame=0;
  if(last && time-last<32){schedule();return;}
  if(last) yaw+=Math.min(time-last,55)*.00017;
  last=time;render();schedule();
}
function schedule() {
  if(!frame && !paused && !drag && visible && !document.hidden) frame=requestAnimationFrame(animate);
}
function sync() {
  cancelAnimationFrame(frame);frame=0;last=0;
  const b=document.querySelector('#pause');b.textContent=paused?'▷':'Ⅱ';
  b.setAttribute('aria-label',paused?'Включить вращение':'Приостановить вращение');schedule();
}
mesh();
new ResizeObserver(()=>{[width,height]=sizeCanvas(canvas);render()}).observe(canvas);
new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()}).observe(canvas);
document.addEventListener('visibilitychange',sync);
motion.addEventListener('change',()=>{paused=motion.matches;sync()});
document.querySelector('#pause').onclick=()=>{paused=!paused;sync()};
document.querySelector('#next').onclick=()=>{
  shape=(shape+1)%forms.length;mesh();render();
  document.querySelector('#fig').textContent='0'+(shape+1);
  document.querySelector('#form').textContent=forms[shape];
};
canvas.onpointerdown=e=>{drag=[e.clientX,e.clientY];canvas.setPointerCapture(e.pointerId);sync()};
canvas.onpointermove=e=>{
  if(!drag)return;
  yaw+=(e.clientX-drag[0])*.009;pitch+=(e.clientY-drag[1])*.009;
  drag=[e.clientX,e.clientY];render();
};
canvas.onlostpointercapture=()=>{drag=null;sync()};

const colors=[
 ['#fa9368','#392b39'],['#d1e393','#364b27'],['#cbb9f3','#51347b'],['#a4c6fc','#29417a'],
 ['#f1c69a','#6f3f37'],['#c6dfcc','#27554c'],['#d5c6f4','#574277'],['#dfd9ae','#4b5033'],
 ['#eab7ba','#6a364d'],['#c5d5df','#304d60'],['#f1d197','#67472d'],['#efbda6','#763b35'],
 ['#c8c9ea','#404574'],['#dccac0','#624a43']
];
function art(el) {
  const [w,h]=sizeCanvas(el);if(!w||!h)return;
  const g=el.getContext('2d'), id=Number(el.dataset.art), [paper,ink]=colors[id];
  g.fillStyle=paper;g.fillRect(0,0,w,h);g.scale(w/420,h/175);
  g.strokeStyle=ink;g.fillStyle=ink;g.lineWidth=1.45;
  function line(points){g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke()}
  function circle(x,y,r,fill=false){g.beginPath();g.arc(x,y,r,0,tau);fill?g.fill():g.stroke()}
  if(id===0){
    g.fillStyle='#ffda9a';circle(283,63,39,true);g.fillStyle=ink;
    for(const [x,y] of [[60,32],[175,52],[322,72]]){
      line([[x-9,143],[x, y],[x+11,143]]);line([[x-27,y+19],[x,y],[x+86,y+6],[x-27,y+19]]);
      line([[x+70,y+7],[x+70,y+49]]);g.fillRect(x+62,y+48,17,8);
      for(let k=0;k<4;k++)line([[x-4,y+20+k*19],[x+5,y+36+k*19],[x-5,y+39+k*19]]);
    }
    g.fillRect(0,139,420,6);for(let k=0;k<9;k++)line([[k*56,153+k%3*4],[k*56+35,153+k%3*4]]);
  }else if(id===1 || id===7){
    const pts=[[22,91],[94,54],[91,130],[177,88],[237,33],[243,133],[325,80],[396,40],[399,125]];
    for(const [a,b] of [[0,1],[0,2],[1,3],[2,3],[3,4],[3,5],[4,6],[5,6],[6,7],[6,8]])line([pts[a],pts[b]]);
    pts.forEach(([x,y],i)=>{g.fillStyle=paper;circle(x,y,9+i%3*2,true);circle(x,y,9+i%3*2);g.fillStyle=ink;circle(x,y,3,true)});
  }else if(id===2 || id===5){
    for(let j=0;j<32;j++)line(Array.from({length:140},(_,i)=>{const x=i*3.1;return [x,86+(j-16)*2.5+sin(x*.022+j*.09)*42*cos(x*.008)+sin(x*.043+j*.15)*13]}));
  }else if(id===3 || id===6 || id===9 || id===12){
    g.translate(204,87);g.rotate(-.19);
    for(let j=10;j>=0;j--){const x=-79+j*5,y=-52-j*1.9;g.fillStyle=paper;g.fillRect(x,y,158,104);g.strokeRect(x,y,158,104);g.strokeRect(x+8,y+9,142,86)}
    g.fillStyle=ink;g.font='bold 32px monospace';g.textAlign='center';g.fillText(({3:'LD STORE',6:'HDMI',9:'ZOT',12:'<html>'})[id],0,12);
  }else if(id===11){
    circle(220,87,53,true);for(let i=0;i<12;i++)line(Array.from({length:90},(_,j)=>[j*5,125+i*6+13*sin(j*.095+i*.22)]));
  }else if(id===10 || id===13){
    g.font='bold 62px monospace';g.textAlign='center';g.fillText(id===10?'А Б В':'(•ᴥ•)',210,108);
  }else{
    for(let i=0;i<26;i++){const x=(i*97)%440,y=(i*79)%180,s=8+i%4*4;g.save();g.translate(x,y);g.rotate(i*.7);g.strokeRect(-s,-s,s*2,s*2);circle(0,0,2.6,true);g.restore()}
  }
}
const images=document.querySelectorAll('[data-art]');
const observer=new ResizeObserver(entries=>entries.forEach(({target})=>art(target)));
images.forEach(el=>observer.observe(el));
const filters=document.querySelector('.filters');filters.hidden=false;
filters.addEventListener('click',e=>{
  const button=e.target.closest('button');if(!button)return;
  for(const b of filters.children)b.setAttribute('aria-pressed',String(b===button));
  for(const card of document.querySelectorAll('.card'))card.hidden=button.textContent!=='Все'&&button.textContent!==card.dataset.group;
});
