import { Feather } from '@expo/vector-icons';
import React from 'react';
import { ActivityIndicator, Modal, StyleSheet, Text, View } from 'react-native';

type LoadingVariant = 'cargando' | 'login' | 'logout' | 'registro' | 'post';

type LoadingOverlayProps = {
  visible: boolean;
  variant?: LoadingVariant;
  title?: string;
  message?: string;
};

const copyByVariant: Record<LoadingVariant, { title: string; message: string }> = {
  cargando: {
    title: 'Cargando',
    message: 'Estamos preparando todo para ti.',
  },
  login: {
    title: 'Iniciando sesion',
    message: 'Validando tus credenciales.',
  },
  logout: {
    title: 'Cerrando sesion',
    message: 'Te esperamos pronto.',
  },
  registro: {
    title: 'Creando cuenta',
    message: 'Configurando tu perfil inicial.',
  },
  post: {
    title: 'Publicando',
    message: 'Subiendo la informacion.',
  },
};

export default function LoadingOverlay({ visible, variant = 'cargando', title, message }: LoadingOverlayProps) {
  const copy = copyByVariant[variant];

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <View style={styles.iconCircle}>
            <Feather name="loader" size={26} color={stylesVars.primary} />
          </View>
          <Text style={styles.title}>{title ?? copy.title}</Text>
          <Text style={styles.message}>{message ?? copy.message}</Text>
          <ActivityIndicator size="small" color={stylesVars.primary} />
        </View>
      </View>
    </Modal>
  );
}

const stylesVars = {
  backdrop: 'rgba(35, 28, 23, 0.45)',
  card: '#FFF8F1',
  primary: '#F49A6C',
  text: '#3E2B22',
  muted: '#8B7A6D',
  shadow: '#E9DED4',
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: stylesVars.backdrop,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    backgroundColor: stylesVars.card,
    borderRadius: 22,
    paddingVertical: 26,
    paddingHorizontal: 22,
    alignItems: 'center',
    shadowColor: stylesVars.shadow,
    shadowOpacity: 0.8,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 10 },
    elevation: 2,
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFF1E4',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: stylesVars.text,
    textAlign: 'center',
  },
  message: {
    marginTop: 6,
    fontSize: 13,
    color: stylesVars.muted,
    textAlign: 'center',
    marginBottom: 14,
  },
});
