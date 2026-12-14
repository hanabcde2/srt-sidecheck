import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { validate } from './sidecheck.mjs';

const cue = '1\n00:00:00,000 --> 00:00:01,000\nHello';
const next = '2\n00:00:01,000 --> 00:00:02,000\nWorld';

test('BOM, CRLF, multiline and adjacent cues', () => {
  const source = '\uFEFF' + (cue + '\n안녕\n\n' + next).replaceAll('\n', '\r\n');
  assert.deepEqual(validate(source, 2000), { cues: 2, errors: [] });
});

for (const [message, source] of [
  ['Empty', '  '],
  ['numeric', cue.slice(1)],
  ['Invalid timestamp', cue.replace('01,000', '60,000')],
  ['End must', cue.replace('01,000', '00,000')],
  ['Overlap', cue + '\n\n' + cue],
  ['Overlap or out-of-order cue', '1\n00:00:02,000 --> 00:00:03,000\nHello\n\n2\n00:00:01,000 --> 00:00:01,500\nWorld'],
  ['Missing subtitle', cue.replace('Hello', '')],
  ['Missing blank', cue + '\n' + next],
  ['Ends after', next],
]) {
  test(message, () => assert.match(validate(source, 1500).errors.join(), new RegExp(message)));
}

test('reports the exact duration of a cue overlap', () => {
  const overlapping = '2\n00:00:01,800 --> 00:00:03,000\nWorld';
  assert.deepEqual(validate(cue.replace('01,000', '02,000') + '\n\n' + overlapping).errors, [
    'Block 2: Overlaps previous cue by 200 ms',
  ]);
});

function run(...args) {
  return spawnSync(process.execPath, ['sidecheck.mjs', 'example/demo.mp4', ...args],
    { cwd: new URL('.', import.meta.url), encoding: 'utf8' });
}

test('CLI reports every requested language in JSON', () => {
  const result = run('en,ko,fr', '--json');
  assert.equal(result.status, 1);
  const rows = JSON.parse(result.stdout);
  assert.deepEqual(rows.map(row => row.cues), [2, 2, 0]);
  assert.deepEqual(rows[2].errors, ['Missing file']);
});

test('CLI exit codes', () => {
  assert.equal(run('ko,en', '--duration', '3').status, 0);
  assert.equal(run('ko', '--duration', '2.9').status, 1);
  assert.equal(run('ko', '--duration', '-1').status, 2);
  assert.equal(run('../en').status, 2);
});
