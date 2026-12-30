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
const slots0=()=>({B:{who:'all',kinds:[],set:'one'},L:{who:'all',kinds:[],set:'one'},D:{who:'all',kinds:[],set:'side1'},S:{who:'all',kinds:[],set:'one'}});
const fresh=()=>({opts:{adults:2,kids:0,avoid:[],likes:[],spicy:2,kidSpicy:0,meals:['D'],diff:1,mix:1,period:7,when:{by:'all',dow:[],n:3},start:today(),budget:0,slots:slots0()},pantry:{},staples:[...BASIC],seasons:[],prices:{},plan:null,shop:{ov:{},ck:{},extra:[]},links:{},custom:[],diary:[]});
/* 예전 기록도 지금 모양으로 맞춰 읽기 */
function load(j){const f=fresh(),S={...f,...j,opts:{...f.opts,...j.opts},shop:{...f.shop,...j.shop}},o=S.opts;
 if(!j.opts?.slots){if(j.opts?.side===false)o.slots.D.set='one';o.likes=[...new Set(o.likes.map(n=>Object.keys(GROUP).find(g=>GROUP[g].includes(n))||n))];}
 S.seasons=(S.seasons||[]).filter(n=>!ING[n]);delete o.side;SORD.forEach(k=>o.slots[k]={...f.opts.slots[k],...o.slots[k]});
 for(const n in S.pantry){const p=S.pantry[n];S.pantry[n]=p?.urgent?{urgent:true}:{};}
 S.plan?.days?.forEach(d=>SORD.forEach(k=>{const e=d.m[k];if(e?.side){e.sides=[e.side];}if(e)delete e.side;}));return S;}
let S=fresh();
try{const j=JSON.parse(localStorage.getItem(KEY));if(j)S=load(j);}catch(e){}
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
const RMAP=Object.fromEntries(RECIPES.map(r=>[r.id,r]));const rec=id=>S.custom.find(r=>r.id===id)||RMAP[id];
const eaters=()=>S.opts.adults+S.opts.kids*.6;
const info=(n,u)=>ING[n]||(S.seasons.includes(n)?{name:n,cat:'양념',unit:'',pack:1,plabel:'1개',prep:'',avoid:[]}:0)||{name:n,cat:'기타',unit:u||'개',pack:0,plabel:'',prep:'',avoid:[]};
const isSeason=n=>info(n).cat==='양념';
const num=q=>{const v=Math.round(q*10)/10;return v.toLocaleString('ko-KR');};
function fmt(q,u){if(!u)return num(q);if(u==='g'||u==='ml'){if(q>=1000)return `${(Math.round(q/100)/10)}${u==='g'?'kg':'L'}`;return `${q<30?Math.round(q):Math.round(q/10)*10}${u}`;}
 if(u==='큰술'){const v=Math.round(q*2)/2||.5;return `${v}큰술`;}const v=q>=3?Math.round(q):Math.max(.25,Math.round(q*4)/4);const w=Math.floor(v),f={.25:'¼',.5:'½',.75:'¾'}[v-w]||'';return `${w||''}${f}${u}`;}
/* '돼지고기' 같은 묶음 이름과 실제 재료를 이어 줌 */
const same=(term,n)=>term===n||(GROUP[term]?GROUP[term].includes(n):!ING[term]&&term.length>1&&n.includes(term));
const homeKey=n=>S.pantry[n]?n:Object.keys(S.pantry).find(t=>same(t,n));
const KEEP=['쌀','김치'];
const blocked=r=>r.ings.some(g=>S.opts.avoid.some(a=>same(a,g.name)||info(g.name).avoid.includes(a)));
/* 끼니별 설정: 누가 먹는지, 음식 종류, 상차림 */
const WHO={all:'온 가족',kids:'아이만',adults:'어른만'};
const KIND={ko:'한식',bun:'분식',cn:'중식',jp:'일식',we:'양식',wo:'세계 요리',bread:'빵·토스트',yog:'요거트·오트밀',sweet:'디저트·음료'};
const KINDS={B:['ko','bread','yog','we'],L:['ko','bun','cn','jp','we','wo'],D:['ko','bun','cn','jp','we','wo'],S:['bread','bun','yog','sweet']};
const SETS={one:['한 가지만','한 그릇이나 한 접시로 간단히'],few12:['1~2가지','메인이나 국물 요리 하나, 날에 따라 반찬 하나 더'],few23:['2~3가지','메인이나 국물 요리 하나에 반찬 한두 가지'],side1:['메인 + 곁들임 1','반찬이나 요거트·샐러드 하나'],soup2:['국 + 반찬 2','밥, 국·찌개에 반찬 두 가지'],full:['국 + 메인 + 반찬 2','고기·생선 요리까지 넉넉하게']};
const SETOK={B:['one','few12','few23','side1','soup2'],L:['one','few12','few23','side1','soup2','full'],D:['one','few12','few23','side1','soup2','full'],S:['one','side1']};
const FEW={few12:1,few23:2}; // 가짓수로 고르는 상차림과 가장 적은 가짓수
const isKo=c=>c.set==='soup2'||c.set==='full';
const conf=k=>{const c=S.opts.slots[k];return {...c,who:S.opts.kids?c.who:'all'};};
const eatK=k=>{const w=conf(k).who;return (w==='kids'?0:S.opts.adults)+(w==='adults'?0:S.opts.kids*.6);};
const headK=k=>{const w=conf(k).who;return Math.max(1,(w==='kids'?0:S.opts.adults)+(w==='adults'?0:S.opts.kids));};
const spiceBase=k=>{const w=conf(k).who;return w==='kids'?S.opts.kidSpicy:w==='adults'||!S.opts.kids?S.opts.spicy:Math.min(S.opts.kidSpicy,S.opts.spicy);};
const spiceTop=k=>conf(k).who==='kids'?S.opts.kidSpicy:S.opts.spicy;
const forAdult=(r,k)=>S.opts.kids>0&&conf(k).who==='all'&&r.spicy>S.opts.kidSpicy; // 아이에겐 매운 요리는 어른 양만
const roleOf=r=>r.role||(r.meals.includes('X')?'side':/(국|찌개|탕)$/.test(r.name)?'soup':'main');
const kindsOf=r=>r.kinds||(r.kind?[r.kind]:null);
const kindOk=(r,ks)=>!ks.length||!kindsOf(r)||kindsOf(r).some(x=>ks.includes(x));
const atMeal=(r,k,loose)=>r.meals.includes(k)||(loose&&(k==='L'||k==='D')&&(r.meals.includes('L')||r.meals.includes('D')));
/* 자리마다 들어갈 수 있는 요리 */
function pool(k,role,lim){const c=conf(k);return recipes().filter(r=>{if(r.diff>S.opts.diff||r.spicy>lim||blocked(r))return false;const R=roleOf(r);
 if(role==='side')return R==='side'||(R==='main'&&r.meals.includes('X'));
 if(role==='light')return R==='light'&&(k==='B'||k==='S'?r.id!=='coleslaw':!['yogurt-cup','banana-milk'].includes(r.id));
 if(role==='soup')return R==='soup'&&atMeal(r,k,1);
 if(role==='main')return R==='main'&&(!kindsOf(r)||kindsOf(r).includes('ko'))&&atMeal(r,k,1);
 return R!=='side'&&atMeal(r,k,c.kinds.length)&&kindOk(r,c.kinds);});}
const firstRole=k=>({soup2:'soup',full:'main'})[conf(k).set]||'any';
const sideRole=r=>{const ks=r&&kindsOf(r);return ks&&!ks.includes('ko')&&ks.some(x=>['we','wo','bread','yog','sweet'].includes(x))?'light':'side';};
const dishesOf=e=>[e.r,...(e.sides||[])].filter(id=>id&&rec(id));
/* 식단 짜기: 좋아하는 재료, 남은 재료, 겹침을 점수로 */
function makePicker(thrift=0,ord){
 const left={};for(const n in S.pantry)left[n]=S.pantry[n].urgent?2:3;
 const soups=new Set();const last={},prot={},week={},dayIng={},uses={};const dup=(r,i)=>r.ings.filter(g=>!isSeason(g.name)&&!['쌀','대파','양파','계란'].includes(g.name)&&dayIng[i]?.has(g.name)).length;
 const scoreOf=(r,i,slot,day)=>{let s=Math.random()*3;const w=Math.floor(i/7);
  const gap=last[r.id]===undefined?99:i-last[r.id];s-=30*Math.exp(-gap/5)+(uses[r.id]||0)*3.5;
  s+=Math.min(5,S.opts.likes.filter(t=>r.ings.some(g=>same(t,g.name))).length*2.5);
  let p=0;r.ings.forEach(g=>{const k=homeKey(g.name);if(k&&left[k]>0&&!KEEP.includes(g.name))p+=S.pantry[k].urgent?(i<4?5:2):1.2;if(week[w]?.has(g.name))p+=.25;});s+=Math.min(9,p);
  s-=dup(r,i)*2.5;if(r.protein!=='채소'){if(day?.has(r.protein))s-=3;if(prot[i-1]?.has(r.protein))s-=1.5;}
  if(slot==='B')s-=r.min/12;else if(S.opts.diff>1&&r.diff===S.opts.diff)s+=1.2;if(r.mine)s+=2;if(r.fun)s+=[-5,0,5][S.opts.mix];if(thrift)s-=thrift*dishCost(r);return s;};
 const use=(r,i)=>{if(roleOf(r)==='soup')soups.add(ord?ord[i]:i);last[r.id]=i;uses[r.id]=(uses[r.id]||0)+1;(prot[i]=prot[i]||new Set()).add(r.protein);const w=Math.floor(i/7);week[w]=week[w]||new Set();const hit=new Set();
  r.ings.forEach(g=>{if(isSeason(g.name))return;week[w].add(g.name);(dayIng[i]=dayIng[i]||new Set()).add(g.name);const k=homeKey(g.name);if(k)hit.add(k);});hit.forEach(k=>left[k]--);};
 /* 가짓수 상차림의 국물 요리: 이틀 연달아 내지 않고 어느 7일을 봐도 세 번까지. 나흘째 없으면 조금 더 권함 */
 const soupOk=i=>{i=ord?ord[i]:i;if([i-1,i,i+1].some(x=>soups.has(x)))return false;for(let a=i-6;a<=i;a++){let n=0;for(let x=a;x<a+7;x++)if(soups.has(x))n++;if(n>2)return false;}return true;};
 const pick=(slot,i,role,lim,not=[])=>{let c=pool(slot,role,lim).filter(r=>!not.includes(r.id));if(!c.length)return null;let want=0;
  if(role==='any'&&FEW[conf(slot).set]){const dry=c.filter(r=>roleOf(r)!=='soup');if(!soupOk(i)){if(dry.length)c=dry;}else{const j=ord?ord[i]:i;if(j>2&&![1,2,3].some(x=>soups.has(j-x)))want=5;}}
  return c.map(r=>[scoreOf(r,i,slot,prot[i])+(want&&roleOf(r)==='soup'?want:0),r]).sort((a,b)=>b[0]-a[0])[0][1];};
 /* 한 끼 차리기. 온 가족 끼니에서 아이에게 매운 요리는 한 가지까지만, 다른 요리가 있을 때만 */
 const meal=(k,i)=>{const set=conf(k).set,base=spiceBase(k),top=spiceTop(k);let hot=top>base;const got=[];
  const add=(role,mayHot)=>{const r=pick(k,i,role,mayHot&&hot?top:base,got);if(!r)return null;if(r.spicy>base)hot=false;got.push(r.id);use(r,i);return r;};
  const first=add(firstRole(k),isKo({set}));if(!first)return {r:null};
  if(set==='side1')add(sideRole(first),true);
  if(FEW[set]){const min=FEW[set],one=roleOf(first)==='one'||sideRole(first)==='light';const n=min+(Math.random()<(one?(min>1?0:.3):thrift?.35:.6)?1:0);while(got.length<n&&add(sideRole(first),true));}
  if(set==='full')add('soup',true);
  if(isKo({set})){add('side',true);add('side',true);}
  return {r:got[0],...(got.length>1?{sides:got.slice(1)}:{})};};
 return {meal,use,scoreOf,prot,soups};
}
/* 기간 안에서 실제로 차리는 날. 요일로 고르거나, 1주에 몇 번인지 정하면 고르게 나눔 */
const whenBy=()=>S.opts.period>1?S.opts.when.by:'all';
const whenOk=()=>({all:true,dow:S.opts.when.dow.length>0,n:S.opts.when.n>0})[whenBy()];
function cookDays(){const {period,start,when}=S.opts,by=whenBy(),hit=new Set([...Array(when.n)].map((_,j)=>Math.floor(j*7/when.n)));
 return [...Array(period)].map((_,i)=>by==='all'||(by==='dow'?when.dow.includes(D(addDays(start,i)).getDay()):hit.has(i%7)));}
