# Cierre — Calendario y Compromisos (Tarjeta 4)

- **Rama:** `feature/calendario-compromisos` (sólo local, **sin push todavía**)
- **Plan:** [docs/superpowers/plans/2026-07-30-calendario-compromisos.md](plans/2026-07-30-calendario-compromisos.md)
- **Spec:** [docs/superpowers/specs/2026-07-30-calendario-compromisos-design.md](specs/2026-07-30-calendario-compromisos-design.md)
- **Estado:** **las 11 tareas completas**, cada una con revisión propia, más una revisión final de toda la rama y su oleada de arreglos. **Los 7 criterios de cierre del spec, verificados en iPhone.**

---

## 1. Estado verificado

| Comprobación | Resultado |
|---|---|
| `npm test` | **38/38 en verde**, 6 suites, salida limpia |
| `npx tsc --noEmit` | 1 error, preexistente y ajeno (ver nota) |
| `npx expo export --platform ios` | Empaqueta sin error |
| Árbol de trabajo | Limpio |
| Commits sin `Co-Authored-By` | Confirmado en los 40 commits |

> **Sobre `tsc`:** en un clon limpio da **0**. En cuanto corres `expo start` o `expo export` se genera `.expo/types/router.d.ts`, se activan las rutas tipadas y aparece 1 error en `components/ExternalLink.tsx:11` — *boilerplate* de la plantilla de Expo, ajeno a esta tarjeta, con los archivos generados en `.gitignore`.

> **El bundle web falla y no importa.** `expo-sqlite` en web necesita `wa-sqlite.wasm`, que no viene en el paquete. El proyecto es iOS exclusivamente (HANDOVER §2); el bundle de iOS está sano.

---

## 2. Lo que quedó resuelto

Los cuatro huecos que el spec identificó, cerrados:

1. **El bug de fechas.** Un pago fijo de día 31 generaba `2026-02-31` y **desaparecía del calendario** en febrero y en todos los meses de 30 días. Ahora se acota al último día real, con `fechaDelPagoFijo` como única fuente compartida por el calendario y por el fechado de las transacciones, para que no puedan desincronizarse.
2. **El calendario nunca recargaba.** Ahora sincroniza en `onMonthChange` y en `useFocusEffect`.
3. **No se podía crear ningún compromiso.** Tres modales de creación más un botón `+` contextual.
4. **Marcar un pago no movía dinero.** Ahora genera un egreso real, atómico, enlazado al registro del mes.

Además: infraestructura de pruebas donde no había ninguna — 38 pruebas contra **SQLite real** (`better-sqlite3` en memoria levantando el esquema de producción), no contra mocks.

---

## 3. Verificación en el iPhone: COMPLETA

**Los siete criterios del spec §7.3, verificados en dispositivo con Expo Go.**

1. ✅ Pago fijo de día 31 → punto el 28 en febrero 2027, el 30 en abril.
2. ✅ Los puntos se actualizan al cambiar de mes.
3. ✅ Tras *pull-to-refresh* en el dashboard, el calendario conserva mes y punto.
4. ✅ Crear una deuda con monto total 0 es rechazado, y el modal no se cierra.
5. ✅ Marcar un pago fijo genera el egreso en Historial y baja el saldo de la cuenta.
6. ✅ Abonar a una deuda hasta 0 la marca liquidada y le quita el botón "Abonar".
7. ✅ Ahorrar sube la barra y **no** genera transacción.

Además se verificaron los dos escenarios donde la revisión final encontró los bugs más graves:

- ✅ **Con el calendario en octubre**, marcar un pago fijo desde la sub-vista Fijos: la tarjeta pasa a "✓ Pagado este mes", el egreso aparece en Historial **con la fecha del mes actual**, y al volver a Calendario los puntos siguen siendo **los de octubre**. Cierra el bug Critical y la regresión que introdujo su arreglo.
- ✅ **Borrar desde Historial un egreso generado por un pago fijo**: se borra de verdad y la tarjeta vuelve a "! Pendiente". Cierra el callejón sin salida de la clave foránea.

También se comprobó que la validación rechaza un saldo pendiente mayor al monto total.

---

## 4. PENDIENTE: coordinación con Alan

Esto no es opcional — hay dos cosas que le pueden estallar en el merge:

