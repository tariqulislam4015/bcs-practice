'use strict';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const bn=n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[d]);
const ls={g:(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch(e){return d}},s:(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}}};
const PRACTICE='https://tariqulislam4015.github.io/bcs-practice/';
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const D=s=>new Date(s+'T00:00:00'),addD=(s,n)=>{const d=D(s);d.setDate(d.getDate()+n);return iso(d)},diff=(a,b)=>Math.round((D(b)-D(a))/864e5);
const today=()=>iso(new Date());
const WD=['রবিবার','সোমবার','মঙ্গলবার','বুধবার','বৃহস্পতিবার','শুক্রবার','শনিবার'];
const fd=s=>{const d=D(s);return bn(d.getDate())+' '+['জানুয়ারি','ফেব্রুয়ারি','মার্চ','এপ্রিল','মে','জুন','জুলাই','আগস্ট','সেপ্টেম্বর','অক্টোবর','নভেম্বর','ডিসেম্বর'][d.getMonth()]+', '+WD[d.getDay()]};
const MIN={5:100,4:75,3:50,2:30,1:15},PRAC=40;
let cfg=ls.g('bp_cfg',null)||{start:today(),exam:'2027-03-15',hours:6,rest:5,mental:false};
let plan=ls.g('bp_plan',[]),done=ls.g('bp_done',{}),tstate=ls.g('bp_topic',{}),tab='today',selSub='ban',hi=false,q='';
const save=()=>{ls.s('bp_cfg',cfg);ls.s('bp_plan',plan);ls.s('bp_done',done);ls.s('bp_topic',tstate)};
const subj=id=>SUBJECTS.find(s=>s.id===id),topics=s=>s.chapters.flatMap(c=>c.topics),allT=()=>SUBJECTS.flatMap(topics);
const tmap=Object.fromEntries(allT().map(t=>[t.key,t]));
const pri=n=>`<span class="pri" title="অগ্রাধিকার ${bn(n)}/৫">${'●'.repeat(n)}<i>${'●'.repeat(5-n)}</i></span>`;
const chip=s=>`<span class="chip" style="background:${s.color}">${s.short}</span>`;
const active=()=>SUBJECTS.filter(s=>!s.opt||cfg.mental);

