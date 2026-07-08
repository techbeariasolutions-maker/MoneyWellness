// ============================================================
// MoneyWellness — Design System
// Tema: Modo Oscuro exclusivo | Acento: Azul iOS
// ============================================================

export const Colors = {
  // --- Fondos ---
  background: '#000000',       // Fondo principal (negro OLED)
  surface: '#1C1C1E',          // Cards y contenedores
  surfaceSecondary: '#2C2C2E', // Cards secundarias / separadores
  surfaceTertiary: '#3A3A3C',  // Inputs, selects

  // --- Texto ---
  textPrimary: '#FFFFFF',
  textSecondary: '#EBEBF5CC',  // 80% opacity iOS style
  textTertiary: '#EBEBF560',   // 38% opacity
  textDisabled: '#EBEBF530',

  // --- Acento Principal ---
  accent: '#0A84FF',           // Azul iOS — botones, links, tint del tab bar
  accentDark: '#0060CC',       // Azul más oscuro para pressed states

  // --- Semánticos Financieros ---
  income: '#30D158',           // Verde iOS — ingresos / positivo
  expense: '#FF453A',          // Rojo iOS — egresos / negativo
  debt: '#FF9F0A',             // Naranja iOS — deudas
  planned: '#5E5CE6',          // Púrpura iOS — gastos planeados
  warning: '#FFD60A',          // Amarillo iOS — alertas

  // --- Separadores y Bordes ---
  separator: '#38383A',
  border: '#48484A',

  // --- Tab Bar ---
  tabBarBackground: '#1C1C1E',
  tabBarBorder: '#38383A',
  tabIconDefault: '#8E8E93',
  tabIconSelected: '#0A84FF',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  full: 9999,
} as const;

export const Typography = {
  // Tamaños (iOS Human Interface Guidelines)
  largeTitle: { fontSize: 34, fontWeight: '700' as const, letterSpacing: 0.37 },
  title1:     { fontSize: 28, fontWeight: '700' as const, letterSpacing: 0.36 },
  title2:     { fontSize: 22, fontWeight: '700' as const, letterSpacing: 0.35 },
  title3:     { fontSize: 20, fontWeight: '600' as const, letterSpacing: 0.38 },
  headline:   { fontSize: 17, fontWeight: '600' as const, letterSpacing: -0.41 },
  body:       { fontSize: 17, fontWeight: '400' as const, letterSpacing: -0.41 },
  callout:    { fontSize: 16, fontWeight: '400' as const, letterSpacing: -0.32 },
  subhead:    { fontSize: 15, fontWeight: '400' as const, letterSpacing: -0.24 },
  footnote:   { fontSize: 13, fontWeight: '400' as const, letterSpacing: -0.08 },
  caption:    { fontSize: 12, fontWeight: '400' as const, letterSpacing: 0 },

  // Montos financieros — dígitos tabulares para que no salten
  amount: {
    large:  { fontSize: 40, fontWeight: '700' as const, fontVariant: ['tabular-nums'] as any, letterSpacing: -1 },
    medium: { fontSize: 22, fontWeight: '700' as const, fontVariant: ['tabular-nums'] as any },
    small:  { fontSize: 15, fontWeight: '600' as const, fontVariant: ['tabular-nums'] as any },
  },
} as const;

// Sombras para cards (modo oscuro)
export const Shadows = {
  card: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
    elevation: 4,
  },
  heavy: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.6,
    shadowRadius: 16,
    elevation: 8,
  },
} as const;
