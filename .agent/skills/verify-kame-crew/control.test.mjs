import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  evidencePath,
  isLocalUrl,
  isOwned,
  parseArgs,
  resolveOnOrigin,
  servedConvexUrl,
} from './control.mjs';

const CONTROL = fileURLToPath(new URL('./control.mjs', import.meta.url));

test('--help exits 0 and lists every command', () => {
  const help = execFileSync(process.execPath, [CONTROL, '--help']).toString();
  for (const command of [
    'up',
    'doctor',
    'login',
    'open',
    'snapshot',
    'click',
    'fill',
    'press',
    'wait-settle',
    'console',
    'query',
    'screenshot',
    'down',
  ]) {
    assert.match(help, new RegExp(`^  ${command}\\b`, 'm'));
  }
});

test('an error prints JSON and exits 1', () => {
  let failure;
  try {
    execFileSync(process.execPath, [CONTROL, 'nope'], { stdio: 'pipe' });
  } catch (error) {
    failure = error;
  }
  assert.equal(failure.status, 1);
  const out = JSON.parse(failure.stdout.toString());
  assert.equal(out.ok, false);
  assert.match(out.error, /unknown command "nope"/);
  assert.ok(out.hint);
});

test('parseArgs: help, commands, positional args', () => {
  assert.deepEqual(parseArgs([]), { command: 'help', args: [], flags: {} });
  assert.deepEqual(parseArgs(['-h']).command, 'help');
  assert.deepEqual(parseArgs(['click', 'button', 'Continue']), {
    command: 'click',
    args: ['button', 'Continue'],
    flags: {},
  });
  assert.deepEqual(
    parseArgs(['fill', 'Search companions', '--', '--not-a-flag']).args,
    ['Search companions', '--not-a-flag']
  );
});

test('parseArgs: flags', () => {
  assert.deepEqual(parseArgs(['down', '--dry-run']).flags, { 'dry-run': true });
  assert.deepEqual(
    parseArgs([
      'screenshot',
      '--name',
      'after-workspace',
      '--pr=12',
      '--width',
      '375',
      '--full',
    ]).flags,
    {
      name: 'after-workspace',
      pr: '12',
      width: 375,
      full: true,
    }
  );
  assert.deepEqual(parseArgs(['wait-settle', '--path', '/workspace']).flags, {
    path: '/workspace',
  });
});

test('parseArgs: rejects bad input with a reason', () => {
  const cases = [
    [['bogus'], /unknown command/],
    [['down', '--force'], /does not take --force/],
    [['down', '--dry-run=yes'], /takes no value/],
    [['screenshot', '--name'], /needs a value/],
    [['screenshot', '--name', '--full'], /needs a value/],
    [['click', 'button'], /takes 2 argument/],
    [['open', 'http://example.com'], /path on this origin/],
    [['wait-settle', '--path', 'workspace'], /pathname/],
    [['login', 'admin'], /not a local test user/],
    [['screenshot', '--width', '1024'], /375, 768 or 1280/],
    [['screenshot', '--name', '../escape'], /lowercase letters/],
    [['screenshot', '--pr', '0'], /pull request number/],
    [['query', 'users'], /module:function/],
    [['query', 'users:GetUser', '{bad'], /must be JSON/],
    [['query', 'users:GetUser', '[1]'], /JSON object/],
  ];
  for (const [argv, message] of cases) {
    assert.throws(() => parseArgs(argv), message, argv.join(' '));
  }
});

test('parseArgs: query parses its JSON arguments', () => {
  assert.deepEqual(
    parseArgs(['query', 'users:GetUser', '{"email":"a@b.test"}']).args,
    ['users:GetUser', { email: 'a@b.test' }]
  );
  assert.deepEqual(
    parseArgs(['query', 'userAiAssistants:getAllUserAssistants']).args[1],
    {}
  );
});

test('resolveOnOrigin keeps navigation on this origin', () => {
  const origin = 'http://127.0.0.1:3403';
  assert.equal(
    resolveOnOrigin('/workspace?x=1', origin),
    'http://127.0.0.1:3403/workspace?x=1'
  );
  assert.throws(() => resolveOnOrigin('//evil.test/x', origin), /leaves/);
});

test('isLocalUrl accepts only loopback hosts', () => {
  assert.ok(isLocalUrl('http://127.0.0.1:52678'));
  assert.ok(isLocalUrl('ws://localhost:3210/api/sync'));
  assert.ok(!isLocalUrl('https://happy-otter-123.convex.cloud'));
  assert.ok(!isLocalUrl('file:///tmp/x'));
  assert.ok(!isLocalUrl(''));
  assert.ok(!isLocalUrl('not a url'));
});

test('evidencePath lands under the evidence root, never in the worktree', () => {
  const evidenceRoot = '/home/me/kame-ops/state/evidence';
  const worktree = '/home/me/worktrees/kame-crew';
  const base = {
    evidenceRoot,
    worktree,
    head: 'abc123',
    name: 'workspace',
    width: 1280,
  };
  assert.equal(
    evidencePath({ ...base, pr: '12' }),
    path.join(evidenceRoot, 'kame-crew-12/abc123/workspace-1280.png')
  );
  assert.equal(
    evidencePath(base),
    path.join(evidenceRoot, 'kame-crew-local/abc123/workspace-1280.png')
  );
  assert.throws(
    () => evidencePath({ ...base, name: '../../../../x' }),
    /outside the evidence folder/
  );
  assert.throws(
    () => evidencePath({ ...base, evidenceRoot: worktree }),
    /outside the evidence folder/
  );
});

test('isOwned needs the same start time and folder', () => {
  const recorded = { pid: 10, start: 'Sun Dec 27 06:00:00 2026', cwd: '/w' };
  assert.ok(isOwned(recorded, { start: recorded.start, cwd: '/w' }));
  assert.ok(
    !isOwned(recorded, { start: 'Sun Dec 27 07:00:00 2026', cwd: '/w' })
  );
  assert.ok(!isOwned(recorded, { start: recorded.start, cwd: '/other' }));
  assert.ok(!isOwned({ pid: 10 }, { start: undefined, cwd: undefined }));
  assert.ok(!isOwned(null, { start: recorded.start, cwd: '/w' }));
});

test('servedConvexUrl reads the URL the bundle passes to ConvexReactClient', () => {
  const bundle = `"./lib/convex-client.ts": function(){ const c = new convex.ConvexReactClient("http://127.0.0.1:52678"); }`;
  assert.equal(servedConvexUrl(bundle), 'http://127.0.0.1:52678');
  assert.equal(
    servedConvexUrl('lib/convex-client new ConvexReactClient("")'),
    ''
  );
  assert.equal(servedConvexUrl('no client here'), null);
});
