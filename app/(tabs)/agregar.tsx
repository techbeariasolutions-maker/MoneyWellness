// ============================================================
// MoneyWellness — Agregar Transacción (Tab central FAB)
// Modal para registrar ingresos y egresos
// ============================================================

import { useState, useEffect } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, SafeAreaView, Alert, KeyboardAvoidingView, Platform
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { format } from 'date-fns';
import { useAppStore } from '../../store/useAppStore';
import { Colors, Typography, Spacing, Radius, Shadows } from '../../constants/Theme';
import { TipoTransaccion, Categoria, Cuenta } from '../../types';

export default function AgregarTransaccionScreen() {
  const { agregarTransaccion, cuentas, categorias, cargarCategorias, cargarCuentas } = useAppStore();

  const [tipo, setTipo] = useState<TipoTransaccion>('egreso');
  const [monto, setMonto] = useState('');
  const [nota, setNota] = useState('');
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState<number | null>(null);
  const [cuentaSeleccionada, setCuentaSeleccionada] = useState<number | null>(null);
  const [fecha, setFecha] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (cuentas.length > 0 && !cuentaSeleccionada) {
      setCuentaSeleccionada(cuentas[0].id);
    }
  }, [cuentas]);

  const categoriasFiltradas = categorias.filter(c => c.tipo === tipo);

  const handleGuardar = async () => {
    if (!monto || parseFloat(monto) <= 0) {
      Alert.alert('Monto inválido', 'Ingresa un monto mayor a 0');
      return;
    }
    if (!categoriaSeleccionada) {
      Alert.alert('Categoría requerida', 'Selecciona una categoría');
      return;
    }
    if (!cuentaSeleccionada) {
      Alert.alert('Cuenta requerida', 'Selecciona una cuenta');
      return;
    }

    setGuardando(true);
    try {
      await agregarTransaccion({
        monto: parseFloat(monto),
        tipo,
        cuenta_id: cuentaSeleccionada,
        categoria_id: categoriaSeleccionada,
        nota: nota.trim() || undefined,
        fecha,
      });
      router.replace('/(tabs)');
    } catch (e) {
      Alert.alert('Error', 'No se pudo guardar la transacción');
    } finally {
      setGuardando(false);
    }
  };

  const colorTipo = tipo === 'ingreso' ? Colors.income : Colors.expense;

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>

        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
            <Ionicons name="close" size={24} color={Colors.textSecondary} />
          </TouchableOpacity>
          <Text style={styles.titulo}>Nueva Transacción</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>

          {/* Selector Ingreso / Egreso */}
          <View style={styles.tipoSelector}>
            {(['egreso', 'ingreso'] as TipoTransaccion[]).map(t => (
              <TouchableOpacity
                key={t}
                style={[styles.tipoBtn, tipo === t && { backgroundColor: t === 'ingreso' ? Colors.income : Colors.expense }]}
                onPress={() => { setTipo(t); setCategoriaSeleccionada(null); }}
              >
                <Ionicons
                  name={t === 'ingreso' ? 'arrow-down-circle' : 'arrow-up-circle'}
                  size={18}
                  color={tipo === t ? Colors.textPrimary : Colors.textTertiary}
                />
                <Text style={[styles.tipoBtnLabel, tipo === t && { color: Colors.textPrimary }]}>
                  {t === 'ingreso' ? 'Ingreso' : 'Egreso'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Monto */}
          <View style={styles.montoContainer}>
            <Text style={[styles.montoSimbolo, { color: colorTipo }]}>$</Text>
            <TextInput
              style={[styles.montoInput, { color: colorTipo }]}
              value={monto}
              onChangeText={setMonto}
              placeholder="0"
              placeholderTextColor={Colors.textTertiary}
              keyboardType="decimal-pad"
              autoFocus
            />
          </View>

          {/* Nota */}
          <TextInput
            style={styles.notaInput}
            placeholder="Agregar nota (opcional)"
            placeholderTextColor={Colors.textTertiary}
            value={nota}
            onChangeText={setNota}
            maxLength={100}
          />

          {/* Categorías */}
          <Text style={styles.seccionLabel}>Categoría</Text>
          <View style={styles.categoriasGrid}>
            {categoriasFiltradas.map((cat: Categoria) => (
              <TouchableOpacity
                key={cat.id}
                style={[styles.categoriaItem, categoriaSeleccionada === cat.id && { borderColor: cat.color, backgroundColor: `${cat.color}20` }]}
                onPress={() => setCategoriaSeleccionada(cat.id)}
                activeOpacity={0.8}
              >
                <View style={[styles.categoriaIcono, { backgroundColor: `${cat.color}30` }]}>
                  <Ionicons name={cat.icono as any} size={20} color={cat.color} />
                </View>
                <Text style={[styles.categoriaNombre, categoriaSeleccionada === cat.id && { color: cat.color }]} numberOfLines={2}>
                  {cat.nombre}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Cuenta */}
          <Text style={styles.seccionLabel}>Cuenta</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: Spacing.sm, paddingBottom: Spacing.sm }}>
            {cuentas.map((c: Cuenta) => (
              <TouchableOpacity
                key={c.id}
                style={[styles.cuentaChip, cuentaSeleccionada === c.id && { borderColor: c.color, backgroundColor: `${c.color}20` }]}
                onPress={() => setCuentaSeleccionada(c.id)}
              >
                <Ionicons name="wallet-outline" size={14} color={c.color} />
                <Text style={[styles.cuentaChipLabel, cuentaSeleccionada === c.id && { color: c.color }]}>{c.nombre}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <View style={{ height: 20 }} />
        </ScrollView>

        {/* Botón Guardar */}
        <View style={styles.footer}>
          <TouchableOpacity
            style={[styles.btnGuardar, { backgroundColor: colorTipo }, guardando && { opacity: 0.6 }]}
            onPress={handleGuardar}
            disabled={guardando}
            activeOpacity={0.85}
          >
            <Ionicons name="checkmark-circle" size={22} color={Colors.textPrimary} />
            <Text style={styles.btnGuardarLabel}>{guardando ? 'Guardando...' : 'Guardar'}</Text>
          </TouchableOpacity>
        </View>

      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm },
  closeBtn: { padding: 8 },
  titulo: { ...Typography.headline, color: Colors.textPrimary },
  content: { paddingHorizontal: Spacing.md, paddingBottom: Spacing.xl },

  tipoSelector: { flexDirection: 'row', backgroundColor: Colors.surface, borderRadius: Radius.lg, padding: 4, marginBottom: Spacing.lg },
  tipoBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.xs, paddingVertical: 10, borderRadius: Radius.md },
  tipoBtnLabel: { ...Typography.callout, color: Colors.textTertiary, fontWeight: '600' },

  montoContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.md },
  montoSimbolo: { fontSize: 36, fontWeight: '700', marginRight: 4 },
  montoInput: { fontSize: 56, fontWeight: '700', minWidth: 100, textAlign: 'center' },

  notaInput: {
    backgroundColor: Colors.surface, color: Colors.textPrimary, borderRadius: Radius.md,
    paddingHorizontal: Spacing.md, paddingVertical: 12, ...Typography.body,
    marginBottom: Spacing.lg, borderWidth: 1, borderColor: Colors.border,
  },

  seccionLabel: { ...Typography.headline, color: Colors.textSecondary, marginBottom: Spacing.sm },
  categoriasGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, marginBottom: Spacing.lg },
  categoriaItem: {
    width: '30%', alignItems: 'center', backgroundColor: Colors.surface,
    borderRadius: Radius.md, padding: Spacing.sm, borderWidth: 1.5, borderColor: Colors.border, gap: 4,
  },
  categoriaIcono: { width: 40, height: 40, borderRadius: Radius.md, justifyContent: 'center', alignItems: 'center' },
  categoriaNombre: { ...Typography.caption, color: Colors.textSecondary, textAlign: 'center' },

  cuentaChip: {
    flexDirection: 'row', alignItems: 'center', gap: Spacing.xs,
    backgroundColor: Colors.surface, borderRadius: Radius.full,
    paddingHorizontal: Spacing.md, paddingVertical: 8, borderWidth: 1.5, borderColor: Colors.border,
  },
  cuentaChipLabel: { ...Typography.subhead, color: Colors.textSecondary },

  footer: { paddingHorizontal: Spacing.md, paddingBottom: Spacing.xl },
  btnGuardar: {
    borderRadius: Radius.lg, paddingVertical: 16, flexDirection: 'row',
    justifyContent: 'center', alignItems: 'center', gap: Spacing.sm, ...Shadows.heavy,
  },
  btnGuardarLabel: { ...Typography.headline, color: Colors.textPrimary },
});
