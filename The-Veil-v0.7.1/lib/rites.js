// A ritual has its own hand. Card indices never refer to the investigation deck.
export const rites=[
 {title:'Last Farewell',win:'Spirit at peace',action:'Guide the spirit home',cards:['Feather','Rose','Candle','Dove'],
  rule:'Repeat the cards in order. You can request one more timed reveal per seal.',
  ending:'The last candle gutters. A voice whispers thank you, and the room grows warm.'},
 {title:'Cold Case',win:'Case solved',action:'Uncover the truth and break the haunting',cards:['Lens','Watch','Letter','Cuffs'],
  rule:'Work backwards, from last to first. Your first answer is filled in.',
  ending:'The missing names appear on the page. With the truth on record, the haunting ends.'},
 {title:'Exorcism',win:'Spirit exorcised',action:'Drive the presence out',cards:['Bell','Book','Censer','Chalice'],
  rule:'Repeat the cards in order, skipping the one marked with a red ×.',
  ending:'The bell rings once, then falls silent. The presence has left this place.'},
 {title:'Break the Signal',win:'Signal severed',action:'Disrupt the spirit’s frequency',cards:['Bulb','Meter','Coil','Switch'],
  rule:'Repeat the signal in order. Tune one empty slot per seal to fill it.',
  ending:'The needle trembles and falls to zero. Only the faint hiss of static remains.'},
 {title:'Seal the Gate',win:'Gate sealed',action:'Bind the spirit beyond the threshold',cards:['Shield','Lock','Spike','Gate'],
  rule:'Repeat the cards in order. You start with an extra ward.',
  ending:'The last lock clicks into place. The footsteps on the other side recede.'}
]
export function plan(g,role){
 const signs=g.evidence.filter(Boolean).length
 return {lengths:[4-Number(signs>=2),5],
         wards:1+Number(!!g.clue)+Number(role===4)}
}
function check(ok,msg){if(!ok)throw Error(msg)}
function uid(){return crypto.randomUUID?.()??Array.from(crypto.getRandomValues(new Uint32Array(4))).join('-')}
export const WARNING_MS=3000
export const revealMs=(verse,lead)=>lead&&verse===2?5000:3000
export function handPhase(h,now=Date.now()){
 if(h.phase==='helped'||h.phase==='recall')return h.phase
 if(!Number.isFinite(h.revealAt)||!Number.isFinite(h.expiresAt))return 'waiting'
 if(now<h.revealAt)return 'countdown'
 if(now<h.expiresAt)return 'study'
 return 'recall'
}
function schedule(h,verse,lead,now=Date.now()){
 h.phase='study'
 h.revealAt=now+WARNING_MS
 h.expiresAt=h.revealAt+revealMs(verse,lead)
}
function deal(n,role){
 const sequence=[]
 for(let i=0;i<n;i++){
  // Break simple two-card loops without making the entire pattern predictable.
  const alternating=i>=3&&sequence.at(-1)===sequence.at(-3)
  const choices=[0,1,2,3].filter(v=>v!==sequence.at(-1)&&(!alternating||v!==sequence.at(-2)))
  sequence.push(choices[Math.floor(Math.random()*choices.length)])
 }
 const skip=role===2?Math.floor(Math.random()*n):-1
 const answer=sequence.filter((_,i)=>i!==skip)
 if(role===1)answer.reverse()
 return {ticket:uid(),sequence,answer,skip,phase:'waiting',locked:role===1?{0:answer[0]}:{},used:false,misses:0}
}
// Each ally's successful wards raise their personal challenge for this entire ritual.
function supportCount(r,id){return r.supportCounts?(r.supportCounts[id]??0):Number(r.helped?.includes(id)??false)}
export function supportLength(earned){return Math.min(7,3+Math.max(0,earned)*2)}
function supportHand(r,id){return deal(supportLength(supportCount(r,id)),-1)}
function startVerse(g){
 const r=g.ritual
 r.hands={}
 r.helped=[]
 r.powers=[]
 for(const p of g.players){
  const lead=p.id===r.lead
  r.hands[p.id]=lead?deal(r.lengths[r.verse-1],p.role):supportHand(r,p.id)
 }
}
export function startRite(g,p){
 const {lengths,wards}=plan(g,p.role)
 g.started=true
 p.room=g.lair
 g.ritual={lead:p.id,verse:1,lengths,wards,hands:{},updated:Date.now(),assists:0,supportCounts:{}}
 startVerse(g)
}
// The server retains every answer. A player can only see their own sequence while studying.
export function ritualView(r,id){
 if(!r)return null
 const {hands,helped,powers,supportCounts,...data}=r
 const h=hands[id]
 if(!h)return null
 const {answer,sequence,...mine}=h
 const now=Date.now(),phase=handPhase(h,now)
 return {...data,serverNow:now,mine:{...mine,phase,size:answer.length,wardsEarned:supportCount(r,id),nextSupportSize:supportLength(supportCount(r,id)),...(['countdown','study'].includes(phase)?{sequence}:{})},
  status:Object.fromEntries(Object.entries(hands).map(([key,v])=>[key,handPhase(v,now)]))}
}
export function dropHunter(g){
 const r=g.ritual
 if(!r)return
 if(!g.players.length){g.ritual=null;return}
 for(const key of Object.keys(r.hands))if(!g.players.some(p=>p.id===key))delete r.hands[key]
 if(!r.hands[r.lead])passLead(g,g.players[0])
}
function passLead(g,target){
 const r=g.ritual
 const old=r.lead
 if(r.hands[old]){
  r.hands[old]=supportHand(r,old)
  if(r.helped.includes(old))r.hands[old].phase='helped'
 }
 // A passed lead keeps the circle's existing wards and does not grant them again.
 target.room=g.lair
 r.lead=target.id
 r.updated=Date.now()
 r.hands[target.id]=deal(r.lengths[r.verse-1],target.role)
 r.hands[target.id].used=r.powers.includes(target.id)
}
export const riteActions=['prepare','recall','tune','submit','nextWard','passLead','takeLead']
export function respond(g,p,a){
 const r=g.ritual,h=r?.hands[p.id]
 check(h&&a.ticket===h.ticket,'The ritual has changed. Check your cards.')
 const lead=p.id===r.lead
 // Upgrade an active pre-v0.7 circle without resetting its already-awarded wards.
 if(!r.supportCounts)r.supportCounts=Object.fromEntries((r.helped||[]).map(id=>[id,1]))
 if(a.type==='passLead'||a.type==='takeLead'){
  const next=g.players.find(v=>v.id===(lead?a.target:p.id))
  check(lead?a.type==='passLead':a.type==='takeLead'&&Date.now()-r.updated>=60000,'The lead hunter is still active.')
  check(next&&next.id!==r.lead,'Choose another hunter.')
  passLead(g,next)
  return 'passed'
 }
 const phase=handPhase(h)
 if(a.type==='nextWard'){
  check(!lead&&phase==='helped','Finish your current support sequence first.')
  r.hands[p.id]=supportHand(r,p.id)
  return 'changed'
 }
 if(a.type==='prepare'){
  // An automatic request when the player's ritual screen is visible. Never restart an existing timer.
  if(phase!=='waiting')return 'changed'
  schedule(h,r.verse,lead)
 }else{
  check(phase==='recall','Wait until the sequence disappears.')
  if(a.type==='recall'){
   check(lead&&p.role===0&&!h.used,'You cannot look again.')
   r.powers.push(p.id);h.used=true;schedule(h,r.verse,lead)
  }else if(a.type==='tune'){
   check(lead&&p.role===3&&!h.used&&Number.isInteger(a.slot)&&a.slot>=0&&a.slot<h.answer.length,'You cannot tune that slot.')
   r.powers.push(p.id);h.used=true;h.locked[a.slot]=h.answer[a.slot]
  }else{
   check(a.type==='submit'&&Array.isArray(a.cards)&&a.cards.length===h.answer.length&&
    h.answer.every((_,i)=>[0,1,2,3].includes(a.cards[i])&&(!(i in h.locked)||h.locked[i]===a.cards[i])),'Fill every slot in your sequence.')
   if(h.answer.some((v,i)=>a.cards[i]!==v)){
    if(lead&&!r.wards)return 'escaped'
    if(lead){r.wards--;r.updated=Date.now()}
    const redo=deal(h.sequence.length,lead?p.role:-1)
    redo.misses=h.misses+1;redo.used=h.used
    r.hands[p.id]=redo
    return lead?'blocked':'retry'
   }
   if(!lead){
    r.supportCounts[p.id]=supportCount(r,p.id)+1
    if(!r.helped.includes(p.id))r.helped.push(p.id)
    h.phase='helped';r.wards++;r.assists++
    return 'helped'
   }
   if(r.verse===2)return 'won'
   r.verse=2;r.lengths[1]=5;r.updated=Date.now()
   startVerse(g)
   return 'next'
  }
 }
 if(lead)r.updated=Date.now()
 return 'changed'
}
