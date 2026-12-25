const {randomBytes}=require('node:crypto')
module.exports=async(req,res)=>{
 const action=req.query.action
 const method=req.method
 res.setHeader('Cache-Control','private, no-store')
 if(!['GET','POST'].includes(method)||method==='POST'&&req.headers.origin!=='https://tenora-ai-ruddy.vercel.app')return res.status(403).json({error:'Invalid origin'})
 let token=req.cookies?.tenora_sid||''
 if(!/^[a-f0-9]{64}$/.test(token))token=''
 const cookie=v=>res.setHeader('Set-Cookie','tenora_sid='+v+'; Secure; HttpOnly; SameSite=Lax; Path=/; Max-Age='+(v?2592000:0))
 
 const body=method==='POST'?JSON.stringify(req.body):undefined
 if(body?.length>16000)return res.status(413).json({error:'Too long'})
 const r=await fetch('https://ejtqqxfbhsrdvlkcuhew.supabase.co/functions/v1/tenora-cloud',{method,body,headers:{'x-action':action,'x-token':token}})
 const sid=r.headers.get('x-session')
 if(sid&&/^[a-f0-9]{64}$/.test(sid))cookie(sid)
 if(action==='logout')cookie('')
 res.status(r.status).setHeader('Content-Type','application/json')
 res.end(await r.text())
}
