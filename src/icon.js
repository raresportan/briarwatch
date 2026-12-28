window.makeIcon=()=>{
 let a=document.createElement('canvas'),old=c;a.width=a.height=1024;c=a.getContext('2d')
 c.beginPath();c.roundRect(56,56,912,912,199);c.clip();c.lineJoin='round';c.lineCap='round'
 box(56,56,912,912,grad(60,900,'#261930','#853532','#ec8d2a'),null)
 glow(490,472,533,'#ffb637ef')
 pip(510,930,4.42)
 c=old;return a.toDataURL().split(',')[1]
}
