import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh, act, view, cost, roles, isTool, isSearch, pool, specialty, starterFor, exchanges, valid, spirits, relics, sites, checkDeck, starter, needed, floorOf, distance, readyForRite, tools, MAX, AVATARS} from '../lib/game.js'
import {table} from '../lib/table.js'

let fakeNow=Date.now()
Date.now=()=>fakeNow
function study(g,id){
 const {ticket}=view(g,id).ritual.mine
 act(g,id,{type:"prepare",ticket});fakeNow+=3000
 const m=view(g,id).ritual.mine
 assert.equal(m.phase,"study");fakeNow=m.expiresAt
 return m
}
let seed=292971
Math.random=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
function make(n=1,options={}){
 const g=fresh('0',options)
 for(let i=1;i<n;i++)act(g,''+i,{type:'join',name:'Player '+i,role:i})
 return g
}
const play=(g,card,room=0,p=g.players[0])=>act(g,p.id,{type:'play',index:p.hand.indexOf(card),room,card})
const end=g=>g.players.forEach(p=>act(g,p.id,{type:'ready'}))
const move=(g,room,id='0')=>act(g,id,{type:'move',room})
// This policy picks from the player's visible hand, rooms and journal only.
function decide(v,id){
 const p=v.players.find(h=>h.id===id)
 if(readyForRite(v))return {type:'ritual'}
 const opts=[]
 for(let room=0;room<9;room++)for(const [index,card] of p.hand.entries()){
  if(valid(v,p,card,room))continue
  const price=cost(p.role,card)+distance(p,room,v.site)
  let value=-100
  if(isSearch(card)){
   if(readyForRite(v))continue
   value=(!v.evidence[floorOf(room)]?16:0)+(v.possible.includes(room)?5:0)
     +v.records[room].tried.length*2+[4,5,5,0,0,3,2,6,1,5,7,4,0,0,1,6,0,0,0][card]-price*2
   if(card===8&&v.health<=2)continue
  }
  if(card===3&&(!p.ward||p.role===4&&v.health<5))value=(v.shaken||v.round>1&&p.ap===1?28:3)-price
  if(card===12||card===16)value=14-price
  if(card===17||card===13)value=(v.shaken?23:5)-price
  if((card===4||card===18)&&v.health<5)value=(v.health<=2?30:7)-price
  if(value>0)opts.push({type:'play',card,room,index,value})
 }
 if(p.ap>0&&p.hand.length&&p.swaps<exchanges(p.role,v.site)&&!opts.some(x=>x.value>=6)){
  const index=Math.max(0,p.hand.findIndex(c=>!isTool(c)))
  return {type:'exchange',index,card:p.hand[index]}
 }
 return opts.sort((a,b)=>b.value-a.value)[0]||{type:'ready'}
}
test('1,500 simulated hunts with perfect recall use only player-visible information',()=>{
 for(let n=1;n<=5;n++){
  let wins=0,rounds=0
  for(let i=0;i<300;i++){
   const g=make(n,{role:i%5,site:i%3})
   let actions=0
   while(g.win===null){
    const p=g.players.find(h=>!h.ready)
    if(g.ritual){
     const {ticket,sequence,skip}=study(g,p.id)
     const cards=sequence.filter((_,i)=>i!==skip)
     if(p.role===1)cards.reverse()
     act(g,p.id,{type:'submit',ticket,cards})
    }else act(g,p.id,decide(view(g,p.id),p.id))
    assert.ok(g.possible.includes(g.lair))
    assert.ok(g.players.every(h=>h.ap>=0&&h.ap<=3))
    assert.ok(g.health>=0&&g.health<=5)
    assert.ok(++actions<250)
   }
   wins+=Number(g.win);rounds+=g.round
  }
  console.log(n+' hunter(s), '+wins+'/300 wins, '+(rounds/300).toFixed(2)+' rounds on average')
  assert.ok(wins>0)
 }
})

