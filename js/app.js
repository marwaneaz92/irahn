/* Irahn. All data lives in localStorage key "nharna_v1" (kept so existing users never lose data). New settings get defaults, existing data is never erased. */
const APP='Irahn';
const $=s=>document.querySelector(s),KEY='nharna_v1';
const LEGACY={study:['دراسة','#4f7cff','📚'],sport:['رياضة','#22c55e','🏃'],quran:['قرآن','#10b981','📖'],work:['عمل','#8b5cf6','💼'],reading:['قراءة','#f97316','📕'],personal:['شخصي','#ec4899','🙂'],other:['أخرى','#64748b','✨']};
const PR={1:['منخفضة',10],2:['متوسطة',20],3:['عالية',30]};
const DEF={tasks:[],goals:[],xp:0,settings:{dark:false,notif:true,sound:'beep',snooze:10,lang:'ar'}};
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function load(){try{const d=JSON.parse(localStorage.getItem(KEY))||{};return{...JSON.parse(JSON.stringify(DEF)),...d,settings:{...DEF.settings,...d.settings}}}catch(e){return JSON.parse(JSON.stringify(DEF))}}
let S=load(),view='home',selDate=ymd(new Date()),calM=new Date(),filter='all';
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('تعذر الحفظ')}};
function ymd(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
const pd=s=>new Date(s+'T00:00:00'),today=()=>ymd(new Date());
function occurs(t,d){const c=t.sched||{type:'once'};if(c.type==='dates')return(c.dates||[]).includes(d);if(d<t.date)return false;if(d===t.date&&c.type!=='days')return true;if(c.type==='daily')return true;return c.type==='days'&&(c.days||[]).includes(pd(d).getDay())}
const NOCAT=['بدون تصنيف','#94a3b8','📌'];
const catOf=t=>{const c=S.cats.find(x=>x.id===t.cat);return c?[c.name,c.color,c.icon||[...c.name][0]||'🏷️']:NOCAT};
const fmt=s=>pd(s).toLocaleDateString(LC(),{weekday:'short',day:'numeric',month:'short'});
/* migration: old tasks (rec none/daily/weekly) get sched+subs. A raw backup of the old data is kept once under nharna_v1_backup_pre_subtasks */
function migrate(){const raw=localStorage.getItem(KEY);let ch=false;
 if(raw&&!localStorage.getItem(KEY+'_backup_pre_subtasks')&&S.tasks.some(t=>!t.sched)){try{localStorage.setItem(KEY+'_backup_pre_subtasks',raw)}catch(e){}}
 if(raw&&!localStorage.getItem(KEY+'_backup_pre_categories')&&!Array.isArray(S.cats)){try{localStorage.setItem(KEY+'_backup_pre_categories',raw)}catch(e){}}
 if(!Array.isArray(S.cats)){S.cats=[];ch=true}
 S.tasks.forEach(t=>{if(t.cat&&LEGACY[t.cat]&&!S.cats.some(c=>c.id===t.cat)){const L=LEGACY[t.cat];S.cats.push({id:t.cat,name:L[0],color:L[1],icon:L[2]});ch=true}if(t.cat&&!S.cats.some(c=>c.id===t.cat)){t.cat='';ch=true}});
 S.tasks.forEach(t=>{if(!t.sched){t.sched=t.rec==='daily'?{type:'daily'}:t.rec==='weekly'?{type:'days',days:[pd(t.date).getDay()]}:{type:'once'};ch=true}if(!Array.isArray(t.subs)){t.subs=[];ch=true}if(!Array.isArray(t.doneDates)){t.doneDates=[];ch=true}t.subs.forEach(x=>{if(!x.doneDates)x.doneDates=[]})});if(ch)save()}
migrate();
const on=d=>S.tasks.filter(t=>occurs(t,d)).sort((a,b)=>(a.time||'99').localeCompare(b.time||'99'));
const isDone=(t,d)=>(t.doneDates||[]).includes(d);
const doneCount=d=>S.tasks.filter(t=>isDone(t,d)).length;
function streak(){let n=0,d=new Date();if(!doneCount(ymd(d)))d.setDate(d.getDate()-1);while(doneCount(ymd(d))){n++;d.setDate(d.getDate()-1)}return n}
const level=()=>Math.floor(S.xp/100)+1;
function badges(){const c=S.tasks.reduce((a,t)=>a+(t.doneDates||[]).length,0);return[['🌱','أول مهمة',c>=1],['🔥','٣ أيام متتالية',streak()>=3],['⭐','١٠ مهام',c>=10],['💎','١٠٠ نقطة',S.xp>=100],['🏆','٥٠ مهمة',c>=50],['🚀','المستوى ٥',level()>=5]]}
const MOT=['كل خطوة صغيرة تقرّبك من هدفك 💪','ابدأ الآن، وستشكر نفسك لاحقًا ✨','الاستمرارية أهم من الكمال 🌟','يومك بين يديك، اجعله مميزًا 🎯'];
function toast(m){const t=$('#toast');t.textContent=m;t.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(()=>t.hidden=true,2500)}
function ask(msg){return new Promise(r=>{const m=document.createElement('div');m.style.cssText='position:fixed;inset:0;background:#0008;z-index:40;display:flex;align-items:center;justify-content:center;padding:20px';m.innerHTML=`<div class="sheet" style="border-radius:24px;max-width:340px"><p style="margin-bottom:16px">${esc(msg)}</p><div class="row"><button class="btn red" id="ay">نعم</button><button class="btn alt" id="an">إلغاء</button></div></div>`;document.body.append(m);m.querySelector('#ay').onclick=()=>{m.remove();r(true)};m.querySelector('#an').onclick=()=>{m.remove();r(false)}})}
function LC(){return S.settings.lang||'ar'}
async function setLang(c){await loadLang(c);S.settings.lang=c;save();render();scheduleAll()}
function applyLang(){document.documentElement.lang=LC();document.documentElement.dir=isRtl()?'rtl':'ltr'}
/* ---------- sound ---------- */
function beep(){if(S.settings.sound==='none')return;try{const a=new(window.AudioContext||window.webkitAudioContext)(),f=S.settings.sound==='bell'?[880,1320,880]:[660,880];f.forEach((h,i)=>{const o=a.createOscillator(),g=a.createGain();o.frequency.value=h;o.connect(g);g.connect(a.destination);const t=a.currentTime+i*.25;g.gain.setValueAtTime(.3,t);g.gain.exponentialRampToValueAtTime(.001,t+.22);o.start(t);o.stop(t+.25)})}catch(e){}}
/* ---------- notifications ---------- */
const LN=()=>window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.LocalNotifications;
const nid=(id,d)=>{let h=0;for(const c of id+d)h=(h*31+c.charCodeAt(0))|0;return Math.abs(h)%2000000000};
async function askPerm(){const L=LN();if(L){const r=await L.requestPermissions();return r.display==='granted'}
 if(!('Notification'in window)){toast('المتصفح لا يدعم الإشعارات');return false}
 return(await Notification.requestPermission())==='granted'}
async function scheduleAll(){const L=LN();if(!L)return;
 try{await L.createChannel({id:'nharna_tasks',name:tr('تذكيرات المهام'),importance:5,sound:'default',vibration:true});
 await L.registerActionTypes({types:[{id:'TASK',actions:[{id:'done',title:tr('تم ✔')},{id:'snooze',title:tr('تأجيل')}]}]});
 const p=await L.getPending();if(p.notifications.length)await L.cancel({notifications:p.notifications});
 if(!S.settings.notif)return;const list=[],now=Date.now();
 for(let i=0;i<14;i++){const d=new Date();d.setDate(d.getDate()+i);const ds=ymd(d);
  S.tasks.filter(t=>t.remind&&t.time&&occurs(t,ds)&&!isDone(t,ds)).forEach(t=>{const at=new Date(ds+'T'+t.time+':00');if(at.getTime()>now)list.push({id:nid(t.id,ds),title:APP+': '+t.title,body:t.desc||tr('حان وقت المهمة'),schedule:{at,allowWhileIdle:true},channelId:'nharna_tasks',actionTypeId:'TASK',extra:{tid:t.id,date:ds}})})}
 if(list.length)await L.schedule({notifications:list.slice(0,60)})}catch(e){console.warn(e)}}
function notify(t,ds){beep();const msg=tr('حان وقت')+': '+t.title;toast(msg);
 if('Notification'in window&&Notification.permission==='granted'){const o={body:t.desc||APP,tag:t.id+ds,icon:'icons/icon-192.png',data:{tid:t.id,date:ds},actions:[{action:'done',title:tr('تم ✔')},{action:'snooze',title:tr('تأجيل')}],requireInteraction:true};
 navigator.serviceWorker&&navigator.serviceWorker.ready.then(r=>r.showNotification(APP,o)).catch(()=>new Notification(APP,o))}}
const fired={};
setInterval(()=>{if(!S.settings.notif||LN())return;const n=new Date(),ds=ymd(n),hm=String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0');
 S.tasks.forEach(t=>{const tm=t.snoozeTo&&t.snoozeTo.date===ds?t.snoozeTo.time:t.time;if(t.remind&&tm===hm&&occurs(t,ds)&&!isDone(t,ds)&&!fired[t.id+ds+hm]){fired[t.id+ds+hm]=1;notify(t,ds)}})},15000);
function snooze(tid,ds){const t=S.tasks.find(x=>x.id===tid);if(!t)return;const n=new Date(Date.now()+S.settings.snooze*6e4);t.snoozeTo={date:ymd(n),time:String(n.getHours()).padStart(2,'0')+':'+String(n.getMinutes()).padStart(2,'0')};save();toast('تم التأجيل '+S.settings.snooze+' دقائق')}
if(LN())LN().addListener('localNotificationActionPerformed',a=>{const e=a.notification.extra||{};if(a.actionId==='done')toggle(e.tid,e.date);else if(a.actionId==='snooze'){const t=S.tasks.find(x=>x.id===e.tid);if(t){const n=new Date(Date.now()+S.settings.snooze*6e4);LN().schedule({notifications:[{id:nid(e.tid,'s'+Date.now()),title:APP+': '+t.title,body:tr('تذكير مؤجل'),schedule:{at:n,allowWhileIdle:true},channelId:'nharna_tasks',actionTypeId:'TASK',extra:e}]})}}});
if('serviceWorker'in navigator){navigator.serviceWorker.addEventListener('message',e=>{const m=e.data||{};if(m.type==='done')toggle(m.tid,m.date);if(m.type==='snooze')snooze(m.tid,m.date)});
 window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}))}
