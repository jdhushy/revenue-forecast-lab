(function (root) {
  const sum = (rows, value) => rows.reduce((total, row) => total + value(row), 0);
  const range = (length) => Array.from({ length }, (_, i) => i);
  const months = range(12).map(i => new Date(Date.UTC(2027, i, 1)).toISOString().slice(0, 7));
  const contracts = range(36).map(i => ({
    name: ['Aster', 'Birch', 'Cobalt', 'Delta', 'Ember', 'Flint'][i % 6] + ' ' + (1 + Math.floor(i / 6)),
    arr: 24000 + (i * 7919) % 160000,
    renewal: (i * 7) % 12,
    retention: [0.98, 0.95, 0.82, 0.65][i % 4],
    uplift: [0.03, 0.06, -0.04][i % 3]
  }));
  const deals = range(30).map(i => ({
    id: 'O-' + (101 + i), close: (i * 5) % 12, arr: 30000 + (i * 6197) % 95000,
    probability: [0.25, 0.5, 0.75, 0.9][i % 4]
  }));
  const projects = range(22).map(i => ({
    id: 'PS-' + (201 + i), start: (i * 3 + Math.floor(i / 5)) % 12,
    duration: 2 + i % 4, fee: 32000 + (i * 4771) % 75000,
    hours: 180 + (i * 31) % 360, milestone: i % 3 === 0,
    booked: i < 13, probability: i < 13 ? 1 : [0.35, 0.55, 0.75][i % 3]
  }));
  const history = [0.93, 0.97, 1.06, 1.00, 1.04, 1.08, 0.91, 0.94, 1.07, 1.04, 1.10, 0.86]
    .map((season, i) => ({ month: '2026-' + String(i + 1).padStart(2, '0'), services: Math.round(104000 * season) }));
  const defaults = { retention: 0.92, uplift: 0.035, newArr: 105000, win: 1, slip: 0,
    utilization: 0.74, growth: 0.08, rate: 175, people: 8 };
  const scenarios = {
    Base: defaults,
    Upside: { ...defaults, retention: 0.96, uplift: 0.055, newArr: 125000, win: 1.15, utilization: 0.82, growth: 0.16 },
    Downside: { ...defaults, retention: 0.85, uplift: 0.01, newArr: 78000, win: 0.75, slip: 1, utilization: 0.64, growth: -0.06 }
  };
  const methods = {
    arr: { contract: 'Contract & pipeline', cohort: 'Portfolio bridge' },
    services: { backlog: 'Backlog & pipeline', capacity: 'Capacity constrained', trend: 'Prior-year seasonal trend' }
  };
  const openingArr = sum(contracts, row => row.arr);
  const clamp = value => Math.min(1, Math.max(0, value));

  function servicesSchedule(a, method) {
    const work = projects.map(project => ({
      ...project,
      probability: project.booked ? 1 : clamp(project.probability * a.win),
      start: project.start + (project.booked ? 0 : a.slip),
      delivered: 0
    }));
    return months.map((_, month) => {
      const hoursAvailable = a.people * 160 * a.utilization;
      let hoursLeft = hoursAvailable;
      let hoursScheduled = 0;
      let booked = 0;
      let pipeline = 0;
      for (const project of work) {
        const elapsed = month - project.start + 1;
        const totalHours = project.hours * project.probability;
        if (elapsed <= 0 || project.delivered >= totalHours) continue;
        const due = Math.min(1, elapsed / project.duration) * totalHours - project.delivered;
        const delivered = method === 'capacity' ? Math.min(due, Math.max(0, hoursLeft)) : due;
        const previous = project.delivered;
        project.delivered = delivered === due && elapsed >= project.duration ? totalHours : previous + delivered;
        hoursLeft -= delivered;
        hoursScheduled += due;
        const fee = (project.milestone ? project.fee : project.hours * a.rate) * project.probability;
        const revenue = project.milestone
          ? (previous < totalHours && project.delivered >= totalHours ? fee : 0)
          : delivered * a.rate;
        if (project.booked) booked += revenue;
        else pipeline += revenue;
      }
      return { booked, pipeline, services: method === 'trend' ? history[month].services * (1 + a.growth) : booked + pipeline,
        hoursAvailable, hoursScheduled, carryHours: method === 'capacity' ? Math.max(0, hoursScheduled - (hoursAvailable - hoursLeft)) : 0 };
    });
  }

  function forecast(arrMethod, servicesMethod, a = defaults) {
    const service = servicesSchedule(a, servicesMethod);
    let opening = openingArr;
    return months.map((month, i) => {
      const renewals = contracts.filter(row => row.renewal === i);
      const retained = row => clamp(row.retention + a.retention - defaults.retention);
      const churn = arrMethod === 'contract'
        ? sum(renewals, row => row.arr * (1 - retained(row)))
        : opening * (1 - Math.pow(a.retention, 1 / 12));
      const expansion = arrMethod === 'contract'
        ? sum(renewals, row => row.arr * retained(row) * (row.uplift + a.uplift - defaults.uplift))
        : (opening - churn) * a.uplift / 12;
      const newArr = arrMethod === 'contract'
        ? sum(deals.filter(row => row.close + a.slip === i), row => row.arr * clamp(row.probability * a.win))
        : (i >= a.slip ? a.newArr * a.win : 0);
      const closing = opening - churn + expansion + newArr;
      const subscription = (opening + closing) / 24;
      const row = { month, opening, churn, expansion, newArr, closing, subscription, ...service[i],
        total: subscription + service[i].services };
      opening = closing;
      return row;
    });
  }

  const api = { forecast, sum, months, methods, defaults, scenarios, contracts, deals, projects, history, openingArr };
  if (typeof module === 'object') module.exports = api;
  else root.Revenue = api;
})(globalThis);
