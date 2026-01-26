import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { MapMarker, MapView } from '@/components/ui/map-view';
import { supabase } from '@/src/lib/supabase';

type ServiceDetail = {
  id: number;
  name: string;
  category: string;
  description: string;
  address: string;
  phone: string;
  website: string;
  coordinate?: { latitude: number; longitude: number };
};

const parsePoint = (value?: string | null) => {
  if (!value) return undefined;
  const match = value.match(/POINT\((-?\d+\.?\d*) (-?\d+\.?\d*)\)/);
  if (!match) return undefined;
  return { longitude: Number(match[1]), latitude: Number(match[2]) };
};

export default function ServicioDetalle() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [detail, setDetail] = useState<ServiceDetail | null>(null);

  useEffect(() => {
    let isMounted = true;
    const loadDetail = async () => {
      if (!id) return;
      const { data, error } = await supabase
        .from('services')
        .select(
          'id, nombre, tipo, descripcion, horario_atencion, telefono_contacto, web_o_facebook, ubicacion:ST_AsText(ubicacion)'
        )
        .eq('id', Number(id))
        .single();

      if (!isMounted) return;
      if (!error && data) {
        setDetail({
          id: data.id,
          name: data.nombre,
          category: data.tipo,
          description: data.descripcion || 'Sin descripcion',
          address: data.horario_atencion || 'Tarija',
          phone: data.telefono_contacto || '-',
          website: data.web_o_facebook || '-',
          coordinate: parsePoint(data.ubicacion as unknown as string),
        });
      }
    };

    loadDetail();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const content = detail ?? {
    id: 0,
    name: 'Servicio',
    category: 'Categoria',
    description: 'Sin descripcion',
    address: 'Tarija',
    phone: '-',
    website: '-',
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.heroCard}>
          <Image
            source={{ uri: 'https://images.unsplash.com/photo-1507089947368-19c1da9775ae?auto=format&fit=crop&w=800&q=80' }}
            style={styles.heroImage}
            contentFit="cover"
          />
          <Pressable style={styles.heroBack} onPress={() => router.back()}>
            <Feather name="arrow-left" size={18} color={stylesVars.text} />
          </Pressable>
          <Pressable style={styles.heroShare}>
            <Feather name="share-2" size={18} color={stylesVars.text} />
          </Pressable>
        </View>

        <View style={styles.detailCard}>
          <Text style={styles.title}>{content.name}</Text>
          <Text style={styles.subtitle}>{content.category}</Text>
          <View style={styles.badgeRow}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>Veterinary Clinic</Text>
            </View>
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>Open Now</Text>
            </View>
          </View>

          <View style={styles.infoRow}>
            <Feather name="map-pin" size={14} color={stylesVars.primary} />
            <Text style={styles.infoText}>{content.address}</Text>
          </View>
          <View style={styles.infoRow}>
            <Feather name="phone" size={14} color={stylesVars.primary} />
            <Text style={styles.infoText}>{content.phone}</Text>
          </View>
          <View style={styles.infoRow}>
            <Feather name="globe" size={14} color={stylesVars.primary} />
            <Text style={styles.infoText}>{content.website}</Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Horario semanal</Text>
        </View>
        <View style={styles.scheduleCard}>
          <View style={styles.scheduleRow}>
            <Text style={styles.scheduleDay}>Lunes - Viernes</Text>
            <Text style={styles.scheduleTime}>08:00 - 20:00</Text>
          </View>
          <View style={styles.scheduleRow}>
            <Text style={styles.scheduleDay}>Sabado</Text>
            <Text style={styles.scheduleTime}>09:00 - 18:00</Text>
          </View>
          <View style={styles.scheduleRow}>
            <Text style={styles.scheduleDay}>Domingo</Text>
            <Text style={styles.scheduleTime}>Cerrado</Text>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Ubicacion</Text>
        </View>
        <View style={styles.mapCard}>
          <MapView style={styles.map}>
            {content.coordinate ? <MapMarker coordinate={content.coordinate} /> : null}
          </MapView>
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
    height: 220,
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
  detailCard: {
    marginTop: 14,
    backgroundColor: stylesVars.card,
    borderRadius: 20,
    padding: 16,
    shadowColor: stylesVars.shadow,
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: stylesVars.text,
  },
  subtitle: {
    marginTop: 4,
    fontSize: 13,
    color: stylesVars.muted,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    marginBottom: 12,
  },
  badge: {
    backgroundColor: '#FFF2E5',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  badgeText: {
    fontSize: 10,
    color: stylesVars.primary,
    fontWeight: '700',
  },
  statusBadge: {
    backgroundColor: '#E6F6E9',
    borderRadius: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  statusText: {
    fontSize: 10,
    color: '#2F9E44',
    fontWeight: '700',
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 8,
  },
  infoText: {
    fontSize: 12,
    color: stylesVars.text,
  },
  sectionHeader: {
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: stylesVars.text,
  },
  scheduleCard: {
    marginTop: 10,
    backgroundColor: stylesVars.card,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: stylesVars.border,
  },
  scheduleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  scheduleDay: {
    fontSize: 12,
    color: stylesVars.text,
    fontWeight: '600',
  },
  scheduleTime: {
    fontSize: 12,
    color: stylesVars.muted,
  },
  mapCard: {
    marginTop: 10,
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: stylesVars.border,
  },
  map: {
    height: 160,
  },
});
