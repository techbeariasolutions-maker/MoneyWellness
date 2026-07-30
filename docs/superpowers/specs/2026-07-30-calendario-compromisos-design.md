# Diseño: Calendario y Compromisos (Tarjeta 4 — Must Have)

- **Fecha:** 2026-07-30
- **Autor:** Diego Rodríguez Álvarez
- **Rama:** `feature/calendario-compromisos`
- **Tarjeta de Trello:** Calendario y Compromisos (Must Have) — columna *To Do*

---

## 1. Objetivo

Cerrar la Tarjeta 4 de punta a punta: que el calendario de la pantalla **Compromisos** refleje
correctamente las deudas, pagos fijos y gastos planeados de cualquier mes, que el usuario pueda
**crear** los tres tipos de compromiso desde la interfaz, y que pueda **actuar** sobre ellos
(marcar un pago fijo como pagado, abonar a una deuda, ahorrar para un gasto planeado).

## 2. Estado actual del código

La pantalla `app/(tabs)/compromisos.tsx` ya existe con la UI completa de las cuatro sub-vistas
(Calendario, Deudas, Fijos, Planeados), y el store `store/useAppStore.ts` ya expone las acciones
`crearDeuda`, `crearPagoFijo`, `crearGastoPlaneado`, `registrarPagoDeuda`,
`marcarPagoFijoComoPagado` y `cargarEventosCalendario`. El esquema SQLite está completo.

Sin embargo, la funcionalidad no está conectada. Se identificaron cuatro huecos:

| # | Hueco | Evidencia |
|---|---|---|
| 1 | El calendario nunca recarga al cambiar de mes | `compromisos.tsx` no invoca `cargarEventosCalendario` en ningún punto; los eventos se cargan una única vez desde `cargarTodo()` con el mes actual |
| 2 | No existe forma de crear compromisos | Las acciones `crearDeuda`, `crearPagoFijo` y `crearGastoPlaneado` no son llamadas por ninguna pantalla |
| 3 | No existe forma de actuar sobre los compromisos | `marcarPagoFijoComoPagado` y `registrarPagoDeuda` no son llamadas por ninguna pantalla; no existe ninguna acción para abonar a un gasto planeado |
| 4 | Bug de fechas inválidas | `cargarEventosCalendario` construye la fecha como `` `${anio}-${mesStr}-${dia}` ``; un pago fijo con `dia_del_mes = 31` en febrero produce `2026-02-31`, que no es una fecha válida |

## 3. Alcance

**Dentro del alcance:**

1. Sincronización del calendario con el mes visible.
2. Corrección del bug de fechas inválidas.
3. Modales para crear deudas, pagos fijos y gastos planeados.
4. Acciones: marcar pago fijo como pagado, abonar a deuda, ahorrar a gasto planeado.
5. Generación automática de transacciones para pagos fijos y deudas.
6. Infraestructura de pruebas unitarias con Jest.

**Fuera del alcance** (permanecen en el Backlog): asistente de IA, exportación de datos,
notificaciones push, automatización bancaria.

## 4. Arquitectura

### 4.1 El mes visible como fuente de verdad

`compromisos.tsx` mantiene un estado local `mesVisible: { mes: number; anio: number }` que se
sincroniza con el store en dos momentos:

- **`onMonthChange` del `<Calendar>`** — al navegar de mes, actualiza `mesVisible` e invoca
  `cargarEventosCalendario(mes, anio)`.
- **`useFocusEffect`** — al recuperar el foco la pantalla, recarga los eventos del mes visible.

La segunda sincronización es necesaria porque el dashboard (`app/(tabs)/index.tsx`) invoca
`cargarTodo()` en su *pull-to-refresh*, y `cargarTodo()` sobrescribe `eventosCalendario` con el
mes actual. Sin el `useFocusEffect`, al volver a Compromisos el calendario mostraría un mes y los
puntos corresponderían a otro.

> **Nota de coordinación:** se verificó que `index.tsx` **no consume** `eventosCalendario`, por lo
> que recargar ese estado no afecta al Motor del Dashboard (Tarjeta 2, de Alan).

### 4.2 Corrección del bug de fechas

En `cargarEventosCalendario`, el `dia_del_mes` se acota al último día real del mes antes de
construir la cadena ISO:

