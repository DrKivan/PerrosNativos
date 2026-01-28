import { Feather } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  // Alto real del tabbar: base + safe area de abajo
  const TABBAR_BASE_HEIGHT = 58;
  const tabBarHeight = TABBAR_BASE_HEIGHT + Math.max(insets.bottom, 8);

  return (
    <Tabs
      initialRouteName="inicio"
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: false,
        tabBarActiveTintColor: '#F39A2B',
        tabBarInactiveTintColor: '#A4A0A0',

        // ✅ Esto evita el recorte abajo (safe area)
        tabBarStyle: [
          styles.tabBar,
          {
            height: tabBarHeight,
            paddingBottom: Math.max(insets.bottom, 8),
            paddingTop: 8,
          },
        ],
      }}
    >
      <Tabs.Screen
        name="inicio"
        options={{
          title: 'Inicio',
          tabBarIcon: ({ focused, color }) => (
            <View style={styles.tabSlot}>
              <View style={[styles.tabItem, focused && styles.tabItemActive]}>
                <Feather size={22} name="home" color={color} />
              </View>
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="sos"
        options={{
          title: 'SOS',
          tabBarIcon: ({ focused, color }) => (
            <View style={styles.tabSlot}>
              <View style={[styles.tabItem, focused && styles.tabItemActive]}>
                <Feather size={22} name="map-pin" color={color} />
              </View>
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="escanear"
        options={{
          title: 'Escanear',
          tabBarIcon: ({ focused, color }) => (
            <View style={styles.tabSlot}>
              <View style={[styles.tabItem, focused && styles.tabItemActive]}>
                <Feather size={22} name="maximize" color={color} />
              </View>
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="servicios"
        options={{
          title: 'Servicios',
          tabBarIcon: ({ focused, color }) => (
            <View style={styles.tabSlot}>
              <View style={[styles.tabItem, focused && styles.tabItemActive]}>
                <Feather size={22} name="briefcase" color={color} />
              </View>
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="mascotas"
        options={{
          title: 'Mascotas',
          tabBarIcon: ({ focused, color }) => (
            <View style={styles.tabSlot}>
              <View style={[styles.tabItem, focused && styles.tabItemActive]}>
                <Feather size={22} name="heart" color={color} />
              </View>
            </View>
          ),
        }}
      />

      <Tabs.Screen
        name="perfil"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ focused, color }) => (
            <View style={styles.tabSlot}>
              <View style={[styles.tabItem, focused && styles.tabItemActive]}>
                <Feather size={22} name="user" color={color} />
              </View>
            </View>
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#FFFFFF',
    borderTopWidth: 0,

    // Sombra iOS
    shadowColor: '#E6D9CE',
    shadowOpacity: 0.6,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: -4 },

    // Sombra Android
    elevation: 10,
  },

  // cada tab ocupa 1/5 del ancho y centra contenido
  tabSlot: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },

  tabItem: {
    alignItems: 'center',
    justifyContent: 'center',
    width: 44,
    height: 36,
    borderRadius: 18,
  },

  tabItemActive: {
    backgroundColor: '#FFF1E4',
  },
});