/* ---------- actions ---------- */
function toggle(id,ds){const t=S.tasks.find(x=>x.id===id);if(!t)return;if(t.subs&&t.subs.length)return openTask(id,ds);t.doneDates=t.doneDates||[];const i=t.doneDates.indexOf(ds),xp=PR[t.pr||2][1];
 if(i<0){t.doneDates.push(ds);S.xp+=xp;toast('أحسنت! +'+xp+' نقطة 🎉')}else{t.doneDates.splice(i,1);S.xp=Math.max(0,S.xp-xp)}save();render();scheduleAll()}
async function del(id){if(await ask('حذف هذه المهمة؟')){S.tasks=S.tasks.filter(t=>t.id!==id);save();render();scheduleAll()}}
function taskForm(id,date){const t=S.tasks.find(x=>x.id===id)||{title:'',desc:'',cat:'',date:date||selDate,time:'',pr:2,rec:'none',remind:true};
 const sc=t.sched||{type:'once'};fd=[...(sc.dates||[])];const m=$('#modal');m.hidden=false;m.innerHTML=`<div class="sheet"><h2>${id?'تعديل المهمة':'مهمة جديدة'}</h2>
 <label>اسم المهمة</label><input id="f_t" value="${esc(t.title)}"><label>الوصف</label><textarea id="f_d" rows="2">${esc(t.desc)}</textarea>
 <label>التصنيف</label><select id="f_c"><option value="">بدون تصنيف</option>${S.cats.map(c=>`<option value="${c.id}" ${c.id===t.cat?'selected':''} data-u>● ${esc(c.name)}</option>`).join('')}</select>${S.cats.length?'':'<p class="mu" style="margin-top:6px">لا توجد تصنيفات بعد. أنشئها من الإعدادات أو من صفحة المهام.</p>'}
 <div class="g"><div><label>التاريخ</label><input type="date" id="f_dt" value="${t.date}"></div><div><label>الوقت</label><input type="time" id="f_tm" value="${t.time||''}"></div></div>
 <div class="g"><div><label>الأولوية</label><select id="f_p">${Object.entries(PR).map(([k,v])=>`<option value="${k}" ${+k===+t.pr?'selected':''}>${v[0]}</option>`).join('')}</select></div>
 </div>
 <div class="card" style="margin-top:12px"><b>جدول المهمة</b><select id="f_sc" onchange="schUI()" style="margin-top:8px"><option value="once">بدون تكرار (مرة واحدة)</option><option value="daily">كل يوم</option><option value="days">أيام محددة من الأسبوع</option><option value="dates">تواريخ محددة فقط</option></select>
 <div id="sc_days" class="chips" style="margin-top:8px;flex-wrap:wrap">${['أحد','إثن','ثلا','أرب','خمي','جمع','سبت'].map((n,i)=>`<label class="chip" style="margin:0"><input type="checkbox" class="dy" value="${i}" style="width:auto" ${(sc.days||[]).includes(i)?'checked':''}> ${n}</label>`).join('')}<button type="button" class="chip" onclick="document.querySelectorAll('.dy').forEach(x=>x.checked=x.value>0&&x.value<6)">الإثنين–الجمعة</button></div>
 <div id="sc_dates" style="margin-top:8px"><div class="row"><input type="date" id="f_ad"><button class="btn" type="button" onclick="addD()">+</button></div><div id="dlist"></div></div></div>
 ${id?'':'<label>مهام فرعية (كل سطر مهمة)</label><textarea id="f_subs" rows="3"></textarea>'}
 <label class="row"><input type="checkbox" id="f_n" style="width:auto" ${t.remind?'checked':''}> تذكير عند الموعد</label><br>
 <div class="row"><button class="btn" id="f_s">حفظ</button><button class="btn alt" id="f_x">إلغاء</button></div></div>`;
 $('#f_x').onclick=()=>m.hidden=true;$('#f_sc').value=sc.type;schUI();
 $('#f_s').onclick=async()=>{const title=$('#f_t').value.trim();if(!title)return toast('اكتب اسم المهمة');const st=$('#f_sc').value,days=[...document.querySelectorAll('.dy:checked')].map(x=>+x.value);if(st==='days'&&!days.length)return toast('اختر يومًا واحدًا على الأقل');if(st==='dates'&&!fd.length)return toast('أضف تاريخًا واحدًا على الأقل');const sched=st==='days'?{type:st,days}:st==='dates'?{type:st,dates:[...fd].sort()}:{type:st};
  const o={...t,title,desc:$('#f_d').value.trim(),cat:$('#f_c').value,date:st==='dates'?sched.dates[0]:($('#f_dt').value||today()),time:$('#f_tm').value,pr:+$('#f_p').value,sched,rec:st==='daily'?'daily':st==='days'?'weekly':'none',remind:$('#f_n').checked,snoozeTo:null};
  if(id)Object.assign(t,o);else{o.id='t'+Date.now().toString(36)+Math.random().toString(36).slice(2,5);o.doneDates=[];o.subs=($('#f_subs')?$('#f_subs').value:'').split('\n').map(x=>x.trim()).filter(Boolean).map((x,i)=>({id:'s'+Date.now().toString(36)+i,text:x,doneDates:[]}));S.tasks.push(o)}
  save();m.hidden=true;render();scheduleAll();if(o.remind&&o.time&&S.settings.notif)askPerm().then(scheduleAll)}}
