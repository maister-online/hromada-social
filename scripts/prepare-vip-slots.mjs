import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const repo = process.cwd();
const archive = path.join(repo, 'dyke-polissia-vip-slots.zip');
const target = path.join(repo, 'games/vip-slots');
const temp = path.join(repo, '.tmp-vip-slots');

if (!fs.existsSync(archive)) {
  throw new Error('Missing dyke-polissia-vip-slots.zip in repository root. Upload the integrated ZIP created from dyke-polissia-vip-slots-fixed.zip.');
}

fs.rmSync(target, { recursive: true, force: true });
fs.rmSync(temp, { recursive: true, force: true });
fs.mkdirSync(temp, { recursive: true });

try {
  execFileSync('unzip', ['-q', archive, '-d', temp]);
  const candidates = [];
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isDirectory()) continue;
      const child = path.join(dir, entry.name);
      if (fs.existsSync(path.join(child, 'src/App.tsx')) &&
          fs.existsSync(path.join(child, 'index.html')) &&
          fs.existsSync(path.join(child, 'package.json'))) candidates.push(child);
      walk(child);
    }
  };
  walk(temp);
  if (fs.existsSync(path.join(temp, 'src/App.tsx'))) candidates.unshift(temp);
  const source = candidates[0];
  if (!source) throw new Error('The ZIP does not contain the original VIP slot project (src/App.tsx, index.html, package.json).');

  fs.mkdirSync(target, { recursive: true });
  for (const name of ['src', 'index.html', 'tsconfig.json', 'package.json', 'vite.config.ts']) {
    const from = path.join(source, name);
    if (!fs.existsSync(from)) throw new Error('Missing required project item in ZIP: ' + name);
    fs.cpSync(from, path.join(target, name), { recursive: true });
  }

  const adapter = path.join(target, 'src/wallet/ParentWalletAdapter.ts');
  const app = fs.readFileSync(path.join(target, 'src/App.tsx'), 'utf8');
  if (!fs.existsSync(adapter) || !app.includes('ParentWalletAdapter')) {
    throw new Error('The ZIP is not the integrated version: parent wallet bridge is missing.');
  }
  console.log('Original Aztec Gold and Crazy Monkey source extracted successfully.');
} finally {
  fs.rmSync(temp, { recursive: true, force: true });
}
