'use strict';
/* ===== 저장 ===== */
const KEY='kimchi-diner-v1';
const DAY=['일','월','화','수','목','금','토'];
const SLOT={B:'아침',L:'점심',D:'저녁',S:'간식'};const SORD=['B','L','D','S'];
const DIFF={1:'쉬움',2:'보통',3:'도전'};const SPICY=['안 매움','살짝 매콤','매콤'];
const BASIC=['간장','고추장','된장','고춧가루','다진마늘','소금','설탕','후추','식용유','참기름'];
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const D=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d);};
const addDays=(s,n)=>{const d=D(s);d.setDate(d.getDate()+n);return iso(d);};
const today=()=>iso(new Date());
const md=s=>{const d=D(s);return `${d.getMonth()+1}월 ${d.getDate()}일`;};
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fresh=()=>({opts:{adults:2,kids:0,avoid:[],likes:[],spicy:2,meals:['D'],diff:1,period:7,start:today(),side:true},pantry:{},staples:[...BASIC],plan:null,shop:{ov:{},ck:{},extra:[]},links:{},custom:[],diary:[]});
let S=fresh();
try{const j=JSON.parse(localStorage.getItem(KEY));if(j)S={...fresh(),...j,opts:{...fresh().opts,...j.opts},shop:{...fresh().shop,...j.shop}};}catch(e){}
if(S.opts.start<today())S.opts.start=today();
function save(){try{localStorage.setItem(KEY,JSON.stringify(S));}catch(e){toast('저장 공간이 부족해 저장하지 못했어요.');}}
/* 사진·영상은 IndexedDB */
let dbp;const db=()=>dbp||(dbp=new Promise((ok,no)=>{const q=indexedDB.open('kimchi-diner',1);q.onupgradeneeded=()=>q.result.createObjectStore('media');q.onsuccess=()=>ok(q.result);q.onerror=()=>no(q.error);}));
const media=async(mode,fn)=>{const d=await db();return new Promise((ok,no)=>{const t=d.transaction('media',mode);const r=fn(t.objectStore('media'));t.oncomplete=()=>ok(r&&r.result);t.onerror=t.onabort=()=>no(t.error);});};
const urls={};
async function mediaUrl(id){if(urls[id])return urls[id];const b=await media('readonly',s=>s.get(id));return b?urls[id]=URL.createObjectURL(b):'';}
async function shrink(f){ // 사진은 긴 변 1600px로 줄여 보관
 if(!f.type.startsWith('image/'))return f;
 try{const b=await createImageBitmap(f);const k=Math.min(1,1600/Math.max(b.width,b.height));const c=document.createElement('canvas');c.width=b.width*k;c.height=b.height*k;c.getContext('2d').drawImage(b,0,0,c.width,c.height);return await new Promise(r=>c.toBlob(x=>r(x||f),'image/jpeg',.86));}catch(e){return f;}
}
/* ===== 계산 ===== */
const recipes=()=>[...S.custom,...RECIPES];
const rec=id=>recipes().find(r=>r.id===id);
const eaters=()=>S.opts.adults+S.opts.kids*.6;
const info=(n,u)=>ING[n]||{name:n,cat:'기타',unit:u||'개',pack:0,plabel:'',prep:'',avoid:[]};
const isSeason=n=>info(n).cat==='양념';
const num=q=>{const v=Math.round(q*10)/10;return v.toLocaleString('ko-KR');};
function fmt(q,u){if(!u)return num(q);if(u==='g'||u==='ml'){if(q>=1000)return `${(Math.round(q/100)/10)}${u==='g'?'kg':'L'}`;return `${q<30?Math.round(q):Math.round(q/10)*10}${u}`;}
 if(u==='큰술'){const v=Math.round(q*2)/2||.5;return `${v}큰술`;}const v=q>=3?Math.round(q):Math.max(.25,Math.round(q*4)/4);const w=Math.floor(v),f={.25:'¼',.5:'½',.75:'¾'}[v-w]||'';return `${w||''}${f}${u}`;}
const blocked=(r)=>r.spicy>S.opts.spicy||r.ings.some(g=>S.opts.avoid.some(a=>a===g.name||info(g.name).avoid.includes(a)));
/* 식단 짜기: 좋아하는 재료, 남은 재료, 겹침을 점수로 */
function makePicker(){
 const stock={};for(const n in S.pantry)stock[n]={...S.pantry[n]};
 const last={},prot={},week={},dayIng={},uses={};const same=(r,i)=>r.ings.filter(g=>!isSeason(g.name)&&!['쌀','대파','양파','계란'].includes(g.name)&&dayIng[i]?.has(g.name)).length;
 const scoreOf=(r,i,slot,day)=>{let s=Math.random()*3;const w=Math.floor(i/7);
  const gap=last[r.id]===undefined?99:i-last[r.id];s-=30*Math.exp(-gap/5)+(uses[r.id]||0)*3.5;
  s+=Math.min(5,r.ings.filter(g=>S.opts.likes.includes(g.name)).length*2.5);
  let p=0;r.ings.forEach(g=>{const k=stock[g.name];if(k&&k.q>0&&g.name!=='쌀')p+=k.urgent?(i<4?5:2):1.2;if(week[w]?.has(g.name))p+=.25;});s+=Math.min(9,p);
  s-=same(r,i)*2.5;if(r.protein!=='채소'){if(day?.has(r.protein))s-=3;if(prot[i-1]?.has(r.protein))s-=1.5;}
  if(S.opts.diff>1&&r.diff===S.opts.diff)s+=1.2;if(r.mine)s+=2;return s;};
 const use=(r,i)=>{last[r.id]=i;uses[r.id]=(uses[r.id]||0)+1;(prot[i]=prot[i]||new Set()).add(r.protein);const w=Math.floor(i/7);week[w]=week[w]||new Set();
  r.ings.forEach(g=>{if(isSeason(g.name))return;week[w].add(g.name);(dayIng[i]=dayIng[i]||new Set()).add(g.name);if(stock[g.name])stock[g.name].q-=g.qty*eaters()/2;});};
 const pick=(slot,i)=>{const c=recipes().filter(r=>r.meals.includes(slot)&&r.diff<=S.opts.diff&&!blocked(r));if(!c.length)return null;
  return c.map(r=>[scoreOf(r,i,slot,prot[i]),r]).sort((a,b)=>b[0]-a[0])[0][1];};
 return {pick,use,scoreOf,prot};
}
function buildPlan(keep){
 const o=S.opts,p=makePicker();const old=keep?S.plan:null;const days=[];const n=old?old.days.length:o.period;const start=old?old.start:o.start;
 const meals=old?old.meals:SORD.filter(m=>o.meals.includes(m));
 for(let i=0;i<n;i++){const date=addDays(start,i),m={};
  meals.forEach(k=>{const e=old?.days[i].m[k];if(e&&(e.lock||e.done||e.skip||date<today())){m[k]=e;if(rec(e.r))p.use(rec(e.r),i);}});
  meals.forEach(k=>{if(m[k])return;const r=p.pick(k,i);if(!r){m[k]={r:null};return;}p.use(r,i);const e={r:r.id};
   if(k==='D'&&r.rice&&o.side){const s=p.pick('X',i);if(s&&s.id!==r.id){p.use(s,i);e.side=s.id;}}m[k]=e;});
  days.push({date,m});}
 S.plan={start,meals,days,made:today()};if(!old)S.shop={ov:{},ck:{},extra:S.shop.extra.filter(x=>!x.ck)};else{S.shop.ov={};S.shop.ck={};}save();
}
const weeksOf=()=>S.plan?Math.ceil(S.plan.days.length/7):0;
function shopWeeks(){ // 주차별 필요량, 집에 있는 재료는 앞 날짜부터 씀
 const out=[];if(!S.plan)return out;const stock={};for(const n in S.pantry)stock[n]=S.pantry[n].q;const f=eaters()/2;
 for(let w=0;w<weeksOf();w++){const need={};
  S.plan.days.slice(w*7,w*7+7).forEach(d=>{if(d.date<today())return;SORD.forEach(k=>{const e=d.m[k];if(!e||e.done||e.skip)return;[e.r,e.side].forEach(id=>{const r=id&&rec(id);if(!r)return;
   r.ings.forEach(g=>{const x=need[g.name]=need[g.name]||{need:0,u:ING[g.name]?.unit||g.u,for:new Set()};x.need+=isSeason(g.name)?0:g.qty*f;x.for.add(r.name);});});});});
  const it={};for(const n in need){const x=need[n],ov=S.shop.ov[w+':'+n];let have,buy;
   if(isSeason(n)){have=S.staples.includes(n)?1:0;buy=have?0:1;if(ov==='have')buy=0,have=1;if(ov==='buy')buy=1,have=0;}
   else{have=Math.min(stock[n]||0,x.need);buy=x.need-have;if(ov==='have'){buy=0;have=x.need;}else if(ov==='buy'){buy=x.need;have=0;}else if(stock[n])stock[n]-=have;if(buy<x.need*.04)buy=0;}
   it[n]={name:n,need:x.need,have,buy,u:x.u,for:[...x.for]};}
  out.push(it);}
 return out;
}
function shopView(w){const ws=shopWeeks();if(w!=='all')return Object.values(ws[w]||{}).map(x=>({...x,keys:[w+':'+x.name],ck:!!S.shop.ck[w+':'+x.name]}));
 const m={};ws.forEach((it,i)=>{for(const n in it){const x=it[n],y=m[n]=m[n]||{...x,need:0,have:0,buy:0,for:[],keys:[],bk:[]};y.need+=x.need;y.have+=x.have;y.buy=isSeason(n)?Math.max(y.buy,x.buy):y.buy+x.buy;y.for.push(...x.for);y.keys.push(i+':'+n);if(x.buy)y.bk.push(i+':'+n);}});
 return Object.values(m).map(x=>({...x,for:[...new Set(x.for)],ck:x.bk.length>0&&x.bk.every(k=>S.shop.ck[k])}));}
