import { Feather } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { Link, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { MapMarker, MapView } from '@/components/ui/map-view';
import { supabase } from '@/src/lib/supabase';

type ServiceItem = {
  id: number;
  name: string;
  type: string;
  description?: string | null;
  phone?: string | null;
  address?: string | null;
  website?: string | null;
  coordinate?: { latitude: number; longitude: number };
};

const filters = [
  { label: 'Todos', value: 'ALL' },
  { label: 'Veterinarias', value: 'VETERINARIA' },
  { label: 'Vacunacion', value: 'VACUNACION' },
  { label: 'Pet Shop', value: 'PET_SHOP' },
  { label: 'Parques', value: 'PARQUE' },
  { label: 'Refugios', value: 'REFUGIO' },
];

const parsePoint = (value?: string | null) => {
  if (!value) return undefined;
  const match = value.match(/POINT\((-?\d+\.?\d*) (-?\d+\.?\d*)\)/);
  if (!match) return undefined;
  return { longitude: Number(match[1]), latitude: Number(match[2]) };
};

export default function Servicios() {
  const router = useRouter();

  const [filter, setFilter] = useState(filters[0]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [region, setRegion] = useState({
    latitude: -21.5355,
    longitude: -64.7295,
    latitudeDelta: 0.07,
    longitudeDelta: 0.07,
  });

  const loadServices = useCallback(async () => {
    setLoading(true);

    let query = supabase
      .from('services')
      .select(
        'id, nombre, tipo, descripcion, telefono_contacto, web_o_facebook, ubicacion:ST_AsText(ubicacion)'
      )
      .order('nombre', { ascending: true })
      .limit(50);

    if (filter.value !== 'ALL') {
      query = query.eq('tipo', filter.value);
    }

    const { data, error } = await query;

    if (!error && data) {
      const mapped = (data ?? []).map((item) => ({
        id: item.id,
        name: item.nombre,
        type: item.tipo,
        description: item.descripcion,
        phone: item.telefono_contacto,
        website: item.web_o_facebook,
        address: '',
        coordinate: parsePoint(item.ubicacion as unknown as string), // ✅ fix TS
      }));

      setServices(mapped);
    }

    setLoading(false);
  }, [filter.value]);

  useEffect(() => {
    let isMounted = true;
    const loadLocation = async () => {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) return;
      const current = await Location.getCurrentPositionAsync({});
      if (!isMounted) return;

      setRegion({
        latitude: current.coords.latitude,
        longitude: current.coords.longitude,
        latitudeDelta: 0.05,
        longitudeDelta: 0.05,
      });
    };

    loadLocation();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  const filtered = useMemo(() => {
    if (!search.trim()) return services;
    const q = search.toLowerCase();
    return services.filter((item) => item.name.toLowerCase().includes(q));
  }, [services, search]);

  return (
    <SafeAreaView style={styles.safeArea}>
      {/* HEADER */}
      <View style={styles.header}>
        <Pressable style={styles.iconButton} onPress={() => router.back()}>
          <Feather name="arrow-left" size={18} color={stylesVars.text} />
        </Pressable>

        <Text style={styles.headerTitle}>Servicios en Tarija</Text>

        <Pressable style={styles.iconButton}>
          <Feather name="bell" size={18} color={stylesVars.text} />
        </Pressable>
      </View>

      {/* ✅ UN SOLO SCROLL VERTICAL (EVITA SALTOS Y ESPACIOS RAROS) */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.page}
      >
        {/* FILTROS (horizontal) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterRow}
        >
          {filters.map((item) => {
            const active = item.value === filter.value;
            return (
              <Pressable
                key={item.value}
                style={[styles.filterPill, active && styles.filterPillActive]}
                onPress={() => setFilter(item)}
              >
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* ✅ BUSCADOR (PEGADO DEBAJO DE LOS BOTONES, MISMO LOOK QUE SOS) */}
        <View style={styles.searchBar}>
          <Feather name="search" size={16} color={stylesVars.muted} />
          <TextInput
            placeholder="Buscar veterinarias, parques..."
            placeholderTextColor={stylesVars.placeholder}
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
          />
          <Feather name="mic" size={16} color={stylesVars.muted} />
        </View>

        {/* MAP CARD */}
        <View style={styles.mapCard}>
          <MapView style={styles.map} region={region} onRegionChangeComplete={setRegion}>
            {filtered.map((item) =>
              item.coordinate ? (
                <MapMarker
                  key={item.id}
                  coordinate={item.coordinate}
                  title={item.name}
                  description={item.type}
                />
              ) : null
            )}
          </MapView>
        </View>

        {/* LISTA */}
        <View style={styles.listWrap}>
          {loading
            ? Array.from({ length: 2 }).map((_, index) => (
                <View key={`service-skel-${index}`} style={styles.listSkeleton} />
              ))
            : filtered.map((item) => (
                <Link
                  key={item.id}
                  href={{ pathname: '/(services)/[id]', params: { id: String(item.id) } }}
                  asChild
                >
                  <Pressable style={styles.card}>
                    <View style={styles.cardHeader}>
                      <View style={styles.serviceIcon}>
                        <Feather name="plus" size={14} color={stylesVars.primary} />
                      </View>

                      <View style={styles.cardInfo}>
                        <Text style={styles.cardTitle}>{item.name}</Text>
                        <Text style={styles.cardSubtitle}>{item.type}</Text>
                      </View>

                      <View style={styles.badge}>
                        <Text style={styles.badgeText}>Abierto</Text>
                      </View>
                    </View>

                    <View style={styles.cardActions}>
                      <Pressable style={styles.cardButton}>
                        <Feather name="phone" size={14} color={stylesVars.primary} />
                        <Text style={styles.cardButtonText}>Llamar</Text>
                      </Pressable>

                      <Pressable style={styles.cardPrimary}>
                        <Text style={styles.cardPrimaryText}>Como llegar</Text>
                      </Pressable>
                    </View>
                  </Pressable>
                </Link>
              ))}
        </View>
      </ScrollView>

      {/* FAB */}
      <Link href={'/(services)/nuevo'} asChild>
        <Pressable style={styles.fab}>
          <Feather name="plus" size={20} color="#FFFFFF" />
        </Pressable>
      </Link>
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
  safeArea: { flex: 1, backgroundColor: stylesVars.background },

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

  // ✅ contenedor del scroll
  page: {
    paddingBottom: 140,
  },

  filterRow: {
    paddingHorizontal: 18,
    paddingBottom: 12,
    gap: 10,
    alignItems: 'flex-start',
  },

  filterPill: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: '#FFF0DA',
  },
  filterPillActive: { backgroundColor: stylesVars.primary },

  filterText: { fontSize: 13, color: stylesVars.muted, fontWeight: '600' },
  filterTextActive: { color: '#FFFFFF' },

  // ✅ BUSCADOR estilo SOS pero sin position absolute
  searchBar: {
    marginHorizontal: 18,
    marginBottom: 12, // ✅ pegado al mapa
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
  map: { height: 260 },

  listWrap: {
    paddingHorizontal: 18,
    paddingTop: 16,
    gap: 12,
  },

  card: {
    backgroundColor: stylesVars.card,
    borderRadius: 20,
    padding: 14,
    shadowColor: stylesVars.shadow,
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
  },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 10 },

  serviceIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFF1E4',
    alignItems: 'center',
    justifyContent: 'center',
  },

  cardInfo: { flex: 1 },

  cardTitle: { fontSize: 14, fontWeight: '700', color: stylesVars.text },
  cardSubtitle: { fontSize: 12, color: stylesVars.muted, marginTop: 2 },

  badge: {
    backgroundColor: '#E6F6E9',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  badgeText: { fontSize: 10, color: '#2F9E44', fontWeight: '700' },

  cardActions: { flexDirection: 'row', gap: 10, marginTop: 12 },

  cardButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: stylesVars.border,
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  cardButtonText: { fontSize: 12, color: stylesVars.primary, fontWeight: '700' },

  cardPrimary: {
    flex: 1,
    backgroundColor: stylesVars.primary,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
  },
  cardPrimaryText: { color: '#FFFFFF', fontSize: 12, fontWeight: '700' },

  fab: {
    position: 'absolute',
    bottom: 80,
    alignSelf: 'center',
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

  listSkeleton: {
    height: 120,
    borderRadius: 20,
    backgroundColor: '#F2E6DC',
  },
});