```ts
// Un pago fijo de día 31 debe caer el 28 en febrero, no generar una fecha inexistente
const ultimoDia = getDaysInMonth(new Date(anio, mes - 1));
const diaReal = Math.min(pagoFijo.dia_del_mes, ultimoDia);
```

Se usa `getDaysInMonth` de `date-fns`, ya presente en `package.json` (`^4.4.0`).

### 4.3 Cambios en el store

Todos en `store/useAppStore.ts`. Al ser un archivo compartido entre los dos desarrolladores, cada
cambio lleva un comentario que explica su motivo, según indica el `HANDOVER.md`.

| Acción | Tipo | Cambio |
|---|---|---|
| `cargarEventosCalendario` | Modificación | Acotar el día del mes al último día real |
| `marcarPagoFijoComoPagado` | Modificación | Insertar la transacción del pago y guardar su id en `pagos_fijos_registro.transaccion_id` |
| `registrarPagoDeuda` | Modificación | Insertar la transacción correspondiente al abono |
| `abonarGastoPlaneado` | **Nueva** | Incrementar `monto_ahorrado`; marcar `completado = 1` al alcanzar la meta |

### 4.4 Generación automática de transacciones

Marcar un pago fijo como pagado o abonar a una deuda **genera un egreso real**. El esquema ya lo
anticipaba: `pagos_fijos_registro.transaccion_id`, `transacciones.source = 'auto_commitment'` y
`transacciones.referencia_id` existen precisamente para este flujo, pero ninguna función los
utilizaba. Sin esto, el usuario podría marcar un pago como realizado y su balance no reflejaría la
salida de dinero.

Datos requeridos para construir la transacción:

- **Pago fijo:** `categoria_id` y `cuenta_id` ya existen en la tabla, pero son opcionales. El modal
  de creación los exigirá como **obligatorios**, de modo que al marcar el pago no haya que inferir
  nada.
- **Deuda:** la tabla `deudas` no tiene cuenta ni categoría. El modal de abono pedirá la cuenta de
  origen; la categoría se resuelve a *"Otros Gastos"*, que existe en el seed por defecto.

**Excepción deliberada — los gastos planeados no generan transacción.** Ahorrar $500 para un viaje
no es un gasto: el dinero no sale del patrimonio del usuario, solo se aparta. Registrarlo como
egreso haría que el balance disminuyera por ahorrar, que es lo contrario del comportamiento que la
aplicación busca fomentar. `abonarGastoPlaneado` únicamente incrementa `monto_ahorrado`.

## 5. Componentes

Todos los archivos nuevos residen en `components/compromisos/`. Al tratarse de una carpeta nueva,
el riesgo de conflicto de merge con la Tarjeta 2 es nulo.

| Archivo | Responsabilidad |
|---|---|
| `ModalBase.tsx` | Estructura compartida: fondo oscuro, encabezado con Cancelar/Guardar y `KeyboardAvoidingView` (el teclado de iOS cubre los campos si no se contempla) |
| `ModalDeuda.tsx` | Acreedor, monto total, saldo pendiente, tasa de interés opcional, fecha límite opcional, color |
| `ModalPagoFijo.tsx` | Nombre, monto, día del mes, cuenta y categoría (obligatorias), color e icono |
| `ModalGastoPlaneado.tsx` | Nombre, monto objetivo, fecha estimada opcional, color e icono |
| `ModalAbono.tsx` | Campo único de monto, con propiedad `pedirCuenta`. Reutilizado por "abonar a deuda" (la solicita) y "ahorrar a gasto planeado" (no la solicita) |

Marcar un pago fijo como pagado **no requiere modal**: basta un `Alert.alert` de confirmación
—*"¿Registrar el pago de Netflix por $200? Se creará el egreso en tu cuenta."*—

Se descartó un modal genérico configurable por *schema*: los tres formularios de creación tienen
campos genuinamente distintos y la abstracción costaría más de lo que ahorra. `ModalAbono` sí se
comparte porque es un formulario de un solo campo con una única variante.

### 5.1 Apertura de los modales

Un botón `+` en el encabezado de la pantalla, contextual a la sub-vista activa: en *Deudas* crea
una deuda, en *Fijos* un pago fijo, en *Planeados* un gasto planeado. En la sub-vista *Calendario*
despliega un menú con las tres opciones. No se añade ningún otro elemento de interfaz.

