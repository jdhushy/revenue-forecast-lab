'use strict';
const { forecast, sum, methods, scenarios, contracts, deals, projects, history } = Revenue;
const byId = id => document.getElementById(id);
const number = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 1 });
const fmt = value => number.format(value);
const money = value => '£' + fmt(value / 1000) + 'k';
const percent = value => fmt(value * 100) + '%';
const fields = {
  retention: ['Annual retention (%)', 0, 100, 0.1, 100],
  uplift: ['Renewal uplift (%)', -25, 30, 0.1, 100],
  newArr: ['Monthly portfolio new ARR (£)', 0, 1000000, 1000, 1],
  win: ['Pipeline multiplier', 0, 2, 0.01, 1],
  slip: ['Pipeline delay (months)', 0, 6, 1, 1],
  utilization: ['Billable utilisation (%)', 0, 100, 1, 100],
  growth: ['Services trend growth (%)', -100, 100, 1, 100],
  rate: ['T&M rate (£/hour)', 0, 1000, 1, 1],
  people: ['Delivery team FTE', 0, 100, 0.5, 1]
};
function table(headers, rows, selected = -1) {
  return '<table><thead><tr>' + headers.map(label => '<th scope="col">' + label + '</th>').join('') +
    '</tr></thead><tbody>' + rows.map((row, i) => (i === selected ? '<tr class="selected">' : '<tr>') +
      row.map((cell, j) => j === 0 ? '<th scope="row">' + cell + '</th>' : '<td>' + cell + '</td>').join('') +
      '</tr>').join('') + '</tbody></table>';
}
function options(id, values) {
  byId(id).innerHTML = Object.entries(values).map(([value, label]) => '<option value="' + value + '">' + label + '</option>').join('');
}
options('scenario', { Base: 'Base', Upside: 'Upside', Downside: 'Downside' });
options('arr', methods.arr);
options('services', methods.services);
byId('inputs').innerHTML = Object.entries(fields).map(([key, [label, min, max, step]]) =>
  '<label>' + label + '<input id="' + key + '" type="number" min="' + min + '" max="' + max + '" step="' + step + '" required></label>').join('');
