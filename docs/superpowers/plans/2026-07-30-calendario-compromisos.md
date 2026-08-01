# Calendario y Compromisos — Plan de Implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cerrar la Tarjeta 4 (Must Have): el calendario de la pantalla Compromisos refleja los compromisos de cualquier mes, el usuario puede crear deudas / pagos fijos / gastos planeados desde la interfaz, y puede actuar sobre ellos generando las transacciones correspondientes.

**Architecture:** El estado local `mesVisible` de `compromisos.tsx` es la fuente de verdad del mes cargado y se sincroniza con el store en `onMonthChange` y en `useFocusEffect`. El acotado de fechas se extrae a `utils/fechas.ts` para que el calendario y la generación de transacciones usen exactamente el mismo cálculo. El esquema SQL se extrae de `database/db.ts` a `database/schema.ts` (sin dependencias nativas) para que las pruebas de Jest levanten el esquema real sobre `better-sqlite3` en memoria. Los modales viven en `components/compromisos/`, carpeta nueva, sin riesgo de conflicto de merge con la Tarjeta 2.

**Tech Stack:** React Native 0.81.5 · Expo SDK 54 · expo-router 6 · TypeScript 6 · Zustand 5 · expo-sqlite 16 · react-native-calendars 1.1314 · date-fns 4 · Jest + jest-expo + better-sqlite3

**Spec de referencia:** [docs/superpowers/specs/2026-07-30-calendario-compromisos-design.md](../specs/2026-07-30-calendario-compromisos-design.md)

## Global Constraints

- **Idioma:** comentarios de código en **español**; mensajes de commit en **inglés** con prefijo `feat:` / `fix:` / `docs:` / `refactor:`.
- **Nomenclatura:** variables y funciones en `camelCase`; componentes en `PascalCase`; columnas de la base de datos permanecen en `snake_case` (así está el esquema).
- **Entorno:** Windows 11 + PowerShell. Todos los comandos de este plan son de PowerShell. Nunca usar sintaxis bash.
- **Plataforma objetivo:** iOS exclusivamente, probado con Expo Go en iPhone.
- **Tema:** modo oscuro forzado. Todo estilo nuevo usa `Colors`, `Spacing`, `Radius`, `Typography` y `Shadows` de [constants/Theme.ts](../../../constants/Theme.ts). Nada de colores literales fuera de las constantes de paleta declaradas en este plan.
- **Regla de arquitectura (HANDOVER.md §4):** los componentes de UI **solo** hablan con Zustand, nunca con SQLite directamente.
- **Archivos compartidos:** `store/useAppStore.ts` y `database/db.ts` los toca también Alan (Tarjeta 2, en *Code Review*). Todo cambio en ellos es **aditivo** y lleva un comentario en español que explica su motivo y contiene la marca `Tarjeta 4`, para que Alan pueda encontrar con un `grep` todo lo que llegó de esta tarjeta. Se usan las dos formas indistintamente: `// Tarjeta 4: <motivo>` cuando el comentario abre el bloque, y `<motivo>. — Tarjeta 4` cuando cierra un banner de encabezado.
- **Rama:** `feature/calendario-compromisos`. Un commit por tarea.
- **date-fns 4.4.0** ya está instalado; no agregar otra librería de fechas.
- **Sin dependencias nuevas de producción.** Todo lo que se instala en este plan va a `devDependencies`. Única excepción, justificada en la Tarea 1: declarar `@expo/vector-icons`, que el código de producción ya importa en 7 archivos pero que nadie había puesto en `package.json`.
- **Línea base de `npx tsc --noEmit`**, a partir de la Tarea 1. El repositorio arrancaba con 41 errores; la Tarea 1 los dejó en cero (ver su Paso 10 y la nota de alcance que lo acompaña). Pero la cuenta **depende del entorno**:
  - **0 errores** en un clon limpio donde nunca se corrió `expo start` ni `expo export`.
  - **1 error** en cuanto se corre cualquiera de los dos: generan `.expo/types/router.d.ts`, que activa las rutas tipadas (`"typedRoutes": true` en `app.json`), y entonces `components/ExternalLink.tsx:11` falla porque pasa un `string` donde el tipo exige una ruta conocida. Es *boilerplate* de la plantilla de Expo, ajeno a esta tarjeta, y los archivos generados están en `.gitignore`.

  El criterio de cualquier paso que verifique con `tsc` es por tanto: **ningún error en código de esta tarjeta**, y como mucho ese único error preexistente en `ExternalLink.tsx`. Comando:
  ```powershell
  npx tsc --noEmit 2>&1 | Select-String "error TS"
  ```

## Desviaciones respecto al spec

Dos puntos donde este plan se aparta a propósito del documento de diseño. Ambos son reducciones de alcance, no cambios de comportamiento.

1. **No se instala `@testing-library/react-native`** (spec §7.1). Ninguna prueba de este plan renderiza componentes: el spec §7.2 acota las pruebas unitarias al store y §7.3 deja la interfaz a verificación manual en el dispositivo. Instalar la librería y montar el entorno `jsdom` sin una sola prueba que lo use sería peso muerto. Cuando haga falta la primera prueba de componente, se agrega entonces.
2. **`console.error` sólo en las acciones que toca la Tarjeta 4** (spec §6.1), no en las 20 acciones del store. `useAppStore.ts` es un archivo compartido y la tarjeta de Alan está en *Code Review*; ampliar el diff a todo el archivo multiplicaría el riesgo de conflicto sin aportar nada a esta tarjeta. Homogeneizar el resto es un `refactor:` aparte.
3. **Se agrega el hook `useGuardadoModal`**, que el spec no contempla. El spec §5 descartó "un modal genérico configurable por *schema*" porque los tres formularios tienen **campos** genuinamente distintos — y esa decisión se respeta: cada modal declara los suyos. Lo que el hook extrae es otra cosa: el ciclo de guardado (`guardando`/`error` → limpiar el error residual del store → ejecutar → cerrar sólo si tuvo éxito), idéntico en los cuatro modales. Decisión tomada con Diego antes de empezar la ejecución.

---

## Estructura de archivos

**Se crean:**

| Archivo | Responsabilidad |
|---|---|
| `babel.config.js` | Config de Babel a nivel proyecto. Hoy no existe; Metro usa su default interno. Jest la necesita para transformar TS/TSX. |
| `jest.config.js` | Config de Jest: preset `jest-expo/ios`, entorno `node`, sólo archivos `*.test.ts(x)`. |
| `utils/fechas.ts` | Funciones puras de fecha: acotar el día del mes y validar cadenas ISO. Sin dependencias de React ni de la base de datos. |
| `utils/numeros.ts` | `parsearMonto`: convierte lo que el usuario tecleó en un número, o `NaN` si no es un monto limpio. Existe porque `parseFloat('1,500')` devuelve `1` en silencio. |
| `__tests__/utils/numeros.test.ts` | Pruebas de `parsearMonto`. |
| `database/schema.ts` | `SCHEMA_SQL`, `CATEGORIAS_DEFAULT`, `CUENTA_DEFAULT`. **Sin importar `expo-sqlite`**, para que Jest pueda usarlo en Node. |
| `__tests__/helpers/testDb.ts` | Adaptador que envuelve `better-sqlite3` y expone `getAllAsync` / `getFirstAsync` / `runAsync` con la misma forma que `expo-sqlite`. |
| `__tests__/utils/fechas.test.ts` | Pruebas de las funciones puras de fecha. |
| `__tests__/store/calendario.test.ts` | Pruebas de `cargarEventosCalendario`. |
| `__tests__/store/pagosFijos.test.ts` | Pruebas de `marcarPagoFijoComoPagado`. |
| `__tests__/store/deudas.test.ts` | Pruebas de `registrarPagoDeuda`. |
| `__tests__/store/gastosPlaneados.test.ts` | Pruebas de `abonarGastoPlaneado`. |
| `components/compromisos/ModalBase.tsx` | Cascarón compartido: overlay oscuro, hoja inferior, encabezado Cancelar/Guardar, `KeyboardAvoidingView`, banda de error. |
| `components/compromisos/CamposFormulario.tsx` | Controles reutilizados por los cuatro modales: `CampoTexto`, `SelectorChips`, `SelectorColor`, `SelectorIcono`. |
| `components/compromisos/useGuardadoModal.ts` | Hook con el andamiaje de guardado que los cuatro modales comparten: estado `guardando`/`error`, limpieza del error del store, y cierre sólo si la acción tuvo éxito. |
| `components/compromisos/ModalDeuda.tsx` | Formulario de creación de deuda. |
| `components/compromisos/ModalPagoFijo.tsx` | Formulario de creación de pago fijo. |
| `components/compromisos/ModalGastoPlaneado.tsx` | Formulario de creación de gasto planeado. |
| `components/compromisos/ModalAbono.tsx` | Formulario de un solo campo (monto) con propiedad `pedirCuenta`. |

**Se modifican:**

| Archivo | Cambio |
|---|---|
| `package.json` | `devDependencies` de pruebas + script `test` y `test:watch`. |
| `database/db.ts` | Consume `SCHEMA_SQL` / `CATEGORIAS_DEFAULT` / `CUENTA_DEFAULT` desde `database/schema.ts` en vez de tenerlos inline. |
| `store/useAppStore.ts` | Corrige `cargarEventosCalendario`; genera transacciones en `marcarPagoFijoComoPagado` y `registrarPagoDeuda`; agrega `abonarGastoPlaneado`; agrega `console.error` en los `catch` tocados. |
| `app/(tabs)/compromisos.tsx` | `mesVisible`, `onMonthChange`, `useFocusEffect`, botón `+` contextual, montaje de los cinco modales y botones de acción en las tarjetas. |

---

## Task 1: Infraestructura de Jest y utilidades de fecha

**Files:**
- Create: `babel.config.js`
- Create: `jest.config.js`
- Create: `utils/fechas.ts`
- Test: `__tests__/utils/fechas.test.ts`
- Modify: `package.json` (bloque `devDependencies` y bloque `scripts`)
- Modify: `tsconfig.json` (agregar `"types": ["jest"]` a `compilerOptions`)

**Interfaces:**
- Consumes: nada (primera tarea).
- Produces:
  - `diaDelMesAcotado(dia: number, mes: number, anio: number): number`
  - `fechaDelPagoFijo(dia: number, mes: number, anio: number): string` — devuelve `'YYYY-MM-DD'`
  - `esFechaISOValida(texto: string): boolean`
  - Comando de pruebas: `npm test`

**Contexto que necesitas saber:** `mes` es **1-12** en toda la aplicación (así lo guarda la tabla `pagos_fijos_registro` y así lo reciben las acciones del store), pero el constructor `new Date(anio, mesIndex, dia)` de JavaScript usa **0-11**. Por eso todas las conversiones restan 1. Confundir ambos es el error más fácil de cometer en esta tarea.

- [ ] **Paso 1: Instalar las dependencias de pruebas**

`babel-preset-expo` hoy queda anidado en `node_modules/expo/node_modules/` y Babel **no** lo encuentra desde la raíz del proyecto. Por eso se instala explícitamente, además de las herramientas de prueba.

```powershell
npx expo install --dev babel-preset-expo jest-expo jest
npm install --save-dev better-sqlite3 @types/better-sqlite3 @types/jest
```

Verifica que quedó hoisteado a la raíz:

```powershell
Test-Path node_modules\babel-preset-expo
```

Esperado: `True`. Si sale `False`, ejecuta `npm install babel-preset-expo --save-dev` y vuelve a verificar.

- [ ] **Paso 2: Verificar que `better-sqlite3` compiló**

`better-sqlite3` es un módulo nativo. En Windows descarga un binario precompilado; si no existe para tu versión de Node, intenta compilar y falla sin Visual Studio Build Tools.

```powershell
node -e "const D=require('better-sqlite3');const d=new D(':memory:');d.exec('CREATE TABLE t(a)');d.prepare('INSERT INTO t VALUES (?)').run(1);console.log('better-sqlite3 OK:', d.prepare('SELECT a FROM t').get());"
```

Esperado: `better-sqlite3 OK: { a: 1 }`

Si falla con un error de compilación (`node-gyp`, `MSBuild`), instala las herramientas de compilación y reintenta:

```powershell
npm install --global --production windows-build-tools
npm rebuild better-sqlite3
```

- [ ] **Paso 3: Crear `babel.config.js`**

```js
// ============================================================
// MoneyWellness — Configuración de Babel
// Metro ya usaba babel-preset-expo por defecto; este archivo lo
// declara explícitamente porque Jest lo necesita para transformar
// TypeScript y JSX. — Tarjeta 4
// ============================================================

module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
  };
};
```

- [ ] **Paso 4: Crear `jest.config.js`**

`testMatch` se restringe a `*.test.ts(x)` a propósito: el default de `jest-expo` toma **todo** lo que esté dentro de `__tests__/`, y entonces `__tests__/helpers/testDb.ts` fallaría con *"Your test suite must contain at least one test"*.

```js
// ============================================================
// MoneyWellness — Configuración de Jest
// Preset iOS porque la app es exclusivamente iOS (HANDOVER §2).
// Entorno 'node': las pruebas de este proyecto son del store, no
// renderizan componentes. — Tarjeta 4
// ============================================================

module.exports = {
  preset: 'jest-expo/ios',
  testEnvironment: 'node',
  // Sólo los archivos *.test.ts(x) son suites; el resto de __tests__/ son helpers.
  testMatch: ['**/__tests__/**/*.test.ts?(x)'],
  clearMocks: true,
};
```

- [ ] **Paso 5: Agregar los scripts a `package.json`**

Dentro del bloque `"scripts"`, después de `"web"`:

```json
    "web": "expo start --web",
    "test": "jest",
    "test:watch": "jest --watch"
```

- [ ] **Paso 6: Escribir la prueba que falla**

Crear `__tests__/utils/fechas.test.ts`:

```ts
// ============================================================
// Pruebas — utils/fechas
// El bug original: un pago fijo de día 31 producía '2026-02-31',
// una fecha que no existe. — Tarjeta 4
// ============================================================

import { diaDelMesAcotado, fechaDelPagoFijo, esFechaISOValida } from '../../utils/fechas';

describe('diaDelMesAcotado', () => {
  it('acota el día 31 al 28 en un febrero normal', () => {
    expect(diaDelMesAcotado(31, 2, 2026)).toBe(28);
  });

  it('acota el día 31 al 29 en un febrero bisiesto', () => {
    expect(diaDelMesAcotado(31, 2, 2024)).toBe(29);
  });

  it('acota el día 31 al 30 en un mes de 30 días', () => {
    expect(diaDelMesAcotado(31, 4, 2026)).toBe(30);
  });

  it('respeta el día cuando el mes sí lo tiene', () => {
    expect(diaDelMesAcotado(31, 1, 2026)).toBe(31);
    expect(diaDelMesAcotado(15, 3, 2026)).toBe(15);
  });

  it('nunca devuelve un día menor a 1', () => {
    expect(diaDelMesAcotado(0, 5, 2026)).toBe(1);
    expect(diaDelMesAcotado(-4, 5, 2026)).toBe(1);
  });
});

describe('fechaDelPagoFijo', () => {
  it('devuelve una cadena ISO con mes y día de dos dígitos', () => {
    expect(fechaDelPagoFijo(5, 3, 2026)).toBe('2026-03-05');
  });

  it('acota el día al último día real del mes', () => {
    expect(fechaDelPagoFijo(31, 2, 2026)).toBe('2026-02-28');
    expect(fechaDelPagoFijo(31, 2, 2024)).toBe('2024-02-29');
  });
});

describe('esFechaISOValida', () => {
  it('acepta una fecha real en formato YYYY-MM-DD', () => {
    expect(esFechaISOValida('2026-07-30')).toBe(true);
  });

  it('rechaza una fecha con formato incorrecto', () => {
    expect(esFechaISOValida('30/07/2026')).toBe(false);
    expect(esFechaISOValida('2026-7-3')).toBe(false);
    expect(esFechaISOValida('')).toBe(false);
  });

  it('rechaza un día que no existe en ese mes', () => {
    expect(esFechaISOValida('2026-02-31')).toBe(false);
    expect(esFechaISOValida('2026-13-01')).toBe(false);
  });
});
```

- [ ] **Paso 7: Ejecutar la prueba y confirmar que falla**

```powershell
npm test
```

Esperado: FAIL — `Cannot find module '../../utils/fechas'`.

> Si en cambio falla al *cargar el preset* (errores dentro de `jest-expo` o de `react-native`), reemplaza el contenido de `jest.config.js` por esta configuración mínima, que no depende de `jest-expo` y basta para las pruebas del store de este plan:
>
> ```js
> module.exports = {
>   testEnvironment: 'node',
>   transform: { '^.+\\.[jt]sx?$': 'babel-jest' },
>   testMatch: ['**/__tests__/**/*.test.ts?(x)'],
>   clearMocks: true,
> };
> ```

- [ ] **Paso 8: Escribir la implementación mínima**

Crear `utils/fechas.ts`:

