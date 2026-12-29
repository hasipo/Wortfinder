const $=s=>document.querySelector(s);
const main=$('#main'), dlg=$('#dlg');
function el(tag,props={},...kids){const e=Object.assign(document.createElement(tag),props);e.append(...kids.filter(k=>k!=null));return e}
const btn=(text,onclick,cls='')=>el('button',{type:'button',textContent:text,onclick,className:cls});

/* Speicher: alles bleibt auf dem Gerät */
let own={words:[],scenes:[],places:[],samples:[]}, db=null, saveWarned=false;
const idb=()=>new Promise((ok,no)=>{const r=indexedDB.open('wortfinder',1);r.onupgradeneeded=()=>r.result.createObjectStore('s');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function load(){try{db=await idb();await new Promise(ok=>{const r=db.transaction('s').objectStore('s').get('own');r.onsuccess=()=>{if(r.result)own={...own,...r.result};ok()};r.onerror=ok})}catch(e){db=null}}
function save(){
  const fail=()=>{if(!saveWarned){saveWarned=true;alertBox('Speichern geht hier nicht. Die Einträge sind nach dem Schließen weg.')}};
  try{const t=db.transaction('s','readwrite');t.objectStore('s').put(own,'own');t.onerror=t.onabort=fail;navigator.storage?.persist?.()}catch(e){fail()}
}

function show(...kids){dlg.replaceChildren(...kids);if(!dlg.open)dlg.showModal()}
const close=()=>dlg.close();
function alertBox(t){show(el('p',{textContent:t}),btn('OK',close,'primary'))}

function speak(text){try{speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(text);u.lang='de-DE';u.rate=.85;speechSynthesis.speak(u)}catch(e){}}

/* Erkennungsmodell: beim ersten Mal laden, danach vom Gerät */
const store=(mode,fn)=>new Promise((ok,no)=>{const r=fn(db.transaction('s',mode).objectStore('s'));r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
async function loadModel(){
  if(W)return true;
  try{const saved=db&&await store('readonly',s=>s.get('model'));if(saved){setWeights(saved);return true}}catch(e){}
  try{const res=await fetch(MODEL_URL);if(!res.ok)return false;const buf=await res.arrayBuffer();setWeights(buf);
    try{db&&await store('readwrite',s=>s.put(buf,'model'));navigator.storage?.persist?.()}catch(e){}
    return true}catch(e){return false}
}
const noModel=()=>alertBox('Die Malerkennung ist noch nicht geladen. Bitte einmal mit Internet öffnen.');

/* Geschichte: gesammelte Wörter */
let story=[];
function renderStory(){$('#story').hidden=!story.length;$('#storyWords').replaceChildren(...story.map(w=>el('b',{textContent:w})))}
$('#say').onclick=()=>speak(story.join(', '));
$('#clearStory').onclick=()=>{story=[];renderStory()};

const parse=t=>t.split('\n').map(l=>{const [head,cat,desc]=l.split(';'),i=head.indexOf(' ');return{icon:head.slice(0,i),word:head.slice(i+1),cat,desc:desc?desc.split(','):[]}});
const places=()=>{const p={};for(const k in PLACES)p[k]=parse(PLACES[k]);for(const c of own.places)p[c]??=[];for(const w of own.words)(p[w.place]??=[]).push({...w,own:true});return p};
const allWords=()=>Object.values(places()).flat();
const picture=w=>w.img?el('img',{src:w.img,alt:''}):el('i',{textContent:w.icon||'💬'});
const tile=w=>el('button',{type:'button',className:'tile',onclick:()=>openWord(w)},picture(w),el('span',{textContent:w.word}));

function openWord(w){
  const pic=w.img?el('img',{src:w.img,alt:''}):el('div',{className:'big',textContent:w.icon||'💬'});
  const info=[w.cat,...(w.desc||[])].filter(Boolean).join(' · ');
  show(pic,el('h2',{textContent:w.word}),el('p',{textContent:info}),
    el('div',{className:'row',style:'justify-content:center'},
      btn('🔊 Hören',()=>speak(w.word)),
      btn('+ Geschichte',()=>{story.push(w.word);renderStory();close()},'primary'),
      w.own?btn('✏️ Bearbeiten',()=>editWord(w.id)):null,
      w.own?btn('🗑️ Löschen',()=>confirmBox(`„${w.word}“ löschen?`,()=>{own.words=own.words.filter(x=>x.id!==w.id);own.samples=own.samples.filter(x=>x.word!==w.word);save();render()})):null,
      btn('Zurück',close)));
}
function confirmBox(t,yes){show(el('p',{textContent:t}),el('div',{className:'row',style:'justify-content:center'},btn('Ja',()=>{close();yes()},'primary'),btn('Nein',close)))}

let tab='words', place=null, filter=null, scene=null;
const MINE='⭐ Meine Wörter';
function newPlace(){askText('Name der Kategorie (z. B. Sport)',name=>{const key='📁 '+name;
  if(!places()[key]){own.places.push(key);save()}if(tab==='add'){draft.place=key}else{place=key;filter=null;tab='words'}render()})}
function render(){
  document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
  main.replaceChildren();
  $('#ai').textContent=getKey()?'✨ KI: an':'✨ KI: aus';
  ({words:viewWords,guess:viewGuess,draw:viewDraw,pictures:viewPictures,add:viewAdd,ai:viewAI})[tab]();
}

function viewWords(){
  const p=places();
  if(!place){
    const g=el('div',{className:'grid'});
    for(const name in p){const i=name.indexOf(' '),icon=i>0?name.slice(0,i):'📁';
      g.append(el('button',{type:'button',className:'tile',onclick:()=>{place=name;filter=null;render()}},el('i',{textContent:icon}),el('span',{textContent:i>0?name.slice(i+1):name})))}
    g.append(el('button',{type:'button',className:'tile',onclick:newPlace},el('i',{textContent:'➕'}),el('span',{textContent:'Neue Kategorie'})));
    main.append(el('h2',{textContent:'Wo?'}),g);return;
  }
  const list=p[place]||[];
  const chips=el('div',{className:'chips'});
  const values=[...new Set(list.flatMap(w=>[w.cat,...(w.desc||[])]).filter(Boolean))]
    .filter(v=>list.filter(w=>w.cat===v||w.desc?.includes(v)).length>1);
  for(const v of values)chips.append(btn(v,()=>{filter=filter===v?null:v;render()},filter===v?'on':''));
  const g=el('div',{className:'grid'});
  g.append(...list.filter(w=>!filter||w.cat===filter||w.desc?.includes(filter)).map(tile));
  const mine=own.places.includes(place);
  main.append(el('div',{className:'row'},btn('← Orte',()=>{place=null;render()}),btn('➕ Wort hier',()=>{draft={...emptyDraft(),place};tab='add';render()})),
    el('h2',{textContent:place}),chips,g,
    mine?el('div',{className:'row'},btn('Kategorie löschen',()=>confirmBox('Kategorie löschen? Die Wörter kommen zu „Meine Wörter“.',()=>{
      own.words.forEach(w=>{if(w.place===place)w.place=MINE});own.places=own.places.filter(c=>c!==place);place=null;save();render()}))):null);
}

/* Fotos aus dem Alltag mit antippbaren Punkten */
let zoom=1, placing=false;
function viewPictures(){
  if(scene)return viewScene();
  const pick=el('input',{type:'file',accept:'image/*',multiple:true,onchange:async()=>{
    let bad=false,n=0;for(const f of pick.files){try{own.scenes.push({name:'Bild '+(own.scenes.length+1),img:await readImage(f,1600),dots:[]});n++}catch(x){bad=true}}
    if(n)save();render();if(bad)badImage()}});
  const g=el('div',{className:'grid wide'},...own.scenes.map(sc=>el('button',{type:'button',className:'tile',onclick:()=>{scene=sc;zoom=1;placing=!sc.dots.length;render()}},el('img',{src:sc.img,alt:''}),el('span',{textContent:sc.name}))));
  main.append(el('h2',{textContent:'Meine Bilder'}),
    own.scenes.length?g:el('p',{textContent:'Noch keine Bilder. Fotografiere Orte, an denen du häufiger bist: Küche, Garten, Werkstatt, Stammplatz.'}),
    el('label',{className:'upload'},'📷 Fotos hinzufügen',pick));
}
function pointCard(d){
  show(el('div',{className:'word',textContent:d.word}),el('div',{className:'row center'},
    btn('🔊 Hören',()=>speak(d.word),'primary'),btn('+ Geschichte',()=>{story.push(d.word);renderStory();close()}),
    btn('🗑️ Punkt löschen',()=>{scene.dots=scene.dots.filter(x=>x!==d);save();close();render()}),btn('Zurück',close)));
}
function viewScene(){
  const s=scene, img=el('img',{src:s.img,alt:s.name}), box=el('div',{},img);
  box.style.width=zoom*100+'%';
  for(const d of s.dots){const b=btn('',e=>{e.stopPropagation();pointCard(d)},'dot');
    b.style.left=d.x*100+'%';b.style.top=d.y*100+'%';b.setAttribute('aria-label',d.word);box.append(b)}
  img.onclick=e=>{if(!placing)return;const r=img.getBoundingClientRect(),x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
    askText('Wie heißt das?',word=>{s.dots.push({x,y,word});save();render()},allWords().map(w=>w.word))};
  const wrap=el('div',{className:'scene'},box);
  const rezoom=z=>{const cx=(wrap.scrollLeft+wrap.clientWidth/2)/box.offsetWidth,cy=(wrap.scrollTop+wrap.clientHeight/2)/box.offsetHeight;
    zoom=Math.min(4,Math.max(1,z));box.style.width=zoom*100+'%';wrap.scrollLeft=cx*box.offsetWidth-wrap.clientWidth/2;wrap.scrollTop=cy*box.offsetHeight-wrap.clientHeight/2};
  const i=own.scenes.indexOf(s), go=k=>{scene=own.scenes[(i+k+own.scenes.length)%own.scenes.length];zoom=1;placing=false;render()};
  main.append(el('div',{className:'row'},btn('← Alle',()=>{scene=null;placing=false;render()}),btn('◀',()=>go(-1)),btn('▶',()=>go(1)),btn('➖',()=>rezoom(zoom-.5)),btn('➕',()=>rezoom(zoom+.5))),
    el('h2',{textContent:s.name}),placing?el('p',{textContent:'Tippe auf ein Ding und gib ihm einen Namen.'}):null,wrap,
    el('div',{className:'row'},btn(placing?'✓ Fertig':'📍 Punkte setzen',()=>{placing=!placing;render()},placing?'primary':''),
      btn('✏️ Name',()=>askText('Name des Bildes',n=>{s.name=n;save();render()})),
      btn('🗑️ Bild',()=>confirmBox('Bild mit allen Punkten löschen?',()=>{own.scenes=own.scenes.filter(x=>x!==s);save();scene=null;render()}))));
}
function askText(label,done,options=[]){
  const input=el('input',{required:true});input.setAttribute('list','known');
  const list=el('datalist',{id:'known'},...options.map(o=>el('option',{value:o})));
  const f=el('form',{onsubmit:e=>{e.preventDefault();const v=input.value.trim();if(v){close();done(v)}}},el('label',{},label,input),list,el('button',{className:'primary',textContent:'Speichern'}),btn('Abbrechen',close));
  show(f);input.focus();
}

/* Raten: Ja-Nein-Fragen. Eine falsche Antwort schließt nichts aus, sie zählt nur dagegen. */
let answers=[];
const BUILTIN=QUESTIONS.map(q=>[new Set(q[3].split('|')),new Set(q[4].split('|'))]);
// 1 = ja, .5 = manchmal, 0 = nein
const value=(w,i)=>w.own?(w.tags?.includes(QUESTIONS[i][0])?1:0):BUILTIN[i][0].has(w.word)?1:BUILTIN[i][1].has(w.word)?.5:0;
function ranking(){
  const list=allWords().filter(w=>!w.own||w.tags?.length);
  return list.map(w=>{let s=0;for(const [i,a] of answers)if(a!==null)s-=2.5*Math.abs(a-value(w,i));return{w,p:Math.exp(s)}})
    .sort((a,b)=>b.p-a.p);
}
// die Frage, die die wahrscheinlichen Wörter am ehesten halbiert
function nextQuestion(r){
  const total=r.reduce((n,x)=>n+x.p,0),asked=new Set(answers.map(a=>a[0]));
  let best=null,score=.04;
  QUESTIONS.forEach((q,i)=>{if(asked.has(i))return;const yes=r.reduce((n,x)=>n+x.p*value(x.w,i),0)/total,s=Math.min(yes,1-yes);if(s>score){score=s;best=i}});
  return best;
}
function viewGuess(){
  const r=ranking(),q=answers.length<15?nextQuestion(r):null;
  const answer=a=>{answers.push([q,a]);render()};
  main.append(el('div',{className:'row'},btn('↩️ Zurück',()=>{answers.pop();render()}),btn('🔄 Neu',()=>{answers=[];render()})));
  if(q!==null){
    const [,icon,text]=QUESTIONS[q];
    main.append(el('div',{className:'question'},el('i',{textContent:icon}),el('h2',{textContent:text}),btn('🔊',()=>speak(text))),
      el('div',{className:'answers'},btn('✅ Ja',()=>answer(1),'yes'),btn('❌ Nein',()=>answer(0),'no'),btn('🤷 Weiß nicht',()=>answer(null))));
  }
  if(q===null||answers.length>=3)main.append(el('h2',{textContent:'Meinst du …?'}),el('div',{className:'grid'},...r.slice(0,q===null?12:6).map(x=>tile(x.w))));
}
function tagBoxes(tags=[]){
  const boxes=QUESTIONS.map(([id,icon,text])=>el('label',{className:'check'},el('input',{type:'checkbox',value:id,checked:tags.includes(id)}),`${icon} ${text}`));
  return{node:el('details',{open:tags.length>0},el('summary',{textContent:'Fragen anzeigen'}),...boxes),get:()=>boxes.map(b=>b.firstChild).filter(i=>i.checked).map(i=>i.value)};
}

/* Malen */
function drawPad(onStroke=()=>{}){
  const size=560, cv=el('canvas',{width:size,height:size}), c=cv.getContext('2d');
  let strokes=[], cur=null;
  const paint=()=>{c.fillStyle='#fff';c.fillRect(0,0,size,size);c.strokeStyle='#000';c.lineWidth=12;c.lineCap=c.lineJoin='round';
    for(const s of strokes){c.beginPath();c.moveTo(...s[0]);for(const p of s)c.lineTo(...p);c.stroke()}};
  const pos=e=>{const r=cv.getBoundingClientRect();return[(e.clientX-r.left)*size/r.width,(e.clientY-r.top)*size/r.height]};
  cv.onpointerdown=e=>{cv.setPointerCapture(e.pointerId);cur=[pos(e)];strokes.push(cur);paint()};
  cv.onpointermove=e=>{if(cur){cur.push(pos(e));paint()}};
  cv.onpointerup=cv.onpointercancel=()=>{cur=null;onStroke()};
  paint();
  return{node:cv,strokes:()=>strokes,undo(){strokes.pop();paint();onStroke()},clear(){strokes=[];paint();onStroke()}};
}
function viewDraw(){
  const out=el('div',{className:'grid'}), pad=drawPad(()=>guess());
  let feat=null, turn=0;
  const extra=el('div',{className:'row'});
  const card=n=>tile(allWords().find(w=>w.word.toLowerCase()===n.toLowerCase())||{word:n,icon:'💬'});
  // eigene Zeichnungen zuerst, danach das eingebaute Modell
  function mineFirst(){
    const best={};for(const s of own.samples)best[s.word]=Math.max(best[s.word]||0,similarity(feat,s.vec));
    return Object.entries(best).filter(e=>e[1]>=MATCH).sort((a,b)=>b[1]-a[1]).slice(0,3).map(e=>e[0]);
  }
  function guess(){
    const strokes=pad.strokes();turn++;out.replaceChildren();extra.replaceChildren();feat=null;
    if(!strokes.length)return;
    if(!W){loadModel().then(ok=>ok?guess():noModel());return}
    feat=features(toInput(strokes));
    out.append(...[...new Set([...mineFirst(),...predict(feat)])].map(card));
    extra.append(btn('💾 Zeichnung merken',teach));
    extra.append(btn('✨ KI fragen',ask,'ai'));
  }
  function teach(){
    const vec=Array.from(feat,v=>Math.round(v*1000)/1000);
    askText('Was hast du gemalt?',word=>{
      const known=allWords().find(w=>w.word.toLowerCase()===word.toLowerCase());
      if(known)word=known.word;else own.words.push({id:Date.now(),word,cat:'',desc:[],place:MINE,img:null});
      own.samples.push({word,vec});save();alertBox(`Gemerkt: ${word}`);guess();
    },allWords().map(w=>w.word));
  }
  async function ask(){
    const mine=turn, names=await runAI(()=>aiDrawing(pad.strokes()),['Angelrute','Peitsche','Antenne']);
    if(names&&mine===turn)out.replaceChildren(...names.map(card));
  }
  main.append(el('h2',{textContent:'Male das Ding'}),pad.node,el('div',{className:'row'},btn('↩️ Zurück',pad.undo),btn('🗑️ Neu',pad.clear)),
    extra,el('p',{textContent:'Meinst du …?'}),out);
}
const MATCH=.78;
const framed=window.top!==window;
const getKey=()=>{try{return localStorage.getItem('wortfinder-key')||''}catch(e){return''}};
function drawingPng(strokes){
  const c=el('canvas',{width:280,height:280}),x=c.getContext('2d');
  x.fillStyle='#fff';x.fillRect(0,0,280,280);x.strokeStyle='#000';x.lineWidth=6;x.lineCap=x.lineJoin='round';
  for(const s of strokes){x.beginPath();x.moveTo(s[0][0]/2,s[0][1]/2);for(const p of s)x.lineTo(p[0]/2,p[1]/2);x.stroke()}
  return c.toDataURL('image/png').split(',')[1];
}
/* ✨ KI: alles andere funktioniert ohne. Gesendet wird nur, was gerade gefragt wird. */
async function frageKI(content){
  let res;
  try{res=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',signal:AbortSignal.timeout(20000),
    headers:{'content-type':'application/json','x-api-key':getKey(),'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},
    body:JSON.stringify({model:'claude-haiku-5-5',max_tokens:300,thinking:{type:'disabled'},messages:[{role:'user',content}]})})}
  catch(e){throw new Error('Keine Verbindung zur KI.')}
  if(!res.ok)throw new Error(res.status===401?'Der Schlüssel stimmt nicht.':res.status===429?'Zu viele Anfragen. Bitte kurz warten.':`Die KI antwortet nicht (Fehler ${res.status}). Guthaben prüfen.`);
  return (await res.json()).content.filter(b=>b.type==='text').map(b=>b.text).join('');
}
function list(text){const n=text.split(/[;\n]/).map(s=>s.replace(/^[\s\d.)-]+|[.\s]+$/g,'')).filter(Boolean).slice(0,6);if(!n.length)throw new Error('Die KI hat nichts gefunden.');return n}
const aiDrawing=async strokes=>list(await frageKI([{type:'image',source:{type:'base64',media_type:'image/png',data:drawingPng(strokes)}},
  {type:'text',text:'Eine Person mit Wortfindungsstörung hat ein Wort gemalt. Nenne die 6 wahrscheinlichsten deutschen Wörter, das beste zuerst. Antworte nur mit den Wörtern, durch Semikolon getrennt.'}]));
async function aiProfile(word){
  const text=await frageKI(`Steckbrief für das deutsche Wort "${word}" in einem Bilderwörterbuch. Antworte nur mit JSON: {"cat":"ein Oberbegriff","desc":["2 bis 3 sehr kurze Beschreibungen"],"tags":["Kürzel aller zutreffenden Fragen"]}. Fragen: ${QUESTIONS.map(q=>q[0]+' = '+q[2]).join('; ')}`);
  try{const r=JSON.parse(text.slice(text.indexOf('{'),text.lastIndexOf('}')+1));
    return{cat:String(r.cat||''),desc:(r.desc||[]).map(String).slice(0,3),tags:(r.tags||[]).filter(t=>QUESTIONS.some(q=>q[0]===t))}}
  catch(e){throw new Error('Die Antwort war unlesbar. Bitte nochmal.')}
}
// Ohne Schlüssel: Einrichtung zeigen. In der Vorschau: deutlich markiertes Beispiel.
async function runAI(real,example){
  if(framed)return new Promise(ok=>show(el('h2',{textContent:'So sieht die KI aus'}),el('p',{textContent:'In dieser Vorschau ist keine echte KI möglich. Du kannst dir ein erfundenes Beispiel ansehen.'}),
    el('div',{className:'row center'},btn('Beispiel zeigen',()=>{close();toast('BEISPIEL, keine echte KI-Antwort');ok(example)},'ai'),btn('Zurück',()=>{close();ok(null)}))));
  if(!getKey()){show(el('p',{textContent:'Die KI ist noch nicht eingerichtet.'}),el('div',{className:'row center'},btn('✨ Einrichten',()=>{close();tab='ai';render()},'ai'),btn('Zurück',close)));return null}
  toast('✨ Die KI überlegt …',20000);
  try{const r=await real();toast('');return r}catch(e){toast('');alertBox(e.message);return null}
}
let toastTimer;
function toast(t,ms=4000){const n=$('#toast');n.textContent=t;n.hidden=!t;clearTimeout(toastTimer);toastTimer=setTimeout(()=>n.hidden=true,ms)}
function viewAI(){
  const key=el('input',{type:'password',autocomplete:'off',value:framed?'':getKey(),disabled:framed,placeholder:framed?'nur in der installierten App':'sk-ant-…'});
  const store=v=>{try{v?localStorage.setItem('wortfinder-key',v):localStorage.removeItem('wortfinder-key');render();alertBox(v?'KI ist an.':'KI ist aus.')}catch(e){alertBox('Speichern geht hier nicht.')}};
  main.append(el('h2',{textContent:'✨ KI hinzufügen'}),
    el('p',{textContent:'Die App funktioniert komplett ohne KI. Mit KI kommen zwei Dinge dazu:'}),
    el('ul',{},...['Malen: erkennt viel mehr Begriffe','➕: füllt den Steckbrief vor'].map(t=>el('li',{textContent:t}))),
    el('h3',{textContent:'So geht es'}),
    el('ol',{},el('li',{},'Auf ',el('a',{href:'https://platform.claude.com',target:'_blank',textContent:'platform.claude.com'}),' ein Konto anlegen und Guthaben aufladen.'),
      el('li',{textContent:'Ein Ausgabenlimit setzen und einen API-Schlüssel erstellen.'}),el('li',{textContent:'Schlüssel hier eintragen.'})),
    key,el('div',{className:'row'},btn('Einschalten',()=>{if(!framed&&key.value.trim())store(key.value.trim())},'ai'),btn('Ausschalten',()=>{if(!framed)store('')})),
    el('p',{textContent:'Der Schlüssel bleibt auf diesem Handy. An Anthropic gehen nur die Zeichnung oder das Wort, nach dem du gerade fragst. Keine Fotos.'}));
}

// Zeichnung zuschneiden, zentrieren und auf 28 x 28 verkleinern
function toInput(strokes){
  const pts=strokes.flat(),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
  const x0=Math.min(...xs),y0=Math.min(...ys),w=Math.max(...xs)-x0,h=Math.max(...ys)-y0,m=Math.max(w,h,40);
  const big=el('canvas',{width:280,height:280}),c=big.getContext('2d');
  c.strokeStyle='#000';c.lineWidth=14;c.lineCap=c.lineJoin='round';
  const k=250/m,dx=(280-w*k)/2,dy=(280-h*k)/2;
  for(const s of strokes){const t=s.map(p=>[(p[0]-x0)*k+dx,(p[1]-y0)*k+dy]);c.beginPath();c.moveTo(...t[0]);for(const p of t)c.lineTo(...p);c.stroke()}
  const small=el('canvas',{width:28,height:28}),d=small.getContext('2d',{willReadFrequently:true});
  d.imageSmoothingQuality='high';d.drawImage(big,0,0,28,28);
  const a=d.getImageData(0,0,28,28).data;
  return Float32Array.from({length:784},(_,i)=>a[i*4+3]/255);
}

/* ➕ Steckbrief für ein neues Wort */
function readImage(file,max){return new Promise((ok,no)=>{const url=URL.createObjectURL(file),i=new Image();
  i.onload=()=>{const k=Math.min(1,max/Math.max(i.width,i.height)),c=el('canvas',{width:i.width*k,height:i.height*k});c.getContext('2d').drawImage(i,0,0,c.width,c.height);URL.revokeObjectURL(url);ok(c.toDataURL('image/jpeg',.82))};
  i.onerror=no;i.src=url})}
const badImage=()=>alertBox('Dieses Bild kann nicht geöffnet werden.');
const EMOJIS='🙂 👨 👩 🧒 👵 👴 🐕 🐈 ☕ 🍞 🍎 🍲 🍰 🍺 🏠 🛏️ 🛋️ 📺 📞 👓 🔑 📰 🔨 🪛 🚗 🚌 🚲 🌳 🌷 ☀️ ⚽ 🏓 🎣 🎵 🃏 💊 🏥 🛒 🎂 ❤️'.split(' ');
const emptyDraft=()=>({id:null,word:'',icon:'',img:null,place:MINE,cat:'',desc:[],tags:[],vecs:[],noDraw:false});
let draft=emptyDraft();
function editWord(id){
  const w=own.words.find(x=>x.id===id);
  draft={...emptyDraft(),...w,desc:[...(w.desc||[])],tags:[...(w.tags||[])],vecs:own.samples.filter(x=>x.word===w.word).map(x=>x.vec)};
  close();tab='add';render();scrollTo(0,0);
}
const chip=(text,on,click)=>btn(text,click,on?'on':'');
const section=(title,...kids)=>el('section',{},el('h3',{textContent:title}),...kids);
function viewAdd(){
  const d=draft, status=el('div',{className:'status'});
  const update=()=>{
    const need=[['Name',d.word.trim()],['Bild',d.img||d.icon],['Oberbegriff',d.cat],['Beschreibung',d.desc.length],['3 Fragen',d.tags.length>=3],[`Malen ${Math.min(d.vecs.length,3)}/3`,d.noDraw||d.vecs.length>=3]];
    status.replaceChildren(...need.map(([t,ok])=>el('span',{className:ok?'ok':'',textContent:(ok?'✓ ':'○ ')+t})));
  };
  const name=el('input',{value:d.word,placeholder:'z. B. Angelrute',oninput:()=>{d.word=name.value;update()}});
  // Bild
  const preview=el('div',{className:'preview'});
  const drawPreview=()=>preview.replaceChildren(d.img?el('img',{src:d.img,alt:''}):el('i',{textContent:d.icon||'❓'}));
  const emojis=el('div',{className:'emojis'},...EMOJIS.map(e=>btn(e,()=>{d.icon=e;d.img=null;drawPreview();update()})));
  const own_=el('input',{value:d.icon,placeholder:'oder eigenes Smiley tippen',oninput:()=>{d.icon=own_.value.trim();d.img=null;drawPreview();update()}});
  const file=el('input',{type:'file',accept:'image/*',onchange:async()=>{if(!file.files[0])return;try{d.img=await readImage(file.files[0],600)}catch(x){return badImage()}drawPreview();update()}});
  // Auswahl mit Chips
  const picker=(values,selected,toggle,placeholder)=>{
    const box=el('div',{className:'chips'}), add=el('input',{placeholder});
    const paint=()=>box.replaceChildren(...[...new Set([...values,...selected()])].map(v=>chip(v,selected().includes(v),()=>{toggle(v);paint();update()})));
    const commit=()=>{const v=add.value.trim();if(v&&!selected().includes(v)){toggle(v);add.value='';paint();update()}};
    add.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();commit()}};
    paint();return el('div',{},box,el('div',{className:'row nowrap'},add,btn('Dazu',commit)));
  };
  const all=allWords();
  const top=list=>Object.entries(list.filter(Boolean).reduce((m,v)=>(m[v]=(m[v]||0)+1,m),{})).sort((a,b)=>b[1]-a[1]).slice(0,10).map(x=>x[0]);
  const place=el('select',{onchange:()=>{d.place=place.value}},...[...new Set([...Object.keys(places()),MINE])].map(n=>el('option',{textContent:n})));
  place.value=d.place;
  // Fragen
  const tags=tagBoxes(d.tags);tags.node.onchange=()=>{d.tags=tags.get();update()};
  // Malen
  const count=el('p',{}), shown=()=>{count.textContent=`${d.vecs.length} von 3 Zeichnungen gespeichert.`};
  const pad=drawPad(), keep=btn('✓ Zeichnung übernehmen',()=>{if(!pad.strokes().length)return;if(!W){loadModel().then(ok=>ok||noModel());return noModel()}d.vecs.push(Array.from(features(toInput(pad.strokes())),v=>Math.round(v*1000)/1000));pad.clear();shown();update()},'primary');
  const skip=el('input',{type:'checkbox',checked:d.noDraw,onchange:()=>{d.noDraw=skip.checked;update()}});
  const ai=btn('✨ KI: Felder vorschlagen',async()=>{
    if(!d.word.trim())return alertBox('Zuerst den Namen eintragen.');
    const r=await runAI(()=>aiProfile(d.word.trim()),{cat:'Gegenstand',desc:['aus Metall','draußen'],tags:['ding']});
    if(!r||draft!==d)return;d.cat||=r.cat;d.desc=[...new Set([...d.desc,...r.desc])];d.tags=[...new Set([...d.tags,...r.tags])];render();
  },'ai');
  function submit(){
    const word=d.word.trim();
    if(!word)return alertBox('Der Name fehlt.');
    if(!d.img&&!d.icon)return alertBox('Ein Bild oder Smiley fehlt.');
    if(!d.cat||!d.desc.length||d.tags.length<3)return alertBox('Bitte Oberbegriff, eine Beschreibung und mindestens 3 Fragen auswählen.');
    if(!d.noDraw&&d.vecs.length<3)return alertBox('Bitte 3-mal malen oder „lässt sich nicht malen“ ankreuzen.');
    if(allWords().some(w=>w.word.toLowerCase()===word.toLowerCase()&&w.id!==d.id))return alertBox(`„${word}“ gibt es schon.`);
    const old=own.words.find(w=>w.id===d.id);
    const entry={id:d.id||Date.now(),word,icon:d.icon,img:d.img,place:d.place,cat:d.cat,desc:d.desc,tags:d.tags,noDraw:d.noDraw};
    if(old){own.samples=own.samples.filter(x=>x.word!==old.word);own.words[own.words.indexOf(old)]=entry}else own.words.push(entry);
    own.samples.push(...d.vecs.map(vec=>({word,vec})));save();draft=emptyDraft();render();scrollTo(0,0);alertBox(`„${word}“ ist gespeichert.`);
  }
  main.append(el('h2',{textContent:d.id?'Wort bearbeiten':'Neues Wort'}),status,
    section('1. Name',name,ai),
    section('2. Bild oder Smiley',preview,el('label',{className:'upload'},'📷 Foto wählen',file),emojis,own_),
    section('3. Wo gehört es hin?',place,btn('➕ Neue Kategorie',newPlace)),
    section('4. Oberbegriff (einer)',picker(top(all.map(w=>w.cat)),()=>d.cat?[d.cat]:[],v=>{d.cat=d.cat===v?'':v},'eigener Oberbegriff')),
    section('5. Beschreibung',picker(top(all.flatMap(w=>w.desc||[])),()=>d.desc,v=>{d.desc=d.desc.includes(v)?d.desc.filter(x=>x!==v):[...d.desc,v]},'eigenes Wort, z. B. lang')),
    section('6. Fragen (mindestens 3 ankreuzen)',tags.node),
    section('7. Dreimal malen',count,pad.node,el('div',{className:'row'},keep,btn('🗑️ Neu',pad.clear),btn('Zeichnungen verwerfen',()=>{d.vecs=[];shown();update()})),el('label',{className:'check'},skip,'Lässt sich nicht malen')),
    el('div',{className:'row'},btn('💾 Wort speichern',submit,'primary'),btn('Leeren',()=>{draft=emptyDraft();render()})));
  if(!framed){
    const imp=el('input',{type:'file',accept:'.json,application/json',onchange:async()=>{try{const x=JSON.parse(await imp.files[0].text());
      if(!Array.isArray(x.words)||!Array.isArray(x.scenes))throw 0;
      confirmBox('Eigene Einträge durch die Sicherung ersetzen?',()=>{own={places:[],samples:[],...x};save();render()})}catch(e){alertBox('Das ist keine Wortfinder-Sicherung.')}}});
    main.append(section('Sicherung',btn('💾 Sicherung speichern',()=>{el('a',{href:URL.createObjectURL(new Blob([JSON.stringify(own)],{type:'application/json'})),download:'wortfinder-sicherung.json'}).click()}),el('label',{className:'upload'},'Sicherung laden',imp)));
  }
  drawPreview();shown();update();
}

document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>{answers=[];tab=b.dataset.tab;place=scene=null;placing=false;zoom=1;render()});
if('serviceWorker' in navigator){try{navigator.serviceWorker.register('sw.js').catch(()=>{})}catch(e){}}
Promise.race([load(),new Promise(ok=>setTimeout(ok,1500))]).then(()=>{render();loadModel()});
// leere Stellen nicht als Text "null" anzeigen
{const add=main.append.bind(main);main.append=(...k)=>add(...k.filter(x=>x!=null))}
