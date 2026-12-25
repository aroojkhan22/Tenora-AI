const $=s=>document.querySelector(s),D=$('dialog'),{money,status:state,total,date,answer}=Core
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const icon=(n,s=19)=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${lucide.icons[n].map(([k,a])=>'<'+k+' '+Object.entries(a).map(([x,v])=>x+'="'+v+'"').join(' ')+'/>').join('')}</svg>`
const btn=(id,t,i='',c='')=>`<button type=button data-a="${id}" class="${c}">${i?icon(i):''}${t}</button>`
const nav={Overview:'LayoutDashboard',Customers:'Users',Products:'Package',Invoices:'FileText',Payments:'CreditCard',Team:'Contact',Activity:'History',Subscription:'Layers'}
let page='Overview',w,user,spaces,role,db,period=6,filter='All',timer,remote=false,oauth=false,ai=false,feed,selection,query='',seen=0
const key='tenora.demo.1',me='arooj@example.com'
const initials=n=>esc(n.split(/[\s.@]+/).slice(0,2).map(x=>x[0]).join('').toUpperCase())
const client=i=>w.clients.find(c=>c.id===i.client),item=i=>w.items.find(c=>c.id===i.item)
const nice=t=>new Date(t+'T00:00:00Z').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'UTC'})
function toast(t){$('#toast').hidden=false;$('#toast').textContent=t;clearTimeout(timer);timer=setTimeout(()=>$('#toast').hidden=true,3000)}
async function api(path,data){
 const r=await fetch('/api/'+path,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})
 const v=await r.json();if(!r.ok)throw Error(v.error||'Try again');return v
}
function save(){localStorage.setItem(key,JSON.stringify(db))}
async function refresh(){
 if(remote){
 const s=await api('state');({user,spaces,oauth,ai}=s)
 }else{
 db=JSON.parse(localStorage.getItem(key)||'null')||{accounts:[],spaces:[Core.workspace('Evergreen Studio',me,1),Core.workspace('Willow Co',me,2)]}
 db.spaces.forEach((s,i)=>s.id=i+1);save()
 user=sessionStorage.getItem('tenora-user')??me
 spaces=db.spaces.filter(s=>s.members.some(m=>m.email===user))
 }
 w=spaces.find(s=>s.id===selection)||spaces[0]
 role=w?.members.find(m=>m.email===user)?.role
 render()
}
async function mutate(a){
 let msg
 if(remote)msg=(await api('action',{...a,rev:w.rev,space:w.id})).text
 else{
 const latest=JSON.parse(localStorage.getItem(key)),target=latest.spaces.find(s=>s.id===w.id)
 msg=Core.apply(target,user,{...a,rev:w.rev});db=latest;save()
 }
 D.close();await refresh();toast(msg)
}
const logo=`<div class="logo"><svg width="35" height="34" viewBox="0 0 36 34" fill="#a1f9d8"><path d="M1 4Q1 1 4 1H35L29 9H1ZM8 13H26L21 21H8ZM8 25H19L14 33H8Z"/></svg>Tenora<span>AI</span></div>`
function render(){
 if(!user||!w){
 $('aside').innerHTML=logo
 $('main').innerHTML=`<section class="panel welcome"><h1>${user?'Create your workspace':'Welcome to Tenora'}</h1><p>${remote?'Business workspace':'Local demo · Use sample details only'}</p><div class="row">${user?btn('company','New workspace','Plus','primary')+btn('logout','Sign out'):btn('login','Sign in','','primary')+btn('register','Register')+(!remote?btn('demo','Try demo'):'<a href=/?demo=1>Try demo</a>')}</div></section>`;return
 }
 $('aside').innerHTML=logo+`<button class="space" data-a="switch"><b class="avatar">${initials(w.name)}</b><strong>${esc(w.name)}<small>${w.plan} plan</small></strong>${icon('ChevronsUpDown',16)}</button><label>Workspace</label>${Object.entries(nav).map(([n,i])=>(n==='Team'?'<label>Management</label>':'')+btn(n,n,i,n===page?'selected':'')).join('')}<div class="grow"></div>${btn('ask','Ask Tenora','Sparkles','ask')}<button class="person" data-a="profile"><b class="avatar">${user===me?'AK':initials(user)}</b><strong>${user===me?'Arooj Khan':esc(user.split('@')[0])}<small>${role}</small></strong>${icon('Ellipsis')}</button>`
 $('main').innerHTML=`<header><div class="row">${btn('menu','','Menu','menu')}<span class="crumb">Workspace　/　</span><b>${page}</b></div><div class="row">${btn('search','Search','Search','search')+btn('bell',w.rev>seen?'•':'','Bell','bell')+btn('ask','Ask Tenora','Sparkles','assistant')}</div></header><article><div class="between intro"><div><h1>${page==='Overview'?'Business overview':page}</h1><p>${{Overview:'A snapshot of your sales, invoices and customers.',Customers:'Manage contacts and view their invoice history.',Products:'Your catalog of products and services.',Invoices:'Track billing and outstanding balances.',Payments:'Recorded sandbox payments. No money moves.',Team:'Manage who can access this workspace.',Subscription:'Explore plans in the billing sandbox.',Activity:'Workspace events, newest first.'}[page]}</p></div><div class="row">${actions()}</div></div><div id="view"></div><footer>${remote?'Server workspace':'Browser demo · Data saved on this device'}　·　Sandbox billing</footer></article>`
 view()
}
function actions(){
 let map={Overview:['bill','New invoice'],Customers:['client','Add customer'],Products:['item','Add product'],Invoices:['bill','New invoice'],Team:['member','Add member'],Payments:['Invoices','View invoices']}
 let a=map[page];return (page==='Overview'?btn('client','Customer','UserPlus'):'')+(a&&!(page==='Team'&&role!=='Admin'||page==='Products'&&role==='Employee')?btn(...a,page==='Payments'?'ArrowRight':'Plus','primary'):'')
}
function months(n){
 return Array.from({length:n},(_,j)=>{
 let t=new Date();t.setUTCDate(1);t.setUTCMonth(t.getUTCMonth()-n+j+1)
 const k=date(t).slice(0,7),b=w.bills.filter(i=>i.issued.startsWith(k))
 return {name:t.toLocaleString('en',{month:'short',timeZone:'UTC'}),k,issued:total(b),paid:total(w.bills.filter(i=>i.paid?.startsWith(k))),count:b.length}
 })
}
function chart(){
 const m=months(period),max=Math.max(...m.map(x=>Math.max(x.paid,x.issued)),100000),unit=Math.ceil(max/40000)*10000
 return `<section class="panel chart"><div class="between"><h2>Revenue overview</h2><select id="period">${[3,6,12].map(n=>`<option value="${n}" ${n===period?'selected':''}>Last ${n} months</option>`).join('')}</select></div><div class="legend"><i></i>Collected<i></i>Invoiced</div><div class="graph">${[4,3,2,1,0].map(n=>`<div class="rule" style="top:${(4-n)*25}%"><span>${money(n*unit)}</span></div>`).join('')}${m.map((x,j)=>`<button class="bar" data-a="month:${j}" aria-label="${x.k}"><i style="height:${x.paid/unit*25}%"></i><i style="height:${x.issued/unit*25}%"></i><span>${x.name}</span><em>${x.k}<br>Collected ${money(x.paid)}<br>Invoiced ${money(x.issued)}</em></button>`).join('')}</div></section>`
}
function overview(){
 const b=w.bills,paid=b.filter(i=>i.paid),open=b.filter(i=>!i.paid),late=b.filter(i=>state(i)==='Overdue')
 const stats=[['Payments','Wallet','Collected',money(total(paid)),paid.length+' payments'],['unpaid','Clock','Outstanding',money(total(open)),late.length+' overdue'],['Customers','Users','Customers',w.clients.length,'View directory'],['Invoices','FileText','Invoices',b.length,open.length+' unpaid']]
 return `<div class="stats">${stats.map(([link,i,n,v,t])=>`<button data-a="${link}" class="panel stat"><div class="between"><span class="row"><b>${icon(i)}</b>${n}</span>${icon('ArrowUpRight',16)}</div><strong>${v}</strong><small>${t}</small></button>`).join('')}</div><div class="mid">${chart()}<section class="insight"><div class="stack"><i></i><i></i><i></i></div><div class="row">${icon('Sparkles')} Tenora insights</div><h2>${late.length?'Follow up on '+money(total(late)):open.length?'Track '+money(total(open)):'Ready for your next sale'}</h2><p>${late.length?late.length+' invoices are past due. Review them before your next billing cycle.':open.length?'Your outstanding invoices are still within their payment terms.':'Create an invoice or ask about your workspace.'}</p>${btn(late.length?'Overdue':'ask',late.length?'Review overdue':'Ask Tenora','ArrowRight')}</section></div><section class="panel"><div class="between"><h2>Recent invoices</h2>${btn('Invoices','View all','ArrowRight','link')}</div>${bills(b.slice(0,5))}</section>`
}
const tag=i=>`<span class="tag ${state(i)}">${state(i)}</span>`
const person=n=>`<span class="row"><b class="avatar">${initials(n)}</b>${esc(n)}</span>`
const table=(heads,rows)=>rows.length?`<div class="scroll"><table><thead><tr>${heads.map(h=>'<th>'+h+'</th>').join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`:'<p class="empty">No records here yet.</p>'
const tr=(a,...cells)=>`<tr ${a?'data-a="'+a+'"':''}>${cells.map(c=>'<td>'+c+'</td>').join('')}</tr>`
function bills(list){return table(['Invoice','Customer',page==='Payments'?'Paid on':'Due date','Amount','Status',''],list.map(i=>tr('detail:'+i.id,'INV-'+i.id,person(client(i).name),nice(page==='Payments'?i.paid:i.due),money(i.amount),tag(i),btn('detail:'+i.id,'','ChevronRight','link'))))}
function view(){
 let html=''
 if(page==='Overview')html=overview()
 if(page==='Invoices'||page==='Payments'){
 const list=w.bills.filter(i=>page==='Payments'?i.paid:filter==='All'||(filter==='Unpaid'?!i.paid:state(i)===filter))
 html=(page==='Invoices'?'<div class="row tabs">'+['All','Unpaid','Pending','Overdue','Paid'].map(x=>btn('filter:'+x,x,'',x===filter?'active':'')).join('')+'</div>':'')+bills(list)
 }
 if(page==='Customers')html=table(['Customer','Email','Invoiced',''],w.clients.map(c=>tr('contact:'+c.id,person(c.name),esc(c.email),money(total(w.bills.filter(i=>i.client===c.id))),btn('contact:'+c.id,'View','','link'))))
 if(page==='Products')html=table(['Product','Unit price','Units invoiced',''],w.items.map(p=>tr('',person(p.name),money(p.price),w.bills.filter(i=>i.item===p.id).reduce((s,i)=>s+i.qty,0),btn('order:'+p.id,'Invoice','Plus','link'))))
 if(page==='Activity')html=activity(w.events)
 if(page==='Team')html=table(['Member','Access',''],w.members.map((m,j)=>tr('',person(m.email),m.role,m.email===user?'You':role==='Admin'?btn('member:'+j,'Manage','','link'):'')))
 if(page==='Subscription')html='<div class="plans">'+['Starter','Studio','Scale'].map((p,i)=>`<section class="panel"><h2>${p}</h2><h1>$${[0,29,79][i]}</h1><p>Per month · simulated</p>${p===w.plan?'<b>Current plan</b>':role==='Admin'?btn('plan:'+p,'Choose '+p,'','primary'):'Admin only'}</section>`).join('')+'</div><p>Plan changes are simulated. All demo features remain available.</p>'
 $('#view').innerHTML=['Overview','Subscription'].includes(page)?html:'<section class="panel">'+html+'</section>'
}
function activity(list){return list.map(x=>`<div class="event">${icon('CircleCheck')}<div>${esc(x.text)}<small>${esc(x.by)} · ${new Date(x.time).toLocaleString()}</small></div></div>`).join('')}

function modal(title,body){
 D.innerHTML=`<div class="between"><h2>${esc(title)}</h2>${btn('close','','X','link')}</div>${body}<p id="error"></p>`
 if(!D.open)D.showModal()
}
const input=(n,l,t='text',v='',attr='')=>`<label>${l}<input name="${n}" type="${t}" value="${esc(v)}" maxlength="100" required ${attr}></label>`
const select=(n,l,values,v)=>`<label>${l}<select name="${n}">${values.map(([k,x])=>`<option value="${k}" ${k==v?'selected':''}>${esc(x)}</option>`).join('')}</select></label>`
function form(id,title,body,action){modal(title,`<form id="${id}">${body}<button class="primary">${action}</button></form>`)}
function calc(){
 let f=$('#bill');if(!f)return
 let p=w.items.find(i=>i.id===+f.elements.namedItem('item').value)
 $('#sum').textContent='Total　'+money(p.price*Number(f.elements.qty.value))
}
function find(q){
 let rows=[]
 w.clients.forEach(c=>rows.push(['contact:'+c.id,c.name+' · '+c.email]))
 w.items.forEach(i=>rows.push(['order:'+i.id,i.name+' · '+money(i.price)]))
 w.bills.forEach(i=>rows.push(['detail:'+i.id,'INV-'+i.id+' · '+client(i).name+' · '+state(i)]))
 $('#matches').innerHTML=rows.filter(r=>r[1].toLowerCase().includes(q.toLowerCase())).slice(0,12).map(([a,t])=>btn(a,esc(t),'ChevronRight','choice')).join('')||'<p>No matches</p>'
}
async function ask(q){
 $('#answer').textContent='Checking this workspace…'
 let msg=ai?(await api('ask',{space:w.id,q})).text:answer(w,q)
 if($('#answer'))$('#answer').textContent=msg
}
function navigate(n,f='All'){D.close();page=n;filter=f;render();scrollTo(0,0)}
async function act(a){
 const [id,v]=a.split(':')
 if(nav[id])return navigate(id)
 if(id==='menu')return $('aside').classList.toggle('open')
 $('aside').classList.remove('open')
 if(id==='close')return D.close()
 if(id==='switch')modal('Switch workspace',spaces.map(s=>btn('switchTo:'+s.id,esc(s.name),s.id===w.id?'Check':'Building2','choice')).join('')+btn('company','New workspace','Plus','choice'))
 if(id==='switchTo'){selection=+v;D.close();page='Overview';seen=0;await refresh()}
 if(id==='profile')modal(user,btn('switch','Workspaces','Building2','choice')+btn('logout','Sign out','LogOut','choice'))
 if(id==='logout'||id==='demo'){
 if(remote)await api('logout',{});else sessionStorage.setItem('tenora-user',id==='demo'?me:'')
 D.close();selection=null;page='Overview';return refresh()
 }
 if((id==='register'||id==='login')&&oauth)return location.assign('/api/oauth');if(id==='register'||id==='login')form(id,id==='login'?'Sign in':'Register company',(id==='register'?input('name','Company'):'')+input('email','Email','email')+input('password','Password · at least 10 characters','password','','minlength="10"')+(oauth?'<a href="/api/oauth">Continue with GitHub</a>':''),id==='login'?'Sign in':'Create account')
 if(id==='company')form(id,'New workspace',input('name','Company name'),'Create workspace')
 if(id==='client')form(id,'Add customer',input('name','Customer name')+input('email','Email','email'),'Save customer')
 if(id==='item')form(id,'Add product',input('name','Product or service')+input('price','Unit price (USD)','number','','min=".01" step=".01" max="10000000"'),'Save product')
 if(id==='bill'||id==='order'||id==='for'){
 if(!w.clients.length||!w.items.length)return modal('Before you invoice',!w.clients.length?btn('client','Add a customer first','Plus','choice'):role==='Employee'?'<p>Ask a manager to add a product.</p>':btn('item','Add a product first','Plus','choice'))
 form('bill','New invoice',select('client','Customer',w.clients.map(c=>[c.id,c.name]),id==='for'?v:null)+select('item','Product',w.items.map(p=>[p.id,p.name+' · '+money(p.price)]),id==='order'?v:null)+input('qty','Quantity','number',1,'min=1 max=1000')+input('due','Due date','date',date(Date.now()+1209600000))+'<h2 id="sum"></h2>','Create invoice');calc()
 }
 if(id==='filter'){filter=v;view()}
 if(id==='unpaid'||id==='Overdue')navigate('Invoices',id==='unpaid'?'Unpaid':id)
 if(id==='detail'){
 let i=w.bills.find(i=>i.id===+v)
 modal('Invoice INV-'+v,`<div class="summary">${tag(i)}<h2>${esc(client(i).name)}</h2>${esc(client(i).email)}<p>Issued ${nice(i.issued)} · Due ${nice(i.due)}</p><div class="between"><span>${esc(item(i).name)} × ${i.qty}</span><h2>${money(i.amount)}</h2></div></div>${i.paid?'<p>Sandbox payment · '+nice(i.paid)+'</p>':role!=='Employee'?btn('pay:'+v,'Record sandbox payment','CreditCard','primary'):'<p>Manager approval required for payment.</p>'}`)
 }
 if(id==='pay')form('pay','Confirm payment','<p>Mark INV-'+v+' as paid in this sandbox. No money will move.</p><input type=hidden name=id value="'+v+'">','Confirm payment')
 if(id==='contact'){let c=w.clients.find(c=>c.id===+v);modal(c.name,'<p>'+esc(c.email)+'</p>'+btn('for:'+v,'New invoice','Plus','primary')+bills(w.bills.filter(i=>i.client===+v)))}
 if(id==='month'){let x=months(period)[+v];modal(x.name+' '+x.k.slice(0,4),'<p>Collected '+money(x.paid)+' · Invoiced '+money(x.issued)+'</p><h3>Invoices issued</h3>'+bills(w.bills.filter(i=>i.issued.startsWith(x.k))))}
 if(id==='member'){
 const m=w.members[v]
 form(id,m?'Manage access':'Add member','<p>Grant access by account email. No invitation is sent.</p>'+input('email','Account email','email',m?.email,m?'readonly':'')+select('role','Role',['Employee','Manager','Admin',...(m?['Remove']:[])].map(r=>[r,r]),m?.role),'Save access')
 }
 if(id==='plan')form('plan','Switch to '+v+'?','<p>Simulated subscription only.</p><input type=hidden name=plan value="'+v+'">','Confirm plan')
 if(id==='search'){modal('Search workspace','<input id="q" placeholder="Customer, product or invoice"><div id="matches"></div>');find('');$('#q').focus()}
 if(id==='bell'){seen=w.rev;modal('Notifications',activity(w.events.slice(0,6))+btn('Activity','All activity','History','link'));render()}
 if(id==='ask')form('ask','Ask Tenora','<p>'+(ai?'Local model · Read-only tools':'Offline assistant · Preset tools')+'</p>'+['Revenue summary','Show overdue invoices','Who is my top customer?'].map((t,i)=>btn('question:'+i,t,'Sparkles','choice')).join('')+'<div id="answer"></div>'+input('q','Your question'),'Ask')
 if(id==='question'){let q=D.querySelectorAll('.choice')[v].textContent;D.querySelector('input').value=q;await ask(q)}
}
async function digest(pass,salt){
 const e=new TextEncoder(),k=await crypto.subtle.importKey('raw',e.encode(pass),'PBKDF2',false,['deriveBits'])
 return btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:300000,salt:e.encode(salt)},k,256))))
}
function err(e){if(D.open)$('#error').textContent=e.message;else toast(e.message)}
document.onclick=e=>{const el=e.target.closest('[data-a]');if(el)act(el.dataset.a).catch(err)}
document.oninput=e=>{if(e.target.id==='q')find(e.target.value);if(D.open)calc()}
document.onchange=e=>{if(e.target.id==='period'){period=+e.target.value;view()}}
document.onsubmit=async e=>{
 e.preventDefault()
 const f=e.target,type=f.getAttribute('id'),a={...Object.fromEntries(new FormData(f)),type}
 f.querySelector('button.primary').disabled=true
 try{
 if(type==='ask')return await ask(a.q)
 if(!['company','register','login'].includes(type)){await mutate(a);if(type==='bill')await act('detail:'+w.bills[0].id);return}
 if(remote)selection=(await api(type,a)).id
 else{
 if(type!=='company'){
 let mail=Core.email(a.email),account=db.accounts.find(x=>x.email===mail)
 if(type==='register'){
 Core.check(!account&&mail!==me,'Email already in use')
 const salt=crypto.randomUUID();db.accounts.push({email:mail,salt,hash:await digest(a.password,salt)})
 }else Core.check(account&&account.hash===await digest(a.password,account.salt),'Check your credentials')
 sessionStorage.setItem('tenora-user',mail);user=mail
 }
 selection=null;if(type!=='login'){db.spaces.push(Core.workspace(a.name,user));selection=db.spaces.length;save()}
 }
 D.close();page='Overview';await refresh();if(remote)listen()
 }catch(e){err(e)}finally{f.querySelector('button.primary').disabled=false}
}
async function sync(){if(D.open)return toast('Workspace changed. Close this form and refresh.');let rev=w?.rev;await refresh();if(w?.rev!==rev)toast(w?.events[0].text||'Workspace updated')}
window.addEventListener('storage',e=>{if(!remote&&e.key===key)sync()})
remote=document.documentElement.hasAttribute('data-server')||(location.hostname==='tenora-ai-ruddy.vercel.app'&&!location.search.includes('demo=1'))
function listen(){if(location.hostname==='tenora-ai-ruddy.vercel.app'){clearInterval(feed);feed=setInterval(()=>{if(user&&!D.open&&!document.hidden&&!document.activeElement.matches('input,textarea,select'))sync().catch(err)},15000);return}feed?.close();feed=new EventSource('/api/live');feed.onmessage=()=>{if(!D.open)sync()}}
refresh().then(()=>{if(remote)listen()}).catch(err)

document.addEventListener('pointerdown',e=>{if(!e.target.closest('aside,[data-a=menu]'))document.querySelector("aside").classList.remove('open')})
