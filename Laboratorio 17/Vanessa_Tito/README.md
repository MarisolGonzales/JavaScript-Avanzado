# Laboratorio 17 – Express.js: API REST modular
**Curso:** JavaScript Avanzado (100000SI56) · UTP · Semana 17
**Entrega:** Vanessa_Tito

## Ejecución
```bash
cd api
npm install
cp .env.example .env     # PowerShell: Copy-Item .env.example .env
npm run dev              # API en http://127.0.0.1:3001
npm run test:domain      # pruebas de dominio (no requieren Express)
npm test                 # dominio + HTTP
```

## Estructura
```
api/
  server.mjs            arranque (PORT, HOST, CORS_ORIGINS, LAB_MODES)
  src/app.mjs           middleware: X-Request-Id, CORS, JSON, 404, errores
  src/routes.mjs        contrato HTTP (Router) + reto ?disponibles=true
  src/store.mjs         reglas de negocio (sin req/res)
  domain.test.mjs       6 casos de dominio
  http.test.mjs         8 casos HTTP (catálogo, 201/Location, 400/413/415/422,
                        404/405, concurrencia, CORS, simulaciones, reto)
```

## Reto integrador
`GET /api/talleres?disponibles=true` devuelve solo talleres con `seats > 0`.
Se aplica después de las simulaciones y antes de `res.json`; sin el filtro el
comportamiento no cambia. Cubierto por el último caso de `http.test.mjs`.

## Evidencia (comandos a ejecutar y resultado esperado)
| Comando | Resultado esperado |
|---|---|
| `curl -i http://127.0.0.1:3001/api/talleres` | 200, cupos 2, 3, 4 |
| `curl -i -X POST .../api/reservas -H "Content-Type: application/json" -d '{"workshopId":"react","seats":1}'` | 201, `Location`, `remaining: 1` |
| Reservar 2 cupos de `react` tras la anterior | 409 `Cupo insuficiente`, saldo sigue en 1 |
| POST con `"seats":"1"` | 422 `Reserva inválida`, saldo intacto |
| `OPTIONS /api/reservas` con `Origin: http://localhost:5173` | 204 + `Access-Control-Allow-Origin` |
| GET con `Origin: https://example.org` | 200 sin `Access-Control-Allow-Origin` |

Resultado de pruebas de dominio: **6/6 aprobadas** (Node 22). Pega aquí la salida
de `npm test` en tu equipo para completar la evidencia HTTP.

## Pregunta de la práctica 10: CORS vs control de acceso
`curl` devuelve 200 aunque el origen no esté autorizado porque CORS **no lo
bloquea el servidor**: la API responde igual y solo omite la cabecera
`Access-Control-Allow-Origin`. Es el **navegador** quien, al no verla, impide que
el JavaScript de esa página lea la respuesta. CORS protege al usuario dentro del
navegador; no autentica ni autoriza. Curl, Postman u otro servidor ignoran CORS.
El control de acceso real exige autenticación (quién eres) y autorización
(qué puedes hacer sobre cada recurso), validadas en el servidor.

## Persistencia: cómo la separaría
- Mantener `store.mjs` como interfaz (`list`, `detail`, `reserve`, `receipt`) y crear
  una implementación con base de datos (p. ej. PostgreSQL) que Express reciba por
  inyección en `createApp({ store })`; las rutas no cambian.
- `reserve` pasaría a ser `async` y atómico: una transacción o un
  `UPDATE talleres SET seats = seats - $n WHERE id = $id AND seats >= $n`
  (0 filas afectadas ⇒ 409), ya que la sección síncrona en memoria no protege entre
  varias réplicas.
- Las reservas se guardan en tabla propia; `receipt` consulta por id.
- Pruebas: seguir usando el store en memoria para dominio y una BD de prueba para integración.

## Qué cambiaría para desplegar con seguridad
- HTTPS (proxy inverso/TLS) y `LAB_MODES=false`.
- Autenticación y autorización por recurso; no exponer recibos sin control de acceso.
- Base de datos con transacciones; secretos en variables de entorno gestionadas.
- Rate limiting, logs controlados sin datos sensibles, validación más estricta (esquemas).
- Claves de idempotencia en `POST /reservas` para reintentos seguros tras timeout.
- `package-lock.json` versionado y `npm ci`; `npm audit` y pruebas de seguridad.
- Lista cerrada de `CORS_ORIGINS` solo con los dominios reales del frontend.

## Limitaciones de esta entrega
Las dependencias (`express`, `cors`) no pudieron instalarse en el entorno donde se
preparó el código (sin red), por lo que `http.test.mjs` no se ejecutó allí; se
verificó su sintaxis y las pruebas de dominio. Ejecuta `npm install && npm test`
localmente. Los clientes Vue/Next.js se toman del ZIP original de la guía.
