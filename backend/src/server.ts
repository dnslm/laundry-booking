import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDir = path.dirname(fileURLToPath(import.meta.url));

dotenv.config({
  path: path.resolve(currentDir, '../.env'),
});

const { assertJwtSecret } = await import('./lib/jwt.js');

assertJwtSecret();

const { app } = await import('./app.js');

const port = Number(process.env.PORT ?? 3000);

app.listen(port, () => {
  console.log(`Backend server is running on http://localhost:${port}`);
});
