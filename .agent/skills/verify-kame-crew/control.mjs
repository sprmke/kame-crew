#!/usr/bin/env node
import { execFileSync, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripVTControlCharacters } from 'node:util';

const SELF = fileURLToPath(import.meta.url);
const ROOT = path.resolve(path.dirname(SELF), '../../..');
const DIR = path.join(ROOT, '.local/verify');
const STATE_FILE = path.join(DIR, 'state.json');
const PROFILE = path.join(DIR, 'chrome-profile');
const CONVEX_CWD = path.join(DIR, 'convex-cwd');
const CONVEX_ENV = path.join(DIR, 'convex.env');
const ERRORS_LOG = path.join(DIR, 'errors.jsonl');
const TAKEOVER_LOCK = path.join(DIR, 'takeover.lock');
const LOGS = {
  next: path.join(DIR, 'next.log'),
  convex: path.join(DIR, 'convex.log'),
};
const EVIDENCE_ROOT = path.join(
  os.homedir(),
  'Projects/personal-projects/kame-ops/state/evidence'
);

const CONVEX_IMAGE =
  'ghcr.io/convex/convex-backend@sha256:3f80ac31cae019a7bf7cd638bf4c2b046e3f0f1038fe673c1e7679c1a43577f7';
const CONTAINER = `kame-crew-verify-${createHash('sha1').update(ROOT).digest('hex').slice(0, 10)}`;
const ROOT_LABEL = 'kame.verify.root';
const TEST_USERS = { local: 'local-test@kame.test' };
const LOCAL_LOGIN = 'Use local test account';
const WIDTHS = { 375: 812, 768: 1024, 1280: 900 };
const HIDE_DEV_BADGE = 'nextjs-portal { display: none !important; }';
const VERIFY_ENV = {
  NEXT_PUBLIC_GOOGLE_CLIENT_ID: 'verify-kame-crew.apps.googleusercontent.com',
  EDEN_AI_API_KEY: '',
  STRIPE_SECRET_KEY: '',
  STRIPE_WEBHOOK_SECRET: '',
  NEXT_PUBLIC_STRIPE_PRICE_ID: '',
  NEXT_PUBLIC_STRIPE_TOPUP_PRICE_ID: '',
};
const BACKEND_TIMEOUTS = {
  ISOLATE_ANALYZE_USER_TIMEOUT_SECONDS: 10,
  DATABASE_UDF_USER_TIMEOUT_SECONDS: 5,
  DATABASE_UDF_SYSTEM_TIMEOUT_SECONDS: 5,
};
const CONVEX_TARGET_ENV = [
  'CONVEX_DEPLOYMENT',
  'CONVEX_DEPLOY_KEY',
  'CONVEX_SELF_HOSTED_URL',
  'CONVEX_SELF_HOSTED_ADMIN_KEY',
];

const HELP = `verify-kame-crew: drive this worktree's KameCrew on a local Convex backend.
Each command prints one JSON object; "ok": false exits 1 with "error" and "hint".

Usage: node .agent/skills/verify-kame-crew/control.mjs <command> [args] [--flags] [--] [args]

  up                     start a local Convex backend (Docker), push convex/, start
                         next dev on this worktree's port, wait until /sign-in loads
                         and talks to that backend; up to 10 minutes on a first run
  doctor                 read-only: our processes, ports, local backend, served URL
  login local            sign in with "${LOCAL_LOGIN}" (${TEST_USERS.local})
  open <path>            go to a path on this worktree's origin, e.g. open /workspace
  snapshot               accessibility tree: roles and names for click and fill
  click <role> <name>    e.g. click button "Continue" (exact, else unique substring)
  fill <label> <text>    e.g. fill "Search companions" Writer
  press <keys>           e.g. press Escape
  wait-settle            wait until requests finish and the layout stops moving;
                         --path /workspace first waits (up to 5 min) for that path
  console                every console, page and HTTP error since up
  query <fn> [json]      read-only Convex query on the local backend, e.g.
                         query users:GetUser '{"email":"${TEST_USERS.local}"}'
  screenshot             PNG once the layout settles, under kame-ops/state/evidence
                         --name <a-z0-9-> (default: the path), --pr <number>,
                         --width 375|768|1280 (kept for later commands), --full;
                         refuses an unsettled page unless --allow-unsettled
  down [--dry-run]       stop only what up started (checked by PID, start time and
                         folder) and the local backend; keeps logs and evidence
`;

const COMMANDS = {
  up: { args: [0, 0] },
  doctor: { args: [0, 0] },
  down: { args: [0, 0], flags: { 'dry-run': 'boolean' } },
  login: { args: [1, 1] },
  open: { args: [1, 1] },
  snapshot: { args: [0, 0] },
  click: { args: [2, 2] },
  fill: { args: [2, 2] },
  press: { args: [1, 1] },
  'wait-settle': { args: [0, 0], flags: { path: 'value' } },
  console: { args: [0, 0] },
  query: { args: [1, 2] },
  screenshot: {
    args: [0, 0],
    flags: {
      name: 'value',
      pr: 'value',
      width: 'value',
      full: 'boolean',
      'allow-unsettled': 'boolean',
    },
  },
};

class CliError extends Error {
  constructor(message, hint) {
    super(message);
    this.hint = hint;
  }
}
const fail = (message, hint = 'run control.mjs --help') => {
  throw new CliError(message, hint);
};

