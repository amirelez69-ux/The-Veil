'use client'
import React,{useState,useEffect,useRef} from 'react'
import {Shield,Eye,Undo2,CircleCheck,Flame,Users,Radio,Settings,Music2,Heart} from 'lucide-react'
import {roles,sites} from '../lib/game.js'
import {rites,plan} from '../lib/rites.js'

const hues=['#8ff5db','#ffd697','#d9adff','#88d8ff','#ffae79']
function painting(role,card){
 const priest=role===2
 const x=priest?(card%2)*100:card*100/3,y=priest?Math.floor(card/2)*100:role*25
 return <i className="ritePainting" aria-hidden="true" style={{
  backgroundImage:priest?'url(/vessels.webp)':'url(/ritual.webp)',
  backgroundSize:priest?'202% 202%':'406% 506%',backgroundPosition:x+'% '+y+'%'
 }}/>
}
export function RiteOffer({g,p,onStart,loading,keep,endTurn}){
 const info=rites[p.role],{lengths,wards}=plan(g,p.role)
 return <div className="offer" style={{'--glow':hues[p.role]}}>
  <div className="offerArt">{info.cards.map((label,i)=><div key={i}>{painting(p.role,i)}<b>{label}</b></div>)}</div>
  <h3>{info.title}</h3><p>{roles[p.role][1]} · {info.action}.</p>
  <div className="offerCounts"><span>First seal <b>{lengths[0]} cards</b></span><span>Final seal <b>{lengths[1]} cards</b></span><span>Ritual wards <b>{wards}</b></span></div>
  <p>Get ready for the countdown. The first sequence is visible for 3 seconds and the five-card final sequence for 5 seconds. The cards hide automatically. {info.rule}</p>
  <p>{g.players.length>1?'Allies can earn wards from any room with increasingly difficult 3-, 5- and 7-card patterns. ':''}Each ward absorbs one mistake. With no wards, a mistake costs two hearts. {g.health<=2?'That would end the hunt.':'The spirit then flees.'}</p>
  <button className="primary" onClick={onStart} disabled={loading}>Begin ritual · Free</button>
  <div className="buttons"><button onClick={keep}>Keep searching</button><button onClick={endTurn} disabled={loading}>{p.ready?'Resume turn':'End turn'}</button></div>
  <p className="offerTip">No tools or actions required. {g.evidence.filter(Boolean).length>=2?'Your signs shorten the first seal.':'Find two signs to shorten the first seal.'} {g.clue?'Your anchor clue adds a ward.':'An anchor clue adds a ward.'}</p>
 </div>
}
const phaseLabel={waiting:'Getting ready',countdown:'Getting ready',study:'Studying',recall:'Recalling',helped:'Ward earned'}

