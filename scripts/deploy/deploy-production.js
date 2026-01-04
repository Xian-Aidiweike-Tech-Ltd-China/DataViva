#!/usr/bin/env node

const { spawnSync } = require('child_process');
const path = require('path');

function parseArgs(argv) {
  const args = {};
  for (const raw of argv) {
    if (!raw.startsWith('--')) continue;
    const [k, ...rest] = raw.slice(2).split('=');
    const v = rest.length ? rest.join('=') : true;
    args[k] = v;
  }
  return args;
}

function run(cmd, args, options = {}) {
  const res = spawnSync(cmd, args, { stdio: 'inherit', ...options });
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
}

function usageAndExit(code = 0) {
  console.log(`Usage:
  yarn deploy:prod --dashboard-path=/abs/or/rel/path [--name=publicLinkName] [--dashboard-url=/foo/pages/manifest.json] [--skip-install] [--skip-build]

What it does:
  1) (optional) yarn install
  2) create dashboard json folder symlink/junction under ./public/<name>
  3) yarn build:production

Environment:
  - DASHBOARD_DATA_PATH can be used instead of --dashboard-path
  - VITE_DASHBOARD_URL can be used to infer <name> from the first URL segment
`);
  process.exit(code);
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || args.h) usageAndExit(0);

  const projectRoot = path.resolve(__dirname, '..');

  const dashboardPath = args['dashboard-path'] || args.dashboardPath || process.env.DASHBOARD_DATA_PATH;
  const name = args.name;
  const dashboardUrl = args['dashboard-url'] || args.dashboardUrl || process.env.VITE_DASHBOARD_URL;

  if (!dashboardPath || typeof dashboardPath !== 'string') {
    console.error('❌ Missing --dashboard-path (or DASHBOARD_DATA_PATH env).');
    usageAndExit(1);
  }

  if (!args['skip-install']) {
    run('yarn', ['install', '--immutable'], { cwd: projectRoot });
  }

  // Ensure symlink exists before build/start.
  {
    const symlinkArgs = [
      path.join('scripts', 'create-dashboard-symlink.js'),
      `--dashboard-path=${dashboardPath}`,
    ];
    if (name) symlinkArgs.push(`--name=${name}`);
    if (dashboardUrl) symlinkArgs.push(`--dashboard-url=${dashboardUrl}`);
    symlinkArgs.push('--force');

    run('node', symlinkArgs, { cwd: projectRoot, env: process.env });
  }

  if (!args['skip-build']) {
    run('yarn', ['build:production'], { cwd: projectRoot, env: { ...process.env, NODE_ENV: 'production' } });
  }

  console.log('✅ Production build ready.');
  console.log('Next:');
  console.log('  - Start API/server: yarn server (or use scripts/start-production.*)');
  console.log('  - Serve dist/ via your web server / reverse proxy as needed');
}

main();