```ts
// ============================================================
// MoneyWellness — Utilidades de fecha
// Funciones puras compartidas por el calendario y por la generación
// automática de transacciones. Al vivir aquí, ambos usan exactamente
// el mismo cálculo y no pueden desincronizarse. — Tarjeta 4
// ============================================================

import { getDaysInMonth, parseISO, isValid } from 'date-fns';

/**
 * Acota un día del mes al último día que ese mes realmente tiene.
 * Un pago fijo domiciliado el 31 se cobra el 28 en febrero.
 *
 * @param dia  Día configurado por el usuario (1-31).
 * @param mes  Mes en base 1 (1 = enero), como lo maneja toda la app.
 * @param anio Año de cuatro dígitos.
 */
export const diaDelMesAcotado = (dia: number, mes: number, anio: number): number => {
  // new Date usa meses en base 0, por eso el -1.
  const ultimoDia = getDaysInMonth(new Date(anio, mes - 1, 1));
  return Math.min(Math.max(1, Math.trunc(dia)), ultimoDia);
};

/**
 * Construye la fecha ISO (YYYY-MM-DD) en la que cae un pago fijo
 * dentro de un mes concreto, ya con el día acotado.
 */
export const fechaDelPagoFijo = (dia: number, mes: number, anio: number): string => {
  const mesStr = String(mes).padStart(2, '0');
  const diaStr = String(diaDelMesAcotado(dia, mes, anio)).padStart(2, '0');
  return `${anio}-${mesStr}-${diaStr}`;
};

/**
 * Valida que un texto sea una fecha ISO real.
 * No basta con el formato: '2026-02-31' cumple el patrón pero no existe.
 * `parseISO` devuelve Invalid Date para valores fuera de rango —no los
 * desborda al mes siguiente—, así que `isValid` basta para descartarlos.
 */
export const esFechaISOValida = (texto: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(texto)) return false;
  return isValid(parseISO(texto));
};
```

- [ ] **Paso 9: Ejecutar las pruebas y confirmar que pasan**

```powershell
npm test
```

Esperado: PASS — 3 suites de `describe`, 10 pruebas en verde.

- [ ] **Paso 10: Cablear los tipos de Jest y declarar `@expo/vector-icons`**

`npm test` pasa (Babel no comprueba tipos), pero `npx tsc --noEmit` no reconoce `describe` / `it` / `expect`. Con `moduleResolution: bundler` y sin campo `types`, TypeScript 6 no recoge los globales ambientales de `@types/jest`. Como las Tareas 2, 3, 8, 9 y 10 añaden cinco archivos de prueba más, hay que arreglarlo aquí o el error se multiplica.

En `tsconfig.json`, agrega `"types"` dentro de `compilerOptions`:

```json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "strict": true,
    "types": ["jest"],
    "paths": {
      "@/*": [
        "./*"
      ]
    }
  },
```

Aparte: el código de producción importa `@expo/vector-icons` en 7 archivos, pero **nadie lo declaró en `package.json`**. npm lo dejó anidado bajo `node_modules/expo/node_modules/`, así que Metro lo resuelve y la app funciona, pero TypeScript no lo encuentra y emite 7 errores fantasma. Las Tareas 5, 6, 7 y 11 escriben código nuevo con `Ionicons`, así que su verificación con `tsc` sería ruido inservible. Declararlo es corregir un descuido, no agregar una dependencia:

```powershell
npx expo install @expo/vector-icons
```

Verifica que el conteo de errores bajó a los 4 de la línea base:

```powershell
npx tsc --noEmit 2>&1 | Select-String "error TS"
```

Esperado: cero errores.

> **Nota de alcance — un archivo fuera de la tarjeta.** Los 4 errores restantes de `components/Themed.tsx` resultaron ser síntoma, no causa: `components/useColorScheme.ts` comparaba contra `'unspecified'`, un valor que no existe en el tipo `ColorSchemeName` de React Native (`'light' | 'dark' | null | undefined`), y devolvía `null`/`undefined`, que `Themed.tsx` luego usaba como índice. La corrección es una línea —`return coreScheme ?? 'light'`— y elimina los 4 errores de raíz.
>
> Es *boilerplate* de la plantilla de Expo, ajeno a la Tarjeta 4, y `Themed.tsx` sí se usa en producción (`app/+not-found.tsx`, `app/modal.tsx`, `app/(tabs)/two.tsx`). Antes del cambio esas pantallas indexaban la paleta con `null`; ahora caen a `'light'`. Es estrictamente una corrección de un bug latente, pero **queda registrada como trabajo fuera del alcance de la tarjeta**, no como parte del calendario y los compromisos.

- [ ] **Paso 11: Verificar que la app sigue empaquetando**

Este paso existe porque `babel.config.js` es nuevo y Metro ahora lo va a leer. Hay que confirmar que no rompió el bundle.

```powershell
npx expo start --clear
```

Escanea el QR con Expo Go y confirma que la app abre en los tabs sin pantalla roja. Después corta el servidor con `Ctrl+C`.

- [ ] **Paso 12: Commit**

```powershell
git add babel.config.js jest.config.js tsconfig.json package.json package-lock.json utils/fechas.ts __tests__/utils/fechas.test.ts
git commit -m "feat: add jest infrastructure and date utilities"
```

---

## Task 2: Adaptador de base de datos para pruebas

**Files:**
- Create: `database/schema.ts`
- Create: `__tests__/helpers/testDb.ts`
- Modify: `database/db.ts` (líneas 16-210: bloque `SCHEMA` y bloque `SEED`)
- Test: `__tests__/store/calendario.test.ts`

**Interfaces:**
- Consumes: `crearDbDePrueba` no consume nada de la Tarea 1.
- Produces:
  - `SCHEMA_SQL: string` — sólo sentencias `CREATE TABLE IF NOT EXISTS`, sin `PRAGMA`.
  - `CATEGORIAS_DEFAULT: { nombre: string; tipo: 'ingreso' | 'egreso'; icono: string; color: string }[]`
  - `CUENTA_DEFAULT: { nombre: string; tipo: 'efectivo'; saldo_inicial: number; color: string; icono: string }`
  - `crearDbDePrueba(opciones?: { conSeed?: boolean }): DbDePrueba`
  - `interface DbDePrueba` con `getAllAsync`, `getFirstAsync`, `runAsync`, `raw`, `cerrar`.

**Por qué este diseño:** `expo-sqlite` es un módulo nativo y no corre en Node, así que en las pruebas se sustituye `getDatabase()` por un doble sobre `better-sqlite3` (SQLite real, en memoria). Para que ese doble levante el **mismo** esquema que la app, el SQL se extrae a `database/schema.ts`, que no importa `expo-sqlite`. Si se dejara el SQL dentro de `db.ts` habría que duplicarlo en las pruebas y los dos se desincronizarían.

Las `PRAGMA` se quedan fuera de `SCHEMA_SQL` porque `journal_mode = WAL` no aplica a una base en memoria.

- [ ] **Paso 1: Crear `database/schema.ts`**

