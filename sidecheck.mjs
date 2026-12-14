#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { extname } from 'node:path';
import { pathToFileURL } from 'node:url';

const timing = /^(\d{2,}):([0-5]\d):([0-5]\d),(\d{3})\s+-->\s+(\d{2,}):([0-5]\d):([0-5]\d),(\d{3})$/;

function milliseconds([hours, minutes, seconds, ms]) {
  return ((hours * 60 + minutes) * 60 + seconds) * 1000 + ms;
}

export function validate(text, limit = Infinity) {
  const errors = [];
  const content = text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n').trim();
  if (!content) return { cues: 0, errors: ['Empty subtitle file'] };
  const blocks = content.split(/\n(?:[ \t]*\n)+/);
  let lastStart = -Infinity;
  let lastEnd = 0;
  let cues = 0;
  for (const [index, block] of blocks.entries()) {
    const [number, range, ...lines] = block.split('\n');
    const report = message => errors.push('Block ' + (index + 1) + ': ' + message);
    if (!/^\d+$/.test(number)) report('Expected numeric cue ID');
    const match = timing.exec(range?.trim() ?? '');
    if (!match) {
      report('Invalid timestamp range');
      continue;
    }
    cues++;
    const values = match.slice(1).map(Number);
    const start = milliseconds(values);
    const end = milliseconds(values.slice(4));
    if (start >= end) report('End must be after start');
    if (start < lastStart) report('Overlap or out-of-order cue');
    else if (start < lastEnd) report(`Overlaps previous cue by ${lastEnd - start} ms`);
    if (end > limit) report('Ends after video duration');
    if (!lines.join('').trim()) report('Missing subtitle text');
    if (lines.some(line => timing.test(line.trim()))) report('Missing blank line between cues');
    lastStart = Math.max(lastStart, start);
    lastEnd = Math.max(lastEnd, end);
  }
  return { cues, errors };
}

const usage = 'Usage: node sidecheck.mjs VIDEO LANG[,LANG...] [--duration SECONDS] [--json]';

function main(args) {
  if (args.includes('--help')) return console.log(usage);
  const json = args.includes('--json');
  const [video, list, flag, value, ...extra] = args.filter(arg => arg !== '--json');
  const limit = flag ? Number(value) * 1000 : Infinity;
  if (!video || !extname(video) || !list || !/^[a-z0-9_-]+(,[a-z0-9_-]+)*$/i.test(list)
      || extra.length || (flag !== undefined && (flag !== '--duration' || !Number.isFinite(limit) || limit <= 0))) {
    console.error(usage);
    process.exitCode = 2;
    return;
  }
  const stem = video.slice(0, -extname(video).length);
  const results = [...new Set(list.split(','))].map(lang => {
    const file = stem + '.' + lang + '.srt';
    try {
      const text = new TextDecoder('utf-8', { fatal: true }).decode(readFileSync(file));
      return { file, ...validate(text, limit) };
    } catch (error) {
      const reason = error.code === 'ENOENT' ? 'Missing file' : error.message;
      return { file, cues: 0, errors: [reason] };
    }
  });
  if (json) console.log(JSON.stringify(results, null, 2));
  else for (const { file, cues, errors } of results) {
    console.log(errors.length ? 'FAIL' : 'OK', file, '(' + cues + ' cues)');
    for (const error of errors) console.log('  ' + error);
  }
  if (results.some(result => result.errors.length)) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2));
}
