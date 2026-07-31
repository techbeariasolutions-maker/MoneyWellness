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
