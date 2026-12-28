// Offline checks for the published measurements and a continuous collision example.
// No third-party packages are needed. Run with: node verify.cjs
const {strict: assert} = require('node:assert');
const runs = require('./runs.json');

for (const {speed, crossingX, offsetCm, clear} of runs.flight) {
  assert.ok(Math.abs(100 * (crossingX - 4.6) - offsetCm) < 1e-9);
  assert.equal(Math.abs(offsetCm) <= 22.5 - 12, clear);
  assert.equal(clear, speed === 7.8);
}
const [coarse, fine] = runs.cloth;
assert.deepEqual([coarse.iterations, fine.iterations], [8, 16]);
assert.ok(fine.edgeErrorPercent < coarse.edgeErrorPercent);
assert.ok(runs.cloth.every(run => run.anchorDrift === 0));

for (const {active, trace, finish, result} of runs.replay) {
  let tick = 0, hp = 3, kills = 0;
  for (const event of trace) {
    assert.ok(event.tick > tick && event.hp <= hp && event.kills >= kills);
    ({tick, hp, kills} = event);
  }
  assert.equal(finish, tick);
  assert.deepEqual([tick, hp, kills, result], active ? [390, 3, 18, 'won'] : [497, 0, 0, 'lost']);
}

// First entry time along a relative displacement during one tick.
// Project the circle centre onto the path and use the half chord length.
function firstEntry([x, y], [dx, dy], r) {
  if (Math.hypot(x, y) <= r) return 0;
  const speed = Math.hypot(dx, dy);
  if (speed === 0) return Infinity;
  const along = -(x * dx + y * dy) / speed;
  const normal = Math.abs(x * dy - y * dx) / speed;
  if (along <= 0 || normal > r) return Infinity;
  const t = (along - Math.sqrt((r - normal) * (r + normal))) / speed;
  return t <= 1 ? t : Infinity;
}
assert.equal(firstEntry([-20, 0], [40, 0], 4), 0.4);
assert.equal(firstEntry([-20, 4], [40, 0], 4), 0.5);
assert.equal(firstEntry([-20, 4.01], [40, 0], 4), Infinity);
assert.equal(firstEntry([2, 1], [0, 0], 4), 0);
assert.equal(firstEntry([5, 0], [0, 0], 4), Infinity);
assert.equal(firstEntry([5, 0], [1, 0], 4), Infinity);
assert.equal(firstEntry([5, 0], [-1, 0], 4), 1);
console.log('OK - 3 sets of measurements, 7 contact cases');
