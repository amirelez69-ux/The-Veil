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
test('Two signs shorten the first seal, the final seal is five cards, the anchor grants a ward, and Priest skips a marked card',()=>{
 const g=located(2)
 for(let i=0;i<=3;i++){
  for(let role=0;role<5;role++)assert.deepEqual(plan(g,role).lengths,[i>=2?3:4,5])
  if(i<3)g.evidence[i]={sign:'Ash'}
 }
 g.clue='a locket';begin(g)
 assert.deepEqual(g.ritual.lengths,[3,5]);assert.equal(g.ritual.wards,2)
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
test('A guest leads, helper mistakes are free, helpers never see lead answers, and their earned ward advances their challenge',()=>{
 const g=located(0,5);begin(g,'b')
 const e=view(g,'e').ritual
 assert.equal(e.mine.size,3);assert.equal(e.hands,undefined);assert.equal(e.mine.answer,undefined)
 assert.equal(e.mine.skip,-1)
 const start=g.ritual.wards
 answer(g,'e',true)
 assert.equal(g.ritual.wards,start);assert.equal(g.health,5)
 for(const id of 'acde')answer(g,id)
 assert.equal(g.ritual.wards,start+4)
 assert.equal(view(g,'c').ritual.mine.nextSupportSize,5)
 const m=view(g,'c').ritual.mine
 assert.throws(()=>act(g,'c',{type:'submit',ticket:m.ticket,cards:[0,1,2]}))
 answer(g,'b',true);assert.equal(g.ritual.wards,start+3)
 answer(g,'b');assert.equal(g.ritual.verse,2)
 assert.throws(()=>act(g,'c',{type:'hide',ticket:m.ticket}))
 assert.equal(view(g,'c').ritual.mine.size,5);answer(g,'c');answer(g,'b')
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
  assert.equal(n.expiresAt-n.revealAt,seal===1?3000:5000)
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

test('Helpers retain three-second reveals in both seals; the leader receives five seconds only on the final seal',()=>{
 const g=located(3,2);begin(g)
 for(const verse of [1,2]){
  const m=view(g,'b').ritual.mine
  act(g,'b',{type:'prepare',ticket:m.ticket})
  const n=view(g,'b').ritual.mine
  assert.equal(n.expiresAt-n.revealAt,3000)
  assert.equal(n.size,verse===1?3:5)
  fakeNow=n.expiresAt
  act(g,'b',{type:'submit',ticket:n.ticket,cards:n.sequence})
  const l=study(g,'a')
  assert.equal(l.expiresAt-l.revealAt,verse===1?3000:5000)
  fakeNow=l.expiresAt
  act(g,'a',{type:'submit',ticket:l.ticket,cards:l.sequence})
 }
 assert.equal(g.win,true)
})

test('Each ally earns repeated wards at 3, 5 and 7 cards, retaining difficulty after a miss and a seal transition',()=>{
 const g=located(4,3);begin(g);const w=g.ritual.wards
 const restart=id=>act(g,id,{type:'nextWard',ticket:view(g,id).ritual.mine.ticket})
 assert.throws(()=>restart('a'))
 assert.throws(()=>restart('b'))
 for(let i=0;i<5;i++){
  const length=[3,5,7,7,7][i]
  const v=view(g,'b').ritual
  assert.equal(v.mine.size,length);assert.equal(v.mine.wardsEarned,i)
  assert.equal(v.mine.phase,'waiting');assert.equal(v.mine.sequence,undefined)
  assert.equal(v.supportCounts,undefined)
  assert.equal(view(g,'c').ritual.mine.size,3)
  answer(g,'b',true)
  assert.equal(g.ritual.wards,w+i);assert.equal(g.health,5)
  assert.equal(view(g,'b').ritual.mine.size,length)
  answer(g,'b')
  const done=view(g,'b').ritual.mine
  assert.equal(done.phase,'helped');assert.equal(done.wardsEarned,i+1)
  assert.equal(done.nextSupportSize,i===0?5:7);assert.equal(done.sequence,undefined)
  assert.equal(g.ritual.wards,w+i+1);assert.equal(g.ritual.assists,i+1)
  assert.throws(()=>act(g,'b',{type:'submit',ticket:done.ticket,cards:Array(length).fill(0)}))
  if(i===1){
   answer(g,'a');assert.equal(g.ritual.verse,2)
   assert.equal(view(g,'b').ritual.mine.size,7)
  }else if(i!==4){
   restart('b')
   assert.throws(()=>act(g,'b',{type:'nextWard',ticket:done.ticket}))
   assert.throws(()=>restart('b'))
  }
 }
 answer(g,'c');assert.equal(g.ritual.wards,w+6)
 answer(g,'a');assert.ok(g.win);assert.equal(g.outcome.assists,6)
})

test('Support progression stays with each hunter across lead handoff; a genuinely new ritual resets it',()=>{
 const g=located(4,2);begin(g)
 const transfer=(id,target)=>act(g,id,{type:'passLead',target,ticket:view(g,id).ritual.mine.ticket})
 answer(g,'b')
 act(g,'b',{type:'nextWard',ticket:view(g,'b').ritual.mine.ticket});answer(g,'b')
 transfer('a','b');transfer('b','a')
 assert.equal(view(g,'b').ritual.mine.wardsEarned,2)
 assert.equal(view(g,'b').ritual.mine.nextSupportSize,7)
 act(g,'b',{type:'nextWard',ticket:view(g,'b').ritual.mine.ticket})
 assert.equal(view(g,'b').ritual.mine.size,7)
 const wards=g.ritual.wards
 for(let i=0;i<=wards;i++)answer(g,'a',true)
 assert.equal(g.ritual,null);assert.equal(g.win,null)
 g.possible=[g.lair];begin(g)
 assert.equal(view(g,'b').ritual.mine.wardsEarned,0)
 assert.equal(view(g,'b').ritual.mine.size,3)
})

test('Existing pre-update helped hands retain their awarded ward and resume at five cards',()=>{
 const g=located(4,2);begin(g);answer(g,'b')
 delete g.ritual.supportCounts
 assert.equal(view(g,'b').ritual.mine.wardsEarned,1)
 assert.equal(view(g,'b').ritual.mine.nextSupportSize,5)
 const wards=g.ritual.wards
 act(g,'b',{type:'nextWard',ticket:view(g,'b').ritual.mine.ticket})
 assert.equal(g.ritual.wards,wards)
 assert.equal(view(g,'b').ritual.mine.size,5)
 answer(g,'b')
 assert.equal(view(g,'b').ritual.mine.wardsEarned,2)
})

test('Competing next-ward requests and replays cannot double-award a support hand',async()=>{
 let row
 const db={expire(){},create(_,data){row={data,revision:1,updated:Date.now()};return true},read(){return {...row}},update(_,data,rev){
  if(rev!==row.revision)return false
  row={data,revision:rev+1,updated:Date.now()};return true
 }}
 const host=await table({type:'create',role:0},db),code=host.code
 const ally=await table({type:'join',code,role:4},db)
 const raw=JSON.parse(row.data);raw.game.possible=[raw.game.lair];row.data=JSON.stringify(raw)
 const post=(seat,type,o={})=>table({type,code,token:seat.token,revision:row.revision,...o},db)
 await post(host,'ritual')
 for(const size of [3,5,7,7]){
  const now=(await post(ally,'poll')).state.ritual.mine
  assert.equal(now.size,size)
  const {ticket,expiresAt,sequence}=(await post(ally,'prepare',{ticket:now.ticket})).state.ritual.mine
  fakeNow=expiresAt
  const results=await Promise.allSettled([post(ally,'submit',{ticket,cards:sequence}),post(ally,'submit',{ticket,cards:sequence})])
  assert.equal(results.filter(x=>x.status==='fulfilled').length,1)
  const done=(await post(ally,'poll')).state.ritual
  assert.equal(done.mine.phase,'helped')
  const w=done.wards
  const next=await Promise.allSettled([post(ally,'nextWard',{ticket}),post(ally,'nextWard',{ticket})])
  assert.equal(next.filter(x=>x.status==='fulfilled'&&!x.value.stale).length,1)
  const current=(await post(host,'poll')).state.ritual
  assert.equal(current.wards,w)
  assert.equal(current.wards,1+current.assists)
 }
 const after=(await post(ally,'poll')).state.ritual
 assert.equal(after.mine.wardsEarned,4);assert.equal(after.mine.size,7)
})

test('Every specialty receives five final symbols and a five-second reveal, with prior powers intact',()=>{
 for(let role=0;role<5;role++)for(let signs=0;signs<=3;signs++){
  const g=located(role)
  for(let i=0;i<signs;i++)g.evidence[i]={sign:'Ash'}
  begin(g);answer(g)
  const m=study(g)
  assert.equal(m.sequence.length,5)
  assert.equal(m.size,role===2?4:5)
  assert.equal(m.expiresAt-m.revealAt,5000)
  if(role===1)assert.equal(m.locked[0],m.sequence.at(-1))
  if(role===2)assert.ok(m.skip>=0&&m.skip<5)
  answer(g)
  assert.ok(g.win)
 }
})

test('Legacy active first seals transition to five cards without invalidating their current hand',()=>{
 const g=located(4)
 begin(g)
 g.ritual.lengths[1]=8
 const first=study(g)
 assert.equal(first.sequence.length,4)
 answer(g)
 assert.equal(g.ritual.verse,2)
 const last=study(g)
 assert.equal(last.sequence.length,5)
 assert.equal(last.expiresAt-last.revealAt,5000)
 answer(g);assert.ok(g.win)
})