let assumptions;
let rows;
const annual = (data, key) => sum(data, row => row[key]);
function reset() {
  assumptions = { ...scenarios[byId('scenario').value] };
  for (const [key, field] of Object.entries(fields)) byId(key).value = Number((assumptions[key] * field[4]).toFixed(6));
  render();
}
function renderComparison(arrMethod, servicesMethod) {
  const arrRows = Object.entries(methods.arr).map(([key, name]) => {
    const result = forecast(key, servicesMethod, assumptions);
    const amount = annual(result, 'subscription');
    return [name + (key === arrMethod ? ' (selected)' : ''), money(amount), money(amount - annual(rows, 'subscription')), money(result.at(-1).closing)];
  });
  const psRows = Object.entries(methods.services).map(([key, name]) => {
    const result = forecast(arrMethod, key, assumptions);
    const amount = annual(result, 'services');
    return [name + (key === servicesMethod ? ' (selected)' : ''), money(amount), money(amount - annual(rows, 'services'))];
  });
  byId('comparison').innerHTML =
    table(['ARR method', 'FY subscription revenue', 'Difference', 'Exit ARR'], arrRows, Object.keys(methods.arr).indexOf(arrMethod)) +
    table(['Services method', 'FY services revenue', 'Difference'], psRows, Object.keys(methods.services).indexOf(servicesMethod));
}
function render() {
  const arrMethod = byId('arr').value;
  const servicesMethod = byId('services').value;
  rows = forecast(arrMethod, servicesMethod, assumptions);
  const metrics = [
    ['Total revenue', annual(rows, 'total')], ['Subscription revenue', annual(rows, 'subscription')],
    ['Professional Services', annual(rows, 'services')], ['December exit ARR', rows.at(-1).closing]
  ];
  byId('metrics').innerHTML = metrics.map(([label, value]) => '<div class="metric"><span>' + label + '</span><strong>' + money(value) + '</strong></div>').join('');
  const peak = Math.max(1, ...rows.map(row => row.total));
  byId('chart').innerHTML = rows.map(row => {
    const label = row.month + ' · Subscription ' + money(row.subscription) + ' · Services ' + money(row.services);
    return '<div class="col" title="' + label + '" role="img" aria-label="' + label + '"><div class="stack">' +
      '<div class="sub" style="height:' + (row.subscription / peak * 100) + '%"></div>' +
      '<div class="ps" style="height:' + (row.services / peak * 100) + '%"></div></div>' + row.month.slice(5) + '</div>';
  }).join('');
  renderComparison(arrMethod, servicesMethod);
  byId('bridge').innerHTML = table(
    ['Month', 'Opening ARR', 'Churn', 'Expansion / contraction', 'New ARR', 'Closing ARR', 'Subscription', 'Services', 'Total revenue'],
    rows.map(r => [r.month, ...[r.opening, -r.churn, r.expansion, r.newArr, r.closing, r.subscription, r.services, r.total].map(n => fmt(n / 1000))]));
  byId('delivery-note').textContent = servicesMethod === 'trend'
    ? 'The trend forecast projects revenue from prior-year actuals. Delivery figures below show the unconstrained project schedule for reference.'
    : 'Revenue by work status and demand against billable capacity. Capacity-constrained scheduling carries unfinished work into later months.';
  byId('delivery').innerHTML = table(
    ['Month', 'Booked (£k)', 'Pipeline (£k)', 'Hours due', 'Billable capacity (h)', 'Deferred at month-end (h)'],
    rows.map(r => [r.month, fmt(r.booked / 1000), fmt(r.pipeline / 1000), fmt(r.hoursScheduled), fmt(r.hoursAvailable), fmt(r.carryHours)]));
}
const date = i => Revenue.months[i];
byId('sources').innerHTML = [
  ['Opening contracts', ['Customer', 'ARR', 'Renewal', 'Retention', 'Uplift'], contracts.map(r => [r.name, money(r.arr), date(r.renewal), percent(r.retention), percent(r.uplift)])],
  ['Sales opportunities', ['ID', 'Close', 'ARR', 'Win probability'], deals.map(r => [r.id, date(r.close), money(r.arr), percent(r.probability)])],
  ['Delivery projects', ['ID', 'Status', 'Start', 'Months', 'Hours', 'Billing', 'Milestone fee', 'Win probability'], projects.map(r => [
    r.id, r.booked ? 'Booked' : 'Pipeline', date(r.start), r.duration, r.hours, r.milestone ? 'Completion milestone' : 'Time & materials', r.milestone ? money(r.fee) : '—', percent(r.probability)])],
  ['Historical Professional Services actuals', ['Month', 'Revenue'], history.map(r => [r.month, money(r.services)])]
].map(([title, headers, data]) => '<h3>' + title + '</h3><div class="table-wrap">' + table(headers, data) + '</div>').join('');
byId('scenario').addEventListener('change', reset);
for (const id of ['arr', 'services']) byId(id).addEventListener('change', render);
for (const [key, field] of Object.entries(fields)) {
  const input = byId(key);
  input.addEventListener('change', () => {
    if (!input.reportValidity()) {
      input.value = Number((assumptions[key] * field[4]).toFixed(6));
      return;
    }
    assumptions[key] = input.valueAsNumber / field[4];
    render();
  });
}
byId('download').addEventListener('click', () => {
  const keys = Object.keys(rows[0]);
  const header = ['scenario_preset', 'arr_method', 'services_method', ...Object.keys(assumptions), ...keys];
  const data = rows.map(row => [byId('scenario').value, byId('arr').value, byId('services').value,
    ...Object.values(assumptions), ...keys.map(key => typeof row[key] === 'number' ? row[key].toFixed(2) : row[key])].join(','));
  const url = URL.createObjectURL(new Blob([[header.join(','), ...data].join('\r\n')], { type: 'text/csv' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'FY2027-revenue-forecast.csv';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
reset();
