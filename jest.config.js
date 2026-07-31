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
