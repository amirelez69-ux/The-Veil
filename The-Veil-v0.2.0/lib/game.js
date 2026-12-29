export const sites=[
 {name:'Blackthorn Manor',art:'manorRooms',story:'The family moved out in 1891. Last night a groundskeeper counted nine faces at the dining table.',floors:['Ground floor','Upper floor','Cellars'],rooms:['Library','Dining Hall','Conservatory','Nursery','Bedroom','Chapel','Wine Cellar','Boiler Room','Crypt'],flavor:['A page turns in a book too wet to open.','There is a place set for you.','The vines have grown around a human shape.','The horse stops rocking when you look away.','One side of the bed is still warm.','The stained glass depicts the room behind you.','A cork rolls uphill between the barrels.','The furnace door swings shut.','Something knocks from inside the marble.']},
 {name:'Mercy Hospital',art:'hospitalRooms',story:'The night ward has been empty for forty years. Someone still answers the bell.',floors:['Admissions','Upper ward','Basement'],rooms:['Reception','Night Ward','Pharmacy','Office','Operating Room','Baths','Archives','Laundry','Morgue'],flavor:['The last name in the register is yours.','One sheet rises and falls with a breath.','An empty bottle rattles on its shelf.','The clock has thirteen hands.','The lamp turns to follow you.','A ripple moves across the empty tub.','A file stamped tomorrow lies open.','There are bare feet beneath a sheet.','A drawer opens just an inch.']},
 {name:'Greywake Light',art:'towerRooms',story:'The lamp shines long after the keeper vanished. Passing ships hear a distress call in their own voices.',floors:['Headland','Tower','Waterline'],rooms:['Cliff Path','Entry Hall','Chart Room','Bunk Room','Spiral Stair','Radio Room','Lantern Vault','Boathouse','Sea Cave'],flavor:['The path leads to the edge, then keeps going.','A coat drips salt water onto dry boards.','Someone has inked a circle around your ship.','The logbook records a second sunrise.','A wet hand grips the rail above you.','The static breathes between words.','The spare lens shines without a flame.','The boat is full of dry leaves.','The tide retreats from your footsteps.']}
]
export const roles=[
 ['Evelyn Ward','The Medium','Spirit Touch rules out an extra room.',2],
 ['Elias Reed','The Detective','Lantern rules out an extra room.',0],
 ['Jasper Cole','The Occultist','Skeleton Key costs only one action.',7],
 ['Clara Vane','The Technician','Spirit Camera costs only one action.',1],
 ['Ren Lin','The Guardian','Blood Ward restores one resolve as well.',3]
]
export const cards=[
 ['Lantern',1,'Track 2','Rule out two possible hiding places.'],
 ['Spirit Camera',2,'Track 3','Rule out three possible hiding places.'],
 ['Spirit Touch',1,'Track + ward','Rule out one room and shield yourself.'],
 ['Blood Ward',1,'Protect','Block one tool miss or round attack in any room.'],
 ['Grimoire',1,'Recover','Restore one shared resolve and draw a new tool. Works everywhere.'],
 ['Echo Glass',1,'Track 1–2','Rule out one room, or two if anyone got a reading this round.'],
 ['Recorder',1,'Find anchor','Uncover the anchor clue and rule out one room.'],
 ['Skeleton Key',2,'Track 3','Rule out three rooms and reveal the anchor clue.'],
 ['Provoke',1,'Force a clue','Force a reading and rule out two rooms. Lose one heart and trigger a scare.']
]
export const tools=[0,1,2,5,6,7]
export const starter=[2,2,2,2,1,2,2,1,1]
export const colors=['#dfba75','#83dfd6','#b89aed','#e68079','#9ac7f5']
export const MAX=8
export const isTool=c=>tools.includes(c)
export const floorOf=r=>Math.floor(r/3)
export const cost=(role,c)=>cards[c][1]-Number((role===2&&c===7)||(role===3&&c===1))
export const effect=(role,c)=>role===0&&c===2?'Rule out two rooms and shield yourself.':role===1&&c===0?'Rule out three possible hiding places.':role===4&&c===3?'Heal one heart and block one tool miss or round attack.':cards[c][3]
export const summary=(role,c)=>role===1&&c===0?'Track 3':role===0&&c===2?'Track 2 + ward':role===4&&c===3?'Guard + heal':cards[c][2]
export function checkDeck(d){
 if(!Array.isArray(d)||d.length!==9||d.some((n,i)=>!Number.isInteger(n)||n>3||n<Number(isTool(i)||i===3)))return 'Keep at least one of each investigation tool and one ward. Limit three copies.'
 if(d.reduce((s,x)=>s+x,0)!==15)return 'Choose exactly 15 cards.'
 return ''
}
const rand=n=>Math.floor(Math.random()*n)
const range=n=>Array.from({length:n},(_,i)=>i)
export function shuffle(src){const a=src.slice();for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}return a}
function assert(v,msg){if(!v)throw Error(msg)}
const inside=(n,max)=>Number.isInteger(n)&&n>=0&&n<max
function take(p,filter=()=>true){
 let i=p.pile.findIndex(filter)
 if(i===-1&&p.used.length){p.pile.push(...shuffle(p.used));p.used=[];i=p.pile.findIndex(filter)}
 if(i<0)return false
 p.hand.push(p.pile.splice(i,1)[0]);return true
}
function deal(p){
 p.used.push(...p.hand);p.hand=[];p.ready=false;p.ap=3
 for(let k=0;k<3;k++)take(p,c=>isTool(c)&&!p.hand.includes(c))
 while(p.hand.length<5)if(!take(p,c=>!p.hand.includes(c))&&!take(p))break
}
function hunter(id,a){
 const role=inside(a.role,5)?a.role:0
 const deck=a.deck??starter
 assert(!checkDeck(deck),checkDeck(deck))
 const p={id,role,name:String(a.name||'').trim().slice(0,20)||roles[role][0],avatar:inside(a.avatar,14)?a.avatar:role,frame:inside(a.frame,5)?a.frame:0,deck:[...deck],pile:shuffle(deck.flatMap((n,i)=>Array(n).fill(i))),used:[],hand:[],room:-1,ward:false,shock:0,vision:rand(4),found:0}
 deal(p);return p
}

