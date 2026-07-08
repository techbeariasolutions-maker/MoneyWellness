// ============================================================
// MoneyWellness — Configuración (Tab 5)
// Ajustes de usuario, cuentas y categorías
// ============================================================

import { View, Text, StyleSheet, ScrollView, SafeAreaView, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../../store/useAppStore';
import { Colors, Typography, Spacing, Radius } from '../../constants/Theme';

function SettingItem({ icon, title, subtitle, onPress, destructive = false }: any) {
  return (
    <TouchableOpacity style={styles.settingItem} onPress={onPress} activeOpacity={0.7}>
      <View style={[styles.iconContainer, destructive && { backgroundColor: `${Colors.expense}20` }]}>
        <Ionicons name={icon} size={20} color={destructive ? Colors.expense : Colors.textPrimary} />
      </View>
      <View style={styles.settingText}>
        <Text style={[styles.settingTitle, destructive && { color: Colors.expense }]}>{title}</Text>
        {subtitle && <Text style={styles.settingSubtitle}>{subtitle}</Text>}
      </View>
      <Ionicons name="chevron-forward" size={20} color={Colors.textTertiary} />
    </TouchableOpacity>
  );
}

export default function ConfiguracionScreen() {
  const { usuario, guardarUsuario } = useAppStore();

  const handleReiniciarOnboarding = () => {
    Alert.alert(
      'Reiniciar Configuración',
      'Esto volverá a mostrar la pantalla de bienvenida. Tus datos financieros NO se borrarán. ¿Continuar?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Sí, reiniciar', onPress: () => {
          guardarUsuario({ onboarding_completado: 0 });
        }},
      ]
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.titulo}>Configuración</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        {/* Perfil Header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{usuario?.nombre?.charAt(0).toUpperCase() || 'U'}</Text>
          </View>
          <View>
            <Text style={styles.profileName}>{usuario?.nombre || 'Usuario'}</Text>
            <Text style={styles.profileSub}>Objetivo: {usuario?.objetivo}</Text>
          </View>
        </View>

        {/* Sección: Finanzas */}
        <Text style={styles.sectionTitle}>Finanzas</Text>
        <View style={styles.sectionGroup}>
          <SettingItem icon="wallet-outline" title="Mis Cuentas" subtitle="Gestiona efectivo, tarjetas y bancos" />
          <View style={styles.divider} />
          <SettingItem icon="pie-chart-outline" title="Presupuestos" subtitle="Límites mensuales por categoría" />
          <View style={styles.divider} />
          <SettingItem icon="list-outline" title="Categorías" subtitle="Personaliza tus conceptos de gasto" />
        </View>

        {/* Sección: Preferencias */}
        <Text style={styles.sectionTitle}>Preferencias</Text>
        <View style={styles.sectionGroup}>
          <SettingItem icon="cash-outline" title="Moneda Principal" subtitle={usuario?.moneda || 'MXN'} />
          <View style={styles.divider} />
          <SettingItem icon="moon-outline" title="Apariencia" subtitle="Modo Oscuro (Forzado)" />
        </View>

        {/* Sección: Datos */}
        <Text style={styles.sectionTitle}>Avanzado</Text>
        <View style={styles.sectionGroup}>
          <SettingItem icon="cloud-download-outline" title="Exportar Datos" subtitle="Generar reporte CSV o PDF" />
          <View style={styles.divider} />
          <SettingItem icon="refresh-outline" title="Repetir Onboarding" onPress={handleReiniciarOnboarding} />
          <View style={styles.divider} />
          <SettingItem icon="trash-outline" title="Borrar todos los datos" destructive={true} onPress={() => {
            Alert.alert('Cuidado', 'Esta función aún no está activa, pero eliminará toda la base de datos.');
          }} />
        </View>

        <View style={styles.footer}>
          <Text style={styles.version}>MoneyWellness v1.0.0</Text>
          <Text style={styles.version}>Desarrollado en Expo</Text>
        </View>
        <View style={{ height: 100 }} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  titulo: { ...Typography.largeTitle, color: Colors.textPrimary },

  profileHeader: {
    flexDirection: 'row', alignItems: 'center', padding: Spacing.md,
    backgroundColor: Colors.surface, marginHorizontal: Spacing.md,
    borderRadius: Radius.lg, marginBottom: Spacing.lg
  },
  avatar: {
    width: 50, height: 50, borderRadius: 25, backgroundColor: Colors.accent,
    justifyContent: 'center', alignItems: 'center', marginRight: Spacing.md
  },
  avatarText: { ...Typography.title2, color: Colors.textPrimary },
  profileName: { ...Typography.title3, color: Colors.textPrimary },
  profileSub: { ...Typography.subhead, color: Colors.textSecondary, textTransform: 'capitalize' },

  sectionTitle: {
    ...Typography.subhead, color: Colors.textTertiary,
    textTransform: 'uppercase', paddingHorizontal: Spacing.md,
    marginBottom: Spacing.xs, marginTop: Spacing.sm
  },
  sectionGroup: {
    backgroundColor: Colors.surface, marginHorizontal: Spacing.md,
    borderRadius: Radius.lg, marginBottom: Spacing.lg, overflow: 'hidden'
  },
  settingItem: {
    flexDirection: 'row', alignItems: 'center', padding: Spacing.md, backgroundColor: Colors.surface
  },
  iconContainer: {
    width: 36, height: 36, borderRadius: Radius.md, backgroundColor: Colors.surfaceSecondary,
    justifyContent: 'center', alignItems: 'center', marginRight: Spacing.md
  },
  settingText: { flex: 1 },
  settingTitle: { ...Typography.body, color: Colors.textPrimary },
  settingSubtitle: { ...Typography.caption, color: Colors.textSecondary, marginTop: 2 },
  divider: { height: 0.5, backgroundColor: Colors.separator, marginLeft: 16 + 36 + 16 },

  footer: { alignItems: 'center', marginTop: Spacing.xl },
  version: { ...Typography.caption, color: Colors.textTertiary },
});
