const {createServer}=require('node:http'),fs=require('node:fs'),C=require('./dist/core.js'),crypto=require('node:crypto'),{promisify}=require('node:util')
const E=process.env,port=Number(E.PORT||3000),origin=E.ORIGIN||'http://localhost:'+port
const github=!!(E.GITHUB_ID&&E.GITHUB_SECRET),ai=!!E.OLLAMA_MODEL
const token=()=>crypto.randomBytes(32).toString('hex'),sha=s=>crypto.createHash('sha256').update(s).digest('hex')
const cookie=(k,v,age=86400)=>k+'='+v+'; HttpOnly; SameSite=Lax; Path=/; Max-Age='+age+(origin.startsWith('https:')?'; Secure':'')
let sql
const check=C.check,streams=new Set()
async function init(){
 if(E.MYSQL_URL){
 const db=require('mysql2/promise').createPool(E.MYSQL_URL)
 sql=async(s,args=[])=>{let [r]=await db.execute(s,args);return Array.isArray(r)?r:{changes:r.affectedRows}}
 }else{
 const db=new (require('node:sqlite').DatabaseSync)(E.DB_FILE||'tenora.sqlite')
 sql=async(s,args=[])=>db.prepare(s)[s.startsWith('SELECT')?'all':'run'](...args)
 }
 await sql('CREATE TABLE IF NOT EXISTS accounts (email VARCHAR(150) PRIMARY KEY, secret VARCHAR(250) NOT NULL)')
 await sql('CREATE TABLE IF NOT EXISTS sessions (id VARCHAR(64) PRIMARY KEY, email VARCHAR(150), expires BIGINT)')
 await sql('CREATE TABLE IF NOT EXISTS spaces (id BIGINT PRIMARY KEY, rev INT, payload LONGTEXT)')
}
const hash=async(p,s)=>(await promisify(crypto.scrypt)(p,s,64)).toString('hex')
async function add(name,email){
 const w=C.workspace(name,email);w.id=crypto.randomInt(1,2**47)
 await sql('INSERT INTO spaces VALUES (?,?,?)',[w.id,0,JSON.stringify(w)]);return w.id
}
async function get(id){
 check(Number.isSafeInteger(id))
 const [row]=await sql('SELECT payload FROM spaces WHERE id=?',[id])
 check(row,'Access denied');return JSON.parse(row.payload)
}
async function commit(w,a,user){
 const text=C.apply(w,user,a)
 if(a.source==='webhook')w.events[0].by='Payment webhook'
 const r=await sql('UPDATE spaces SET rev=?,payload=? WHERE id=? AND rev=?',[w.rev,JSON.stringify(w),w.id,a.rev])
 check(r.changes,'Another user saved changes. Refresh and retry.')
 for(const stream of streams)if(w.members.some(m=>m.email===stream.email))stream.write('data: refresh\n\n')
 return text
}
async function assistant(w,q){
 const options={revenue_summary:'revenue summary',top_customer:'top customer',overdue_invoices:'overdue',unpaid_invoices:'unpaid'}
 const r=await fetch((E.OLLAMA_URL||'http://localhost:11434')+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(30000),body:JSON.stringify({model:E.OLLAMA_MODEL,stream:false,messages:[{role:'user',content:C.str(q)}],tools:Object.keys(options).map(name=>({type:'function',function:{name,description:name.replaceAll('_',' '),parameters:{type:'object',properties:{}}}}))})})
 check(r.ok,'Local model unavailable')
 const fn=(await r.json()).message.tool_calls?.[0]?.function?.name
 return C.answer(w,Object.hasOwn(options,fn)?options[fn]:q)
}
const attempts=new Map()
async function handle(req,res){
 const url=new URL(req.url,origin),path=url.pathname,post=req.method==='POST'
 res.setHeader('Cache-Control','no-store')
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Content-Security-Policy',"default-src 'self'; style-src 'self' 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'")
 const send=x=>{res.setHeader('Content-Type','application/json');res.end(JSON.stringify(x))}
 if(!path.startsWith('/api/')){
 const file=path==='/'?'index.html':path.slice(1)
 if(!['index.html','style.css','dm.woff2','core.js','app.js','lucide.min.js'].includes(file)){res.writeHead(404);return res.end()}
 res.setHeader('Content-Type',({html:'text/html',css:'text/css',js:'application/javascript',woff2:'font/woff2'})[file.split('.').pop()])
 return res.end(file==='index.html'?fs.readFileSync(__dirname+'/dist/index.html','utf8').replace('<html ','<html data-server '):fs.readFileSync(__dirname+'/dist/'+file))
 }
 let raw='',a={}
 if(post){
 for await(const b of req){raw+=b;check(raw.length<=16000)}
 if(path==='/api/webhook'){
 check(E.WEBHOOK_SECRET,'Webhook disabled')
 const mac=crypto.createHmac('sha256',E.WEBHOOK_SECRET).update(raw).digest('hex')
 const sig=req.headers['x-signature']||''
 check(/^[0-9a-f]{64}$/.test(sig)&&crypto.timingSafeEqual(Buffer.from(mac),Buffer.from(sig)),'Invalid signature')
 const {space,id,timestamp}=JSON.parse(raw);check(Math.abs(Date.now()-timestamp)<300000,'Expired')
 const w=await get(space),b=w.bills.find(i=>i.id===id);check(b)
 if(b.paid)return send({duplicate:true})
 return send({text:await commit(w,{type:'pay',id,rev:w.rev,source:'webhook'},w.members.find(m=>m.role==='Admin').email)})
 }
 check(req.headers.origin===origin&&req.headers['content-type']?.startsWith('application/json'),'Origin mismatch')
 a=JSON.parse(raw)
 }
 const cookies=Object.fromEntries((req.headers.cookie||'').split('; ').map(s=>s.split('=')))
 const [session]=await sql('SELECT email FROM sessions WHERE id=? AND expires>?',[sha(cookies.tenora||''),Date.now()])
 const user=session?.email
 async function auth(mail){
 const id=token();await sql('INSERT INTO sessions VALUES (?,?,?)',[sha(id),mail,Date.now()+86400000])
 res.setHeader('Set-Cookie',cookie('tenora',id))
 }
 if(path==='/api/live'){
 res.writeHead(200,{'Content-Type':'text/event-stream'});res.write(': ready\n\n')
 const timer=setInterval(()=>res.write(': ping\n\n'),20000)
 res.email=user;streams.add(res);res.on('close',()=>{clearInterval(timer);streams.delete(res)});return
 }
 if(path==='/api/state'){
 const spaces=user?(await sql('SELECT payload FROM spaces')).map(x=>JSON.parse(x.payload)).filter(w=>w.members.some(m=>m.email===user)):[]
 return send({spaces,user:user||null,oauth:github,ai})
 }
 if(github&&path==='/api/oauth'){
 const state=token()
 res.setHeader('Set-Cookie',cookie('oauth',state,600))
 res.writeHead(302,{Location:'https://github.com/login/oauth/authorize?'+new URLSearchParams({client_id:E.GITHUB_ID,redirect_uri:origin+'/api/callback',scope:'user:email',state})});return res.end()
 }
 if(github&&path==='/api/callback'){
 check(cookies.oauth&&cookies.oauth===url.searchParams.get('state'))
 const t=await fetch('https://github.com/login/oauth/access_token',{method:'POST',headers:{Accept:'application/json'},body:new URLSearchParams({client_id:E.GITHUB_ID,client_secret:E.GITHUB_SECRET,code:url.searchParams.get('code'),redirect_uri:origin+'/api/callback'})}).then(r=>r.json())
 check(t.access_token)
 const list=await fetch('https://api.github.com/user/emails',{headers:{Authorization:'Bearer '+t.access_token,'User-Agent':'Tenora'}}).then(r=>r.json())
 const mail=C.email(list.find(x=>x.primary&&x.verified)?.email)
 await auth(mail);res.writeHead(302,{Location:'/'});return res.end()
 }
 check(post)
 if(['login','register'].includes(a.type)&&path==='/api/'+a.type){
 check(!github,'Use GitHub sign-in')
 const ip=req.socket.remoteAddress,now=Date.now(),tries=(attempts.get(ip)||[]).filter(t=>now-t<60000)
 check(tries.length<20,'Try again in a minute');attempts.set(ip,[...tries,now])
 const mail=C.email(a.email);check(typeof a.password==='string'&&a.password.length>=10&&a.password.length<=100)
 const [account]=await sql('SELECT secret FROM accounts WHERE email=?',[mail])
 let id
 if(a.type==='register'){
 check(!account,'Already registered');C.str(a.name)
 const salt=token();await sql('INSERT INTO accounts VALUES (?,?)',[mail,salt+':'+await hash(a.password,salt)])
 id=await add(a.name,mail)
 }else{
 const [salt,secret]=(account?.secret||':').split(':')
 check(account&&crypto.timingSafeEqual(Buffer.from(secret),Buffer.from(await hash(a.password,salt))),'Check credentials')
 }
 await auth(mail);return send({id})
 }
 check(user,'Sign in first')
 if(path==='/api/logout'){await sql('DELETE FROM sessions WHERE id=?',[sha(cookies.tenora)]);res.setHeader('Set-Cookie',cookie('tenora','',0));return send({})}
 if(path==='/api/company')return send({id:await add(a.name,user)})
 const w=await get(a.space);check(w.members.some(m=>m.email===user),'Access denied')
 if(path==='/api/ask'&&ai)return send({text:await assistant(w,a.q)})
 check(path==='/api/action')
 delete a.source;return send({text:await commit(w,a,user)})
}
init().then(()=>createServer((req,res)=>handle(req,res).catch(e=>{
 if(res.headersSent)return res.end()
 res.writeHead(400,{'Content-Type':'application/json'});res.end(JSON.stringify({error:e.code?'Request failed':String(e.message).slice(0,100)}))
})).listen(port,E.HOST||'127.0.0.1',()=>console.log(origin)))