function draft(old,thrift){
 const o=S.opts,on=old?old.days.map(d=>!d.off):cookDays();let c=0;const ord=on.map(x=>x?c++:c); // 국물 요리 간격은 차리는 날끼리 셈
 const p=makePicker(thrift,ord);const days=[];const n=on.length;const start=old?old.start:o.start;
 const meals=old?old.meals:SORD.filter(m=>o.meals.includes(m));
 old?.days.forEach((d,i)=>meals.forEach(k=>{const e=d.m[k];if(e&&!e.skip&&(e.lock||e.done||d.date<today())&&dishesOf(e).some(id=>roleOf(rec(id))==='soup'))p.soups.add(ord[i]);}));
 for(let i=0;i<n;i++){const date=addDays(start,i),m={};
  meals.forEach(k=>{const e=old?.days[i].m[k];if(e&&(e.lock||e.done||e.skip||date<today())){m[k]=e;dishesOf(e).forEach(id=>p.use(rec(id),i));}});
  if(on[i])meals.forEach(k=>{if(!m[k])m[k]=p.meal(k,i);});
  days.push(on[i]?{date,m}:{date,m,off:true});}
 return {start,meals,days,made:today()};
}
function buildPlan(keep){
 const old=keep?S.plan:null,shop=old?{...S.shop,ck:{}}:{ov:{},ck:{},extra:S.shop.extra.filter(x=>!x.ck)};
 const budget=old?old.budget||0:S.opts.budget,paid=old?.paid||0;
 const P=budget?fit(old,shop,budget*1e4-paid-extraWon(shop)):draft(old,0);
 S.plan={...P,budget,paid};S.shop=shop;save();
}
/* ===== 예산 ===== */
const won=n=>(Math.round(n/100)*100).toLocaleString('ko-KR')+'원';
const priceOf=n=>S.prices[n]??PRICE[n]??null;
const wonOf=x=>{const p=priceOf(x.name);return p===null?null:p*Math.max(1,x.n);};
const extraWon=shop=>shop.extra.reduce((a,x)=>a+(x.won||0),0);
const dishCost=r=>r.ings.reduce((a,g)=>{const i=info(g.name);return a+(isSeason(g.name)||homeKey(g.name)||!i.pack?0:(priceOf(g.name)||0)*g.qty/i.pack);},0)/1000; // 2인분 천 원
function costOf(P,shop){let sum=0,season=0;const none=new Set();shopWeeks(P,shop).forEach(it=>{for(const n in it){const x=it[n];if(!x.buy)continue;const c=wonOf(x);if(c===null){none.add(n);continue;}sum+=c;if(isSeason(n))season+=c;}});return {sum,season,none:[...none]};}
/* 같은 요리 반복, 하루 안의 같은 고기, 좋아하는 재료를 천 원 단위 점수로 */
function dull(P){const at={},cnt={},cap=Math.max(2,Math.ceil(P.days.filter(d=>!d.off).length/4));let s=0;P.days.forEach((d,i)=>{const pr=new Set();P.meals.forEach(k=>{const e=d.m[k];if(!e)return;dishesOf(e).forEach(id=>{const r=rec(id);if(r.fun)s+=1-S.opts.mix;if(at[id]!==undefined)s+=4*Math.exp(-(i-at[id])/5)*(i===at[id]?3:1);at[id]=i;if((cnt[id]=(cnt[id]||0)+1)>cap)s+=8;
  if(!['채소','계란','두부','유제품'].includes(r.protein)){if(pr.has(r.protein))s+=2;pr.add(r.protein);}if(S.opts.likes.some(t=>r.ings.some(g=>same(t,g.name))))s-=1;});});});return s;}
const free=(d,k)=>{const e=d.m[k];return e&&e.r&&!e.lock&&!e.done&&!e.skip&&d.date>=today();};
const withDish=(e,n,id)=>n?{...e,sides:e.sides.map((x,i)=>i===n-1?id:x)}:{...e,r:id};
/* 이 자리에 대신 놓을 수 있는 요리: 역할과 매운맛 규칙을 지킴 */
function options(d,k,n,cache={}){const e=d.m[k],cur=rec(n?e.sides[n-1]:e.r),role=swRole({n,k,e}),lim=Math.max(spiceBase(k),cur.spicy),key=[k,role,lim].join();
 const l=cache[key]=cache[key]||pool(k,role,lim).map(r=>[dishCost(r),r]);const used=new Set(Object.values(d.m).flatMap(dishesOf));
 return l.filter(([,r])=>!used.has(r.id)&&(n||(conf(k).set!=='side1'&&!FEW[conf(k).set])||(sideRole(r)===sideRole(cur)&&(!FEW[conf(k).set]||(roleOf(r)==='soup')===(roleOf(cur)==='soup')))));}
/* 예산 맞춤: 몇 가지로 짜 본 뒤, 넘으면 한 접시씩 바꿔 가며 줄임 */
function fit(old,shop,target,ms=700){
 const J=P=>Math.max(0,costOf(P,shop).sum-target)/500+dull(P);
 let P=draft(old,0);if(costOf(P,shop).sum<=target)return P;let best=J(P);
 [.5,1.2,2.5].forEach(t=>{const q=draft(old,t),j=J(q);if(j<best){P=q;best=j;}});
 const spots=[];P.days.forEach((d,i)=>P.meals.forEach(k=>{if(free(d,k))dishesOf(d.m[k]).forEach((_,n)=>spots.push([i,k,n]));}));if(!spots.length)return P;
 const cache={},end=performance.now()+ms;let idle=0;
 while(idle<900&&performance.now()<end){const [i,k,n]=spots[Math.floor(Math.random()*spots.length)],d=P.days[i],e=d.m[k];if(n>(e.sides||[]).length){idle++;continue;}
  const cur=dishCost(rec(n?e.sides[n-1]:e.r)),all=options(d,k,n,cache),low=all.filter(x=>x[0]<cur),l=low.length&&Math.random()<.6?low:all;if(!l.length){idle++;continue;}
  d.m[k]=withDish(e,n,l[Math.floor(Math.random()*l.length)][1].id);const j=J(P);if(j<best-1e-6){best=j;idle=0;}else{d.m[k]=e;idle++;}}
 return P;
}
/* 이 조건의 보통 비용과 아꼈을 때 비용 (4단계 안내) */
let estC={};const estKey=()=>JSON.stringify([S.opts,S.pantry,S.staples,S.prices,S.custom.length]).replace(/"budget":[\d.]+,/,'');
function estimate(){const key=estKey();if(estC.key===key)return estC;const shop={ov:{},ck:{},extra:[]};let t=0;for(let i=0;i<4;i++)t+=costOf(draft(null,0),shop).sum;
 const usual=t/4,least=Math.min(usual,costOf(fit(null,shop,0,500),shop).sum);return estC={key,usual,least};}
function budInfo(){if(!whenOk())return '<p class="muted">차릴 날을 정하면 얼마쯤 드는지 알려 드려요.</p>';const cook=cookDays().filter(Boolean).length;const b=S.opts.budget*1e4,o=S.opts,ready=estC.key===estKey();if(!ready)setTimeout(()=>{if(!whenOk())return;estimate();const e=$('#bud');if(e)e.innerHTML=budInfo();},40);
 const heads=SORD.filter(k=>o.meals.includes(k)).reduce((a,k)=>a+headK(k),0)*cook;
 const per=b?`<p>${o.period>7?`1주에 약 <b>${won(b/(o.period/7))}</b>, `:''}${cook<o.period?'차리는 날 하루에':'하루에'} 약 <b>${won(b/cook)}</b>, 한 사람 한 끼에 약 <b>${won(b/heads)}</b>꼴이에요.</p>`:'';
 if(!ready)return per+'<p class="muted">이 조건이면 보통 얼마가 드는지 계산하고 있어요.</p>';const {usual,least}=estC;
 const say=!b?'':b>=usual?'<p><b>넉넉해요.</b> 먹고 싶은 대로 짜도 예산 안에 들어올 가능성이 커요.</p>':b>=least?'<p><b>아껴 짜면 맞출 수 있어요.</b> 저렴한 요리와 재료를 나눠 쓰는 요리를 골라 드려요.</p>':`<p class="warn"><b>이 조건에는 모자라요.</b> 아껴 짜도 약 ${won(least)}이 필요해요. <a href="#/setup/3">상차림을 줄이거나</a> 기간을 짧게 해 보세요.</p>`;
 return `${per}<p>이 조건이면 보통 약 <b>${won(usual)}</b>, 아껴 짜면 약 <b>${won(least)}</b>쯤 들어요.</p>${say}<p class="muted">마트 실시간 가격이 아니라 어림값이에요. 장보기에서 우리 동네 가격으로 고칠 수 있어요.</p>`;}
const money=()=>{const c=costOf(S.plan,S.shop),left=c.sum+extraWon(S.shop),paid=S.plan.paid||0,b=(S.plan.budget||0)*1e4;return {...c,left,paid,b,all:left+paid,over:b?left+paid-b:0};};
function budgetBar(){const m=money();const note=[m.season?`양념 ${won(m.season)} 포함`:'',m.none.length?`가격을 모르는 재료 ${m.none.length}가지는 뺐어요`:'','가격은 어림값이에요'].filter(Boolean).join(' · ');
 if(!m.b)return `<section class="bud noprint"><div><h2>예상 장보기 비용 약 ${won(m.all)}</h2><p class="muted">${m.paid?`쓴 돈 ${won(m.paid)} · `:''}${note}</p></div>${btn('budget','','예산 정하기','sm pale')}</section>`;
 const over=m.over>0,w=x=>Math.min(100,x/Math.max(m.b,m.all)*100).toFixed(1);
 return `<section class="bud noprint ${over?'over':''}"><div style="flex:1;min-width:min(100%,280px)"><h2>예산 ${won(m.b)} 중 약 ${won(m.all)}</h2><div class="bar3" role="img" aria-label="예산 ${won(m.b)}, 예상 ${won(m.all)}"><i style="width:${w(m.paid)}%"></i><i class="p" style="width:${w(m.left)}%"></i></div>
 <p>${over?`<b class="warn">예산보다 약 ${won(m.over)} 넘어요.</b> 저렴한 요리로 바꾸거나 <a href="#/setup/3">상차림을 줄여</a> 보세요.`:`약 <b>${won(-m.over)}</b> 남아요.`}</p><p class="muted">${m.paid?`쓴 돈 ${won(m.paid)}, 앞으로 ${won(m.left)} · `:''}${note}</p></div><div class="row">${over?btn('cheaper','','저렴한 요리 찾기','sm'):''}${btn('budget','','예산 고치기','sm pale')}</div></section>`;}
/* 비싼 요리부터 바꿔 봤을 때 줄어드는 금액 */
function savings(){const base=costOf(S.plan,S.shop).sum,spots=[],cache={};S.plan.days.forEach((d,i)=>S.plan.meals.forEach(k=>{if(free(d,k))dishesOf(d.m[k]).forEach((id,n)=>spots.push({i,d,k,n,id,c:dishCost(rec(id))}));}));
 const near=i=>new Set(S.plan.days.slice(Math.max(0,i-2),i+3).flatMap(d=>Object.values(d.m).flatMap(dishesOf)));
 return spots.sort((a,b)=>b.c-a.c).slice(0,14).map(x=>{const e=x.d.m[x.k],nr=near(x.i);let top=null;options(x.d,x.k,x.n,cache).filter(([c,r])=>c<x.c&&!nr.has(r.id)).sort((a,b)=>a[0]-b[0]).slice(0,7).forEach(([,r])=>{x.d.m[x.k]=withDish(e,x.n,r.id);const s=base-costOf(S.plan,S.shop).sum;if(!top||s>top.s)top={s,r};});x.d.m[x.k]=e;return {...x,...top};}).filter(x=>x.s>=500).sort((a,b)=>b.s-a.s).slice(0,6);}