export function parseArgs(argv) {
  const [command, ...rest] = argv;
  if (command === undefined || ['--help', '-h', 'help'].includes(command)) {
    return { command: 'help', args: [], flags: {} };
  }
  const spec = COMMANDS[command];
  if (!spec) fail(`unknown command "${command}"`);
  const args = [];
  const flags = {};
  let flagsEnded = false;
  for (let i = 0; i < rest.length; i++) {
    const token = rest[i];
    if (flagsEnded || !token.startsWith('--')) {
      args.push(token);
      continue;
    }
    if (token === '--') {
      flagsEnded = true;
      continue;
    }
    const [key, inline] = token.slice(2).split(/=(.*)/s);
    const kind = spec.flags?.[key];
    if (!kind) fail(`${command} does not take --${key}`);
    if (kind === 'boolean') {
      if (inline !== undefined) fail(`--${key} takes no value`);
      flags[key] = true;
      continue;
    }
    const value = inline ?? rest[i + 1];
    if (!value || (inline === undefined && value.startsWith('--'))) {
      fail(`--${key} needs a value`);
    }
    if (inline === undefined) i++;
    flags[key] = value;
  }
  const [min, max] = spec.args;
  if (args.length < min || args.length > max) {
    const want = min === max ? min : `${min} to ${max}`;
    fail(`${command} takes ${want} argument(s), got ${args.length}`);
  }
  if (command === 'open' && !args[0].startsWith('/')) {
    fail(`open takes a path on this origin like /workspace, got "${args[0]}"`);
  }
  if ('path' in flags && !/^\/[\w\-/]*$/.test(flags.path)) {
    fail(`--path takes a pathname like /workspace, got "${flags.path}"`);
  }
  if (command === 'login' && !TEST_USERS[args[0]]) {
    fail(`"${args[0]}" is not a local test user`, 'use: login local');
  }
  if (command === 'query') {
    if (!/^[\w/]+:\w+$/.test(args[0]))
      fail(`query takes module:function like users:GetUser, got "${args[0]}"`);
    let value;
    try {
      value = JSON.parse(args[1] ?? '{}');
    } catch {
      fail(
        `query arguments must be JSON, got ${args[1]}`,
        `like '{"email":"${TEST_USERS.local}"}'`
      );
    }
    if (!value || typeof value !== 'object' || Array.isArray(value))
      fail('query arguments must be a JSON object');
    args[1] = value;
  }
  if ('width' in flags) {
    flags.width = Number(flags.width);
    if (!WIDTHS[flags.width]) fail('--width must be 375, 768 or 1280');
  }
  if ('name' in flags && !/^[a-z0-9][a-z0-9-]{0,59}$/.test(flags.name)) {
    fail(
      '--name takes lowercase letters, digits and dashes, like after-workspace'
    );
  }
  if ('pr' in flags && !/^[1-9]\d{0,6}$/.test(flags.pr)) {
    fail('--pr takes a pull request number, like 12');
  }
  return { command, args, flags };
}

export function resolveOnOrigin(target, origin) {
  const url = new URL(target, origin);
  if (url.origin !== new URL(origin).origin) {
    fail(`${target} leaves ${origin}`, 'open takes a path like /workspace');
  }
  return url.href;
}

export function isLocalUrl(value) {
  let url;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  return (
    ['http:', 'https:', 'ws:', 'wss:'].includes(url.protocol) &&
    ['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)
  );
}

const inside = (dir, file) => {
  const relative = path.relative(dir, file);
  return (
    relative === '' || !(relative.startsWith('..') || path.isAbsolute(relative))
  );
};

export function evidencePath({
  evidenceRoot,
  worktree,
  pr,
  head,
  name,
  width,
}) {
  const folder = pr ? `kame-crew-${pr}` : 'kame-crew-local';
  const file = path.resolve(evidenceRoot, folder, head, `${name}-${width}.png`);
  if (!inside(path.resolve(evidenceRoot), file) || inside(worktree, file)) {
    fail(`${file} is outside the evidence folder`, 'pass a plain --name');
  }
  return file;
}

export const isOwned = (recorded, observed) =>
  Boolean(
    recorded?.pid &&
      recorded.start &&
      recorded.cwd &&
      observed?.start === recorded.start &&
      observed.cwd === recorded.cwd
  );

const sh = (cmd, args, opts = {}) =>
  execFileSync(cmd, args, { cwd: ROOT, stdio: 'pipe', ...opts })
    .toString()
    .trim();

function probe(cmd, args) {
  try {
    return sh(cmd, args);
  } catch {
    return '';
  }
}

const startOf = (pid) => probe('ps', ['-o', 'lstart=', '-p', `${pid}`]);
const cwdOf = (pid) =>
  probe('lsof', ['-a', '-p', `${pid}`, '-d', 'cwd', '-Fn']).match(
    /^n(.*)$/m
  )?.[1];
const pgidOf = (pid) => Number(probe('ps', ['-o', 'pgid=', '-p', `${pid}`]));
const observe = (pid) => ({ start: startOf(pid), cwd: cwdOf(pid) });
const track = (pid, cwd) => ({ pid, start: startOf(pid), cwd });
const owned = (proc) => Boolean(proc?.pid) && isOwned(proc, observe(proc.pid));
const sameProcess = (proc) =>
  Boolean(proc?.pid) && startOf(proc.pid) === proc.start;
const listenerPid = (port) =>
  Number(
    probe('lsof', ['-nP', `-iTCP:${port}`, '-sTCP:LISTEN', '-t']).split('\n')[0]
  ) || null;
const gitHead = () => sh('git', ['rev-parse', '--short=12', 'HEAD']);
const gitDirty = () => sh('git', ['status', '--porcelain']).length > 0;

function alive(pid) {
  try {
    process.kill(pid, 0);
    return true;
  } catch (error) {
    return error.code === 'EPERM';
  }
}

function signal(target, name) {
  try {
    process.kill(target, name);
  } catch (error) {
    if (error.code !== 'ESRCH') throw error;
  }
}

async function waitFor(check, ms) {
  for (const deadline = Date.now() + ms; Date.now() < deadline; ) {
    const value = await check();
    if (value) return value;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  return null;
}

function readState() {
  let text;
  try {
    text = fs.readFileSync(STATE_FILE, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
  try {
    return JSON.parse(text);
  } catch {
    fail(`${STATE_FILE} is not valid JSON`, 'run down, then up');
  }
}

function writeState(state) {
  const temp = `${STATE_FILE}.${process.pid}`;
  fs.writeFileSync(temp, `${JSON.stringify(state, null, 2)}\n`);
  fs.renameSync(temp, STATE_FILE);
}

function claimState() {
  fs.mkdirSync(DIR, { recursive: true });
  const state = {
    phase: 'starting',
    owner: { pid: process.pid, start: startOf(process.pid) },
  };
  const temp = `${STATE_FILE}.${process.pid}`;
  fs.writeFileSync(temp, `${JSON.stringify(state, null, 2)}\n`);
  try {
    fs.linkSync(temp, STATE_FILE);
    return { mine: true, state };
  } catch (error) {
    if (error.code !== 'EEXIST') throw error;
    return { mine: false, state: readState() };
  } finally {
    fs.rmSync(temp, { force: true });
  }
}

const O_EXLOCK = 0x20;

export async function withLock(lock, fn, ms = 120_000) {
  if (process.platform !== 'darwin')
    fail('the takeover lock needs macOS', 'run up on the Mac');
  const { O_RDWR, O_CREAT, O_NONBLOCK } = fs.constants;
  const flags = O_RDWR | O_CREAT | O_EXLOCK | O_NONBLOCK;
  const fd = await waitFor(() => {
    try {
      return fs.openSync(lock, flags);
    } catch (error) {
      if (error.code !== 'EAGAIN') throw error;
      return null;
    }
  }, ms);
  if (!fd)
    fail(`another up has held ${lock} for ${ms / 1000}s`, 'run down, then up');
  try {
    return await fn();
  } finally {
    fs.closeSync(fd);
  }
}

async function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer().once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      server.close(() => resolve(port));
    });
  });
}

