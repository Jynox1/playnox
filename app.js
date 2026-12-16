const grid=document.querySelector('#grid'),partyGrid=document.querySelector('#party-grid'),search=document.querySelector('#search'),modal=document.querySelector('#modal');
let category='Todos', feed=[], visibleCount=24, page=0, loading=false, feedDone=false;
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
 if(/arcade|hypercasual|clicker|casual/.test(c))return 'Casuales';
 return 'Casuales';
}
function gameCard(g,local=false){
 const a=document.createElement('article');a.className='game-card'+(local?' local-game':'');a.style.setProperty('--glow',g.glow||'#344b70');
 const image=local?'':(g.thumb||'');
 a.innerHTML=`<div class="game-art ${local?'local-art':'cover-art'}">${image?`<img loading="lazy" src="${esc(image)}" alt="${esc(g.title)}" onerror="this.style.display='none'">`:''}<span class="game-kind">${local?'PLAYNOX ORIGINAL':esc(classify(g).toUpperCase())}</span>${local?`<span class="game-emoji">${g.emoji}</span>`:''}<span class="game-open">${local?'▶':'↗'}</span></div><div class="game-info"><h3>${esc(g.title)}</h3><p>${esc(g.description||'Entra y descubre este juego de navegador.')}</p><div class="game-meta"><span>${local?'PLAYNOX':esc(g.category||classify(g).toUpperCase())}</span><b>${local?'JUGAR AQUÍ':'JUGAR ↗'}</b></div></div>`;
 a.tabIndex=0;a.setAttribute('role','button');const action=()=>local?startGame(g.id):openExternal(g);a.addEventListener('click',action);a.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();action()}});
 return a;
}
function allItems(){return [...GAMES.map(g=>({...g,title:g.name,local:true})),...feed.map(g=>({...g,local:false}))]}
function matches(g,q){
 const cat=g.local?(category==='Todos'||category==='Propios'):(category==='Todos'||category===classify(g));
 return cat&&(!q||[g.title,g.description,g.category].join(' ').toLowerCase().includes(q));
}
function render(){
 const q=search.value.trim().toLowerCase(),items=allItems().filter(g=>matches(g,q));
 const shown=items.slice(0,visibleCount);grid.innerHTML='';shown.forEach(g=>grid.append(gameCard(g,!!g.local)));
 $('#count').textContent=items.length+' JUEGOS';
 $('#empty').hidden=items.length!==0;
 $('#load-more').hidden=shown.length>=items.length&&feedDone;
 $('#load-more').textContent='CARGAR MÁS JUEGOS  ＋';
 $('#catalog-status').textContent=feed.length?feed.length+' juegos de GameMonetize cargados · '+items.length+' resultados para este filtro.':'Cargando juegos de GameMonetize…';
 partyGrid.innerHTML='';
 const multi=feed.filter(g=>classify(g)==='Multijugador').slice(0,4);
 if(multi.length)multi.forEach(g=>partyGrid.append(gameCard(g)));
 else partyGrid.innerHTML='<p class="catalog-status">Buscando juegos multijugador en el catálogo…</p>';
}
async function loadFeed(){
 if(loading||feedDone)return;loading=true;$('#catalog-status').textContent='Cargando juegos…';
 try{
  const response=await fetch(GM_FEED+(page+1),{cache:'no-store'});
  if(!response.ok)throw new Error('HTTP '+response.status);
  const data=await response.json();
  if(!Array.isArray(data)||!data.length){feedDone=true;throw new Error('No hay más juegos disponibles');}
  const known=new Set(feed.map(g=>g.url));
  data.forEach(g=>{if(g&&g.url&&g.thumb&&!known.has(g.url)){feed.push(g);known.add(g.url)}});
  page++;visibleCount=Math.max(visibleCount,24);render();
  if(data.length<PAGE_SIZE)feedDone=true;
 }catch(err){
  $('#catalog-status').textContent=feed.length?'Se cargaron '+feed.length+' juegos. No se pudieron traer más en este momento.':'No se pudo conectar al catálogo de GameMonetize. Comprueba tu conexión o vuelve a intentarlo.';
  $('#load-more').hidden=feed.length===0;
 }finally{loading=false}
}
document.querySelectorAll('.filters button').forEach(b=>b.addEventListener('click',()=>{category=b.dataset.cat;visibleCount=24;document.querySelectorAll('.filters button').forEach(x=>x.classList.toggle('active',x===b));render()}));
search.addEventListener('input',()=>{visibleCount=24;render()});
$('#load-more').addEventListener('click',async()=>{const q=search.value.trim();const filtered=allItems().filter(g=>matches(g,q));if(visibleCount<filtered.length){visibleCount+=24;render()}else if(!feedDone){await loadFeed();visibleCount+=24;render()}});
$('#close').onclick=closeGame;modal.onclick=e=>{if(e.target===modal)closeGame()};document.addEventListener('keydown',e=>{if(e.key==='Escape')closeGame()});
let cleanup=()=>{};
function closeGame(){cleanup();cleanup=()=>{};modal.classList.remove('open');modal.setAttribute('aria-hidden','true');$('#game-area').innerHTML=''}
function startGame(id){const g=GAMES.find(x=>x.id===id);if(!g||!PLAY[id])return;cleanup=()=>{};$('#modal-label').textContent='PLAYNOX ORIGINALS';$('#game-title').textContent=g.name;$('#tip').textContent=g.tip;modal.classList.add('open');modal.setAttribute('aria-hidden','false');const area=$('#game-area');area.innerHTML='';cleanup=PLAY[id](area)||(()=>{})}
function openExternal(g){
 cleanup=()=>{};$('#modal-label').textContent='JUEGO DE GAMEMONETIZE';$('#game-title').textContent=g.title;$('#tip').textContent='Si el juego no carga, utiliza “Abrir en otra pestaña”. Algunos proveedores pueden limitar la reproducción integrada.';
 const area=$('#game-area');area.innerHTML='';
 const frame=document.createElement('iframe');frame.className='external-frame';frame.src=g.url;frame.title=g.title;frame.allow='autoplay; fullscreen; gamepad; clipboard-read; clipboard-write';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';frame.loading='eager';area.append(frame);
 const fallback=document.createElement('a');fallback.className='btn-primary fallback-link';fallback.href=g.url;fallback.target='_blank';fallback.rel='noopener noreferrer';fallback.textContent='ABRIR EN OTRA PESTAÑA ↗';area.append(fallback);
 modal.classList.add('open');modal.setAttribute('aria-hidden','false');
}
render();loadFeed();
