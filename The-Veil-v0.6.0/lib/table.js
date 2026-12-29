import { fresh, act, view, roles } from './game.js'
import {riteActions} from './rites.js'
const charset='ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const lifetime=12*3600*1000;
const newCode=()=>Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>charset[x%charset.length]).join('')
export async function table(input,db,retries=3){
  if(!input||typeof input!=='object')throw Error('A room action is required.');
  const {type,code,token,revision}=input;
  const name=String(input.name||'').trim().slice(0,20)||'Investigator';
  const role=Number.isInteger(input.role)&&roles[input.role]?input.role:0;
  const id=crypto.randomUUID();
  const cutoff=Date.now()-lifetime;
  if(type==='create'){
    await db.expire(cutoff);
    const pass=crypto.randomUUID(),game=fresh(id,{...input,name,role});
    for(let i=0;i<3;i++){
      const key=newCode();
      if(await db.create(key,JSON.stringify({game,keys:{[id]:pass}})))return {code:key,token:pass,id,revision:1,state:view(game,id)}
    }
    throw Error('Unable to open a room. Please try again.');
  }
  if(typeof code!=='string'||!/^[A-Z0-9]{6}$/.test(code))throw Error('Enter a six-character room code.');
  const row=await db.read(code);
  if(!row||row.updated<cutoff)throw Error('Room missing or expired. Check your code.');
  const {game,keys}=JSON.parse(row.data);
  if(game.schema!==3)throw Error("Room expired after the update. Create a new case.")
  const join=type==='join';
  const user=join?id:Object.keys(keys).find(k=>keys[k]===token);
  if(!user)throw Error('You are no longer in this party.');
  if(type==='poll')return revision===row.revision&&!game.ritual?{same:true}:{revision:row.revision,state:view(game,user)};
  // A ritual hand has its own ticket. Other helpers can act concurrently without invalidating it.
  const independent=riteActions.includes(type)&&game.ritual?.hands[user]?.ticket===input.ticket&&!!input.ticket
  if(!join&&!independent&&revision!==row.revision)return {stale:true,revision:row.revision,state:view(game,user)};
  if(join)keys[id]=crypto.randomUUID();
  const next=act(game,user,{...input,name,role});
  for(const k of Object.keys(keys))if(!next.players.some(p=>p.id===k))delete keys[k];
  const saved=await db.update(code,JSON.stringify({game:next,keys}),row.revision);
  if(!saved&&independent&&retries>0)return table(input,db,retries-1)
  if(!saved)throw Error('The table changed. Please try again.');
  if(type==='leave')return {left:true};
  return {code,token:keys[user],id:user,revision:row.revision+1,state:view(next,user)}
}
