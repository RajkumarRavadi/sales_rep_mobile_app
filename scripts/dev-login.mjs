// Signs in to your ERPNext and saves the token to .env.development.local, so screens can load
// real data until the sign in screen exists. Git ignores that file and release builds never load it.
import { randomUUID } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';

const FILE = '.env.development.local';

if (existsSync('.env')) process.loadEnvFile('.env');
const baseUrl = process.env.EXPO_PUBLIC_API_BASE_URL?.replace(/\/+$/, '');
if (!baseUrl) {
  console.error('Copy .env.example to .env and set EXPO_PUBLIC_API_BASE_URL first.');
  process.exit(1);
}

// Reuse one device ID: the server signs out the oldest device after five.
const saved = existsSync(FILE) ? readFileSync(FILE, 'utf8') : '';
const deviceId = saved.match(/^DEV_DEVICE_ID=(.+)$/m)?.[1] ?? randomUUID();

let hidden = false;
const output = new Writable({
  write(chunk, encoding, done) {
    if (!hidden) process.stdout.write(chunk, encoding);
    done();
  },
});
const prompt = createInterface({ input: process.stdin, output, terminal: true });
const usr = await prompt.question('Username, email or mobile: ');
process.stdout.write('Password (not shown): ');
hidden = true;
const pwd = await prompt.question('');
prompt.close();
process.stdout.write('\n');

const response = await fetch(`${baseUrl}/api/method/sales_rep.api.auth.login`, {
  method: 'POST',
  body: new URLSearchParams({ usr, pwd, device_id: deviceId, device_name: 'Developer computer', platform: 'Other' }),
});
const body = await response.json().catch(() => null);
if (!response.ok || !body?.message?.token) {
  let reason = `HTTP ${response.status}`;
  try {
    reason = JSON.parse(JSON.parse(body._server_messages)[0]).message;
  } catch {}
  console.error(`Sign in failed: ${reason}`);
  process.exit(1);
}

writeFileSync(FILE, `DEV_DEVICE_ID=${deviceId}\nEXPO_PUBLIC_DEV_TOKEN=${body.message.token}\n`, { mode: 0o600 });
console.log(`Signed in as ${body.message.full_name}. Restart the app with: npx expo start --clear`);