function pickAppPort() {
  const gitDir = path.resolve(
    ROOT,
    sh('git', ['rev-parse', '--git-common-dir'])
  );
  const env = {
    ...process.env,
    ORCA_WORKTREE_PATH: ROOT,
    ORCA_ROOT_PATH: path.dirname(gitDir),
  };
  delete env.LOCAL_DEV_PORT;
  let port = Number(
    sh('bash', ['scripts/dev/ui-worktree.sh', '--print-port'], { env })
  );
  for (let i = 0; i < 100 && listenerPid(port); i++) {
    port = port + 1 >= 3500 && port >= 3400 ? 3400 : port + 1;
  }
  if (listenerPid(port))
    fail(`no free port near ${port}`, 'stop a dev server you started');
  return port;
}

async function httpOk(url, init = {}, ms = 15_000) {
  try {
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(ms) });
    return { status: res.status, body: await res.text() };
  } catch {
    return { status: 0, body: '' };
  }
}

async function convexQuery(convexUrl, name, args) {
  const res = await httpOk(`${convexUrl}/api/query`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ path: name, args, format: 'json' }),
  });
  try {
    return JSON.parse(res.body);
  } catch {
    return { status: 'error', errorMessage: `HTTP ${res.status}` };
  }
}

function container() {
  const format = `{{.Id}}|{{.State.StartedAt}}|{{index .Config.Labels "${ROOT_LABEL}"}}`;
  let out;
  try {
    out = sh('docker', ['inspect', '-f', format, CONTAINER]);
  } catch (error) {
    const text = error.stderr?.toString().trim() || error.message;
    if (/no such (object|container)/i.test(text)) return null;
    return { unreachable: stripVTControlCharacters(text).slice(0, 300) };
  }
  const [id, started, root] = out.split('|');
  return id ? { id, started, root } : null;
}

const isContainer = (recorded, live) =>
  Boolean(
    recorded?.id &&
      live?.id === recorded.id &&
      live.started === recorded.started &&
      live.root === ROOT
  );
const containerOwned = (recorded) => isContainer(recorded, container());

function spawnLogged(args, { cwd, env, log }) {
  const out = fs.openSync(log, 'w');
  const child = spawn(process.execPath, args, {
    cwd,
    env,
    detached: true,
    stdio: ['ignore', out, out],
  });
  child.unref();
  fs.closeSync(out);
  return track(child.pid, cwd);
}

const tail = (file) =>
  stripVTControlCharacters(fs.readFileSync(file, 'utf8')).slice(-600);

async function startBackend(state) {
  const [convexPort, sitePort] = [await freePort(), await freePort()];
  state.convexUrl = `http://127.0.0.1:${convexPort}`;
  const run = [
    'run',
    '-d',
    '--rm',
    '--name',
    CONTAINER,
    '--label',
    `${ROOT_LABEL}=${ROOT}`,
    '-p',
    `127.0.0.1:${convexPort}:3210`,
    '-p',
    `127.0.0.1:${sitePort}:3211`,
    '-e',
    `CONVEX_CLOUD_ORIGIN=${state.convexUrl}`,
    '-e',
    `CONVEX_SITE_ORIGIN=http://127.0.0.1:${sitePort}`,
    '-e',
    'DISABLE_BEACON=true',
    ...Object.entries(BACKEND_TIMEOUTS).flatMap(([key, value]) => [
      '-e',
      `${key}=${value}`,
    ]),
    CONVEX_IMAGE,
  ];
  try {
    sh('docker', run, { timeout: 600_000 });
  } catch (error) {
    fail(
      `docker could not start the Convex backend: ${String(error.stderr ?? error.message).slice(0, 400)}`,
      container()?.id
        ? `container ${CONTAINER} already exists: if docker inspect shows label ${ROOT_LABEL}=${ROOT}, remove it with docker rm -f ${CONTAINER}`
        : 'start Docker Desktop, then run up again'
    );
  }
  const live = container();
  if (!live?.id)
    fail(
      'the Convex backend container exited right after it started',
      'run up again; if it repeats, read docker events for the image'
    );
  state.container = { id: live.id, name: CONTAINER, started: live.started };
  writeState(state);
  const version = await waitFor(
    async () => (await httpOk(`${state.convexUrl}/version`)).status === 200,
    180_000
  );
  if (!version)
    fail(
      'the local Convex backend did not answer /version in 3 minutes',
      `docker logs ${CONTAINER}`
    );
  const key = sh('docker', ['exec', live.id, './generate_admin_key.sh'])
    .split('\n')
    .find((line) => line.startsWith('convex-self-hosted|'));
  if (!key)
    fail('the Convex backend gave no admin key', `docker logs ${CONTAINER}`);
  fs.writeFileSync(
    CONVEX_ENV,
    `CONVEX_SELF_HOSTED_URL=${state.convexUrl}\nCONVEX_SELF_HOSTED_ADMIN_KEY=${key}\n`,
    { mode: 0o600 }
  );
}

