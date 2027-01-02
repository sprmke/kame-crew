import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  armHook,
  arrival,
  captureRefusal,
  containerRemoval,
  evidencePath,
  installHook,
  isLocalUrl,
  isOwned,
  pagePending,
  parseArgs,
  resolveOnOrigin,
  servedConvexUrl,
  withLock,
  withoutDevBadge,
} from './control.mjs';

const CONTROL = fileURLToPath(new URL('./control.mjs', import.meta.url));
const ROOT = path.resolve(path.dirname(CONTROL), '../../..');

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

test('arrival fails an open that did not reach its route', () => {
  const at = (p) => `http://127.0.0.1:3403${p}`;
  assert.equal(arrival(at('/workspace'), at('/workspace')), null);
  assert.equal(arrival(at('/workspace?tab=1'), at('/workspace?tab=1#x')), null);
  assert.match(
    arrival(at('/workspace'), at('/sign-in')).message,
    /the test session is gone/
  );
  const redirected = arrival(at('/workspace'), at('/assistants'));
  assert.match(redirected.message, /open \/workspace landed on \/assistants/);
  assert.ok(redirected.hint);
  assert.ok(arrival(at('/workspace?tab=1'), at('/workspace')));
});

test('captureRefusal refuses an unsettled screenshot unless asked', () => {
  assert.equal(captureRefusal(true, {}), null);
  assert.match(captureRefusal(false, {}).message, /did not settle/);
  assert.equal(captureRefusal(false, { 'allow-unsettled': true }), null);
  assert.deepEqual(parseArgs(['screenshot', '--allow-unsettled']).flags, {
    'allow-unsettled': true,
  });
});

test('containerRemoval removes only a confirmed container and reports failures', () => {
  const recorded = { id: 'abc', started: 't1' };
  const live = { id: 'abc', started: 't1', root: ROOT };
  const removal = (seen, dryRun, remove = () => {}) =>
    containerRemoval(recorded, seen, dryRun, remove);
  assert.deepEqual(removal(null, false), {
    skipped: 'not the container up started',
  });
  assert.deepEqual(removal({ ...live, started: 't2' }, false), {
    skipped: 'not the container up started',
  });
  assert.match(
    removal({ unreachable: 'Cannot connect to the Docker daemon' }, false)
      .failed,
    /docker inspect failed: Cannot connect/
  );
  assert.deepEqual(removal(live, true), { wouldStop: true });
  assert.deepEqual(removal(live, false), { stopped: true });
  const failed = removal(live, false, () => {
    throw new Error('Cannot connect to the Docker daemon');
  });
  assert.equal(failed.stopped, undefined);
  assert.match(failed.failed, /Docker daemon/);
});

const LOCK_CHILD = `
  import { withLock } from ${JSON.stringify(new URL('./control.mjs', import.meta.url).href)};
  const { LOCK: lock, HOLD: hold } = process.env;
  await withLock(lock, async () => {
    console.log('in', Date.now());
    await new Promise((resolve) => setTimeout(resolve, Number(hold)));
    console.log('out', Date.now());
  });
`;
const lockChild = (lock, hold) =>
  spawn(process.execPath, ['--input-type=module', '-e', LOCK_CHILD], {
    env: { ...process.env, LOCK: lock, HOLD: `${hold}` },
  });
const output = (child) =>
  new Promise((resolve) => {
    let text = '';
    child.stdout.on('data', (d) => (text += d));
    child.on('exit', () => resolve(text));
  });

test('withLock lets one process in at a time, and a killed holder frees it', async (t) => {
  if (process.platform !== 'darwin') return t.skip('takeover lock needs macOS');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'verify-lock-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const lock = path.join(dir, 'takeover.lock');
  const runs = await Promise.all(
    [1, 2, 3, 4].map(() => output(lockChild(lock, 200)))
  );
  const spans = runs
    .map((text) =>
      text
        .match(/in (\d+)\nout (\d+)/)
        .slice(1)
        .map(Number)
    )
    .sort((a, b) => a[0] - b[0]);
  for (let i = 1; i < spans.length; i++)
    assert.ok(spans[i][0] >= spans[i - 1][1], `holders overlap: ${spans}`);

  const holder = lockChild(lock, 60_000);
  await new Promise((resolve) => holder.stdout.once('data', resolve));
  holder.kill('SIGKILL');
  assert.equal(await withLock(lock, async () => 'freed', 5_000), 'freed');
});

