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
