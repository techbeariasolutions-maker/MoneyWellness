// ============================================================
// MoneyWellness — Onboarding Screen
// Encuesta personalizada en primer lanzamiento
// ============================================================

import { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ScrollView, Dimensions, SafeAreaView, KeyboardAvoidingView, Platform
} from 'react-native';
import { router } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useAppStore } from '../store/useAppStore';
import { Colors, Typography, Spacing, Radius } from '../constants/Theme';
import { ObjetivoFinanciero } from '../types';

const { width } = Dimensions.get('window');

// ─── Datos de las páginas ────────────────────────────────

const OBJETIVOS: { id: ObjetivoFinanciero; label: string; emoji: string; desc: string }[] = [
  { id: 'controlar', label: 'Controlar mis gastos', emoji: '📊', desc: 'Saber exactamente en qué gasto mi dinero' },
  { id: 'ahorrar',   label: 'Ahorrar más',          emoji: '💰', desc: 'Guardar dinero cada mes para mis metas' },
  { id: 'deudas',    label: 'Salir de deudas',       emoji: '🎯', desc: 'Liquidar mis deudas lo antes posible' },
  { id: 'invertir',  label: 'Empezar a invertir',    emoji: '📈', desc: 'Hacer crecer mi dinero con inversiones' },
];

const RANGOS_INGRESO = [
  'Menos de $5,000',
  '$5,000 – $10,000',
  '$10,000 – $20,000',
  '$20,000 – $40,000',
  'Más de $40,000',
  'Prefiero no decirlo',
];

const MONEDAS = [
  { code: 'MXN', label: 'Peso Mexicano', symbol: '$' },
  { code: 'USD', label: 'Dólar Estadounidense', symbol: '$' },
  { code: 'EUR', label: 'Euro', symbol: '€' },
  { code: 'COP', label: 'Peso Colombiano', symbol: '$' },
  { code: 'ARS', label: 'Peso Argentino', symbol: '$' },
];

