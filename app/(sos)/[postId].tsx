import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Linking,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { MapMarker, MapView } from '@/components/ui/map-view';

import { supabase } from '@/src/lib/supabase';

type SosDetail = {
  id: number;
  title: string;
  subtitle: string;
  description: string;
  image?: string;
  locationText: string;
  time: string;
  urgent: boolean;
  coordinate?: { latitude: number; longitude: number };
};

type Sighting = {
  id: number;
  label: string;
  coordinate: { latitude: number; longitude: number };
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

const normalizeImageUrl = (value: unknown) => {
  if (!value) return undefined;
  if (Array.isArray(value)) return normalizeImageUrl(value[0]);
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        return normalizeImageUrl(parsed);
      } catch {
        return trimmed.replace('http://', 'https://');
      }
    }
    return trimmed.replace('http://', 'https://');
  }
  return undefined;
};

export default function SosDetalle() {
  const { postId } = useLocalSearchParams<{ postId: string }>();
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<SosDetail | null>(null);
  const [sightings, setSightings] = useState<Sighting[]>([]);
  const [contactPhone, setContactPhone] = useState<string | null>(null);
  const [region, setRegion] = useState({
    latitude: -21.5355,
    longitude: -64.7295,
    latitudeDelta: 0.06,
    longitudeDelta: 0.06,
  });

  const handleCall = async () => {
    if (!postId) return;
    const phone = contactPhone;
    if (!phone) {
      Alert.alert('Contacto', 'No hay telefono disponible para esta alerta.');
      return;
    }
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
  };

  const handleNavigate = () => {
    if (!detail?.coordinate && !detail?.locationText) return;
    const destination = detail?.coordinate
      ? `${detail.coordinate.latitude},${detail.coordinate.longitude}`
      : encodeURIComponent(detail.locationText || 'Tarija, Bolivia');
    const url = detail?.coordinate
      ? `https://www.google.com/maps/dir/?api=1&destination=${destination}`
      : `https://www.google.com/maps/search/?api=1&query=${destination}`;
    Linking.openURL(url);
  };

  useEffect(() => {
    let isMounted = true;
    const loadDetail = async () => {
      if (!postId) return;
      setLoading(true);
      const { data, error } = await supabase
        .from('posts')
        .select('id, titulo, descripcion, fotos_urls, direccion_texto, created_at, estado, ubicacion')
        .eq('id', Number(postId))
        .single();

      if (!isMounted) return;

      if (!error && data) {
        const coordinate = parsePoint(data.ubicacion);
        const imageUrl = normalizeImageUrl(data.fotos_urls);
        const detailData: SosDetail = {
          id: data.id,
          title: data.titulo || 'Mascota perdida',
          subtitle: 'Golden Retriever',
          description: data.descripcion || 'Sin descripcion',
          image: imageUrl,
          locationText: data.direccion_texto || 'Tarija',
          time: formatTime(data.created_at ?? undefined),
          urgent: data.estado === 'ACTIVO',
          coordinate,
        };
        setDetail(detailData);
        if (!imageUrl) {
          console.warn('sos-detail: missing image url', data.fotos_urls);
        }

        if (coordinate) {
          setRegion({
            latitude: coordinate.latitude,
            longitude: coordinate.longitude,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
          });
        }
      }

      const { data: contactRows, error: contactError } = await supabase.rpc('get_contact_for_post', {
        post_id: Number(postId),
      });
      if (!isMounted) return;
      if (contactError || !contactRows || !Array.isArray(contactRows) || !contactRows[0]?.telefono) {
        setContactPhone(null);
      } else {
        setContactPhone(contactRows[0].telefono as string);
      }

      const { data: sightingRows } = await supabase
        .from('sightings')
        .select('id, ubicacion_avistamiento, created_at')
        .eq('post_id', Number(postId))
        .order('created_at', { ascending: false })
        .limit(5);

      const mappedSightings = (sightingRows ?? [])
        .map((row) => {
          const coordinate = parsePoint(row.ubicacion_avistamiento);
          if (!coordinate) return null;
          return {
            id: row.id,
            label: `Avistamiento · ${formatTime(row.created_at ?? undefined)}`,
            coordinate,
          };
        })
        .filter(Boolean) as Sighting[];

      setSightings(mappedSightings);
      setLoading(false);
    };

    loadDetail();

    return () => {
      isMounted = false;
    };
  }, [postId]);

  const detailView = detail ?? {
    id: 0,
    title: 'Mascota perdida',
    subtitle: 'Raza',
    description: '',
    image: undefined,
    locationText: 'Tarija',
    time: '',
    urgent: false,
  };

  const countLabel = useMemo(() => `${sightings.length} avistamientos`, [sightings.length]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.heroCard}>
          {detailView.image ? (
            <Image
              source={{ uri: detailView.image }}
              style={styles.heroImage}
              contentFit="cover"
              cachePolicy="memory-disk"
              transition={200}
            />
          ) : (
            <View style={styles.heroPlaceholder}>
              <Feather name="image" size={30} color={stylesVars.muted} />
            </View>
          )}
          <Pressable style={styles.heroBack} onPress={() => router.back()}>
            <Feather name="arrow-left" size={18} color={stylesVars.text} />
          </Pressable>
          <Pressable style={styles.heroShare}>
            <Feather name="share-2" size={18} color={stylesVars.text} />
          </Pressable>
          {detailView.urgent ? (
            <View style={styles.heroBadge}>
              <Text style={styles.heroBadgeText}>URGENTE</Text>
            </View>
          ) : null}
        </View>

        <View style={styles.detailBlock}>
          <View style={styles.detailRow}>
            <Text style={styles.detailTitle}>{detailView.title}</Text>
            <View style={styles.timeChip}>
              <Feather name="clock" size={12} color={stylesVars.primary} />
              <Text style={styles.timeText}>{detailView.time || 'Reciente'}</Text>
            </View>
          </View>
          <Text style={styles.subtitle}>{detailView.subtitle}</Text>
          <View style={styles.locationRow}>
            <Feather name="map-pin" size={14} color={stylesVars.muted} />
            <Text style={styles.locationText}>{detailView.locationText}</Text>
          </View>
          <Text style={styles.description}>{detailView.description}</Text>
        </View>

        <View style={styles.sightingHeader}>
          <Text style={styles.sectionTitle}>Ubicaciones de avistamiento</Text>
          <Text style={styles.sectionMeta}>{countLabel}</Text>
        </View>

        <View style={styles.mapCard}>
          <MapView style={styles.map} region={region}>
            {detailView.coordinate ? (
              <MapMarker coordinate={detailView.coordinate} pinColor={stylesVars.primary} />
            ) : null}
            {sightings.map((sighting) => (
              <MapMarker key={sighting.id} coordinate={sighting.coordinate} />
            ))}
          </MapView>
        </View>

        <View style={styles.actionRow}>
          <Pressable
            style={[styles.secondaryButton, !contactPhone && styles.secondaryButtonDisabled]}
            onPress={contactPhone ? handleCall : undefined}
            disabled={!contactPhone}>
            <View style={styles.buttonContent}>
              <Feather name="phone" size={14} color={contactPhone ? stylesVars.primary : stylesVars.muted} />
              <Text style={[styles.secondaryText, !contactPhone && styles.secondaryTextDisabled]}>Llamar</Text>
            </View>
          </Pressable>
          <Pressable style={styles.primaryButton} onPress={handleNavigate}>
            <View style={styles.buttonContent}>
              <Feather name="navigation" size={14} color="#FFFFFF" />
              <Text style={styles.primaryText}>Navegar</Text>
            </View>
          </Pressable>
        </View>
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
    paddingBottom: 32,
  },
  heroCard: {
    marginTop: 6,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: stylesVars.card,
  },
  heroImage: {
    width: '100%',
    height: 260,
  },
  heroPlaceholder: {
    height: 260,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F5E8D8',
  },
  heroBack: {
    position: 'absolute',
    top: 12,
    left: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroShare: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBadge: {
    position: 'absolute',
    top: 18,
    left: 60,
    backgroundColor: '#F05A3A',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  heroBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  detailBlock: {
    marginTop: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: stylesVars.text,
  },
  timeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    backgroundColor: stylesVars.primarySoft,
  },
  timeText: {
    fontSize: 11,
    fontWeight: '700',
    color: stylesVars.primary,
  },
  subtitle: {
    marginTop: 6,
    fontSize: 13,
    color: stylesVars.primary,
    fontWeight: '600',
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  locationText: {
    fontSize: 12,
    color: stylesVars.muted,
  },
  description: {
    marginTop: 10,
    fontSize: 13,
    color: stylesVars.muted,
    lineHeight: 18,
  },
  sightingHeader: {
    marginTop: 20,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: stylesVars.text,
  },
  sectionMeta: {
    fontSize: 12,
    color: stylesVars.primary,
    fontWeight: '700',
  },
  mapCard: {
    marginTop: 12,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: stylesVars.border,
  },
  map: {
    height: 180,
  },
  actionRow: {
    marginTop: 16,
    flexDirection: 'row',
    gap: 12,
  },
  secondaryButton: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: '#FFF2E5',
    paddingVertical: 12,
    alignItems: 'center',
  },
  secondaryButtonDisabled: {
    backgroundColor: '#F2E6DC',
  },
  buttonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  secondaryText: {
    color: stylesVars.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  secondaryTextDisabled: {
    color: stylesVars.muted,
  },
  primaryButton: {
    flex: 1,
    borderRadius: 16,
    backgroundColor: stylesVars.primary,
    paddingVertical: 12,
    alignItems: 'center',
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
});
