# Arte (integración)

El diseñador entrega aquí los archivos. Si falta alguno, la app muestra un
placeholder neutro con el nombre esperado (ver `Art.tsx`), sin romper el flujo.

## Rutas esperadas

- `cases/<nombre>/avatar.webp` — 512×512 (originales en alta resolución en `art-originales/`)
- `cases/lucia/escena-consulta.png` — 1600×900
- `cases/lucia/slide1.png` … `slide6.png` — 1600×900 (una por slide de revisión)
- `ui/logo.svg` — logo de la app (incluido como placeholder funcional)
- `ui/iconos/` — iconos de fases y de estado

Las rutas se declaran en el JSON del caso como `art/cases/lucia/avatar.webp` y se
resuelven contra esta carpeta en `Art.tsx`.
