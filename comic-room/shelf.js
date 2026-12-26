const $=id=>document.getElementById(id);
const icons={shelf:'M3 4v16M7 4v16M11 5v15M15 5l5 14M2 20h20',search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',heart:'M12 21L4 13C-2 6 7 0 12 7 17 0 26 6 20 13Z',sound:'M3 15v-3a9 9 0 1 1 18 0v3M3 13h4v8H5a2 2 0 0 1-2-2zm18 0h-4v8h2a2 2 0 0 0 2-2z',more:'M4 12h1m6 0h1m6 0h1'};
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path stroke-linecap="round" stroke-width="'+(k==='more'?3:1.8)+'" d="'+icons[k]+'"/></svg>';
function node(tag,txt='',cls=''){let n=document.createElement(tag);n.textContent=txt;n.className=cls;return n}
function button(parent,txt,fn,cls=''){const el=node('button',txt,cls);el.type='button';el.onclick=fn;parent.append(el);return el}
const baseCats=['생활만화','문학만화','AI와 미래'];
const rows=[
 ['winter-tree','겨울 나무와의 대화','10장 · 80컷','winter-tree/page-01.jpg?v=ink2',0],
 ['gosangol-winter','고산골 겨울 나들이','5장 · 40컷','gosangol-winter/cover.webp',0],
 ['next-move','내 삶의 다음 한 수','10쪽 · 40컷','next-move/pages/01.webp',0,'sw','#60533c'],
 ['login','오늘도 세상은 로그인 중','31쪽 · 124컷','login/pages/01.webp',0,'nw','#405967'],
 ['daemyeong','대명동 방 한 칸','14쪽 · 56컷','daemyeong/01.webp',0],
 ['juri-moon','주리못에 뜨는 달','9쪽 · 36컷','juri-moon/pages/01.webp',1,'ne','#433644'],
 ['names','이름이 내리는 정류장','11회','01.webp',1],
 ['studio','노래가 머문 화실','9회','studio/01.webp',1],
 ['gaulbi','가을비가 묻는 길','13회','gaulbi/01.webp',1,'half','#27344b'],
 ['ai-staff','퇴직했더니 AI 직원 열 명이 출근했다','10쪽 · 40컷','ai-staff/pages/01.webp',2,'nw','#2e4257'],
 ['2047','2047, 내일을 코딩하다','10회','2047/01.webp',2,'half','#1c3642']];
const base=rows.map(([id,title,sub,cover,c,tile,tone])=>({id,title,sub,cover,cat:baseCats[c],tile,tone,author:'명도재 이명우',audio:['gosangol-winter','winter-tree'].includes(id),href:['2047','names','studio','gaulbi'].includes(id)?'#'+id+(id==='studio'?'/1':''):id+'/'}));
const tabs={all:'도서 진열장',likes:'찜한 만화',recent:'최근 본 만화',mine:'내 책장'};
let current='',filter='',library=[],local=[],published=[],cats=[],order='default',query='',db,serial=0;
const urls=[];
const read=(key,fallback=[])=>{try{return JSON.parse(localStorage.getItem('md-shelf:'+key))??fallback}catch{return fallback}};
const save=(key,data)=>{try{localStorage.setItem('md-shelf:'+key,JSON.stringify(data))}catch{message('브라우저에서 저장을 허용해 주세요.')}};
let star=read('star'),seen=read('seen'),extra=read('lists'),moves=read('moves',{}),timeout;
function message(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(timeout);timeout=setTimeout(()=>$('toast').hidden=true,3300)}
function openDB(){return new Promise((ok,no)=>{const r=indexedDB.open('myeongdo-comics-v1',1);r.onupgradeneeded=()=>r.result.createObjectStore('shelf',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})}
async function store(action,arg){db??=await openDB();return new Promise((ok,no)=>{const t=db.transaction('shelf',action==='getAll'||action==='get'?'readonly':'readwrite');const r=t.objectStore('shelf')[action](arg);t.oncomplete=()=>ok(r.result);t.onabort=t.onerror=()=>no(t.error)})}
async function manifest(){const r=await fetch('additions/books.json',{cache:'no-cache'});if(!r.ok)throw Error();const books=await r.json();if(!Array.isArray(books))throw Error();return books}
function merge(){
 for(const u of urls)URL.revokeObjectURL(u);urls.length=0;
 const pubids=new Set(published.map(b=>b.id));
 const mine=local.filter(b=>!pubids.has(b.id)).map(b=>{const cover=b.art&&URL.createObjectURL(b.art);if(cover)urls.push(cover);return {...b,cover,mine:true}});
 library=[...mine,...published,...base].map(b=>({...b,cat:moves[b.id]||b.cat}));
 cats=[...new Set([...baseCats,...extra,...library.map(b=>b.cat)])];
 if(!cats.includes(filter))filter='';
}
async function reload(){
 let tag=++serial;
 const [l,p]=await Promise.all([store('getAll').catch(()=>[]),manifest().catch(()=>null)]);
 if(tag!==serial)return;
 local=l.sort((a,b)=>b.date-a.date);if(p)published=p;merge();paint();
}
export function setTab(name){const t=tabs[name]?name:'all';document.querySelectorAll('#tabs a').forEach(a=>{if(a.hash==='#'+t)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')})}
export function shelf(main,series,name){
 current=tabs[name]?name:'all';filter='';query='';order='default';
 main.innerHTML=(current==='all'?'<div class="mural"><img src="room-art.webp" alt="사람과 로봇이 함께 책을 읽는 명도재 만화방" width="2172" height="724" fetchpriority="high"></div>':'')+
 '<div class="tools"><div class="shelfTitle">'+icon('shelf')+'<h1>'+tabs[current]+'</h1><span id="total"></span></div><div class="toolRight"><label class="search">'+icon('search')+'<input type="search" id="findBook" placeholder="제목이나 작가 검색" aria-label="제목이나 작가 검색"></label><select id="sort" aria-label="정렬"><option value="default">'+(current==='recent'?'최근 본 순서':'진열 순서')+'</option><option value="abc">가나다순</option><option value="liked">찜한 순서</option></select></div></div><div class="lists" id="sections"></div><div id="shelves"></div>';
 $('findBook').oninput=e=>{query=e.target.value.trim().toLowerCase();paint()};$('sort').onchange=e=>{order=e.target.value;paint()};
 merge();paint();reload()
}
function liked(b){return star.includes(b.id)}
function record(b){seen=[b.id,...seen.filter(s=>s!==b.id)].slice(0,100);save('seen',seen)}
function card(b){
 const li=node('li','',b.mine?'volume mine':'volume'),a=node('a');a.href=b.href||b.url||'#';
 if(b.url){a.target='_blank';a.rel='noopener noreferrer'}
 a.onclick=e=>{record(b);if(!b.href&&!b.url){e.preventDefault();showBook(b)}};
 const front=node('div','','front');
 if(b.cover){let img=node('img');img.alt='';img.loading='lazy';img.src=b.cover;
 if(b.tile){const art=node('div','','coverArt');img.className=b.tile==='half'?'half':'tile '+b.tile;art.append(img);const label=node('div',b.title,'jacket');label.style.background=b.tone;label.append(node('em',b.author));front.append(art,label)}
 else front.append(img);
 img.onerror=()=>front.replaceChildren(node('div',b.title,'blank'))
 }else front.append(node('div',b.title,'blank'));
 if(b.audio||b.mine){let chip=node('span','','tag');if(b.audio)chip.innerHTML=icon('sound')+'오디오';else chip.textContent='내 책장';front.append(chip)}
 a.append(front,node('h3',b.title),node('small',b.mine?'이 기기 · '+b.author:(b.sub||b.author)));if(b.intro)a.title=b.intro;li.append(a);
 const heart=button(li,'',()=>{star=liked(b)?star.filter(x=>x!==b.id):[b.id,...star];save('star',star);if(current==='likes'||order==='liked')paint();else heart.setAttribute('aria-pressed',liked(b));message(liked(b)?'찜한 만화에 담았습니다.':'찜을 해제했습니다.')},'fav');
 heart.innerHTML=icon('heart');heart.setAttribute('aria-pressed',liked(b));heart.setAttribute('aria-label',b.title+' 찜');
 const edit=button(li,'',()=>manage(b),'edit');edit.innerHTML=icon('more');edit.setAttribute('aria-label',b.title+' 관리');edit.title='목록 이동 및 관리';return li
}
function paint(){
 if(!$('sections'))return;
 const menu=$('sections'),shelves=$('shelves');menu.replaceChildren();shelves.replaceChildren();
 let list=library.filter(b=>(current==='likes'?liked(b):current==='recent'?seen.includes(b.id):current==='mine'?b.mine:true)&&[b.title,b.author,b.intro,b.cat].join(' ').toLowerCase().includes(query));
 if(current==='recent')list.sort((a,b)=>seen.indexOf(a.id)-seen.indexOf(b.id));
 if(order==='abc')list.sort((a,b)=>a.title.localeCompare(b.title,'ko'));
 if(order==='liked')list.sort((a,b)=>(liked(a)?star.indexOf(a.id):1e5)-(liked(b)?star.indexOf(b.id):1e5));
 for(const c of ['',...cats]){const t=button(menu,c||'전체',()=>{filter=c;paint()});t.setAttribute('aria-pressed',c===filter)}
 button(menu,'＋ 새 목록',()=>categoryBox(),'newList');
 if(filter)list=list.filter(b=>b.cat===filter);
 $('total').textContent=list.length+'권';
 if(current==='mine'){const h=node('p','이 브라우저에 저장한 만화입니다. 표지의 ⋯ 버튼에서 수정하거나 공개 등록용 파일을 받을 수 있습니다.','dim');shelves.append(h)}
 const groups=filter?[filter]:(current==='recent'||order!=='default'?['']:cats);
 let shown=0;
 for(const c of groups){
  const items=list.filter(b=>!c||b.cat===c);
  if(!items.length&&!(current==='all'&&!query&&(filter||extra.includes(c))))continue;
  shown++;
  const bay=node('section','','bay'),top=node('div','','bayHead');
  if(c){top.append(node('h2',c),node('small',items.length+'권'));if(extra.includes(c)&&!baseCats.includes(c))button(top,'관리',()=>categoryBox(c),'sectionEdit');button(top,'＋ 이 목록에 추가',()=>editor(c),'plus');bay.append(top)}
  const ul=node('ul','',items.length?'books':'empty');if(items.length)items.forEach(b=>ul.append(card(b)));else ul.append(node('li','첫 만화를 이곳에 진열해 보세요.'));bay.append(ul);shelves.append(bay)
 }
 if(!shown){const empty=node('div','','empty');empty.append(node('h3',query?'검색 결과가 없습니다.':'아직 진열된 만화가 없습니다.'),node('p',query?'다른 단어로 찾아보세요.':current==='likes'?'표지의 하트를 누르면 이곳에 모입니다.':current==='recent'?'열어 본 만화가 여기에 표시됩니다.':'만화를 추가해 나만의 책장을 채워 보세요.'));if(query)button(empty,'검색 초기화',()=>{query='';filter='';$('findBook').value='';paint()},'button');else button(empty,'＋ 만화 추가',()=>editor(filter),'addBook');shelves.append(empty)}
}
const dlg=$('manage'),body=$('manageBody');
function dialog(title){$('manageTitle').textContent=title;body.replaceChildren();dlg.showModal()}
function selectCats(el,c){el.replaceChildren();cats.forEach(t=>el.add(new Option(t,t,false,t===c)))}
function categoryBox(old=''){
 dialog(old?'진열 목록 관리':'새 목록 만들기');
 let label=node('label','목록 이름'),input=node('input');input.value=old;input.placeholder='예) 대구 골목 이야기';input.maxLength=22;label.append(input);body.append(label,node('p','목록과 배치 변경은 이 브라우저에 저장됩니다.'));
 const err=node('div');err.setAttribute('role','alert');const bar=node('div','','formActions');body.append(err,bar);
 if(old)button(bar,'목록 삭제',()=>{if(library.some(b=>b.cat===old)){err.textContent='먼저 이 목록의 만화를 다른 목록으로 옮겨 주세요.';return}extra=extra.filter(c=>c!==old);save('lists',extra);filter='';dlg.close();merge();paint()},'danger');
 const done=button(bar,old?'변경하기':'목록 만들기',async()=>{
 const c=input.value.trim();if(!c||c==='전체'||(c!==old&&cats.includes(c))){err.textContent='새로운 목록 이름을 입력해 주세요.';return}
 if(old){for(const b of library.filter(b=>b.cat===old)){if(b.mine){const x=await store('get',b.id);x.cat=c;await store('put',x);local.find(z=>z.id===b.id).cat=c}else moves[b.id]=c}save('moves',moves)}
 extra=old?extra.map(x=>x===old?c:x):[...extra,c];save('lists',extra);dlg.close();merge();filter=c;query='';if($('findBook'))$('findBook').value='';paint();message('목록을 저장했습니다.')},'addBook');
 input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing)done.click()};input.focus()
}
for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>b.closest('dialog').close();
$('add').onclick=()=>editor(filter);
let kind,editing,files=[],art,artURL='',readerURLs=[],loadId=0,readId=0;
const form=$('bookForm');
function applyArt(blob){
 if(artURL)URL.revokeObjectURL(artURL);art=blob;artURL=blob?URL.createObjectURL(blob):'';
 $('coverPick').style.backgroundImage=blob?'url("'+artURL+'")':'none';
 $('coverPick').firstElementChild.textContent=blob?'표지 변경':'표지 선택'
}
function changeType(t){
 kind=t;files=[];loadId++;$('urlInput').hidden=t!=='link';$('localInput').hidden=t==='link';$('pick').value='';$('pick').multiple=t==='pages';$('pick').accept=t==='pages'?'image/png,image/jpeg,image/webp,image/gif':'.html,.htm,.pdf';$('pickerText').textContent=t==='pages'?'그림 선택 · 여러 장 가능':'오디오 만화책 HTML 또는 PDF 선택';$('filename').textContent='';$('order').replaceChildren();$('problem').textContent='';
 for(const b of $('types').children)b.setAttribute('aria-pressed',b.dataset.type===t)
}
for(const b of $('types').children)b.onclick=()=>{if(b.dataset.type!==kind)changeType(b.dataset.type)};
function editor(c,b=null){
 form.reset();editing=b;changeType(b?.kind||'comic');selectCats($('sectionSelect'),c);if(!c)$('sectionSelect').selectedIndex=0;
 $('editorTitle').textContent=b?'만화 수정':'새 만화 추가';$('save').textContent=b?'수정 내용 저장':'내 책장에 저장';
 applyArt(b?.art);
 if(b){$('bookTitle').value=b.title;$('author').value=b.author;$('intro').value=b.intro||'';$('url').value=b.url||'';files=b.files||[];syncFiles()}
 $('editor').showModal()
}
function syncFiles(){
 $('filename').textContent=files.length?(files.length===1?files[0].name:files.length+'장 · 위에서부터 읽는 순서'):'';
 const o=$('order');o.replaceChildren();if(kind!=='pages')return;
 files.forEach((f,i)=>{const row=node('div');row.append(node('span',(i+1)+'. '+f.name));for(const j of [-1,1]){const btn=button(row,j<0?'↑':'↓',()=>{[files[i],files[i+j]]=[files[i+j],files[i]];syncFiles()});btn.disabled=!files[i+j];btn.setAttribute('aria-label',f.name+(j<0?' 위로':' 아래로'))}o.append(row)})
}
const picOK=f=>/^image\/(png|jpeg|webp|gif)$/.test(f.type);
$('pick').onchange=async e=>{
 const id=++loadId;const picked=[...e.target.files];if(!picked.length)return;
 $('problem').textContent='';files=picked;
 if(kind==='pages')files.sort((a,b)=>a.name.localeCompare(b.name,'ko',{numeric:true}));
 syncFiles();
 const f=files[0];let title=f.name.replace(/\.[^.]+$/,'').replaceAll('_',' ');
 if(kind==='pages'&&picOK(f)&&!art)applyArt(f);
 if(kind==='comic'&&/\.html?$/i.test(f.name)){
  const first=await f.slice(0,8500000).text();if(id!==loadId)return;
  const heading=first.match(/<title[^>]*>([^<]+)<\/title>/i);
  if(heading)title=heading[1].split(' · ')[0].trim();
  const png=first.match(/const frames\s*=\s*\[\s*"([A-Za-z0-9+/=]+)"/);
  if(!art&&png&&png[1].startsWith('iVBOR')){try{applyArt(new Blob([Uint8Array.from(atob(png[1]),c=>c.charCodeAt(0))],{type:'image/png'}))}catch{}}
 }
 if(!$('bookTitle').value)$('bookTitle').value=title.slice(0,90)
}
$('cover').onchange=e=>{let f=e.target.files[0];if(f&&picOK(f))applyArt(f)};
form.onsubmit=async e=>{
 e.preventDefault();$('problem').textContent='';const title=$('bookTitle').value.trim(),author=$('author').value.trim()||'명도재 이명우',cat=$('sectionSelect').value;
 $('save').disabled=true;
 try{
 if(!title||!cat)throw Error('제목과 목록을 확인해 주세요.');
 if(library.some(b=>b.id!==editing?.id&&b.title.trim().normalize().toLowerCase()===title.normalize().toLowerCase()))throw Error('이미 진열된 제목입니다. 다른 제목을 입력해 주세요.');
 let url='',audio=false;
 if(kind==='link'){url=$('url').value.trim();if(!/^https?:\/\//i.test(url))throw Error('http 또는 https로 시작하는 주소를 입력해 주세요.')}
 else{
 if(!files.length||files.some(f=>!f.size))throw Error('읽을 수 있는 파일을 선택해 주세요.');
 if(kind==='pages'&&!files.every(picOK))throw Error('PNG, JPG, GIF, WebP 그림만 선택해 주세요.');
 if(kind==='comic'&&!/\.(html?|pdf)$/i.test(files[0].name))throw Error('HTML 또는 PDF 파일을 선택해 주세요.');
 if(kind==='comic'&&/\.html?$/i.test(files[0].name))audio=/<audio\b|new Audio\(/i.test(await files[0].slice(0,250000).text())
 }
 const book={id:editing?.id||'md-'+crypto.randomUUID(),cat,kind,title,author,art,files,url,audio,intro:$('intro').value.trim(),date:editing?.date||Date.now(),sub:kind==='link'?'웹 만화':kind==='pages'?files.length+'쪽':audio?'오디오 만화':/pdf$/i.test(files[0].name)?'PDF 만화':'HTML 만화'};
 await store('put',book);$('editor').close();if(location.hash!=='#mine')location.hash='mine';else {query='';$('findBook').value='';filter='';await reload()}
 message('「'+cat+'」에 저장했습니다. 이 브라우저에서 볼 수 있습니다.')
 }catch(err){$('problem').textContent=err.name==='Error'?err.message:'브라우저 저장 공간이나 접근 권한을 확인해 주세요.'}finally{$('save').disabled=false}
};
function manage(b){
 dialog(b.title);body.append(node('p',b.author+' · '+b.sub+(b.intro?' · '+b.intro:'')));
 if(b.mine){
 const actions=node('div','','manageNav');body.append(actions);
 button(actions,'작품 열기',()=>{dlg.close();record(b);if(b.url)window.open(b.url,'_blank','noopener');else showBook(b)});
 button(actions,'수정 · 목록 이동',()=>{dlg.close();editor(b.cat,b)});
 button(actions,'삭제',async()=>{if(!confirm('이 기기의 내 책장에서 「'+b.title+'」을 삭제할까요?'))return;await store('delete',b.id);dlg.close();await reload()},'danger');
 body.append(node('hr'),node('b','만화방 운영자용 공개 등록'),node('p','아래에서 등록용 ZIP을 받아 압축을 푼 뒤, 안의 파일을 모두 GitHub 등록 폴더에 올려 저장하세요. 목록 파일도 함께 올려야 합니다. 공개할 권리가 있는 자료만 올려 주세요.'));
 const exp=button(body,'공개 등록용 ZIP 받기',async()=>{exp.disabled=true;exp.textContent='파일 준비 중…';try{const mod=await import('./publish.js?v=1');await mod.pack(b,await manifest());exp.textContent='ZIP 다시 받기'}catch(err){exp.textContent='다시 시도';body.append(node('p',err.message||'목록을 다시 읽은 뒤 시도해 주세요.'))}finally{exp.disabled=false}},'addBook');
 const link=node('a','GitHub 등록 폴더 열기 ↗');link.href='https://github.com/mmwwoo-lab/myeongdo/upload/main/comic-room/additions';link.target='_blank';link.rel='noopener';const par=node('p');par.append(link);body.append(par,node('small','저장소 쓰기 권한이 필요합니다. 한 작품씩 공개 반영을 확인한 뒤 다음 작품을 등록하세요.'))
 }else{
 const sl=node('select');selectCats(sl,b.cat);sl.setAttribute('aria-label','이동할 목록');body.append(sl);
 button(body,'목록 이동',()=>{moves[b.id]=sl.value;save('moves',moves);dlg.close();merge();filter='';paint();message('이 브라우저의 목록 배치를 변경했습니다.')},'button');
 body.append(node('p','목록 이동은 이 브라우저에서만 적용됩니다. 공개 원본은 유지됩니다.'))
 }
}
function readerUrl(blob){const u=URL.createObjectURL(blob);readerURLs.push(u);return u}
async function showBook(b){
 const cn=$('canvas'),id=++readId;$('viewTitle').textContent=b.title;cn.replaceChildren(node('p','책을 여는 중입니다…'));$('viewer').showModal();
 try{
 let pages=b.files;
 if(!b.mine){
  pages=[];
  for(const info of b.parts){const chunks=[];for(const path of info.paths){if(!/^md-[0-9a-f-]+\.bin$/.test(path))throw Error();let r=await fetch('additions/'+path);if(!r.ok)throw Error();chunks.push(await r.blob())}pages.push(new File(chunks,info.name,{type:info.type}))}
 }
 if(id!==readId)return;cn.replaceChildren();
 if(b.kind==='pages'){
  let i=0;const im=node('img'),bar=node('div','','controls'),counter=node('b');
  const prev=button(bar,'‹ 이전',()=>{i--;draw()},'button');bar.append(counter);
  const next=button(bar,'다음 ›',()=>{i++;draw()},'button');const src=pages.map(readerUrl);
  function draw(){im.src=src[i];im.alt=b.title+' '+(i+1)+'쪽';counter.textContent=(i+1)+' / '+src.length;prev.disabled=i===0;next.disabled=i===src.length-1}
  cn.append(im,bar);draw()
 }else if(/\.pdf$/i.test(pages[0].name)){
 const obj=node('object');obj.type='application/pdf';obj.data=readerUrl(new Blob([pages[0]],{type:'application/pdf'}));const download=node('a','PDF 내려받기');download.href=obj.data;download.download=b.title+'.pdf';cn.append(obj,download)
 }else{
 const doc=node('iframe');doc.title=b.title;doc.setAttribute('sandbox','allow-scripts');doc.setAttribute('allow','fullscreen');doc.src=readerUrl(new Blob([pages[0]],{type:'text/html;charset=utf-8'}));cn.append(doc)
 }
 }catch{cn.replaceChildren(node('p','책을 불러오지 못했습니다. 파일을 확인해 주세요.'))}
}
$('viewer').onclose=()=>{readId++;$('canvas').replaceChildren();readerURLs.forEach(u=>URL.revokeObjectURL(u));readerURLs=[];if(current==='recent')paint()};
$('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():$('viewer').requestFullscreen();if(!document.fullscreenEnabled)$('full').hidden=true;
document.addEventListener('fullscreenchange',()=>{$('full').textContent=document.fullscreenElement?'축소':'전체 화면'});
