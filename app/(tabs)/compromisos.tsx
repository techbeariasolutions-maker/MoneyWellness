// ============================================================
// MoneyWellness — Compromisos (Tab 4)
// Calendario global y gestión de deudas, pagos fijos y planes
// ============================================================

import { useState, useCallback } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  SafeAreaView, Alert
} from 'react-native';
import { useFocusEffect } from 'expo-router';
import { Calendar, LocaleConfig, DateData } from 'react-native-calendars';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../../store/useAppStore';
import { Colors, Typography, Spacing, Radius } from '../../constants/Theme';
import { ModalDeuda } from '../../components/compromisos/ModalDeuda';
import { ModalPagoFijo } from '../../components/compromisos/ModalPagoFijo';
import { ModalGastoPlaneado } from '../../components/compromisos/ModalGastoPlaneado';
import { ModalAbono } from '../../components/compromisos/ModalAbono';
import { Deuda, GastoPlaneado } from '../../types';

// Configuración de idioma para el calendario
LocaleConfig.locales['es'] = {
  monthNames: ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'],
  monthNamesShort: ['Ene.', 'Feb.', 'Mar', 'Abr', 'May', 'Jun', 'Jul.', 'Ago', 'Sept.', 'Oct.', 'Nov.', 'Dic.'],
  dayNames: ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'],
  dayNamesShort: ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'],
  today: 'Hoy'
};
LocaleConfig.defaultLocale = 'es';

const formatMonto = (monto: number) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 0 }).format(monto);

type TabCompromiso = 'calendario' | 'deudas' | 'fijos' | 'planeados';
type TipoModal = 'deuda' | 'pagoFijo' | 'gastoPlaneado' | null;