function cheaperDlg(){const m=money(),l=savings();open('저렴한 요리 찾기',`<div class="stack"><p>${m.over>0?`예산보다 약 <b>${won(m.over)}</b> 넘어요.`:m.b?`이제 예산 안이에요. 약 <b>${won(-m.over)}</b> 남아요.`:''}</p><div>${l.map(x=>`<div class="li"><div><b>${esc(rec(x.id).name)} → ${esc(x.r.name)}</b><small>${md(x.d.date)} ${SLOT[x.k]} · 약 ${won(x.s)} 줄어요</small></div>${btn('cheap',[x.d.date,x.k,x.n,x.r.id].join('|'),'바꾸기','sm navy')}</div>`).join('')||'<p>더 저렴한 조합을 찾지 못했어요. 상차림을 줄이거나, 잠근 요리를 풀고 다시 짜 보세요.</p>'}</div><div class="row">${m.b?btn('refit','','예산에 맞춰 다시 짜기','sm pale'):''}</div></div>`);}
const weeksOf=(P=S.plan)=>P?Math.ceil(P.days.length/7):0;
/* 주차별 필요량. 집에 있는 재료는 이번 주(시작 전이면 첫 주)만 빼고, 쌀·김치는 내내 뺌. 두고 쓰는 재료는 앞 주에 산 묶음의 나머지를 이어 씀 */
function shopWeeks(P=S.plan,shop=S.shop){
 const out=[];if(!P)return out;const t=today(),now=Math.max(0,Math.floor(Math.round((D(t)-D(P.start))/864e5)/7)),left={},home={};const isHome=n=>home[n]??(home[n]=!!homeKey(n));const f0={};SORD.forEach(k=>f0[k]=eatK(k)/2);
 for(let w=0;w<weeksOf(P);w++){const need={};
  P.days.slice(w*7,w*7+7).forEach(d=>{if(d.date<t)return;SORD.forEach(k=>{const e=d.m[k];if(!e||e.done||e.skip)return;dishesOf(e).forEach((id,i)=>{const r=rec(id),f=forAdult(r,k)?S.opts.adults/2:f0[k];
   r.ings.forEach(g=>{if(i&&g.name==='쌀')return;const x=need[g.name]=need[g.name]||{need:0,u:ING[g.name]?.unit||g.u,for:new Set()};x.need+=isSeason(g.name)?0:g.qty*f;x.for.add(r.name);});});});});
  const it={};for(const n in need){const x=need[n],ov=shop.ov[w+':'+n],sea=isSeason(n);let have=0,buy=0,rest=false;
   if(sea){if(ov?ov==='have':S.staples.includes(n))have=1;else if(!ov&&left[n]){have=1;rest=true;}else{buy=1;left[n]=1;}}
   else if(ov?ov==='have':isHome(n)&&(w===now||KEEP.includes(n)))have=x.need;
   else{const pk=info(n).pack;have=ov?0:Math.min(left[n]||0,x.need);buy=x.need-have;if(have&&buy<pk*.08){buy=0;have=x.need;}rest=have>0;}
   const y={name:n,need:x.need,have,buy,u:x.u,rest,for:[...x.for]};y.n=buy?packs(y).n:0;
   if(!sea&&LASTS.has(n)&&!(have&&!rest))left[n]=buy?Math.max(0,packs(y).q-buy):Math.max(0,(left[n]||0)-x.need);
   it[n]=y;}
  for(const q in shop.rest||{}){const i=q.indexOf(":");if(+q.slice(0,i)===w)left[q.slice(i+1)]=shop.rest[q];} // 이미 산 묶음의 나머지
  out.push(it);}
 return out;
}
function shopView(w){const ws=shopWeeks();if(w!=='all')return Object.values(ws[w]||{}).map(x=>({...x,keys:[w+':'+x.name],ck:!!S.shop.ck[w+':'+x.name]}));
 const m={};ws.forEach((it,i)=>{for(const n in it){const x=it[n],y=m[n]=m[n]||{...x,need:0,have:0,buy:0,n:0,for:[],keys:[],bk:[]};y.need+=x.need;y.have+=x.have;y.buy=isSeason(n)?Math.max(y.buy,x.buy):y.buy+x.buy;y.n=isSeason(n)?Math.max(y.n,x.n):y.n+x.n;y.for.push(...x.for);y.keys.push(i+':'+n);if(x.buy)y.bk.push(i+':'+n);}});
 return Object.values(m).map(x=>({...x,for:[...new Set(x.for)],ck:x.bk.length>0&&x.bk.every(k=>S.shop.ck[k])}));}
const packLabel=(i,n)=>/^\d*$/.test(i.plabel)?n:(['개','마리','모','봉'].includes(i.plabel)?`${n}${i.plabel}`:n===1?i.plabel:/^1\D/.test(i.plabel)?i.plabel.replace(/^1/,n):`${i.plabel} × ${n}`);
function packs(x){const i=info(x.name,x.u);if(i.cat==='양념')return {n:1,label:i.plabel,q:1};if(!i.pack)return {n:0,label:fmt(x.buy,x.u),q:x.buy};const n=x.n||Math.max(1,Math.ceil((x.buy-i.pack*.08)/i.pack));return {n,label:packLabel(i,n),q:n*i.pack};}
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
 const d=S.plan.days.find(x=>x.date>=today()&&SORD.some(k=>x.m[k]));
 if(!d)return poster.replace('식단 짜러 가기</a>',()=>'다음 식단 짜기</a> '+btn('reset','','식단 초기화','pale'));
 const v=shopView(curWeek()).filter(x=>x.buy),c=v.filter(x=>x.ck).length;const last=[...S.diary].sort((a,b)=>b.date.localeCompare(a.date))[0];
 return `<div class="head"><div><h1>${d.date===today()?'오늘의 식탁':'다음 식탁'}</h1><p>${md(d.date)} ${DAY[D(d.date).getDay()]}요일, 어른 ${S.opts.adults}명${S.opts.kids?` 아이 ${S.opts.kids}명`:''} 상이에요.</p></div><div class="row"><a class="btn pale sm" style="white-space:nowrap" href="#/setup/1">새 식단 짜기</a>${btn('reset','','식단 초기화','pale sm')}</div></div>
 <div class="today"><section class="order"><h2>주문서</h2>${SORD.filter(k=>d.m[k]).map(k=>{const e=d.m[k],r=rec(e.r);if(!r)return `<div class="oline"><span></span><div><span class="muted">${SLOT[k]}</span><h3>${e.skip?'외식·쉬는 끼니':'비어 있어요'}</h3></div></div>`;
  return `<div class="oline ${e.done?'done':''}"><a href="#/recipe/${r.id}/${k}" tabindex="-1" aria-hidden="true">${dish(r)}</a><a href="#/recipe/${r.id}/${k}"><span class="muted">${SLOT[k]}${whoT(k)} · ${r.min}분</span><h3>${esc(r.name)}</h3>${dishesOf(e).length>1?`<span class="muted">${dishesOf(e).slice(1).map(id=>esc(rec(id).name)).join(' · ')}</span>`:''}</a>${e.done?'<span class="tag">완료</span>':btn('cooked',`${d.date}|${k}`,'다 했어요','sm navy')}</div>`;}).join('')}</section>
 <div class="stack"><section class="card stack"><h2>장보기</h2>${v.length?`<div class="bar2" role="img" aria-label="${v.length}개 중 ${c}개 담음"><i style="width:${c/v.length*100}%"></i></div><p>${v.length}개 중 ${c}개 담았어요.</p>`:'<p>이번 주에 살 것이 없어요.</p>'}<a class="btn sm" href="#/shop">장보기 목록 보기</a></section>
 <section class="card stack"><h2>요리일기</h2>${last?`<p>마지막 기록은 ${md(last.date)} <b>${esc(last.title)}</b>예요.</p>`:'<p>오늘 만든 요리를 첫 장에 남겨 보세요.</p>'}<a class="btn sm navy" href="#/diary">일기 펼치기</a></section>
 <section class="card stack"><h2>냉장고 정리</h2><p>${Object.keys(S.pantry).length?`집에 있는 재료 ${Object.keys(S.pantry).length}가지를 적어 뒀어요.`:'남은 재료를 적으면 살 것이 줄어들어요.'}</p><a class="btn sm pale" href="#/setup/2">집 재료 고치기</a></section></div></div>`;
};
const AVOID=['계란','유제품','밀가루','새우·조개·오징어','생선','돼지고기','소고기','닭고기'];
const treeAt={pantry:'채소',like:'채소'};
const custom=l=>l.filter(n=>!GROUP[n]);
/* 큰 분류를 누르면 아래에 작은 분류가 펼쳐짐 */
function tree(kind,list){const act=kind==='like'?'like':'padd',mine=custom(list),cats=[...Object.keys(TREE),...(mine.some(n=>kindOf(n)==='기타')?['기타']:[])],at=cats.includes(treeAt[kind])?treeAt[kind]:treeAt[kind]='채소',kids=Object.keys(TREE[at]||{}),own=mine.filter(n=>kindOf(n)===at);const all=kids.every(n=>list.includes(n));
 return `<div class="cats" role="group" aria-label="재료 분류">${cats.map(c=>{const n=Object.keys(TREE[c]||{}).filter(x=>list.includes(x)).length+mine.filter(x=>kindOf(x)===c).length;return `<button data-act="cat" data-v="${kind}|${c}" aria-expanded="${c===at}">${c}${n?` <i>${n}</i>`:''}</button>`;}).join('')}</div>
 <div class="sub"><div class="chips">${kind==='like'&&kids.length?`<button class="chip all" aria-pressed="${all}" data-act="likeall" data-v="${at}">${at} 모두</button>`:''}${kids.map(n=>chip(list.includes(n),act,n,n)).join('')}${own.map(n=>chip(1,act,n,esc(n))).join('')}</div></div>`;}
/* 넣은 재료가 있는 탭을 펼치고 어디에 들어갔는지 알려 줌 */
function showAt(kind,n){const c=kindOf(n);treeAt[kind]=c;toast(c==='기타'?`‘${n}’, 분류를 몰라서 기타 탭에 넣었어요.`:`‘${n}’, ${c} 탭에 넣었어요.`);}
const whoT=k=>S.opts.kids&&conf(k).who!=='all'?` · ${WHO[conf(k).who]}`:'';
const setT=(k,t)=>k==='B'&&FEW[t]?[SETS[t][0],t==='few12'?'요리 하나, 날에 따라 곁들임 하나 더':'요리 하나에 곁들임 한두 가지']:t==='side1'&&(k==='B'||k==='S')?['메인 + 곁들임 1','토스트에 요거트 한 컵처럼']:SETS[t];
const mealCount=k=>pool(k,firstRole(k),isKo(conf(k))?spiceTop(k):spiceBase(k)).length;
function mealSet(k){const c=conf(k),raw=S.opts.slots[k],n=mealCount(k);const sel=(f,v,t,on,s='')=>`<button class="chip" aria-pressed="${!!on}" data-act="mset" data-v="${k}|${f}|${v}">${t}${s}</button>`;
 return `<section class="card mset" aria-label="${SLOT[k]} 설정"><h2>${SLOT[k]}</h2>${S.opts.kids?`<div><b class="h">누가 먹나요?</b><div class="chips">${Object.keys(WHO).map(w=>sel('who',w,WHO[w],raw.who===w)).join('')}</div></div>`:''}
 <div><b class="h">상차림</b>${(()=>{const all=SETOK[k],few=all.some(t=>FEW[t]),box=l=>`<div class="opt sm">${l.map(t=>`<button data-act="mset" data-v="${k}|set|${t}" aria-pressed="${c.set===t}"><b>${setT(k,t)[0]}</b>${setT(k,t)[1]}</button>`).join('')}</div>`;if(!few)return box(all);const A=all.filter(t=>t==='one'||FEW[t]);return `<p class="muted">가짓수만 정하기 (밥은 빼고 세요)</p>${box(A)}${FEW[c.set]?'<p class="muted" style="margin-top:8px">국물 요리는 이틀 연달아 나오지 않고, 1주에 세 번까지만 나와요.</p>':''}<p class="muted" style="margin-top:16px">매일 같은 구성으로 차리기</p>${box(all.filter(t=>!A.includes(t)))}`;})()}</div>
 <div><b class="h">어떤 음식이 좋아요?</b>${isKo(c)?'<p class="muted">국과 반찬을 차리는 한식 상으로 짜요.</p>':`<div class="chips">${sel('kinds','','아무거나',!c.kinds.length)}${KINDS[k].map(x=>sel('kinds',x,KIND[x],c.kinds.includes(x))).join('')}</div>`}</div>
 <p class="${n<4?'warn':'muted'}">${n?`고를 수 있는 ${isKo(c)?(c.set==='full'?'메인 요리':'국·찌개'):'요리'} ${n}가지${n<4&&S.opts.period>=7?'예요. 같은 요리가 자주 나올 수 있어요.':''}`:'이 조건에 맞는 요리가 없어요. 종류나 난이도를 넓혀 보세요.'}</p></section>`;}
