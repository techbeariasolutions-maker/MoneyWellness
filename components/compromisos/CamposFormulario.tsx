// ============================================================
// MoneyWellness — Controles de formulario de Compromisos
// Compartidos por los cuatro modales para no repetir estilos.
// ============================================================

import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet, KeyboardTypeOptions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Colors, Typography, Spacing, Radius } from '../../constants/Theme';

// El tipo `string[]` es explícito a propósito. `Colors` está declarado
// `as const`, así que sin la anotación TypeScript infiere la unión de los
// literales de color; entonces `useState(COLORES_COMPROMISO[0])` en los
// modales produce un `setColor` que ya no cumple la firma
// `(color: string) => void` que espera SelectorColor.
/** Paleta ofrecida al usuario, tomada de los semánticos del tema. */
export const COLORES_COMPROMISO: string[] = [
  Colors.debt,     // naranja
  Colors.planned,  // púrpura
  Colors.accent,   // azul
  Colors.income,   // verde
  Colors.expense,  // rojo
  Colors.warning,  // amarillo
];

/** Iconos de Ionicons ofrecidos para pagos fijos y gastos planeados. */
export const ICONOS_COMPROMISO: string[] = [
  'repeat', 'card', 'home', 'phone-portrait', 'flash',
  'airplane', 'car', 'gift', 'school', 'fitness',
];

// ─── Campo de texto ───────────────────────────────────────

interface CampoTextoProps {
  etiqueta: string;
  valor: string;
  onChange: (texto: string) => void;
  placeholder?: string;
  keyboardType?: KeyboardTypeOptions;
  /** Texto auxiliar bajo el campo (avisos, formato esperado). */
  ayuda?: string;
  maxLength?: number;
  autoFocus?: boolean;
}

export function CampoTexto({
  etiqueta, valor, onChange, placeholder, keyboardType = 'default', ayuda, maxLength, autoFocus,
}: CampoTextoProps) {
  return (
    <View>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <TextInput
        style={styles.input}
        value={valor}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={Colors.textTertiary}
        keyboardType={keyboardType}
        maxLength={maxLength}
        autoFocus={autoFocus}
      />
      {ayuda ? <Text style={styles.ayuda}>{ayuda}</Text> : null}
    </View>
  );
}

// ─── Selector de chips (cuentas, categorías) ──────────────

export interface OpcionChip {
  id: number;
  nombre: string;
  color: string;
}

interface SelectorChipsProps {
  etiqueta: string;
  opciones: OpcionChip[];
  seleccionadoId: number | null;
  onSeleccionar: (id: number) => void;
}

export function SelectorChips({ etiqueta, opciones, seleccionadoId, onSeleccionar }: SelectorChipsProps) {
  return (
    <View>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filaChips}>
        {opciones.map(opcion => {
          const activo = seleccionadoId === opcion.id;
          return (
            <TouchableOpacity
              key={opcion.id}
              style={[styles.chip, activo && { borderColor: opcion.color, backgroundColor: `${opcion.color}20` }]}
              onPress={() => onSeleccionar(opcion.id)}
            >
              <Text style={[styles.chipTexto, activo && { color: opcion.color }]} numberOfLines={1}>
                {opcion.nombre}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

// ─── Selector de color ────────────────────────────────────

interface SelectorColorProps {
  etiqueta: string;
  colorSeleccionado: string;
  onSeleccionar: (color: string) => void;
}

export function SelectorColor({ etiqueta, colorSeleccionado, onSeleccionar }: SelectorColorProps) {
  return (
    <View>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <View style={styles.filaColores}>
        {COLORES_COMPROMISO.map(color => (
          <TouchableOpacity
            key={color}
            style={[
              styles.puntoColor,
              { backgroundColor: color },
              colorSeleccionado === color && styles.puntoColorActivo,
            ]}
            onPress={() => onSeleccionar(color)}
          />
        ))}
      </View>
    </View>
  );
}

// ─── Selector de icono ────────────────────────────────────

interface SelectorIconoProps {
  etiqueta: string;
  iconoSeleccionado: string;
  onSeleccionar: (icono: string) => void;
}

export function SelectorIcono({ etiqueta, iconoSeleccionado, onSeleccionar }: SelectorIconoProps) {
  return (
    <View>
      <Text style={styles.etiqueta}>{etiqueta}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filaChips}>
        {ICONOS_COMPROMISO.map(icono => {
          const activo = iconoSeleccionado === icono;
          return (
            <TouchableOpacity
              key={icono}
              style={[styles.celdaIcono, activo && styles.celdaIconoActiva]}
              onPress={() => onSeleccionar(icono)}
            >
              <Ionicons
                name={icono as any}
                size={20}
                color={activo ? Colors.accent : Colors.textSecondary}
              />
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  etiqueta: { ...Typography.footnote, color: Colors.textSecondary, marginBottom: Spacing.xs },
  input: {
    backgroundColor: Colors.surfaceTertiary, color: Colors.textPrimary,
    borderRadius: Radius.md, paddingHorizontal: Spacing.md, paddingVertical: 12,
    ...Typography.body,
  },
  ayuda: { ...Typography.caption, color: Colors.textTertiary, marginTop: Spacing.xs },

  filaChips: { gap: Spacing.sm, paddingVertical: 2 },
  chip: {
    borderRadius: Radius.full, paddingHorizontal: Spacing.md, paddingVertical: 8,
    borderWidth: 1.5, borderColor: Colors.border, backgroundColor: Colors.surfaceSecondary,
    maxWidth: 180,
  },
  chipTexto: { ...Typography.subhead, color: Colors.textSecondary },

  filaColores: { flexDirection: 'row', gap: Spacing.sm },
  // 44×44 es el mínimo táctil que marca la guía de interfaz de Apple.
  puntoColor: { width: 44, height: 44, borderRadius: Radius.full, borderWidth: 2, borderColor: 'transparent' },
  puntoColorActivo: { borderColor: Colors.textPrimary },

  celdaIcono: {
    width: 44, height: 44, borderRadius: Radius.md, justifyContent: 'center', alignItems: 'center',
    backgroundColor: Colors.surfaceSecondary, borderWidth: 1.5, borderColor: Colors.border,
  },
  celdaIconoActiva: { borderColor: Colors.accent, backgroundColor: `${Colors.accent}20` },
});
