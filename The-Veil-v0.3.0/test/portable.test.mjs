import { isTool, starterFor } from '../lib/game.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {handle} from '../server.js'
import {Readable,Writable} from 'node:stream'
import {finished} from 'node:stream/promises'
async function simulate(path,data,range){
 let req=Readable.from(data?[JSON.stringify(data)]:[])
 Object.assign(req,{url:path,method:data?'POST':'GET',headers:{'content-type':'application/json',range}})
 let out=[],status
 const res=new Writable({write(chunk,enc,cb){out.push(chunk);cb()}})
 res.setHeader=()=>{};res.writeHead=(n)=>{status=n}
 await handle(req,res);await finished(res);let raw=Buffer.concat(out)
 return {status,raw,json:()=>JSON.parse(String(raw))}
}
test('Portable bundle serves the game, the jukebox and byte ranges',async()=>{
 for(const file of ['/','/client.js','/globals.css','/fonts/700Bold.woff','/estate.webp','/places.webp','/hunters.webp','/manorRooms.webp','/hospitalRooms.webp','/towerRooms.webp','/rooms.webp','/portraits.webp','/journal.webp','/manor.webp','/objects.webp','/back.webp','/theme.mp3','/bell.mp3','/tide.mp3','/gear.webp','/manorWide.webp','/hospitalWide.webp','/towerWide.webp','/mercy.webp','/greywake.webp','/fonts/400Regular.woff','/sting.mp3','/favicon.svg','/health']){
  const response=await simulate(file);assert.equal(response.status,200,file);assert.ok(response.raw.length)
 }
 assert.equal((await simulate('/theme.mp3',null,'bytes=50-199')).raw.length,150)
 assert.equal((await simulate('/../server.js')).status,404)
})
test('Portable server handles two distinct investigators',async()=>{
 const post=async a=>(await simulate('/api/table',a)).json()
 const h=await post({type:'create',name:'A'})
 const b=await post({type:'join',name:'B',code:h.code})
 assert.equal(b.state.players.length,2)
 const state=await post({type:'poll',token:h.token,code:h.code,revision:1})
 const m=await post({type:'move',token:h.token,code:h.code,room:0,revision:state.revision})
 const hand=m.state.players[0].hand,index=hand.findIndex(isTool)
 const j=await post({type:'play',token:h.token,code:h.code,index,card:hand[index],room:0,revision:m.revision})
 assert.equal(j.state.history[0].card,hand[index])
 const seen=await post({type:'poll',token:b.token,code:b.code,revision:b.revision})
 assert.equal(seen.state.players[0].room,0)
 assert.deepEqual(seen.state.history[0],j.state.history[0])
 assert.equal(seen.state.matches,undefined)
 assert.equal(seen.state.ghost,undefined)
 assert.equal(seen.state.players[0].shock,undefined)
 assert.equal(seen.state.players[0].hand,undefined)
 const ready=await post({type:'ready',token:b.token,code:b.code,revision:seen.revision})
 const next=await post({type:'ready',token:h.token,code:h.code,revision:ready.revision})
 assert.equal(next.state.round,2)
 const bad=await post({type:'play',token:'bad',code:b.code,revision:next.revision})
 assert.match(bad.error,/no longer/)
})
test('Render server validates specialty changes and shares locations but keeps exchanges private',async()=>{
 const post=async a=>(await simulate('/api/table',a)).json()
 const bad=await post({type:'create',role:2,deck:starterFor(3)})
 assert.match(bad.error,/specialty/)
 const a=await post({type:'create',site:2,name:'June',role:3,deck:starterFor(3)})
 const b=await post({type:'join',code:a.code,name:'Lee',role:4,deck:starterFor(4)})
 const updated=await post({type:'role',token:b.token,code:a.code,role:4,deck:[17,18,0,1,2,3,5],revision:b.revision})
 assert.deepEqual(updated.state.players[1].deck,[17,18,0,1,2,3,5])
 const hand=a.state.players[0].hand
 const r=await post({type:'exchange',token:a.token,code:a.code,revision:updated.revision,index:0,card:hand[0]})
 assert.equal(r.state.players[0].ap,3)
 assert.equal(r.state.players[0].swaps,1)
 assert.equal(r.state.players[0].hand.includes(hand[0]),false)
 const m=await post({type:'move',token:a.token,code:a.code,room:1,revision:r.revision})
 const n=await post({type:'move',token:b.token,code:a.code,room:7,revision:m.revision})
 const current=await post({type:'poll',token:a.token,code:a.code,revision:m.revision})
 for(const data of [n,current])assert.deepEqual(data.state.players.map(p=>p.room),[1,7])
 for(const field of ['deck','hand','pile','used','swaps','shock','vision'])assert.equal(n.state.players[0][field],undefined)
 const closed=await post({type:'role',token:b.token,code:a.code,role:4,deck:starterFor(4),revision:n.revision})
 assert.match(closed.error,/before entering/)
 for(const track of ['bell','tide']){
   const part=await simulate('/'+track+'.mp3',null,'bytes=500-999')
   assert.equal(part.status,206)
   assert.equal(part.raw.length,500)
 }
})
