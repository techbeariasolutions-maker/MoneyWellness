// ============================================================
// MoneyWellness — Root Layout
// Inicializa la DB, configura el tema y gestiona el onboarding
// ============================================================

import { useEffect, useState } from 'react';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View, ActivityIndicator } from 'react-native';
import * as SplashScreen from 'expo-splash-screen';
import { initializeDatabase } from '../database/db';
import { useAppStore } from '../store/useAppStore';
import { Colors } from '../constants/Theme';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const [dbReady, setDbReady] = useState(false);
  const { cargarTodo, usuario } = useAppStore();

  useEffect(() => {
    const init = async () => {
      try {
        await initializeDatabase();
        await cargarTodo();
      } catch (e) {
        console.error('Error inicializando la app:', e);
      } finally {
        setDbReady(true);
        await SplashScreen.hideAsync();
      }
    };
    init();
  }, []);

  if (!dbReady) {
    return (
      <View style={{ flex: 1, backgroundColor: Colors.background, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator color={Colors.accent} size="large" />
      </View>
    );
  }

  const onboardingCompleto = usuario?.onboarding_completado === 1;

  return (
    <>
      <StatusBar style="light" backgroundColor={Colors.background} />
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: Colors.background } }}>
        {!onboardingCompleto ? (
          <Stack.Screen name="onboarding" options={{ animation: 'fade' }} />
        ) : (
          <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        )}
        <Stack.Screen name="+not-found" />
      </Stack>
    </>
  );
}
