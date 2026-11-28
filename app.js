import {createState, advance, STEP, RANGE, LIMIT, CENTER_FRACTION, clamp} from './physics.js?v=upper-quarter-2';
const $ = id => document.getElementById(id);
let state = createState(), mode = 'ready', target = 0, best = 0;
let drag = null, keys = new Set(), lastFrame = 0, accumulator = 0;
let width = 900, height = 550, pivotY = 445, batLength = 360, travel = 300;
try { best = Number(localStorage.getItem('p006-bat-balance-best')) || 0; } catch {}
if (!Number.isFinite(best) || best < 0) best = 0;
const seconds = n => `${n.toFixed(2)} s`;
function start() {
  if (mode !== 'ready') return;
  mode = 'running'; lastFrame = performance.now(); accumulator = 0;
  $('status').textContent = 'バランス中'; $('result').textContent = '傾きを見ながら、手の位置を調整しよう。';
}
function finish() {
  mode = 'fallen'; drag = null; keys.clear();
  if (state.time > best) { best = state.time; try {localStorage.setItem('p006-bat-balance-best', String(best));} catch {} }
  $('status').textContent = '倒れました'; $('status').className = 'badge fallen';
  $('result').textContent = `${state.angle > 0 ? '右' : '左'}40°に達しました。記録 ${seconds(state.time)}`;
  $('result').className = 'result fallen'; $('reset').textContent = 'もう一度';
}
function pause() {
  if (mode !== 'running') return;
  mode = 'paused'; drag = null; keys.clear(); accumulator = 0;
  target = state.x;
  $('status').textContent = '一時停止'; $('pauseOverlay').hidden = false; $('resume').hidden = false;
  $('result').textContent = '画面が非アクティブになったため、計時と運動を止めました。';
}
function reset() {
  state = createState(); mode = 'ready'; target = 0; drag = null; keys.clear(); accumulator = 0;
  $('status').textContent = '準備完了'; $('status').className = 'badge';
  $('result').textContent = '手を左右に動かすと始まります。'; $('result').className = 'result';
  $('reset').textContent = 'はじめから'; $('pauseOverlay').hidden = true; $('resume').hidden = true;
  render();
}
$('reset').addEventListener('click', reset);
$('resume').addEventListener('click', () => {
  if (mode !== 'paused') return;
  mode = 'running'; lastFrame = performance.now(); accumulator = 0;
  $('pauseOverlay').hidden = true; $('resume').hidden = true; $('status').textContent = 'バランス中';
  $('result').textContent = '傾きを見ながら、手の位置を調整しよう。'; $('playfield').focus({preventScroll:true});
});
$('showGuide').addEventListener('change', render);
function render() {
  const x = width / 2 + state.x / RANGE * travel, angle = state.angle * 180 / Math.PI;
  $('support').setAttribute('transform', `translate(${x} ${pivotY})`);
  $('bat').setAttribute('transform', `rotate(${angle})`);
  $('batArt').setAttribute('transform', `rotate(-50.4) scale(${batLength / 882})`);
  $('hand').setAttribute('transform', `scale(${Math.min(1,width/440)})`);
  const cx = batLength * CENTER_FRACTION * Math.sin(state.angle), cy = -batLength * CENTER_FRACTION * Math.cos(state.angle);
  for(const id of ['centerOuter','centerInner']) {$(id).setAttribute('cx', cx); $(id).setAttribute('cy', cy);}
  $('centerLabel').setAttribute('x',cx+14); $('centerLabel').setAttribute('y',cy-10);
  $('gravity').setAttribute('d',`M${cx} ${cy+10} v52`);
  $('gravityLabel').setAttribute('x',cx+10); $('gravityLabel').setAttribute('y',cy+52);
  $('guides').style.visibility = $('centerGuide').style.visibility = $('showGuide').checked ? 'visible' : 'hidden';
  $('prompt').style.visibility = mode === 'ready' ? 'visible' : 'hidden';
  $('time').textContent = state.time.toFixed(2); $('stageTime').textContent = seconds(state.time); $('best').textContent = best ? seconds(best) : '—';
  $('angle').textContent = `${angle < 0 ? '左' : '右'} ${Math.abs(angle).toFixed(1)}°`;
  $('tiltPointer').style.left = `${50+angle/80*100}%`;
  $('tiltPointer').style.background = Math.abs(angle) >= 30 ? '#bb6b39' : '#258b7b';
}
function resize() {
  const bounds = $('scene').getBoundingClientRect();
  width = bounds.width; height = bounds.height; travel = Math.max(60, width/2-66);
  pivotY = height - 95; batLength = Math.min(height-145, width*.78);
  $('scene').setAttribute('viewBox',`0 0 ${width} ${height}`);
  $('ground').setAttribute('d',`M35 ${pivotY+60} H${width-35}`);
  $('vertical').setAttribute('d',`M0 0 V${-batLength-15}`);
  const sx = batLength*Math.sin(LIMIT), sy = -batLength*Math.cos(LIMIT);
  $('limits').setAttribute('d',`M${-sx} ${sy} L0 0 L${sx} ${sy}`);
  $('prompt').setAttribute('transform',`translate(${width/2-95} ${height-51})`);
  $('endLeft').setAttribute('x',25); $('endLeft').setAttribute('y',height-13);
  $('endRight').setAttribute('x',width-25); $('endRight').setAttribute('y',height-13);
  render();
}
const field=$('playfield');
field.addEventListener('pointerdown', e => {
  if (!e.isPrimary || e.button !== 0 || mode === 'fallen' || mode === 'paused') return;
  field.focus({preventScroll:true}); field.setPointerCapture(e.pointerId);
  drag = { id:e.pointerId, start:e.clientX, target };
  e.preventDefault();
});
field.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  const delta = e.clientX-drag.start;
  if (mode === 'ready' && Math.abs(delta) < 2) return;
  if (mode === 'ready') start();
  if (mode === 'running') target = clamp(drag.target+delta/travel*RANGE,-RANGE,RANGE);
  e.preventDefault();
});
for(const event of ['pointerup','pointercancel','lostpointercapture'])field.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null;});
field.addEventListener('keydown', e => {
  if (!['ArrowLeft','ArrowRight'].includes(e.key)) return;
  e.preventDefault(); if(mode==='fallen'||mode==='paused')return;
  keys.add(e.key); if(mode==='ready')start();
});
window.addEventListener('keyup',e=>keys.delete(e.key));
window.addEventListener('blur', pause);
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
new ResizeObserver(resize).observe(field);
function frame(now) {
  if(mode==='running') {
    const dt=Math.max(0,(now-lastFrame)/1000);
    if(dt>.25) pause();
    else {
      accumulator+=dt;
      while(accumulator>=STEP && mode==='running') {
        const direction=Number(keys.has('ArrowRight'))-Number(keys.has('ArrowLeft'));
        if(direction)target=clamp(target+direction*1.5*STEP,-RANGE,RANGE);
        state=advance(state,target); accumulator-=STEP;
        if(state.fallen)finish();
      }
    }
  }
  lastFrame=now;render();requestAnimationFrame(frame);
}
resize();requestAnimationFrame(frame);
