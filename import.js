'use strict';
// ====== Browser-এ Word(.docx) / ZIP import → IndexedDB কোর্স ======
const NS={W:'http://schemas.openxmlformats.org/wordprocessingml/2006/main',R:'http://schemas.openxmlformats.org/officeDocument/2006/relationships'};
const kids=(n,l)=>[...n.children].filter(c=>c.localName===l),kid=(n,l)=>kids(n,l)[0];
const wv=n=>n&&n.getAttributeNS(NS.W,'val');
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const SYM={B4:'×',B0:'°',B1:'±',A3:'≤',B3:'≥',B8:'÷',AE:'→',DE:'⇒',B9:'≠',A5:'∞',70:'π',B5:'µ',D6:'√',B7:'•',DB:'⇔',AC:'←',A2:'′'};
const NARY={'∑':'\\sum','∏':'\\prod','∫':'\\int','∮':'\\oint','∬':'\\iint'};
const ACC={'̂':'\\hat','^':'\\hat','̅':'\\overline','¯':'\\overline','→':'\\vec','⃗':'\\vec','˙':'\\dot','̇':'\\dot','~':'\\tilde','̃':'\\tilde'};
const ltx=t=>t.replace(/\\/g,'\\backslash ').replace(/([%&#_$])/g,'\\$1').replace(/([{}])/g,'\\$1');
function om(n){return[...n.children].map(omn).join('')}
function omn(n){
  const ln=n.localName,e=x=>{const k=kid(n,x);return k?om(k):''};
  if(/Pr$/.test(ln))return '';
  switch(ln){
    case 'r':{const t=kids(n,'t').map(c=>c.textContent).join(''),rp=kid(n,'rPr');return rp&&kid(rp,'nor')?'\\text{'+ltx(t)+'}':ltx(t)}
    case 'f':return `\\frac{${e('num')}}{${e('den')}}`;
    case 'sSup':return `{${e('e')}}^{${e('sup')}}`;
    case 'sSub':return `{${e('e')}}_{${e('sub')}}`;
    case 'sSubSup':return `{${e('e')}}_{${e('sub')}}^{${e('sup')}}`;
    case 'sPre':return `{}_{${e('sub')}}^{${e('sup')}}${e('e')}`;
    case 'rad':{const d=e('deg');return d?`\\sqrt[${d}]{${e('e')}}`:`\\sqrt{${e('e')}}`}
    case 'bar':return `\\overline{${e('e')}}`;
    case 'acc':{const p=kid(n,'accPr'),c=p&&kid(p,'chr'),ch=c?wv(c)||c.getAttribute('m:val'):'̂';return `${ACC[ch]||'\\hat'}{${e('e')}}`}
    case 'func':return `\\operatorname{${(kid(n,'fName')||{textContent:''}).textContent.trim()}}${e('e')}`;
    case 'nary':{const p=kid(n,'naryPr'),c=p&&kid(p,'chr'),ch=c?(c.getAttribute('m:val')??wv(c)):'∫';return `${NARY[ch]||'\\int'}_{${e('sub')}}^{${e('sup')}}${e('e')}`}
    case 'd':{const p=kid(n,'dPr'),g=(x,d)=>{const k=p&&kid(p,x);return k?(k.getAttribute('m:val')??wv(k)??d):d},b=g('begChr','('),en=g('endChr',')'),sp=g('sepChr','|');
      const m=x=>x===''?'.':x==='{'?'\\{':x==='}'?'\\}':x==='〈'?'\\langle':x==='〉'?'\\rangle':x==='⌊'?'\\lfloor':x==='⌋'?'\\rfloor':x;
      return `\\left${m(b)}${kids(n,'e').map(om).join(sp)}\\right${m(en)}`}
    default:return om(n);
  }
}
function pHtml(p,ctx){
  let s='';
  for(const c of p.children){const ln=c.localName;
    if(ln==='r')s+=runHtml(c,ctx);
    else if(ln==='oMath')s+='\\('+om(c)+'\\)';
    else if(ln==='oMathPara')s+='\\['+kids(c,'oMath').map(om).join('\\\\')+'\\]';
    else if(['hyperlink','ins','smartTag','sdt','sdtContent','fldSimple'].includes(ln))s+=pHtml(c,ctx);
  }return s}
function runHtml(r,ctx){
  let t='';const rp=kid(r,'rPr'),va=rp&&kid(rp,'vertAlign'),v=wv(va);
  for(const c of r.children){const ln=c.localName;
    if(ln==='t')t+=esc(c.textContent);else if(ln==='tab')t+=' ';else if(ln==='br')t+='<br>';
    else if(ln==='sym'){const ch=(c.getAttributeNS(NS.W,'char')||'').slice(-2).toUpperCase();t+=SYM[ch]||''}
    else if(['drawing','pict','object'].includes(ln)){
      for(const b of c.getElementsByTagNameNS('*','blip')){const u=ctx.img[b.getAttributeNS(NS.R,'embed')];if(u)t+=`<img src="${u}">`}
      for(const b of c.getElementsByTagNameNS('*','imagedata')){const u=ctx.img[b.getAttributeNS(NS.R,'id')];if(u)t+=`<img src="${u}">`}}}
  return v==='superscript'?`<sup>${t}</sup>`:v==='subscript'?`<sub>${t}</sub>`:t}
const cellH=(tc,ctx)=>kids(tc,'p').map(p=>pHtml(p,ctx)).filter(x=>x.replace(/<[^>]+>/g,'').trim()||/<img/.test(x)).join('<br>');
const cellT=tc=>[...tc.getElementsByTagNameNS(NS.W,'t')].map(t=>t.textContent).join('').trim();
async function shrink(blob){
  const url=URL.createObjectURL(blob);
  try{const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=url});
    const sc=Math.min(1,800/im.width),cv=document.createElement('canvas');cv.width=Math.max(1,Math.round(im.width*sc));cv.height=Math.max(1,Math.round(im.height*sc));
    const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,cv.width,cv.height);g.drawImage(im,0,0,cv.width,cv.height);
    const j=cv.toDataURL('image/jpeg',.72);if(!/png/.test(blob.type))return j;const p=cv.toDataURL('image/png');return p.length<j.length*1.3?p:j}
  catch(e){return ''}finally{URL.revokeObjectURL(url)}}