test('Every location can contain every spirit, hiding place and anchor',()=>{
 for(let site=0;site<3;site++){
  assert.equal(new Set(sites[site].rooms).size,9)
  const seen=new Set()
  for(let i=0;i<1500;i++){
   const g=make(1,{site})
   seen.add([g.ghost,g.lair,g.anchor].join('/'))
   assert.equal(g.site,site)
   const next=fresh('0',{site},g.last)
   assert.notEqual(next.lair,g.lair)
   assert.notEqual(next.ghost,g.ghost)
  }
  assert.equal(seen.size,4*9*3)
 }
})
test('Tool eligibility stays secret even on hover, with every tool usable somewhere',()=>{
 for(let n=1;n<=5;n++){
  const g=make(n),v=view(g,'0')
  assert.equal(g.matches.length,9)
  assert.ok(g.players.flatMap(p=>p.deck.filter(isTool)).every(t=>g.matches.flat().includes(t)))
  for(const row of g.matches)assert.ok(g.players.every(p=>p.deck.some(c=>row.includes(c))))
  for(const k of ['lair','ghost','matches','last','anchor'])assert.equal(k in v,false)
  for(const c of pool(0).filter(isTool))for(let r=0;r<9;r++)assert.equal(valid(v,v.players[0],c,r),'')
 }
})
test('A team can split up, first moves are free, and a new round needs everyone',()=>{
 const g=make(2)
 move(g,0);move(g,7,'1')
 const [a,b]=g.players
 assert.deepEqual([a.room,b.room,a.ap,b.ap],[0,7,3,3])
 move(g,1);assert.equal(a.ap,2)
 act(g,'0',{type:'ready'})
 assert.throws(()=>move(g,7));assert.equal(g.round,1)
 act(g,'1',{type:'ready'})
 assert.equal(g.round,2)
 move(g,8);assert.equal(a.ap,3)
 assert.throws(()=>act(g,'2',{type:'join'}))
 assert.throws(()=>act(g,'0',{type:'role',role:4}))
})
test('A miss costs the card and AP, scares only its owner and records a shared failure',()=>{
 const g=make(2),[a,b]=g.players
 g.matches[0]=[1,2];a.hand=[0,5,3];b.hand=[0,5,6]
 play(g,0)
 assert.deepEqual([a.ap,a.shock,b.shock,g.health,g.shaken],[2,1,0,5,true])
 assert.deepEqual(a.hand,[5,3])
 const v=view(g,b.id)
 assert.deepEqual(v.records[0].tried,[0])
 for(const k of ['hand','shock','vision','deck','used','pile'])assert.equal(k in v.players[0],false)
 assert.throws(()=>play(g,0,0,b),/failed/)
 play(g,5,0,b)
 assert.deepEqual([a.shock,b.shock,g.shaken,g.health],[1,1,false,4])
})
test('Wards protect one miss, healing draws a tool, and Provoke bypasses protection',()=>{
 const g=make(1,{role:4}),p=g.players[0]
 g.matches[0]=[1,2,6];p.hand=[3,0,4,8,3];g.health=3
 play(g,3);assert.equal(g.health,4);assert.ok(p.ward)
 play(g,0);assert.equal(p.shock,0);assert.ok(!p.ward)
 play(g,4);assert.equal(g.health,5);assert.equal(p.hand.length,3);assert.ok(Number.isInteger(p.hand.at(-1)))
 end(g);p.hand=[3,8];play(g,3);play(g,8)
 assert.equal(g.health,4);assert.equal(p.shock,1);assert.ok(p.ward);assert.ok(g.records[0].found)
 end(g);assert.equal(g.health,4);assert.ok(!p.ward)
})
test('Every legal custom deck has a solution in every room and only its own specialty cards',()=>{
 let count=0
 for(let role=0;role<5;role++){
  const all=pool(role),starter=starterFor(role)
  assert.equal(checkDeck(starter,role),'')
  assert.ok(checkDeck(starter,(role+1)%5))
  assert.throws(()=>make(1,{role,deck:starterFor((role+1)%5)}))
  for(let mask=0;mask<1<<all.length;mask++){
   const deck=all.filter((_,i)=>mask>>i&1)
   if(checkDeck(deck,role))continue
   count++
   const g=make(1,{role,deck})
   assert.equal(g.players[0].hand.length,4)
   assert.ok(g.matches.every(row=>deck.some(c=>row.includes(c))))
   assert.ok(deck.some(c=>specialty(role).includes(c)))
   assert.ok(deck.filter(isTool).length>=4)
  }
 }
 console.log(count+' legal role/deck combinations tested')
 assert.ok(count>500)
 for(const d of [[],[1],starter.map(()=>0),[0,1,2,3,4,5,6],[9,10,3,4,8,0,1]])assert.ok(checkDeck(d))
})
test('Exchanges are free, finite, and reshuffle without cloning or immediately returning the same card',()=>{
 for(let role=0;role<5;role++)for(let site=0;site<3;site++){
  const g=make(1,{role,site}),p=g.players[0]
  for(let round=0;round<5;round++){
   assert.equal(p.hand.length,4);assert.ok(p.hand.filter(isTool).length>=2)
   assert.equal(p.swaps,0)
   for(let i=0;i<exchanges(role,site);i++){
    const card=p.hand[0]
    act(g,p.id,{type:'exchange',card,index:0})
    assert.ok(!p.hand.includes(card));assert.equal(p.hand.length,4)
    assert.equal(p.ap,3)
    assert.deepEqual([...p.hand,...p.pile,...p.used].sort(),p.deck.slice().sort())
   }
   assert.throws(()=>act(g,p.id,{type:'exchange',card:p.hand[0],index:0}))
   end(g)
  }
  assert.ok(p.cycles>=3)
 }
})
test('Profile fallback, role switch and reset always use the correct legal loadout',()=>{
 const g=make(1,{name:'One',frame:1,avatar:12}),p=g.players[0]
 const decks=roles.map((_,i)=>starterFor(i))
 decks[1][6]=7
 act(g,'b',{type:'join',name:'One',role:0,deck:decks[0],decks})
 const other=g.players[1]
 assert.equal(other.name,'One 2');assert.equal(other.role,1);assert.deepEqual(other.deck,decks[1])
 assert.throws(()=>act(g,'0',{type:'role',role:4,deck:decks[3]}))
 act(g,'0',{type:'role',role:4,deck:decks[4]})
 assert.ok(p.ward)
 const next=act(g,'0',{type:'reset',site:1})
 assert.deepEqual(next.players[0].deck,decks[4]);assert.equal(next.players[0].avatar,12)
 assert.deepEqual(next.players[1].deck,decks[1])
 assert.ok(next.players.every(h=>next.matches.every(row=>h.deck.some(c=>row.includes(c)))))
})
function scripted(role,n=1){
 const g=make(n,{role,site:2}),p=g.players[0];g.lair=8
 for(const r of g.matches)r.splice(0,r.length,...tools)
 const run=(c,room=0)=>{p.hand=[c];p.ap=3;p.moved=false;play(g,c,room)}
 return {g,p,run}
}
test('Lantern unlocks a free move while the Camera checks a whole floor or pinpoints a spirit',()=>{
 const {g,p,run}=scripted(3)
 run(0);assert.equal(g.possible.length,7);assert.ok(p.light)
 move(g,2);assert.equal(p.ap,2);assert.ok(!p.light)
 move(g,3);assert.equal(p.ap,1)
 run(1,3);assert.equal(p.ap,2);assert.ok(g.possible.every(i=>floorOf(i)!==1))
 run(1,7);assert.deepEqual(g.possible,[8]);assert.ok(readyForRite(g))
 assert.equal(cost(1,1),2);assert.equal(cost(1,3),2)
})
test('Echo Glass refunds followups, Recorder calms fear and Key replaces itself',()=>{
 const {g,p,run}=scripted(3)
 run(5);assert.equal(p.ap,2)
 run(5,1);assert.equal(p.ap,3)
 g.shaken=true;run(6,3);assert.ok(g.clue);assert.equal(g.shaken,false)
 run(7,4);assert.equal(p.hand.length,1);assert.equal(p.ap,2)
})
test('Medium locates a floor, reads signs early and turns failure into success with Soul Moth',()=>{
 const {g,p,run}=scripted(0,2)
 assert.match(valid(g,p,10,0),/failed/)
 run(9);assert.ok(g.evidence[0]);assert.ok(g.clue)
 assert.deepEqual(g.possible,[6,7,8])
 g.matches[4]=[1];run(0,4);assert.equal(p.shock,1)
 run(10,4);assert.ok(g.records[4].found);assert.equal(g.health,5)
})
test('Detective deductions, Fingerprint and Compass narrow the possible rooms',()=>{
 const {g,p,run}=scripted(1)
 run(12);assert.deepEqual(g.possible,[2,5,8]);assert.equal(p.found,0)
 g.matches[0]=[11];run(0);assert.equal(g.possible.length,2);assert.ok(g.shaken)
 run(11);assert.ok(g.clue);assert.deepEqual(g.possible,[8])
})
test('Priest seals a party attack and Vow Blade bypasses wards',()=>{
 const {g,p,run}=scripted(2,3)
 p.ward=true
 run(14);assert.equal(p.ap,3);assert.equal(p.hand.length,1);assert.equal(p.shock,1)
 assert.ok(p.ward);assert.ok(g.evidence[0]);assert.ok(g.clue)
 run(13);assert.ok(g.sealed);end(g);assert.equal(g.health,5);assert.ok(!g.sealed)
 run(0,3);assert.ok(!g.evidence[1])
})
test('Technician can narrow a floor without a reading and recover AP on a coil hit',()=>{
 const {g,p,run}=scripted(3)
 run(16);assert.equal(g.possible.length,6);assert.equal(p.found,0)
 p.ap=2;p.hand=[15];play(g,15);assert.equal(p.ap,3)
 assert.ok(g.records[0].found)
})
test('Guardian starts with a ward, trades it for healing and shields the party',()=>{
 const {g,p,run}=scripted(4,3)
 assert.ok(p.ward);g.health=2;run(18);assert.equal(g.health,4);assert.ok(!p.ward)
 run(3);assert.equal(p.ap,2);assert.equal(g.health,5);assert.ok(p.ward)
 g.shaken=true;run(17);assert.ok(g.players.every(h=>h.ward));assert.ok(!g.shaken)
})
test('Property rules affect movement, healing and exchanges',()=>{
 const g=make(),p=g.players[0];move(g,1);move(g,3);assert.equal(p.ap,3);move(g,7);assert.equal(p.ap,2)
 const h=make(1,{site:1});h.health=2;h.players[0].hand=[4];play(h,4);assert.equal(h.health,4)
 assert.equal(exchanges(0,2),2);assert.equal(exchanges(3,2),3)
})
test('Large parties need three ordinary readings, or a specialist shortcut',()=>{
 const g=make(5,{role:3}),p=g.players[0]
 for(let r=0;r<3;r++){
  p.moved=false;p.ap=3;p.hand=[2];g.matches[r]=[2];play(g,2,r)
  assert.equal(!!g.evidence[0],r===2)
 }
})

