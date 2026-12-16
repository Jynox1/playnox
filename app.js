const grid=document.querySelector('#grid'),partyGrid=document.querySelector('#party-grid'),search=document.querySelector('#search'),modal=document.querySelector('#modal');
let category='Todos',feed=[],visibleCount=24,page=0,loading=false,feedDone=false;
const PAGE_SIZE=100;
const GM_FEED='https://gamemonetize.com/feed.php?format=0&num='+PAGE_SIZE+'&page=';
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function classify(g){
 const c=String(g.category||'').toLowerCase(),t=String(g.title||'').toLowerCase();
 if(/multiplayer|\.io|io game/.test(c)||/multiplayer|2 player|2-player|\.io/.test(t))return 'Multijugador';
 if(/racing|race|car|bike/.test(c)||/racing|race|drift|car |truck|motorbike|parking|bmx/.test(t))return 'Carreras';
 if(/sports|soccer|basketball/.test(c)||/football|soccer|basketball|tennis|pool|golf/.test(t))return 'Deportes';
 if(/puzzle|puzzles|mahjong|bejeweled/.test(c)||/puzzle|mahjong|2048|match|block|brain|word/.test(t))return 'Puzzle';
 if(/action|shooting|fighting/.test(c)||/shoot|warrior|zombie|fight|battle|gun|survival/.test(t))return 'Acción';
 return 'Casuales';
}
function gameCard(g){
 const a=document.createElement('article');a.className='game-card';a.innerHTML=`<div class="game-art"><img loading="lazy" src="${esc(g.thumb||'')}" alt="${esc(g.title)}" onerror="this.style.display='none'"><span class="game-kind">${esc(classify(g).toUpperCase())}</span><span class="game-open">▶</span></div><div class="game-info"><h3>${esc(g.title)}</h3><p>${esc(g.description||'Entra y descubre este juego.')}</p><div class="game-meta"><span>${esc(g.category||classify(g))}</span><b>JUGAR ↗</b></div></div>`;
 a.tabIndex=0;a.setAttribute('role','button');const action=()=>openGame(g);a.addEventListener('click',action);a.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();action()}});return a;
}
function matches(g,q){return(category==='Todos'||category===classify(g))&&(!q||[g.title,g.description,g.category].join(' ').toLowerCase().includes(q))}
function render(){
 const q=search.value.trim().toLowerCase(),items=feed.filter(g=>matches(g,q)),shown=items.slice(0,visibleCount);
 grid.innerHTML='';shown.forEach(g=>grid.append(gameCard(g)));
 $('#count').textContent=items.length+' JUEGOS';
 $('#empty').hidden=items.length!==0;
 $('#load-more').hidden=shown.length>=items.length&&feedDone;
 $('#catalog-status').textContent=feed.length?feed.length+' juegos disponibles · '+items.length+' resultados':'Conectando con el catálogo…';
 partyGrid.innerHTML='';const multi=feed.filter(g=>classify(g)==='Multijugador').slice(0,4);
 if(multi.length)multi.forEach(g=>partyGrid.append(gameCard(g)));
 else if(!loading)partyGrid.innerHTML='<p class="catalog-status">Cargando juegos multijugador…</p>';
}
async function loadFeed(){
 if(loading||feedDone)return;loading=true;$('#catalog-status').textContent='Cargando juegos…';
 try{
  const response=await fetch(GM_FEED+(page+1),{cache:'no-store'});
  if(!response.ok)throw new Error('HTTP '+response.status);
  const data=await response.json();
  if(!Array.isArray(data)||!data.length){feedDone=true;render();return}
  const known=new Set(feed.map(g=>g.url));data.forEach(g=>{if(g&&g.url&&g.thumb&&!known.has(g.url)){feed.push(g);known.add(g.url)}});
  page++;if(data.length<PAGE_SIZE)feedDone=true;render();
 }catch(err){
  $('#catalog-status').textContent=feed.length?'No se pudieron cargar más juegos por ahora.':'No se pudo conectar al catálogo. Comprueba tu conexión y recarga la página.';
  $('#load-more').hidden=feed.length===0;
 }finally{loading=false}
}
document.querySelectorAll('.filters button').forEach(b=>b.addEventListener('click',()=>{category=b.dataset.cat;visibleCount=24;document.querySelectorAll('.filters button').forEach(x=>x.classList.toggle('active',x===b));render()}));
document.querySelectorAll('[data-filter-link]').forEach(a=>a.addEventListener('click',()=>{category=a.dataset.filterLink;document.querySelectorAll('.filters button').forEach(x=>x.classList.toggle('active',x.dataset.cat===category));visibleCount=24;render()}));
search.addEventListener('input',()=>{visibleCount=24;render()});
$('#load-more').addEventListener('click',async()=>{const q=search.value.trim().toLowerCase(),items=feed.filter(g=>matches(g,q));if(visibleCount<items.length){visibleCount+=24;render()}else if(!feedDone){await loadFeed();visibleCount+=24;render()}});
function openGame(g){
 $('#game-title').textContent=g.title||'Juego';const area=$('#game-area');area.innerHTML='';
 const frame=document.createElement('iframe');frame.className='external-frame';frame.src=g.url;frame.title=g.title||'Juego';frame.allow='autoplay; fullscreen; gamepad; clipboard-read; clipboard-write';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';frame.loading='eager';area.append(frame);
 modal.classList.add('open');modal.setAttribute('aria-hidden','false');document.body.classList.add('game-open');
}
function closeGame(){modal.classList.remove('open');modal.setAttribute('aria-hidden','true');$('#game-area').innerHTML='';document.body.classList.remove('game-open')}
$('#close').addEventListener('click',closeGame);
$('#expand').addEventListener('click',()=>{const frame=$('#game-area iframe');if(frame?.requestFullscreen)frame.requestFullscreen()});
modal.addEventListener('click',e=>{if(e.target===modal)closeGame()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeGame()});
render();loadFeed();