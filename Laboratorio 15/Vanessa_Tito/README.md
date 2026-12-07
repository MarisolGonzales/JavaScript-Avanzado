# Laboratorio 15 · Integración de React — Portal de Talleres UTP

Curso: JavaScript Avanzado (100000SI56) · Universidad Tecnológica del Perú · Semana 15

SPA con React 19, TypeScript, Vite, Bootstrap, React Router, React Hook Form + Zod
y TanStack Query, conectada a una API REST local en memoria.

## Estructura

    Vanessa_Tito/
    ├── api/        servidor HTTP (puerto 3001) y sus 8 pruebas
    ├── src/        contract.ts, services.ts, hooks.ts, context.ts, App.tsx, pages.tsx, main.tsx, styles.css
    ├── index.html, vite.config.ts, tsconfig.json, package.json
    └── README.md

## Ejecución (Node.js 22.12 o superior)

    npm install
    npm test                # 8 pruebas de la API
    npm run api             # terminal 1: http://127.0.0.1:3001
    npm run dev             # terminal 2: http://127.0.0.1:5173

Build y vista previa (con la API activa):

    npm run build
    npm run preview         # http://127.0.0.1:4173

Reiniciar la API restablece los cupos (2, 3 y 4).