let fd=[];
const schUI=()=>{const v=$('#f_sc').value;$('#sc_days').style.display=v==='days'?'':'none';$('#sc_dates').style.display=v==='dates'?'':'none';$('#dlist').innerHTML=fd.sort().map(x=>`<span class="badge" onclick="fd=fd.filter(y=>y!=='${x}');schUI()">${fmt(x)} ✖</span>`).join('')};
const addD=()=>{const v=$('#f_ad').value;if(v&&!fd.includes(v))fd.push(v);schUI()};
/* ---------- subtasks ---------- */
function syncMain(t,d){const all=t.subs.length&&t.subs.every(s=>s.doneDates.includes(d)),has=t.doneDates.includes(d),xp=PR[t.pr||2][1];
 if(all&&!has){t.doneDates.push(d);S.xp+=xp;toast('أنجزت المهمة كاملة! +'+xp+' نقطة 🎉')}else if(!all&&has){t.doneDates.splice(t.doneDates.indexOf(d),1);S.xp=Math.max(0,S.xp-xp)}}
const subPct=(t,d)=>t.subs.length?Math.round(t.subs.filter(s=>s.doneDates.includes(d)).length/t.subs.length*100):(isDone(t,d)?100:0);
function subChange(id,d,fn,es){const t=S.tasks.find(x=>x.id===id);if(!t)return;fn(t);syncMain(t,d);save();render();openTask(id,d,es);scheduleAll()}
const subA=(id,d)=>{const v=$('#s_new').value.trim();if(v)subChange(id,d,t=>t.subs.push({id:'s'+Date.now().toString(36)+Math.random().toString(36).slice(2,4),text:v,doneDates:[]}))};
const subT=(id,d,sid)=>subChange(id,d,t=>{const a=t.subs.find(x=>x.id===sid).doneDates,i=a.indexOf(d);i<0?a.push(d):a.splice(i,1)});
const subD=async(id,d,sid)=>{if(await ask('حذف المهمة الفرعية؟'))subChange(id,d,t=>t.subs=t.subs.filter(x=>x.id!==sid))};
const subS=(id,d,sid)=>{const v=$('#s_edit').value.trim();if(v)subChange(id,d,t=>t.subs.find(x=>x.id===sid).text=v)};
function openTask(id,d,es){const t=S.tasks.find(x=>x.id===id);if(!t)return;const c=catOf(t),p=subPct(t,d),m=$('#modal');m.hidden=false;
 const hist=[...t.doneDates].sort().reverse().slice(0,8).map(fmt).join('، ')||'لا يوجد بعد';
 m.innerHTML=`<div class="sheet"><div class="row sp"><h2 style="margin:0" data-u>${c[2]} ${esc(t.title)}</h2><button class="sm" onclick="$('#modal').hidden=true">✖</button></div><p class="mu" data-u>${esc(t.desc)} · ${fmt(d)}</p>
 <div class="card"><div class="row sp"><b>تقدّم المهمة</b><b id="pp">${p}%</b></div><div class="bar" style="background:var(--bd)"><i style="width:${p}%;background:var(--grn)"></i></div></div>
 <h2>المهام الفرعية (${t.subs.filter(s=>s.doneDates.includes(d)).length}/${t.subs.length})</h2>
 ${t.subs.map(s=>{const dn=s.doneDates.includes(d);return es===s.id?`<div class="row" style="margin-bottom:8px"><input id="s_edit" value="${esc(s.text)}"><button class="btn" onclick="subS('${id}','${d}','${s.id}')">حفظ</button></div>`:`<div class="card row sp" style="padding:10px"><button class="chk" style="${dn?'background:var(--grn)':''}" onclick="subT('${id}','${d}','${s.id}')">${dn?'✓':''}</button><span style="flex:1;${dn?'text-decoration:line-through;opacity:.5':''}" data-u>${esc(s.text)}</span><span class="mu">${s.doneDates.length}×</span><button class="sm" onclick="openTask('${id}','${d}','${s.id}')">✏️</button><button class="sm" onclick="subD('${id}','${d}','${s.id}')">🗑️</button></div>`}).join('')||'<p class="mu">لا توجد مهام فرعية بعد.</p>'}
 <div class="row"><input id="s_new" placeholder="مهمة فرعية جديدة"><button class="btn" onclick="subA('${id}','${d}')">+</button></div>
 <h2>سجل إنجاز المهمة</h2><p class="mu" style="line-height:1.8">${hist}</p><br><button class="btn alt" onclick="$('#modal').hidden=true;taskForm('${id}')">✏️ تعديل المهمة</button></div>`}
