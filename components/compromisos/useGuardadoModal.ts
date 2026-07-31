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
