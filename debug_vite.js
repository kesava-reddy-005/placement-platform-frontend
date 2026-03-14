import { build } from 'vite';
import fs from 'fs';

async function run() {
  try {
    await build();
  } catch (e) {
    fs.writeFileSync('vite_error.txt', Object.keys(e).map(k => `${k}: ${e[k]}`).join('\n') + '\n\n' + e.message + '\n\n' + e.stack);
  }
}
run();