// ---------- রুটিন তৈরি ----------
function generate(from){
  const start=from||cfg.start,end=addD(cfg.exam,-1),days=[];
  for(let d=start;d<=end;d=addD(d,1))days.push(d);
  const N=days.length;plan=[];done={};
  if(N<3){save();return}
  const cap=cfg.hours*60,mockDay=d=>D(d).getDay()===+cfg.rest;
  const aEnd=Math.floor(N*.58),bEnd=Math.floor(N*.85);
  const subs=active();let n=0;const add=(day,type,s,label,min,key)=>plan.push({id:day+'#'+(n++),day,type,s:s&&s.id,label,min,key});
  // ধাপ ক: শেখা
  const q1={},tot={},rem={};let totalMin=0,capA=0;
  subs.forEach(s=>{q1[s.id]=topics(s).filter(t=>!(tstate[t.key]||{}).r).sort((a,b)=>b.stars-a.stars||b.freq-a.freq)});
  for(let i=0;i<aEnd;i++)if(!mockDay(days[i]))capA+=cap-PRAC;
  const all=subs.flatMap(s=>q1[s.id]);let sum=all.reduce((a,t)=>a+MIN[t.stars],0),skipped=[];
  for(let st=1;sum>capA*.97&&st<=2;st++)subs.forEach(s=>{q1[s.id]=q1[s.id].filter(t=>{if(t.stars===st&&sum>capA*.97){sum-=MIN[st];skipped.push(t.key);return false}return true})});
  subs.forEach(s=>{tot[s.id]=q1[s.id].reduce((a,t)=>a+MIN[t.stars],0)||1;rem[s.id]=tot[s.id]});
  const pickSub=()=>subs.filter(s=>q1[s.id].length).sort((a,b)=>rem[b.id]/tot[b.id]*b.w-rem[a.id]/tot[a.id]*a.w)[0];
  for(let i=0;i<N;i++){
    const d=days[i];
    if(mockDay(d)&&i<N-1){add(d,'mock',null,'সাপ্তাহিক মডেল টেস্ট (১০০ প্রশ্ন, ৬০ মিনিট, ভুলে −০.৫)',60);add(d,'rev',null,'ভুল প্রশ্নের খাতা + এ সপ্তাহের পড়া দ্রুত ঝালাই',Math.max(60,cap-100));continue}
    if(i===N-1){add(d,'light',null,'হালকা রিভিশন (শুধু ★৫/★৪), প্রবেশপত্র ও কেন্দ্র যাচাই, ভালো ঘুম',Math.min(cap,150));continue}
    if(i<aEnd){let left=cap-PRAC,first=null;
      while(left>=20){const s=pickSub();if(!s)break;const t=q1[s.id][0];if(MIN[t.stars]>left&&left<MIN[t.stars]*.6)break;q1[s.id].shift();rem[s.id]-=MIN[t.stars];left-=MIN[t.stars];first=first||s;add(d,'learn',s,t.name,MIN[t.stars],t.key)}
      add(d,'practice',first,'MCQ অনুশীলন (আজকের বিষয় থেকে ৩০–৪০টি, সময় ধরে)',PRAC);
    }else if(i<bEnd){
      // রিভিশন-১
      if(!plan._r){plan._r=true;subs.forEach(s=>{q1['r'+s.id]=topics(s).filter(t=>t.stars>=3).sort((a,b)=>b.stars-a.stars||b.freq-a.freq)});}
      let left=cap-PRAC,first=null;
      while(left>=15){const s=subs.filter(x=>q1['r'+x.id].length).sort((a,b)=>q1['r'+b.id].length*b.w-q1['r'+a.id].length*a.w)[0];if(!s)break;const t=q1['r'+s.id].shift(),m=Math.round(MIN[t.stars]*.45);left-=m;first=first||s;add(d,'rev',s,'রিভিশন-১: '+t.name,m,t.key)}
      if(left>=45&&!subs.some(x=>q1['r'+x.id].length)){const s=subs[i%subs.length];add(d,'rev',s,'দ্রুত রিভিশন: '+s.short+' (★৫/★৪ তালিকা)',left);}
      add(d,'practice',first,'MCQ অনুশীলন (মিশ্র ৪০টি, সময় ধরে)',PRAC);
    }else{
      const s1=subs[i%subs.length],s2=subs[(i+1)%subs.length],full=(N-1-i)%2===0,half=Math.floor((cap-(full?150:PRAC))/2);
      add(d,'rev',s1,'চূড়ান্ত রিভিশন-২: '+s1.short+' (★৫/★৪/★৩ টপিক)',half);add(d,'rev',s2,'চূড়ান্ত রিভিশন-২: '+s2.short+' (★৫/★৪/★৩ টপিক)',half);
      if(full)add(d,'mock',null,'পূর্ণ মডেল টেস্ট (১৫০ প্রশ্ন, ৯০ মিনিট) + ভুল বিশ্লেষণ',150);else add(d,'practice',null,'MCQ অনুশীলন (মিশ্র ৪০টি)',PRAC);
    }
  }
  delete plan._r;plan.skipped=skipped;ls.s('bp_skip',skipped);save();
}
const setTask=(id,v)=>{const t=plan.find(x=>x.id===id);if(v)done[id]=1;else delete done[id];if(t&&t.key){const st=tstate[t.key]=tstate[t.key]||{};if(t.type==='learn')st.r=v?1:0;if(t.type==='rev')st.r1=v?1:0}save()};

// ---------- ভিউ ----------
function taskHtml(t){const s=t.s&&subj(t.s),d=done[t.id];
  return `<div class="task ${d?'done':''}"><input type="checkbox" class="bub" data-id="${t.id}" ${d?'checked':''} aria-label="সম্পন্ন"><div class="t">${s?chip(s):''}${t.label}${t.key&&tmap[t.key]?` <span class="mu">${pri(tmap[t.key].stars)}</span>`:''}<div class="mu">${bn(t.min)} মিনিট${t.type==='practice'||t.type==='mock'?` · <a href="${PRACTICE}" target="_blank" rel="noopener">অনুশীলন সাইট খুলুন</a>`:''}</div></div></div>`}
