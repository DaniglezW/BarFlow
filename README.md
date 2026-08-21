# BarFlow

TPV táctil offline-first para bares. Funciona en el navegador, se puede instalar
como PWA y guarda todo en el dispositivo (IndexedDB). No necesita servidor de
datos ni internet para vender.

## Stack

- React + TypeScript + Vite
- Tailwind CSS
- Dexie (IndexedDB)
- React Router
- vite-plugin-pwa
- Vitest

## Desarrollo

```bash
npm install
npm run dev
```

La app arranca en `http://localhost:5173`.

```bash
npm run build     # producción + service worker
npm run preview   # servir el build local
npm test
npm run lint
```

## Despliegue en Vercel

BarFlow es una web estática. **Vercel es suficiente**: no hay API, base de datos
remota ni variables de entorno obligatorias. El HTTPS lo pone Vercel, y hace
falta para instalar la PWA en el móvil o la tablet.

1. Sube el repo a GitHub (o GitLab / Bitbucket).
2. En [vercel.com](https://vercel.com) → **Add New** → **Project** → elige el repo.
3. Framework: **Vite**. Build: `npm run build`. Output: `dist`.
4. Deploy. La URL será `https://….vercel.app`.

No configures `VITE_ENABLE_DEMO_SEED` en producción (el catálogo demo solo se
carga en desarrollo).

Tras el primer deploy:

- Abre la URL en el tablet del bar (Chrome o Safari).
- En Ajustes puedes instalar la app y pedir almacenamiento persistente.
- Los datos **no viajan a Vercel**: cada dispositivo tiene su propio catálogo y
  sus propias ventas. Si cambias de tablet, usa Copias de seguridad.

Un dominio propio es opcional. Si lo añades, déjalo fijo: cambiar de dominio
hace que el navegador vea otro origen y IndexedDB arranque vacío.

## Prueba offline

Usa un **build de producción**, no `npm run dev`.

```bash
npm run build
npm run preview
```

1. Abrir `http://localhost:4173` y esperar **Disponible sin conexión**.
2. Crear catálogo, cuentas y ventas.
3. Cerrar pestañas, poner modo offline y reabrir.
4. Vender, cobrar y exportar backup/CSV.

## Arquitectura

Ver [ARCHITECTURE.md](./ARCHITECTURE.md).