export default function OnboardingScreen() {
  const { guardarUsuario, cargarTodo } = useAppStore();
  const [paso, setPaso] = useState(0);
  const [nombre, setNombre] = useState('');
  const [objetivo, setObjetivo] = useState<ObjetivoFinanciero | null>(null);
  const [rangoIngreso, setRangoIngreso] = useState<string | null>(null);
  const [moneda, setMoneda] = useState('MXN');
  const [guardando, setGuardando] = useState(false);

  const totalPasos = 4;

  const handleSiguiente = () => {
    if (paso < totalPasos - 1) {
      setPaso(paso + 1);
    }
  };

  const handleFinalizar = async () => {
    if (guardando) return;
    setGuardando(true);
    try {
      await guardarUsuario({
        nombre: nombre.trim() || 'Usuario',
        moneda,
        objetivo: objetivo || 'controlar',
        rango_ingreso: rangoIngreso || 'Prefiero no decirlo',
        onboarding_completado: 1,
      });
      await cargarTodo();
      router.replace('/(tabs)');
    } catch (e) {
      console.error(e);
    } finally {
      setGuardando(false);
    }
  };

  const puedeAvanzar = () => {
    if (paso === 0) return nombre.trim().length > 0;
    if (paso === 1) return objetivo !== null;
    if (paso === 2) return rangoIngreso !== null;
    return true; // paso 3 (moneda) siempre tiene default
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        {/* Barra de progreso */}
        <View style={styles.progressContainer}>
          {Array.from({ length: totalPasos }).map((_, i) => (
            <View key={i} style={[styles.progressDot, i <= paso && styles.progressDotActive]} />
          ))}
        </View>

        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

          {/* ── Paso 0: Nombre ── */}
          {paso === 0 && (
            <View style={styles.step}>
              <Text style={styles.emoji}>👋</Text>
              <Text style={styles.titulo}>¡Bienvenido!</Text>
              <Text style={styles.subtitulo}>Vamos a personalizar MoneyWellness para ti. ¿Cómo te llamas?</Text>
              <TextInput
                style={styles.input}
                placeholder="Tu nombre"
                placeholderTextColor={Colors.textTertiary}
                value={nombre}
                onChangeText={setNombre}
                autoFocus
                maxLength={30}
                returnKeyType="done"
                onSubmitEditing={puedeAvanzar() ? handleSiguiente : undefined}
              />
            </View>
          )}

          {/* ── Paso 1: Objetivo ── */}
          {paso === 1 && (
            <View style={styles.step}>
              <Text style={styles.emoji}>🎯</Text>
              <Text style={styles.titulo}>¿Cuál es tu meta?</Text>
              <Text style={styles.subtitulo}>Selecciona tu objetivo financiero principal. Podrás cambiarlo después.</Text>
              {OBJETIVOS.map((obj) => (
                <TouchableOpacity
                  key={obj.id}
                  style={[styles.opcionCard, objetivo === obj.id && styles.opcionCardActiva]}
                  onPress={() => setObjetivo(obj.id)}
                  activeOpacity={0.8}
                >
                  <Text style={styles.opcionEmoji}>{obj.emoji}</Text>
                  <View style={styles.opcionTextos}>
                    <Text style={[styles.opcionLabel, objetivo === obj.id && styles.opcionLabelActiva]}>{obj.label}</Text>
                    <Text style={styles.opcionDesc}>{obj.desc}</Text>
                  </View>
                  {objetivo === obj.id && <Ionicons name="checkmark-circle" size={22} color={Colors.accent} />}
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* ── Paso 2: Rango de Ingreso ── */}
          {paso === 2 && (
            <View style={styles.step}>
              <Text style={styles.emoji}>💼</Text>
              <Text style={styles.titulo}>¿Cuánto ganas aprox.?</Text>
              <Text style={styles.subtitulo}>Solo necesitamos un rango. Esto nos ayuda a darte mejores consejos.</Text>
              {RANGOS_INGRESO.map((rango) => (
                <TouchableOpacity
                  key={rango}
                  style={[styles.opcionSimple, rangoIngreso === rango && styles.opcionSimpleActiva]}
                  onPress={() => setRangoIngreso(rango)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.opcionSimpleLabel, rangoIngreso === rango && { color: Colors.accent }]}>{rango}</Text>
                  {rangoIngreso === rango && <Ionicons name="checkmark" size={18} color={Colors.accent} />}
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* ── Paso 3: Moneda ── */}
          {paso === 3 && (
            <View style={styles.step}>
              <Text style={styles.emoji}>🌎</Text>
              <Text style={styles.titulo}>¿Cuál es tu moneda?</Text>
              <Text style={styles.subtitulo}>Selecciona la moneda con la que registrarás tus finanzas.</Text>
              {MONEDAS.map((m) => (
                <TouchableOpacity
                  key={m.code}
                  style={[styles.opcionSimple, moneda === m.code && styles.opcionSimpleActiva]}
                  onPress={() => setMoneda(m.code)}
                  activeOpacity={0.8}
                >
                  <View>
                    <Text style={[styles.opcionSimpleLabel, moneda === m.code && { color: Colors.accent }]}>{m.code} — {m.label}</Text>
                  </View>
                  {moneda === m.code && <Ionicons name="checkmark" size={18} color={Colors.accent} />}
                </TouchableOpacity>
              ))}
            </View>
          )}

        </ScrollView>

        {/* Botón de Acción */}
        <View style={styles.footer}>
          {paso < totalPasos - 1 ? (
            <TouchableOpacity
              style={[styles.btnPrimario, !puedeAvanzar() && styles.btnDeshabilitado]}
              onPress={handleSiguiente}
              disabled={!puedeAvanzar()}
              activeOpacity={0.85}
            >
              <Text style={styles.btnTexto}>Siguiente</Text>
              <Ionicons name="arrow-forward" size={20} color={Colors.textPrimary} />
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              style={[styles.btnPrimario, guardando && styles.btnDeshabilitado]}
              onPress={handleFinalizar}
              disabled={guardando}
              activeOpacity={0.85}
            >
              <Text style={styles.btnTexto}>{guardando ? 'Guardando...' : `¡Listo, ${nombre || 'vamos'}!`}</Text>
              {!guardando && <Ionicons name="checkmark" size={20} color={Colors.textPrimary} />}
            </TouchableOpacity>
          )}
          {paso > 0 && (
            <TouchableOpacity onPress={() => setPaso(paso - 1)} style={styles.btnAtras}>
              <Text style={styles.btnAtrasTexto}>← Atrás</Text>
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
  progressContainer: {
    flexDirection: 'row', justifyContent: 'center', alignItems: 'center',
    gap: 8, paddingVertical: Spacing.md,
  },
  progressDot: {
    width: 8, height: 8, borderRadius: Radius.full,
    backgroundColor: Colors.surfaceTertiary,
  },
  progressDotActive: { backgroundColor: Colors.accent, width: 24 },
  content: { flexGrow: 1, paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xl },
  step: { flex: 1 },
  emoji: { fontSize: 56, textAlign: 'center', marginBottom: Spacing.md, marginTop: Spacing.lg },
  titulo: { ...Typography.title1, color: Colors.textPrimary, textAlign: 'center', marginBottom: Spacing.sm },
  subtitulo: { ...Typography.body, color: Colors.textSecondary, textAlign: 'center', marginBottom: Spacing.xl, lineHeight: 24 },
  input: {
    backgroundColor: Colors.surfaceSecondary, color: Colors.textPrimary,
    borderRadius: Radius.md, paddingHorizontal: Spacing.md, paddingVertical: 14,
    ...Typography.body, borderWidth: 1, borderColor: Colors.border,
  },
  opcionCard: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: Colors.surface,
    borderRadius: Radius.lg, padding: Spacing.md, marginBottom: Spacing.sm,
    borderWidth: 1.5, borderColor: Colors.border,
  },
  opcionCardActiva: { borderColor: Colors.accent, backgroundColor: `${Colors.accent}15` },
  opcionEmoji: { fontSize: 28, marginRight: Spacing.md },
  opcionTextos: { flex: 1 },
  opcionLabel: { ...Typography.headline, color: Colors.textPrimary },
  opcionLabelActiva: { color: Colors.accent },
  opcionDesc: { ...Typography.footnote, color: Colors.textSecondary, marginTop: 2 },
  opcionSimple: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    backgroundColor: Colors.surface, borderRadius: Radius.md,
    paddingHorizontal: Spacing.md, paddingVertical: 14,
    marginBottom: Spacing.sm, borderWidth: 1.5, borderColor: Colors.border,
  },
  opcionSimpleActiva: { borderColor: Colors.accent, backgroundColor: `${Colors.accent}15` },
  opcionSimpleLabel: { ...Typography.callout, color: Colors.textPrimary },
  footer: { paddingHorizontal: Spacing.lg, paddingBottom: Spacing.xl, gap: Spacing.sm },
  btnPrimario: {
    backgroundColor: Colors.accent, borderRadius: Radius.lg,
    paddingVertical: 16, flexDirection: 'row', justifyContent: 'center',
    alignItems: 'center', gap: Spacing.sm,
  },
  btnDeshabilitado: { opacity: 0.5 },
  btnTexto: { ...Typography.headline, color: Colors.textPrimary },
  btnAtras: { alignItems: 'center', paddingVertical: Spacing.sm },
  btnAtrasTexto: { ...Typography.callout, color: Colors.textSecondary },
});