function vToday(){
  const t=today(),first=plan[0]&&plan[0].day,last=plan.length&&plan[plan.length-1].day,day=t<first?first:t;
  const list=plan.filter(x=>x.day===day),over=plan.filter(x=>x.day<t&&!done[x.id]&&x.type!=='light'),overMin=over.reduce((a,x)=>a+x.min,0);
  const dn=list.filter(x=>done[x.id]).length,all=plan.length,dall=Object.keys(done).filter(k=>plan.some(p=>p.id===k)).length;
  if(!plan.length)return `<div class="card"><h2>শুরু করুন</h2><p>রুটিন এখনো তৈরি হয়নি।</p><button class="b" data-act="plan">রুটিন তৈরি করুন</button></div>`;
  return `${over.length?`<div class="card"><b class="warn">${bn(over.length)}টি কাজ বাকি (${bn(overMin)} মিনিট)</b><p class="mu">পিছিয়ে পড়লে আজ থেকে বাকি পড়া নতুন করে সাজাতে পারেন। যে টপিকগুলো পড়া শেষ, সেগুলো বাদ যাবে।</p><button class="b" data-act="regen">আজ থেকে নতুন করে সাজান</button></div>`:''}
  <div class="card"><div class="row"><h2 style="margin:0">${t<first?'প্রথম দিনের পরিকল্পনা':'আজকের পড়া'}</h2><span class="sp"></span><span class="mu">${fd(day)}</span></div>
  <div class="bar" style="margin:8px 0"><i style="width:${list.length?dn/list.length*100:0}%"></i></div><div class="mu">${bn(dn)}/${bn(list.length)} কাজ শেষ</div>
  ${list.map(taskHtml).join('')||'<p class="mu">আজ কোনো কাজ নেই।</p>'}</div>
  <div class="card"><div class="row"><b>পুরো রুটিনের অগ্রগতি</b><span class="sp"></span><span class="mu">${bn(dall)}/${bn(all)}</span></div><div class="bar" style="margin-top:6px"><i style="width:${dall/all*100}%"></i></div></div>`}
function vPlan(){
  const byDay={};plan.forEach(x=>(byDay[x.day]=byDay[x.day]||[]).push(x));const ds=Object.keys(byDay).sort();
  const wk=[];ds.forEach((d,i)=>{const w=Math.floor(i/7);(wk[w]=wk[w]||[]).push(d)});
  return `<div class="card"><h2>রুটিনের সেটিং</h2><div class="grid">
  <label>শুরুর তারিখ<input type="date" id="c_start" value="${cfg.start}"></label>
  <label>পরীক্ষার তারিখ (সম্ভাব্য)<input type="date" id="c_exam" value="${cfg.exam}"></label>
  <label>প্রতিদিন পড়ার ঘণ্টা<input type="number" id="c_h" min="2" max="14" step="0.5" value="${cfg.hours}"></label>
  <label>মডেল টেস্ট/ঝালাইয়ের দিন<select id="c_rest">${WD.map((w,i)=>`<option value="${i}" ${i==cfg.rest?'selected':''}>${w}</option>`).join('')}</select></label></div>
  <label style="margin-top:8px"><input type="checkbox" id="c_m" ${cfg.mental?'checked':''}> মানসিক দক্ষতাও রুটিনে রাখুন (গাণিতিক যুক্তির সাথে আসে কিনা সিলেবাসে দেখে নিন)</label>
  <p class="mu">বিজ্ঞপ্তিতে লিখিত পরীক্ষা ২০২৭ সালের মার্চে হতে পারে বলা আছে, নির্দিষ্ট তারিখ ঘোষণা হয়নি। তারিখ জানা গেলে এখানে বদলে নিন।</p>
  <button class="b" data-act="apply">রুটিন তৈরি করুন</button></div>
  ${plan.skipped&&plan.skipped.length?'':''}
  ${wk.map((w,i)=>`<details class="card" ${i===0?'open':''}><summary>সপ্তাহ ${bn(i+1)} · ${fd(w[0])} থেকে ${fd(w[w.length-1])}</summary>${w.map(d=>`<h3 style="margin-top:12px">${fd(d)}</h3>${byDay[d].map(taskHtml).join('')}`).join('')}</details>`).join('')}`}
