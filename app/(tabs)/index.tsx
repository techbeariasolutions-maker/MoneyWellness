// ============================================================
// MoneyWellness — Dashboard (Tab: Inicio)
// Resumen financiero del mes actual
// ============================================================

import { useEffect } from 'react';
import {
  View, Text, ScrollView, StyleSheet, TouchableOpacity,
  SafeAreaView, RefreshControl, Dimensions
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useAppStore } from '../../store/useAppStore';
import { Colors, Typography, Spacing, Radius, Shadows } from '../../constants/Theme';
import { Transaccion, Cuenta } from '../../types';

const { width } = Dimensions.get('window');

// ─── Helpers ─────────────────────────────────────────────

const formatMonto = (monto: number, moneda = 'MXN') =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: moneda, minimumFractionDigits: 0 }).format(monto);

// ─── Sub-componentes ──────────────────────────────────────

function BalanceCard({ usuario, cuentas, resumen }: any) {
  const moneda = usuario?.moneda || 'MXN';
  const balanceTotal = cuentas.reduce((acc: number, c: Cuenta) => acc + (c.saldo_actual || 0), 0);

  return (
    <View style={styles.balanceCard}>
      <Text style={styles.balanceLabel}>Balance Total</Text>
      <Text style={styles.balanceMonto}>{formatMonto(balanceTotal, moneda)}</Text>
      <View style={styles.balanceRow}>
        <View style={styles.balanceItem}>
          <Ionicons name="arrow-down-circle" size={16} color={Colors.income} />
          <Text style={styles.balanceItemLabel}>Ingresos</Text>
          <Text style={[styles.balanceItemMonto, { color: Colors.income }]}>
            {formatMonto(resumen?.total_ingresos || 0, moneda)}
          </Text>
        </View>
        <View style={styles.balanceDivider} />
        <View style={styles.balanceItem}>
          <Ionicons name="arrow-up-circle" size={16} color={Colors.expense} />
          <Text style={styles.balanceItemLabel}>Gastos</Text>
          <Text style={[styles.balanceItemMonto, { color: Colors.expense }]}>
            {formatMonto(resumen?.total_egresos || 0, moneda)}
          </Text>
        </View>
      </View>
    </View>
  );
}

