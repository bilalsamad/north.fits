import { copyFile, cp, mkdir } from 'node:fs/promises';

await mkdir('public', { recursive: true });
await Promise.all([
  cp('uploads', 'public/uploads', { recursive: true }),
  copyFile('NORTH FITS LOGO.png', 'public/NORTH FITS LOGO.png'),
]);