test('Invalid identifiers, forged cards and over-budget moves leave the hand untouched',()=>{
 const g=make(),p=g.players[0]
 p.hand=[0,1,3];p.ap=1;move(g,0)
 for(const args of [{room:-1,index:0,card:0},{room:0,index:0,card:4},{room:1,index:0,card:0},{room:0,index:1,card:1},{room:0,index:-1,card:1}]){
  assert.throws(()=>act(g,'0',{type:'play',...args}))
 }
 assert.throws(()=>act(g,'x',{type:'ready'}))
 assert.deepEqual(p.hand,[0,1,3]);assert.equal(p.ap,1)
})
test('Co-op can earn floor signs and locate a spirit without a last room reading',()=>{
 const g=make(2,{role:3}),p=g.players[0];g.lair=8
 for(const i of [0,1,3,4,6,7]){
  p.ap=3;p.hand=[0];g.matches[i]=[0,2];play(g,0,i)
  assert.equal(Boolean(g.evidence[floorOf(i)]),i%3===1)
  assert.throws(()=>play(g,0,i))
 }
 assert.equal(needed(g),2);assert.ok(g.evidence.every(Boolean));assert.ok(g.clue)
 assert.deepEqual(g.possible,[8]);assert.equal(readyForRite(g),true)
 p.ap=3;p.hand=[2];g.matches[8]=[2,5];play(g,2,8);assert.ok(readyForRite(g))
})
test('All 12 spirit and object pairs require a located spirit and both seals',()=>{
 for(let ghost=0;ghost<4;ghost++)for(let anchor=0;anchor<3;anchor++){
  const g=make(),p=g.players[0];g.lair=0;g.ghost=ghost;g.anchor=anchor
  const a={type:'ritual',ghost,anchor,rite:ghost%2?'banish':'peace'}
  assert.throws(()=>act(g,'0',a),/Locate/)
  for(const room of [0,3,6]){p.ap=3;p.hand=[6];g.matches[room]=[6];play(g,6,room)}
  assert.ok(readyForRite(g));act(g,'0',a);assert.equal(g.win,null)
  for(const seal of [1,2]){
   const {ticket,sequence}=study(g,p.id)
   assert.equal(g.ritual.verse,seal)
   act(g,p.id,{type:'submit',cards:sequence,ticket})
  }
  assert.equal(g.win,true)
  const v=view(g,'0');assert.equal(v.ghost,ghost);assert.equal(v.anchor,anchor)
  assert.equal(v.matches,undefined);assert.throws(()=>move(g,3))
 }
})
test('The party loses at midnight or when resolve reaches zero',()=>{
 const g=make()
 end(g);assert.equal(g.health,5);end(g);assert.equal(g.health,4)
 g.health=1;end(g);assert.equal(g.win,false)
 const m=make();m.round=MAX;end(m);assert.equal(m.win,false);assert.match(m.message,/Midnight/)
})
test('Leaving a team recalculates signs, transfers hosting and preserves journal entries',()=>{
 const g=make(2);g.players[0].hand=[0];g.matches[1]=[0];play(g,0,1)
 assert.equal(g.evidence[0],null)
 assert.throws(()=>act(g,'1',{type:'remove',target:'0'}))
 act(g,'0',{type:'leave'})
 assert.equal(g.players[0].id,'1');assert.ok(g.evidence[0]);assert.ok(g.records[1].found)
 assert.equal(act(g,'1',{type:'reset'}).site,0)
})