function CuentasCarrusel({ cuentas, moneda }: any) {
  if (cuentas.length === 0) return null;
  const iconMap: Record<string, string> = { efectivo: 'cash', debito: 'card', credito: 'card' };
  return (
    <View>
      <Text style={styles.seccionTitulo}>Mis Cuentas</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carruselContent}>
        {cuentas.map((c: Cuenta) => (
          <View key={c.id} style={[styles.cuentaChip, { borderColor: c.color }]}>
            <Ionicons name={iconMap[c.tipo] as any || 'wallet'} size={16} color={c.color} />
            <View>
              <Text style={styles.cuentaChipNombre}>{c.nombre}</Text>
              <Text style={[styles.cuentaChipSaldo, { color: c.color }]}>{formatMonto(c.saldo_actual || 0, moneda)}</Text>
            </View>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

function TransaccionItem({ t, moneda }: { t: Transaccion; moneda: string }) {
  return (
    <View style={styles.transaccionItem}>
      <View style={[styles.transaccionIcono, { backgroundColor: `${t.categoria_color}22` }]}>
        <Ionicons name={t.categoria_icono as any || 'ellipsis-horizontal'} size={18} color={t.categoria_color || Colors.accent} />
      </View>
      <View style={styles.transaccionInfo}>
        <Text style={styles.transaccionCategoria}>{t.categoria_nombre}</Text>
        {t.nota ? <Text style={styles.transaccionNota} numberOfLines={1}>{t.nota}</Text> : null}
        <Text style={styles.transaccionFecha}>{format(new Date(t.fecha), "d 'de' MMM", { locale: es })}</Text>
      </View>
      <Text style={[styles.transaccionMonto, { color: t.tipo === 'ingreso' ? Colors.income : Colors.expense }]}>
        {t.tipo === 'ingreso' ? '+' : '-'}{formatMonto(t.monto, moneda)}
      </Text>
    </View>
  );
}

// ─── Pantalla Principal ───────────────────────────────────

export default function DashboardScreen() {
  const {
    usuario, cuentas, transacciones, resumenMesActual,
    gastosPorCategoria, presupuestos, cargando, cargarTodo
  } = useAppStore();

  const mesActual = format(new Date(), "MMMM yyyy", { locale: es });
  const mesCapitalizado = mesActual.charAt(0).toUpperCase() + mesActual.slice(1);
  const moneda = usuario?.moneda || 'MXN';
  const ultimasTransacciones = transacciones.slice(0, 5);

  // Presupuesto total del mes
  const presupuestoTotal = presupuestos.find(p => p.categoria_id === null);
  const porcentajeGastado = presupuestoTotal
    ? Math.min(100, ((resumenMesActual?.total_egresos || 0) / presupuestoTotal.monto_limite) * 100)
    : 0;

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={cargando} onRefresh={cargarTodo} tintColor={Colors.accent} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.saludo}>Hola, {usuario?.nombre || 'Usuario'} 👋</Text>
            <Text style={styles.fecha}>{mesCapitalizado}</Text>
          </View>
          <TouchableOpacity style={styles.notifBtn}>
            <Ionicons name="notifications-outline" size={24} color={Colors.textSecondary} />
          </TouchableOpacity>
        </View>

        {/* Balance */}
        <BalanceCard usuario={usuario} cuentas={cuentas} resumen={resumenMesActual} />

        {/* Presupuesto total */}
        {presupuestoTotal && (
          <View style={styles.card}>
            <View style={styles.cardHeaderRow}>
              <Text style={styles.cardTitulo}>Presupuesto del Mes</Text>
              <Text style={styles.cardSubtitulo}>
                {formatMonto(resumenMesActual?.total_egresos || 0, moneda)} / {formatMonto(presupuestoTotal.monto_limite, moneda)}
              </Text>
            </View>
            <View style={styles.barraFondo}>
              <View style={[
                styles.barraRelleno,
                { width: `${porcentajeGastado}%` as any, backgroundColor: porcentajeGastado >= 100 ? Colors.expense : porcentajeGastado >= 80 ? Colors.debt : Colors.accent }
              ]} />
            </View>
            <Text style={[styles.barraLabel, { color: porcentajeGastado >= 100 ? Colors.expense : Colors.textSecondary }]}>
              {porcentajeGastado.toFixed(0)}% utilizado {porcentajeGastado >= 100 ? '⚠️ ¡Presupuesto superado!' : ''}
            </Text>
          </View>
        )}

        {/* Cuentas */}
        <CuentasCarrusel cuentas={cuentas} moneda={moneda} />

        {/* Últimas transacciones */}
        <View style={styles.seccionHeader}>
          <Text style={styles.seccionTitulo}>Últimos Movimientos</Text>
          <TouchableOpacity onPress={() => router.push('/(tabs)/historial')}>
            <Text style={styles.seccionLink}>Ver todo</Text>
          </TouchableOpacity>
        </View>

        {ultimasTransacciones.length > 0 ? (
          <View style={styles.card}>
            {ultimasTransacciones.map((t, i) => (
              <View key={t.id}>
                <TransaccionItem t={t} moneda={moneda} />
                {i < ultimasTransacciones.length - 1 && <View style={styles.itemDivider} />}
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.emptyState}>
            <Ionicons name="receipt-outline" size={48} color={Colors.textTertiary} />
            <Text style={styles.emptyStateText}>Sin transacciones este mes</Text>
            <Text style={styles.emptyStateSubtext}>Toca el botón + para registrar tu primer movimiento</Text>
          </View>
        )}

        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  scrollContent: { paddingHorizontal: Spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: Spacing.md },
  saludo: { ...Typography.title2, color: Colors.textPrimary },
  fecha: { ...Typography.callout, color: Colors.textSecondary, marginTop: 2 },
  notifBtn: { padding: 8 },

  balanceCard: {
    backgroundColor: Colors.accent, borderRadius: Radius.xl, padding: Spacing.lg,
    marginBottom: Spacing.md, ...Shadows.heavy,
  },
  balanceLabel: { ...Typography.subhead, color: 'rgba(255,255,255,0.8)', marginBottom: Spacing.xs },
  balanceMonto: { ...Typography.amount.large, color: Colors.textPrimary, marginBottom: Spacing.md },
  balanceRow: { flexDirection: 'row', justifyContent: 'space-around' },
  balanceItem: { alignItems: 'center', gap: 4 },
  balanceDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.3)' },
  balanceItemLabel: { ...Typography.caption, color: 'rgba(255,255,255,0.7)' },
  balanceItemMonto: { ...Typography.amount.small },

  card: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.md,
    marginBottom: Spacing.md, ...Shadows.card,
  },
  cardHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  cardTitulo: { ...Typography.headline, color: Colors.textPrimary },
  cardSubtitulo: { ...Typography.footnote, color: Colors.textSecondary },
  barraFondo: { height: 8, backgroundColor: Colors.surfaceTertiary, borderRadius: Radius.full, overflow: 'hidden' },
  barraRelleno: { height: '100%', borderRadius: Radius.full },
  barraLabel: { ...Typography.caption, marginTop: 4 },

  seccionTitulo: { ...Typography.title3, color: Colors.textPrimary, marginBottom: Spacing.sm },
  seccionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  seccionLink: { ...Typography.callout, color: Colors.accent },

  carruselContent: { gap: Spacing.sm, paddingBottom: Spacing.md },
  cuentaChip: {
    backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: Spacing.sm,
    flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, borderWidth: 1.5, minWidth: 130,
  },
  cuentaChipNombre: { ...Typography.caption, color: Colors.textSecondary },
  cuentaChipSaldo: { ...Typography.amount.small },

  transaccionItem: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.sm },
  transaccionIcono: { width: 40, height: 40, borderRadius: Radius.md, justifyContent: 'center', alignItems: 'center' },
  transaccionInfo: { flex: 1 },
  transaccionCategoria: { ...Typography.callout, color: Colors.textPrimary },
  transaccionNota: { ...Typography.footnote, color: Colors.textSecondary },
  transaccionFecha: { ...Typography.caption, color: Colors.textTertiary },
  transaccionMonto: { ...Typography.amount.small },
  itemDivider: { height: 0.5, backgroundColor: Colors.separator },

  emptyState: { alignItems: 'center', paddingVertical: Spacing.xxl, gap: Spacing.sm },
  emptyStateText: { ...Typography.headline, color: Colors.textSecondary },
  emptyStateSubtext: { ...Typography.footnote, color: Colors.textTertiary, textAlign: 'center' },
});
