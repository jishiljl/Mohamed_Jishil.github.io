const $ = s => document.querySelector(s)
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const root = document.documentElement
try { root.classList.toggle('light', localStorage.theme === 'light') } catch {}
function themeIcon() {
  $('#theme').textContent = root.classList.contains('light') ? '☾' : '☼'
}
themeIcon()
$('#theme').onclick = () => {
  root.classList.toggle('light')
  themeIcon()
  try { localStorage.theme = root.classList.contains('light') ? 'light' : 'dark' } catch {}
}

// Each glyph occupies a 5 by 7 grid with one empty column between letters.
const glyphs = {
  J:[31,2,2,2,2,18,12], I:[31,4,4,4,4,4,31],
  S:[15,16,16,14,1,1,30], H:[17,17,17,31,17,17,17],
  L:[16,16,16,16,16,16,31]
}
const tiles = []
for(let y=0;y<7;y++) for(let x=0;x<35;x++){
  const tile = document.createElement('i')
  tile.style.backgroundPosition = (100*x/34)+'% '+(100*y/6)+'%'
  $('#name').append(tile)
  const letter = 'JISHIL'[Math.floor(x/6)]
  tiles.push({tile,lit:x%6<5 && !!(glyphs[letter][y] & (16 >> (x%6))), x})
}

// Same 640px square as the profile crop. The cached samples also work on file://.
const portrait = $('canvas').getContext('2d')
const pixels = []
const samples = atob(portraitLuma)
const grid = Math.sqrt(samples.length)
const pitch = portrait.canvas.width/grid
for(let i=0;i<samples.length;i++){
  const lum=samples.charCodeAt(i)
  if(lum<9) continue
  const tone=lum/255
  const shine=Math.max(0,(tone-.65)/.35)
  const gold=[20+250*tone,10+179*tone**1.23+56*shine,3+42*tone+158*shine**1.6]
  pixels.push({x:(i%grid)*pitch,y:Math.floor(i/grid)*pitch,color:'rgb('+gold.join(',')+')'})
}
// Avoid aliasing when there is less than one screen pixel per tile.
const compactPortrait=matchMedia('(max-width: 580px)')
compactPortrait.addEventListener('change',()=>animate())
let frame
animate()
function animate(){
  cancelAnimationFrame(frame)
  portrait.clearRect(0,0,768,768)
  const side=compactPortrait.matches ? pitch : pitch-.65
  const start=performance.now()
  const pending=pixels.map(p=>({...p,at:Math.random()*1180+p.y*.9})).sort((a,b)=>b.at-a.at)
  let last=-1
  function draw(now){
    const t=reduced.matches?3000:now-start
    while(pending.length && pending.at(-1).at<=t){
      const p=pending.pop()
      portrait.fillStyle=p.color
      portrait.fillRect(p.x,p.y,side,side)
    }
    if(Math.floor(t/120)!==last){
      last=Math.floor(t/120)
      for(const {tile,lit,x} of tiles){
        const fixed=t>1250+x*44
        tile.classList.toggle('on',fixed?lit:t>380 && Math.random()<.27)
        tile.style.opacity=fixed?1:.2+Math.random()*.52
      }
    }
    if(t<2900) frame=requestAnimationFrame(draw)
  }
  draw(start)
}

const palette=['#e7a727','#a96c11','#ffdf80','#b5a68a','#705021']
const languages=usage.map(([name,size],i)=>[name,size,palette[i]])
$('#streak code').textContent='GitHub · '+new Date(activity.at(-1)[0]).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
const bytes=languages.reduce((n,l)=>n+l[1],0)
let sum=0
for(const [lang,size,color] of languages){
  const percent=size*100/bytes
  $('#legend').insertAdjacentHTML('beforeend','<div><i style="background:'+color+'"></i>'+lang+'<span>'+percent.toFixed(1)+'%</span></div>')
  sum+=percent
  while($('.waffle').childElementCount<Math.round(sum)){
    $('.waffle').insertAdjacentHTML('beforeend','<i style="background:'+color+'"></i>')
  }
}
let current=0,longest=0,total=0,active=0
const months=new Set()
const colors=['','#62471b','#a7721c','#e6aa34','#ffe18c']
function cell(row,col,text,level,title){
  const el=document.createElement(text?'span':'i')
  el.style.gridArea=row+' / '+col
  el.textContent=text
  if(level) el.style.background=colors[level]
  el.style.setProperty('--column',col)
  if(title) el.title=title
  $('.calendar').append(el)
}
;['Mon','Wed','Fri'].forEach((label,i)=>cell(3+i*2,1,label))
activity.forEach(([date,level,count],i)=>{
  const col=Math.floor(i/7)+2
  const month=new Date(date).toLocaleString('en',{month:'short',timeZone:'UTC'})
  if(!months.has(month) && date.endsWith('-01')){
    months.add(month)
    cell(1,col,month)
  }
  cell(i%7+2,col,'',level,date+' · '+count+' contributions')
  total+=count
  current=count?current+1:0
  longest=Math.max(longest,current)
  active+=Number(count>0)
})
$('#totals').innerHTML='<strong>'+total+'</strong>contributions<strong>'+current+' days</strong>current streak<strong>'+longest+' days</strong>longest streak'
for(const [label,value] of [['contribs',total],['days',active],...Object.entries(stats)]){
  const height=125*Math.log1p(value)/Math.log1p(total)
  $('.bars').insertAdjacentHTML('beforeend','<div>'+value+'<i style="height:'+height+'px"></i>'+label+'</div>')
}
$('.bars').title='Public GitHub activity · logarithmic scale · days with contributions'
$('#progress').textContent='Writing objects: 100% ('+total+'/'+total+'), done.'
$('.meter').innerHTML='<i></i>'.repeat(60)

