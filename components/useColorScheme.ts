import { useColorScheme as useColorSchemeCore } from 'react-native';

export const useColorScheme = () => {
  const coreScheme = useColorSchemeCore();
  // En esta app (sólo iOS) el esquema puede venir null/undefined si el sistema
  // aún no lo determinó; en ese caso usamos 'light' por defecto.
  return coreScheme ?? 'light';
};
