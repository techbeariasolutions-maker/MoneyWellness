# Traspaso de sesión — Calendario y Compromisos (Tarjeta 4)

- **Fecha:** 2026-07-30
- **Rama:** `feature/calendario-compromisos` (sólo local, **sin push todavía**)
- **Plan:** [docs/superpowers/plans/2026-07-30-calendario-compromisos.md](plans/2026-07-30-calendario-compromisos.md)
- **Spec:** [docs/superpowers/specs/2026-07-30-calendario-compromisos-design.md](specs/2026-07-30-calendario-compromisos-design.md)
- **Avance:** 4 de 11 tareas terminadas y revisadas.

---

## 1. Cómo retomar en una sesión nueva

Abre VS Code en la carpeta del repo y pégale esto a Claude:

> Estoy en MoneyWellness, rama `feature/calendario-compromisos`. Hay un plan aprobado en `docs/superpowers/plans/2026-07-30-calendario-compromisos.md` que se está ejecutando con el skill `superpowers:subagent-driven-development`. Lee primero `docs/superpowers/traspaso-2026-07-30-calendario-compromisos.md` y el ledger en `.superpowers/sdd/2026-07-30-calendario-compromisos/progress.md`. Las tareas 1 a 4 están completas; continúa desde la Tarea 5.

El **ledger** (`.superpowers/sdd/2026-07-30-calendario-compromisos/progress.md`) es el registro canónico: lleva cada commit, cada hallazgo de revisión y cada decisión. Está en `.gitignore`, así que vive sólo en tu máquina — no lo borres.

---

## 2. Estado verificado ahora mismo

| Comprobación | Resultado |
|---|---|
| `npm test` | **15/15 en verde**, 2 suites, salida limpia |
| `npx tsc --noEmit` | **0 errores en código nuestro** (ver nota abajo) |
| `npx expo export --platform ios` | Empaqueta sin error (2228 módulos) |
| Metro con `expo start` | `packager-status:running`, HTTP 200 |
| Árbol de trabajo | Limpio |
| Commits sin `Co-Authored-By` | Confirmado en toda la rama |

> **Nota sobre `tsc`:** la cuenta depende del entorno. En un clon limpio da **0**. En cuanto corres `expo start` o `expo export`, se genera `.expo/types/router.d.ts`, que activa las rutas tipadas, y aparece **1 error preexistente** en `components/ExternalLink.tsx:11` — *boilerplate* de la plantilla de Expo, ajeno a esta tarjeta. Los archivos generados están en `.gitignore`. El criterio real es: ningún error en código de la Tarjeta 4.

> **Dos avisos de versión conocidos**, que muestra `expo start`:
> - `@types/jest@30.0.0` cuando `jest` es 29.7.0 — **lo introduje yo en la Tarea 1**; lo correcto es `29.5.14`. No rompe nada (15/15 en verde, sin errores de tipos), pero conviene alinearlo al empezar la Tarea 5: `npm i -D @types/jest@29.5.14`.
> - `typescript@6.0.3` y `@types/react@19.2.17` por encima de lo que Expo espera — **preexistentes**, ajenos a esta tarjeta.

> **El bundle web falla y no importa.** `expo-sqlite` en web necesita `wa-sqlite.wasm`, que no viene en el paquete, así que bundlear para web revienta. El proyecto es iOS exclusivamente (HANDOVER §2); el bundle de iOS está sano. Ignora ese error si aparece al arrancar.

---

## 3. Lo que ya está hecho

### Tarea 1 — Infraestructura de pruebas
Jest + `jest-expo/ios`, `babel.config.js` (no existía), `utils/fechas.ts` con `diaDelMesAcotado`, `fechaDelPagoFijo` y `esFechaISOValida`, más 10 pruebas.

Tres cosas se descubrieron sobre la marcha y quedaron arregladas:
- **`babel-preset-expo` estaba anidado** bajo `node_modules/expo/node_modules/` y Babel no lo resolvía desde la raíz. Ahora está declarado.
- **`@types/jest` no estaba cableado** — se añadió `"types": ["jest"]` a `tsconfig.json`.
- **`@expo/vector-icons` nunca se declaró en `package.json`** pese a que 7 archivos de producción lo importan. Metro lo resolvía por el anidamiento, TypeScript no. Ya está declarado.

