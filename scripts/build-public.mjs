import { mkdir, readFile, writeFile, rm } from 'node:fs/promises';
import { resolve } from 'node:path';
import { deploymentIdentity } from './deployment-identity.mjs';

const root = resolve(import.meta.dirname, '..');

const config = JSON.parse(
  await readFile(resolve(root, 'aleph.config.json'), 'utf8')
);

await mkdir(resolve(root, 'public'), { recursive: true });

await rm(resolve(root, 'public', 'data.json'), {
  force: true
});

console.log('공개 데이터 파일 제거 완료');

const isLocal =
  process.argv.includes('--local') ||
  process.env.VERCEL_ENV === 'development';

if (!isLocal) {
  const identity = deploymentIdentity(process.env, config);

  await writeFile(
    resolve(root, 'public', 'aleph.json'),
    `${JSON.stringify(identity, null, 2)}\n`,
    'utf8'
  );

  console.log('배포 식별 정보 생성 완료');
}