function topicRow(t){const st=tstate[t.key]||{};
  return `<div class="tp"><div>${pri(t.stars)} <span>${t.name}</span><div class="mu">বিগত ${bn(t.freq)}টি প্রশ্ন · গড় ${bn((t.freq/EXAMS_BASE).toFixed(1))}/পরীক্ষা</div></div>
  <div class="ck"><label><input type="checkbox" data-k="${t.key}" data-f="r" ${st.r?'checked':''}>পড়া</label><label><input type="checkbox" data-k="${t.key}" data-f="r1" ${st.r1?'checked':''}>রিভি ১</label><label><input type="checkbox" data-k="${t.key}" data-f="r2" ${st.r2?'checked':''}>রিভি ২</label></div></div>`}
function vSyl(){
  const s=subj(selSub),ts=topics(s),rd=ts.filter(t=>(tstate[t.key]||{}).r).length;
  return `<div class="row" style="margin-bottom:6px">${SUBJECTS.map(x=>`<button class="g ${x.id===selSub?'on':''}" data-sub="${x.id}">${x.short}</button>`).join('')}</div>
  <div class="card"><h2 style="margin:0">${s.name}</h2><div class="mu">${bn(ts.length)}টি টপিক · ${bn(s.chapters.length)}টি অধ্যায় · পড়া শেষ ${bn(rd)}টি${s.opt?' · ঐচ্ছিক':''}</div><div class="bar" style="margin:8px 0"><i style="width:${rd/ts.length*100}%"></i></div>
  <div class="row"><input id="q" placeholder="টপিক খুঁজুন" value="${q}"><button class="g ${hi?'on':''}" id="hi">শুধু ●৪–৫ (জরুরি)</button></div></div>
  ${s.chapters.map(c=>{const l=c.topics.filter(t=>(!hi||t.stars>=4)&&(!q||t.name.includes(q))).sort((a,b)=>b.stars-a.stars||b.freq-a.freq);if(!l.length)return'';const r=c.topics.filter(t=>(tstate[t.key]||{}).r).length;
  return `<div class="card"><div class="row"><h3>${c.name}</h3><span class="sp"></span><span class="mu">${bn(r)}/${bn(c.topics.length)}</span></div>${l.map(topicRow).join('')}</div>`}).join('')}`}
