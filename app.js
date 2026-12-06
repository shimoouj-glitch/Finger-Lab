'use strict';
const PARTS=[['kick','KICK','●'],['snare','SNARE','◆'],['hat','HI-HAT','×'],['tom','TOM','▲'],['crash','CRASH','✦']];
const KEYS={p1:['a','s','d','f','g'],p2:['j','k','l',';','\'']};
const pat=(id,section,name,k=[],s=[],h=[],t=[],c=[])=>({id,section,name,tracks:[k,s,h,t,c]});
const PATTERNS=[
pat('intro','イントロ','カウント・イン',[0,8],[4,12],[0,2,4,6,8,10,12,14],[],[0]),
pat('verse','Aメロ','8ビート・ベーシック',[0,8,10],[4,12],[0,2,4,6,8,10,12,14]),
pat('verse2','Aメロ','シンコペーション',[0,7,10,15],[4,12],[0,2,4,6,8,10,12,14]),
pat('pre','サビ前','サビ前フィル',[0,8],[4],[0,2,4,6,8],[10,12,14,15],[0]),
pat('chorus','サビ','オープン・コーラス',[0,6,8,10,12],[4,12],[0,2,4,6,8,10,12,14],[7,15],[0,8]),
pat('hit','キメ','ユニゾン・キメ',[0,3,8,11],[0,3,8,11],[],[0,3,8,11],[0,8]),
pat('outro','アウトロ','エンディング',[0,8],[4,12],[0,2,4,6,8,10],[11,12,13,14],[0,15])];
const SONGS={
'スタンダード':['intro','verse','verse','verse2','pre','chorus','chorus','outro'],
'ロック展開':['intro','verse2','verse','pre','chorus','hit','chorus','outro'],
'フィル練習':['verse','pre','verse2','pre','chorus','hit','pre','outro']};
const state={visual:'cascade',effect:'rope',mode:'solo',song:'スタンダード',queue:[...SONGS['スタンダード']],bar:0,step:-1,bpm:100,running:false,timer:null,score:{p1:0,p2:0},combo:{p1:0,p2:0},countInSteps:16,stepMode:false};
const $=q=>document.querySelector(q),$$=q=>[...document.querySelectorAll(q)],get=id=>PATTERNS.find(p=>p.id===id);
const events=new EventTarget();
function emit(type,detail){events.dispatchEvent(new CustomEvent(type,{detail}))}
const effectTimers={p1:null,p2:null};
function setCharacterPose(player,pose='normal',duration=0){const layer=$(`#${player}-effect`),img=layer?.querySelector('.character-art');if(!layer||!img)return;clearTimeout(effectTimers[player]);layer.dataset.pose=pose;img.src=`assets/${state.effect}-${player}-${pose}.svg`;if(duration)effectTimers[player]=setTimeout(()=>setCharacterPose(player,'normal'),duration)}
function setVisual(visual){state.visual=visual;$('#app').dataset.visual=visual;renderPattern();paintPlayhead();closeSheet()}
function setEffect(effect){state.effect=effect;$('#app').dataset.effect=effect;for(const p of ['p1','p2'])setCharacterPose(p,'normal');closeSheet()}
function installEffectFallbacks(){document.querySelectorAll('.character-art').forEach(img=>{const check=()=>img.closest('.effect-layer').classList.toggle('asset-missing',!img.naturalWidth);img.addEventListener('load',check);img.addEventListener('error',check);if(img.complete)check()})}
function current(){return get(state.queue[state.bar])||PATTERNS[1]}
function createPads(player){const root=$(`#${player}-pads`);PARTS.forEach((p,i)=>{const b=document.createElement('button');b.dataset.part=i;b.innerHTML=`<span>${p[2]}</span><b>${p[1]}</b>`;b.addEventListener('pointerdown',e=>{e.preventDefault();hit(player,i)});root.append(b)})}
function createRoll(player){const root=$(`#${player}-roll`);PARTS.forEach((p,i)=>{const lane=document.createElement('div');lane.className='lane';lane.dataset.part=i;lane.innerHTML=`<label>${p[1]}</label><div class="steps">${Array.from({length:16},(_,n)=>`<i data-step="${n}"></i>`).join('')}</div>`;root.append(lane)})}
function renderPattern(){const p=current(),next=get(state.queue[Math.min(state.bar+1,state.queue.length-1)]);$('#pattern-name').textContent=p.name;$('#section-name').textContent=p.section;$('#desktop-pattern').textContent=p.name;$('#desktop-section').textContent=p.section;$('#bar-label').textContent=`${state.bar+1}/${state.queue.length}`;$('#next-label').textContent=state.bar===state.queue.length-1?'LAST':`NEXT ${next.section}`;$$('.lane').forEach(l=>{const notes=p.tracks[+l.dataset.part];l.querySelectorAll('i').forEach(c=>c.classList.toggle('note',notes.includes(+c.dataset.step)))})}
function clearRoll(){ $$('.lane i').forEach(c=>{c.className='';delete c.dataset.count}); }
function paintCountIn(){
  clearRoll();
  const vertical=matchMedia('(max-width:760px) and (orientation:portrait)').matches&&state.mode!=='duo',first=current();
  $$('.lane').forEach(l=>{const cells=[...l.querySelectorAll('i')],part=+l.dataset.part;for(let distance=0;distance<16;distance++){const timeline=state.step+distance,displayIndex=vertical?15-distance:distance,cell=cells[displayIndex];if(!cell)continue;if(timeline<0&&timeline%4===0){cell.classList.add('count-note');if(part===0)cell.dataset.count=String(5+timeline/4);continue}if(timeline>=0&&timeline<16&&first.tracks[part].includes(timeline)){cell.classList.add('note','ghost','first-pattern')}}});
  const beat=Math.min(4,Math.max(1,Math.floor((state.step+16)/4)+1));
  for(const player of ['p1','p2'])$(`#${player}-judge`).textContent=`COUNT ${beat}`;
}
function paintPlayhead(){
  if(state.step<0){paintCountIn();return}
  if(state.visual==='fixed'){$$('.lane i').forEach(c=>{c.classList.toggle('now',+c.dataset.step===state.step);c.classList.remove('ghost','due','count-note');delete c.dataset.count});return}
  $$('.lane').forEach(l=>{const part=+l.dataset.part,cells=[...l.querySelectorAll('i')];cells.forEach(c=>c.className='');for(let distance=0;distance<16;distance++){const absolute=state.step+distance,barOffset=Math.floor(absolute/16),source=((absolute%16)+16)%16,targetBar=state.bar+barOffset;if(targetBar<0||targetBar>=state.queue.length)continue;const targetPattern=get(state.queue[targetBar]);if(!targetPattern.tracks[part].includes(source))continue;const vertical=matchMedia('(max-width:760px) and (orientation:portrait)').matches&&state.mode!=='duo';const displayIndex=vertical?15-distance:distance,cell=cells[displayIndex];if(!cell)continue;cell.classList.add('note',distance===0?'due':'ghost');if(barOffset>0)cell.classList.add('next-pattern')}})
}
function tick(){state.step++;if(state.step<0&&state.step>=-16&&state.step%4===0)metronomeClick(state.step===-16);if(state.step>=16){state.step=0;advanceBar();if(!state.running)return}paintPlayhead();if(state.step>=0&&state.effect==='rope'&&state.step%2===0){setCharacterPose('p1','jump',120);if(state.mode==='duo')setCharacterPose('p2','jump',120)}emit('step',{step:state.step,bar:state.bar,pattern:current()})}
function advanceBar(){if(!state.running)return;state.bar++;if(state.bar>=state.queue.length){finish();return}if(state.mode==='accelerate'&&state.bar%2===0){state.bpm=Math.min(220,state.bpm+5);updateBpm()}renderPattern();emit('section',{bar:state.bar,pattern:current()})}
function restart(){clearInterval(state.timer);state.timer=null;if(state.running&&!state.stepMode)state.timer=setInterval(tick,60000/state.bpm/4)}
function start(){if(state.running){stop();return}state.running=true;state.bar=0;state.step=-(state.countInSteps+1);state.score.p1=state.score.p2=state.combo.p1=state.combo.p2=0;$('#app').dataset.running='true';$('#start-button').textContent='■';renderScore();renderPattern();tick();restart()}
function stop(){state.running=false;clearInterval(state.timer);state.timer=null;$('#app').dataset.running='false';$('#start-button').textContent='▶'}
function finish(){stop();for(const p of ['p1','p2']){$(`#${p}-judge`).textContent='FINISH'}state.step=-1;clearRoll()}
function setMode(mode){stop();state.mode=mode;state.stepMode=mode==='step';$('#app').dataset.mode=mode;$('#mode-button').textContent={solo:'ひとり',duo:'ふたり',accelerate:'加速',step:'ステップ'}[mode];if(mode==='step'){$('#start-button').textContent='▶';}closeSheet()}
function hit(player,part){if(player==='p2'&&state.mode!=='duo')return;tone(part);const pad=$(`#${player}-pads [data-part="${part}"]`);pad.classList.remove('hit');void pad.offsetWidth;pad.classList.add('hit');setTimeout(()=>pad.classList.remove('hit'),100);if(!state.running){if(state.stepMode)start();return}if(state.step<0)return;const ok=current().tracks[part].includes(state.step);state.combo[player]=ok?state.combo[player]+1:0;state.score[player]=Math.max(0,state.score[player]+(ok?100+Math.min(20,state.combo[player])*5:-20));$(`#${player}-judge`).textContent=ok?`GOOD ×${state.combo[player]}`:'MISS';renderScore();setCharacterPose(player,ok?'jump':'fall',ok?180:520);emit('judge',{player,result:ok?'good':'miss',part})}
function renderScore(){$('#p1-score').textContent=state.score.p1;$('#p2-score').textContent=state.score.p2}
function audioContext(){const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;audioContext.ctx??=new C();if(audioContext.ctx.state==='suspended')audioContext.ctx.resume();return audioContext.ctx}
function metronomeClick(accent=false){const c=audioContext();if(!c)return;const n=c.currentTime,o=c.createOscillator(),g=c.createGain();o.type='square';o.frequency.setValueAtTime(accent?1760:1320,n);o.frequency.exponentialRampToValueAtTime(accent?1180:900,n+.035);g.gain.setValueAtTime(accent?.075:.05,n);g.gain.exponentialRampToValueAtTime(.001,n+.055);o.connect(g).connect(c.destination);o.start(n);o.stop(n+.06)}
function tone(i){const c=audioContext();if(!c)return;const o=c.createOscillator(),g=c.createGain(),n=c.currentTime;o.type=i===2?'square':'sine';o.frequency.setValueAtTime([85,190,720,280,1150][i],n);if(i===0)o.frequency.exponentialRampToValueAtTime(42,n+.11);g.gain.setValueAtTime(i===2?.025:.08,n);g.gain.exponentialRampToValueAtTime(.001,n+.12);o.connect(g).connect(c.destination);o.start();o.stop(n+.13)}
function updateBpm(){$('#bpm-label').textContent=state.bpm;restart()}
function openSheet(kind){const content=$('#sheet-content');content.innerHTML='';$('#sheet-title').textContent=kind==='rhythm'?'リズムと曲構成':'ゲームメニュー';if(kind==='rhythm'){const songs=document.createElement('section');songs.innerHTML='<h3>曲構成</h3>';Object.entries(SONGS).forEach(([name,q])=>{const b=document.createElement('button');b.innerHTML=`<b>${name}</b><small>${q.map(id=>get(id).section).join(' → ')}</small>`;b.onclick=()=>{state.song=name;state.queue=[...q];state.bar=0;renderPattern();closeSheet()};songs.append(b)});content.append(songs);[...new Set(PATTERNS.map(p=>p.section))].forEach(section=>{const g=document.createElement('section');g.innerHTML=`<h3>${section}</h3>`;PATTERNS.filter(p=>p.section===section).forEach(p=>{const b=document.createElement('button');b.textContent=p.name;b.onclick=()=>{state.song='単体';state.queue=Array(8).fill(p.id);state.bar=0;renderPattern();closeSheet()};g.append(b)});content.append(g)})}else{const modes=[['solo','ひとり'],['duo','ふたり'],['accelerate','加速'],['step','ステップ']];const g=document.createElement('section');g.innerHTML='<h3>遊び方</h3>';modes.forEach(([id,label])=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>setMode(id);g.append(b)});content.append(g);const view=document.createElement('section');view.innerHTML='<h3>ロール表示（目視比較）</h3>';[['cascade','擬似移動'],['fixed','固定譜面']].forEach(([id,label])=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>setVisual(id);view.append(b)});content.append(view);const fx=document.createElement('section');fx.innerHTML='<h3>演出</h3>';[['none','演出なし'],['rope','縄跳び'],['boxing','ボクシング']].forEach(([id,label])=>{const b=document.createElement('button');b.textContent=label;b.onclick=()=>setEffect(id);fx.append(b)});content.append(fx)}$('#overlay').hidden=false}
function closeSheet(){$('#overlay').hidden=true}
function stepAdvance(){if(!state.stepMode)return;if(!state.running)start();else tick()}
addEventListener('orientationchange',()=>setTimeout(paintPlayhead,80));matchMedia('(orientation:portrait)').addEventListener?.('change',paintPlayhead);
createPads('p1');createPads('p2');createRoll('p1');createRoll('p2');installEffectFallbacks();setEffect('rope');setVisual('cascade');renderPattern();updateBpm();
$('#start-button').onclick=()=>state.stepMode?stepAdvance():start();$('#menu-button').onclick=()=>openSheet('menu');$('#mode-button').onclick=()=>openSheet('menu');$('#rhythm-button').onclick=()=>openSheet('rhythm');$('#close-sheet').onclick=closeSheet;$('#overlay').onclick=e=>{if(e.target===$('#overlay'))closeSheet()};$('#bpm-down').onclick=()=>{state.bpm=Math.max(40,state.bpm-5);updateBpm()};$('#bpm-up').onclick=()=>{state.bpm=Math.min(240,state.bpm+5);updateBpm()};document.addEventListener('keydown',e=>{if(e.code==='Space'){e.preventDefault();state.stepMode?stepAdvance():start();return}for(const p of ['p1','p2']){const i=KEYS[p].indexOf(e.key.toLowerCase());if(i>=0)hit(p,i)}});