function Puzzle({g,p,lead,send,loading,tap,corner,panel}){
 const r=g.ritual,m=r.mine,role=p.role,info=rites[role]
 const [entries,edit]=useState([])
 // Use the server time offset when the response arrives. A new poll never restarts a timed reveal.
 const clock=useRef({deadline:null,offset:0})
 if(clock.current.deadline!==(m.expiresAt??null)){
  clock.current={deadline:m.expiresAt??null,offset:r.serverNow-Date.now()}
 }
 const [now,tick]=useState(Date.now())
 const [visible,setVisible]=useState(()=>!document.hidden)
 useEffect(()=>{
  const change=()=>setVisible(!document.hidden)
  document.addEventListener('visibilitychange',change)
  const t=setInterval(()=>tick(Date.now()),50)
  return()=>{document.removeEventListener('visibilitychange',change);clearInterval(t)}
 },[])
 const phase=m.phase==='helped'||m.phase==='recall'||m.phase==='waiting'?m.phase:
  Math.max(now,Date.now())+clock.current.offset<m.revealAt?'countdown':Math.max(now,Date.now())+clock.current.offset<m.expiresAt?'study':'recall'
 const countdown=phase==='waiting'||phase==='countdown',study=phase==='study',complete=phase==='helped'
 const blocked=countdown||study
 const seconds=phase==='waiting'?3:Math.max(1,Math.ceil(((countdown?m.revealAt:m.expiresAt)-now-clock.current.offset)/1000))
 const preparation=useRef(false)
 useEffect(()=>{
  if(phase==='waiting'&&visible&&!panel&&!loading&&!preparation.current){
   preparation.current=true
   send({type:'prepare',ticket:m.ticket})
  }else if(phase==='waiting'&&visible&&!panel&&!loading&&preparation.current){
   // Recover from a lost response, without restarting a clock that reached the server.
   const t=setTimeout(()=>{preparation.current=false;send({type:'prepare',ticket:m.ticket})},2200)
   return()=>clearTimeout(t)
  }
 },[phase,visible,panel,loading,m.ticket])
 const spots=Array.from({length:m.size},(_,i)=>i)
 const blanks=spots.filter(i=>!(i in m.locked))
 const current=blanks[entries.length]
 const answer=spots.map(i=>m.locked[i]??entries[blanks.indexOf(i)])
 const sequence=countdown?Array(m.size+(lead&&role===2?1:0)).fill(null):study?m.sequence:answer
 const ready=entries.length===blanks.length
 const play=(type,extra={})=>{tap('turn');send({type,ticket:m.ticket,...extra})}
 function add(i){
  if(!blocked&&!complete&&!ready&&!loading){tap('play');edit(prev=>prev.length<blanks.length?prev.concat(i):prev)}
 }
 const help=lead?info.rule:'Repeat all '+m.size+' cards in order to give the leader a ward. You can retry safely.'
 const text=complete?'Your ward is protecting the circle.':countdown?'Pay attention':study?'Memorize the sequence':ready?'Check your sequence':lead&&role===1?'Rebuild in reverse':'Play from memory'
 const tip=complete?('You have earned '+m.wardsEarned+' support '+(m.wardsEarned===1?'ward':'wards')+'. Attempt another '+m.nextSupportSize+'-card sequence or wait for the leader.'):
  countdown?'The sequence will appear in a moment. '+help:study?help:lead&&role===1?'Work from last to first. The first card is already in place.':lead&&role===2?'Leave out the card marked ×. Keep the others in order.':'Tap the cards below in order. You can use a card more than once.'
 return <section className="sequenceArea" aria-label={lead?'Lead ritual':'Support ritual'}>
  <div className="riteInstruction" aria-live="polite">
   {!lead&&!complete&&<div className="supportProgress"><Shield size={15}/> Ward {m.wardsEarned+1} · {m.size} cards · 3 sec reveal</div>}
   <h2>{text}</h2><p>{tip}</p>
   {blocked&&<div className="riteTimer" aria-label={countdown?'Get ready':'Time remaining'}>
    <b>{seconds}</b><div><i style={{width:phase==='waiting'?'100%':Math.max(0,Math.min(100,((countdown?m.revealAt:m.expiresAt)-now-clock.current.offset)/(countdown?3000:(m.expiresAt-m.revealAt))*100))+'%'}}/></div>
   </div>}
  </div>
  {!complete?<><div className="ritualSequence" style={{'--count':sequence.length}} aria-label={countdown?'Cards concealed':study?'Sequence to remember':'Your sequence'}>
   {sequence.map((c,i)=>{
    const skip=study&&m.skip===i,mark=!blocked&&i in m.locked
    return <div key={i} className={'sealSlot'+(skip?' skipSlot':'')+(mark?' fixedSlot':'')+(!blocked&&i===current?' currentSlot':'')} aria-label={(i+1)+'. '+(skip?'Skip ':'')+(info.cards[c]||'Empty')+(mark?' · Fixed':'')}>
     {c!=null?painting(role,c):<em>{i+1}</em>}
     {skip&&<b aria-hidden="true">×</b>}{mark&&<CircleCheck/>}
     {c!=null&&!skip&&<span>{info.cards[c]}</span>}
    </div>
   })}
  </div>
  <div className={'riteHand'+(blocked?' studying':'')} aria-label={roles[role][1]+' ritual hand'}>
   {info.cards.map((name,i)=><button key={i} className="riteCard" disabled={blocked||ready||loading} aria-label={'Play '+name} onClick={()=>add(i)}>
    {painting(role,i)}<span>{name}</span>{corner()}
   </button>)}
  </div>
  <div className="riteControls">
   {blocked?<p className="automaticReveal">{countdown?'Get ready for the cards…':'The cards will disappear automatically.'}</p>:<>
    <button className="secondary" onClick={()=>edit(entries.slice(0,-1))} disabled={loading||!entries.length}><Undo2/> Undo</button>
    {lead&&role===0&&!m.used&&!ready&&<button className="secondary" disabled={loading} onClick={()=>{edit([]);play('recall')}}><Eye/> Timed replay</button>}
    {lead&&role===3&&!m.used&&!ready&&<button className="secondary" disabled={loading} onClick={()=>play('tune',{slot:current})}><Radio/> Tune next</button>}
    {ready&&<button className="primary" onClick={()=>play('submit',{cards:answer})} disabled={loading}><Flame/> {lead?r.verse===1?'Bind first seal':'Finish ritual':'Send ward'}</button>}
   </>}
  </div>
  <p role="status" className={'verseNote'+(m.misses&&blocked?' warning':'')}>{m.misses&&blocked?(lead?'A ward broke. Study the new pattern.':'Try the new pattern. The circle is safe.'):blocked?'The investigation round is paused.':(answer.filter(x=>x!=null).length+' / '+m.size+' placed · '+(lead?r.wards?'Each miss breaks a ward.':'A miss costs two hearts.':'Only a correct sequence sends a ward.'))}</p></>:<div className="earnedWard"><Shield/><strong>+1 ward</strong>
   <div className="riteControls"><button className="primary" disabled={loading} onClick={()=>play('nextWard')}>Attempt next ward · {m.nextSupportSize} cards</button></div>
  </div>}
 </section>
}
export function RitualTable({g,p,send,loading,menu,tap,corner,seal,offline,note,panel}){
 const r=g.ritual,lead=p.id===r.lead,leader=g.players.find(v=>v.id===r.lead)
 const property=sites[g.site],data=rites[leader.role]
 const [now,tick]=useState(Date.now())
 useEffect(()=>{if(lead)return;const t=setInterval(()=>tick(Date.now()),1500);return()=>clearInterval(t)},[lead])
 return <section className="ritualTable" style={{'--glow':hues[p.role]}}>
  <div className="ritualTop">
   <div className="riteMark">{seal()}<span>The Veil</span></div>
   <div className="riteLocation">{property.rooms[g.possible[0]]} · Round {g.round}/8</div>
   <div className="riteOptions">
    {g.players.length>1&&<button aria-label="Party" onClick={()=>menu('party')}><Users/></button>}
    <button aria-label="Jukebox" onClick={()=>menu('jukebox')}><Music2/></button>
    <button aria-label="Settings" onClick={()=>menu('settings')}><Settings/></button>
   </div>
  </div>
  <div className="ritualCenter">
   <div className="riteHeadline">
    <div className="sealIndex"><i/>{r.verse===1?'First seal':'Final seal'} · {r.verse} / 2<i/></div>
    <h1>{lead?data.title:'Guard the circle'}</h1>
    <p>{lead?roles[p.role][1]+' · '+data.action:leader.name+' leads '+data.title+' · '+roles[p.role][1]}</p>
    <div className="riteVitals">
     <span><Heart/> {g.health}/5 resolve</span>
     <strong className={r.wards?'':'bare'}><Shield/> {r.wards} {r.wards===1?'ward':'wards'}</strong>
    </div>
   </div>
   <Puzzle key={r.mine.ticket} {...{g,p,lead,send,loading,tap,corner,panel}}/>
   {(offline||note)&&<p className="riteAlert" role="status">{offline?'Reconnecting…':note}</p>}
   {g.players.length>1&&<div className="ritualTeam">
    {g.players.map(h=><span key={h.id} className={r.status[h.id]==='helped'?'helped':''}>
     {r.status[h.id]==='helped'?<Shield/>:h.id===leader.id?<Flame/>:null}
     {p.id===h.id?'You':h.name} · {phaseLabel[r.status[h.id]]}
    </span>)}
    {lead?<button onClick={()=>menu('handoff')}>Pass lead</button>:now-r.updated>=60000?<button disabled={loading} onClick={()=>menu('takeover')}>Take lead</button>:null}
   </div>}
  </div>
 </section>
}
