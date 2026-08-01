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
  /** Tarjeta 4: se ejecuta sólo si la creación tuvo éxito, para repintar el
   * calendario (misma forma que ModalAbono ya usa). */
  onExito?: () => void;
}

export function ModalPagoFijo({ visible, onCerrar, onExito }: ModalPagoFijoProps) {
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
    if (guardado) {
      limpiar();
      onExito?.();
    }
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
