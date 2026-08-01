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
  /** Tarjeta 4: se ejecuta sólo si la creación tuvo éxito, para repintar el
   * calendario (misma forma que ModalAbono ya usa). */
  onExito?: () => void;
}

export function ModalGastoPlaneado({ visible, onCerrar, onExito }: ModalGastoPlaneadoProps) {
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
    if (guardado) {
      limpiar();
      onExito?.();
    }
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