function memory(){
 const rows=new Map()
 return {expire(){},create(c,data){rows.set(c,{data,revision:1,updated:Date.now()});return true},read(c){return rows.get(c)},update(c,data,rev){
   if(rows.get(c).revision!==rev)return false
   rows.set(c,{data,revision:rev+1,updated:Date.now()});return true
 }}
}
test('Room requests enforce seats, stale turns, token revocation and expiry',async()=>{
 const db=memory(),post=a=>table(a,db)
 const h=await post({type:'create',name:'Host',site:2}),code=h.code
 assert.match(code,/^[A-Z0-9]{6}$/);assert.equal(h.state.site,2)
 const b=await post({type:'join',code,role:0})
 assert.notEqual(b.token,h.token)
 await assert.rejects(post({type:'poll',code,token:'wrong'}))
 const host=async(type,revision,extra={})=>post({type,revision,code,token:h.token,...extra})
 assert.ok((await host('ready',1)).stale)
 assert.ok((await host('poll',2)).same)
 const out=await host('remove',2,{target:b.id})
 assert.equal(out.state.players.length,1)
 await assert.rejects(post({type:'poll',code,token:b.token}))
 for(let i=0;i<4;i++)await post({type:'join',code})
 await assert.rejects(post({type:'join',code}),/full/)
 const results=await Promise.allSettled([host('move',7,{room:1}),host('move',7,{room:2})])
 assert.equal(results.filter(x=>x.status==='fulfilled'&&!x.value.stale).length,1)
 assert.equal((await host('poll',1)).revision,8)
 db.read(code).updated=0
 await assert.rejects(host('poll',8),/expired/)
})

