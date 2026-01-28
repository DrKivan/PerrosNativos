import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as Location from 'expo-location';
import { Link, router } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MapCircle, MapMarker, MapView } from '@/components/ui/map-view';

import { supabase } from '@/src/lib/supabase';

type SosPost = {
  id: number;
  title: string;
  petName: string;
  image?: string;
  locationText: string;
  time: string;
  urgent: boolean;
  coordinate?: { latitude: number; longitude: number };
};

const radiusOptions = [1000, 3000, 5000, 0];
const radiusLabels = ['1km', '3km', '5km', 'All area'];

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

const parseWkbPoint = (hex: string) => {
  const clean = hex.startsWith('\\x') ? hex.slice(2) : hex;
  if (!/^[0-9a-fA-F]+$/.test(clean) || clean.length < 32) return undefined;
  const bytes = new Uint8Array(clean.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    bytes[i] = Number.parseInt(clean.slice(i * 2, i * 2 + 2), 16);
  }
  const view = new DataView(bytes.buffer);
  const littleEndian = view.getUint8(0) === 1;
  let offset = 1;
  const type = view.getUint32(offset, littleEndian);
  offset += 4;
  const hasSrid = (type & 0x20000000) !== 0;
  if (hasSrid) offset += 4;
  const x = view.getFloat64(offset, littleEndian);
  const y = view.getFloat64(offset + 8, littleEndian);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return undefined;
  return { longitude: x, latitude: y };
};

const parsePoint = (value?: unknown) => {
  if (!value) return undefined;
  if (typeof value === 'string') {
    const match = value.match(/POINT\((-?\d+\.?\d*) (-?\d+\.?\d*)\)/);
    if (match) return { longitude: Number(match[1]), latitude: Number(match[2]) };
    return parseWkbPoint(value);
  }
  if (typeof value === 'object' && value !== null && 'coordinates' in value) {
    const coords = (value as { coordinates?: number[] }).coordinates;
    if (Array.isArray(coords) && coords.length >= 2) {
      return { longitude: Number(coords[0]), latitude: Number(coords[1]) };
    }
  }
  return undefined;
};