export const spirits = [
  ['The Widow','Ink','Lullaby','Thorns','Reunite the lovers','Two signatures share a grave. She is still waiting for the second name to be read.'],
  ['The Hollow','Ash','Footsteps','Thorns','Bind the hunger','It wore the antlers of the last stag, then the face of the man who shot it.'],
  ['The Weeping One','Ink','Footsteps','Frost','Lay her to rest','The winter took her family. She kept walking from room to room until the floor froze.'],
  ['The Pretender','Ash','Lullaby','Frost','Shatter the illusion','It learned the lullaby through the nursery door. It never learned the final verse.']
];
export const relics = [
  ['Locket',3,'An oval pendant on a gold chain holds a tiny portrait.','A tiny portrait is pressed inside a heart of red stone.'],
  ['Mirror',5,'A silvered sheet of glass reflects a face beside your own.','The dead left a fingerprint on the far side of the glass.'],
  ['Key',7,'The locksmith swore only one copy could open the vault.','There are tiny brass teeth marks in the wax.']
];

// Deal each tool into at least one room. Rows never leave the game engine.
function pairings(count){
 const matches=range(9).map(()=>shuffle(tools).slice(0,count))
 for(const t of tools)if(!matches.some(row=>row.includes(t))){
   const spare=v=>matches.filter(m=>m.includes(v)).length>1
   const row=matches.find(arr=>arr.some(spare))
   row[row.findIndex(spare)]=t
 }
 return matches
}
export function fresh(id,a={},last={}){
 const site=inside(a.site,3)?a.site:0,prev=last[site]
 const ghost=shuffle(range(4).filter(i=>i!==prev?.ghost))[0]
 const lair=shuffle(range(9).filter(i=>i!==prev?.lair))[0]
 const matches=pairings(3)
 return {schema:2,site,players:[hunter(id,a)],ghost,anchor:rand(3),lair,matches,last:{...last,[site]:{ghost,lair}},
   possible:range(9),evidence:[null,null,null],records:range(9).map(()=>({tried:[],found:null})),
   clue:'',shaken:false,health:5,round:1,win:null,started:false,success:0,history:[],ev:0,message:'',caseId:crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')}
}
export const readyForRite=g=>g.evidence.every(Boolean)&&g.possible.length===1&&!!g.clue&&!!g.records[g.possible[0]].found
export const needed=g=>g.players.length>1?2:1
export const floorHits=(g,f)=>g.records.slice(f*3,f*3+3).filter(r=>r.found).length
export function distance(p,r){return Number(p.moved===true&&p.room!==r)}
export function valid(g,p,c,r){
 if(g.win!==null)return 'This case is closed.'
 if(p.ready)return 'Resume your turn first.'
 if(!inside(r,9))return 'Choose a room first.'
 if(!inside(c,9))return 'Choose a card.'
 if(cost(p.role,c)+distance(p,r)>p.ap)return 'Not enough actions. End your turn for a fresh hand.'
 if(isTool(c)||c===8){
  if(g.records[r].found)return 'Reading complete. Try another room.'
  if(g.records[r].tried.includes(c))return 'This tool failed here. Try a different one.'
 }
 if(c===8&&g.health<2)return 'You need at least two resolve to provoke.'
 if(c===3&&p.ward&&!(p.role===4&&g.health<5))return 'You already have a ward.'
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
function enter(p,r){p.ap-=distance(p,r);p.room=r;p.moved=true}
function play(g,p,a){
 const {index:i,room:r,card:c}=a
 assert(inside(i,p.hand.length)&&p.hand[i]===c,'Choose a card still in your hand.')
 const why=valid(g,p,c,r);assert(!why,why)
 g.started=true;enter(p,r);p.ap-=cost(p.role,c);p.used.push(p.hand.splice(i,1)[0])
 const place=sites[g.site].rooms[r],prefix=p.name+' · '+place+' · '+cards[c][0]
 const info={room:r,card:c,who:p.id}
 if(c===3){p.ward=true;const heal=p.role===4&&g.health<5;if(heal)g.health++;log(g,prefix+' — protected'+(heal?' and healed.':'.'),info);return}
 if(c===4){const heal=g.health<5;if(heal)g.health++;take(p,isTool);log(g,prefix+' — '+(heal?'restored 1 resolve and drew a tool.':'drew a tool.'),info);return}
 const rec=g.records[r]
 if(c!==8&&!g.matches[r].includes(c)){
   rec.tried.push(c)
   const warded=p.ward;p.ward=false
   let effect='Ward held.'
   if(!warded){
     fright(p);g.shaken=!g.shaken
     if(!g.shaken){g.health--;effect='−1 resolve.'}else effect='Party shaken. Next miss costs 1 resolve.'
   }
   log(g,prefix+' failed. '+effect,{...info,miss:true})
   if(!g.health)g.win=false
   return
 }
 if(c===8){g.health--;fright(p)}
 if(c===2)p.ward=true
 const f=floorOf(r),sign=spirits[g.ghost][f+1],prior=g.possible.slice()
 const count=[2,3,1,0,0,g.success?2:1,1,3,2][c]+Number(p.role===0&&c===2||p.role===1&&c===0)
 const discard=shuffle(prior.filter(v=>v!==g.lair&&v!==r))
 if(r===g.lair)g.possible=[r]
 else{
   if(prior.includes(r))discard.unshift(r)
   g.possible=prior.filter(v=>!discard.slice(0,count).includes(v))
 }
 const excluded=prior.filter(v=>!g.possible.includes(v))
 rec.found={card:c,by:p.name,excluded}
 const newSign=!g.evidence[f]&&floorHits(g,f)>=needed(g)
 if(newSign)g.evidence[f]={sign,story:finding[sign],room:r}
 const clue=!g.clue&&(c===6||c===7||g.evidence.every(Boolean))
 if(clue)g.clue=relics[g.anchor][2]
 p.found++;g.success++
 const notes=[newSign?sign:!g.evidence[f]?'One more reading on this floor':'Reading confirmed',g.possible.length===1?'Spirit in '+sites[g.site].rooms[g.lair]:excluded.length+' ruled out',clue?'Anchor clue found':'',c===8?'−1 resolve':''].filter(Boolean)
 log(g,prefix+' · '+notes.join(' · '),{...info,sign:newSign?sign:null,excluded})
}
function advance(g){
 if(g.round>=MAX){g.win=false;log(g,'Midnight. The way out disappears.');return}
 let msg='A fresh hand. Your first move is free.'
 if(g.round>=2||g.players.length>=3){
  const target=shuffle(g.players).sort((a,b)=>Number(b.room===g.lair)-Number(a.room===g.lair))[0]
  if(target.ward){target.ward=false;msg=target.name+' blocked the attack with a ward.'}
  else{g.health--;fright(target);msg=target.name+' was attacked. −1 resolve.'}
  if(!g.health){g.win=false;log(g,msg);return}
 }
 g.round++;g.success=0
 for(const p of g.players){deal(p);p.moved=false}
 log(g,msg)
}
export function act(g,id,a){
 const p=g.players.find(v=>v.id===id),host=g.players[0]===p
 if(a.type==='join'){
  assert(g.players.length&&!g.started&&g.players.length<5,'The case is closed, started or full.')
  assert(!p,'Already in this party.')
  const free=roles.map((_,i)=>i).filter(i=>!g.players.some(x=>x.role===i))
  const guest=hunter(id,{...a,role:free.includes(a.role)?a.role:free[0]})
  const base=guest.name
  for(let n=2;g.players.some(h=>h.name===guest.name);n++)guest.name=base.slice(0,17)+' '+n
  g.players.push(guest)
  if(g.players.length===2)g.matches=pairings(2)
  return g
 }
 assert(p,'You are no longer in this party.')
 if(a.type==='leave'||a.type==='remove'){
  assert(a.type==='leave'||host&&id!==a.target,'Only the host can remove another hunter.')
  g.players=g.players.filter(v=>v.id!==(a.type==='leave'?id:a.target))
  if(g.players.length&&g.win===null){
   if(!g.started&&g.players.length===1)g.matches=pairings(3)
   for(let f=0;f<3;f++)if(!g.evidence[f]&&floorHits(g,f)>=needed(g)){
    const sign=spirits[g.ghost][1+f];g.evidence[f]={sign,story:finding[sign],room:g.records.findIndex((x,i)=>floorOf(i)===f&&x.found)}
   }
   if(!g.clue&&g.evidence.every(Boolean))g.clue=relics[g.anchor][2]
   if(g.players.every(v=>v.ready))advance(g)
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
 if(a.type==='role'){
   assert(!g.started&&inside(a.role,5)&&!g.players.some(v=>v!==p&&v.role===a.role),'Choose an available role before entering a room.')
   Object.assign(p,hunter(id,{...p,...a}));return g
 }
 if(a.type==='move'){
  assert(inside(a.room,9)&&!p.ready&&p.ap>=distance(p,a.room),'You cannot move right now.')
  g.started=true;enter(p,a.room)
 }else if(a.type==='play')play(g,p,a)
 else if(a.type==='ready'){
  g.started=true;p.ready=!p.ready
  if(g.players.every(v=>v.ready))advance(g)
 }else if(a.type==='ritual'){
   assert(readyForRite(g),'Find all three signs and get a reading in the spirit room first.')
   assert(p.room===g.lair&&!p.ready,'Enter the spirit room before performing the rite.')
   assert(inside(a.ghost,4)&&inside(a.anchor,3)&&['peace','banish'].includes(a.rite),'Choose a spirit, anchor and rite.')
   const intent=g.ghost%2===0?'peace':'banish'
   if(a.ghost===g.ghost&&a.anchor===g.anchor&&a.rite===intent){
    g.win=true;log(g,spirits[g.ghost][4]+'. The air grows still.')
   }else{g.health=Math.max(0,g.health-2);fright(p);if(!g.health)g.win=false;log(g,'The spirit rejected the rite. −2 resolve. Check all three choices.')}
 }else throw Error('Unknown action.')
 return g
}
export function view(g,id){
 const {ghost,anchor,last,matches,players,lair,...visible}=g
 return {...visible,...(g.win!==null?{ghost,anchor,lair}:{}),players:players.map(p=>p.id===id?{...p,pile:p.pile.length,used:p.used.length}:{id:p.id,name:p.name,avatar:p.avatar,frame:p.frame,role:p.role,ap:p.ap,ready:p.ready,room:p.room,ward:p.ward,found:p.found})}
}
