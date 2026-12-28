const browserSaveKey='astra-games/briarwatch/valley'
const browserPlay=location.protocol==='http:'||location.protocol==='https:'

function loadLevel(){
 if(!browserPlay)return window.savedRealm||0
 try{
  const saved=Number(localStorage.getItem(browserSaveKey))
  return Number.isInteger(saved)&&saved>=0&&saved<3?saved:0
 }catch{return 0}
}
function saveLevel(valley){
 const native=window.webkit?.messageHandlers?.save
 if(native)native.postMessage(valley)
 else if(browserPlay){
  try{localStorage.setItem(browserSaveKey,String(valley))}catch{}
 }
}

const hud=document.getElementById('hud'),ground=document.getElementById('world'),hot='#ffbb29',mint='#bcff5c',ice='#6cfaff',flame='#ff4219';let c,t=0,map,route,length,pads,level=loadLevel()
const {sin,cos,PI,abs,max,min,hypot,sqrt,floor,atan2}=Math,TAU=PI*2
let seed=123,rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),r=(a,b)=>a+rnd()*(b-a),pick=a=>a[floor(rnd()*a.length)],clamp=(n,a,b)=>max(a,min(b,n))
const maps=[
 {name:'Cinderbrew Forge',pts:[[-16.9,-3],[-7,-3],[-7,4.2],[-2,4.2],[-2,-5],[5,-5],[5,3.8],[11,3.8]],pads:[[-9.35,.17],[-4.6,-4.4],[-4.6,1.8],[-9.5,4.1],[-.05,-1.96],[-.1,2.4],[7.4,-5.1],[7.3,-.6],[3.22,1],[8.35,7.19]]},
 {name:'Ambervault',pts:[[-16.9,3],[-9,3],[-9,-5],[-3,-5],[-3,4.5],[5.3,4.5],[5.3,-3],[11,-3]],pads:[[-11,-.1],[-6.65,2.95],[-6,-2.8],[-1,-5.3],[-.6,.2],[-5,5],[.05,2],[3.25,.4],[7.6,3.7],[8,-.45]]},
 {name:'Moonstone Mine',pts:[[-16.9,-4],[-8,-4],[-8,4.7],[-3,4.7],[-3,-.6],[5,-.6],[5,4.8],[9,4.8],[9,-4],[11,-4]],pads:[[-10.3,-1],[-5.65,-3.3],[-5.7,.1],[-5.55,2.9],[-.65,2.75],[-.3,-3],[4,-3],[3.15,2],[7,2.75],[7,-2],[11.3,2.4]]}]