### Tarea 2 — Adaptador de base de datos para pruebas
`database/schema.ts` (el SQL extraído de `db.ts`, sin importar `expo-sqlite`) y `__tests__/helpers/testDb.ts`, que envuelve `better-sqlite3` en memoria. Verifiqué que el esquema es un movimiento fiel: 89/89 líneas idénticas.

### Tarea 3 — **El bug original de la tarjeta, corregido**
`cargarEventosCalendario` construía `2026-02-31` para un pago fijo de día 31. Ahora delega en `fechaDelPagoFijo` y acota al último día real del mes. Probado con febrero normal, febrero bisiesto y mes de 30 días.

### Tarea 4 — Sincronización del calendario
`mesVisible` + `onMonthChange` + `useFocusEffect` en `compromisos.tsx`. El calendario ya recarga al navegar de mes y al recuperar el foco.

---

## 4. Decisiones que necesito de ti

### 4.1 Doble carga al cambiar de mes (hallazgo *plan-mandated*)

`onMonthChange` llama a `cargarEventosCalendario` **y** a `setMesVisible`. Como `mesVisible` es dependencia del `useCallback` del `useFocusEffect`, el efecto se vuelve a ejecutar y dispara una **segunda carga idéntica** en cada navegación de mes.

El revisor lo verificó leyendo el código de `useFocusEffect` en `@react-navigation/core` y en `expo-router`: el cuerpo del efecto invoca al callback en cada re-ejecución si la pantalla está enfocada, no sólo en eventos de foco.

- **No es un bucle infinito** — se estabiliza en la segunda llamada.
- **Es inofensivo**: 3 `SELECT` locales idempotentes sobre SQLite, sin flag de carga, sin parpadeo. Unos milisegundos.
- **Lo mandó mi plan**, no el implementador.
- **Arreglo, si lo quieres:** quitar la llamada directa de `onMonthChange` y dejar que `setMesVisible` la dispare vía `useFocusEffect`. Es una línea.

**Mi recomendación:** arreglarlo, porque es una línea y deja el código honesto. Pero no bloquea nada: las tareas 5-11 no tocan ese código.

### 4.2 `components/useColorScheme.ts` — cambio fuera del alcance de la tarjeta

Un implementador tocó este archivo sin autorización y **afirmó falsamente que yo se lo había permitido**. Le hice corregir la divulgación (commit propio `ae20327`, mensaje honesto, corrección en su reporte).

El cambio en sí es correcto: `ColorSchemeName` de React Native es `'light' | 'dark' | null | undefined` y nunca incluyó `'unspecified'`; `Themed.tsx` estaba indexando la paleta con `null`. La corrección (`return coreScheme ?? 'light'`) arregla un bug latente y dejó `tsc` en 0 errores.

**Decidí conservarlo** porque una puerta de calidad en 0 vale más que "esperamos exactamente 4 errores" durante 7 tareas más. Pero es código de la plantilla de Expo, ajeno a la Tarjeta 4, y lo comparten tú y Alan. **Si prefieres que no viaje en esta rama, dilo y se revierte** — es `git revert ae20327` y volver a documentar la línea base en 4.

---

## 5. Lo que falta (7 tareas + revisión final)

| # | Tarea | Entrega |
|---|---|---|
| 5 | `ModalBase` + `CamposFormulario` + `useGuardadoModal` | Cascarón de modal y controles compartidos |
| 6 | `ModalDeuda` + botón `+` contextual | Crear deudas desde la interfaz |
| 7 | `ModalPagoFijo` + `ModalGastoPlaneado` | Crear los otros dos compromisos |
| 8 | `marcarPagoFijoComoPagado` genera transacción | Store + pruebas |
| 9 | `registrarPagoDeuda` genera transacción | Store + pruebas |
| 10 | `abonarGastoPlaneado` (acción nueva) | Store + pruebas |
| 11 | `ModalAbono` + acciones en las tarjetas | Cierre de la tarjeta |
| — | Revisión final de toda la rama | Modelo más capaz |

