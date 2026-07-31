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

      const errorDelStore = useAppStore.getState().error;
      if (errorDelStore) {
        setError(errorDelStore);
        return false;
      }

      onCerrar();
      return true;
    } finally {
      setGuardando(false);
    }
  };

  return { guardando, error, setError, guardar };
}
