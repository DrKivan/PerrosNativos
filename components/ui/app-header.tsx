import { FontAwesome } from '@expo/vector-icons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

export default function AppHeader() {
  return (
    <View style={styles.container}>
      <View style={styles.logoCircle}>
        <FontAwesome name="paw" size={16} color={stylesVars.primary} />
      </View>
      <Text style={styles.title}>MyPets</Text>
    </View>
  );
}

const stylesVars = {
  background: '#F8F1E9',
  primary: '#F39A2B',
  text: '#2F1F16',
  shadow: '#E6D9CE',
};

const styles = StyleSheet.create({
  container: {
    height: 56,
    paddingHorizontal: 18,
    backgroundColor: stylesVars.background,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    shadowColor: stylesVars.shadow,
    shadowOpacity: 0.2,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  logoCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFF1E4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: stylesVars.text,
  },
});