/* 기간 안에서 차릴 날 정하기 */
function whenText(){const w=S.opts.when,by=whenBy(),W=S.opts.period/7;if(by==='all')return '하루도 빠짐없이 매일 차려요.';
 if(!whenOk())return `<span class="warn">${by==='dow'?'차릴 요일을 하나 이상 골라 주세요.':'1부터 7 사이의 숫자를 적어 주세요.'}</span>`;
 const l=cookDays().map((x,i)=>x&&addDays(S.opts.start,i)).filter(Boolean),f=l.slice(0,l.length/W).map(d=>`${md(d)}(${DAY[D(d).getDay()]})`).join(', ');
 return `${W>1?`1주에 ${l.length/W}번씩 모두 <b>${l.length}일</b> 차려요. 첫 주는`:`모두 <b>${l.length}일</b> 차려요.`} ${f}${W>1?'이에요.':''}${by==='n'&&w.n<7?' 날짜는 고르게 나눠 잡아요.':''}`;}
const whenBox=()=>{const w=S.opts.when;return `<div class="when"><b class="h">어떤 날에 차릴까요?</b><div class="chips">${[['all','매일'],['dow','요일로 정하기'],['n','횟수로 정하기']].map(([v,t])=>chip(w.by===v,'when',v,t)).join('')}</div>
 ${w.by==='dow'?`<div class="dows" role="group" aria-label="차릴 요일">${[1,2,3,4,5,6,0].map(x=>`<label><input type="checkbox" data-ch="dow" data-v="${x}" ${w.dow.includes(x)?'checked':''}>${DAY[x]}</label>`).join('')}</div>`:w.by==='n'?`<div class="row times">${S.opts.period>7?'<b class="h">1주에</b>':''}<input type="number" min="1" max="7" step="1" inputmode="numeric" data-in="whenN" value="${w.n||''}" aria-label="1주에 차리는 횟수, 1부터 7"><b class="h">회</b></div>`:''}<p class="muted" id="whenT" aria-live="polite">${whenText()}</p></div>`;};
V.setup=(n='1')=>{n=+n||1;const o=S.opts;const names=['식구','재료','끼니·상차림','기간·예산'];
 const pr=`<ol class="prog">${names.map((t,i)=>`<li><a href="#/setup/${i+1}" class="${i+1===n?'on':i+1<n?'was':''}" ${i+1===n?'aria-current="step"':''}>${i+1}. ${t}</a></li>`).join('')}</ol>`;
 const stepper=(k,min)=>`<span class="step"><button data-act="count" data-v="${k}|-1" aria-label="줄이기" ${o[k]<=min?'disabled':''}>−</button><output>${o[k]}명</output><button data-act="count" data-v="${k}|1" aria-label="늘리기" ${o[k]>=10?'disabled':''}>+</button></span>`;
 let b='';
 if(n===1)b=`<section class="q"><h2>함께 먹는 식구</h2><p>아이는 어른 양의 60%로 계산해요.</p><div class="row" style="gap:30px"><div class="row"><b class="h">어른</b>${stepper('adults',1)}</div><div class="row"><b class="h">아이</b>${stepper('kids',0)}</div></div></section>
  <section class="q"><h2>매운맛은 어디까지?</h2><p>${o.kids?'온 가족 끼니는 아이가 먹을 수 있는 요리로 짜고, 반찬까지 차리는 날에는 어른용 매콤한 요리를 하나까지 섞어요.':'아이 식구를 더하면 아이 기준도 따로 고를 수 있어요.'}</p>${[['spicy','어른'],['kidSpicy','아이']].filter(x=>x[0]==='spicy'||o.kids).map(([k,t])=>`<div class="spice" role="group" aria-label="${t} 매운맛"><b class="h">${t}</b><div class="chips">${['안 매운 것만','살짝 매콤까지','매콤해도 좋아요'].map((x,i)=>chip(o[k]===i,k,i,x)).join('')}</div></div>`).join('')}</section>
  <section class="q"><h2>빼고 싶은 재료</h2><p>고른 재료가 들어간 요리는 식단에 나오지 않아요. 간장·소스 같은 양념 속 성분까지는 거르지 못하니, 알레르기가 있다면 포장 표시를 꼭 확인하세요.</p><div class="chips">${AVOID.map(a=>chip(o.avoid.includes(a),'avoid',a,a)).join('')}${o.avoid.filter(a=>!AVOID.includes(a)).map(a=>chip(1,'avoid',a,esc(a))).join('')}</div>${adder('avoidAdd','다른 재료 이름 (예: 오이)')}</section>`;
 if(n===2){const P=Object.keys(S.pantry);b=`<section class="q"><h2>집에 남아 있는 재료</h2><p>있는 것만 눌러 주세요. 이 재료부터 쓰도록 식단을 짜고, 이번 주 장보기에서 빼요.</p>${tree('pantry',P)}${adder('pantryAdd','다른 재료 넣기 (예: 가지)')}
  ${P.some(k=>!KEEP.includes(k))?`<div class="soon"><b class="h">이 중에 빨리 써야 하는 것이 있나요?</b><div class="chips">${P.filter(k=>!KEEP.includes(k)).map(k=>chip(S.pantry[k].urgent,'urgent',k,esc(k))).join('')}</div></div>`:''}</section>
  <section class="q"><h2>집에 있는 양념</h2><p>꺼진 양념은 필요할 때 장보기에 올라가요.</p><div class="chips">${[...Object.values(ING).filter(i=>i.cat==='양념').map(i=>i.name),...S.seasons].map(i=>chip(S.staples.includes(i),'staple',i,esc(i))).join('')}</div>${adder('stapleAdd','다른 양념 넣기 (예: 들기름)',1)}</section>
  <section class="q"><h2>좋아하는 재료</h2><p>고른 재료가 들어간 요리가 더 자주 나와요.</p>${tree('like',o.likes)}${adder('likeAdd','다른 재료 넣기 (예: 전복)')}</section>`;}
 if(n===3)b=`<section class="q"><h2>어떤 끼니를 차릴까요?</h2><p>하나 이상, 여러 개를 고를 수 있어요.</p><div class="opt">${[['B','아침','가볍고 빠르게'],['L','점심','든든한 한낮의 한 끼'],['D','저녁','모두 둘러앉는 시간'],['S','간식','오후의 달콤한 한 입']].map(([k,t,s])=>`<button data-act="meal" data-v="${k}" aria-pressed="${o.meals.includes(k)}"><b>${t}</b>${s}</button>`).join('')}</div></section>${SORD.filter(k=>o.meals.includes(k)).map(mealSet).join('')}
  <section class="q"><h2>요리 난이도</h2><p>고른 난이도까지의 요리가 나와요.</p><div class="opt">${[[1,'쉬워요','썰고 볶거나 끓이면 끝'],[2,'보통이에요','한두 단계 더 손이 가요'],[3,'도전할래요','주말에 솜씨 부리는 요리까지']].map(([k,t,s])=>`<button data-act="diff" data-v="${k}" aria-pressed="${o.diff===k}"><b>${t}</b>${s}</button>`).join('')}</div></section>
  <section class="q"><h2>새로운 요리를 얼마나 섞을까요?</h2><p>팟타이, 샥슈카, 고추장 버터치킨처럼 색다른 요리 ${RECIPES.filter(r=>r.fun).length}가지가 있어요.</p><div class="opt">${[[0,'익숙한 집밥','늘 먹던 요리 위주로'],[1,'골고루','집밥과 새로운 요리를 섞어서'],[2,'새로운 맛 많이','색다른 요리를 더 자주']].map(([k,t,s])=>`<button data-act="mix" data-v="${k}" aria-pressed="${o.mix===k}"><b>${t}</b>${s}</button>`).join('')}</div></section>`;
 if(n>=4){
  b=`<section class="q"><h2>얼마 동안의 식단인가요?</h2><p>2주가 넘으면 장보기를 주마다 나눠 드려요.</p><div class="opt">${[[1,'1일','오늘 하루만'],[7,'1주','장 한 번에 딱'],[14,'2주','장 두 번으로'],[28,'1달','4주, 28일']].map(([k,t,s])=>`<button data-act="period" data-v="${k}" aria-pressed="${o.period===k}"><b>${t}</b>${s}</button>`).join('')}</div>${o.period>1?whenBox():''}</section>
  <section class="q"><h2>시작하는 날</h2><input type="date" value="${o.start}" min="${today()}" data-ch="start" aria-label="시작하는 날" style="max-width:240px"></section>
  <section class="q"><h2>장보기 예산이 있나요?</h2><p>고른 기간 전체의 장보기 비용이에요. 이미 집에 있는 재료와 외식은 빼고 생각해 주세요.</p><div class="row"><span class="row" style="flex-wrap:nowrap"><input type="number" min="0" max="1000" step="any" inputmode="decimal" data-in="budget" value="${o.budget||''}" placeholder="20" aria-label="장보기 예산, 만 원" style="width:120px"><b class="h" style="white-space:nowrap">만 원</b></span><div class="chips">${[10,20,30,50].map(x=>chip(o.budget===x,'bud',x,x+'만')).join('')}${chip(!o.budget,'bud',0,'예산 없이')}</div></div><div id="bud" class="budinfo" aria-live="polite">${budInfo()}</div></section>
  <section class="card stack" style="gap:8px"><p>어른 ${o.adults}명${o.kids?`, 아이 ${o.kids}명`:''} · 난이도 ${DIFF[o.diff]}까지</p>${SORD.filter(m=>o.meals.includes(m)).map(m=>{const c=conf(m),n=mealCount(m);return `<p><b>${SLOT[m]}</b>${whoT(m)} · ${setT(m,c.set)[0]} · ${isKo(c)?'한식':c.kinds.map(x=>KIND[x]).join(', ')||'아무거나'}${n?'':' <span class="tag hot">맞는 요리 없음</span>'}</p>`;}).join('')}${S.plan?'<p><b>지금 있는 식단은 새 식단으로 바뀌어요.</b> 요리일기는 그대로 남아요.</p>':''}</section>`;}
 return `<div class="wiz">${pr}${b}<div class="row between" style="margin-top:26px">${n>1?`<a class="btn pale" href="#/setup/${n-1}">이전</a>`:'<span></span>'}${n<4?`<a class="btn" href="#/setup/${n+1}">다음</a>`:btn('make','','식단 차리기')}</div></div>`;
};
const adder=(k,ph,plain)=>`<form class="row" data-form="${k}" style="margin-top:14px;max-width:440px;flex-wrap:nowrap"><input type="text" name="t" maxlength="20" ${plain?'':'list="dl"'} placeholder="${ph}" aria-label="${ph}"><button class="btn sm navy" style="flex:none">넣기</button></form>${plain||(k==='likeAdd')?'':`<datalist id="dl">${[...new Set([...Object.keys(GROUP),...Object.keys(ING).filter(n=>!isSeason(n))])].map(n=>`<option value="${n}">`).join('')}</datalist>`}`;
let planW=null;
V.plan=()=>{if(!S.plan)return none('아직 짜 둔 식단이 없어요','네 가지만 고르면 바로 식단이 나와요.');
 const W=weeksOf();if(planW===null||planW>=W){const i=S.plan.days.findIndex(d=>d.date>=today());planW=Math.max(0,Math.floor(Math.max(0,i)/7));}
 return `<div class="head"><div><h1>우리 집 식단표</h1><p>자물쇠를 채운 요리는 다시 짜도 그대로 남아요.</p></div><div class="row">${btn('remake','','잠그지 않은 것 다시 짜기','pale sm')}<a class="btn sm" href="#/shop">장보기로 가기</a></div></div>${budgetBar()}
 ${W>1?`<div class="seg">${[...Array(W)].map((_,i)=>chip(planW===i,'planw',i,`${i+1}주차 ${weekName(i)}`)).join('')}</div>`:''}
 ${S.plan.days.slice(planW*7,planW*7+7).filter(d=>SORD.some(k=>d.m[k])).map(d=>`<section class="day"><div class="date ${d.date===today()?'now':''}"><b>${D(d.date).getDate()}</b><span>${D(d.date).getMonth()+1}월 ${DAY[D(d.date).getDay()]}요일</span></div><div class="meals">${SORD.filter(k=>d.m[k]).map(k=>mealCard(d,k)).join('')}</div></section>`).join('')}
 <div class="row" style="margin-top:22px"><a class="btn pale sm" href="#/setup/1">조건 바꿔 새로 짜기</a></div>`;};
