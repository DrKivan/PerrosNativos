import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Link, router } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import { supabase } from '@/src/lib/supabase';

type PostItem = {
  id: number;
  image?: string | null;
  title?: string | null;
  type: string;
  status?: string | null;
};

export default function PerfilPublicaciones() {
  const [tab, setTab] = useState<'SOCIAL' | 'SOS'>('SOCIAL');
  const [posts, setPosts] = useState<PostItem[]>([]);

  useEffect(() => {
    let isMounted = true;
    const loadPosts = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const userId = sessionData.session?.user.id;
      if (!userId || !isMounted) return;
      const { data } = await supabase
        .from('posts')
        .select('id, tipo, estado, titulo, fotos_urls')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });
      if (!isMounted || !data) return;
      const mapped = data.map((post) => ({
        id: post.id,
        image: post.fotos_urls?.[0] ?? null,
        title: post.titulo,
        type: post.tipo,
        status: post.estado,
      }));
      setPosts(mapped);
    };
    loadPosts();
    return () => {
      isMounted = false;
    };
  }, []);

  const socialPosts = useMemo(() => posts.filter((post) => post.type === 'SOCIAL'), [posts]);
  const sosPosts = useMemo(() => posts.filter((post) => post.type === 'PERDIDO'), [posts]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()}>
            <Feather name="arrow-left" size={18} color={stylesVars.text} />
          </Pressable>
          <Text style={styles.headerTitle}>Mis publicaciones</Text>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.profileRow}>
          <View style={styles.avatarPlaceholder}>
            <Feather name="user" size={16} color={stylesVars.muted} />
          </View>
          <View>
            <Text style={styles.profileName}>Usuario</Text>
            <Text style={styles.profileMeta}>Tarija, Bolivia</Text>
          </View>
        </View>

        <View style={styles.tabsRow}>
          <Pressable style={[styles.tabPill, tab === 'SOCIAL' && styles.tabActive]} onPress={() => setTab('SOCIAL')}>
            <Text style={[styles.tabText, tab === 'SOCIAL' && styles.tabTextActive]}>Social</Text>
          </Pressable>
          <Pressable style={[styles.tabPill, tab === 'SOS' && styles.tabActive]} onPress={() => setTab('SOS')}>
            <Text style={[styles.tabText, tab === 'SOS' && styles.tabTextActive]}>SOS</Text>
          </Pressable>
        </View>

        {tab === 'SOCIAL' ? (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Fotos del muro</Text>
              <Text style={styles.sectionMeta}>{socialPosts.length} posts</Text>
            </View>
            <View style={styles.photoGrid}>
              {socialPosts.map((post) => (
                <Image key={post.id} source={{ uri: post.image ?? '' }} style={styles.photo} contentFit="cover" />
              ))}
            </View>
          </>
        ) : (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Alertas SOS</Text>
              <Text style={styles.sectionMeta}>Historial</Text>
            </View>
            <View style={styles.list}>
              {sosPosts.map((post) => {
                const statusColor = post.status === 'ACTIVO' ? '#F05A3A' : '#4CAF50';
                const statusLabel = post.status === 'ACTIVO' ? 'Perdido' : 'Encontrado';
                
                return (
                <Link key={post.id} href={{ pathname: '/(sos)/[postId]' as any, params: { postId: String(post.id) } }} asChild>
                  <Pressable style={styles.alertCard}>
                    {post.image ? (
                      <Image source={{ uri: post.image }} style={styles.alertImage} contentFit="cover" />
                    ) : (
                      <View style={styles.alertImagePlaceholder}>
                        <Feather name="image" size={16} color={stylesVars.muted} />
                      </View>
                    )}
                    <View style={styles.alertInfo}>
                      <Text style={styles.alertTitle}>{post.title || 'Mascota extraviada'}</Text>
                      <View style={styles.alertMetaRow}>
                        <View style={[styles.alertStatus, { backgroundColor: statusColor + '20' }]}>
                          <Text style={[styles.alertStatusText, { color: statusColor }]}>{statusLabel}</Text>
                        </View>
                        <Text style={styles.alertMeta}>Tarija</Text>
                      </View>
                    </View>
                    <Feather name="chevron-right" size={16} color={stylesVars.muted} />
                  </Pressable>
                </Link>
              )})}
            </View>
          </>
        )}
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
  headerSpacer: {
    width: 24,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  avatarPlaceholder: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#F5E8D8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileName: {
    fontSize: 13,
    fontWeight: '700',
    color: stylesVars.text,
  },
  profileMeta: {
    marginTop: 2,
    fontSize: 11,
    color: stylesVars.muted,
  },
  tabsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  tabPill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 16,
    backgroundColor: '#FFF0DA',
    alignItems: 'center',
  },
  tabActive: {
    backgroundColor: stylesVars.primary,
  },
  tabText: {
    fontSize: 12,
    color: stylesVars.muted,
    fontWeight: '600',
  },
  tabTextActive: {
    color: '#FFFFFF',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: stylesVars.text,
  },
  sectionMeta: {
    fontSize: 11,
    color: stylesVars.primary,
    fontWeight: '700',
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  photo: {
    width: '31%',
    height: 90,
    borderRadius: 12,
    backgroundColor: '#F5E8D8',
  },
  list: {
    gap: 12,
  },
  alertCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: stylesVars.card,
    borderRadius: 16,
    padding: 10,
  },
  alertImage: {
    width: 46,
    height: 46,
    borderRadius: 12,
  },
  alertImagePlaceholder: {
    width: 46,
    height: 46,
    borderRadius: 12,
    backgroundColor: '#F5E8D8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  alertInfo: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: stylesVars.text,
  },
  alertMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  alertStatus: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  alertActive: {
    backgroundColor: '#FFF2E5',
  },
  alertResolved: {
    backgroundColor: '#E6F6E9',
  },
  alertStatusText: {
    fontSize: 10,
    color: stylesVars.primary,
    fontWeight: '700',
  },
  alertMeta: {
    fontSize: 11,
    color: stylesVars.muted,
  },
});