### 5.2 Validaciones

Se ejecutan en el modal, antes de invocar al store:

- **Monto total de una deuda > 0.** Además de la validación de negocio, esto evita un bug latente:
  `cargarDeudas` calcula `1.0 - saldo_pendiente / monto_total`, que produce `NaN` si el total es
  cero.
- **Saldo pendiente** entre 0 y el monto total.
- **Día del mes** entre 1 y 31, acompañado del aviso *"Si eliges 29-31, en los meses más cortos se
  cobrará el último día"*.
- **Monto de un abono** mayor que cero y no superior al saldo pendiente.
- **Monto objetivo de un gasto planeado > 0** (mismo riesgo de división entre cero en
  `porcentaje_avance`).

## 6. Manejo de errores

Se conserva el patrón existente del store (`set({ error })`), con dos ajustes:

1. Los bloques `catch` actuales descartan la excepción original. Se añade `console.error(e)` para
   poder diagnosticar fallos en la consola de Expo.
2. Si la acción falla, **el modal no se cierra** y muestra el mensaje de error, de modo que el
   usuario no pierda los datos que capturó.

## 7. Estrategia de pruebas

### 7.1 Infraestructura

El proyecto no cuenta actualmente con ninguna infraestructura de pruebas. Se incorpora:

- `jest-expo` como preset
- `@testing-library/react-native`
- `better-sqlite3` como dependencia de desarrollo

**Sustitución de la base de datos.** `expo-sqlite` es un módulo nativo y no se ejecuta en Node, por
lo que no puede usarse en Jest. Se crea un adaptador de pruebas que envuelve `better-sqlite3`
(SQLite real, en memoria) y expone los tres métodos que el store consume: `getAllAsync`,
`getFirstAsync` y `runAsync`. `getDatabase()` se sustituye por este doble durante las pruebas, lo
que permite verificar el SQL real en lugar de un mock que simula respuestas.

### 7.2 Pruebas unitarias del store

- `cargarEventosCalendario` acota correctamente el día 31 en meses de 28, 29 y 30 días.
- `cargarEventosCalendario` devuelve únicamente los eventos del mes solicitado.
- `marcarPagoFijoComoPagado` crea la transacción y enlaza `transaccion_id`.
- `registrarPagoDeuda` descuenta el saldo, crea la transacción y liquida la deuda al llegar a cero.
- `abonarGastoPlaneado` incrementa `monto_ahorrado`, marca `completado` al alcanzar la meta y **no**
  crea ninguna transacción.

### 7.3 Verificación manual en dispositivo

Criterios de cierre de la tarjeta, a comprobar en el iPhone mediante Expo Go:

1. Un pago fijo con día 31 muestra su punto el 28 de febrero.
2. Al cambiar de mes en el calendario, los puntos se actualizan.
3. Tras ir al dashboard, hacer *pull-to-refresh* y volver a Compromisos, el calendario mantiene el
   mes correcto y sus puntos.
4. Crear una deuda con monto total 0 es rechazado por la validación.
5. Marcar un pago fijo como pagado genera el egreso en Historial y reduce el saldo de la cuenta.
6. Abonar a una deuda hasta llegar a 0 la marca como liquidada automáticamente.
7. Ahorrar para un gasto planeado incrementa la barra de progreso y **no** genera transacción.

## 8. Orden de implementación

Cada etapa deja la aplicación funcionando y verificable en el dispositivo:

1. **Infraestructura de pruebas** — Jest, adaptador de `better-sqlite3`, primera prueba en verde.
2. **Corrección del calendario** — acotado de fechas + `onMonthChange` + `useFocusEffect`.
3. **Modales de creación** — `ModalBase` y los tres formularios, uno a la vez.
4. **Acciones sobre compromisos** — `ModalAbono`, confirmación de pago fijo y generación de
   transacciones.

## 9. Riesgos y coordinación

- **`useAppStore.ts` es un archivo compartido.** Los cambios son aditivos (no se elimina ni se
  renombra nada), pero deben comunicarse a Alan antes de integrarse, ya que su tarjeta del Motor del
  Dashboard se encuentra en *Code Review*.
- **Los totales del dashboard cambiarán** una vez que los pagos fijos generen transacciones: es el
  comportamiento deseado, pero altera cifras que Alan está validando actualmente.