function mealCard(d,k){const e=d.m[k],r=rec(e.r),v=`${d.date}|${k}`;
 if(!r)return `<article class="meal empty"><b class="h">${SLOT[k]}</b><p class="muted">${e.skip?'외식·쉬는 끼니':'조건에 맞는 요리가 없어요'}</p>${btn('swap',v+'|0','요리 고르기','sm pale')}</article>`;
 const y=VIDEOS[r.id],ds=dishesOf(e);const hot=x=>forAdult(x,k)?' <span class="tag hot">어른용</span>':'';
 return `<article class="meal ${e.done?'done':''}"><div class="m"><span>${SLOT[k]}${whoT(k)}</span><span>${ds.length>1?`${ds.length}가지`:`${r.min}분 · ${DIFF[r.diff]}`}</span></div><a href="#/recipe/${r.id}/${k}">${dish(r)}<h3>${esc(r.name)}${hot(r)}</h3></a>${ds.length>1?`<ul class="sides">${ds.slice(1).map(id=>{const x=rec(id);return `<li><a href="#/recipe/${id}/${k}">${dish(x)}<span>${esc(x.name)}${hot(x)}</span></a></li>`;}).join('')}</ul>`:''}
 <div class="acts"><a class="mini" href="${igTag(r.name+'레시피')}" target="_blank" rel="noopener" aria-label="인스타그램에서 ${esc(r.name)} 보기" title="인스타그램에서 보기">${icon('ig')}</a>${y?`<a class="mini" href="https://www.youtube.com/watch?v=${y.id}" target="_blank" rel="noopener" aria-label="유튜브에서 ${esc(r.name)} 보기" title="유튜브에서 보기">${icon('yt')}</a>`:''}<button class="mini" data-act="swap" data-v="${v}|0" aria-label="${SLOT[k]} 요리 바꾸기" title="다른 요리로 바꾸기">${icon('swap')}</button><button class="mini ${e.lock?'on':''}" data-act="lock" data-v="${v}" aria-pressed="${!!e.lock}" aria-label="${SLOT[k]} 잠그기" title="잠그기">${icon(e.lock?'lock':'unlock')}</button></div></article>`;}
