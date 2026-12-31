import { createServer } from 'node:http'
import { createReadStream, statSync } from 'node:fs'
import { extname, join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { table } from './lib/table.js'
const root=join(dirname(fileURLToPath(import.meta.url)),'public')
const sessions=new Map()
export const db={
 expire(cutoff){for(const [k,v] of sessions)if(v.updated<cutoff)sessions.delete(k)},
 create(code,data){
  if(sessions.size>=1500)throw Error('Too many active rooms. Try again later.')
  if(sessions.has(code))return 0
  sessions.set(code,{revision:1,updated:Date.now(),data});return 1
 },
 read(code){return sessions.get(code)},
 update(code,data,revision){
  if(sessions.get(code)?.revision!==revision)return 0
  sessions.set(code,{data,updated:Date.now(),revision:revision+1});return 1
 }
}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.woff':'font/woff','.txt':'text/plain','.webp':'image/webp','.svg':'image/svg+xml','.mp3':'audio/mpeg'}
export const handle=async(req,res)=>{
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Content-Security-Policy',"default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; frame-ancestors 'self'; base-uri 'none'; object-src 'none'")
 const reply=(status,body)=>{res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'});res.end(JSON.stringify(body))}
 const path=req.url.split('?')[0]
 if(path==='/health')return reply(200,{ok:true})
 if(path==='/api/table'&&req.method==='POST'){
  if(!req.headers['content-type']?.startsWith('application/json')||req.headers['sec-fetch-site']==='cross-site')return reply(400,{error:'Invalid room request.'})
  let text=''
  try{
   for await(const data of req){text+=data;if(text.length>3500)return reply(413,{error:'Request too large.'})}
   return reply(200,await table(JSON.parse(text),db))
  }catch(err){return reply(400,{error:err instanceof SyntaxError?'Invalid request.':err.message})}
 }
 const name=path==='/'?'/index.html':path
 if(!['GET','HEAD'].includes(req.method)||!(/^\/(fonts\/)?[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(name)||/^\/scenes\/(manor|hospital|tower)-[0-8]\.webp$/.test(name))||!mime[extname(name)])return reply(404,{error:'Not found.'})
 const file=join(root,name)
 const info=statSync(file,{throwIfNoEntry:false})
 if(!info?.isFile())return reply(404,{error:'Not found.'})
 let start=0,end=info.size-1
 let status=200
 if(req.headers.range){
  const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range)
  if(!m||+m[1]>=info.size||(m[2]&&+m[2]<+m[1])){res.writeHead(416,{'Content-Range':'bytes */'+info.size});res.end();return}
  start=+m[1];if(m[2])end=Math.min(+m[2],end)
  res.setHeader('Content-Range','bytes '+start+'-'+end+'/'+info.size);status=206
 }
 res.writeHead(status,{'Content-Type':mime[extname(file)],'Accept-Ranges':'bytes','Content-Length':end-start+1,'Cache-Control':'no-cache'})
 if(req.method==='HEAD')return res.end()
 createReadStream(file,{start,end}).on('error',()=>res.destroy()).pipe(res)
}
if(process.argv[1]===fileURLToPath(import.meta.url)){
 const port=Number(process.env.PORT||3000)
 createServer(handle).listen(port,'0.0.0.0',()=>console.log('The Veil is listening on port '+port))
}
