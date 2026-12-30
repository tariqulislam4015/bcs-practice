'use strict';
const $=s=>document.querySelector(s),app=$('#app'),tm=$('#timer');
const SUB={'Ban':'বাংলা ভাষা ও সাহিত্য','Eng':'English Language & Literature','Bangladesh Affairs':'বাংলাদেশ বিষয়াবলি','International Affairs':'আন্তর্জাতিক বিষয়াবলি','Science & Technology':'বিজ্ঞান ও প্রযুক্তি','MR & MA':'গণিতীয় যুক্তি ও মানসিক দক্ষতা','Ethics':'নৈতিকতা, মূল্যবোধ ও সুশাসন'};
const CAT={other:'অন্যান্য',gk:'সাধারণ জ্ঞান (GK)',math:'গণিত',eng:'English',ban:'বাংলা',sci:'বিজ্ঞান ও প্রযুক্তি',eval:'Evaluation Test (১০০ নম্বর)',book:'Complete Book'};
// ৫০তম BCS প্রিলি নম্বর বণ্টন (Geography 10 + Science 15 + ICT 15 = বিজ্ঞান ও প্রযুক্তি ৪০; গণিত 20 + মানসিক দক্ষতা 15 = ৩৫)
const BLUE={'Ban':30,'Eng':30,'Bangladesh Affairs':25,'International Affairs':25,'Science & Technology':40,'MR & MA':35,'Ethics':15};
const NEG=0.5,PER_Q_MIN=0.6; // ২০০ প্রশ্ন / ১২০ মিনিট
const ls={get:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},set:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
let USER={},COURSES=[],COURSE=null,CATALOG=[],ALL={},LOADED={},CACHE={},S=null,LAST=null,TI=null;
const byId=id=>ALL[id];
async function loadCourse(c){if(!LOADED[c]){const l=await jget(`data/${c}/catalog.json`);l.forEach(e=>{e.course=c;ALL[e.id]=e});LOADED[c]=l}return LOADED[c]}
const idb=()=>new Promise((ok,no)=>{const q=indexedDB.open('bcsdb',1);q.onupgradeneeded=()=>q.result.createObjectStore('courses',{keyPath:'id'});q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error)});
async function idbx(m,fn){const d=await idb();return new Promise((ok,no)=>{const t=d.transaction('courses',m),q=fn(t.objectStore('courses'));t.oncomplete=()=>ok(q&&q.result);t.onerror=()=>no(t.error)})}
const idbAll=()=>idbx('readonly',s=>s.getAll()),idbPut=r=>idbx('readwrite',s=>s.put(r)),idbDel=id=>idbx('readwrite',s=>s.delete(id));
function registerUser(r){r.catalog.forEach(e=>{e.course=r.id;ALL[e.id]=e});LOADED[r.id]=r.catalog}
async function delCourse(id){if(!confirm('এই কোর্স ও এর সব প্রশ্ন এই browser থেকে মুছে যাবে। নিশ্চিত?'))return;await idbDel(id);(USER[id]?.catalog||[]).forEach(e=>delete ALL[e.id]);delete USER[id];delete LOADED[id];COURSES=COURSES.filter(c=>c.id!==id);if(COURSE===id){await setCourse(COURSES[0].id)}else courses()}
async function init(){if(!COURSES.length){COURSES=await jget('data/courses.json');const sv=ls.get('course');try{for(const u of await idbAll()){USER[u.id]=u;COURSES.push({id:u.id,name:u.name,desc:u.desc,user:true});registerUser(u)}}catch(e){}COURSE=COURSES.find(x=>x.id===sv)?sv:COURSES[0].id}CATALOG=await loadCourse(COURSE);const cc=$('#cc');if(cc)cc.textContent='📚 '+courseName()}
const courseName=()=>(COURSES.find(x=>x.id===COURSE)||{}).name||'';
async function setCourse(c){COURSE=c;ls.set('course',c);CATALOG=await loadCourse(c);const cc=$('#cc');if(cc)cc.textContent='📚 '+courseName();location.hash='#/';route()}
async function jget(u){const r=await fetch(u);if(!r.ok)throw new Error(u+' → HTTP '+r.status);return r.json()}
async function getCat(co,c){if(USER[co])return USER[co].cats[c]||{};const k=co+'/'+c;return CACHE[k]||(CACHE[k]=await jget(`data/${co}/${c}.json`))}
async function getQs(id){const e=byId(id),d=(await getCat(e.course,e.cat))[id];return d.map((r,i)=>({id:id+':'+i,ex:id,s:r[0],q:r[1],o:r[2],a:r[3],e:r[4]}))}
async function byIds(ids){for(const c of new Set(ids.map(i=>i.split('-')[0])))if(COURSES.some(x=>x.id===c)){try{await loadCourse(c)}catch(e){}}ids=ids.filter(i=>ALL[i.split(':')[0]]);const need=[...new Set(ids.map(i=>i.split(':')[0]))],m={};for(const e of need)(await getQs(e)).forEach(q=>m[q.id]=q);return ids.map(i=>m[i]).filter(Boolean)}
const shuf=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const fmt=s=>{s=Math.max(0,s|0);const h=s/3600|0,m=(s%3600)/60|0;return(h?h+':':'')+String(m).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
const plain=h=>h.replace(/<[^>]+>/g,'').trim();
function rm(){if(window.renderMathInElement)renderMathInElement(app,{delimiters:[{left:'\\[',right:'\\]',display:true},{left:'\\(',right:'\\)',display:false}],throwOnError:false})}
function out(h){app.innerHTML=h;rm();scrollTo(0,0)}
const L=q=>q.s==='Eng'?'ABCD':'কখগঘ';

// ---------- router ----------
async function route(){
  const p=(location.hash||'#/').slice(2).split('/');
  if(!CATALOG.length){out('<p class="mu">লোড হচ্ছে…</p>');
    try{await init()}catch(e){
      out(`<div class="card"><h3 style="margin-top:0;color:var(--no)">Data লোড করা যায়নি</h3><p>${location.protocol==='file:'?'আপনি file সরাসরি (double-click করে) খুলেছেন। এভাবে data লোড হয় না। GitHub Pages এর link দিয়ে খুলুন, অথবা folder এ <code>python -m http.server</code> চালিয়ে <code>http://localhost:8000</code> খুলুন।':'<code>data</code> folder ও এর ভেতরের .json file গুলো GitHub এ push হয়েছে কিনা দেখুন।'}</p><p class="mu">${e.message}</p><button class="btn" onclick="location.reload()">আবার চেষ্টা</button></div>`);return}}
  tm.hidden=!(S&&S.mode==='live'&&p[0]==='run');
  ({'':home,courses,import:()=>window.importPage?importPage():home(),lib,mock,saved,wrong,stats,run:()=>S?show():home(),res:()=>LAST?result():home()}[p[0]]||home)(p[1]);
}
addEventListener('hashchange',route);addEventListener('load',()=>{rm()});

// ---------- pages ----------
function home(){
  const h=ls.get('hist',[]),r=ls.get('resume',null),tot=CATALOG.reduce((a,x)=>a+x.n,0);
  const avg=h.length?(h.reduce((a,x)=>a+x.pct,0)/h.length).toFixed(1):'–';
  out(`<div class="card hero"><div style="opacity:.85">📚 ${courseName()} · <a href="#/courses" style="color:#fff;text-decoration:underline">কোর্স বদলান</a></div><h2 style="margin:0">বাংলাদেশ BCS প্রিলিমিনারি প্রস্তুতি</h2>
  <p>${tot.toLocaleString('bn')}টি MCQ · ${CATALOG.length}টি পরীক্ষা · প্রতি সঠিকে +১, ভুলে −০.৫</p>
  <div class="row"><a class="btn live" href="#/lib/all"><span class="live-dot"></span>LIVE EXAM</a><a class="btn sec" href="#/mock">২০০ নম্বরের Mock Test</a><a class="btn sec" href="#/lib/all">Practice Mode</a></div></div>
  <div class="card"><h3 style="margin-top:0">⚡ দ্রুত শুরু করুন</h3><div class="row"><select id="qc"><option value="all">সব বিষয় (মিশ্র)</option>${Object.keys(CAT).map(k=>`<option value="${k}">${CAT[k]}</option>`).join('')}</select>
  <select id="qn"><option>20</option><option selected>30</option><option>50</option><option>100</option></select> প্রশ্ন</div>
  <div class="row" style="margin-top:10px"><button class="btn" onclick="quick('practice')">📖 Practice শুরু</button><button class="btn live" onclick="quick('live')"><span class="live-dot"></span>LIVE পরীক্ষা শুরু</button></div></div>
  ${r?`<div class="card row"><div><b>চলমান পরীক্ষা: ${r.title}</b><div class="mu">${r.mode==='live'?'সময় চলছে…':'অসমাপ্ত অনুশীলন'}</div></div><span class="sp"></span><button class="btn ok" onclick="resume()">চালিয়ে যান</button></div>`:''}
  <div class="grid"><div class="card"><div class="mu">মোট পরীক্ষা দিয়েছেন</div><div class="big">${h.length}</div></div><div class="card"><div class="mu">গড় স্কোর</div><div class="big">${avg}${h.length?'%':''}</div></div>
  <div class="card"><div class="mu">Saved প্রশ্ন / ভুল খাতা</div><div class="big">${ls.get('bm',[]).length} / ${ls.get('wr',[]).length}</div></div></div>
  <h3>বিষয় অনুযায়ী পরীক্ষা</h3><div class="grid">${Object.keys(CAT).filter(c=>CATALOG.some(x=>x.cat===c)).map(c=>`<a class="card" href="#/lib/${c}"><b>${CAT[c]}</b><div class="mu">${CATALOG.filter(x=>x.cat===c).length}টি পরীক্ষা</div></a>`).join('')}</div>
  <div class="card mu"><b>BCS প্রিলি নিয়ম:</b> ২০০ নম্বর, ২০০ MCQ, ২ ঘণ্টা (প্রতি প্রশ্নে ০.৬ মিনিট হিসাবে এখানে সময় নির্ধারিত), প্রতি ভুল উত্তরে ০.৫ নম্বর কর্তন।</div>`);
}
function courses(){
  out(`<h2>📚 কোর্সসমূহ</h2><div class="grid">${COURSES.map(c=>`<div class="card" style="${c.id===COURSE?'border:2px solid var(--pr)':''}"><b>${c.name}</b>${c.id===COURSE?' <span class="tag">চলমান</span>':''}${c.user?' <span class="tag">আমার import</span>':''}<div class="mu" style="margin:4px 0 8px">${c.desc||''}</div><div class="row"><button class="btn ${c.id===COURSE?'sec':''}" onclick="setCourse('${c.id}')">${c.id===COURSE?'হোমে যান':'এই কোর্স খুলুন'}</button>${c.user?`<button class="btn sec" onclick="delCourse('${c.id}')">🗑 মুছুন</button>`:''}</div></div>`).join('')}<a class="card" href="#/import" style="display:grid;place-items:center;text-align:center;border-style:dashed"><b>➕ নতুন কোর্স / Zip Import</b><span class="mu">Word file এর ZIP যোগ করুন</span></a></div><p class="mu">নতুন কোর্স যোগ হলে এখানে দেখা যাবে।</p>`)
}
function lib(c='all'){
  const list=x=>CATALOG.filter(e=>(c==='all'||e.cat===c));
  out(`<div class="row"><h2 style="margin:0">পরীক্ষা তালিকা</h2><span class="sp"></span><select onchange="location.hash='#/lib/'+this.value"><option value="all">সব বিভাগ</option>${Object.keys(CAT).map(k=>`<option value="${k}" ${k===c?'selected':''}>${CAT[k]}</option>`).join('')}</select></div>
  <div class="grid">${list().map(e=>`<div class="card"><b>${e.name}</b><div class="mu">${e.n} প্রশ্ন · ${e.mins} মিনিট · ${e.n} নম্বর</div>
  <div class="row" style="margin:6px 0">${Object.keys(e.subj).map(s=>`<span class="tag">${(SUB[s]||s)} ${e.subj[s]}</span>`).join('')}</div>
  <div class="row"><button class="btn sec" onclick="startEx('${e.id}','practice')">Practice</button><button class="btn live" onclick="startEx('${e.id}','live')"><span class="live-dot"></span>LIVE</button></div></div>`).join('')}</div>`);
}
function mock(){
  out(`<div class="card"><h2 style="margin-top:0">Mock Test (BCS প্রিলি ধাঁচে)</h2><p>৫০তম BCS এর নম্বর বণ্টন অনুযায়ী প্রতিটি বিষয় থেকে র‍্যান্ডম প্রশ্ন নির্বাচন হবে, সময় ২ ঘণ্টা হারে (প্রশ্নসংখ্যা অনুপাতে) এবং ০.৫ negative marking।</p>
  <table>${Object.keys(BLUE).map(s=>`<tr><td>${SUB[s]}</td><td>${BLUE[s]}</td></tr>`).join('')}</table>
  <p class="mu">নোট: আপনার file এ “নৈতিকতা ও সুশাসন” এর প্রশ্ন নেই, তাই সেই অংশ বাদ যাবে। প্রশ্ন যোগ করলে স্বয়ংক্রিয়ভাবে অন্তর্ভুক্ত হবে।</p>
  <div class="row">পূর্ণ Mock <button class="btn live" onclick="startMock(1)"><span class="live-dot"></span>LIVE</button> <button class="btn sec" onclick="startMock(0.5)">অর্ধেক Mock (দ্রুত)</button></div></div>`);
}
async function startMock(f){
  out('<p class="mu">Mock তৈরি হচ্ছে…</p>');const seen=new Set(),pick=[];
  for(const s of Object.keys(BLUE)){
    let pool=[];for(const e of CATALOG){if(!e.subj[s])continue;if((s==='Bangladesh Affairs'||s==='International Affairs')&&!['eval','book'].includes(e.cat))continue;pool.push(...(await getQs(e.id)).filter(q=>q.s===s))}
    pool=shuf(pool).filter(q=>{const k=plain(q.q);if(seen.has(k))return false;seen.add(k);return true});
    pick.push(...pool.slice(0,Math.round(BLUE[s]*f)))}
  begin({mode:'live',title:'Mock Test',qs:pick,mins:Math.round(pick.length*PER_Q_MIN)});
}
async function quick(mode){
  const c=$('#qc').value,n=+$('#qn').value;out('<p class="mu">প্রশ্ন তৈরি হচ্ছে…</p>');let pool=[];
  for(const e of CATALOG.filter(x=>c==='all'||x.cat===c))pool.push(...await getQs(e.id));
  const seen=new Set();pool=shuf(pool).filter(q=>{const k=plain(q.q);if(seen.has(k))return false;seen.add(k);return true}).slice(0,n);
  begin({mode,title:(c==='all'?'মিশ্র':CAT[c])+' – '+pool.length+' প্রশ্ন',qs:pool,mins:Math.round(pool.length*PER_Q_MIN)});
}
async function startEx(id,mode){const e=byId(id);out('<p class="mu">লোড হচ্ছে…</p>');begin({mode,title:e.name,qs:await getQs(id),mins:e.mins})}
async function saved(){const ids=ls.get('bm',[]);out(`<h2>⭐ Saved প্রশ্ন (${ids.length})</h2>${ids.length?'<button class="btn" onclick="startList(\'bm\',\'Saved প্রশ্ন\')">অনুশীলন শুরু</button>':'<p class="mu">প্রশ্নের পাশে ⭐ চাপলে এখানে জমা হবে।</p>'}`)}
async function wrong(){const ids=ls.get('wr',[]);out(`<h2>❌ ভুল খাতা (${ids.length})</h2>${ids.length?'<button class="btn" onclick="startList(\'wr\',\'ভুল খাতা\')">ভুল প্রশ্ন আবার অনুশীলন</button> <button class="btn sec" onclick="if(confirm(\'খাতা খালি করবেন?\')){ls.set(\'wr\',[]);wrong()}">খালি করুন</button>':'<p class="mu">যে প্রশ্নে ভুল করবেন, এখানে জমা হবে। সঠিক উত্তর দিলে বাদ যাবে।</p>'}`)}
async function startList(k,t){begin({mode:'practice',title:t,qs:shuf(await byIds(ls.get(k,[]))),mins:0})}
function stats(){
  const h=ls.get('hist',[]);
  out(`<h2>আমার ফলাফল</h2>${h.length?`<div class="card" style="overflow:auto"><table><tr><th>তারিখ</th><th>পরীক্ষা</th><th>ধরন</th><th>স্কোর</th><th>%</th></tr>${h.slice().reverse().map(x=>`<tr><td>${new Date(x.t).toLocaleDateString('bn-BD')}</td><td>${x.title}</td><td>${x.mode==='live'?'LIVE':'Practice'}</td><td>${x.score}/${x.total}</td><td>${x.pct}%</td></tr>`).join('')}</table></div><button class="btn sec" onclick="if(confirm('সব ইতিহাস মুছবেন?')){ls.set('hist',[]);stats()}">ইতিহাস মুছুন</button>`:'<p class="mu">এখনো কোনো পরীক্ষা দেননি।</p>'}`);
}

// ---------- session ----------
function begin(o){
  if(!o.qs.length){out('<p>কোনো প্রশ্ন পাওয়া যায়নি।</p>');return}
  if(o.mode==='live'&&!confirm(`${o.title}\n${o.qs.length} প্রশ্ন · ${o.mins} মিনিট · ভুল উত্তরে −০.৫\nপরীক্ষা শুরু করবেন?`)){route();return}
  S={mode:o.mode,title:o.title,qs:o.qs,ans:Array(o.qs.length).fill(null),flag:{},i:0,start:Date.now(),end:o.mode==='live'?Date.now()+o.mins*60000:0,mins:o.mins};
  save();location.hash='#/run';if(location.hash==='#/run')route();
}
function save(){if(!S)return;ls.set('resume',{mode:S.mode,title:S.title,ids:S.qs.map(q=>q.id),ans:S.ans,flag:S.flag,i:S.i,start:S.start,end:S.end,mins:S.mins})}
async function resume(){
  const r=ls.get('resume');if(!r)return;out('<p class="mu">লোড হচ্ছে…</p>');
  const qs=await byIds(r.ids);S={...r,qs};delete S.ids;location.hash='#/run';route();
}
function tick(){
  clearInterval(TI);if(!S||S.mode!=='live')return;
  const f=()=>{const left=(S.end-Date.now())/1000;tm.textContent='⏱ '+fmt(left);tm.className=left<300?'low':'';if(left<=0){clearInterval(TI);alert('সময় শেষ! পরীক্ষা জমা হচ্ছে।');finish()}};f();TI=setInterval(f,1000);
}
function show(){
  const q=S.qs[S.i],lt=L(q),live=S.mode==='live',a=S.ans[S.i],done=!live&&a!==null,bm=ls.get('bm',[]).includes(q.id);
  const answered=S.ans.filter(x=>x!==null).length;
  const opts=q.o.map((o,k)=>{const c='ABCD'[k];let cl='opt';
    if(done){if(q.a.includes(c))cl+=' ok';else if(a===c)cl+=' no'}else if(a===c)cl+=' sel';
    return `<button class="${cl}" ${done?'disabled':''} onclick="pick('${c}')"><b>${lt[k]}</b><span>${o}</span></button>`}).join('');
  out(`<div class="row mu"><span>${SUB[q.s]||q.s}</span><span class="sp"></span><span>${S.i+1}/${S.qs.length} · উত্তর ${answered}</span></div>
  <div class="card"><div class="q">${S.i+1}. ${q.q}</div>${opts}
  ${done?`<div class="exp"><b>${q.a.includes(a)?'✅ সঠিক! +১':'❌ ভুল! −০.৫'}</b> · সঠিক উত্তর: ${[...q.a].map(c=>lt['ABCD'.indexOf(c)]).join(', ')}<div>${q.e||''}</div></div>`:''}</div>
  <div class="row"><button class="btn sec" onclick="go(-1)" ${S.i?'':'disabled'}>← আগের</button><button class="btn sec" onclick="go(1)" ${S.i<S.qs.length-1?'':'disabled'}>পরের →</button>
  ${live?`<button class="btn sec" onclick="clr()">উত্তর মুছুন</button><button class="btn sec" onclick="flag()">${S.flag[S.i]?'🚩 Flag সরান':'🚩 Review'}</button>`:''}
  <button class="btn sec" onclick="bmk()">${bm?'★ Saved':'☆ Save'}</button><span class="sp"></span><button class="btn ${live?'live':'ok'}" onclick="submit()">${live?'জমা দিন':'শেষ করুন'}</button></div>
  <h4>প্রশ্ন তালিকা</h4><div class="pal">${S.qs.map((_,k)=>`<button class="${S.ans[k]!==null?'done':''} ${S.flag[k]?'flag':''} ${k===S.i?'cur':''}" onclick="S.i=${k};show()">${k+1}</button>`).join('')}</div>`);
  tick();
}
function pick(c){const live=S.mode==='live';if(!live&&S.ans[S.i]!==null)return;S.ans[S.i]=(live&&S.ans[S.i]===c)?null:c;
  if(!live){const q=S.qs[S.i],w=ls.get('wr',[]);ls.set('wr',q.a.includes(c)?w.filter(x=>x!==q.id):[...new Set([...w,q.id])])}
  save();show()}
function go(d){S.i+=d;save();show()}
function clr(){S.ans[S.i]=null;save();show()}
function flag(){S.flag[S.i]=!S.flag[S.i];save();show()}
function bmk(){const id=S.qs[S.i].id,b=ls.get('bm',[]);ls.set('bm',b.includes(id)?b.filter(x=>x!==id):[...b,id]);show()}
function submit(){const un=S.ans.filter(x=>x===null).length;if(confirm(un?`${un}টি প্রশ্নের উত্তর দেওয়া হয়নি। জমা দেবেন?`:'পরীক্ষা জমা দেবেন?'))finish()}
function finish(){
  clearInterval(TI);tm.hidden=true;let c=0,w=0,sk=0;const sub={},wr=ls.get('wr',[]);
  S.qs.forEach((q,i)=>{const a=S.ans[i],s=sub[q.s]||(sub[q.s]={n:0,c:0,w:0});s.n++;
    if(a===null)sk++;else if(q.a.includes(a)){c++;s.c++;const k=wr.indexOf(q.id);if(k>-1)wr.splice(k,1)}else{w++;s.w++;if(!wr.includes(q.id))wr.push(q.id)}});
  ls.set('wr',wr);const total=S.qs.length,score=c-NEG*w,pct=Math.max(0,Math.round(score/total*1000)/10);
  LAST={S,c,w,sk,score,total,pct,sub,secs:(Date.now()-S.start)/1000};
  const h=ls.get('hist',[]);h.push({t:Date.now(),title:S.title,mode:S.mode,score,total,pct});ls.set('hist',h.slice(-200));
  localStorage.removeItem('resume');S=null;result();
}
function result(){
  const R=LAST;if(location.hash!=='#/res')history.replaceState(null,'','#/res');
  out(`<div class="card hero"><div class="mu" style="color:#fff">${R.S.title}</div><div class="big">${R.score}<small style="font-size:20px"> / ${R.total}</small></div><div>${R.pct}% · সময় ${fmt(R.secs)}</div></div>
  <div class="grid"><div class="card">✅ সঠিক <b>${R.c}</b> (+${R.c})</div><div class="card">❌ ভুল <b>${R.w}</b> (−${R.w*NEG})</div><div class="card">⏭ বাদ <b>${R.sk}</b></div></div>
  <div class="card"><h4 style="margin-top:0">বিষয়ভিত্তিক বিশ্লেষণ</h4><table>${Object.entries(R.sub).map(([s,v])=>`<tr><td>${SUB[s]||s}</td><td>${v.c}/${v.n}</td><td style="width:35%"><div class="bar"><i style="width:${v.c/v.n*100}%"></i></div></td></tr>`).join('')}</table></div>
  <div class="row"><button class="btn" onclick="review('all')">সব উত্তর ও ব্যাখ্যা</button><button class="btn sec" onclick="review('w')">শুধু ভুল</button><button class="btn sec" onclick="review('s')">বাদ পড়া</button><a class="btn sec" href="#/">হোম</a></div>`);
}
function review(f){
  const R=LAST;if(!R)return home();
  out(`<h3>উত্তর পর্যালোচনা</h3>`+R.S.qs.map((q,i)=>{const a=R.S.ans[i],lt=L(q),ok=a!==null&&q.a.includes(a);
    if((f==='w'&&(a===null||ok))||(f==='s'&&a!==null))return'';
    return `<div class="card"><div class="mu">${i+1} · ${SUB[q.s]||q.s} · ${a===null?'⏭ বাদ':ok?'✅ সঠিক':'❌ ভুল'}</div><div class="q">${q.q}</div>${q.o.map((o,k)=>{const c='ABCD'[k];return `<div class="opt ${q.a.includes(c)?'ok':a===c?'no':''}"><b>${lt[k]}</b><span>${o}</span></div>`}).join('')}<div class="exp">${q.e||'<span class="mu">ব্যাখ্যা নেই</span>'}</div></div>`}).join('')+`<button class="btn" onclick="result()">← ফলাফলে ফিরুন</button>`);
}
route();
