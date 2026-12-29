import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh,act,view,roles,readyForRite,MAX,valid,isTool} from '../lib/game.js'
import {plan,rites} from '../lib/rites.js'
import {table} from '../lib/table.js'

let fakeNow=Date.now()
Date.now=()=>fakeNow
function study(g,id='a'){
 const m=view(g,id).ritual.mine
 if(m.phase==='waiting')act(g,id,{type:'prepare',ticket:m.ticket})
 const next=view(g,id).ritual.mine
 fakeNow=Math.max(fakeNow,next.revealAt)
 const showing=view(g,id).ritual.mine
 assert.equal(showing.phase,'study');return showing
}
function located(role=1,count=1){
 const g=fresh('a',{role,site:1})
 for(let i=1;i<count;i++)act(g,'abcde'[i],{type:'join',role:(role+i)%5})
 g.possible=[g.lair]
 return g
}
const begin=(g,id='a')=>act(g,id,{type:'ritual'})
const answer=(g,id='a',wrong=false)=>{
 const m=study(g,id),v=view(g,id)
 const cards=m.sequence.filter((_,i)=>i!==m.skip)
 if(id===v.ritual.lead&&v.players.find(x=>x.id===id).role===1)cards.reverse()
 if(wrong)cards[cards.length-1]=(cards.at(-1)+1)%4
 fakeNow=m.expiresAt
 act(g,id,{type:'submit',ticket:m.ticket,cards})
}
test('Each specialty can start from anywhere, empty-handed at 0 AP, in every round and every party size',()=>{
 for(let role=0;role<5;role++)for(let n=1;n<=5;n++)for(let round=1;round<=MAX;round++){
  const g=located(role,n)
  g.round=round
  const p=g.players[0];p.ap=0;p.used.push(...p.hand);p.hand=[];p.ready=n>1
  assert.equal(p.room,-1)
  assert.equal(g.clue,'')
  assert.ok(g.evidence.every(v=>v===null)&&!g.records[g.lair].found)
  assert.ok(readyForRite(view(g,'a')))
  begin(g)
  assert.equal(p.room,g.lair);assert.equal(g.ritual.lead,'a')
  assert.equal(p.ap,0);assert.equal(p.hand.length,0)
  assert.equal(g.ritual.wards,role===4?2:1)
  assert.match(valid(g,p,0,g.lair),/ritual/)
  for(const type of ['move','play','ready','role','ritual','exchange','submit'])assert.throws(()=>act(g,'a',{type}))
  answer(g);assert.equal(g.win,null);assert.equal(g.ritual.verse,2)
  answer(g);assert.equal(g.win,true);assert.equal(g.outcome.role,role);assert.equal(g.round,round)
 }
 assert.equal(roles[2][1],'The Priest');assert.equal(new Set(rites.flatMap(r=>r.cards)).size,20)
})
test('A Detective locates the last room on a miss and can immediately lead from another room',()=>{
 const g=located(1),p=g.players[0]
 const wrong=(g.lair+1)%9;g.possible.push(wrong)
 p.hand=[0];p.ap=1;g.matches[wrong]=[1]
 act(g,p.id,{type:'play',card:0,index:0,room:wrong})
 assert.ok(p.shock&&p.room===wrong&&p.ap===0&&p.hand.length===0)
 assert.ok(readyForRite(g))
 begin(g)
 const m=study(g,p.id)
 assert.equal(m.locked[0],m.sequence.at(-1))
 answer(g);answer(g);assert.ok(g.win)
})
test('Even a v0.3 solo save with no ritual fields can begin immediately',()=>{
 const g=located();delete g.ritual;delete g.escapes
 begin(g);answer(g);answer(g);assert.ok(g.win)
})
test('Signs each shorten a seal, the anchor grants a ward, and Priest skips a marked card',()=>{
 const g=located(2)
 for(let i=0;i<=3;i++){
  assert.equal(plan(g,2).lengths.reduce((a,b)=>a+b),12-i)
  if(i<3)g.evidence[i]={sign:'Ash'}
 }
 g.clue='a locket';begin(g)
 assert.deepEqual(g.ritual.lengths,[3,6]);assert.equal(g.ritual.wards,2)
 const mine=study(g)
 assert.ok(mine.skip>=0&&mine.skip<mine.sequence.length)
 assert.equal(mine.size,mine.sequence.length-1);answer(g);answer(g);assert.ok(g.win)
})
test('Medium can look again once and Technician can tune one slot. No other role gets those powers.',()=>{
 for(let role=0;role<5;role++){
  const g=located(role);begin(g)
  const {ticket,sequence,expiresAt}=study(g)
  const input=(type,slot=1)=>act(g,'a',{type,ticket,slot})
  fakeNow=expiresAt
  assert.equal(view(g,'a').ritual.mine.sequence,undefined)
  assert.throws(()=>input('tune',99))
  if(role===0){
   input('recall')
   assert.deepEqual(view(g,'a').ritual.mine.sequence,sequence)
   fakeNow=view(g,'a').ritual.mine.expiresAt
  }
  if(role===3){input('tune');assert.equal(view(g,'a').ritual.mine.locked[1],sequence[1])}
  assert.throws(()=>input('tune'));assert.throws(()=>input('recall'))
  assert.throws(()=>act(g,'a',{type:'submit',ticket,cards:[]}))
  assert.equal(g.health,5)
 }
})
test('A guest leads, helper mistakes are free, helpers never see lead answers, each can send one ward per seal',()=>{
 const g=located(0,5);begin(g,'b')
 const e=view(g,'e').ritual
 assert.equal(e.mine.size,3);assert.equal(e.hands,undefined);assert.equal(e.mine.answer,undefined)
 assert.equal(e.mine.skip,-1)
 const start=g.ritual.wards
 answer(g,'e',true)
 assert.equal(g.ritual.wards,start);assert.equal(g.health,5)
 for(const id of 'acde')answer(g,id)
 assert.equal(g.ritual.wards,start+4)
 const m=view(g,'c').ritual.mine
 assert.throws(()=>act(g,'c',{type:'submit',ticket:m.ticket,cards:[0,1,2]}))
 answer(g,'b',true);assert.equal(g.ritual.wards,start+3)
 answer(g,'b');assert.equal(g.ritual.verse,2)
 assert.throws(()=>act(g,'c',{type:'hide',ticket:m.ticket}))
 answer(g,'c');answer(g,'b')
 assert.ok(g.win);assert.equal(g.outcome.assists,5)
})
test('Failure even on round eight moves the spirit, refreshes tools, preserves clues, and permits a same-round retry',()=>{
 for(let n=1;n<=5;n++){
  const g=located(1,n),original=g.lair
  g.round=8;g.clue='Kept';g.evidence[1]={sign:'Lullaby'}
  for(const rec of g.records){rec.found={card:0};rec.tried=[2]}
  for(const p of g.players){p.ap=0;p.ready=true}
  begin(g);answer(g)
  const pattern=structuredClone(g.evidence)
  answer(g,'a',true);answer(g,'a',true)
  assert.equal(g.health,5);assert.equal(g.ritual.wards,0)
  answer(g,'a',true)
  assert.equal(g.ritual,null);assert.equal(g.win,null);assert.equal(g.health,3)
  assert.equal(g.round,8);assert.equal(g.escapes,1);assert.ok(!g.possible.includes(original))
  assert.ok(g.possible.length===3&&g.possible.includes(g.lair))
  assert.deepEqual(g.evidence,pattern);assert.equal(g.clue,'Kept')
  assert.equal(view(g,'a').lair,undefined)
  for(const p of g.players){
   assert.ok(!p.ready&&p.ap>=1&&p.ap<=2&&p.hand.length===4)
   assert.ok(p.hand.some(c=>isTool(c)&&!valid(g,p,c,g.possible[0])))
   for(const r of g.possible){
    assert.deepEqual(g.records[r],{tried:[],found:null})
    assert.ok(p.deck.some(card=>g.matches[r].includes(card)))
   }
  }
  assert.throws(()=>begin(g))
  const p=g.players[0];p.hand=[0];g.matches[g.lair]=[0]
  act(g,'a',{type:'play',card:0,index:0,room:g.lair})
  begin(g);answer(g);answer(g)
  assert.equal(g.win,true);assert.equal(g.round,MAX)
 }
})
test('Last two hearts are fatal on failed ritual, and round eight still ends at midnight',()=>{
 const g=located();g.health=2;begin(g);answer(g,'a',true);answer(g,'a',true)
 assert.equal(g.win,false);assert.equal(g.health,0);assert.equal(g.ritual,null)
 const h=located();h.round=8;begin(h);answer(h,'a',true);answer(h,'a',true)
 act(h,'a',{type:'ready'});assert.equal(h.win,false);assert.match(h.message,/Midnight/)
})
test('Lead handoff, departure and timeout preserve the seal and cannot multiply helper rewards',()=>{
 const g=located(0,3);begin(g);answer(g);answer(g,'b')
 const transfer=(id,type,target)=>act(g,id,{type,target,ticket:view(g,id).ritual.mine.ticket})
 assert.throws(()=>transfer('b','takeLead'))
 transfer('a','passLead','b')
 transfer('b','passLead','a')
 assert.equal(view(g,'b').ritual.mine.phase,'helped')
 g.ritual.updated-=61000;transfer('c','takeLead')
 assert.equal(g.ritual.lead,'c')
 act(g,'c',{type:'leave'})
 assert.equal(g.ritual.lead,'a');assert.equal(g.ritual.verse,2)
 act(g,'a',{type:'leave'})
 assert.equal(g.ritual.lead,'b');answer(g,'b');assert.equal(g.win,true)
})
test('Concurrent helper submissions use private tickets and award exactly once across conflicting revisions',async()=>{
 let row
 const db={expire(){},create(_,data){row={data,revision:1,updated:Date.now()};return true},read(){return {...row}},update(_,data,rev){
  if(rev!==row.revision)return false
  row={data,revision:rev+1,updated:Date.now()};return true
 }}
 const host=await table({type:'create',role:0},db),code=host.code
 const seats=[host]
 for(let role=1;role<5;role++)seats.push(await table({type:'join',code,role},db))
 const data=JSON.parse(row.data);data.game.possible=[data.game.lair];row.data=JSON.stringify(data)
 const post=(i,type,o={})=>table({type,code,token:seats[i].token,revision:row.revision,...o},db)
 const start=await post(0,'ritual')
 const pack=await Promise.all([1,2,3,4].map(async i=>{
  const {ticket}= (await post(i,'poll',{revision:0})).state.ritual.mine
  const {sequence,expiresAt}=(await post(i,'prepare',{ticket})).state.ritual.mine
  return {ticket,cards:sequence,expiresAt,revision:start.revision}
 }))
 fakeNow=Math.max(...pack.map(a=>a.expiresAt))
 await Promise.all(pack.map((a,i)=>post(i+1,'submit',a)))
 const state=(await post(0,'poll',{revision:0})).state
 assert.equal(state.ritual.wards,5);assert.equal(state.ritual.assists,4)
 await assert.rejects(post(1,'submit',pack[0]))
 assert.equal((await post(0,'poll',{revision:0})).state.ritual.wards,5)
})


