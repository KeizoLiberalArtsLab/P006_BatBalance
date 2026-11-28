import assert from 'node:assert/strict';
import {createState,advance,STEP,LIMIT,RANGE,CENTER_FRACTION,CENTER_DISTANCE} from '../physics.js';
assert.equal(CENTER_FRACTION,0.75);
assert(Math.abs(CENTER_DISTANCE-0.9)<1e-12);
assert(Math.abs(advance(createState(),0).omega-9.81*Math.sin(createState().angle)/CENTER_DISTANCE*STEP)<1e-12);
// An exactly upright, stationary rod remains in equilibrium.
let upright={...createState(),angle:0};
for(let i=0;i<2400;i++)upright=advance(upright,0);
assert.equal(upright.angle,0);
// Gravity amplifies a lean; support acceleration right initially rotates left.
const s=createState();assert(advance(s,0).omega>0);assert(advance(s,.2).omega<0);
// No input must eventually hit 40°, stop exactly at the threshold, and freeze time.
let fallen=createState();while(!fallen.fallen&&fallen.time<10)fallen=advance(fallen,0);
assert(fallen.fallen);assert.equal(fallen.angle,LIMIT);assert(fallen.time>0&&fallen.time<5);
assert.strictEqual(advance(fallen,1),fallen);
// Left/right mirrored motion must have equal fall times.
let mirror={...createState(),angle:-s.angle};while(!mirror.fallen)mirror=advance(mirror,0);
assert.equal(mirror.angle,-LIMIT);assert.equal(mirror.time,fallen.time);
// Boundary motion stays finite, constrained and continues evolving to a fall.
let edge={...createState(),x:RANGE,v:2};edge=advance(edge,100);
assert.equal(edge.x,RANGE);assert.equal(edge.v,0);assert(Number.isFinite(edge.angle));
// Wall-clock frame sizes do not change fixed-step simulation outcomes.
function simulate(frameDt){let a=createState(),acc=0;for(let elapsed=0;elapsed<3;elapsed+=frameDt){acc+=frameDt;while(acc>=STEP&&!a.fallen){a=advance(a,0);acc-=STEP;}}return a;}
assert.equal(simulate(1/30).time,simulate(1/144).time);
console.log(`physics passed: unattended fall ${fallen.time.toFixed(4)} s, exact ±40° and timer freeze`);
