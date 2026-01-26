import { Feather } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import React from 'react';
import { Platform, StyleSheet, Text, View } from 'react-native';

import { HapticTab } from '@/components/haptic-tab';

export default function TabLayout() {
  return (
    <Tabs
      initialRouteName="inicio"
      screenOptions={{
        headerShown: false,
        tabBarButton: HapticTab,
        tabBarShowLabel: false,
        tabBarStyle: styles.tabBar,
      }}>
      <Tabs.Screen
        name="inicio"
        options={{
          title: 'Inicio',
          tabBarIcon: ({ focused }) => (
            <View style={[styles.tabItem, focused && styles.tabItemActive]}>
              <Feather size={18} name="home" color={focused ? stylesVars.active : stylesVars.inactive} />
              {focused ? <Text style={styles.tabLabel}>Inicio</Text> : null}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="sos"
        options={{
          title: 'SOS',
          tabBarIcon: ({ focused }) => (
            <View style={[styles.tabItem, focused && styles.tabItemActive]}>
              <Feather size={18} name="map-pin" color={focused ? stylesVars.active : stylesVars.inactive} />
              {focused ? <Text style={styles.tabLabel}>SOS</Text> : null}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="servicios"
        options={{
          title: 'Servicios',
          tabBarIcon: ({ focused }) => (
            <View style={[styles.tabItem, focused && styles.tabItemActive]}>
              <Feather
                size={18}
                name="briefcase"
                color={focused ? stylesVars.active : stylesVars.inactive}
              />
              {focused ? <Text style={styles.tabLabel}>Servicios</Text> : null}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="mascotas"
        options={{
          title: 'Mascotas',
          tabBarIcon: ({ focused }) => (
            <View style={[styles.tabItem, focused && styles.tabItemActive]}>
              <Feather size={18} name="heart" color={focused ? stylesVars.active : stylesVars.inactive} />
              {focused ? <Text style={styles.tabLabel}>Mascotas</Text> : null}
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="perfil"
        options={{
          title: 'Perfil',
          tabBarIcon: ({ focused }) => (
            <View style={[styles.tabItem, focused && styles.tabItemActive]}>
              <Feather size={18} name="user" color={focused ? stylesVars.active : stylesVars.inactive} />
              {focused ? <Text style={styles.tabLabel}>Perfil</Text> : null}
            </View>
          ),
        }}
      />
    </Tabs>
  );
}

const stylesVars = {
  active: '#F39A2B',
  inactive: '#A4A0A0',
  bar: '#FFFFFF',
  shadow: '#E6D9CE',
};

const styles = StyleSheet.create({
  tabBar: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: Platform.OS === 'ios' ? 16 : 16,
    height: 64,
    paddingHorizontal: 6,
    paddingVertical: 6,
    borderRadius: 28,
    backgroundColor: stylesVars.bar,
    borderTopWidth: 0,
    shadowColor: stylesVars.shadow,
    shadowOpacity: 0.6,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 8,
  },
  tabItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    gap: 6,
    maxWidth: 110,
  },
  tabItemActive: {
    backgroundColor: '#FFF1E4',
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: stylesVars.active,
  },
});