function histHTML(){const t0=today(),y=new Date();y.setDate(y.getDate()-1);const yd=ymd(y),n=new Date(),ws=new Date(n);ws.setDate(n.getDate()-n.getDay());const wss=ymd(ws);
 const all=[];S.tasks.forEach(t=>t.doneDates.forEach(d=>all.push([d,t])));all.sort((a,b)=>b[0].localeCompare(a[0]));
 const row=l=>l.length?l.map(([d,t])=>`<div class="mu" data-u style="padding:3px 0">✅ ${esc(t.title)} · ${fmt(d)}</div>`).join(''):'<p class="mu">لا شيء</p>';
 const wk=[];for(let k=0;k<4;k++){let a=0,b=0;for(let i=7*k;i<7*k+7;i++){const d=new Date();d.setDate(d.getDate()-i);const ds=ymd(d);b+=on(ds).length;a+=on(ds).filter(t=>isDone(t,ds)).length}wk.push(b?Math.round(a/b*100):0)}
 const prev=all.filter(x=>x[0]<wss);
 return`<h2>سجل الإنجاز</h2><div class="card"><b>اليوم (${all.filter(x=>x[0]===t0).length})</b>${row(all.filter(x=>x[0]===t0))}</div><div class="card"><b>أمس (${all.filter(x=>x[0]===yd).length})</b>${row(all.filter(x=>x[0]===yd))}</div><div class="card"><b>هذا الأسبوع (${all.filter(x=>x[0]>=wss).length})</b>${row(all.filter(x=>x[0]>=wss&&x[0]<yd))}</div><div class="card"><b>الأسابيع السابقة (${prev.length})</b>${row(prev.slice(0,15))}</div>
 <div class="card"><b>إحصائيات الأسابيع (٧ أيام لكل عمود)</b><div class="bars" style="margin-top:10px">${wk.reverse().map((v,i)=>`<div><i style="height:${v*.8}px"></i>${v}%<br>${i===3?'آخر ٧':'قبل '+(3-i)}</div>`).join('')}</div></div>`}
