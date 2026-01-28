import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useFocusEffect } from '@react-navigation/native';
import { Link } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { supabase } from '@/src/lib/supabase';

type Post = {
  id: number;
  author: string;
  authorAvatar?: string | null;
  time: string;
  location: string;
  title: string;
  description: string;
  image?: string;
  badge?: string;
  tipo?: string;
  likes: number;
  comments: number;
  liked: boolean;
};

const filters = ['Todos', 'Perdidos', 'Adopciones', 'Eventos'];

const formatTime = (value?: string) => {
  if (!value) return '';
  const date = new Date(value);
  const diff = Date.now() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  return `${days}d`;
};

export default function Inicio() {
  const [selectedFilter, setSelectedFilter] = useState(filters[0]);
  const [loading, setLoading] = useState(true);
  const [posts, setPosts] = useState<Post[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let isMounted = true;
    const loadSession = async () => {
      const { data } = await supabase.auth.getSession();
      if (!isMounted) return;
      setUserId(data.session?.user.id ?? null);
    };
    loadSession();
    return () => {
      isMounted = false;
    };
  }, []);

  const loadPosts = useCallback(async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from('posts_feed')
      .select(
        'id, user_id, tipo, estado, titulo, descripcion, fotos_urls, direccion_texto, created_at, author_name, author_avatar_url, like_count, comment_count'
      )
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) {
      setLoading(false);
      return;
    }

    const ids = (data ?? []).map((post) => post.id);
    let likedSet = new Set<number>();

    if (userId && ids.length > 0) {
      const { data: reactions } = await supabase
        .from('reactions')
        .select('post_id')
        .eq('user_id', userId)
        .in('post_id', ids);
      likedSet = new Set((reactions ?? []).map((reaction) => reaction.post_id));
    }

    const mapped = (data ?? [])
      .filter((post) => {
        // Si es tipo PERDIDO, solo mostrar si está ACTIVO
        if (post.tipo === 'PERDIDO' && post.estado !== 'ACTIVO') {
          return false;
        }
        return true;
      })
      .map((post) => {
      const badge = post.tipo === 'PERDIDO' && post.estado === 'ACTIVO' ? 'URGENTE' : undefined;
      return {
        id: post.id,
        author: post.author_name || 'Comunidad Pet',
        authorAvatar: post.author_avatar_url ?? null,
        time: formatTime(post.created_at ?? undefined),
        location: post.direccion_texto || 'Tarija',
        title: post.titulo || 'Publicacion',
        description: post.descripcion || 'Sin descripcion',
        image: post.fotos_urls?.[0],
        badge,
        tipo: post.tipo,
        likes: post.like_count ?? 0,
        comments: post.comment_count ?? 0,
        liked: likedSet.has(post.id),
      };
    });

    setPosts(mapped);
    setLoading(false);
  }, [userId]);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  useFocusEffect(
    useCallback(() => {
      loadPosts();
    }, [loadPosts])
  );

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadPosts();
    setRefreshing(false);
  }, [loadPosts]);

  const handleLikeToggle = async (postId: number) => {
    if (!userId) return;
    const target = posts.find((item) => item.id === postId);
    if (!target) return;

    const nextLiked = !target.liked;
    setPosts((current) =>
      current.map((item) =>
        item.id === postId
          ? {
              ...item,
              liked: nextLiked,
              likes: Math.max(0, item.likes + (nextLiked ? 1 : -1)),
            }
          : item
      )
    );

    if (nextLiked) {
      const { error } = await supabase.from('reactions').insert({
        post_id: postId,
        user_id: userId,
      });
      if (error) {
        setPosts((current) =>
          current.map((item) =>
            item.id === postId
              ? {
                  ...item,
                  liked: false,
                  likes: Math.max(0, item.likes - 1),
                }
              : item
          )
        );
      }
    } else {
      const { error } = await supabase
        .from('reactions')
        .delete()
        .eq('post_id', postId)
        .eq('user_id', userId);
      if (error) {
        setPosts((current) =>
          current.map((item) =>
            item.id === postId
              ? {
                  ...item,
                  liked: true,
                  likes: item.likes + 1,
                }
              : item
          )
        );
      }
    }
  };

  const filteredPosts = useMemo(() => {
    if (selectedFilter === 'Todos') return posts;
    if (selectedFilter === 'Perdidos') return posts.filter((post) => post.tipo === 'PERDIDO');
    if (selectedFilter === 'Adopciones') return posts.filter((post) => post.tipo === 'ADOPCION');
    return posts.filter((post) => post.tipo === 'SOCIAL');
  }, [selectedFilter, posts]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={stylesVars.primary}
            colors={[stylesVars.primary]}
          />
        }>
        <View style={styles.header}>
          <View style={styles.brand}>
            <View style={styles.brandIcon}>
              <Feather name="heart" size={16} color={stylesVars.primary} />
            </View>
            <Text style={styles.brandText}>Pet Tarija</Text>
          </View>
          <Pressable style={styles.headerAction}>
            <Feather name="bell" size={18} color={stylesVars.text} />
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}>
          {filters.map((filter) => {
            const active = filter === selectedFilter;
            return (
              <Pressable
                key={filter}
                style={[styles.filterPill, active && styles.filterPillActive]}
                onPress={() => setSelectedFilter(filter)}>
                <Text style={[styles.filterText, active && styles.filterTextActive]}>{filter}</Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {loading
          ? Array.from({ length: 3 }).map((_, index) => (
              <View key={`skeleton-${index}`} style={styles.card}>
                <View style={styles.skeletonHeader}>
                  <View style={styles.skeletonAvatar} />
                  <View style={styles.skeletonLines}>
                    <View style={styles.skeletonLine} />
                    <View style={[styles.skeletonLine, styles.skeletonLineShort]} />
                  </View>
                </View>
                <View style={styles.skeletonImage} />
                <View style={styles.skeletonBody}>
                  <View style={styles.skeletonLine} />
                  <View style={[styles.skeletonLine, styles.skeletonLineWide]} />
                </View>
              </View>
            ))
          : filteredPosts.map((post) => (
              <Link
                key={post.id}
                href={{ pathname: '/publicacion/[id]', params: { id: String(post.id) } }}
                asChild>
                <Pressable style={styles.card}>
                  <View style={styles.cardHeader}>
                    {post.authorAvatar ? (
                      <Image source={{ uri: post.authorAvatar }} style={styles.avatarImage} contentFit="cover" />
                    ) : (
                      <View style={styles.avatar}>
                        <Text style={styles.avatarText}>{post.author.slice(0, 1)}</Text>
                      </View>
                    )}
                    <View style={styles.cardHeaderInfo}>
                      <Text style={styles.author}>{post.author}</Text>
                      <Text style={styles.meta}>{`${post.time} · ${post.location}`}</Text>
                    </View>
                    <Feather name="more-horizontal" size={18} color={stylesVars.muted} />
                  </View>

                  <View style={styles.imageWrapper}>
                    {post.image ? (
                      <Image source={{ uri: post.image }} style={styles.image} contentFit="cover" />
                    ) : (
                      <View style={styles.imagePlaceholder}>
                        <Feather name="image" size={28} color={stylesVars.muted} />
                      </View>
                    )}
                    {post.badge ? (
                      <View style={styles.badge}>
                        <Text style={styles.badgeText}>{post.badge}</Text>
                      </View>
                    ) : null}
                  </View>

                  <View style={styles.cardBody}>
                    <Text style={styles.postTitle}>{post.title}</Text>
                    <Text style={styles.postDescription}>{post.description}</Text>
                  </View>

                  <View style={styles.cardFooter}>
                    <View style={styles.actionGroup}>
                      <Pressable
                        style={styles.actionItem}
                        onPress={(event) => {
                          event.stopPropagation();
                          handleLikeToggle(post.id);
                        }}>
                        <Feather
                          name="heart"
                          size={16}
                          color={post.liked ? stylesVars.primary : stylesVars.muted}
                        />
                        <Text style={styles.actionText}>{post.likes}</Text>
                      </Pressable>
                      <View style={styles.actionItem}>
                        <Feather name="message-circle" size={16} color={stylesVars.muted} />
                        <Text style={styles.actionText}>{post.comments}</Text>
                      </View>
                    </View>
                    <Feather name="share-2" size={16} color={stylesVars.muted} />
                  </View>
                </Pressable>
              </Link>
            ))}
      </ScrollView>
      <Link href="/publicacion/nueva" asChild>
        <Pressable style={styles.fab}>
          <Feather name="plus" size={22} color="#FFFFFF" />
        </Pressable>
      </Link>
    </SafeAreaView>
  );
}

const stylesVars = {
  background: '#F8F1E9',
  card: '#FFFFFF',
  primary: '#F49A6C',
  text: '#3E2B22',
  muted: '#8B7A6D',
  border: '#EFE2D7',
  shadow: '#E6D9CE',
  pill: '#FFF1E4',
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: stylesVars.background,
  },
  container: {
    paddingHorizontal: 18,
    paddingBottom: 110,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    paddingBottom: 16,
  },
  brand: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FFF1E4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontSize: 18,
    fontWeight: '700',
    color: stylesVars.text,
  },
  headerAction: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFF8F1',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: stylesVars.shadow,
    shadowOpacity: 0.4,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 4 },
  },
  filterRow: {
    gap: 10,
    paddingBottom: 14,
  },
  filterPill: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: stylesVars.pill,
  },
  filterPillActive: {
    backgroundColor: stylesVars.primary,
  },
  filterText: {
    color: stylesVars.muted,
    fontSize: 13,
    fontWeight: '600',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  card: {
    backgroundColor: stylesVars.card,
    borderRadius: 22,
    padding: 14,
    marginBottom: 16,
    shadowColor: stylesVars.shadow,
    shadowOpacity: 0.6,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 2,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 12,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFE9DA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  avatarText: {
    fontWeight: '700',
    color: stylesVars.primary,
  },
  cardHeaderInfo: {
    flex: 1,
  },
  author: {
    fontSize: 14,
    fontWeight: '700',
    color: stylesVars.text,
  },
  meta: {
    fontSize: 12,
    color: stylesVars.muted,
    marginTop: 2,
  },
  imageWrapper: {
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: 210,
  },
  imagePlaceholder: {
    height: 210,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F6ECE3',
  },
  badge: {
    position: 'absolute',
    top: 12,
    right: 12,
    backgroundColor: '#F7A46C',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 12,
  },
  badgeText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  cardBody: {
    marginTop: 12,
    gap: 6,
  },
  postTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: stylesVars.text,
  },
  postDescription: {
    fontSize: 13,
    color: stylesVars.muted,
    lineHeight: 18,
  },
  cardFooter: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionGroup: {
    flexDirection: 'row',
    gap: 16,
  },
  actionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  actionText: {
    fontSize: 12,
    color: stylesVars.muted,
    fontWeight: '600',
  },
  skeletonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  skeletonAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#F2E6DC',
  },
  skeletonLines: {
    flex: 1,
    gap: 6,
  },
  skeletonLine: {
    height: 10,
    borderRadius: 6,
    backgroundColor: '#F2E6DC',
  },
  skeletonLineShort: {
    width: '55%',
  },
  skeletonLineWide: {
    width: '80%',
  },
  skeletonImage: {
    height: 200,
    borderRadius: 18,
    backgroundColor: '#F2E6DC',
    marginBottom: 12,
  },
  skeletonBody: {
    gap: 8,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 90,
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: stylesVars.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: stylesVars.primary,
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
});
