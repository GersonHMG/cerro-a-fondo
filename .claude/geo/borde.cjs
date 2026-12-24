// altura de la ladera inventada en x=400, para que las calles calcen al cruzar ese borde
const fs=require('fs');require('./juego_node.cjs').base().then(run=>{fs.writeFileSync('borde.json',run('JSON.stringify(Array.from({length:120},(_,i)=>+terrainOld(400,-200+i*5).toFixed(2)))'));console.log(run('JSON.stringify([0,50,100,150,214,240].map(z=>terrainOld(400,z)))'))});
