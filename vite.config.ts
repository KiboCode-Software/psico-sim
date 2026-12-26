/// <reference types="vitest" />
import { defineConfig, loadEnv, type Connect, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath, URL } from 'node:url';
import { GET, POST } from './api/paciente';

/** En el equipo de desarrollo atiende /api/paciente igual que lo hace Vercel al publicar. */
function apiLocal(): Plugin {
  const atender: Connect.NextHandleFunction = async (req, res) => {
    const partes: Uint8Array[] = [];
    for await (const p of req) partes.push(p);
    const r =
      req.method === 'POST'
        ? await POST(
            new Request(`http://${req.headers.host}/api/paciente`, {
              method: 'POST',
              headers: { host: req.headers.host ?? '', origin: req.headers.origin ?? '' },
              body: Buffer.concat(partes),
            }),
          )
        : GET();
    res.statusCode = r.status;
    res.setHeader('content-type', 'application/json; charset=utf-8');
    res.end(await r.text());
  };
  return {
    name: 'api-local',
    configureServer: (s) => void s.middlewares.use('/api/paciente', atender),
    configurePreviewServer: (s) => void s.middlewares.use('/api/paciente', atender),
  };
}

export default defineConfig(({ mode }) => {
  // La clave se lee de .env.local, que no se sube al repositorio, y se queda en el servidor.
  Object.assign(process.env, loadEnv(mode, process.cwd(), 'IA_'));
  return {
    plugins: [react(), apiLocal()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    test: {
      globals: true,
      environment: 'jsdom',
      include: ['tests/unit/**/*.test.ts', 'src/**/*.test.ts'],
      setupFiles: [],
    },
  };
});
