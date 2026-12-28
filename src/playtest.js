let test=[]
for(let l=0;l<3;l++){
 begin(l)
 const order=[[2,4,8,7,5,1,6,3,9],[2,4,6,7,8,3,1,5,9],[2,3,7,8,9,1,4,5,6,10]][l]
 let stats=[]
 for(let i=1;i<=8;i++){
 for(let j=0;j<order.length;j++){
 let a=pads[order[j]],k=[2,0,1,2,1,0,2,0,1,0][j]
 if(a.type<0&&gold>=prices[k])buy(a,k)
 if(j>2||i===8)for(let m of order.slice(0,j))if(pads[m].type>=0&&pads[m].rank<3&&gold>=upgrades(pads[m]))upgrade(pads[m])
 }
 startWave()
 for(let j=0;j<3600&&stage==='battle';j++){step(1/60);let chief=mobs.find(e=>e.k===3);if(chief&&chief.s>8&&meteor<=0)fireball(chief.x,chief.z)}
 stats.push([gold,hearts,stage])
 if(stage==='lost')break
 }
 test.push(stats)
}
window.report=JSON.stringify(test)
