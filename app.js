'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const {chap:book,people,portrait,dress,geo}=X;
const app=$('#app'), tray=$('#tray'), light=$('#light'), figures=book.flatMap(c=>c.sc), byID=Object.fromEntries(figures.map(e=>[e.id,e])), names=Object.keys(people);
const CN=n=>n===100?'一百':n>=10?(n>19?'零一二三四五六七八九'[Math.floor(n/10)]:'')+'十'+(n%10?'零一二三四五六七八九'[n%10]:''):'零一二三四五六七八九'[n];
const ci=n=>'第'+CN(+n)+'回', num=n=>String(n).padStart(2,'0'), sid=e=>Number(e.id.split('.')[0]), h=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function read(k,def){try{return JSON.parse(localStorage.getItem('xyh.'+k))??def}catch{return def}}
function put(k,v){try{localStorage.setItem('xyh.'+k,JSON.stringify(v))}catch{}}
let loc=read('loc',[1,0]), n=Number(loc[0])||1, par=0,mode='read',scale=read('font',20),view=read('view','pair'),cur,who='孙悟空',pop,scope='title',lastToast,aw=read('vol',0),lastFilter='',lookIndex=0;
let headings=[],lastPos=0,loading=false;
const paths={search:'<circle cx="10" cy="10" r="6.5"/><path d="m15 15 6 6"/>',list:'<path d="M8 5h13M8 12h13M8 19h13M3 5h.5M3 12h.5M3 19h.5"/>',bookmark:'<path d="M5 4q0-1 1-1h12q1 0 1 1v17l-7-5-7 5z"/>',left:'<path d="m15 5-7 7 7 7"/>',right:'<path d="m9 5 7 7-7 7"/>',close:'<path d="M5 5l14 14M19 5 5 19"/>',zoom:'<path d="M5 10V4h6m3 0h6v6m0 4v6h-6m-4 0H4v-6"/>',open:'<path d="M12 6q-5-3-10-1v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',add:'<path d="M4 12h16M12 4v16"/>',minus:'<path d="M4 12h16"/>'};
const icon=t=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.65" aria-hidden="true">'+paths[t]+'</svg>';
$$('[data-ic]').forEach(x=>x.outerHTML=icon(x.dataset.ic));
const btn=(act,label,c='',tt='')=>'<button class="'+c+'" data-do="'+act+'"'+(tt?' title="'+h(tt)+'" aria-label="'+h(tt)+'"':'')+'>'+label+'</button>';
const link=(href,title,c='')=>'<a href="#'+h(href)+'" class="'+c+'">'+title+'</a>';
const highlight=(s,q)=>q&&s.includes(q)?s.split(q).map(h).join('<mark>'+h(q)+'</mark>'):h(s);
const setHash=t=>{if(location.hash===new URL('#'+t,location.href).hash)route();else location.hash=t};
const core=c=>c.sc.filter(e=>c.main.includes(e.id)), mainFigures=book.flatMap(core);
let openedExtra=null,mainOnly=false;
const shown=c=>openedExtra?c.sc.filter(e=>e===openedExtra||c.main.includes(e.id)):core(c);
const albumUrl=m=>'album/'+m+(mainOnly?'/main':'');
const B=i=>book[i-1], near=(c,p)=>c.sc.slice().sort((a,b)=>Math.abs(a.p-p)-Math.abs(b.p-p))[0];
const sub=(title,meta)=>'<div class="bar"><h2>'+title+'</h2><span>'+meta+'</span></div>';
const toast=s=>{clearTimeout(lastToast);let x=$('#toast');x.textContent=s;x.className='on';lastToast=setTimeout(()=>x.className='',2200)};
function art(f,lab='',cl='',lazy=true){
 if(!f)return '';
 const [file,x,y,w,d]=f,[W,H]=geo[file],alt=h(lab);
 return '<span role="img" aria-label="'+alt+'" class="frame '+cl+(file==='C12'&&x>W*.35&&x<W*.55&&y>0?' mirror':'')+'" style="aspect-ratio:'+w+'/'+d+'"><img src="art/'+file+'.webp" draggable="false" alt="" '+(lazy?'loading="lazy"':'')+' decoding="async" style="width:'+100*W/w+'%;height:'+100*H/d+'%;left:'+-100*x/w+'%;top:'+-100*y/d+'%"></span>';
}
function caption(e){return '<figcaption>'+btn('notes:'+e.id,'<span>'+ci(sid(e))+'</span><b>'+h(e.title)+'</b>')+'</figcaption>'}
function pic(e,cl='',lazy=true){
 if(!e?.f)return '';
 return '<figure class="'+cl+'">'+btn('pic:'+e.id,art(e.f,e.title,'',lazy)+'<i class="zoom">'+icon('zoom')+'</i>','imgbtn','放大查看'+e.title)+caption(e)+'</figure>'
}
function scrollToId(id,offset=0){let el=document.getElementById(id);if(el)window.scrollBy({top:el.getBoundingClientRect().top-$('#head').offsetHeight-22-offset,behavior:'instant'})}
function toPara(ch,p=0){return 'read/'+ch+'/'+p}
function go(ch,p=0){if(ch>0&&ch<=100)setHash(toPara(ch,p))}
function bookLink(ch,p,txt='对应原文',key=''){return link(toPara(ch,p)+(key?'/'+encodeURIComponent(key):''),icon('open')+txt,'textlink')}
function banner(c){return '<div class="front"><div class="kicker">'+ci(c.n)+'</div><h1 class="brush">'+c.t.split('　').map(h).map(x=>'<span>'+x+'</span>').join('')+'</h1></div>'}
const miniIdx=(p,active)=>'<button data-do="jump:'+p.id+'" data-hero="'+p.id+'" class="mini '+(p===active?'on':'')+'" title="'+h(p.title)+'">'+art(p.f,p.title)+'</button>';
function panel(e,force=false){
 if(!e||!$('#panel')||(!force&&cur===e.id))return;
 cur=e.id;
 const sx=shown(B(n)),ind=sx.indexOf(e);
 $('#panel').innerHTML='<div class="turn"><span>'+(openedExtra===e?'扩展细节':'主线插图')+'</span><small>'+num(ind+1)+' / '+num(sx.length)+'</small><div>'+btn('jumpdir:-1',icon('left'),'sq','上一幅')+btn('jumpdir:1',icon('right'),'sq','下一幅')+'</div></div>'+pic(e,'featured',false)+'<div id="thumbs">'+sx.map(s=>miniIdx(s,e)).join('')+'</div><div class="assist">'+btn('readpic:'+e.id,'定位原文 ↗')+btn('notes:'+e.id,'人物与场景')+link('album/'+n,'本回图册')+'</div>';
 const t=$('#thumbs'),sel=$('#thumbs .on');if(t&&sel)t.scrollLeft=Math.max(0,sel.offsetLeft-t.clientWidth/2+sel.offsetWidth/2);
}
function refresh(){
 if(mode!=='read'||loading)return;
 if(!headings.length)return;
 const y=Math.min(innerHeight*.35,$('#head').offsetHeight+103), start=scrollY;
 let i=0,j=headings.length;
 while(i+1<j){let k=(i+j)>>1;if(headings[k].getBoundingClientRect().top<=y)i=k;else j=k}
 if(fixed&&Math.abs(start-fixed.y)<18)return;fixed=null;par=i;let c=B(n);
 if(scrollY+innerHeight>=document.documentElement.scrollHeight-15)par=headings.length-1;
 const sx=shown(c),a=sx.filter(x=>x.p<=par).at(-1)||sx[0];
 if(cur!==a?.id||!$('.tag.on')){panel(a);$$('.tag.on').forEach(x=>x.classList.remove('on'));if(a)document.querySelector('[data-tag="'+a.id+'"]')?.classList.add('on')}
 $('#meter').style.width=((par+1)/headings.length*100)+'%';
 if(n!==loc[0]||par!==loc[1]){loc=[n,par];put('loc',loc);$('nav a#r').href='#read/'+n+'/'+par}
}
let fixed=null,raf=0;addEventListener('scroll',()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;refresh()})},{passive:true});
function chapter(p,q=''){
 const c=B(n);
 openedExtra=q?c.sc.find(e=>e.p===p&&e.q===q&&!c.main.includes(e.id)):null;
 const sc=shown(c),ins={};for(let e of sc)(ins[e.p]??=[]).push(e);
 fixed=null;cur=null;
 const v=c.v,route='album/'+n;
 let lines=c.p.map((t,i)=>{
 let imgs=ins[i]||[],verse=v.includes(i);
 return '<div class="para '+(verse?'verse':'')+(i===p&&p>0?' focus':'')+'" id="p'+i+'">'+(imgs.length?'<span class="tags">'+imgs.map(e=>'<button class="tag" data-tag="'+e.id+'" data-do="pic:'+e.id+'" aria-label="'+h(e.title)+'">'+num(sc.indexOf(e)+1)+'</button>').join('')+'</span>':'')+'<p>'+highlight(t,i===p?q:'')+'</p></div>'+imgs.map(e=>pic(e,'inline')).join('');
 }).join('');
 app.innerHTML='<div class="reading '+(view==='inline'?'solo':'pair')+'"><article><div class="readbar">'+btn('index',icon('list')+'百回目录')+link(route,'扩展图册 '+c.sc.length+' 幅')+'<span></span>'+btn('toggle',view==='inline'?'对页读':'随文插图','flip')+btn('size:-1','字−','size','减小字号')+btn('size:1','字＋','size','增大字号')+'</div>'+banner(c)+'<section id="lines">'+lines+'</section><div class="chend">'+btn('chapter:-1','‹ 上一回',n===1?'gone':'')+btn('index','回目')+(n<100?btn('chapter:1','下一回 ›','solid'):link('album/1','从头观图'))+'</div><div class="refrow"><a target="_blank" rel="noopener" href="https://zh.wikisource.org/w/index.php?oldid='+c.rev+'">本回底本 ↗</a>'+btn('notes','本回校读')+btn('save','收藏这段')+'</div></article><aside id="panel"></aside></div>';
 document.documentElement.style.setProperty('--fs',scale+'px');
 headings=$$('.para');
 let chosen=sc.find(e=>e.p===p&&e.q===q);
 panel(chosen||sc.filter(e=>e.p<=p).at(-1)||sc[0],true);
 if(p>0)scrollToId('p'+p);else window.scrollTo(0,0);
 if(chosen){fixed={y:scrollY};document.querySelector('[data-tag="'+chosen.id+'"]')?.classList.add('on');$('#meter').style.width=((p+1)/headings.length*100)+'%'}
 setTimeout(()=>{$$('.focus').forEach(x=>x.classList.remove('focus'))},2700);
}
function dialogBox(title,inside,el=tray){
 el.innerHTML='<div class="dtop"><h2>'+title+'</h2>'+btn('close',icon('close'),'sq','关闭')+'</div>'+inside;
 if(!el.open)el.showModal();
 el.scrollTop=0;
}
function directory(){
 let b=Array.from({length:10},(_,i)=>btn('idxvol:'+i,num(i*10+1)+'–'+num(i*10+10),Math.floor((n-1)/10)===i?'selected':'')).join('');
 dialogBox('百回目录','<div class="seg" id="indexes">'+b+'</div><div id="idxlist"></div>');
 idxvol(Math.floor((n-1)/10))
}
function idxvol(i){
 $$('#indexes button').forEach((x,j)=>x.classList.toggle('selected',i===j));
 $('#idxlist').innerHTML=book.slice(i*10,i*10+10).map(c=>link(mode==='album'?albumUrl(c.n):'read/'+c.n,'<small>'+num(c.n)+'</small><span>'+h(c.t).replace('　','<br><i></i>')+'</span><em>'+(mode==='read'||mainOnly?c.main.length:c.sc.length)+' 幅</em>','entry '+(c.n===n?'here':''))).join('')
}
function flow(e){
 const seq=mainOnly&&mainFigures.includes(e)?mainFigures:figures;
 const c=B(sid(e)),sx=seq===mainFigures?core(c):c.sc,i=sx.indexOf(e),from=i?e.p:0,after=sx[i+1],to=after?Math.max(e.p+1,after.p):c.p.length;
 let title=(i?'本幅起':'本回开篇')+(after?'至下一幅前':'至回末');
 if(after?.p===e.p)title='同段情节';
 const rows=c.p.slice(from,to).map((v,j)=>'<p class="'+(c.v.includes(j+from)?'verseline':'')+'">'+highlight(v,j+from===e.p?e.q:'')+'</p>').join('');
 dialogBox(ci(c.n)+' · '+h(e.title),'<div class="flow">'+pic(e)+
 '<div class="assist">'+bookLink(c.n,e.p,'定位画面原句',e.q)+'<span>'+title+'</span></div>'+rows+'</div><div class="lbbar">'+
 btn('flow:'+seq[seq.indexOf(e)-1]?.id,'‹ 上一幅',e===seq[0]?'gone':'')+
 btn('notes:'+e.id,'人物与场景')+btn('flow:'+seq[seq.indexOf(e)+1]?.id,'下一幅 ›',e===seq.at(-1)?'gone':'')+'</div>');
}
function album(){
 let c=B(n);let vol=Math.floor((n-1)/10);
 const list=mainOnly?core(c):c.sc;
 const scope='<div class="seg scope" aria-label="选择图册范围">'+link('album/'+n+'/main','只看主线 '+c.main.length+' 幅',mainOnly?'selected':'')+link('album/'+n,'扩展图册 '+c.sc.length+' 幅',mainOnly?'':'selected')+'</div>';
 app.innerHTML='<div class="page"><div class="tit"><h1 class="brush">情节图册</h1><span>百回 · '+(mainOnly?mainFigures:figures).length+' 幅</span>'+btn('index',icon('list')+'选回')+'</div><div class="seg volumes">'+Array.from({length:10},(_,i)=>link(albumUrl(i*10+1),num(i*10+1)+'–'+num(i*10+10),i===vol?'selected':'')).join('')+'</div><div class="choose">'+book.slice(vol*10,vol*10+10).map(x=>link(albumUrl(x.n),ci(x.n),x.n===n?'selected':'')).join('')+'</div>'+banner(c)+scope+'<div class="gallery">'+list.map((e,i)=>'<section>'+pic(e,'',i>3)+'<div>'+(mainOnly?'':'<span class="stamp '+(c.main.includes(e.id)?'primary">主线':'">细节')+'</span>')+bookLink(n,e.p,'回到书中',e.q)+btn('flow:'+e.id,'展开原文')+btn('notes:'+e.id,'对照')+'</div></section>').join('')+'</div><div class="chend">'+btn('chapter:-1','‹ 上一回',n===1?'gone':'')+bookLink(n,0,'读这一回')+btn('chapter:1','下一回 ›',n===100?'gone':'solid')+'</div></div>';
}
const group0=['孙悟空','唐僧','猪八戒','沙僧','白龙马'];
function portraits(){
 const dressPlates={
  孙悟空:{27:['3','b2','b8','8'],28:['1','2'],1:['3','d'],2:['11','12'],3:['6','7'],14:['4','d','8','h'],84:['3','4'],100:['7','8']},
  猪八戒:{28:['4','c1','8'],8:['a','b'],18:['a','6'],19:['1','5','h','i'],20:['a','2'],22:['3','4'],24:['c','e'],50:['5','6'],84:['3','4']},
  唐僧:{28:['5','6','7'],16:['4','8'],19:['c','8'],62:['3','4'],84:['3','4'],98:['4','6']},
  沙僧:{28:['c1','8'],22:['2','7'],50:['5','6'],84:['3','4']},
  白龙马:{15:['6','a','b','7'],100:['7']}
 }[who]||{};

 let links=group0.map(x=>link('cast/'+x,x,x===who?'selected':'')).join('');
 const grouped=people[who],f=portrait[who],studies=dress[who]||[];
 const months=Array.from(new Set([...grouped.map(s=>s.n),...studies.map(d=>d[0])])).sort((a,b)=>a-b);
 let bio=grouped.filter(x=>x.kind==='貌');
 let first=bio[0]||grouped[0];
 let firstArt=f;
 let img=firstArt?btn('study:main',art(firstArt,who,'',false),'stand','查看大图'):'';
 let fig=(who==='猪八戒'?[bio[0],bio[2],bio.find(x=>x.n===85)].filter(Boolean):bio.slice(0,3)).map(x=>'<p>'+h(x.note)+' '+link(toPara(x.n,x.p)+'/'+encodeURIComponent(x.q),ci(x.n)+' ↗')+'</p>').join('');
 let other=months.map(m=>{
 const r=grouped.filter(z=>z.n===m);
 let d=studies.filter(x=>x[0]===m);
 let pageart=B(m).sc.filter(e=>e.f&&([who,...({'孙悟空':['悟空','行者','猴王','石猴'],'猪八戒':['八戒','悟能','猪刚鬣'],'唐僧':['三藏','玄奘'],'沙僧':['悟净'],'白龙马':['白龙','白马'],'观音菩萨':['观音']}[who]||[])]).some(k=>e.title.includes(k))).slice(0,2);
 if(dressPlates[m])pageart=dressPlates[m].map(i=>byID[m+"."+i]).filter(e=>e&&e.f);
 return '<section class="era" id="era'+m+'"><div class="eraside">'+link('read/'+m,ci(m))+'<small>'+B(m).t.replace('　','<br>')+'</small></div><div class="eraentry">'+(d.length?'<div class="variant">'+d.map(i=>btn('study:'+studies.indexOf(i),art(i[2],i[1])+'<b>'+h(i[1])+'</b>')).join('')+'</div>':'')+r.map(z=>'<div class="att"><span class="pill">'+(z.kind==='衣'?'衣装':'形貌')+'</span>'+(z.kind==='衣'?'<strong>'+h(z.t)+'</strong>':'')+'<p>'+h(z.note)+'</p>'+link(toPara(z.n,z.p)+'/'+encodeURIComponent(z.q),'<q>'+h(z.q)+'</q>　'+ci(z.n)+'原文 ↗','note')+'</div>').join('')+(pageart.length?'<div class="related">'+pageart.map(e=>pic(e)).join('')+'</div>':'')+link('album/'+m,'同回情节 ›','more')+'</div></section>';
 }).join('');
 app.innerHTML='<div class="page castpage"><div class="tit"><h1 class="brush">人物衣装</h1><span>依出场与换装次序编排</span>'+btn('people',icon('list')+'人物索引')+'</div><div class="peoplemenu">'+links+btn('people',group0.includes(who)?'众生相 ＋':h(who)+' ＋',group0.includes(who)?'':'selected')+'</div><div class="biog '+(f?'':'plain')+'"><div class="showcase '+(f?'':'sample')+'">'+img+'</div><div class="bio"><h2 class="brush">'+h(who)+'</h2>'+(fig||'<p>'+h(first.note)+'</p>')+'<div class="links">'+btn('ruler','并看身量 ↗')+(who==='猪八戒'&&geo.C23?btn('study:main','正侧面详图 ↗'):'')+btn('searchname','查找原文')+'</div>'+(f?'':'<small>本条据原著文字整理，尚无单人定妆。</small>')+'</div></div><div class="stickyline"><b>按回查看</b><div>'+months.map(m=>btn('era:'+m,num(m))).join('')+'</div></div><div class="eras">'+other+'</div></div>';
}
function listPeople(){
 dialogBox('人物索引','<input class="input" type="search" id="whoq" placeholder="输入姓名或别称" aria-label="找人物"><div class="roster"></div>');
 const paint=()=>{let v=$('#whoq').value.trim();$('.roster').innerHTML=names.filter(x=>!v||x.includes(v)||alias[x]?.includes(v)).map(t=>link('cast/'+t,h(t),t===who?'here':'')).join('')||'<p>未找到这个名字。可以试试在正文中检索。</p>'};$('#whoq').oninput=paint;paint()
}
function ruler(){
 const cs=['孙悟空','唐僧','猪八戒','沙僧'];
 dialogBox('取经四众 · 同地并立','<div class="ruler">'+cs.map((name,i)=>'<div style="--rh:'+([31.2,55,79,100][i])+'%">'+art(portrait[name],name)+'<em>'+name+'</em></div>').join('')+'</div><p class="desc">以沙僧丈二为尺。悟空常身不满四尺，头顶应低于沙僧身高的三分之一。这里按人物头顶排齐比例，兵器尖端另计。唐僧与八戒的常态身高为构图估计，未据原著换算为现代身高。</p><div class="assist">'+bookLink(21,people['孙悟空'].find(x=>x.n===21)?.p||0,'第二十一回')+bookLink(29,people['沙僧'].find(x=>x.n===29)?.p||0,'第二十九回')+'</div>',light);
 light.className='wide'
}
function study(id){
 const v=id==='main'?null:dress[who][+id];
 let f=v?v[2]:portrait[who];if(id==='main'&&who==='猪八戒'&&geo.C23)f=['C23',0,0,...geo.C23];if(!f)return;
 light.className=f[3]/f[4]>1?'nose':'study';
 if(!v&&who==='猪八戒')light.className='nose';
 dialogBox(who+(v?'  ·  '+ci(v[0])+'　'+v[1]:who==='猪八戒'?' · 长嘴与扇耳':''),art(f,who,'',false)+(v?'<blockquote class="qsrc">'+h(B(v[0]).p[v[3]||0])+'</blockquote>'+bookLink(v[0],v[3]||0):who==='猪八戒'?'<p class="desc">第八回 · 卷脏莲蓬吊搭嘴，耳如蒲扇显金睛。</p>'+bookLink(8,53):''),light)
}
function details(id){
 const e=byID[id]||(mode==='read'?byID[cur]:null),k=e?sid(e):n,c=B(k);
 const ix=e?.p??par;
 const rr=names.flatMap(w=>people[w].filter(z=>z.n===k).map(z=>({...z,w}))).sort((a,b)=>Math.abs(a.p-ix)-Math.abs(b.p-ix));
 const places=c.set.slice().sort((a,b)=>Math.abs(a[1]-ix)-Math.abs(b[1]-ix));
 if(light.open)light.close();
 dialogBox(ci(k)+' · 对读', (e?'<div class="dscene">'+pic(e)+bookLink(k,e.p,'对应原文',e.q)+'</div><blockquote class="qsrc">'+highlight(c.p[e.p],e.q)+'</blockquote>':'')+sub('本回场景','据原文择记')+places.map(([where,p,q,note])=>'<section class="att"><strong>'+h(where)+'</strong><p>'+h(note)+'</p>'+link(toPara(k,p)+'/'+encodeURIComponent(q),'<q>'+h(q)+'</q> ↗','note')+'</section>').join('')+(rr.length?sub('本回人物与衣装','按与所读段落的距离排列'):'')+rr.map(z=>'<section class="att">'+link('cast/'+z.w,h(z.w)+' ↗','name')+'<b>'+h(z.t)+'</b><p>'+h(z.note)+'</p>'+link(toPara(z.n,z.p)+'/'+encodeURIComponent(z.q),'<q>'+h(z.q)+'</q> ↗','note')+'</section>').join(''))
}
function large(id){
 let e=byID[id];if(!e?.f)return;
 pop=id;let c=B(sid(e));
 light.className='large';
 let q=c.p[e.p];let at=Math.max(0,q.indexOf(e.q)-44);
 q=(at?'…':'')+q.slice(at,at+165)+(q.length>at+165?'…':'');
 dialogBox(ci(c.n)+'　'+c.t,'<div class="lightmain"><figure>'+art(e.f,e.title,'',false)+caption(e)+'</figure><blockquote>'+highlight(q,e.q)+'</blockquote></div><div class="lbbar">'+btn('dir:-1',icon('left')+'上幅')+bookLink(c.n,e.p,'读原文',e.q)+btn('notes:'+id,'对读')+btn('dir:1','下幅'+icon('right'))+'</div>',light)
}
function next(d,jump=false){
 const start=byID[jump?cur:pop];
 const seq=mode==='read'&&(mainFigures.includes(start)||start===openedExtra)?(openedExtra?book.flatMap(shown):mainFigures):mainOnly&&mainFigures.includes(start)?mainFigures:figures;
 let i=seq.indexOf(start)+d;
 while(i>=0&&i<seq.length&&!seq[i].f)i+=d;
 const e=seq[i];
 if(e)jump?jumpTo(e):large(e.id);else toast(d>0?'已到全书末幅':'已到全书首幅')
}
function jumpTo(e){
 if(!e)return;
 if(sid(e)!==n||!shown(B(n)).includes(e)){setHash(toPara(sid(e),e.p)+'/'+encodeURIComponent(e.q));return}
 scrollToId('p'+e.p);panel(e,true);par=e.p;
 if(e.p===0)scrollTo(0,0);fixed={y:scrollY};put('loc',loc=[n,par]);$('nav a#r').href='#read/'+n+'/'+par;$$('.tag.on').forEach(x=>x.classList.remove('on'));document.querySelector('[data-tag="'+e.id+'"]')?.classList.add('on');$('#meter').style.width=((par+1)/headings.length*100)+'%'
}
const alias={'狐阿七':'阿七大王','清风与明月':'清风 明月','四圣':'四圣试禅心 黎山老母','孙悟空':'悟空 行者 悟空 孙行者 美猴王 猴王 齐天大圣 孙大圣 弼马温 石猴 心猿','猪八戒':'八戒 悟能 木母 天蓬 猪刚鬣 呆子','沙僧':'悟净 沙和尚 卷帘将 沙悟净','白龙马':'龙马 白马 小龙 龙子','唐僧':'三藏 玄奘 江流 御弟 金蝉子 长老','女儿国国王':'女王 西梁','铁扇公主':'罗刹女 铁扇仙','地涌夫人':'老鼠精 金鼻白毛鼠','二郎神':'小圣 真君 杨戬','哪吒':'哪咤 哪吒三太子'};
let sought='';
function search(initial=''){
 dialogBox('检索全书','<input type="search" class="input" id="query" placeholder="回数、人物、衣物、情节或原文" maxlength="90" aria-label="检索全书"><div id="hits"></div>');
 let input=$('#query');input.value=initial;input.focus();
 let timeout;input.oninput=()=>{clearTimeout(timeout);timeout=setTimeout(()=>{if($('#query'))hits(input.value.trim())},120)};
 hits(initial)
}
let results=[],limit=50;
function hits(term){
 sought=term;results=[];limit=50;
 let k=Number(term.match(/^第?(\d+)回?$/)?.[1]||0);
 if(!term){$('#hits').innerHTML='<p class="desc">常读</p><div class="roster">'+['石猴','花果山','紧箍儿咒','白骨夫人','芭蕉扇','女王','黄风岭','金箍棒','雷音寺','通天河','金鼻白毛鼠','大闹天宫'].map(w=>btn('find:'+w,w)).join('')+'</div>';return}
 let who1=names.filter(w=>w.includes(term)||alias[w]?.includes(term));
 for(let w of who1)results.push(link('cast/'+w,'<small>人物</small><span>'+h(w)+' · 衣装形貌</span>','entry'));
 for(let c of book){
 if(k===c.n||ci(c.n).includes(term)||c.t.includes(term))results.push(link(toPara(c.n),'<small>'+ci(c.n)+'</small><span>'+h(c.t)+'</span>','entry'));
 for(let e of c.sc)if(e.f&&(e.title.includes(term)||k===c.n||ci(c.n)===term))results.push(btn('pic:'+e.id,'<small>'+ci(c.n)+'</small><span>'+highlight(e.title,term)+'</span><em>看图</em>','entry'));
 }
 for(let w of names)for(let r of people[w])if(r.t.includes(term)||r.note.includes(term))results.push(link('cast/'+w+'/'+r.n,'<small>'+ci(r.n)+'</small><span>'+h(w)+' · '+highlight(r.t+' '+r.note,term)+'</span>','entry'));
 for(let c of book)for(let [i,t]of c.p.entries()){
 let pos=t.indexOf(term);if(pos<0)continue;
 results.push(link(toPara(c.n,i)+'/'+encodeURIComponent(term),'<small>'+ci(c.n)+'</small><span>'+(pos>20?'…':'')+highlight(t.slice(Math.max(0,pos-20),pos+term.length+40),term)+(pos+term.length+40<t.length?'…':'')+'</span>','entry'));
 }
 showHits()
}
function showHits(){$('#hits').innerHTML='<p class="desc">'+(results.length?'找到 '+results.length+' 条，含人物、图名与原文段落':'未找到相同字样，可换用书中别名或更短的词。')+'</p>'+results.slice(0,limit).join('')+(results.length>limit?btn('more','再看 50 条','solid'):'')}
function marks(){
 let ar=read('marks',[]);
 dialogBox('我的书签','<div class="assist">'+(mode==='read'?btn('save','收藏当前位置','solid'):'')+link(toPara(loc[0],loc[1]),'续读 · '+ci(loc[0]))+'</div>'+ar.map(([m,p],i)=>'<div class="saved">'+link(toPara(m,p),'<small>'+ci(m)+'</small><span>'+h(B(m).p[p]?.slice(0,42))+'…</span>','entry')+btn('remove:'+i,'移除')+'</div>').join('')+'<p class="desc">进度、书签和字号只保存在当前浏览器中。</p>');
}
function about(){
 dialogBox('版本与画稿','<div class="about"><h3>西游记 · 百回图卷</h3><p>明代长篇小说，通行本署吴承恩。正文选用<a href="https://zh.wikisource.org/zh-hans/西遊記" target="_blank" rel="noopener">维基文库《西游记》百回本</a>的简体显示，保留诗赞。第九回收入陈光蕊、江流儿身世。各回末尾可打开原始修订版。</p><p>为屏幕阅读重新断段，去掉行内异文说明和个别缺字提示，保留底本选用的正文用字。人物与画题另参校<a href="https://www.gutenberg.org/ebooks/23962">古腾堡计划电子本</a>。人物索引收录已整理的条目。原著中的别称、变身和追述可能指向同一人。</p><h3>如何对照</h3><p>正文只排主线插图。扩展图册同时收录主线和细节，可切换为只看主线。从细节图回到书中时，原句旁会补入所选画面。点正文边的朱色序号看图，点图下的回次与题名可核对场景。大图支持方向键逐幅翻阅。图册里的“展开原文”可以接读前后文，从开篇到回末保留全部段落。同段内有多幅图时会共用该段。手机随文插图，宽屏可在对页和随文之间切换。</p><p>原著文字与后配画题分列。图取一事的一瞬，题名有时会交代前因后果。绘稿参考《未尽》的线描与设色，由 AI 辅助绘制和校读。画中五官、色样、纹饰及器物形制有推绘，分格不等于全书逐句图解。具体叙述以同页原文为准。</p><p>转录文本及改编据维基文库贡献者版本，以 <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a> 共享。题字使用 Ma Shan Zheng 字体，见<a href="font-OFL.txt">字体许可</a>。<a href="https://github.com/Omnitrix06/xiyou-huajuan">GitHub 源码</a></p></div>')
}
function route(){
 [tray,light].forEach(t=>{if(t.open)t.close()});loading=true;
 let [v,k,i,key]=location.hash.slice(1).split('/').map(t=>{try{return decodeURIComponent(t)}catch{return ''}});
 mode=['album','cast'].includes(v)?v:'read';mainOnly=mode==='album'&&i==='main';
 if(mode==='cast'){who=people[k]&&Array.isArray(people[k])?k:who}
 else n=+k>0&&+k<=100&&Number.isInteger(+k)?+k:mode==='read'?loc[0]:n;
 if(!B(n))n=1;
 $('nav a#r').href='#read/'+loc[0]+'/'+loc[1];
 $('nav a#a').href='#album/'+n;
 $('nav a#c').href='#cast/'+who;
 $$('nav a').forEach((x,j)=>x.classList.toggle('active',['read','cast','album'][j]===mode));
 $('#meter').style.width='0';window.scrollTo(0,0);app.className=mode;
 if(mode==='read'){par=Math.floor(Math.min(B(n).p.length-1,Math.max(0,k?+i||0:loc[1])));chapter(par,key);$('nav a#r').href='#read/'+n+'/'+par;loc=[n,par];put('loc',loc)}
 if(mode==='album'){album();if(i&&byID[k+'.'+i])large(k+'.'+i);for(let el of $$('.choose .selected,.volumes .selected'))el.parentElement.scrollLeft=el.offsetLeft-el.parentElement.clientWidth/2}
 if(mode==='cast'){portraits();let menu=$('.peoplemenu'),chosen=$('.peoplemenu .selected');if(chosen)menu.scrollLeft=chosen.offsetLeft-menu.clientWidth/2;if(+i)scrollToId('era'+(+i),70)}
 document.title=(mode==='cast'?who+' · 人物衣装':ci(n)+' '+B(n).t)+' | 西游记 · 百回图卷';
 loading=false;requestAnimationFrame(refresh)
}
function saveHere(){
 let ar=read('marks',[]).filter(([k,p])=>k!==n||p!==par);ar.unshift([n,par]);put('marks',ar);toast('已收藏'+ci(n)+'的这一段');if(tray.open)marks()
}
document.addEventListener('click',ev=>{
 let a=ev.target.closest('a');
 if(a&&a.getAttribute('href')?.startsWith('#')){
   if(ev.metaKey||ev.ctrlKey||ev.shiftKey)return;
   ev.preventDefault();setHash(a.getAttribute('href').slice(1));return
 }
 let b=ev.target.closest('[data-do]');if(!b)return;
 let [op,val]=b.dataset.do.split(':');
 switch(op){
 case 'chapter':if(B(n+Number(val)))setHash(mode==='album'?albumUrl(n+Number(val)):mode+'/'+(n+Number(val)));break;
 case 'index':directory();break;
 case 'idxvol':idxvol(+val);break;
 case 'toggle':view=view==='pair'?'inline':'pair';put('view',view);chapter(par,openedExtra?.p===par?openedExtra.q:'');break;
 case 'size':scale=Math.max(16,Math.min(28,scale+(+val)));put('font',scale);document.documentElement.style.setProperty('--fs',scale+'px');if(par)scrollToId('p'+par);break;
 case 'pic':large(val);break;
 case 'dir':next(+val);break;
 case 'jumpdir':next(+val,true);break;
 case 'jump':case 'readpic':jumpTo(byID[val]);break;
 case 'notes':details(val);break;
 case 'flow':if(byID[val])flow(byID[val]);break;
 case 'save':saveHere();break;
 case 'mark':marks();break;
 case 'remove':{let ar=read('marks',[]);ar.splice(+val,1);put('marks',ar);marks();break}
 case 'search':search();break;
 case 'find':search(val==='大闹天宫'?'天宫':val);break;
 case 'people':listPeople();break;
 case 'study':study(val);break;
 case 'searchname':search(who);break;
 case 'era':scrollToId('era'+val,66);break;
 case 'ruler':ruler();break;
 case 'more':limit+=50;showHits();break;
 case 'about':about();break;
 case 'top':scrollTo(0,0);break;
 case 'close':b.closest('dialog').close();break
 }
});
[tray,light].forEach(el=>el.addEventListener('click',ev=>{if(ev.target!==el)return;let b=el.getBoundingClientRect();if(ev.clientX<b.left||ev.clientX>b.right||ev.clientY<b.top||ev.clientY>b.bottom)el.close()}));
document.addEventListener('keydown',ev=>{
 if(ev.ctrlKey||ev.altKey||ev.metaKey||ev.target.matches('input,textarea,select'))return;
 if(light.open){if(light.className==='large'&&['ArrowRight','ArrowLeft'].includes(ev.key))next(ev.key==='ArrowRight'?1:-1);return}
 if(tray.open)return;
 if(ev.key==='/'){ev.preventDefault();search();return}
 if(mode!=='cast'&&['ArrowLeft','ArrowRight'].includes(ev.key)){
 let m=n+(ev.key==='ArrowRight'?1:-1);if(B(m))setHash(mode+'/'+m);
 }
});
light.addEventListener('touchstart',ev=>{light.sx=ev.changedTouches[0].clientX;light.sy=ev.changedTouches[0].clientY},{passive:true});
light.addEventListener('touchend',ev=>{let dx=ev.changedTouches[0].clientX-light.sx,dy=ev.changedTouches[0].clientY-light.sy;if(light.className==='large'&&Math.abs(dx)>65&&Math.abs(dy)<40&&window.visualViewport.scale===1)next(dx<0?1:-1)},{passive:true});
addEventListener('hashchange',route);history.scrollRestoration='manual';
route();