async function pushFunctions(state) {
  fs.rmSync(CONVEX_CWD, { recursive: true, force: true });
  fs.mkdirSync(CONVEX_CWD);
  for (const entry of [
    'convex',
    'package.json',
    'node_modules',
    'tsconfig.json',
  ]) {
    fs.symlinkSync(path.join(ROOT, entry), path.join(CONVEX_CWD, entry));
  }
  const env = { ...process.env };
  for (const key of CONVEX_TARGET_ENV) delete env[key];
  const cli = path.join(ROOT, 'node_modules/convex/bin/main.js');
  const devArgs = [
    cli,
    'dev',
    '--env-file',
    CONVEX_ENV,
    '--codegen',
    'disable',
    '--typecheck',
    'disable',
    '--tail-logs',
    'disable',
  ];
  state.convex = spawnLogged(devArgs, {
    cwd: CONVEX_CWD,
    env,
    log: LOGS.convex,
  });
  writeState(state);
  const outcome = await waitFor(() => {
    const log = fs.readFileSync(LOGS.convex, 'utf8');
    if (log.includes('Convex functions ready!')) return 'pushed';
    return (log.includes('✖') || !alive(state.convex.pid)) && 'failed';
  }, 180_000);
  if (!outcome)
    fail('convex dev did not push convex/ in 3 minutes', `read ${LOGS.convex}`);
  if (outcome === 'failed')
    fail(
      'convex dev failed to push convex/',
      `read ${LOGS.convex}: ${tail(LOGS.convex)}`
    );
  const fixture = await convexQuery(state.convexUrl, 'users:GetUser', {
    email: TEST_USERS.local,
  });
  if (fixture.status !== 'success') {
    fail(
      `users:GetUser failed on the local backend: ${fixture.errorMessage}`,
      `read ${LOGS.convex}`
    );
  }
}

function refuseOwnNext() {
  const own = probe('lsof', ['-nP', '-iTCP', '-sTCP:LISTEN', '-t'])
    .split('\n')
    .map(Number)
    .find(
      (pid) =>
        pid &&
        /next/.test(probe('ps', ['-o', 'command=', '-p', `${pid}`])) &&
        cwdOf(pid) === ROOT
    );
  if (own)
    fail(
      `pid ${own} already serves from this worktree; a second next dev would share .next`,
      'stop your own npm run dev here, or verify from another worktree'
    );
}

async function startNext(state) {
  state.port = pickAppPort();
  state.origin = `http://127.0.0.1:${state.port}`;
  const env = {
    ...process.env,
    ...VERIFY_ENV,
    NEXT_PUBLIC_CONVEX_URL: state.convexUrl,
  };
  for (const key of [...CONVEX_TARGET_ENV, 'NODE_ENV', 'LOCAL_DEV_PORT'])
    delete env[key];
  const next = path.join(ROOT, 'node_modules/next/dist/bin/next');
  state.next = spawnLogged(
    [next, 'dev', '-H', '127.0.0.1', '-p', `${state.port}`],
    {
      cwd: ROOT,
      env,
      log: LOGS.next,
    }
  );
  writeState(state);
  const signin = await waitFor(async () => {
    if (!alive(state.next.pid))
      fail('next dev exited', `read ${LOGS.next}: ${tail(LOGS.next)}`);
    const res = await httpOk(`${state.origin}/sign-in`, {}, 120_000);
    return res.status === 200 && res.body.includes(LOCAL_LOGIN);
  }, 300_000);
  if (!signin)
    fail(
      `${state.origin}/sign-in never offered ${LOCAL_LOGIN}`,
      `read ${LOGS.next}`
    );
}