export default function CompromisosScreen() {
  const [tabActual, setTabActual] = useState<TabCompromiso>('calendario');
  const [fechaSeleccionada, setFechaSeleccionada] = useState(format(new Date(), 'yyyy-MM-dd'));

  // Mes que el usuario tiene a la vista. Es la fuente de verdad de qué eventos
  // hay que cargar; el calendario y el store se sincronizan contra este estado.
  const [mesVisible, setMesVisible] = useState(() => {
    const hoy = new Date();
    return { mes: hoy.getMonth() + 1, anio: hoy.getFullYear() };
  });

  const [modalActivo, setModalActivo] = useState<TipoModal>(null);
  const [deudaEnAbono, setDeudaEnAbono] = useState<Deuda | null>(null);
  const [gastoEnAhorro, setGastoEnAhorro] = useState<GastoPlaneado | null>(null);

  const {
    eventosCalendario, deudas, pagosFijos, gastosPlaneados,
    cargarEventosCalendario, registrarPagoDeuda,
    marcarPagoFijoComoPagado, abonarGastoPlaneado, limpiarError
  } = useAppStore();

  // El pull-to-refresh del dashboard llama cargarTodo(), que sobrescribe
  // eventosCalendario con el mes ACTUAL. Al volver a esta pantalla hay que
  // recargar el mes que el usuario tenía a la vista, o los puntos no
  // corresponderían al mes que se muestra.
  useFocusEffect(
    useCallback(() => {
      cargarEventosCalendario(mesVisible.mes, mesVisible.anio);
    }, [mesVisible.mes, mesVisible.anio, cargarEventosCalendario])
  );

  // El botón + es contextual: crea lo que corresponde a la sub-vista activa.
  // En Calendario no hay contexto, así que pregunta.
  const abrirCreacion = () => {
    if (tabActual === 'deudas') return setModalActivo('deuda');
    if (tabActual === 'fijos') return setModalActivo('pagoFijo');
    if (tabActual === 'planeados') return setModalActivo('gastoPlaneado');

    Alert.alert('Nuevo compromiso', '¿Qué quieres agregar?', [
      { text: 'Deuda', onPress: () => setModalActivo('deuda') },
      { text: 'Pago fijo', onPress: () => setModalActivo('pagoFijo') },
      { text: 'Gasto planeado', onPress: () => setModalActivo('gastoPlaneado') },
      { text: 'Cancelar', style: 'cancel' },
    ]);
  };

  // Marcar un pago fijo no necesita modal: no hay nada que capturar.
  const confirmarPagoFijo = (pagoFijoId: number, nombre: string, monto: number) => {
    // Tarjeta 4: el mes es el ACTUAL, no mesVisible. Este botón vive en la
    // sub-vista Fijos, cuyo estado "pagado este mes" lo calcula
    // cargarPagosFijos siempre contra hoy. Usar el mes del calendario
    // registraría el pago en un mes que esta lista no mira, y la tarjeta
    // seguiría diciendo "Pendiente" para siempre.
    const hoy = new Date();
    const mesPago = hoy.getMonth() + 1;
    const anioPago = hoy.getFullYear();

    Alert.alert(
      'Registrar pago',
      `¿Registrar el pago de ${nombre} por ${formatMonto(monto)}? Se creará el egreso en tu cuenta.`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Registrar',
          onPress: async () => {
            // Sin esto el fallo sería mudo: esta ruta no tiene modal donde
            // mostrar el error, y marcarPagoFijoComoPagado sí puede fallar
            // (por ejemplo, si no queda ninguna cuenta activa).
            limpiarError();
            await marcarPagoFijoComoPagado(pagoFijoId, mesPago, anioPago);
            const errorDelStore = useAppStore.getState().error;
            if (errorDelStore) {
              Alert.alert('No se pudo registrar el pago', errorDelStore);
              limpiarError();
              return;
            }
            // La acción recarga el calendario con el mes en que se escribió el
            // pago (el actual). Si el usuario tenía el calendario en otro mes,
            // eso le dejaría los puntos equivocados: hay que devolver los del
            // mes visible. Mismo patrón `onExito` que usan los cuatro modales.
            await cargarEventosCalendario(mesVisible.mes, mesVisible.anio);
          },
        },
      ]
    );
  };

  // ─── Preparar marcas del calendario ───────────────────────
  const markedDates: any = {};
  eventosCalendario.forEach(ev => {
    if (!ev.fecha) return;
    if (!markedDates[ev.fecha]) {
      markedDates[ev.fecha] = { dots: [] };
    }
    // Agregar un puntito con el color del evento
    // Tarjeta 4: el id sólo es único por tabla. Una deuda y un pago fijo con
    // el mismo id en el mismo día colisionarían en esta key (igual que ya se
    // evita más abajo, en la lista de tarjetas del día).
    markedDates[ev.fecha].dots.push({ key: `${ev.tipo}-${ev.id}`, color: ev.color });
  });

  // Marcar el día seleccionado
  if (!markedDates[fechaSeleccionada]) {
    markedDates[fechaSeleccionada] = { selected: true, selectedColor: Colors.surfaceSecondary };
  } else {
    markedDates[fechaSeleccionada].selected = true;
    markedDates[fechaSeleccionada].selectedColor = Colors.surfaceSecondary;
  }

  // ─── Eventos del día seleccionado ─────────────────────────
  const eventosDelDia = eventosCalendario.filter(e => e.fecha === fechaSeleccionada);

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.titulo}>Compromisos</Text>
        <TouchableOpacity style={styles.btnAgregar} onPress={abrirCreacion} activeOpacity={0.8}>
          <Ionicons name="add" size={24} color={Colors.textPrimary} />
        </TouchableOpacity>
      </View>

      {/* Segmented Control */}
      <View style={styles.segmentedControl}>
        {(['calendario', 'deudas', 'fijos', 'planeados'] as TabCompromiso[]).map(tab => (
          <TouchableOpacity
            key={tab}
            style={[styles.segmentBtn, tabActual === tab && styles.segmentBtnActivo]}
            onPress={() => setTabActual(tab)}
          >
            <Text style={[styles.segmentTxt, tabActual === tab && styles.segmentTxtActivo]}>
              {tab.charAt(0).toUpperCase() + tab.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        
        {/* ── VISTA: CALENDARIO ── */}
        {tabActual === 'calendario' && (
          <View>
            <View style={styles.calendarioContainer}>
              <Calendar
                current={fechaSeleccionada}
                onDayPress={(day: DateData) => setFechaSeleccionada(day.dateString)}
                onMonthChange={(fecha: DateData) => {
                  // DateData.month ya viene en base 1, igual que el store.
                  setMesVisible({ mes: fecha.month, anio: fecha.year });
                  cargarEventosCalendario(fecha.month, fecha.year);
                }}
                markingType={'multi-dot'}
                markedDates={markedDates}
                theme={{
                  backgroundColor: Colors.surface,
                  calendarBackground: Colors.surface,
                  textSectionTitleColor: Colors.textSecondary,
                  selectedDayBackgroundColor: Colors.surfaceSecondary,
                  selectedDayTextColor: Colors.textPrimary,
                  todayTextColor: Colors.accent,
                  dayTextColor: Colors.textPrimary,
                  textDisabledColor: Colors.textDisabled,
                  dotColor: Colors.accent,
                  selectedDotColor: Colors.accent,
                  arrowColor: Colors.textPrimary,
                  monthTextColor: Colors.textPrimary,
                  textDayFontWeight: '400',
                  textMonthFontWeight: 'bold',
                  textDayHeaderFontWeight: '500',
                }}
              />
            </View>

            <Text style={styles.eventosTitulo}>
              {format(new Date(fechaSeleccionada + 'T12:00:00'), "EEEE, d 'de' MMMM", { locale: es })}
            </Text>

            {eventosDelDia.length > 0 ? (
              eventosDelDia.map(ev => (
                <View key={`${ev.tipo}-${ev.id}`} style={styles.eventoCard}>
                  <View style={[styles.eventoIndicador, { backgroundColor: ev.color }]} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.eventoNombre}>{ev.nombre}</Text>
                    <Text style={styles.eventoTipo}>
                      {ev.tipo === 'pago_fijo' ? 'Pago Fijo' : ev.tipo === 'deuda' ? 'Deuda' : 'Gasto Planeado'}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end' }}>
                    <Text style={styles.eventoMonto}>{formatMonto(ev.monto)}</Text>
                    {ev.pagado ? (
                      <Text style={[styles.eventoEstado, { color: Colors.income }]}>Pagado</Text>
                    ) : (
                      <Text style={[styles.eventoEstado, { color: Colors.textSecondary }]}>Pendiente</Text>
                    )}
                  </View>
                </View>
              ))
            ) : (
              <View style={styles.emptyState}>
                <Ionicons name="calendar-clear-outline" size={32} color={Colors.textTertiary} />
                <Text style={styles.emptyStateText}>Nada programado para este día</Text>
              </View>
            )}
          </View>
        )}

        {/* ── VISTA: DEUDAS ── */}
        {tabActual === 'deudas' && (
          <View>
             {deudas.length > 0 ? deudas.map(d => (
                <View key={d.id} style={styles.tarjeta}>
                  <Text style={styles.tarjetaTitulo}>{d.acreedor}</Text>
                  <Text style={styles.tarjetaMonto}>Restante: {formatMonto(d.saldo_pendiente)}</Text>
                  <View style={styles.barraProgresoFondo}>
                    <View style={[styles.barraProgreso, { width: `${d.porcentaje_pagado}%` as any, backgroundColor: d.color }]} />
                  </View>
                  <Text style={styles.tarjetaDesc}>{d.porcentaje_pagado}% pagado de {formatMonto(d.monto_total)}</Text>
                  {d.liquidada ? (
                    <Text style={[styles.tarjetaDesc, { color: Colors.income }]}>✓ Liquidada</Text>
                  ) : (
                    <TouchableOpacity style={styles.btnAccion} onPress={() => setDeudaEnAbono(d)}>
                      <Ionicons name="arrow-down-circle-outline" size={16} color={Colors.accent} />
                      <Text style={styles.btnAccionTxt}>Abonar</Text>
                    </TouchableOpacity>
                  )}
                </View>
             )) : (
               <Text style={styles.emptyTxt}>No tienes deudas registradas.</Text>
             )}
          </View>
        )}

        {/* ── VISTA: PAGOS FIJOS ── */}
        {tabActual === 'fijos' && (
          <View>
             {pagosFijos.length > 0 ? pagosFijos.map(p => (
                <View key={p.id} style={styles.tarjeta}>
                  <View style={{flexDirection: 'row', justifyContent: 'space-between'}}>
                    <Text style={styles.tarjetaTitulo}>{p.nombre}</Text>
                    <Text style={styles.tarjetaMonto}>{formatMonto(p.monto)}</Text>
                  </View>
                  <Text style={styles.tarjetaDesc}>Día {p.dia_del_mes} de cada mes</Text>
                  {p.pagado_este_mes ? (
                    <Text style={[styles.tarjetaDesc, { color: Colors.income, marginTop: 4 }]}>✓ Pagado este mes</Text>
                  ) : (
                    <>
                      <Text style={[styles.tarjetaDesc, { color: Colors.expense, marginTop: 4 }]}>! Pendiente</Text>
                      <TouchableOpacity
                        style={styles.btnAccion}
                        onPress={() => confirmarPagoFijo(p.id, p.nombre, p.monto)}
                      >
                        <Ionicons name="checkmark-circle-outline" size={16} color={Colors.accent} />
                        <Text style={styles.btnAccionTxt}>Marcar pagado</Text>
                      </TouchableOpacity>
                    </>
                  )}
                </View>
             )) : (
               <Text style={styles.emptyTxt}>No tienes pagos fijos registrados.</Text>
             )}
          </View>
        )}

        {/* ── VISTA: PLANEADOS ── */}
        {tabActual === 'planeados' && (
          <View>
             {gastosPlaneados.length > 0 ? gastosPlaneados.map(g => (
                <View key={g.id} style={styles.tarjeta}>
                  <Text style={styles.tarjetaTitulo}>{g.nombre}</Text>
                  <Text style={styles.tarjetaMonto}>Meta: {formatMonto(g.monto_objetivo)}</Text>
                  <View style={styles.barraProgresoFondo}>
                    <View style={[styles.barraProgreso, { width: `${g.porcentaje_avance}%` as any, backgroundColor: g.color }]} />
                  </View>
                  <Text style={styles.tarjetaDesc}>{g.porcentaje_avance}% ahorrado ({formatMonto(g.monto_ahorrado)})</Text>
                  {g.completado ? (
                    <Text style={[styles.tarjetaDesc, { color: Colors.income }]}>✓ Meta alcanzada</Text>
                  ) : (
                    <TouchableOpacity style={styles.btnAccion} onPress={() => setGastoEnAhorro(g)}>
                      <Ionicons name="add-circle-outline" size={16} color={Colors.accent} />
                      <Text style={styles.btnAccionTxt}>Ahorrar</Text>
                    </TouchableOpacity>
                  )}
                </View>
             )) : (
               <Text style={styles.emptyTxt}>No tienes gastos planeados registrados.</Text>
             )}
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>

      {/* Tarjeta 4: onExito repinta el calendario del mes visible. Sin esto,
          crear una deuda con fecha_limite en el mes a la vista (o un pago
          fijo, que recurre todos los meses) no pintaría su punto hasta que
          el usuario cambiara de mes o volviera a la pantalla — cerrar un
          modal es un cambio de estado local, no un foco, así que
          useFocusEffect no se dispara. */}
      <ModalDeuda
        visible={modalActivo === 'deuda'}
        onCerrar={() => setModalActivo(null)}
        onExito={() => cargarEventosCalendario(mesVisible.mes, mesVisible.anio)}
      />
      <ModalPagoFijo
        visible={modalActivo === 'pagoFijo'}
        onCerrar={() => setModalActivo(null)}
        onExito={() => cargarEventosCalendario(mesVisible.mes, mesVisible.anio)}
      />
      <ModalGastoPlaneado
        visible={modalActivo === 'gastoPlaneado'}
        onCerrar={() => setModalActivo(null)}
        onExito={() => cargarEventosCalendario(mesVisible.mes, mesVisible.anio)}
      />

      <ModalAbono
        visible={deudaEnAbono !== null}
        titulo="Abonar a la deuda"
        descripcion={deudaEnAbono ? `${deudaEnAbono.acreedor} · restan ${formatMonto(deudaEnAbono.saldo_pendiente)}` : ''}
        maximo={deudaEnAbono?.saldo_pendiente ?? 0}
        pedirCuenta
        onCerrar={() => setDeudaEnAbono(null)}
        onConfirmar={async (monto, cuentaId) => {
          // La comprobación es sólo para estrechar los tipos: onConfirmar no
          // se invoca con el modal cerrado. NO es una ruta de error real.
          if (!deudaEnAbono || cuentaId === null) return;
          await registrarPagoDeuda(deudaEnAbono.id, monto, cuentaId);
        }}
        // Liquidar una deuda le quita su punto al calendario, pero el store no
        // sabe qué mes está a la vista, y el modal se dibuja en sitio, sin
        // cambio de foco, así que useFocusEffect no se dispara. Va en onExito y
        // no en onConfirmar: si fallara ahí dentro dejaría su mensaje en el
        // campo `error` del store y el modal daría por fallido un abono que sí
        // se cobró, invitando al usuario a repetirlo.
        onExito={() => cargarEventosCalendario(mesVisible.mes, mesVisible.anio)}
      />

      <ModalAbono
        visible={gastoEnAhorro !== null}
        titulo="Ahorrar para la meta"
        descripcion={gastoEnAhorro ? `${gastoEnAhorro.nombre} · faltan ${formatMonto(gastoEnAhorro.monto_objetivo - gastoEnAhorro.monto_ahorrado)}` : ''}
        maximo={gastoEnAhorro ? gastoEnAhorro.monto_objetivo - gastoEnAhorro.monto_ahorrado : 0}
        pedirCuenta={false}
        onCerrar={() => setGastoEnAhorro(null)}
        onConfirmar={async (monto) => {
          if (!gastoEnAhorro) return; // sólo estrecha tipos, no es ruta de error
          await abonarGastoPlaneado(gastoEnAhorro.id, monto);
        }}
        // Alcanzar la meta cambia el estado del evento en el calendario.
        // Misma razón que arriba para que viva en onExito.
        onExito={() => cargarEventosCalendario(mesVisible.mes, mesVisible.anio)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
  },
  btnAgregar: {
    width: 36, height: 36, borderRadius: Radius.full,
    backgroundColor: Colors.accent, justifyContent: 'center', alignItems: 'center',
  },
  titulo: { ...Typography.largeTitle, color: Colors.textPrimary },
  
  segmentedControl: {
    flexDirection: 'row', backgroundColor: Colors.surface,
    marginHorizontal: Spacing.md, borderRadius: Radius.md, padding: 4, marginBottom: Spacing.md
  },
  segmentBtn: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: Radius.sm },
  segmentBtnActivo: { backgroundColor: Colors.surfaceTertiary },
  segmentTxt: { ...Typography.caption, color: Colors.textSecondary },
  segmentTxtActivo: { color: Colors.textPrimary, fontWeight: '600' },

  content: { paddingHorizontal: Spacing.md },

  calendarioContainer: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg,
    overflow: 'hidden', paddingBottom: Spacing.sm, marginBottom: Spacing.lg
  },

  eventosTitulo: { ...Typography.headline, color: Colors.textPrimary, marginBottom: Spacing.sm, textTransform: 'capitalize' },
  eventoCard: {
    flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: Radius.md,
    padding: Spacing.md, marginBottom: Spacing.sm, alignItems: 'center'
  },
  eventoIndicador: { width: 4, height: '100%', borderRadius: 2, marginRight: Spacing.md },
  eventoNombre: { ...Typography.callout, color: Colors.textPrimary },
  eventoTipo: { ...Typography.footnote, color: Colors.textSecondary },
  eventoMonto: { ...Typography.callout, fontWeight: '700', color: Colors.textPrimary },
  eventoEstado: { ...Typography.caption, marginTop: 4 },

  emptyState: { alignItems: 'center', paddingVertical: Spacing.xl },
  emptyStateText: { ...Typography.callout, color: Colors.textTertiary, marginTop: Spacing.sm },

  tarjeta: {
    backgroundColor: Colors.surface, borderRadius: Radius.md, padding: Spacing.md, marginBottom: Spacing.sm
  },
  tarjetaTitulo: { ...Typography.headline, color: Colors.textPrimary, marginBottom: 4 },
  tarjetaMonto: { ...Typography.subhead, color: Colors.textPrimary, fontWeight: '600' },
  tarjetaDesc: { ...Typography.footnote, color: Colors.textSecondary, marginTop: 4 },
  barraProgresoFondo: { height: 6, backgroundColor: Colors.surfaceTertiary, borderRadius: 3, marginTop: Spacing.sm },
  barraProgreso: { height: '100%', borderRadius: 3 },
  btnAccion: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.xs,
    alignSelf: 'flex-start', marginTop: Spacing.sm,
    paddingHorizontal: Spacing.md, paddingVertical: 8,
    borderRadius: Radius.full, backgroundColor: Colors.surfaceSecondary,
  },
  btnAccionTxt: { ...Typography.subhead, color: Colors.accent, fontWeight: '600' },
  emptyTxt: { ...Typography.body, color: Colors.textTertiary, textAlign: 'center', marginTop: Spacing.xl },
});