const all = selector => [...document.querySelectorAll(selector)]
function updateClock(){
  $('#clock').textContent = new Date().toLocaleTimeString('en-GB', {
    timeZone:'Asia/Kolkata', hour:'2-digit', minute:'2-digit'
  })
}
updateClock()
setInterval(updateClock,15000)

all('.flow').forEach(group=>{
  const buttons=[...group.children]
  const panels=[...group.nextElementSibling.children]
  function select(index){
    buttons.forEach((button,i)=>{
      button.setAttribute('aria-pressed',i===index)
      panels[i].hidden=i!==index
    })
  }
  buttons.forEach((button,i)=>{
    button.onclick=()=>select(i)
    button.onkeydown=e=>{
      if(!['ArrowLeft','ArrowRight'].includes(e.key)) return
      e.preventDefault()
      const next=(i+(e.key==='ArrowRight'?1:-1)+buttons.length)%buttons.length
      buttons[next].focus()
      select(next)
    }
  })
})

// Observe individual lines and components. Re-arm them once fully outside the viewport.
const reveals=new Set()
function sequence(parent,selector,interval=115,start=0,group=5){
  parent.querySelectorAll(selector).forEach((el,i)=>{
    el.style.setProperty('--wait',start+(i%group)*interval+'ms')
    reveals.add(el)
  })
}
sequence(document,'aside > *',115,0,9)
sequence(document,'address > *',95,180)
sequence(document,'.path,.scanner,.branch',160)
sequence(document,'.intro strong,.location,.quick',210,900)
sequence(document,'h2',0)
sequence(document,'.lead',170,100)
sequence(document,'ol li',155,60)
sequence(document,'.stack div',80,0,8)
sequence(document,'.practice article',150)
sequence(document,'.bars div,#legend div,#totals strong',100)
sequence(document,'.links a',130)
sequence(document,'#contact > :not(h2,.links)',120)
all('.timeline-item,.card').forEach(item=>{
  sequence(item,':scope > *',130,70)
  sequence(item,'.bullet-list li',120,100)
})
const sections=all('section,aside,.card,.timeline-item')
for(const section of sections){
  section.querySelectorAll('.calendar i,.waffle i,.meter i').forEach((el,i,list)=>{
    el.style.setProperty('--delay',i/list.length*1450+'ms')
  })
}
const observer=new IntersectionObserver(entries=>{
  for(const entry of entries){
    if(entry.isIntersecting) entry.target.classList.add('play')
    else if(entry.boundingClientRect.bottom<0 || entry.boundingClientRect.top>=innerHeight-1)
      entry.target.classList.remove('play')
  }
},{threshold:0})
function startMotion(){
  for(const el of reveals) el.classList.add('reveal')
  for(const el of [...sections,...reveals]) observer.observe(el)
}
startMotion()
$('#replay').onclick=()=>{
  animate()
  observer.disconnect()
  for(const el of [...sections,...reveals]) el.classList.remove('play')
  requestAnimationFrame(()=>requestAnimationFrame(startMotion))
}

const anchors=all('nav a')
const targets=anchors.map(link=>$(link.hash))
let ticking=false
function updateReading(){
  ticking=false
  const end=root.scrollHeight-innerHeight
  $('.progress-line').style.transform='scaleX('+(end>0?scrollY/end:0)+')'
  $('.back').classList.toggle('visible',scrollY>550)
  let active=targets.findLastIndex(el=>el.getBoundingClientRect().top<=innerHeight*.34)
  if(scrollY>=end-2) active=targets.length-1
  anchors.forEach((a,i)=>a.classList.toggle('current',active===i))
}
function scheduleReading(){
  if(!ticking) requestAnimationFrame(updateReading)
  ticking=true
}
addEventListener('scroll',scheduleReading,{passive:true})
addEventListener('resize',scheduleReading)
updateReading()
// Build a seamless charcoal grain once. The second layer adds scattered gold flecks.
function surfaceTexture(){
  const size=512
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=size
  const ctx=canvas.getContext('2d')
  let seed=481
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  const image=ctx.createImageData(size,size)
  const field=new Float32Array(size*size)
  for(let step=128;step>=1;step/=2){
    const width=size/step
    const nodes=Float32Array.from({length:width*width},()=>random()-.5)
    for(let y=0;y<size;y++){
      const top=Math.floor(y/step)*width, bottom=(top+width)%nodes.length
      const fy=y%step/step
      for(let x=0;x<size;x++){
        const a=Math.floor(x/step), b=(a+1)%width, fx=x%step/step
        const u=nodes[top+a]*(1-fx)+nodes[top+b]*fx
        const v=nodes[bottom+a]*(1-fx)+nodes[bottom+b]*fx
        field[y*size+x]+=(u*(1-fy)+v*fy)*(step===1?26:12)
      }
    }
  }
  for(let i=0;i<field.length;i++){
    const n=field[i]
    const p=i*4
    image.data[p]=image.data[p+1]=image.data[p+2]=n>0?255:0
    image.data[p+3]=Math.abs(n)*3
  }
  ctx.putImageData(image,0,0)
  function publish(property){
    canvas.toBlob(blob=>{
      if(blob) root.style.setProperty(property,'url('+URL.createObjectURL(blob)+')')
    })
  }
  publish('--grain')
  ctx.clearRect(0,0,size,size)
  for(let i=0;i<1450;i++){
    const x=random()*size,y=random()*size
    const r=.25+random()**8*1.25
    ctx.fillStyle=random()>.55?'#ffd979':'#c08723'
    ctx.globalAlpha=.2+random()*.8
    ctx.beginPath()
    ctx.arc(x,y,r,0,2*Math.PI)
    ctx.fill()
  }
  publish('--dust')
}
surfaceTexture()