Copia **literalmente** las sentencias `CREATE TABLE` que hoy están en [database/db.ts:27-159](../../../database/db.ts#L27-L159) y los arreglos de seed de [database/db.ts:176-209](../../../database/db.ts#L176-L209). No cambies ninguna columna, tipo ni default.

```ts
// ============================================================
// MoneyWellness — Esquema SQL
// Extraído de db.ts para que las pruebas de Jest puedan levantar el
// MISMO esquema sobre better-sqlite3. Este archivo no debe importar
// expo-sqlite: es un módulo nativo y no corre en Node. — Tarjeta 4
// ============================================================

/** Sólo DDL. Las PRAGMA viven en db.ts porque WAL no aplica a una base en memoria. */
export const SCHEMA_SQL = `
  -- ───────────────────────────────────────────
  -- TABLA: usuario (perfil del onboarding)
  -- ───────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS usuario (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre      TEXT NOT NULL,
    moneda      TEXT NOT NULL DEFAULT 'MXN',
    objetivo    TEXT,           -- ahorrar | deudas | controlar | invertir
    rango_ingreso TEXT,         -- rango mensual seleccionado
    onboarding_completado INTEGER DEFAULT 0,
    created_at  TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- ───────────────────────────────────────────
  -- TABLA: cuentas
  -- ───────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS cuentas (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre        TEXT NOT NULL,
    tipo          TEXT NOT NULL,  -- efectivo | debito | credito
    saldo_inicial REAL NOT NULL DEFAULT 0,
    color         TEXT NOT NULL DEFAULT '#0A84FF',
    icono         TEXT NOT NULL DEFAULT 'wallet',
    activa        INTEGER NOT NULL DEFAULT 1,
    created_at    TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- ───────────────────────────────────────────
  -- TABLA: categorias
  -- ───────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS categorias (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre     TEXT NOT NULL,
    tipo       TEXT NOT NULL,   -- ingreso | egreso
    icono      TEXT NOT NULL,
    color      TEXT NOT NULL,
    es_default INTEGER DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- ───────────────────────────────────────────
  -- TABLA: transacciones (núcleo de la app)
  -- ───────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS transacciones (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    monto        REAL NOT NULL,
    tipo         TEXT NOT NULL,     -- ingreso | egreso
    cuenta_id    INTEGER NOT NULL REFERENCES cuentas(id),
    categoria_id INTEGER NOT NULL REFERENCES categorias(id),
    nota         TEXT,
    fecha        TEXT NOT NULL,     -- ISO 8601: YYYY-MM-DD
    source       TEXT NOT NULL DEFAULT 'manual',  -- manual | api_bank | auto_commitment (IA-ready)
    referencia_id INTEGER,          -- FK a deudas o pagos_fijos si aplica
    created_at   TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- ───────────────────────────────────────────
  -- TABLA: presupuestos
  -- ───────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS presupuestos (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    categoria_id INTEGER REFERENCES categorias(id), -- NULL = presupuesto total
    monto_limite REAL NOT NULL,
    mes          INTEGER NOT NULL,    -- 1-12
    anio         INTEGER NOT NULL,
    created_at   TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- ───────────────────────────────────────────
  -- TABLA: deudas
  -- ───────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS deudas (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    acreedor        TEXT NOT NULL,
    monto_total     REAL NOT NULL,
    saldo_pendiente REAL NOT NULL,
    tasa_interes    REAL DEFAULT 0,
    fecha_limite    TEXT,             -- ISO 8601
    liquidada       INTEGER DEFAULT 0,
    color           TEXT DEFAULT '#FF9F0A',
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- ───────────────────────────────────────────
  -- TABLA: pagos_fijos
  -- ───────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS pagos_fijos (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre       TEXT NOT NULL,
    monto        REAL NOT NULL,
    dia_del_mes  INTEGER NOT NULL,   -- 1-31
    categoria_id INTEGER REFERENCES categorias(id),
    cuenta_id    INTEGER REFERENCES cuentas(id),
    activo       INTEGER DEFAULT 1,
    color        TEXT DEFAULT '#5E5CE6',
    icono        TEXT DEFAULT 'repeat',
    created_at   TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- ───────────────────────────────────────────
  -- TABLA: pagos_fijos_registro (historial de pagos)
  -- ───────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS pagos_fijos_registro (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    pago_fijo_id  INTEGER NOT NULL REFERENCES pagos_fijos(id),
    mes           INTEGER NOT NULL,
    anio          INTEGER NOT NULL,
    pagado        INTEGER DEFAULT 0,
    fecha_pago    TEXT,
    transaccion_id INTEGER REFERENCES transacciones(id),
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );

  -- ───────────────────────────────────────────
  -- TABLA: gastos_planeados
  -- ───────────────────────────────────────────
  CREATE TABLE IF NOT EXISTS gastos_planeados (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    nombre          TEXT NOT NULL,
    monto_objetivo  REAL NOT NULL,
    monto_ahorrado  REAL DEFAULT 0,
    fecha_estimada  TEXT,
    completado      INTEGER DEFAULT 0,
    color           TEXT DEFAULT '#5E5CE6',
    icono           TEXT DEFAULT 'target',
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at      TEXT NOT NULL DEFAULT (datetime('now'))
  );
`;

// ─── Datos semilla ────────────────────────────────────────

export interface CategoriaSemilla {
  nombre: string;
  tipo: 'ingreso' | 'egreso';
  icono: string;
  color: string;
}

export const CATEGORIAS_DEFAULT: CategoriaSemilla[] = [
  // Egresos
  { nombre: 'Comida y Restaurantes', tipo: 'egreso', icono: 'fast-food', color: '#FF6B6B' },
  { nombre: 'Transporte', tipo: 'egreso', icono: 'car', color: '#4ECDC4' },
  { nombre: 'Entretenimiento', tipo: 'egreso', icono: 'film', color: '#A855F7' },
  { nombre: 'Salud y Farmacia', tipo: 'egreso', icono: 'heart', color: '#F43F5E' },
  { nombre: 'Supermercado', tipo: 'egreso', icono: 'cart', color: '#22C55E' },
  { nombre: 'Ropa y Accesorios', tipo: 'egreso', icono: 'shirt', color: '#EC4899' },
  { nombre: 'Educación', tipo: 'egreso', icono: 'book', color: '#3B82F6' },
  { nombre: 'Servicios (Luz, Agua)', tipo: 'egreso', icono: 'flash', color: '#F59E0B' },
  { nombre: 'Suscripciones', tipo: 'egreso', icono: 'phone-portrait', color: '#8B5CF6' },
  { nombre: 'Viajes', tipo: 'egreso', icono: 'airplane', color: '#06B6D4' },
  { nombre: 'Hogar', tipo: 'egreso', icono: 'home', color: '#D97706' },
  { nombre: 'Otros Gastos', tipo: 'egreso', icono: 'ellipsis-horizontal', color: '#6B7280' },
  // Ingresos
  { nombre: 'Salario', tipo: 'ingreso', icono: 'briefcase', color: '#30D158' },
  { nombre: 'Freelance', tipo: 'ingreso', icono: 'laptop', color: '#34D399' },
  { nombre: 'Regalo', tipo: 'ingreso', icono: 'gift', color: '#F472B6' },
  { nombre: 'Inversiones', tipo: 'ingreso', icono: 'trending-up', color: '#60A5FA' },
  { nombre: 'Otros Ingresos', tipo: 'ingreso', icono: 'add-circle', color: '#86EFAC' },
];

export const CUENTA_DEFAULT = {
  nombre: 'Efectivo',
  tipo: 'efectivo' as const,
  saldo_inicial: 0,
  color: '#30D158',
  icono: 'cash',
};

/**
 * Nombre de la categoría a la que se imputan los abonos a deudas.
 * Vive aquí para que el store y las pruebas usen la misma constante.
 */
export const CATEGORIA_OTROS_GASTOS = 'Otros Gastos';
```

- [ ] **Paso 2: Reescribir `database/db.ts` para consumir el esquema**

Reemplaza el contenido completo de [database/db.ts](../../../database/db.ts) por:

```ts
// ============================================================
// MoneyWellness — Database Layer
// Engine: expo-sqlite | Arquitectura: IA-ready desde v1.0
// ============================================================

import * as SQLite from 'expo-sqlite';
import { SCHEMA_SQL, CATEGORIAS_DEFAULT, CUENTA_DEFAULT } from './schema';

let db: SQLite.SQLiteDatabase | null = null;

export const getDatabase = async (): Promise<SQLite.SQLiteDatabase> => {
  if (db) return db;
  db = await SQLite.openDatabaseAsync('moneywellness.db');
  return db;
};

// ============================================================
// SCHEMA — Creación de tablas
// El SQL vive en ./schema.ts para que las pruebas de Jest levanten
// el mismo esquema sobre better-sqlite3. — Tarjeta 4
// ============================================================

export const initializeDatabase = async (): Promise<void> => {
  const database = await getDatabase();

  // Las PRAGMA sólo aplican a la base en disco del dispositivo.
  await database.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
  `);
  await database.execAsync(SCHEMA_SQL);

  // Insertar datos por defecto si la tabla de categorías está vacía
  await seedDefaultData(database);
};

// ============================================================
// SEED — Datos por defecto
// ============================================================

const seedDefaultData = async (database: SQLite.SQLiteDatabase): Promise<void> => {
  const result = await database.getFirstAsync<{ count: number }>(
    'SELECT COUNT(*) as count FROM categorias'
  );
  if (result && result.count > 0) return; // Ya hay datos, no insertar

  for (const cat of CATEGORIAS_DEFAULT) {
    await database.runAsync(
      `INSERT INTO categorias (nombre, tipo, icono, color, es_default) VALUES (?, ?, ?, ?, 1)`,
      [cat.nombre, cat.tipo, cat.icono, cat.color]
    );
  }

  // Cuenta de efectivo por defecto
  await database.runAsync(
    `INSERT INTO cuentas (nombre, tipo, saldo_inicial, color, icono) VALUES (?, ?, ?, ?, ?)`,
    [CUENTA_DEFAULT.nombre, CUENTA_DEFAULT.tipo, CUENTA_DEFAULT.saldo_inicial, CUENTA_DEFAULT.color, CUENTA_DEFAULT.icono]
  );
};
```

- [ ] **Paso 3: Crear el adaptador `__tests__/helpers/testDb.ts`**

```ts
// ============================================================
// Helper de pruebas — Doble de la base de datos
// expo-sqlite es un módulo nativo y no corre en Node. Este adaptador
// envuelve better-sqlite3 (SQLite real, en memoria) y expone los tres
// métodos que consume el store, con la misma forma que expo-sqlite.
// Así las pruebas verifican el SQL real, no un mock que finge respuestas.
// ============================================================

import Database from 'better-sqlite3';
import { SCHEMA_SQL, CATEGORIAS_DEFAULT, CUENTA_DEFAULT } from '../../database/schema';

export interface ResultadoRun {
  lastInsertRowId: number;
  changes: number;
}

export interface DbDePrueba {
  getAllAsync: (sql: string, params?: unknown[]) => Promise<any[]>;
  getFirstAsync: (sql: string, params?: unknown[]) => Promise<any>;
  runAsync: (sql: string, params?: unknown[]) => Promise<ResultadoRun>;
  /** Emula la transacción de expo-sqlite: confirma al terminar, revierte si algo lanza. */
  withTransactionAsync: (tarea: () => Promise<void>) => Promise<void>;
  /** Acceso directo a better-sqlite3 para preparar datos y hacer aserciones. */
  raw: Database.Database;
  cerrar: () => void;
}

/**
 * better-sqlite3 rechaza `undefined` y los booleanos como parámetros.
 * expo-sqlite los acepta, así que se normalizan aquí para que el doble
 * no sea más estricto que la implementación real.
 */
const normalizar = (params?: unknown[]): any[] =>
  (params ?? []).map(valor => {
    if (valor === undefined) return null;
    if (typeof valor === 'boolean') return valor ? 1 : 0;
    return valor;
  });

export function crearDbDePrueba(opciones: { conSeed?: boolean } = {}): DbDePrueba {
  const { conSeed = true } = opciones;

  const raw = new Database(':memory:');
  raw.pragma('foreign_keys = ON');
  raw.exec(SCHEMA_SQL);

  if (conSeed) {
    const insertarCategoria = raw.prepare(
      `INSERT INTO categorias (nombre, tipo, icono, color, es_default) VALUES (?, ?, ?, ?, 1)`
    );
    for (const cat of CATEGORIAS_DEFAULT) {
      insertarCategoria.run(cat.nombre, cat.tipo, cat.icono, cat.color);
    }
    raw.prepare(
      `INSERT INTO cuentas (nombre, tipo, saldo_inicial, color, icono) VALUES (?, ?, ?, ?, ?)`
    ).run(
      CUENTA_DEFAULT.nombre, CUENTA_DEFAULT.tipo,
      CUENTA_DEFAULT.saldo_inicial, CUENTA_DEFAULT.color, CUENTA_DEFAULT.icono
    );
  }

  return {
    getAllAsync: async (sql, params) => raw.prepare(sql).all(...normalizar(params)) as any[],
    getFirstAsync: async (sql, params) => raw.prepare(sql).get(...normalizar(params)) ?? null,
    runAsync: async (sql, params) => {
      const info = raw.prepare(sql).run(...normalizar(params));
      // better-sqlite3 usa 'lastInsertRowid' (d minúscula);
      // expo-sqlite usa 'lastInsertRowId' (I mayúscula). No confundirlos.
      return { lastInsertRowId: Number(info.lastInsertRowid), changes: info.changes };
    },
    withTransactionAsync: async (tarea) => {
      raw.exec('BEGIN');
      try {
        await tarea();
        raw.exec('COMMIT');
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      }
    },
    raw,
    cerrar: () => raw.close(),
  };
}

/** Devuelve el id de una categoría por nombre. Falla claro si no existe. */
export function idCategoria(db: DbDePrueba, nombre: string): number {
  const fila = db.raw.prepare(`SELECT id FROM categorias WHERE nombre = ?`).get(nombre) as { id: number } | undefined;
  if (!fila) throw new Error(`La categoría "${nombre}" no existe en la base de prueba`);
  return fila.id;
}

/** Devuelve el id de la primera cuenta sembrada. */
export function idPrimeraCuenta(db: DbDePrueba): number {
  const fila = db.raw.prepare(`SELECT id FROM cuentas ORDER BY id LIMIT 1`).get() as { id: number } | undefined;
  if (!fila) throw new Error('No hay ninguna cuenta en la base de prueba');
  return fila.id;
}
```

- [ ] **Paso 4: Escribir la prueba que falla**

Crear `__tests__/store/calendario.test.ts`. Fíjate en el `jest.mock` con **factory**: es obligatorio usar esa forma para que Jest nunca cargue el `database/db.ts` real y con él `expo-sqlite`.

```ts
// ============================================================
// Pruebas — store: cargarEventosCalendario
// ============================================================

import { useAppStore } from '../../store/useAppStore';
import { getDatabase } from '../../database/db';
import { crearDbDePrueba, DbDePrueba } from '../helpers/testDb';

// Factory obligatoria: evita que Jest cargue el módulo real, que importa
// expo-sqlite (módulo nativo, no ejecutable en Node).
jest.mock('../../database/db', () => ({
  getDatabase: jest.fn(),
  initializeDatabase: jest.fn(),
}));

const getDatabaseMock = getDatabase as unknown as jest.Mock;

let db: DbDePrueba;

beforeEach(() => {
  db = crearDbDePrueba();
  getDatabaseMock.mockResolvedValue(db);
  useAppStore.setState({ eventosCalendario: [], error: null });
});

afterEach(() => {
  db.cerrar();
});

describe('cargarEventosCalendario', () => {
  it('acota al 28 un pago fijo de día 31 en febrero', async () => {
    db.raw.prepare(
      `INSERT INTO pagos_fijos (nombre, monto, dia_del_mes, color) VALUES (?, ?, ?, ?)`
    ).run('Netflix', 200, 31, '#5E5CE6');

    await useAppStore.getState().cargarEventosCalendario(2, 2026);

    const eventos = useAppStore.getState().eventosCalendario;
    expect(eventos).toHaveLength(1);
    expect(eventos[0].fecha).toBe('2026-02-28');
  });

  it('acota al 29 un pago fijo de día 31 en un febrero bisiesto', async () => {
    db.raw.prepare(
      `INSERT INTO pagos_fijos (nombre, monto, dia_del_mes, color) VALUES (?, ?, ?, ?)`
    ).run('Netflix', 200, 31, '#5E5CE6');

    await useAppStore.getState().cargarEventosCalendario(2, 2024);

    expect(useAppStore.getState().eventosCalendario[0].fecha).toBe('2024-02-29');
  });

  it('acota al 30 un pago fijo de día 31 en un mes de 30 días', async () => {
    db.raw.prepare(
      `INSERT INTO pagos_fijos (nombre, monto, dia_del_mes, color) VALUES (?, ?, ?, ?)`
    ).run('Renta', 8000, 31, '#FF9F0A');

    await useAppStore.getState().cargarEventosCalendario(4, 2026);

    expect(useAppStore.getState().eventosCalendario[0].fecha).toBe('2026-04-30');
  });
});
```

- [ ] **Paso 5: Ejecutar y confirmar que falla**

```powershell
npm test -- calendario
```

Esperado: FAIL — recibido `'2026-02-31'`, esperado `'2026-02-28'`.

Si en vez de eso falla con `Cannot find module` o un error de SQL, el adaptador o el esquema están mal: arréglalo antes de continuar. La prueba tiene que fallar **por el bug de fechas**, no por infraestructura.

- [ ] **Paso 6: Commit**

```powershell
git add database/schema.ts database/db.ts __tests__/helpers/testDb.ts __tests__/store/calendario.test.ts
git commit -m "refactor: extract SQL schema and add better-sqlite3 test adapter"
```

---

## Task 3: Corregir el bug de fechas del calendario

**Files:**
- Modify: `store/useAppStore.ts:491-560` (`cargarEventosCalendario`)
- Test: `__tests__/store/calendario.test.ts` (agregar casos)

**Interfaces:**
- Consumes: `fechaDelPagoFijo` de `utils/fechas.ts` (Tarea 1); `crearDbDePrueba` de `__tests__/helpers/testDb.ts` (Tarea 2).
- Produces: `cargarEventosCalendario(mes, anio)` con fechas siempre válidas.

- [ ] **Paso 1: Agregar la prueba de aislamiento por mes**

Añade este `it` al final del `describe('cargarEventosCalendario', ...)` de `__tests__/store/calendario.test.ts`:

```ts
  it('devuelve únicamente los eventos del mes solicitado', async () => {
    db.raw.prepare(
      `INSERT INTO pagos_fijos (nombre, monto, dia_del_mes, color) VALUES (?, ?, ?, ?)`
    ).run('Spotify', 129, 10, '#5E5CE6');
    db.raw.prepare(
      `INSERT INTO deudas (acreedor, monto_total, saldo_pendiente, fecha_limite, color) VALUES (?, ?, ?, ?, ?)`
    ).run('Banco A', 5000, 5000, '2026-03-15', '#FF9F0A');
    db.raw.prepare(
      `INSERT INTO deudas (acreedor, monto_total, saldo_pendiente, fecha_limite, color) VALUES (?, ?, ?, ?, ?)`
    ).run('Banco B', 3000, 3000, '2026-05-20', '#FF9F0A');
    db.raw.prepare(
      `INSERT INTO gastos_planeados (nombre, monto_objetivo, fecha_estimada, color) VALUES (?, ?, ?, ?)`
    ).run('Viaje', 12000, '2026-03-28', '#5E5CE6');

    await useAppStore.getState().cargarEventosCalendario(3, 2026);

    const eventos = useAppStore.getState().eventosCalendario;
    // El pago fijo se repite todos los meses, así que también cae en marzo.
    expect(eventos.map(e => e.fecha).sort()).toEqual(['2026-03-10', '2026-03-15', '2026-03-28']);
    expect(eventos.some(e => e.nombre === 'Banco B')).toBe(false);
  });

  it('no incluye deudas ya liquidadas', async () => {
    db.raw.prepare(
      `INSERT INTO deudas (acreedor, monto_total, saldo_pendiente, fecha_limite, liquidada, color) VALUES (?, ?, ?, ?, 1, ?)`
    ).run('Banco Pagado', 1000, 0, '2026-03-15', '#FF9F0A');

    await useAppStore.getState().cargarEventosCalendario(3, 2026);

    expect(useAppStore.getState().eventosCalendario).toHaveLength(0);
  });
```

- [ ] **Paso 2: Ejecutar y confirmar el estado de las pruebas**

```powershell
npm test -- calendario
```

Esperado: los tres casos de acotado FALLAN; los dos casos nuevos PASAN (esa parte del SQL ya funcionaba). Esto confirma que sólo falta el fix de fechas.

- [ ] **Paso 3: Importar la utilidad en el store**

En [store/useAppStore.ts:13](../../../store/useAppStore.ts#L13), justo después del bloque de imports de `../types`, agrega:

```ts
import { fechaDelPagoFijo } from '../utils/fechas';
```

- [ ] **Paso 4: Corregir el bucle de pagos fijos**

En `cargarEventosCalendario`, reemplaza el bucle de [store/useAppStore.ts:507-518](../../../store/useAppStore.ts#L507-L518):

```ts
      for (const p of pagos) {
        const dia = String(p.dia_del_mes).padStart(2, '0');
        eventos.push({
          fecha: `${anio}-${mesStr}-${dia}`,
          tipo: 'pago_fijo',
          nombre: p.nombre,
          monto: p.monto,
          color: p.color,
          pagado: p.pagado === 1,
          id: p.id,
        });
      }
```

por:

```ts
      for (const p of pagos) {
        // Tarjeta 4: el día se acota al último día real del mes. Un pago fijo
        // domiciliado el 31 generaba antes '2026-02-31', una fecha inexistente
        // que el calendario simplemente no podía pintar.
        eventos.push({
          fecha: fechaDelPagoFijo(p.dia_del_mes, mes, anio),
          tipo: 'pago_fijo',
          nombre: p.nombre,
          monto: p.monto,
          color: p.color,
          pagado: p.pagado === 1,
          id: p.id,
        });
      }
```

- [ ] **Paso 5: Agregar el `console.error` al `catch`**

Reemplaza el `catch` de `cargarEventosCalendario` en [store/useAppStore.ts:557-559](../../../store/useAppStore.ts#L557-L559):

```ts
    } catch (e) {
      set({ error: 'Error al cargar eventos del calendario' });
    }
```

por:

```ts
    } catch (e) {
      // Tarjeta 4: sin esto la excepción original se perdía y no había forma
      // de diagnosticar el fallo en la consola de Expo.
      console.error('cargarEventosCalendario', e);
      set({ error: 'Error al cargar eventos del calendario' });
    }
```

> **Alcance deliberado:** el spec §6.1 pide `console.error` en los bloques `catch`. Este plan lo agrega **sólo a las acciones que la Tarjeta 4 toca**, no a las 20 restantes, para minimizar el diff sobre un archivo compartido mientras la tarjeta de Alan está en *Code Review* (spec §9). Homogeneizar el resto es un cambio aparte.

- [ ] **Paso 6: Ejecutar las pruebas y confirmar que pasan**

```powershell
npm test
```

Esperado: PASS — todas las suites en verde (`fechas` + `calendario`).

- [ ] **Paso 7: Commit**

```powershell
git add store/useAppStore.ts __tests__/store/calendario.test.ts
git commit -m "fix: clamp fixed payment day to last real day of month"
```

---

## Task 4: Sincronizar el calendario con el mes visible

**Files:**
- Modify: `app/(tabs)/compromisos.tsx:6-37` (imports y estado) y `:88-110` (componente `<Calendar>`)

**Interfaces:**
- Consumes: `cargarEventosCalendario(mes, anio)` del store (Tarea 3).
- Produces: estado local `mesVisible: { mes: number; anio: number }`, disponible para las tareas siguientes (el botón `+` y las acciones lo usan para saber sobre qué mes operar).

**Por qué hacen falta las dos sincronizaciones:** `onMonthChange` cubre la navegación dentro del calendario. `useFocusEffect` cubre el caso en que el usuario va al dashboard, hace *pull-to-refresh* (que llama `cargarTodo()`, el cual sobrescribe `eventosCalendario` con el mes actual) y regresa: sin él, el calendario mostraría marzo con los puntos de julio.

- [ ] **Paso 1: Actualizar los imports**

Reemplaza [app/(tabs)/compromisos.tsx:6-16](../../../app/(tabs)/compromisos.tsx#L6-L16):

```tsx
import { useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  SafeAreaView, Dimensions
} from 'react-native';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../../store/useAppStore';
import { Colors, Typography, Spacing, Radius, Shadows } from '../../constants/Theme';
```

por:

```tsx
import { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  SafeAreaView
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Calendar, LocaleConfig, DateData } from 'react-native-calendars';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../../store/useAppStore';
import { Colors, Typography, Spacing, Radius } from '../../constants/Theme';
```

> `Dimensions` y `Shadows` estaban importados sin usarse. Se eliminan de paso.
> `useFocusEffect` lo reexporta `expo-router`; no importarlo de `@react-navigation/native`.

- [ ] **Paso 2: Agregar el estado del mes visible y el efecto de foco**

Reemplaza [app/(tabs)/compromisos.tsx:33-37](../../../app/(tabs)/compromisos.tsx#L33-L37):

```tsx
export default function CompromisosScreen() {
  const [tabActual, setTabActual] = useState<TabCompromiso>('calendario');
  const [fechaSeleccionada, setFechaSeleccionada] = useState(format(new Date(), 'yyyy-MM-dd'));

  const { eventosCalendario, deudas, pagosFijos, gastosPlaneados } = useAppStore();
```

por:

```tsx
export default function CompromisosScreen() {
  const [tabActual, setTabActual] = useState<TabCompromiso>('calendario');
  const [fechaSeleccionada, setFechaSeleccionada] = useState(format(new Date(), 'yyyy-MM-dd'));

  // Mes que el usuario tiene a la vista. Es la fuente de verdad de qué eventos
  // hay que cargar; el calendario y el store se sincronizan contra este estado.
  const [mesVisible, setMesVisible] = useState(() => {
    const hoy = new Date();
    return { mes: hoy.getMonth() + 1, anio: hoy.getFullYear() };
  });

  const {
    eventosCalendario, deudas, pagosFijos, gastosPlaneados,
    cargarEventosCalendario
  } = useAppStore();

  // El pull-to-refresh del dashboard llama cargarTodo(), que sobrescribe
  // eventosCalendario con el mes ACTUAL. Al volver a esta pantalla hay que
  // recargar el mes que el usuario tenía a la vista, o los puntos no
  // corresponderían al mes que se muestra.
  useFocusEffect(
    useCallback(() => {
      cargarEventosCalendario(mesVisible.mes, mesVisible.anio);
    }, [mesVisible.mes, mesVisible.anio, cargarEventosCalendario])
  );
```

> Las acciones de Zustand tienen identidad estable entre renders (el objeto del store se construye una sola vez), así que incluir `cargarEventosCalendario` en las dependencias no provoca un bucle.

- [ ] **Paso 3: Conectar `onMonthChange` al `<Calendar>`**

En [app/(tabs)/compromisos.tsx:88-92](../../../app/(tabs)/compromisos.tsx#L88-L92), agrega la prop `onMonthChange` justo después de `onDayPress`:

```tsx
              <Calendar
                current={fechaSeleccionada}
                onDayPress={(day: DateData) => setFechaSeleccionada(day.dateString)}
                onMonthChange={(fecha: DateData) => {
                  // DateData.month ya viene en base 1, igual que el store.
                  setMesVisible({ mes: fecha.month, anio: fecha.year });
                  cargarEventosCalendario(fecha.month, fecha.year);
                }}
                markingType={'multi-dot'}
                markedDates={markedDates}
```

> El tipo del parámetro de `onDayPress` cambia de `any` a `DateData`, que es el tipo real que expone `react-native-calendars`.

- [ ] **Paso 4: Verificar que compila**

```powershell
npx tsc --noEmit
```

Esperado: cero errores.

- [ ] **Paso 5: Verificar en el dispositivo**

```powershell
npx expo start
```

Escanea el QR con Expo Go y comprueba, en este orden:

1. Abre **Compromisos** → sub-vista *Calendario*. Se ve el mes actual.
2. Toca la flecha `›` para avanzar de mes. Los puntos se actualizan al nuevo mes (si no tienes compromisos aún, este punto se re-verifica al terminar la Tarea 6; por ahora basta con que **no** haya pantalla roja y con que el mes cambie).
3. Ve a **Inicio**, haz *pull-to-refresh*, y vuelve a **Compromisos**. El calendario conserva el mes al que habías navegado.

- [ ] **Paso 6: Commit**

```powershell
git add "app/(tabs)/compromisos.tsx"
git commit -m "fix: reload calendar events on month change and screen focus"
```

---

## Task 5: Cascarón de modal y controles de formulario

**Files:**
- Create: `components/compromisos/ModalBase.tsx`
- Create: `components/compromisos/CamposFormulario.tsx`
- Create: `components/compromisos/useGuardadoModal.ts`

**Interfaces:**
- Consumes: `Colors`, `Typography`, `Spacing`, `Radius` de `constants/Theme`; `useAppStore` (sólo `limpiarError` y el estado `error`).
- Produces:
  - `<ModalBase visible titulo onCancelar onGuardar guardando? error?>{children}</ModalBase>`
  - `useGuardadoModal(onCerrar: () => void): { guardando: boolean; error: string | null; setError: (m: string | null) => void; guardar: (accion: () => Promise<void>) => Promise<boolean> }`
  - `<CampoTexto etiqueta valor onChange placeholder? keyboardType? ayuda? maxLength? autoFocus? />`
  - `interface OpcionChip { id: number; nombre: string; color: string }`
  - `<SelectorChips etiqueta opciones seleccionadoId onSeleccionar />`
  - `<SelectorColor etiqueta colorSeleccionado onSeleccionar />`
  - `<SelectorIcono etiqueta iconoSeleccionado onSeleccionar />`
  - `COLORES_COMPROMISO: string[]`, `ICONOS_COMPROMISO: string[]`

**Por qué no hay pruebas automatizadas aquí:** el spec §7 limita las pruebas unitarias al store; los componentes se verifican en el dispositivo (§7.3). Renderizar React Native en Jest exigiría `@testing-library/react-native` y un entorno jsdom, coste que el spec decidió no pagar en esta tarjeta.

- [ ] **Paso 1: Crear `components/compromisos/ModalBase.tsx`**

```tsx
// ============================================================
// MoneyWellness — ModalBase
// Cascarón compartido por los modales de Compromisos: hoja inferior
// sobre fondo oscuro, encabezado Cancelar/Guardar y banda de error.
// ============================================================

import { ReactNode } from 'react';
import {
  Modal, View, Text, TouchableOpacity, ScrollView,
  KeyboardAvoidingView, Platform, StyleSheet
} from 'react-native';
import { Colors, Typography, Spacing, Radius } from '../../constants/Theme';

interface ModalBaseProps {
  visible: boolean;
  titulo: string;
  onCancelar: () => void;
  onGuardar: () => void;
  /** Deshabilita el botón Guardar mientras la acción está en curso. */
  guardando?: boolean;
  /** Si hay error, el modal NO se cierra y lo muestra aquí. */
  error?: string | null;
  children: ReactNode;
}

export function ModalBase({
  visible, titulo, onCancelar, onGuardar, guardando = false, error = null, children,
}: ModalBaseProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancelar}>
      <View style={styles.overlay}>
        {/* El teclado de iOS tapa los campos si no se contempla aquí. */}
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.hoja}
        >
          <View style={styles.encabezado}>
            <TouchableOpacity onPress={onCancelar} hitSlop={12}>
              <Text style={styles.accionCancelar}>Cancelar</Text>
            </TouchableOpacity>

            <Text style={styles.titulo} numberOfLines={1}>{titulo}</Text>

            <TouchableOpacity onPress={onGuardar} disabled={guardando} hitSlop={12}>
              <Text style={[styles.accionGuardar, guardando && styles.accionDeshabilitada]}>
                {guardando ? 'Guardando…' : 'Guardar'}
              </Text>
            </TouchableOpacity>
          </View>

          {error ? (
            <View style={styles.bandaError}>
              <Text style={styles.textoError}>{error}</Text>
            </View>
          ) : null}

          <ScrollView
            contentContainerStyle={styles.contenido}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  hoja: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    maxHeight: '90%',
    paddingBottom: Spacing.xl,
  },
  encabezado: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.md,
    borderBottomWidth: 0.5, borderBottomColor: Colors.separator,
  },
  titulo: { ...Typography.headline, color: Colors.textPrimary, flex: 1, textAlign: 'center' },
  accionCancelar: { ...Typography.callout, color: Colors.textSecondary },
  accionGuardar: { ...Typography.callout, color: Colors.accent, fontWeight: '600' },
  accionDeshabilitada: { opacity: 0.5 },

  bandaError: {
    backgroundColor: `${Colors.expense}22`,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
  },
  textoError: { ...Typography.footnote, color: Colors.expense },

  contenido: { padding: Spacing.md, gap: Spacing.md },
});
```

- [ ] **Paso 2: Crear `components/compromisos/CamposFormulario.tsx`**

```tsx
// ============================================================
// MoneyWellness — Controles de formulario de Compromisos
// Compartidos por los cuatro modales para no repetir estilos.
// ============================================================

import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, KeyboardTypeOptions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Radius } from '../../constants/Theme';

