const ST=['Not started','Currently studying','Completed','Difficult','Needs revision','Well understood','Mastered'];
const fresh=()=>({v:1,t:{},ses:[],pq:[],shop:[],tx:[],aw:{},pqdone:{},act:null,cfg:{int:[1,3,7,14,30],day:4,week:25,exam:'',light:false}});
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
const el=a=>a?a.acc+(a.run?Date.now()-a.run:0):0;
const hms=ms=>{let s=ms/1e3|0;return[s/3600|0,(s/60|0)%60,s%60].map(x=>String(x).padStart(2,'0')).join(':')};
const hrs=f=>S.ses.filter(f||(()=>1)).reduce((a,s)=>a+s.ms,0)/36e5;
function finish(s){const a=s.act;if(!a)return;const ms=el(a);if(ms>999)s.ses.push({id:a.start,b:a.b,sub:a.sub,start:a.start,end:Date.now(),ms,note:''});s.act=null}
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
const restore=o=>{if(!valid(o))return alert('Not a valid backup. Nothing changed.');if(confirm('Replace current data with this backup?'))save(s=>{Object.assign(s,o)})};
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
const weak=()=>all().filter(o=>o.t.st==3||o.t.st==4||o.t.weak||o.t.und==1);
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
await t('All app files are stored for offline use',async()=>{const c=await caches.open('mb-v13');return(await c.keys()).length>=7});
await t('Offline service is running',()=>!!navigator.serviceWorker?.controller);
await t('Opened as an installed app',()=>matchMedia('(display-mode: standalone)').matches);
await t('Phone agreed to protect storage',()=>navigator.storage?.persisted());
await t('All 270 original topics are present',()=>JSON.parse(ORIG).slice(0,24).reduce((n,b)=>n+b.t.length,0)==270);
await t('Paused time is not counted',()=>el({acc:6e4,run:0})==6e4);
await t('Running time is counted from the clock',()=>Math.abs(el({acc:0,run:Date.now()-12e4})-12e4)<1000);
$('chk').innerHTML=r.join('<br>')+'<p>Version 13</p>'}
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
const on=h[0]=='b'?'s':'pcwkx'.includes(h)?'m':h;document.querySelectorAll('nav a').forEach(a=>a.className=a.hash[1]==on?'on':'');
if(h=='t')$('bar').innerHTML='';if(h[0]=='b')tabs(m,h);
if(h=='d'){const s=m.querySelectorAll('section');s[1]?.classList.add('cont');s[2]?.classList.add('dark')}};
setInterval(()=>{if(S?.act&&$('big')&&$('arc')){$('big').textContent=hms(el(S.act));$('arc').setAttribute('stroke-dasharray',part()+' 100')}},1000);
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
left=a.filter(o=>!done(o.t)),days=S.cfg.exam?Math.round((new Date(S.cfg.exam)-new Date(now()))/864e5):0,pace=days>0?Math.ceil(left.length/days):0,
fresh_=left.filter(o=>!wk.some(w=>w.k==o.k)).sort((x,y)=>(y.t.st==1)-(x.t.st==1)||(y.t.pri||0)-(x.t.pri||0)),
pick=[...due_.slice(0,5).map(o=>[o,due(o.t)<now()?'Overdue revision':'Revision due']),...wk.slice(0,2).map(o=>[o,'Weak topic']),...fresh_.slice(0,Math.min(pace||2,3)).map(o=>[o,o.t.st==1?'Finish reading':'New topic'])];
return`<div class=plan><h3>Today's priorities</h3>${due_.length?'':'<p><small>Your revision queue is clear.</small></p>'}${pick.map(([o,why])=>`<button onclick="go(${o.b},${o.i})"><small>${why} · ${esc(BLOCKS[o.b].n)}</small><br>${esc(o.name)}</button>`).join('')}${due_.length>5?`<p><a href=#r>${due_.length-5} more revisions due</a></p>`:''}
<p><small>${pace?`${left.length} topics unread: about ${pace} a day to finish first reading by your exam.`:'Set your exam date in Settings to see your daily pace.'}<br>Coverage ${Math.round((a.length-left.length)/(a.length||1)*100)}% · Mastery ${Math.round(a.filter(o=>mastered(o.t)).length/(a.length||1)*100)}%</small></p></div>`}
const _d13=V.d;V.d=()=>_d13().replace('<section class=hero>',()=>plan()+'<section class=hero>');
const preCopy=()=>{const g=db.transaction('k').objectStore('k').get('pre13');g.onsuccess=()=>g.result?restore(g.result):alert('No pre-upgrade copy on this phone.')};
const _x13=V.x;V.x=()=>_x13()+'<h3>Before this upgrade</h3>'+btn('Restore pre-upgrade copy','preCopy()');
const keepOld=()=>new Promise(y=>{const x=db.transaction('k','readwrite'),o=x.objectStore('k'),a=o.get('s'),b=o.get('pre13');b.onsuccess=()=>{if(a.result&&!b.result)o.put(a.result,'pre13')};x.oncomplete=x.onabort=y});
idb().then(async d=>{db=d;await keepOld();return save()}).catch(e=>{$('m').textContent='Storage unavailable: '+e});
navigator.storage?.persist?.();navigator.serviceWorker?.register('sw.js');
