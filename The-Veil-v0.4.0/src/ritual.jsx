'use client'
import React,{useState,useEffect} from 'react'
import {Shield,Eye,EyeOff,Undo2,CircleCheck,Flame,Users,Radio,Settings,Music2,Heart} from 'lucide-react'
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
  <p>Study each sequence, then turn it over and play from memory. {info.rule}</p>
  <p>{g.players.length>1?'Allies can earn extra wards from any room. ':''}Each ward absorbs one mistake. With no wards, a mistake costs two hearts. {g.health<=2?'That would end the hunt.':'The spirit then flees.'}</p>
  <button className="primary" onClick={onStart} disabled={loading}>Begin ritual · Free</button>
  <div className="buttons"><button onClick={keep}>Keep searching</button><button onClick={endTurn} disabled={loading}>{p.ready?'Resume turn':'End turn'}</button></div>
  <p className="offerTip">No tools or actions required. {g.evidence.every(Boolean)?'All three signs shorten the ritual.':'Each new sign removes one card.'} {g.clue?'Your anchor clue adds a ward.':'An anchor clue adds a ward.'}</p>
 </div>
}
const phaseLabel={study:'Studying',recall:'Recalling',helped:'Ward earned'}

function Puzzle({g,p,lead,send,loading,tap,corner}){
 const r=g.ritual,m=r.mine,role=p.role,info=rites[role]
 const [entries,edit]=useState([])
 const study=m.phase==='study',complete=m.phase==='helped'
 const spots=Array.from({length:m.size},(_,i)=>i)
 const blanks=spots.filter(i=>!(i in m.locked))
 const current=blanks[entries.length]
 const answer=spots.map(i=>m.locked[i]??entries[blanks.indexOf(i)])
 const sequence=study?m.sequence:answer
 const ready=entries.length===blanks.length
 const play=(type,extra={})=>{tap('turn');send({type,ticket:m.ticket,...extra})}
 function add(i){
  if(!study&&!complete&&!ready&&!loading){tap('play');edit(prev=>prev.length<blanks.length?prev.concat(i):prev)}
 }
 const help=lead?info.rule:'Repeat all three cards in order to give the leader a ward. You can retry safely.'
 const text=complete?'Your ward is protecting the circle.':study?'Study the sequence':ready?'Check your sequence':lead&&role===1?'Rebuild in reverse':'Play from memory'
 const tip=complete?(r.verse===1?'You can help again at the final seal.':'Wait for the leader to finish the final seal.'):
  study?help:lead&&role===1?'Work from last to first. The first card is already in place.':lead&&role===2?'Leave out the card marked ×. Keep the others in order.':'Tap the cards below in order. You can use a card more than once.'
 return <section className="sequenceArea" aria-label={lead?'Lead ritual':'Support ritual'}>
  <div className="riteInstruction" aria-live="polite">
   <h2>{text}</h2><p>{tip}</p>
  </div>
  {!complete?<><div className="ritualSequence" style={{'--count':sequence.length}} aria-label={study?'Sequence to remember':'Your sequence'}>
   {sequence.map((c,i)=>{
    const skip=study&&m.skip===i,mark=!study&&i in m.locked
    return <div key={i} className={'sealSlot'+(skip?' skipSlot':'')+(mark?' fixedSlot':'')+(!study&&i===current?' currentSlot':'')} aria-label={(i+1)+'. '+(skip?'Skip ':'')+(info.cards[c]||'Empty')+(mark?' · Fixed':'')}>
     {c!=null?painting(role,c):<em>{i+1}</em>}
     {skip&&<b aria-hidden="true">×</b>}{mark&&<CircleCheck/>}
     {c!=null&&!skip&&<span>{info.cards[c]}</span>}
    </div>
   })}
  </div>
  <div className={'riteHand'+(study?' studying':'')} aria-label={roles[role][1]+' ritual hand'}>
   {info.cards.map((name,i)=><button key={i} className="riteCard" disabled={study||ready||loading} aria-label={'Play '+name} onClick={()=>add(i)}>
    {painting(role,i)}<span>{name}</span>{corner()}
   </button>)}
  </div>
  <div className="riteControls">
   {study?<button disabled={loading} className="primary" onClick={()=>play('hide')}><EyeOff/> Hide sequence</button>:<>
    <button className="secondary" onClick={()=>edit(entries.slice(0,-1))} disabled={loading||!entries.length}><Undo2/> Undo</button>
    {lead&&role===0&&!m.used&&!ready&&<button className="secondary" disabled={loading} onClick={()=>{edit([]);play('recall')}}><Eye/> Look again</button>}
    {lead&&role===3&&!m.used&&!ready&&<button className="secondary" disabled={loading} onClick={()=>play('tune',{slot:current})}><Radio/> Tune next</button>}
    {ready&&<button className="primary" onClick={()=>play('submit',{cards:answer})} disabled={loading}><Flame/> {lead?r.verse===1?'Bind first seal':'Finish ritual':'Send ward'}</button>}
   </>}
  </div>
  <p role="status" className={'verseNote'+(m.misses&&study?' warning':'')}>{m.misses&&study?(lead?'A ward broke. Study the new pattern.':'Try the new pattern. The circle is safe.'):study?'Take your time. The round is paused.':(answer.filter(x=>x!=null).length+' / '+m.size+' placed · '+(lead?r.wards?'Each miss breaks a ward.':'A miss costs two hearts.':'Only a correct sequence sends a ward.'))}</p></>:<div className="earnedWard"><Shield/><strong>+1 ward</strong></div>}
 </section>
}
export function RitualTable({g,p,send,loading,menu,tap,corner,seal,offline,note}){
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
   <Puzzle key={r.mine.ticket} {...{g,p,lead,send,loading,tap,corner}}/>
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