test('Re-saving the same seven cards in any order preserves the opening draw and tool matches',()=>{
 const g=make(1,{role:2}),before=structuredClone(g)
 act(g,'0',{type:'role',role:2,deck:g.players[0].deck.slice().reverse()})
 assert.deepEqual(g,before)
})

test('Field report captures actual effects, travel, ward use, new evidence and excluded rooms',()=>{
 const g=make(1,{role:1}),p=g.players[0]
 g.lair=8;p.hand=[0];p.ward=true;g.matches[0]=[1]
 play(g,0,0)
 let e=g.history[0]
 assert.equal(e.hunter,p.name);assert.equal(e.actionCost,1);assert.equal(e.moveCost,0)
 assert.equal(e.miss,true);assert.ok(e.details.includes('Ward absorbed the scare'));assert.equal(e.excluded.length,1)
 p.ap=3;p.hand=[4];play(g,4,0);assert.ok(g.history[0].details.includes('Resolve already full'))
 p.ap=3;p.hand=[6];g.matches[8]=[6];play(g,6,8);e=g.history[0]
 assert.ok(e.reading);assert.ok(e.signDetail);assert.ok(e.anchorDetail);assert.equal(e.located,8)
 assert.ok(e.excluded.length);assert.ok(e.moveCost>=0)
})

