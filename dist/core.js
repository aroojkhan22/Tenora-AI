const Core=(()=>{
const money=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',minimumFractionDigits:0,maximumFractionDigits:2}).format(n/100)
function check(x,msg='Invalid request'){if(!x)throw Error(msg)}
const str=x=>{check(typeof x==='string'&&x.trim()&&x.length<101,'Enter 1–100 characters');return x.trim()}
const email=x=>{x=str(x).toLowerCase();check(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(x),'Check the email address');return x}
const date=t=>new Date(t).toISOString().slice(0,10)
const status=i=>i.paid?'Paid':i.due<date(Date.now())?'Overdue':'Pending'
function workspace(name,owner,sample=0){
 let w={name:str(name),members:[{email:owner,role:'Admin'}],clients:[],items:[],bills:[],events:[],plan:'Starter',rev:0}
 if(sample){
 w.plan='Studio'
 w.clients=(sample===1?['Forma Studio','Northline','Olive & Co','Sage Creative','Luma Works','Atlas House','Koru Lab','Indigo Press']:['Cedar Works','Bloom Design','Sunbeam']).map((name,id)=>({id,name,email:'hello@'+name.split(' ')[0].toLowerCase()+'.example'}))
 w.items=(sample===1?['Brand identity','Web design','UX audit','Design retainer','Illustration']:['Consultation','Workshop']).map((name,id)=>({id,name,price:[180000,325000,75000,125000,49000][id]/sample}))
 let now=new Date()
 for(let k=11;k>=0;k--){
 let t=k?Date.UTC(now.getUTCFullYear(),now.getUTCMonth()-k,10):Date.now()
 for(let j=0;j<[7,4,6,9,5,8,6,9,5,7,4,6][k]/sample;j++){
 let p=w.items[(j+k*2)%w.items.length],paid=j>=(k===0?3:k<4?1:0)
 w.bills.unshift({id:1001+w.bills.length,client:(j+k)%w.clients.length,item:p.id,qty:1,amount:p.price,issued:date(t),due:date(t+14*86400000),paid:paid?date(t):null})
 }}
 }
 w.events.push({text:'Created '+name,by:owner,time:Date.now()});return w
}
function apply(w,user,a){
 const role=w.members.find(x=>x.email===user)?.role
 check(role,'Access denied');check(w.rev===a.rev,'Data changed. Refresh and retry.')
 const admin=role==='Admin',manager=admin||role==='Manager'
 let text
 switch(a.type){
 case 'client':{
 const name=str(a.name),mail=email(a.email)
 check(!w.clients.some(x=>x.email===mail),'Customer already exists')
 w.clients.unshift({id:w.clients.length,name,email:mail});text='Added customer '+name;break}
 case 'item':{
 check(manager,'Manager access required')
 const name=str(a.name),price=Math.round(Number(a.price)*100)
 check(Number.isSafeInteger(price)&&price>0&&price<=1e9,'Invalid price')
 w.items.unshift({id:w.items.length,name,price});text='Added product '+name;break}
 case 'bill':{
 const p=w.items.find(x=>x.id===+a.item),c=w.clients.find(x=>x.id===+a.client),qty=+a.qty
 check(p&&c&&Number.isInteger(qty)&&qty>0&&qty<=1000,'Select a customer, product and quantity')
 check(/^\d{4}-\d\d-\d\d$/.test(a.due)&&date(a.due)===a.due,'Invalid date')
 const id=1001+w.bills.length
 w.bills.unshift({id,client:c.id,item:p.id,qty,amount:p.price*qty,issued:date(Date.now()),due:a.due,paid:null})
 text='Created INV-'+id+' for '+c.name;break}
 case 'pay':{
 check(manager,'Manager access required')
 const b=w.bills.find(i=>i.id===+a.id)
 check(b&&!b.paid,'Invoice missing or already paid')
 b.paid=date(Date.now());text='Recorded sandbox payment of '+money(b.amount)+' for INV-'+b.id;break}
 case 'member':{
 check(admin,'Admin access required')
 const mail=email(a.email)
 check(mail!==user&&['Employee','Manager','Admin','Remove'].includes(a.role),'Invalid role or email')
 w.members=w.members.filter(m=>m.email!==mail)
 if(a.role!=='Remove')w.members.push({email:mail,role:a.role})
 text=a.role+' · '+mail;break}
 case 'plan':check(admin&&['Studio','Starter','Scale'].includes(a.plan),'Admin access required');w.plan=a.plan;text='Changed sandbox plan to '+a.plan;break
 default:throw Error('Unknown action')
 }
 w.rev++;w.events.unshift({by:user,time:Date.now(),text});return text
}
const total=rows=>rows.reduce((s,i)=>s+i.amount,0)
function answer(w,q){
 let list=w.bills,paid=list.filter(i=>i.paid),open=list.filter(i=>!i.paid)
 if(/overdue|late/i.test(q))open=open.filter(i=>status(i)==='Overdue')
 if(/overdue|late|pending|unpaid|open|outstanding|owe/i.test(q))return open.length?`${open.length} matching invoices total ${money(total(open))}.\n`+open.slice(0,6).map(i=>'INV-'+i.id+' · '+w.clients.find(c=>c.id===i.client).name+' · '+money(i.amount)).join('\n'):'No matching unpaid invoices.'
 if(/best|top|biggest/i.test(q)){
 const scores=w.clients.map(c=>[c.name,total(paid.filter(i=>i.client===c.id))]).sort((a,b)=>b[1]-a[1])
 return paid.length?scores[0][0]+' leads with '+money(scores[0][1])+' in payments.':'No payments yet.'}
 if(/revenue|summary|sales|income|paid|customer|product/i.test(q))return `${w.name} has ${w.clients.length} customers and ${w.items.length} products. Payments total ${money(total(paid))}, with ${money(total(open))} outstanding.`
 return 'Try “Show overdue invoices”, “Who is my top customer?” or “Revenue summary”.'
}
return {apply,workspace,status,check,str,email,money,total,date,answer}
})()
if(typeof module!=='undefined')module.exports=Core
