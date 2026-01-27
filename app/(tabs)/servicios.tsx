import { Feather } from '@expo/vector-icons';
import { Link, useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Linking,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { supabase } from '@/src/lib/supabase';

type ServiceItem = {
  id: number;
  name: string;
  type: string;
  description?: string | null;
  phone?: string | null;
  address?: string | null;
  website?: string | null;
  imageUrl?: string | null;
  coordinate?: { latitude: number; longitude: number };
};

const filters = [
  { label: 'Todos', value: 'ALL' },
  { label: 'Veterinarias', value: 'VETERINARIA' },
  { label: 'Vacunacion', value: 'VACUNACION' },
  { label: 'Pet Shop', value: 'PET_SHOP' },
  { label: 'Parques', value: 'PARQUE' },
  { label: 'Refugios', value: 'REFUGIO' },
  { label: 'Mis servicios', value: 'MY_SERVICES' },
];

const typeLabels: Record<string, string> = {
  VETERINARIA: 'Veterinaria',
  VACUNACION: 'Vacunación',
  PET_SHOP: 'Pet Shop',
  PARQUE: 'Parque',
  REFUGIO: 'Refugio',
};

const typeIcons: Record<string, string> = {
  VETERINARIA: 'plus',
  VACUNACION: 'activity',
  PET_SHOP: 'shopping-bag',
  PARQUE: 'sun',
  REFUGIO: 'home',
};

export default function Servicios() {
  const router = useRouter();

  const [filter, setFilter] = useState(filters[0]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [services, setServices] = useState<ServiceItem[]>([]);
  const [userId, setUserId] = useState<string | null>(null);

  // Load current user
  useEffect(() => {
    const loadUser = async () => {
      const { data } = await supabase.auth.getSession();
      setUserId(data.session?.user?.id ?? null);
    };
    loadUser();
  }, []);

  const loadServices = useCallback(async () => {
    setLoading(true);

    let query = supabase
      .from('services')
      .select(
        'id, nombre, tipo, descripcion, telefono_contacto, web_o_facebook, horario_atencion, created_by, foto_url, lat, lng'
      )
      .order('created_at', { ascending: false })
      .limit(50);

    if (filter.value === 'MY_SERVICES') {
      if (userId) {
        query = query.eq('created_by', userId);
      } else {
        setServices([]);
        setLoading(false);
        return;
      }
    } else if (filter.value !== 'ALL') {
      query = query.eq('tipo', filter.value);
    }

    const { data, error } = await query;

    console.log('services-query', { data, error });

    if (!error && data) {
      const mapped = (data ?? []).map((item: any) => ({
        id: item.id,
        name: item.nombre,
        type: item.tipo,
        description: item.descripcion,
        phone: item.telefono_contacto,
        website: item.web_o_facebook,
        address: item.horario_atencion || 'Tarija',
        imageUrl: item.foto_url,
        coordinate: item.lat && item.lng ? { latitude: item.lat, longitude: item.lng } : undefined,
      }));

      setServices(mapped);
    } else {
      setServices([]);
    }

    setLoading(false);
  }, [filter.value, userId]);

  // Reload when screen is focused
  useFocusEffect(
    useCallback(() => {
      loadServices();
    }, [loadServices])
  );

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

        <Pressable style={styles.iconButton} onPress={loadServices}>
          <Feather name="refresh-cw" size={18} color={stylesVars.text} />
        </Pressable>
      </View>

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
            const isMyServices = item.value === 'MY_SERVICES';
            return (
              <Pressable
                key={item.value}
                style={[
                  styles.filterPill,
                  active && styles.filterPillActive,
                  isMyServices && styles.filterPillMy,
                  isMyServices && active && styles.filterPillMyActive,
                ]}
                onPress={() => setFilter(item)}
              >
                {isMyServices && <Feather name="user" size={12} color={active ? '#FFFFFF' : stylesVars.primary} />}
                <Text style={[styles.filterText, active && styles.filterTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* BUSCADOR */}
        <View style={styles.searchBar}>
          <Feather name="search" size={16} color={stylesVars.muted} />
          <TextInput
            placeholder="Buscar veterinarias, parques..."
            placeholderTextColor={stylesVars.placeholder}
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
          />
        </View>

        {/* LISTA DE SERVICIOS */}
        <View style={styles.listWrap}>
          {loading ? (
            Array.from({ length: 3 }).map((_, index) => (
              <View key={`service-skel-${index}`} style={styles.listSkeleton} />
            ))
          ) : filtered.length === 0 ? (
            <View style={styles.emptyState}>
              <Feather name="inbox" size={40} color={stylesVars.muted} />
              <Text style={styles.emptyTitle}>
                {filter.value === 'MY_SERVICES' ? 'No has publicado servicios' : 'No hay servicios'}
              </Text>
              <Text style={styles.emptySubtitle}>
                {filter.value === 'MY_SERVICES'
                  ? 'Toca el boton + para agregar uno'
                  : 'No se encontraron servicios en esta categoria'}
              </Text>
            </View>
          ) : (
            filtered.map((item) => (
              <Link
                key={item.id}
                href={{ pathname: '/(services)/[id]', params: { id: String(item.id) } }}
                asChild
              >
                <Pressable style={styles.card}>
                  <View style={styles.cardHeader}>
                    <View style={styles.serviceIcon}>
                      <Feather
                        name={(typeIcons[item.type] as any) || 'map-pin'}
                        size={16}
                        color={stylesVars.primary}
                      />
                    </View>

                    <View style={styles.cardInfo}>
                      <Text style={styles.cardTitle}>{item.name}</Text>
                      <Text style={styles.cardSubtitle}>
                        {typeLabels[item.type] || item.type}
                      </Text>
                      {item.address ? (
                        <Text style={styles.cardAddress} numberOfLines={1}>
                          📍 {item.address}
                        </Text>
                      ) : null}
                    </View>

                    {filter.value === 'MY_SERVICES' && (
                      <View style={styles.editBadge}>
                        <Feather name="edit-2" size={12} color={stylesVars.primary} />
                      </View>
                    )}
                  </View>

                  <View style={styles.cardActions}>
                    {item.phone && item.phone !== '-' ? (
                      <Pressable
                        style={styles.cardButton}
                        onPress={(e) => {
                          e.stopPropagation();
                          Linking.openURL(`tel:${item.phone}`);
                        }}
                      >
                        <Feather name="phone" size={14} color={stylesVars.primary} />
                        <Text style={styles.cardButtonText}>Llamar</Text>
                      </Pressable>
                    ) : null}

                    <Pressable
                      style={styles.cardPrimary}
                      onPress={(e) => {
                        e.stopPropagation();
                        if (item.coordinate) {
                          const { latitude, longitude } = item.coordinate;
                          const url = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
                          Linking.openURL(url);
                        }
                      }}
                    >
                      <Feather name="navigation" size={14} color="#FFFFFF" />
                      <Text style={styles.cardPrimaryText}>Como llegar</Text>
                    </Pressable>
                  </View>
                </Pressable>
              </Link>
            ))
          )}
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

  page: {
    paddingBottom: 140,
  },

  filterRow: {
    paddingHorizontal: 18,
    paddingBottom: 12,
    gap: 8,
    alignItems: 'flex-start',
  },

  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 16,
    backgroundColor: '#FFF0DA',
  },
  filterPillActive: { backgroundColor: stylesVars.primary },
  filterPillMy: {
    backgroundColor: '#FFF8F1',
    borderWidth: 1,
    borderColor: stylesVars.primary,
  },
  filterPillMyActive: {
    backgroundColor: stylesVars.primary,
    borderColor: stylesVars.primary,
  },

  filterText: { fontSize: 12, color: stylesVars.muted, fontWeight: '600' },
  filterTextActive: { color: '#FFFFFF' },

  searchBar: {
    marginHorizontal: 18,
    marginBottom: 16,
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

  listWrap: {
    paddingHorizontal: 18,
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
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: 10 },

  serviceIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FFF1E4',
    alignItems: 'center',
    justifyContent: 'center',
  },

  cardInfo: { flex: 1 },

  cardTitle: { fontSize: 14, fontWeight: '700', color: stylesVars.text },
  cardSubtitle: { fontSize: 12, color: stylesVars.muted, marginTop: 2 },
  cardAddress: { fontSize: 11, color: stylesVars.muted, marginTop: 4 },

  editBadge: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFF1E4',
    alignItems: 'center',
    justifyContent: 'center',
  },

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
    flexDirection: 'row',
    gap: 6,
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
    height: 110,
    borderRadius: 20,
    backgroundColor: '#F2E6DC',
  },

  emptyState: {
    alignItems: 'center',
    paddingVertical: 60,
    gap: 8,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: stylesVars.text,
    marginTop: 12,
  },
  emptySubtitle: {
    fontSize: 13,
    color: stylesVars.muted,
    textAlign: 'center',
  },
});