/* ---------- custom categories ---------- */
const SW=['#4f7cff','#8b5cf6','#ec4899','#ef4444','#f97316','#eab308','#22c55e','#10b981','#06b6d4','#0ea5e9','#64748b','#a16207'];
let cmColor=SW[0];
function pickC(c){cmColor=c;const i=$('#cm_c');if(i)i.value=c;document.querySelectorAll('.swb').forEach(b=>b.classList.toggle('on',b.dataset.c===c))}
function catMgr(eid){const e=S.cats.find(c=>c.id===eid);cmColor=e?e.color:SW[0];const m=$('#modal');m.hidden=false;
 m.innerHTML=`<div class="sheet"><div class="row sp"><h2 style="margin:0">🏷️ التصنيفات</h2><button class="sm" onclick="$('#modal').hidden=true">✖</button></div>
 <div style="margin-top:10px">${S.cats.map(c=>`<div class="card row sp" style="padding:10px;border-inline-start:6px solid ${c.color}"><span style="width:22px;height:22px;border-radius:50%;background:${c.color}"></span><b style="flex:1" data-u>${esc(c.name)}</b><span class="mu">${S.tasks.filter(t=>t.cat===c.id).length} مهمة</span><button class="sm" onclick="catMgr('${c.id}')">✏️</button><button class="sm" onclick="catDel('${c.id}')">🗑️</button></div>`).join('')||'<p class="mu">لا توجد تصنيفات بعد. أنشئ تصنيفك الأول 👇</p>'}</div>
 <div class="card"><b>${e?'تعديل التصنيف':'تصنيف جديد'}</b><input id="cm_n" style="margin-top:8px" value="${esc(e?e.name:'')}" placeholder="اسم التصنيف">
 <label>اللون</label><div class="sw">${SW.map(c=>`<button type="button" class="swb ${c===cmColor?'on':''}" data-c="${c}" style="background:${c}" onclick="pickC('${c}')"></button>`).join('')}</div>
 <div class="row" style="margin-top:10px"><input type="color" id="cm_c" value="${cmColor}" style="width:64px;height:44px;padding:2px" oninput="pickC(this.value)"><span class="mu">أو اختر أي لون تريده</span></div>
 <div class="row" style="margin-top:12px"><button class="btn" onclick="catSave('${e?e.id:''}')">${e?'حفظ':'إضافة'}</button>${e?'<button class="btn alt" onclick="catMgr()">إلغاء</button>':''}</div></div></div>`}
