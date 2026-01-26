import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Link } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import { supabase } from '@/src/lib/supabase';

export default function PerfilInicio() {
  const [profile, setProfile] = useState({
    fullName: 'Usuario',
    username: 'usuario',
    location: 'Tarija, Bolivia',
    avatar: null as string | null,
  });
  const [stats, setStats] = useState({ posts: 0, alerts: 0, following: 0 });

  useEffect(() => {
    let isMounted = true;
    const loadProfile = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user.id;
      if (!userId || !isMounted) return;
      const { data: userProfile } = await supabase
        .from('profiles')
        .select('full_name, username, avatar_url')
        .eq('id', userId)
        .single();
      if (!isMounted || !userProfile) return;
      setProfile({
        fullName: userProfile.full_name || 'Usuario',
        username: userProfile.username || 'usuario',
        location: 'Tarija, Bolivia',
        avatar: userProfile.avatar_url,
      });
      const { data: postsCount } = await supabase
        .from('posts')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId);
      const { data: alertCount } = await supabase
        .from('posts')
        .select('id', { count: 'exact', head: true })
        .eq('user_id', userId)
        .eq('tipo', 'PERDIDO');
      if (!isMounted) return;
      setStats({
        posts: postsCount?.length ?? 0,
        alerts: alertCount?.length ?? 0,
        following: 128,
      });
    };
    loadProfile();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleLogout = async () => {
    await supabase.auth.signOut();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Perfil</Text>
          <Link href={'/(tabs)/perfil/ajustes' as any} asChild>
            <Pressable>
              <Text style={styles.headerAction}>Editar</Text>
            </Pressable>
          </Link>
        </View>

        <View style={styles.avatarWrap}>
          {profile.avatar ? (
            <Image source={{ uri: profile.avatar }} style={styles.avatar} contentFit="cover" />
          ) : (
            <View style={styles.avatarPlaceholder}>
              <Feather name="user" size={24} color={stylesVars.muted} />
            </View>
          )}
        </View>
        <Text style={styles.name}>{profile.fullName}</Text>
        <Text style={styles.handle}>@{profile.username}</Text>
        <View style={styles.locationRow}>
          <Feather name="map-pin" size={12} color={stylesVars.muted} />
          <Text style={styles.locationText}>{profile.location}</Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.posts}</Text>
            <Text style={styles.statLabel}>Posts</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.alerts}</Text>
            <Text style={styles.statLabel}>Alertas</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.following}</Text>
            <Text style={styles.statLabel}>Siguiendo</Text>
          </View>
        </View>

        <View style={styles.menuList}>
          <Link href={'/(tabs)/perfil/publicaciones' as any} asChild>
            <Pressable style={styles.menuItem}>
              <View style={styles.menuIcon}>
                <Feather name="grid" size={16} color={stylesVars.primary} />
              </View>
              <Text style={styles.menuText}>Mis publicaciones</Text>
              <Feather name="chevron-right" size={16} color={stylesVars.muted} />
            </Pressable>
          </Link>
          <Link href={'/(tabs)/perfil/publicaciones' as any} asChild>
            <Pressable style={styles.menuItem}>
              <View style={styles.menuIcon}>
                <Feather name="alert-triangle" size={16} color={stylesVars.primary} />
              </View>
              <Text style={styles.menuText}>Mis alertas SOS</Text>
              <Feather name="chevron-right" size={16} color={stylesVars.muted} />
            </Pressable>
          </Link>
          <Link href={'/(tabs)/mascotas' as any} asChild>
            <Pressable style={styles.menuItem}>
              <View style={styles.menuIcon}>
                <Feather name="heart" size={16} color={stylesVars.primary} />
              </View>
              <Text style={styles.menuText}>Mis mascotas</Text>
              <Feather name="chevron-right" size={16} color={stylesVars.muted} />
            </Pressable>
          </Link>
          <Link href={'/(tabs)/perfil/ajustes' as any} asChild>
            <Pressable style={styles.menuItem}>
              <View style={styles.menuIcon}>
                <Feather name="settings" size={16} color={stylesVars.primary} />
              </View>
              <Text style={styles.menuText}>Configuracion</Text>
              <Feather name="chevron-right" size={16} color={stylesVars.muted} />
            </Pressable>
          </Link>
        </View>

        <View style={styles.helpCard}>
          <Feather name="help-circle" size={16} color={stylesVars.primary} />
          <Text style={styles.helpText}>Centro de ayuda</Text>
        </View>

        <Pressable style={styles.logoutButton} onPress={handleLogout}>
          <Feather name="log-out" size={16} color={stylesVars.primary} />
          <Text style={styles.logoutText}>Cerrar sesion</Text>
        </Pressable>
      </ScrollView>
    </SafeAreaView>
  );
}

const stylesVars = {
  background: '#F8F1E9',
  card: '#FFFFFF',
  primary: '#F39A2B',
  text: '#2F1F16',
  muted: '#8B7A6D',
  border: '#EFE2D7',
  shadow: '#E6D9CE',
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: stylesVars.background,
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
  headerAction: {
    fontSize: 13,
    color: stylesVars.primary,
    fontWeight: '700',
  },
  avatarWrap: {
    alignItems: 'center',
    marginTop: 6,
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
  name: {
    marginTop: 12,
    fontSize: 16,
    fontWeight: '700',
    color: stylesVars.text,
    textAlign: 'center',
  },
  handle: {
    marginTop: 4,
    fontSize: 12,
    color: stylesVars.muted,
    textAlign: 'center',
  },
  locationRow: {
    marginTop: 6,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  locationText: {
    fontSize: 12,
    color: stylesVars.muted,
  },
  statsRow: {
    marginTop: 16,
    flexDirection: 'row',
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: stylesVars.card,
    borderRadius: 16,
    paddingVertical: 10,
    alignItems: 'center',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '700',
    color: stylesVars.text,
  },
  statLabel: {
    marginTop: 4,
    fontSize: 10,
    color: stylesVars.muted,
  },
  menuList: {
    marginTop: 18,
    gap: 10,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: stylesVars.card,
    borderRadius: 16,
    padding: 12,
  },
  menuIcon: {
    width: 32,
    height: 32,
    borderRadius: 12,
    backgroundColor: '#FFF2E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuText: {
    flex: 1,
    fontSize: 13,
    color: stylesVars.text,
    fontWeight: '600',
  },
  helpCard: {
    marginTop: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    justifyContent: 'center',
    backgroundColor: '#FFF2E5',
    borderRadius: 14,
    paddingVertical: 10,
  },
  helpText: {
    fontSize: 12,
    color: stylesVars.primary,
    fontWeight: '700',
  },
  logoutButton: {
    marginTop: 12,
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