// El tipo `string[]` es explícito a propósito. `Colors` está declarado
// `as const`, así que sin la anotación TypeScript infiere la unión de los
// literales de color; entonces `useState(COLORES_COMPROMISO[0])` en los
// modales produce un `setColor` que ya no cumple la firma
// `(color: string) => void` que espera SelectorColor.
/** Paleta ofrecida al usuario, tomada de los semánticos del tema. */
export const COLORES_COMPROMISO: string[] = [
  Colors.debt,     // naranja
  Colors.planned,  // púrpura
  Colors.accent,   // azul
  Colors.income,   // verde
  Colors.expense,  // rojo
  Colors.warning,  // amarillo
];

/** Iconos de Ionicons ofrecidos para pagos fijos y gastos planeados. */
export const ICONOS_COMPROMISO: string[] = [
  'repeat', 'card', 'home', 'phone-portrait', 'flash',
  'airplane', 'car', 'gift', 'school', 'fitness',
];

// ─── Campo de texto ───────────────────────────────────────

interface CampoTextoProps {
  etiqueta: string;
  valor: string;
  onChange: (texto: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  /** Texto auxiliar bajo el campo (avisos, formato esperado). */
  ayuda?: string;
  maxLength?: number;
  autoFocus?: boolean;
}

export function CampoTexto({
  etiqueta, valor, onChange, placeholder, keyboardType = 'default', ayuda, maxLength, autoFocus,
}: CampoTextoProps) {
  return (
    <View>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <TextInput
        style={styles.input}
        value={valor}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={Colors.textTertiary}
        keyboardType={keyboardType}
        maxLength={maxLength}
        autoFocus={autoFocus}
      />
      {ayuda ? <Text style={styles.ayuda}>{ayuda}</Text> : null}
    </View>
  );
}

// ─── Selector de chips (cuentas, categorías) ──────────────

export interface OpcionChip {
  id: number;
  nombre: string;
  color: string;
}

interface SelectorChipsProps {
  etiqueta: string;
  opciones: OpcionChip[];
  seleccionadoId: number | null;
  onSeleccionar: (id: number) => void;
}

export function SelectorChips({ etiqueta, opciones, seleccionadoId, onSeleccionar }: SelectorChipsProps) {
  return (
    <View>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filaChips}>
        {opciones.map(opcion => {
          const activo = seleccionadoId === opcion.id;
          return (
            <TouchableOpacity
              key={opcion.id}
              style={[styles.chip, activo && { borderColor: opcion.color, backgroundColor: `${opcion.color}20` }]}
              onPress={() => onSeleccionar(opcion.id)}
            >
              <Text style={[styles.chipTexto, activo && { color: opcion.color }]} numberOfLines={1}>
                {opcion.nombre}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

// ─── Selector de color ────────────────────────────────────

interface SelectorColorProps {
  etiqueta: string;
  colorSeleccionado: string;
  onSeleccionar: (color: string) => void;
}

export function SelectorColor({ etiqueta, colorSeleccionado, onSeleccionar }: SelectorColorProps) {
  return (
    <View>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <View style={styles.filaColores}>
        {COLORES_COMPROMISO.map(color => (
          <TouchableOpacity
            key={color}
            style={[
              styles.puntoColor,
              { backgroundColor: color },
              colorSeleccionado === color && styles.puntoColorActivo,
            ]}
            onPress={() => onSeleccionar(color)}
          />
        ))}
      </View>
    </View>
  );
}

// ─── Selector de icono ────────────────────────────────────

interface SelectorIconoProps {
  etiqueta: string;
  iconoSeleccionado: string;
  onSeleccionar: (icono: string) => void;
}

export function SelectorIcono({ etiqueta, iconoSeleccionado, onSeleccionar }: SelectorIconoProps) {
  return (
    <View>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filaChips}>
        {ICONOS_COMPROMISO.map(icono => {
          const activo = iconoSeleccionado === icono;
          return (
            <TouchableOpacity
              key={icono}
              style={[styles.celdaIcono, activo && styles.celdaIconoActiva]}
              onPress={() => onSeleccionar(icono)}
            >
              <Ionicons
                name={icono as any}
                size={20}
                color={activo ? Colors.accent : Colors.textSecondary}
              />
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  etiqueta: { ...Typography.footnote, color: Colors.textSecondary, marginBottom: Spacing.xs },
  input: {
    backgroundColor: Colors.surfaceTertiary, color: Colors.textPrimary,
    borderRadius: Radius.md, paddingHorizontal: Spacing.md, paddingVertical: 12,
    ...Typography.body,
  },
  ayuda: { ...Typography.caption, color: Colors.textTertiary, marginTop: Spacing.xs },

  filaChips: { gap: Spacing.sm, paddingVertical: 2 },
  chip: {
    borderRadius: Radius.full, paddingHorizontal: Spacing.md, paddingVertical: 8,
    borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.surfaceSecondary,
    maxWidth: 180,
  },
  chipTexto: { ...Typography.subhead, color: Colors.textSecondary },

  filaColores: { flexDirection: 'row', gap: Spacing.sm },
  // 44×44 es el mínimo táctil que marca la guía de interfaz de Apple.
  puntoColor: { width: 44, height: 44, borderRadius: Radius.full, borderWidth: 2, borderColor: 'transparent' },
  puntoColorActivo: { borderColor: Colors.textPrimary },

  celdaIcono: {
    width: 44, height: 44, borderRadius: Radius.md, justifyContent: 'center', alignItems: 'center',
    backgroundColor: Colors.surfaceSecondary, borderWidth: 1.5, borderColor: Colors.border,
  },
  celdaIconoActiva: { borderColor: Colors.accent, backgroundColor: `${Colors.accent}20` },
});
```

- [ ] **Paso 3: Crear `components/compromisos/useGuardadoModal.ts`**

Los cuatro modales repiten exactamente el mismo andamiaje al guardar: apagar el error anterior, marcar `guardando`, limpiar el error residual del store, ejecutar la acción, leer si el store dejó un error y cerrar sólo si no lo dejó. Los **campos** de cada formulario sí son distintos —por eso el spec §5 descartó un modal genérico por *schema*— pero este bloque no lo es, y vive aquí una sola vez.

```ts
// ============================================================
// MoneyWellness — useGuardadoModal
// Andamiaje de guardado compartido por los modales de Compromisos.
// No abstrae los campos de cada formulario (el spec §5 descartó eso
// a propósito): sólo el ciclo guardar → comprobar error → cerrar.
// ============================================================

import { useState } from 'react';
import { useAppStore } from '../../store/useAppStore';

export function useGuardadoModal(onCerrar: () => void) {
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Ejecuta la acción del store y cierra el modal sólo si tuvo éxito.
   * Si falla, el modal permanece abierto con el mensaje de error, de modo
   * que el usuario no pierda los datos que capturó (spec §6.2).
   *
   * @returns true si se guardó y el modal se cerró; false si hubo error.
   */
  const guardar = async (accion: () => Promise<void>): Promise<boolean> => {
    setError(null);
    setGuardando(true);
    try {
      // El store no borra `error` por su cuenta: un fallo previo de otra
      // acción impediría cerrar este modal aunque el guardado sí funcione.
      useAppStore.getState().limpiarError();
      await accion();
    } catch (e) {
      // Las acciones del store atrapan sus propios errores, pero este hook
      // recibe un callback arbitrario. Sin este catch, una excepción se
      // escaparía como promesa rechazada y el usuario vería un modal mudo:
      // sin mensaje, sin cierre y sin pista de qué pasó.
      console.error('useGuardadoModal', e);
      setError('No se pudo guardar. Intenta de nuevo.');
      return false;
    } finally {
      setGuardando(false);
    }

    // LIMITACIÓN CONOCIDA: el store expone un único campo `error` compartido
    // por sus ~20 acciones. Si otra fallara durante el `await` de arriba, este
    // guardado se reportaría como fallido aunque sí haya persistido. Corregirlo
    // de raíz exige que cada acción devuelva su propio resultado, lo que
    // cambiaría ~6 firmas de un archivo compartido con la Tarjeta 2 — fuera del
    // alcance de la Tarjeta 4. Con el modal bloqueando la pantalla, la ventana
    // de carrera es estrecha. Decidido con Diego el 2026-07-30.
    const errorDelStore = useAppStore.getState().error;
    if (errorDelStore) {
      setError(errorDelStore);
      return false;
    }

    onCerrar();
    return true;
  };

  return { guardando, error, setError, guardar };
}
```

- [ ] **Paso 4: Verificar que compila**

```powershell
npx tsc --noEmit
```

Esperado: cero errores. Que los componentes aún no se usen en ninguna pantalla es correcto en este punto.

- [ ] **Paso 5: Commit**

```powershell
git add components/compromisos/ModalBase.tsx components/compromisos/CamposFormulario.tsx components/compromisos/useGuardadoModal.ts
git commit -m "feat: add shared modal shell, form controls and save hook"
```

---

## Task 6: Crear deudas desde la interfaz

**Files:**
- Create: `utils/numeros.ts`
- Test: `__tests__/utils/numeros.test.ts`
- Create: `components/compromisos/ModalDeuda.tsx`
- Modify: `app/(tabs)/compromisos.tsx` (imports, estado de modales, encabezado, montaje del modal, estilos)

### Paso 0: `parsearMonto`, y por qué no basta `parseFloat`

`parseFloat` se detiene en el primer carácter que no entiende y devuelve lo que llevaba: `parseFloat('1.2.3')` da **1.2** y `parseFloat('12abc')` da **12**. Ambos son finitos y positivos, así que pasarían todas las validaciones y guardarían un monto equivocado **sin ningún aviso**.

> **Corregido tras probar en dispositivo (2026-08-01).** La justificación original de este helper hablaba de `'1,500'` y del separador de miles mexicano. Es falsa en la práctica: los campos de monto usan `keyboardType="decimal-pad"`, que en iOS **no ofrece la tecla de coma**. Lo que el usuario sí puede teclear es un punto de más — `'1.2.3'`, `'1.'`, `'.5'`, `'1..5'` — y ahí `parseFloat` devuelve un número plausible en silencio. Ése es el caso real. Las comas se siguen eliminando por si el texto llega pegado desde fuera.

Al ser una función pura, además lleva pruebas unitarias, cosa que los modales no pueden tener.

Crear `utils/numeros.ts`:

```ts
// ============================================================
// MoneyWellness — Utilidades numéricas
// Conversión de texto capturado por el usuario a montos.
// ============================================================

/**
 * Convierte lo que el usuario tecleó en un monto.
 *
 * `parseFloat` no sirve aquí: se detiene en el primer carácter que no
 * entiende y devuelve lo que llevaba acumulado, así que '1,500' se
 * convierte en 1 sin avisar. En México la coma es separador de miles,
 * de modo que se elimina antes de parsear y cualquier resto que no sea
 * un número limpio invalida la entrada.
 *
 * @returns el número, o NaN si el texto no es un monto válido.
 */
export const parsearMonto = (texto: string): number => {
  const limpio = texto.trim().replace(/,/g, '');
  if (limpio === '') return NaN;
  // Rechaza '12abc', '1.2.3', '-5', '1e5', '.', etc.
  if (!/^\d+(\.\d+)?$/.test(limpio)) return NaN;
  return Number(limpio);
};
```

Crear `__tests__/utils/numeros.test.ts`:

```ts
// ============================================================
// Pruebas — utils/numeros
// El bug original: parseFloat('1,500') devuelve 1 en silencio y se
// guardaba una deuda de $1 en vez de $1,500. — Tarjeta 4
// ============================================================

import { parsearMonto } from '../../utils/numeros';

describe('parsearMonto', () => {
  it('acepta un número simple', () => {
    expect(parsearMonto('250')).toBe(250);
    expect(parsearMonto('1500.50')).toBe(1500.5);
  });

  it('interpreta la coma como separador de miles', () => {
    expect(parsearMonto('1,500')).toBe(1500);
    expect(parsearMonto('1,500.50')).toBe(1500.5);
    expect(parsearMonto('12,345,678')).toBe(12345678);
  });

  it('ignora los espacios alrededor', () => {
    expect(parsearMonto('  250  ')).toBe(250);
  });

  it('rechaza texto con basura, donde parseFloat devolvía un número', () => {
    expect(parsearMonto('12abc')).toBeNaN();
    expect(parsearMonto('1.2.3')).toBeNaN();
    expect(parsearMonto('abc')).toBeNaN();
  });

  it('rechaza la cadena vacía y los espacios en blanco', () => {
    expect(parsearMonto('')).toBeNaN();
    expect(parsearMonto('   ')).toBeNaN();
  });

  it('rechaza negativos y notación científica', () => {
    expect(parsearMonto('-5')).toBeNaN();
    expect(parsearMonto('1e5')).toBeNaN();
  });
});
```

Los cuatro modales de este plan usan `parsearMonto` en lugar de `parseFloat`. El campo del día del mes también, porque `parseInt('12abc')` tiene el mismo defecto; la validación `Number.isInteger` posterior se encarga de rechazar un `15.5`.

**Interfaces:**
- Consumes: `ModalBase`, `CampoTexto`, `SelectorColor`, `COLORES_COMPROMISO` (Tarea 5); `crearDeuda(data: NuevaDeudaDTO)` del store; `esFechaISOValida` de `utils/fechas` (Tarea 1); `mesVisible` (Tarea 4).
- Produces:
  - `<ModalDeuda visible onCerrar />`
  - En `compromisos.tsx`: estado `modalActivo: TipoModal` con `type TipoModal = 'deuda' | 'pagoFijo' | 'gastoPlaneado' | null`, y el handler `abrirCreacion()`.

**Validaciones (spec §5.2):** acreedor no vacío; `monto_total > 0` (además de ser regla de negocio, evita el `NaN` de `1.0 - saldo_pendiente / monto_total` en `cargarDeudas`); `saldo_pendiente` entre 0 y `monto_total`; `tasa_interes` ≥ 0 si se captura; `fecha_limite` en formato ISO real si se captura.

- [ ] **Paso 1: Crear `components/compromisos/ModalDeuda.tsx`**

```tsx
// ============================================================
// MoneyWellness — ModalDeuda
// Formulario de creación de una deuda.
// ============================================================

import { useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { esFechaISOValida } from '../../utils/fechas';
import { parsearMonto } from '../../utils/numeros';
import { ModalBase } from './ModalBase';
import { useGuardadoModal } from './useGuardadoModal';
import { CampoTexto, SelectorColor, COLORES_COMPROMISO } from './CamposFormulario';

interface ModalDeudaProps {
  visible: boolean;
  onCerrar: () => void;
}

export function ModalDeuda({ visible, onCerrar }: ModalDeudaProps) {
  const crearDeuda = useAppStore(estado => estado.crearDeuda);
  const { guardando, error, setError, guardar } = useGuardadoModal(onCerrar);

  const [acreedor, setAcreedor] = useState('');
  const [montoTotal, setMontoTotal] = useState('');
  const [saldoPendiente, setSaldoPendiente] = useState('');
  const [tasaInteres, setTasaInteres] = useState('');
  const [fechaLimite, setFechaLimite] = useState('');
  const [color, setColor] = useState(COLORES_COMPROMISO[0]);

  const limpiar = () => {
    setAcreedor(''); setMontoTotal(''); setSaldoPendiente('');
    setTasaInteres(''); setFechaLimite(''); setColor(COLORES_COMPROMISO[0]);
    setError(null);
  };

  const handleCancelar = () => { limpiar(); onCerrar(); };

  const handleGuardar = async () => {
    // Las validaciones corren antes de tocar el store: si algo está mal,
    // el modal no se cierra y el usuario no pierde lo que capturó.
    const total = parsearMonto(montoTotal);
    const saldo = saldoPendiente.trim() === '' ? total : parsearMonto(saldoPendiente);
    const tasa = tasaInteres.trim() === '' ? 0 : parsearMonto(tasaInteres);

    if (!acreedor.trim()) return setError('Escribe a quién le debes');
    if (!Number.isFinite(total) || total <= 0) return setError('El monto total debe ser mayor a 0');
    if (!Number.isFinite(saldo) || saldo < 0) return setError('El saldo pendiente no puede ser negativo');
    if (saldo > total) return setError('El saldo pendiente no puede superar al monto total');
    if (!Number.isFinite(tasa) || tasa < 0) return setError('La tasa de interés no puede ser negativa');
    if (fechaLimite.trim() !== '' && !esFechaISOValida(fechaLimite.trim())) {
      return setError('La fecha límite debe tener el formato AAAA-MM-DD y existir');
    }

    // El hook se encarga de guardando/error y de cerrar sólo si tuvo éxito.
    const guardado = await guardar(() => crearDeuda({
      acreedor: acreedor.trim(),
      monto_total: total,
      saldo_pendiente: saldo,
      tasa_interes: tasa,
      fecha_limite: fechaLimite.trim() || undefined,
      color,
    }));
    if (guardado) limpiar();
  };

  return (
    <ModalBase
      visible={visible}
      titulo="Nueva deuda"
      onCancelar={handleCancelar}
      onGuardar={handleGuardar}
      guardando={guardando}
      error={error}
    >
      <CampoTexto
        etiqueta="Acreedor"
        valor={acreedor}
        onChange={setAcreedor}
        placeholder="Banco, tarjeta, un amigo…"
        maxLength={60}
        autoFocus
      />
      <CampoTexto
        etiqueta="Monto total"
        valor={montoTotal}
        onChange={setMontoTotal}
        placeholder="0"
        keyboardType="decimal-pad"
      />
      <CampoTexto
        etiqueta="Saldo pendiente"
        valor={saldoPendiente}
        onChange={setSaldoPendiente}
        placeholder="Igual al monto total si lo dejas vacío"
        keyboardType="decimal-pad"
        ayuda="Cuánto te falta por pagar hoy."
      />
      <CampoTexto
        etiqueta="Tasa de interés (opcional)"
        valor={tasaInteres}
        onChange={setTasaInteres}
        placeholder="0"
        keyboardType="decimal-pad"
        ayuda="Porcentaje anual. Déjalo vacío si no aplica."
      />
      <CampoTexto
        etiqueta="Fecha límite (opcional)"
        valor={fechaLimite}
        onChange={setFechaLimite}
        placeholder="AAAA-MM-DD"
        ayuda="Si la capturas, la deuda aparecerá ese día en el calendario."
      />
      <SelectorColor etiqueta="Color" colorSeleccionado={color} onSeleccionar={setColor} />
    </ModalBase>
  );
}
```

- [ ] **Paso 2: Agregar el estado de modales y el botón `+` en `compromisos.tsx`**

Añade al bloque de imports de [app/(tabs)/compromisos.tsx](../../../app/(tabs)/compromisos.tsx), después del import de `Theme`:

```tsx
import { ModalDeuda } from '../../components/compromisos/ModalDeuda';
```

Y en el import de `react-native`, agrega `Alert` a la lista:

```tsx
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  SafeAreaView, Alert
} from 'react-native';
```

Justo debajo de `type TabCompromiso = ...` agrega:

```tsx
type TipoModal = 'deuda' | 'pagoFijo' | 'gastoPlaneado' | null;
```

Dentro del componente, después del `useState` de `mesVisible`:

```tsx
  const [modalActivo, setModalActivo] = useState<TipoModal>(null);
```

Y después del `useFocusEffect`:

```tsx
  // El botón + es contextual: crea lo que corresponde a la sub-vista activa.
  // En Calendario no hay contexto, así que pregunta.
  const abrirCreacion = () => {
    if (tabActual === 'deudas') return setModalActivo('deuda');
    if (tabActual === 'fijos') return setModalActivo('pagoFijo');
    if (tabActual === 'planeados') return setModalActivo('gastoPlaneado');

    Alert.alert('Nuevo compromiso', '¿Qué quieres agregar?', [
      { text: 'Deuda', onPress: () => setModalActivo('deuda') },
      { text: 'Pago fijo', onPress: () => setModalActivo('pagoFijo') },
      { text: 'Gasto planeado', onPress: () => setModalActivo('gastoPlaneado') },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };
```

- [ ] **Paso 3: Renderizar el botón y el modal**

Reemplaza el encabezado de [app/(tabs)/compromisos.tsx:63-65](../../../app/(tabs)/compromisos.tsx#L63-L65):

```tsx
      <View style={styles.header}>
        <Text style={styles.titulo}>Compromisos</Text>
      </View>
```

por:

```tsx
      <View style={styles.header}>
        <Text style={styles.titulo}>Compromisos</Text>
        <TouchableOpacity style={styles.btnAgregar} onPress={abrirCreacion} activeOpacity={0.8}>
          <Ionicons name="add" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
      </View>
```

Y justo antes de la etiqueta de cierre `</SafeAreaView>` (después del `</ScrollView>`), monta el modal:

```tsx
      <ModalDeuda visible={modalActivo === 'deuda'} onCerrar={() => setModalActivo(null)} />
```

- [ ] **Paso 4: Ajustar los estilos del encabezado**

En el `StyleSheet.create` de `compromisos.tsx`, reemplaza la regla `header`:

```tsx
  header: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
```

por:

```tsx
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
  },
  btnAgregar: {
    width: 36, height: 36, borderRadius: Radius.full,
    backgroundColor: Colors.accent, justifyContent: 'center', alignItems: 'center',
  },
```

- [ ] **Paso 5: Verificar que compila**

```powershell
npx tsc --noEmit
```

Esperado: cero errores.

- [ ] **Paso 6: Verificar en el dispositivo**

```powershell
npx expo start
```

En Expo Go:

1. Compromisos → *Deudas* → toca `+`. Se abre la hoja "Nueva deuda".
2. Deja el monto total en `0` y toca Guardar. Aparece la banda roja *"El monto total debe ser mayor a 0"* y **el modal no se cierra**.
3. Captura `Banco Azteca`, monto total `5000`, saldo pendiente `5000`, fecha límite `2026-08-15`, elige un color y guarda. El modal se cierra y la deuda aparece en la lista con su barra de progreso al 0%.
4. Ve a *Calendario*, navega a agosto 2026 y confirma que hay un punto el día 15.
5. Vuelve a *Deudas* y crea otra con saldo pendiente mayor al total. Debe rechazarla.

- [ ] **Paso 7: Commit**

```powershell
git add components/compromisos/ModalDeuda.tsx "app/(tabs)/compromisos.tsx"
git commit -m "feat: add debt creation modal with contextual add button"
```

---

## Task 7: Crear pagos fijos y gastos planeados

**Files:**
- Create: `components/compromisos/ModalPagoFijo.tsx`
- Create: `components/compromisos/ModalGastoPlaneado.tsx`
- Modify: `app/(tabs)/compromisos.tsx` (imports y montaje de los dos modales)

**Interfaces:**
- Consumes: `ModalBase`, `CampoTexto`, `SelectorChips`, `OpcionChip`, `SelectorColor`, `SelectorIcono`, `COLORES_COMPROMISO`, `ICONOS_COMPROMISO` (Tarea 5); `crearPagoFijo`, `crearGastoPlaneado`, `cuentas`, `categorias` del store; `esFechaISOValida` (Tarea 1); `modalActivo` (Tarea 6).
- Produces: `<ModalPagoFijo visible onCerrar />`, `<ModalGastoPlaneado visible onCerrar />`.

**Por qué cuenta y categoría son obligatorias en el pago fijo:** al marcarlo como pagado se genera un egreso real (Tarea 8), y esa transacción necesita ambos campos. Exigirlos aquí evita tener que adivinarlos después.

- [ ] **Paso 1: Crear `components/compromisos/ModalPagoFijo.tsx`**

```tsx
// ============================================================
// MoneyWellness — ModalPagoFijo
// Formulario de creación de un pago fijo mensual.
// Cuenta y categoría son OBLIGATORIAS: al marcar el pago como
// realizado se genera un egreso real que las necesita.
// ============================================================

import { useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { parsearMonto } from '../../utils/numeros';
import { ModalBase } from './ModalBase';
import { useGuardadoModal } from './useGuardadoModal';
import {
  CampoTexto, SelectorChips, SelectorColor, SelectorIcono,
  COLORES_COMPROMISO, ICONOS_COMPROMISO, OpcionChip,
} from './CamposFormulario';

interface ModalPagoFijoProps {
  visible: boolean;
  onCerrar: () => void;
}

export function ModalPagoFijo({ visible, onCerrar }: ModalPagoFijoProps) {
  const crearPagoFijo = useAppStore(estado => estado.crearPagoFijo);
  const cuentas = useAppStore(estado => estado.cuentas);
  const categorias = useAppStore(estado => estado.categorias);
  const { guardando, error, setError, guardar } = useGuardadoModal(onCerrar);

  const [nombre, setNombre] = useState('');
  const [monto, setMonto] = useState('');
  const [diaDelMes, setDiaDelMes] = useState('');
  const [cuentaId, setCuentaId] = useState<number | null>(null);
  const [categoriaId, setCategoriaId] = useState<number | null>(null);
  const [color, setColor] = useState(COLORES_COMPROMISO[1]);
  const [icono, setIcono] = useState(ICONOS_COMPROMISO[0]);

  // Un pago fijo siempre es una salida de dinero.
  const opcionesCategoria: OpcionChip[] = categorias
    .filter(c => c.tipo === 'egreso')
    .map(c => ({ id: c.id, nombre: c.nombre, color: c.color }));

  const opcionesCuenta: OpcionChip[] = cuentas.map(c => ({ id: c.id, nombre: c.nombre, color: c.color }));

  const limpiar = () => {
    setNombre(''); setMonto(''); setDiaDelMes('');
    setCuentaId(null); setCategoriaId(null);
    setColor(COLORES_COMPROMISO[1]); setIcono(ICONOS_COMPROMISO[0]);
    setError(null);
  };

  const handleCancelar = () => { limpiar(); onCerrar(); };

  const handleGuardar = async () => {
    const montoNum = parsearMonto(monto);
    const diaNum = parsearMonto(diaDelMes);

    if (!nombre.trim()) return setError('Ponle un nombre al pago fijo');
    if (!Number.isFinite(montoNum) || montoNum <= 0) return setError('El monto debe ser mayor a 0');
    if (!Number.isInteger(diaNum) || diaNum < 1 || diaNum > 31) {
      return setError('El día del mes debe estar entre 1 y 31');
    }
    if (!cuentaId) return setError('Elige la cuenta de la que sale el dinero');
    if (!categoriaId) return setError('Elige una categoría');

    const guardado = await guardar(() => crearPagoFijo({
      nombre: nombre.trim(),
      monto: montoNum,
      dia_del_mes: diaNum,
      cuenta_id: cuentaId,
      categoria_id: categoriaId,
      color,
      icono,
    }));
    if (guardado) limpiar();
  };

  return (
    <ModalBase
      visible={visible}
      titulo="Nuevo pago fijo"
      onCancelar={handleCancelar}
      onGuardar={handleGuardar}
      guardando={guardando}
      error={error}
    >
      <CampoTexto
        etiqueta="Nombre"
        valor={nombre}
        onChange={setNombre}
        placeholder="Netflix, renta, gimnasio…"
        maxLength={60}
        autoFocus
      />
      <CampoTexto
        etiqueta="Monto mensual"
        valor={monto}
        onChange={setMonto}
        placeholder="0"
        keyboardType="decimal-pad"
      />
      <CampoTexto
        etiqueta="Día del mes"
        valor={diaDelMes}
        onChange={setDiaDelMes}
        placeholder="1 a 31"
        keyboardType="number-pad"
        maxLength={2}
        ayuda="Si eliges 29-31, en los meses más cortos se cobrará el último día."
      />
      <SelectorChips
        etiqueta="Cuenta"
        opciones={opcionesCuenta}
        seleccionadoId={cuentaId}
        onSeleccionar={setCuentaId}
      />
      <SelectorChips
        etiqueta="Categoría"
        opciones={opcionesCategoria}
        seleccionadoId={categoriaId}
        onSeleccionar={setCategoriaId}
      />
      <SelectorColor etiqueta="Color" colorSeleccionado={color} onSeleccionar={setColor} />
      <SelectorIcono etiqueta="Icono" iconoSeleccionado={icono} onSeleccionar={setIcono} />
    </ModalBase>
  );
}
```

- [ ] **Paso 2: Crear `components/compromisos/ModalGastoPlaneado.tsx`**

```tsx
// ============================================================
// MoneyWellness — ModalGastoPlaneado
// Formulario de creación de una meta de ahorro.
// ============================================================

import { useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { esFechaISOValida } from '../../utils/fechas';
import { parsearMonto } from '../../utils/numeros';
import { ModalBase } from './ModalBase';
import { useGuardadoModal } from './useGuardadoModal';
import {
  CampoTexto, SelectorColor, SelectorIcono,
  COLORES_COMPROMISO, ICONOS_COMPROMISO,
} from './CamposFormulario';

interface ModalGastoPlaneadoProps {
  visible: boolean;
  onCerrar: () => void;
}

export function ModalGastoPlaneado({ visible, onCerrar }: ModalGastoPlaneadoProps) {
  const crearGastoPlaneado = useAppStore(estado => estado.crearGastoPlaneado);
  const { guardando, error, setError, guardar } = useGuardadoModal(onCerrar);

  const [nombre, setNombre] = useState('');
  const [montoObjetivo, setMontoObjetivo] = useState('');
  const [fechaEstimada, setFechaEstimada] = useState('');
  const [color, setColor] = useState(COLORES_COMPROMISO[1]);
  const [icono, setIcono] = useState(ICONOS_COMPROMISO[5]); // airplane

  const limpiar = () => {
    setNombre(''); setMontoObjetivo(''); setFechaEstimada('');
    setColor(COLORES_COMPROMISO[1]); setIcono(ICONOS_COMPROMISO[5]);
    setError(null);
  };

  const handleCancelar = () => { limpiar(); onCerrar(); };

  const handleGuardar = async () => {
    const objetivo = parsearMonto(montoObjetivo);

    if (!nombre.trim()) return setError('Ponle un nombre a tu meta');
    // > 0 además evita el NaN de (monto_ahorrado / monto_objetivo) en cargarGastosPlaneados.
    if (!Number.isFinite(objetivo) || objetivo <= 0) return setError('El monto objetivo debe ser mayor a 0');
    if (fechaEstimada.trim() !== '' && !esFechaISOValida(fechaEstimada.trim())) {
      return setError('La fecha estimada debe tener el formato AAAA-MM-DD y existir');
    }

    const guardado = await guardar(() => crearGastoPlaneado({
      nombre: nombre.trim(),
      monto_objetivo: objetivo,
      fecha_estimada: fechaEstimada.trim() || undefined,
      color,
      icono,
    }));
    if (guardado) limpiar();
  };

  return (
    <ModalBase
      visible={visible}
      titulo="Nuevo gasto planeado"
      onCancelar={handleCancelar}
      onGuardar={handleGuardar}
      guardando={guardando}
      error={error}
    >
      <CampoTexto
        etiqueta="Nombre"
        valor={nombre}
        onChange={setNombre}
        placeholder="Viaje, laptop, curso…"
        maxLength={60}
        autoFocus
      />
      <CampoTexto
        etiqueta="Monto objetivo"
        valor={montoObjetivo}
        onChange={setMontoObjetivo}
        placeholder="0"
        keyboardType="decimal-pad"
        ayuda="Cuánto necesitas juntar en total."
      />
      <CampoTexto
        etiqueta="Fecha estimada (opcional)"
        valor={fechaEstimada}
        onChange={setFechaEstimada}
        placeholder="AAAA-MM-DD"
        ayuda="Si la capturas, la meta aparecerá ese día en el calendario."
      />
      <SelectorColor etiqueta="Color" colorSeleccionado={color} onSeleccionar={setColor} />
      <SelectorIcono etiqueta="Icono" iconoSeleccionado={icono} onSeleccionar={setIcono} />
    </ModalBase>
  );
}
```

- [ ] **Paso 3: Montar los dos modales en `compromisos.tsx`**

Agrega a los imports:

```tsx
import { ModalPagoFijo } from '../../components/compromisos/ModalPagoFijo';
import { ModalGastoPlaneado } from '../../components/compromisos/ModalGastoPlaneado';
```

Y junto al `<ModalDeuda .../>` que montaste en la Tarea 6:

```tsx
      <ModalDeuda visible={modalActivo === 'deuda'} onCerrar={() => setModalActivo(null)} />
      <ModalPagoFijo visible={modalActivo === 'pagoFijo'} onCerrar={() => setModalActivo(null)} />
      <ModalGastoPlaneado visible={modalActivo === 'gastoPlaneado'} onCerrar={() => setModalActivo(null)} />
```

- [ ] **Paso 4: Verificar que compila**

```powershell
npx tsc --noEmit
```

Esperado: cero errores.

- [ ] **Paso 5: Verificar en el dispositivo**

```powershell
npx expo start
```

En Expo Go:

1. Compromisos → *Fijos* → `+`. Captura `Netflix`, monto `219`, día `31`, elige cuenta `Efectivo` y categoría `Suscripciones`. Guarda.
2. Intenta crear otro sin elegir cuenta: debe mostrar *"Elige la cuenta de la que sale el dinero"*.
3. Ve a *Calendario* y navega a **febrero 2027**. El punto de Netflix debe aparecer el **día 28**, no dar error. Éste es el criterio de cierre 1 del spec §7.3.
4. Compromisos → *Planeados* → `+`. Captura `Viaje a Japón`, objetivo `40000`, fecha `2027-01-10`. Guarda y confirma que aparece con la barra al 0%.
5. Desde *Calendario*, toca `+`: debe aparecer el menú con las tres opciones.

- [ ] **Paso 6: Commit**

```powershell
git add components/compromisos/ModalPagoFijo.tsx components/compromisos/ModalGastoPlaneado.tsx "app/(tabs)/compromisos.tsx"
git commit -m "feat: add fixed payment and planned expense creation modals"
```

---

## Task 8: Generar la transacción al marcar un pago fijo como pagado

**Files:**
- Modify: `store/useAppStore.ts:386-408` (`marcarPagoFijoComoPagado`) y `:288` (helpers privados nuevos)
- Test: `__tests__/store/pagosFijos.test.ts`

**Interfaces:**
- Consumes: `fechaDelPagoFijo` (Tarea 1); `CATEGORIA_OTROS_GASTOS` de `database/schema` (Tarea 2); `crearDbDePrueba`, `idCategoria`, `idPrimeraCuenta` (Tarea 2).
- Produces:
  - `marcarPagoFijoComoPagado(pago_fijo_id: number, mes: number, anio: number): Promise<void>` — misma firma, ahora inserta en `transacciones` y enlaza `pagos_fijos_registro.transaccion_id`.
  - Helpers privados del módulo (no exportados): `resolverCategoriaEgreso(db)`, `resolverCuentaPorDefecto(db)`.

**Por qué existen los helpers de resolución:** el modal de la Tarea 7 exige cuenta y categoría, pero un pago fijo creado antes de este cambio puede tenerlas en `NULL`, y `transacciones.cuenta_id` / `categoria_id` son `NOT NULL`. Sin fallback, marcar un pago fijo antiguo reventaría con un error de constraint.

- [ ] **Paso 1: Escribir las pruebas que fallan**

Crear `__tests__/store/pagosFijos.test.ts`:

```ts
// ============================================================
// Pruebas — store: marcarPagoFijoComoPagado
// ============================================================

import { useAppStore } from '../../store/useAppStore';
import { getDatabase } from '../../database/db';
import { crearDbDePrueba, idCategoria, idPrimeraCuenta, DbDePrueba } from '../helpers/testDb';

jest.mock('../../database/db', () => ({
  getDatabase: jest.fn(),
  initializeDatabase: jest.fn(),
}));

const getDatabaseMock = getDatabase as unknown as jest.Mock;

let db: DbDePrueba;
let cuentaId: number;
let categoriaId: number;

/** Inserta un pago fijo y devuelve su id. */
const crearPagoFijoEnDb = (dia: number, opciones: { conCuenta?: boolean } = {}): number => {
  const { conCuenta = true } = opciones;
  const info = db.raw.prepare(
    `INSERT INTO pagos_fijos (nombre, monto, dia_del_mes, categoria_id, cuenta_id, color, icono)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run('Netflix', 219, dia,
    conCuenta ? categoriaId : null,
    conCuenta ? cuentaId : null,
    '#5E5CE6', 'repeat');
  return Number(info.lastInsertRowid);
};

beforeEach(() => {
  db = crearDbDePrueba();
  getDatabaseMock.mockResolvedValue(db);
  cuentaId = idPrimeraCuenta(db);
  categoriaId = idCategoria(db, 'Suscripciones');
  useAppStore.setState({ pagosFijos: [], transacciones: [], cuentas: [], error: null });
});

afterEach(() => {
  db.cerrar();
});

describe('marcarPagoFijoComoPagado', () => {
  it('crea la transacción de egreso y la enlaza al registro del mes', async () => {
    const pagoId = crearPagoFijoEnDb(10);

    await useAppStore.getState().marcarPagoFijoComoPagado(pagoId, 3, 2026);

    const transaccion = db.raw.prepare(`SELECT * FROM transacciones`).get() as any;
    expect(transaccion).toBeDefined();
    expect(transaccion.monto).toBe(219);
    expect(transaccion.tipo).toBe('egreso');
    expect(transaccion.source).toBe('auto_commitment');
    expect(transaccion.referencia_id).toBe(pagoId);
    expect(transaccion.cuenta_id).toBe(cuentaId);
    expect(transaccion.categoria_id).toBe(categoriaId);

    const registro = db.raw.prepare(`SELECT * FROM pagos_fijos_registro`).get() as any;
    expect(registro.pagado).toBe(1);
    expect(registro.transaccion_id).toBe(transaccion.id);
  });

  it('fecha la transacción en el día del pago dentro del mes indicado', async () => {
    const pagoId = crearPagoFijoEnDb(10);

    await useAppStore.getState().marcarPagoFijoComoPagado(pagoId, 3, 2026);

    const transaccion = db.raw.prepare(`SELECT fecha FROM transacciones`).get() as any;
    expect(transaccion.fecha).toBe('2026-03-10');
  });

  it('acota el día 31 al último día real del mes', async () => {
    const pagoId = crearPagoFijoEnDb(31);

    await useAppStore.getState().marcarPagoFijoComoPagado(pagoId, 2, 2026);

    const transaccion = db.raw.prepare(`SELECT fecha FROM transacciones`).get() as any;
    expect(transaccion.fecha).toBe('2026-02-28');
  });

  it('no duplica el egreso si el pago ya estaba marcado ese mes', async () => {
    const pagoId = crearPagoFijoEnDb(10);

    await useAppStore.getState().marcarPagoFijoComoPagado(pagoId, 3, 2026);
    await useAppStore.getState().marcarPagoFijoComoPagado(pagoId, 3, 2026);

    const total = db.raw.prepare(`SELECT COUNT(*) as n FROM transacciones`).get() as any;
    expect(total.n).toBe(1);
  });

  it('enlaza la transacción cuando ya existía un registro del mes sin pagar', async () => {
    const pagoId = crearPagoFijoEnDb(10);
    // Sin esta prueba la rama UPDATE nunca se ejecuta: las demás siempre
    // pasan por el INSERT porque no hay registro previo.
    db.raw.prepare(
      `INSERT INTO pagos_fijos_registro (pago_fijo_id, mes, anio, pagado) VALUES (?, 3, 2026, 0)`
    ).run(pagoId);

    await useAppStore.getState().marcarPagoFijoComoPagado(pagoId, 3, 2026);

    const registros = db.raw.prepare(`SELECT * FROM pagos_fijos_registro`).all() as any[];
    expect(registros).toHaveLength(1); // actualizó el existente, no creó otro
    expect(registros[0].pagado).toBe(1);

    const transaccion = db.raw.prepare(`SELECT id FROM transacciones`).get() as any;
    expect(registros[0].transaccion_id).toBe(transaccion.id);
  });

  it('no altera el registro existente al marcar dos veces', async () => {
    const pagoId = crearPagoFijoEnDb(10);

    await useAppStore.getState().marcarPagoFijoComoPagado(pagoId, 3, 2026);
    const antes = db.raw.prepare(`SELECT * FROM pagos_fijos_registro`).get() as any;

    await useAppStore.getState().marcarPagoFijoComoPagado(pagoId, 3, 2026);
    const despues = db.raw.prepare(`SELECT * FROM pagos_fijos_registro`).get() as any;

    // Contar transacciones no basta: un UPDATE con las columnas mal puestas
    // corrompería la fila sin duplicar nada.
    expect(despues).toEqual(antes);
  });

  it('usa "Otros Gastos" y la primera cuenta activa si el pago fijo no las tiene', async () => {
    const pagoId = crearPagoFijoEnDb(10, { conCuenta: false });

    await useAppStore.getState().marcarPagoFijoComoPagado(pagoId, 3, 2026);

    const transaccion = db.raw.prepare(`SELECT * FROM transacciones`).get() as any;
    expect(transaccion.categoria_id).toBe(idCategoria(db, 'Otros Gastos'));
    expect(transaccion.cuenta_id).toBe(cuentaId);
  });
});
```

- [ ] **Paso 2: Ejecutar y confirmar que fallan**

```powershell
npm test -- pagosFijos
```

Esperado: FAIL — `expect(transaccion).toBeDefined()` recibe `undefined`; no se crea ninguna transacción.

- [ ] **Paso 3: Agregar los imports y los helpers al store**

En [store/useAppStore.ts](../../../store/useAppStore.ts), después del import de `../utils/fechas` que añadiste en la Tarea 3:

```ts
import { CATEGORIA_OTROS_GASTOS } from '../database/schema';
import type { SQLiteDatabase } from 'expo-sqlite';
```

> `import type` garantiza que TypeScript borra la importación al compilar. Si fuera un import normal, Jest cargaría `expo-sqlite` y las pruebas reventarían.

Justo antes del comentario `// ─── Store ───` (línea 79), agrega:

```ts
// ─── Helpers privados ─────────────────────────────────────
// Tarjeta 4: marcar un pago fijo o abonar a una deuda genera un egreso real,
// y transacciones.cuenta_id / categoria_id son NOT NULL. Estos helpers
// resuelven un valor razonable cuando el compromiso no lo tiene guardado.

/** Subconjunto de la API de expo-sqlite que necesitan los helpers. */
type DbLectura = Pick<SQLiteDatabase, 'getFirstAsync'>;

const resolverCategoriaEgreso = async (db: DbLectura): Promise<number | null> => {
  const porNombre = await db.getFirstAsync<{ id: number }>(
    `SELECT id FROM categorias WHERE nombre = ? AND tipo = 'egreso' LIMIT 1`,
    [CATEGORIA_OTROS_GASTOS]
  );
  if (porNombre) return porNombre.id;

  // Si el usuario borró la categoría del seed, cualquier egreso sirve.
  const cualquiera = await db.getFirstAsync<{ id: number }>(
    `SELECT id FROM categorias WHERE tipo = 'egreso' ORDER BY id LIMIT 1`
  );
  return cualquiera ? cualquiera.id : null;
};

const resolverCuentaPorDefecto = async (db: DbLectura): Promise<number | null> => {
  const cuenta = await db.getFirstAsync<{ id: number }>(
    `SELECT id FROM cuentas WHERE activa = 1 ORDER BY created_at ASC, id ASC LIMIT 1`
  );
  return cuenta ? cuenta.id : null;
};
```

- [ ] **Paso 4: Reescribir `marcarPagoFijoComoPagado`**

Reemplaza el cuerpo completo de la acción en [store/useAppStore.ts:386-408](../../../store/useAppStore.ts#L386-L408) por:

```ts
  marcarPagoFijoComoPagado: async (pago_fijo_id, mes, anio) => {
    try {
      const db = await getDatabase();

      const registro = await db.getFirstAsync<{ id: number; pagado: number }>(
        `SELECT id, pagado FROM pagos_fijos_registro WHERE pago_fijo_id = ? AND mes = ? AND anio = ?`,
        [pago_fijo_id, mes, anio]
      );
      // Si ya estaba pagado no hay nada que hacer: repetirlo duplicaría el egreso.
      if (registro && registro.pagado === 1) return;

      const pago = await db.getFirstAsync<PagoFijo>(
        `SELECT * FROM pagos_fijos WHERE id = ?`, [pago_fijo_id]
      );
      if (!pago) {
        set({ error: 'El pago fijo ya no existe' });
        return;
      }

      // Tarjeta 4: marcar un pago fijo como pagado genera un egreso real. El esquema
      // ya lo anticipaba (source = 'auto_commitment', referencia_id, transaccion_id)
      // pero ninguna función lo usaba, así que el balance no reflejaba la salida.
      const cuenta_id = pago.cuenta_id ?? await resolverCuentaPorDefecto(db);
      const categoria_id = pago.categoria_id ?? await resolverCategoriaEgreso(db);
      if (!cuenta_id || !categoria_id) {
        set({ error: 'Necesitas al menos una cuenta activa y una categoría de egreso' });
        return;
      }

      // La transacción se fecha el día en que el pago cae DENTRO del mes marcado,
      // no hoy, para que caiga en el resumen del mes correcto.
      const fecha = fechaDelPagoFijo(pago.dia_del_mes, mes, anio);

      // Tarjeta 4: el egreso y el registro del mes se escriben en una sola
      // transacción. Si sólo cuajara el primero, el saldo ya habría bajado pero
      // nada constaría como pagado, y el guardo de idempotencia de arriba no
      // podría verlo: un segundo intento cobraría dos veces.
      await db.withTransactionAsync(async () => {
        const resultado = await db.runAsync(
          `INSERT INTO transacciones (monto, tipo, cuenta_id, categoria_id, nota, fecha, source, referencia_id)
           VALUES (?, 'egreso', ?, ?, ?, ?, 'auto_commitment', ?)`,
          [pago.monto, cuenta_id, categoria_id, pago.nombre, fecha, pago_fijo_id]
        );
        const transaccion_id = resultado.lastInsertRowId;

        if (registro) {
          await db.runAsync(
            `UPDATE pagos_fijos_registro
               SET pagado = 1, fecha_pago = date('now','localtime'), transaccion_id = ?
             WHERE id = ?`,
            [transaccion_id, registro.id]
          );
        } else {
          await db.runAsync(
            `INSERT INTO pagos_fijos_registro (pago_fijo_id, mes, anio, pagado, fecha_pago, transaccion_id)
             VALUES (?, ?, ?, 1, date('now','localtime'), ?)`,
            [pago_fijo_id, mes, anio, transaccion_id]
          );
        }
      });

      // El historial y el resumen siempre miran el mes actual (misma convención que
      // agregarTransaccion); el calendario, el mes sobre el que se actuó.
      const now = new Date();
      await Promise.all([
        get().cargarPagosFijos(),
        get().cargarCuentas(),
        get().cargarTransacciones(now.getMonth() + 1, now.getFullYear()),
        get().cargarResumenMes(now.getMonth() + 1, now.getFullYear()),
        get().cargarEventosCalendario(mes, anio),
      ]);
    } catch (e) {
      console.error('marcarPagoFijoComoPagado', e);
      set({ error: 'Error al marcar pago como pagado' });
    }
  },
```

> Nota sobre `date('now','localtime')`: `date('now')` a secas devuelve la fecha **UTC**. En México (UTC-6) eso significa que después de las 18:00 la fecha registrada sería la de mañana. El modificador `localtime` lo corrige.

- [ ] **Paso 5: Ejecutar las pruebas y confirmar que pasan**

```powershell
npm test
```

Esperado: PASS — todas las suites en verde.

- [ ] **Paso 6: Commit**

```powershell
git add store/useAppStore.ts __tests__/store/pagosFijos.test.ts
git commit -m "feat: generate expense transaction when marking fixed payment as paid"
```

---

## Task 9: Generar la transacción al abonar a una deuda

**Files:**
- Modify: `store/useAppStore.ts:57` (firma en `AppState`) y `:318-333` (`registrarPagoDeuda`)
- Test: `__tests__/store/deudas.test.ts`

**Interfaces:**
- Consumes: `resolverCategoriaEgreso` (Tarea 8).
- Produces: `registrarPagoDeuda(deuda_id: number, monto_pago: number, cuenta_id: number): Promise<void>` — **firma nueva**, con un tercer parámetro obligatorio. Ninguna pantalla la llamaba todavía, así que el cambio no rompe nada existente. La Tarea 11 la consume desde `ModalAbono`.

**Por qué se pide la cuenta:** la tabla `deudas` no guarda cuenta ni categoría. La cuenta la aporta el usuario en el modal de abono; la categoría se resuelve a *"Otros Gastos"* del seed.

- [ ] **Paso 1: Escribir las pruebas que fallan**

Crear `__tests__/store/deudas.test.ts`:

```ts
// ============================================================
// Pruebas — store: registrarPagoDeuda
// ============================================================

import { useAppStore } from '../../store/useAppStore';
import { getDatabase } from '../../database/db';
import { crearDbDePrueba, idCategoria, idPrimeraCuenta, DbDePrueba } from '../helpers/testDb';

jest.mock('../../database/db', () => ({
  getDatabase: jest.fn(),
  initializeDatabase: jest.fn(),
}));

const getDatabaseMock = getDatabase as unknown as jest.Mock;

let db: DbDePrueba;
let cuentaId: number;

/** Inserta una deuda de 5000 pendientes y devuelve su id. */
const crearDeudaEnDb = (saldo = 5000, total = 5000): number => {
  const info = db.raw.prepare(
    `INSERT INTO deudas (acreedor, monto_total, saldo_pendiente, color) VALUES (?, ?, ?, ?)`
  ).run('Banco Azteca', total, saldo, '#FF9F0A');
  return Number(info.lastInsertRowid);
};

beforeEach(() => {
  db = crearDbDePrueba();
  getDatabaseMock.mockResolvedValue(db);
  cuentaId = idPrimeraCuenta(db);
  useAppStore.setState({ deudas: [], transacciones: [], cuentas: [], error: null });
});

afterEach(() => {
  db.cerrar();
});

describe('registrarPagoDeuda', () => {
  it('descuenta el abono del saldo pendiente', async () => {
    const deudaId = crearDeudaEnDb();

    await useAppStore.getState().registrarPagoDeuda(deudaId, 1500, cuentaId);

    const deuda = db.raw.prepare(`SELECT * FROM deudas WHERE id = ?`).get(deudaId) as any;
    expect(deuda.saldo_pendiente).toBe(3500);
    expect(deuda.liquidada).toBe(0);
  });

  it('crea la transacción de egreso imputada a "Otros Gastos"', async () => {
    const deudaId = crearDeudaEnDb();

    await useAppStore.getState().registrarPagoDeuda(deudaId, 1500, cuentaId);

    const transaccion = db.raw.prepare(`SELECT * FROM transacciones`).get() as any;
    expect(transaccion).toBeDefined();
    expect(transaccion.monto).toBe(1500);
    expect(transaccion.tipo).toBe('egreso');
    expect(transaccion.source).toBe('auto_commitment');
    expect(transaccion.referencia_id).toBe(deudaId);
    expect(transaccion.cuenta_id).toBe(cuentaId);
    expect(transaccion.categoria_id).toBe(idCategoria(db, 'Otros Gastos'));
    expect(transaccion.nota).toBe('Abono a Banco Azteca');
  });

  it('liquida la deuda automáticamente al llegar a cero', async () => {
    const deudaId = crearDeudaEnDb();

    await useAppStore.getState().registrarPagoDeuda(deudaId, 5000, cuentaId);

    const deuda = db.raw.prepare(`SELECT * FROM deudas WHERE id = ?`).get(deudaId) as any;
    expect(deuda.saldo_pendiente).toBe(0);
    expect(deuda.liquidada).toBe(1);
  });

  it('no deja el saldo en negativo si el abono excede lo pendiente', async () => {
    const deudaId = crearDeudaEnDb();

    await useAppStore.getState().registrarPagoDeuda(deudaId, 9000, cuentaId);

    const deuda = db.raw.prepare(`SELECT * FROM deudas WHERE id = ?`).get(deudaId) as any;
    expect(deuda.saldo_pendiente).toBe(0);
    expect(deuda.liquidada).toBe(1);
  });

  it('liquida la deuda aunque los abonos dejen un residuo de coma flotante', async () => {
    const deudaId = crearDeudaEnDb(999.99, 999.99);

    await useAppStore.getState().registrarPagoDeuda(deudaId, 333.33, cuentaId);
    await useAppStore.getState().registrarPagoDeuda(deudaId, 333.33, cuentaId);
    await useAppStore.getState().registrarPagoDeuda(deudaId, 333.33, cuentaId);

    const deuda = db.raw.prepare(`SELECT * FROM deudas WHERE id = ?`).get(deudaId) as any;
    expect(deuda.saldo_pendiente).toBe(0);
    expect(deuda.liquidada).toBe(1);
  });
});
```

- [ ] **Paso 2: Ejecutar y confirmar que fallan**

```powershell
npm test -- deudas
```

Esperado: FAIL — TypeScript se queja de que `registrarPagoDeuda` espera 2 argumentos y recibe 3, y la prueba de la transacción recibe `undefined`.

- [ ] **Paso 3: Actualizar la firma en la interfaz `AppState`**

En [store/useAppStore.ts:57](../../../store/useAppStore.ts#L57), reemplaza:

```ts
  registrarPagoDeuda: (deuda_id: number, monto_pago: number) => Promise<void>;
```

por:

```ts
  // Tarjeta 4: la cuenta es nueva y obligatoria — el abono genera un egreso real
  // y la tabla `deudas` no guarda de qué cuenta sale el dinero.
  registrarPagoDeuda: (deuda_id: number, monto_pago: number, cuenta_id: number) => Promise<void>;
```

- [ ] **Paso 4: Reescribir `registrarPagoDeuda`**

Reemplaza el cuerpo completo de la acción en [store/useAppStore.ts:318-333](../../../store/useAppStore.ts#L318-L333) por:

```ts
  registrarPagoDeuda: async (deuda_id, monto_pago, cuenta_id) => {
    try {
      const db = await getDatabase();

      const deuda = await db.getFirstAsync<Deuda>(`SELECT * FROM deudas WHERE id = ?`, [deuda_id]);
      if (!deuda) {
        set({ error: 'La deuda ya no existe' });
        return;
      }

      // Tarjeta 4: abonar a una deuda es una salida de dinero real. La tabla
      // `deudas` no tiene categoría, así que se imputa a "Otros Gastos" del seed.
      const categoria_id = await resolverCategoriaEgreso(db);
      if (!categoria_id) {
        set({ error: 'No hay ninguna categoría de egreso disponible' });
        return;
      }

      // Tarjeta 4: el egreso y el descuento del saldo van en una sola
      // transacción. Si sólo cuajara el primero, al usuario le habría salido el
      // dinero de la cuenta sin que la deuda bajara ni un peso.
      await db.withTransactionAsync(async () => {
        await db.runAsync(
          `INSERT INTO transacciones (monto, tipo, cuenta_id, categoria_id, nota, fecha, source, referencia_id)
           VALUES (?, 'egreso', ?, ?, ?, date('now','localtime'), 'auto_commitment', ?)`,
          [monto_pago, cuenta_id, categoria_id, `Abono a ${deuda.acreedor}`, deuda_id]
        );

        // ROUND a 2 decimales: sin él, tres abonos de 333.33 sobre 999.99 dejan un
        // residuo de coma flotante (~1e-13) y la deuda nunca se marcaría liquidada.
        await db.runAsync(
          `UPDATE deudas
              SET saldo_pendiente = MAX(0, ROUND(saldo_pendiente - ?, 2)),
                  updated_at = datetime('now')
            WHERE id = ?`,
          [monto_pago, deuda_id]
        );

        const actualizada = await db.getFirstAsync<Deuda>(`SELECT * FROM deudas WHERE id = ?`, [deuda_id]);
        if (actualizada && actualizada.saldo_pendiente <= 0) {
          await db.runAsync(`UPDATE deudas SET liquidada = 1 WHERE id = ?`, [deuda_id]);
        }
      });

      const now = new Date();
      await Promise.all([
        get().cargarDeudas(),
        get().cargarCuentas(),
        get().cargarTransacciones(now.getMonth() + 1, now.getFullYear()),
        get().cargarResumenMes(now.getMonth() + 1, now.getFullYear()),
      ]);
    } catch (e) {
      console.error('registrarPagoDeuda', e);
      set({ error: 'Error al registrar pago de deuda' });
    }
  },
```

- [ ] **Paso 5: Ejecutar las pruebas y confirmar que pasan**

```powershell
npm test
```

Esperado: PASS — todas las suites en verde.

- [ ] **Paso 6: Commit**

```powershell
git add store/useAppStore.ts __tests__/store/deudas.test.ts
git commit -m "feat: generate expense transaction when paying down a debt"
```

---

## Task 10: Ahorrar para un gasto planeado

**Files:**
- Modify: `store/useAppStore.ts:67` (declaración en `AppState`) y `:437` (acción nueva tras `crearGastoPlaneado`)
- Test: `__tests__/store/gastosPlaneados.test.ts`

**Interfaces:**
- Consumes: `crearDbDePrueba` (Tarea 2).
- Produces: `abonarGastoPlaneado(gasto_id: number, monto: number): Promise<void>`.

**Excepción deliberada del spec (§4.4):** ahorrar **no** genera transacción. Apartar $500 para un viaje no es un gasto: el dinero no sale del patrimonio del usuario. Registrarlo como egreso haría que el balance bajara por ahorrar, justo lo contrario de lo que la app quiere fomentar. La prueba de abajo blinda esa regla.

- [ ] **Paso 1: Escribir las pruebas que fallan**

Crear `__tests__/store/gastosPlaneados.test.ts`:

```ts
// ============================================================
// Pruebas — store: abonarGastoPlaneado
// ============================================================

import { useAppStore } from '../../store/useAppStore';
import { getDatabase } from '../../database/db';
import { crearDbDePrueba, DbDePrueba } from '../helpers/testDb';

jest.mock('../../database/db', () => ({
  getDatabase: jest.fn(),
  initializeDatabase: jest.fn(),
}));

const getDatabaseMock = getDatabase as unknown as jest.Mock;

let db: DbDePrueba;

/** Inserta una meta de ahorro y devuelve su id. */
const crearGastoEnDb = (objetivo = 10000, ahorrado = 0): number => {
  const info = db.raw.prepare(
    `INSERT INTO gastos_planeados (nombre, monto_objetivo, monto_ahorrado, color, icono)
     VALUES (?, ?, ?, ?, ?)`
  ).run('Viaje a Japón', objetivo, ahorrado, '#5E5CE6', 'airplane');
  return Number(info.lastInsertRowid);
};

beforeEach(() => {
  db = crearDbDePrueba();
  getDatabaseMock.mockResolvedValue(db);
  useAppStore.setState({ gastosPlaneados: [], transacciones: [], error: null });
});

afterEach(() => {
  db.cerrar();
});

describe('abonarGastoPlaneado', () => {
  it('incrementa el monto ahorrado', async () => {
    const gastoId = crearGastoEnDb();

    await useAppStore.getState().abonarGastoPlaneado(gastoId, 2500);

    const gasto = db.raw.prepare(`SELECT * FROM gastos_planeados WHERE id = ?`).get(gastoId) as any;
    expect(gasto.monto_ahorrado).toBe(2500);
    expect(gasto.completado).toBe(0);
  });

  it('marca la meta como completada al alcanzar el objetivo', async () => {
    const gastoId = crearGastoEnDb(10000, 8000);

    await useAppStore.getState().abonarGastoPlaneado(gastoId, 2000);

    const gasto = db.raw.prepare(`SELECT * FROM gastos_planeados WHERE id = ?`).get(gastoId) as any;
    expect(gasto.monto_ahorrado).toBe(10000);
    expect(gasto.completado).toBe(1);
  });

  it('no permite ahorrar por encima del objetivo', async () => {
    const gastoId = crearGastoEnDb(10000, 9500);

    await useAppStore.getState().abonarGastoPlaneado(gastoId, 3000);

    const gasto = db.raw.prepare(`SELECT * FROM gastos_planeados WHERE id = ?`).get(gastoId) as any;
    // Se acota al objetivo: si no, porcentaje_avance pasaría de 100 y la
    // barra de progreso se dibujaría con width: '125%'.
    expect(gasto.monto_ahorrado).toBe(10000);
    expect(gasto.completado).toBe(1);
  });

  it('NO crea ninguna transacción — ahorrar no es gastar', async () => {
    const gastoId = crearGastoEnDb();

    await useAppStore.getState().abonarGastoPlaneado(gastoId, 2500);

    const total = db.raw.prepare(`SELECT COUNT(*) as n FROM transacciones`).get() as any;
    expect(total.n).toBe(0);
  });
});
```

- [ ] **Paso 2: Ejecutar y confirmar que fallan**

```powershell
npm test -- gastosPlaneados
```

Esperado: FAIL — `abonarGastoPlaneado is not a function`.

- [ ] **Paso 3: Declarar la acción en la interfaz `AppState`**

En [store/useAppStore.ts:65-67](../../../store/useAppStore.ts#L65-L67), reemplaza:

```ts
  // ── Acciones: Gastos Planeados ──
  cargarGastosPlaneados: () => Promise<void>;
  crearGastoPlaneado: (data: NuevoGastoPlaneadoDTO) => Promise<void>;
```

por:

```ts
  // ── Acciones: Gastos Planeados ──
  cargarGastosPlaneados: () => Promise<void>;
  crearGastoPlaneado: (data: NuevoGastoPlaneadoDTO) => Promise<void>;
  // Tarjeta 4: apartar dinero para una meta. NO genera transacción.
  abonarGastoPlaneado: (gasto_id: number, monto: number) => Promise<void>;
```

- [ ] **Paso 4: Implementar la acción**

En [store/useAppStore.ts](../../../store/useAppStore.ts), justo después del cierre de `crearGastoPlaneado` (línea 437) y antes del comentario `// ── Reportes ──`, agrega:

```ts
  abonarGastoPlaneado: async (gasto_id, monto) => {
    try {
      const db = await getDatabase();

      const gasto = await db.getFirstAsync<GastoPlaneado>(
        `SELECT * FROM gastos_planeados WHERE id = ?`, [gasto_id]
      );
      if (!gasto) {
        set({ error: 'El gasto planeado ya no existe' });
        return;
      }

      // Tarjeta 4 — excepción deliberada: ahorrar NO genera transacción. El dinero
      // no sale del patrimonio del usuario, sólo se aparta. Registrarlo como egreso
      // haría que el balance bajara por ahorrar, lo contrario de lo que buscamos.
      // Se acota al objetivo para que porcentaje_avance nunca pase de 100 y la
      // barra de progreso no se dibuje con un width mayor al 100%.
      const nuevoAhorro = Math.min(
        Math.round((gasto.monto_ahorrado + monto) * 100) / 100,
        gasto.monto_objetivo
      );
      const completado = nuevoAhorro >= gasto.monto_objetivo ? 1 : 0;

      await db.runAsync(
        `UPDATE gastos_planeados
            SET monto_ahorrado = ?, completado = ?, updated_at = datetime('now')
          WHERE id = ?`,
        [nuevoAhorro, completado, gasto_id]
      );

      await get().cargarGastosPlaneados();
    } catch (e) {
      console.error('abonarGastoPlaneado', e);
      set({ error: 'Error al registrar el ahorro' });
    }
  },
```

- [ ] **Paso 5: Ejecutar las pruebas y confirmar que pasan**

```powershell
npm test
```

Esperado: PASS — las cuatro suites del store y la de utilidades, todas en verde.

- [ ] **Paso 6: Commit**

```powershell
git add store/useAppStore.ts __tests__/store/gastosPlaneados.test.ts
git commit -m "feat: add savings contribution action for planned expenses"
```

---

## Task 11: Acciones sobre los compromisos en la interfaz

**Files:**
- Create: `components/compromisos/ModalAbono.tsx`
- Modify: `app/(tabs)/compromisos.tsx` (imports, estado de abono, tarjetas de las tres sub-vistas, estilos)

**Interfaces:**
- Consumes: `ModalBase`, `CampoTexto`, `SelectorChips`, `OpcionChip` (Tarea 5); `marcarPagoFijoComoPagado` (Tarea 8); `registrarPagoDeuda(deuda_id, monto, cuenta_id)` (Tarea 9); `abonarGastoPlaneado(gasto_id, monto)` (Tarea 10); `mesVisible` (Tarea 4).
- Produces: la Tarjeta 4 cerrada de punta a punta.

**Nota de diseño:** marcar un pago fijo como pagado **no** abre modal — basta un `Alert.alert` de confirmación, porque no hay ningún dato que capturar. `ModalAbono` sí se comparte entre "abonar a deuda" (pide cuenta) y "ahorrar a gasto planeado" (no la pide), gracias a la propiedad `pedirCuenta`.

- [ ] **Paso 1: Crear `components/compromisos/ModalAbono.tsx`**

```tsx
// ============================================================
// MoneyWellness — ModalAbono
// Formulario de un solo campo. Se reutiliza para abonar a una deuda
// (pide la cuenta de origen) y para ahorrar a un gasto planeado
// (no la pide: ahorrar no mueve dinero entre cuentas).
// ============================================================

import { useState, useEffect } from 'react';
import { Text, StyleSheet } from 'react-native';
import { useAppStore } from '../../store/useAppStore';
import { Colors, Typography } from '../../constants/Theme';
import { parsearMonto } from '../../utils/numeros';
import { ModalBase } from './ModalBase';
import { useGuardadoModal } from './useGuardadoModal';
import { CampoTexto, SelectorChips, OpcionChip } from './CamposFormulario';

interface ModalAbonoProps {
  visible: boolean;
  titulo: string;
  /** Texto explicativo bajo el título (nombre del compromiso y saldo). */
  descripcion: string;
  /** Tope permitido: saldo pendiente de la deuda o lo que falta para la meta. */
  maximo: number;
  /** true en deudas (el egreso necesita cuenta), false en gastos planeados. */
  pedirCuenta: boolean;
  onCerrar: () => void;
  /** cuentaId llega null cuando pedirCuenta es false. */
  onConfirmar: (monto: number, cuentaId: number | null) => Promise<void>;
  /**
   * Se ejecuta SÓLO si el guardado tuvo éxito, ya fuera del control de errores.
   * Aquí van los refrescos accesorios: si fallaran dentro de `onConfirmar`,
   * ensuciarían el campo `error` del store y el modal reportaría como fallido
   * un movimiento de dinero que sí ocurrió.
   */
  onExito?: () => void;
}

export function ModalAbono({
  visible, titulo, descripcion, maximo, pedirCuenta, onCerrar, onConfirmar, onExito,
}: ModalAbonoProps) {
  const cuentas = useAppStore(estado => estado.cuentas);
  const { guardando, error, setError, guardar } = useGuardadoModal(onCerrar);

  const [monto, setMonto] = useState('');
  const [cuentaId, setCuentaId] = useState<number | null>(null);

  // Preselecciona la primera cuenta para ahorrarle un toque al usuario.
  useEffect(() => {
    if (visible && pedirCuenta && cuentaId === null && cuentas.length > 0) {
      setCuentaId(cuentas[0].id);
    }
  }, [visible, pedirCuenta, cuentaId, cuentas]);

  const opcionesCuenta: OpcionChip[] = cuentas.map(c => ({ id: c.id, nombre: c.nombre, color: c.color }));

  const limpiar = () => { setMonto(''); setCuentaId(null); setError(null); };

  const handleCancelar = () => { limpiar(); onCerrar(); };

  const handleGuardar = async () => {
    const montoNum = parsearMonto(monto);

    if (!Number.isFinite(montoNum) || montoNum <= 0) return setError('El monto debe ser mayor a 0');
    if (montoNum > maximo) return setError(`El monto no puede superar ${maximo.toFixed(2)}`);
    if (pedirCuenta && !cuentaId) return setError('Elige la cuenta de la que sale el dinero');

    const guardado = await guardar(() => onConfirmar(montoNum, pedirCuenta ? cuentaId : null));
    if (guardado) {
      limpiar();
      onExito?.();
    }
  };

  return (
    <ModalBase
      visible={visible}
      titulo={titulo}
      onCancelar={handleCancelar}
      onGuardar={handleGuardar}
      guardando={guardando}
      error={error}
    >
      <Text style={styles.descripcion}>{descripcion}</Text>
      <CampoTexto
        etiqueta="Monto"
        valor={monto}
        onChange={setMonto}
        placeholder="0"
        keyboardType="decimal-pad"
        autoFocus
      />
      {pedirCuenta ? (
        <SelectorChips
          etiqueta="Cuenta de origen"
          opciones={opcionesCuenta}
          seleccionadoId={cuentaId}
          onSeleccionar={setCuentaId}
        />
      ) : null}
    </ModalBase>
  );
}

const styles = StyleSheet.create({
  descripcion: { ...Typography.footnote, color: Colors.textSecondary },
});
```

- [ ] **Paso 2: Agregar el estado de abono a `compromisos.tsx`**

Añade a los imports:

```tsx
import { ModalAbono } from '../../components/compromisos/ModalAbono';
import { Deuda, GastoPlaneado } from '../../types';
```

Amplía el destructuring del store para traer las tres acciones:

```tsx
  const {
    eventosCalendario, deudas, pagosFijos, gastosPlaneados,
    cargarEventosCalendario, registrarPagoDeuda,
    marcarPagoFijoComoPagado, abonarGastoPlaneado, limpiarError
  } = useAppStore();
```

Y junto a `modalActivo`, agrega los dos estados de abono:

```tsx
  const [deudaEnAbono, setDeudaEnAbono] = useState<Deuda | null>(null);
  const [gastoEnAhorro, setGastoEnAhorro] = useState<GastoPlaneado | null>(null);
```

- [ ] **Paso 3: Agregar el handler de confirmación del pago fijo**

Después de `abrirCreacion`, agrega:

```tsx
  // Marcar un pago fijo no necesita modal: no hay nada que capturar.
  const confirmarPagoFijo = (pagoFijoId: number, nombre: string, monto: number) => {
    Alert.alert(
      'Registrar pago',
      `¿Registrar el pago de ${nombre} por ${formatMonto(monto)}? Se creará el egreso en tu cuenta.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Registrar',
          onPress: async () => {
            // Sin esto el fallo sería mudo: esta ruta no tiene modal donde
            // mostrar el error, y marcarPagoFijoComoPagado sí puede fallar
            // (por ejemplo, si no queda ninguna cuenta activa).
            limpiarError();
            await marcarPagoFijoComoPagado(pagoFijoId, mesVisible.mes, mesVisible.anio);
            const errorDelStore = useAppStore.getState().error;
            if (errorDelStore) {
              Alert.alert('No se pudo registrar el pago', errorDelStore);
              limpiarError();
            }
          },
        },
      ]
    );
  };
```

- [ ] **Paso 4: Agregar el botón "Abonar" a las tarjetas de deuda**

Reemplaza el bloque de la tarjeta de deuda en [app/(tabs)/compromisos.tsx:150-157](../../../app/(tabs)/compromisos.tsx#L150-L157):

```tsx
                <View key={d.id} style={styles.tarjeta}>
                  <Text style={styles.tarjetaTitulo}>{d.acreedor}</Text>
                  <Text style={styles.tarjetaMonto}>Restante: {formatMonto(d.saldo_pendiente)}</Text>
                  <View style={styles.barraProgresoFondo}>
                    <View style={[styles.barraProgreso, { width: `${d.porcentaje_pagado}%` as any, backgroundColor: d.color }]} />
                  </View>
                  <Text style={styles.tarjetaDesc}>{d.porcentaje_pagado}% pagado de {formatMonto(d.monto_total)}</Text>
                </View>
```

por:

```tsx
                <View key={d.id} style={styles.tarjeta}>
                  <Text style={styles.tarjetaTitulo}>{d.acreedor}</Text>
                  <Text style={styles.tarjetaMonto}>Restante: {formatMonto(d.saldo_pendiente)}</Text>
                  <View style={styles.barraProgresoFondo}>
                    <View style={[styles.barraProgreso, { width: `${d.porcentaje_pagado}%` as any, backgroundColor: d.color }]} />
                  </View>
                  <Text style={styles.tarjetaDesc}>{d.porcentaje_pagado}% pagado de {formatMonto(d.monto_total)}</Text>
                  {d.liquidada ? (
                    <Text style={[styles.tarjetaDesc, { color: Colors.income }]}>✓ Liquidada</Text>
                  ) : (
                    <TouchableOpacity style={styles.btnAccion} onPress={() => setDeudaEnAbono(d)}>
                      <Ionicons name="arrow-down-circle-outline" size={16} color={Colors.accent} />
                      <Text style={styles.btnAccionTxt}>Abonar</Text>
                    </TouchableOpacity>
                  )}
                </View>
```

- [ ] **Paso 5: Agregar el botón "Marcar pagado" a las tarjetas de pago fijo**

Reemplaza en [app/(tabs)/compromisos.tsx:174-178](../../../app/(tabs)/compromisos.tsx#L174-L178):

```tsx
                  {p.pagado_este_mes ? (
                    <Text style={[styles.tarjetaDesc, { color: Colors.income, marginTop: 4 }]}>✓ Pagado este mes</Text>
                  ) : (
                    <Text style={[styles.tarjetaDesc, { color: Colors.expense, marginTop: 4 }]}>! Pendiente</Text>
                  )}
```

por:

```tsx
                  {p.pagado_este_mes ? (
                    <Text style={[styles.tarjetaDesc, { color: Colors.income, marginTop: 4 }]}>✓ Pagado este mes</Text>
                  ) : (
                    <>
                      <Text style={[styles.tarjetaDesc, { color: Colors.expense, marginTop: 4 }]}>! Pendiente</Text>
                      <TouchableOpacity
                        style={styles.btnAccion}
                        onPress={() => confirmarPagoFijo(p.id, p.nombre, p.monto)}
                      >
                        <Ionicons name="checkmark-circle-outline" size={16} color={Colors.accent} />
                        <Text style={styles.btnAccionTxt}>Marcar pagado</Text>
                      </TouchableOpacity>
                    </>
                  )}
```

- [ ] **Paso 6: Agregar el botón "Ahorrar" a las tarjetas de gasto planeado**

Reemplaza en [app/(tabs)/compromisos.tsx:190-197](../../../app/(tabs)/compromisos.tsx#L190-L197):

```tsx
                <View key={g.id} style={styles.tarjeta}>
                  <Text style={styles.tarjetaTitulo}>{g.nombre}</Text>
                  <Text style={styles.tarjetaMonto}>Meta: {formatMonto(g.monto_objetivo)}</Text>
                  <View style={styles.barraProgresoFondo}>
                    <View style={[styles.barraProgreso, { width: `${g.porcentaje_avance}%` as any, backgroundColor: g.color }]} />
                  </View>
                  <Text style={styles.tarjetaDesc}>{g.porcentaje_avance}% ahorrado ({formatMonto(g.monto_ahorrado)})</Text>
                </View>
```

por:

```tsx
                <View key={g.id} style={styles.tarjeta}>
                  <Text style={styles.tarjetaTitulo}>{g.nombre}</Text>
                  <Text style={styles.tarjetaMonto}>Meta: {formatMonto(g.monto_objetivo)}</Text>
                  <View style={styles.barraProgresoFondo}>
                    <View style={[styles.barraProgreso, { width: `${g.porcentaje_avance}%` as any, backgroundColor: g.color }]} />
                  </View>
                  <Text style={styles.tarjetaDesc}>{g.porcentaje_avance}% ahorrado ({formatMonto(g.monto_ahorrado)})</Text>
                  {g.completado ? (
                    <Text style={[styles.tarjetaDesc, { color: Colors.income }]}>✓ Meta alcanzada</Text>
                  ) : (
                    <TouchableOpacity style={styles.btnAccion} onPress={() => setGastoEnAhorro(g)}>
                      <Ionicons name="add-circle-outline" size={16} color={Colors.accent} />
                      <Text style={styles.btnAccionTxt}>Ahorrar</Text>
                    </TouchableOpacity>
                  )}
                </View>
```

- [ ] **Paso 7: Montar los dos modales de abono**

Junto a los otros modales, antes de `</SafeAreaView>`:

```tsx
      <ModalAbono
        visible={deudaEnAbono !== null}
        titulo="Abonar a la deuda"
        descripcion={deudaEnAbono ? `${deudaEnAbono.acreedor} · restan ${formatMonto(deudaEnAbono.saldo_pendiente)}` : ''}
        maximo={deudaEnAbono?.saldo_pendiente ?? 0}
        pedirCuenta
        onCerrar={() => setDeudaEnAbono(null)}
        onConfirmar={async (monto, cuentaId) => {
          // La comprobación es sólo para estrechar los tipos: onConfirmar no
          // se invoca con el modal cerrado. NO es una ruta de error real.
          if (!deudaEnAbono || cuentaId === null) return;
          await registrarPagoDeuda(deudaEnAbono.id, monto, cuentaId);
        }}
        // Liquidar una deuda le quita su punto al calendario, pero el store no
        // sabe qué mes está a la vista, y el modal se dibuja en sitio, sin
        // cambio de foco, así que useFocusEffect no se dispara. Va en onExito y
        // no en onConfirmar: si fallara ahí dentro dejaría su mensaje en el
        // campo `error` del store y el modal daría por fallido un abono que sí
        // se cobró, invitando al usuario a repetirlo.
        onExito={() => cargarEventosCalendario(mesVisible.mes, mesVisible.anio)}
      />

      <ModalAbono
        visible={gastoEnAhorro !== null}
        titulo="Ahorrar para la meta"
        descripcion={gastoEnAhorro ? `${gastoEnAhorro.nombre} · faltan ${formatMonto(gastoEnAhorro.monto_objetivo - gastoEnAhorro.monto_ahorrado)}` : ''}
        maximo={gastoEnAhorro ? gastoEnAhorro.monto_objetivo - gastoEnAhorro.monto_ahorrado : 0}
        pedirCuenta={false}
        onCerrar={() => setGastoEnAhorro(null)}
        onConfirmar={async (monto) => {
          if (!gastoEnAhorro) return; // sólo estrecha tipos, no es ruta de error
          await abonarGastoPlaneado(gastoEnAhorro.id, monto);
        }}
        // Alcanzar la meta cambia el estado del evento en el calendario.
        // Misma razón que arriba para que viva en onExito.
        onExito={() => cargarEventosCalendario(mesVisible.mes, mesVisible.anio)}
      />
```

- [ ] **Paso 8: Agregar los estilos del botón de acción**

En el `StyleSheet.create` de `compromisos.tsx`, después de `barraProgreso`:

```tsx
  btnAccion: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.xs,
    alignSelf: 'flex-start', marginTop: Spacing.sm,
    paddingHorizontal: Spacing.md, paddingVertical: 8,
    borderRadius: Radius.full, backgroundColor: Colors.surfaceSecondary,
  },
  btnAccionTxt: { ...Typography.subhead, color: Colors.accent, fontWeight: '600' },
```

- [ ] **Paso 9: Verificar que compila y que las pruebas siguen en verde**

```powershell
npx tsc --noEmit
npm test
```

Esperado: `tsc` con cero errores; `npm test` con todas las suites en verde.

- [ ] **Paso 10: Verificación manual completa (criterios de cierre, spec §7.3)**

```powershell
npx expo start
```

Recorre en Expo Go los siete criterios del spec, en orden. Anota el resultado de cada uno:

1. Un pago fijo con día 31 muestra su punto el 28 de febrero.
2. Al cambiar de mes en el calendario, los puntos se actualizan.
3. Tras ir al dashboard, hacer *pull-to-refresh* y volver a Compromisos, el calendario mantiene el mes correcto y sus puntos.
4. Crear una deuda con monto total 0 es rechazado por la validación.
5. Marcar un pago fijo como pagado genera el egreso en **Historial** y reduce el saldo de la cuenta en el **Dashboard**.
6. Abonar a una deuda hasta llegar a 0 la marca como liquidada automáticamente.
7. Ahorrar para un gasto planeado incrementa la barra de progreso y **no** genera transacción (revisa Historial: no debe aparecer nada nuevo).

Si alguno falla, arréglalo antes del commit. No marques la tarea como terminada con un criterio en rojo.

- [ ] **Paso 11: Commit**

```powershell
git add components/compromisos/ModalAbono.tsx "app/(tabs)/compromisos.tsx"
git commit -m "feat: add payment, contribution and savings actions to commitments"
```

---

## Cierre de la tarjeta

Fuera del código, pero parte de cerrar la Tarjeta 4 (spec §9):

- [ ] Avisarle a **Alan** que esta rama toca `store/useAppStore.ts` y `database/db.ts`, y que **los totales del dashboard van a cambiar** en cuanto los pagos fijos generen transacciones — es el comportamiento deseado, pero altera las cifras que él está validando en *Code Review*.
- [ ] Mover la tarjeta a **In Progress** en Trello (hoy sigue en *To Do* y la columna está vacía).
- [ ] Publicar la rama para que Alan pueda leer el spec y el plan:

```powershell
git push -u origin feature/calendario-compromisos
```

---

## Apéndice: solución de problemas

| Síntoma | Causa probable | Solución |
|---|---|---|
| `Cannot find module 'babel-preset-expo'` al correr Jest o Expo | npm lo dejó anidado bajo `node_modules/expo/node_modules/` | `npm install --save-dev babel-preset-expo` y verificar con `Test-Path node_modules\babel-preset-expo` |
| `node-gyp` / `MSBuild` falla al instalar `better-sqlite3` | No hay binario precompilado para tu versión de Node | Ver Tarea 1, Paso 2 |
| `Your test suite must contain at least one test` en `testDb.ts` | El `testMatch` de `jest.config.js` se perdió o quedó mal | Restaurar `testMatch: ['**/__tests__/**/*.test.ts?(x)']` |
| Un test truena con `Requiring native module 'ExpoSQLite'` | El `jest.mock` de `database/db` se escribió sin factory | Usar siempre la forma `jest.mock('../../database/db', () => ({ ... }))` |
| Un test pasa solo pero falla en la suite completa | El store de Zustand es un singleton y conserva estado entre pruebas | Reiniciar el estado relevante con `useAppStore.setState({...})` en el `beforeEach` |
| `better-sqlite3` lanza `TypeError: ... undefined` al enlazar parámetros | Se pasó `undefined` o un booleano | Ya lo cubre `normalizar()` en `testDb.ts`; si aparece, revisar que el SQL y el arreglo de parámetros tengan el mismo número de `?` |