function roadDist(x,z){
 let d=99
 for(let j=1;j<map.pts.length;j++){
 let [a,b]=map.pts[j-1],[u,v]=map.pts[j]
 d=min(d,hypot(x-clamp(x,min(a,u),max(a,u)),z-clamp(z,min(b,v),max(b,v))))
 }
 return d
}
function buildRoute(){
 route=[];length=0
 let pts=map.pts
 function push(x,z){
 let prev=route.at(-1)
 if(prev)length+=hypot(x-prev.x,z-prev.z)
 route.push({x,z,s:length})
 }
 for(let j=0;j<pts.length;j++){
 let [x,z]=pts[j];if(j===0||j===pts.length-1){push(x,z);continue}
 let [a,b]=pts[j-1],[u,v]=pts[j+1]
 for(let k=0;k<=14;k++){
 let t=k/14
 push(x+1.87*Math.sign(a-x)*(1-t)**2+1.87*Math.sign(u-x)*t*t,z+1.87*Math.sign(b-z)*(1-t)**2+1.87*Math.sign(v-z)*t*t)
 }}
}
function at(s){
 s=clamp(s,0,length)
 let i=1;while(i<route.length-1&&route[i].s<s)i++
 let a=route[i-1],b=route[i],h=b.s-a.s,dx=(b.x-a.x)/h,dz=(b.z-a.z)/h
 return {x:a.x+dx*(s-a.s),z:a.z+dz*(s-a.s),dx,dz}
}
const names=['Ranger','Frost','Mortar'],prices=[60,80,110],inks=['#acf07b','#74e6ff','#ff9c55'],colors=[mint,ice,hot]
let gold,hearts,wave,stage,speed,paused,choice,selected,hover,aim,meteor,queue,spawnIn,mobs,shots,bits,toast,notice,banked,muted=false,ac,master,beat=0,barTime=0
const reports=['Scouts','Wolf rush','Iron guard','The horde','Shield wall','Dire wolves','The siege','Thorn king']
function audio(){
 if(ac){ac.resume();return}
 ac=new AudioContext();master=ac.createGain();master.gain.value=muted?0:.46;master.connect(ac.destination)
}
function note(hz,v=.08,d=.27,end=hz,delay=0,kind='sine'){
 if(!ac||muted)return
 let a=ac.currentTime+delay,o=ac.createOscillator(),g=ac.createGain()
 o.type=kind;o.frequency.setValueAtTime(hz,a);o.frequency.exponentialRampToValueAtTime(end,a+d);g.gain.setValueAtTime(.0001,a);g.gain.linearRampToValueAtTime(v,a+.013);g.gain.exponentialRampToValueAtTime(.0001,a+d)
 o.connect(g);g.connect(master);o.start(a);o.stop(a+d)
}
function music(dt){
 if(!ac)return
 barTime-=dt
 if(barTime>0)return
 barTime+=stage==='battle'?.224:.34
 let n=beat++%16,b=[146.83,110,130.81,98][floor(beat/16)%4]*[1,.89,.75][level]
 if(n%4===0){note(b,.12,1.8,b,0,'triangle');note(b*1.5,.052,1.7)}
 if(n%2===0||n===7){let f=b*[2,0,3,0,4,0,3,4.5,4,0,3,0,2.25,0,3,0][n];note(f,.065,.73);note(f*2,.021,.5,f*2,.08)}
 if(stage==='battle'&&n%4===0)note(123,.17,.27,44)
}
function say(s){toast=s;notice=2.15}
function begin(l){
 level=l;help=false;flight=null;rumble=arrival=bells=0;bursts=[];
 build();Object.assign(pads[0],{type:0,rank:1,cost:60});gold=170;hearts=15;wave=0;speed=1;stage='plan';paused=false;selected=hover=null;choice=-1;aim=false;meteor=0;queue=[];mobs=[];shots=[];bits=[];notice=0;banked=0
 saveLevel(l)
}
const upgrades=(a)=>floor(prices[a.type]*(a.rank===1?.9:1.28))
function buy(a,k){
 if(a.type!==-1)return
 if(gold<prices[k]){say('Need '+(prices[k]-gold)+' more gold');return}
 gold-=prices[k];a.cost=prices[k];a.type=k;a.rank=1;a.wait=0;selected=null;choice=-1
 spray(a.x,.65,a.z,colors[k],19);note(248,.21,.23,621);note(660,.1,.4,660,.1)
}
function upgrade(a){
 if(a.rank>=3)return
 let n=upgrades(a)
 if(gold<n){say('Need '+(n-gold)+' more gold');return}
 gold-=n;a.cost+=n;a.rank++;spray(a.x,1.55,a.z,hot,28);note(392,.18,.42,784);note(988,.11,.39,988,.14)
}
function sell(a){gold+=floor(a.cost*.75);a.type=-1;a.rank=0;selected=null;note(413,.17,.24,184)}
function startWave(){
 if(stage!=='plan'||paused)return
 wave++;stage='battle';spawnIn=.24;selected=null;choice=-1;aim=false
 for(let i=0;i<8+wave*2+level*2;i++){
 let k=0
 if(wave===2&&i%3||wave>=4&&i%4===2||wave===6&&i%2)k=1
 if(wave>=3&&i%(wave===5?2:4)===0)k=2
 queue.push(k)
 }
 if(wave===8)queue.splice(floor(queue.length*.63),0,3)
 note(146,.28,1.2,146,0,'triangle');note(220,.19,1,220,.25,'triangle')
}
function enemy(k){
 if(k===3){arrival=2.38;rumble=.72;for(let i=0;i<3;i++)note(110-i*12,.29,1,55,i*.32,'triangle')}
 let hp=(29+wave*6+wave*wave*2.53)*(1+level*.24)*[1,.72,2.09,12][k]
 mobs.push({hp,total:hp,k,s:0,slow:0,speed:[2.38,3.98,1.78,1.42][k]*(1+level*.047),...at(0)})
}
function reach(k,l){return [4.67,3.91,5.25][k]+(l-1)*.47}
function spray(x,y,z,color,n){
 for(let j=0;j<n;j++)bits.push({x,y,z,dx:r(-2.7,2.7),dy:r(.8,5),dz:r(-2.7,2.7),life:r(.23,.71),color})
}
function impact(x,z,d,rad,frost=false){
 for(let e of mobs)if(hypot(x-e.x,z-e.z)<=rad){e.hp-=d;if(frost)e.slow=1.69}
}
function fireball(x,z){
 if(meteor>0||stage!=='battle')return
 meteor=18;aim=false;flight={x,z,age:0}
 shots.push({x,y:9,z:z-4,X:x,Z:z,k:3,d:118+wave*31,life:0,duration:.36})
 note(1227,.29,.45,62,0,'triangle')
}
function attack(a,e){
 let k=a.type,l=a.rank;a.dir=e.x<a.x?-1:1
 a.wait=[.4,.91,1.71][k]/(1+.12*(l-1))
 let duration=[.116,.148,.49][k],target=k===2?at(e.s+duration*e.speed*(e.slow>0?.5:1)):e
 shots.push({x:a.x,y:1.77+l*.22,z:a.z,X:target.x,Z:target.z,k,d:[12,11,45][k]*[1,1.84,3.16][l-1],life:0,duration,e})
 if(k===2)note(137,.19,.33,34)
 else if(k===1)note(892,.057,.32,417)
 else note(630,.036,.088,91,0,'triangle')
}
function step(dt){
 if(paused)return
 notice-=dt;music(dt)
 if(stage==='battle')dt*=speed
 for(let b of bits){b.life-=dt;b.x+=b.dx*dt;b.z+=b.dz*dt;b.y+=b.dy*dt;b.dy-=11*dt}
 bits=bits.filter(b=>b.life>0)
 animate(dt)
 if(stage!=='battle')return
 spawnIn-=dt;meteor=max(0,meteor-dt)
 if(spawnIn<=0&&queue.length){enemy(queue.shift());spawnIn=wave===4?.36:wave===6?.453:.73-wave*.025}
 for(let e of mobs){
 e.slow-=dt;e.s+=dt*e.speed*(e.slow>0?.48:1)
 Object.assign(e,at(e.s))
 }
 for(let a of pads)if(a.type>=0){
 a.wait-=dt
 if(a.wait<=0){
 let target
 for(let e of mobs)if(e.hp>0&&(!target||target.s<e.s)&&hypot(e.x-a.x,e.z-a.z)<reach(a.type,a.rank))target=e
 if(target)attack(a,target)
 }}
 for(let q of shots){
 q.life+=dt
 if(q.k<2){q.X=q.e.x;q.Z=q.e.z}
 if(q.life>=q.duration){
 if(q.k===0)q.e.hp-=q.d
 else impact(q.X,q.Z,q.d,[0,1.27,1.72,3.26][q.k],q.k===1)
 spray(q.X,.71,q.Z,[mint,ice,hot,flame][q.k],[3,9,17,60][q.k])
 burst(X(q.X),Z(q.Z),q.k);if(q.k===3)rumble=.7
 if(q.k>1)note(113,q.k===3?.43:.19,.4,29,0,'triangle')
 }}
 shots=shots.filter(q=>q.life<q.duration)
 mobs=mobs.filter(e=>{
 if(e.hp<=0){burst(X(e.x),Z(e.z)-32,4,[6,5,11,62][e.k]);if(e.k===3){burst(X(e.x),Z(e.z),3);rumble=.86}gold+=[6,5,11,62][e.k];spray(e.x,.56,e.z,hot,7);return false}
 if(e.s>=length-.61){rumble=.41;hearts=max(0,hearts-[1,1,2,15][e.k]);note(185,.34,.57,59);return false}
 return true
 })
 if(!hearts){stage='lost';note(221,.24,1.4,86);return}
 if(!queue.length&&!mobs.length){
 shots=[];aim=false;gold+=38+wave*3;stage=wave===8?'won':'plan';meteor=max(0,meteor-6)
 if(stage==='won'){bells=1.8;timbre()}
 if(stage==='won')saveLevel((level+1)%3)
 say('Wave cleared   +'+(38+wave*3)+' gold')
 ;[392,494,587,784].forEach((a,i)=>note(a,.15,.64,a,i*.13))
 }
}
const ink='#281919',iron='#57545a',pale='#fff1bc',dark='#37222a',rim='#de933b',X=x=>800+x*50,Z=z=>500+z*40
function draw(f,s,w){if(f){c.fillStyle=f;c.fill()}if(s&&w){c.strokeStyle=s;c.lineWidth=w;c.stroke()}}
function ellipse(x,y,w,h,f,s=ink,l=3){c.beginPath();c.ellipse(x,y,w,h,0,0,TAU);draw(f,s,l)}
function box(x,y,w,h,f,s=ink,l=3,k=4){c.beginPath();c.roundRect(x,y,w,h,k);draw(f,s,l)}
function poly(f,s,w,...v){c.beginPath();for(let i=0;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);c.closePath();draw(f,s,w)}
function line(s,w,...v){c.beginPath();for(let i=0;i<v.length;i+=2)c.lineTo(v[i],v[i+1]);draw(null,s,w)}
function path(d,f,s=ink,l=3){let p=new Path2D(d);if(f){c.fillStyle=f;c.fill(p)}if(s&&l){c.strokeStyle=s;c.lineWidth=l;c.stroke(p)}}
function local(x,y,k=1,a=0){c.save();c.translate(x,y);c.scale(k,k);c.rotate(a)}
function end(){c.restore()}
function grad(y,h,...colors){let g=c.createLinearGradient(0,y,0,y+h);colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g}
function glow(x,y,w,col){let g=c.createRadialGradient(x,y,0,x,y,w);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');ellipse(x,y,w,w,g,null)}
function shadow(x,y,w){ellipse(x,y,w,w*.32,'#2c121969',null);ellipse(x,y,w*.7,w*.22,'#230f163b',null)}
function blob(x,y,w,h,f,s=null,l=2){
 c.beginPath();for(let j=0;j<10;j++){let a=j*.6283;c.lineTo(x+cos(a)*w*r(.7,1.15),y+sin(a)*h*r(.69,1.18))}c.closePath();draw(f,s,l)
}
function rivet(x,y,k=1){ellipse(x,y,3.8*k,3.8*k,'#7c6250',ink,1.65);ellipse(x-1*k,y-k,1.7*k,1.5*k,'#ffe5a0',null)}
function barrel(x,y,k,a){
 local(x,y,k,a);shadow(0,1,29)
 path('M-21 -48 Q-28 -27 -21 -4 Q-4 9 21 -4 Q28 -27 21 -48Z','#96452b')
 for(let j=-2;j<=2;j++)line('#572622',2,j*7,-47,j*8,-23,j*7,-3)
 for(let Y of [-38,-10]){local(0,Y);path('M-24 -4 Q0 6 24 -4 L24 3 Q0 14 -24 3Z','#587070',ink,2.4);line('#b9cbaf',2,-19,-1,-11,1,-2,2);end()}
 ellipse(0,-47,22,10,'#4e6563');ellipse(0,-47,17,7,'#c16b40',ink,2);line('#80412d',2,-12,-45,10,-49);ellipse(6,-44,3,2,'#733022',null);end()
}
function pipe(x,y,k,a=0){
 local(x,y,k,a)
 for(let [col,w] of [[ink,36],['#a34917',29],['#ed8c14',23],['#ffbf2f',12]]){let b=w===12?-4:0;path('M0 130V31Q0 0 30 0H142',null,col,w);if(b)line('#ffeb84',4,-5,35,-5,108)}
 for(let [X,Y,A] of [[0,94,0],[0,30,0],[33,0,1.57],[112,0,1.57]]){local(X,Y,1,A);box(-19,-7,38,14,'#dc7716',ink,3);rivet(-9,0);rivet(9,0);end()}end()
}
function furnace(x,y,k){
 local(x,y,k)
 shadow(0,0,143)
 pipe(36,-114,.86)
 box(-57,-184,114,52,'#57251b',ink,5)
 ellipse(0,-181,65,21,'#b55824',ink,5);ellipse(0,-182,54,14,'#491f1c')
 path('M-118 -19 Q-109 -167 0 -162 Q108 -161 119 -19 Q106 33 0 34 Q-105 33 -118 -19Z',grad(-162,191,'#ea7335','#942d17','#421919'),ink,6)
 for(let j of [-1,1]){
 local(0,0);c.scale(j,1)
 path('M20 -158Q68 -98 59 19M39 -151Q99 -87 99 -5',null,'#622015',4)
 for(let i=0;i<5;i++)rivet(41+i*5,-130+i*19,1.18)
 end()}
 path('M-113 -76 Q0 -11 113 -76 L118 -51 Q0 11 -118 -51Z','#ee9021',ink,5)
 for(let i=-4;i<=4;i++)rivet(i*25,-32-i*i*1.35,1.45)
 path('M-70 23 V-6 Q-70 -67 0 -65 Q70 -67 70 -6V23Z',iron,ink,6)
 path('M-55 23V-6Q-52 -50 0 -49Q52 -50 55 -6V23Z',grad(-46,69,'#7b1510','#ff5e05','#ffdc25'),ink,4)
 for(let i=-2;i<=2;i++)line('#3e2120',7,i*19,-36+abs(i)*6,i*19,22)
 glow(0,5,115,'#ff760695');end()
}
function bench(x,y,a){
 local(x,y,1,a);shadow(0,17,86)
 for(let j of [-1,1])box(j*52-8,-2,15,37,'#653521')
 for(let i=0;i<4;i++){let b=i*13-30;box(-74,b,148,14,grad(b,13,'#c9823c','#914222'),ink,2,2);line('#713419',1.7,-32,b+7,17,b+9,36,b+6);for(let j of [-1,1])rivet(j*60,b+7,.68)}
 for(let j of [-1,1]){
 local(j*39,-7,.88);ellipse(13,-6,9,10,'#ffae22');box(-11,-22,24,28,'#ff9312');line('#fff36a',4,-6,-13,-6,-2)
 for(let i=0;i<4;i++)ellipse(i*6-8,-22-5*sin(i),7,6,'#fff5cd','#6f522f',1.6);end()
 }end()
}
let torches=[]
function mine(x,y,k){
 local(x,y,k);shadow(0,0,125)
 for(let j=0;j<20;j++)blob(r(-88,88),r(-62,0),r(19,54),r(19,46),pick(['#594259','#776078','#473246']),ink,4)
 for(let i=0;i<7;i++){
 local((i-3)*24,r(-7,10),r(.63,1.26),(i-3)*.214)
 poly('#853bd5',ink,4,-21,-14,-13,-88,5,-126,24,-85,14,-4)
 poly('#deb2ff',null,0,-12,-84,5,-120,4,-91)
 poly('#bb75ff',null,0,-12,-84,2,-90,-4,-19,-17,-14)
 poly('#5731a7',null,0,6,-85,21,-82,11,-11,-1,-15)
 line('#fcd9ff',3,-11,-83,2,-88,4,-104)
 end()}
 glow(0,-75,132,'#aa64ff68');end()
}
function hoard(x,y,k){
 local(x,y,k);shadow(0,0,97)
 for(let j=0;j<45;j++)coin(r(-85,85),r(-29,13),r(.38,.87))
 box(-60,-81,122,84,'#753522',ink,6,12);box(-65,-95,131,46,grad(-95,46,'#ffb445','#9c3916'),ink,5,14)
 box(-64,-56,128,12,'#fcaf27')
 for(let j of [-1,1]){box(j*43-7,-93,15,96,'#dc861f');for(let z of [-82,-64,-31,-9])rivet(j*43,z)}
 box(-15,-58,30,30,'#ffc347');ellipse(0,-46,5,6,ink);line(ink,4,0,-46,0,-36)
 end()
}
function extras(){
 let obj=[furnace,hoard,mine][level]
 obj(1520,208,1.31);pipe(-33,755,1.2);obj(47,972,1.47);obj(1578,976,1.09)
 if(level===0){bench(166,221,.39);bench(349,148,.33);bench(1264,883,-.27)}
 else{obj(198,199,1.25);obj(1017,141,.81);obj(1056,939,1.09);obj(53,level===1?371:647,.97)}
 for(let i=0;i<42;i++){
 let x=r(20,1570),y=r(99,852)
 if(x>1420||y<130||roadDist((x-800)/50,(y-500)/40)<2.33||pads.some(a=>hypot(X(a.x)-x,Z(a.z)-y)<108))continue
 if(i%4===0){
 for(let j=0;j<4;j++)barrel(x+j*24,y+sin(j*3.8)*20,.67,r(-.48,.5))
 }else if(i%4===1){
 for(let j=0;j<10;j++)coin(x+r(-27,27),y+r(-15,15),r(.25,.68))
 }else{
 local(x,y,.76,r(-.51,.51))
 line('#482929',7,-21,20,19,-18);line('#b4713e',3,-21,20,19,-18)
 poly('#a0a4a0',ink,2,2,-28,14,-18,25,-25,33,-7,15,-9,4,-17);end()
 }}
 let y=Z(map.pts[0][1])
 for(let j of [-1,1]){
 local(95,y+j*92+33,.79)
 box(-3,-74,7,92,'#633621')
 poly('#78236a',ink,3,-30,-70,30,-70,25,-12,0,-28,-26,-12)
 line('#43271e',7,-35,-72,35,-72)
 ellipse(0,-51,14,12,'#fff2bb');box(-8,-46,16,9,'#ffefbb',null)
 for(let i of [-1,1])ellipse(i*6,-51,3,4,ink,null)
 end()
 }
}

function scenery(){
 torches=[]
 let soil=['#885337','#966139','#594058'][level]
 box(-1400,-1100,4400,3300,soil,null)
 for(let j=0;j<4700;j++){
 let x=r(-250,1850),y=r(-160,1160),w=r(1,21)
 if(j%7===0){blob(x,y,w*1.62,w*.84,'#371d1948');blob(x,y-3,w*1.39,w*.72,'#b58a694f')}
 else blob(x,y,w,w*.47,pick(['#431d1926','#efac6921','#ffd29618','#290b1b19']))
 }
 for(let i=0;i<120;i++){
 let x=r(-75,1675),y=r(-60,1080)
 if(y>140&&y<856&&x>142&&x<1455)continue
 if(i%3===0)blob(x,y,42,19,'#e28c18','#713621')
 barrel(x,y,r(.57,1.08),r(-.36,.36))
 }
 for(let [x,y] of [[211,204],[1421,824],[763,183],[100,648],[917,824],[1495,435]]){
 if(roadDist((x-800)/50,(y-500)/40)<2)continue
 ellipse(x,y,38,21,'#543526','#b27d51',4);ellipse(x,y,32,16,'#241b19')
 for(let j=-3;j<=3;j++)line('#715241',4,x+j*8-5,y+13-abs(j),x+j*8+5,y-13+abs(j))
 }
 extras()
 for(let [x,y] of [[53,243],[277,224],[494,183],[1067,161],[1429,282],[1514,521],[228,787],[585,792],[987,817],[1372,861],[68,588]]){
 if(roadDist((x-800)/50,(y-500)/40)>1.99&&!pads.some(a=>hypot(X(a.x)-x,Z(a.z)-y)<102))torches.push([x,y])
 }
 for(let x of [70,490])box(x,58,9,96,'#562d21')
 path('M72 85 Q280 183 496 85',null,'#301721',5)
 for(let i=0;i<12;i++){
 let x=92+35*i,y=134-1.42*(5.5-i)**2
 poly(i%2?'#e09529':'#b7322a',ink,2,x-14,y,x+14,y,x,y+30)
 }
 road();flourishes()
}
function road(){
 let sides=[[],[]]
 for(let j=0;j<=length;j+=.145){
 let {x,z,dx,dz}=at(j)
 for(let i=0;i<2;i++){
 let k=(i?1:-1)*(51+sin(j*3)*2.1+r(-3,3))
 sides[i].push([X(x)+dz*k,Z(z)-dx*k])
 }}
 let p=new Path2D()
 for(let [x,y] of sides[0].concat(sides[1].reverse()))p.lineTo(x,y)
 p.closePath()
 for(let [col,w] of [['#4e291e',29],['#ac724b',22],['#c68b56',12],['#e3ac6f',6]]){
 c.strokeStyle=col;c.lineWidth=w;c.stroke(p)
 }
 c.fillStyle=['#eab678','#e5af64','#bb8880'][level];c.fill(p)
 for(let j=0;j<length;j+=.034){
 let {x,z,dx,dz}=at(j),k=r(-48,48)
 blob(X(x)+k*dz,Z(z)-k*dx,r(1,10),r(1,5),pick(['#ffedbe4a','#a3543031','#aa69352b']))
 if(rnd()<.23){let b=pick([-1,1])*r(52,70);blob(X(x)+b*dz,Z(z)-b*dx,r(3,10),r(2,7),'#bd895a','#864f30')}
 }
 for(let i=0;i<3;i++){let v=at(2.4+i*.48);local(X(v.x),Z(v.z));line('#a15529a1',7,-7,-13,5,0,-7,13);end()}
}
function torch(x,y){
 local(x,y);shadow(0,0,17);box(-5,-52,10,53,'#432627');box(-10,-19,20,8,'#79655c')
 poly('#683c28',ink,3,-17,-52,17,-52,9,-30,-9,-30)
 ellipse(0,-52,18,7,'#bd6621');glow(0,-61,64,'#ff9209a0')
 local(0,-54,1,.09*sin(t*9+x));c.scale(1,1+.11*sin(t*8+x));path('M-3 0 Q-19 -4 -7 -23 L-5 -14 Q4 -18 1 -34 Q24 -5 5 0Z','#ff9511','#9d3309',2)
 ellipse(1,-8,6,9,'#ffeb53',null);end();end()
}
function build(){
 map=maps[level];pads=map.pads.map(([x,z])=>({x,z,type:-1,rank:0,wait:0,dir:1}))
 buildRoute();background()
}
let scale=1,offX=0,offY=0
function setup(ctx){
 ctx.setTransform(scale,0,0,scale,offX,offY);ctx.lineJoin='round';ctx.lineCap='round'
}
function background(){
 let d=min(devicePixelRatio,2400/innerWidth)
 for(let a of [ground,hud]){a.width=innerWidth*d;a.height=innerHeight*d}
 scale=min(hud.width/1600,hud.height/1000);offX=(hud.width-1600*scale)/2;offY=(hud.height-1000*scale)/2
 seed=404+level;c=ground.getContext('2d');setup(c);if(intro)cover();else scenery();c=hud.getContext('2d');setup(c)
}
onresize=background
function horn(x,y,k){
 local(x,y,k)
 path('M-7 0Q-26 -13 -14 -29Q-14 -14 7 -12L7 1Z','#f2d9a8')
 path('M-7 -4L4 -1L7 -9Q-14 -12 -14 -25Q-16 -9 -7 -4Z','#b59a79',null);end()
}
function flag(x,y,k){
 local(x,y,k)
 box(-4,-99,8,105,'#643020')
 poly('#ffd36a',ink,3,-7,-96,0,-114,7,-96,0,-90)
 path('M4 -92 Q23 -104 55 -88L45 -72L55 -53Q32 -65 4 -54Z','#912024')
 poly('#ffbf43',ink,2,14,-81,23,-75,29,-87,34,-75,43,-80,37,-68,19,-68)
 end()
}
function keep(x,y){
 local(x,y,.97);shadow(14,7,111)
 for(let j of [-1,1]){
 local(j*62,-38,.92)
 box(-32,-82,64,111,grad(-82,111,'#ac9490','#504051'),ink,5)
 for(let i=0;i<4;i++){line('#47303c',3,-31,i*23-63,31,i*23-63);line('#52323a',3,i%2?7:-9,i*23-63,i%2?7:-9,i*23-41)}
 box(-9,-54,18,29,'#341b20');box(-4,-50,8,20,'#ffc024',null)
 path('M-45 -77Q-17 -113 0 -157 Q9 -118 46 -77 Q0 -53 -45 -77Z',grad(-150,90,'#fc5c25','#871f24'),ink,5)
 line('#591b1d',4,-30,-97,0,-90,30,-97);ellipse(0,-153,6,6,'#efaa26')
 end()}
 flag(-6,-94,.91)
 path('M-61 0L-64 -106L-41 -122L41 -122L62 -105L59 0Z',grad(-121,121,'#baa19a','#625365'),ink,5)
 for(let i=-2;i<=2;i++)box(i*27-12,-133,24,32,'#958384',ink,4)
 path('M-36 0V-44Q-35 -87 0 -87Q36 -87 36 -44V0Z','#3c1e20',ink,5)
 for(let j=-2;j<=2;j++)box(j*12-5,-70+abs(j)*7,11,70-abs(j)*7,'#994d29',ink,2)
 for(let y of [-49,-12]){box(-34,y,68,9,iron);for(let x of [-25,25])rivet(x,y+4)}
 poly('#e79225',ink,4,-21,-108,0,-115,21,-108,16,-87,0,-77,-16,-87)
 poly('#ffda5a',null,0,0,-108,9,-98,0,-86,-9,-98)
 for(let j of [-1,1])torch(j*52,0)
 end()
}
function pad(a,hi){
 shadow(0,6,52)
 ellipse(0,4,43,29,'#633520',ink,3)
 ellipse(0,0,43,29,hi?'#f7bc4c':'#ac7345','#4b2c20',3)
 ellipse(0,0,35,22,hi?'#9b5327':'#825033','#d39960',2)
 for(let j=0;j<8;j++){let v=j*PI/4;line('#683724',2,cos(v)*36,sin(v)*23,cos(v)*42,sin(v)*28)}
 for(let w of [13,8]){let f=w===13?'#4c281d':'#ffe6a5';line(f,w,-13,0,13,0);line(f,w,0,-12,0,12)}
}
function tower(k,l=1,dir=1,flash=0){
 let hue=['#78c23a','#53ebfd','#ff891d'][k]
 shadow(0,2,57)
 path('M-49 -7 L-35 -48 L35 -48 L49 -7 Q42 13 0 15 Q-43 13 -49 -7Z',grad(-57,72,'#393142','#665057','#443538'),ink,4)
 for(let j=-2;j<=2;j++){
 let a=j*18
 local(a,-4-abs(j)*3,1,j*.09)
 box(-10,-19,20,29,'#796464',ink,2.4);line('#bba489',2,-7,-14,5,-14);end()
 }
 if(k===0){
 for(let j=-2;j<=2;j++)box(j*15-7,-62,15,51,j%2?'#8f4425':'#c16930')
 box(-42,-33,84,11,'#553335');ellipse(0,-57,50,21,'#b57639',ink,4)
 for(let j of [-1,1]){box(j*32-4,-88,8,37,'#68321c');local(j*43,-35,.75);c.scale(-j,1);horn(0,0,1.3);end()}
 local(dir*3,-59,.82);face(0);end()
 path('M-55 -77Q-21 -87 -3 -119Q10 -95 55 -77Q7 -58 -55 -77Z',grad(-117,50,'#c7e342','#32712e'),ink,4)
 for(let j=-2;j<=2;j++)line('#2a5123',2,j*19,-76+4*cos(j),j*7,-95)
 ellipse(-3,-119,6,6,'#ffb735')
 local(30*dir,-56,.91);c.scale(dir,1)
 path('M-6 -19Q19 0 -6 22L-1 0Z',null,'#472319',8);path('M-6 -19Q19 0 -6 22L-1 0Z',null,'#efb43e',4)
 line(ink,4,-15,1,25,1);poly('#c7d4cb',ink,2,20,-5,35,0,20,6);end()
 }else if(k===1){
 for(let j of [-1,1]){
 local(0,0);c.scale(j,1)
 path('M13 -14L11 -54L32 -94L51 -61L48 -26Z','#214565',ink,4)
 poly('#6ed4df',ink,3,21,-44,31,-81,43,-59,37,-41,31,-54)
 poly('#3083b1',ink,3,20,-17,32,-40,42,-21,38,-10)
 end()}
 poly('#6d56ab',ink,4,-27,-41,-21,-74,0,-92,21,-74,27,-41,0,-13)
 poly('#8efaff',ink,3,0,-64,10,-44,0,-30,-10,-44)
 glow(0,-89,67,'#12fafa90')
 local(0,-96+4*sin(3*t))
 poly('#30dfea',ink,4,0,-39,23,-5,0,29,-23,-5)
 poly('#047fa1',null,0,0,29,23,-5,3,-1)
 poly('#fff',null,0,0,-34,-16,-7,-7,-10)
 end()
 }else{
 ellipse(0,-41,53,24,'#53404b',ink,5)
 ellipse(0,-42,46,16,'#ff5b06',ink,3)
 for(let j of [-1,1]){
 local(j*38,-21,.9);box(-16,-32,32,40,iron);ellipse(0,-31,17,9,'#ff7218');ellipse(0,-31,9,5,'#ffdc42',null);end()}
 local(0,-53+flash*6,1,dir*.44)
 box(-24,-53,48,59,grad(-51,50,'#90828a','#352e3a'),ink,4)
 box(-27,-27,54,10,'#da8422');box(-32,-61,64,20,iron,ink,4)
 ellipse(0,-60,32,15,'#af9b86',ink,4);ellipse(0,-60,23,10,'#2f1e25');ellipse(0,-57,16,5,'#fe6a13',null)
 glow(0,-57,39,'#ff5c0ba1');end()
 ellipse(0,-45,23,23,'#6f5552',ink,4)
 poly('#ffa317',ink,3,0,-62,14,-45,0,-28,-14,-45)
 }
 tier(k,l)
 for(let j=0;j<l;j++){let a=13*(j-(l-1)/2);poly('#ffca43',ink,2.3,a,-15,a+6,-7,a,1,a-6,-7)}
}
function face(k){
 let h=k===0?'#84b832':k===1?'#8e5c4c':'#736781'
 path('M-18 -9L-32 -17L-23 0L-14 3M18 -9L32 -17L23 0L14 3Z',h)
 ellipse(0,-5,21,17,h)
 for(let j of [-1,1]){
 local(0,0);c.scale(j,1)
 poly('#fff3bc',ink,2,3,-3,15,-9,13,0,6,1)
 ellipse(8,-3,2,3,ink,null)
 poly('#ffffda',ink,1.4,8,9,12,2,13,7)
 end()}
 line('#391e21',2.1,-6,6,4,5)
}
function creep(e){
 let k=e.k,walk=sin(e.s*6),m=[.87,.84,1.07,1.65][k],dir=e.dx<-.1?-1:1
 local(X(e.x),Z(e.z),m)
 shadow(0,0,26);c.scale(dir,1)
 for(let j of [-1,1])ellipse(j*10+walk*4,-4-j*walk*3,9,5,'#4e2a20')
 c.translate(0,-abs(walk)*3)
 if(k===1){
 path('M-14 -7Q-41 -2 -39 -29L-29 -22L-33 -36L-9 -21Z','#854339')
 ellipse(-4,-16,24,13,'#b5613a')
 local(12,-21);poly('#a45942',ink,3,-17,2,-24,-27,-11,-21,3,-32,14,-17,29,-7,20,5,0,11)
 poly('#ffe55d',ink,2,-9,-16,8,-10,2,-6,-5,-7);ellipse(26,-7,5,4,ink);poly('#fff',ink,1,8,1,13,8,15,0);end()
 }else{
 ellipse(0,-19,18,18,k===3?'#ac1c29':'#8c382a')
 box(-19,-18,38,8,'#3b2420',ink,2);box(-4,-18,9,9,'#ffb21f',ink,1.8)
 local(20,-19,1,walk*.34)
 line(ink,7,0,15,7,-23);line('#9a5322',3,0,15,7,-23)
 poly('#bcb7aa',ink,2,-4,-27,19,-27,23,-10,6,-14,-6,-11)
 ellipse(0,1,7,6,'#ad7555');end()
 local(0,-34,1,walk*.076);face(k)
 if(k===0){path('M-22 -8Q-15 -37 14 -25L23 -14L16 -9L-9 -12Z','#b42926');line('#fa6437',3,-14,-17,4,-20)}
 else{
 path('M-25 -5Q-23 -37 1 -31Q23 -31 24 -6L7 -7L2 5L-4 5L-7 -7Z',grad(-32,31,'#d7c6a9','#5a5661'),ink,3)
 for(let j of [-1,1]){local(j*17,-16,.75);c.scale(-j,1);horn(0,0,1);end()}
 if(k===3)poly('#ffb324',ink,3,-20,-22,-25,-45,-9,-35,0,-53,9,-35,25,-45,20,-22)
 rivet(0,-18)
 }end()
 if(k>=2){ellipse(-16,-17,13,15,'#b68546');ellipse(-16,-17,9,11,'#674234');rivet(-16,-17)}
 }
 if(e.slow>0)glow(0,-22,43,'#46eeffd0')
 end()
 let h=Z(e.z)-[67,60,91,157][k],x=X(e.x),w=k===3?110:43
 box(x-w/2,h,w,6,'#852920',ink,1.7,1);box(x-w/2,h,w*clamp(e.hp/e.total,0,1),5,e.slow>0?ice:'#8bcf28',null,0,1)
}
let mouse={x:-1,y:-1},buttons=[],help=false,over=-1
function txt(s,x,y,size,color=pale,align='center',style='Georgia',border=3){
 c.font='bold '+size+'px '+style;c.textAlign=align;c.textBaseline='middle'
 if(border){c.lineWidth=border;c.strokeStyle='#25141b';c.strokeText(s,x,y)}
 c.fillStyle=color;c.fillText(s,x,y)
}
function plaque(x,y,w,h,tone=0){
 let edge=['#b88043','#fff28c','#ffbe3e','#89bfef','#df7449'][tone]
 box(x,y+5,w,h,'#30151b',ink,5,14);box(x,y,w,h,grad(y,h,'#f5c074',edge,'#7b411d'),ink,4,14)
 box(x+5,y+5,w-10,h-10,grad(y,h,...[['#614339','#35202a','#281920'],['#638b35','#416e26','#295323'],['#d3802e','#a7401f','#69201b'],['#366488','#25364d','#242136'],['#873d30','#692b2c','#341620']][tone]),ink,2,10)
 line('#ffffff2c',2,x+17,y+9,x+w-17,y+9)
 for(let i of [x+8,x+w-8])for(let j of [y+8,y+h-8])rivet(i,j,.71)
}
function coin(x,y,k=1){local(x,y,k);ellipse(0,0,13,13,'#ea8721');ellipse(0,-2,11,11,'#ffcb36','#893916',2);poly('#c96c19',null,0,0,-10,5,-2,0,6,-5,-2);line('#fff8a4',3,-7,-6,-3,-9);end()}
function inside(b){return mouse.x>=b.x&&mouse.x<=b.x+b.w&&mouse.y>=b.y&&mouse.y<=b.y+b.h}
function button(x,y,w,h,s,func,tone=0,size=23){
 let b={x,y,w,h,func};buttons.push(b)
 plaque(x,y,w,h,tone);if(inside(b))box(x+4,y+4,w-8,h-8,'#ffdd7521','#ffeaa3',2,11)
 if(s)txt(s,x+w/2,y+h/2+1,size)
 return b
}
function choose(k){
 if(selected&&selected.type<0){buy(selected,k);return}
 choice=choice===k?-1:k;selected=null;aim=false
}
function cast(){
 if(meteor>0||stage!=='battle'){say(meteor>0?'Pip needs a moment':'Pip flies during battle');return}
 aim=!aim;selected=null;choice=-1
}
function pause(){paused=!paused;help=false}
function mute(){muted=!muted;if(master)master.gain.value=muted?0:.46}
function menu(){
 buttons=[];over=-1
 plaque(43,39,352,65)
 local(83,73);path('M0 16L-15 1C-29 -14 -7 -25 0 -12C8 -25 29 -14 15 1Z','#ec3935',ink,4);line('#ff9f87',4,-12,-8,-8,-11);end()
 txt(hearts,116,74,28,pale,'left');line('#986544',2,175,53,175,92)
 coin(210,73,1.33);txt(gold,237,74,28,'#ffda65','left')
 button(327,46,61,51,'?',()=>{paused=true;help=true},3,26)
 badge(800,60);plaque(627,22,346,75)
 txt(map.name,800,48,25)
 txt('VALLEY  '+(level+1)+'    •    WAVE  '+wave+' / 8',800,76,15,'#edbb77','center','Arial')
 royalHUD()
 button(1412,40,67,61,muted?'×':'♫',mute)
 
 button(1490,40,67,61,'Ⅱ',pause)
 let prompt=notice>0?toast:aim?'Click the road for Pip’s fire breath':selected?selected.type<0?'Choose a tower below':names[selected.type]+'   •   Level '+selected.rank:choice>=0?'Click a + site to build the '+names[choice]:stage==='plan'&&!wave?'Choose a tower and click a + site':stage==='plan'?'Next up   •   '+reports[wave]:'Click a tower to upgrade or sell'
 if(selected&&selected.type>=0){
 let a=selected
 button(303,865,239,102,'',()=>{selected=null})
 local(365,947,.56);tower(a.type,a.rank);end()
 txt(names[a.type],454,902,23);txt('‹  Back',454,936,18,'#ffcc6d')
 button(552,865,216,102,a.rank===3?'Max level':'Upgrade  '+upgrades(a),()=>upgrade(a),a.rank<3&&gold>=upgrades(a)?1:0,22)
 button(778,865,185,102,'Sell  '+floor(a.cost*.75),()=>sell(a),4)
 }else for(let j=0;j<3;j++){
 let x=303+j*224
 let b=button(x,865,214,102,'',()=>choose(j),choice===j?1:0)
 if(inside(b))over=j
 local(x+47,941,.54);tower(j);end()
 txt(names[j],x+129,899,24,inks[j]);coin(x+108,936,.88);txt(prices[j],x+144,936,21,gold>=prices[j]?'#ffde72':'#fa7f69')
 }
 if(over>=0)prompt=['Ranger   •   Fast single shots','Frost   •   Slows groups by 52%','Mortar   •   Heavy area damage'][over]
 if(stage==='plan'||over>=0||notice>0||aim||choice>=0||selected){
 c.font='bold 21px Georgia';let half=c.measureText(prompt).width/2+27
 poly('#361722df','#cc894a',2,800-half,807,800+half,807,812+half,827,800+half,847,800-half,847,788-half,827)
 txt(prompt,800,828,21,'#fff2c2','center','Georgia',3)}
 button(67,865,207,102,'',cast,aim?1:meteor>0?0:4)
 pip(114,943,.35,aim)
 txt('Pip’s fire',204,899,21);txt(meteor>0?Math.ceil(meteor)+'s':'[ F ]',197,936,18,'#ffbf57')
 button(985,865,210,102,'',()=>speed=speed===1?2:1,3)
 txt(speed===1?'▶':'▶▶',1090,901,25)
 txt(speed===1?'Normal':'Double',1090,936,18)
 if(stage==='plan'){
 button(1216,865,315,102,'',startWave,1)
 txt('Start wave  '+(wave+1)+'   ▶',1373,902,26);txt(reports[wave],1373,937,17,'#ffeaa6','center','Arial')
 }else{plaque(1216,865,315,102);txt(reports[wave-1],1373,901,25);txt(queue.length+mobs.length+' enemies left',1373,936,18)}
 if(paused||stage==='won'||stage==='lost'){
 buttons=[];box(-2000,-1000,6000,4000,'#1c1027ab',null)
 plaque(420,232,760,536)
 let title=paused?(help?'How to defend':'Battle paused'):stage==='lost'?'The gate fell':level===2?'The realm is safe':'Valley defended'
 txt(title,800,312,44)
 if(!paused){pip(800,256,.86,true)
 if(stage==='won')for(let j=-1;j<2;j++)glint(800+j*51,355,1.3+.14*sin(t*4+j),hearts>=[1,8,15][j+1]?'#ffd433':'#7e6565')}
 let rows=paused?['Pick a tower, then click a + site to build it.','Click any tower to upgrade or sell it.','Keep the horned king away from the gate!','1–3   Towers     •     F   Dragon fire     •     Space   Wave / Speed','Esc   Pause     •     M   Sound     •     ⌃ ⌘ F   Full screen']:[map.name,'Wave '+wave+' of 8    •    '+hearts+' hearts left',stage==='lost'?'Try frost at a bend with a mortar nearby.':level<2?'Next valley   •   '+maps[level+1].name:'All three valleys defended.']
 rows.forEach((s,i)=>txt(s,800,400+i*45,22,i>2?'#e7bd7e':pale,'center','Arial',1.8))
 if(paused){button(513,658,267,69,'Restart valley',()=>begin(level),4);button(820,658,267,69,'Continue',pause,1)}
 else button(643,643,314,79,stage==='lost'?'Retry':level===2?'Play again':'Next valley',()=>begin(stage==='lost'?level:(level+1)%3),1)
 }
}
function target(){
 let a=pads.find(a=>hypot((mouse.x-X(a.x))/51,(mouse.y-Z(a.z))/38)<1)
 return a||pads.find(a=>a.type>=0&&abs(mouse.x-X(a.x))<42&&mouse.y<Z(a.z)&&mouse.y>Z(a.z)-99)||null
}
function redraw(){
 c.clearRect(-1800,-1400,5400,4200)
 if(intro){title();hud.style.cursor='pointer';return}
 local(rumble*8*sin(t*128),rumble*8*cos(t*113));lighting()
 hover=target();adorn()
 for(let p of torches)torch(...p)
 keep(X(map.pts.at(-1)[0])+27,Z(map.pts.at(-1)[1]))
 let a=selected||hover,k=a?.type>=0?a.type:choice
 if(aim||a&&k>=0){
 let x=aim?mouse.x:X(a.x),y=aim?mouse.y:Z(a.z),d=aim?3.26:reach(k,max(1,a.rank)),col=aim?'#ff5b34':inks[k]
 ellipse(x,y,d*50,d*40,col+'26',col,3)
 }
 for(let a of pads){
 local(X(a.x),Z(a.z))
 if(a===selected||a===hover)ellipse(0,1,55,35,'#ffd77c55','#ffe895',3)
 if(a.type<0){pad(a,choice>=0||a===hover||a===selected)}
 else{c.scale(.88+.072*a.rank,.88+.072*a.rank);tower(a.type,a.rank,a.dir,a.type===2?max(0,(a.wait-1.42)*4):0)}
 end()
 }
 for(let e of mobs)if(e.k!==3)creep(e);wake()
 for(let q of shots){
 let u=q.life/q.duration,x=X(q.x+(q.X-q.x)*u),y=Z(q.z+(q.Z-q.z)*u)-(q.y*(1-u)+.57*u)*40-(q.k===2?129*sin(PI*u):0)
 if(q.k===3)continue
 if(!q.k){
 local(x,y,1,atan2(Z(q.Z)-Z(q.z)+64,X(q.X)-X(q.x)));line(ink,5,-15,0,8,0);line('#ffc980',2,-15,0,8,0);poly('#ffffff',ink,2,5,-5,15,0,5,5);end()
 }else{
 let col=[mint,ice,hot,flame][q.k]
 glow(x,y,48,col+'ac')
 if(q.k===3)for(let j=6;j>=0;j--)glow(x,y-j*13,37-j*2,'#ff6811de')
 ellipse(x,y,q.k*4+3,q.k*4+3,q.k===1?'#cffaff':'#5c3223',col,4)
 }}
 for(let b of bits)if(b.y>0)ellipse(X(b.x),Z(b.z)-b.y*40,min(5,b.life*17),min(5,b.life*17),b.color,'#712b24',1)
 for(let j=0;j<60;j++){let v=(t*.28+j*.821)%1;ellipse(800+790*sin(j*4)+v*25,1000*(.5+.48*sin(j*6.04))-v*88,1.8*sin(PI*v),2.6*sin(PI*v),'#ffdf69b0',null)}
 showBursts();dragon();end();menu();hud.style.cursor=aim?'crosshair':buttons.some(inside)||hover?'pointer':'default'
}
function point(e){mouse.x=(e.clientX*hud.width/innerWidth-offX)/scale;mouse.y=(e.clientY*hud.height/innerHeight-offY)/scale}
function cancel(){choice=-1;selected=null;aim=false}
onpointermove=point
oncontextmenu=e=>{e.preventDefault();cancel()}
onpointerdown=e=>{
 if(e.button!==0)return
 audio();point(e)
 let b=buttons.find(inside)
 if(b){b.func();redraw();return}
 if(intro){enter();return}
 if(paused||!['plan','battle'].includes(stage))return
 if(!aim&&Math.hypot(mouse.x-X(map.pts.at(-1)[0])-27,mouse.y-Z(map.pts.at(-1)[1])+176)<47){cast();note(550,.18,.17,1180);note(1080,.12,.19,620,.13);return}
 if(aim){fireball((mouse.x-800)/50,(mouse.y-500)/40);return}
 let a=target()
 if(a&&choice>=0&&a.type<0)buy(a,choice)
 else{selected=a===selected?null:a;choice=-1}
}
onkeydown=e=>{
 if(e.ctrlKey||e.metaKey||e.repeat)return
 audio();let k=e.key.toLowerCase();e.preventDefault()
 if(intro){if(k==='enter'||k===' ')enter();return}
 if(k==='m'){mute();return}
 if(stage==='won'||stage==='lost'){if(k==='enter')begin(stage==='lost'?level:(level+1)%3);return}
 if(k==='escape'){if(!paused&&(choice>=0||selected||aim))cancel();else pause();return}
 if(paused)return
 if(k===' ')stage==='battle'?speed=speed===1?2:1:startWave()
 if(k==='f')cast()
 if(['1','2','3'].includes(k))choose(+k-1)
 if(k==='u'&&selected?.type>=0)upgrade(selected)
}
onblur=()=>{if(stage==='battle')paused=true}
let then=performance.now(),frames=0,began=then
function frame(now){
 let dt=clamp((now-then)/1000,0,.066);then=now
 if(!paused)t+=dt;if(!intro)step(dt);redraw();window.stats=[++frames,Math.round(frames*1000/(now-began)),stage].join(' ');requestAnimationFrame(frame)
}
let intro=true,bursts=[],flight=null,rumble=0,arrival=0,bells=0
function pip(x,y,k=1,flying=false,breath=false){
 local(x,y,k)
 const sh='#103334',sea='#237965',lime='#9bdb58',golden='#ffbe42'
 let flap=sin(t*(flying?17:3)),bob=sin(t*3)*2
 function wing(a){
 local(31,-69,1,a)
 path('M-8 12Q18 -49 63 -48L88 -40Q57 -34 75 -9Q45 -17 38 14Q23 3 6 28Z',grad(-53,73,'#ffb229','#c63917'),sh,4)
 path('M4 13Q28 -36 84 -40 M30 -20Q48 -25 72 -10 M24 -14L38 11',null,'#87341c',3)
 path('M-8 14Q15 -48 60 -49L87 -41Q32 -42 1 24Z','#52b178',sh,3)
 path('M42 -41Q57 -68 70 -64L60 -47Z','#ffedb9',sh,3);end()
 }
 wing(-.58+flap*.24)
 local(22,-12,1,flap*.07)
 path('M-24 -20Q43 -6 65 -9Q93 -11 104 -35C114 -4 94 16 54 16L-28 11Z',sea,sh,5)
 path('M90 -22Q111 -31 103 -54L114 -46L115 -70Q143 -41 115 -26Z','#f98e29',sh,4)
 path('M104 -26L117 -51Q126 -39 114 -30Z','#fff878',null);end()
 ellipse(3,-36,48,53,grad(-86,102,'#6ac062','#16846a'),sh,5)
 ellipse(-15,-32,31,42,grad(-74,86,'#fff5a2','#f49630'),sh,3)
 for(let i=0;i<3;i++)path('M-42 '+(-39+i*14)+'q19 15 53 6',null,'#ac6426',2)
 wing(.29+flap*(flying?.56:.11))
 for(let i of [-27,22]){
 local(i,1,1,flying?-.55:.05);ellipse(0,-5,20,13,sea,sh,4)
 for(let j=0;j<3;j++){local(-14+j*10,3);path('M-6 7Q-4 -9 3 -8L6 3Z','#fff0b1',sh,2);end()}end()}
 local(8,-66,1,.08*flap)
 path('M0 -7C46 10 54 -22 91 -14L76 -5L96 4Q68 0 52 11Q28 25 0 13Z','#cd2c22',ink,4)
 path('M-53 -9Q-12 9 30 -9L32 10Q-3 27 -50 12Z',grad(-9,33,'#ff5b29','#a71529'),ink,4)
 ellipse(7,11,11,11,golden,ink,3);poly('#fffbc1',null,0,7,3,10,9,15,11,10,13,7,19,4,13,-1,11,4,9);end()
 local(-9,-98+bob,1,.03*flap)
 path('M-35 -22Q-65 -32 -51 -70Q-44 -52 -20 -47Z','#ffdb83',sh,4)
 path('M-28 -44L-33 -67L-12 -60L-1 -79L10 -57L36 -68L32 -35Z',golden,sh,4)
 path('M9 -45Q39 -47 51 -76Q66 -45 39 -24Z',grad(-67,45,'#fff5b0','#d47b30'),sh,4)
 line('#bd793d',2,37,-50,50,-40);line('#bd793d',2,44,-56,55,-50)
 path('M-52 -4Q-58 -53 -10 -54Q30 -59 44 -26L76 -36Q71 -10 48 -3Q51 38 -7 38Q-66 37 -52 -4Z',grad(-53,87,'#a9e967','#35b883','#198577'),sh,5)
 poly('#22775c',null,0,48,-18,67,-28,50,-10)
 path('M-38 -37Q-24 -49 -5 -47',null,'#d7f886',5)
 for(let j of [-35,6]){
 local(j,-13,j<0?.77:1)
 if(t%4.6<.13&&!breath)path('M-14 -1Q0 -13 14 -1',null,sh,5)
 else{
 ellipse(0,0,16,21,'#fff5bf',sh,3.8);ellipse(-4,1,11,17,sh,null);ellipse(-7,-6,5.6,6,'white',null);ellipse(1,7,2.4,2.4,'#a9fff1',null)}
 end()}
 for(let j=0;j<3;j++)ellipse(27+6*j,4-6*(j%2),3.2,3.2,'#ace555',null)
 if(breath){ellipse(-40,25,32,18,'#61152c',sh,4);glow(-57,24,51,'#ff8e14ee')}
 path('M-60 1Q-47 -5 -25 6L0 14Q16 14 23 9Q13 30 -37 29Q-82 29 -74 10Q-72 3 -60 1Z',grad(0,31,lime,'#5ac77d'),sh,4)
 for(let j of [-61,-40])ellipse(j,11,4,5,sh,null)
 path('M-56 24Q-19 35 19 14',null,sh,3)
 poly('#fffde3',sh,2,-12,26,-5,36,0,23)
 end();end()
}
function glint(x,y,k,col=pale){local(x,y,k);poly(col,null,0,0,-13,3,-3,11,0,3,3,0,13,-3,3,-11,0,-3,-3);end()}
function forest(x,y,k,color){
 local(x,y,k)
 path('M-6 0L-6 -26L-47 -19L-24 -59L-39 -53L-17 -86L-26 -80L0 -143L27 -79L17 -83L39 -50L24 -56L48 -16L7 -25L8 0Z',color,null);end()
}
function cover(){
 seed=1658
 box(-2000,-1000,5600,3000,grad(-80,1100,'#26214e','#bd4674','#ff9040','#ffe691','#963959'),null)
 glow(1070,447,492,'#ffce60ea');ellipse(1070,447,187,187,'#ffef9e',null)
 for(let j=0;j<166;j++){let x=r(-300,1900),y=r(-40,354);glint(x,y,r(.04,.39))}
 for(let i=0;i<34;i++){
 let x=r(-300,1800),y=r(240,591)
 for(let j=0;j<9;j++)ellipse(x+r(-100,100),y+r(-8,8),r(40,200),r(1,5),'#ffdf8429',null)
 }
 for(let i=0;i<3;i++){
 let col=['#c4555f','#803657','#522344'][i]
 for(let j=0;j<26;j++){
 let x=j*132-680,y=r(385,578)+i*126
 poly(col,null,0,x-287,y+311,x-119,y+107,x-90,y+103,x,y,x+41,y+76,x+95,y+89,x+256,y+334,x+275,1300,x-260,1300)
 poly('#fe9c622f',null,0,x,y,x-5,y+68,x+39,y+128,x-73,y+68)
 }}
 for(let j=0;j<175;j++)forest(r(-480,2110),r(794,958),r(.45,1.9),'#401b3b')
 for(let j=0;j<5;j++){
 let x=1317+(j-2)*92,y=[449,371,245,404,492][j],w=j===2?64:44
 box(x-w,y,w*2,780,grad(y,530,'#7d4561','#361e37'),'#49203d',5)
 box(x-w-8,y+13,2*w+16,16,'#49203d')
 for(let i=0;i<4;i++){box(x-10,y+58+i*61,20,36,'#411d38');box(x-6,y+64+i*61,10,26,'#ffcf60',null)}
 path('M'+(x-w-23)+' '+y+'q'+(w+10)+' -50 '+(w+23)+' -149q19 104 '+(w+23)+' 149Z','#472043','#321b36',5)
 flag(x,y-142,.68)
 }
 for(let j=0;j<98;j++)forest(r(-390,2100),r(920,1190),r(.91,2.8),'#22152d')
 for(let j=0;j<18;j++){let x=j*126-221;blob(x,1030,210,210,'#2d1728',ink,7)}
 for(let j=0;j<380;j++){
 let x=r(767,1810),y=r(785,1140)+.00085*(x-1220)**2
 ellipse(x,y,24,10,'#b35921',ink,3);ellipse(x,y-6,24,10,pick(['#ffc83f','#ed9226','#ffdc5d']),ink,3)
 line('#ffef7e',3,x-16,y-9,x-7,y-12)
 }
 for(let j=0;j<13;j++){let x=r(790,1670),y=r(854,1035)
 poly(j%2?'#4ee5bb':'#fb4962',ink,4,x-26,y,x-12,y-21,x+13,y-25,x+26,y,x,y+21)
 poly('white',null,0,x-19,y-2,x-11,y-16,x+9,y-20,x,y-5)}
 for(let j of [-1,1])for(let i=0;i<8;i++)forest(800+j*(735+i*64),r(907,1102),r(2.4,5.6),'#1c1429')
}
function title(){
 buttons=[]
 for(let i=0;i<6;i++){
 let x=924+i*41+t*8%260,y=246+sin(i*4.2)*42+sin(t+i)*4
 local(x,y,.75);path('M-12 '+(-7*sin(t*4+i))+'Q-5 -7 0 3Q4 -6 12 '+(-7*sin(t*4+i)),null,'#482337',3);end()}
 shadow(1164,843,213);pip(1164,813+sin(t*2)*4,2.87)
 for(let i=0;i<70;i++){
 let f=(i*.349+t*.106)%1,x=800+790*sin(i*257)+sin(t+i)*22
 glint(x,1050-f*981,(.17+.56*(.5+.5*cos(i*63+t*2)))*sin(f*PI),'#ffe587')
 }
 local(480,370)
 glow(0,-3,494,'#29132bd9')
 for(let j of [-1,1]){
 local(0,0);c.scale(j,1)
 path('M183 -158Q278 -261 389 -220Q324 -226 281 -154L349 -176L297 -120Z','#632c21',ink,7)
 for(let i=0;i<6;i++){
 local(200+24*i,-171-9*sin(i*.68),1,.38+i*.12)
 path('M0 16Q-34 -11 -15 -63Q14 -37 0 16Z',i%2?'#539546':'#2e6445',ink,4)
 line('#b1c34b',3,0,12,-11,-38);end()}
 end()}
 function word(s,size,y,w){
 local(0,y);c.font='900 '+size+'px Georgia';c.textBaseline='middle';c.textAlign='center'
 c.scale(w/c.measureText(s).width,1)
 for(let [b,l,col] of [[15,27,'#301425'],[6,23,'#341820'],[3,15,'#af5a1d'],[0,11,'#45202a'],[0,3,'#ffed93']]){
 c.strokeStyle=col;c.lineWidth=l;c.strokeText(s,0,b)}
 c.fillStyle=grad(-size*.42,size*.8,'#ffffcb','#ffed87','#ffb42c','#e48321');c.fillText(s,0,0)
 end()
 }
 word('BRIAR',186,-108,628);word('WATCH',186,48,751)
 for(let j of [-1,1]){
 local(0,0);c.scale(j,1);poly('#8f1c29',ink,5,192,161,343,151,306,191,339,238,183,221);end()}
 path('M-250 146Q0 128 250 146L250 215Q0 198 -250 215Z','#b32528',ink,6)
 path('M-241 155Q0 137 241 155 M-241 205Q0 188 241 205',null,'#f78936',3)
 txt('P I P   &   T H E   T H O R N   K I N G',0,174,21,'#ffefad','center','Arial',2)
 end()
 glint(263,196,1.2+.65*sin(t*3));glint(764,446,1+.7*cos(t*4))
 button(251,657,462,94,level?'Resume valley  '+(level+1)+'   ▶':'Defend the valley   ▶',enter,1,33)
 if(level)button(300,779,364,63,'Start from valley 1',()=>{begin(0);enter()},0,21)
 else txt('Click to play   •   Enter',482,797,21,pale)
}
function enter(){
 intro=false;seed=303; background();timbre();barTime=2.3

}
function king(e){
 let x=X(e.x),y=Z(e.z),walk=sin(e.s*6)
 local(x,y,1.05);shadow(0,0,66);c.scale(e.dx<-.1?-1:1,1)
 glow(0,-45,100,'#d1212590')
 for(let j of [-1,1]){
 local(0,0);c.scale(j,1)
 path('M17 -82Q63 -62 60 0L45 -19L33 2L8 -14Z','#7c1324',ink,4)
 local(20,walk*6*j)
 box(-13,-27,28,27,iron);ellipse(6,-6,19,10,'#392c3f');line('#c68f5f',4,-4,-9,16,-9)
 end();end()
 }
 local(0,-abs(walk)*5)
 path('M-34 -80L32 -80L37 -30L0 -16L-34 -31Z',grad(-80,64,'#988396','#322035'),ink,5)
 for(let j of [-1,1]){
 local(0,0);c.scale(j,1)
 for(let i=0;i<3;i++)line('#ba8b58',4,4,-33-i*9,28,-44-i*9)
 path('M15 -72L35 -95L58 -83L68 -57L37 -43Z',grad(-91,49,'#93657c','#29192b'),ink,5)
 poly('#fff4bb',ink,3,44,-81,61,-109,59,-76)
 poly('#ffdc94',ink,3,54,-66,78,-78,62,-57)
 rivet(42,-67,1.3);ellipse(48,-42,15,16,'#714044')
 end()}
 local(55,-40,1,.17+.18*walk)
 line(ink,12,0,-88,0,43);line('#994c28',6,0,-88,0,43)
 path('M-24 -106Q2 -89 29 -98L40 -61L32 -66L33 -50Q6 -69 -23 -64Z',iron,ink,4)
 path('M21 -95L29 -98L40 -61L32 -66L33 -50L20 -59Z','#eee5d9')
 ellipse(0,-79,9,10,'#ff4322');box(-12,-7,26,17,'#553249')
 end()
 local(0,-86,1.46);face(3)
 for(let j of [-1,1]){
 local(0,0);c.scale(j,1)
 path('M11 -10Q35 -14 33 -39L40 -34L47 -56L52 -47L56 -65Q66 -36 38 -23L40 -11L17 2Z',grad(-66,65,'#ffe599','#814b27'),ink,3)
 path('M0 -21L28 -20L21 6L10 15L13 2L3 -5Z','#49324b',ink,3)
 poly('#ff4725',ink,1,3,-4,18,-10,13,-2,6,0)
 line('#ffe04c',2,7,-3,14,-6)
 end()}
 poly('#fa9c17',ink,3,-24,-14,-30,-38,-12,-29,0,-49,12,-29,30,-38,24,-14)
 poly('#ed2046',ink,2,0,-39,8,-25,0,-17,-8,-25)
 line('#ffdd58',3,-21,-19,21,-19)
 end()
 poly('#e94d3c',ink,4,0,-55,13,-41,0,-25,-13,-41);glow(0,-41,27,'#f72119be')
 end();end()
}
function burst(x,y,k,value=''){
 bursts.push({x,y,k,value,age:0,d:k===4?.85:k===3?.69:.44})
}
function animate(dt){
 for(let q of bursts)q.age+=dt
 bursts=bursts.filter(q=>q.age<q.d)
 if(flight){flight.age+=dt;if(flight.age>1.16)flight=null}
 rumble=max(0,rumble-dt*3)
 arrival=max(0,arrival-dt)
 if(bells>0)bells-=dt
}
function showBursts(){
 for(let {x,y,k,value,age,d} of bursts){
 let u=age/d,w=1-(1-u)**3
 local(x,y)
 c.globalAlpha=1-u*u
 if(k===4){
 coin(0,-20-u*63,.82);txt('+'+value,17,-20-u*63,19,pale,'left')
 }else{
 let col=[mint,ice,hot,flame][k],radius=[22,61,83,158][k]*w
 ellipse(0,0,radius,radius*.7,col+'29',col,6*(1-u))
 glow(0,-9,4+radius*.9,col+'a8')
 for(let i=0;i<12;i++){
 let a=i*PI/6
 local(cos(a)*radius*.77,sin(a)*radius*.56,.9-u*.69,a)
 if(k===1)poly('#9dfaff','#256584',1.8,-11,0,3,-6,23,0,3,5)
 else if(k>=2){
 ellipse(0,0,k===3?36:14,k===3?23:10,grad(-13,26,'#ffed3b','#ff7212','#cb3111'),'#81231c',2)
 ellipse(2,0,8,6,'#fffdae',null)
 }else glint(0,0,.7)
 end()
 }}
 end()
 }
}
function dragon(){
 let home=X(map.pts.at(-1)[0])+27,y=Z(map.pts.at(-1)[1])-133
 if(!flight){
 local(home,y+sin(t*2)*2)
 pip(0,0,.49,aim)
 if(meteor<=0)glow(-29,-38,15+4*sin(t*4),'#ffb52998')
 end();return
 }
 let {x,z,age}=flight,u=clamp(age/.36,0,1),v=clamp((age-.5)/.66,0,1)
 let a=u*(1-v*v*(3-2*v)),X1=home+(clamp(X(x)+109,175,1484)-home)*a,Y1=y+(max(185,Z(z)-119)-y)*a-sin(a*PI)*102
 if(age>.09&&age<.49){
 let x0=X1-34,y0=Y1-46
 let u=clamp((age-.09)/.25,0,1),dx=(X(x)-x0)*u,dy=(Z(z)-y0)*u,sz=hypot(dx,dy)
 local(x0,y0,1,atan2(dy,dx));c.scale(sz/184,1)
 path('M0 0 Q68 -3 101 -25L94 -12Q147 -25 172 -43L155 -24Q212 -38 211 4Q201 48 147 25L154 40Q122 23 90 19L103 27Q56 11 0 4Z','#f33d11','#a22b15',2)
 path('M0 0L111 -14L103 -6Q144 -9 167 -23L153 -9Q187 -26 198 0Q194 29 159 14L168 25L111 10L119 15Z','#ffa30a',null)
 path('M0 0Q104 -6 139 0L174 -11L163 0L187 7Q139 12 0 3Z','#fffb87',null)
 for(let j=0;j<19;j++){let v=(age*3+j*.235)%1;ellipse(170*v,v*42*sin(j*3.4+age*7),v*9,2,'#ffd749',null)}
 glow(175,0,75,'#ffb813c9')
 end()
 }
 pip(X1,Y1,.49+.22*a,true,age<.5)
}
function tier(k,l){
 if(l<2)return
 for(let j of [-1,1]){
 local(j*44,-12,1);c.scale(j,1)
 path('M-13 6L-8 -46L8 -32L13 3Z',grad(-41,46,'#ffdb68','#973b18'),ink,3)
 poly(inks[k],ink,2,-5,-26,3,-19,1,-9,-5,-14)
 if(l===3){
 local(0,-32,.94);c.scale(-1,1);horn(0,0,1.12);end()
 }
 end()
 }
 if(l===3){
 let y=[-120,-131,-93][k]
 local(0,y)
 poly('#ffbf32',ink,3,-15,3,-20,-16,-7,-9,0,-23,8,-9,20,-16,15,3)
 ellipse(0,-5,4,4,inks[k],ink,1.5);end()
 }}
function royalHUD(){
 let e=mobs.find(e=>e.k===3)
 if(!e)return
 let u=clamp(e.hp/e.total,0,1)
 plaque(583,17,434,85,4)
 txt('THE THORN KING',800,46,22,'#ffdc8a')
 box(609,68,382,17,'#2d1021');box(610,69,380*u,15,grad(69,15,'#ffac34','#ed302e'),null)
 if(arrival>0){
 local(800,171,1);c.globalAlpha=min(1,arrival*3)
 poly('#a12727',ink,4,-220,-30,220,-30,199,0,220,30,-220,30,-199,0)
 txt('Stop him before the gate!',0,0,23)
 end()
 }}
function lighting(){
 let g=c.createRadialGradient(800,482,287,800,482,936)
 g.addColorStop(0,'#ffb54006');g.addColorStop(.59,'#3b0c1a21');g.addColorStop(1,'#18062299')
 box(-1800,-1400,5400,4200,g,null)
 if(level===0){glow(1491,192,272,'#ff7b1161');glow(97,854,247,'#ff75104d')}
 for(let a of pads)if(a.type>=0){
 let x=X(a.x),y=Z(a.z)
 glow(x,y-48,86,inks[a.type]+'29')
 if(a.type===1)glint(x+13*sin(t*3),y-102+cos(t*3)*9,.57+.31*sin(t*4),'#ffffff')
 }
}
function flourishes(){
 for(let i=0;i<21;i++){
 let x=34+i*79,y=846+sin(i*4.64)*14
 local(x,y,.76,sin(i));for(let j of [-1,1]){
 local(0,0);c.scale(j,1);path('M0 0Q-5 -18 15 -13Q19 2 0 0Z',i%2?'#638232':'#c4762b','#552e19',2);line('#eab94e',1,0,0,10,-10);end()
 }end()
 }
 for(let a of pads){
 let x=X(a.x),y=Z(a.z)
 for(let i=0;i<6;i++){
 local(x+cos(i*1.94)*44,y+sin(i*1.94)*29,.5+.28*sin(i+1),i)
 path('M0 0Q-4 -28 19 -28Q22 -7 0 0Z',level===2?'#6c73b3':'#95802e','#54351d',2.5)
 line('#e7c451',1.8,0,0,12,-20);end()
 }}
}

function timbre(){
 ;[293.66,440,587.33,659,587.33,440,392,329,293.66].forEach((f,i)=>{
 let offset=[0,.16,.32,.61,.8,1.1,1.28,1.43,1.65][i]
 note(f,.13,1.08,f,offset,'triangle');note(2*f,.057,.85,2*f,offset+.015)
 })
}
function adorn(){
 for(let [x,y] of torches){
 let radius=145+9*cos(t*4+x)
 glow(x,y-38,radius,'#ffb11e3c')
 }
 let a=level===2?'#250e5c4d':'#3e051f34'
 box(-1800,-1400,5400,4200,a,null)
 c.save();c.globalCompositeOperation='screen'
 for(let [x,y] of torches)glow(x,y-42,165+13*cos(t*4+x),'#fa83192a')
 for(let j=0;j<3;j++){
 let col=['#f57119','#ffb82b','#8937ff'][level]
 glow([1525,55,1478][j],[210,915,931][j],334+22*sin(t*3+j),col+'54')
 }
 for(let j=0;j<4;j++){
 local(151+457*j+sin(t*.19+j)*41,-50,1,.39)
 let f=grad(0,968,'#ffd39220','#ffc0670d','#ff9e5000')
 poly(f,null,0,-13,0,124,0,197,980,-165,980)
 poly(f,null,0,144,0,175,0,303,910,237,910)
 end()}
 c.restore()
}
function badge(x,y){
 local(x,y)
 for(let j of [-1,1]){
 local(0,0);c.scale(j,1)
 poly('#931d28',ink,4,126,-23,214,-30,195,-4,214,21,130,14)
 line('#faa243',2,168,11,205,16)
 end()}
 end()
}
function wake(){
 let e=mobs.find(u=>u.k===3)
 if(e)king(e)
 if(bells>0){
 for(let j=0;j<32;j++){
 let u=1-bells/1.8,b=j*2.4
 local(800+u*471*cos(b),490-363*u*(1+sin(b))+839*u*u,1,u*19+b)
 box(-4,-9,8,18,[hot,ice,mint,flame][j%4],null)
 end()
 }}
}


begin(level);frame(performance.now())