test('Long seals avoid two-card loops and keep at least three distinct symbols',()=>{
 for(let i=0;i<100;i++){
  const g=located(i%5);begin(g)
  for(let j=0;j<2;j++){
   const seq=study(g).sequence
   for(let k=3;k<seq.length;k++)assert.ok(new Set(seq.slice(k-3,k+1)).size>=3)
   answer(g)
  }
 }
})

test('Countdown and reveal are server-timed; duplicate prepares and early submissions cannot skip or extend the clock',()=>{
 const g=located(4);begin(g)
 for(const seal of [1,2]){
  const m=view(g,'a').ritual.mine
  assert.equal(m.phase,'waiting');assert.equal(m.sequence,undefined)
  const input=(type,o={})=>act(g,'a',{type,ticket:m.ticket,...o})
  input('prepare')
  const n=view(g,'a').ritual.mine
  assert.equal(n.phase,'countdown');assert.equal(n.revealAt-fakeNow,3000)
  assert.equal(n.expiresAt-n.revealAt,seal===1?3000:8000)
  assert.throws(()=>input('submit',{cards:n.sequence}))
  fakeNow=n.revealAt-1;assert.equal(view(g,'a').ritual.mine.phase,'countdown')
  input('prepare');assert.equal(view(g,'a').ritual.mine.expiresAt,n.expiresAt)
  fakeNow=n.revealAt;assert.equal(view(g,'a').ritual.mine.phase,'study')
  fakeNow=n.expiresAt-1;assert.throws(()=>input('submit',{cards:n.sequence}))
  fakeNow=n.expiresAt
  const end=view(g,'a').ritual.mine
  assert.equal(end.phase,'recall');assert.equal(end.sequence,undefined)
  input('prepare');assert.equal(view(g,'a').ritual.mine.expiresAt,n.expiresAt)
  input('submit',{cards:n.sequence})
 }
 assert.equal(g.win,true)
})

