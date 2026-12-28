/* Independent games. Every session owns its animation loop and listeners. */
window.MiniGames = (() => {
  const $ = (root, selector) => root.querySelector(selector);
  const shuffle = values => { const a=[...values]; for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a; };
  const clamp = (n,a,b) => Math.max(a,Math.min(b,n));
  function text(root,selector,value){const el=$(root,selector);if(el && el.textContent!==String(value))el.textContent=value;}
  function mount(root,stats,field,help,extra=''){
    root.innerHTML=`<div class="game-hud">${stats}<div class="hud-actions"><button class="small-button" id="pause-game">Ⅱ Пауза</button><button class="small-button" id="restart-game" aria-label="Начать игру заново">↻</button></div></div><div class="playfield">${field}</div>${extra}<p class="game-help">${help}</p><p class="feedback" aria-live="polite"></p>`;
  }
  const stat=(label,id,value)=>`<div class="hud-stat">${label} <strong id="${id}">${value}</strong></div>`;
  class Session {
    constructor(root,env){
      this.root=root;this.env=env;this.active=true;this.paused=false;this.elapsed=0;this.tasks=[];this.disposers=[];this.frame=()=>{};this.abort=new AbortController();
      this.rawOn($(root,'#pause-game'),'click',()=>this.pause(!this.paused));
      this.rawOn($(root,'#restart-game'),'click',()=>env.restart());
      this.rawOn(document,'visibilitychange',()=>{if(document.hidden)this.pause(true);});
      this.rawOn(window,'blur',()=>this.pause(true));
      let previous=performance.now();
      const tick=now=>{if(!this.active)return;const dt=Math.min(.04,Math.max(0,(now-previous)/1000));previous=now;if(!this.paused){this.elapsed+=dt;const due=this.tasks.filter(t=>t.at<=this.elapsed);this.tasks=this.tasks.filter(t=>t.at>this.elapsed);for(const task of due){if(this.active)task.fn();}if(this.active)this.frame(dt);}if(this.active)this.raf=requestAnimationFrame(tick);};
      this.raf=requestAnimationFrame(tick);
    }
    rawOn(target,type,fn,opts={}){target.addEventListener(type,fn,{...opts,signal:this.abort.signal});}
    on(target,type,fn,opts={}){this.rawOn(target,type,event=>{if(this.active&&!this.paused)fn(event);},opts);}
    after(seconds,fn){this.tasks.push({at:this.elapsed+seconds,fn});}
    pause(paused){
      if(!this.active || this.paused===paused)return;this.paused=paused;this.onPause?.();
      text(this.root,'#pause-game',paused?'▶ Дальше':'Ⅱ Пауза');
      $(this.root,'.canvas-overlay')?.remove();
      if(paused){const overlay=document.createElement('div');overlay.className='canvas-overlay';overlay.innerHTML='<span>Игра на паузе. Мы тебя дождёмся ♡</span><button class="primary">Продолжить ▶</button>';overlay.querySelector('button').onclick=()=>this.pause(false);$(this.root,'.playfield').append(overlay);}
    }
    stop(){if(!this.active)return;this.active=false;cancelAnimationFrame(this.raf);this.abort.abort();this.tasks=[];for(const dispose of this.disposers)dispose();}
    end(won,score,message){if(!this.active)return;this.stop();this.env.finish({won,score:Math.max(0,Math.round(score)),message});}
    feedback(message){text(this.root,'.feedback',message);}
  }
  function canvas(root){const c=$(root,'canvas');const ctx=c.getContext('2d');const ratio=Math.min(devicePixelRatio||1,2);c.width=800*ratio;c.height=440*ratio;ctx.scale(ratio,ratio);return {c,ctx,point:event=>{const b=c.getBoundingClientRect();return {x:(event.clientX-b.left)/b.width*800,y:(event.clientY-b.top)/b.height*440};}};}
  function box(ctx,x,y,w,h,r,fill,stroke,width=2){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
  function circle(ctx,x,y,r,fill,stroke,width=2){ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}}
  function label(ctx,value,x,y,size=20,color='#fff',align='center'){ctx.fillStyle=color;ctx.font=`800 ${size}px Nunito, sans-serif`;ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(value,x,y);}
  function star(ctx,x,y,r,fill='#ffdc75'){ctx.beginPath();for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,rad=i%2?r*.46:r;const px=x+Math.cos(a)*rad,py=y+Math.sin(a)*rad;i?ctx.lineTo(px,py):ctx.moveTo(px,py);}ctx.closePath();ctx.fillStyle=fill;ctx.fill();}
  function snowDots(ctx,time,color='#ffffff99'){ctx.fillStyle=color;for(let i=0;i<35;i++){const x=(i*173+time*(i%3+1)*7)%800,y=(i*89+time*(i%3+1)*11)%440;ctx.beginPath();ctx.arc(x,y,1.5+i%2,0,Math.PI*2);ctx.fill();}}
  function bindMovement(s,root,withJump=false){
    const keys=new Set();let jump=false;
    s.on(document,'keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp',' ','a','d','w','A','D','W'].includes(e.key)){e.preventDefault();keys.add(e.key.toLowerCase());if(withJump&&!e.repeat&&['ArrowUp',' ','w','W'].includes(e.key))jump=true;}});
    s.rawOn(document,'keyup',e=>keys.delete(e.key.toLowerCase()));
    root.querySelectorAll('[data-control]').forEach(button=>{
      s.on(button,'pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);if(button.dataset.control==='jump')jump=true;else keys.add(button.dataset.control);});
      const release=()=>keys.delete(button.dataset.control);s.rawOn(button,'pointerup',release);s.rawOn(button,'pointercancel',release);s.rawOn(button,'lostpointercapture',release);
    });
    s.onPause=()=>{keys.clear();jump=false;};
    return {direction:()=>Number(keys.has('arrowright')||keys.has('d')||keys.has('right'))-Number(keys.has('arrowleft')||keys.has('a')||keys.has('left')),jump:()=>{const value=jump;jump=false;return value;}};
  }
  const controls=(jump=false)=>`<div class="touch-controls"><div><button class="control-button" data-control="left" aria-label="Идти влево">←</button><button class="control-button" data-control="right" aria-label="Идти вправо">→</button></div>${jump?'<button class="control-button" data-control="jump" aria-label="Прыгнуть">Прыжок ↑</button>':''}</div>`;

  function coins(root,env){
    const faces=[...([0,1,2,5,6,7,8].map(i=>{const p=window.AlesiaPhotos[i];return [p.src,p.caption,p];})),['372','372 рубля']];
    const deck=shuffle([...faces,...faces].map((face,index)=>({face,index,matched:false})));
    mount(root,stat('Пары','g-count','0 / 8')+stat('Время','g-time','90')+stat('Ходы','g-moves','0'),`<div class="memory-grid">${deck.map((_,i)=>`<button class="memory-card" data-card="${i}" aria-label="Карточка ${i+1}" aria-pressed="false">✦</button>`).join('')}</div>`,'Запомни расположение. Открывай по две карточки и находи одинаковые.');
    const s=new Session(root,env);let first=null,locked=true,preview=true,pairs=0,moves=0,time=90;
    const buttons=[...root.querySelectorAll('.memory-card')];
    function reveal(i){const [value,name,photo]=deck[i].face;buttons[i].innerHTML=photo?`<img src="${photo.src}" alt="${photo.alt}" style="object-position:${photo.position}" draggable="false">`:'<small>372 ₽</small>';buttons[i].classList.add('revealed');buttons[i].setAttribute('aria-label',name);buttons[i].setAttribute('aria-pressed','true');}
    function hide(i){buttons[i].textContent='✦';buttons[i].classList.remove('revealed');buttons[i].setAttribute('aria-label',`Карточка ${i+1}`);buttons[i].setAttribute('aria-pressed','false');}
    buttons.forEach((b,i)=>{reveal(i);s.on(b,'click',()=>{
      if(locked||deck[i].matched||first===i)return;reveal(i);
      if(first===null){first=i;return;}moves++;text(root,'#g-moves',moves);
      if(deck[first].face[0]===deck[i].face[0]){deck[i].matched=deck[first].matched=true;buttons[i].classList.add('matched');buttons[first].classList.add('matched');buttons[i].disabled=buttons[first].disabled=true;pairs++;first=null;text(root,'#g-count',`${pairs} / 8`);s.feedback(pairs===8?'Кошелёк пополнен на 372 рубля!':'Есть пара! Так держать, хохотушка.');if(pairs===8)s.after(.4,()=>s.end(true,372+time*5-moves*2));}
      else{locked=true;const previous=first;first=null;s.feedback('Не пара. Запомним и попробуем ещё.');s.after(.75,()=>{hide(previous);hide(i);locked=false;});}
    });});
    s.feedback('Готовим фотографии…');
    Promise.allSettled([...root.querySelectorAll('.memory-card img')].map(img=>img.decode())).then(()=>{if(!s.active)return;s.feedback('Три секунды, чтобы запомнить фотографии…');s.after(3,()=>{buttons.forEach((_,i)=>hide(i));locked=false;preview=false;s.feedback('Поехали! Ищи одинаковые фотографии и те самые 372 рубля.');});});
    s.frame=dt=>{if(preview||pairs===8)return;time-=dt;text(root,'#g-time',Math.ceil(time));if(time<=0)s.end(false,pairs*46,'Время вышло. Но теперь ты знаешь, как всё устроено! Карточки перемешаются — попробуем ещё?');};return s;
  }

  function laugh(root,env){
    mount(root,stat('Улыбки','g-count','0 / 18')+stat('Время','g-time','40')+stat('Сердца','g-lives','♥♥♥'),`<div class="laugh-combo" aria-live="polite">Разбудим город смехом!</div><div class="laugh-grid">${Array.from({length:9},(_,i)=>`<button class="laugh-hole" aria-label="Снежная лунка ${i+1}"><span class="mole"></span></button>`).join('')}</div>`,'Лови смешные лица Альберта. Грустного Марселя пропускай — котику нужен покой. Быстрые серии дают больше очков.');
    const s=new Session(root,env);const holes=[...root.querySelectorAll('.laugh-hole')].map(button=>({button,active:false,bad:false,until:0}));let time=40,lives=3,hits=0,score=0,combo=0,spawn=0,ready=false;
    const faces=Array.from({length:5},(_,i)=>`assets/albert-face-${String(i+1).padStart(2,'0')}.jpg`);let faceBag=[];
    function nextFace(){if(!faceBag.length)faceBag=shuffle(faces);return faceBag.pop();}
    s.feedback('Альберт готовит свои лучшие выражения лица…');
    Promise.allSettled([...faces,'assets/marcel.png'].map(src=>{const img=new Image();img.src=src;return img.decode();})).then(()=>{if(!s.active)return;ready=true;s.feedback('Лови Альберта. Марселю сегодня хочется тишины ♡');});
    for(const hole of holes)s.on(hole.button,'click',()=>{
      if(!hole.active)return;hole.active=false;hole.button.classList.add('hit');hole.button.classList.remove('active');hole.button.setAttribute('aria-label','Пустая снежная лунка');
      if(hole.bad){lives--;combo=0;text(root,'#g-lives','♥'.repeat(lives)+'♡'.repeat(3-lives));text(root,'.laugh-combo','Это Марсель! Дадим котику погрустить в тишине.');if(!lives)s.end(false,score,'Марселю сегодня не до шума. В следующем раунде ловим только лица Альберта, а котика не тревожим!');}
      else{hits++;combo++;score+=80+Math.min(combo,10)*10;text(root,'#g-count',`${hits} / 18`);text(root,'.laugh-combo',combo>2?`Серия ×${combo}! Ха-ха-ха!`:'Есть улыбка!');if(hits===18)s.end(true,score+time*15);}
    });
    s.frame=dt=>{
      if(!ready)return;time-=dt;spawn-=dt;text(root,'#g-time',Math.max(0,Math.ceil(time)));
      for(const hole of holes)if(hole.active&&hole.until<s.elapsed){if(!hole.bad)combo=0;hole.active=false;hole.button.classList.remove('active');hole.button.setAttribute('aria-label','Пустая снежная лунка');}
      if(spawn<=0){spawn=.47;const available=holes.filter(h=>!h.active);if(available.length){const h=available[Math.floor(Math.random()*available.length)];h.bad=Math.random()<.23;h.until=s.elapsed+Math.max(.7,1.25-hits*.018);h.active=true;h.button.classList.remove('hit');h.button.classList.toggle('marcel-visitor',h.bad);$(h.button,'.mole').innerHTML=`<img src="${h.bad?'assets/marcel.png':nextFace()}" alt="${h.bad?'Грустный Марсель':'Смешное лицо Альберта'}" draggable="false">`;h.button.setAttribute('aria-label',h.bad?'Грустный Марсель — не трогай':'Поймать Альберта');h.button.classList.add('active');}}
      if(time<=0)s.end(false,score,'Время вышло. До восемнадцати улыбок совсем чуть-чуть — устроим ещё один раунд?');
    };return s;
  }

  function scrap(root,env){
    mount(root,stat('Металл','g-count','0 / 14')+stat('Время','g-time','50')+stat('Сердца','g-lives','♥♥♥'),'<div class="canvas-wrap"><canvas class="game-canvas" tabindex="0" aria-label="Газелька с Альбертом и Алесей: подставляй кузов под металл стрелками или движением пальца"></canvas></div>','Мы с Алесей в кабине! Подставляй кузов газельки под металл, а хрупкое пропускай. Мышь, палец или стрелки ← →.',controls());
    const s=new Session(root,env),{c,ctx,point}=canvas(root),movement=bindMovement(s,root);let x=400,time=50,lives=3,count=0,spawn=.2,items=[],flashes=[];
    const crew=new Image();crew.src='assets/photo-09.jpg';
    const move=e=>{if(e.pointerType==='mouse'||e.buttons||e.type==='pointerdown'){x=clamp(point(e).x,85,635);}};
    s.on(c,'pointerdown',e=>{e.preventDefault();c.setPointerCapture(e.pointerId);move(e);});s.on(c,'pointermove',move);
    function draw(){
      const sky=ctx.createLinearGradient(0,0,0,440);sky.addColorStop(0,'#b1def1');sky.addColorStop(1,'#e7e5f7');ctx.fillStyle=sky;ctx.fillRect(0,0,800,440);
      ctx.fillStyle='#bcafd6';ctx.beginPath();ctx.moveTo(0,175);ctx.lineTo(140,46);ctx.lineTo(310,179);ctx.lineTo(465,50);ctx.lineTo(660,169);ctx.lineTo(800,92);ctx.lineTo(800,260);ctx.lineTo(0,260);ctx.fill();
      box(ctx,52,174,157,122,10,'#bbdcd4','#8cb4bc',3);ctx.beginPath();ctx.moveTo(35,178);ctx.lineTo(130,100);ctx.lineTo(226,178);ctx.closePath();ctx.fillStyle='#a694cb';ctx.fill();ctx.strokeStyle='#fff9ff';ctx.lineWidth=10;ctx.stroke();box(ctx,75,204,36,39,5,'#ffecaf','#a9a0b6');box(ctx,138,209,46,87,9,'#a1a1c9','#9393ba');label(ctx,'У РОДИТЕЛЕЙ',129,272,12,'#71919f');
      for(let i=0;i<11;i++){box(ctx,600+i*18,220-i%3*13,33,40,5,['#b1b8cf','#9baac0','#bfa9cd'][i%3],'#99a0bc');}
      ctx.fillStyle='#eaf2ff';ctx.fillRect(0,294,800,146);ctx.strokeStyle='#bbcee1';ctx.lineWidth=2;for(let i=0;i<7;i++){ctx.beginPath();ctx.moveTo(i*132,295);ctx.lineTo(i*132+50,440);ctx.stroke();}
      box(ctx,20,19,237,38,10,'#ffffffaa');label(ctx,'МЕТАЛЛ — ДА. ВАЗА — НЕТ.',139,39,13,'#6a6799');
      for(const item of items){ctx.save();ctx.translate(item.x,item.y);ctx.rotate(item.spin+s.elapsed*(item.metal?.6:-.4));circle(ctx,0,0,25,item.metal?'#e6f4f4aa':'#ffe6e9aa');label(ctx,item.emoji,0,2,36);ctx.restore();}
      // Open flatbed Gazelle: our two portraits ride in the cab together.
      ctx.fillStyle='#64738e22';ctx.beginPath();ctx.ellipse(x+34,423,132,9,0,0,Math.PI*2);ctx.fill();
      box(ctx,x-76,354,145,48,5,'#77bdd1','#568ca8',3);box(ctx,x-81,349,155,10,3,'#bde5ec','#679aaf',2);for(let i=0;i<5;i++){box(ctx,x-66+i*29,361,6,34,2,'#9bd4df');}
      box(ctx,x-80,402,233,10,4,'#758ca4','#5b708f',2);box(ctx,x+65,321,80,82,10,'#f1bc78','#b88e7e',3);box(ctx,x+133,358,25,42,6,'#edb372','#b88e7e',3);box(ctx,x+71,329,66,42,7,'#c6e5ec','#a58993',2);
      function rider(cx,cy,woman){circle(ctx,cx,cy,14,woman?'#e1c08b':'#9e7e72');if(crew.complete&&crew.naturalWidth){ctx.save();ctx.beginPath();ctx.arc(cx,cy,13,0,Math.PI*2);ctx.clip();ctx.drawImage(crew,crew.naturalWidth*(woman?.595:.51),crew.naturalHeight*(woman?.365:.305),crew.naturalWidth*(woman?.13:.16),crew.naturalHeight*.13,cx-14,cy-14,28,28);ctx.restore();}else{circle(ctx,cx,cy+2,10,'#f2d3b6');circle(ctx,cx-4,cy,1,'#755c75');circle(ctx,cx+4,cy,1,'#755c75');}}
      rider(x+87,350,false);rider(x+119,350,true);circle(ctx,x+88,366,9,'#00000000','#7e8298',3);box(ctx,x+121,380,15,4,2,'#a9837d');box(ctx,x+146,376,9,12,3,'#ffe8ac');box(ctx,x+146,398,16,6,2,'#8d8ca1');
      for(const wx of [x-46,x+125]){circle(ctx,wx,412,16,'#64718e','#52617f',3);circle(ctx,wx,412,7,'#c6d3df');}
      label(ctx,'МЕТАЛЛ И МЫ',x-4,380,10,'#407f9f');box(ctx,x+51,302,107,17,6,'#fff5dc');label(ctx,'АЛЬБЕРТ + АЛЕСЯ',x+105,312,8,'#a87c86');
      for(const f of flashes)label(ctx,f.value,f.x,f.y-(s.elapsed-f.at)*35,23,f.color);
      snowDots(ctx,s.elapsed);
    }
    s.frame=dt=>{
      time-=dt;x=clamp(x+movement.direction()*440*dt,85,635);spawn-=dt;
      if(spawn<=0){spawn=.63;const metal=Math.random()<.74;items.push({x:45+Math.random()*625,y:-30,speed:122+Math.random()*58,metal,spin:Math.random()*.4,emoji:metal?['🔩','⚙️','🔧','⛓️'][Math.floor(Math.random()*4)]:['🏺','🪴'][Math.floor(Math.random()*2)]});}
      for(const item of items){item.y+=item.speed*dt;if(item.y>325&&item.y<382&&Math.abs(item.x-x)<64){item.caught=true;if(item.metal){count++;flashes.push({x,y:310,at:s.elapsed,value:'+1',color:'#2e9c92'});}else{lives--;flashes.push({x,y:310,at:s.elapsed,value:'Ой! −♥',color:'#d26e92'});}}}
      items=items.filter(item=>!item.caught&&item.y<475);flashes=flashes.filter(f=>s.elapsed-f.at<.8);
      text(root,'#g-time',Math.max(0,Math.ceil(time)));text(root,'#g-count',`${count} / 14`);text(root,'#g-lives','♥'.repeat(Math.max(0,lives))+'♡'.repeat(3-Math.max(0,lives)));draw();
      if(count>=14){s.end(true,count*100+time*20+lives*150);return;}if(lives<=0){s.end(false,count*100,'В кузов попало слишком много хрупкого. Подставляй газельку только под железки!');return;}if(time<=0)s.end(false,count*100,'Пора на разгрузку! Сделаем ещё один рейс и соберём четырнадцать деталей?');
    };return s;
  }

  function crosses(a,b,c,d){
    const orient=(p,q,r)=>(q.x-p.x)*(r.y-p.y)-(q.y-p.y)*(r.x-p.x);
    const within=(p,q,r)=>r.x>=Math.min(p.x,q.x)-.01&&r.x<=Math.max(p.x,q.x)+.01&&r.y>=Math.min(p.y,q.y)-.01&&r.y<=Math.max(p.y,q.y)+.01;
    const [o1,o2,o3,o4]=[orient(a,b,c),orient(a,b,d),orient(c,d,a),orient(c,d,b)];
    return (o1*o2<0&&o3*o4<0)||(Math.abs(o1)<.01&&within(a,b,c))||(Math.abs(o2)<.01&&within(a,b,d))||(Math.abs(o3)<.01&&within(c,d,a))||(Math.abs(o4)<.01&&within(c,d,b));
  }
  function tree(root,env){
    mount(root,stat('Пересечений','g-count','…')+stat('Ходы','g-moves','0')+stat('Время','g-time','0:00'),'<div class="canvas-wrap"><canvas class="game-canvas" tabindex="0" aria-label="Распутай гирлянду: тяни шарики. Цифры 1–8 выбирают шарик, стрелки перемещают."></canvas></div><div class="tree-tools"><button class="small-button" id="tree-hint">Подсказка: порядок шариков</button><button class="primary" id="check-tree">Проверить гирлянду ✓</button></div>','Перетаскивай шарики. Добейся нуля пересечений и нажми «Проверить». Не ставь шарики вплотную друг к другу.');
    const s=new Session(root,env),{c,ctx,point}=canvas(root);const colors=['#f882a9','#ffc776','#b7a0ed','#7bdec9','#ffa492','#df9edc','#93c2f6','#b6dd88'];
    const slots=Array.from({length:8},(_,i)=>({x:400+250*Math.cos(i*Math.PI/4-Math.PI/2),y:222+155*Math.sin(i*Math.PI/4-Math.PI/2)}));
    const order=[0,4,2,6,1,5,3,7];const nodes=order.map((n,i)=>({...slots[n],color:colors[i]}));let drag=-1,selected=-1,moves=0,hintUntil=0,last=null;
    function intersections(){const bad=new Set();let total=0;for(let i=0;i<8;i++)for(let j=i+1;j<8;j++){if(j===i+1||(i===0&&j===7))continue;if(crosses(nodes[i],nodes[(i+1)%8],nodes[j],nodes[(j+1)%8])){total++;bad.add(i);bad.add(j);}}return {total,bad};}
    function draw(){
      ctx.fillStyle='#ddd0ed';ctx.fillRect(0,0,800,440);const glow=ctx.createRadialGradient(400,230,30,400,230,350);glow.addColorStop(0,'#fff5dc');glow.addColorStop(1,'#ddd0ed');ctx.fillStyle=glow;ctx.fillRect(0,0,800,440);
      ctx.fillStyle='#fff7ff';ctx.beginPath();ctx.ellipse(400,411,340,26,0,0,Math.PI*2);ctx.fill();
      box(ctx,390,347,22,65,5,'#c89caf');ctx.fillStyle='#8ecbbc';ctx.strokeStyle='#75b3b0';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(400,49);ctx.lineTo(320,177);ctx.lineTo(350,177);ctx.lineTo(279,279);ctx.lineTo(325,279);ctx.lineTo(239,383);ctx.lineTo(561,383);ctx.lineTo(475,279);ctx.lineTo(521,279);ctx.lineTo(450,177);ctx.lineTo(480,177);ctx.closePath();ctx.fill();ctx.stroke();star(ctx,400,34,25);
      const {total,bad}=intersections();text(root,'#g-count',total);text(root,'#g-moves',moves);const seconds=Math.floor(s.elapsed);text(root,'#g-time',`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`);
      for(let i=0;i<8;i++){const a=nodes[i],b=nodes[(i+1)%8];ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.strokeStyle=bad.has(i)?'#e56e9c':'#5aae90';ctx.lineWidth=6;ctx.stroke();ctx.strokeStyle='#fff8c4';ctx.lineWidth=3;ctx.setLineDash([1,13]);ctx.stroke();ctx.setLineDash([]);}
      if(s.elapsed<hintUntil){for(let i=0;i<8;i++){circle(ctx,slots[i].x,slots[i].y,27,'#ffffff66','#ae87c3',2);label(ctx,i+1,slots[i].x,slots[i].y,15,'#9777aa');}}
      nodes.forEach((node,i)=>{circle(ctx,node.x,node.y+4,22,'#94699f33');box(ctx,node.x-6,node.y-27,12,10,3,'#c7a6bb');circle(ctx,node.x,node.y,22,node.color,selected===i?'#fffbd5':'#fff6f6',selected===i?5:3);circle(ctx,node.x-6,node.y-7,5,'#ffffff77');if(s.elapsed<hintUntil||selected===i)label(ctx,i+1,node.x,node.y+2,16,'#735179');});
      label(ctx,total===0?'Похоже, получилось! Нажми «Проверить».':'Бусы сами себя не распутают ♡',400,422,13,'#9678a5');
    }
    s.on(c,'pointerdown',e=>{e.preventDefault();const p=point(e);drag=nodes.findIndex(n=>Math.hypot(n.x-p.x,n.y-p.y)<32);selected=drag;last=p;if(drag>=0)c.setPointerCapture(e.pointerId);});
    s.on(c,'pointermove',e=>{if(drag<0)return;const p=point(e);nodes[drag].x=clamp(p.x,30,770);nodes[drag].y=clamp(p.y,40,395);});
    const release=e=>{if(drag>=0){const p=point(e);if(last&&Math.hypot(last.x-p.x,last.y-p.y)>4)moves++;drag=-1;}};s.rawOn(c,'pointerup',release);s.rawOn(c,'pointercancel',()=>drag=-1);s.onPause=()=>drag=-1;
    s.on(c,'keydown',e=>{if(/^[1-8]$/.test(e.key)){selected=Number(e.key)-1;e.preventDefault();return;}const offset={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,-10],ArrowDown:[0,10]}[e.key];if(offset&&selected>=0){e.preventDefault();nodes[selected].x=clamp(nodes[selected].x+offset[0],30,770);nodes[selected].y=clamp(nodes[selected].y+offset[1],40,395);moves++;}});
    s.on($(root,'#tree-hint'),'click',()=>{hintUntil=s.elapsed+8;s.feedback('Шарики соединены по порядку 1–8. Размести их по кругу на отмеченных местах.');});
    s.on($(root,'#check-tree'),'click',()=>{const {total}=intersections();const crowded=nodes.some((a,i)=>nodes.some((b,j)=>j>i&&Math.hypot(a.x-b.x,a.y-b.y)<48));if(total===0&&!crowded)s.end(true,Math.max(500,2000-moves*12-s.elapsed*2));else s.feedback(crowded?'Шарики слишком близко. Дай каждому немного места.':`Ещё ${total} пересечений. Розовые нити подсказывают, где искать.`);});
    s.frame=draw;draw();return s;
  }

  function burgerRush(root,env){
    const food={bun:['🥯','булочка'],patty:['🥩','котлета'],cheese:['🧀','сыр'],salad:['🥬','салат'],tomato:['🍅','помидор']};
    mount(root,stat('Бургеры','g-count','0 / 2')+stat('Время','g-time','65')+stat('Сердца','g-lives','♥♥♥♥♥'),'<div class="rush-order">ЛОВИ СЕЙЧАС <strong id="rush-next"></strong><span id="rush-name"></span></div><div class="canvas-wrap"><canvas class="game-canvas" tabindex="0" aria-label="Бургерный переполох: выбирай одну из трёх дорожек стрелками, мышью или пальцем"></canvas></div>','Выбирай дорожку с нужной начинкой. Лишнее не лови! Каждый готовый бургер добавляет 5 секунд.','<div class="lane-buttons"><button class="lane-button" data-lane="0">← Левая</button><button class="lane-button selected" data-lane="1">↓ Средняя</button><button class="lane-button" data-lane="2">Правая →</button></div>');
    const s=new Session(root,env),{c,ctx,point}=canvas(root),xs=[133,400,667];let lane=1,time=65,lives=5,served=0,stack=[],recipe=[],items=[],spawn=.25,wave=0,score=0,combo=0,popUntil=0;
    function choose(n){lane=clamp(n,0,2);root.querySelectorAll('[data-lane]').forEach((b,i)=>b.classList.toggle('selected',i===lane));}
    function nextRecipe(){recipe=['bun',...shuffle(['patty','cheese','salad','tomato']).slice(0,3),'bun'];stack=[];}
    function orderLabel(){const next=food[recipe[stack.length]];text(root,'#rush-next',next[0]);text(root,'#rush-name',next[1]);}
    root.querySelectorAll('[data-lane]').forEach(b=>s.on(b,'click',()=>choose(Number(b.dataset.lane))));
    s.on(document,'keydown',e=>{if(['ArrowLeft','a','A','ArrowRight','d','D'].includes(e.key)){e.preventDefault();if(!e.repeat)choose(lane+(['ArrowLeft','a','A'].includes(e.key)?-1:1));}else if(['1','2','3'].includes(e.key))choose(Number(e.key)-1);});
    const steer=e=>choose(Math.floor(clamp(point(e).x,0,799)/800*3));s.on(c,'pointerdown',e=>{e.preventDefault();c.setPointerCapture(e.pointerId);steer(e);});s.on(c,'pointermove',e=>{if(e.pointerType==='mouse'||e.buttons)steer(e);});
    function ingredient(type,x,y,scale=1){ctx.save();ctx.translate(x,y);ctx.scale(scale,scale);if(type==='bun'){box(ctx,-45,-16,90,29,18,'#f5ba66','#c88b55',2);for(let i=0;i<5;i++)ellipseSeed(-29+i*14,-7+(i%2)*4);}else if(type==='patty')box(ctx,-44,-10,88,22,10,'#96604e','#6d4445',2);else if(type==='cheese'){box(ctx,-48,-6,96,13,3,'#ffdc62','#e2ae42',2);ctx.beginPath();ctx.moveTo(-20,6);ctx.lineTo(-8,16);ctx.lineTo(3,6);ctx.fillStyle='#ffdc62';ctx.fill();}else if(type==='salad'){for(let i=0;i<7;i++)circle(ctx,-40+i*13,0,12,'#8dc665','#609b52',2);}else{box(ctx,-44,-8,88,16,8,'#ef7a72','#c65564',2);pathLine(-35,0,35,0,'#ffaaa0',2);}ctx.restore();}
    function ellipseSeed(x,y){ctx.fillStyle='#fff0c1';ctx.beginPath();ctx.ellipse(x,y,3,1.5,-.4,0,Math.PI*2);ctx.fill();}
    function pathLine(x1,y1,x2,y2,color,width){ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
    function draw(){
      const sky=ctx.createLinearGradient(0,0,0,440);sky.addColorStop(0,'#91dce7');sky.addColorStop(1,'#e1f1e7');ctx.fillStyle=sky;ctx.fillRect(0,0,800,440);circle(ctx,690,66,34,'#ffe6a3');ctx.fillStyle='#8bcbd9';ctx.fillRect(0,157,800,66);for(let i=0;i<10;i++)pathLine(i*95,182,i*95+42,182,'#c7f5ee',3);
      ctx.fillStyle='#ffd9ab';ctx.fillRect(0,223,800,217);for(let i=0;i<3;i++){box(ctx,xs[i]-108,54,216,360,20,i===lane?'#fff5dc88':'#fff9ed33');pathLine(xs[i]-111,74,xs[i]-111,402,'#efbb95',2);}
      box(ctx,19,13,261,34,10,'#fff6e8');label(ctx,'ШИРОКАЯ БАЛКА · ОБЕД ЛЕТИТ!',149,31,12,'#ba7c7d');
      for(const item of items){circle(ctx,xs[item.lane],item.y,47,item.type===recipe[stack.length]?'#fff5c166':'#fff7e544');ingredient(item.type,xs[item.lane],item.y,.85);}
      const x=xs[lane];ctx.fillStyle='#c1897044';ctx.beginPath();ctx.ellipse(x,413,90,11,0,0,Math.PI*2);ctx.fill();box(ctx,x-76,386,152,17,8,'#fff9ee','#bca4a7',3);for(let i=0;i<stack.length;i++)ingredient(stack[i],x,380-i*15,.8);label(ctx,'☝',x+96,390,36);if(s.elapsed<popUntil){box(ctx,239,92,322,53,16,'#fff2c9');label(ctx,'БУРГЕР СПАСЁН! +5 СЕКУНД',400,120,17,'#b17b7a');}
      for(let i=0;i<recipe.length;i++){circle(ctx,318+i*40,431,9,i<stack.length?'#9cc96e':'#f1ba9b');}
    }
    nextRecipe();orderLabel();s.feedback('Три дорожки. Один нужный ингредиент. Поехали!');
    s.frame=dt=>{
      time-=dt;spawn-=dt;
      if(!items.length&&spawn<=0){const target=recipe[stack.length],correct=Math.floor(Math.random()*3),others=Object.keys(food).filter(k=>k!==target);items=xs.map((_,i)=>({lane:i,y:-45,type:i===correct?target:others[Math.floor(Math.random()*others.length)]}));wave++;}
      let caught=null;for(const item of items){item.y+=(215+served*27+Math.min(35,wave*2))*dt;if(item.lane===lane&&item.y>=350&&item.y<406)caught=item;}
      if(caught){if(caught.type===recipe[stack.length]){stack.push(caught.type);combo++;score+=100+Math.min(combo,8)*15;s.feedback('Есть! Теперь следующая начинка.');if(stack.length===recipe.length){served++;text(root,'#g-count',`${served} / 2`);if(served===2){s.end(true,score+time*15+lives*80);return;}time+=5;popUntil=s.elapsed+1.1;nextRecipe();}}else{lives--;combo=0;s.feedback('Это лишняя начинка! Смотри, что показано сверху.');if(lives===0){s.end(false,score,'Начинка разлетелась кто куда. Переставляй поднос на дорожку с ингредиентом, который показан сверху.');return;}}items=[];spawn=.2;orderLabel();}
      else if(items.length&&items[0].y>465){items=[];spawn=.1;s.feedback('Улетело в море. Следующая порция уже на подходе!');}
      text(root,'#g-time',Math.max(0,Math.ceil(time)));text(root,'#g-lives','♥'.repeat(lives)+'♡'.repeat(5-lives));draw();if(time<=0)s.end(false,score,'Ветер оказался быстрее! Ещё один заезд — и обед будет наш.');
    };draw();return s;
  }

  function dreamNight(root,env){
    mount(root,stat('Сны','g-count','0 / 3')+stat('Время','g-time','Смотри')+stat('Огоньки','g-lives','♥♥♥'),'<div class="canvas-wrap"><canvas class="game-canvas" tabindex="0" aria-label="Соединяй звёзды в порядке из подсказки: веди пальцем, мышью или нажимай цифры"></canvas></div><div class="dream-toolbar"><span id="dream-title"></span><button class="small-button" id="dream-hint">Показать звёздную дорожку ✦</button></div>','Запомни порядок звёзд. После подсказки проведи по ним или нажимай по очереди. Подсказкой можно пользоваться снова; на клавиатуре — цифры 1–8.');
    const s=new Session(root,env),{c,ctx,point}=canvas(root);
    const dreams=[{name:'Дом, в котором тепло',points:[[230,315],[230,205],[400,85],[570,205],[570,315],[400,315]],wish:'Пусть дома всегда будет уютно.'},{name:'Сердце спокойной ночи',points:[[400,337],[225,235],[225,147],[305,105],[400,171],[495,105],[575,147],[575,235]],wish:'Пусть рядом будут те, с кем спокойно.'},{name:'Луна добрых сказок',points:[[475,87],[335,111],[254,211],[296,316],[442,345],[371,250],[394,153]],wish:'Пусть сны будут добрыми.'}];
    let round=0,lives=3,score=0,trail=[],previewUntil=0,time=27,dragging=false,lockedUntil=0,transition=false,hints=0;
    function begin(){trail=[];time=27;previewUntil=s.elapsed+4;transition=false;text(root,'#dream-title',dreams[round].name);s.feedback('Запомни светящуюся дорожку и порядок звёзд.');}
    function attempt(index){
      if(transition||s.elapsed<previewUntil||s.elapsed<lockedUntil||index<0||index===trail.at(-1))return;
      if(index===trail.length){trail.push(index);score+=90;s.feedback('Тихонько… звёзды складываются в сон.');if(trail.length===dreams[round].points.length){transition=true;dragging=false;score+=Math.ceil(time)*5;text(root,'#g-count',`${round+1} / ${dreams.length}`);s.feedback(dreams[round].wish);s.after(1.7,()=>{if(round===dreams.length-1)s.end(true,score+lives*200);else{round++;begin();}});}}
      else{lives--;text(root,'#g-lives','♥'.repeat(lives)+'♡'.repeat(3-lives));if(lives===0){s.end(false,score,'Звёзды немного перепутались. Можно попробовать снова и пользоваться подсказкой в любой момент.');return;}trail=[];previewUntil=s.elapsed+2.5;lockedUntil=s.elapsed+.5;s.feedback('Порядок перепутался. Звёзды покажут дорожку ещё раз.');}
    }
    function find(p){let nearest=-1,distance=Math.min(48,Math.max(30,22/(c.getBoundingClientRect().width/800)));dreams[round].points.forEach(([x,y],i)=>{const d=Math.hypot(x-p.x,y-p.y);if(d<distance){nearest=i;distance=d;}});return nearest;}
    s.on(c,'pointerdown',e=>{e.preventDefault();dragging=true;c.setPointerCapture(e.pointerId);attempt(find(point(e)));});s.on(c,'pointermove',e=>{if(dragging)attempt(find(point(e)));});s.rawOn(c,'pointerup',()=>dragging=false);s.rawOn(c,'pointercancel',()=>dragging=false);s.rawOn(c,'lostpointercapture',()=>dragging=false);s.onPause=()=>dragging=false;
    s.on(document,'keydown',e=>{if(/^[1-8]$/.test(e.key)){e.preventDefault();if(!e.repeat&&Number(e.key)<=dreams[round].points.length)attempt(Number(e.key)-1);}});
    s.on($(root,'#dream-hint'),'click',()=>{if(transition)return;previewUntil=s.elapsed+3;hints++;score=Math.max(0,score-40);s.feedback('Звёзды подсказывают. Время на паузе, пока дорожка светится.');});
    function draw(){
      const sky=ctx.createLinearGradient(0,0,0,440);sky.addColorStop(0,'#29205f');sky.addColorStop(1,'#9364a3');ctx.fillStyle=sky;ctx.fillRect(0,0,800,440);
      for(let i=0;i<55;i++){const x=(i*173+31)%800,y=(i*97+21)%400;star(ctx,x,y,1.5+i%3,'#eacde8');}circle(ctx,714,69,32,'#ffe3a2');circle(ctx,728,58,29,'#3b286c');
      ctx.fillStyle='#b89dce55';ctx.beginPath();ctx.ellipse(70,402,165,49,0,0,Math.PI*2);ctx.ellipse(345,440,280,56,0,0,Math.PI*2);ctx.ellipse(752,418,180,52,0,0,Math.PI*2);ctx.fill();
      box(ctx,21,17,353,34,10,'#25164e77');label(ctx,`СОН ${round+1}: ${dreams[round].name.toUpperCase()}`,197,35,12,'#f4dbef');
      const points=dreams[round].points,preview=s.elapsed<previewUntil;
      if(preview||transition){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));if(transition)ctx.closePath();ctx.strokeStyle=transition?'#ffe6a8':'#dcc2ed99';ctx.lineWidth=3;ctx.setLineDash(preview?[4,9]:[]);ctx.stroke();ctx.setLineDash([]);}
      if(trail.length>1){ctx.beginPath();trail.forEach((index,i)=>{const [x,y]=points[index];i?ctx.lineTo(x,y):ctx.moveTo(x,y);});ctx.lineWidth=4;ctx.strokeStyle='#ffdf95';ctx.stroke();}
      points.forEach(([x,y],i)=>{const done=trail.includes(i);circle(ctx,x,y,28,done?'#ffdf8b22':'#bfa3ec19');star(ctx,x,y,done?18:14,done?'#ffe3a2':'#dfc4f1');if(preview){circle(ctx,x+17,y-18,12,'#8d65b0','#ead1fa',1);label(ctx,i+1,x+17,y-17,12,'#fff1d2');}if(i===0&&!trail.length){ctx.beginPath();ctx.arc(x,y,31,0,Math.PI*2);ctx.strokeStyle='#ffe2a6';ctx.lineWidth=2;ctx.stroke();label(ctx,'Начни здесь',x,y+43,11,'#ebcee9');}});
      if(transition){box(ctx,190,377,420,39,14,'#f8e9dc');label(ctx,dreams[round].wish,400,398,13,'#986d9f');}else label(ctx,preview?'Смотри на порядок звёзд…':'Соедини звёзды, как в подсказке ♡',400,420,12,'#dab8de');
    }
    begin();s.frame=dt=>{if(!transition&&s.elapsed>=previewUntil){time-=dt;if(time<=0){lives--;text(root,'#g-lives','♥'.repeat(lives)+'♡'.repeat(3-lives));if(lives===0){s.end(false,score,'Рассвело чуть раньше, чем мы собрали все сны. Начнём новую звёздную ночь?');return;}begin();s.feedback('Этот сон пока ускользнул. Попробуем ещё раз.');}}text(root,'#g-time',transition?'✦':s.elapsed<previewUntil?'Смотри':Math.max(0,Math.ceil(time)));draw();};draw();return s;
  }

  function marcel(root,env){
    mount(root,stat('Мурчание','g-love','0%')+stat('Настроение','g-mood','♥♥♥')+stat('Поглаживания','g-strokes','0'),`<div class="marcel-request" id="marcel-request" role="status">Погладь щёчку — зажми и плавно води по огоньку ♡</div><div class="canvas-wrap"><canvas class="game-canvas marcel-canvas" tabindex="0" aria-label="Погладь Марселя. Мышь или палец: зажми и двигай по подсвеченной области. Клавиатура: 1 — щёчка, 2 — лоб, 3 — спинка, удерживай пробел."></canvas></div><div class="marcel-meters"><label>♥ Уют <progress id="marcel-love" max="100" value="0"></progress></label><label>☁ Усталость <progress id="marcel-fatigue" max="100" value="0"></progress></label></div>`, 'Гладь подсвеченную область плавно, не просто нажимай. Отпускай, чтобы Марсель передохнул. С клавиатуры: 1 / 2 / 3 выбирают место, удержание пробела — поглаживание.');
    const s=new Session(root,env),{c,ctx,point}=canvas(root);
    const zones=[{x:253,y:255,rx:41,ry:30,name:'щёчку',key:'1'},{x:309,y:182,rx:47,ry:27,name:'лоб',key:'2'},{x:475,y:250,rx:73,ry:42,name:'спинку',key:'3'}];
    let love=0,fatigue=0,phase=0,mistakes=0,goodDistance=0,pending=0,wrong=0,pointerId=null,previous=null,cursor=null,keyboard=false,selected=0,restUntil=0,winning=false,lastParticle=0;
    const particles=[];
    const inside=(p,z)=>((p.x-z.x)/z.rx)**2+((p.y-z.y)/z.ry)**2<=1;
    function release(){pointerId=null;previous=null;cursor=null;pending=0;wrong=0;}
    s.on(c,'pointerdown',e=>{if(pointerId!==null)return;e.preventDefault();pointerId=e.pointerId;previous=point(e);cursor=previous;c.setPointerCapture(e.pointerId);});
    s.on(c,'pointermove',e=>{if(e.pointerId!==pointerId||!previous)return;const next=point(e);const distance=Math.min(80,Math.hypot(next.x-previous.x,next.y-previous.y));if(inside(next,zones[phase])&&inside(previous,zones[phase]))pending+=distance;else if(next.x>180&&next.x<650&&next.y>110&&next.y<355)wrong+=distance;previous=next;cursor=next;});
    s.rawOn(c,'pointerup',e=>{if(e.pointerId===pointerId)release();});s.rawOn(c,'pointercancel',release);s.rawOn(c,'lostpointercapture',release);
    s.on(document,'keydown',e=>{if(['1','2','3'].includes(e.key)){selected=Number(e.key)-1;return;}if(e.key===' '){e.preventDefault();keyboard=true;}});
    s.rawOn(document,'keyup',e=>{if(e.key===' ')keyboard=false;});s.onPause=()=>{release();keyboard=false;};
    function ellipse(x,y,rx,ry,fill,stroke,width=2){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.lineWidth=width;ctx.strokeStyle=stroke;ctx.stroke();}}
    function path(points,color,width=4){ctx.beginPath();for(let i=0;i<points.length;i++){const p=points[i];if(i===0)ctx.moveTo(p[0],p[1]);else ctx.lineTo(p[0],p[1]);}ctx.lineWidth=width;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle=color;ctx.stroke();}
    function draw(){
      const resting=s.elapsed<restUntil,relaxed=love>25&&!resting,breath=Math.sin(s.elapsed*2)*2;
      const room=ctx.createLinearGradient(0,0,800,440);room.addColorStop(0,'#e5c4e6');room.addColorStop(1,'#f8d8d1');ctx.fillStyle=room;ctx.fillRect(0,0,800,440);
      for(let x=28;x<800;x+=53){ctx.fillStyle='#b692c311';ctx.fillRect(x,0,2,340);}
      box(ctx,37,35,170,174,18,'#c7a6d9','#af8ac3',5);box(ctx,48,46,148,151,12,'#626092');circle(ctx,159,78,23,'#ffe5a4');circle(ctx,169,70,21,'#626092');path([[122,48],[122,194]],'#c5a5d6',7);path([[50,122],[194,122]],'#c5a5d6',7);for(let i=0;i<14;i++)circle(ctx,57+(i*47)%130,56+(i*29+s.elapsed*9)%128,2,'#efe5ff');box(ctx,27,201,190,14,5,'#fff0f8','#c4a0ca',2);
      box(ctx,632,220,129,19,7,'#ad85af','#956c9b',2);box(ctx,646,238,12,95,5,'#bf99bb');box(ctx,734,238,12,95,5,'#bf99bb');box(ctx,653,178,42,42,10,'#fff4e8','#d0abbc',3);path([[697,188],[709,188],[710,202],[697,203]],'#d0abbc',5);label(ctx,'♥',674,201,19,'#ec91ae');
      path([[584,14],[602,66],[647,85],[702,65],[754,16]],'#ab8db7',3);[[593,40],[611,72],[649,84],[687,74],[726,45]].forEach(([x,y],i)=>{circle(ctx,x,y+7,10,['#ffd67f','#fb91b5','#a5e2ce'][i%3]);});
      ctx.fillStyle='#c2a0ba';ctx.fillRect(0,346,800,94);for(let i=0;i<9;i++)path([[i*106,347],[i*106-20,440]],'#b38fae',2);
      ellipse(402,365,286,40,'#8e6d9a25');box(ctx,132,285,510,93,42,'#e9a1bd','#bb7fa5',4);box(ctx,151,295,475,65,31,'#f6bbcf');path([[176,333],[603,333]],'#eaa4c0',3);path([[231,299],[231,354]],'#eaa4c0',3);path([[515,299],[515,354]],'#eaa4c0',3);
      // Silver tabby coat, round cheeks, amber eyes and the pink blanket from his photo.
      ctx.save();ctx.translate(0,breath);
      ctx.beginPath();ctx.moveTo(555,297);ctx.bezierCurveTo(672,319,688,230,632,211);ctx.bezierCurveTo(607,203,604,227,622,237);ctx.strokeStyle='#9da0ae';ctx.lineWidth=34;ctx.lineCap='round';ctx.stroke();
      path([[637,250],[660,260]],'#747b8f',9);path([[623,278],[647,291]],'#747b8f',9);
      const coat=ctx.createLinearGradient(0,167,0,350);coat.addColorStop(0,'#e2e1e6');coat.addColorStop(.6,'#bfc1cb');coat.addColorStop(1,'#a8acbb');ellipse(461,269,143,80,coat,'#9396a7',3);
      for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(392+i*35,197+(i%2)*5);ctx.quadraticCurveTo(375+i*35,224,393+i*35,241);ctx.strokeStyle='#969bab';ctx.lineWidth=9;ctx.stroke();}
      ellipse(431,323,57,24,'#c8cbd3','#a0a4b2',2);ellipse(320,322,54,24,'#d7d8df','#a0a4b2',2);for(let i=0;i<3;i++){path([[292+i*13,327],[291+i*13,337]],'#a5a9b5',2);path([[414+i*14,328],[413+i*14,338]],'#a5a9b5',2);}
      ctx.beginPath();ctx.moveTo(235,195);ctx.quadraticCurveTo(219,140,231,105);ctx.quadraticCurveTo(273,109,292,157);ctx.moveTo(341,157);ctx.quadraticCurveTo(377,105,399,112);ctx.lineTo(389,198);ctx.closePath();ctx.fillStyle='#c9cbd4';ctx.fill();ctx.strokeStyle='#969bab';ctx.lineWidth=3;ctx.stroke();
      ctx.beginPath();ctx.moveTo(242,164);ctx.lineTo(238,123);ctx.quadraticCurveTo(267,132,275,166);ctx.moveTo(355,165);ctx.lineTo(389,126);ctx.lineTo(380,176);ctx.fillStyle='#d5b9c9';ctx.fill();
      const face=ctx.createRadialGradient(306,210,8,309,238,104);face.addColorStop(0,'#e1e0e4');face.addColorStop(.8,'#c6c8d1');face.addColorStop(1,'#b1b5c2');ellipse(311,231,94,83,face,'#969bab',3);
      path([[283,166],[291,192],[307,175],[320,193],[334,165]],'#8f95a4',6);path([[309,155],[308,170]],'#9096a5',5);path([[246,180],[268,196]],'#9ba1af',6);path([[370,181],[347,197]],'#9ba1af',6);path([[223,224],[248,233]],'#979ead',6);path([[225,249],[246,255]],'#979ead',5);path([[376,227],[397,216]],'#979ead',6);path([[377,250],[397,241]],'#979ead',5);
      ellipse(274,262,36,26,'#d9d9df');ellipse(344,262,36,26,'#d9d9df');
      const eyeHeight=resting?6:relaxed?10:17;
      for(const ex of [272,348]){ellipse(ex,225,24,eyeHeight,'#d7ac58','#858390',3);ellipse(ex+2,225,10,Math.max(3,eyeHeight-2),'#343340');if(eyeHeight>8)circle(ctx,ex+8,220,4,'#fff5ce');path([[ex-23,218-(relaxed?0:4)],[ex+22,220-(relaxed?0:4)]],'#9696a3',4);}
      ctx.beginPath();ctx.moveTo(299,261);ctx.lineTo(322,261);ctx.quadraticCurveTo(313,278,308,273);ctx.closePath();ctx.fillStyle='#b68f91';ctx.fill();ctx.strokeStyle='#8c7c88';ctx.lineWidth=2;ctx.stroke();path([[309,272],[309,279]],'#8c7c88',2);ctx.beginPath();ctx.moveTo(292,279);ctx.quadraticCurveTo(300,286,309,279);ctx.quadraticCurveTo(318,286,327,279);ctx.strokeStyle='#8c7c88';ctx.lineWidth=2;ctx.stroke();
      for(let i=0;i<3;i++){path([[266,270+i*5],[197,258+i*16]],'#f3eff3',2);path([[355,270+i*5],[421,258+i*16]],'#f3eff3',2);}
      ctx.restore();
      box(ctx,560,101,207,69,18,resting?'#e1d3eb':'#fff4dc','#c5a1ca',2);label(ctx,winning?'Мур-р-р! ♥':resting?'Пять минут тишины…':love>45?'Мур… Продолжай ♡':'Я внимательно слушаю.',663,124,13,'#986c9a');label(ctx,resting?'Дай котику передохнуть':'Марсель · начальник уюта',663,147,10,'#af8bac');
      if(!resting&&!winning){const z=zones[phase];ctx.beginPath();ctx.ellipse(z.x,z.y,z.rx+3,z.ry+3,0,0,Math.PI*2);ctx.strokeStyle='#fff3be';ctx.lineWidth=3;ctx.setLineDash([5,7]);ctx.stroke();ctx.setLineDash([]);label(ctx,'✦',z.x,z.y-3,24,'#fff3be');}
      const hand=keyboard?{x:zones[selected].x+Math.sin(s.elapsed*6)*18,y:zones[selected].y}:cursor;if(hand&&!resting&&!winning)label(ctx,'🤚',hand.x+13,hand.y+15,35);
      for(const p of particles){const age=s.elapsed-p.at;label(ctx,p.value,p.x+Math.sin(age*3)*12,p.y-age*45,20-age*4,p.color);}
      box(ctx,220,386,360,29,12,'#f8d5e5');label(ctx,'МАРСЕЛЬ · ОФИЦИАЛЬНЫЙ ХРАНИТЕЛЬ ПЛЕДА',400,402,11,'#aa7196');
    }
    s.frame=dt=>{
      const resting=s.elapsed<restUntil;
      let distance=pending,wrongDistance=wrong;pending=0;wrong=0;
      if(keyboard){if(selected===phase)distance+=140*dt;else wrongDistance+=90*dt;}
      if(!winning&&!resting){
        if(distance>.2){const fast=distance/dt>850,amount=Math.min(distance,420*dt);love=clamp(love+amount*.032*(fast?.35:1),0,100);fatigue+=amount*.05*(fast?1.8:1);goodDistance+=amount;
          if(s.elapsed-lastParticle>.45){const z=zones[phase];particles.push({x:z.x+(Math.random()-.5)*60,y:z.y-30,at:s.elapsed,value:love>60?'мур':'♥',color:'#ca7199'});lastParticle=s.elapsed;}
          s.feedback(fast?'Помедленнее, котику нравится нежность.':fatigue>62?'Марсель устал. Отпусти и дай ему передохнуть ♡':'Вот так… Марсель довольно щурится.');
        }else if(wrongDistance>2){fatigue+=Math.min(wrongDistance,350*dt)*.035;s.feedback(`Сейчас Марсель просит погладить ${zones[phase].name}. Следуй за огоньком.`);}else{fatigue=Math.max(0,fatigue-28*dt);if(fatigue<15)s.feedback('Котик отдохнул. Можно снова гладить.');}
        const nextPhase=love>=67?2:love>=34?1:0;if(nextPhase>phase){phase=nextPhase;release();keyboard=false;s.feedback(`Новое любимое место — ${zones[phase].name}!`);}
        if(fatigue>=85){mistakes++;restUntil=s.elapsed+2.7;love=Math.max(0,love-5);release();keyboard=false;s.feedback('Котик поднял лапку: пора сделать паузу.');if(mistakes>=3){s.end(false,goodDistance*.15,'Марсель решил немного поспать. В следующей попытке гладь его медленнее и делай паузы, пока шкала усталости не выросла.');return;}}
        if(love>=100){winning=true;release();keyboard=false;s.feedback('Идеальное мурчание! Марсель счастлив ♥');s.after(1.2,()=>s.end(true,1800+(3-mistakes)*250+Math.max(0,500-s.elapsed*3)));}
      }else if(resting||winning)fatigue=Math.max(0,fatigue-34*dt);
      particles.splice(0,particles.length,...particles.filter(p=>s.elapsed-p.at<1.6));
      text(root,'#g-love',`${Math.floor(love)}%`);text(root,'#g-mood','♥'.repeat(3-mistakes)+'♡'.repeat(mistakes));text(root,'#g-strokes',Math.floor(goodDistance/75));
      $(root,'#marcel-love').value=love;$(root,'#marcel-fatigue').value=fatigue;$(root,'#marcel-fatigue').classList.toggle('tired',fatigue>62);
      text(root,'#marcel-request',winning?'Марсель одобряет! Мур-р-р ♥':s.elapsed<restUntil?'☁ Лапку поднял — пока не гладим, даём передохнуть.':`✦ Погладь ${zones[phase].name} · клавиша ${zones[phase].key} + пробел`);
      draw();
    };draw();return s;
  }
  return {start:(id,root,env)=>({coins,burger:burgerRush,laugh,scrap,tree,story:dreamNight,marcel})[id](root,env)};
})();
