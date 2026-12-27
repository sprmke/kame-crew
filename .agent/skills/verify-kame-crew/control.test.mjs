import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  armHook,
  containerRemoval,
  evidencePath,
  isLocalUrl,
  isOwned,
  pagePending,
  parseArgs,
  resolveOnOrigin,
  servedConvexUrl,
  withLock,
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

test('containerRemoval reports a failed docker rm instead of stopped', () => {
  assert.deepEqual(
    containerRemoval(false, false, () => {}),
    { skipped: 'not the container up started' }
  );
  assert.deepEqual(
    containerRemoval(true, true, () => {}),
    { wouldStop: true }
  );
  assert.deepEqual(
    containerRemoval(true, false, () => {}),
    { stopped: true }
  );
  const failed = containerRemoval(true, false, () => {
    throw new Error('Cannot connect to the Docker daemon');
  });
  assert.equal(failed.stopped, undefined);
  assert.match(failed.failed, /Docker daemon/);
});

test('withLock runs one holder at a time and recovers a dead holder', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-lock-'));
  const lock = path.join(dir, 'takeover.lock');
  const log = [];
  const hold = (name) =>
    withLock(lock, async () => {
      log.push(`${name} in`);
      await new Promise((resolve) => setTimeout(resolve, 300));
      log.push(`${name} out`);
      return name;
    });
  assert.deepEqual(await Promise.all([hold('a'), hold('b')]), ['a', 'b']);
  assert.deepEqual(log.slice(0, 2), [log[0], log[0].replace('in', 'out')]);

  fs.mkdirSync(lock);
  fs.writeFileSync(
    path.join(lock, 'owner.json'),
    JSON.stringify({ pid: 999_999, start: 'Thu Jan  1 00:00:00 1970' })
  );
  assert.equal(await withLock(lock, async () => 'recovered'), 'recovered');
  assert.ok(!fs.existsSync(lock));
  fs.rmSync(dir, { recursive: true, force: true });
});

test('pagePending sees requests that outlive the command that started them', async (t) => {
  const { chromium } = await import('playwright-core');
  if (!fs.existsSync(chromium.executablePath()))
    return t.skip('no preinstalled Chromium');
  const server = http.createServer((req, res) => {
    if (req.url.startsWith('/slow'))
      return setTimeout(() => res.end('done'), 1500);
    res.setHeader('Content-Type', 'text/html');
    res.end('<!doctype html><title>t</title><p>hi</p>');
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await page.goto(origin);
    await armHook(page);
    await page.evaluate(() => {
      fetch('/slow?fetch');
    });
    assert.deepEqual(await pagePending(page), [`${origin}/slow?fetch`]);
    await page.waitForTimeout(2000);
    assert.deepEqual(await pagePending(page), []);

    await page.goto(origin);
    await page.evaluate(() => {
      window.keep = new Image();
      window.keep.src = '/slow?img';
    });
    await armHook(page, [`${origin}/slow?img`]);
    assert.deepEqual(await pagePending(page), [`${origin}/slow?img`]);
    await page.waitForTimeout(2000);
    assert.deepEqual(await pagePending(page), []);
  } finally {
    await browser.close();
    server.close();
  }
});