function catSave(id){const n=$('#cm_n').value.trim();if(!n)return toast('اكتب اسم التصنيف');
 if(id){const c=S.cats.find(x=>x.id===id);c.name=n;c.color=cmColor}else S.cats.push({id:'c'+Date.now().toString(36),name:n,color:cmColor});
 save();render();catMgr();toast('تم حفظ التصنيف')}
async function catDel(id){const c=S.cats.find(x=>x.id===id);if(!c||!await ask('حذف التصنيف «'+c.name+'»؟ ستبقى مهامه بدون تصنيف.'))return;
 S.cats=S.cats.filter(x=>x.id!==id);S.tasks.forEach(t=>{if(t.cat===id)t.cat=''});if(filter===id)filter='all';save();render();catMgr()}
const card=(t,d)=>{const c=catOf(t);return`<div class="card task ${isDone(t,d)?'done':''}" style="--c:${c[1]}"><div class="ic">${c[2]}</div><div class="b" onclick="openTask('${t.id}','${d}')" style="cursor:pointer"><div class="t"><b data-u>${esc(t.title)}</b></div><div class="mu"><span${t.cat?' data-u':''}>${c[0]}</span>${t.time?' · ⏰ '+t.time:''}${t.sched.type!=='once'?' · 🔁':''}${t.subs.length?' · ☑ '+subPct(t,d)+'%':''}${t.pr==3?' · 🔴':''}</div>${t.subs.length?`<div class="bar" style="height:6px;background:var(--bd);margin:6px 0 0"><i style="width:${subPct(t,d)}%;background:var(--grn)"></i></div>`:''}</div>
 <button class="sm" onclick="taskForm('${t.id}')">✏️</button><button class="sm" onclick="del('${t.id}')">🗑️</button><button class="chk" onclick="toggle('${t.id}','${d}')">${isDone(t,d)?'✓':''}</button></div>`};
const list=(ts,d)=>ts.length?ts.map(t=>card(t,d)).join(''):'<p class="mu" style="text-align:center;padding:20px">لا مهام هنا. اضغط + لإضافة مهمة.</p>';
/* ---------- views ---------- */
function home(){const d=today(),ts=on(d),dn=ts.filter(t=>isDone(t,d)).length,p=ts.length?Math.round(dn/ts.length*100):0,h=new Date().getHours();
 return`<div class="brand"><img src="icons/logo.svg" alt="Irahn"><span class="wm">Irahn</span></div><p class="mu">${new Date().toLocaleDateString(LC(),{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p><h1>${h<12?'صباح الخير ☀️':h<18?'مساء النور 🌤️':'مساء الخير 🌙'}</h1><br>
 <div class="hero"><div class="row sp"><b>تقدّم اليوم</b><b class="big">${p}%</b></div><div class="bar"><i style="width:${p}%"></i></div><div class="row sp"><span>✅ مكتملة: ${dn}</span><span>⏳ متبقية: ${ts.length-dn}</span></div><p style="margin-top:10px;font-size:14px">${MOT[new Date().getDate()%MOT.length]}</p></div>
 <h2>مهام اليوم</h2>${list(ts,d)}`}
function tasksV(){const chips=`<div class="chips"><button class="chip ${filter==='all'?'on':''}" onclick="filter='all';render()">الكل</button>${S.cats.map(c=>`<button class="chip ${filter===c.id?'on':''}" onclick="filter='${c.id}';render()"><span style="color:${c.color}">●</span> <span data-u>${esc(c.name)}</span></button>`).join('')}<button class="chip" onclick="catMgr()">＋ تصنيف</button></div>`;
 const ts=S.tasks.filter(t=>filter==='all'||t.cat===filter).sort((a,b)=>(a.date+(a.time||'')).localeCompare(b.date+(b.time||'')));
 return`<h1>المهام</h1><br>${chips}${ts.length?ts.map(t=>card(t,occurs(t,today())?today():t.date)).join(''):list([],'')}`}
