import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useFocusEffect } from '@react-navigation/native';
import { Link, router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import { supabase } from '@/src/lib/supabase';

const categoryBase = [
  { key: 'vacunaciones', title: 'Vacunaciones', color: '#2F9E44', icon: 'shield' },
  { key: 'desparasitacion', title: 'Desparasitacion', color: '#F59F00', icon: 'droplet' },
  { key: 'consultas', title: 'Consultas', color: '#228BE6', icon: 'calendar' },
  { key: 'peso', title: 'Peso', color: '#845EF7', icon: 'bar-chart-2' },
];

const formatShortDate = (value?: string | null) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' });
};

const daysUntil = (value?: string | null) => {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  const diff = Math.ceil((date.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  return diff;
};

export default function PetsHealthRecords() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [petName, setPetName] = useState('Mascota');
  const [petMeta, setPetMeta] = useState('');
  const [petPhoto, setPetPhoto] = useState<string | null>(null);
  const [categories, setCategories] = useState(categoryBase as any[]);

  const loadSummary = useCallback(async () => {
    if (!id) return;
    const { data: pet } = await supabase
      .from('pets')
      .select('nombre, raza, peso_kg, foto_perfil')
      .eq('id', id)
      .single();
    if (pet) {
      setPetName(pet.nombre || 'Mascota');
      const meta = [pet.raza, pet.peso_kg ? `${pet.peso_kg} kg` : null].filter(Boolean).join(' · ');
      setPetMeta(meta || 'Tarija');
      setPetPhoto(pet.foto_perfil ?? null);
    }

    const { data: medicalRows } = await supabase
      .from('medical_records')
      .select('tipo, fecha_aplicacion, fecha_proxima')
      .eq('pet_id', id)
      .order('fecha_aplicacion', { ascending: false })
      .limit(50);

    const { data: appointments } = await supabase
      .from('pet_appointments')
      .select('fecha, clinica_nombre, estado')
      .eq('pet_id', id)
      .order('fecha', { ascending: true })
      .limit(5);

    const { data: weightLogs } = await supabase
      .from('pet_weight_logs')
      .select('peso_kg, fecha')
      .eq('pet_id', id)
      .order('fecha', { ascending: false })
      .limit(1);

    const nextByType = new Map<string, string | null>();
    const lastByType = new Map<string, string | null>();
    medicalRows?.forEach((row) => {
      if (!lastByType.get(row.tipo)) {
        lastByType.set(row.tipo, row.fecha_aplicacion ?? null);
      }
      if (row.fecha_proxima && !nextByType.get(row.tipo)) {
        nextByType.set(row.tipo, row.fecha_proxima);
      }
    });

    setCategories(
      categoryBase.map((item) => {
        if (item.key === 'vacunaciones') {
          const next = nextByType.get('VACUNA') ?? null;
          const last = lastByType.get('VACUNA') ?? null;
          const diff = daysUntil(next);
          return {
            ...item,
            status: diff === null ? 'Sin registros' : diff >= 0 ? 'Al dia' : 'Vencido',
            meta: last ? `Ultima: ${formatShortDate(last)}` : 'Sin registros',
            progress: diff === null ? 0.2 : diff >= 0 ? 0.9 : 0.4,
          };
        }
        if (item.key === 'desparasitacion') {
          const next = nextByType.get('DESPARASITACION') ?? null;
          const last = lastByType.get('DESPARASITACION') ?? null;
          const diff = daysUntil(next);
          return {
            ...item,
            status: diff === null ? 'Sin registros' : diff >= 0 ? `Vence en ${diff} dias` : 'Vencido',
            meta: next ? `Proxima: ${formatShortDate(next)}` : last ? `Ultima: ${formatShortDate(last)}` : 'Sin registros',
            progress: diff === null ? 0.2 : diff >= 0 ? 0.7 : 0.3,
          };
        }
        if (item.key === 'consultas') {
          const upcoming = appointments?.find((appt) => appt.estado === 'PROGRAMADA') ?? null;
          return {
            ...item,
            status: upcoming ? '1 programada' : 'Sin citas',
            meta: upcoming?.clinica_nombre || 'Sin datos',
            progress: upcoming ? 0.4 : 0.2,
          };
        }
        if (item.key === 'peso') {
          const weight = weightLogs?.[0]?.peso_kg;
          const date = weightLogs?.[0]?.fecha;
          return {
            ...item,
            status: weight ? 'Estable' : 'Sin registros',
            meta: weight ? `${weight} kg · ${formatShortDate(date)}` : 'Sin registros',
            progress: weight ? 0.8 : 0.2,
          };
        }
        return item;
      }) as any
    );
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      loadSummary();
    }, [loadSummary])
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()}>
            <Feather name="arrow-left" size={18} color={stylesVars.text} />
          </Pressable>
          <Text style={styles.headerTitle}>Registros de salud</Text>
          <Pressable style={styles.iconButton}>
            <Feather name="more-horizontal" size={18} color={stylesVars.text} />
          </Pressable>
        </View>

        <View style={styles.petCard}>
          {petPhoto ? (
            <Image source={{ uri: petPhoto }} style={styles.petImage} contentFit="cover" />
          ) : (
            <Image
              source={{ uri: 'https://images.unsplash.com/photo-1507146426996-ef05306b995a?auto=format&fit=crop&w=800&q=80' }}
              style={styles.petImage}
              contentFit="cover"
            />
          )}
          <View style={styles.petInfo}>
            <Text style={styles.petName}>{petName}</Text>
            <Text style={styles.petMeta}>{petMeta}</Text>
            <View style={styles.petStatus}>
              <Feather name="check-circle" size={12} color={stylesVars.primary} />
              <Text style={styles.petStatusText}>Salud al dia</Text>
            </View>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Categorias medicas</Text>
        <View style={styles.list}>
          {categories.map((item: any) => (
            <Link
              key={item.key}
              href={{ pathname: '/(tabs)/mascotas/salud/[categoria]' as any, params: { categoria: item.key, id } }}
              asChild>
              <Pressable style={styles.card}>
                <View style={[styles.cardIcon, { backgroundColor: `${item.color}22` }]}>
                  <Feather name={item.icon as any} size={16} color={item.color} />
                </View>
                <View style={styles.cardBody}>
                  <Text style={styles.cardTitle}>{item.title}</Text>
                  <Text style={styles.cardSubtitle}>{item.status ?? 'Sin datos'}</Text>
                  <Text style={styles.cardMeta}>{item.meta ?? 'Sin datos'}</Text>
                  <View style={styles.progressTrack}>
                    <View
                      style={[
                        styles.progressFill,
                        { width: `${(item.progress ?? 0.2) * 100}%`, backgroundColor: item.color },
                      ]}
                    />
                  </View>
                </View>
                <Feather name="chevron-right" size={16} color={stylesVars.muted} />
              </Pressable>
            </Link>
          ))}
        </View>

        <View style={styles.footerNote}>
          <Text style={styles.footerText}>Registrado en el registro municipal de Tarija.</Text>
        </View>
      </ScrollView>

      <Link href={{ pathname: '/(tabs)/mascotas/salud/nuevo' as any, params: { id } }} asChild>
        <Pressable style={styles.fab}>
          <Feather name="plus" size={18} color="#FFFFFF" />
        </Pressable>
      </Link>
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
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: '#FFF8F1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  petCard: {
    flexDirection: 'row',
    gap: 12,
    backgroundColor: stylesVars.card,
    borderRadius: 20,
    padding: 12,
    shadowColor: stylesVars.shadow,
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
  },
  petImage: {
    width: 64,
    height: 64,
    borderRadius: 16,
  },
  petInfo: {
    flex: 1,
  },
  petName: {
    fontSize: 14,
    fontWeight: '700',
    color: stylesVars.text,
  },
  petMeta: {
    marginTop: 4,
    fontSize: 12,
    color: stylesVars.muted,
  },
  petStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 6,
  },
  petStatusText: {
    fontSize: 11,
    color: stylesVars.primary,
    fontWeight: '700',
  },
  sectionTitle: {
    marginTop: 18,
    fontSize: 12,
    letterSpacing: 1,
    color: stylesVars.muted,
    fontWeight: '600',
  },
  list: {
    marginTop: 12,
    gap: 12,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: stylesVars.card,
    borderRadius: 18,
    padding: 12,
    gap: 10,
  },
  cardIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBody: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: stylesVars.text,
  },
  cardSubtitle: {
    marginTop: 4,
    fontSize: 12,
    color: stylesVars.text,
  },
  cardMeta: {
    marginTop: 4,
    fontSize: 11,
    color: stylesVars.muted,
  },
  progressTrack: {
    height: 6,
    borderRadius: 6,
    backgroundColor: '#F3F0EC',
    marginTop: 8,
    overflow: 'hidden',
  },
  progressFill: {
    height: 6,
    borderRadius: 6,
  },
  footerNote: {
    marginTop: 18,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 11,
    color: stylesVars.muted,
  },
  fab: {
    position: 'absolute',
    right: 20,
    bottom: 80,
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: stylesVars.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: stylesVars.primary,
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 8 },
    elevation: 4,
  },
});
