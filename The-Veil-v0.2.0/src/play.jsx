'use client'
import React,{useState as use, useRef,useEffect} from 'react'
import {Settings,Music2,Users,BookOpen,Moon,Church,Heart,Volume2,Pause,Play,SkipForward,SkipBack,X,RotateCcw,Shield,Check,Copy,Eye,HelpCircle,Hourglass,Flame,ChevronDown,AudioLines,ScanSearch,BookOpenText,Layers,Hand,Repeat1,Maximize,Minimize,Castle,MapPin,UserRound,Layers3,Compass,CircleHelp,LogOut,ArrowLeft,Plus,Minus,DoorOpen,Map,Book,CheckCircle2,Skull,LockKeyhole,TriangleAlert,Sparkles} from 'lucide-react'
import {sites,spirits,relics,roles,cards,MAX,act,view,fresh,valid,readyForRite,cost,effect,floorOf,needed,floorHits,starter,summary,distance,isTool,colors,checkDeck} from '../lib/game'
const save=(k,v)=>{try{localStorage.setItem('veil2.'+k,JSON.stringify(v))}catch{}}
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem('veil2.'+k))??f}catch{return f}}
const tracks=[['theme','The House Remembers',70],['waltz','A Waltz for No One',60],['storm','Through the Floorboards',60]]
const stamp=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0')
const pos=(x,y)=>({backgroundPosition:x+'% '+y+'%'})
const tint=['#f8ba62','#8fcbff','#7cf7e7','#f37577','#d8abff','#85e5c3','#efbd79','#92ceff','#ff8d74']
function imageStyle(k){
 const n=k<2?k+3:k-2;
 return {...pos(n%3*50,Math.floor(n/3)*100),backgroundImage:k<2?'url(/rooms.webp)':'url(/portraits.webp)'}
}
function portrait(role,frame=0){return <i className="portrait" style={{...(role<5?imageStyle(role):artAt("hunters",role-5)),borderColor:colors[frame]}}/>}
function ghostPic(x){return <i className="portrait" style={x===0?{backgroundImage:'url(/rooms.webp)',...pos(100,100)}:imageStyle(x+4)}/>}
function seal(){
 return <svg className="seal" viewBox="0 0 100 100" stroke="currentColor" fill="none" aria-hidden="true">
 {Array.from({length:48},(_,i)=><path key={i} d={'M50 10V'+(i%6===0?0:i%2?7:4)} transform={'rotate('+7.5*i+' 50 50)'} strokeWidth="1.3"/>)}
 <circle cx="50" cy="50" r="38"/><circle cx="50" cy="50" r="34" strokeDasharray="1 3"/>
 <path d="M50 10L88 75H12Z M50 21L79 70H21Z" strokeWidth="2"/>
 <path d="M13 51Q50 16 87 51Q50 83 13 51Z" fill="#0e1419" strokeWidth="2.5"/>
 <circle cx="50" cy="50" r="13" strokeWidth="2"/><circle cx="50" cy="50" r="7" fill="currentColor"/><circle cx="53" cy="47" r="3" fill="#182530"/>
 <path d="M50 72L55 82L50 94L45 82Z" fill="currentColor"/></svg>
}
function corner(){return <>{[0,1,2,3].map(i=><svg key={i} className={'corner c'+i} viewBox="0 0 47 47" fill="currentColor" aria-hidden="true">
 <path d="M0 0H47L34 3L28 2L22 4L14 3L8 8L3 14L4 22L2 28L3 34L0 47Z"/>
 <path d="M6 6C10 14 18 9 14 5C20 5 20 12 12 12C12 20 5 20 5 14C9 18 14 10 6 6ZM17 17L25 25L15 20L12 13L20 15Z"/>
 <path d="M1 33Q5 32 6 24Q8 18 12 20Q7 20 7 26Q7 33 1 33M33 1Q32 5 24 6Q18 8 20 12Q20 7 26 7Q33 7 33 1"/></svg>)}</>}
