const ST=['Not started','Currently studying','Completed','Difficult','Needs revision','Well understood','Mastered'];
const fresh=()=>({v:1,t:{},ses:[],pq:[],shop:[],tx:[],aw:{},qb:[],att:[],cards:[],facts:[],mocks:[],mock:null,spot:[],events:[],bm:{},crev:{},pqdone:{},act:null,cfg:{int:[1,3,7,14,30],day:4,week:25,exam:'',light:false}});
let S,db,OPEN={},q='';
const $=i=>document.getElementById(i),esc=x=>String(x??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
const ymd=d=>{d=new Date(d);return new Date(d-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)},now=()=>ymd(Date.now());
const add=(d,n)=>{const x=new Date(d+'T12:00');x.setDate(x.getDate()+n);return ymd(x)};
const valid=o=>o&&o.v===1&&typeof o.t=='object'&&['ses','pq','shop','tx'].every(k=>Array.isArray(o[k]))&&o.cfg&&Array.isArray(o.cfg.int);
function idb(){return new Promise((y,n)=>{const r=indexedDB.open('mb',1);r.onupgradeneeded=()=>r.result.createObjectStore('k');r.onsuccess=()=>y(r.result);r.onerror=()=>n(r.error)})}
// one transaction per change: read latest, modify, write (safe across tabs)
function save(fn){return new Promise((y,n)=>{const tx=db.transaction('k','readwrite'),o=tx.objectStore('k'),g=o.get('s');let next;
g.onsuccess=()=>{next=g.result||fresh();if(fn&&fn(next)===false)return;o.put(next,'s');const b=o.get('bak');b.onsuccess=()=>{const a=b.result||[];if(valid(next)&&(!a[0]||Date.now()-a[0].at>36e5*(next.cfg.bak||1))){a.unshift({at:Date.now(),s:next});o.put(a.slice(0,7),'bak')}}};
tx.oncomplete=()=>{S=next;render();y()};tx.onabort=()=>{alert('Save failed: '+tx.error+'. Export a backup now.');n(tx.error)}})}
const el=a=>a?Math.min(a.limit||Infinity,a.acc+(a.run?Date.now()-a.run:0)):0;
const hms=ms=>{let s=ms/1e3|0;return[s/3600|0,(s/60|0)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':')};
const hrs=f=>S.ses.filter(f||(()=>1)).reduce((a,s)=>a+s.ms,0)/36e5;
function finish(s){const a=s.act;if(!a)return;const ms=el(a);if(ms>999)s.ses.push({id:a.start,b:a.b,sub:a.sub,k:a.k,start:a.start,end:a.limit&&a.run?Math.min(Date.now(),a.run+a.limit-a.acc):Date.now(),ms,note:''});s.act=null}
const start=(b,sub)=>save(s=>{finish(s);s.brk=0;s.act={b,sub,start:Date.now(),run:Date.now(),acc:0}});
const pause=()=>save(s=>{const a=s.act;if(!a)return false;if(a.run){a.acc=el(a);a.run=0}else a.run=Date.now()});
const stop=()=>{const n=prompt('Session note (optional)','');save(s=>{if(!s.act)return false;const k=s.act.start;finish(s);const x=s.ses.find(x=>x.id==k);if(x)x.note=n||''})};
const id=(b,i)=>b+'|'+BLOCKS[b].t[i][1],T=k=>S.t[k]||{st:0,rev:[]};
const edit=(k,fn)=>save(s=>fn(s.t[k]||=(({st:0,rev:[]}))));
const done=t=>t.st==2||t.st>4||!!t.read;
const setSt=(k,v)=>edit(k,t=>{if((t.st==3||t.st==4)&&v!=t.st)t.visits=(t.visits||0)+1;t.st=+v;if(v==2||v>4)t.read||=now()});
const due=t=>t.due||(t.read?add((t.rev.at(-1)?.d)||t.read,S.cfg.int[Math.min(t.rev.length,S.cfg.int.length-1)]):null);
function revise(k){const m=prompt('Minutes spent revising','20');if(m===null)return;const n=prompt('Notes (optional)','')||'';edit(k,t=>{t.read||=now();t.rev.push({d:now(),min:+m||0,note:n});delete t.due})}
const resched=k=>{const d=prompt('New date (YYYY-MM-DD)',due(T(k)));if(/^\d{4}-\d\d-\d\d$/.test(d))edit(k,t=>{t.due=d})};
const note=k=>{const n=prompt('What do you find difficult?',T(k).note||'');if(n!==null)edit(k,t=>{t.note=n})};
const all=()=>BLOCKS.flatMap((x,b)=>x.t.map((p,i)=>({b,i,k:id(b,i),sub:p[0],name:S.cfg.ed?.ren[id(b,i)]||p[1],t:T(id(b,i))}))).filter(o=>!S.cfg.ed?.hide[o.k]);
const bar=(l,a,n,x='')=>`<div>${l}: ${a}/${n} (${n?Math.round(a/n*100):0}%) ${x}<progress max=${n||1} value=${a}></progress></div>`;
const btn=(t,f)=>`<button onclick="${f}">${t}</button>`;
const acc=a=>{const n=a.reduce((x,p)=>x+p.n,0),c=a.reduce((x,p)=>x+p.c,0);return n?`${c}/${n} correct, ${n-c} wrong, ${(c/n*100).toFixed(1)}%`:'not attempted'};
function addPQ(b){const sub=$('ps'+b).value,n=+$('pn'+b).value,c=+$('pc'+b).value,type=$('pt'+b).value,nt=$('po'+b).value;if(!(n>0&&c>=0&&c<=n&&Number.isInteger(n)&&Number.isInteger(c)))return alert('Enter whole numbers; correct cannot exceed attempted.');save(s=>{s.pq.push({id:Date.now(),b,sub,type,n,c,note:nt,d:$('pd'+b).value||now()})})}
const coins=()=>hrs()+bonus()-S.tx.reduce((a,x)=>a+(x.coin||0),0),free=()=>hrs()*5-S.tx.reduce((a,x)=>a+(x.min||0),0);
let useFree=()=>{const m=+prompt('Free minutes to use','5');if(m>0)save(s=>{S=s;if(m>free()+1e-9){alert('Not enough free time');return false}s.tx.push({at:Date.now(),min:m,why:'Break'})})};
let reward=(i)=>{const r=S.shop[i]||{},name=prompt('Reward name',r.name||'');if(!name)return;const desc=prompt('Description / category',r.desc||'')||'',price=+prompt('Coin price',r.price||5);if(price>0)save(s=>{s.shop[i??s.shop.length]={name,desc,price,used:r.used||0}})};
const redeem=i=>{if(confirm('Redeem this reward?'))save(s=>{S=s;const r=s.shop[i];if(r.price>coins()+1e-9){alert('Not enough coins');return false}r.used++;s.tx.push({at:Date.now(),coin:r.price,why:r.name})})};
const delR=i=>{if(confirm('Delete reward?'))save(s=>{s.shop.splice(i,1)})};
function streak(){const d=new Set(S.ses.map(s=>ymd(s.start)));let x=now(),n=0;if(!d.has(x))x=add(x,-1);while(d.has(x)){n++;x=add(x,-1)}return n}
function row(o){const t=o.t,d=due(t),k=`ID(${o.b},${o.i})`;return`<section>${esc(o.name)}<br><small>${o.sub} · ${t.rev.length} revisions${t.rev.length?', last '+t.rev.at(-1).d:''}${d?` · <span class="${d<now()?'late':''}">due ${d}</span>`:''}</small><br><select onchange="setSt(${k},this.value)">${ST.map((s,j)=>`<option value=${j} ${j==t.st?'selected':''}>${s}</option>`).join('')}</select> ${btn('Log revision '+(t.rev.length+1),`revise(${k})`)} ${d?btn('Reschedule',`resched(${k})`):''} ${btn('Note',`note(${k})`)}${t.note?`<div>${esc(t.note)}</div>`:''}</section>`}
const ID=id;
function block(b){const x=BLOCKS[b],a=all().filter(o=>o.b==b),subs=[...new Set(x.t.map(p=>p[0]))],ss=S.ses.filter(s=>s.b==b);
return`<p><a href=#s>All blocks</a></p><h2>${esc(x.n)}</h2>${bar('Completed',a.filter(o=>done(o.t)).length,a.length)}<p>Block time ${hms(ss.filter(s=>!s.hide).reduce((n,s)=>n+s.ms,0))}</p><select id=sub>${subs.map(s=>`<option>${s}</option>`).join('')}</select> ${btn('Start timer',`start(${b},$('sub').value)`)} ${btn('Reset block timer',`resetB(${b})`)}${subs.map(s=>`<h3>${s}</h3>`+a.filter(o=>o.sub==s).map(row).join('')).join('')}
<h3>Past questions</h3><select id=ps${b}>${pqSubs(b).map(s=>`<option>${s}</option>`).join('')}</select> <select id=pt${b}>${['MCQ','Theory','Practical','Spotter','Histology ID','Anatomy ID','Steeplechase'].map(s=>`<option>${s}</option>`).join('')}</select><br><input id=pn${b} type=number placeholder=Attempted> <input id=pc${b} type=number placeholder=Correct><br><input id=pd${b} type=date value="${now()}" max="${now()}"> <input id=po${b} placeholder=Notes> ${btn('Save attempt',`addPQ(${b})`)}${S.pq.filter(p=>p.b==b).map(p=>`<div>${p.d} ${p.sub} ${p.type}: ${acc([p])} ${esc(p.note)}</div>`).join('')}
<h3>Study sessions</h3>${ss.slice().reverse().map(s=>`<div>${new Date(s.start).toLocaleString()} to ${new Date(s.end).toLocaleTimeString()}, ${hms(s.ms)}, ${s.sub} ${esc(s.note)}</div>`).join('')||'None yet'}`}
const resetB=b=>{if(confirm('Reset this block timer to zero? History and rewards are kept.'))save(s=>{s.ses.forEach(x=>{if(x.b==b)x.hide=true})})};
const V={
d(){const a=all(),n=a.filter(o=>done(o.t)).length,p=a.filter(o=>o.t.st==1).length,td=hrs(s=>ymd(s.start)==now()),mon=add(now(),-((new Date().getDay()+6)%7)),wk=hrs(s=>ymd(s.start)>=mon),c=S.cfg,last=S.act?.b??S.ses.at(-1)?.b;
return`<h2>Dashboard</h2>${c.exam?`<p><b>${Math.round((new Date(c.exam)-new Date(now()))/864e5)} days to your exam</b></p>`:''}${bar('Topics completed',n,a.length)}<p>${p} in progress, ${a.filter(o=>!done(o.t)&&!o.t.st).length} not started. Study total ${hrs().toFixed(1)} h. Revisions ${a.reduce((x,o)=>x+o.t.rev.length,0)}. PQs: ${S.pq.length} attempts, ${acc(S.pq)}. Coins ${coins().toFixed(2)} (earned ${(hrs()+bonus()).toFixed(2)}). Free time ${free().toFixed(1)} min. Streak ${streak()} days.</p>${bar('Today (hours)',+td.toFixed(2),c.day)}${bar('This week (hours)',+wk.toFixed(2),c.week)}
${last!=null?`<p><a href=#b${last}>Open last studied block</a></p>`:''}<h3>Subjects</h3>${[...new Set(a.map(o=>o.sub))].map(s=>{const l=a.filter(o=>o.sub==s);return bar(s,l.filter(o=>done(o.t)).length,l.length,`· ${hrs(x=>x.sub==s).toFixed(1)} h, ${l.filter(o=>o.t.rev.length).length} revised, PQ ${acc(S.pq.filter(x=>x.sub==s))}`)}).join('')}
<h3>Last 7 days</h3>${[6,5,4,3,2,1,0].map(i=>{const d=add(now(),-i),h=hrs(s=>ymd(s.start)==d);return bar(d+' hours',+h.toFixed(2),Math.max(c.day,Math.ceil(h)))}).join('')}
<h3>Weak topics</h3>${a.filter(o=>o.t.st==3||o.t.st==4).map(o=>`<div><a href=#b${o.b}>${esc(o.name)}</a> (revisited ${o.t.visits||0}) ${esc(o.t.note||'')}</div>`).join('')||'None marked'}`},
s(){return`<h2>Study blocks</h2><input placeholder="Search topics or blocks" value="${esc(q)}" onchange="q=this.value;render()">${q?all().filter(o=>(o.name+o.sub+BLOCKS[o.b].n+ST[o.t.st]).toLowerCase().includes(q.toLowerCase())).map(o=>`<p><a href=#b${o.b}>${esc(o.name)}</a></p>`).join(''):BLOCKS.map((x,b)=>bar(`<a href=#b${b}>${esc(x.n)}</a>`,all().filter(o=>o.b==b&&done(o.t)).length,all().filter(o=>o.b==b).length,`· ${hrs(s=>s.b==b).toFixed(1)} h`)).join('')}`},
r(){const a=all().filter(o=>due(o.t)).sort((x,y)=>due(x.t).localeCompare(due(y.t))),g=(h,f)=>{const l=a.filter(f);return`<details ${h!='Upcoming'?'open':''}><summary>${h} (${l.length})</summary>${l.map(row).join('')}</details>`};return'<h2>Revision centre</h2>'+g('Overdue',o=>due(o.t)<now())+g('Due today',o=>due(o.t)==now())+g('Upcoming',o=>due(o.t)>now())+'<h3>History</h3>'+all().flatMap(o=>o.t.rev.map((r,i)=>[r.d,`${r.d}: ${esc(o.name)}, revision ${i+1}, ${r.min} min ${esc(r.note)}`])).sort().reverse().map(x=>`<div>${x[1]}</div>`).join('')},
p(){return`<h2>PQ centre</h2><p>${acc(S.pq)}</p>${['Anatomy','Physiology','Biochemistry','Pathophysiology'].map(s=>`<div>${s}: ${acc(S.pq.filter(p=>p.sub==s))}</div>`).join('')}<h3>Blocks</h3>${BLOCKS.map((x,b)=>{const l=S.pq.filter(p=>p.b==b),z=l.at(-1);return`<p><a href=#b${b}>${esc(x.n)}</a><br>${acc(l)}${z&&z.c/z.n<.6?' <span class=late>try again</span>':''}</p>`}).join('')}`},
w(){return`<h2>Rewards</h2><p>Coins: ${coins().toFixed(2)} available, ${hrs().toFixed(2)} earned<br>Free time: ${free().toFixed(1)} min available, ${(hrs()*5).toFixed(1)} earned</p>${btn('Use free time','useFree()')} ${btn('Add reward','reward()')}${S.shop.map((r,i)=>`<section><b>${esc(r.name)}</b> ${r.price} coins<br>${esc(r.desc)} (redeemed ${r.used}×)<br>${btn('Redeem',`redeem(${i})`)} ${btn('Edit',`reward(${i})`)} ${btn('Delete',`delR(${i})`)}</section>`).join('')}<h3>Spending history</h3>${S.tx.slice().reverse().map(x=>`<div>${ymd(x.at)} ${esc(x.why)}: ${x.coin?x.coin+' coins':x.min+' min'}</div>`).join('')}<p>Earnings are recorded as study sessions in each block.</p>`},
x(){const c=S.cfg,f=(k,l,t)=>`<p>${l}<br><input type=${t} value="${esc(c[k])}" onchange="save(s=>{s.cfg.${k}=this.value})"></p>`;return`<h2>Settings</h2>${f('day','Daily target (hours)','number')}${f('week','Weekly target (hours)','number')}${f('exam','Exam date','date')}<p>Revision intervals in days, comma separated<br><input value="${c.int}" onchange="setInt(this.value)"></p>${btn('Light / dark','save(s=>{s.cfg.light=!s.cfg.light})')}<h3>Backups</h3>${btn('Export backup','exp()')}<p>Import backup<br><input type=file accept=.json onchange="imp(this.files[0])"></p>${btn('Show automatic backups','baks()')}<div id=bk></div><h3>Reset</h3>${btn('Reset study statistics and rewards',"wipe(s=>{s.ses=[];s.tx=[];s.act=null;Object.values(s.aw||{}).forEach(a=>a.coin=0)})")} ${btn('Reset rewards shop',"wipe(s=>{s.shop=[]})")} ${btn('Reset everything','wipe(s=>Object.assign(s,fresh()))')}`}};
const setInt=v=>{const a=v.split(',').map(Number);if(a.every(n=>n>0&&Number.isInteger(n)))save(s=>{s.cfg.int=a});else alert('Use whole numbers, e.g. 1,3,7,14,30')};
const wipe=f=>{if(prompt('This deletes data. Type DELETE to confirm.')=='DELETE')save(f)};
function exp(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify({...S,exported:new Date().toISOString()})],{type:'application/json'}));a.download='mb-backup-'+now()+'.json';a.click()}
const restore=o=>{if(!valid(o))return alert('Not a valid backup. Nothing changed.');if(confirm('Replace current data with this backup?'))save(s=>{for(const k in s)delete s[k];Object.assign(s,fresh(),o)})};
async function imp(f){try{restore(JSON.parse(await f.text()))}catch(e){alert('Could not read that file. Nothing changed.')}}
let BK=[];function baks(){const g=db.transaction('k').objectStore('k').get('bak');g.onsuccess=()=>{BK=g.result||[];$('bk').innerHTML=BK.map((b,i)=>btn('Restore '+new Date(b.at).toLocaleString(),`restore(BK[${i}].s)`)).join('')}}
function render(){const h=location.hash.slice(1)||'d',a=S.act;document.body.className=S.cfg.light?'light':'';
$('bar').innerHTML=a?`<span id=clk>${hms(el(a))}</span> ${btn(a.run?'Pause':'Resume','pause()')} ${btn('Stop','stop()')}<br><a href=#b${a.b}>${esc(BLOCKS[a.b].n)}</a> (${a.sub})`:'';
$('m').innerHTML=h[0]=='b'?block(+h.slice(1)):(V[h]||V.d)()}
onhashchange=()=>{render();scrollTo(0,0)};
setInterval(()=>{if(S?.act&&$('clk'))$('clk').textContent=hms(el(S.act))},1000);
const BON={block:2,subject:5,streak:3,rev:3,pq:1,week:2},bon=()=>({...BON,...S.cfg.bon});
const bonus=()=>Object.values(S.aw||{}).reduce((a,x)=>a+x.coin,0);
const monday=d=>add(d,-((new Date(d+'T12:00').getDay()+6)%7));
function award(s){S=s;s.aw||={};const B=bon(),a=all(),give=(k,why,coin=0)=>{s.aw[k]||={why,coin:+coin,at:Date.now()}},every=(l,f)=>l.length&&l.every(f),h=hrs(),mon=monday(now());
BLOCKS.forEach((x,b)=>{const l=a.filter(o=>o.b==b),pq=s.pq.filter(p=>p.b==b),need=pqSubs(b);
if(every(l,o=>done(o.t))){give('bl'+b,'Block completed: '+x.n,B.block);give('A1','First completed block')}
if(every(l,o=>o.t.rev.length>=s.cfg.int.length))give('rv'+b,'All revisions: '+x.n,B.rev);
if(need.length?need.every(n=>s.pqdone?.[b+'|'+n]||pq.some(p=>p.sub==n)):pq.length)give('pq'+b,'All PQs: '+x.n,B.pq)});
for(const n of new Set(a.map(o=>o.sub)))if(every(a.filter(o=>o.sub==n),o=>done(o.t))){give('su'+n,'Subject completed: '+n,B.subject);if(['Anatomy','Physiology','Biochemistry'].includes(n))give('m'+n,n+' Master')}
if(s.ses.length)give('A0','First study session');
for(const n of[10,50,100])if(h>=n)give('h'+n,n+' study hours');
if(streak()>=7){give('st','Seven-day study streak',B.streak)}
if(s.pq.some(p=>p.c==p.n))give('p100','First 100% PQ score');
if(a.reduce((n,o)=>n+o.t.rev.length,0)>=50)give('champ','Revision Champion (50 revisions)');
if(+s.cfg.week>0&&hrs(x=>ymd(x.start)>=mon)>=s.cfg.week)give('wk'+mon,'Weekly target, week of '+mon,B.week)}
const _save=save;save=fn=>_save(s=>{if(fn&&fn(s)===false)return false;award(s)});
const setT=(g,k,v)=>save(s=>{(s.cfg[g]||={})[k]=+v||0});
let CM=now().slice(0,7),CD=now(),F={sub:'',b:'',st:'',q:'',d:''};
const month=n=>{const d=new Date(CM+'-15T12:00');d.setMonth(d.getMonth()+n);CM=ymd(d).slice(0,7);render()};
const day=d=>{CD=d;CM=d.slice(0,7);render()};
V.c=()=>{const first=CM+'-01',start=monday(first),a=all(),wk=monday(CD);let g='';
for(let i=0;i<42;i++){const d=add(start,i),h=hrs(s=>ymd(s.start)==d),mark=a.some(o=>due(o.t)==d);g+=`<button style="padding:6px 0;margin:0;${d==CD?'border-color:var(--a)':''};opacity:${d.startsWith(CM)?1:.4}" onclick="day('${d}')">${+d.slice(8)}${mark?'*':''}<br><small>${h?h.toFixed(1)+'h':'&nbsp;'}</small></button>`}
const li=(t,l)=>`<h3>${t}</h3>${l.join('<br>')||'None'}`;
return`<h2>Calendar</h2>${btn('Previous','month(-1)')} <b>${CM}</b> ${btn('Next','month(1)')}<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:2px">${['M','T','W','T','F','S','S'].map(x=>`<center>${x}</center>`).join('')}${g}</div><small>* revision due</small><p>${btn('Previous day',`day('${add(CD,-1)}')`)} ${btn('Next day',`day('${add(CD,1)}')`)}<br>${btn('Previous week',`day('${add(CD,-7)}')`)} ${btn('Next week',`day('${add(CD,7)}')`)}</p><h3>${CD}</h3><p>Day: ${hrs(s=>ymd(s.start)==CD).toFixed(2)} h. Week: ${hrs(s=>monday(ymd(s.start))==wk).toFixed(2)} h.</p>`+
li('Sessions',S.ses.filter(s=>ymd(s.start)==CD).map(s=>`${esc(BLOCKS[s.b].n)}, ${s.sub}, ${hms(s.ms)}`))+
li('Topics first read',a.filter(o=>o.t.read==CD).map(o=>esc(o.name)))+
li('Revisions done',a.filter(o=>o.t.rev.some(r=>r.d==CD)).map(o=>esc(o.name)))+
li('Revisions due',a.filter(o=>due(o.t)==CD).map(o=>esc(o.name)))+
li('PQ attempts',S.pq.filter(p=>p.d==CD).map(p=>`${p.sub} ${p.type}: ${acc([p])}`))};
V.r=()=>{const a=all(),l=a.filter(o=>due(o.t)&&(!F.sub||o.sub==F.sub)&&(F.b===''||o.b==F.b)&&(F.st===''||o.t.rev.length+1==F.st)&&(!F.d||due(o.t)==F.d)&&o.name.toLowerCase().includes(F.q.toLowerCase())).sort((x,y)=>due(x.t).localeCompare(due(y.t)));
const sel=(k,label,opts)=>`<select style="width:100%" onchange="F.${k}=this.value;render()"><option value="">${label}</option>${opts.map(([v,t])=>`<option value="${v}" ${String(F[k])===String(v)?'selected':''}>${esc(t)}</option>`).join('')}</select>`;
const g=(h,f)=>{const x=l.filter(o=>f(due(o.t)));return`<details ${h!='Upcoming'?'open':''}><summary>${h} (${x.length})</summary>${x.map(row).join('')}</details>`};
const hist=a.flatMap(o=>o.t.rev.map((r,i)=>[r.d,`${r.d}: ${esc(o.name)}, revision ${i+1}, ${r.min} min ${esc(r.note)}`])).sort().reverse();
return`<h2>Revision centre</h2><details><summary>Filters</summary>${sel('sub','All subjects',[...new Set(a.map(o=>o.sub))].map(x=>[x,x]))}${sel('b','All blocks',BLOCKS.map((x,i)=>[i,x.n]))}${sel('st','All stages',S.cfg.int.map((_,i)=>[i+1,'Revision '+(i+1)]))}<input placeholder=Topic value="${esc(F.q)}" onchange="F.q=this.value;render()"> <input type=date value="${F.d}" onchange="F.d=this.value;render()"></details>`+g('Overdue',d=>d<now())+g('Due today',d=>d==now())+g('Upcoming',d=>d>now())+`<h3>Completed (${hist.length})</h3>`+hist.map(x=>`<div>${x[1]}</div>`).join('')};
const _d=V.d;V.d=()=>{const mon=monday(now()),t=S.cfg.sub||{};return _d()+'<h3>Subject targets this week</h3>'+(Object.keys(t).filter(k=>t[k]>0).map(k=>{const h=hrs(s=>s.sub==k&&ymd(s.start)>=mon);return bar(k+' (hours)',+h.toFixed(2),t[k],`· ${Math.max(0,t[k]-h).toFixed(1)} h left`)}).join('')||'<a href=#x>Set targets</a>')};
const _b=block;block=b=>{const t=S.cfg.blk?.[b]||0;return _b(b)+`<h3>Block target</h3><input type=number value="${t||''}" placeholder=Hours onchange="setT('blk',${b},this.value)">${t?bar('Hours studied',+hrs(s=>s.b==b).toFixed(2),t):''}`};
const _w=V.w;V.w=()=>_w()+`<h3>Bonus coins: ${bonus()}</h3>${Object.values(S.aw||{}).filter(x=>x.coin).map(x=>`<div>${ymd(x.at)} ${esc(x.why)}: +${x.coin}</div>`).join('')}<h3>Achievements</h3>${Object.values(S.aw||{}).filter(x=>!x.coin).map(x=>`<div>🏅 ${esc(x.why)}</div>`).join('')||'Start a study session to earn your first'}`;
const _x=V.x;V.x=()=>_x()+'<h3>Weekly subject targets (hours)</h3>'+['Anatomy','Physiology','Biochemistry','Pathophysiology'].map(n=>`<p>${n}<br><input type=number value="${S.cfg.sub?.[n]||''}" onchange="setT('sub','${n}',this.value)"></p>`).join('')+'<h3>Bonus coins</h3>'+Object.entries({block:'Complete a block',subject:'Complete a subject',streak:'Seven-day streak',rev:'All block revisions',pq:'All block PQs',week:'Weekly target'}).map(([k,l])=>`<p>${l}<br><input type=number value="${bon()[k]}" onchange="setT('bon','${k}',this.value)"></p>`).join('');
const ORIG=JSON.stringify(BLOCKS),CORE=['Anatomy','Physiology','Biochemistry','Pathophysiology'];
const E=(s=S)=>{const e=s.cfg.ed||={};e.ren||={};e.bren||={};e.hide||={};e.add||=[];e.blocks||=[];e.pq||={};return e};
function apply(){const e=E(),x=JSON.parse(ORIG);e.blocks.forEach(n=>x.push({n,t:[]}));e.add.forEach(([b,s,n])=>x[b]?.t.push([s,n]));x.forEach((v,b)=>v.n=e.bren[b]||v.n);BLOCKS.splice(0,BLOCKS.length,...x)}
const pqSubs=b=>E().pq[b]||[...new Set(BLOCKS[b].t.map(p=>p[0]))].filter(n=>CORE.includes(n));
const ask=(m,d='')=>(prompt(m,d)||'').trim();
const change=fn=>save(s=>fn(E(s)));
const renB=b=>{const n=ask('Block name',BLOCKS[b].n);if(n)change(e=>{e.bren[b]=n})};
function addT(b,sub){const n=ask('New topic name');if(!n)return;if(BLOCKS[b].t.some(p=>p[1]==n))return alert('That topic is already in this block.');sub||=ask('Subject','Anatomy');if(sub)change(e=>{e.add.push([b,sub,n])})}
function addB(){const n=ask('New block name'),t=n&&ask('First topic'),sub=t&&ask('Subject','Anatomy');if(sub)change(e=>{e.blocks.push(n);e.add.push([BLOCKS.length,sub,t])})}
const renT=(b,i)=>{const k=id(b,i),n=ask('Topic name',E().ren[k]||BLOCKS[b].t[i][1]);if(n)change(e=>{e.ren[k]=n})};
const hideT=(b,i)=>{const k=id(b,i);change(e=>{if(e.hide[k])delete e.hide[k];else e.hide[k]=1})};
const pqSec=(b,n,on)=>{const l=pqSubs(b).filter(x=>x!=n);if(on)l.push(n);change(e=>{e.pq[b]=l})};
const _b2=block;block=b=>{const x=BLOCKS[b];if(!x)return V.s();return _b2(b)+`<h3>PQ checklist</h3>${pqSubs(b).map(n=>`<label><input type=checkbox ${S.pqdone?.[b+'|'+n]||S.pq.some(p=>p.b==b&&p.sub==n)?'checked':''} ${S.pq.some(p=>p.b==b&&p.sub==n)?'disabled':''} onchange="tickPQ('${b}|${n}',this.checked)"> ${esc(n)} PQs (${S.pq.filter(p=>p.b==b&&p.sub==n).length} attempts)</label><br>`).join('')}
<details><summary>Edit this block</summary><p>Renaming or hiding keeps all progress.</p>${btn('Rename block',`renB(${b})`)} ${btn('Add topic',`addT(${b})`)}<h4>PQ sections</h4>${CORE.map(n=>`<label><input type=checkbox ${pqSubs(b).includes(n)?'checked':''} onchange="pqSec(${b},'${n}',this.checked)"> ${n}</label><br>`).join('')}<h4>Topics</h4>${x.t.map((p,i)=>{const k=id(b,i);return`<div>${esc(E().ren[k]||p[1])}<br>${btn('Rename',`renT(${b},${i})`)} ${btn(E().hide[k]?'Restore':'Hide',`hideT(${b},${i})`)}</div>`}).join('')}</details>`};
const _s=V.s;V.s=()=>_s()+'<p>'+btn('Add block','addB()')+'</p>';
const _x2=V.x;V.x=()=>_x2()+`<h3>Backups and reminders</h3>${[['bak','Hours between automatic backups',1],['rem','Remind me to export every (days)',7]].map(([k,l,d])=>`<p>${l}<br><input type=number min=1 value="${S.cfg[k]||d}" onchange="save(s=>{s.cfg.${k}=Math.max(1,+this.value||${d})})"></p>`).join('')}<p>Study reminder time (shown when the app is open)<br><input type=time value="${S.cfg.at||''}" onchange="save(s=>{s.cfg.at=this.value})"></p>`;
const _e=exp;exp=()=>{_e();save(s=>{s.lastExp=Date.now()})};
function remind(){let m='';if(S.ses.length&&Date.now()-(S.lastExp||0)>(S.cfg.rem||7)*864e5)m+=`<p class=late>Backup due. ${btn('Export now','exp()')}</p>`;
if(S.cfg.at&&new Date().toTimeString().slice(0,5)>=S.cfg.at&&hrs(s=>ymd(s.start)==now())<S.cfg.day)m+='<p>Study reminder: today’s target is still open.</p>';return m}
const _rd=render;render=()=>{apply();_rd();$('bar').innerHTML+=remind()};
const _aw=award;award=s=>{S=s;apply();_aw(s)};
let weak=()=>all().filter(o=>o.t.st==3||o.t.st==4||o.t.weak||o.t.und==1);
V.k=()=>`<h2>Weak topics</h2>${weak().map(o=>{const k=`ID(${o.b},${o.i})`;return`<section><a href=#b${o.b}>${esc(o.name)}</a><br><small>${ST[o.t.st]}${o.t.imp?', improving':''} · revisited ${o.t.visits||0} times</small>${o.t.note?`<div>${esc(o.t.note)}</div>`:''}${btn('Note',`note(${k})`)} ${btn('I revisited it',`edit(${k},t=>{t.visits=(t.visits||0)+1})`)} ${btn(o.t.imp?'Not improving':'Improving',`edit(${k},t=>{t.imp=!t.imp})`)} ${btn('Mastered',`setSt(${k},6)`)}</section>`}).join('')||'<p>Mark a topic Difficult or Needs revision and it will show here.</p>'}`;
function ranks(){const a=all(),l=BLOCKS.map((x,b)=>{const t=a.filter(o=>o.b==b);return{b,n:x.n,pc:t.length?t.filter(o=>done(o.t)).length/t.length:0,h:hrs(s=>s.b==b),rv:t.filter(o=>due(o.t)&&due(o.t)<=now()).length,pq:pqSubs(b).filter(s=>!S.pqdone?.[b+'|'+s]&&!S.pq.some(p=>p.b==b&&p.sub==s)).length}});
const g=(title,list,f)=>`<details><summary>${title}</summary>${list.slice(0,5).map(x=>`<div><a href=#b${x.b}>${esc(x.n)}</a>: ${f(x)}</div>`).join('')||'None'}</details>`,by=f=>[...l].sort((x,y)=>f(y)-f(x));
return g('Most completed blocks',by(x=>x.pc),x=>Math.round(x.pc*100)+'%')+g('Least completed blocks',by(x=>-x.pc),x=>Math.round(x.pc*100)+'%')+g('Most study time',by(x=>x.h).filter(x=>x.h),x=>x.h.toFixed(1)+' h')+g('Revisions outstanding',by(x=>x.rv).filter(x=>x.rv),x=>x.rv)+g('PQs incomplete',by(x=>x.pq).filter(x=>x.pq),x=>x.pq+' sets')}
function history(){const a=all(),days={},weeks={},total=hrs()||1;S.ses.forEach(s=>{const d=ymd(s.start),w=monday(d);days[d]=(days[d]||0)+s.ms/36e5;weeks[w]=(weeks[w]||0)+s.ms/36e5});a.forEach(o=>{if(o.t.read)days[o.t.read]||=0});
const list=(o,f)=>Object.keys(o).sort().reverse().map(f).join('')||'None yet';
return`<details><summary>Daily history</summary>${list(days,d=>`<div>${d}: ${days[d].toFixed(2)} h, ${a.filter(o=>o.t.read==d).length} topics completed</div>`)}</details><details><summary>Weekly history</summary>${list(weeks,w=>`<div>Week of ${w}: ${weeks[w].toFixed(2)} h</div>`)}</details><details><summary>Time by subject</summary>${[...new Set(S.ses.map(s=>s.sub))].map(n=>bar(esc(n),+hrs(s=>s.sub==n).toFixed(2),+total.toFixed(2))).join('')||'None yet'}</details>`}
const _d2=V.d;V.d=()=>_d2().replace('</h2>',`</h2><p>${S.act?`<a href=#b${S.act.b}>Resume active session</a><br>`:''}<a href=#r>Today's revisions (${all().filter(o=>due(o.t)&&due(o.t)<=now()).length})</a><br><a href=#p>Outstanding PQs</a><br><a href=#k>Weak topics (${weak().length})</a><br><a href=#w>Rewards: ${coins().toFixed(2)} coins</a></p>`)+ranks()+history();
let G={sub:'',st:'',sort:''};
V.s=()=>{const a=all(),on=q||G.sub||G.st!==''||G.sort;
const sel=(k,l,o)=>`<select onchange="G.${k}=this.value;render()"><option value="">${l}</option>${o.map(([v,t])=>`<option value="${v}" ${String(G[k])===String(v)?'selected':''}>${t}</option>`).join('')}</select> `;
let h=`<h2>Study blocks</h2><input placeholder="Search topics or blocks" value="${esc(q)}" onchange="q=this.value;render()"><br>`+sel('sub','All subjects',[...new Set(a.map(o=>o.sub))].map(x=>[x,x]))+sel('st','Any status',ST.map((x,i)=>[i,x]))+sel('sort','Block order',[['name','A to Z'],['status','By status']]);
if(on){const l=a.filter(o=>(!G.sub||o.sub==G.sub)&&(G.st===''||o.t.st==G.st)&&(o.name+o.sub+BLOCKS[o.b].n).toLowerCase().includes(q.toLowerCase()));if(G.sort=='name')l.sort((x,y)=>x.name.localeCompare(y.name));if(G.sort=='status')l.sort((x,y)=>y.t.st-x.t.st);h+=`<p>${l.length} topics</p>`+l.map(o=>`<p><a href=#b${o.b}>${esc(o.name)}</a><br><small>${o.sub}, ${ST[o.t.st]}</small></p>`).join('')}
else h+=BLOCKS.map((x,b)=>{const t=a.filter(o=>o.b==b);return bar(`<a href=#b${b}>${esc(x.n)}</a>`,t.filter(o=>done(o.t)).length,t.length,`· ${hrs(s=>s.b==b).toFixed(1)} h`)}).join('');return h+'<p>'+btn('Add block','addB()')+'</p>'};
const sum=k=>S.tx.reduce((a,x)=>a+(x[k]||0),0);
V.w=()=>{const earned=hrs()+bonus(),log=[...S.ses.map(s=>[s.end,`+${(s.ms/36e5).toFixed(3)} coins, +${(s.ms/72e4).toFixed(2)} min: studied ${esc(BLOCKS[s.b].n)}`]),...Object.values(S.aw||{}).filter(x=>x.coin).map(x=>[x.at,`+${x.coin} coins: ${esc(x.why)}`]),...S.tx.map(x=>[x.at,`-${x.coin?x.coin+' coins':x.min+' min'}: ${esc(x.why)}`])].sort((a,b)=>b[0]-a[0]);
return`<h2>Rewards</h2><p><b>Coins</b><br>Earned ${earned.toFixed(2)} (bonus ${bonus()})<br>Spent ${sum('coin').toFixed(2)}<br>Available ${coins().toFixed(2)}</p><p><b>Free time (minutes)</b><br>Earned ${(hrs()*5).toFixed(1)}<br>Spent ${sum('min').toFixed(1)}<br>Available ${free().toFixed(1)}</p>${btn('Take a break','useFree()')} ${btn('Add reward','reward()')}
${S.shop.map((r,i)=>`<section><b>${esc(r.name)}</b>: ${r.price} coins<br>${r.cat?esc(r.cat)+'<br>':''}${esc(r.desc)}<br><small>${r.used?'Redeemed '+r.used+' times':'Not yet redeemed'}</small><br>${btn('Redeem',`redeem(${i})`)} ${btn('Edit',`reward(${i})`)} ${btn('Delete',`delR(${i})`)}</section>`).join('')}
<details><summary>Transaction history</summary>${log.map(x=>`<div>${ymd(x[0])} ${x[1]}</div>`).join('')||'None yet'}</details><h3>Achievements</h3>${Object.values(S.aw||{}).filter(x=>!x.coin).map(x=>`<div>🏅 ${esc(x.why)}</div>`).join('')||'None yet'}`};
reward=i=>{const r=S.shop[i]||{},name=ask('Reward name',r.name||'');if(!name)return;const desc=ask('Description',r.desc||''),cat=ask('Category (optional)',r.cat||''),price=+prompt('Coin price',r.price||5);if(!(price>0))return alert('Price must be above 0.');save(s=>{s.shop[i??s.shop.length]={name,desc,cat,price,used:r.used||0}})};
useFree=()=>{const m=+prompt('Break length in minutes (from free time)','5');if(!(m>0))return;save(s=>{S=s;if(s.act?.run){alert('Pause your study timer first.');return false}if(m>free()+1e-9){alert('Not enough free time');return false}s.tx.push({at:Date.now(),min:m,why:'Break'});s.brk=Date.now()+m*6e4})};
const left=()=>S.brk>Date.now()?hms(S.brk-Date.now()):'finished';
const _rd5=render;render=()=>{_rd5();if(S.brk&&Date.now()-S.brk<36e5&&!S.act?.run)$('bar').innerHTML+=`<p>Break: <span id=brk>${left()}</span></p>`};
setInterval(()=>{if(S&&$('brk'))$('brk').textContent=left()},1000);
const delPQ=k=>{if(confirm('Delete this PQ attempt?'))save(s=>{s.pq=s.pq.filter(p=>p.id!=k)})};
const editS=k=>{const n=prompt('Session note',S.ses.find(s=>s.id==k)?.note||'');if(n!==null)save(s=>{const x=s.ses.find(s=>s.id==k);if(x)x.note=n})};
const _b5=block;block=b=>{if(!BLOCKS[b])return V.s();const p=S.pq.filter(p=>p.b==b),ss=S.ses.filter(s=>s.b==b);return _b5(b)+`<details><summary>Manage PQ attempts (${p.length})</summary>${p.slice().reverse().map(x=>`<div>${x.d} ${esc(x.sub)} ${x.type}: ${x.c}/${x.n} ${btn('Delete',`delPQ(${x.id})`)}</div>`).join('')}</details><details><summary>Edit session notes (${ss.length})</summary>${ss.slice().reverse().map(s=>`<div>${new Date(s.start).toLocaleString()} ${hms(s.ms)} ${btn('Edit note',`editS(${s.id})`)}</div>`).join('')}</details>`};
const tickPQ=(k,on)=>save(s=>{(s.pqdone||={})[k]=on});
const resetAllB=b=>wipe(s=>{for(const k in s.t)if(k.startsWith(b+'|'))delete s.t[k];s.pq=s.pq.filter(p=>p.b!=b);for(const k in s.pqdone||{})if(k.startsWith(b+'|'))delete s.pqdone[k];s.ses.forEach(x=>{if(x.b==b)x.hide=true});if(s.act?.b==b)s.act=null});
const _b6=block;block=b=>BLOCKS[b]?_b6(b)+`<h3>Reset this block</h3><p>Clears its topic statuses, revisions, PQs and timer. Session history and rewards stay.</p>${btn('Reset block progress',`resetAllB(${b})`)}`:V.s();
function chart(){const d=[6,5,4,3,2,1,0].map(i=>add(now(),-i)),h=d.map(x=>hrs(s=>ymd(s.start)==x)),t=+S.cfg.day||0,m=Math.max(t,...h,1),y=v=>110-v/m*100;
return`<h3>Hours, last 7 days (line = daily target)</h3><svg viewBox="0 0 280 130" width="100%" fill="currentColor" font-size="10" text-anchor="middle">${h.map((v,i)=>`<rect x="${i*40+8}" y="${y(v)}" width="24" height="${110-y(v)}" fill="var(--a)"/><text x="${i*40+20}" y="${y(v)-2}">${v?v.toFixed(1):''}</text><text x="${i*40+20}" y="124">${d[i].slice(8)}</text>`).join('')}<line x1="0" x2="280" y1="${y(t)}" y2="${y(t)}" stroke="currentColor" stroke-dasharray="4"/></svg>`}
function missed(){if(!S.ses.length)return'';const first=ymd(Math.min(...S.ses.map(s=>s.start))),days=[],weeks=[];
for(let i=1;i<=14;i++){const d=add(now(),-i),h=hrs(s=>ymd(s.start)==d);if(d>=first&&h<S.cfg.day)days.push(`${d}: ${h.toFixed(1)} h`)}
for(let i=1;i<=4;i++){const w=add(monday(now()),-7*i),h=hrs(s=>monday(ymd(s.start))==w);if(w>=monday(first)&&h<S.cfg.week)weeks.push(`Week of ${w}: ${h.toFixed(1)} h`)}
return`<details><summary>Missed targets (${days.length} days, ${weeks.length} weeks)</summary><p>Last 14 days and 4 weeks, compared with your current targets.</p>${[...days,...weeks].map(x=>`<div>${x}</div>`).join('')||'None'}</details>`}
const _d6=V.d;V.d=()=>_d6()+chart()+missed();
onerror=(m,f,l)=>{alert('App error: '+m+' (line '+l+'). Please screenshot this.')};
onunhandledrejection=e=>alert('App error: '+e.reason+'. Please screenshot this.');
async function check(){const r=[],t=async(n,f)=>{try{r.push((await f()?'✅ ':'❌ ')+n)}catch(e){r.push('❌ '+n+': '+esc(e.message))}};$('chk').textContent='Checking…';
await t('Progress can be saved and read back',async()=>{await save(s=>{s.check=Date.now()});return new Promise(y=>{const g=db.transaction('k').objectStore('k').get('s');g.onsuccess=()=>y(Date.now()-g.result.check<5000)})});
await t('All app files are stored for offline use',async()=>{const c=await caches.open('mb-v22');return(await c.keys()).length>=7});
await t('Offline service is running',()=>!!navigator.serviceWorker?.controller);
await t('Opened as an installed app',()=>matchMedia('(display-mode: standalone)').matches);
await t('Phone agreed to protect storage',()=>navigator.storage?.persisted());
await t('All 270 original topics are present',()=>JSON.parse(ORIG).slice(0,24).reduce((n,b)=>n+b.t.length,0)==270);
await t('Paused time is not counted',()=>el({acc:6e4,run:0})==6e4);
await t('Running time is counted from the clock',()=>Math.abs(el({acc:0,run:Date.now()-12e4})-12e4)<1000);
$('chk').innerHTML=r.join('<br>')+'<p>Version 22</p>'}
const _x7=V.x;V.x=()=>'<h2>Check my app</h2>'+btn('Run check','check()')+'<div id=chk></div>'+_x7();
const IC={d:'M4 11l8-7 8 7v9h-5v-6H9v6H4z',s:'M4 5h7v14H4zM13 5h7v14h-7z',r:'M20 12a8 8 0 1 1-3-6M17 2v5h-5',p:'M5 3h14v18H5zM8 12l3 3 5-6',c:'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5',w:'M12 3l3 6 6 1-4 4 1 7-6-3-6 3 1-7-4-4 6-1z',x:'M4 7h16M4 12h16M4 17h16M9 5v4M15 10v4M8 15v4'};
document.querySelectorAll('nav a').forEach(a=>a.insertAdjacentHTML('afterbegin',`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="${IC[a.hash[1]]}"/></svg>`));
const ring=(r,pc,col)=>`<circle cx="60" cy="60" r="${r}" fill="none" stroke="var(--l)" stroke-width="9"/>${pc?`<circle class="ring" cx="60" cy="60" r="${r}" fill="none" stroke="${col}" stroke-width="9" stroke-linecap="round" pathLength="100" stroke-dasharray="${pc} 100" transform="rotate(-90 60 60)"/>`:''}`;
V.d=()=>{const a=all(),pc=l=>l.length?l.filter(o=>done(o.t)).length/l.length*100:0,SU=[['Anatomy','var(--an)'],['Physiology','var(--ph)'],['Biochemistry','var(--bi)']],mon=monday(now()),c=S.cfg,td=hrs(s=>ymd(s.start)==now()),wk=hrs(s=>ymd(s.start)>=mon),last=S.act?.b??S.ses.at(-1)?.b,tg=c.sub||{};
const tile=(h,v,l)=>`<a href="#${h}"><b>${v}</b>${l}</a>`;
return`<h2>Your preparation</h2>${c.exam?`<p>${Math.round((new Date(c.exam)-new Date(now()))/864e5)} days to your exam</p>`:''}<section class=hero><svg viewBox="0 0 120 120">${SU.map(([n,col],i)=>ring(54-i*12,pc(a.filter(o=>o.sub==n)),col)).join('')}<text x="60" y="65" text-anchor="middle" font-size="15" font-weight="700" fill="currentColor">${Math.round(pc(a))}%</text></svg><div>${SU.map(([n,col])=>`<p style="color:${col}"><b>${Math.round(pc(a.filter(o=>o.sub==n)))}%</b> ${n}</p>`).join('')}</div></section>
<section>${bar('Today (hours)',+td.toFixed(2),c.day)}${bar('This week (hours)',+wk.toFixed(2),c.week)}${last!=null&&BLOCKS[last]?`<a href=#b${last}>Continue ${esc(BLOCKS[last].n)}</a>`:'<a href=#s>Choose a block to start</a>'}</section>
<div class=tiles>${tile('r',a.filter(o=>due(o.t)&&due(o.t)<=now()).length,'revisions due')}${tile('k',weak().length,'weak topics')}${tile('p',S.pq.length,'PQ attempts')}${tile('w',coins().toFixed(2),'coins')}${tile('c',streak(),'day streak')}${tile('w',Math.floor(free()),'free minutes')}</div>
<section>${chart()}</section><details><summary>All progress</summary>${bar('Topics completed',a.filter(o=>done(o.t)).length,a.length)}<p>${a.filter(o=>o.t.st==1).length} in progress, ${a.filter(o=>!done(o.t)&&!o.t.st).length} not started. ${hrs().toFixed(1)} h studied. ${a.reduce((n,o)=>n+o.t.rev.length,0)} revisions. PQs: ${acc(S.pq)}.</p>${[...new Set(a.map(o=>o.sub))].map(n=>{const l=a.filter(o=>o.sub==n);return bar(n,l.filter(o=>done(o.t)).length,l.length,`· ${hrs(s=>s.sub==n).toFixed(1)} h, ${l.filter(o=>o.t.rev.length).length} revised, PQ ${acc(S.pq.filter(p=>p.sub==n))}`)+(tg[n]>0?bar(n+' weekly target (h)',+hrs(s=>s.sub==n&&ymd(s.start)>=mon).toFixed(2),tg[n]):'')}).join('')}</details>${ranks()}${history()}${missed()}`};
let seen;const _r8=render;render=()=>{_r8();const h=location.hash.slice(1)||'d',m=$('m');document.querySelectorAll('nav a').forEach(a=>a.className=a.hash[1]==(h[0]=='b'||h=='k'?'s':h)?'on':'');if(seen!==h){seen=h;m.classList.remove('in');void m.offsetWidth;m.classList.add('in')}else m.classList.remove('in')};
IC.t='M12 8v5l3 2M9 2h6M12 5a8 8 0 1 0 .1 0';IC.m=IC.x;
document.querySelectorAll('nav a').forEach(a=>{a.querySelector('svg')?.remove();a.insertAdjacentHTML('afterbegin',`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${IC[a.hash[1]]}"/></svg>`)});
const part=()=>el(S.act)%36e5/36e3;
V.t=()=>{const a=S.act;return`<div class=focus><h2>Focus</h2>${a?`<p>${esc(BLOCKS[a.b].n)}<br>${a.sub}</p>`:`<select id=pick style="width:100%">${BLOCKS.flatMap((x,b)=>[...new Set(x.t.map(p=>p[0]))].map(s=>`<option value="${b}|${s}">${esc(x.n)} (${s})</option>`)).join('')}</select>`}
<svg viewBox="0 0 120 120">${ring(52,0)}<circle id=arc cx="60" cy="60" r="52" fill="none" stroke="var(--a)" stroke-width="9" stroke-linecap="round" pathLength="100" stroke-dasharray="${a?part():0} 100" transform="rotate(-90 60 60)"/><text id=big x="60" y="64" text-anchor="middle" font-size="19" font-weight="700" fill="currentColor">${hms(el(a))}</text><text x="60" y="80" text-anchor="middle" font-size="7" fill="currentColor">ring fills each hour = 1 coin</text></svg>
${a?`<button class=play onclick="pause()">${a.run?'Pause':'Resume'}</button> ${btn('Stop and save','stop()')}`:`<button class=play onclick="start(+$('pick').value.split('|')[0],$('pick').value.split('|')[1])">Start</button>`}</div>`};
V.m=()=>'<h2>More</h2><div class=menu>'+[['p','Past questions'],['c','Calendar and progress'],['w','Rewards'],['k','Weak topics'],['x','Settings and backups']].map(([h,l])=>`<a href=#${h}>${l}</a>`).join('')+'</div>';
let tab=0,tabFor;
function tabs(m,h){if(tabFor!==h){tabFor=h;tab=0}let cur=-1;[...m.children].forEach(e=>{const t=(e.tagName=='H3'?e.textContent:e.tagName=='DETAILS'&&!e.classList.contains('tc')?e.querySelector('summary').textContent:'');if(t)cur=/PQ|Past/.test(t)?1:/session|target|Edit|Reset/i.test(t)?2:0;if(cur>=0)e.hidden=cur!=tab});
m.querySelector('h3')?.insertAdjacentHTML('beforebegin',`<div class=tabs>${['Topics','PQs','More'].map((n,i)=>`<button class="${i==tab?'on':''}" onclick="tab=${i};render()">${n}</button>`).join('')}</div>`)}
const _r9=render;render=()=>{_r9();if(!S.cfg.skin){save(s=>{s.cfg.skin=1;s.cfg.light=true});return}const h=location.hash.slice(1)||'d',m=$('m');
const on=h[0]=='b'?'s':'pcwkxqeafghijnoul'.includes(h)?'m':h;document.querySelectorAll('nav a').forEach(a=>a.className=a.hash[1]==on?'on':'');
if(h=='t')$('bar').innerHTML='';if(h[0]=='b')tabs(m,h);
if(h=='d'){const s=m.querySelectorAll('section');s[1]?.classList.add('cont');s[2]?.classList.add('dark')}};
setInterval(()=>{if(S?.act&&$('big')&&$('arc')){$('big').textContent=hms(shown());$('arc').setAttribute('stroke-dasharray',(S.act.limit?el(S.act)/S.act.limit*100:part())+' 100')}},1000);
const EM=['❤️','🫁','🍽️','🧪','💧','🤰','🧠','👁️','🩸','⚖️','🦴','🖐️','🧬','⚗️','🍞','🥑','🥚','🧬','⚡','🥗','🔬','📌','🧩','🥼'],HU=['#ef5350','#29a8e0','#f59e0b','#a1724e','#3b82f6','#ec4899','#8b5cf6','#14b8a6','#dc2626','#f97316','#64748b','#d97757','#22c55e'];
let grp=0;
const card=(b,a,n)=>{const t=a.filter(o=>o.b==b),d=t.filter(o=>done(o.t)).length,p=t.length?Math.round(d/t.length*100):0,h=HU[b%13];
return`<a class=bc href=#b${b} style="--h:${h};animation-delay:${Math.min(n,8)*40}ms"><i>${EM[b]||'📘'}</i><div><b>${esc(BLOCKS[b].n)}</b><small>${d} of ${t.length} topics · ${hrs(s=>s.b==b).toFixed(1)} h</small></div><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17" fill="none" stroke="var(--l)" stroke-width="4"/>${p?`<circle cx="20" cy="20" r="17" fill="none" stroke="${h}" stroke-width="4" stroke-linecap="round" pathLength="100" stroke-dasharray="${p} 100" transform="rotate(-90 20 20)"/>`:''}<text x="20" y="24" text-anchor="middle" font-size="10" font-weight="700" fill="currentColor">${p}%</text></svg></a>`};
const _s10=V.s;V.s=()=>{const old=_s10();if(q||G.sub||G.st!==''||G.sort)return old;const a=all(),ids=BLOCKS.map((_,b)=>b).filter(b=>!grp||(b<13?1:b<22?2:3)==grp);
return old.slice(0,old.indexOf('<div>'))+`<div class=chips>${['All','Systems','Biochemistry','Papers and practicals'].map((n,i)=>`<button class="${grp==i?'on':''}" onclick="grp=${i};render()">${n}</button>`).join('')}</div>`+ids.map((b,n)=>card(b,a,n)).join('')+btn('Add block','addB()')};
const MARK=['○','◐','✓','!','↻','★','🏆'];
function tc(o,where){const t=o.t,d=due(t),k=`ID(${o.b},${o.i})`;
return`<details class=tc style="--h:${HU[o.b%13]}" ${OPEN[o.k]?'open':''} data-k="${o.b}-${o.i}" ontoggle="OPEN[ID(${o.b},${o.i})]=this.open"><summary><i>${EM[o.b]||'📘'}</i><div><b>${esc(o.name)}</b><small>${where?esc(BLOCKS[o.b].n)+' · ':''}${esc(o.sub)} · ${ST[t.st]}${d?` · <span class="${d<now()?'late':''}">due ${d}</span>`:''}</small></div><em class="${t.st?'got':''}">${MARK[t.st]}</em></summary><div class=ctl>
<select onchange="setSt(${k},this.value)">${ST.map((s,j)=>`<option value=${j} ${j==t.st?'selected':''}>${s}</option>`).join('')}</select><p><small>${t.rev.length} revisions${t.rev.length?', last '+t.rev.at(-1).d:''}</small></p>${btn('Log revision '+(t.rev.length+1),`revise(${k})`)} ${d?btn('Reschedule',`resched(${k})`):''} ${btn('Note',`note(${k})`)}${t.note?`<p>${esc(t.note)}</p>`:''}${where?`<p><a href=#b${o.b}>Open block</a></p>`:''}</div></details>`}
row=o=>tc(o);
const _s11=V.s;V.s=()=>{const old=_s11(),at=old.search(/<p>\d+ topics<\/p>/);if(at<0)return old;
const l=all().filter(o=>(!G.sub||o.sub==G.sub)&&(G.st===''||o.t.st==G.st)&&(o.name+o.sub+BLOCKS[o.b].n).toLowerCase().includes(q.toLowerCase()));if(G.sort=='name')l.sort((x,y)=>x.name.localeCompare(y.name));if(G.sort=='status')l.sort((x,y)=>y.t.st-x.t.st);
return old.slice(0,at)+`<p>${l.length} topics</p>`+l.map(o=>tc(o,true)).join('')+btn('Add block','addB()')};
const LV={und:['Understanding: not rated','Poor','Fair','Strong'],conf:['Confidence: not rated','Low','Medium','High'],pri:['Exam importance: normal','High','Very high']};
const setF=(k,f,v)=>edit(k,t=>{t[f]=+v});
const fields=(o,k)=>Object.entries(LV).map(([f,l])=>`<select aria-label="${f}" onchange="setF(${k},'${f}',this.value)">${l.map((n,i)=>`<option value=${i} ${(o.t[f]||0)==i?'selected':''}>${i&&f!='pri'?(f=='und'?'Understanding: ':'Confidence: ')+n:i?'Exam importance: '+n:n}</option>`).join('')}</select>`).join('');
const _tc=tc;tc=(o,w)=>_tc(o,w).replace('</select>',()=>'</select>'+fields(o,`ID(${o.b},${o.i})`));
const nextGap=(t,r)=>{const I=S.cfg.int,s=t.step??t.rev.length,at=n=>I[Math.min(n,I.length-1)];
return r=='Again'?[0,1]:r=='Hard'?[s,Math.max(1,Math.round(at(s)*.6))]:r=='Good'?[s+1,at(s+1)]:[s+2,Math.round(at(s+2)*1.3)]};
const closeR=()=>$('ov')?.remove();
revise=k=>{closeR();const t=T(k),d=document.createElement('div');d.id='ov';d.innerHTML=`<div><h3>How well did you recall it?</h3><input id=rm type=number min=0 value=20 aria-label=Minutes> minutes<br><input id=rn placeholder="Notes (optional)">${['Again','Hard','Good','Easy'].map(r=>`<button onclick="rate('${k.replace(/['\\]/g,'\\$&').replace(/"/g,'&quot;')}','${r}')">${r}<small> next in ${nextGap(t,r)[1]} d</small></button>`).join('')}<button onclick="closeR()">Cancel</button></div>`;document.body.appendChild(d)};
const rate=(k,r)=>{const m=+$('rm').value||0,n=$('rn').value;closeR();edit(k,t=>{const[step,gap]=nextGap(t,r);t.read||=now();t.rev.push({d:now(),min:m,note:n,rating:r});t.step=step;t.due=add(now(),gap);t.weak=r=='Again'})};
const go=(b,i)=>{OPEN[id(b,i)]=true;location.hash='#b'+b};
const mastered=t=>t.st==6||(t.und==3&&t.rev.length>=2&&!t.weak);
function plan(){const a=all(),due_=a.filter(o=>due(o.t)&&due(o.t)<=now()).sort((x,y)=>due(x.t).localeCompare(due(y.t))||(y.t.pri||0)-(x.t.pri||0)),
wk=weak().filter(o=>!due_.some(d=>d.k==o.k)).sort((x,y)=>(y.t.pri||0)-(x.t.pri||0)),
left=a.filter(o=>!done(o.t)),days=S.cfg.exam?Math.round((new Date(S.cfg.exam)-new Date(now()))/864e5):0,f=info(),ord=order(),pace=f?f.pace:0,
fresh_=left.filter(o=>!wk.some(w=>w.k==o.k)).sort((x,y)=>(y.t.st==1)-(x.t.st==1)||(y.t.pri||0)-(x.t.pri||0)||ord.indexOf(x.b)-ord.indexOf(y.b)),
pick=[...due_.slice(0,5).map(o=>[o,due(o.t)<now()?'Overdue revision':'Revision due']),...wk.slice(0,2).map(o=>[o,'Weak topic']),...fresh_.slice(0,f?.off?0:Math.min(pace||2,3)).map(o=>[o,o.t.st==1?'Finish reading':'New topic'])];
return`<div class=plan><h3>Today's priorities</h3>${due_.length?'':'<p><small>Your revision queue is clear.</small></p>'}${pick.map(([o,why])=>`<button onclick="go(${o.b},${o.i})"><small>${why} · ${esc(BLOCKS[o.b].n)}</small><br>${esc(o.name)}</button>`).join('')}${due_.length>5?`<p><a href=#r>${due_.length-5} more revisions due</a></p>`:''}
<p><small>${pace?`${left.length} topics unread: about ${pace} a study day. <a href=#e>Open planner</a>`:'<a href=#e>Set up your exam plan</a>'}<br>Coverage ${Math.round((a.length-left.length)/(a.length||1)*100)}% · Mastery ${Math.round(a.filter(o=>mastered(o.t)).length/(a.length||1)*100)}%</small></p></div>`}
const _d13=V.d;V.d=()=>_d13().replace('<section class=hero>',()=>plan()+'<section class=hero>');
const preCopy=()=>{const g=db.transaction('k').objectStore('k').get('pre13');g.onsuccess=()=>g.result?restore(g.result):alert('No pre-upgrade copy on this phone.')};
const _x13=V.x;V.x=()=>_x13()+'<h3>Before this upgrade</h3>'+btn('Restore pre-upgrade copy','preCopy()');
const keepOld=()=>new Promise(y=>{const x=db.transaction('k','readwrite'),o=x.objectStore('k'),a=o.get('s'),b=o.get('pre13');b.onsuccess=()=>{if(a.result&&!b.result)o.put(a.result,'pre13')};x.oncomplete=x.onabort=y});
function parseQ(text){const good=[],bad=[];text.replace(/\r/g,'').split(/\n\s*\n/).forEach(ch=>{if(!ch.trim())return;const x={q:'',o:[],a:'',ex:''};let at='q';
ch.trim().split('\n').forEach(l=>{l=l.trim();let m;if(m=l.match(/^(?:answer|ans)\s*[:\-]\s*(.*)/i)){at='a';x.a=m[1]}else if(m=l.match(/^(?:explanation|exp)\s*[:\-]\s*(.*)/i)){at='ex';x.ex=m[1]}else if((at=='q'||at=='o')&&x.q&&(m=l.match(/^\(?([A-Ea-e])[.)]\s*(.*)/))&&m[1].toUpperCase()=='ABCDE'[x.o.length]){at='o';x.o.push(m[2])}else if(at=='o')x.o[x.o.length-1]+=' '+l;else x[at]+=(x[at]?'\n':'')+l});
x.q=x.q.replace(/^(?:q\s*\d*\s*[:.)]|\d+\s*[.)])\s*/i,'');const c=x.a.toUpperCase().replace(/[\s,]/g,'');
if(x.o.length>1){if(c.length==x.o.length&&/^[TF]+$/.test(c)){x.type='tf';x.a=c}else if(/^[A-E]\.?$/.test(c)&&'ABCDE'.indexOf(c[0])<x.o.length){x.type='one';x.a=c[0]}}else if(x.a&&!x.o.length)x.type='th';
x.q&&x.type?good.push(x):bad.push(ch.trim().slice(0,50))});return{good,bad}}
let QF={b:0,sub:'Anatomy',k:'',pb:'',ps:'',wrong:false,n:20},P=null;
const lastAtt=id=>(S.att||[]).filter(a=>a.q==id).at(-1);
const opts=(l,v)=>l.map(([x,n])=>`<option value="${x}" ${String(x)===String(v)?'selected':''}>${esc(n)}</option>`).join('');
function qbImport(){const{good,bad}=parseQ($('qbt').value);if(!good.length)return alert('No complete question found. Check the format and the Answer line.');
if(!confirm(`Add ${good.length} questions?${bad.length?` ${bad.length} will be skipped, starting: ${bad[0]}`:''}`))return;const{b,sub,k}=QF;
save(s=>{s.qb||=[];good.forEach((x,i)=>s.qb.push({...x,id:Date.now()+i,b:+b,sub,k}))})}
const qbDel=id=>{if(confirm('Delete this question?'))save(s=>{s.qb=s.qb.filter(q=>q.id!=id)})};
let qbPool=()=>(S.qb||[]).filter(q=>(QF.pb===''||q.b==QF.pb)&&(!QF.ps||q.sub==QF.ps)&&(!QF.wrong||lastAtt(q.id)?.ok===false));
function qbStart(){const l=qbPool().map(q=>[Math.random(),q]).sort((a,b)=>a[0]-b[0]).slice(0,+QF.n||20).map(x=>x[1]);if(!l.length)return alert('No questions match.');P={id:Date.now(),l,i:0,c:0,at:Date.now(),done:null,tf:[]};render()}
function qbMark(ans,ok){if(!P||P.done)return;const q=P.l[P.i],sec=Math.round((Date.now()-P.at)/1000),sid=P.id;P.done={ans,ok};if(ok)P.c++;
save(s=>{(s.att||=[]).push({q:q.id,at:Date.now(),ans,ok,sec});const key=sid+'-'+q.b+'-'+q.sub;let e=s.pq.find(p=>p.id==key);if(!e)s.pq.push(e={id:key,b:q.b,sub:q.sub,type:'MCQ',n:0,c:0,note:'Question bank',d:now()});e.n++;if(ok)e.c++;if(!ok&&q.k)(s.t[q.k]||={st:0,rev:[]}).weak=true})}
const qbTF=(i,v)=>{P.tf[i]=v;render()};
const qbCheck=()=>{const q=P.l[P.i],a=[...q.a].map((_,i)=>P.tf[i]||'-').join('');if(a.includes('-'))return alert('Mark every statement T or F.');qbMark(a,a==q.a)};
const qbNext=()=>{P.i++;P.done=null;P.tf=[];P.shown=false;P.at=Date.now();render()};
const qbNote=id=>{const q=S.qb.find(q=>q.id==id),n=prompt('Your correction or explanation',q.my||'');if(n!==null)save(s=>{s.qb.find(q=>q.id==id).my=n})};
function qbPlay(){const q=P.l[P.i];if(!q)return`<h2>Finished</h2><section>${P.c} of ${P.l.length} correct</section>${btn('Back to question bank','P=null;render()')}`;const d=P.done;
let h=`<h2>Question ${P.i+1} of ${P.l.length}</h2>${btn('Exit','P=null;render()')}<section style="white-space:pre-line">${esc(q.q)}</section>`;
if(q.type=='one')h+=q.o.map((o,i)=>{const L='ABCDE'[i];return`<button style="display:block;width:100%;text-align:left" onclick="qbMark('${L}',${L==q.a})">${d&&L==q.a?'✅ ':d&&L==d.ans?'❌ ':''}${L}. ${esc(o)}</button>`}).join('');
if(q.type=='tf')h+=q.o.map((o,i)=>`<section>${'ABCDE'[i]}. ${esc(o)}<br>${['T','F'].map(v=>btn((P.tf[i]==v?'● ':'')+(v=='T'?'True':'False'),`qbTF(${i},'${v}')`)).join(' ')}${d?` <b>${q.a[i]==P.tf[i]?'✅':'❌'} ${q.a[i]=='T'?'True':'False'}</b>`:''}</section>`).join('')+(d?'':btn('Check answers','qbCheck()'));
if(q.type=='th')h+=!P.shown?btn('Show answer','P.shown=true;render()'):`<section style="white-space:pre-line">${esc(q.a)}</section>${d?'':btn('I got it',"qbMark('self',true)")+' '+btn('I missed it',"qbMark('self',false)")}`;
if(d)h+=`<section><b>${d.ok?'Correct':'Not quite'}</b><p>${esc(q.ex)}</p>${q.my?`<p>Your note: ${esc(q.my)}</p>`:''}${btn('Add note',`qbNote(${q.id})`)} ${btn('Next','qbNext()')}</section>`;return h}
V.q=()=>{if(P)return qbPlay();const bl=BLOCKS.map((x,i)=>[i,x.n]),subs=['Anatomy','Physiology','Biochemistry','Pathophysiology'].map(x=>[x,x]),all_=S.qb||[],miss=all_.filter(q=>lastAtt(q.id)?.ok===false),sel=(k,o,extra='')=>`<select style="width:100%" onchange="QF.${k}=this.value;${extra}render()">${opts(o,QF[k])}</select>`;
return`<h2>Question bank</h2><p>${all_.length} questions, ${miss.length} in your mistake notebook</p><section><h3>Practise</h3>${sel('pb',[['','All blocks'],...bl])}${sel('ps',[['','All subjects'],...subs])}<label><input type=checkbox ${QF.wrong?'checked':''} onchange="QF.wrong=this.checked;render()"> Only my mistakes</label><p>How many: <input type=number min=1 value="${QF.n}" onchange="QF.n=this.value"></p>${btn(`Start (${qbPool().length} available)`,'qbStart()')}</section>
<details><summary>Add or paste questions</summary><p><small>Leave a blank line between questions.<br>Q: stem<br>A) option<br>B) option<br>Answer: B (or TFTFT for true/false)<br>Explanation: optional<br>For theory, give no options.</small></p>${sel('b',bl,"QF.k='';")}${sel('sub',subs)}${sel('k',[['','Any topic'],...all().filter(o=>o.b==QF.b).map(o=>[o.k,o.name])])}<textarea id=qbt rows=9 style="width:100%;box-sizing:border-box" placeholder="Paste here"></textarea>${btn('Add questions','qbImport()')}</details>
<details><summary>Mistake notebook (${miss.length})</summary>${miss.map(q=>`<section>${esc(q.q)}<br><small>${esc(BLOCKS[q.b]?.n)}</small><p>Answer: ${esc(q.a)}</p>${q.my?`<p>${esc(q.my)}</p>`:''}${btn('Note',`qbNote(${q.id})`)}</section>`).join('')||'No mistakes waiting.'}</details>
<details><summary>Manage questions (${all_.length})</summary>${all_.map(q=>`<section>${esc(q.q.slice(0,90))}<br>${btn('Delete',`qbDel(${q.id})`)}</section>`).join('')}</details>`};
const qbLink='<p><a href=#q>Open question bank and mistake notebook</a></p>';
const _p14=V.p;V.p=()=>_p14().replace('</h2>','</h2>'+qbLink);
const _m14=V.m;V.m=()=>_m14().replace('<div class=menu>','<div class=menu><a href=#q>Question bank</a>');
function diagnose(){const map={},ids={};(S.qb||[]).forEach(q=>{if(q.k)ids[q.id]=q.k});(S.att||[]).forEach(a=>{if(ids[a.q])(map[ids[a.q]]||=[]).push(a)});
return all().map(o=>{const t=o.t,since=t.rec?.passed||0,sd=since?ymd(since):'',why=[];let score=0;const sig=(n,w)=>{score+=n;why.push(w)};
if(t.st==3)sig(2,'marked Difficult');if(t.st==4)sig(1,'marked Needs revision');if(t.weak)sig(3,'could not recall it');if(t.und==1)sig(2,'poor understanding');if(t.conf==1)sig(1,'low confidence');
const r=t.rev.at(-1);if(r?.rating=='Hard'&&r.d>sd)sig(1,'hard to recall');
const h=(map[o.k]||[]).filter(a=>a.at>since),pc=l=>l.filter(a=>a.ok).length/l.length;
if(h.length>=2&&pc(h)<.6)sig(h.length>=4?4:2,`${Math.round(pc(h)*100)}% on questions`);if(h.length>=6&&pc(h.slice(-3))<pc(h.slice(-6,-3)))sig(1,'scores falling');
const d=due(t);if(d&&d<add(now(),-14))sig(1,'revision long overdue');
return{...o,score,why,level:score>=4?'Critical':'Needs improvement'}}).filter(o=>o.score).sort((a,b)=>b.score-a.score||(b.t.pri||0)-(a.t.pri||0))}
weak=diagnose;
const rec=(k,fn)=>edit(k,t=>{t.rec||={s:[]};fn(t.rec,t)});
const recStep=(k,n,on)=>rec(k,r=>{r.s[n]=on});
const recGap=(k,v)=>rec(k,r=>{r.gap=v});
const recPlan=k=>rec(k,r=>{r.retest=add(now(),3)});
function passT(t){t.weak=false;if(t.und==1)t.und=2;if(t.conf==1)t.conf=2;t.rec={s:[],gap:t.rec?.gap,passed:Date.now()}}
const recPass=k=>{if(confirm('Did you pass the retest without notes?'))edit(k,t=>{passT(t);if(t.st==3||t.st==4)t.st=5})};
const recFail=k=>rec(k,(r,t)=>{r.s=[];delete r.retest;t.weak=true;t.visits=(t.visits||0)+1});
const recMaster=k=>edit(k,t=>{passT(t);t.st=6});
const recPractise=(b,k)=>{QF.pb=b;QF.ps='';QF.tk=k;QF.wrong=false;P=null;location.hash='#q'};
const _pool=qbPool;qbPool=()=>_pool().filter(q=>!QF.tk||q.k==QF.tk);
const _q15=V.q;V.q=()=>{const h=_q15();return!P&&QF.tk?h.replace('</h2>',()=>`</h2><p>Practising one topic only. ${btn('Show all topics',"QF.tk='';QF.pb='';render()")}</p>`):h};
function wcard(o){const k=`ID(${o.b},${o.i})`,r=o.t.rec||{s:[]},steps=['Revisit the topic and find the gap','Active recall without notes','Attempt targeted questions','Review and explain mistakes'],n=(S.qb||[]).filter(q=>q.k==o.k).length,ready=steps.every((_,i)=>r.s[i]);
return`<details class=tc style="--h:${o.level=='Critical'?'#ef4444':'#f59e0b'}" ${OPEN['w'+o.k]?'open':''} ontoggle="OPEN['w'+${k}]=this.open"><summary><i>${EM[o.b]||'📘'}</i><div><b>${esc(o.name)}</b><small>${o.level} · ${o.why.join(', ')}${o.t.imp?' · improving':''}</small></div></summary><div class=ctl>
<input style="width:100%;box-sizing:border-box" placeholder="What exactly is the gap?" value="${esc(r.gap||'')}" onchange="recGap(${k},this.value)">${steps.map((s,i)=>`<p><label><input type=checkbox ${r.s[i]?'checked':''} onchange="recStep(${k},${i},this.checked)"> ${i+1}. ${s}</label></p>`).join('')}
${n?btn(`Practise ${n} questions`,`recPractise(${o.b},${k})`):'<p><small>Tag questions with this topic in the question bank to practise here.</small></p>'}
<p><b>5. Retest</b> ${r.retest?`on ${r.retest}`:''}</p>${!r.retest?(ready?btn('Schedule retest in 3 days',`recPlan(${k})`):'<small>Tick steps 1–4 to schedule it.</small>'):r.retest<=now()?btn('Passed',`recPass(${k})`)+' '+btn('Still weak',`recFail(${k})`):''}
<p>${btn('Note',`note(${k})`)} ${btn('I revisited it',`edit(${k},t=>{t.visits=(t.visits||0)+1})`)} ${btn(o.t.imp?'Not improving':'Improving',`edit(${k},t=>{t.imp=!t.imp})`)} ${btn('Mastered',`recMaster(${k})`)}</p><small>Revisited ${o.t.visits||0} times. ${esc(o.t.note||'')}</small><p><a href=#b${o.b}>Open block</a></p></div></details>`}
V.k=()=>{const w=diagnose(),keep=all().filter(o=>o.t.rec?.passed&&!w.some(x=>x.k==o.k));
return`<h2>Weak topics</h2>${['Critical','Needs improvement'].map(l=>{const x=w.filter(o=>o.level==l);return`<h3>${l} (${x.length})</h3>${x.map(wcard).join('')||'<p>None.</p>'}`}).join('')}<details><summary>Maintenance (${keep.length})</summary>${keep.map(o=>`<p><a href=#b${o.b}>${esc(o.name)}</a><br><small>Recovered ${ymd(o.t.rec.passed)}. Keep to the normal revision cycle.</small></p>`).join('')||'Recovered topics appear here.'}</details>`};
const PH=[['First coverage','Cover all topics and build understanding.',.45],['Consolidation','First revisions and difficult areas.',.25],['Exam preparation','Past questions, practicals, spotters, timed practice.',.2],['Final revision','Rapid recall, high-yield points, mistakes, mocks.',.1]];
const cfgP=(s=S)=>{const p=s.cfg.plan||={};p.hrs||=Array(7).fill(+s.cfg.day||4);p.off||='';p.min||=90;p.pq||=[10,20,40,30];p.order||=[];return p};
const wd=d=>(new Date(d+'T12:00').getDay()+6)%7;
function sdays(a,b){const p=cfgP(),off=p.off.split(/[\s,]+/),l=[];for(let d=a,i=0;d<b&&i<1500;d=add(d,1),i++)if(+p.hrs[wd(d)]>0&&!off.includes(d))l.push(d);return l}
const order=()=>{const o=cfgP().order.filter(b=>BLOCKS[b]);return[...o,...BLOCKS.map((_,i)=>i).filter(i=>!o.includes(i))]};
const unread=()=>all().filter(o=>!done(o.t));
function info(){const p=cfgP(),ex=S.cfg.exam,left=unread().length;if(!ex||ex<=now())return null;const st=p.start||now(),n=sdays(st,ex).length,el_=sdays(st,now()).length,rem=sdays(now(),ex),ends=[];PH.reduce((a,x)=>{ends.push(Math.ceil((a+x[2])*n));return a+x[2]},0);
let ph=ends.findIndex(e=>el_<e);if(ph<0)ph=3;const span=ph?rem.length:Math.max(1,ends[0]-el_),base=p.base??left;
return{ph,rem,ends,left,all:sdays(st,ex),pace:left?Math.ceil(left/Math.max(1,span)):0,off:rem[0]!=now(),diff:(base-left)-Math.min(base,Math.round(base*el_/Math.max(1,ends[0])))}}
const _aw16=award;award=s=>{_aw16(s);const p=cfgP(s);if(s.cfg.exam&&p.exam!=s.cfg.exam){p.exam=s.cfg.exam;p.start=now();p.base=unread().length}};
const plSet=(f,v,i)=>save(s=>{const p=cfgP(s);if(i===undefined)p[f]=v;else p[f][i]=+v||0});
const plMove=(i,d)=>save(s=>{const o=order(),j=i+d;if(j<0||j>=o.length)return false;[o[i],o[j]]=[o[j],o[i]];cfgP(s).order=o});
const plReset=()=>{if(confirm('Start measuring ahead or behind from today?'))save(s=>{const p=cfgP(s);p.start=now();p.base=unread().length})};
V.e=()=>{const p=cfgP(),f=info();let h=`<h2>Exam planner</h2><section><p>Exam date<br><input type=date value="${S.cfg.exam}" onchange="save(s=>{s.cfg.exam=this.value})"></p></section>`;
if(f){const need=f.pace*p.min/60,avg=p.hrs.reduce((a,b)=>a+ +b,0)/(p.hrs.filter(x=>x>0).length||1),rv=all().filter(o=>due(o.t)&&due(o.t)<=add(now(),7)).length;
h+=`<section><b>Now: ${PH[f.ph][0]}</b><p>${f.rem.length} study days left · ${f.left} topics unread</p><p>${f.diff<0?`<span class=late>${-f.diff} topics behind schedule</span>`:f.diff?`${f.diff} topics ahead`:'On schedule'}</p><p>This week: about ${Math.min(f.left,f.pace*p.hrs.filter(x=>x>0).length)} new topics, ${rv} revisions, ${p.pq[f.ph]*p.hrs.filter(x=>x>0).length} past questions.</p><p>Daily: ${f.pace} topics (about ${need.toFixed(1)} h of reading), ${p.pq[f.ph]} questions.</p>${need>avg?`<p class=late>This needs more than your usual ${avg.toFixed(1)} h a day. Add time, or prioritise high-importance topics.</p>`:''}${btn('Reset ahead/behind from today','plReset()')}</section>
<section><h3>Phases</h3>${PH.map((x,i)=>{const a=f.all[i?f.ends[i-1]:0],b=f.all[f.ends[i]-1];return`<p><b>${i+1}. ${x[0]}</b> ${a&&b&&a<=b?`(${a} to ${b})`:'(too little time)'}<br><small>${x[1]}</small></p>`}).join('')}</section>`}else h+='<p>Set a future exam date to build your plan.</p>';
return h+`<details><summary>Study time and days off</summary><p><small>Hours available after classes and other commitments. Use 0 for a rest day.</small></p>${['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map((d,i)=>`<label>${d} <input type=number min=0 style="width:70px" value="${p.hrs[i]}" onchange="plSet('hrs',this.value,${i})"></label> `).join('')}<p>Unavailable dates (YYYY-MM-DD, comma separated)<br><input style="width:100%" value="${esc(p.off)}" onchange="plSet('off',this.value)"></p><p>Minutes to read one topic<br><input type=number min=5 value="${p.min}" onchange="plSet('min',+this.value||90)"></p>${PH.map((x,i)=>`<p>${x[0]}: questions a day<br><input type=number min=0 value="${p.pq[i]}" onchange="plSet('pq',this.value,${i})"></p>`).join('')}</details>
<details><summary>Block study order</summary>${order().map((b,i)=>`<p>${i+1}) ${esc(BLOCKS[b].n)}<br>${btn('↑ Up',`plMove(${i},-1)`)} ${btn('↓ Down',`plMove(${i},1)`)}</p>`).join('')}</details>`};
const _m16=V.m;V.m=()=>_m16().replace('<div class=menu>','<div class=menu><a href=#e>Exam planner</a>');
let FM={mode:'sw',pick:'0|Anatomy',k:''};
const pom=()=>({w:25,sh:5,lg:15,cu:45,...S.cfg.pom}),brkLeft=()=>Math.max(0,(S.pb||0)-Date.now()),shown=()=>S.act?.limit?S.act.limit-el(S.act):el(S.act);
function fStart(){const[b,sub]=FM.pick.split('|'),P0=pom(),m=FM.mode,limit=m=='pom'?P0.w*6e4:m=='cu'?P0.cu*6e4:0,k=FM.k;save(s=>{finish(s);s.brk=0;s.pb=0;s.act={b:+b,sub,k,mode:m,limit,start:Date.now(),run:Date.now(),acc:0}})}
const fDiscard=()=>{if(confirm('Discard this session? It will not count.'))save(s=>{s.act=null})};
const fSet=(f,v)=>save(s=>{s.cfg.pom={...pom(),[f]:Math.max(1,+v||1)}});
const fSkip=()=>save(s=>{s.pb=0});
let ending=false;
setInterval(()=>{if(!S)return;const a=S.act;if(a?.limit&&el(a)>=a.limit&&!ending){ending=true;const m=a.mode;save(s=>{if(!s.act)return false;finish(s);if(m=='pom'){s.cycle=(s.cycle||0)+1;s.pb=Date.now()+(s.cycle%4?pom().sh:pom().lg)*6e4}}).then(()=>{ending=false;navigator.vibrate?.(600);alert(m=='pom'?'Study block done. Take your break.':'Time is up. Session saved.')})}
if($('pbrk'))$('pbrk').textContent=S.pb>Date.now()?hms(brkLeft()):'Break over'},1000);
V.t=()=>{const a=S.act,P0=pom(),[b]=FM.pick.split('|');const pc=a?(a.limit?el(a)/a.limit*100:part()):0;
let h=`<div class=focus><h2>Focus</h2>`;
if(a)h+=`<p>${esc(BLOCKS[a.b].n)}<br>${a.sub}</p>`;else h+=`<div class=tabs>${[['sw','Stopwatch'],['pom','Pomodoro'],['cu','Custom']].map(([m,n])=>`<button class="${FM.mode==m?'on':''}" onclick="FM.mode='${m}';render()">${n}</button>`).join('')}</div>
<select id=pick style="width:100%" onchange="FM.pick=this.value;FM.k='';render()">${opts(BLOCKS.flatMap((x,i)=>[...new Set(x.t.map(p=>p[0]))].map(s=>[i+'|'+s,x.n+' ('+s+')'])),FM.pick)}</select><select style="width:100%" onchange="FM.k=this.value">${opts([['','Any topic'],...all().filter(o=>o.b+'|'+o.sub==FM.pick).map(o=>[o.k,o.name])],FM.k)}</select>`;
h+=`<svg viewBox="0 0 120 120">${ring(52,0)}<circle id=arc cx="60" cy="60" r="52" fill="none" stroke="var(--a)" stroke-width="9" stroke-linecap="round" pathLength="100" stroke-dasharray="${pc} 100" transform="rotate(-90 60 60)"/><text id=big x="60" y="66" text-anchor="middle" font-size="19" font-weight="700" fill="currentColor">${hms(a?shown():FM.mode=='sw'?0:(FM.mode=='pom'?P0.w:P0.cu)*6e4)}</text></svg>`;
if(!a&&S.pb>Date.now())h+=`<p>Break: <b id=pbrk>${hms(brkLeft())}</b> ${btn('Skip','fSkip()')}</p>`;
h+=a?`<button class=play onclick="pause()">${a.run?'Pause':'Resume'}</button> ${btn('Finish and save','stop()')} ${btn('Discard','fDiscard()')}`:'<button class=play onclick="fStart()">Start</button>';
return h+`<p><small>Only study time is logged. 1 hour = 1 coin. Pomodoros completed: ${S.cycle||0}.</small></p><details><summary>Durations (minutes)</summary>${[['w','Pomodoro study'],['sh','Short break'],['lg','Long break (every 4th)'],['cu','Custom session']].map(([f,n])=>`<p>${n}<br><input type=number min=1 value="${P0[f]}" onchange="fSet('${f}',this.value)"></p>`).join('')}</details></div>`};
const pct=(a,b)=>b?Math.round(a/b*100):0;
function ready(){const a=all(),cov=a.filter(o=>done(o.t)),qs=S.pq,pr=qs.filter(p=>/Practical|Spotter|ID|Steeple/.test(p.type)),nq=l=>l.reduce((n,p)=>n+p.n,0),ac=l=>pct(l.reduce((n,p)=>n+p.c,0),nq(l));
const c=[['Coverage',30,pct(cov.length,a.length)],['Understanding',20,pct(a.reduce((n,o)=>n+[0,0,.5,1][o.t.und||0],0),a.length)],['Retention',20,pct(a.filter(o=>/Good|Easy/.test(o.t.rev.at(-1)?.rating)).length,cov.length)],['Question accuracy',20,nq(qs)>=20?ac(qs):null,'needs 20 questions'],['Practical and spotters',10,nq(pr)>=10?ac(pr):null,'needs 10 questions']],u=c.filter(x=>x[2]!==null);
return{c,score:Math.round(u.reduce((n,x)=>n+x[1]*x[2],0)/u.reduce((n,x)=>n+x[1],0))}}
V.a=()=>{const a=all(),r=ready(),days=n=>Array.from({length:n},(_,i)=>add(now(),-i)),on=d=>hrs(s=>ymd(s.start)==d),sumD=l=>l.reduce((n,d)=>n+on(d),0),d28=days(28),wdh=Array(7).fill(0);S.ses.forEach(s=>wdh[wd(ymd(s.start))]+=s.ms);
const best=Math.max(...wdh)?['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][wdh.indexOf(Math.max(...wdh))]:'no data yet',p=cfgP(),planned=days(7).reduce((n,d)=>n+(p.off.includes(d)?0:+p.hrs[wd(d)]),0),rv=a.reduce((n,o)=>n+o.t.rev.length,0),od=a.filter(o=>due(o.t)&&due(o.t)<now()).length,rec_=a.flatMap(o=>o.t.rev).filter(x=>x.rating),cut=add(now(),-14),good=l=>l.length?pct(l.filter(x=>/Good|Easy/.test(x.rating)).length,l.length)+'%':'no data';
const acl=l=>l.length?acc(l):'not attempted';
return`<h2>Analytics</h2><section><h3>Readiness estimate: ${r.score}%</h3>${r.c.map(([n,w,v,why])=>v===null?`<p>${n}: not counted yet, ${why}</p>`:bar(`${n} (weight ${w})`,v,100)).join('')}<p><small>Weighted average of the parts counted. A study guide only, not a prediction of your exam result.</small></p></section>
<section><h3>Study time</h3><p>Last 7 days: ${sumD(days(7)).toFixed(1)} h (planned ${planned} h)<br>Last 30 days: ${sumD(days(30)).toFixed(1)} h<br>Average session: ${S.ses.length?Math.round(hrs()*60/S.ses.length):0} min<br>Days studied in last 28: ${d28.filter(d=>on(d)>0).length}<br>Best day: ${best}</p>${[0,1,2,3].map(w=>{const h=sumD(d28.slice(w*7,w*7+7));return bar(w?w+' weeks ago (h)':'Last 7 days (h)',+h.toFixed(1),Math.max(+S.cfg.week||1,Math.ceil(h)))}).join('')}</section>
<section><h3>Academic</h3><p>Coverage ${pct(a.filter(o=>done(o.t)).length,a.length)}% · Mastery ${pct(a.filter(o=>mastered(o.t)).length,a.length)}%<br>Revisions: ${rv} done, ${od} overdue<br>Good or Easy recall: ${good(rec_.filter(x=>x.d>=cut))} in last 14 days, ${good(rec_.filter(x=>x.d<cut))} before<br>Questions: ${acl(S.pq)}</p></section>
<details><summary>By subject</summary>${[...new Set(a.map(o=>o.sub))].map(n=>{const l=a.filter(o=>o.sub==n);return`<p><b>${n}</b>: ${pct(l.filter(o=>done(o.t)).length,l.length)}% covered, ${hrs(s=>s.sub==n).toFixed(1)} h, ${acl(S.pq.filter(x=>x.sub==n))}</p>`}).join('')}</details>
<details><summary>By block</summary>${BLOCKS.map((x,b)=>{const l=a.filter(o=>o.b==b);return`<p><b>${esc(x.n)}</b>: ${pct(l.filter(o=>done(o.t)).length,l.length)}% covered, ${acl(S.pq.filter(q=>q.b==b))}</p>`}).join('')}</details>`};
const _m17=V.m;V.m=()=>_m17().replace('<div class=menu>','<div class=menu><a href=#a>Analytics</a>');
let FC={b:0,sub:'Anatomy',k:'',show:false,q:'',again:[]};
const SUBS=['Anatomy','Physiology','Biochemistry','Pathophysiology'];
const picker=()=>`<select style="width:100%" onchange="FC.b=+this.value;FC.k='';render()">${opts(BLOCKS.map((x,i)=>[i,x.n]),FC.b)}</select><select style="width:100%" onchange="FC.sub=this.value">${opts(SUBS.map(x=>[x,x]),FC.sub)}</select><select style="width:100%" onchange="FC.k=this.value">${opts([['','Any topic'],...all().filter(o=>o.b==FC.b).map(o=>[o.k,o.name])],FC.k)}</select>`;
const area=(i,p,r=2)=>`<textarea id=${i} rows=${r} style="width:100%;box-sizing:border-box" placeholder="${p}"></textarea>`;
const dueCards=()=>(S.cards||[]).filter(c=>c.due<=now());
function cardAdd(){const l=$('cbulk').value.split('\n').map(x=>x.split('|')).filter(x=>x.length>1&&x[0].trim()&&x[1].trim());if(!l.length)return alert('Use one card per line: front | back');const{b,sub,k}=FC;save(s=>{s.cards||=[];l.forEach(([f,...r],i)=>s.cards.push({id:Date.now()+i,b,sub,k,f:f.trim(),bk:r.join('|').trim(),due:now(),step:0}))})}
const cardShow=()=>{FC.show=true;render()};
function cardRate(id,r){FC.show=false;save(s=>{const c=s.cards.find(c=>c.id==id);if(!c)return false;const I=s.cfg.int,at=n=>I[Math.min(n,I.length-1)],st=c.step;
const gap=r=='Again'?0:r=='Hard'?Math.max(1,Math.round(at(Math.max(0,st-1))*.6)):r=='Good'?at(st):Math.round(at(st+1)*1.3);c.step=r=='Again'?0:r=='Hard'?st:r=='Good'?st+1:st+2;c.due=add(now(),gap);c.seen=now();if(r=='Again'&&c.k)(s.t[c.k]||={st:0,rev:[]}).weak=true;if(r!='Again')(s.crev||={})[now()]=(s.crev[now()]||0)+1})}
const cardDel=id=>{if(confirm('Delete this card?'))save(s=>{s.cards=s.cards.filter(c=>c.id!=id)})};
V.f=()=>{const d=dueCards().sort((a,b)=>(a.seen==now())-(b.seen==now())),c=d[0],l=S.cards||[];
return`<h2>Flashcards</h2><p>${d.length} due of ${l.length}</p>${c?`<section style="text-align:center;white-space:pre-line"><small>${esc(BLOCKS[c.b]?.n)} · ${esc(c.sub)}</small><h3>${esc(c.f)}</h3>${FC.show?`<p>${esc(c.bk)}</p>${['Again','Hard','Good','Easy'].map(r=>btn(r,`cardRate(${c.id},'${r}')`)).join(' ')}`:'<p><small>Answer from memory first.</small></p>'+btn('Show answer','cardShow()')}</section>`:'<section>Nothing due. Add cards below or come back tomorrow.</section>'}
<details><summary>Add cards</summary><p><small>One card per line: front | back</small></p>${picker()}${area('cbulk','Question | Answer',6)}${btn('Add cards','cardAdd()')}</details><details><summary>Manage cards (${l.length})</summary>${l.map(c=>`<p>${esc(c.f)}<br><small>due ${c.due}</small> ${btn('Delete',`cardDel(${c.id})`)}</p>`).join('')}</details>`};
const FF=[['f','Value or fact, with unit'],['ctx','Context or clinical significance'],['src','Source, edition and page'],['alt','Alternative values elsewhere'],['my','Your note or exam warning']];
function factAdd(){const x=Object.fromEntries(FF.map(([k])=>[k,$('fa'+k).value.trim()]));if(!x.f)return alert('Enter the value or fact.');const{b,sub,k}=FC;save(s=>{(s.facts||=[]).push({...x,id:Date.now(),b,sub,k})})}
const factDel=id=>{if(confirm('Delete this fact?'))save(s=>{s.facts=s.facts.filter(x=>x.id!=id)})};
const factCard=id=>save(s=>{const x=s.facts.find(x=>x.id==id);if(!x||x.carded)return false;x.carded=true;(s.cards||=[]).push({id:Date.now(),b:x.b,sub:x.sub,k:x.k,f:'Recall: '+(x.ctx||BLOCKS[x.b].n),bk:x.f,due:now(),step:0})});
V.g=()=>{const l=(S.facts||[]).filter(x=>(x.f+x.ctx+x.src+x.my+x.sub+BLOCKS[x.b]?.n).toLowerCase().includes(FC.q.toLowerCase()));
return`<h2>Facts bank</h2><input placeholder="Search facts" value="${esc(FC.q)}" onchange="FC.q=this.value;render()"><details><summary>Add a fact</summary>${picker()}${FF.map(([k,n])=>area('fa'+k,n)).join('')}${btn('Save fact','factAdd()')}</details>${l.map(x=>`<section><b>${esc(x.f)}</b><br><small>${esc(BLOCKS[x.b]?.n)} · ${esc(x.sub)}</small>${FF.slice(1).filter(([k])=>x[k]).map(([k,n])=>`<p><small>${n}</small><br>${esc(x[k])}</p>`).join('')}${x.carded?'<small>Flashcard made</small>':btn('Make flashcard',`factCard(${x.id})`)} ${btn('Delete',`factDel(${x.id})`)}</section>`).join('')||'<p>No facts yet. Add values from your own trusted sources.</p>'}`};
Object.assign(BON,{cards:.25,revs:.5,qs:.5,recover:1});
const LB={cards:'Review 10 flashcards in a day',revs:'Complete 3 revisions in a day',qs:'Answer 20 bank questions in a day',recover:'Recover a weak topic'};
const _aw18=award;award=s=>{_aw18(s);const B=bon(),d=now(),give=(k,why,c=0)=>{s.aw[k]||={why,coin:+c,at:Date.now()}};
if((s.crev?.[d]||0)>=10)give('cd'+d,'10 flashcards on '+d,B.cards);
if(Object.values(s.t).reduce((n,t)=>n+(t.rev||[]).filter(r=>r.d==d).length,0)>=3)give('rd'+d,'3 revisions on '+d,B.revs);
if((s.att||[]).filter(a=>ymd(a.at)==d).length>=20)give('qd'+d,'20 questions on '+d,B.qs);
for(const[k,t]of Object.entries(s.t))if(t.rec?.passed){give('rc'+k,'Recovered a weak topic',B.recover);give('A_rc','First weak topic recovered')}
if((s.cards||[]).length>=50)give('A_fc','Card Maker: 50 flashcards')};
const _x18=V.x;V.x=()=>_x18()+'<h3>Learning bonuses (coins)</h3>'+Object.entries(LB).map(([k,n])=>`<p>${n}<br><input type=number min=0 step=0.25 value="${bon()[k]}" onchange="setT('bon','${k}',this.value)"></p>`).join('');
const _w18=V.w;V.w=()=>_w18().replace('</h2>',()=>`</h2><section><h3>Ways to earn</h3><p>1 study hour: 1 coin and 5 free minutes</p>${Object.entries(LB).map(([k,n])=>`<p>${n}: ${bon()[k]} coins</p>`).join('')}</section>`);
const _d18=V.d;V.d=()=>{const n=dueCards().length;return _d18().replace('<section class=hero>',()=>(n?`<div class=plan><a href=#f>${n} flashcards due</a></div>`:'')+'<section class=hero>')};
const _m18=V.m;V.m=()=>_m18().replace('<div class=menu>','<div class=menu><a href=#f>Flashcards</a><a href=#g>Facts bank</a>');
const go_=h=>{location.hash='#'+h;render()};
/* mock exam: saved in progress, so a reload keeps the clock */
let MK={n:20,min:20,last:null};
const mkPool=()=>(S.qb||[]).filter(q=>q.type!='th');
function mkStart(){const l=mkPool().map(q=>[Math.random(),q.id]).sort((a,b)=>a[0]-b[0]).slice(0,+MK.n||20).map(x=>x[1]);if(!l.length)return alert('Add multiple-choice or true/false questions to the question bank first.');save(s=>{s.mock={ids:l,ans:{},end:Date.now()+(+MK.min||20)*6e4,id:Date.now()}})}
const mkAns=(id,v,i)=>save(s=>{const m=s.mock;if(!m)return false;if(i===undefined)m.ans[id]=v;else{const q=s.qb.find(q=>q.id==id),a=(m.ans[id]||'-'.repeat(q.o.length)).split('');a[i]=v;m.ans[id]=a.join('')}});
const mkEnd=(ask_=true)=>{if(ask_&&!confirm('Submit the exam?'))return;return save(s=>{const m=s.mock;if(!m)return false;const by={};let c=0,n=0;m.ids.forEach(id=>{const q=s.qb.find(q=>q.id==id);if(!q)return;const ok=m.ans[id]==q.a;n++;if(ok)c++;(s.att||=[]).push({q:id,at:Date.now(),ans:m.ans[id]||'',ok,sec:0});const e=by[q.b+'|'+q.sub]||={id:m.id+'-'+q.b+'-'+q.sub,b:q.b,sub:q.sub,type:'MCQ',n:0,c:0,note:'Mock exam',d:now()};e.n++;if(ok)e.c++});s.pq.push(...Object.values(by));(s.mocks||=[]).push({d:now(),c,n,parts:Object.values(by)});s.mock=null})};
V.h=()=>{const m=S.mock;if(m)return`<h2>Mock exam</h2><p>Time left: <b id=mkt>${hms(Math.max(0,m.end-Date.now()))}</b></p>${m.ids.map((id,j)=>{const q=S.qb.find(q=>q.id==id);if(!q)return'';const a=m.ans[id]||'';return`<section style="white-space:pre-line">${j+1}. ${esc(q.q)}${q.o.map((o,i)=>q.type=='one'?`<label style="display:block;padding:8px 0"><input type=radio name=q${id} ${a=='ABCDE'[i]?'checked':''} onchange="mkAns(${id},'${'ABCDE'[i]}')"> ${'ABCDE'[i]}. ${esc(o)}</label>`:`<p>${'ABCDE'[i]}. ${esc(o)}<br>${['T','F'].map(v=>btn((a[i]==v?'● ':'')+v,`mkAns(${id},'${v}',${i})`)).join(' ')}</p>`).join('')}</section>`}).join('')}${btn('Submit exam','mkEnd()')}`;
return`<h2>Mock exam</h2><section><p>${mkPool().length} questions available</p><p>Number of questions<br><input type=number min=1 value="${MK.n}" onchange="MK.n=this.value"></p><p>Minutes<br><input type=number min=1 value="${MK.min}" onchange="MK.min=this.value"></p>${btn('Start mock exam','mkStart()')}</section>${(S.mocks||[]).slice().reverse().map(r=>`<section><b>${r.d}: ${r.c}/${r.n} (${pct(r.c,r.n)}%)</b>${r.parts.map(p=>`<br><small>${esc(BLOCKS[p.b]?.n)}, ${p.sub}: ${p.c}/${p.n}</small>`).join('')}</section>`).join('')}`};
/* spotters: pictures are stored under their own keys */
let SP=null;
const idbGet=k=>new Promise(y=>{const g=db.transaction('k').objectStore('k').get(k);g.onsuccess=()=>y(g.result)});
const idbPut=(k,v)=>new Promise((y,n)=>{const x=db.transaction('k','readwrite');x.objectStore('k').put(v,k);x.oncomplete=y;x.onabort=()=>n(x.error)});
async function spAdd(){const f=$('spf').files[0],ans=$('spa').value.trim(),sub=$('sps').value;if(!f||!ans)return alert('Choose a picture and type the answer.');try{const im=await createImageBitmap(f),r=Math.min(1,900/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*r;c.height=im.height*r;c.getContext('2d').drawImage(im,0,0,c.width,c.height);const id=Date.now();await idbPut('img'+id,c.toDataURL('image/jpeg',.75));save(s=>{(s.spot||=[]).push({id,ans,sub})})}catch(e){alert('Could not save that picture.')}}
const spDel=id=>{if(confirm('Delete this picture?'))save(s=>{s.spot=s.spot.filter(x=>x.id!=id)})};
async function spShow(){const x=SP.l[SP.i];if(x)SP.img=await idbGet('img'+x.id);SP.end=Date.now()+6e4;SP.shown=false;render()}
function spGo(){const l=[...(S.spot||[])].sort(()=>Math.random()-.5);if(!l.length)return alert('Add a picture first.');SP={l,i:0,c:0,id:Date.now()};spShow()}
const spReveal=()=>{SP.shown=true;render()};
function spRate(ok){const x=SP.l[SP.i],sid=SP.id;if(ok)SP.c++;SP.i++;save(s=>{const k=sid+'-'+x.sub;let e=s.pq.find(p=>p.id==k);if(!e)s.pq.push(e={id:k,b:-1,sub:x.sub,type:'Spotter',n:0,c:0,note:'Spotter stations',d:now()});e.n++;if(ok)e.c++});spShow()}
V.i=()=>{if(SP){const x=SP.l[SP.i];return x?`<h2>Station ${SP.i+1} of ${SP.l.length}</h2><p id=spt></p><img src="${SP.img||''}" style="width:100%;border-radius:16px">${SP.shown?`<section><b>${esc(x.ans)}</b><br>${btn('I got it','spRate(true)')} ${btn('I missed it','spRate(false)')}</section>`:btn('Show answer','spReveal()')} ${btn('Exit',"SP=null;render()")}`:`<h2>Finished</h2><p>${SP.c} of ${SP.l.length}</p>${btn('Done','SP=null;render()')}`}
return`<h2>Spotters</h2>${btn('Start 60-second stations','spGo()')}<details open><summary>Add a picture</summary><p><input type=file id=spf accept="image/*"></p><select id=sps>${opts(SUBS.map(x=>[x,x]),'Anatomy')}</select><textarea id=spa style="width:100%;box-sizing:border-box" placeholder="Answer and key features"></textarea>${btn('Save picture','spAdd()')}</details>${(S.spot||[]).map(x=>`<p>${esc(x.ans)} ${btn('Delete',`spDel(${x.id})`)}</p>`).join('')}`};
setInterval(()=>{const m=S?.mock;if(m){if(Date.now()>=m.end){if(!m.sent){m.sent=1;mkEnd(false).then(()=>alert('Time is up. Exam submitted.'))}}else if($('mkt'))$('mkt').textContent=hms(m.end-Date.now())}if(SP&&$('spt'))$('spt').textContent=Math.max(0,Math.ceil((SP.end-Date.now())/1000))+' s';if(SP&&!SP.shown&&SP.l[SP.i]&&Date.now()>=SP.end)spReveal()},1000);
/* calendar, bookmarks, references, report */
function evAdd(){const d=$('evd').value,t=$('evt').value.trim(),k=$('evk').value;if(!d||!t)return alert('Enter a date and title.');save(s=>{(s.events||=[]).push({id:Date.now(),d,t,k})})}
const evDel=id=>{if(confirm('Delete this date?'))save(s=>{s.events=s.events.filter(e=>e.id!=id)})};
const events=()=>[...(S.events||[])].sort((a,b)=>a.d.localeCompare(b.d));
const evRow=e=>`<p><b>${e.d}</b> ${esc(e.k)}: ${esc(e.t)} <small>${e.d<now()?'(past)':''}</small> ${btn('Delete',`evDel(${e.id})`)}</p>`;
V.j=()=>`<h2>Academic calendar</h2><section><input type=date id=evd value="${now()}"> <select id=evk>${opts(['Test','Exam','Deadline','Other'].map(x=>[x,x]),'Test')}</select><input id=evt placeholder=Title> ${btn('Add date','evAdd()')}</section>${events().map(evRow).join('')||'<p>No dates yet.</p>'}`;
const bm=k=>save(s=>{s.bm||={};if(s.bm[k])delete s.bm[k];else s.bm[k]=1});
const refSet=(k,v)=>edit(k,t=>{t.ref=v});
const _tc19=tc;tc=(o,w)=>_tc19(o,w).replace(/<\/div><\/details>$/,()=>`<input style="width:100%;box-sizing:border-box" placeholder="Reference (book, page)" value="${esc(o.t.ref||'')}" onchange="refSet(ID(${o.b},${o.i}),this.value)">${btn(S.bm?.[o.k]?'★ Bookmarked':'☆ Bookmark',`bm(ID(${o.b},${o.i}))`)}</div></details>`);
const _qp=qbPlay;qbPlay=()=>{const h=_qp(),q=P.l[P.i];return q?h+btn(S.bm?.['q'+q.id]?'★ Bookmarked':'☆ Bookmark question',`bm('q${q.id}')`):h};
V.o=()=>{const t=all().filter(o=>S.bm?.[o.k]),q=(S.qb||[]).filter(q=>S.bm?.['q'+q.id]);return`<h2>Bookmarks</h2>${t.map(o=>tc(o,true)).join('')}${q.map(q=>`<section style="white-space:pre-line">${esc(q.q)}<br><small>Answer: ${esc(q.a)}</small><br>${btn('Remove',`bm('q${q.id}')`)}</section>`).join('')}${t.length+q.length?'':'<p>Bookmark a topic or question to see it here.</p>'}`};
function report(){const from=add(now(),-6),a=all(),at=(S.att||[]).filter(x=>ymd(x.at)>=from);return[`Weekly report, ${from} to ${now()}`,`Study time: ${hrs(s=>ymd(s.start)>=from).toFixed(1)} h`,`Topics completed: ${a.filter(o=>o.t.read>=from).length}`,`Revisions: ${a.reduce((n,o)=>n+o.t.rev.filter(r=>r.d>=from).length,0)}`,`Bank answers: ${at.length}, ${pct(at.filter(x=>x.ok).length,at.length)}% correct`,`Flashcards recalled: ${Object.entries(S.crev||{}).reduce((n,[d,v])=>n+(d>=from?v:0),0)}`,`Overdue revisions: ${a.filter(o=>due(o.t)&&due(o.t)<now()).length}`,`Weak topics: ${weak().length}`,...events().filter(e=>e.d>=now()).slice(0,5).map(e=>`Coming: ${e.d} ${e.t}`)].join('\n')}
function repSave(){const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([report()]));l.download='mb-report-'+now()+'.txt';l.click()}
V.n=()=>`<h2>Weekly report</h2><section style="white-space:pre-line">${esc(report())}</section>${btn('Download report','repSave()')}`;
/* backup manager: pictures travel with the export */
exp=async()=>{const imgs={};for(const x of S.spot||[])imgs[x.id]=await idbGet('img'+x.id);const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([JSON.stringify({...S,imgs,exported:new Date().toISOString()})],{type:'application/json'}));l.download='mb-backup-'+now()+'.json';l.click();save(s=>{s.lastExp=Date.now()})};
imp=async f=>{try{const{imgs,...o}=JSON.parse(await f.text());if(valid(o))for(const k in imgs||{})await idbPut('img'+k,imgs[k]);restore(o)}catch(e){alert('Could not read that file. Nothing changed.')}};
async function verify(f){try{const o=JSON.parse(await f.text());alert(valid(o)?`Valid backup from ${o.exported||'unknown date'}: ${o.ses.length} sessions, ${Object.keys(o.t).length} topic records, ${(o.qb||[]).length} questions, ${(o.cards||[]).length} cards, ${Object.keys(o.imgs||{}).length} pictures.`:'Not a valid backup.')}catch(e){alert('That file is damaged or not a backup.')}}
/* appearance */
const AC={'Deep blue':'',Violet:'#8b5cf6',Coral:'#e5604f',Blue:'#3b82f6'},WID={hero:'Progress rings',plan:'Priorities',tiles:'Summary tiles',dark:'Study chart'};
const look=(f,v)=>save(s=>{(s.cfg.look||={})[f]=v});
const _x19=V.x;V.x=()=>{const l=S.cfg.look||{};return _x19()+`<h3>Appearance</h3><p>Accent colour<br><select onchange="look('ac',this.value)">${opts(Object.keys(AC).map(x=>[x,x]),l.ac||'Deep blue')}</select></p><p>Text size<br><select onchange="look('fs',this.value)">${opts([['16','Normal'],['18','Large'],['20','Extra large']],l.fs||'16')}</select></p><p>Show on Home</p>${Object.entries(WID).map(([k,n])=>`<label style="display:block"><input type=checkbox ${l['no'+k]?'':'checked'} onchange="look('no${k}',!this.checked)"> ${n}</label>`).join('')}<h3>Check a backup file</h3><p><small>Reads the file without changing your data.</small><br><input type=file accept=.json onchange="verify(this.files[0])"></p>`};
const _d19=V.d;V.d=()=>{const up=events().filter(e=>e.d>=now()&&e.d<=add(now(),14));return _d19()+(up.length?`<section><h3>Coming up</h3>${up.map(evRow).join('')}</section>`:'')};
const _m19=V.m;V.m=()=>_m19().replace('<div class=menu>','<div class=menu>'+[['h','Mock exam'],['i','Spotters'],['j','Academic calendar'],['o','Bookmarks'],['n','Weekly report']].map(([h,n])=>`<a href=#${h}>${n}</a>`).join(''));
const _r19=render;render=()=>{_r19();const l=S.cfg.look||{},r=document.body;if(r.style){r.style.fontSize=(l.fs||16)+'px';if(AC[l.ac])r.style.setProperty('--a',AC[l.ac]);else r.style.removeProperty('--a')}for(const k in WID)if(l['no'+k])r.className+=' no'+k};
/* session history: edit or delete, with the original length kept */
const tname=k=>all().find(o=>o.k==k)?.name||'';
const local=t=>{const d=new Date(t);return new Date(t-d.getTimezoneOffset()*6e4).toISOString().slice(0,16)};
let ES={};
function sEdit(id){const x=S.ses.find(s=>s.id==id);if(!x)return;ES={id,pick:x.b+'|'+x.sub,k:x.k||''};$('ov')?.remove();const d=document.createElement('div');d.id='ov';d.innerHTML=`<div><h3>Edit session</h3>Start<input id=est type=datetime-local style="width:100%" value="${local(x.start)}">Minutes studied<input id=emin type=number min=1 style="width:100%" value="${+(x.ms/6e4).toFixed(2)}">Block and subject<select style="width:100%" onchange="ES.pick=this.value;ES.k='';$('ek').innerHTML=sTopics()">${opts(BLOCKS.flatMap((b,i)=>SUBS.concat([...new Set(b.t.map(p=>p[0]))]).filter((v,j,a)=>a.indexOf(v)==j).map(s=>[i+'|'+s,b.n+' ('+s+')'])),ES.pick)}</select>Topic<select id=ek style="width:100%" onchange="ES.k=this.value">${sTopics()}</select>Note<input id=eno style="width:100%" value="${esc(x.note||'')}"><button onclick="sSave()">Save changes</button><button onclick="sDel()">Delete session</button><button onclick="closeR()">Cancel</button></div>`;document.body.appendChild(d)}
const sTopics=()=>opts([['','Any topic'],...all().filter(o=>o.b==ES.pick.split('|')[0]).map(o=>[o.k,o.name])],ES.k);
function sSave(){const start=new Date($('est').value).getTime(),ms=Math.round(+$('emin').value*6e4),note=$('eno').value,[b,sub]=ES.pick.split('|'),{id,k}=ES,x=S.ses.find(s=>s.id==id);
if(!(ms>0&&ms<=864e5&&start+ms<=Date.now()+6e4))return alert('Check the start time and minutes. A session cannot be in the future or over 24 hours.');
const moved=Math.abs(start-x.start)>6e4||Math.abs(ms-x.ms)>1e3;
if(moved&&S.ses.some(s=>s.id!=id&&start<s.start+s.ms&&s.start<start+ms))return alert('That overlaps another session.');
closeR();save(s=>{const y=s.ses.find(s=>s.id==id);if(moved){y.was??=y.ms;y.start=start;y.ms=ms;y.end=start+ms}Object.assign(y,{b:+b,sub,k,note})})}
function sDel(){if(!confirm('Delete this session? Its study time, coins and free minutes are removed.'))return;const id=ES.id;closeR();save(s=>{s.ses=s.ses.filter(x=>x.id!=id)})}
V.l=()=>`<h2>Study sessions</h2>${S.ses.slice().sort((a,b)=>b.start-a.start).map(x=>`<section><b>${new Date(x.start).toLocaleString()}</b><br>${hms(x.ms)} · ${esc(BLOCKS[x.b]?.n)} · ${esc(x.sub)}${x.k?'<br>'+esc(tname(x.k)):''}<br><small>${esc(x.note||'')}${x.was?` Edited, originally ${hms(x.was)}.`:''}</small><br>${btn('Edit or delete',`sEdit(${x.id})`)}</section>`).join('')||'<p>No sessions yet.</p>'}`;
/* browse: the same topic records seen four ways */
const EX=['MCQ','Theory','Practical','Spotter'];let BV='System';
const exOf=o=>[...new Set([...(o.t.ex||[]),...(S.qb||[]).filter(q=>q.k==o.k).map(q=>q.type=='th'?'Theory':'MCQ')])];
const exSet=(k,n,on)=>edit(k,t=>{t.ex=(t.ex||[]).filter(x=>x!=n);if(on)t.ex.push(n)});
V.u=()=>{const a=all(),G_=BV=='System'?BLOCKS.map((x,b)=>[x.n,a.filter(o=>o.b==b)]):BV=='Subject'?[...new Set(a.map(o=>o.sub))].map(n=>[n,a.filter(o=>o.sub==n)]):BV=='Exam type'?[...EX.map(n=>[n,a.filter(o=>exOf(o).includes(n))]),['Not tagged yet',a.filter(o=>!exOf(o).length)]]:[['Overdue',o=>due(o.t)&&due(o.t)<now()],['Due today',o=>due(o.t)==now()],['Next 7 days',o=>due(o.t)>now()&&due(o.t)<=add(now(),7)],['Later',o=>due(o.t)>add(now(),7)],['Not scheduled yet',o=>!due(o.t)]].map(([n,f])=>[n,a.filter(f)]);
return`<h2>Browse topics</h2><div class=chips>${['System','Subject','Exam type','Schedule'].map(n=>`<button class="${BV==n?'on':''}" onclick="BV='${n}';render()">${n}</button>`).join('')}</div>${BV=='Exam type'?'<p><small>Tag topics on their cards. Questions linked to a topic tag it automatically.</small></p>':''}${G_.map(([n,l])=>`<details ${OPEN['u'+n]?'open':''} ontoggle="OPEN['u'+this.dataset.n]=this.open" data-n="${esc(n)}"><summary>${esc(n)} (${l.length})</summary>${l.map(o=>`<button style="display:block;width:100%;text-align:left;border-radius:14px" onclick="go(${o.b},${o.i})">${esc(o.name)}</button>`).join('')}</details>`).join('')}`};
const _tc20=tc;tc=(o,w)=>_tc20(o,w).replace(/<\/div><\/details>$/,()=>`<p><small>Examined as</small><br>${EX.map(n=>`<label><input type=checkbox ${(o.t.ex||[]).includes(n)?'checked':''} onchange="exSet(ID(${o.b},${o.i}),'${n}',this.checked)"> ${n}</label> `).join('')}</p></div></details>`);
/* labelled structures on spotter pictures: tap to drop a numbered pin */
let LAB=null;
async function labOpen(id){LAB={id,img:await idbGet('img'+id)};render()}
function pinAdd(e){const r=e.target.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*100,y=(e.clientY-r.top)/r.height*100,t=(prompt('Name of this structure')||'').trim();const id=LAB?.id;if(t)save(s=>{const p=s.spot.find(p=>p.id==id);if(p)(p.pins||=[]).push({x,y,t})})}
const pinUndo=()=>{const id=LAB?.id;save(s=>{s.spot.find(p=>p.id==id)?.pins?.pop()})};
const pinned=(img,pins=[],tap='')=>`<div style="position:relative"><img src="${img||''}" ${tap} style="width:100%;display:block;border-radius:16px">${pins.map((p,i)=>`<span style="position:absolute;left:${p.x}%;top:${p.y}%;transform:translate(-50%,-50%);background:#e11d48;color:#fff;border-radius:50%;width:24px;height:24px;display:grid;place-items:center;pointer-events:none">${i+1}</span>`).join('')}</div>`;
const names=(p=[])=>p.map((x,i)=>`<br>${i+1}. ${esc(x.t)}`).join('');
const _i20=V.i;V.i=()=>{if(LAB){const p=S.spot.find(p=>p.id==LAB.id)||{};return`<h2>Label structures</h2><p>Tap the picture where a structure is.</p>${pinned(LAB.img,p.pins,'onclick="pinAdd(event)"')}<p>${names(p.pins)}</p>${btn('Remove last label','pinUndo()')} ${btn('Done','LAB=null;render()')}`}
if(SP){const x=SP.l[SP.i];if(x)return _i20().replace(/<img [^>]*>/,()=>pinned(SP.img,x.pins)).replace('</b><br>',()=>'</b>'+names(x.pins)+'<br>')}
return _i20()+((S.spot||[]).length?'<h3>Label structures</h3>'+S.spot.map(x=>btn(esc(x.ans.slice(0,30))+` (${(x.pins||[]).length} labels)`,`labOpen(${x.id})`)).join(' '):'')};
const _m20=V.m;V.m=()=>_m20().replace('<div class=menu>','<div class=menu><a href=#u>Browse topics</a><a href=#l>Edit study sessions</a>');
IC.m='M4 20h16M7 16v-4M12 16V9M17 16V5';
document.querySelectorAll('nav a').forEach(a=>{const h=a.hash[1],n={d:'Home',s:'Study',t:'Focus',r:'Revision',m:'More'}[h];a.innerHTML=`<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${IC[h]}"/></svg>${n}`});
const _d21=V.d;V.d=()=>{const a=all(),t=now(),cov=pct(a.filter(o=>done(o.t)).length,a.length),days=S.cfg.exam?Math.round((new Date(S.cfg.exam)-new Date(t))/864e5):null,wk=S.pq.filter(p=>p.d>=add(t,-6)),nq=wk.reduce((n,p)=>n+p.n,0),acr=nq?pct(wk.reduce((n,p)=>n+p.c,0),nq)+'%':'–',dueN=a.filter(o=>due(o.t)&&due(o.t)<=t).length;
const lb=S.act?.b??S.ses.at(-1)?.b,b=BLOCKS[lb]?lb:null,bl=a.filter(o=>o.b==b),bd=bl.filter(o=>done(o.t)).length;
const COL={'Overdue revision':['Overdue','#ef4444'],'Revision due':['Due','#f97316'],'Weak topic':['Weak','#f59e0b'],'Finish reading':['Priority','#8b5cf6'],'New topic':['Priority','#8b5cf6']};
const pr=plan().replace(/<small>([^<·]+) · /g,(m,w)=>{const[n,c]=COL[w]||[w,'#3b82f6'];return`<span class=tag style="color:${c};background:${c}22">${n}</span><small>`});
const rvd=a.reduce((n,o)=>n+o.t.rev.filter(r=>r.d==t).length,0),f=info(),M=[['New topics',a.filter(o=>o.t.read==t).length,f?.off?0:2],['Revisions',rvd,Math.min(2,rvd+dueN)],['Past questions',S.pq.filter(p=>p.d==t).reduce((n,p)=>n+p.n,0),f?.off?0:f?cfgP().pq[f.ph]:30]],act=M.filter(x=>x[2]>0),fc=dueCards().length,up=events().filter(e=>e.d>=t&&e.d<=add(t,14));
const tile=(h,v,l,c)=>`<a href=#${h}><b style="color:${c}">${v}</b>${l}</a>`;
return`<div class=plan><small>MEDBOARD PREP</small><h2 style="margin:4px 0">${days===null?'<a href=#e>Set your exam date</a>':days>=0?days+' days left':'Exam date passed'}</h2>${bar('Preparation progress (topics covered)',cov,100)}</div>${pr}
<div class=tiles>${tile('a',hrs(s=>ymd(s.start)==t).toFixed(1)+' h',`Study time today<br><small>Target: ${S.cfg.day} h</small>`,'#16a34a')}${tile('p',acr,'PQ accuracy<br><small>Last 7 days</small>','var(--f)')}${tile('r',dueN,'Revisions due','#f97316')}${tile('k',weak().length,'Weak topics','#ef4444')}</div>
<div class=plan><h3>Continue where you stopped</h3>${b===null?'<a class=big href=#s>Choose a block</a>':`<p>${esc(BLOCKS[b].n)}</p>${bar('Topics completed',bd,bl.length)}<a class=big href=#b${b}>Resume studying</a>`}</div>
<div class=plan><h3>Daily mission</h3>${act.map(([n,v,g])=>bar(n,Math.min(v,g),g)).join('')}<small>${act.length?`${act.filter(x=>x[1]>=x[2]).length} of ${act.length} tasks done`:'Rest day. Nothing scheduled.'}</small></div>
${fc?`<div class=plan><a href=#f>${fc} flashcards due</a></div>`:''}${up.length?`<div class=plan><h3>Coming up</h3>${up.map(evRow).join('')}</div>`:''}
<details ${OPEN.more?'open':''} ontoggle="OPEN.more=this.open"><summary>Rings, charts and history</summary>${_d21().replace(plan(),'')}</details>`};
const LIB=[['System','🫀','Cardiovascular, renal and more'],['Subject','📖','Anatomy, Physiology and more'],['Exam type','📝','MCQ, theory, practical, spotter'],['Schedule','🗓️','Today, upcoming and overdue']];
const libGo=i=>{BV=LIB[i][0];go_('u')};
const _s21=V.s;V.s=()=>{const h=_s21();return q||G.sub||G.st!==''||G.sort?h:h.replace('</h2>',()=>`</h2><h3>Study library</h3><div class=tiles>${LIB.map(([n,e,d],i)=>`<a onclick="libGo(${i})"><b>${e}</b>By ${n.toLowerCase()}<br><small>${d}</small></a>`).join('')}</div>`)};
const ICN={u:'🗂️',l:'⏱️',h:'🧾',i:'🔬',j:'📅',o:'🔖',n:'📈',f:'🃏',g:'📚',a:'📊',e:'🧭',q:'❓',p:'📋',c:'🗓️',w:'🏆',k:'🧠',x:'⚙️'};
const _m21=V.m;V.m=()=>_m21().replace(/<a href=#(\w)>/g,(m,h)=>`<a href=#${h}><span>${ICN[h]||'•'}</span>`);
const cdText=()=>{const ms=new Date(S.cfg.exam+'T'+(S.cfg.etime||'00:00'))-Date.now();if(!(ms>0))return'Exam time is here';const s=ms/1000|0;return[[s/86400|0,'days'],[s/3600%24|0,'hrs'],[s/60%60|0,'min'],[s%60,'sec']].map(([v,n])=>`<span><b>${String(v).padStart(2,'0')}</b><small>${n}</small></span>`).join('')};
const _d22=V.d;V.d=()=>S.cfg.exam?_d22().replace(/<h2 style="margin:4px 0">[\s\S]*?<\/h2>/,()=>`<div id=cd class=count>${cdText()}</div>`):_d22();
setInterval(()=>{if(S?.cfg.exam&&$('cd'))$('cd').innerHTML=cdText()},1000);
const _x22=V.x;V.x=()=>_x22()+`<h3>Exam start time</h3><input type=time value="${S.cfg.etime||'00:00'}" onchange="save(s=>{s.cfg.etime=this.value})">`;
idb().then(async d=>{db=d;await keepOld();return save()}).catch(e=>{$('m').textContent='Storage unavailable: '+e});
navigator.storage?.persist?.();navigator.serviceWorker?.register('sw.js');
