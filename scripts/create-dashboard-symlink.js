#!/usr/bin/env node

const fs = require('fs');
const path = require('path');

const cwd = process.cwd();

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

function usageAndExit(code = 0) {
  // Intentionally no extra comments/doc changes elsewhere.
  console.log(`Usage:
  node scripts/create-dashboard-symlink.js --dashboard-path=/abs/or/rel/path [--name=publicLinkName] [--dashboard-url=/foo/pages/manifest.json] [--force]

Notes:
  - Creates a link under ./public/<name> pointing to the dashboard json folder.
  - On Windows uses junction for directories; on Linux/macOS uses dir symlink.
`);
  process.exit(code);
}

function resolveProjectRoot() {
  // script lives in <root>/scripts
  return path.resolve(__dirname, '..');
}

function inferName({ dashboardPath, dashboardUrl }) {
  if (typeof dashboardUrl === 'string' && dashboardUrl.startsWith('/')) {
    const m = dashboardUrl.match(/^\/([^\/]+)/);
    if (m && m[1]) return m[1];
  }
  return path.basename(dashboardPath);
}

function ensureDir(p) {
  fs.mkdirSync(p, { recursive: true });
}

function isSymlinkOrJunction(stats) {
  return stats.isSymbolicLink();
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || args.h) usageAndExit(0);

  const dashboardPathRaw = args['dashboard-path'] || args.dashboardPath || process.env.DASHBOARD_DATA_PATH;
  if (!dashboardPathRaw || typeof dashboardPathRaw !== 'string') {
    console.error('❌ Missing --dashboard-path (or DASHBOARD_DATA_PATH env).');
    usageAndExit(1);
  }

  const projectRoot = resolveProjectRoot();
  const publicDir = path.join(projectRoot, 'public');
  ensureDir(publicDir);

  const resolvedDashboardPath = path.isAbsolute(dashboardPathRaw)
    ? dashboardPathRaw
    : path.resolve(projectRoot, dashboardPathRaw);

  if (!fs.existsSync(resolvedDashboardPath)) {
    console.error(`❌ DASHBOARD_DATA_PATH does not exist: ${resolvedDashboardPath}`);
    process.exit(1);
  }

  const dashboardUrl = args['dashboard-url'] || args.dashboardUrl || process.env.VITE_DASHBOARD_URL;
  const name = (args.name && String(args.name)) || inferName({ dashboardPath: resolvedDashboardPath, dashboardUrl });

  const linkPath = path.join(publicDir, name);

  // If exists, validate / replace if --force
  if (fs.existsSync(linkPath)) {
    const stats = fs.lstatSync(linkPath);
    if (!isSymlinkOrJunction(stats)) {
      console.error(`❌ ${linkPath} exists but is not a symlink/junction. Refusing to overwrite.`);
      process.exit(1);
    }

    const currentTarget = path.resolve(path.dirname(linkPath), fs.readlinkSync(linkPath));
    const expectedTarget = path.resolve(resolvedDashboardPath);

    if (currentTarget === expectedTarget) {
      console.log(`✅ Symlink already correct: public/${name} -> ${resolvedDashboardPath}`);
      return;
    }

    if (!args.force) {
      console.error(`❌ Symlink exists but points elsewhere:\n   current: ${currentTarget}\n   expected: ${expectedTarget}\n   Re-run with --force to replace.`);
      process.exit(1);
    }

    fs.unlinkSync(linkPath);
  }

  const isWindows = process.platform === 'win32';
  const type = isWindows ? 'junction' : 'dir';
  const linkTarget = isWindows
    ? resolvedDashboardPath
    : path.relative(publicDir, resolvedDashboardPath);

  try {
    fs.symlinkSync(linkTarget, linkPath, type);
    console.log(`✅ Created ${isWindows ? 'junction' : 'symlink'}: public/${name} -> ${resolvedDashboardPath}`);
    if (dashboardUrl) {
      console.log(`ℹ️  (name inferred from VITE_DASHBOARD_URL=${dashboardUrl})`);
    }
  } catch (err) {
    const e = err;
    if (isWindows && (e.code === 'EPERM' || e.code === 'EACCES')) {
      console.error(`❌ Failed to create junction: ${e.message}`);
      console.error('   Tips:');
      console.error('   - Ensure target and project are on the same drive (junction limitation).');
      console.error('   - Or enable Developer Mode / run as Administrator for true symlinks.');
      process.exit(1);
    }
    console.error(`❌ Failed to create symlink: ${e.message}`);
    process.exit(1);
  }
}

main();