function vInfo(){
  const ck=ls.g('bp_ck',{}),T=today();
  const items=['অনলাইনে BPSC Form-1 পূরণ (১০–৩১ জানুয়ারি ২০২৭)','ছবি: ৩০০×৩০০ পিক্সেল, ১০০ KB এর কম','স্বাক্ষর: ৩০০×৮০ পিক্সেল, ৬০ KB এর কম','ফি ২০৫ টাকা (২০০+৫) SMS এ ১৬২২২ নম্বরে, User ID পাওয়ার ৭২ ঘণ্টার মধ্যে','এসএসসি সনদ (বয়স প্রমাণ), NID, শিক্ষাগত সনদ প্রস্তুত']; 
  return `<div class="card"><h2>৫২তম BCS (বিশেষ) – সার্কুলার সারসংক্ষেপ</h2>
  <table><tr><td>পদ</td><td>সহকারী কমিশনার (প্রশাসন) ৪০০, সহকারী পুলিশ সুপার ৩০০ = ৭০০</td></tr>
  <tr><td>আবেদন</td><td>১০ জানুয়ারি – ৩১ জানুয়ারি ২০২৭ (সন্ধ্যা ৬টা)${T<'2027-01-10'?` · শুরু হতে ${bn(diff(T,'2027-01-10'))} দিন বাকি`:T<='2027-01-31'?` · শেষ হতে ${bn(diff(T,'2027-01-31'))} দিন বাকি`:''}</td></tr>
  <tr><td>বয়স</td><td>০১.১২.২০২৬ তারিখে ২১–৩২ বছর</td></tr>
  <tr><td>লিখিত (MCQ)</td><td>১৫০ নম্বর, ১৫০ প্রশ্ন, ১ ঘণ্টা ৩০ মিনিট; প্রতি ভুলে −০.৫; সম্ভাব্য মার্চ ২০২৭</td></tr>
  <tr><td>বিষয় (প্রতিটি ৩০)</td><td>বাংলা, ইংরেজি, বাংলাদেশ বিষয়াবলি, আন্তর্জাতিক বিষয়াবলি, গাণিতিক যুক্তি</td></tr>
  <tr><td>পরের ধাপ</td><td>মৌখিক ১০০ (পাস ৫০), বুদ্ধিমত্তা টেস্ট ৫০ (পাস ২৫); মোট ৩০০</td></tr>
  <tr><td>সিলেবাস</td><td>বিজ্ঞপ্তিতে নেই; bpsc.gov.bd এ বিষয়ভিত্তিক সিলেবাস দেখে নিন</td></tr></table>
  <p class="mu">সাধারণ বিজ্ঞান, ভূগোল, নৈতিকতা ও ICT এ বিজ্ঞপ্তির ৫টি বিষয়ে আলাদা করে নেই, তাই রুটিনে রাখা হয়নি।</p></div>
  <div class="card"><h3>আবেদন চেকলিস্ট</h3>${items.map((x,i)=>`<div class="task"><input type="checkbox" class="bub" data-ck="${i}" ${ck[i]?'checked':''}><div class="t">${x}</div></div>`).join('')}</div>
  <div class="card"><h3>তথ্যের উৎস</h3><p class="mu">টপিকের সংখ্যা ও তারা: BCS প্রিলি ৩৫–৫০তম টপিকভিত্তিক বিশ্লেষণ ও P2A বিশ্লেষণ (৩৫–৪৬তম)। এগুলো সাধারণ BCS এর প্রবণতা, বিশেষ BCS এ প্রশ্নের ধরন কিছুটা আলাদা হতে পারে। English Literature এর সংখ্যা P2A থেকে আনুমানিক।</p><a class="b" href="${PRACTICE}" target="_blank" rel="noopener">MCQ অনুশীলন সাইট</a></div>`}

// ---------- ইভেন্ট ----------
function go(t){tab=t;$$('#tabs button').forEach(b=>b.classList.toggle('on',b.dataset.t===t));render()}
function render(){$('#app').innerHTML={today:vToday,plan:vPlan,syl:vSyl,info:vInfo}[tab]();const dl=diff(today(),cfg.exam);$('#cd').textContent=dl>=0?`পরীক্ষা (সম্ভাব্য) ${fd(cfg.exam)} · ${bn(dl)} দিন বাকি`:''}
function applyCfg(){cfg={start:$('#c_start').value||today(),exam:$('#c_exam').value,hours:+$('#c_h').value||6,rest:+$('#c_rest').value,mental:$('#c_m').checked};if(cfg.exam<=cfg.start){alert('পরীক্ষার তারিখ শুরুর তারিখের পরে হতে হবে।');return}generate();go('today')}
function regen(){const t=today();cfg.start=t;generate(t);render()}
document.addEventListener('click',e=>{const ac=e.target.closest('[data-act]');if(ac)({plan:()=>go('plan'),regen,apply:applyCfg})[ac.dataset.act]();const b=e.target.closest('[data-t]');if(b&&b.parentElement.id==='tabs')go(b.dataset.t);const s=e.target.closest('[data-sub]');if(s){selSub=s.dataset.sub;render()}if(e.target.id==='hi'){hi=!hi;render()}});
document.addEventListener('change',e=>{const t=e.target;
  if(t.dataset.id){setTask(t.dataset.id,t.checked);render()}
  else if(t.dataset.k){(tstate[t.dataset.k]=tstate[t.dataset.k]||{})[t.dataset.f]=t.checked?1:0;save();render()}
  else if(t.dataset.ck!==undefined){const c=ls.g('bp_ck',{});c[t.dataset.ck]=t.checked?1:0;ls.s('bp_ck',c)}});
document.addEventListener('input',e=>{if(e.target.id==='q'){q=e.target.value;const p=e.target.selectionStart;render();const i=$('#q');i.focus();i.setSelectionRange(p,p)}});
if(!plan.length)generate();
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
render();
