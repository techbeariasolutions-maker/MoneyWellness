// ============================================================
// MoneyWellness — ModalBase
// Cascarón compartido por los modales de Compromisos: hoja inferior
// sobre fondo oscuro, encabezado Cancelar/Guardar y banda de error.
// ============================================================

import { ReactNode } from 'react';
import {
  Modal, View, Text, TouchableOpacity, ScrollView,
  KeyboardAvoidingView, Platform, StyleSheet
} from 'react-native';
import { Colors, Typography, Spacing, Radius } from '../../constants/Theme';

interface ModalBaseProps {
  visible: boolean;
  titulo: string;
  onCancelar: () => void;
  onGuardar: () => void;
  /** Deshabilita el botón Guardar mientras la acción está en curso. */
  guardando?: boolean;
  /** Si hay error, el modal NO se cierra y lo muestra aquí. */
  error?: string | null;
  children: ReactNode;
}

export function ModalBase({
  visible, titulo, onCancelar, onGuardar, guardando = false, error = null, children,
}: ModalBaseProps) {
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancelar}>
      <View style={styles.overlay}>
        {/* El teclado de iOS tapa los campos si no se contempla aquí. */}
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.hoja}
        >
          <View style={styles.encabezado}>
            <TouchableOpacity onPress={onCancelar} hitSlop={12}>
              <Text style={styles.accionCancelar}>Cancelar</Text>
            </TouchableOpacity>

            <Text style={styles.titulo} numberOfLines={1}>{titulo}</Text>

            <TouchableOpacity onPress={onGuardar} disabled={guardando} hitSlop={12}>
              <Text style={[styles.accionGuardar, guardando && styles.accionDeshabilitada]}>
                {guardando ? 'Guardando…' : 'Guardar'}
              </Text>
            </TouchableOpacity>
          </View>

          {error ? (
            <View style={styles.bandaError}>
              <Text style={styles.textoError}>{error}</Text>
            </View>
          ) : null}

          <ScrollView
            contentContainerStyle={styles.contenido}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {children}
          </ScrollView>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  hoja: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    maxHeight: '90%',
    paddingBottom: Spacing.xl,
  },
  encabezado: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.md,
    borderBottomWidth: 0.5, borderBottomColor: Colors.separator,
  },
  titulo: { ...Typography.headline, color: Colors.textPrimary, flex: 1, textAlign: 'center' },
  accionCancelar: { ...Typography.callout, color: Colors.textSecondary },
  accionGuardar: { ...Typography.callout, color: Colors.accent, fontWeight: '600' },
  accionDeshabilitada: { opacity: 0.5 },

  bandaError: {
    backgroundColor: `${Colors.expense}22`,
    paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
  },
  textoError: { ...Typography.footnote, color: Colors.expense },

  contenido: { padding: Spacing.md, gap: Spacing.md },
});