test('All 23 portrait selections remain valid across solo, co-op seat creation, specialty switches and rematches',()=>{
 assert.equal(AVATARS,23)
 for(let avatar=0;avatar<AVATARS;avatar++){
  const g=make(1,{avatar,role:3,frame:2})
  assert.equal(view(g,'0').players[0].avatar,avatar)
  act(g,'guest',{type:'join',name:'Guest',role:3,avatar,frame:4})
  assert.equal(view(g,'0').players[1].avatar,avatar)
  assert.equal(view(g,'guest').players[0].avatar,avatar)
  act(g,'0',{type:'role',role:4})
  assert.equal(g.players[0].avatar,avatar)
  const next=act(g,'0',{type:'reset',site:1})
  assert.ok(next.players.every(p=>p.avatar===avatar))
  assert.deepEqual(next.players.map(p=>p.frame),[2,4])
 }
 for(const avatar of [-1,AVATARS,1.25,NaN,'22',null])assert.equal(make(1,{role:3,avatar}).players[0].avatar,3)
})

test('Field Meter remains an information card with no reading, cannot be spammed on a known floor, and works consistently for all party sizes',()=>{
 let counts={three:0,six:0}
 for(let n=1;n<=5;n++)for(let lair=0;lair<9;lair++)for(let checked=0;checked<3;checked++){
  const g=make(n,{role:3}),p=g.players[0]
  g.lair=lair;p.hand=[16];p.ap=3
  play(g,16,checked*3)
  const match=floorOf(lair)===checked
  assert.equal(g.possible.length,match?3:6)
  counts[match?'three':'six']++
  assert.ok(g.possible.includes(lair))
  assert.equal(g.health,5);assert.equal(p.ap,2)
  assert.equal(g.evidence.filter(Boolean).length,0)
  assert.equal(g.clue,'');assert.equal(p.found,0)
  assert.ok(g.records.every(r=>!r.found))
  assert.match(valid(g,p,16,checked*3),/Floor already checked/)
  if(!match){
   const unchecked=(checked+1)%3
   p.ap=3;p.moved=false;p.hand=[16]
   play(g,16,unchecked*3)
   assert.equal(g.possible.length,3)
   assert.ok(g.possible.includes(lair))
  }
  for(let floor=0;floor<3;floor++)assert.match(valid(g,{...p,ap:3},16,floor*3),/Floor already checked/)
 }
 assert.deepEqual(counts,{three:45,six:90})
})

test('Co-op information synergy: Detective Compass and Technician Field Meter can locate the spirit without evidence, but cannot create a sign or anchor ward',()=>{
 const g=make(2,{role:3,site:0}),tech=g.players[0],detective=g.players.find(p=>p.role===1)
 for(let lair=0;lair<9;lair++){
  const h=structuredClone(g),t=h.players.find(p=>p.id===tech.id),d=h.players.find(p=>p.id===detective.id)
  h.lair=lair;t.hand=[16];d.hand=[12]
  play(h,12,0,d);assert.equal(h.possible.length,3)
  play(h,16,floorOf(lair)*3,t);assert.deepEqual(h.possible,[lair])
  assert.ok(readyForRite(h));assert.equal(h.evidence.filter(Boolean).length,0);assert.equal(h.clue,'')
  act(h,t.id,{type:'ritual'});assert.deepEqual(h.ritual.lengths,[4,8]);assert.equal(h.ritual.wards,1)
 }
})
