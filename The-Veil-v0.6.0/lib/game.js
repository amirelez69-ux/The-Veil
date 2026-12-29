import { rites, startRite, respond, ritualView, dropHunter, riteActions } from './rites.js'
export const sites=[
 {name:'Blackthorn Manor',art:'manorRooms',story:'The family moved out in 1891. Last night a groundskeeper counted nine faces at the dining table.',floors:['Ground floor','Upper floor','Cellars'],rooms:['Library','Dining Hall','Conservatory','Nursery','Bedroom','Chapel','Wine Cellar','Boiler Room','Crypt'],flavor:['A page turns in a book too wet to open.','There is a place set for you.','The vines have grown around a human shape.','The horse stops rocking when you look away.','One side of the bed is still warm.','The stained glass depicts the room behind you.','A cork rolls uphill between the barrels.','The furnace door swings shut.','Something knocks from inside the marble.']},
 {name:'Mercy Hospital',art:'hospitalRooms',story:'The night ward has been empty for forty years. Someone still answers the bell.',floors:['Admissions','Upper ward','Basement'],rooms:['Reception','Night Ward','Pharmacy','Office','Operating Room','Baths','Archives','Laundry','Morgue'],flavor:['The last name in the register is yours.','One sheet rises and falls with a breath.','An empty bottle rattles on its shelf.','The clock has thirteen hands.','The lamp turns to follow you.','A ripple moves across the empty tub.','A file stamped tomorrow lies open.','There are bare feet beneath a sheet.','A drawer opens just an inch.']},
 {name:'Greywake Light',art:'towerRooms',story:'The lamp shines long after the keeper vanished. Passing ships hear a distress call in their own voices.',floors:['Headland','Tower','Waterline'],rooms:['Cliff Path','Entry Hall','Chart Room','Bunk Room','Spiral Stair','Radio Room','Lantern Vault','Boathouse','Sea Cave'],flavor:['The path leads to the edge, then keeps going.','A coat drips salt water onto dry boards.','Someone has inked a circle around your ship.','The logbook records a second sunrise.','A wet hand grips the rail above you.','The static breathes between words.','The spare lens shines without a flame.','The boat is full of dry leaves.','The tide retreats from your footsteps.']}
]
export const roles=[
 ['Evelyn Ward','The Medium','Your first reading of the case reveals which floor holds the spirit.'],
 ['Elias Reed','The Detective','Even your failed tools rule out one false hiding place. Scares still apply.'],
 ['Jasper Cole','The Priest','Your first reading reveals the floor sign and anchor, and refunds one action.'],
 ['Clara Vane','The Technician','Camera and Skeleton Key cost one action. Exchange twice per round.'],
 ['Ren Lin','The Guardian','Start protected. Blood Ward costs one action and also heals one heart.']
]
export const traits=[
 'Secret passages · The first time you change floors each round, move for free.',
 'Infirmary · Healing restores one additional heart.',
 'Signal tower · Get one extra card exchange each round.'
]
export const cards=[
 ['Lantern',1,'Light a path','Rule out another false room and make your next move free.'],
 ['Spirit Camera',2,'Photograph','Reveal whether the spirit is on this floor. If so, pinpoint its room.'],
 ['Spirit Touch',1,'Gain a ward','Shield yourself against the next tool miss or attack.'],
 ['Blood Ward',2,'Protect','Block the fear and scare from one tool miss or stop one round attack.'],
 ['Grimoire',1,'Recover','Heal one shared heart and draw a replacement card.'],
 ['Echo Glass',1,'Echo','Refund this action if anyone already got a reading this round.'],
 ['Recorder',1,'Hear the dead','Reveal the anchor clue and calm a shaken party.'],
 ['Skeleton Key',2,'Unlock','Rule out two extra false rooms and draw a replacement.'],
 ['Provoke',1,'Force a clue','Guarantee a reading. Lose one heart and trigger a scare through any ward.'],
 ['Crystal Gaze',1,'Foresee','Reveal this floor’s sign and the anchor clue.'],
 ['Soul Moth',2,'Channel','Turn a failed search in this room into a guaranteed reading.'],
 ['Fingerprint',1,'Identify','Reveal the anchor and rule out an extra room for each failed tool here.'],
 ['Compass',1,'Triangulate','Rule out all rooms outside the spirit’s column on the map. This gives no reading.'],
 ['Salt Circle',2,'Seal','Prevent the next end-of-round attack on anyone in the party.'],
 ['Vow Blade',1,'Sacrifice','Force a reading and draw a card. Trigger fear and a scare through wards.'],
 ['Tesla Coil',1,'Recharge','Regain two actions on success, up to three.'],
 ['Field Meter',1,'Sweep','If the spirit is on this floor, rule out the other floors. Otherwise rule this floor out. Gives no reading or sign.'],
 ['Aegis',2,'Shield all','Give every hunter a ward and calm the party.'],
 ['Vigil',1,'Restore','Heal one heart, plus one more if you have a ward. Consume your ward.']
]
export const tools=[0,1,2,5,6,7,9,11,15]
export const colors=['#dfba75','#83dfd6','#b89aed','#e68079','#9ac7f5']
export const MAX=8, SIZE=7, HAND=4, AVATARS=23
export const isTool=c=>tools.includes(c)
export const isSearch=c=>isTool(c)||[8,10,14].includes(c)
export const floorOf=r=>Math.floor(r/3)
export const cost=(role,c)=>role===3&&[1,7].includes(c)||role===4&&c===3?1:cards[c][1]
export const effect=(role,c)=>role===4&&c===3?'Heal one heart and shield yourself from one miss or attack.':cards[c][3]
export const summary=(role,c)=>role===4&&c===3?'Guard + heal':cards[c][2]
export const specialty=r=>[9+2*r,10+2*r]
export const pool=r=>[...specialty(r),0,1,2,3,4,5,6,7,8]
export const starterFor=r=>[[9,10,0,2,3,4,5],[11,12,0,2,3,4,6],[13,14,0,1,2,4,5],[15,16,0,1,2,4,7],[17,18,0,1,2,3,6]][r].slice()
export const starter=starterFor(0)
export const exchanges=(role,site)=>1+Number(role===3)+Number(site===2)
export function checkDeck(d,role=0){
 if(!Array.isArray(d)||d.length!==SIZE)return 'Choose seven cards.'
 if(new Set(d).size!==SIZE||d.some(c=>!pool(role).includes(c)))return 'Choose unique cards from your own specialty and the shared pool.'
 if(!d.some(c=>c>=9))return 'Include at least one specialty card.'
 if(d.filter(isTool).length<4)return 'Include at least four investigation tools.'
 return ''
}
const rand=n=>Math.floor(Math.random()*n)
const range=n=>Array.from({length:n},(_,i)=>i)
export function shuffle(src){const a=src.slice();for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function assert(v,msg){if(!v)throw Error(msg)}
const inside=(n,max)=>Number.isInteger(n)&&n>=0&&n<max
function draw(p){
 if(!p.pile.length){p.pile=shuffle(p.used);p.used=[];p.cycles++}
 if(p.pile.length)p.hand.push(p.pile.shift())
}
function deal(p){
 p.used.push(...p.hand);p.hand=[];p.ready=false;p.ap=3;p.swaps=0;p.moved=false;p.passage=true;p.light=false
 while(p.hand.length<HAND)draw(p)
 // Keep two tools available without duplicating any physical card.
 while(p.hand.filter(isTool).length<2){
  const old=p.hand.findIndex(c=>!isTool(c)),bag=p.pile.some(isTool)?p.pile:p.used
  const i=bag.findIndex(isTool)
  if(i<0)break
  const removed=p.hand[old];p.hand[old]=bag[i];bag[i]=removed
 }
}
function hunter(id,a){
 const role=inside(a.role,5)?a.role:0
 const deck=a.deck??starterFor(role)
 assert(!checkDeck(deck,role),checkDeck(deck,role))
 const p={id,role,name:String(a.name||'').trim().slice(0,20)||roles[role][0],avatar:inside(a.avatar,AVATARS)?a.avatar:role,frame:inside(a.frame,5)?a.frame:0,deck:[...deck],pile:shuffle(deck),used:[],hand:[],room:-1,ward:role===4,shock:0,vision:rand(4),found:0,cycles:0}
 deal(p);return p
}
export const spirits = [
  ['The Widow','Ink','Lullaby','Thorns','Reunite the lovers','Two signatures share a grave. She is still waiting for the second name to be read.'],
  ['The Hollow','Ash','Footsteps','Thorns','Bind the hunger','It wore the antlers of the last stag, then the face of the man who shot it.'],
  ['The Weeping One','Ink','Footsteps','Frost','Lay her to rest','The winter took her family. She kept walking from room to room until the floor froze.'],
  ['The Pretender','Ash','Lullaby','Frost','Shatter the illusion','It learned the lullaby through the nursery door. It never learned the final verse.']
];
export const relics = [
  ['Locket',19,'An oval pendant on a gold chain holds a tiny portrait.','A tiny portrait is pressed inside a heart of red stone.'],
  ['Mirror',20,'A silvered sheet of glass reflects a face beside your own.','The dead left a fingerprint on the far side of the glass.'],
  ['Key',7,'The locksmith swore only one copy could open the vault.','There are tiny brass teeth marks in the wax.']
];

// Only assign tools before play. Every deck has a way to read every room.
function pairings(players){
 const shared=tools.filter(c=>c<9)
 const rows=range(9).map(()=>{
  const row=shuffle(shared).slice(0,players.length===1?2+rand(2):0)
  for(const c of tools.filter(c=>c>=9))if(players.length===1&&!rand(2))row.push(c)
  const left=players.filter(p=>!p.deck.some(c=>row.includes(c)))
  while(left.length){
   const n=c=>left.filter(p=>p.deck.includes(c)).length
   const candidates=shuffle(tools.filter(c=>n(c)>0))
   const t=rand(2)?candidates[0]:candidates.sort((a,b)=>n(b)-n(a))[0]
   row.push(t)
   for(let i=left.length-1;i>=0;i--)if(left[i].deck.includes(t))left.splice(i,1)
  }
  return row
 })
 for(const c of tools.filter(c=>players.some(p=>p.deck.includes(c))))if(!rows.some(row=>row.includes(c)))rows[rand(9)].push(c)
 return rows
}
export function fresh(id,a={},last={}){
 const site=inside(a.site,3)?a.site:0,prev=last[site]
 const ghost=shuffle(range(4).filter(i=>i!==prev?.ghost))[0]
 const lair=shuffle(range(9).filter(i=>i!==prev?.lair))[0]
 const players=[hunter(id,a)]
 return {schema:3,ritual:null,escapes:0,site,players,ghost,anchor:rand(3),lair,matches:pairings(players),last:{...last,[site]:{ghost,lair}},
   possible:range(9),evidence:[null,null,null],records:range(9).map(()=>({tried:[],found:null})),
   clue:'',sealed:false,shaken:false,health:5,round:1,win:null,started:false,success:0,history:[],ev:0,message:'',caseId:crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')}
}
export const readyForRite=g=>g.win===null&&!g.ritual&&g.possible.length===1
export const needed=g=>g.players.length>3?3:g.players.length>1?2:1
export const floorHits=(g,f)=>g.records.slice(f*3,f*3+3).filter(r=>r.found).length
export function distance(p,r,site){
 return Number(p.moved===true&&p.room!==r&&!p.light&&!(site===0&&p.passage&&floorOf(p.room)!==floorOf(r)))
}
export function valid(g,p,c,r){
 if(g.win!==null)return 'This case is closed.'
 if(g.ritual)return 'A ritual is underway.'
 if(p.ready)return 'Resume your turn first.'
 if(!inside(r,9))return 'Choose a room first.'
 if(!inside(c,cards.length)||!pool(p.role).includes(c))return 'Choose a card for your specialty.'
 if(cost(p.role,c)+distance(p,r,g.site)>p.ap)return 'Not enough actions.'
 if(isSearch(c)){
  if(g.records[r].found)return 'Reading complete.'
  if(g.records[r].tried.includes(c))return 'Already failed here.'
 }
 if(c===10&&!g.records[r].tried.length)return 'Requires a failed tool here.'
 if(c===8&&g.health<2)return 'Needs two hearts.'
 if(c===3&&p.ward&&!(p.role===4&&g.health<5))return 'Already protected.'
 if(c===13&&g.sealed)return 'Circle already active.'
 if(c===17&&g.players.every(h=>h.ward)&&!g.shaken)return 'Everyone is protected.'
 if(c===18&&g.health===5)return 'Resolve is full.'
 if(c===12&&g.possible.every(v=>v%3===g.possible[0]%3))return 'Column known.'
 if(c===16&&(!g.possible.some(v=>floorOf(v)===floorOf(r))||g.possible.every(v=>floorOf(v)===floorOf(r))))return 'Floor already checked.'
 return ''
}
function log(g,msg,extra={}){
 g.message=msg;g.ev++
 g.history.unshift({message:msg,round:g.round,...extra});g.history=g.history.slice(0,75)
}
function fright(p){
 p.shock++;p.vision=(p.vision+1+rand(3))%4
}
const finding={
 Ink:'Ink bleeds upward through the wallpaper.',Ash:'An ash handprint forms on the wall.',
 Lullaby:'A lullaby drifts through the plaster.',Footsteps:'Footsteps pace across the ceiling.',
 Thorns:'Black thorns pierce the floorboards.',Frost:'Frost spreads across the door.'
}
function enter(g,p,r){
 p.ap-=distance(p,r,g.site)
 if(p.moved&&p.room!==r){
  if(p.light)p.light=false
  else if(g.site===0&&floorOf(p.room)!==floorOf(r))p.passage=false
 }
 p.room=r;p.moved=true
}
function play(g,p,a){
 const {index:i,room:r,card:c}=a
 assert(inside(i,p.hand.length)&&p.hand[i]===c,'Choose a card still in your hand.')
 const why=valid(g,p,c,r);assert(!why,why)
 const travel=distance(p,r,g.site)
 g.started=true;enter(g,p,r);p.ap-=cost(p.role,c)
 p.hand.splice(i,1)
 if([4,7,14].includes(c)&&(c!==7||g.matches[r].includes(c)))draw(p)
 p.used.push(c)
 const site=sites[g.site],prefix=p.name+' · '+site.rooms[r]+' · '+cards[c][0]
 const info={room:r,card:c,who:p.id,hunter:p.name,actionCost:cost(p.role,c),moveCost:travel},rec=g.records[r],f=floorOf(r),prior=g.possible.slice()
 const notes=[]
 function finish(){
  info.details=notes.slice()
  if(!info.details.length)info.details.push('No additional change.')
  if(info.sign)info.signDetail=finding[info.sign]
  if(notes.includes('Anchor clue'))info.anchorDetail=g.clue
  info.feedback=notes.at(-1)
  info.excluded=prior.filter(v=>!g.possible.includes(v))
  if(info.excluded.length){
   if(g.possible.length===1)notes.push('Spirit in '+site.rooms[g.lair])
   else notes.push(info.excluded.length+' ruled out')
  }
  if(g.possible.length===1&&prior.length!==1)info.located=g.possible[0]
  if(!g.health)g.win=false
  log(g,prefix+' · '+notes.join(' · '),info)
 }
 function heal(amount){
   const n=Math.min(5-g.health,amount+Number(g.site===1))
   notes.push(n?'+'+n+' resolve':'Resolve already full')
   g.health+=n
 }
 function fear(){
   fright(p);g.shaken=!g.shaken
   if(!g.shaken){g.health--;notes.push('−1 resolve')}else notes.push('Shaken. Next miss costs 1 resolve.')
 }
 function exclude(n){
  const discard=shuffle(g.possible.filter(v=>v!==g.lair)).slice(0,n)
  g.possible=g.possible.filter(v=>!discard.includes(v))
 }
 const onFloor=floorOf(g.lair)===f
 if(c===3){p.ward=true;notes.push('Ward raised');if(p.role===4)heal(1);return finish()}
 if(c===4){heal(1);notes.push('Card drawn');return finish()}
 if(c===12){
  g.possible=g.possible.filter(v=>v%3===g.lair%3)
  notes.push(['Left','Middle','Right'][g.lair%3]+' column on the map');return finish()
 }
 if(c===13){g.sealed=true;notes.push('Party safe from the next attack');return finish()}
 if(c===16){
  g.possible=g.possible.filter(v=>(floorOf(v)===f)===onFloor)
  notes.push(onFloor?'Signal on this floor':'No signal on this floor');return finish()
 }
 if(c===17){g.shaken=false;for(const h of g.players)h.ward=true;notes.push('Party calm and warded');return finish()}
 if(c===18){heal(p.ward?2:1);if(p.ward)notes.push('Personal ward consumed');p.ward=false;return finish()}
 if(isTool(c)&&!g.matches[r].includes(c)){
  rec.tried.push(c);info.miss=true;notes.push('Failed')
  if(p.ward){p.ward=false;notes.push('Ward absorbed the scare')}else fear()
  if(p.role===1)exclude(1)
  return finish()
 }
 if(c===8){g.health--;fright(p);notes.push('−1 resolve')}
 if(c===14){fear();notes.push('Card drawn')}
 if(c===0){p.light=true;notes.push('Next move free')}
 if(c===2){p.ward=true;notes.push('Ward raised')}
 if(c===5&&g.success){p.ap++;notes.push('Action refunded')}
 if(c===6&&g.shaken){g.shaken=false;notes.push('Party calmed')}
 if(c===7)notes.push('Card drawn')
 if(c===15){const n=Math.min(3-p.ap,2);p.ap+=n;notes.push('+'+n+' AP')}
 if(r===g.lair)g.possible=[r]
 else g.possible=g.possible.filter(v=>v!==r)
 if(c===1){
   g.possible=onFloor?[g.lair]:g.possible.filter(v=>floorOf(v)!==f)
   notes.push(onFloor?'Spirit photographed':'Floor cleared')
 }
 if(!p.found&&p.role===2&&p.ap<3){p.ap++;notes.push('+1 AP')}
 if(!p.found&&p.role===0){
  g.possible=g.possible.filter(v=>floorOf(v)===floorOf(g.lair))
  notes.push('Spirit on '+site.floors[floorOf(g.lair)])
 }
 if(c===0||c===7||c===11)exclude(c===7?2:c===11?rec.tried.length:1)
 rec.found={card:c,by:p.name,excluded:prior.filter(v=>!g.possible.includes(v))}
 const sign=spirits[g.ghost][f+1]
 if(!g.evidence[f]&&(floorHits(g,f)>=needed(g)||c===9||(p.role===2&&!p.found))){
  g.evidence[f]={sign,story:finding[sign],room:r}
  info.sign=sign;notes.unshift(sign)
 }else notes.unshift(g.evidence[f]?'Reading confirmed':(needed(g)-floorHits(g,f))+' more on this floor')
 if(!g.clue&&([6,9,11].includes(c)||p.role===2||g.evidence.every(Boolean))){
  g.clue=relics[g.anchor][2];notes.push('Anchor clue')
 }
 p.found++;g.success++;info.reading=true
 finish()
}
function advance(g){
 if(g.round>=MAX){g.win=false;log(g,'Midnight. The way out disappears.');return}
 let msg='A fresh hand. Your first move is free.'
 if(g.round>=2||g.players.length>=3){
  const target=shuffle(g.players).sort((a,b)=>Number(b.room===g.lair)-Number(a.room===g.lair))[0]
  if(g.sealed){g.sealed=false;msg='The salt circle stopped an attack.'}
  else if(target.ward){target.ward=false;msg=target.name+' blocked the attack with a ward.'}
  else{g.health--;fright(target);msg=target.name+' was attacked. −1 resolve.'}
  if(!g.health){g.win=false;log(g,msg);return}
 }
 g.round++;g.success=0
 for(const p of g.players){deal(p);p.moved=false}
 log(g,msg)
}
function escape(g,p){
 const previous=g.lair
 g.ritual=null
 g.health=Math.max(0,g.health-2)
 fright(p)
 if(!g.health){
  g.win=false
  log(g,'The circle breaks. The last of your resolve is gone.',{broken:true})
  return
 }
 // Let players investigate again even after using every action in round eight.
 g.escapes=(g.escapes||0)+1
 g.possible=shuffle(range(9).filter(i=>i!==previous)).slice(0,3)
 g.lair=g.possible[rand(3)]
 g.possible.sort((a,b)=>a-b)
 g.last[g.site]={ghost:g.ghost,lair:g.lair}
 const freshMatches=pairings(g.players)
 for(const i of g.possible){
  g.records[i]={tried:[],found:null}
  g.matches[i]=freshMatches[i]
 }
 for(const h of g.players){
  const ap=h.ap
  deal(h)
  // Avoid a dead hand when both tools drawn cost two actions.
  const cheapest=Math.min(...h.hand.filter(isTool).map(c=>cost(h.role,c)))
  h.ap=Math.max(cheapest,ap)
 }
 log(g,'The spirit fled '+sites[g.site].rooms[previous]+'. −2 resolve. Search the three new hiding places.',{escaped:true})
}
function ritualAction(g,p,a){
 const role=rites[p.role]
 const result=respond(g,p,a)
 if(result==='escaped')escape(g,p)
 if(result==='won'){
  g.outcome={role:p.role,lead:p.name,assists:g.ritual.assists}
  g.ritual=null;g.win=true
  log(g,p.name+' · '+role.title+'. '+role.ending,{finished:true})
 }
 if(result==='next')log(g,'The first seal holds. Complete the final seal.')
 if(result==='helped')log(g,p.name+' protected the circle. +1 ritual ward.')
 if(result==='blocked')log(g,'A ward broke. Study the new sequence.')
 if(result==='passed')log(g,g.players.find(v=>v.id===g.ritual.lead).name+' took the lead.')
}
export function act(g,id,a){
 const p=g.players.find(v=>v.id===id),host=g.players[0]===p
 if(a.type==='join'){
  assert(g.players.length&&!g.started&&g.players.length<5,'The case is closed, started or full.')
  assert(!p,'Already in this party.')
  const free=roles.map((_,i)=>i).filter(i=>!g.players.some(x=>x.role===i))
  const assigned=free.includes(a.role)?a.role:free[0]
  const guest=hunter(id,{...a,role:assigned,deck:assigned===a.role?a.deck:a.decks?.[assigned]})
  const base=guest.name
  for(let n=2;g.players.some(h=>h.name===guest.name);n++)guest.name=base.slice(0,17)+' '+n
  g.players.push(guest)
  g.matches=pairings(g.players)
  return g
 }
 assert(p,'You are no longer in this party.')
 if(a.type==='leave'||a.type==='remove'){
  assert(a.type==='leave'||host&&id!==a.target,'Only the host can remove another hunter.')
  g.players=g.players.filter(v=>v.id!==(a.type==='leave'?id:a.target))
  dropHunter(g)
  if(g.players.length&&g.win===null){
   if(!g.started)g.matches=pairings(g.players)
   for(let f=0;f<3;f++)if(!g.evidence[f]&&floorHits(g,f)>=needed(g)){
    const sign=spirits[g.ghost][1+f];g.evidence[f]={sign,story:finding[sign],room:g.records.findIndex((x,i)=>floorOf(i)===f&&x.found)}
   }
   if(!g.clue&&g.evidence.every(Boolean))g.clue=relics[g.anchor][2]
   if(!g.ritual&&g.players.every(v=>v.ready))advance(g)
  }
  return g
 }
 if(a.type==='reset'){
   assert(host,'Only the host can start a case.')
   const next=fresh(id,{...p,site:a.site??g.site},g.last)
   for(const v of g.players.slice(1))act(next,v.id,{...v,type:'join'})
   return next
 }
 assert(g.win===null,'This case is closed.')
 if(g.ritual){
  assert(riteActions.includes(a.type),'Finish the ritual before investigating.')
  ritualAction(g,p,a)
  return g
 }
 if(a.type==='ritual'){
  assert(readyForRite(g)&&g.lair===g.possible[0],'Locate the spirit first.')
  startRite(g,p)
  log(g,p.name+' began '+rites[p.role].title+' in '+sites[g.site].rooms[g.lair]+'.')
  return g
 }
 if(a.type==='role'){
   assert(!g.started&&inside(a.role,5)&&!g.players.some(v=>v!==p&&v.role===a.role),'Choose an available role before entering a room.')
   const deck=a.deck??starterFor(a.role)
   if(a.role===p.role&&!checkDeck(deck,p.role)&&deck.every(c=>p.deck.includes(c)))return g
   Object.assign(p,hunter(id,{...p,role:a.role,deck}))
   g.matches=pairings(g.players);return g
 }
 if(a.type==='exchange'){
  const {index,card}=a
  assert(!p.ready&&p.swaps<exchanges(p.role,g.site)&&inside(index,p.hand.length)&&p.hand[index]===card,'That card cannot be exchanged.')
  g.started=true;p.hand.splice(index,1);draw(p);p.used.push(card);p.swaps++
  return g
 }
 if(a.type==='move'){
  assert(inside(a.room,9)&&!p.ready&&p.ap>=distance(p,a.room,g.site),'You cannot move right now.')
  g.started=true;enter(g,p,a.room)
 }else if(a.type==='play')play(g,p,a)
 else if(a.type==='ready'){
  g.started=true;p.ready=!p.ready
  if(g.players.every(v=>v.ready))advance(g)
 }else throw Error('Unknown action.')
 return g
}
export function view(g,id){
 const {ghost,anchor,last,matches,players,lair,ritual,...visible}=g
 return {...visible,ritual:ritualView(ritual,id),...(g.win!==null?{ghost,anchor,lair}:{}),players:players.map(p=>p.id===id?{...p,pile:p.pile.length,used:p.used.length}:{id:p.id,name:p.name,avatar:p.avatar,frame:p.frame,role:p.role,ap:p.ap,ready:p.ready,room:p.room,ward:p.ward,found:p.found})}
}