const none=(t,s)=>`<div class="card stack" style="max-width:560px;margin:30px auto;justify-items:center;text-align:center;padding:40px 24px"><div style="width:150px">${dish(RECIPES.find(r=>r.id==='kimchi-jjigae'))}</div><h1 style="font-size:32px">${t}</h1><p>${s}</p><a class="btn" href="#/setup/1">식단 짜러 가기</a></div>`;
V.shop=()=>{if(!S.plan)return none('장볼 식단이 아직 없어요','식단을 먼저 짜면 살 재료를 모두 모아 드려요.');
 const w=curWeek(),W=weeksOf(),L=shopView(w);const by=(l)=>CATS.map(c=>[c,l.filter(x=>info(x.name,x.u).cat===c).sort((a,b)=>a.name.localeCompare(b.name,'ko'))]).filter(x=>x[1].length);
 const buy=L.filter(x=>x.buy>0),have=L.filter(x=>x.have>0||(x.buy===0));
 const amt=(q,x)=>isSeason(x.name)?'':fmt(q,x.u);
 let b;
 if(shopTab==='sort')b=`<div class="cols"><section class="card"><h2>사야 해요 <span class="muted">${buy.length}가지</span></h2>${by(buy).map(([c,l])=>`<h3 class="cat">${c}</h3>${l.map(x=>`<div class="li"><div><b>${esc(x.name)}</b> ${amt(x.buy,x)}<small>${wonOf(x)===null?'':`약 ${won(wonOf(x))} · `}${x.have>0&&!isSeason(x.name)?(w==='all'?'일부는 집에 있어요 · ':'앞 주에 남은 것과 합쳐서 · '):''}${esc(x.for.slice(0,3).join(', '))}${x.for.length>3?` 외 ${x.for.length-3}`:''}</small></div><button class="btn sm pale" data-act="own" data-v="${esc(x.name)}|have" aria-label="${esc(x.name)} 집에 있어요">집에 있어요</button></div>`).join('')}`).join('')||'<p style="margin-top:14px">살 것이 없어요. 냉장고가 든든하네요!</p>'}</section>
  <section class="card"><h2>집에 있어요 <span class="muted">${have.length}가지</span></h2><p class="muted" style="margin-top:6px">양이 모자라면 ‘사야 해요’를 눌러 주세요.</p>${by(have).map(([c,l])=>`<h3 class="cat">${c}</h3>${l.map(x=>`<div class="li"><div><b>${esc(x.name)}</b><small>${x.rest?'앞 주에 산 것을 이어 써요':isSeason(x.name)?'':`${fmt(x.need,x.u)} 필요해요`}</small></div><button class="btn sm pale" data-act="own" data-v="${esc(x.name)}|buy" aria-label="${esc(x.name)} 사야 해요">사야 해요</button></div>`).join('')}`).join('')||'<p style="margin-top:14px">아직 없어요. 왼쪽 목록에서 집에 있는 것을 옮겨 주세요.</p>'}</section></div><div class="row" style="justify-content:center;margin-top:28px">${btn('shoptab','list','장보기 리스트 만들기')}</div>`;
 else{const c=buy.filter(x=>x.ck).length+S.shop.extra.filter(x=>x.ck).length;b=`<section class="receipt"><div class="t"><h2>장보기 리스트</h2><p class="muted">${w==='all'?'전체 기간':weekName(w)} · ${buy.length+S.shop.extra.length}가지</p></div>${by(buy).map(([k,l])=>`<h3 class="cat">${k}</h3>${l.map(x=>{const p=packs(x),i=info(x.name,x.u);return `<label class="ck"><input type="checkbox" data-ch="ck" data-v="${esc(x.name)}" ${x.ck?'checked':''}><span class="n">${esc(x.name)}${isSeason(x.name)||!i.pack?'':`<small>필요한 양 ${fmt(x.buy,x.u)}</small>`}</span><span class="p">${p.label}<button class="won" data-act="price" data-v="${esc(x.name)}" aria-label="${esc(x.name)} 가격 고치기">${wonOf(x)===null?'가격 적기':won(wonOf(x))}</button></span>${i.prep?`<a class="g noprint" href="#/prep/${i.prep}">손질법</a>`:'<span class="g"></span>'}</label>`;}).join('')}`).join('')}
  ${S.shop.extra.length?`<h3 class="cat">직접 적은 것</h3>${S.shop.extra.map(x=>`<label class="ck"><input type="checkbox" data-ch="xck" data-v="${x.id}" ${x.ck?'checked':''}><span class="n">${esc(x.name)}</span><span class="p"><button class="won" data-act="price" data-v="x:${x.id}" aria-label="${esc(x.name)} 가격 적기">${x.won?won(x.won):'가격 적기'}</button></span><button class="mini noprint g" data-act="xdel" data-v="${x.id}" aria-label="${esc(x.name)} 지우기">${icon('x')}</button></label>`).join('')}`:''}
  ${(()=>{const s=l=>l.reduce((a,x)=>a+(wonOf(x)||0),0),ex=S.shop.extra,all=s(buy)+extraWon(S.shop),ck=s(buy.filter(x=>x.ck))+ex.reduce((a,x)=>a+(x.ck&&x.won||0),0);return `<div class="total"><div><span>예상 합계</span><b>${won(all)}</b></div>${ck?`<div><span>담은 것</span><b>${won(ck)}</b></div>`:''}<p class="muted noprint">가격을 누르면 실제 가격으로 고칠 수 있어요. 다음 식단에도 그 가격을 써요.</p></div>`;})()}
  <form class="row noprint" data-form="extra" style="margin-top:18px;flex-wrap:nowrap"><input type="text" name="t" placeholder="더 살 것 적기 (예: 주방세제)" aria-label="더 살 것"><button class="btn sm navy" style="flex:none">넣기</button></form>
  <div class="stack noprint" style="margin-top:22px;gap:10px">${c?btn('bought','',`담은 ${c}가지 집 재료로 옮기기`):'<p class="muted" style="text-align:center">담은 것에 표시하면 집 재료로 한 번에 옮길 수 있어요.</p>'}<div class="row" style="justify-content:center">${btn('share','','보내기·복사','pale sm')}${btn('print','','인쇄하기','pale sm')}</div></div></section>`;}
 return `<div class="head noprint"><div><h1>장보기</h1><p>지난 날짜와 이미 만든 요리의 재료는 빼고 계산했어요.</p></div><div class="chips">${chip(shopTab==='sort','shoptab','sort','재료 나누기')}${chip(shopTab==='list','shoptab','list','장보기 리스트')}</div></div>${W>1?`<div class="seg noprint">${[...Array(W)].map((_,i)=>chip(w===i,'shopw',i,`${i+1}주차 ${weekName(i)}`)).join('')}${chip(w==='all','shopw','all','전체')}</div>`:''}${budgetBar()}${b}`;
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
let rq={t:'',m:'',e:false,f:false,k:false};
V.recipes=(sub,id)=>{if(sub==='new'||sub==='edit')return recForm(id&&S.custom.find(r=>r.id===id));
 return `<div class="head"><div><h1>레시피 상자</h1><p>인스타에서 본 요리도 직접 넣으면 식단과 장보기에 함께 나와요.</p></div><a class="btn" href="#/recipes/new">${icon('plus')} 내 요리 넣기</a></div>
 <div class="row" style="margin-bottom:22px"><input type="search" data-in="rsearch" value="${esc(rq.t)}" placeholder="요리나 재료 이름" aria-label="요리나 재료 이름으로 찾기" style="max-width:280px"><div class="chips">${[['','전체'],['B','아침'],['L','점심'],['D','저녁'],['S','간식'],['X','반찬'],['Y','곁들임'],['국','국·찌개']].map(([k,t])=>chip(rq.m===k,'rm',k,t)).join('')}${chip(rq.k,'rk','','아이와 함께')}${chip(rq.f,'rf','','색다른 요리')}${chip(rq.e,'re','','저장한 릴스 있는 것')}</div></div><div class="grid" id="rgrid">${rgrid()}</div>
 <section style="margin-top:52px"><h2>구경하기 좋은 인스타 요리 계정</h2><p class="muted" style="margin:6px 0 16px">마음에 드는 릴스를 찾으면 링크를 복사해 레시피에 붙여 넣으세요.</p><div class="grid">${IG_ACCOUNTS.map(a=>`<a class="tile" href="https://www.instagram.com/${a.handle}/" target="_blank" rel="noopener"><h3>${icon('ig')} ${esc(a.name)}</h3><p class="muted">@${a.handle}</p><p style="font-size:15px;margin-top:6px">${esc(a.about)}</p></a>`).join('')}</div></section>`;};
function rgrid(){const t=rq.t.trim();const l=recipes().filter(r=>(!rq.m||(rq.m==='국'?roleOf(r)==='soup':r.meals.includes(rq.m)))&&(!rq.f||r.fun)&&(!rq.k||r.kid)&&(!rq.e||(S.links[r.id]||[]).length)&&(!t||r.name.replace(/ /g,'').includes(t.replace(/ /g,''))||r.ings.some(g=>g.name.includes(t))));
 return l.map(r=>`<a class="tile" href="#/recipe/${r.id}">${dish(r)}<h3>${esc(r.name)}</h3><span class="muted">${r.min}분 · ${DIFF[r.diff]}</span> ${r.spicy===2?'<span class="tag hot">매콤</span>':''}${r.kid?'<span class="tag">아이와 함께</span>':''}${r.fun?'<span class="tag y">색다른 요리</span>':''}${r.mine?'<span class="tag y">내 요리</span>':''}${(S.links[r.id]||[]).length?' <span class="tag">릴스</span>':''}</a>`).join('')||`<p style="grid-column:1/-1">찾는 요리가 없어요. <a href="#/recipes/new">직접 넣어 보세요.</a></p>`;}
let serv=null,servFor='';
V.recipe=(id,mk)=>{const r=rec(id);if(!r)return '<p>없는 레시피예요. <a href="#/recipes">레시피 상자로 가기</a></p>';
 if(servFor!==id+mk){servFor=id+mk;serv=Math.max(1,Math.round(!SLOT[mk]?eaters():forAdult(r,mk)?S.opts.adults:eatK(mk)));}const y=VIDEOS[r.id],links=S.links[id]||[];const tag=r.name.replace(/ /g,'');
 return `<div class="rec"><aside>${dish(r)}<section class="card"><div class="row between" style="margin-bottom:10px"><h2>재료</h2><span class="step"><button data-act="serv" data-v="-1" aria-label="인분 줄이기" ${serv<=1?'disabled':''}>−</button><output>${serv}인분</output><button data-act="serv" data-v="1" aria-label="인분 늘리기">+</button></span></div>${r.ings.map(g=>`<div class="li" style="padding:6px 0"><span>${ING[g.name]?.prep?`<a href="#/prep/${ING[g.name].prep}">${g.name}</a>`:esc(g.name)}${(isSeason(g.name)?S.staples.includes(g.name):!!homeKey(g.name))?' <span class="tag">있음</span>':''}</span><b>${g.qty?fmt(g.qty*serv/2,g.u):esc(g.u)}</b></div>`).join('')}</section></aside>
 <div class="stack" style="gap:34px"><div><div class="row" style="margin-bottom:12px">${r.meals.map(m=>`<span class="tag">${SLOT[m]||{X:'반찬',Y:'곁들임'}[m]}</span>`).join('')}<span class="tag y">${r.min}분</span><span class="tag y">${DIFF[r.diff]}</span><span class="tag ${r.spicy===2?'hot':'y'}">${SPICY[r.spicy]}</span></div><h1>${esc(r.name)}</h1><div class="row" style="margin-top:18px">${btn('write',id,'다 만들었어요, 일기 쓰기')}${btn('addto',id,'식단에 넣기','pale')}${r.mine?`<a class="btn pale" href="#/recipes/edit/${id}">고치기</a>`:''}</div></div>
 <section class="stack"><h2>인스타그램에서 보고 따라 하기</h2><div class="row"><a class="btn sm" target="_blank" rel="noopener" href="${igTag(tag+'레시피')}">${icon('ig')} #${esc(tag)}레시피</a><a class="btn sm pale" target="_blank" rel="noopener" href="${igTag(tag)}">#${esc(tag)}</a></div>
 ${links.length?`<div class="reels">${links.map((u,i)=>{const c=igCode(u),t=ytId(u);return `<div class="reel">${c?`<iframe src="https://www.instagram.com/p/${c}/embed/" loading="lazy" title="저장한 인스타그램 게시물" allowfullscreen></iframe>`:t?video({id:t,title:'저장한 유튜브 영상'}):''}<div class="row between"><a href="${esc(u)}" target="_blank" rel="noopener">${/instagram\.com/.test(u)?'인스타그램에서 열기':t?'유튜브에서 열기':'링크 열기'}</a><button class="mini" data-act="ldel" data-v="${id}|${i}" aria-label="저장한 링크 지우기">${icon('x')}</button></div></div>`;}).join('')}</div>`:''}
 <form data-form="link" data-v="${id}"><label class="f">마음에 드는 릴스 저장하기<span class="row" style="flex-wrap:nowrap"><input type="url" name="t" placeholder="인스타·유튜브 링크 붙여 넣기"><button class="btn sm navy" style="flex:none">저장</button></span></label></form></section>
 ${r.kid?`<section class="card stack" style="gap:8px"><h2>아이가 할 일</h2><p>${esc(r.kid)}</p><p class="muted">칼과 불, 뜨거운 그릇은 어른이 맡아 주세요.</p></section>`:''}
 ${r.steps.length?`<section><h2 style="margin-bottom:12px">만드는 순서</h2><ol class="steps">${r.steps.map(s=>`<li><label class="stp"><span>${esc(s)}</span><input type="checkbox" aria-label="이 순서 완료"></label></li>`).join('')}</ol></section>`:''}
 ${r.tip?`<p class="tip"><b>한 끗 비결</b>${esc(r.tip)}</p>`:''}${y?`<section class="stack"><h2>유튜브 영상</h2>${video(y)}<p class="muted">영상과 이 레시피의 분량은 조금 다를 수 있어요.</p></section>`:`<section><a class="btn sm pale" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${encodeURIComponent(r.name+' 레시피')}">${icon('yt')} 유튜브에서 찾아보기</a></section>`}</div></div>`;};
function recForm(r){return `<div class="wiz"><div class="head"><div><h1>${r?'내 요리 고치기':'내 요리 넣기'}</h1><p>재료는 2인분 기준으로 적어 주세요. 장보기 목록까지 자동으로 이어져요.</p></div></div><form class="card stack" data-form="custom" data-v="${r?r.id:''}">
 <label class="f">요리 이름<input type="text" name="name" required maxlength="40" value="${esc(r?.name)}"></label><label class="f">인스타·유튜브 링크<input type="url" name="url" placeholder="https://www.instagram.com/reel/..." value="${esc(r?(S.links[r.id]||[])[0]||'':'')}"></label>
 <fieldset style="border:0;padding:0;margin:0"><legend class="h" style="margin-bottom:8px">언제 먹는 요리인가요?</legend><div class="row">${[['B','아침'],['L','점심'],['D','저녁'],['S','간식'],['X','반찬']].map(([k,t])=>`<label class="row" style="gap:6px"><input type="checkbox" name="m" value="${k}" ${(r?r.meals:['D']).includes(k)?'checked':''} style="width:22px;height:22px;accent-color:var(--red)">${t}</label>`).join('')}</div></fieldset>
 <label class="f">음식 종류<select name="kind">${Object.keys(KIND).map(k=>`<option value="${k}" ${(r?.kind||'ko')===k?'selected':''}>${KIND[k]}</option>`).join('')}</select></label>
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
const slot=v=>{const [d,k,n]=v.split('|');const x=S.plan?.days.find(y=>y.date===d);return x&&{d:x,k,n:+n||0,e:x.m[k],i:S.plan.days.indexOf(x)};};
let sw='';
/* 끼니 안의 몇 번째 요리를 바꾸는지: n=0 첫 요리, 그다음은 곁들임. 마지막 다음 번호는 '더하기' */
const swRole=s=>{const cur=s.n?rec(s.e.sides?.[s.n-1]):null;if(!s.n)return firstRole(s.k);if(!cur)return sideRole(rec(s.e.r));const R=roleOf(cur);return R==='soup'||R==='light'?R:'side';};
function swapDlg(v){sw=v;const s=slot(v),p=makePicker(),ds=dishesOf(s.e),base=v.split('|').slice(0,2).join('|');S.plan.days.forEach((d,i)=>{if(Math.abs(i-s.i)<5)SORD.forEach(k=>{if(d.m[k])dishesOf(d.m[k]).forEach(id=>p.use(rec(id),Math.min(i,s.i)));});});
 const c=pool(s.k,swRole(s),spiceTop(s.k)).filter(r=>!ds.includes(r.id)).map(r=>[p.scoreOf(r,s.i,s.k),r]).sort((a,b)=>b[0]-a[0]).slice(0,12).map(x=>x[1]);
 open(`${md(s.d.date)} ${SLOT[s.k]} ${ds[s.n]||!ds.length?'바꾸기':'한 가지 더하기'}`,`<div class="stack">${ds.length?`<div class="chips" role="group" aria-label="바꿀 요리">${ds.map((id,i)=>chip(i===s.n,'swap',base+'|'+i,esc(rec(id).name))).join('')}${ds.length<5?chip(s.n===ds.length,'swap',base+'|'+ds.length,'+ 하나 더'):''}</div>`:''}<input type="search" data-in="ssearch" placeholder="전체 요리에서 찾기" aria-label="전체 요리에서 찾기"><div class="pick" id="pick">${picks(c)}</div><div class="row between">${btn('skip',v,'외식·쉬는 끼니로 두기','pale sm')}${s.n&&ds[s.n]?btn('noside',v,'이 요리 빼기','pale sm'):''}</div></div>`);}
const picks=l=>l.map(r=>`<button data-act="choose" data-v="${r.id}">${dish(r)}<b>${esc(r.name)}</b><span class="muted">${r.min}분</span></button>`).join('')||'<p style="grid-column:1/-1">맞는 요리가 없어요.</p>';
let dr=null; // 쓰는 중인 일기
function writeDlg(e){dr={media:[],rate:0,isNew:!e.id,added:[],...e,id:e.id||uid()};dr.media=[...(dr.media||[])];
 open(e.id?'일기 고치기':'일기 쓰기',`<form class="stack" data-form="diary"><label class="f">요리 이름<input type="text" name="title" required maxlength="40" value="${esc(dr.title)}"></label><div class="cols" style="grid-template-columns:repeat(3,1fr);gap:10px"><label class="f">날짜<input type="date" name="date" required value="${dr.date}"></label><label class="f">끼니<select name="meal">${SORD.map(k=>`<option value="${k}" ${dr.meal===k?'selected':''}>${SLOT[k]}</option>`).join('')}</select></label><label class="f">몇 인분<input type="number" name="serv" min="1" max="50" step="1" value="${dr.serv}"></label></div>
 <div><b class="h">맛은 어땠나요?</b><div class="rate" id="rate">${stars()}</div></div><div class="stack" style="gap:10px"><b class="h">사진과 영상</b><div class="thumbs" id="thumbs">${thumbs()}</div><label class="btn pale sm" style="justify-self:start;cursor:pointer">${icon('cam')} 사진·영상 고르기<input type="file" accept="image/*,video/*" multiple data-ch="files" style="position:absolute;width:1px;height:1px;min-height:0;opacity:0"></label></div>
 <label class="f">한 줄 이야기<textarea name="text" placeholder="간이 딱 맞았다. 다음엔 양파를 더 넣어 볼 것.">${esc(dr.text)}</textarea></label><div class="row between"><button class="btn">일기장에 남기기</button>${e.id?btn('ddel',e.id,'지우기','pale sm'):''}</div></form>`);}
const stars=()=>[1,2,3,4,5].map(i=>`<button type="button" class="${i<=dr.rate?'on':''}" data-act="rate" data-v="${i}" aria-label="별 ${i}개" aria-pressed="${dr.rate===i}">★</button>`).join('');
const thumbs=()=>dr.media.map(m=>`<div>${mtag(m)}<button type="button" data-act="mdel" data-v="${m.id}" aria-label="빼기">${icon('x')}</button></div>`).join('');
const entryFrom=(date,k,r)=>({title:r?r.name:'',rid:r?.id,date,meal:k,serv:headK(k),slot:r?`${date}|${k}`:''});
const dropMedia=async ids=>{for(const i of ids){try{await media('readwrite',s=>s.delete(i));}catch(e){}if(urls[i]){URL.revokeObjectURL(urls[i]);delete urls[i];}}};
/* ===== 동작 ===== */
const tog=(a,v)=>{const i=a.indexOf(v);i<0?a.push(v):a.splice(i,1);};
const A={
 count(v){const [k,n]=v.split('|');S.opts[k]=Math.min(10,Math.max(k==='adults'?1:0,S.opts[k]+ +n));},
 spicy(v){S.opts.spicy=+v;},kidSpicy(v){S.opts.kidSpicy=+v;},cat(v){const [k,c]=v.split('|');treeAt[k]=c;},
 likeall(c){const l=Object.keys(TREE[c]),on=l.every(n=>S.opts.likes.includes(n));S.opts.likes=S.opts.likes.filter(n=>!l.includes(n));if(!on)S.opts.likes.push(...l);},
 mset(v){const [k,f,x]=v.split('|'),c=S.opts.slots[k];if(f!=='kinds')c[f]=x;else if(!x)c.kinds=[];else tog(c.kinds,x);},avoid(v){tog(S.opts.avoid,v);},like(v){tog(S.opts.likes,v);},staple(v){tog(S.staples,v);},
 urgent(v){S.pantry[v].urgent=!S.pantry[v].urgent;},padd(v){if(S.pantry[v])delete S.pantry[v];else addPantry(v);},
 meal(v){if(S.opts.meals.length===1&&S.opts.meals[0]===v)return toast('끼니는 하나 이상 골라 주세요.');tog(S.opts.meals,v);},
 diff(v){S.opts.diff=+v;},mix(v){S.opts.mix=+v;},period(v){S.opts.period=+v;},when(v){S.opts.when.by=v;},
 bud(v){S.opts.budget=+v;},budget(){const b=S.plan.budget||'';open('예산 고치기',`<form class="stack" data-form="budget"><label class="f">이 식단의 장보기 예산 (만 원)<input type="number" name="b" min="0" max="1000" step="any" inputmode="decimal" value="${b}" placeholder="비우면 예산 없이"></label><label class="f">지금까지 쓴 돈 (원)<input type="number" name="p" min="0" step="any" inputmode="numeric" value="${Math.round(S.plan.paid||0)}"></label><p class="muted">산 것을 집 재료로 옮기면 쓴 돈이 저절로 쌓여요. 영수증과 다르면 고쳐 주세요.</p><button class="btn">저장하기</button></form>`);return 1;},
 cheaper(){cheaperDlg();return 1;},cheap(v){const [d,k,n,id]=v.split('|'),s=slot([d,k,n].join('|'));s.d.m[k]=withDish(s.e,s.n,id);save();render();cheaperDlg();return 1;},refit(){dlg.close();return A.remake();},
 price(v){const x=v.startsWith('x:')&&S.shop.extra.find(e=>e.id===v.slice(2)),i=x?null:info(v),cur=x?x.won:priceOf(v);open('가격 고치기',`<form class="stack" data-form="price" data-v="${esc(v)}"><label class="f">${esc(x?x.name:v)}${!x&&i.pack&&packLabel(i,1)!==1?` ${packLabel(i,1)}${/\d(kg|g|ml)/.test(i.plabel)||!['g','ml'].includes(i.unit)||i.cat==='양념'?'':` (${fmt(i.pack,i.unit)})`}`:''} 가격 (원)<input type="number" name="w" min="0" step="any" inputmode="numeric" value="${cur??''}" required></label><div class="row between"><button class="btn">저장하기</button>${!x&&S.prices[v]!==undefined&&PRICE[v]?btn('pricedef',v,`어림값 ${won(PRICE[v])}으로`,'pale sm'):''}</div></form>`);return 1;},pricedef(v){delete S.prices[v];dlg.close();},
 reset(){open('식단을 초기화할까요?',`<div class="stack"><p>${md(S.plan.days[0].date)}부터 ${md(S.plan.days.at(-1).date)}까지의 식단과 장보기 표시, 쓴 돈이 지워져요. 되돌릴 수 없어요.</p><p class="muted">식구 수와 입맛 설정, 집에 있는 재료, 고친 가격, 내 레시피와 요리일기는 그대로 남아요.</p><div class="row">${btn('resetok','','초기화하기')}${btn('close','','그대로 두기','pale')}</div></div>`);return 1;},
 resetok(){S.plan=null;S.shop={ov:{},ck:{},extra:S.shop.extra.filter(x=>!x.ck)};planW=shopW=null;dlg.close();scrollTo(0,0);toast('식단을 비웠어요. 새로 짜 볼까요?');},
 make(){if(!whenOk()){toast(S.opts.when.by==='dow'?'차릴 요일을 하나 이상 골라 주세요.':'1주에 몇 번 차릴지 1부터 7 사이로 적어 주세요.');$('.when input')?.focus();return 1;}planW=null;shopW=null;shopTab='sort';buildPlan(false);const miss=S.plan.days.some(d=>Object.values(d.m).some(e=>!e.r));const over=money().over;toast(miss?'조건에 맞는 요리가 없는 끼니가 있어요. 조건을 조금 넓혀 보세요.':over>0?`가장 아껴 짰지만 예산보다 약 ${won(over)} 넘어요.`:S.plan.budget?'예산에 맞춰 식단을 짰어요!':'식단이 나왔어요!');go('#/plan');return 1;},
 remake(){if(Object.keys(S.shop.ck).length&&!confirm('식단을 다시 짜면 장보기 표시가 지워져요. 계속할까요?'))return 1;buildPlan(true);toast('다시 짰어요.');},
 planw(v){planW=+v;},lock(v){const e=slot(v).e;e.lock=!e.lock;},swap(v){swapDlg(v);return 1;},
 choose(v){const s=slot(sw),r=rec(v),l=[...(s.e.sides||[])],more=s.n>l.length;if(s.n)l[s.n-1]=v;s.d.m[s.k]={r:s.n?s.e.r:v,lock:true,...(l.length?{sides:l}:{})};dlg.close();toast(more?`${r.name}도 함께 차려요.`:`${r.name}(으)로 바꿨어요.`);},
 skip(v){const s=slot(v);s.d.m[s.k]={r:null,skip:true};dlg.close();},noside(v){const s=slot(v);s.e.sides.splice(s.n-1,1);if(!s.e.sides.length)delete s.e.sides;s.e.lock=true;dlg.close();},close(){dlg.close();return 1;},
 cooked(v){const s=slot(v);writeDlg(entryFrom(s.d.date>today()?today():s.d.date,s.k,rec(s.e.r)));dr.slot=v;return 1;},
 shoptab(v){shopTab=v;if(v==='list')scrollTo(0,0);},shopw(v){shopW=v==='all'?v:+v;},
 own(v){const i=v.lastIndexOf('|'),n=v.slice(0,i),t=v.slice(i+1);const x=shopView(curWeek()).find(y=>y.name===n);x.keys.forEach(k=>{S.shop.ov[k]=t;delete S.shop.ck[k];});},
 bought(){const l=shopView(curWeek()).filter(x=>x.buy>0&&x.ck),cw=curWeek();S.shop.rest=S.shop.rest||{};S.plan.paid=(S.plan.paid||0)+l.reduce((a,x)=>a+(wonOf(x)||0),0);l.forEach(x=>{if(cw!=='all'&&LASTS.has(x.name))S.shop.rest[cw+':'+x.name]=Math.max(0,packs(x).q-x.buy);x.keys.forEach(k=>{delete S.shop.ck[k];if(S.shop.ov[k]==='buy')delete S.shop.ov[k];});if(isSeason(x.name)){if(!S.staples.includes(x.name))S.staples.push(x.name);return;}x.keys.forEach(k=>S.shop.ov[k]='have');if(!homeKey(x.name))S.pantry[x.name]={};});const ex=S.shop.extra.filter(x=>x.ck);S.plan.paid+=ex.reduce((a,x)=>a+(x.won||0),0);S.shop.extra=S.shop.extra.filter(x=>!x.ck);toast(`${l.length+ex.length}가지를 장바구니에서 옮겼어요. 이제 손질해 볼까요?`);},
 xdel(v){S.shop.extra=S.shop.extra.filter(x=>x.id!==v);},print(){window.print();return 1;},
 async share(){const w=curWeek(),l=shopView(w).filter(x=>x.buy>0&&!x.ck);const t=`장보기 (${w==='all'?'전체':weekName(w)})\n`+CATS.map(c=>{const g=l.filter(x=>info(x.name,x.u).cat===c);return g.length?`\n[${c}]\n`+g.map(x=>`- ${x.name} ${packs(x).label}`).join('\n')+'\n':'';}).join('')+(S.shop.extra.filter(x=>!x.ck).length?'\n[그 밖에]\n'+S.shop.extra.filter(x=>!x.ck).map(x=>'- '+x.name).join('\n'):'')+`\n\n예상 합계 약 ${won(l.reduce((a,x)=>a+(wonOf(x)||0),0)+S.shop.extra.reduce((a,x)=>a+(x.ck?0:x.won||0),0))}`;
  if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({text:t});return 1;}catch(e){if(e.name==='AbortError')return 1;}}
  try{await navigator.clipboard.writeText(t);toast('장보기 목록을 복사했어요.');}catch(e){open('장보기 목록',`<textarea rows="14" readonly>${esc(t)}</textarea>`);}return 1;},
 rm(v){rq.m=v;},re(){rq.e=!rq.e;},rf(){rq.f=!rq.f;},rk(){rq.k=!rq.k;},serv(v){serv=Math.max(1,Math.min(50,serv+ +v));},
 play(v,el){if(location.protocol.startsWith('http')){el.outerHTML=`<div class="vid"><iframe src="https://www.youtube-nocookie.com/embed/${v}?autoplay=1" title="요리 영상" allow="autoplay; encrypted-media; picture-in-picture" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div>`;}else window.open('https://www.youtube.com/watch?v='+v,'_blank','noopener');return 1;},
 ldel(v){const [id,i]=v.split('|');S.links[id].splice(+i,1);},
 write(v){const r=v&&rec(v);let k='D',sl='';const d=S.plan?.days.find(x=>x.date===today());if(r&&d){const f=SORD.find(m=>d.m[m]&&d.m[m].r===v&&!d.m[m].done);if(f){k=f;sl=`${d.date}|${f}`;}}if(r&&!sl)k=r.meals.find(m=>SLOT[m])||'D';writeDlg(entryFrom(today(),k,r||null));dr.slot=sl;return 1;},
 cal(v){const l=S.diary.filter(e=>e.date===v);if(l.length){$('#e-'+l[0].id)?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth',block:'center'});}else writeDlg(entryFrom(v>today()?today():v,'D',null));return 1;},
 edit(v){writeDlg(S.diary.find(e=>e.id===v));return 1;},dm(v){const [y,m]=dm.split('-').map(Number);const d=new Date(y,m-1+ +v,1);dm=iso(d).slice(0,7);},
 rate(v){dr.rate=dr.rate===+v?0:+v;$('#rate').innerHTML=stars();return 1;},mdel(v){dr.media=dr.media.filter(m=>m.id!==v);$('#thumbs').innerHTML=thumbs();hydrate($('#thumbs'));return 1;},
 ddel(v){if(!confirm('이 일기를 지울까요? 사진도 함께 지워지고 되돌릴 수 없어요.'))return 1;const e=S.diary.find(x=>x.id===v);S.diary=S.diary.filter(x=>x.id!==v);const ids=(e.media||[]).map(m=>m.id);dr.saved=true;dropMedia([...new Set([...ids,...dr.added])]);dlg.close();},
 cdel(v){if(!confirm('이 요리를 지울까요?'))return 1;S.custom=S.custom.filter(r=>r.id!==v);delete S.links[v];S.plan?.days.forEach(d=>SORD.forEach(k=>{const e=d.m[k];if(!e)return;if(e.sides){e.sides=e.sides.filter(x=>x!==v);if(!e.sides.length)delete e.sides;}if(e.r===v)d.m[k]={r:null};}));save();go('#/recipes');return 1;},
 addto(v){if(!S.plan){toast('먼저 식단을 짜 주세요.');go('#/setup/1');return 1;}const r=rec(v),M=S.plan.meals,dk=roleOf(r)==='side'?(M.includes('D')?'D':M[0]):r.meals.find(k=>M.includes(k))||r.meals.find(k=>SLOT[k])||M[0],l=S.plan.days.filter(d=>d.date>=today());if(!l.length){toast('지난 식단이에요. 새 식단을 짜 주세요.');return 1;}
  open(`${esc(r.name)} 식단에 넣기`,`<form class="stack" data-form="addto" data-v="${v}"><div class="cols" style="grid-template-columns:1fr 1fr;gap:10px"><label class="f">날짜<select name="d">${l.map(d=>`<option value="${d.date}">${md(d.date)} (${DAY[D(d.date).getDay()]})${d.off&&!SORD.some(k=>d.m[k])?' · 쉬는 날':''}</option>`).join('')}</select></label><label class="f">끼니<select name="k">${SORD.map(k=>`<option value="${k}" ${k===dk?'selected':''}>${SLOT[k]}</option>`).join('')}</select></label></div><p class="muted">${['side','light'].includes(roleOf(r))?'그 끼니에 곁들임으로 더해요.':'그 자리에 있던 요리는 이 요리로 바뀌어요.'}</p><button class="btn">넣기</button></form>`);return 1;},
 backup(){open('백업·복원',`<div class="stack"><p>식단, 레시피, 일기와 사진을 파일 하나로 내려받아요. 다른 기기로 옮길 때도 이 파일을 쓰면 돼요.</p>${btn('export','','백업 파일 받기')}<label class="btn pale" style="cursor:pointer">백업 파일로 복원<input type="file" accept=".json,application/json" data-ch="import" style="position:absolute;width:1px;height:1px;min-height:0;opacity:0"></label><p class="muted">복원하면 지금 이 브라우저의 기록은 파일 내용으로 바뀌어요.</p></div>`);return 1;},
 async export(){toast('백업 파일을 만들고 있어요.');const m={};for(const id of S.diary.flatMap(e=>(e.media||[]).map(x=>x.id))){const b=await media('readonly',s=>s.get(id));if(b)m[id]=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b);});}
  const parts=['{"app":"kimchi-diner","state":',JSON.stringify(S),',"media":{'];Object.keys(m).forEach((k,i)=>parts.push(`${i?',':''}${JSON.stringify(k)}:${JSON.stringify(m[k])}`));parts.push('}}');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(parts,{type:'application/json'}));a.download=`김치다이너_${today()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),6e4);return 1;}
};
function addPantry(n){n=n.trim();if(!n)return;if(isSeason(n)){if(!S.staples.includes(n))S.staples.push(n);return toast(`${n}은(는) 양념에 넣었어요.`);}if(!S.pantry[n])S.pantry[n]={};}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-act]');if(!b||b.disabled)return;if(b.tagName==='BUTTON')e.preventDefault();const r=await A[b.dataset.act]?.(b.dataset.v,b);if(r!==1){save();render();}});
document.addEventListener('change',async e=>{const t=e.target,k=t.dataset.ch,v=t.dataset.v;if(!k)return;
 if(k==='start'){if(t.value>=today())S.opts.start=t.value;save();render();}
 if(k==='dow'){tog(S.opts.when.dow,+v);save();$('#whenT').innerHTML=whenText();$('#bud').innerHTML=budInfo();}
 if(k==='ck'){const x=shopView(curWeek()).find(y=>y.name===v);(x.bk||x.keys).forEach(q=>{if(t.checked)S.shop.ck[q]=1;else delete S.shop.ck[q];});save();const y=scrollY;render();scrollTo(0,y);$(`[data-ch="ck"][data-v="${CSS.escape(v)}"]`)?.focus({preventScroll:true});}
 if(k==='xck'){S.shop.extra.find(x=>x.id===v).ck=t.checked;save();const y=scrollY;render();scrollTo(0,y);$(`[data-ch="xck"][data-v="${v}"]`)?.focus({preventScroll:true});}
 if(k==='files'){const cur=dr;navigator.storage?.persist?.();for(const f of [...t.files]){const vid=f.type.startsWith('video/');if(!vid&&!f.type.startsWith('image/'))continue;if(vid&&f.size>2e8){toast('영상은 200MB까지 넣을 수 있어요.');continue;}try{const b=await shrink(f),id=uid();await media('readwrite',s=>s.put(b,id));if(cur!==dr||cur.saved||!dlg.open){dropMedia([id]);continue;}cur.media.push({id,t:vid?'vid':'img'});cur.added.push(id);}catch(err){toast('저장 공간이 부족해 파일을 넣지 못했어요.');}}t.value='';if(cur===dr&&$('#thumbs')){$('#thumbs').innerHTML=thumbs();hydrate($('#thumbs'));}}
 if(k==='import'&&t.files[0]){try{const j=JSON.parse(await t.files[0].text());if(j.app!=='kimchi-diner'||!j.state?.opts)throw 0;if(!confirm('지금 기록을 백업 파일 내용으로 바꿀까요?'))return;for(const id in j.media){const b=await (await fetch(j.media[id])).blob();await media('readwrite',s=>s.put(b,id));}S=load(j.state);planW=shopW=null;save();dlg.close();render();toast('복원했어요.');}catch(err){toast('김치 다이너 백업 파일이 아니에요.');}}
});
document.addEventListener('input',e=>{const t=e.target,k=t.dataset.in;if(k==='budget'){S.opts.budget=Math.min(1000,Math.max(0,+t.value||0));save();$('#bud').innerHTML=budInfo();document.querySelectorAll('[data-act="bud"]').forEach(b=>b.setAttribute('aria-pressed',+b.dataset.v===S.opts.budget));}if(k==='whenN'){const n=+t.value;S.opts.when.n=Number.isInteger(n)&&n>=1&&n<=7?n:0;save();$('#whenT').innerHTML=whenText();$('#bud').innerHTML=budInfo();}if(k==='rsearch'){rq.t=t.value;$('#rgrid').innerHTML=rgrid();}
 if(k==='calc'){calcQ[t.dataset.v]=t.value;$('#calc').innerHTML=calc(PREP.find(p=>p.id===t.dataset.v));}
 if(k==='ssearch'){const q=t.value.replace(/ /g,''),s=slot(sw);$('#pick').innerHTML=picks(recipes().filter(r=>q?r.name.replace(/ /g,'').includes(q):pool(s.k,swRole(s),spiceTop(s.k)).includes(r)).slice(0,16));}});
