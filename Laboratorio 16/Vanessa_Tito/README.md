# Laboratorio 16 · Vue.js y Next.js — Portal de Talleres UTP

Curso: JavaScript Avanzado (100000SI56) · Universidad Tecnológica del Perú · Semana 16

Dos interfaces (Vue 3 + Vite y Next.js App Router) para una misma API REST
con catálogo compartido en memoria.

## Estructura

    Vanessa_Tito/
    ├── api/      servidor y pruebas de semana 15 (sin dependencias)
    ├── vue/      SPA Vue 3 + Vite   (puerto 5173; preview 4173)
    ├── next/     Next.js App Router (puerto 3000)
    ├── tests/    pruebas adicionales
    └── README.md

## Ejecución (tres terminales desde esta carpeta)

    # 1) API (puerto 3001) - dejar abierta
    node api/server.mjs

    # 2) Vue
    cd vue
    npm install
    npm run dev          # http://127.0.0.1:5173

    # 3) Next.js (si vienes de vue, primero: cd ..)
    cd next
    npm install
    npm run dev          # http://127.0.0.1:3000

Pruebas automatizadas (desde la raíz): npm test
12 pruebas: 8 de la API y 4 adicionales (contratos, cliente HTTP, igualdad de módulos y Route Handler).

Compilación: npm run build en vue/ y en next/ (luego npm run preview / npm start).
Para otro host de API, definir API_BASE_URL en next/.env.local.
Reiniciar la API restablece los cupos (2, 3 y 4).

## Contrato REST

- GET /api/talleres?modo=normal -> 200 [{id, title, seats}]
- POST /api/reservas {workshopId, seats} -> 201 {id, workshopId, seats, remaining}
- Errores: 409 cupo insuficiente, 422 datos inválidos, 404 taller inexistente
- Modos de lectura: vacio, error (503), lento, agotado, invalido
