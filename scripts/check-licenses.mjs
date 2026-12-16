import { execFileSync } from 'node:child_process';

const files = [
  'THIRD_PARTY_NOTICES.md',
  'public/legal/THIRD_PARTY_NOTICES.txt',
  'public/legal/LICENSE.txt',
  'public/legal/PRIVACY.txt',
  'public/legal/NOTICE.txt',
];

try {
  execFileSync('git', ['ls-files', '--error-unmatch', '--', ...files], { stdio: 'inherit' });
  execFileSync('git', ['diff', '--exit-code', 'HEAD', '--', ...files], { stdio: 'inherit' });
} catch {
  console.error('Documentos legais ausentes ou desatualizados. Execute npm run licenses e versione os arquivos gerados.');
  process.exitCode = 1;
}