async function parseDocx(buf,fname){
  const z=await JSZip.loadAsync(buf),dp=new DOMParser();
  const doc=dp.parseFromString(await z.file('word/document.xml').async('string'),'application/xml');
  const ctx={img:{}},rf=z.file('word/_rels/document.xml.rels');
  if(rf){const rels=dp.parseFromString(await rf.async('string'),'application/xml');
    for(const r of rels.getElementsByTagName('Relationship')){const t=r.getAttribute('Target');if(!/media\//.test(t))continue;
      const f=z.file('word/'+t.replace(/^\//,'').replace(/^word\//,''));if(!f)continue;const ext=t.split('.').pop().toLowerCase();
      const u8=await f.async('uint8array');ctx.img[r.getAttribute('Id')]=await shrink(new Blob([u8],{type:ext==='png'?'image/png':ext==='gif'?'image/gif':'image/jpeg'}))}}
  const body=doc.getElementsByTagNameNS(NS.W,'body')[0],heads=[],qs=[];let seen=false;
  for(const c of body.children){
    if(c.localName==='p'&&!seen){const t=[...c.getElementsByTagNameNS(NS.W,'t')].map(x=>x.textContent).join('').trim();if(t)heads.push(t)}
    if(c.localName!=='tbl')continue;seen=true;
    const rows=kids(c,'tr').map(tr=>kids(tr,'tc'));if(rows.length<7)continue;
    const pick=r=>r.map(tc=>cellH(tc,ctx)).reduce((a,b)=>b.length>a.length?b:a,'');
    const hd=rows[0].map(cellT).filter(Boolean),ls=rows[rows.length-1].map(cellT).filter(Boolean);
    qs.push({n:hd[0]||String(qs.length+1),s:hd[1]||'',q:pick(rows[1]),o:rows.slice(2,6).map(pick),e:rows.length>7?pick(rows[6]):'',a:ls[0]||'',m:ls[1]||'1'});
  }
  const bn=heads.find(h=>/^\[\d+\]/.test(h))||heads[heads.length-1]||fname.replace(/\.docx$/i,'');
  return{course:heads[0]||'',title:bn.replace(/^\[\d+\]\s*/,''),qs}
}
// ---- বিন্যাস (build.py এর মতোই) ----
const txt=h=>h.replace(/<[^>]+>/g,'').replace(/\s+/g,'');
const catOf=t=>/Evaluation/i.test(t)?'eval':/Complete Book/i.test(t)?'book':/General Knowledge|\bGK\b/i.test(t)?'gk':/Math/i.test(t)?'math':/English/i.test(t)?'eng':/Bangla/i.test(t.split('|')[0])?'ban':/Science/i.test(t)?'sci':'other';
const nameOf=t=>t.split('|')[0].trim().replace(/ Live/g,'').replace(/ Practice/g,'').replace(/Old /g,'').replace(/\s+/g,' ');
const fixA=a=>[...new Set((a.match(/[ABCD]/g)||[]))].sort().join('');
function buildExams(files,startIdx,used){
  files.sort((a,b)=>a.code-b.code||a.fname.localeCompare(b.fname));
  const out=[],skip=new Set();let dropped=0;
  files.forEach((f,i)=>{
    if(skip.has(i))return;const live=/Live/i.test(f.title),pf=files[i+1];let merged=false,qs=f.qs.map(q=>({...q}));
    if(live&&pf&&/Practice/i.test(pf.title)){const A=new Set(f.qs.map(q=>txt(q.q))),B=new Set(pf.qs.map(q=>txt(q.q)));let ov=0;A.forEach(x=>B.has(x)&&ov++);
      if(ov>=.7*A.size){merged=true;skip.add(i+1);const pm=new Map(pf.qs.map(q=>[txt(q.q),q]));qs.forEach(q=>{const p=pm.get(txt(q.q));if(p&&!q.e&&p.e)q.e=p.e})}}
    let nm=nameOf(f.title);if(live&&!merged&&pf&&/Practice/i.test(pf.title))nm+=' (Set A)';if(!live&&/Practice/i.test(f.title)&&!merged)nm+=' (Set B)';
    const arr=[];qs.forEach(q=>{if(q.m==='0'){dropped++;return}arr.push([q.s,q.q,q.o,fixA(q.a),q.e])});
    const arr2=arr.filter(r=>r[3]&&r[2].length===4);if(!arr2.length)return;
    const subj={};arr2.forEach(r=>subj[r[0]]=(subj[r[0]]||0)+1);
    let id=f.code+'';while(used.has(id))id+='x';used.add(id);
    out.push({meta:{id,name:nm,cat:catOf(f.title),n:arr2.length,subj,mins:Math.round(arr2.length*.6),merged},qs:arr2})});
  return{out,dropped}
}
// ---- UI ----
function importPage(){
  const mine=COURSES.filter(c=>c.user);
  out(`<h2>📥 নতুন কোর্স / Question Zip Import</h2><div class="card">
  <p class="mu" style="margin-top:0">Word (.docx) file সহ একটি ZIP (বা সরাসরি .docx file) দিন। Site নিজেই extract করে প্রশ্ন, উত্তর, ব্যাখ্যা, equation ও ছবিসহ কোর্সে জমা করবে। Foundation Course এর file এর মতো একই ছকের (প্রশ্ন | ৪ অপশন | ব্যাখ্যা | উত্তর) file হতে হবে।</p>
  <div class="row"><label>কোর্স: <select id="imc" onchange="$('#imn').hidden=this.value!=='new'"><option value="new">➕ নতুন কোর্স</option>${mine.map(c=>`<option value="${c.id}">${c.name} এ যোগ করুন</option>`).join('')}</select></label></div>
  <p><input id="imn" type="text" placeholder="কোর্সের নাম (খালি রাখলে file থেকে নেবে)" style="width:100%;padding:9px;border-radius:8px;border:1px solid var(--bd);background:var(--card);color:var(--tx);font:inherit"></p>
  <input id="imf" type="file" accept=".zip,.docx" multiple>
  <p><button class="btn ok" id="imb" onclick="runImport()">📦 Import শুরু করুন</button></p><div id="iml" class="mu"></div></div>
  <p class="mu">⚠ Import করা কোর্স শুধু এই browser (এই device) এ থাকে, অন্য কারও কাছে বা অন্য device এ দেখা যাবে না। সবার জন্য স্থায়ীভাবে যোগ করতে চাইলে zip টি আমাকে দিন।</p>`);
}
async function runImport(){
  const fl=[...$('#imf').files],log=m=>{$('#iml').innerHTML=m};if(!fl.length)return log('আগে file বাছাই করুন।');
  if(!window.JSZip)return log('JSZip লোড হয়নি, ইন্টারনেট সংযোগ দেখে পেজ refresh করুন।');
  $('#imb').disabled=true;const docs=[],errs=[];
  try{
    for(const f of fl){
      if(/\.zip$/i.test(f.name)){log(`📂 ${f.name} extract হচ্ছে…`);const z=await JSZip.loadAsync(await f.arrayBuffer());
        for(const [p,e] of Object.entries(z.files))if(!e.dir&&/\.docx$/i.test(p)&&!/(^|\/)(~\$|__MACOSX)/.test(p))docs.push({name:p.split('/').pop(),buf:await e.async('arraybuffer')})}
      else if(/\.docx$/i.test(f.name))docs.push({name:f.name,buf:await f.arrayBuffer()})}
    if(!docs.length)throw new Error('কোনো .docx file পাওয়া যায়নি।');
    const files=[];let i=0;
    for(const d of docs){i++;log(`⏳ ${i}/${docs.length} পড়া হচ্ছে: ${d.name}<div class="bar"><i style="width:${i/docs.length*100}%"></i></div>`);
      try{const r=await parseDocx(d.buf,d.name);if(!r.qs.length)throw new Error('কোনো প্রশ্ন table পাওয়া যায়নি');
        const m=d.name.match(/(\d+)/g);files.push({...r,fname:d.name,code:m?+m[m.length>1?1:0]:i})}catch(e){errs.push(d.name+': '+e.message)}
      await new Promise(r=>setTimeout(r));}
    if(!files.length)throw new Error('কোনো file থেকে প্রশ্ন পড়া যায়নি।');
    const sel=$('#imc').value;let rec;
    if(sel==='new'){const nm=$('#imn').value.trim()||files[0].course||'Imported Course';rec={id:'u'+Date.now().toString(36),name:nm,desc:'Import করা কোর্স',catalog:[],cats:{}}}
    else rec=USER[sel];
    const used=new Set(rec.catalog.map(e=>e.id.split('-').slice(1).join('-')));
    const {out:ex,dropped}=buildExams(files,0,used);
    ex.forEach(x=>{const id=rec.id+'-'+x.meta.id;rec.catalog.push({...x.meta,id,course:rec.id});(rec.cats[x.meta.cat]=rec.cats[x.meta.cat]||{})[id]=x.qs});
    const tq=rec.catalog.reduce((a,e)=>a+e.n,0);rec.desc=`${rec.catalog.length}টি পরীক্ষা · ${tq}টি প্রশ্ন · Import: ${new Date().toLocaleDateString('bn-BD')}`;
    await idbPut(rec);
    if(!USER[rec.id]){USER[rec.id]=rec;COURSES.push({id:rec.id,name:rec.name,desc:rec.desc,user:true})}else COURSES.find(c=>c.id===rec.id).desc=rec.desc;
    registerUser(rec);
    const nq=ex.reduce((a,x)=>a+x.qs.length,0);
    log(`<div class="card" style="border-color:var(--ok)"><b style="color:var(--ok)">✅ Import সম্পন্ন!</b><br>কোর্স: <b>${rec.name}</b><br>${ex.length}টি পরীক্ষা · ${nq}টি প্রশ্ন যোগ হয়েছে${dropped?` · ${dropped}টি বাতিল (নম্বর ০) প্রশ্ন বাদ`:''}${errs.length?`<br><span style="color:var(--no)">⚠ সমস্যা (${errs.length}): ${errs.join('; ')}</span>`:''}<p><button class="btn" onclick="setCourse('${rec.id}')">এই কোর্স খুলুন →</button></p></div>`);
  }catch(e){log(`<span style="color:var(--no)">❌ ${e.message}</span>`)}
  $('#imb').disabled=false;
}
