// ============================================================
// MoneyWellness — Historial (Tab 2)
// Lista completa de transacciones con filtros
// ============================================================

import { useState } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  SafeAreaView, Alert, RefreshControl, TextInput
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useAppStore } from '../../store/useAppStore';
import { Colors, Typography, Spacing, Radius } from '../../constants/Theme';
import { Transaccion, TipoTransaccion } from '../../types';

const formatMonto = (monto: number, moneda = 'MXN') =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: moneda, minimumFractionDigits: 0 }).format(monto);

type Filtro = 'todos' | 'ingreso' | 'egreso';

export default function HistorialScreen() {
  const { transacciones, usuario, eliminarTransaccion, cargarTransacciones, cargando } = useAppStore();
  const [filtro, setFiltro] = useState<Filtro>('todos');
  const [busqueda, setBusqueda] = useState('');
  const moneda = usuario?.moneda || 'MXN';

  const transaccionesFiltradas = transacciones.filter(t => {
    const pasaFiltro = filtro === 'todos' || t.tipo === filtro;
    const pasaBusqueda = !busqueda || [t.categoria_nombre, t.nota, t.cuenta_nombre]
      .some(v => v?.toLowerCase().includes(busqueda.toLowerCase()));
    return pasaFiltro && pasaBusqueda;
  });

  const handleEliminar = (t: Transaccion) => {
    Alert.alert(
      'Eliminar transacción',
      `¿Estás seguro de eliminar este ${t.tipo} de ${formatMonto(t.monto, moneda)}?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Eliminar', style: 'destructive', onPress: () => eliminarTransaccion(t.id) },
      ]
    );
  };

  const agrupadasPorFecha = transaccionesFiltradas.reduce<Record<string, Transaccion[]>>((acc, t) => {
    const key = t.fecha;
    if (!acc[key]) acc[key] = [];
    acc[key].push(t);
    return acc;
  }, {});

  const fechasOrdenadas = Object.keys(agrupadasPorFecha).sort((a, b) => b.localeCompare(a));

  const totalIngresos = transaccionesFiltradas.filter(t => t.tipo === 'ingreso').reduce((s, t) => s + t.monto, 0);
  const totalEgresos = transaccionesFiltradas.filter(t => t.tipo === 'egreso').reduce((s, t) => s + t.monto, 0);

  return (
    <SafeAreaView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.titulo}>Historial</Text>
      </View>

      {/* Buscador */}
      <View style={styles.buscadorContainer}>
        <Ionicons name="search" size={18} color={Colors.textTertiary} />
        <TextInput
          style={styles.buscador}
          placeholder="Buscar transacción..."
          placeholderTextColor={Colors.textTertiary}
          value={busqueda}
          onChangeText={setBusqueda}
        />
        {busqueda.length > 0 && (
          <TouchableOpacity onPress={() => setBusqueda('')}>
            <Ionicons name="close-circle" size={18} color={Colors.textTertiary} />
          </TouchableOpacity>
        )}
      </View>

      {/* Filtros */}
      <View style={styles.filtros}>
        {(['todos', 'ingreso', 'egreso'] as Filtro[]).map(f => (
          <TouchableOpacity
            key={f}
            style={[styles.filtroBtn, filtro === f && styles.filtroBtnActivo]}
            onPress={() => setFiltro(f)}
          >
            <Text style={[styles.filtroBtnLabel, filtro === f && styles.filtroBtnLabelActivo]}>
              {f === 'todos' ? 'Todos' : f === 'ingreso' ? 'Ingresos' : 'Egresos'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Resumen rápido */}
      <View style={styles.resumenRow}>
        <View style={styles.resumenItem}>
          <Text style={styles.resumenLabel}>Ingresos</Text>
          <Text style={[styles.resumenMonto, { color: Colors.income }]}>+{formatMonto(totalIngresos, moneda)}</Text>
        </View>
        <View style={styles.resumenItem}>
          <Text style={styles.resumenLabel}>Egresos</Text>
          <Text style={[styles.resumenMonto, { color: Colors.expense }]}>-{formatMonto(totalEgresos, moneda)}</Text>
        </View>
        <View style={styles.resumenItem}>
          <Text style={styles.resumenLabel}>Balance</Text>
          <Text style={[styles.resumenMonto, { color: (totalIngresos - totalEgresos) >= 0 ? Colors.income : Colors.expense }]}>
            {formatMonto(totalIngresos - totalEgresos, moneda)}
          </Text>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.lista}
        refreshControl={<RefreshControl refreshing={cargando} onRefresh={() => { const n = new Date(); cargarTransacciones(n.getMonth() + 1, n.getFullYear()); }} tintColor={Colors.accent} />}
      >
        {fechasOrdenadas.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="receipt-outline" size={48} color={Colors.textTertiary} />
            <Text style={styles.emptyStateText}>Sin resultados</Text>
          </View>
        ) : (
          fechasOrdenadas.map(fecha => (
            <View key={fecha}>
              <Text style={styles.fechaHeader}>
                {format(new Date(fecha + 'T12:00:00'), "EEEE, d 'de' MMMM", { locale: es })}
              </Text>
              <View style={styles.grupoCard}>
                {agrupadasPorFecha[fecha].map((t, i) => (
                  <View key={t.id}>
                    <TouchableOpacity
                      style={styles.transaccionItem}
                      onLongPress={() => handleEliminar(t)}
                      activeOpacity={0.7}
                    >
                      <View style={[styles.transaccionIcono, { backgroundColor: `${t.categoria_color}22` }]}>
                        <Ionicons name={t.categoria_icono as any || 'ellipsis-horizontal'} size={20} color={t.categoria_color || Colors.accent} />
                      </View>
                      <View style={styles.transaccionInfo}>
                        <Text style={styles.transaccionCategoria}>{t.categoria_nombre}</Text>
                        {t.nota ? <Text style={styles.transaccionNota} numberOfLines={1}>{t.nota}</Text> : null}
                        <Text style={styles.transaccionCuenta}>{t.cuenta_nombre}</Text>
                      </View>
                      <Text style={[styles.transaccionMonto, { color: t.tipo === 'ingreso' ? Colors.income : Colors.expense }]}>
                        {t.tipo === 'ingreso' ? '+' : '-'}{formatMonto(t.monto, moneda)}
                      </Text>
                    </TouchableOpacity>
                    {i < agrupadasPorFecha[fecha].length - 1 && <View style={styles.divider} />}
                  </View>
                ))}
              </View>
            </View>
          ))
        )}
        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  titulo: { ...Typography.largeTitle, color: Colors.textPrimary },

  buscadorContainer: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface,
    borderRadius: Radius.md, marginHorizontal: Spacing.md, paddingHorizontal: Spacing.sm,
    marginBottom: Spacing.sm, borderWidth: 1, borderColor: Colors.border,
  },
  buscador: { flex: 1, ...Typography.body, color: Colors.textPrimary, paddingVertical: 10, paddingHorizontal: Spacing.sm },

  filtros: { flexDirection: 'row', paddingHorizontal: Spacing.md, gap: Spacing.sm, marginBottom: Spacing.sm },
  filtroBtn: { paddingHorizontal: Spacing.md, paddingVertical: 7, borderRadius: Radius.full, backgroundColor: Colors.surface, borderWidth: 1, borderColor: Colors.border },
  filtroBtnActivo: { backgroundColor: Colors.accent, borderColor: Colors.accent },
  filtroBtnLabel: { ...Typography.subhead, color: Colors.textSecondary },
  filtroBtnLabelActivo: { color: Colors.textPrimary, fontWeight: '600' },

  resumenRow: { flexDirection: 'row', justifyContent: 'space-around', backgroundColor: Colors.surface, marginHorizontal: Spacing.md, borderRadius: Radius.md, padding: Spacing.sm, marginBottom: Spacing.sm },
  resumenItem: { alignItems: 'center' },
  resumenLabel: { ...Typography.caption, color: Colors.textTertiary },
  resumenMonto: { ...Typography.callout, fontWeight: '700' },

  lista: { paddingHorizontal: Spacing.md },
  fechaHeader: { ...Typography.subhead, color: Colors.textTertiary, marginTop: Spacing.md, marginBottom: Spacing.xs, textTransform: 'capitalize' },
  grupoCard: { backgroundColor: Colors.surface, borderRadius: Radius.lg, overflow: 'hidden' },
  transaccionItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md },
  transaccionIcono: { width: 44, height: 44, borderRadius: Radius.md, justifyContent: 'center', alignItems: 'center' },
  transaccionInfo: { flex: 1 },
  transaccionCategoria: { ...Typography.callout, color: Colors.textPrimary },
  transaccionNota: { ...Typography.footnote, color: Colors.textSecondary },
  transaccionCuenta: { ...Typography.caption, color: Colors.textTertiary },
  transaccionMonto: { ...Typography.amount.small },
  divider: { height: 0.5, backgroundColor: Colors.separator, marginLeft: 60 + Spacing.md },

  emptyState: { alignItems: 'center', paddingVertical: Spacing.xxl, gap: Spacing.sm },
  emptyStateText: { ...Typography.headline, color: Colors.textSecondary },
});