export default function Sos() {
  const [radiusIndex, setRadiusIndex] = useState(0);
  const [searchText, setSearchText] = useState('');
  const [loading, setLoading] = useState(true);
  const [posts, setPosts] = useState<SosPost[]>([]);
  const [selectedPostId, setSelectedPostId] = useState<number | null>(null);
  const [region, setRegion] = useState({
    latitude: -21.5355,
    longitude: -64.7295,
    latitudeDelta: 0.06,
    longitudeDelta: 0.06,
  });
  const radius = radiusOptions[radiusIndex];

  const loadPosts = useCallback(
    async (centerLat?: number, centerLon?: number) => {
      setLoading(true);
      const radius = radiusOptions[radiusIndex];
      if (centerLat !== undefined && centerLon !== undefined && radius > 0) {
        const { data, error } = await supabase.rpc('get_nearby_posts', {
          lat: centerLat,
          long: centerLon,
          radius_meters: radius,
          only_tipo: 'PERDIDO',
        });

        if (!error && data) {
          const ids = (data ?? []).map((post: any) => post.id);
          let coordsMap = new Map<number, { latitude: number; longitude: number }>();

          if (ids.length > 0) {
            const { data: coordsRows } = await supabase
              .from('posts')
              .select('id, ubicacion')
              .in('id', ids);
            coordsRows?.forEach((row: any) => {
              const coordinate = parsePoint(row.ubicacion);
              if (coordinate) coordsMap.set(row.id, coordinate);
            });
          }

          const mapped = (data ?? [])
            .filter((post: any) => post.estado === 'ACTIVO')
            .map((post: any) => {
            const coordinate = coordsMap.get(post.id) ?? parsePoint(post.ubicacion);
            const imageUrl = Array.isArray(post.fotos_urls)
              ? post.fotos_urls[0]
              : post.fotos_urls || undefined;
            return {
              id: post.id,
              title: post.titulo || 'Mascota perdida',
              petName: post.titulo || 'Mascota',
              image: imageUrl,
              locationText: post.direccion_texto || 'Tarija',
              time: formatTime(post.created_at ?? undefined),
              urgent: post.estado === 'ACTIVO',
              coordinate,
            };
          });
          setPosts(mapped);
        }
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('posts')
        .select('id, titulo, fotos_urls, direccion_texto, created_at, estado, ubicacion')
        .eq('tipo', 'PERDIDO')
        .eq('estado', 'ACTIVO')
        .order('created_at', { ascending: false })
        .limit(20);

      if (!error && data) {
        const mapped = (data ?? []).map((post) => {
          const coordinate = parsePoint(post.ubicacion);
          const imageUrl = Array.isArray(post.fotos_urls)
            ? post.fotos_urls[0]
            : (post.fotos_urls as string | null) || undefined;
          return {
            id: post.id,
            title: post.titulo || 'Mascota perdida',
            petName: post.titulo || 'Mascota',
            image: imageUrl,
            locationText: post.direccion_texto || 'Tarija',
            time: formatTime(post.created_at ?? undefined),
            urgent: post.estado === 'ACTIVO',
            coordinate,
          };
        });
        setPosts(mapped);
      }
      setLoading(false);
    },
    [radiusIndex]
  );

  useEffect(() => {
    let isMounted = true;
    const loadLocation = async () => {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) {
        if (isMounted) loadPosts();
        return;
      }
      const current = await Location.getCurrentPositionAsync({});
      if (!isMounted) return;
      const nextRegion = {
        latitude: current.coords.latitude,
        longitude: current.coords.longitude,
        latitudeDelta: 0.04,
        longitudeDelta: 0.04,
      };
      setRegion(nextRegion);
      loadPosts(nextRegion.latitude, nextRegion.longitude);
    };
    loadLocation();
    return () => {
      isMounted = false;
    };
  }, [loadPosts]);

  useEffect(() => {
    loadPosts(region.latitude, region.longitude);
    setSelectedPostId(null);
  }, [radiusIndex, loadPosts, region.latitude, region.longitude]);

  useEffect(() => {
    if (selectedPostId && !posts.some((post) => post.id === selectedPostId)) {
      setSelectedPostId(null);
    }
  }, [posts, selectedPostId]);

  const filteredPosts = useMemo(() => {
    if (!searchText.trim()) return posts;
    const query = searchText.toLowerCase();
    return posts.filter((post) =>
      [post.title, post.locationText].some((value) => value.toLowerCase().includes(query))
    );
  }, [posts, searchText]);

  const selectedPost = useMemo(
    () => (selectedPostId ? posts.find((post) => post.id === selectedPostId) ?? null : null),
    [posts, selectedPostId]
  );

  const handleContact = useCallback(async (postId: number) => {
    const { data, error } = await supabase.rpc('get_contact_for_post', { post_id: postId });
    if (error || !data || !Array.isArray(data) || !data[0]?.telefono) {
      Alert.alert('Contacto', 'No hay telefono disponible para esta alerta.');
      return;
    }
    const phone = data[0].telefono as string;
    Alert.alert('Contacto', phone, [
      { text: 'Cerrar', style: 'cancel' },
      {
        text: 'Llamar',
        onPress: () => {
          const sanitized = phone.replace(/\s+/g, '');
          Linking.openURL(`tel:${sanitized}`);
        },
      },
    ]);
  }, []);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.header}>
        <Pressable style={styles.iconButton}>
          <Feather name="arrow-left" size={18} color={stylesVars.text} />
        </Pressable>
        <Text style={styles.headerTitle}>SOS Map Tarija</Text>
        <Pressable style={styles.iconButton}>
          <Feather name="bell" size={18} color={stylesVars.text} />
        </Pressable>
      </View>

      <View style={styles.radiusRow}>
        {radiusOptions.map((_, index) => {
          const active = index === radiusIndex;
          return (
            <Pressable
              key={radiusLabels[index]}
              style={[styles.radiusPill, active && styles.radiusPillActive]}
              onPress={() => setRadiusIndex(index)}>
              <Text style={[styles.radiusText, active && styles.radiusTextActive]}>
                {radiusLabels[index]}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <View style={styles.mapCard}>
        <MapView
          style={styles.map}
          region={region}
          showsUserLocation
          onRegionChangeComplete={setRegion}
          onPress={() => setSelectedPostId(null)}>
          {radius > 0 ? (
            <MapCircle
              center={{ latitude: region.latitude, longitude: region.longitude }}
              radius={radius}
              strokeColor="#F39A2B"
              fillColor="rgba(243, 154, 43, 0.12)"
              strokeWidth={2}
            />
          ) : null}
          {filteredPosts.map((post) =>
            post.coordinate ? (
              <MapMarker
                key={post.id}
                coordinate={post.coordinate}
                title={post.petName}
                description={post.locationText}
                onPress={() => {
                  setSelectedPostId(post.id);
                  setRegion((current) => ({
                    ...current,
                    latitude: post.coordinate?.latitude ?? current.latitude,
                    longitude: post.coordinate?.longitude ?? current.longitude,
                  }));
                }}
              />
            ) : null
          )}
        </MapView>

        <View style={styles.searchBar}>
          <Feather name="search" size={16} color={stylesVars.muted} />
          <TextInput
            placeholder="Buscar zona..."
            placeholderTextColor={stylesVars.placeholder}
            style={styles.searchInput}
            value={searchText}
            onChangeText={setSearchText}
          />
        </View>

        <View style={styles.zoomControls}>
          <Pressable
            style={styles.zoomButton}
            onPress={() =>
              setRegion((current) => ({
                ...current,
                latitudeDelta: current.latitudeDelta * 0.8,
                longitudeDelta: current.longitudeDelta * 0.8,
              }))
            }>
            <Feather name="plus" size={18} color={stylesVars.text} />
          </Pressable>
          <Pressable
            style={styles.zoomButton}
            onPress={() =>
              setRegion((current) => ({
                ...current,
                latitudeDelta: current.latitudeDelta * 1.2,
                longitudeDelta: current.longitudeDelta * 1.2,
              }))
            }>
            <Feather name="minus" size={18} color={stylesVars.text} />
          </Pressable>
        </View>

        {selectedPost ? (
          <View style={styles.previewCard}>
            {selectedPost.image ? (
              <Image source={{ uri: selectedPost.image }} style={styles.previewImage} contentFit="cover" />
            ) : (
              <View style={styles.previewImagePlaceholder}>
                <Feather name="image" size={18} color={stylesVars.muted} />
              </View>
            )}
            <View style={styles.previewInfo}>
              <Text style={styles.previewTitle}>{selectedPost.title}</Text>
              <Text style={styles.previewMeta}>{selectedPost.locationText}</Text>
              <Text style={styles.previewMeta}>
                {selectedPost.time} · {selectedPost.urgent ? 'Activo' : 'Resuelto'}
              </Text>
            </View>
            <Link href={{ pathname: '/(sos)/[postId]', params: { postId: String(selectedPost.id) } }} asChild>
              <Pressable style={styles.previewButton}>
                <Text style={styles.previewButtonText}>Ver alerta</Text>
              </Pressable>
            </Link>
          </View>
        ) : null}

        <Link href="/(sos)/crear" asChild>
          <Pressable style={styles.ctaButton}>
            <Feather name="radio" size={18} color="#FFFFFF" />
            <Text style={styles.ctaText}>Crear alerta SOS</Text>
          </Pressable>
        </Link>
      </View>

      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>Mascotas perdidas cercanas</Text>
        <Text style={styles.listAction}>Ver todo</Text>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.cardRow}>
        {loading
          ? Array.from({ length: 3 }).map((_, index) => (
              <View key={`sos-skel-${index}`} style={styles.listSkeleton} />
            ))
          : filteredPosts.map((post) => (
              <Pressable
                key={post.id}
                style={styles.listCard}
                onPress={() =>
                  router.push({ pathname: '/(sos)/[postId]', params: { postId: String(post.id) } })
                }>
                  {post.image ? (
                    <Image source={{ uri: post.image }} style={styles.listImage} contentFit="cover" />
                  ) : (
                    <View style={styles.listImagePlaceholder}>
                      <Feather name="image" size={22} color={stylesVars.muted} />
                    </View>
                  )}
                  <View style={styles.listBadgeRow}>
                  <View style={styles.listBadge}>
                    <Text style={styles.listBadgeText}>{post.urgent ? 'URGENTE' : 'VISTO'}</Text>
                  </View>
                  </View>
                  <Text style={styles.listName}>{post.petName}</Text>
                  <View style={styles.listMetaRow}>
                    <Feather name="map-pin" size={12} color={stylesVars.muted} />
                    <Text style={styles.listMetaText}>{`${post.locationText} · ${post.time}`}</Text>
                  </View>
                  <View style={styles.listFooter}>
                    <Pressable
                      style={styles.contactButton}
                      onPress={(event) => {
                        event.stopPropagation?.();
                        handleContact(post.id);
                      }}>
                      <Text style={styles.contactText}>Contactar</Text>
                    </Pressable>
                  </View>
                </Pressable>
            ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const stylesVars = {
  background: '#F8F1E9',
  card: '#FFFFFF',
  primary: '#F39A2B',
  primarySoft: '#FBE6C6',
  text: '#2F1F16',
  muted: '#8B7A6D',
  placeholder: '#B6A79A',
  border: '#EFE2D7',
  shadow: '#E6D9CE',
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: stylesVars.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingTop: 8,
    paddingBottom: 10,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: stylesVars.text,
  },
  iconButton: {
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
  radiusRow: {
    flexDirection: 'row',
    gap: 10,
    paddingHorizontal: 18,
    paddingBottom: 12,
  },
  radiusPill: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: '#FFF0DA',
  },
  radiusPillActive: {
    backgroundColor: stylesVars.primary,
  },
  radiusText: {
    fontSize: 13,
    color: stylesVars.muted,
    fontWeight: '600',
  },
  radiusTextActive: {
    color: '#FFFFFF',
  },
  mapCard: {
    marginHorizontal: 18,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    shadowColor: stylesVars.shadow,
    shadowOpacity: 0.5,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 10 },
  },
  map: {
    height: 320,
  },
  searchBar: {
    position: 'absolute',
    top: 16,
    left: 16,
    right: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: stylesVars.shadow,
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
  },
  searchInput: {
    flex: 1,
    fontSize: 13,
    color: stylesVars.text,
  },
  zoomControls: {
    position: 'absolute',
    right: 14,
    top: 80,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    overflow: 'hidden',
  },
  zoomButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 1,
    borderBottomColor: stylesVars.border,
  },
  previewCard: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 68,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 10,
    shadowColor: stylesVars.shadow,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  previewImage: {
    width: 56,
    height: 56,
    borderRadius: 12,
  },
  previewImagePlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 12,
    backgroundColor: '#F5E8D8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewInfo: {
    flex: 1,
  },
  previewTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: stylesVars.text,
  },
  previewMeta: {
    marginTop: 4,
    fontSize: 11,
    color: stylesVars.muted,
  },
  previewButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: stylesVars.primary,
  },
  previewButtonText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  ctaButton: {
    position: 'absolute',
    alignSelf: 'center',
    bottom: 16,
    backgroundColor: stylesVars.primary,
    borderRadius: 20,
    paddingVertical: 12,
    paddingHorizontal: 24,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    shadowColor: stylesVars.primary,
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
  },
  ctaText: {
    color: '#FFFFFF',
    fontWeight: '700',
    fontSize: 14,
  },
  listHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 16,
    paddingHorizontal: 18,
  },
  listTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: stylesVars.text,
  },
  listAction: {
    fontSize: 12,
    color: stylesVars.primary,
    fontWeight: '700',
  },
  cardRow: {
    paddingHorizontal: 18,
    paddingVertical: 12,
    gap: 12,
  },
  listCard: {
    width: 190,
    borderRadius: 20,
    backgroundColor: stylesVars.card,
    padding: 10,
    shadowColor: stylesVars.shadow,
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
  },
  listImage: {
    width: '100%',
    height: 120,
    borderRadius: 16,
  },
  listImagePlaceholder: {
    width: '100%',
    height: 120,
    borderRadius: 16,
    backgroundColor: '#F5E8D8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  listBadgeRow: {
    position: 'absolute',
    top: 14,
    left: 14,
  },
  listBadge: {
    backgroundColor: '#F05A3A',
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  listBadgeText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  listName: {
    marginTop: 10,
    fontSize: 14,
    fontWeight: '700',
    color: stylesVars.text,
  },
  listMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  listMetaText: {
    fontSize: 11,
    color: stylesVars.muted,
  },
  listFooter: {
    marginTop: 10,
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  contactButton: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: stylesVars.primarySoft,
  },
  contactText: {
    color: stylesVars.primary,
    fontSize: 11,
    fontWeight: '700',
  },
  listSkeleton: {
    width: 190,
    height: 210,
    borderRadius: 20,
    backgroundColor: '#F2E6DC',
  },
});