test('pagePending sees fetches, aborts, images and scripts across commands', async (t) => {
  const { chromium } = await import('playwright-core');
  const executablePath = chromium.executablePath();
  if (!fs.existsSync(executablePath)) return t.skip('no preinstalled Chromium');
  const browser = await chromium.launch({
    executablePath,
    args: ['--headless=new'],
  });
  const server = http.createServer((req, res) => {
    if (req.url.startsWith('/stream')) {
      res.write('first');
      return setTimeout(() => res.end('last'), 1500);
    }
    if (req.url.startsWith('/slow')) return setTimeout(() => res.end(''), 1500);
    res.setHeader('Content-Type', 'text/html');
    res.end(
      req.url === '/boot'
        ? '<!doctype html><script nomodule src="/slow?nomodule"></script><p>boot</p><script>fetch("/slow?boot")</script>'
        : '<!doctype html><p>hi</p>'
    );
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const settled = async (page) => {
    await page.waitForTimeout(2000);
    assert.deepEqual(await pagePending(page), []);
  };
  try {
    const page = await browser.newPage();
    await page.goto(origin);
    await armHook(page);
    await page.evaluate(() => {
      fetch('/slow?fetch');
    });
    assert.deepEqual(await pagePending(page), [`${origin}/slow?fetch`]);
    await settled(page);

    await page.evaluate(() => fetch('/stream').then(() => {}));
    assert.deepEqual(await pagePending(page), [`${origin}/stream`]);
    await settled(page);

    await page.evaluate(() => {
      const stop = new AbortController();
      fetch('/slow?abort', { signal: stop.signal }).catch(() => {});
      stop.abort();
    });
    await page.waitForTimeout(100);
    assert.deepEqual(await pagePending(page), []);

    await page.goto(origin);
    await page.evaluate(() => {
      const img = document.createElement('img');
      img.src = '/slow?img';
      img.width = img.height = 20;
      document.body.append(img);
    });
    await armHook(page);
    assert.deepEqual(await pagePending(page), [`${origin}/slow?img`]);
    await settled(page);

    await page.evaluate(() => {
      const script = document.createElement('script');
      script.src = '/slow?script';
      document.head.append(script);
    });
    await armHook(page);
    assert.deepEqual(await pagePending(page), [`${origin}/slow?script`]);
    await settled(page);
    await page.evaluate(() => {
      const again = document.createElement('script');
      again.src = '/slow?script';
      document.head.append(again);
    });
    assert.deepEqual(await pagePending(page), [`${origin}/slow?script`]);
    await settled(page);

    await page.evaluate(() => console.error('between commands'));
    await installHook(page);
    assert.equal(
      await page.evaluate(() => window.__verifyErrors.length),
      1,
      'installHook kept the error buffered before it'
    );

    const fresh = await browser.newPage();
    await installHook(fresh);
    await fresh.goto(`${origin}/boot`);
    assert.deepEqual(await pagePending(fresh), [`${origin}/slow?boot`]);
    await settled(fresh);
  } finally {
    await browser.close();
    server.close();
  }
});

test('withoutDevBadge clicks past the dev badge but not past an app element', async (t) => {
  const { chromium } = await import('playwright-core');
  const executablePath = chromium.executablePath();
  if (!fs.existsSync(executablePath)) return t.skip('no preinstalled Chromium');
  const browser = await chromium.launch({
    executablePath,
    args: ['--headless=new'],
  });
  try {
    const page = await browser.newPage();
    await page.setContent(
      '<button>Companions</button><nextjs-portal style="position:fixed;inset:0"></nextjs-portal>'
    );
    const click = () => page.getByRole('button').click({ timeout: 1000 });
    const blocked = /nextjs-portal.*intercepts pointer events/;
    await assert.rejects(click(), blocked);

    await withoutDevBadge(page, click);
    await assert.rejects(click(), blocked, 'the badge is back afterwards');

    await page.evaluate(() => {
      const cover = document.createElement('div');
      cover.id = 'app-cover';
      cover.style.cssText = 'position:fixed;inset:0';
      document.body.append(cover);
    });
    await assert.rejects(
      withoutDevBadge(page, click),
      /app-cover.*intercepts pointer events/
    );

    await withoutDevBadge(page, () => page.goto('about:blank'));
  } finally {
    await browser.close();
  }
});