test('Polling at an unchanged room revision returns current ritual status without restarting or re-exposing the reveal',async()=>{
 let row
 const db={expire(){},create(_,data){row={data,revision:1,updated:Date.now()};return true},read(){return {...row}},update(_,data,rev){
  if(rev!==row.revision)return false
  row={data,revision:rev+1,updated:Date.now()};return true
 }}
 const h=await table({type:'create',role:1},db)
 const data=JSON.parse(row.data);data.game.possible=[data.game.lair];row.data=JSON.stringify(data)
 const post=(type,extra={})=>table({type,code:h.code,token:h.token,revision:row.revision,...extra},db)
 let next=await post('ritual'),ticket=next.state.ritual.mine.ticket
 next=await post('prepare',{ticket})
 const revision=next.revision,deadline=next.state.ritual.mine.expiresAt
 fakeNow=deadline-1
 next=await post('poll')
 assert.equal(next.revision,revision);assert.equal(next.state.ritual.mine.phase,'study')
 fakeNow=deadline
 next=await post('poll')
 assert.equal(next.revision,revision);assert.equal(next.state.ritual.mine.phase,'recall')
 assert.equal(next.state.ritual.mine.sequence,undefined);assert.equal(next.state.ritual.mine.expiresAt,deadline)
})

test('Helpers retain three-second reveals in both seals; the leader receives eight seconds only on the final seal',()=>{
 const g=located(3,2);begin(g)
 for(const verse of [1,2]){
  const m=view(g,'b').ritual.mine
  act(g,'b',{type:'prepare',ticket:m.ticket})
  const n=view(g,'b').ritual.mine
  assert.equal(n.expiresAt-n.revealAt,3000)
  fakeNow=n.expiresAt
  act(g,'b',{type:'submit',ticket:n.ticket,cards:n.sequence})
  const l=study(g,'a')
  assert.equal(l.expiresAt-l.revealAt,verse===1?3000:8000)
  fakeNow=l.expiresAt
  act(g,'a',{type:'submit',ticket:l.ticket,cards:l.sequence})
 }
 assert.equal(g.win,true)
})
