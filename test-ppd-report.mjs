// Runs the exact JavaScript stored in the workflow's Code nodes. Offline: node --test test-ppd-report.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const raw = readFileSync(new URL('./n8n-ppd-weekly-report.workflow.json', import.meta.url), 'utf8');
const flow = JSON.parse(raw);
const nodes = new Map(flow.nodes.map((n) => [n.name, n]));
const code = (name) => nodes.get(name).parameters.jsCode;
const period = new Function('$now', code('Set period'))({ toMillis: () => Date.parse('2026-12-28T12:00:00Z') })[0].json;
const build = (response) => new Function('$input', '$', code('Build report'))(
  { first: () => ({ json: response }) }, () => ({ first: () => ({ json: period }) }))[0].json;
const HEADER = 'unique_id,price_paid,deed_date,postcode,property_type,new_build,estate_type,saon,paon,street,locality,town,district,county,transaction_category,linked_data_uri';
const line = (price, date, type = 'T', postcode = 'CR4 1AA') =>
  `"id","${price}","${date}","${postcode}","${type}","N","F","","1","TEST, ""ROAD""","","MITCHAM","MERTON","GREATER LONDON","A","http://example.invalid/x"`;
const ok = (...lines) => ({ statusCode: 200, data: [HEADER, ...lines].join('\r\n') + '\r\n' });

test('workflow is exported inactive, runs on Monday 07:00 London time and holds no credentials', () => {
  assert.equal(flow.active, false);
  assert.equal(flow.settings.timezone, 'Europe/London');
  assert.deepEqual(nodes.get('Every Monday 07:00').parameters.rule.interval, [{ field: 'weeks', triggerAtDay: [1], triggerAtHour: 7, triggerAtMinute: 0 }]);
  for (const n of flow.nodes) assert.equal(n.credentials, undefined);
  for (const [from, out] of Object.entries(flow.connections)) {
    assert.ok(nodes.has(from));
    for (const branch of out.main) for (const edge of branch) assert.ok(nodes.has(edge.node));
  }
});

test('request goes to the official host with a 90-day window', () => {
  const u = new URL(period.url);
  assert.equal(u.hostname, 'landregistry.data.gov.uk');
  assert.equal(u.searchParams.get('min_date'), '2026-09-29');
  assert.equal(u.searchParams.get('max_date'), '2026-12-28');
  assert.equal(period.weekFrom, '2026-12-21');
});

test('an empty week gets the registration delay note, not an error', () => {
  const r = build(ok(line(300000, '2026-10-01')));
  assert.equal(r.week.count, 0);
  assert.equal(r.quarter.count, 1);
  assert.match(r.report, /No registered sales in this period/);
  assert.match(r.report, /does not mean that nothing was sold/);
  assert.equal(build(ok()).quarter.count, 0);
});

test('counts, median, range and types are correct', () => {
  const r = build(ok(line(300000, '2026-12-22'), line(500000, '2026-12-28', 'F'), line(400000, '2026-10-01'), line(1000000, '2026-10-02', 'D')));
  assert.deepEqual(r.week, { count: 2, median: 400000, min: 300000, max: 500000, byType: { Terraced: 1, 'Flat or maisonette': 1 } });
  assert.equal(r.quarter.median, 450000);
  assert.equal(r.note, '');
  assert.match(r.report, /£300,000 to £1,000,000/);
  assert.equal(r.fileName, 'ppd-CR4-2026-12-28.md');
});

test('the report has no addresses and names its source and licence', () => {
  const r = build(ok(line(300000, '2026-12-22')));
  assert.doesNotMatch(r.report, /TEST|MITCHAM|CR4 1AA/);
  assert.match(r.report, /HM Land Registry data © Crown copyright/);
  assert.match(r.report, /Open Government Licence v3\.0/);
});

test('source errors and unexpected data stop the run instead of writing a report', () => {
  assert.throws(() => build({ statusCode: 503, data: '' }), /unavailable/);
  assert.throws(() => build({ statusCode: 200, data: '<html></html>' }), /header/);
  assert.throws(() => build(ok(line('abc', '2026-12-22'))), /row/);
  assert.throws(() => build(ok(line(300000, '2026-12-22', 'T', 'SW1A 0AA'))), /row/);
  assert.throws(() => build(ok(line(300000, '2025-01-01'))), /row/);
  assert.throws(() => build({ statusCode: 200, data: HEADER + '\n"id","300' }), /Truncated/);
});