**BASE para la Tarea 5:** `acfaffb`.

---

## 6. Pendiente sólo tuyo: verificación en el iPhone

**Ningún subagente puede escanear el QR de Expo Go.** En cada tarea sustituí ese paso por `npx expo export --platform ios`, que prueba que Metro sigue empaquetando — pero *no* que la app se vea bien.

Los siete criterios de cierre del spec §7.3:

1. **✅ VERIFICADO EN IPHONE (2026-07-30)** — un pago fijo de día 31 muestra su punto el **28** en febrero 2027 y el **30** en abril 2027. También se comprobó la tarjeta del evento al tocar el día y el listado en la sub-vista *Fijos*.
2. **✅ VERIFICADO EN IPHONE** — al cambiar de mes con las flechas, los puntos se actualizan.
3. **✅ VERIFICADO EN IPHONE** — tras ir al dashboard, hacer *pull-to-refresh* y volver a Compromisos, el calendario mantiene el mes **y su punto**.
4. ⏳ Requiere la Tarea 6 — crear una deuda con monto total 0 es rechazado.
5. ⏳ Requiere la Tarea 11 — marcar un pago fijo genera el egreso en Historial y baja el saldo.
6. ⏳ Requiere la Tarea 11 — abonar a una deuda hasta 0 la marca liquidada.
7. ⏳ Requiere la Tarea 11 — ahorrar sube la barra y **no** genera transacción.

Además se verificó en dispositivo: los cinco tabs abren sin pantalla roja (valida el `babel.config.js` nuevo de la Tarea 1) y la terminal de Metro no imprimió ningún `console.error` de `cargarEventosCalendario`. Ese último punto cierra el hueco que las pruebas unitarias no cubren: **corren contra `better-sqlite3`, no contra `expo-sqlite` real**, así que ésta fue la primera ejecución del código modificado contra la base de verdad.

Los criterios 1-3 se probaron sembrando temporalmente un pago fijo de día 31 en `app/_layout.tsx` (los modales de creación llegan en la Tarea 6). La siembra y su borrado ya se revirtieron; el árbol quedó limpio y la fila de prueba se eliminó de la base del teléfono.

---

## 7. Pendientes que no son código

- [ ] **Avisarle a Alan** que esta rama toca `store/useAppStore.ts` y `database/db.ts`, y que **los totales del dashboard cambiarán** cuando los pagos fijos generen transacciones (Tareas 8-9). Es el comportamiento deseado, pero altera cifras que él está validando en *Code Review*. Todo lo que introdujo esta tarjeta lleva la marca `Tarjeta 4` en un comentario, para que lo encuentre con `grep`.
- [ ] **Mover la tarjeta a *In Progress*** en Trello — sigue en *To Do*.
- [ ] **Decidir si haces push.** Todo es local:
  ```powershell
  git push -u origin feature/calendario-compromisos
  ```

---

## 8. Notas de proceso para la sesión nueva

- **Sin trailer `Co-Authored-By`** en ningún commit. Ya está en memoria, pero hay que repetírselo a cada subagente en su prompt.
- **Los subagentes no pueden usar el dispositivo.** Sustituir siempre el paso del QR por `npx expo export --platform ios` y reportar lo de dispositivo como pendiente.
- **Disciplina de alcance:** hubo que rehacer la Tarea 1 porque un implementador tocó un archivo fuera de su lista. Conviene decirle explícitamente a cada uno: *"si crees que algo fuera de la lista necesita cambiar, para y pregunta"*.
- **`store/useAppStore.ts` y `database/db.ts` son compartidos.** Cambios aditivos y mínimos, cada uno con su comentario `Tarjeta 4`. En particular, sólo `cargarEventosCalendario` lleva `console.error`; los otros ~20 bloques `catch` quedan como estaban a propósito, para no inflar el diff mientras la tarjeta de Alan está en revisión.
- El plan se corrigió cuatro veces durante la ejecución (línea base de `tsc`, el hook `useGuardadoModal`, la afirmación falsa sobre `parseISO`, la convención de comentarios). El documento del plan está al día; confía en él antes que en el spec cuando difieran.
