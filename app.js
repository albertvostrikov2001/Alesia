const modal = document.querySelector('#modal');
const content = document.querySelector('#modal-content');
const storageKey = 'alesia-adventure-v2';
const gameInfo = {
  coins: {title:'Банк 372 рубля',emoji:'🪙',color:'#f9a4c9',genre:'Память',time:'90 секунд',goal:'8 пар',tagline:'А ты точно живой человек)',description:'Найди восемь пар карточек, пока не закончится время. Запоминай, где спрятались твои фотографии. За каждую пару — монетки, за всю игру — те самые 372 рубля!',control:'Открывай по две карточки. Совпали — пара твоя.',message:'С шутки про 372 рубля началось наше знакомство. А теперь у нас целый город общих историй.'},
  burger:{title:'Бургерный переполох',emoji:'🍔',color:'#ffd199',genre:'Аркада',time:'65 секунд',goal:'2 супербургера',tagline:'ради бургера хоть на Широку балку',description:'Булочки устроили побег, сыр летит над морем, а мы просто хотели перекусить. Переставляй поднос между тремя дорожками и лови только тот ингредиент, который нужен сейчас. Собери два бургера, пока весь обед не унесло ветром!',control:'← → / A D — сменить дорожку. Мышью или пальцем выбирай дорожку на поле; под игрой есть три кнопки. Нужный ингредиент всегда показан сверху.',message:'Два бургера спасены, голод побеждён. Теперь можно сесть рядом, смотреть на море и смеяться над тем, как мы вообще сюда попали.'},
  laugh:{title:'Ха-ха площадь',emoji:'😂',color:'#ffe188',genre:'Реакция',time:'40 секунд',goal:'18 улыбок',tagline:'За твои милые Смехуёчки))',description:'Альберт запасся смешными лицами и прячется в снежных лунках. Лови его, пока он не исчез! А грустного Марселя не трогай: котику сегодня нужен покой, а у тебя всего три сердечка.',control:'Нажимай на фотографии Альберта. Марселя пропускай. Несколько попаданий подряд дают больше очков.',message:'Твой смех — отдельный вид новогоднего волшебства. Пусть в новом году для него будет бесконечно много поводов.'},
  scrap:{title:'Газель семейных сокровищ',emoji:'🚚',color:'#9fe9d5',genre:'Аркада',time:'50 секунд',goal:'14 деталей',tagline:'Альберт и Алеся выехали за металлоломом.',description:'У родителей снова накопились сокровища. Мы с тобой в кабине газельки, кузов пока пустой — пора грузить! Подставляй кузов под железки, а вазочки и цветочные горшки оставляй дома.',control:'Води мышью или пальцем, чтобы двигать газельку. Можно играть стрелками ← →. Лови металл кузовом, хрупкие вещи пропускай.',message:'Газелька загружена, мы с тобой в кабине, семейный металлолом наконец отправился в путь. Вот что значит — хорошая команда!'},
  tree:{title:'Операция «Бусы»',emoji:'🎄',color:'#a9e3b0',genre:'Головоломка',time:'Без спешки',goal:'0 пересечений',tagline:'бусы не кринж!!!',description:'Альберт снова повесил бусы. Теперь гирлянда запуталась! Перемещай восемь шариков, чтобы нити перестали пересекаться. Зелёные нити свободны, розовые — пока запутаны.',control:'Тяни шарики пальцем или мышью. С клавиатуры: Tab до поля, цифры 1–8 выбирают шарик, стрелки двигают. Подсказка покажет порядок.',message:'Бусы могут быть кринжем. А наряжать ёлку с тобой — точно нет. Оставим немного места для наших маленьких разногласий и большого тепла.'},
  story:{title:'Ловец снов',emoji:'🌙',color:'#c6b0f2',genre:'Созвездия',time:'27 секунд на сон',goal:'3 добрых сна',tagline:'А скаааазку расскажешь?',description:'Пока город засыпает, звёзды складываются в добрые сны. Запомни светящуюся дорожку и соедини звёзды в том же порядке. Собери три созвездия: уютный дом, сердце и луну.',control:'Веди пальцем или мышью от первой звезды к следующей либо нажимай на звёзды по очереди. Подсказка снова покажет дорожку. На клавиатуре — цифры с подсказки.',message:'Пусть тебе приснятся тёплый дом, спокойное море и всё, о чём ты улыбаешься перед сном. А звёзды пусть берегут твои самые добрые мечты. Спокойной ночи, Алеся. ♥'},
  marcel:{title:'Мурчательный Марсель',emoji:'🐈',color:'#f4b4cc',genre:'Забота',time:'Без спешки',goal:'100% мурчания',tagline:'Марселька хочет чухаться.',description:'Марсель устроился в розовом пледе и ждёт внимания. Погладь щёчку, лоб и спинку там, где он просит. Нажимай на большую подсвеченную область: каждый тап — одно поглаживание. Давай ему передохнуть, если котик устал.',control:'Нажимай пальцем или мышью на подсвеченную область. Удерживать и водить не нужно. Клавиатура: 1 — щёчка, 2 — лоб, 3 — спинка; пробел — одно поглаживание текущей области.',message:'Марсель официально одобрил этот Новый год. Желаю тебе побольше таких минут: мягкий плед, довольный кот рядом и чувство, что ты дома. Мур-р-р, Алеся! ♥'}
};
const ids = Object.keys(gameInfo);
const gamePhotos={coins:0,burger:8,laugh:4,scrap:2,tree:7,story:3};
let state = {};
try { const data=JSON.parse(localStorage.getItem(storageKey)||'{}'); if(data && typeof data==='object' && !Array.isArray(data)) for(const id of ids) if(data[id]?.done===true && Number.isFinite(data[id].score)) state[id]={done:true,score:Math.max(0,data[id].score)}; } catch {}
let activeSession=null;
function stopGame(){activeSession?.stop();activeSession=null;}
function closeModal(){stopGame();modal.close();}
function save(){try{localStorage.setItem(storageKey,JSON.stringify(state));}catch{}}
function completedCount(){return ids.filter(id=>state[id]?.done).length;}
function updateProgress(){
  const count=completedCount();
  document.querySelector('#progress-text').textContent=`${count} / ${ids.length}`;
  document.querySelector('#progress-lights').innerHTML=ids.map((id,i)=>`<i class="${state[id]?.done?'lit':''}" style="--bulb:${['#ff839c','#ffd36b','#b3ef91','#83e8dc','#b5a2ff','#ffabc8','#ffc08e'][i]}"></i>`).join('');
  document.querySelectorAll('.pin').forEach(button=>{const done=!!state[button.dataset.place]?.done;button.classList.toggle('done',done);button.querySelector('.pin-play').textContent=done?'ПРОЙДЕНО ✓':'ИГРАТЬ ➜';});
  document.querySelector('#game-catalog').innerHTML=ids.map(id=>{const g=gameInfo[id];return `<button class="game-card" data-game="${id}"><span class="card-icon" style="--card-color:${g.color}">${g.emoji}</span><span><strong>${g.title}</strong><small>${g.genre} · ${state[id]?.done?`Рекорд: ${state[id].score}`:g.goal}</small></span><span class="card-arrow">${state[id]?.done?'✓':'↗'}</span></button>`;}).join('');
  document.querySelectorAll('[data-game]').forEach(button=>button.onclick=()=>openGame(button.dataset.game));
  const remaining=ids.length-count;
  document.querySelector('#open-letter').disabled=remaining>0;
  document.querySelector('#open-letter').innerHTML=remaining===0?'Открыть поздравление <span>♥</span>':`Осталось ${remaining} ${remaining===1?'огонёк':remaining<5?'огонька':'огоньков'} <span>♡</span>`;
  document.querySelector('#final-hint').textContent=remaining===0?'':`Зажги ${ids.length} огоньков на карте, чтобы открыть поздравление.`;
}
function celebrate(){
  const container=document.querySelector('.confetti');
  for(let i=0;i<60;i++){const bit=document.createElement('i');bit.style.cssText=`left:${Math.random()*100}%;background:${['#ffda67','#ff8eb2','#8de7cd','#cda4ff'][i%4]};--drift:${Math.random()*200-100}px;animation-delay:${Math.random()*.5}s`;container.append(bit);setTimeout(()=>bit.remove(),3400);}
}
function heading(id){const g=gameInfo[id];return `<div class="game-heading"><span>${g.emoji}</span><div><h2 id="modal-title">${g.title}</h2><small>${g.genre.toUpperCase()} · ${g.tagline}</small></div></div>`;}
function openGame(id){
  stopGame();const g=gameInfo[id];
  content.innerHTML=heading(id)+`<div class="game-body"><div class="game-intro"><div class="intro-game-art" style="--game-bg:${g.color}"><span>${g.emoji}</span></div><div><h3>${g.tagline}</h3><p>${g.description}</p><div class="game-rules"><span class="rule-badge">⏱ ${g.time}</span><span class="rule-badge">✦ ${g.goal}</span></div><button class="primary" id="start-game">${state[id]?.done?'Сыграть ещё раз':'Поехали!'} ➜</button></div></div><p class="game-help">${g.control}</p></div>`;
  content.querySelector('#start-game').onclick=()=>startGame(id);
  if(id==='marcel'){const portrait=content.querySelector('.intro-game-art');portrait.classList.add('marcel-portrait');portrait.innerHTML='<img src="assets/marcel.png" alt="Марсель — серебристый полосатый кот с янтарными глазами в розовом пледе"><span class="portrait-caption">Настоящий начальник уюта ♥</span>';}
  else if(id==='laugh'){const portrait=content.querySelector('.intro-game-art');portrait.classList.add('game-portrait');portrait.innerHTML='<img src="assets/albert-face-05.jpg" alt="Альберт с приподнятой бровью и надутыми губами"><span class="portrait-caption">Альберт готов к выходу!</span>';}
  else if(gamePhotos[id]!==undefined){const photo=window.AlesiaPhotos[gamePhotos[id]],portrait=content.querySelector('.intro-game-art');portrait.classList.add('game-portrait');portrait.innerHTML=`<img src="${photo.src}" alt="${photo.alt}" style="object-position:${photo.position}">`;}
  if(!modal.open)modal.showModal();modal.scrollTop=0;
}
function startGame(id){
  stopGame();content.innerHTML=heading(id)+'<div class="game-body" id="game-root"></div>';
  activeSession=MiniGames.start(id,document.querySelector('#game-root'),{restart:()=>startGame(id),finish:result=>showResult(id,result)});
  modal.scrollTop=0;
}
function showResult(id,result){
  stopGame();const g=gameInfo[id];
  if(result.won){state[id]={done:true,score:Math.max(state[id]?.score||0,result.score||0)};save();updateProgress();celebrate();}
  content.innerHTML=heading(id)+`<div class="game-body"><div class="result"><span class="result-icon">${result.won?'🏆':'🧣'}</span><h2>${result.won?'Огонёк зажжён!':'Ещё одна попытка?'}</h2><p>${result.won?g.message:result.message||'Ничего страшного, хохотушка. Можно попробовать ещё раз — город тебя дождётся.'}</p><div class="result-stats"><div><strong>${result.score||0}</strong>ОЧКИ</div><div><strong>${result.won?'✓':'↻'}</strong>${result.won?'ИСТОРИЯ ОТКРЫТА':'МОЖНО ПЕРЕИГРАТЬ'}</div></div><div class="result-actions"><button class="primary" id="result-main">${result.won?'На карту ➜':'Попробовать ещё раз ↻'}</button><button class="small-button" id="result-secondary">${result.won?'Переиграть':'Вернуться на карту'}</button></div></div></div>`;
  content.querySelector('#result-main').onclick=result.won?closeModal:()=>startGame(id);
  content.querySelector('#result-secondary').onclick=result.won?()=>startGame(id):closeModal;modal.scrollTop=0;
}
document.querySelectorAll('.pin').forEach(button=>button.onclick=()=>openGame(button.dataset.place));
document.querySelector('.close').onclick=closeModal;modal.addEventListener('close',stopGame);modal.addEventListener('cancel',stopGame);
document.querySelector('#reset').onclick=()=>{
  stopGame();content.innerHTML='<div class="game-heading"><span>↺</span><div><h2 id="modal-title">Начать новую прогулку?</h2><small>ПРИКЛЮЧЕНИЕ ЖДЁТ</small></div></div><div class="game-body"><div class="result"><p>Огоньки и рекорды сбросятся. Все игры можно будет пройти заново.</p><div class="result-actions"><button class="primary" id="confirm-reset">Начать заново</button><button class="small-button" id="cancel-reset">Продолжить прогулку</button></div></div></div>';
  modal.showModal();content.querySelector('#cancel-reset').onclick=closeModal;content.querySelector('#confirm-reset').onclick=()=>{state={};save();updateProgress();closeModal();};
};
document.querySelector('#open-letter').onclick=()=>{
  if(completedCount()<ids.length)return;stopGame();
  content.innerHTML=`<div class="game-heading"><span>💌</span><div><h2 id="modal-title">С Новым годом, Алеся!</h2><small>ОТ ТВОЕГО АЛЬБЕРТА АККУМУЛЯТОРА</small></div></div><div class="letter-content"><div class="letter-emoji">🎄 ♥ ✨</div><div class="eyebrow">ДЛЯ МОЕЙ ЛЮБИМОЙ ХОХОТУШКИ</div><div class="letter-copy"><p>Алеся, пусть в новом году у тебя будет много поводов улыбться. Чтобы я почаще видел твою милую улыбку)</p><p>Пусть рядом будут люди, с которыми тепло и спокойно. Пусть твои мечты о тренерской деятельности с детишками понемногу становятся планами, а планы быстро становились реальностью. Желаю тебе полного газа для нового, сил для важного и просто быть счастливой.</p><p>Я рад, что однажды в моей жизни появилась ты) Спасибо за наши локальные мемы, разговоры обо всём и маленькие истории, из которых складывается что-то очень тёплое.</p><p>Пусть впереди будет ещё много радостных воспоминаний, поездки в Дагестан, бургеры на Широкой балке и не только, сказки на ночь и ёлки с мешурой вместо звеззды. С бусами или без это мы ещё обсудим))</p><p>А 372 рубля я тебе всё таки переведу). Твоя улыбка мне нравится больше. ♥️</p></div><div class="signature">С нежностью,<br>твой Альберт Аккумулятор</div></div>`;
  modal.showModal();modal.scrollTop=0;celebrate();
};
const soundtrack=document.querySelector('#soundtrack');soundtrack.volume=.3;
const music=document.querySelector('#music');music.onclick=async()=>{if(!soundtrack.paused){soundtrack.pause();music.setAttribute('aria-pressed','false');music.querySelector('span').textContent='Музыка выкл.';}else{try{await soundtrack.play();music.setAttribute('aria-pressed','true');music.querySelector('span').textContent='Музыка вкл.';}catch{music.querySelector('span').textContent='Попробуй ещё раз';}}};
for(let i=0;i<30;i++){const f=document.createElement('i');f.style.cssText=`left:${Math.random()*100}%;animation-duration:${12+Math.random()*15}s;animation-delay:${-Math.random()*25}s`;document.querySelector('.snow').append(f);}
const album=document.querySelector('#photo-gallery');
const frostAnimations=['iceBloom','iceSweep','iceTurn','iceDrop','iceMist','iceShine','iceSpiral','iceRise','icePulse'];
function frostFrame(index){
  const teeth=Array.from({length:18},(_,i)=>{const top=i<9,n=i%9;return `<i class="ice-tooth ${top?'from-top':'from-bottom'}" style="--ice-x:${2+n*11.5}%;--ice-w:${13+(index*7+n*9)%21}px;--ice-h:${20+(index*11+n*13)%39}px;--ice-delay:${n*.035}s"></i>`;}).join('');
  const flakes=Array.from({length:7},(_,i)=>`<b class="frost-flake" style="--flake-x:${i%2?86+(i%3)*3:3+(i%3)*4}%;--flake-y:${4+i*12}%;--flake-size:${10+(index+i)%3*4}px;--flake-delay:${i*.12}s;--flake-wind:${(index%3-1)*15}px">${i%2?'❄':'✧'}</b>`).join('');
  return `<span class="frost-rim" aria-hidden="true" style="--frost-entry:${frostAnimations[index]}">${teeth}${flakes}</span>`;
}
function fireFrame(){
  const flames=Array.from({length:18},(_,i)=>`<i class="fire-tongue ${i<9?'fire-bottom':'fire-top'}" style="--fire-x:${2+i%9*11.5}%;--fire-w:${19+i*7%22}px;--fire-h:${28+i*13%42}px;--fire-delay:${-(i%5)*.19}s;--fire-time:${1.05+i%4*.18}s"></i>`).join('');
  const embers=Array.from({length:10},(_,i)=>`<b class="fire-ember" style="--ember-x:${i%2?87+i%3*3:3+i%3*5}%;--ember-y:${12+i*8}%;--ember-delay:${-i*.23}s;--ember-wind:${i%2?-13:13}px"></b>`).join('');
  return `<span class="fire-rim" aria-hidden="true">${flames}${embers}</span>`;
}
function photoEffect(index){return index===4?fireFrame():frostFrame(index);}
album.innerHTML=window.AlesiaPhotos.map((photo,index)=>`<button class="polaroid album-photo ${index===4?'is-fire':''}" data-photo="${index}" aria-label="Открыть фото ${index+1}"><span class="album-image"><img src="${photo.src}" alt="${photo.alt}" style="object-position:${photo.position}" loading="lazy" decoding="async">${photoEffect(index)}</span><span class="photo-expand" aria-hidden="true">↗</span></button>`).join('');
let currentPhoto=0;
function showPhoto(index){
  stopGame();currentPhoto=(index+window.AlesiaPhotos.length)%window.AlesiaPhotos.length;const photo=window.AlesiaPhotos[currentPhoto];
  content.innerHTML=`<div class="game-heading"><span>📸</span><div><h2 id="modal-title">Фотографии</h2><small>${currentPhoto+1} ИЗ ${window.AlesiaPhotos.length}</small></div></div><div class="photo-lightbox"><div class="lightbox-stage"><div class="lightbox-photo ${currentPhoto===4?'is-fire':''}"><img class="lightbox-image" src="${photo.src}" alt="${photo.alt}">${photoEffect(currentPhoto)}</div></div><div class="photo-navigation"><button class="small-button" id="photo-prev" aria-label="Предыдущее фото">←</button><span>${currentPhoto+1} / ${window.AlesiaPhotos.length}</span><button class="small-button" id="photo-next" aria-label="Следующее фото">→</button></div></div>`;
  content.querySelector('#photo-prev').onclick=()=>showPhoto(currentPhoto-1);content.querySelector('#photo-next').onclick=()=>showPhoto(currentPhoto+1);
  if(!modal.open)modal.showModal();modal.scrollTop=0;
  const frame=content.querySelector('.lightbox-photo'),image=frame.querySelector('img');
  image.decode().then(()=>{if(!frame.isConnected||!modal.open)return;frame.style.setProperty('--photo-ratio',image.naturalWidth/image.naturalHeight);frame.classList.add('photo-effects-active');}).catch(()=>{});
}
album.querySelectorAll('[data-photo]').forEach(button=>button.onclick=()=>showPhoto(Number(button.dataset.photo)));
document.addEventListener('keydown',event=>{if(!modal.open||!content.querySelector('.photo-lightbox'))return;if(event.key==='ArrowRight'){event.preventDefault();showPhoto(currentPhoto+1);}else if(event.key==='ArrowLeft'){event.preventDefault();showPhoto(currentPhoto-1);}});
updateProgress();
