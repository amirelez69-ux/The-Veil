import { isTool, starterFor } from '../lib/game.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import {handle,db} from '../server.js'
import {Readable,Writable} from 'node:stream'
import {finished} from 'node:stream/promises'
let fakeNow=Date.now();Date.now=()=>fakeNow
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
 for(const file of ['/','/client.js','/globals.css','/fonts/700Bold.woff','/estate.webp','/places.webp','/hunters.webp','/hunters2.webp','/manorRooms.webp','/hospitalRooms.webp','/towerRooms.webp','/rooms.webp','/portraits.webp','/journal.webp','/manor.webp','/objects.webp','/back.webp','/theme.mp3','/bell.mp3','/tide.mp3','/gear.webp','/ritual.webp','/vessels.webp','/mercy.webp','/greywake.webp','/fonts/400Regular.woff','/sting.mp3','/favicon.svg','/health']){
  const response=await simulate(file);assert.equal(response.status,200,file);assert.ok(response.raw.length)
 }
 for(const site of ['manor','hospital','tower'])for(let i=0;i<9;i++){
  const response=await simulate('/scenes/'+site+'-'+i+'.webp');assert.equal(response.status,200);assert.ok(response.raw.length>100000);assert.equal(response.raw.toString('ascii',8,12),'WEBP')
 }
 assert.equal((await simulate('/scenes/../server.js')).status,404)
 assert.equal((await simulate('/scenes/manor-9.webp')).status,404)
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
test('Portable service lets a zero-action Detective win through two seals with help from another room',async()=>{
 const api=async a=>(await simulate('/api/table',a)).json()
 const h=await api({type:'create',name:'Jo',role:1})
 const code=h.code
 const b=await api({type:'join',code,name:'Sam',role:2})
 const row=db.read(code),data=JSON.parse(row.data)
 data.game.possible=[data.game.lair];data.game.players[0].ap=0
 data.game.players[1].room=(data.game.lair+1)%9
 row.data=JSON.stringify(data)
 let rev=b.revision
 const post=async (seat,type,values={})=>{
  const r=await api({type,token:seat.token,code,revision:rev,...values})
  assert.equal(r.error,undefined);rev=r.revision
  return r.state
 }
 let lead=await post(h,'ritual')
 const helper=await post(b,'poll',{revision:0})
 assert.notEqual(helper.players[0].room,helper.players[1].room)
 assert.equal(helper.ritual.hands,undefined)
 const support=helper.ritual.mine
 const reading=(await post(b,'prepare',{ticket:support.ticket})).ritual.mine
 fakeNow=reading.expiresAt
 const hidden=await post(b,'poll')
 assert.equal(hidden.ritual.mine.sequence,undefined)
 const ward=await post(b,'submit',{ticket:support.ticket,cards:reading.sequence})
 assert.equal(ward.ritual.wards,2)
 for(let i=1;i<=2;i++){
  const {ticket}=lead.ritual.mine
  assert.equal(lead.ritual.verse,i)
  const reading=(await post(h,'prepare',{ticket})).ritual.mine
  assert.equal(reading.expiresAt-reading.revealAt,i===1?3000:5000)
  assert.equal(reading.sequence.length,i===1?4:5)
  fakeNow=reading.expiresAt
  lead=await post(h,'submit',{ticket,cards:reading.sequence.reverse()})
 }
 assert.equal(lead.win,true)
 const other=await post(b,'poll',{revision:0})
 assert.equal(other.win,true)
 assert.equal(other.outcome.assists,1)
 assert.equal(other.outcome.role,1)
})

test('Render sessions accept new portrait IDs and preserve them in shared state', async()=>{
 const api=async a=>(await simulate('/api/table',a)).json()
 const h=await api({type:'create',role:3,avatar:22,frame:3})
 const j=await api({type:'join',code:h.code,role:1,avatar:14,frame:2})
 assert.deepEqual(j.state.players.map(p=>p.avatar),[22,14])
 const polled=await api({type:'poll',code:h.code,token:h.token,revision:h.revision})
 assert.deepEqual(polled.state.players.map(p=>p.avatar),[22,14])
 const rematch=await api({type:'reset',code:h.code,token:h.token,revision:polled.revision,site:2})
 assert.deepEqual(rematch.state.players.map(p=>p.avatar),[22,14])
})

test('Render helper can earn successive wards with 3, 5, 7 and 7 cards',async()=>{
 const api=async a=>(await simulate('/api/table',a)).json()
 const h=await api({type:'create',role:4}),b=await api({type:'join',code:h.code,role:1})
 const row=db.read(h.code),data=JSON.parse(row.data)
 data.game.possible=[data.game.lair];row.data=JSON.stringify(data)
 let rev=b.revision
 const post=async(seat,type,values={})=>{
  const r=await api({type,code:h.code,token:seat.token,revision:rev,...values})
  assert.equal(r.error,undefined);rev=r.revision;return r.state
 }
 const start=await post(h,'ritual');const initial=start.ritual.wards
 for(const size of [3,5,7,7]){
  const m=(await post(b,'poll')).ritual.mine;assert.equal(m.size,size)
  const reveal=(await post(b,'prepare',{ticket:m.ticket})).ritual.mine
  fakeNow=reveal.expiresAt
  const done=(await post(b,'submit',{ticket:m.ticket,cards:reveal.sequence})).ritual
  assert.equal(done.wards,initial+done.assists)
  await post(b,'nextWard',{ticket:m.ticket})
 }
 const lead=await post(h,'poll')
 assert.equal(lead.ritual.assists,4);assert.equal(lead.ritual.wards,initial+4)
})