function packs(x){const i=info(x.name,x.u);if(i.cat==='양념')return {n:1,label:i.plabel,q:1};if(!i.pack)return {n:0,label:fmt(x.buy,x.u),q:x.buy};const n=Math.max(1,Math.ceil((x.buy-i.pack*.08)/i.pack));return {n,label:/^\d*$/.test(i.plabel)?n:(['개','마리','모','봉'].includes(i.plabel)?`${n}${i.plabel}`:n===1?i.plabel:/^1\D/.test(i.plabel)?i.plabel.replace(/^1/,n):`${i.plabel} × ${n}`),q:n*i.pack};}
const weekName=w=>{const a=S.plan.days[w*7].date,b=S.plan.days[Math.min(S.plan.days.length,w*7+7)-1].date;return a===b?md(a):`${md(a)}~${D(a).getMonth()===D(b).getMonth()?D(b).getDate()+'일':md(b)}`;};
let shopW=null,shopTab='sort';
function curWeek(){if(shopW!==null&&(shopW==='all'||shopW<weeksOf()))return shopW;const i=S.plan.days.findIndex(d=>d.date>=today());return shopW=Math.max(0,Math.floor(Math.max(0,i)/7));}
/* ===== 링크 ===== */
const igTag=t=>`https://www.instagram.com/explore/tags/${encodeURIComponent(t.replace(/[^0-9A-Za-z가-힣_]/g,''))}/`;
const ytId=u=>{const m=String(u).match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/))([\w-]{11})/);return m&&m[1];};
const igCode=u=>{const m=String(u).match(/instagram\.com\/(?:(?!share\/)[\w.]+\/)?(?:reel|reels|p|tv)\/([\w-]+)/);return m&&m[1];};
const goodUrl=u=>{try{const x=new URL(u.trim());return /^https?:$/.test(x.protocol)?x.href:'';}catch(e){return '';}};
function video(v,cap){return `<div><button class="vid" data-act="play" data-v="${v.id}" aria-label="${esc(v.title)} 영상 재생"><img src="https://i.ytimg.com/vi/${v.id}/hqdefault.jpg" alt="" loading="lazy"><span class="play">${icon('yt')}</span></button><p class="muted" style="margin-top:8px">${cap?`${cap} `:''}<a href="https://www.youtube.com/watch?v=${v.id}" target="_blank" rel="noopener">${esc(v.title)}</a>${v.by?` · ${esc(v.by)}`:''}</p></div>`;}
/* ===== 화면 ===== */
const $=(s,e=document)=>e.querySelector(s);const main=$('#main'),dlg=$('#dlg');
const TABS=[['','홈','home'],['plan','식단','plan'],['shop','장보기','shop'],['prep','손질','prep'],['recipes','레시피','cook'],['diary','일기','diary']];
const V={};
let lastHash='';
function route(){return (location.hash.replace(/^#\/?/,'')||'').split('/').map(decodeURIComponent);}
function render(){
 const [p,...a]=route();const k={recipe:'recipes',setup:'plan'}[p]||p;
 $('#nav').innerHTML=TABS.map(t=>`<a href="#/${t[0]}" class="${t[0]?'':'home'}" ${k===t[0]?'aria-current="page"':''}>${icon(t[2])}${t[1]}</a>`).join('');
 const act=document.activeElement,key=main.contains(act)&&act.dataset.act?`[data-act="${act.dataset.act}"][data-v="${CSS.escape(act.dataset.v||'')}"]`:null;
 main.innerHTML=(V[p]||V[''])(...a);hydrate(main);
 if(location.hash!==lastHash){if(lastHash!==''){scrollTo(0,0);main.focus({preventScroll:true});}lastHash=location.hash||'#/';}else if(key)$(key,main)?.focus({preventScroll:true});
}
function hydrate(el){el.querySelectorAll('[data-media]').forEach(async n=>{try{const u=await mediaUrl(n.dataset.media);if(u)n.src=u;}catch(e){}});}
let tt;function toast(t){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(tt);tt=setTimeout(()=>e.classList.remove('on'),Math.max(2800,t.length*110));}
const go=h=>{if(location.hash===h)render();else location.hash=h;};
const chip=(on,act,v,t)=>`<button class="chip" aria-pressed="${!!on}" data-act="${act}" data-v="${esc(v)}">${t}</button>`;
const btn=(act,v,t,c='')=>`<button class="btn ${c}" data-act="${act}" data-v="${esc(v)}">${t}</button>`;

V['']=()=>{
 const poster=`<section class="poster"><div class="copy"><span class="sc" lang="en">Good food, happy home!</span><h1>오늘<br>뭐 먹지?</h1><p class="lead">식구 수와 냉장고에 남은 재료만 알려 주세요. 식단부터 장보기, 레시피까지 한 상으로 차려 드릴게요.</p><a class="btn" href="#/setup/1">식단 짜러 가기</a></div><div class="pic">${dish(rec('banana-pancake')||RECIPES[0],'d2')}${dish(RECIPES.find(r=>r.id==='kimbap'),'d3')}${dish(RECIPES.find(r=>r.id==='gyeran-jjim'),'d5')}${dish(RECIPES.find(r=>r.id==='lemonade'),'d4')}${dish(RECIPES.find(r=>r.id==='kimchi-fried-rice'),'d1')}</div></section><div class="checker"></div>`;
 if(!S.plan)return poster+`<section class="how"><div><h3>식단 고르기</h3><p>끼니와 난이도, 기간을 고르면 남은 재료부터 쓰는 식단을 짜요.</p></div><div><h3>장보기</h3><p>집에 있는 것과 살 것을 나눠 장보기 목록으로 정리해요.</p></div><div><h3>손질하고 요리하기</h3><p>사 온 재료를 나눠 담는 법부터 따라 할 영상까지 보여 줘요.</p></div><div><h3>요리일기</h3><p>완성한 요리를 사진과 남기면 한 달 책으로 묶어 드려요.</p></div></section>`;
 const d=S.plan.days.find(x=>x.date===today())||S.plan.days.find(x=>x.date>today());
 if(!d)return poster.replace('식단 짜러 가기','다음 식단 짜기');
 const v=shopView(curWeek()).filter(x=>x.buy),c=v.filter(x=>x.ck).length;const last=[...S.diary].sort((a,b)=>b.date.localeCompare(a.date))[0];
 return `<div class="head"><div><h1>${d.date===today()?'오늘의 식탁':'다음 식탁'}</h1><p>${md(d.date)} ${DAY[D(d.date).getDay()]}요일, 어른 ${S.opts.adults}명${S.opts.kids?` 아이 ${S.opts.kids}명`:''} 상이에요.</p></div><a class="btn pale sm" href="#/setup/1">새 식단 짜기</a></div>
 <div class="today"><section class="order"><h2>주문서</h2>${SORD.filter(k=>d.m[k]).map(k=>{const e=d.m[k],r=rec(e.r);if(!r)return `<div class="oline"><span></span><div><span class="muted">${SLOT[k]}</span><h3>${e.skip?'외식·쉬는 끼니':'비어 있어요'}</h3></div></div>`;
  return `<div class="oline ${e.done?'done':''}"><a href="#/recipe/${r.id}" tabindex="-1" aria-hidden="true">${dish(r)}</a><a href="#/recipe/${r.id}"><span class="muted">${SLOT[k]} · ${r.min}분</span><h3>${esc(r.name)}</h3>${e.side&&rec(e.side)?`<span class="muted">반찬 ${esc(rec(e.side).name)}</span>`:''}</a>${e.done?'<span class="tag">완료</span>':btn('cooked',`${d.date}|${k}`,'다 했어요','sm navy')}</div>`;}).join('')}</section>
 <div class="stack"><section class="card stack"><h2>장보기</h2>${v.length?`<div class="bar2" role="img" aria-label="${v.length}개 중 ${c}개 담음"><i style="width:${c/v.length*100}%"></i></div><p>${v.length}개 중 ${c}개 담았어요.</p>`:'<p>이번 주에 살 것이 없어요.</p>'}<a class="btn sm" href="#/shop">장보기 목록 보기</a></section>
 <section class="card stack"><h2>요리일기</h2>${last?`<p>마지막 기록은 ${md(last.date)} <b>${esc(last.title)}</b>예요.</p>`:'<p>오늘 만든 요리를 첫 장에 남겨 보세요.</p>'}<a class="btn sm navy" href="#/diary">일기 펼치기</a></section>
 <section class="card stack"><h2>냉장고 정리</h2><p>${Object.keys(S.pantry).length?`집에 있는 재료 ${Object.keys(S.pantry).length}가지를 적어 뒀어요.`:'남은 재료를 적으면 살 것이 줄어들어요.'}</p><a class="btn sm pale" href="#/setup/2">집 재료 고치기</a></section></div></div>`;
};
const AVOID=['계란','유제품','밀가루','새우·조개·오징어','생선','돼지고기','소고기','닭고기'];
const LIKES=['두부','감자','버섯','애호박','양배추','콩나물','숙주','시금치','무','토마토','고구마','김치','돼지고기 앞다리살','삼겹살','대패삼겹살','소고기 불고기감','소고기 국거리','닭다리살','다진 소고기','고등어','연어(횟감용)','새우살','오징어','참치캔','사각어묵','떡볶이떡','소면','스파게티면'];
const COMMON=['쌀','김치','계란','대파','양파','감자','당근','두부','애호박','버섯','콩나물','양배추','햄','참치캔','돼지고기 앞다리살','소고기 국거리','닭다리살','우유','식빵','밀가루'];
V.setup=(n='1')=>{n=+n||1;const o=S.opts;const names=['식구','재료','끼니·난이도','기간'];
 const pr=`<ol class="prog">${names.map((t,i)=>`<li><a href="#/setup/${i+1}" class="${i+1===n?'on':i+1<n?'was':''}" ${i+1===n?'aria-current="step"':''}>${i+1}. ${t}</a></li>`).join('')}</ol>`;
 const stepper=(k,min)=>`<span class="step"><button data-act="count" data-v="${k}|-1" aria-label="줄이기" ${o[k]<=min?'disabled':''}>−</button><output>${o[k]}명</output><button data-act="count" data-v="${k}|1" aria-label="늘리기" ${o[k]>=10?'disabled':''}>+</button></span>`;
 let b='';
 if(n===1)b=`<section class="q"><h2>함께 먹는 식구</h2><p>아이는 어른 양의 60%로 계산해요.</p><div class="row" style="gap:30px"><div class="row"><b class="h">어른</b>${stepper('adults',1)}</div><div class="row"><b class="h">아이</b>${stepper('kids',0)}</div></div></section>
  <section class="q"><h2>매운맛은 어디까지?</h2><p>가장 매운 것을 못 먹는 식구에게 맞춰 주세요.</p><div class="chips">${['안 매운 것만','살짝 매콤까지','매콤해도 좋아요'].map((t,i)=>chip(o.spicy===i,'spicy',i,t)).join('')}</div></section>
  <section class="q"><h2>빼고 싶은 재료</h2><p>고른 재료가 들어간 요리는 식단에 나오지 않아요. 간장·소스 같은 양념 속 성분까지는 거르지 못하니, 알레르기가 있다면 포장 표시를 꼭 확인하세요.</p><div class="chips">${AVOID.map(a=>chip(o.avoid.includes(a),'avoid',a,a)).join('')}${o.avoid.filter(a=>!AVOID.includes(a)).map(a=>chip(1,'avoid',a,esc(a))).join('')}</div>${adder('avoidAdd','다른 재료 이름 (예: 오이)')}</section>`;
 if(n===2)b=`<section class="q"><h2>집에 남아 있는 재료</h2><p>이 재료부터 쓰도록 식단을 짜고, 장보기에서 자동으로 빼요.</p>${Object.keys(S.pantry).map(k=>{const x=S.pantry[k],i=info(k,x.u);return `<div class="pan"><b>${esc(k)}</b><input type="number" min="0" step="any" inputmode="decimal" value="${+x.q.toFixed(2)}" data-ch="pq" data-v="${esc(k)}" aria-label="${esc(k)} 양"><span>${i.unit}</span>${chip(x.urgent,'urgent',k,'빨리 써야 해요')}<button class="mini" data-act="pdel" data-v="${esc(k)}" aria-label="${esc(k)} 빼기">${icon('x')}</button></div>`;}).join('')||''}
  <div class="chips" style="margin-top:16px">${COMMON.filter(c=>!S.pantry[c]).map(c=>`<button class="chip" data-act="padd" data-v="${c}">+ ${c}</button>`).join('')}</div>${adder('pantryAdd','다른 재료 찾기 (예: 고등어)')}</section>
  <section class="q"><h2>집에 있는 양념</h2><p>꺼진 양념은 필요할 때 장보기에 올라가요.</p><div class="chips">${Object.values(ING).filter(i=>i.cat==='양념').map(i=>chip(S.staples.includes(i.name),'staple',i.name,i.name)).join('')}</div></section>
  <section class="q"><h2>좋아하는 재료</h2><p>고른 재료가 들어간 요리가 더 자주 나와요.</p><div class="chips">${LIKES.map(a=>chip(o.likes.includes(a),'like',a,a)).join('')}</div></section>`;
 if(n===3)b=`<section class="q"><h2>어떤 끼니를 차릴까요?</h2><p>하나 이상, 여러 개를 고를 수 있어요.</p><div class="opt">${[['B','아침','가볍고 빠르게'],['L','점심','한 그릇 요리 위주'],['D','저녁','밥과 메인 요리'],['S','간식','오후의 달콤한 한 입']].map(([k,t,s])=>`<button data-act="meal" data-v="${k}" aria-pressed="${o.meals.includes(k)}"><b>${t}</b>${s}</button>`).join('')}</div><div class="chips" style="margin-top:14px">${chip(o.side,'side','1','저녁에 반찬도 하나 곁들이기')}</div></section>
  <section class="q"><h2>요리 난이도</h2><p>고른 난이도까지의 요리가 나와요.</p><div class="opt">${[[1,'쉬워요','썰고 볶거나 끓이면 끝'],[2,'보통이에요','한두 단계 더 손이 가요'],[3,'도전할래요','주말에 솜씨 부리는 요리까지']].map(([k,t,s])=>`<button data-act="diff" data-v="${k}" aria-pressed="${o.diff===k}"><b>${t}</b>${s}</button>`).join('')}</div></section>`;
 if(n>=4){const cnt=recipes().filter(r=>o.meals.some(m=>r.meals.includes(m))&&r.diff<=o.diff&&!blocked(r)).length;
  b=`<section class="q"><h2>얼마 동안의 식단인가요?</h2><p>2주가 넘으면 장보기를 주마다 나눠 드려요.</p><div class="opt">${[[1,'1일','오늘 하루만'],[7,'1주','장 한 번에 딱'],[14,'2주','장 두 번으로'],[28,'1달','4주, 28일']].map(([k,t,s])=>`<button data-act="period" data-v="${k}" aria-pressed="${o.period===k}"><b>${t}</b>${s}</button>`).join('')}</div></section>
  <section class="q"><h2>시작하는 날</h2><input type="date" value="${o.start}" min="${today()}" data-ch="start" aria-label="시작하는 날" style="max-width:240px"></section>
  <section class="card"><p>어른 ${o.adults}명${o.kids?`, 아이 ${o.kids}명`:''} · ${SORD.filter(m=>o.meals.includes(m)).map(m=>SLOT[m]).join(', ')} · ${DIFF[o.diff]}까지 · 고를 수 있는 요리 ${cnt}가지${S.plan?'<br><b>지금 있는 식단은 새 식단으로 바뀌어요.</b> 요리일기는 그대로 남아요.':''}</p></section>`;}
 return `<div class="wiz">${pr}${b}<div class="row between" style="margin-top:26px">${n>1?`<a class="btn pale" href="#/setup/${n-1}">이전</a>`:'<span></span>'}${n<4?`<a class="btn" href="#/setup/${n+1}">다음</a>`:btn('make','','식단 차리기')}</div></div>`;
};
const adder=(k,ph)=>`<form class="row" data-form="${k}" style="margin-top:14px;max-width:440px;flex-wrap:nowrap"><input type="text" name="t" list="dl" placeholder="${ph}" aria-label="${ph}"><button class="btn sm navy" style="flex:none">넣기</button></form><datalist id="dl">${Object.keys(ING).filter(n=>!isSeason(n)).map(n=>`<option value="${n}">`).join('')}</datalist>`;
let planW=null;
V.plan=()=>{if(!S.plan)return none('아직 짜 둔 식단이 없어요','네 가지만 고르면 바로 식단이 나와요.');
 const W=weeksOf();if(planW===null||planW>=W){const i=S.plan.days.findIndex(d=>d.date>=today());planW=Math.max(0,Math.floor(Math.max(0,i)/7));}
 return `<div class="head"><div><h1>우리 집 식단표</h1><p>자물쇠를 채운 요리는 다시 짜도 그대로 남아요.</p></div><div class="row">${btn('remake','','잠그지 않은 것 다시 짜기','pale sm')}<a class="btn sm" href="#/shop">장보기로 가기</a></div></div>
 ${W>1?`<div class="seg">${[...Array(W)].map((_,i)=>chip(planW===i,'planw',i,`${i+1}주차 ${weekName(i)}`)).join('')}</div>`:''}
 ${S.plan.days.slice(planW*7,planW*7+7).map(d=>`<section class="day"><div class="date ${d.date===today()?'now':''}"><b>${D(d.date).getDate()}</b><span>${D(d.date).getMonth()+1}월 ${DAY[D(d.date).getDay()]}요일</span></div><div class="meals">${SORD.filter(k=>d.m[k]).map(k=>mealCard(d,k)).join('')}</div></section>`).join('')}
 <div class="row" style="margin-top:22px"><a class="btn pale sm" href="#/setup/1">조건 바꿔 새로 짜기</a></div>`;};
function mealCard(d,k){const e=d.m[k],r=rec(e.r),v=`${d.date}|${k}`;
 if(!r)return `<article class="meal empty"><b class="h">${SLOT[k]}</b><p class="muted">${e.skip?'외식·쉬는 끼니':'조건에 맞는 요리가 없어요'}</p>${btn('swap',v,'요리 고르기','sm pale')}</article>`;
 const y=VIDEOS[r.id];return `<article class="meal ${e.done?'done':''}"><div class="m"><span>${SLOT[k]}</span><span>${r.min}분 · ${DIFF[r.diff]}</span></div><a href="#/recipe/${r.id}">${dish(r)}<h3>${esc(r.name)}</h3></a>${e.side&&rec(e.side)?`<a class="side" href="#/recipe/${e.side}">+ ${esc(rec(e.side).name)}</a>`:''}
 <div class="acts"><a class="mini" href="${igTag(r.name+'레시피')}" target="_blank" rel="noopener" aria-label="인스타그램에서 ${esc(r.name)} 보기" title="인스타그램에서 보기">${icon('ig')}</a>${y?`<a class="mini" href="https://www.youtube.com/watch?v=${y.id}" target="_blank" rel="noopener" aria-label="유튜브에서 ${esc(r.name)} 보기" title="유튜브에서 보기">${icon('yt')}</a>`:''}<button class="mini" data-act="swap" data-v="${v}" aria-label="${esc(r.name)} 바꾸기" title="다른 요리로 바꾸기">${icon('swap')}</button><button class="mini ${e.lock?'on':''}" data-act="lock" data-v="${v}" aria-pressed="${!!e.lock}" aria-label="${esc(r.name)} 잠그기" title="잠그기">${icon(e.lock?'lock':'unlock')}</button></div></article>`;}
const none=(t,s)=>`<div class="card stack" style="max-width:560px;margin:30px auto;justify-items:center;text-align:center;padding:40px 24px"><div style="width:150px">${dish(RECIPES.find(r=>r.id==='kimchi-jjigae'))}</div><h1 style="font-size:32px">${t}</h1><p>${s}</p><a class="btn" href="#/setup/1">식단 짜러 가기</a></div>`;
V.shop=()=>{if(!S.plan)return none('장볼 식단이 아직 없어요','식단을 먼저 짜면 살 재료를 모두 모아 드려요.');
 const w=curWeek(),W=weeksOf(),L=shopView(w);const by=(l)=>CATS.map(c=>[c,l.filter(x=>info(x.name,x.u).cat===c).sort((a,b)=>a.name.localeCompare(b.name,'ko'))]).filter(x=>x[1].length);
 const buy=L.filter(x=>x.buy>0),have=L.filter(x=>x.have>0||(x.buy===0));
 const amt=(q,x)=>isSeason(x.name)?'':fmt(q,x.u);
 let b;
 if(shopTab==='sort')b=`<div class="cols"><section class="card"><h2>사야 해요 <span class="muted">${buy.length}가지</span></h2>${by(buy).map(([c,l])=>`<h3 class="cat">${c}</h3>${l.map(x=>`<div class="li"><div><b>${esc(x.name)}</b> ${amt(x.buy,x)}<small>${x.have>0&&!isSeason(x.name)?`집에 ${fmt(x.have,x.u)} 있어요 · `:''}${esc(x.for.slice(0,3).join(', '))}${x.for.length>3?` 외 ${x.for.length-3}`:''}</small></div><button class="btn sm pale" data-act="own" data-v="${esc(x.name)}|have" aria-label="${esc(x.name)} 집에 있어요">집에 있어요</button></div>`).join('')}`).join('')||'<p style="margin-top:14px">살 것이 없어요. 냉장고가 든든하네요!</p>'}</section>
  <section class="card"><h2>집에 있어요 <span class="muted">${have.length}가지</span></h2>${by(have).map(([c,l])=>`<h3 class="cat">${c}</h3>${l.map(x=>`<div class="li"><div><b>${esc(x.name)}</b> ${amt(x.have||x.need,x)}</div><button class="btn sm pale" data-act="own" data-v="${esc(x.name)}|buy" aria-label="${esc(x.name)} 사야 해요">사야 해요</button></div>`).join('')}`).join('')||'<p style="margin-top:14px">아직 없어요. 왼쪽 목록에서 집에 있는 것을 옮겨 주세요.</p>'}</section></div><div class="row" style="justify-content:center;margin-top:28px">${btn('shoptab','list','장보기 리스트 만들기')}</div>`;
 else{const c=buy.filter(x=>x.ck).length;b=`<section class="receipt"><div class="t"><h2>장보기 리스트</h2><p class="muted">${w==='all'?'전체 기간':weekName(w)} · ${buy.length+S.shop.extra.length}가지</p></div>${by(buy).map(([k,l])=>`<h3 class="cat">${k}</h3>${l.map(x=>{const p=packs(x),i=info(x.name,x.u);return `<label class="ck"><input type="checkbox" data-ch="ck" data-v="${esc(x.name)}" ${x.ck?'checked':''}><span class="n">${esc(x.name)}${isSeason(x.name)||!i.pack?'':`<small>필요한 양 ${fmt(x.buy,x.u)}</small>`}</span><span class="p">${p.label}</span>${i.prep?`<a class="g noprint" href="#/prep/${i.prep}">손질법</a>`:'<span class="g"></span>'}</label>`;}).join('')}`).join('')}
  ${S.shop.extra.length?`<h3 class="cat">직접 적은 것</h3>${S.shop.extra.map(x=>`<label class="ck"><input type="checkbox" data-ch="xck" data-v="${x.id}" ${x.ck?'checked':''}><span class="n">${esc(x.name)}</span><span></span><button class="mini noprint g" data-act="xdel" data-v="${x.id}" aria-label="${esc(x.name)} 지우기">${icon('x')}</button></label>`).join('')}`:''}
  <form class="row noprint" data-form="extra" style="margin-top:18px;flex-wrap:nowrap"><input type="text" name="t" placeholder="더 살 것 적기 (예: 주방세제)" aria-label="더 살 것"><button class="btn sm navy" style="flex:none">넣기</button></form>
  <div class="stack noprint" style="margin-top:22px;gap:10px">${c?btn('bought','',`담은 ${c}가지 집 재료로 옮기기`):'<p class="muted" style="text-align:center">담은 것에 표시하면 집 재료로 한 번에 옮길 수 있어요.</p>'}<div class="row" style="justify-content:center">${btn('share','','보내기·복사','pale sm')}${btn('print','','인쇄하기','pale sm')}</div></div></section>`;}
 return `<div class="head noprint"><div><h1>장보기</h1><p>지난 날짜와 이미 만든 요리의 재료는 빼고 계산했어요.</p></div><div class="chips">${chip(shopTab==='sort','shoptab','sort','재료 나누기')}${chip(shopTab==='list','shoptab','list','장보기 리스트')}</div></div>${W>1?`<div class="seg noprint">${[...Array(W)].map((_,i)=>chip(w===i,'shopw',i,`${i+1}주차 ${weekName(i)}`)).join('')}${chip(w==='all','shopw','all','전체')}</div>`:''}${b}`;
};
let calcQ={};
V.prep=(id)=>{const g=PREP.find(p=>p.id===id);
 if(!g){const need=new Set(S.plan?shopView('all').map(x=>info(x.name).prep).filter(Boolean):[]);const A=PREP.filter(p=>need.has(p.id)),B=PREP.filter(p=>!need.has(p.id));const t=p=>`<a class="tile" href="#/prep/${p.id}">${scene(p.steps[Math.min(p.keep?1:0,p.steps.length-1)][0],p.art)}<h3>${p.name}</h3><span class="muted">${p.keep?`냉장 ${p.keep}일 · 냉동 ${p.freeze}개월`:p.keepT}</span></a>`;
  return `<div class="head"><div><h1>손질하고 보관하기</h1><p>장 봐 온 날 30분만 쓰면 한 주가 편해요.</p></div></div>${A.length?`<h2 style="margin-bottom:14px">이번 식단에 쓰는 재료</h2><div class="grid">${A.map(t).join('')}</div>`:''}${B.length?`<h2 style="margin:${A.length?38:0}px 0 14px">${A.length?'다른 재료':'재료별 손질법'}</h2><div class="grid">${B.map(t).join('')}</div>`:''}`;}
 const v=PREP_VIDEOS[g.id];
 return `<p style="margin-bottom:14px"><a href="#/prep">모든 재료 보기</a></p><div class="head"><div><h1>${g.name}</h1><p><b>고를 때</b> ${g.pick}</p></div></div>
 ${g.per?`<section class="card stack" style="margin-bottom:30px"><div class="row between"><div><h2>얼마나 사 왔어요?</h2><p class="muted">식구 수에 맞춰 봉지 수를 나눠 드려요. 한 끼에 ${fmt(g.per*eaters(),g.unit)}로 계산했어요.</p></div><div class="row" style="flex-wrap:nowrap"><input type="number" min="0" step="any" inputmode="decimal" id="cq" data-in="calc" data-v="${g.id}" value="${calcQ[g.id]??(g.unit==='g'?g.demo/1000:g.demo)}" style="width:110px" aria-label="사 온 양"><b class="h">${g.unit==='g'?'kg':g.unit}</b></div></div><div id="calc">${calc(g)}</div></section>`:''}
 <div class="pstep">${g.steps.map((s,i)=>`<figure>${scene(s[0],g.art)}<figcaption><h3><em>${i+1}</em>${s[1]}</h3><p>${s[2]}</p></figcaption></figure>`).join('')}</div>
 <div class="keep" style="margin:30px 0"><div><b>냉장</b>${g.keep?`${g.keep===1?'1~2일':`${g.keep}일`} 안에`:g.keepT}</div><div><b>냉동</b>${g.freeze?`${g.freeze}개월 안에`:g.freezeT}</div><div style="flex:2"><b>쓸 때</b>${g.thaw}</div></div>
 <div class="cols">${v?`<section class="stack"><h2>영상으로 보기</h2>${video(v)}</section>`:''}<section class="stack" style="align-content:start"><h2>더 찾아보기</h2><p>인스타그램에서 다른 집은 어떻게 정리하는지 구경해 보세요.</p><div class="row"><a class="btn sm" target="_blank" rel="noopener" href="${igTag(g.name.split(/[ ·(]/)[0]+'보관법')}">${icon('ig')} #${g.name.split(/[ ·(]/)[0]}보관법</a><a class="btn sm pale" target="_blank" rel="noopener" href="${igTag('냉장고정리')}">#냉장고정리</a></div><p class="muted">기간은 냉장 4도 이하, 냉동 영하 18도 이하일 때의 넉넉잡은 기준이에요. 냄새나 색이 이상하면 기간 안이라도 먹지 마세요.</p></section></div>`;};
function calc(g){const q0=calcQ[g.id]??(g.unit==='g'?g.demo/1000:g.demo);const tot=(+q0||0)*(g.unit==='g'?1000:1),per=g.per*eaters();if(!tot)return '<p>사 온 양을 적어 주세요.</p>';
 let n=Math.floor(tot/per+.05);let rest=tot-n*per;if(n===0){n=1;rest=0;}const one=Math.min(per,tot);if(n>60)return `<p>${n}봉지가 나와요. 양을 다시 확인해 주세요.</p>`;const cold=Math.min(n,g.keep>=3?2:1),fr=n-cold;const until=addDays(today(),g.keep);const m=D(today());m.setMonth(m.getMonth()+g.freeze);
 return `<p style="margin-bottom:12px"><b>${fmt(one,g.unit)}씩 ${n}봉지</b>로 나눠요. ${cold}봉지는 냉장${fr?`, ${fr}봉지는 냉동`:''}하세요.${rest>per*.15?` 남는 ${fmt(rest,g.unit)}은 작은 봉지에 따로 담아요.`:''}</p><div class="bags">${[...Array(n)].map((_,i)=>`<div class="bg ${i<cold?'c':''}">${fmt(one,g.unit)}<small>${i<cold?'냉장':'냉동'}</small></div>`).join('')}</div><p class="muted" style="margin-top:12px">봉지에 적을 날짜: 냉장은 ${md(until)}까지${fr?`, 냉동은 ${m.getFullYear()}년 ${m.getMonth()+1}월까지`:''}</p>`;}
let rq={t:'',m:'',e:false};
V.recipes=(sub,id)=>{if(sub==='new'||sub==='edit')return recForm(id&&S.custom.find(r=>r.id===id));
 return `<div class="head"><div><h1>레시피 상자</h1><p>인스타에서 본 요리도 직접 넣으면 식단과 장보기에 함께 나와요.</p></div><a class="btn" href="#/recipes/new">${icon('plus')} 내 요리 넣기</a></div>
 <div class="row" style="margin-bottom:22px"><input type="search" data-in="rsearch" value="${esc(rq.t)}" placeholder="요리나 재료 이름" aria-label="요리나 재료 이름으로 찾기" style="max-width:280px"><div class="chips">${[['','전체'],['B','아침'],['L','점심'],['D','저녁'],['S','간식'],['X','반찬']].map(([k,t])=>chip(rq.m===k,'rm',k,t)).join('')}${chip(rq.e,'re','','저장한 릴스 있는 것')}</div></div><div class="grid" id="rgrid">${rgrid()}</div>
 <section style="margin-top:52px"><h2>구경하기 좋은 인스타 요리 계정</h2><p class="muted" style="margin:6px 0 16px">마음에 드는 릴스를 찾으면 링크를 복사해 레시피에 붙여 넣으세요.</p><div class="grid">${IG_ACCOUNTS.map(a=>`<a class="tile" href="https://www.instagram.com/${a.handle}/" target="_blank" rel="noopener"><h3>${icon('ig')} ${esc(a.name)}</h3><p class="muted">@${a.handle}</p><p style="font-size:15px;margin-top:6px">${esc(a.about)}</p></a>`).join('')}</div></section>`;};
function rgrid(){const t=rq.t.trim();const l=recipes().filter(r=>(!rq.m||r.meals.includes(rq.m))&&(!rq.e||(S.links[r.id]||[]).length)&&(!t||r.name.replace(/ /g,'').includes(t.replace(/ /g,''))||r.ings.some(g=>g.name.includes(t))));
 return l.map(r=>`<a class="tile" href="#/recipe/${r.id}">${dish(r)}<h3>${esc(r.name)}</h3><span class="muted">${r.min}분 · ${DIFF[r.diff]}</span> ${r.spicy===2?'<span class="tag hot">매콤</span>':''}${r.mine?'<span class="tag y">내 요리</span>':''}${(S.links[r.id]||[]).length?' <span class="tag">릴스</span>':''}</a>`).join('')||`<p style="grid-column:1/-1">찾는 요리가 없어요. <a href="#/recipes/new">직접 넣어 보세요.</a></p>`;}
let serv=null,servFor='';
V.recipe=(id)=>{const r=rec(id);if(!r)return '<p>없는 레시피예요. <a href="#/recipes">레시피 상자로 가기</a></p>';
 if(servFor!==id){servFor=id;serv=Math.max(1,Math.round(eaters()));}const y=VIDEOS[r.id],links=S.links[id]||[];const tag=r.name.replace(/ /g,'');
 return `<div class="rec"><aside>${dish(r)}<section class="card"><div class="row between" style="margin-bottom:10px"><h2>재료</h2><span class="step"><button data-act="serv" data-v="-1" aria-label="인분 줄이기" ${serv<=1?'disabled':''}>−</button><output>${serv}인분</output><button data-act="serv" data-v="1" aria-label="인분 늘리기">+</button></span></div>${r.ings.map(g=>`<div class="li" style="padding:6px 0"><span>${ING[g.name]?.prep?`<a href="#/prep/${ING[g.name].prep}">${g.name}</a>`:esc(g.name)}${(isSeason(g.name)?S.staples.includes(g.name):S.pantry[g.name]?.q>0)?' <span class="tag">있음</span>':''}</span><b>${g.qty?fmt(g.qty*serv/2,g.u):esc(g.u)}</b></div>`).join('')}</section></aside>
 <div class="stack" style="gap:34px"><div><div class="row" style="margin-bottom:12px">${r.meals.map(m=>`<span class="tag">${SLOT[m]||'반찬'}</span>`).join('')}<span class="tag y">${r.min}분</span><span class="tag y">${DIFF[r.diff]}</span><span class="tag ${r.spicy===2?'hot':'y'}">${SPICY[r.spicy]}</span></div><h1>${esc(r.name)}</h1><div class="row" style="margin-top:18px">${btn('write',id,'다 만들었어요, 일기 쓰기')}${btn('addto',id,'식단에 넣기','pale')}${r.mine?`<a class="btn pale" href="#/recipes/edit/${id}">고치기</a>`:''}</div></div>
 <section class="stack"><h2>인스타그램에서 보고 따라 하기</h2><div class="row"><a class="btn sm" target="_blank" rel="noopener" href="${igTag(tag+'레시피')}">${icon('ig')} #${esc(tag)}레시피</a><a class="btn sm pale" target="_blank" rel="noopener" href="${igTag(tag)}">#${esc(tag)}</a></div>
 ${links.length?`<div class="reels">${links.map((u,i)=>{const c=igCode(u),t=ytId(u);return `<div class="reel">${c?`<iframe src="https://www.instagram.com/p/${c}/embed/" loading="lazy" title="저장한 인스타그램 게시물" allowfullscreen></iframe>`:t?video({id:t,title:'저장한 유튜브 영상'}):''}<div class="row between"><a href="${esc(u)}" target="_blank" rel="noopener">${/instagram\.com/.test(u)?'인스타그램에서 열기':t?'유튜브에서 열기':'링크 열기'}</a><button class="mini" data-act="ldel" data-v="${id}|${i}" aria-label="저장한 링크 지우기">${icon('x')}</button></div></div>`;}).join('')}</div>`:''}
 <form data-form="link" data-v="${id}"><label class="f">마음에 드는 릴스 저장하기<span class="row" style="flex-wrap:nowrap"><input type="url" name="t" placeholder="인스타·유튜브 링크 붙여 넣기"><button class="btn sm navy" style="flex:none">저장</button></span></label></form></section>
 ${r.steps.length?`<section><h2 style="margin-bottom:12px">만드는 순서</h2><ol class="steps">${r.steps.map(s=>`<li><label class="stp"><span>${esc(s)}</span><input type="checkbox" aria-label="이 순서 완료"></label></li>`).join('')}</ol></section>`:''}
 ${r.tip?`<p class="tip"><b>한 끗 비결</b>${esc(r.tip)}</p>`:''}${y?`<section class="stack"><h2>유튜브 영상</h2>${video(y)}<p class="muted">영상과 이 레시피의 분량은 조금 다를 수 있어요.</p></section>`:''}</div></div>`;};
function recForm(r){return `<div class="wiz"><div class="head"><div><h1>${r?'내 요리 고치기':'내 요리 넣기'}</h1><p>재료는 2인분 기준으로 적어 주세요. 장보기 목록까지 자동으로 이어져요.</p></div></div><form class="card stack" data-form="custom" data-v="${r?r.id:''}">
 <label class="f">요리 이름<input type="text" name="name" required maxlength="40" value="${esc(r?.name)}"></label><label class="f">인스타·유튜브 링크<input type="url" name="url" placeholder="https://www.instagram.com/reel/..." value="${esc(r?(S.links[r.id]||[])[0]||'':'')}"></label>
 <fieldset style="border:0;padding:0;margin:0"><legend class="h" style="margin-bottom:8px">언제 먹는 요리인가요?</legend><div class="row">${[['B','아침'],['L','점심'],['D','저녁'],['S','간식'],['X','반찬']].map(([k,t])=>`<label class="row" style="gap:6px"><input type="checkbox" name="m" value="${k}" ${(r?r.meals:['D']).includes(k)?'checked':''} style="width:22px;height:22px;accent-color:var(--red)">${t}</label>`).join('')}</div></fieldset>
 <div class="cols" style="grid-template-columns:repeat(3,1fr);gap:12px"><label class="f">난이도<select name="diff">${[1,2,3].map(i=>`<option value="${i}" ${r?.diff===i?'selected':''}>${DIFF[i]}</option>`).join('')}</select></label><label class="f">매운맛<select name="spicy">${SPICY.map((t,i)=>`<option value="${i}" ${r?.spicy===i?'selected':''}>${t}</option>`).join('')}</select></label><label class="f">시간(분)<input type="number" name="min" min="1" max="600" value="${r?.min||20}"></label></div>
 <label class="f">재료, 한 줄에 하나씩<textarea name="ings" required rows="6" placeholder="두부 1모&#10;대파 0.5대&#10;간장 2큰술">${esc(r?r.ings.map(g=>`${g.name} ${g.qty||''}${g.u}`).join('\n'):'')}</textarea></label><label class="f">만드는 순서, 한 줄에 하나씩<textarea name="steps" rows="6">${esc(r?.steps.join('\n'))}</textarea></label>
 <div class="row between"><button class="btn">저장하기</button>${r?btn('cdel',r.id,'이 요리 지우기','pale sm'):''}</div></form></div>`;}
let dm=null;
V.diary=(sub)=>{const now=new Date();dm=dm||today().slice(0,7);const [Y,M]=dm.split('-').map(Number);const E=S.diary.filter(e=>e.date.startsWith(dm)).sort((a,b)=>a.date.localeCompare(b.date)||SORD.indexOf(a.meal)-SORD.indexOf(b.meal));
 const nav=`<div class="row noprint"><button class="mini" data-act="dm" data-v="-1" aria-label="지난달">${icon('left')}</button><h2>${Y}년 ${M}월</h2><button class="mini" data-act="dm" data-v="1" aria-label="다음 달">${icon('right')}</button></div>`;
 const cnt={};E.forEach(e=>cnt[e.title]=(cnt[e.title]||0)+1);const top=Object.entries(cnt).sort((a,b)=>b[1]-a[1])[0],best=[...E].sort((a,b)=>(b.rate||0)-(a.rate||0))[0];
 const stats=E.length?`<section class="stats"><div><b>${E.length}끼</b>기록한 요리</div><div><b>${new Set(E.map(e=>e.date)).size}일</b>부엌에 선 날</div><div><b>${esc(top[0])}</b>가장 자주${top[1]>1?`, ${top[1]}번`:''}</div><div><b>${best.rate?esc(best.title):'아직 없어요'}</b>별점 최고</div></section>`:'';
 if(sub==='book')return `<div class="row between noprint" style="margin-bottom:20px">${nav}<div class="row"><a class="btn pale sm" href="#/diary">달력으로 보기</a>${btn('print','','인쇄·PDF로 저장','sm')}</div></div><header class="cover"><i lang="en">Our Home Kitchen</i><h1>${Y}년 ${M}월의 식탁</h1><p>${E.length?`${E.length}끼를 정성껏 차렸어요`:'아직 비어 있는 한 달이에요'}</p></header>${stats}<div>${E.map(entry).join('')||'<p style="text-align:center">요리를 기록하면 이곳에 한 장씩 쌓여요.</p>'}</div>`;
 const first=new Date(Y,M-1,1).getDay(),n=new Date(Y,M,0).getDate();
 return `<div class="head"><div><h1>요리일기</h1><p>날짜를 눌러 그날의 요리를 남겨 보세요.</p></div><div class="row"><a class="btn pale" href="#/diary/book">한 달 책으로 보기</a>${btn('write','','일기 쓰기')}</div></div><div style="margin-bottom:12px">${nav}</div>
 <div class="cal">${DAY.map(d=>`<div class="w">${d}</div>`).join('')}${'<div class="cell" aria-hidden="true"></div>'.repeat(first)}${[...Array(n)].map((_,i)=>{const ds=`${dm}-${pad(i+1)}`,l=E.filter(e=>e.date===ds),p=l.flatMap(e=>e.media||[]).find(m=>m.t==='img'),e=l[0];return `<button class="cell ${ds===today()?'now':''} ${p?'ph':''}" data-act="cal" data-v="${ds}" aria-label="${M}월 ${i+1}일${l.length?`, ${esc(l.map(x=>x.title).join(', '))}`:', 기록 없음'}"><span class="n">${i+1}</span>${p?`<img data-media="${p.id}" alt="">`:e?`${dish(rec(e.rid)||{id:e.id,art:'P:#e9c07a scallion sesame'})}<span class="t">${esc(e.title)}</span>`:''}${l.length>1?`<span class="c">${l.length}끼</span>`:''}</button>`;}).join('')}</div>${stats?`<div style="margin-top:28px">${stats}</div>`:''}<div>${[...E].reverse().map(entry).join('')}</div>`;};
const mtag=(m,ctl)=>m.t==='vid'?`<video data-media="${m.id}" ${ctl?'controls':''} playsinline preload="metadata"></video>`:`<img data-media="${m.id}" alt="완성한 요리 사진">`;
function entry(e){const m=e.media||[];return `<article class="ent" id="e-${e.id}"><div class="ph">${m[0]?mtag(m[0],1):dish(rec(e.rid)||{id:e.id,art:'P:#e9c07a scallion sesame'})}${m[1]?`<div class="more">${m.slice(1).map(x=>mtag(x,x.t==='vid')).join('')}</div>`:''}</div><div><p class="muted">${md(e.date)} ${DAY[D(e.date).getDay()]}요일 · ${SLOT[e.meal]} · ${e.serv}인분</p><h2>${esc(e.title)}</h2>${e.rate?`<span class="stars" role="img" aria-label="별점 ${e.rate}점">${'★'.repeat(e.rate)}</span>`:''}<p class="txt">${esc(e.text)}</p><div class="row noprint" style="margin-top:10px">${btn('edit',e.id,'고치기','sm pale')}${rec(e.rid)?`<a href="#/recipe/${e.rid}">레시피 보기</a>`:''}</div></div></article>`;}
/* ===== 창 ===== */
const open=(t,b)=>{dlg.innerHTML=`<div class="dh"><h2 id="dt">${t}</h2><button class="mini" data-act="close" aria-label="닫기">${icon('x')}</button></div>${b}`;dlg.setAttribute('aria-labelledby','dt');hydrate(dlg);if(!dlg.open)dlg.showModal();};
const slot=v=>{const [d,k]=v.split('|');const x=S.plan?.days.find(y=>y.date===d);return x&&{d:x,k,e:x.m[k],i:S.plan.days.indexOf(x)};};
let sw='';
function swapDlg(v){sw=v;const s=slot(v),p=makePicker();S.plan.days.forEach((d,i)=>{if(Math.abs(i-s.i)<5)SORD.forEach(k=>{const r=d.m[k]&&rec(d.m[k].r);if(r)p.use(r,Math.min(i,s.i));});});
 const c=recipes().filter(r=>r.meals.includes(s.k)&&r.id!==s.e.r&&!blocked(r)&&r.diff<=S.opts.diff).map(r=>[p.scoreOf(r,s.i,s.k),r]).sort((a,b)=>b[0]-a[0]).slice(0,8).map(x=>x[1]);
 open(`${md(s.d.date)} ${SLOT[s.k]} 바꾸기`,`<div class="stack"><input type="search" data-in="ssearch" placeholder="전체 요리에서 찾기" aria-label="전체 요리에서 찾기"><div class="pick" id="pick">${picks(c)}</div><div class="row between">${btn('skip',v,'외식·쉬는 끼니로 두기','pale sm')}${s.e.side?btn('noside',v,'반찬 빼기','pale sm'):''}</div></div>`);}
const picks=l=>l.map(r=>`<button data-act="choose" data-v="${r.id}">${dish(r)}<b>${esc(r.name)}</b><span class="muted">${r.min}분</span></button>`).join('')||'<p style="grid-column:1/-1">맞는 요리가 없어요.</p>';
let dr=null; // 쓰는 중인 일기
function writeDlg(e){dr={media:[],rate:0,isNew:!e.id,added:[],...e,id:e.id||uid()};dr.media=[...(dr.media||[])];
 open(e.id?'일기 고치기':'일기 쓰기',`<form class="stack" data-form="diary"><label class="f">요리 이름<input type="text" name="title" required maxlength="40" value="${esc(dr.title)}"></label><div class="cols" style="grid-template-columns:repeat(3,1fr);gap:10px"><label class="f">날짜<input type="date" name="date" required value="${dr.date}"></label><label class="f">끼니<select name="meal">${SORD.map(k=>`<option value="${k}" ${dr.meal===k?'selected':''}>${SLOT[k]}</option>`).join('')}</select></label><label class="f">몇 인분<input type="number" name="serv" min="1" max="50" step="1" value="${dr.serv}"></label></div>
 <div><b class="h">맛은 어땠나요?</b><div class="rate" id="rate">${stars()}</div></div><div class="stack" style="gap:10px"><b class="h">사진과 영상</b><div class="thumbs" id="thumbs">${thumbs()}</div><label class="btn pale sm" style="justify-self:start;cursor:pointer">${icon('cam')} 사진·영상 고르기<input type="file" accept="image/*,video/*" multiple data-ch="files" style="position:absolute;width:1px;height:1px;min-height:0;opacity:0"></label></div>
 <label class="f">한 줄 이야기<textarea name="text" placeholder="간이 딱 맞았다. 다음엔 양파를 더 넣어 볼 것.">${esc(dr.text)}</textarea></label><div class="row between"><button class="btn">일기장에 남기기</button>${e.id?btn('ddel',e.id,'지우기','pale sm'):''}</div></form>`);}
const stars=()=>[1,2,3,4,5].map(i=>`<button type="button" class="${i<=dr.rate?'on':''}" data-act="rate" data-v="${i}" aria-label="별 ${i}개" aria-pressed="${dr.rate===i}">★</button>`).join('');
const thumbs=()=>dr.media.map(m=>`<div>${mtag(m)}<button type="button" data-act="mdel" data-v="${m.id}" aria-label="빼기">${icon('x')}</button></div>`).join('');
const entryFrom=(date,k,r)=>({title:r?r.name:'',rid:r?.id,date,meal:k,serv:Math.max(1,S.opts.adults+S.opts.kids),slot:r?`${date}|${k}`:''});
function consume(r,f){r.ings.forEach(g=>{const p=S.pantry[g.name];if(!p||isSeason(g.name))return;p.q=Math.max(0,p.q-g.qty*f);if(p.q<.05)delete S.pantry[g.name];});}
const dropMedia=async ids=>{for(const i of ids){try{await media('readwrite',s=>s.delete(i));}catch(e){}if(urls[i]){URL.revokeObjectURL(urls[i]);delete urls[i];}}};
/* ===== 동작 ===== */
const tog=(a,v)=>{const i=a.indexOf(v);i<0?a.push(v):a.splice(i,1);};
const A={
 count(v){const [k,n]=v.split('|');S.opts[k]=Math.min(10,Math.max(k==='adults'?1:0,S.opts[k]+ +n));},
 spicy(v){S.opts.spicy=+v;},avoid(v){tog(S.opts.avoid,v);},like(v){tog(S.opts.likes,v);},staple(v){tog(S.staples,v);},
 urgent(v){S.pantry[v].urgent=!S.pantry[v].urgent;},pdel(v){delete S.pantry[v];},padd(v){addPantry(v);},
 meal(v){if(S.opts.meals.length===1&&S.opts.meals[0]===v)return toast('끼니는 하나 이상 골라 주세요.');tog(S.opts.meals,v);},
 side(){S.opts.side=!S.opts.side;},diff(v){S.opts.diff=+v;},period(v){S.opts.period=+v;},
 make(){planW=null;shopW=null;shopTab='sort';buildPlan(false);const miss=S.plan.days.some(d=>Object.values(d.m).some(e=>!e.r));toast(miss?'조건에 맞는 요리가 없는 끼니가 있어요. 조건을 조금 넓혀 보세요.':'식단이 나왔어요!');go('#/plan');return 1;},
 remake(){if(Object.keys(S.shop.ck).length&&!confirm('식단을 다시 짜면 장보기 표시가 지워져요. 계속할까요?'))return 1;buildPlan(true);toast('다시 짰어요.');},
 planw(v){planW=+v;},lock(v){const e=slot(v).e;e.lock=!e.lock;},swap(v){swapDlg(v);return 1;},
 choose(v){const s=slot(sw),r=rec(v);const side=s.k==='D'&&r.rice&&S.opts.side?(s.e.side||null):null;s.d.m[s.k]={r:v,lock:true,...(side?{side}:{})};dlg.close();toast(`${r.name}(으)로 바꿨어요.`);},
 skip(v){const s=slot(v);s.d.m[s.k]={r:null,skip:true};dlg.close();},noside(v){delete slot(v).e.side;dlg.close();},close(){dlg.close();return 1;},
 cooked(v){const s=slot(v);writeDlg(entryFrom(s.d.date>today()?today():s.d.date,s.k,rec(s.e.r)));dr.slot=v;return 1;},
 shoptab(v){shopTab=v;if(v==='list')scrollTo(0,0);},shopw(v){shopW=v==='all'?v:+v;},
 own(v){const i=v.lastIndexOf('|'),n=v.slice(0,i),t=v.slice(i+1);const x=shopView(curWeek()).find(y=>y.name===n);x.keys.forEach(k=>{S.shop.ov[k]=t;delete S.shop.ck[k];});},
 bought(){const l=shopView(curWeek()).filter(x=>x.buy>0&&x.ck);l.forEach(x=>{x.keys.forEach(k=>{delete S.shop.ck[k];if(S.shop.ov[k]==='buy')delete S.shop.ov[k];});if(isSeason(x.name)){if(!S.staples.includes(x.name))S.staples.push(x.name);return;}const p=S.pantry[x.name]=S.pantry[x.name]||{q:0,u:x.u};p.q+=packs(x).q;});toast(`${l.length}가지를 집 재료에 넣었어요. 이제 손질해 볼까요?`);},
 xdel(v){S.shop.extra=S.shop.extra.filter(x=>x.id!==v);},print(){window.print();return 1;},
 async share(){const w=curWeek(),l=shopView(w).filter(x=>x.buy>0&&!x.ck);const t=`장보기 (${w==='all'?'전체':weekName(w)})\n`+CATS.map(c=>{const g=l.filter(x=>info(x.name,x.u).cat===c);return g.length?`\n[${c}]\n`+g.map(x=>`- ${x.name} ${packs(x).label}`).join('\n')+'\n':'';}).join('')+(S.shop.extra.filter(x=>!x.ck).length?'\n[그 밖에]\n'+S.shop.extra.filter(x=>!x.ck).map(x=>'- '+x.name).join('\n'):'');
  if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({text:t});return 1;}catch(e){if(e.name==='AbortError')return 1;}}
  try{await navigator.clipboard.writeText(t);toast('장보기 목록을 복사했어요.');}catch(e){open('장보기 목록',`<textarea rows="14" readonly>${esc(t)}</textarea>`);}return 1;},
 rm(v){rq.m=v;},re(){rq.e=!rq.e;},serv(v){serv=Math.max(1,Math.min(50,serv+ +v));},
 play(v,el){if(location.protocol.startsWith('http')){el.outerHTML=`<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/${v}?autoplay=1" title="요리 영상" allow="autoplay; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>`;}else window.open('https://www.youtube.com/watch?v='+v,'_blank','noopener');return 1;},
 ldel(v){const [id,i]=v.split('|');S.links[id].splice(+i,1);},
 write(v){const r=v&&rec(v);let k='D',sl='';const d=S.plan?.days.find(x=>x.date===today());if(r&&d){const f=SORD.find(m=>d.m[m]&&d.m[m].r===v&&!d.m[m].done);if(f){k=f;sl=`${d.date}|${f}`;}}if(r&&!sl)k=r.meals.find(m=>SLOT[m])||'D';writeDlg(entryFrom(today(),k,r||null));dr.slot=sl;return 1;},
 cal(v){const l=S.diary.filter(e=>e.date===v);if(l.length){$('#e-'+l[0].id)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'center'});}else writeDlg(entryFrom(v>today()?today():v,'D',null));return 1;},
 edit(v){writeDlg(S.diary.find(e=>e.id===v));return 1;},dm(v){const [y,m]=dm.split('-').map(Number);const d=new Date(y,m-1+ +v,1);dm=iso(d).slice(0,7);},
 rate(v){dr.rate=dr.rate===+v?0:+v;$('#rate').innerHTML=stars();return 1;},mdel(v){dr.media=dr.media.filter(m=>m.id!==v);$('#thumbs').innerHTML=thumbs();hydrate($('#thumbs'));return 1;},
 ddel(v){if(!confirm('이 일기를 지울까요? 사진도 함께 지워지고 되돌릴 수 없어요.'))return 1;const e=S.diary.find(x=>x.id===v);S.diary=S.diary.filter(x=>x.id!==v);const ids=(e.media||[]).map(m=>m.id);dr.saved=true;dropMedia([...new Set([...ids,...dr.added])]);dlg.close();},
 cdel(v){if(!confirm('이 요리를 지울까요?'))return 1;S.custom=S.custom.filter(r=>r.id!==v);delete S.links[v];S.plan?.days.forEach(d=>SORD.forEach(k=>{const e=d.m[k];if(!e)return;if(e.side===v)delete e.side;if(e.r===v)d.m[k]={r:null};}));save();go('#/recipes');return 1;},
 addto(v){if(!S.plan){toast('먼저 식단을 짜 주세요.');go('#/setup/1');return 1;}const r=rec(v),l=S.plan.days.filter(d=>d.date>=today());if(!l.length){toast('지난 식단이에요. 새 식단을 짜 주세요.');return 1;}
  open(`${esc(r.name)} 식단에 넣기`,`<form class="stack" data-form="addto" data-v="${v}"><div class="cols" style="grid-template-columns:1fr 1fr;gap:10px"><label class="f">날짜<select name="d">${l.map(d=>`<option value="${d.date}">${md(d.date)} (${DAY[D(d.date).getDay()]})</option>`).join('')}</select></label><label class="f">끼니<select name="k">${SORD.map(k=>`<option value="${k}" ${r.meals.includes(k)?'selected':''}>${SLOT[k]}</option>`).join('')}</select></label></div><p class="muted">그 자리에 있던 요리는 이 요리로 바뀌어요.</p><button class="btn">넣기</button></form>`);return 1;},
 backup(){open('백업·복원',`<div class="stack"><p>식단, 레시피, 일기와 사진을 파일 하나로 내려받아요. 다른 기기로 옮길 때도 이 파일을 쓰면 돼요.</p>${btn('export','','백업 파일 받기')}<label class="btn pale" style="cursor:pointer">백업 파일로 복원<input type="file" accept=".json,application/json" data-ch="import" style="position:absolute;width:1px;height:1px;min-height:0;opacity:0"></label><p class="muted">복원하면 지금 이 브라우저의 기록은 파일 내용으로 바뀌어요.</p></div>`);return 1;},
 async export(){toast('백업 파일을 만들고 있어요.');const m={};for(const id of S.diary.flatMap(e=>(e.media||[]).map(x=>x.id))){const b=await media('readonly',s=>s.get(id));if(b)m[id]=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b);});}
  const parts=['{"app":"kimchi-diner","state":',JSON.stringify(S),',"media":{'];Object.keys(m).forEach((k,i)=>parts.push(`${i?',':''}${JSON.stringify(k)}:${JSON.stringify(m[k])}`));parts.push('}}');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(parts,{type:'application/json'}));a.download=`김치다이너_${today()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);return 1;}
};
function addPantry(n,u){n=n.trim();if(!n)return;if(isSeason(n)){if(!S.staples.includes(n))S.staples.push(n);return;}const i=info(n,u);if(!S.pantry[n])S.pantry[n]={q:i.pack||1,u:i.unit};}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled)return;if(b.tagName==='BUTTON')e.preventDefault();const r=await A[b.dataset.act]?.(b.dataset.v,b);if(r!==1){save();render();}});
document.addEventListener('change',async e=>{const t=e.target,k=t.dataset.ch,v=t.dataset.v;if(!k)return;
 if(k==='pq'){const q=Math.max(0,+t.value||0);if(q)S.pantry[v].q=q;else t.value=S.pantry[v].q;save();}
 if(k==='start'){if(t.value>=today())S.opts.start=t.value;save();render();}
 if(k==='ck'){const x=shopView(curWeek()).find(y=>y.name===v);(x.bk||x.keys).forEach(q=>{if(t.checked)S.shop.ck[q]=1;else delete S.shop.ck[q];});save();const y=scrollY;render();scrollTo(0,y);$(`[data-ch="ck"][data-v="${CSS.escape(v)}"]`)?.focus({preventScroll:true});}
 if(k==='xck'){S.shop.extra.find(x=>x.id===v).ck=t.checked;save();}
 if(k==='files'){const cur=dr;navigator.storage?.persist?.();for(const f of [...t.files]){const vid=f.type.startsWith('video/');if(!vid&&!f.type.startsWith('image/'))continue;if(vid&&f.size>2e8){toast('영상은 200MB까지 넣을 수 있어요.');continue;}try{const b=await shrink(f),id=uid();await media('readwrite',s=>s.put(b,id));if(cur!==dr||cur.saved||!dlg.open){dropMedia([id]);continue;}cur.media.push({id,t:vid?'vid':'img'});cur.added.push(id);}catch(err){toast('저장 공간이 부족해 파일을 넣지 못했어요.');}}t.value='';if(cur===dr&&$('#thumbs')){$('#thumbs').innerHTML=thumbs();hydrate($('#thumbs'));}}
 if(k==='import'&&t.files[0]){try{const j=JSON.parse(await t.files[0].text());if(j.app!=='kimchi-diner'||!j.state?.opts)throw 0;if(!confirm('지금 기록을 백업 파일 내용으로 바꿀까요?'))return;for(const id in j.media){const b=await (await fetch(j.media[id])).blob();await media('readwrite',s=>s.put(b,id));}S={...fresh(),...j.state};planW=shopW=null;save();dlg.close();render();toast('복원했어요.');}catch(err){toast('김치 다이너 백업 파일이 아니에요.');}}
});
document.addEventListener('input',e=>{const t=e.target,k=t.dataset.in;if(k==='rsearch'){rq.t=t.value;$('#rgrid').innerHTML=rgrid();}
 if(k==='calc'){calcQ[t.dataset.v]=t.value;$('#calc').innerHTML=calc(PREP.find(p=>p.id===t.dataset.v));}
 if(k==='ssearch'){const q=t.value.replace(/ /g,''),s=slot(sw);$('#pick').innerHTML=picks(recipes().filter(r=>q?r.name.replace(/ /g,'').includes(q):r.meals.includes(s.k)).slice(0,16));}});
document.addEventListener('submit',e=>{const f=e.target,k=f.dataset.form;if(!k)return;e.preventDefault();const g=n=>(f.elements[n]?.value||'').trim(),t=g('t');
 if(k==='avoidAdd'&&t&&!S.opts.avoid.includes(t))S.opts.avoid.push(t);if(k==='pantryAdd')addPantry(t);if(k==='extra'&&t)S.shop.extra.push({id:uid(),name:t});
 if(k==='link'){const u=goodUrl(t);if(!u)return toast('링크 주소를 다시 확인해 주세요.');(S.links[f.dataset.v]=S.links[f.dataset.v]||[]).unshift(u);toast(/instagram\.com\/share\//.test(u)?'저장했어요. 이 공유 링크는 버튼으로만 열려요. 화면에 바로 보이게 하려면 링크를 연 뒤 주소창의 /reel/ 또는 /p/ 주소를 넣어 주세요.':'레시피에 저장했어요.');}
 if(k==='addto'){const d=S.plan.days.find(x=>x.date===g('d')),m=g('k');d.m[m]={r:f.dataset.v,lock:true};if(!S.plan.meals.includes(m))S.plan.meals=SORD.filter(x=>x===m||S.plan.meals.includes(x));dlg.close();toast('식단에 넣었어요. 장보기에도 반영됐어요.');}
 if(k==='custom'){const ms=[...f.querySelectorAll('[name=m]:checked')].map(x=>x.value);if(!ms.length)return toast('언제 먹는 요리인지 하나 이상 골라 주세요.');const raw=g('url'),u=raw?goodUrl(raw):'';if(raw&&!u)return toast('링크 주소를 다시 확인해 주세요.');
  const ings=g('ings').split(/[\n,]/).map(s=>s.trim()).filter(Boolean).map(s=>{s=s.replace(/(\d+)\s*\/\s*(\d+)/,(_,a,b)=>+b?String(Math.round(a/b*100)/100):a).replace(/반\s*(?=[개모대봉캔통마줌장]\S*$)/,'0.5');const m=s.match(/^(.+?)\s*([\d.]+)\s*(kg|[^\d\s]*)$/i);if(!m)return {name:s.replace(/\s*(약간|조금)$/,''),qty:0,u:'약간'};let n=m[1].trim(),q=+m[2]||0,un=m[3];if(/^kg$/i.test(un)){q*=1000;un='g';}const c=ING[n];if(c&&c.cat!=='양념'){un=un||c.unit;if(un!==c.unit){if(un===c.plabel||un==='팩'||un==='봉지'){q*=c.pack;un=c.unit;}else n=`${n} (${un})`;}}return {name:n,qty:q,u:un||'개'};});
  const P=ings.map(x=>x.name).join(' ');const protein=/돼지|삼겹|햄/.test(P)?'돼지고기':/소고기/.test(P)?'소고기':/닭/.test(P)?'닭고기':/새우|오징어|바지락/.test(P)?'새우':/고등어|연어|참치/.test(P)?'생선':/두부/.test(P)?'두부':/계란/.test(P)?'계란':'채소';
  const map=[['두부','tofu'],['계란','egg'],['돼지|소고기|삼겹','meat'],['닭','chicken'],['새우','shrimp'],['면','noodle'],['버섯','mushroom'],['당근','carrot'],['감자','potato'],['양배추','cabbage'],['시금치','greens'],['토마토','tomato'],['대파','scallion'],['통깨|참기름','sesame']].filter(m=>new RegExp(m[0]).test(P)).map(m=>m[1]).slice(0,5);
  const id=f.dataset.v||'my-'+uid(),o={id,mine:true,name:g('name'),meals:ms,diff:+g('diff'),spicy:+g('spicy'),min:+g('min')||20,protein,rice:false,art:`P:${+g('spicy')===2?'#cf4a26':'#e9c07a'} ${map.join(' ')||'scallion'}`,ings,steps:g('steps').split('\n').map(s=>s.trim()).filter(Boolean),tip:''};
  const i=S.custom.findIndex(r=>r.id===id);i<0?S.custom.unshift(o):S.custom[i]=o;const rest=(S.links[id]||[]).slice(1);S.links[id]=[...(u?[u]:[]),...rest];save();toast('레시피 상자에 넣었어요.');return go('#/recipe/'+encodeURIComponent(id));}
 if(k==='diary'){const old=S.diary.find(x=>x.id===dr.id);const o={id:dr.id,rid:dr.rid,title:g('title'),date:g('date'),meal:g('meal'),serv:+g('serv')||1,rate:dr.rate,text:g('text'),media:dr.media};
  if(old){const keep=new Set(o.media.map(m=>m.id));dropMedia([...(old.media||[]).map(m=>m.id),...dr.added].filter(i=>!keep.has(i)));S.diary[S.diary.indexOf(old)]=o;}else{const keep=new Set(o.media.map(m=>m.id));dropMedia(dr.added.filter(i=>!keep.has(i)));S.diary.push(o);const r=rec(o.rid);if(r)consume(r,o.serv/2);const s=dr.slot&&slot(dr.slot);if(s?.e&&!s.e.done){s.e.done=true;const x=rec(s.e.side);if(x)consume(x,o.serv/2);}}
  dr.saved=true;dm=o.date.slice(0,7);save();dlg.close();toast('일기장에 남겼어요.');return go('#/diary');}
 save();render();if(['avoidAdd','pantryAdd','extra'].includes(k))$(`[data-form="${k}"] input`)?.focus({preventScroll:true});
});
dlg.addEventListener('close',()=>{if(dr&&!dr.saved&&dr.added.length)dropMedia(dr.added);dr=null;dlg.innerHTML='';});
dlg.addEventListener('click',e=>{if(e.target===dlg&&!dlg.querySelector('form'))dlg.close();});
window.addEventListener('hashchange',()=>{if(dlg.open)dlg.close();render();});
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue&&!dlg.open){S=JSON.parse(e.newValue);render();}});
render();
