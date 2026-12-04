const { test } = require('node:test');
const assert = require('node:assert/strict');
const { forecast, defaults, scenarios, methods, openingArr, sum, history } = require('./model');
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-6, a + ' != ' + b);

for (const [name, assumptions] of Object.entries(scenarios)) {
  for (const arr of Object.keys(methods.arr)) {
    for (const services of Object.keys(methods.services)) {
      test(name + ' / ' + arr + ' / ' + services, () => {
        const rows = forecast(arr, services, assumptions);
        assert.equal(rows.length, 12);
        near(rows[0].opening, openingArr);
        let previous = openingArr;
        for (const row of rows) {
          near(row.opening, previous);
          near(row.closing, row.opening - row.churn + row.expansion + row.newArr);
          near(row.subscription, (row.opening + row.closing) / 24);
          near(row.total, row.subscription + row.services);
          assert.ok(Object.values(row).slice(1).every(Number.isFinite));
          assert.ok(row.closing >= 0 && row.services >= 0);
          previous = row.closing;
        }
      });
    }
  }
}
test('delayed opportunities move one month and December slips out', () => {
  const original = forecast('contract', 'backlog');
  const delayed = forecast('contract', 'backlog', { ...defaults, slip: 1 });
  near(delayed[0].newArr, 0);
  delayed.slice(1).forEach((row, i) => near(row.newArr, original[i].newArr));
});
test('capacity moves hours and revenue beyond the forecast when constrained', () => {
  const result = forecast('contract', 'capacity', { ...defaults, people: 1 });
  result.forEach(row => assert.ok(row.hoursScheduled - row.carryHours <= row.hoursAvailable + 1e-6));
  assert.ok(result.at(-1).carryHours > 0);
  assert.ok(sum(result, r => r.services) < sum(forecast('contract', 'backlog'), r => r.services));
});
test('capacity matching all hours reproduces the backlog method', () => {
  const assumptions = { ...defaults, people: 100 };
  const expected = forecast('cohort', 'backlog', assumptions);
  forecast('cohort', 'capacity', assumptions).forEach((row, i) => near(row.services, expected[i].services));
});
test('zero capacity delivers zero, and trend grows each prior-year period', () => {
  const blocked = forecast('cohort', 'capacity', { ...defaults, people: 0 });
  assert.ok(blocked.every(row => row.services === 0));
  forecast('cohort', 'trend').forEach((row, i) => near(row.services, history[i].services * (1 + defaults.growth)));
});
test('dashboard renders, responds to a changed method and exports twelve months', async () => {
  const elements = new Map();
  global.Revenue = require('./model');
  const element = id => {
    if (!elements.has(id)) elements.set(id, { events: {}, value: { scenario: 'Base', arr: 'contract', services: 'backlog' }[id],
      addEventListener(event, handler) { this.events[event] = handler; } });
    return elements.get(id);
  };
  let file;
  global.document = { getElementById: element, createElement: () => ({ click() { file = fetch(this.href).then(r => r.text()); } }) };
  require('./app');
  const before = element('metrics').innerHTML;
  assert.match(before, /December exit ARR/);
  element('services').value = 'trend';
  element('services').events.change();
  assert.notEqual(element('metrics').innerHTML, before);
  assert.match(element('delivery-note').textContent, /prior-year actuals/);
  element('download').events.click();
  const csv = (await file).split(/\r?\n/);
  assert.equal(csv.length, 13);
  assert.match(csv[1], /^Base,contract,trend,/);
});
