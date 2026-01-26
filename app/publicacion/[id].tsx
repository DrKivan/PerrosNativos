import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { supabase } from '@/src/lib/supabase';

type PostDetail = {
  id: number;
  author: string;
  authorAvatar?: string | null;
  location: string;
  time: string;
  title: string;
  description: string;
  image?: string;
  badge?: string;
  likes: number;
  comments: number;
  liked: boolean;
};

type CommentItem = {
  id: number;
  name: string;
  time: string;
  text: string;
};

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

export default function PublicacionDetalle() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [post, setPost] = useState<PostDetail | null>(null);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [sending, setSending] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  const fetchComments = async (postId: number) => {
    const { data: commentRows } = await supabase
      .from('comments')
      .select('id, contenido, created_at, user_id, profiles(full_name, avatar_url)')
      .eq('post_id', postId)
      .order('created_at', { ascending: false })
      .limit(10);

    const mappedComments = (commentRows ?? []).map((comment) => {
      const profile = Array.isArray(comment.profiles) ? comment.profiles[0] : comment.profiles;
      return {
        id: comment.id,
        name: profile?.full_name || 'Comunidad',
        time: formatTime(comment.created_at ?? undefined),
        text: comment.contenido,
      };
    });

    setComments(mappedComments);
  };

  useEffect(() => {
    let isMounted = true;

    const loadDetail = async () => {
      if (!id) return;
      const { data: sessionData } = await supabase.auth.getSession();
      if (!isMounted) return;
      setUserId(sessionData.session?.user.id ?? null);
      setLoading(true);
      const { data, error } = await supabase
        .from('posts_feed')
        .select(
          'id, user_id, tipo, estado, titulo, descripcion, fotos_urls, direccion_texto, created_at, author_name, author_avatar_url, like_count, comment_count'
        )
        .eq('id', Number(id))
        .single();

      if (!isMounted) return;

      let liked = false;
      if (sessionData.session?.user.id) {
        const { data: reaction } = await supabase
          .from('reactions')
          .select('id')
          .eq('post_id', Number(id))
          .eq('user_id', sessionData.session.user.id)
          .maybeSingle();
        liked = !!reaction;
      }

      if (!error && data) {
        const badge = data.tipo === 'PERDIDO' && data.estado === 'ACTIVO' ? 'URGENTE' : undefined;
        setPost({
          id: data.id,
          author: data.author_name || 'Comunidad Pet',
          authorAvatar: data.author_avatar_url ?? null,
          location: data.direccion_texto || 'Tarija',
          time: formatTime(data.created_at ?? undefined),
          title: data.titulo || 'Publicacion',
          description: data.descripcion || 'Sin descripcion',
          image: data.fotos_urls?.[0],
          badge,
          likes: data.like_count ?? 0,
          comments: data.comment_count ?? 0,
          liked,
        });
      }

      await fetchComments(Number(id));
      setLoading(false);
    };

    loadDetail();

    return () => {
      isMounted = false;
    };
  }, [id]);

  const fallbackPost = useMemo<PostDetail>(
    () => ({
      id: 0,
      author: 'Comunidad Pet',
      authorAvatar: null,
      location: 'Tarija',
      time: '',
      title: 'Publicacion',
      description: 'Sin descripcion',
      likes: 0,
      comments: 0,
      liked: false,
    }),
    []
  );

  const visiblePost = post ?? fallbackPost;

  const handleSend = async () => {
    if (!message.trim() || !id || sending) return;
    setSending(true);

    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) {
      setSending(false);
      return;
    }

    const { error } = await supabase.from('comments').insert({
      post_id: Number(id),
      user_id: userData.user.id,
      contenido: message.trim(),
    });

    setSending(false);

    if (!error) {
      setMessage('');
      await fetchComments(Number(id));
      setPost((current) =>
        current
          ? {
              ...current,
              comments: current.comments + 1,
            }
          : current
      );
    }
  };

  const handleLikeToggle = async () => {
    if (!userId || !post) return;
    const nextLiked = !post.liked;
    setPost({
      ...post,
      liked: nextLiked,
      likes: Math.max(0, post.likes + (nextLiked ? 1 : -1)),
    });

    if (nextLiked) {
      const { error } = await supabase.from('reactions').insert({
        post_id: post.id,
        user_id: userId,
      });
      if (error) {
        setPost({
          ...post,
          liked: false,
          likes: Math.max(0, post.likes - 1),
        });
      }
    } else {
      const { error } = await supabase
        .from('reactions')
        .delete()
        .eq('post_id', post.id)
        .eq('user_id', userId);
      if (error) {
        setPost({
          ...post,
          liked: true,
          likes: post.likes + 1,
        });
      }
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Feather name="arrow-left" size={20} color={stylesVars.text} />
          </Pressable>
          <Text style={styles.headerTitle}>Detalle de publicacion</Text>
          <View style={styles.headerSpacer} />
        </View>

        {loading ? (
          <View style={styles.card}>
            <View style={styles.skeletonHeader}>
              <View style={styles.skeletonAvatar} />
              <View style={styles.skeletonLines}>
                <View style={styles.skeletonLine} />
                <View style={[styles.skeletonLine, styles.skeletonLineShort]} />
              </View>
              <View style={styles.skeletonButton} />
            </View>
            <View style={styles.skeletonImage} />
            <View style={styles.skeletonBody}>
              <View style={styles.skeletonLine} />
              <View style={[styles.skeletonLine, styles.skeletonLineWide]} />
            </View>
          </View>
        ) : (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            {visiblePost.authorAvatar ? (
              <Image source={{ uri: visiblePost.authorAvatar }} style={styles.avatarImage} contentFit="cover" />
            ) : (
              <View style={styles.avatar}>
                <Text style={styles.avatarText}>{visiblePost.author.slice(0, 1)}</Text>
              </View>
            )}
            <View style={styles.cardHeaderInfo}>
              <Text style={styles.author}>{visiblePost.author}</Text>
              <Text style={styles.meta}>{visiblePost.location}</Text>
            </View>
            <Pressable style={styles.followButton}>
              <Text style={styles.followText}>Seguir</Text>
            </Pressable>
          </View>

          <View style={styles.imageWrapper}>
            {visiblePost.image ? (
              <Image source={{ uri: visiblePost.image }} style={styles.image} contentFit="cover" />
            ) : (
              <View style={styles.imagePlaceholder}>
                <Feather name="image" size={28} color={stylesVars.muted} />
              </View>
            )}
            {visiblePost.badge ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{visiblePost.badge}</Text>
              </View>
            ) : null}
          </View>

          <View style={styles.cardBody}>
            <Text style={styles.postTitle}>{visiblePost.title}</Text>
            <Text style={styles.postDescription}>{visiblePost.description}</Text>
            {visiblePost.time ? (
              <Text style={styles.postMeta}>Publicado hace {visiblePost.time}</Text>
            ) : null}
          </View>

          <View style={styles.cardFooter}>
            <View style={styles.actionGroup}>
              <Pressable style={styles.actionItem} onPress={handleLikeToggle}>
                <Feather
                  name="heart"
                  size={16}
                  color={visiblePost.liked ? stylesVars.primary : stylesVars.muted}
                />
                <Text style={styles.actionText}>{visiblePost.likes}</Text>
              </Pressable>
              <View style={styles.actionItem}>
                <Feather name="message-circle" size={16} color={stylesVars.muted} />
                <Text style={styles.actionText}>{visiblePost.comments}</Text>
              </View>
            </View>
            <Feather name="share-2" size={16} color={stylesVars.muted} />
          </View>
        </View>
        )}

        <View style={styles.commentsHeader}>
          <Text style={styles.commentsTitle}>Ayuda de la comunidad</Text>
          <Text style={styles.commentsMeta}>{visiblePost.comments} comentarios</Text>
        </View>

        <View style={styles.commentsList}>
          {comments.map((comment) => (
            <View key={comment.id} style={styles.commentCard}>
              <View style={styles.commentAvatar}>
                <Text style={styles.commentAvatarText}>{comment.name.slice(0, 1)}</Text>
              </View>
              <View style={styles.commentContent}>
                <View style={styles.commentHeader}>
                  <Text style={styles.commentName}>{comment.name}</Text>
                <Text style={styles.commentTime}>{comment.time}</Text>
                </View>
                <Text style={styles.commentText}>{comment.text}</Text>
                <View style={styles.commentActions}>
                  <Text style={styles.commentAction}>Me gusta</Text>
                  <Text style={styles.commentAction}>Responder</Text>
                </View>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>

      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder="Agrega un comentario..."
          placeholderTextColor={stylesVars.placeholder}
          value={message}
          onChangeText={setMessage}
        />
        <Pressable
          style={[styles.sendButton, (!message.trim() || sending) && styles.sendButtonDisabled]}
          onPress={handleSend}
          disabled={!message.trim() || sending}>
          <Feather name="send" size={18} color="#FFFFFF" />
        </Pressable>
      </View>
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
  placeholder: '#B6A79A',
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
    paddingTop: 8,
    paddingBottom: 16,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFF8F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: stylesVars.text,
  },
  headerSpacer: {
    width: 36,
  },
  card: {
    backgroundColor: stylesVars.card,
    borderRadius: 22,
    padding: 14,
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
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFE9DA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: 38,
    height: 38,
    borderRadius: 19,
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
  followButton: {
    borderRadius: 12,
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: '#FFF1E4',
  },
  followText: {
    color: stylesVars.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  imageWrapper: {
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
  },
  image: {
    width: '100%',
    height: 240,
  },
  imagePlaceholder: {
    height: 240,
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
  postMeta: {
    fontSize: 12,
    color: stylesVars.muted,
    marginTop: 4,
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
  commentsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 18,
    marginBottom: 12,
  },
  commentsTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: stylesVars.text,
  },
  commentsMeta: {
    fontSize: 12,
    color: stylesVars.muted,
  },
  commentsList: {
    gap: 14,
  },
  commentCard: {
    flexDirection: 'row',
    gap: 12,
  },
  commentAvatar: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFE9DA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  commentAvatarText: {
    color: stylesVars.primary,
    fontWeight: '700',
  },
  commentContent: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 12,
    shadowColor: stylesVars.shadow,
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
    elevation: 1,
  },
  commentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  commentName: {
    fontSize: 13,
    fontWeight: '700',
    color: stylesVars.text,
  },
  commentTime: {
    fontSize: 11,
    color: stylesVars.muted,
  },
  commentText: {
    marginTop: 6,
    fontSize: 12,
    color: stylesVars.muted,
    lineHeight: 16,
  },
  commentActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  commentAction: {
    fontSize: 11,
    color: stylesVars.primary,
    fontWeight: '600',
  },
  inputBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#FFF8F1',
    borderTopWidth: 1,
    borderTopColor: stylesVars.border,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  input: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: stylesVars.border,
    color: stylesVars.text,
  },
  sendButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: stylesVars.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sendButtonDisabled: {
    opacity: 0.6,
  },
  skeletonHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  skeletonAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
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
    width: '60%',
  },
  skeletonLineWide: {
    width: '80%',
  },
  skeletonButton: {
    width: 60,
    height: 22,
    borderRadius: 10,
    backgroundColor: '#F2E6DC',
  },
  skeletonImage: {
    height: 220,
    borderRadius: 18,
    backgroundColor: '#F2E6DC',
    marginBottom: 12,
  },
  skeletonBody: {
    gap: 8,
  },
});
