const {spawn}=require('node:child_process'),assert=require('node:assert/strict'),crypto=require('node:crypto'),http=require('node:http')
const origin='http://127.0.0.1:3138',secret=crypto.randomBytes(24).toString('hex')
let child
const mock=http.createServer((req,res)=>res.end(JSON.stringify({message:{tool_calls:[{function:{name:'top_customer'}}]}})))
async function test(){
 mock.listen(3139,'127.0.0.1')
 child=spawn(process.execPath,['server.cjs'],{env:{...process.env,DB_FILE:':memory:',PORT:'3138',ORIGIN:origin,WEBHOOK_SECRET:secret,OLLAMA_URL:'http://127.0.0.1:3139',OLLAMA_MODEL:'test',GITHUB_ID:'',MYSQL_URL:process.env.TEST_MYSQL_URL||''}})
 child.stderr.pipe(process.stderr)
 await require('node:events').once(child.stdout,'data',{signal:AbortSignal.timeout(15000)})
 async function request(path,body,cookie='',ok=true,extra={}){
 const r=await fetch(origin+'/api/'+path,{headers:{origin,cookie,'Content-Type':'application/json',...extra},method:body?'POST':'GET',body:JSON.stringify(body)})
 const v=await r.json();assert.equal(r.ok,ok,JSON.stringify(v));return {...v,cookie:r.headers.get('set-cookie')?.split(';')[0]}
 }
 const email=crypto.randomUUID()+'@example.com',password=crypto.randomUUID()
 const a=await request('register',{type:'register',email,name:'Company',password})
 const bmail=crypto.randomUUID()+'@example.com'
 const b=await request('register',{type:'register',email:bmail,name:'Other',password})
 const space=a.id,act=(data,c=a.cookie,ok=true)=>request('action',{space,...data},c,ok)
 assert.equal((await request('state',undefined,b.cookie)).spaces.length,1)
 await act({type:'plan',plan:'Scale',rev:0},b.cookie,false)
 await act({type:'member',email:bmail,role:'Employee',rev:0})
 await act({type:'client',name:'Green',email:'test@example.com',rev:1},b.cookie)
 await act({type:'item',name:'Design',price:225,rev:2},b.cookie,false)
 await act({type:'item',name:'Design',price:225,rev:2})
 const bill={type:'bill',item:0,client:0,qty:2,due:'2027-05-01',rev:3}
 await act(bill,b.cookie);await act(bill,a.cookie,false)
 await act({type:'pay',id:1001,rev:4},b.cookie,false)
 const wh={space,id:1001,timestamp:Date.now()}
 await request('webhook',wh,'',false)
 const signed={'x-signature':crypto.createHmac('sha256',secret).update(JSON.stringify(wh)).digest('hex')}
 await request('webhook',wh,'',true,signed)
 assert((await request('webhook',wh,'',true,signed)).duplicate)
 assert.match((await request('ask',{space,q:'leading client'},a.cookie)).text,/Green.*450/)
 await act({type:'member',email:bmail,role:'Manager',rev:5})
 await act({...bill,rev:6})
 await act({type:'pay',id:1002,rev:7},b.cookie)
 await act({type:'plan',plan:'Scale',rev:8},b.cookie,false)
 await act({type:'plan',plan:'Scale',rev:8})
 await request('logout',{},a.cookie)
 assert.equal((await request('state',undefined,a.cookie)).spaces.length,0)
 assert((await request('login',{type:'login',email,password})).cookie)
 console.log('PASS sessions, workspace isolation, roles, invoice totals, stale writes, signed webhook, replay, mock tool selection, subscriptions')
}
test().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{child?.kill();mock.close()})