- **`registrarPagoDeuda` cambió de firma.** Ahora exige un tercer parámetro `cuenta_id`. Ninguna pantalla la llamaba, así que el riesgo real es bajo, pero debe enterarse por aviso y no por el merge.
- **`database/db.ts` perdió ~165 líneas.** El esquema se extrajo a `database/schema.ts` para que las pruebas levanten el mismo SQL que producción. **Si la rama de Alan tocó `db.ts`** —una tabla, una categoría semilla, un PRAGMA— sus añadidos caen dentro de un bloque que aquí ya no existe. Una resolución ingenua los pierde, o reintroduce un esquema inline que **a partir de ahí diverge de `schema.ts`**: las pruebas seguirían en verde mientras el esquema del dispositivo se separa en silencio. Antes de integrar:

  ```powershell
  git log --oneline master..<rama-de-alan> -- database/db.ts
  ```

  Si sale algo, hagan el merge juntos y muevan sus añadidos a `schema.ts`.

- **Los totales del dashboard van a cambiar**, porque los pagos fijos ahora generan transacciones. Es el comportamiento deseado, pero altera cifras que él está validando en Code Review.

Todo lo que introdujo esta tarjeta lleva la marca `Tarjeta 4` en un comentario. Puede encontrarlo con `grep`.

---

## 5. PENDIENTE: los otros dos

- [ ] Mover la tarjeta a *In Progress* (o *Code Review*) en Trello — sigue en *To Do*.
- [ ] Decidir el push. Todo es local:
  ```powershell
  git push -u origin feature/calendario-compromisos
  ```

---

## 6. Deuda técnica consciente

Nada de esto bloquea el merge; la revisión final los triageó todos como diferibles. Están aquí para que no se pierdan.

| # | Qué | Por qué se dejó |
|---|---|---|
| 1 | **Los montos son `REAL` (coma flotante)** en todo el esquema | El arreglo real es aritmética de centavos enteros en toda la app; toca el esquema compartido. Los dos puntos que mueven dinero ya se defienden con `ROUND(...,2)` en SQL y `MAX(0,...)`. |
| 2 | `useGuardadoModal` lee el campo `error` **global** del store para saber si su acción falló | El arreglo limpio cambia ~6 firmas de un archivo compartido. Documentado en el código; el modo de fallo apunta al lado seguro (reporta éxito como fallo y deja el modal abierto). |
| 3 | `abonarGastoPlaneado` no valida `monto <= 0` | `ModalAbono` sí valida. Coincide con la convención del repo (`agregarTransaccion` tiene el mismo hueco). |
| 4 | Sin `accessibilityRole` / `accessibilityLabel` en los selectores nuevos | No es regresión; coincide con la postura actual de toda la app. |
| 5 | `app/(tabs)/compromisos.tsx` llegó a ~440 líneas | Candidato a partirse en un componente por sub-vista. |
| 6 | `SelectorChips` sin estado vacío | Si te quedas sin cuentas activas, "Abonar" pide una cuenta que no existe. Alcanzable vía `eliminarCuenta`, pero sin pérdida de datos. |
| 7 | Sin índice `UNIQUE(pago_fijo_id, mes, anio)` | La idempotencia hoy vive en una lectura en JS, **no en la base de datos**. Un `CREATE UNIQUE INDEX IF NOT EXISTS` sería aditivo y seguro para bases existentes. |

---

## 7. Lecciones del proceso

Cuatro de los defectos más serios de esta rama —incluido el único Critical— **estaban en el plan, no en la implementación**. El ciclo de revisión por tarea los atrapó todos. Vale la pena recordar por qué se escaparon al escribir el plan:

- El plan razonó que `cargarPagosFijos` mira el mes actual, y aun así conectó el botón "Marcar pagado" al mes del *calendario*. Dos observaciones correctas que nadie cruzó.
- El plan justificó a fondo por qué había que refrescar el calendario tras un abono, y no aplicó el mismo razonamiento a las creaciones. **Cuando un plan justifica muy bien una decisión, conviene preguntarse dónde más aplica.**
- El spec exigía enlazar `transaccion_id` y nadie consideró qué pasa al **borrar** el padre. Regla para la próxima: al crear una clave foránea, revisar quién borra.
- Las pruebas contra SQLite real salvaron la rama de errores peores. Lo que se les escapó vive **entre el store y la pantalla**: qué mes pasa la UI, qué se refresca al cerrar un modal, qué pasa al borrar. Eso sólo se ve en el teléfono — por eso los criterios 4-7 importan.

---

## 8. Registro detallado

El ledger de ejecución, con cada commit, hallazgo y decisión, está en `.superpowers/sdd/2026-07-30-calendario-compromisos/progress.md`, junto a los reportes de cada tarea y de cada revisión. Está en `.gitignore`, así que vive sólo en esta máquina. Si ya no lo necesitas:

```powershell
Remove-Item -Recurse -Force .superpowers
```
