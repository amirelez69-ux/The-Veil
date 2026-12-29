import test from 'node:test'
import assert from 'node:assert/strict'
import {fresh, act, view, cost, roles, isTool, valid, spirits, relics, sites, checkDeck, starter, needed, floorOf, distance, readyForRite, tools, MAX} from '../lib/game.js'
import {table} from '../lib/table.js'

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
 if(readyForRite(v)){
  const room=v.possible[0]
  if(p.room===room){
   const ghost=spirits.findIndex(s=>v.evidence.every((e,f)=>s[f+1]===e.sign))
   const anchor=relics.findIndex(r=>v.clue===r[2])
   assert.ok(ghost>=0&&anchor>=0)
   return {type:'ritual',ghost,anchor,rite:ghost%2?'banish':'peace'}
  }
  if(distance(p,room)<=p.ap)return {type:'move',room}
 }
 const opts=[]
 for(let room=0;room<9;room++)for(const [index,card] of p.hand.entries()){
  if(valid(v,p,card,room))continue
  const price=cost(p.role,card)+distance(p,room)
  let value=-100
  if(isTool(card)||card===8){
   if(readyForRite(v))continue
   value=(!v.evidence[floorOf(room)]?16:0)+(v.possible.includes(room)?5:0)
     +v.records[room].tried.length*2+[4,5,5,0,0,3,2,6,1][card]-price*2
   if(card===8&&v.health<=2)continue
  }
  if(card===3&&(!p.ward||p.role===4&&v.health<5))value=(v.shaken||v.round>1&&p.ap===1?28:3)-price
  if(card===4&&v.health<5)value=(v.health<=2?30:7)-price
  if(value>0)opts.push({type:'play',card,room,index,value})
 }
 return opts.sort((a,b)=>b.value-a.value)[0]||{type:'ready'}
}
test('1,500 simulated hunts can be played from public clues and a private hand',()=>{
 for(let n=1;n<=5;n++){
  let wins=0,rounds=0
  for(let i=0;i<300;i++){
   const g=make(n,{role:i%5,site:i%3})
   let actions=0
   while(g.win===null){
    const p=g.players.find(h=>!h.ready)
    act(g,p.id,decide(view(g,p.id),p.id))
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
  assert.deepEqual(new Set(g.matches.flat()),new Set(tools))
  for(const row of g.matches)assert.equal(new Set(row).size,n===1?3:2)
  for(const k of ['lair','ghost','matches','last','anchor'])assert.equal(k in v,false)
  for(const c of tools)for(let r=0;r<9;r++)assert.equal(valid(v,v.players[0],c,r),'')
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
 play(g,4);assert.equal(g.health,5);assert.equal(p.hand.length,3);assert.ok(isTool(p.hand.at(-1)))
 end(g);p.hand=[3,8];play(g,3);play(g,8)
 assert.equal(g.health,4);assert.equal(p.shock,1);assert.ok(p.ward);assert.ok(g.records[0].found)
 end(g);assert.equal(g.health,4);assert.ok(!p.ward)
})
test('Protection and role bonuses change the action economy and tracking',()=>{
 for(let r=0;r<5;r++){
  const g=make(1,{role:r}),p=g.players[0],c=roles[r][3]
  g.lair=8;g.matches[0]=[c];p.hand=[c];g.health=4
  play(g,c)
  assert.equal(cost(r,c),1)
  assert.equal(p.ap,2)
  assert.equal(g.possible.length,[7,6,6,6,9][r])
  assert.equal(p.ward,r===0||r===4)
  if(r===2)assert.ok(g.clue)
  if(r===4)assert.equal(g.health,5)
 }
})
test('Custom hunter, deck and portrait survive resets without changing role restrictions',()=>{
 const deck=starter.slice();deck[8]--;deck[0]++
 assert.equal(checkDeck(deck),'')
 for(const bad of [[],[15],starter.map(()=>2),starter.map(()=>0),[3,3,3,3,3,0,0,0,0]])assert.ok(checkDeck(bad))
 assert.throws(()=>make(1,{deck:[1]}))
 const g=make(2,{name:'Kit',avatar:13,frame:3,role:1,deck})
 assert.equal(new Set(g.players.map(p=>p.role)).size,2)
 const reset=act(g,'0',{type:'reset',site:2})
 assert.equal(reset.site,2)
 const p=reset.players[0]
 assert.deepEqual([p.name,p.role,p.frame,p.avatar],['Kit',1,3,13])
 for(let t=0;t<5;t++){
  assert.equal(p.hand.length,5);assert.equal(new Set(p.hand.filter(isTool)).size>=3,true)
  assert.deepEqual(deck,deck.map((x,i)=>[...p.hand,...p.pile,...p.used].filter(c=>c===i).length))
  end(reset)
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
test('Co-op requires two different rooms per floor and a confirmed spirit room',()=>{
 const g=make(2),p=g.players[0];g.lair=8
 for(const i of [0,1,3,4,6,7]){
  p.ap=3;p.hand=[0];g.matches[i]=[0,2];play(g,0,i)
  assert.equal(Boolean(g.evidence[floorOf(i)]),i%3===1)
  assert.throws(()=>play(g,0,i))
 }
 assert.equal(needed(g),2);assert.ok(g.evidence.every(Boolean));assert.ok(g.clue)
 assert.deepEqual(g.possible,[8]);assert.equal(readyForRite(g),false)
 p.ap=3;p.hand=[2];g.matches[8]=[2,5];play(g,2,8);assert.ok(readyForRite(g))
})
test('All 12 spirit and object pairs require evidence, arrival and the proper rite',()=>{
 for(let ghost=0;ghost<4;ghost++)for(let anchor=0;anchor<3;anchor++){
  const g=make(),p=g.players[0];g.lair=0;g.ghost=ghost;g.anchor=anchor
  const a={type:'ritual',ghost,anchor,rite:ghost%2?'banish':'peace'}
  assert.throws(()=>act(g,'0',a),/three signs/)
  for(const room of [0,3,6]){p.ap=3;p.hand=[6];g.matches[room]=[6];play(g,6,room)}
  assert.ok(readyForRite(g))
  assert.throws(()=>act(g,'0',a),/Enter/)
  move(g,0);act(g,'0',{...a,rite:ghost%2?'peace':'banish'})
  assert.deepEqual([g.health,p.shock,g.win],[3,1,null])
  act(g,'0',a);assert.equal(g.win,true)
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
