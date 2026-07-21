# Contexto del Proyecto: MoneyWellness 💸

## 1. Visión General del Proyecto
- **Nombre:** MoneyWellness
- **Objetivo:** Aplicación de gestión financiera personal diseñada exclusivamente a la medida del usuario. Busca ayudar a administrar finanzas, llevar control de ingresos/egresos, deudas, pagos fijos mensuales y gastos planeados.
- **Plataforma Objetivo:** iOS (Exclusivamente por ahora).
- **Almacenamiento:** Local (SQLite). No requiere conexión a la nube ni backend externo.
- **Público Objetivo:** El usuario mismo (y posiblemente jóvenes adultos en un futuro, adaptado a través de un onboarding inicial).
- **Plazo / Fecha límite:** 15 de julio.

## 2. Pila Tecnológica (Tech Stack)
- **Framework:** React Native con Expo (Expo Router para navegación por Tabs).
- **Lenguaje:** TypeScript.
- **Gestión de Estado:** Zustand.
- **Base de Datos:** Expo SQLite (usando modo WAL para mayor rendimiento).
- **Estilos:** StyleSheet de React Native (Diseño UI/UX muy cuidado, aspecto premium).
- **Entorno de Desarrollo:** Máquina con **Windows** (PowerShell), probando mediante código QR en la app **Expo Go** de un iPhone.

## 3. Preferencias de Diseño (UI/UX)
- **Tema:** Oscuro (Dark Mode por defecto y forzado).
- **Color de Acento:** Azul nativo de iOS.
- **Estética:** Premium, dinámica, usando iconos (Ionicons) y micro-interacciones. Nada de colores genéricos o diseños aburridos.
- **Tipografía:** SF Pro (default de iOS).
- **Feature "Must Have":** Un calendario global interactivo para visualizar deudas, pagos fijos y gastos planeados.

## 4. Estado Actual del Desarrollo (Lo que hemos hecho)
Hemos seguido la metodología ágil y las fases del ciclo de vida de desarrollo de software (SDLC).

✅ **Fase 1 & 2 (Análisis y Arquitectura):**
- Definimos los requerimientos, los modelos de base de datos y la arquitectura global.
- Inicializamos el proyecto base en la ruta: `C:\Users\Alan Fco. Ochoa\Desktop\MoneyWellness\MoneyWellness`.

✅ **Fase 3 (Base de Datos y Estado Global):**
- `types/index.ts`: Interfaces de TypeScript (Usuario, Transaccion, Cuenta, Categoria, Deuda, PagoFijo, etc.).
- `constants/Theme.ts`: Sistema de diseño base con colores, tipografías y sombras.
- `database/db.ts`: Esquema completo en SQLite con tablas relacionales y datos semilla (categorías por defecto, cuentas, etc.).
- `store/useAppStore.ts`: Store global en Zustand que encapsula todas las consultas a SQLite (CRUD). Componentes UI *solo* deben interactuar con Zustand, nunca con SQLite directamente.
- `app/_layout.tsx`: Root layout que inicializa la base de datos de manera asíncrona y envuelve la app.

✅ **Fase 4 (Desarrollo UI Base):**
- `app/onboarding.tsx`: Encuesta inicial de 4 pasos (Nombre, Objetivo, Ingreso, Moneda) que guarda la info en la BD y redirige a los tabs.
- `app/(tabs)/_layout.tsx`: Tab Bar inferior con 5 opciones y un botón flotante central (FAB) para agregar transacciones.
- `app/(tabs)/index.tsx`: Dashboard con Balance General, Presupuesto del Mes y Últimos Movimientos.
- `app/(tabs)/historial.tsx`: Historial con buscador, filtros y totales.
- `app/(tabs)/agregar.tsx`: Modal funcional para registrar un ingreso/egreso, eligiendo cuenta y categoría.
- `app/(tabs)/compromisos.tsx`: **El Must Have**. Pantalla con `react-native-calendars` y segmentación por Calendario, Deudas, Fijos y Planeados.
- `app/(tabs)/configuracion.tsx`: Pantalla de ajustes simulada.

## 5. Próximos Pasos (Lo que falta por hacer)
1. **Conectar Lógica UI:** Las pantallas actualmente usan la estructura de estado, pero algunas lógicas internas de los inputs y modales necesitan pulirse para interactuar en tiempo real con la base de datos (por ejemplo, recargar la data luego de insertar una transacción).
2. **Lógica de Fechas (Calendario):** Refinar la visualización de los puntos del calendario cruzando las fechas de los *Pagos Fijos* y las *Deudas* con el mes activo.
3. **Fase 5 (Pruebas y Refinamiento):** Hacer pruebas unitarias y de usabilidad de la interfaz en el teléfono.
4. **V2 / Backlog (Futuro):** 
   - **Asistente de IA (Chatbot):** Implementar un agente inteligente usando una API de LLM que lea el historial de transacciones local y dé consejos financieros personalizados.
   - **Exportación de Datos:** Habilitar el botón de la configuración para exportar el historial a CSV o PDF.
   - **Notificaciones Locales:** Usar Expo Notifications para lanzar alertas push cuando la fecha de un "Pago Fijo" o "Deuda" se acerque.
   - **Automatización Bancaria (V3):** Investigar APIs open-banking para automatizar la inserción de gastos (actualmente es manual por falta de tiempo).

## 6. Instrucciones para el siguiente LLM (Tú)
1. **Rol:** Eres un Project Manager experto y Senior Developer guiando a un Jr. Trabajarán como un equipo. Eres proactivo, claro, y vas paso a paso.
2. **Ubicación:** Todo el código reside en `C:\Users\Alan Fco. Ochoa\Desktop\MoneyWellness\MoneyWellness`. El usuario desarrolla en Windows y prueba en un iPhone.
3. **Flujo de Trabajo:** 
   - No des pasos enormes que dejen código roto. 
   - Explica *qué* vas a hacer, ejecuta, y pide feedback. 
   - Recuerda siempre mantener el tono de diseño Premium y Oscuro.
4. **Metodología de Equipo:** El proyecto tiene a 2 desarrolladores trabajando en paralelo. Respetaremos la división por funciones para evitar dependencias o cuellos de botella. Si vas a modificar un archivo central (`db.ts` o `useAppStore.ts`), documenta por qué lo hiciste.

## 7. Estrategia de Trabajo (Kanban - Vertical Slicing)
Para que los dos desarrolladores (Alan y su compañero) puedan trabajar sin conflictos (Merge Conflicts), hemos dividido el proyecto por **Funciones Verticales (Features)**. 

**Tarjeta 1: Flujo de Onboarding y Configuración**
- **Archivos:** `onboarding.tsx`, `configuracion.tsx` y store.
- **Objetivo:** Guardar datos del onboarding en SQLite y poder editarlos en Configuración.

**Tarjeta 2: Motor del Dashboard (Resumen del Mes)**
- **Archivos:** `index.tsx`.
- **Objetivo:** Calcular matemáticas de gastos/ingresos vs presupuesto y graficar la barra de progreso general.

**Tarjeta 3: Creación y Gestión de Transacciones**
- **Archivos:** `agregar.tsx`, `historial.tsx`.
- **Objetivo:** Inserción real de un egreso/ingreso en SQLite. Listado con buscador y borrado (Long press).

**Tarjeta 4: El Calendario y los Compromisos (Must Have)**
- **Archivos:** `compromisos.tsx` y Date-fns.
- **Objetivo:** Renderizar los puntos del calendario leyendo las tablas de *Deudas* y *Pagos Fijos*. Crear modales para agregar nuevos compromisos.

¡Éxito con el proyecto!
