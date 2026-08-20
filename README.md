# Evaluación de inversión — 5 preguntas financieras

Mini plataforma para decidir si una empresa puede absorber una inversión.
Seis pestañas encadenadas sobre un mismo modelo de datos: lo que capturas en una
pestaña alimenta a las demás.

| # | Pestaña | Pregunta que responde |
|---|---------|-----------------------|
| 00 | Cómo se decide | Marco: las cinco preguntas en orden |
| 01 | Caja disponible real | ¿Cuánto puedo invertir sin tocar el oxígeno de la empresa? |
| 02 | Deuda neta ajustada / EBITDA | ¿Qué tan endeudada está la empresa? |
| 03 | DSCR | ¿El efectivo alcanza para pagar la deuda? |
| 04 | Free Cash Flow | ¿Cuánto efectivo libre genera de verdad el negocio? |
| 05 | Posición post-inversión | ¿Cómo queda la empresa el día después de invertir? |

## Correr el proyecto

```bash
npm install
npm run dev
```

`npm run build` corre `tsc --noEmit` y luego la compilación de Vite.

## Archivos

- `src/App.tsx` — componente en TypeScript. Es el que usa `main.tsx`.
- `src/App.jsx` — el mismo componente en JavaScript, para proyectos sin TypeScript.
  Para usarlo: crea un `src/main.jsx` que importe `./App.jsx` y apunta `index.html` a ese archivo.
- `preview.html` — versión autocontenida de un solo archivo (React y Babel por CDN).
  Se abre con doble clic, sin instalar nada. Útil para proyectar en clase.
- Sin dependencias externas de UI: React puro, CSS en línea dentro del componente.

## Encadenamiento entre pestañas

Los valores en verde no se capturan: vienen de otra pestaña y se recalculan solos.

- **02** hereda la caja disponible de **01** (caja total − reserva mínima operativa).
- **03** calcula el flujo disponible como EBITDA (de **02**) − impuestos − aumento en
  capital de trabajo − CAPEX necesario (de **04**). Se puede sobrescribir a mano.
- **05** recalcula caja, deuda, apalancamiento y DSCR con la inversión ya hecha.

## Criterios de semáforo (editables al inicio de `App.tsx`)

- Apalancamiento: < 1.5x verde · 1.5x–2.5x amarillo · > 2.5x rojo
- DSCR: > 1.5x verde · 1.2x–1.5x amarillo · < 1.2x rojo
- Peso de la inversión sobre FCF: < 2x verde · 2x–3.5x amarillo · > 3.5x rojo
- Caja disponible: positiva verde · cero o negativa rojo

## Caso de ejemplo cargado por defecto

Cierra en verde en las cinco pestañas. Todas las cifras en millones de pesos.

| Pestaña | Campo | Valor |
|---|---|---|
| 01 | Caja y bancos | 30 |
| 01 | Gastos operativos mensuales | 4 |
| 01 | Meses de protección | 2 |
| 02 | Deuda financiera total | 30 |
| 02 | EBITDA anual | 25 |
| 03 | Pago de capital del año | 4 |
| 03 | Intereses del año | 2 |
| 03 | Impuestos | 5 |
| 03 | Aumento en capital de trabajo | 1 |
| 04 | Flujo de efectivo operativo | 19 |
| 04 | CAPEX necesario | 4 |
| 04 | Inversión propuesta | 24 |
| 05 | Porcentaje financiado con caja | 60% |
| 05 | Servicio anual de la nueva deuda | 2.9 |

Powered by AXON B2B
