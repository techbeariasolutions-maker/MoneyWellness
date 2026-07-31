// ============================================================
// MoneyWellness — ModalDeuda
// Formulario de creación de una deuda.
// ============================================================

import { useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { esFechaISOValida } from '../../utils/fechas';
import { ModalBase } from './ModalBase';
import { useGuardadoModal } from './useGuardadoModal';
import { CampoTexto, SelectorColor, COLORES_COMPROMISO } from './CamposFormulario';

interface ModalDeudaProps {
  visible: boolean;
  onCerrar: () => void;
}

export function ModalDeuda({ visible, onCerrar }: ModalDeudaProps) {
  const crearDeuda = useAppStore(estado => estado.crearDeuda);
  const { guardando, error, setError, guardar } = useGuardadoModal(onCerrar);

  const [acreedor, setAcreedor] = useState('');
  const [montoTotal, setMontoTotal] = useState('');
  const [saldoPendiente, setSaldoPendiente] = useState('');
  const [tasaInteres, setTasaInteres] = useState('');
  const [fechaLimite, setFechaLimite] = useState('');
  // Anotación explícita: sin ella, TS infiere el tipo unión de los literales
  // de COLORES_COMPROMISO (viene de un objeto `as const`) en vez de `string`,
  // y `setColor` deja de cumplir la firma `(color: string) => void` de
  // SelectorColor. No es un cambio de comportamiento, sólo de tipo.
  const [color, setColor] = useState<string>(COLORES_COMPROMISO[0]);

  const limpiar = () => {
    setAcreedor(''); setMontoTotal(''); setSaldoPendiente('');
    setTasaInteres(''); setFechaLimite(''); setColor(COLORES_COMPROMISO[0]);
    setError(null);
  };

  const handleCancelar = () => { limpiar(); onCerrar(); };

  const handleGuardar = async () => {
    // Las validaciones corren antes de tocar el store: si algo está mal,
    // el modal no se cierra y el usuario no pierde lo que capturó.
    const total = parseFloat(montoTotal);
    const saldo = saldoPendiente.trim() === '' ? total : parseFloat(saldoPendiente);
    const tasa = tasaInteres.trim() === '' ? 0 : parseFloat(tasaInteres);

    if (!acreedor.trim()) return setError('Escribe a quién le debes');
    if (!Number.isFinite(total) || total <= 0) return setError('El monto total debe ser mayor a 0');
    if (!Number.isFinite(saldo) || saldo < 0) return setError('El saldo pendiente no puede ser negativo');
    if (saldo > total) return setError('El saldo pendiente no puede superar al monto total');
    if (!Number.isFinite(tasa) || tasa < 0) return setError('La tasa de interés no puede ser negativa');
    if (fechaLimite.trim() !== '' && !esFechaISOValida(fechaLimite.trim())) {
      return setError('La fecha límite debe tener el formato AAAA-MM-DD y existir');
    }

    // El hook se encarga de guardando/error y de cerrar sólo si tuvo éxito.
    const guardado = await guardar(() => crearDeuda({
      acreedor: acreedor.trim(),
      monto_total: total,
      saldo_pendiente: saldo,
      tasa_interes: tasa,
      fecha_limite: fechaLimite.trim() || undefined,
      color,
    }));
    if (guardado) limpiar();
  };

  return (
    <ModalBase
      visible={visible}
      titulo="Nueva deuda"
      onCancelar={handleCancelar}
      onGuardar={handleGuardar}
      guardando={guardando}
      error={error}
    >
      <CampoTexto
        etiqueta="Acreedor"
        valor={acreedor}
        onChange={setAcreedor}
        placeholder="Banco, tarjeta, un amigo…"
        maxLength={60}
        autoFocus
      />
      <CampoTexto
        etiqueta="Monto total"
        valor={montoTotal}
        onChange={setMontoTotal}
        placeholder="0"
        keyboardType="decimal-pad"
      />
      <CampoTexto
        etiqueta="Saldo pendiente"
        valor={saldoPendiente}
        onChange={setSaldoPendiente}
        placeholder="Igual al monto total si lo dejas vacío"
        keyboardType="decimal-pad"
        ayuda="Cuánto te falta por pagar hoy."
      />
      <CampoTexto
        etiqueta="Tasa de interés (opcional)"
        valor={tasaInteres}
        onChange={setTasaInteres}
        placeholder="0"
        keyboardType="decimal-pad"
        ayuda="Porcentaje anual. Déjalo vacío si no aplica."
      />
      <CampoTexto
        etiqueta="Fecha límite (opcional)"
        valor={fechaLimite}
        onChange={setFechaLimite}
        placeholder="AAAA-MM-DD"
        ayuda="Si la capturas, la deuda aparecerá ese día en el calendario."
      />
      <SelectorColor etiqueta="Color" colorSeleccionado={color} onSeleccionar={setColor} />
    </ModalBase>
  );
}