document.addEventListener('submit',e=>{const f=e.target,k=f.dataset.form;if(!k)return;e.preventDefault();const g=n=>(f.elements[n]?.value||'').trim(),t=g('t');
 if(k==='likeAdd'&&t){if(!S.opts.likes.includes(t))S.opts.likes.push(t);showAt('like',t);}if(k==='stapleAdd'&&t){if(info(t).cat!=='양념')S.seasons.push(t);if(!S.staples.includes(t))S.staples.push(t);}
 if(k==='avoidAdd'&&t&&!S.opts.avoid.includes(t))S.opts.avoid.push(t);if(k==='pantryAdd'){addPantry(t);if(S.pantry[t])showAt('pantry',t);}if(k==='extra'&&t)S.shop.extra.push({id:uid(),name:t});
 if(k==='link'){const u=goodUrl(t);if(!u)return toast('링크 주소를 다시 확인해 주세요.');(S.links[f.dataset.v]=S.links[f.dataset.v]||[]).unshift(u);toast(/instagram\.com\/share\//.test(u)?'저장했어요. 이 공유 링크는 버튼으로만 열려요. 화면에 바로 보이게 하려면 링크를 연 뒤 주소창의 /reel/ 또는 /p/ 주소를 넣어 주세요.':'레시피에 저장했어요.');}
 if(k==='budget'){S.plan.budget=S.opts.budget=Math.min(1000,Math.max(0,+g('b')||0));S.plan.paid=Math.max(0,+g('p')||0);dlg.close();toast(S.plan.budget?'예산을 저장했어요.':'예산 없이 볼게요.');}
 if(k==='price'){const v=f.dataset.v,w=Math.max(0,+g('w')||0);if(v.startsWith('x:'))S.shop.extra.find(x=>x.id===v.slice(2)).won=w;else S.prices[v]=w;dlg.close();toast('가격을 고쳤어요.');}
 if(k==='addto'){const d=S.plan.days.find(x=>x.date===g('d')),m=g('k'),R=roleOf(rec(f.dataset.v)),e=d.m[m];if(e?.r&&(R==='side'||R==='light')){e.sides=[...(e.sides||[]).filter(x=>x!==f.dataset.v),f.dataset.v];e.lock=true;}else d.m[m]={r:f.dataset.v,lock:true};if(!S.plan.meals.includes(m))S.plan.meals=SORD.filter(x=>x===m||S.plan.meals.includes(x));dlg.close();toast('식단에 넣었어요. 장보기에도 반영됐어요.');}
 if(k==='custom'){const ms=[...f.querySelectorAll('[name=m]:checked')].map(x=>x.value);if(!ms.length)return toast('언제 먹는 요리인지 하나 이상 골라 주세요.');const raw=g('url'),u=raw?goodUrl(raw):'';if(raw&&!u)return toast('링크 주소를 다시 확인해 주세요.');
  const ings=g('ings').split(/[\n,]/).map(s=>s.trim()).filter(Boolean).map(s=>{s=s.replace(/(\d+)\s*\/\s*(\d+)/,(_,a,b)=>+b?String(Math.round(a/b*100)/100):a).replace(/반\s*(?=[개모대봉캔통마줌장]\S*$)/,'0.5');const m=s.match(/^(.+?)\s*([\d.]+)\s*(kg|[^\d\s]*)$/i);if(!m)return {name:s.replace(/\s*(약간|조금)$/,''),qty:0,u:'약간'};let n=m[1].trim(),q=+m[2]||0,un=m[3];if(/^kg$/i.test(un)){q*=1000;un='g';}const c=ING[n];if(c&&c.cat!=='양념'){un=un||c.unit;if(un!==c.unit){if(un===c.plabel||un==='팩'||un==='봉지'){q*=c.pack;un=c.unit;}else n=`${n} (${un})`;}}return {name:n,qty:q,u:un||'개'};});
  const P=ings.map(x=>x.name).join(' ');const protein=/돼지|삼겹|햄/.test(P)?'돼지고기':/소고기/.test(P)?'소고기':/닭/.test(P)?'닭고기':/새우|오징어|바지락/.test(P)?'새우':/고등어|연어|참치/.test(P)?'생선':/두부/.test(P)?'두부':/계란/.test(P)?'계란':'채소';
  const map=[['두부','tofu'],['계란','egg'],['돼지|소고기|삼겹','meat'],['닭','chicken'],['새우','shrimp'],['면','noodle'],['버섯','mushroom'],['당근','carrot'],['감자','potato'],['양배추','cabbage'],['시금치','greens'],['토마토','tomato'],['대파','scallion'],['통깨|참기름','sesame']].filter(m=>new RegExp(m[0]).test(P)).map(m=>m[1]).slice(0,5);
  const id=f.dataset.v||'my-'+uid(),o={id,mine:true,kind:g('kind'),name:g('name'),meals:ms,diff:+g('diff'),spicy:+g('spicy'),min:+g('min')||20,protein,rice:false,art:`P:${+g('spicy')===2?'#cf4a26':'#e9c07a'} ${map.join(' ')||'scallion'}`,ings,steps:g('steps').split('\n').map(s=>s.trim()).filter(Boolean),tip:''};
  const i=S.custom.findIndex(r=>r.id===id);i<0?S.custom.unshift(o):S.custom[i]=o;const rest=(S.links[id]||[]).slice(1);S.links[id]=[...(u?[u]:[]),...rest];save();toast('레시피 상자에 넣었어요.');return go('#/recipe/'+encodeURIComponent(id));}
 if(k==='diary'){const old=S.diary.find(x=>x.id===dr.id);const o={id:dr.id,rid:dr.rid,title:g('title'),date:g('date'),meal:g('meal'),serv:+g('serv')||1,rate:dr.rate,text:g('text'),media:dr.media};
  if(old){const keep=new Set(o.media.map(m=>m.id));dropMedia([...(old.media||[]).map(m=>m.id),...dr.added].filter(i=>!keep.has(i)));S.diary[S.diary.indexOf(old)]=o;}else{const keep=new Set(o.media.map(m=>m.id));dropMedia(dr.added.filter(i=>!keep.has(i)));S.diary.push(o);const s=dr.slot&&slot(dr.slot);if(s?.e)s.e.done=true;}
  dr.saved=true;dm=o.date.slice(0,7);save();dlg.close();toast('일기장에 남겼어요.');return go('#/diary');}
 save();render();if(['avoidAdd','pantryAdd','stapleAdd','likeAdd','extra'].includes(k))$(`[data-form="${k}"] input`)?.focus({preventScroll:true});
});
dlg.addEventListener('close',()=>{if(dr&&!dr.saved&&dr.added.length)dropMedia(dr.added);dr=null;dlg.innerHTML='';});
dlg.addEventListener('click',e=>{if(e.target===dlg&&!dlg.querySelector('form'))dlg.close();});
window.addEventListener('hashchange',()=>{if(dlg.open)dlg.close();render();});
window.addEventListener('storage',e=>{if(e.key===KEY&&e.newValue&&!dlg.open){S=load(JSON.parse(e.newValue));render();}});
render();
