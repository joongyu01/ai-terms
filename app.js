'use strict';
const $ = s => document.querySelector(s);
const icons = {
  book:'M12 6Q6 3 2 5v14q4-2 10 1 6-3 10-1V5q-4-2-10 1v14',
  cards:'M7 7h14v13H7zM3 16V3h14M11 12h6m-6 4h4',
  quiz:'M8 5H5v16h14V5h-3M9 3h6v4H9zM9 14l2 2 4-5',
  list:'M8 6h13M8 12h13M8 18h13M3 6h.5M3 12h.5M3 18h.5',
  search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  left:'M15 5l-7 7 7 7', right:'M9 5l7 7-7 7', check:'M4 12l5 5L20 6',
  save:'M6 4q0-1 1-1h10q1 0 1 1v17l-6-4-6 4z',
  shuffle:'M3 6h2c6 0 8 12 13 12h3m-3-3 3 3-3 3M3 18h2q2 0 4-3m6-7q2-2 3-2h3m-3-3 3 3-3 3',
  x:'M6 6l12 12M6 18L18 6',
  bulb:'M9 17c0-3-4-3-4-8a7 7 0 1 1 14 0c0 5-4 5-4 8zM10 21h4'
};
function icon(k){
  return '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+icons[k]+'"/></svg>';
}
document.querySelectorAll('[data-icon]').forEach(el=>el.insertAdjacentHTML('afterbegin',icon(el.dataset.icon)));
const key='ai-vocab-v1';
let state={done:[],saved:[],wrong:[],id:1};
try { Object.assign(state,JSON.parse(localStorage.getItem(key))); } catch {}
function persist(){
  try { localStorage.setItem(key,JSON.stringify(state)); }
  catch { $('footer').textContent='브라우저 저장소를 사용할 수 없어 새로고침하면 기록이 사라져요.'; }
}
const has=(type,id)=>state[type].includes(id);
function setFlag(type,id,value){
  state[type]=state[type].filter(v=>v!==id);
  if(value)state[type].push(id);
  persist();
}
let quiz=false,filter='all',current=terms[state.id-1]||terms[0],pool=[],answer='',options=[];
for(const [n,title] of new Map(terms.map(t=>[t.n,t.chapter]))){
  $('#chapter').add(new Option(n+'장 · '+title,n));
}
const norm=s=>s.toLowerCase().replace(/[\s·-]/g,'');
function matches(t){
  const q=norm($('#search').value);
  return (!$('#chapter').value||t.n===Number($('#chapter').value)) &&
    (!q||[t.name,t.en,t.meaning,t.example].some(x=>norm(x).includes(q))) &&
    (filter==='all'||(filter==='core'?t.core:filter==='todo'?!has('done',t.id):has(filter,t.id)));
}
function updatePool(keep=true){
  pool=terms.filter(matches);
  if(keep&&pool.includes(current))return;
  const q=norm($('#search').value);
  current=(q&&pool.find(t=>norm(t.name)===q))||pool[0];
}
function drawList(){
  $('#count').textContent=state.done.length;
  $('progress').value=state.done.length;
  $('#total').textContent=pool.length+'개';
  $('#scope').textContent=$('#chapter').value?$('#chapter').selectedOptions[0].text:'전체 단원';
  $('#pos').textContent=pool.length?(pool.indexOf(current)+1)+' / '+pool.length:'';
  document.querySelectorAll('[data-f]').forEach(b=>b.setAttribute('aria-pressed',filter===b.dataset.f));
  $('#list').innerHTML=pool.map((t,i)=>{
    const label=quiz?'문제 '+(i+1):t.name;
    return '<button class="row" data-id="'+t.id+'" aria-current="'+(t===current)+'"><small>'+t.n+'장</small><span>'+label+'</span>'+
      (has('saved',t.id)?'<i class="marked" aria-label="저장됨">'+icon('save')+'</i>':'')+
      (has('wrong',t.id)?'<i class="miss" aria-label="오답">!</i>':has('done',t.id)?'<i class="ok" aria-label="학습 완료">'+icon('check')+'</i>':'')+'</button>';
  }).join('')||'<p class="blank">조건에 맞는 단어가 없어요.</p><button class="reset">전체 보기</button>';
  const row=$('[aria-current="true"]'),list=$('#list');
  if(row&&(row.offsetTop<list.scrollTop||row.offsetTop+row.offsetHeight>list.scrollTop+list.clientHeight))
    list.scrollTop=row.offsetTop-80;
}
function info(t){
  return '<h1>'+t.name+'</h1><div class="english">'+t.en+'</div><p class="meaning">'+t.meaning+'</p>'+
    '<div class="example"><b>'+icon('bulb')+'예를 들면</b><p>'+t.example+'</p></div>';
}
function render(){
  drawList();
  $('#learn').setAttribute('aria-pressed',!quiz);
  $('#quiz').setAttribute('aria-pressed',quiz);
  $('.steps').hidden=!current;
  $('#shuffle').disabled=pool.length<2;
  if(!current){
    const hint={saved:'단어 옆의 책갈피를 눌러 저장해 봐.',wrong:'틀린 문제가 생기면 여기에 모아 둘게.',todo:'이 범위의 학습을 마쳤어!'}[filter];
    $('#content').innerHTML='<section class="empty"><h2>표시할 단어가 없어.</h2><p>'+($('#search').value?'검색어를 바꿔 봐.':hint||'다른 단원을 골라 봐.')+'</p><button class="reset">전체 보기</button></section>';
    return;
  }
  const t=current, saved=has('saved',t.id),done=has('done',t.id);
  const meta='<div class="meta"><span>'+t.n+'장 · '+t.chapter+'</span>'+(t.core?'<em>핵심</em>':'')+
    '<button id="save" class="icon" aria-pressed="'+saved+'" aria-label="'+(saved?'저장 취소':'단어 저장')+'">'+icon('save')+'</button></div>';
  const choices=options.map((o,i)=>{
    const mark=!answer?'':o===t.name?'correct':o===answer?'incorrect':'';
    return '<button class="choice '+mark+'" data-i="'+i+'" '+(answer?'disabled':'')+'><span>'+(i+1)+'</span>'+o+(mark?icon(mark==='correct'?'check':'x'):'')+'</button>';
  }).join('');
  const result=answer?'<div class="feedback" role="status"><b>'+(answer===t.name?'정답이야!':'다시 기억해 봐. 정답은 '+t.name+'.')+'</b><p>'+t.why+'</p></div>':'';
  $('#content').innerHTML=(!quiz?'<section class="term">'+meta+info(t)+'</section>':'')+
    '<section class="practice">'+(quiz?meta:'')+'<div class="kicker"><b>Q</b> 연습 문제 <small>4지선다</small></div><h2>'+t.q+'</h2><div class="choices">'+choices+'</div>'+result+'</section>'+
    (quiz&&answer?'<section class="term recap">'+info(t)+'</section>':'');
  $('#done').innerHTML=icon('check')+(done?'학습 완료됨':'학습 완료');
  $('#done').setAttribute('aria-pressed',done);
  $('#prev').disabled=$('#next').disabled=pool.length<2&&matches(t);
}
function show(top=true){
  answer='';
  if(current){
    state.id=current.id;persist();
    options=[current.name,...current.other];
    for(let i=3;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [options[i],options[j]]=[options[j],options[i]];
    }
  }
  render();
  if(top||!document.body.classList.contains('drawer'))window.scrollTo(0,0);
}
function step(delta){
  if(!current||pool.length===1&&matches(current))return;
  const index=pool.indexOf(current),old=current;
  updatePool();
  if(pool.length){
    const pos=pool.includes(old)?pool.indexOf(old)+delta:index+(delta<0?-1:0);
    current=pool[(pos+pool.length)%pool.length];
  }
  show();
}
function choose(i){
  if(answer||!current)return;
  answer=options[i];
  setFlag('wrong',current.id,answer!==current.name);
  setFlag('done',current.id,answer===current.name);
  render();
  $('.feedback').scrollIntoView({block:'nearest'});
}
function drawer(open){
  document.body.classList.toggle('drawer',open);
  $('#shade').hidden=!open;
  if(open){drawList();$('#search').focus();}
}
$('#open').onclick=()=>drawer(true);
$('#close').onclick=$('#shade').onclick=()=>drawer(false);
$('#learn').onclick=()=>{if(quiz){quiz=false;updatePool();show();}};
$('#quiz').onclick=()=>{if(!quiz){quiz=true;updatePool();show();}};
$('#prev').onclick=()=>step(-1);
$('#next').onclick=()=>step(1);
$('#shuffle').onclick=()=>{
  const old=current;
  updatePool();
  const rest=pool.filter(t=>t!==old);
  if(rest.length)current=rest[Math.floor(Math.random()*rest.length)];
  show();
};
$('#done').onclick=()=>{
  setFlag('done',current.id,!has('done',current.id));
  if(has('done',current.id) && (pool.length>1||!matches(current)))step(1);else render();
};
function refresh(){updatePool(false);show(false);}
$('#search').oninput=$('#chapter').onchange=refresh;
$('#search').onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){drawer(false);e.target.blur();window.scrollTo(0,0);}};
document.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b)return;
  if(b.matches('.row')){
    current=terms[Number(b.dataset.id)-1];drawer(false);show();
  }else if(b.dataset.f){
    filter=b.dataset.f;refresh();
  }else if(b.matches('.reset')){
    filter='all';$('#search').value=$('#chapter').value='';refresh();
  }else if(b.id==='save'){
    setFlag('saved',current.id,!has('saved',current.id));
    if(filter==='saved'&&!has('saved',current.id))step(1);else render();
  }else if(b.matches('.choice'))choose(Number(b.dataset.i));
});
document.addEventListener('keydown',e=>{
  if(e.key==='Escape')drawer(false);
  if(e.target.matches('input,select')||e.altKey||e.ctrlKey||e.metaKey||document.body.classList.contains('drawer'))return;
  if(e.key==='ArrowRight')step(1);
  if(e.key==='ArrowLeft')step(-1);
  if(/^[1-4]$/.test(e.key))choose(Number(e.key)-1);
});
updatePool();show();