export function servedConvexUrl(bundle) {
  for (
    let at = bundle.indexOf('lib/convex-client');
    at !== -1;
    at = bundle.indexOf('lib/convex-client', at + 1)
  ) {
    const url = bundle
      .slice(at, at + 4000)
      .match(/ConvexReactClient\([^"'`]{0,80}?["'`]([^"'`\\]*)/)?.[1];
    if (url !== undefined) return url;
  }
  return null;
}

async function servedBackend(origin) {
  const html = (await httpOk(`${origin}/sign-in`, {}, 120_000)).body;
  const scripts = [
    ...html.matchAll(/src="(\/_next\/static\/[^"]+\.js[^"]*)"/g),
  ].map((m) => m[1]);
  for (const src of scripts) {
    const url = servedConvexUrl(
      (await httpOk(new URL(src, origin).href, {}, 120_000)).body
    );
    if (url !== null) return url;
  }
  return null;
}

async function signInOnLocalBackend(page, state) {
  const sockets = [];
  const hosted = [];
  page.on('websocket', (ws) => sockets.push(ws.url()));
  page.on('request', (req) => {
    if (/\.convex\.(cloud|site)$/.test(new URL(req.url()).hostname))
      hosted.push(req.url());
  });
  await signIn(page, state, {});
  const expected = new URL(state.convexUrl).host;
  const socket = await waitFor(
    () => sockets.find((url) => new URL(url).host === expected),
    30_000
  );
  const foreign = sockets.filter((url) => !isLocalUrl(url)).concat(hosted);
  if (!socket || foreign.length) {
    fail(
      `sign-in did not use only ${state.convexUrl}: ${foreign.join(', ') || 'no socket'}`,
      `read ${LOGS.next}`
    );
  }
  return { socket, url: page.url() };
}

async function startBrowser(state) {
  const { chromium } = await import('playwright-core');
  const executable = chromium.executablePath();
  if (!fs.existsSync(executable)) {
    fail(
      `no Chromium at ${executable}`,
      'browsers come preinstalled on this Mac; never run playwright install'
    );
  }
  const portFile = path.join(PROFILE, 'DevToolsActivePort');
  fs.rmSync(portFile, { force: true });
  const flags = [
    '--headless=new',
    '--remote-debugging-port=0',
    '--no-first-run',
    '--no-default-browser-check',
    '--window-size=1280,900',
    `--user-data-dir=${PROFILE}`,
    'about:blank',
  ];
  const child = spawn(executable, flags, {
    cwd: DIR,
    detached: true,
    stdio: 'ignore',
  });
  child.unref();
  state.browser = track(child.pid, DIR);
  writeState(state);
  const cdpPort = await waitFor(
    () =>
      fs.existsSync(portFile) &&
      Number(fs.readFileSync(portFile, 'utf8').split('\n')[0]),
    20_000
  );
  if (!cdpPort) {
    await stopGroup('browser', state.browser);
    delete state.browser;
    writeState(state);
    fail('headless Chromium did not start', 'run down, then up');
  }
  state.browser.cdpPort = cdpPort;
  writeState(state);
}

const publicState = (state) => ({
  origin: state.origin,
  convexUrl: state.convexUrl,
  user: TEST_USERS.local,
  logs: LOGS,
});

async function up() {
  const claim = claimState();
  if (!claim.mine) return adopt(claim.state);
  const state = claim.state;
  const interrupted = async () => {
    await release(state);
    process.exit(130);
  };
  process.once('SIGINT', interrupted).once('SIGTERM', interrupted);
  let session = null;
  try {
    fs.rmSync(ERRORS_LOG, { force: true });
    refuseOwnNext();
    await startBackend(state);
    await pushFunctions(state);
    await startNext(state);
    const served = await servedBackend(state.origin);
    if (served !== state.convexUrl) {
      fail(
        `next dev serves Convex URL "${served ?? ''}", not ${state.convexUrl}`,
        `read ${LOGS.next}`
      );
    }
    await startBrowser(state);
    session = await connect(state);
    const signedIn = await signInOnLocalBackend(session.page, state);
    await armHook(session.page);
    appendErrors('up', session.errors);
    state.phase = 'ready';
    writeState(state);
    return {
      ok: true,
      reused: false,
      ...publicState(state),
      signedIn,
      errors: session.errors,
    };
  } catch (error) {
    if (session)
      error.extra = { url: session.page.url(), errors: session.errors };
    await release(state);
    throw error;
  }
}

async function adopt(existing) {
  if (existing?.phase === 'starting' && sameProcess(existing.owner)) {
    const ready = await waitFor(() => {
      const now = readState();
      if (now?.phase === 'ready') return now;
      if (!now || !sameProcess(now.owner))
        fail(
          'the up that was starting failed',
          `read ${DIR}/*.log, then run up`
        );
      return null;
    }, 900_000);
    if (!ready)
      fail(
        `up (pid ${existing.owner.pid}) is still starting after 15 minutes`,
        `read ${LOGS.next}`
      );
    return { ok: true, reused: true, waited: true, ...publicState(ready) };
  }
  if (
    existing?.phase === 'ready' &&
    owned(existing.next) &&
    containerOwned(existing.container)
  ) {
    const res = await httpOk(`${existing.origin}/sign-in`);
    if (res.status === 200 && res.body.includes(LOCAL_LOGIN)) {
      return { ok: true, reused: true, ...publicState(existing) };
    }
    fail(
      `${existing.origin} from an earlier up is running but not answering`,
      'run down, then up'
    );
  }
  const results = await withLock(TAKEOVER_LOCK, async () => {
    const now = readState();
    return existing && JSON.stringify(now) === JSON.stringify(existing)
      ? release(existing)
      : [];
  });
  if (results.some((result) => result.failed))
    fail(
      'could not stop what an earlier up left running',
      'check Docker Desktop, then run down'
    );
  return up();
}

async function stopGroup(name, proc, dryRun) {
  if (!proc?.pid) return null;
  if (!owned(proc) || pgidOf(proc.pid) !== proc.pid)
    return { name, pid: proc.pid, skipped: 'not the process up started' };
  if (dryRun) return { name, pid: proc.pid, wouldStop: true };
  signal(-proc.pid, 'SIGTERM');
  if (!(await waitFor(() => !alive(proc.pid), 10_000)))
    signal(-proc.pid, 'SIGKILL');
  return { name, pid: proc.pid, stopped: true };
}

export function containerRemoval(recorded, live, dryRun, remove) {
  if (live?.unreachable)
    return { failed: `docker inspect failed: ${live.unreachable}` };
  if (!isContainer(recorded, live))
    return { skipped: 'not the container up started' };
  if (dryRun) return { wouldStop: true };
  try {
    remove();
    return { stopped: true };
  } catch (error) {
    const text = error.stderr?.toString().trim() || error.message;
    return { failed: stripVTControlCharacters(text).slice(0, 300) };
  }
}

async function release(state) {
  const results = await teardown(state);
  if (results.some((result) => result.failed))
    writeState({ ...state, phase: 'failed' });
  else fs.rmSync(STATE_FILE, { force: true });
  return results;
}

async function teardown(state, dryRun = false) {
  const results = [];
  for (const name of ['browser', 'next', 'convex']) {
    const result = await stopGroup(name, state[name], dryRun);
    if (result) results.push(result);
  }
  if (state.container?.id) {
    results.push({
      name: 'convex backend',
      container: state.container.name,
      ...containerRemoval(state.container, container(), dryRun, () =>
        sh('docker', ['rm', '-f', state.container.id])
      ),
    });
  }
  if (!dryRun) {
    for (const dir of [PROFILE, CONVEX_CWD, CONVEX_ENV])
      fs.rmSync(dir, { recursive: true, force: true });
  }
  return results;
}

async function down(_command, _args, flags) {
  const state = readState();
  if (!state)
    return {
      ok: true,
      stopped: [],
      note: 'nothing recorded for this worktree',
    };
  if (state.phase === 'starting' && sameProcess(state.owner)) {
    fail(
      `up (pid ${state.owner.pid}) is still starting`,
      'wait for it: run up, which waits on it'
    );
  }
  const dryRun = Boolean(flags['dry-run']);
  const results = dryRun ? await teardown(state, true) : await release(state);
  const failed = results.some((result) => result.failed);
  return {
    ok: !failed,
    dryRun,
    results,
    kept: [...Object.values(LOGS), EVIDENCE_ROOT],
    ...(failed && {
      error: 'could not remove the convex backend container',
      hint: 'check Docker Desktop, then run down again',
    }),
  };
}

function readyState() {
  const state = readState();
  if (!state) fail('nothing running for this worktree', 'run up');
  if (state.phase === 'failed')
    fail('an earlier up or down could not stop everything', 'run down');
  if (state.phase !== 'ready')
    fail('up is still starting', 'run up: it waits for the one in progress');
  return state;
}

async function runQuery(_command, args) {
  const state = readyState();
  const result = await convexQuery(state.convexUrl, args[0], args[1]);
  if (result.status !== 'success')
    fail(`${args[0]} failed: ${result.errorMessage}`, `read ${LOGS.convex}`);
  return { ok: true, function: args[0], value: result.value };
}

async function doctor() {
  const state = readyState();
  const listener = listenerPid(state.port);
  const signin = await httpOk(`${state.origin}/sign-in`);
  const version = await httpOk(`${state.convexUrl}/version`);
  const fixture = await convexQuery(state.convexUrl, 'users:GetUser', {
    email: TEST_USERS.local,
  });
  const served = await servedBackend(state.origin);
  const checks = [
    [
      'next process',
      owned(state.next),
      `pid ${state.next.pid} started by up in ${state.next.cwd}`,
    ],
    [
      'port owner',
      Boolean(listener) && pgidOf(listener) === state.next.pid,
      `${state.port}: listener ${listener ?? 'none'}`,
    ],
    [
      'convex dev process',
      owned(state.convex),
      `pid ${state.convex.pid} pushes convex/ on change`,
    ],
    [
      'convex backend',
      containerOwned(state.container),
      `docker container ${state.container.name}`,
    ],
    [
      'local backend URL',
      version.status === 200,
      `${state.convexUrl}/version -> ${version.status}`,
    ],
    [
      'functions pushed',
      fixture.status === 'success',
      `users:GetUser -> ${fixture.status}`,
    ],
    [
      'app answers',
      signin.status === 200 && signin.body.includes(LOCAL_LOGIN),
      `GET /sign-in -> ${signin.status}`,
    ],
    [
      'served backend',
      served === state.convexUrl,
      `the app's Convex URL is ${served ?? 'missing'}`,
    ],
  ].map(([name, ok, detail]) => ({ name, ok, detail }));
  return {
    ok: checks.every((check) => check.ok),
    origin: state.origin,
    convexUrl: state.convexUrl,
    head: gitHead(),
    dirty: gitDirty(),
    testUserExists: Boolean(fixture.value),
    browser: owned(state.browser)
      ? 'running'
      : 'stopped: the next drive command starts one',
    checks,
  };
}

const LOADING_ELEMENTS =
  'script[src]:not([nomodule]), link[rel="stylesheet"][href]';

const ERROR_HOOK = (loadingElements) => {
  if (window.__verifyPending) return;
  const pending = new Set();
  window.__verifyPending = pending;
  const loaded = new WeakSet();
  window.__verifyLoaded = loaded;
  for (const type of ['load', 'error'])
    document.addEventListener(type, (event) => loaded.add(event.target), true);
  for (const el of document.querySelectorAll(loadingElements))
    if (performance.getEntriesByName(el.src || el.href).length) loaded.add(el);
  const watch = (url) => {
    const entry = {
      url: URL.canParse(url, location.href)
        ? new URL(url, location.href).href
        : url,
    };
    pending.add(entry);
    return () => pending.delete(entry);
  };
  const originalFetch = window.fetch;
  window.fetch = function (input, init) {
    const settled = watch(input?.url ?? String(input));
    return originalFetch.call(this, input, init).then(
      (response) => {
        if (!response.body) {
          settled();
          return response;
        }
        const reader = response.clone().body.getReader();
        const drain = () =>
          reader
            .read()
            .then(({ done }) => (done ? settled() : drain()), settled);
        drain();
        return response;
      },
      (error) => {
        settled();
        throw error;
      }
    );
  };
  const { open, send } = XMLHttpRequest.prototype;
  XMLHttpRequest.prototype.open = function (method, url, ...rest) {
    this.__verifyUrl = String(url);
    return open.call(this, method, url, ...rest);
  };
  XMLHttpRequest.prototype.send = function (body) {
    this.addEventListener('loadend', watch(this.__verifyUrl), { once: true });
    return send.call(this, body);
  };
  const buffer = [];
  window.__verifyErrors = buffer;
  const original = console.error;
  console.error = (...parts) => {
    buffer.push({
      type: 'console',
      text: parts.map(String).join(' ').slice(0, 500),
    });
    original.apply(console, parts);
  };
  window.addEventListener('error', (event) =>
    buffer.push({ type: 'pageerror', text: String(event.message) })
  );
  window.addEventListener('unhandledrejection', (event) =>
    buffer.push({
      type: 'pageerror',
      text: String(event.reason?.message ?? event.reason),
    })
  );
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      if (entry.responseStatus >= 400)
        buffer.push({
          type: 'http',
          status: entry.responseStatus,
          url: entry.name,
        });
    }
  }).observe({ type: 'resource' });
};

async function drainHook(page) {
  try {
    return await page.evaluate(() => (window.__verifyErrors ?? []).splice(0));
  } catch {
    return [];
  }
}

const injectHook = (page) =>
  page.evaluate(ERROR_HOOK, LOADING_ELEMENTS).catch(() => {});

export async function armHook(page) {
  await injectHook(page);
  await drainHook(page);
}

export async function installHook(page) {
  await page.addInitScript(ERROR_HOOK, LOADING_ELEMENTS);
  await injectHook(page);
}

export async function pagePending(page) {
  try {
    return await page.evaluate((loadingElements) => {
      if (!window.__verifyPending) return null;
      const open = [...window.__verifyPending].map(({ url }) => url);
      const loading = [...document.images]
        .filter((img) => {
          if (img.complete || !(img.currentSrc || img.src)) return false;
          const box = img.getBoundingClientRect();
          return (
            box.bottom > 0 &&
            box.right > 0 &&
            box.top < innerHeight &&
            box.left < innerWidth
          );
        })
        .map((img) => img.currentSrc || img.src);
      const fetching = [...document.querySelectorAll(loadingElements)]
        .filter((el) => !window.__verifyLoaded.has(el))
        .map((el) => el.src || el.href);
      return [...open, ...loading, ...fetching];
    }, LOADING_ELEMENTS);
  } catch {
    return null;
  }
}

async function connect(state) {
  const { chromium } = await import('playwright-core');
  if (!owned(state.browser) || !state.browser.cdpPort) {
    await stopGroup('browser', state.browser);
    await startBrowser(state);
  }
  const browser = await chromium.connectOverCDP(
    `http://127.0.0.1:${state.browser.cdpPort}`
  );
  const context = browser.contexts()[0];
  const page = context.pages()[0] ?? (await context.newPage());
  await installHook(page);
  const width = state.width ?? 1280;
  await page.setViewportSize({ width, height: WIDTHS[width] });
  const errors = [];
  const inflight = new Set();
  page.on(
    'request',
    (r) => r.resourceType() !== 'eventsource' && inflight.add(r)
  );
  page.on('requestfinished', (r) => inflight.delete(r));
  page.on('requestfailed', (r) => {
    inflight.delete(r);
    if (r.failure()?.errorText !== 'net::ERR_ABORTED') {
      errors.push({
        type: 'http',
        status: 0,
        url: r.url(),
        text: r.failure()?.errorText,
      });
    }
  });
  page.on(
    'console',
    (m) =>
      m.type() === 'error' &&
      errors.push({ type: 'console', text: m.text().slice(0, 500) })
  );
  page.on('pageerror', (e) =>
    errors.push({ type: 'pageerror', text: e.message })
  );
  page.on(
    'response',
    (r) =>
      r.status() >= 400 &&
      errors.push({ type: 'http', status: r.status(), url: r.url() })
  );
  return { page, errors, inflight };
}

function assertOrigin(page, origin) {
  const at = new URL(page.url()).origin;
  if (at !== origin)
    fail(
      `the page is on ${at}, not ${origin}`,
      'run open <path> or login local'
    );
}

async function layoutSignature(page) {
  try {
    return await page.evaluate(async () => {
      await document.fonts.ready;
      const moving = document
        .getAnimations()
        .some(
          (a) =>
            a.playState === 'running' &&
            a.effect?.getTiming().iterations !== Infinity
        );
      const { scrollHeight } = document.documentElement;
      return moving
        ? null
        : `${location.href}|${scrollHeight}|${document.body.innerText.length}`;
    });
  } catch {
    return null;
  }
}

async function settle(page, inflight) {
  await page.waitForLoadState('load');
  for (let i = 0, stable = 0, last = null; i < 150; i++) {
    await page.waitForTimeout(100);
    const busy = inflight.size || (await pagePending(page))?.length !== 0;
    const signature = busy ? null : await layoutSignature(page);
    stable = signature && signature === last ? stable + 1 : 0;
    if (stable >= 5) return true;
    last = signature;
  }
  return false;
}

async function locate(build, what) {
  for (const exact of [true, false]) {
    const visible = build(exact).filter({ visible: true });
    const count = await visible.count();
    if (count === 1) return visible;
    if (count > 1)
      fail(
        `${count} elements match ${what}`,
        'run snapshot; use a longer, unique name'
      );
  }
  fail(
    `no ${what} on this page`,
    'run snapshot to see roles and accessible names'
  );
}

export async function withoutDevBadge(page, action) {
  const style = await page.addStyleTag({ content: HIDE_DEV_BADGE });
  try {
    return await action();
  } finally {
    await style.evaluate((tag) => tag.remove()).catch(() => {});
  }
}

async function interact(page, command, args) {
  if (command === 'click') {
    const by = (exact) => page.getByRole(args[0], { name: args[1], exact });
    await (
      await locate(by, `${args[0]} "${args[1]}"`)
    ).click({ timeout: 10_000 });
  }
  if (command === 'fill') {
    const by = (exact) =>
      page
        .getByLabel(args[0], { exact })
        .or(page.getByPlaceholder(args[0], { exact }))
        .or(page.getByRole('textbox', { name: args[0], exact }));
    await (
      await locate(by, `field "${args[0]}"`)
    ).fill(args[1], { timeout: 10_000 });
  }
  if (command === 'press') await page.keyboard.press(args[0]);
}

async function navigate(page, state, target, out) {
  const href = resolveOnOrigin(target, state.origin);
  const want = new URL(href);
  const onApp = new URL(page.url()).origin === state.origin;
  const router =
    onApp &&
    (await page.evaluate(
      () => typeof window.next?.router?.push === 'function'
    ));
  if (router) {
    await page.evaluate(
      (to) => window.next.router.push(to),
      want.pathname + want.search + want.hash
    );
    out.navigation = 'client';
  } else {
    const response = await page.goto(href, {
      waitUntil: 'load',
      timeout: 120_000,
    });
    out.status = response?.status();
    out.navigation = 'load';
  }
  await waitFor(() => isAt(page, want), 30_000);
  return want;
}

export function arrival(wantHref, atHref) {
  const want = new URL(wantHref);
  const at = new URL(atHref);
  if (at.pathname === want.pathname && at.search === want.search) return null;
  if (at.pathname === '/sign-in')
    return {
      message: `${want.pathname} sent the browser to /sign-in: the test session is gone`,
      hint: 'run login local, then open again',
    };
  return {
    message: `open ${want.pathname}${want.search} landed on ${at.pathname}${at.search}`,
    hint: 'the app redirected: check the feature map for that route, or open the page it landed on',
  };
}

export function captureRefusal(settled, flags) {
  if (settled || flags['allow-unsettled']) return null;
  return {
    message:
      'the page did not settle, so the screenshot could show a loading or moving page',
    hint: 'run wait-settle, then screenshot again; pass --allow-unsettled to capture a loading state on purpose',
  };
}

function isAt(page, want) {
  const now = new URL(page.url());
  return now.pathname === want.pathname && now.search === want.search;
}

async function signIn(page, state, out) {
  await page.goto(`${state.origin}/sign-in`, {
    waitUntil: 'load',
    timeout: 120_000,
  });
  await page.waitForLoadState('networkidle', { timeout: 120_000 });
  const button = page.getByRole('button', { name: LOCAL_LOGIN });
  await Promise.all([
    page.waitForURL((url) => url.pathname !== '/sign-in', { timeout: 120_000 }),
    button.click({ timeout: 120_000 }),
  ]);
  out.user = TEST_USERS.local;
}

function slugOf(page) {
  const slug = new URL(page.url()).pathname
    .replace(/[^a-z0-9]+/gi, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase();
  return slug.slice(0, 60) || 'home';
}

function appendErrors(command, errors) {
  if (!errors.length) return;
  const at = new Date().toISOString();
  const lines = errors.map((error) =>
    JSON.stringify({ at, command, ...error })
  );
  fs.appendFileSync(ERRORS_LOG, `${lines.join('\n')}\n`);
}

async function drive(command, args, flags) {
  const state = readyState();
  const { page, errors, inflight } = await connect(state);
  const out = { ok: true };
  try {
    errors.push(...(await drainHook(page)));
    const want =
      command === 'open' && (await navigate(page, state, args[0], out));
    if (command === 'login') await signIn(page, state, out);
    assertOrigin(page, state.origin);
    if (['click', 'fill', 'press'].includes(command))
      await withoutDevBadge(page, () => interact(page, command, args));
    if (flags.path) {
      const arrived = await waitFor(
        () => new URL(page.url()).pathname === flags.path,
        300_000
      );
      if (!arrived)
        fail(
          `still on ${new URL(page.url()).pathname} after 5 minutes`,
          `read ${LOGS.next}`
        );
    }
    if (flags.width) {
      await page.setViewportSize({
        width: flags.width,
        height: WIDTHS[flags.width],
      });
      writeState({ ...state, width: flags.width });
    }
    out.settled = await settle(page, inflight);
    if (want) {
      const missed = arrival(want.href, page.url());
      out.arrived = !missed;
      if (missed) fail(missed.message, missed.hint);
    }
    if (!out.settled) {
      const urls = [...inflight].map((r) => r.url());
      out.pending = [
        ...new Set([...urls, ...((await pagePending(page)) ?? [])]),
      ].slice(0, 5);
    }
    assertOrigin(page, state.origin);
    if (command === 'snapshot')
      out.snapshot = await page.locator('body').ariaSnapshot();
    if (command === 'screenshot') {
      const refused = captureRefusal(out.settled, flags);
      if (refused) fail(refused.message, refused.hint);
      const width = page.viewportSize().width;
      const head = gitHead();
      out.file = evidencePath({
        evidenceRoot: EVIDENCE_ROOT,
        worktree: ROOT,
        pr: flags.pr,
        head,
        name: flags.name ?? slugOf(page),
        width,
      });
      fs.mkdirSync(path.dirname(out.file), { recursive: true });
      await page.screenshot({
        path: out.file,
        fullPage: Boolean(flags.full),
        style: HIDE_DEV_BADGE,
      });
      Object.assign(out, { head, dirty: gitDirty() });
    }
  } catch (error) {
    Object.assign(out, {
      ok: false,
      error: stripVTControlCharacters(error.message).slice(0, 1500),
      hint: error.hint ?? 'run snapshot, then doctor',
    });
  } finally {
    await armHook(page);
    appendErrors(command, errors);
    out.url = page.url();
    out.title = await page.title().catch(() => '');
    out.viewport = page.viewportSize();
    out.errors = errors;
  }
  if (command === 'console') {
    out.all = fs.existsSync(ERRORS_LOG)
      ? fs
          .readFileSync(ERRORS_LOG, 'utf8')
          .trim()
          .split('\n')
          .map((line) => JSON.parse(line))
      : [];
  }
  return out;
}

async function main(argv) {
  let result;
  let command;
  try {
    const parsed = parseArgs(argv);
    command = parsed.command;
    if (command === 'help') {
      process.stdout.write(HELP);
      return 0;
    }
    const handler = { up, doctor, down, query: runQuery }[command] ?? drive;
    result = await handler(command, parsed.args, parsed.flags);
  } catch (error) {
    result = {
      ok: false,
      error: stripVTControlCharacters(error.message).slice(0, 1500),
      hint: error.hint ?? 'run control.mjs doctor',
      ...error.extra,
    };
  }
  process.stdout.write(`${JSON.stringify({ command, ...result }, null, 2)}\n`);
  return result.ok ? 0 : 1;
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === SELF) {
  main(process.argv.slice(2)).then((code) => process.exit(code));
}