function calV(){const y=calM.getFullYear(),m=calM.getMonth(),first=new Date(y,m,1).getDay(),n=new Date(y,m+1,0).getDate();let c='';
 ['أحد','إثن','ثلا','أرب','خمي','جمع','سبت'].forEach(x=>c+=`<small class="mu">${x}</small>`);for(let i=0;i<first;i++)c+='<span></span>';
 for(let i=1;i<=n;i++){const d=ymd(new Date(y,m,i));c+=`<button class="${d===selDate?'sel':''} ${d===today()?'tod':''}" onclick="selDate='${d}';render()">${i}${on(d).length?'<i></i>':''}</button>`}
 return`<div class="row sp" style="${isRtl()?'':'flex-direction:row-reverse'}"><button class="btn alt" onclick="calM=new Date(${y},${m+1},1);render()">›</button><h1 style="font-size:19px">${calM.toLocaleDateString(LC(),{month:'long',year:'numeric'})}</h1><button class="btn alt" onclick="calM=new Date(${y},${m-1},1);render()">‹</button></div><br><div class="cal">${c}</div>
 <h2>مهام ${pd(selDate).toLocaleDateString(LC(),{weekday:'long',day:'numeric',month:'long'})}</h2>${list(on(selDate),selDate)}`}
function rate(days){let a=0,b=0;for(let i=0;i<days;i++){const d=new Date();d.setDate(d.getDate()-i);const ds=ymd(d);b+=on(ds).length;a+=on(ds).filter(t=>isDone(t,ds)).length}return b?Math.round(a/b*100):0}
function goalsHTML(){return['daily','weekly','monthly'].map(k=>{const L={daily:'يومية',weekly:'أسبوعية',monthly:'شهرية'}[k];return`<div class="card"><b>أهداف ${L}</b>${S.goals.filter(g=>g.type===k).map(g=>`<div class="row sp" style="margin-top:8px"><label class="row" style="margin:0;color:var(--tx)"><input type="checkbox" style="width:auto" ${g.done?'checked':''} onchange="goalT('${g.id}')"> <span style="${g.done?'text-decoration:line-through':''}" data-u>${esc(g.text)}</span></label><button class="sm" onclick="goalD('${g.id}')">🗑️</button></div>`).join('')}<div class="row" style="margin-top:8px"><input id="g_${k}" placeholder="هدف جديد"><button class="btn" onclick="goalA('${k}')">+</button></div></div>`}).join('')}
const goalA=k=>{const v=$('#g_'+k).value.trim();if(v){S.goals.push({id:'g'+Date.now(),type:k,text:v,done:false});save();render()}};
const goalT=id=>{const g=S.goals.find(x=>x.id===id);g.done=!g.done;if(g.done){S.xp+=15;toast('هدف محقق! +15 نقطة 🎯')}save();render()};
const goalD=id=>{S.goals=S.goals.filter(g=>g.id!==id);save();render()};
function statsV(){const bars=[];for(let i=6;i>=0;i--){const d=new Date();d.setDate(d.getDate()-i);bars.push([d.toLocaleDateString(LC(),{weekday:'narrow'}),doneCount(ymd(d))])}const mx=Math.max(1,...bars.map(b=>b[1])),tot=S.tasks.reduce((a,t)=>a+(t.doneDates||[]).length,0);
 return`<h1>الإحصائيات</h1><br><div class="card"><div class="ring" style="--p:${rate(1)}"><span>${rate(1)}%</span></div><p class="mu" style="text-align:center;margin-top:8px">إنجاز اليوم</p></div>
 <div class="g"><div class="card"><div class="big">${rate(7)}%</div><span class="mu">هذا الأسبوع</span></div><div class="card"><div class="big">${rate(30)}%</div><span class="mu">هذا الشهر</span></div><div class="card"><div class="big">🔥 ${streak()}</div><span class="mu">أيام متتالية</span></div><div class="card"><div class="big">${S.xp} XP</div><span class="mu">المستوى ${level()} · ${tot} مهمة مكتملة</span></div></div>
 <div class="card"><b>المهام المنجزة آخر ٧ أيام</b><div class="bars" style="margin-top:10px">${bars.map(b=>`<div><i style="height:${b[1]/mx*80}px"></i>${b[1]}<br>${b[0]}</div>`).join('')}</div></div>
 ${histHTML()}<h2>الأوسمة</h2>${badges().map(b=>`<span class="badge ${b[2]?'':'off'}">${b[0]} ${b[1]}</span>`).join('')}<h2>الأهداف</h2>${goalsHTML()}`}