function pip(n,m){return <span className={'pips'+(m>5?' many':'')}>{Array.from({length:m},(_,i)=><i key={i} className={i<n?'lit':''}/>)}</span>}
function jewels(n){return <span className="jewels">{[1,2,3].map(x=><i key={x} className={x<=n?'filled':''}/>)}</span>}
function objectImg(c){return <i className="object" style={pos(c%3*50,Math.floor(c/3)*50)}/>}
function card(c,role,big=false){
 const data=cards[c];
 return <div className={'stock'+(big?' big':'')} style={{'--tint':tint[c]}}>
 <div className="reverse"/>{[-1,0,1].map(z=><i key={z} className="edge" style={{"--z":z+"px"}}/>)}<div className="face">
 <div className="painting">{objectImg(c)}</div>
 <div className="inscription"><b>{data[0]}</b><span>{summary(role,c)}</span>{big&&<p>{effect(role,c)}</p>}</div>
 {corner()}<i className="foil"/><i className="cost">{cost(role,c)}</i>
 </div></div>
}
function tilt(e){
 if(e.pointerType==='touch'&&e.currentTarget.classList.contains('tile'))return;
 const el=e.currentTarget,box=el.getBoundingClientRect();
 const x=Math.max(-1,Math.min(1,2*(e.clientX-box.left)/box.width-1)),y=Math.max(-1,Math.min(1,2*(e.clientY-box.top)/box.height-1));
 el.style.setProperty('--parallax',(-x*5)+'px');el.style.setProperty('--rx',(-y*12)+'deg');el.style.setProperty('--ry',(x*15)+'deg');
 el.style.setProperty('--light',(50+x*52)+'%');el.style.setProperty('--shine',(50+y*52)+'%')
}
function untilt(e){for(let name of ['--parallax','--rx','--ry','--light','--shine'])e.currentTarget.style.removeProperty(name)}
function sfx(kind,enabled){
 if(!enabled)return;
 try{
 const ac=window._veilAudio??=new (window.AudioContext||window.webkitAudioContext)();ac.resume();
 const length=kind==='turn'?.42:kind==='play'?.2:.09;
 const n=ac.createBuffer(1,Math.ceil(ac.sampleRate*length),ac.sampleRate);
 const data=n.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()-.5)*2;
 const noise=ac.createBufferSource(),filter=ac.createBiquadFilter(),gain=ac.createGain(),t=ac.currentTime;
 noise.buffer=n;filter.type='bandpass';filter.frequency.value=kind==='turn'?400:3500;filter.frequency.exponentialRampToValueAtTime(kind==='turn'?75:400,t+length);
 gain.gain.value=0;gain.gain.linearRampToValueAtTime(.1,t+.015);gain.gain.exponentialRampToValueAtTime(.0001,t+length);
 noise.connect(filter).connect(gain).connect(ac.destination);noise.start();
 }catch{}
}
function Dialog({title,tag,children,close,wide,cls=''}){
 const el=useRef(null)
 useEffect(()=>{const dialog=el.current;dialog.showModal();return ()=>dialog.close()},[])
 return <dialog ref={el} className={(wide?'wide ':'')+cls} onCancel={e=>{e.preventDefault();close()}} onClick={e=>{if(e.target===el.current)close()}}>
 <div className="inside">
 <button aria-label="Close" className="x" onClick={close}><X/></button>
 {tag&&<small>{tag}</small>}{title&&<h2>{title}</h2>}{children}
 </div></dialog>
}
function Jukebox({audio,playing,setPlaying,pref,change,toast}){
 const [time,setTime]=use(0);const a=audio.current;
 useEffect(()=>{const tick=()=>setTime(a.currentTime);tick();a.addEventListener('timeupdate',tick);return ()=>a.removeEventListener('timeupdate',tick)},[a])
 const start=(i,rewind=false)=>{
  const t=(i+3)%3;
  if(!a.getAttribute('src')||pref.song!==t||rewind){a.src='/'+tracks[t][0]+'.mp3';change({song:t});setTime(0)}
  a.play().catch(e=>{if(e.name!=='AbortError')toast('Tap Play to start the music.')})
 }
 return <>
 <div className="album"><div className={'vinyl '+(playing?'spin':'')}>{seal()}</div><div><small>{playing?'Now playing':'Paused'}</small><h3>{tracks[pref.song][1]}</h3></div></div>
 <div className="range"><span>{stamp(time)}</span><input aria-label="Song position" type="range" min="0" max={tracks[pref.song][2]} value={time} step=".1" onChange={e=>{if(!a.getAttribute('src'))a.src='/'+tracks[pref.song][0]+'.mp3';a.currentTime=+e.target.value;setTime(+e.target.value)}}/><span>{stamp(tracks[pref.song][2])}</span></div>
 <div className="controls"><button aria-label="Previous track" onClick={()=>start(pref.song-1)}><SkipBack/></button><button aria-label={playing?'Pause':'Play'} className="play" onClick={()=>playing?a.pause():start(pref.song)}>{playing?<Pause/>:<Play/>}</button><button aria-label="Next track" onClick={()=>start(pref.song+1)}><SkipForward/></button></div>
 {tracks.map((t,i)=><button className={'item '+(pref.song===i?'chosen':'')} key={i} onClick={()=>start(i,true)}><Music2 size={18}/><strong>{t[1]}</strong><span>{stamp(t[2])}</span></button>)}
 <div className="range"><Volume2 size={21}/><input aria-label="Volume" value={pref.volume} type="range" min="0" max="100" onChange={e=>change({volume:+e.target.value})}/>{pref.volume}%</div>
 <div className="spread"><label><input type="checkbox" checked={pref.repeat} onChange={()=>change({repeat:!pref.repeat})}/> Repeat one</label><label><input type="checkbox" checked={pref.soft} onChange={()=>change({soft:!pref.soft})}/> Softer during play</label></div></>
}
const base={song:0,repeat:false,volume:48,soft:false,scares:true,sound:true,motion:true}
const blank={code:'',token:'',id:'solo',revision:0};
async function request(data){
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),9000);
 try{const res=await fetch('/api/table',{method:'POST',body:JSON.stringify(data),headers:{'Content-Type':'application/json'},signal:controller.signal});const result=await res.json();if(result.error)throw Error(result.error);return result}
 catch(e){throw Error(e.name==='AbortError'||e instanceof TypeError||e instanceof SyntaxError?'Connection lost. Check your network and retry.':e.message)}
 finally{clearTimeout(timer)}
}
function artAt(sheet,n){return {...pos(n%3*50,Math.floor(n/3)*50),backgroundImage:'url(/'+sheet+'.webp)',backgroundSize:'301% 301%'}}
function Choices({site,pick}){
 return <div className="places">{sites.map((s,i)=><button key={i} className={site===i?'chosen':''} aria-pressed={site===i} onClick={()=>pick(i)}><i style={pos(i*50,50)}/>{corner()}<b>{s.name}</b>{site===i&&<CheckCircle2/>}</button>)}</div>
}
const initial={name:roles[0][0],avatar:0,frame:0,role:0,deck:starter}
const preview={schema:2,site:0,players:[{...initial,id:'solo',hand:[],ap:3,room:-1}],history:[],records:[],possible:[],round:1,evidence:[null,null,null],win:null}
export default function Game(){
 const local=useRef(null),remote=useRef(blank),busy=useRef(false),timer=useRef(),latest=useRef(),drag=useRef(),audio=useRef(),sting=useRef(),board=useRef(),wait=useRef(false)
 const [g,setG]=use(preview),[pref,setPref]=use(base),[playing,setPlaying]=use(false),[panel,show]=use(''),[note,setNote]=use(''),[shock,scare]=use(-1),[look,inspect]=use(0),[flip,setFlip]=use(false),[room,visit]=use(0),[selected,select]=use(-1),[over,hover]=use(-1),[held,hold]=use(-1),[guess,choose]=use(-1),[anchor,bind]=use(-1),[rite,decide]=use(''),[code,setCode]=use(''),[loading,load]=use(false),[offline,lost]=use(false)
 const [home,setHome]=use(true),[floor,setFloor]=use(0),[site,pickSite]=use(0),[profile,setProfile]=use(initial),[draft,edit]=use(initial),[back,setBack]=use(''),[current,peek]=use(-1),[replace,setReplace]=use(false)
 const session=remote.current,p=g.players.find(x=>x.id===session.id)||g.players[0],host=g.players[0].id===p.id,co=!!session.code,done=readyForRite(g),end=g.win!==null
 const property=sites[g.site],rooms=property.rooms,here=p.room,way=g.possible.length===1?g.possible[0]:-1
 const canRite=done&&here===way&&!p.ready
 const confirmLair=way>=0&&!g.records[way].found&&g.evidence.every(Boolean)
 latest.current={g,p,pref,panel,profile}
 const change=data=>{const obj={...pref,...data};setPref(obj);save('pref',obj)}
 function toast(msg,time=4100){clearTimeout(timer.current);setNote(msg);timer.current=setTimeout(()=>setNote(''),time)}
 function close(){show('');setFlip(false);setNote('');peek(-1)}
 function examine(i){inspect(i);setFlip(false);setNote('');show('card');sfx('tap',pref.sound)}
 function showRoom(r){visit(r);setNote('');show('room')}
 function editProfile(place=''){setBack(place);edit({...profile,deck:[...profile.deck]});menu('hunter')}
 function commit(){
   if(checkDeck(draft.deck))return toast(checkDeck(draft.deck))
   const hunter={...draft,name:draft.name.trim()||roles[draft.role][0]}
   setProfile(hunter);save('hunter',hunter);menu(back);toast('Hunter saved on this device.',2200)
 }
 function receive(next,silent=false){
   const old=latest.current.g,fx=latest.current.pref,me=next.players.find(v=>v.id===remote.current.id)||next.players[0]
   setG(next)
   if(silent||old.caseId!==next.caseId){
     setFloor(me.room<0?0:floorOf(me.room));select(-1);choose(-1);bind(-1);decide('');show(next.win===null?'':'end');setNote('');peek(-1);return
   }
   if(next.ev!==old.ev){
    toast(next.message,4800)
    if(next.round!==old.round){sfx('turn',fx.sound);select(-1);if(['card','room'].includes(latest.current.panel))show('')}
    if(me.shock>latest.current.p.shock&&fx.scares){
     scare(me.vision);setTimeout(()=>scare(-1),770)
     if(fx.sound){const sound=sting.current;sound.currentTime=0;sound.volume=.21;sound.playbackRate=[.82,1,.72,1.18][me.vision];sound.play().catch(()=>{})}
    }
    if(next.win!==null){show('end');select(-1);setNote('')}
    else if(readyForRite(next)&&!readyForRite(old)){select(-1);setFloor(floorOf(next.possible[0]));show('journal')}
   }
 }
 function disconnect(){
   remote.current=blank;save('party2',null);lost(false);close();setHome(true);setG(local.current?view(local.current,'solo'):preview)
 }

 async function sync(data,silent=false){
   const s=remote.current;
   if(wait.current||busy.current&&data.type==='poll')return;
   const poll=data.type==='poll';
   if(!poll){if(busy.current)return;busy.current=true;load(true)}
   try{
    const res=await request({...s,...data});
    if(s!==remote.current&&!(s.token===remote.current.token&&res.revision>remote.current.revision))return;
    lost(false);
    if(res.same)return;
    if(res.left){disconnect();toast('Returned to the title screen.');return}
    const next={...s,revision:res.revision};
    if(res.token)Object.assign(next,{code:res.code,id:res.id,token:res.token});
    remote.current=next;save('party2',next);
    receive(res.state,silent);setHome(false);
    if(res.stale)toast('Another investigator just played. Check the table and try again.');
    if(data.type==='create')show('party');if(data.type==='move'&&!res.stale){setFloor(floorOf(data.room));close()}
    if(data.type==='join')toast('Joined room '+next.code);
   }catch(e){
    if(s!==remote.current)return;
    if(/no longer|expired/.test(e.message)&&s.code){disconnect();toast(e.message)}
    else if(poll)lost(true);
    else toast(e.message)
   }finally{if(!poll){busy.current=false;load(false)}}
 }
 useEffect(()=>{
   const prefs=read('pref',{});setPref({...base,motion:!matchMedia('(prefers-reduced-motion: reduce)').matches,...prefs})
   const cached=read('hunt',null),hunter=read('hunter',initial)
   if(hunter&&!checkDeck(hunter.deck))setProfile(hunter)
   if(cached?.schema===2){local.current=cached;setG(view(cached,'solo'));pickSite(cached.site)}
   const prior=read('party2',null),joinCode=new URLSearchParams(location.search).get('room')
   if(prior?.code){remote.current={...prior,revision:0};sync({type:'poll'},true)}
   else if(joinCode){setCode(joinCode.toUpperCase().slice(0,6));show('join')}

   const time=setInterval(()=>{if(remote.current.code&&!document.hidden&&!drag.current)sync({type:'poll'})},1800);
   const resume=()=>{if(!document.hidden&&remote.current.code)sync({type:'poll'})};
   document.addEventListener('visibilitychange',resume);
   const key=e=>{if(e.key==='Escape'&&!latest.current.panel)select(-1)};
   window.addEventListener('keydown',key);
   return ()=>{clearInterval(time);window.removeEventListener('keydown',key);document.removeEventListener('visibilitychange',resume)}
 },[])
 useEffect(()=>{audio.current.volume=pref.volume*.01*(pref.soft&&panel!=='jukebox'?.45:1)},[pref.volume,pref.soft,panel])
 useEffect(()=>{if(panel){document.querySelector('dialog .inside')?.scrollTo(0,0)}},[panel])
 function send(data){
   if(busy.current)return
   if(co)return sync(data)
   try{const next=act(structuredClone(local.current),'solo',data);local.current=next;save('hunt',next);receive(view(next,'solo'));if(data.type==='move'){setFloor(floorOf(data.room));close()}}
   catch(e){toast(e.message)}
 }
 function start(){
   if(co&&!home){send({type:'reset',site});return}
   if(co)disconnect()
   if(local.current?.started&&local.current?.win===null&&!replace){setReplace(true);return}
   const raw=fresh('solo',{...profile,site},local.current?.last)
   local.current=raw;save('hunt',raw);receive(view(raw,'solo'),true);setHome(false);setReplace(false)
 }
 function menu(v){setReplace(false);setNote('');setFlip(false);peek(-1);show(v)}
 function launch(){pickSite(g.site);menu('choose')}
 function party(type){sync({type,...profile,site,code:code.trim().toUpperCase()},true)}

 function play(i,r){
   const c=p.hand[i];if(c==null||busy.current)return;
   const reason=valid(g,p,c,r);
   if(reason){toast(reason);return}
   setFloor(floorOf(r));close();select(-1);sfx('play',pref.sound)
   const target=document.querySelector('[data-room="'+r+'"]');
   if(pref.motion&&target){
     const src=document.querySelectorAll('.held')[i],bounds=src?.getBoundingClientRect(),dest=target.getBoundingClientRect();
     if(src&&bounds){
       const spark=document.createElement('div');
       spark.className='travel';
       spark.style.cssText='top:'+bounds.top+'px;left:'+bounds.left+'px;width:'+bounds.width+'px;height:'+bounds.height+'px';
       spark.append(src.firstElementChild.cloneNode(true));board.current.append(spark);
       const offset='translate('+(dest.x+dest.width/2-bounds.x-bounds.width/2)+'px,'+(dest.y+dest.height/2-bounds.y-bounds.height/2)+'px)';
       const flight=spark.animate([{transform:'scale(.98)'},{transform:offset+' scale(.65) rotate(7deg)',opacity:1,offset:.65},{transform:offset+' scale(.24) rotate(12deg)',filter:'brightness(2)',opacity:0}],{duration:410,easing:'ease-out',fill:'both'});
       flight.onfinish=()=>spark.remove();
     }
   }
   if(pref.motion&&target)target.animate([{filter:'brightness(1.8) drop-shadow(0 0 24px #ffc571)'},{filter:'brightness(1)'}],{duration:660})
   send({type:'play',room:r,index:i,card:c})
 }
 function down(e,i){
   if(e.button!==0||drag.current||loading)return;
   const el=e.currentTarget;
   el.setPointerCapture(e.pointerId);
   drag.current={el,x:e.clientX,y:e.clientY,i,active:false,id:e.pointerId};
 }
 function move(e){
   const d=drag.current;
   if(!d){if(e.pointerType==='mouse')tilt(e);return}
   if(d.id!==e.pointerId)return;
   const dx=e.clientX-d.x,dy=e.clientY-d.y;
   if(!d.active&&Math.hypot(dx,dy)<8)return;
   if(!d.active){d.active=true;hold(d.i);sfx('tap',pref.sound);select(-1)}
   const el=d.el;el.style.setProperty('--bank',Math.max(-16,Math.min(16,dx/10))+'deg');
   el.style.setProperty('--dx',e.clientX+'px');el.style.setProperty('--dy',e.clientY+'px');
   const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-room]');
   hover(target?+target.dataset.room:-1)
 }
 function up(e,cancel=false){
   const d=drag.current;if(!d||d.id!==e.pointerId)return;
   const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-room]');
   drag.current=null;hold(-1);hover(-1);untilt(e);
   if(cancel)return;
   if(!d.active)examine(d.i);
   else if(target)play(d.i,+target.dataset.room)
 }
 const active=held>=0?held:selected,roleData=roles[p.role],cardId=p.hand[look]
 const chooseTargets=active>=0&&p.hand[active]!=null
 const playable=p.hand.some(c=>rooms.some((_,r)=>!valid(g,p,c,r)))
 const ready=()=>{if(end)menu('end');else if(canRite)menu('ritual');else if((g.round===MAX&&!p.ready)||co&&!g.started&&g.players.length===1)menu('last');else{select(-1);send({type:'ready'})}}
 const actionText=end?'Case report':canRite?'Begin Ritual':p.ready?'Resume Turn':'End Turn'
 const signs=g.evidence.filter(Boolean).length
 const clueText=way<0?g.possible.length+' possible rooms':rooms[way]
 const targetText=here<0?'Choose a room to enter':rooms[here]
 const moveText=r=>here===r?'You are here':distance(p,r)?'Move · 1 action':'Enter free'
 const firstMove=here<0||!p.moved
 const roomRead=r=>g.records[r]?.found?'Searched':g.records[r]?.tried.length?g.records[r].tried.length+' failed':'Unsearched'
 const forecast=(c,r)=>{
  const reason=valid(g,p,c,r)
  if(reason)return reason
  const total=cost(p.role,c)+distance(p,r)
  return total+' action'+(total===1?'':'s')+(distance(p,r)?' incl. move':'')
 }
 const prompt=end?'Case closed':p.ready?'Waiting for the other investigators':done?canRite?'Choose a spirit, anchor and rite':'Go to '+rooms[way]+' for the ritual':chooseTargets?'Choose a room for '+cards[p.hand[active]][0]:!playable?'End your turn for a new hand':confirmLair?'Get a reading in '+rooms[way]:signs===3&&way<0?'Search a possible lair to narrow the list':here<0?'Enter a room or drag a tool onto it':(firstMove?'First move free':'Changing rooms costs 1 action')+' · Tap a card to inspect'
 const injury=g.history[0]?.miss&&g.history[0].who===p.id
 const haunting=shock>=0&&pref.scares?<div className={'scare gaze'+shock}>{ghostPic(shock)}</div>:null
 function dialog(title,tag,children,wide=false,cls=''){
  return <Dialog key={panel} {...{title,tag,wide,cls,close}}>{children}{note&&<div className="inNote" role="status">{note}</div>}{haunting}</Dialog>
 }
 const soundNav=<><button onClick={()=>menu('jukebox')} aria-label="Jukebox" className={'navBtn '+(playing?'chosen':'')}>{playing?<AudioLines/>:<Music2/>}<span>Jukebox</span></button>
 <button className="round" aria-label="Settings" title="Settings" onClick={()=>menu('settings')}><Settings/></button></>
 const hunterLine=(h,click)=> <button className="item hunterLine" onClick={click}>{portrait(h.avatar,h.frame)}<div><strong>{h.name}</strong><p>{roles[h.role][1]} · 15 cards</p></div><span>Edit</span></button>
 return <main ref={board} className={'scene '+(home?'home ':'hunt ')+(!pref.motion?'still ':'')+(chooseTargets?'aim ':'')+(held>=0?'dragging ':'')} onPointerMove={e=>{
  if(!pref.motion||e.pointerType!=='mouse'||panel||drag.current)return
  e.currentTarget.style.setProperty('--mx',(e.clientX/innerWidth-.5)*-13+'px')
  e.currentTarget.style.setProperty('--my',(e.clientY/innerHeight-.5)*-10+'px')
 }}>
  <div className="world"/><div className="aura"/><div className="dust">{Array.from({length:42},(_,i)=><i key={i} style={{left:(i*71%101)+'%',top:(i*37%99)+'%',animationDelay:-(i*7%13)+'s',animationDuration:8+i%8+'s'}}/>)}</div>
  {home?<><header className="startBar"><div className="studio"><Castle/> Camelot Studios</div><nav>{soundNav}</nav></header>
    <section className="start">
      <div className="sunline"><i/>{seal()}<i/></div>
      <h1>The Veil</h1>
      <p>A cooperative paranormal card game</p>
      <div className="playMenu">
       {local.current?.started&&local.current.win===null&&<button className="resume" onClick={()=>{if(co)disconnect();setHome(false);receive(view(local.current,'solo'),true)}}><Hourglass/> Continue · {sites[local.current.site].name}</button>}
       <button className="goldPlay" onClick={launch}><span>{corner()}<Play fill="currentColor"/>Play Game</span></button>
       <div className="duo"><button onClick={()=>menu('join')}><Users/>Join Room</button><button onClick={()=>editProfile()}><UserRound/>My Hunter</button></div>
       <button className="guideLink" onClick={()=>menu('guide')}><BookOpen/>How to play</button>
      </div>
    </section>
   </>:<>
    <header><button className="brand" aria-label="Game menu" onClick={()=>menu('settings')}>{seal()}<span>The Veil</span></button>
    <nav><button onClick={()=>menu(co?'party':'guide')} className="navBtn" aria-label={co?'Party':'How to play'}>{co?<Users/>:<HelpCircle/>}<span>{co?session.code:'Guide'}</span></button>{soundNav}</nav></header>
    <div className="location"><div className="roundNum"><i/>Round {g.round} / {MAX}<i/></div>
    <h1>{property.name}</h1>
    <button onClick={()=>menu(end?'end':'journal')} className="objective">{end?'Read case report':done?'Ritual in '+rooms[way]:signs+'/3 signs  ·  '+clueText+'  ·  '+(confirmLair?'Confirm with a tool':g.clue?'Anchor found':'Find the anchor')}</button></div>
    <div className="floors">{property.floors.map((t,i)=><button className={floor===i?'chosen':''} key={i} onClick={()=>{setFloor(i);setNote('');peek(-1)}} aria-pressed={floor===i}>{g.evidence[i]?<Check/>:here>=0&&floorOf(here)===i?<MapPin/>:<Layers/>}{t}{needed(g)>1&&!g.evidence[i]&&<b>{floorHits(g,i)}/2</b>}</button>)}</div>
    <section className="rooms" aria-label="Explore rooms">{[floor*3,floor*3+1,floor*3+2].map(i=>{
      const solved=g.records[i].found,located=i===way,possible=g.possible.includes(i),occupants=g.players.filter(x=>x.room===i)
      const Icon=located?Flame:!possible?Check:ScanSearch
      return <button key={i} aria-label={rooms[i]+', '+roomRead(i)+(here===i?', current room':'')} className={'tile '+(solved?'solved ':'')+(located?'haunted ':'')+(here===i?'present ':'')+(over===i?'target ':'')+(chooseTargets&&!valid(g,p,p.hand[active],i)?'ok':'')} data-room={i} onPointerMove={tilt} onPointerLeave={untilt} onClick={()=>selected>=0?play(selected,i):showRoom(i)}>
        <div className="locationCard"><div className="roomArt"><i style={artAt(property.art,i)}/></div><i className="foil"/>{corner()}
        <div className="emblem"><Icon/></div>
        <div className="occupants">{occupants.map(v=><span key={v.id} title={v.name}>{portrait(v.avatar,v.frame)}</span>)}</div>
        <div className="roomLabel"><h2>{rooms[i]}</h2><span className="roomState">{located?'Spirit here':possible?'Possible lair':'Lair ruled out'}</span><span className="visit">{chooseTargets?(valid(g,p,p.hand[active],i)?'Unavailable':forecast(p.hand[active],i)):here===i?'You are here':roomRead(i)}</span></div></div>
      </button>})}</section>
    <button className="side deck" aria-label="Inspect deck" onClick={()=>menu('deck')}><div className="stack"/><span>Deck <b>{p.pile}</b></span></button>
    <button className={'side journal '+(done?'litBook':'')} aria-label="Evidence journal" onClick={()=>menu('journal')}><img src="/journal.webp" alt="" draggable="false"/><span>Journal <b>{signs}/3</b></span></button>
    <div className="hint"><i/>{chooseTargets&&held<0?<button onClick={()=>select(-1)}>{prompt} <X size={16}/></button>:<button onClick={()=>menu(end?'end':canRite?'ritual':done?'journal':'guide')}>{prompt}</button>}<i/></div>

  <section className="hand" aria-label="Your hand">{p.hand.map((c,i)=>{
    const offset=i-(p.hand.length-1)/2;
    return <button key={g.round+'-'+i+'-'+c} aria-label={cards[c][0]+', '+cost(p.role,c)+(cost(p.role,c)===1?' action':' actions')} style={{'--n':offset,'--abs':offset*offset,'--index':i}} className={'held '+(held===i?'drag ':'')+(selected===i?'selected ':'')+(p.ready||p.ap<cost(p.role,c)?'tired':'')} onMouseEnter={()=>peek(i)} onMouseLeave={()=>peek(-1)} onPointerDown={e=>down(e,i)} onPointerMove={move} onPointerUp={up} onPointerCancel={e=>up(e,true)} onLostPointerCapture={e=>up(e,true)} onPointerLeave={untilt} onClick={e=>{if(e.detail===0)examine(i)}} onContextMenu={e=>e.preventDefault()}>{card(c,p.role)}</button>
  })}</section>
    <button className="profile" aria-label="Investigator and resolve" onClick={()=>menu('role')}>
    <div className="cameo">{portrait(p.avatar,p.frame)}{p.ward&&<Shield className="shield"/>}</div>
    <div><h3>{p.name}</h3><small>{g.shaken?'Shaken':roleData[1]}</small>
    <div className="hearts" aria-label={g.health+' of 5 resolve'}>{[1,2,3,4,5].map(v=><Heart key={v} className={v<=g.health?'full':''}/>)}</div></div>
    </button>
  <section className="turn"><button className="energy" aria-label={p.ap+(p.ap===1?' action left':' actions left')} onClick={()=>menu('guide')}>{jewels(p.ap)}<span>{p.ap} {p.ap===1?'Action':'Actions'}</span></button>
   <button disabled={loading} className={'endTurn '+(!playable||canRite?'urgent':'')} onClick={ready}><span>{corner()}{canRite?<Flame/>:<Hourglass/>}{actionText}</span></button>
  </section>
    <button className="where" onClick={()=>menu(co?'party':'map')}><MapPin/>{offline?'Reconnecting…':here<0?(co?'Party · '+g.players.length:'Room map'):targetText}{co&&<b>{g.players.filter(v=>v.ready).length}/{g.players.length} ready</b>}</button>
    {current>=0&&p.hand[current]!=null&&held<0&&!panel&&!note&&<div className="explain">{effect(p.role,p.hand[current])}</div>}
  </>}
  {!panel&&note&&<aside className={'toast '+(injury?'bad':'')} role="status">{note}</aside>}
  {!panel&&haunting}
  <audio ref={audio} preload="none" onPlaying={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>{const i=pref.repeat?pref.song:(pref.song+1)%3;change({song:i});const a=audio.current;a.src='/'+tracks[i][0]+'.mp3';a.play().catch(()=>setPlaying(false))}}/>
  <audio ref={sting} src="/sting.mp3" preload="auto"/>
  {panel==='jukebox'&&dialog('Jukebox','The Veil  ·  Original score',<Jukebox {...{audio,playing,setPlaying,pref,change,toast}}/>)}
  {panel==='settings'&&dialog('Settings','The Veil',<>
   <div className="switches">{[['scares','Jump scares','Private apparitions on tool misses, attacks and risky plays.'],['sound','Sound effects','Card sounds and apparition effects.'],['motion','Motion','Card tilt, drifting embers and table movement.']].map(([k,t,d])=><label className="item" key={k}><span><strong>{t}</strong><p>{d}</p></span><input type="checkbox" checked={pref[k]} onChange={()=>change({[k]:!pref[k]})}/></label>)}</div>
   <div className="buttons"><button onClick={()=>menu('guide')}>How to play</button><button onClick={()=>menu('jukebox')}>Jukebox</button></div>
   {!home&&!co&&<button className="secondary" onClick={()=>{close();setHome(true)}}>Title screen</button>}
   {host&&!home&&<button className="primary" onClick={()=>{pickSite(g.site);menu('reset')}}>New investigation</button>}
   {co&&<button className="secondary" onClick={()=>menu('leave')}>Leave room</button>}
   <small className="maker">Camelot Studios · v0.2.0</small>
  </>)}
  {(panel==='choose'||panel==='reset')&&dialog('Choose a location',co&&!home?'Host · New assignment':'New investigation',<>
   <Choices site={site} pick={s=>{pickSite(s);setReplace(false)}}/>
   <h3>{sites[site].name}</h3><p>{sites[site].story}</p>
   <small>3 floors · 9 rooms · 8 rounds</small>
   <p>Collect a sign on each floor. Get a reading in the spirit’s room to perform the ritual. Tool matches change every case.</p>
   {(!co||home)&&hunterLine(profile,()=>editProfile(panel))}
   {replace&&<p role="status">Starting solo will replace your current solo case.</p>}
   {co&&!home?<><p>Starting over replaces this case for everyone.</p><button disabled={loading} className="primary" onClick={start}>Start new case</button></>:<div className="buttons"><button disabled={loading} className="primary" onClick={start}>{replace?'Replace solo case':'Play solo'}</button><button disabled={loading} onClick={()=>party('create')}>Host co-op</button></div>}
  </>,true,'setup')}
  {panel==='hunter'&&dialog('My hunter','Saved on this device',<>
   <div className="identity"><div className="avatar" style={{color:colors[draft.frame]}}>{portrait(draft.avatar,draft.frame)}</div>
    <label className="field">Hunter name<input value={draft.name} maxLength={20} onChange={e=>edit({...draft,name:e.target.value})}/></label></div>
   <div className="avatars">{Array.from({length:14},(_,i)=><button key={i} aria-label={'Portrait '+(i+1)} aria-pressed={i===draft.avatar} className={i===draft.avatar?'chosen':''} onClick={()=>edit({...draft,avatar:i})}>{portrait(i,draft.frame)}</button>)}</div>
   <div className="frames">Frame {colors.map((v,i)=><button key={i} aria-label={['Gold','Jade','Violet','Crimson','Blue'][i]+' frame'} aria-pressed={draft.frame===i} onClick={()=>edit({...draft,frame:i})} style={{background:v}}>{draft.frame===i&&<Check/>}</button>)}</div>
   <small>Specialty</small>
   <div className="roles">{roles.map(([n,t],i)=><button key={n} onClick={()=>edit({...draft,role:i})} className={draft.role===i?'chosen':''}>{t.slice(4)}</button>)}</div>
   <p>{roles[draft.role][2]}</p>
   <div className="buttons"><button onClick={()=>menu('build')}>Edit deck · {draft.deck.reduce((a,b)=>a+b,0)}/15</button><button className="primary" onClick={commit}>Save hunter</button></div>
  </>,true)}
  {panel==='build'&&dialog('Build your deck','My hunter · '+draft.deck.reduce((a,b)=>a+b,0)+' / 15 cards',<>
   <p>Keep one of each investigation tool and at least one Blood Ward. Add up to three copies of any card. Your hand is drawn from this deck.</p>
   {cards.map(([t],c)=><div className="item buildRow" key={c}>{objectImg(c)}<div><strong>{t} · {cost(draft.role,c)} AP</strong><p>{effect(draft.role,c)}</p></div>
    <div className="counter">{[-1,1].map(v=><React.Fragment key={v}>{v===1&&<b>{draft.deck[c]}</b>}<button aria-label={(v===1?'Add ':'Remove ')+t} disabled={v===1?(draft.deck[c]>=3||draft.deck.reduce((a,b)=>a+b,0)>=15):draft.deck[c]<=Number(isTool(c)||c===3)} onClick={()=>edit({...draft,deck:draft.deck.map((x,i)=>i===c?x+v:x)})}>{v===1?<Plus/>:<Minus/>}</button></React.Fragment>)}</div></div>)}
   <div className="buttons dock"><button onClick={()=>edit({...draft,deck:[...starter]})}>Starter deck</button><button className="primary" onClick={()=>menu('hunter')}>Done · {draft.deck.reduce((a,b)=>a+b,0)}/15</button></div>
  </>,true)}
  {panel==='guide'&&dialog('How to play','Field guide · 1–5 hunters',<>
   <p>You have eight rounds to find a spirit, identify it and settle the haunting. You don’t need to search every room.</p>
   <div className="rules">
   <div><Map/><p><strong>Pick a floor.</strong> Each has its own sign. A room can hold evidence even when the spirit is elsewhere. Tap to enter, or drag a card there to move and play together. The first move each round is free. Extra moves cost one action.</p></div>
   <div><Hand/><p><strong>Try a tool.</strong> Tap to inspect its effect. The tools that work in each room change with every case. A success gives a reading and narrows the hiding places. Get one reading per floor in solo or two in different rooms per floor in co-op.</p></div>
   <div><Shield/><p><strong>Mind the cost.</strong> A miss spends the card and its actions. An unprotected miss triggers a personal scare and shakes the party. Every second unprotected miss across the team costs one shared heart. A ward blocks the consequences of one miss or attack. Provoke bypasses protection. Disable jump scares in Settings without changing the costs.</p></div>
   <div><Hourglass/><p><strong>End your turn.</strong> Everyone can split up and play at once. When all hunters end their turns, draw five new cards and refill three actions each. A spirit attack costs one heart per round unless its target is protected. Attacks begin after round two, or after round one with three or more hunters.</p></div>
   <div><BookOpen/><p><strong>Follow the journal.</strong> Compare signs with spirit records, read the anchor clue and get a reading in the spirit’s room. Return there for the ritual. Choose the spirit, its object and the rite. A wrong ritual costs two hearts. At zero hearts or after round eight, the case ends.</p></div>
   </div><button className="primary" onClick={close}>Understood</button>
  </>,true)}
  {panel==='last'&&dialog(g.round===MAX?'End the final round?':'Start without guests?',co?'Co-op':'Midnight',<>
  <p>{g.round===MAX?'When everyone ends this round, the investigation will fail.':'Entering, playing or ending your turn closes the room to new hunters.'}</p>
  <div className="buttons"><button onClick={close}>Cancel</button><button className="primary" onClick={()=>{close();send({type:'ready'})}}>End turn</button></div></>)}
  {panel==='role'&&dialog(p.name,'Resolve · '+g.health+' / 5',<>
   <div className="item">{portrait(p.avatar,p.frame)}<div><strong>{roleData[1]}</strong><p>{roleData[2]}</p></div></div>
   <p>{p.ward?'Your ward will stop one tool scare or attack.':'No active ward.'} {g.shaken?'The party is shaken. The next unprotected miss by anyone costs a heart.':'Nerves are steady.'}</p>
   {!g.started&&<><small>Change role before entering</small>{roles.map(([n,t,d],i)=><button className={'item '+(i===p.role?'chosen':'')} disabled={i===p.role||g.players.some(v=>v.role===i)} key={i} onClick={()=>{send({type:'role',role:i,name:p.name});close()}}><div><strong>{t}</strong><p>{d}</p></div></button>)}</>}
   <button className="secondary" onClick={()=>menu(co?'party':'guide')}>{co?'View party':'How to play'}</button>
  </>)}
  {panel==='join'&&dialog('Join a room','Co-op · Up to five hunters',<>
   <p>Enter the host’s six-character code before anyone enters a room. If your role is taken, you’ll get an available specialty.</p>
   {hunterLine(profile,()=>editProfile('join'))}
   <form className="codeInput" onSubmit={e=>{e.preventDefault();party('join')}}><input value={code} aria-label="Room code" placeholder="ROOM CODE" maxLength={6} onChange={e=>setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,''))}/><button className="secondary" disabled={loading||code.length!==6}>Join room</button></form>
   <button className="primary" onClick={launch}>Host a new game</button>
  </>)}
  {panel==='party'&&dialog('Your party',property.name,<>
   <div className="roomCode"><small>Room code</small><h2>{session.code}</h2><button aria-label="Copy room code" onClick={async()=>{try{await navigator.clipboard.writeText(session.code);toast('Room code copied.')}catch{toast('Room code · '+session.code)}}}><Copy size={20}/></button></div>
   <p>{g.started?'Play together or split up. Everyone shares the journal.':'Share the code and wait for everyone before entering a room. The first move, card or ended turn locks the party.'}</p>
   {g.players.map((v,i)=><div className="item" key={v.id}>{portrait(v.avatar,v.frame)}<div><strong>{v.name}{v===p?' · You':''}{!i?' · Host':''}</strong><p>{roles[v.role][1]} · {rooms[v.room]||'Outside'} · {v.ready?'Ready':v.ap+' AP'}</p></div>{host&&v!==p&&<button aria-label={'Remove '+v.name} onClick={()=>{if(confirm('Remove '+v.name+'?'))send({type:'remove',target:v.id})}}><X/></button>}</div>)}
   <div className="buttons"><button onClick={()=>menu('role')}>My role</button><button onClick={()=>menu('map')}>Room map</button><button onClick={()=>menu('leave')}>Leave</button></div>
   <button className="primary" onClick={close}>Return to case</button>
  </>)}
  {panel==='leave'&&dialog('Leave the room?','Co-op',<>
   <p>Once a case begins, you cannot rejoin after leaving. {host&&g.players.length>1?'The next hunter becomes host.':''}</p>
   <div className="buttons"><button onClick={close}>Stay</button><button className="primary" onClick={()=>offline?disconnect():send({type:'leave'})}>Leave room</button></div>
  </>)}
  {panel==='card'&&cardId!=null&&dialog(null,null,<>
    <button className={'magnify '+(flip?'flipped':'')} aria-label="Turn card over" onPointerMove={tilt} onPointerLeave={untilt} onClick={()=>{setFlip(!flip);sfx('tap',pref.sound)}}>{card(cardId,p.role,true)}</button>
    <div className="inspectText">
    <button className="flipBtn" onClick={()=>setFlip(!flip)}><RotateCcw size={17}/> Flip card</button>
    <p className="flavor">{isTool(cardId)?'A match gives a floor reading. A miss costs the card and actions, and triggers a scare unless warded.':cardId===8?'This bypasses wards, even if you’re protected.':'This card works in every room.'}</p>
    {p.ready||end?<p>{end?'Case closed.':'Resume your turn to play.'}</p>:<>
    <small>{property.floors[floor]} · {p.ap} actions left</small>
    <div className="dest">{rooms.map((t,r)=>floorOf(r)===floor?<button key={r} disabled={!!valid(g,p,cardId,r)} onClick={()=>play(look,r)}><strong>{t}{r===here?' · Here':''}</strong><span>{forecast(cardId,r)}</span></button>:null)}</div>
    <button className="selectBtn" onClick={()=>{select(look);close()}}>Choose another floor</button>
    </>}</div></>,false,'inspect')}
  {panel==='room'&&dialog(rooms[room],property.floors[floorOf(room)]+' · '+roomRead(room),<>
    <div className="largeRoom"><i style={artAt(property.art,room)}/></div>
    <p>{property.flavor[room]}</p>
    <strong>{way===room?'Spirit located here':g.possible.includes(room)?'Possible hiding place':'Spirit elsewhere'}</strong>
    <p>{g.records[room].found?'Reading by '+g.records[room].found.by+' using '+cards[g.records[room].found.card][0]+'.':g.records[room].tried.length?'Failed here · '+g.records[room].tried.map(c=>cards[c][0]).join(', '):way===room?'Play a tool here to confirm the haunting.':'Try an investigation tool to gather a reading for this floor.'}</p>
    {here!==room?<button className="primary" disabled={end||p.ready||loading||p.ap<distance(p,room)} onClick={()=>send({type:'move',room})}>{moveText(room)}</button>:canRite?<button className="primary" onClick={()=>menu('ritual')}>Begin ritual</button>:<button className="primary" onClick={close}>Return to hand</button>}
    <button className="secondary" onClick={()=>menu('map')}>All rooms</button>
  </>)}
  {panel==='map'&&dialog('Room map',property.name,<>
   <p>A crossed-off hiding place can still hold a sign. Choose a room to inspect it.</p>
   {property.floors.map((t,f)=><React.Fragment key={t}><small>{t} · {g.evidence[f]?.sign||floorHits(g,f)+' / '+needed(g)+' readings'}</small>
    {rooms.map((n,i)=>floorOf(i)===f?<button key={i} className={'item '+(i===here?'chosen':'')} onClick={()=>{setFloor(f);showRoom(i)}}><i className="object" style={artAt(property.art,i)}/><div><strong>{n} · {way===i?'Spirit here':g.possible.includes(i)?'Possible':'Ruled out'}</strong>
    <p>{roomRead(i)} {g.players.filter(v=>v.room===i).map(v=>' · '+v.name).join('')}</p></div></button>:null)}</React.Fragment>)}
  </>,true)}
  {panel==='deck'&&dialog('Hunter deck',p.pile+' to draw · '+p.used+' discarded',<>
   <p>Draw five each round. A tool gives a floor reading and its listed effect on a match. The numbers below show the full deck.</p>
   <div className="catalog">{cards.map(([n],i)=>p.deck[i]?<div className="item" key={n}>{objectImg(i)}<div><strong>{n} × {p.deck[i]}</strong><p>{cost(p.role,i)} AP · {effect(p.role,i)}</p></div></div>:null)}</div>
  </>,true)}
  {panel==='journal'&&dialog('Evidence journal',property.name,<>
   <h3>{clueText}</h3>
   <p>{way>=0?g.records[way].found?'Spirit confirmed here.':'Get a reading here to confirm the haunting before the ritual.':g.possible.map(i=>rooms[i]).join(' · ')}</p>
   {property.floors.map((t,i)=><button className="item" key={t} onClick={()=>{setFloor(i);close()}}><i className="object" style={artAt(property.art,g.evidence[i]?.room??i*3)}/><div><strong>{t} · {g.evidence[i]?.sign||floorHits(g,i)+' / '+needed(g)+' readings'}</strong><p>{g.evidence[i]?.story||(floorHits(g,i)===0&&needed(g)>1?'Search two different rooms on this floor.':'Get a reading in a new room on this floor.')}</p></div></button>)}
   <p><strong>Anchor</strong> · {g.clue||'Finish all three signs or uncover a clue with a successful Recorder or Skeleton Key.'}</p>
   {end?<button className="primary" onClick={()=>menu('end')}>Case report</button>:done?canRite?<button className="primary" onClick={()=>menu('ritual')}>Perform ritual</button>:<button className="primary" disabled={p.ready||distance(p,way)>p.ap} onClick={()=>{if(here!==way)send({type:'move',room:way});else close()}}>{p.ready?'Resume your turn first':distance(p,way)>p.ap?'End turn for a free move':'Enter '+rooms[way]+' · '+distance(p,way)+' AP'}</button>:<button className="secondary" onClick={()=>menu('map')}>Explore rooms</button>}
   <details><summary>Spirit records</summary>{spirits.map((s,i)=><div className="item" key={i}>{ghostPic(i)}<div><strong>{s[0]}</strong><p>{s.slice(1,4).join(' · ')} · {i%2?'Exorcism':'Closure'}</p></div></div>)}</details>
   <details><summary>Failed tools by room</summary>{!g.records.some(x=>x.tried.length)&&<p>No failed attempts yet.</p>}{g.records.map((x,i)=>x.tried.length?<p key={i}>{rooms[i]} · {x.tried.map(c=>cards[c][0]).join(', ')}</p>:null)}</details>
   <details><summary>Investigation log</summary>{!g.history.length&&<p>The house is quiet.</p>}{g.history.map((x,i)=><p key={i}>Round {x.round} · {x.message}{x.excluded?.length?' · Ruled out '+x.excluded.map(v=>rooms[v]).join(', '):''}</p>)}</details>
  </>,true)}
  {panel==='ritual'&&canRite&&dialog('Perform the ritual',rooms[here]+' · '+g.health+' resolve',<>
   <h3>{g.evidence.map(x=>x.sign).join(' · ')}</h3>
   <p>{g.clue}</p><small>Match the spirit to your signs</small>
   <div className="catalog">{spirits.map((s,i)=><button className={'item '+(guess===i?'chosen':'')} key={i} onClick={()=>choose(i)}>{ghostPic(i)}<div><strong>{s[0]}</strong><p>{s.slice(1,4).join(' · ')}</p><p>{i%2?'Requires exorcism':'Needs closure'}</p></div></button>)}</div>
   <small>Identify its anchor</small>
   <div className="buttons relics">{relics.map(([t,c],i)=><button key={i} className={anchor===i?'chosen':''} onClick={()=>bind(i)}>{objectImg(c)}{t}</button>)}</div>
   <div className="buttons"><button className={rite==='peace'?'chosen':''} onClick={()=>decide('peace')}>Offer closure</button><button className={rite==='banish'?'chosen':''} onClick={()=>decide('banish')}>Exorcise</button></div>
   <p>A failed ritual costs two resolve.</p>
   <button className="primary" disabled={loading||guess<0||anchor<0||!rite} onClick={()=>send({type:'ritual',ghost:guess,anchor,rite})}>Perform ritual</button>
  </>,true)}
  {panel==='end'&&end&&dialog(g.win?(g.ghost%2?'Spirit exorcised':'Spirit at peace'):'The veil closes','Case report · Round '+g.round,<>
   <div className="finalGhost">{ghostPic(g.ghost)}</div><h3>{spirits[g.ghost][0]} · {rooms[g.lair]}</h3>
   <p>{spirits[g.ghost][5]}</p><p>{g.message} Anchor · {relics[g.anchor][0]}.</p>
   <div className="buttons"><button onClick={()=>menu('journal')}>Review journal</button>{host?<button className="primary" onClick={launch}>New case</button>:<button onClick={()=>menu('leave')}>Leave party</button>}</div>
   {!co&&<button className="secondary" onClick={()=>{close();setHome(true)}}>Title screen</button>}
  </>)}
 </main>
}
