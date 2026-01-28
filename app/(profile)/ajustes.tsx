import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import LoadingOverlay from '@/components/ui/loading-overlay';
import { supabase } from '@/src/lib/supabase';

export default function PerfilAjustes() {
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [avatar, setAvatar] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [locationEnabled, setLocationEnabled] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user.id;
      if (!userId || !isMounted) return;
      const { data } = await supabase
        .from('profiles')
        .select('full_name, username, telefono, avatar_url')
        .eq('id', userId)
        .single();
      if (!isMounted || !data) return;
      setFullName(data.full_name || '');
      setUsername(data.username || '');
      setPhone(data.telefono || '');
      setAvatar(data.avatar_url || null);
    };
    load();
    return () => {
      isMounted = false;
    };
  }, []);

  const handlePickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]?.uri) {
      setAvatar(result.assets[0].uri);
    }
  };

  const handleSave = async () => {
    setLoading(true);
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user.id;
    if (!userId) {
      setLoading(false);
      return;
    }
    let avatarUrl = avatar;

    if (avatar && avatar.startsWith('file')) {
      const manipulated = await manipulateAsync(
        avatar,
        [{ resize: { width: 800 } }],
        { compress: 0.7, format: SaveFormat.JPEG }
      );
      const response = await fetch(manipulated.uri);
      const buffer = await response.arrayBuffer();
      const filePath = `${userId}/avatar.jpg`;
      const { error: uploadError } = await supabase.storage
        .from('profile-pics')
        .upload(filePath, new Uint8Array(buffer), { contentType: 'image/jpeg', upsert: true });
      if (!uploadError) {
        const { data: publicUrl } = supabase.storage.from('profile-pics').getPublicUrl(filePath);
        avatarUrl = publicUrl.publicUrl;
      }
    }

    await supabase
      .from('profiles')
      .update({ full_name: fullName.trim(), username: username.trim(), telefono: phone.trim(), avatar_url: avatarUrl })
      .eq('id', userId);
    setLoading(false);
    router.back();
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <LoadingOverlay visible={loading} variant="post" title="Guardando" />
      <KeyboardAvoidingView style={styles.flex} behavior="padding" keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Pressable onPress={() => router.back()}>
              <Feather name="arrow-left" size={18} color={stylesVars.text} />
            </Pressable>
            <Text style={styles.headerTitle}>Ajustes y privacidad</Text>
            <View style={styles.headerSpacer} />
          </View>

          <View style={styles.avatarCard}>
            <View style={styles.avatarWrap}>
              {avatar ? (
                <Image source={{ uri: avatar }} style={styles.avatar} contentFit="cover" />
              ) : (
                <View style={styles.avatarPlaceholder}>
                  <Feather name="user" size={20} color={stylesVars.muted} />
                </View>
              )}
              <Pressable style={styles.avatarEdit} onPress={handlePickImage}>
                <Feather name="camera" size={12} color="#FFFFFF" />
              </Pressable>
            </View>
            <Text style={styles.avatarText}>Cambiar foto</Text>
          </View>

          <Text style={styles.sectionLabel}>Editar perfil</Text>
          <TextInput
            style={styles.input}
            placeholder="Nombre"
            placeholderTextColor={stylesVars.placeholder}
            value={fullName}
            onChangeText={setFullName}
          />
          <TextInput
            style={styles.input}
            placeholder="Nombre de usuario"
            placeholderTextColor={stylesVars.placeholder}
            value={username}
            onChangeText={setUsername}
          />
          <TextInput
            style={styles.input}
            placeholder="Telefono (privado)"
            placeholderTextColor={stylesVars.placeholder}
            value={phone}
            onChangeText={setPhone}
            keyboardType="phone-pad"
          />

          <Text style={styles.sectionLabel}>Permisos y privacidad</Text>
          <View style={styles.switchCard}>
            <View style={styles.switchRow}>
              <View>
                <Text style={styles.switchTitle}>Ubicacion</Text>
                <Text style={styles.switchText}>Para alertas de mascotas perdidas.</Text>
              </View>
              <Switch value={locationEnabled} onValueChange={setLocationEnabled} />
            </View>
            <View style={styles.switchRow}>
              <View>
                <Text style={styles.switchTitle}>Notificaciones</Text>
                <Text style={styles.switchText}>Recibe avisos de la comunidad.</Text>
              </View>
              <Switch value={notificationsEnabled} onValueChange={setNotificationsEnabled} />
            </View>
          </View>

          <Pressable style={styles.ctaButton} onPress={handleSave}>
            <Text style={styles.ctaText}>Guardar cambios</Text>
          </Pressable>
          <Pressable style={styles.logoutButton} onPress={handleLogout}>
            <Feather name="log-out" size={16} color={stylesVars.primary} />
            <Text style={styles.logoutText}>Cerrar sesion</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const stylesVars = {
  background: '#F8F1E9',
  card: '#FFFFFF',
  primary: '#F39A2B',
  text: '#2F1F16',
  muted: '#8B7A6D',
  placeholder: '#B6A79A',
  border: '#EFE2D7',
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: stylesVars.background,
  },
  flex: {
    flex: 1,
  },
  container: {
    paddingHorizontal: 18,
    paddingBottom: 120,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: stylesVars.text,
  },
  headerSpacer: {
    width: 24,
  },
  avatarCard: {
    alignItems: 'center',
    marginTop: 6,
  },
  avatarWrap: {
    width: 84,
    height: 84,
    borderRadius: 42,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF2E5',
  },
  avatar: {
    width: 84,
    height: 84,
    borderRadius: 42,
  },
  avatarPlaceholder: {
    width: 84,
    height: 84,
    borderRadius: 42,
    backgroundColor: '#F5E8D8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEdit: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: stylesVars.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    marginTop: 8,
    fontSize: 12,
    color: stylesVars.muted,
  },
  sectionLabel: {
    fontSize: 12,
    letterSpacing: 1,
    color: stylesVars.muted,
    marginTop: 16,
    marginBottom: 8,
    fontWeight: '600',
  },
  input: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: stylesVars.border,
    padding: 14,
    backgroundColor: '#FFFFFF',
    fontSize: 14,
    color: stylesVars.text,
    marginBottom: 10,
  },
  switchCard: {
    backgroundColor: stylesVars.card,
    borderRadius: 18,
    padding: 12,
    gap: 12,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  switchTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: stylesVars.text,
  },
  switchText: {
    marginTop: 4,
    fontSize: 11,
    color: stylesVars.muted,
  },
  ctaButton: {
    marginTop: 18,
    backgroundColor: stylesVars.primary,
    borderRadius: 20,
    paddingVertical: 12,
    alignItems: 'center',
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  logoutButton: {
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    justifyContent: 'center',
    borderRadius: 14,
    paddingVertical: 10,
    backgroundColor: '#FFF5F0',
  },
  logoutText: {
    fontSize: 12,
    color: stylesVars.primary,
    fontWeight: '700',
  },
});