function setV(){const s=S.settings;return`<h1>الإعدادات</h1><br>
 <div class="card"><label class="row" style="color:var(--tx)"><input type="checkbox" style="width:auto" ${s.dark?'checked':''} onchange="set('dark',this.checked)"> الوضع الداكن 🌙</label>
 <label>اللغة</label><select onchange="setLang(this.value)">${LANGS.map(l=>`<option value="${l.code}" ${LC()===l.code?'selected':''}>${l.name}</option>`).join('')}</select></div>
 <div class="card"><label class="row" style="color:var(--tx)"><input type="checkbox" style="width:auto" ${s.notif?'checked':''} onchange="set('notif',this.checked);if(this.checked)askPerm().then(ok=>toast(ok?'تم تفعيل الإشعارات':'لم يتم منح الإذن'))"> تفعيل التذكيرات 🔔</label>
 <label>صوت التنبيه</label><select onchange="set('sound',this.value);beep()"><option value="beep" ${s.sound==='beep'?'selected':''}>نغمة</option><option value="bell" ${s.sound==='bell'?'selected':''}>جرس</option><option value="none" ${s.sound==='none'?'selected':''}>بدون صوت</option></select>
 <label>مدة التأجيل (دقائق)</label><input type="number" min="1" max="120" value="${s.snooze}" onchange="set('snooze',+this.value||10)">
 <br><br><div class="note">${LN()?'أنت تستخدم تطبيق الأندرويد: التذكيرات تُجدول كإشعارات أصلية وتعمل والتطبيق مغلق.':'تنبيه صادق: في نسخة الويب (GitHub Pages) لا يمكن ضمان وصول التذكير والمتصفح مغلق. التذكير يعمل بثبات عندما يكون التطبيق مفتوحًا. للتنبيهات الموثوقة والتطبيق مغلق ثبّت نسخة APK.'}</div></div>
 <div class="card"><b>التصنيفات</b><div style="margin-top:10px"><button class="btn alt" onclick="catMgr()">🏷️ إدارة التصنيفات (${S.cats.length})</button></div></div>
 <div class="card"><b>النسخ الاحتياطي</b><div class="row" style="margin-top:10px"><button class="btn" onclick="exp()">تصدير</button><button class="btn alt" onclick="$('#imp').click()">استيراد</button><input id="imp" type="file" accept=".json" hidden onchange="imp(this.files[0])"></div></div>
 <button class="btn red" onclick="reset()">إعادة ضبط التطبيق</button><p class="mu" style="margin-top:12px">Irahn v1.0</p>`}
const set=(k,v)=>{S.settings[k]=v;save();render();scheduleAll()};
function exp(){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S,null,1)],{type:'application/json'}));a.download='irahn-backup-'+today()+'.json';a.click()}
function imp(f){if(!f)return;const r=new FileReader();r.onload=async()=>{try{const d=JSON.parse(r.result);if(!Array.isArray(d.tasks))throw 0;if(!await ask('سيتم استبدال بياناتك الحالية. متابعة؟'))return;S={...JSON.parse(JSON.stringify(DEF)),...d,settings:{...DEF.settings,...d.settings}};migrate();save();render();scheduleAll();toast('تم الاستيراد')}catch(e){toast('ملف غير صالح')}};r.readAsText(f)}
async function reset(){if(await ask('سيتم حذف كل المهام والإعدادات نهائيًا. هل أنت متأكد؟')&&await ask('تأكيد أخير: لا يمكن التراجع.')){localStorage.removeItem(KEY);S=load();migrate();save();render();scheduleAll()}}
const NAV=[['home','الرئيسية','🏠'],['tasks','المهام','✅'],['cal','التقويم','📅'],['stats','الإحصائيات','📊'],['set','الإعدادات','⚙️']];
function render(){applyLang();document.body.toggleAttribute('data-dark',!!S.settings.dark);document.documentElement.toggleAttribute('data-dark',!!S.settings.dark);
 $('#app').innerHTML={home,tasks:tasksV,cal:calV,stats:statsV,set:setV}[view]();
 $('#nav').innerHTML=NAV.map(n=>`<button class="${view===n[0]?'on':''}" onclick="view='${n[0]}';render();scrollTo(0,0)"><b>${n[2]}</b>${n[1]}</button>`).join('');
 $('#fab').style.display=view==='set'||view==='stats'?'none':'';trDOM(document.body)}
$('#fab').onclick=()=>taskForm(null,view==='cal'?selDate:today());
loadLang(S.settings.lang).then(()=>{render();scheduleAll()});
setTimeout(()=>{const sp=$('#splash');if(sp){sp.classList.add('off');setTimeout(()=>sp.remove(),600)}},1200);
