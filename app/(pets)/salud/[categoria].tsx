import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useFocusEffect } from '@react-navigation/native';
import { Link, router, useLocalSearchParams } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import { supabase } from '@/src/lib/supabase';

const formatShortDate = (value?: string | null) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' });
};

export default function PetHealthDetail() {
  const { categoria, id } = useLocalSearchParams<{ categoria: string; id?: string }>();
  const title = categoria === 'vacunaciones' ? 'Vacunaciones' : 'Historial';
  const [records, setRecords] = useState<any[]>([]);
  const [count, setCount] = useState(0);

  const tipo = useMemo(() => {
    if (categoria === 'vacunaciones') return 'VACUNA';
    if (categoria === 'desparasitacion') return 'DESPARASITACION';
    if (categoria === 'consultas') return 'CONSULTA';
    return null;
  }, [categoria]);

  const load = useCallback(async () => {
    if (!id) return;
    if (categoria === 'peso') {
      const { data } = await supabase
        .from('pet_weight_logs')
        .select('id, peso_kg, fecha, notas')
        .eq('pet_id', id)
        .order('fecha', { ascending: false })
        .limit(20);
      const mapped = (data ?? []).map((row) => ({
        id: row.id,
        name: `Peso registrado (${row.peso_kg} kg)`,
        date: formatShortDate(row.fecha),
        next: '',
        vet: 'Registro interno',
        clinic: row.notas || 'Sin notas',
        photo: null,
      }));
      setRecords(mapped);
      setCount(mapped.length);
      return;
    }

    if (categoria === 'consultas') {
      const { data } = await supabase
        .from('pet_appointments')
        .select('id, fecha, motivo, clinica_nombre, estado, notas')
        .eq('pet_id', id)
        .order('fecha', { ascending: false })
        .limit(20);
      const mapped = (data ?? []).map((row) => ({
        id: row.id,
        name: row.motivo || 'Consulta',
        date: formatShortDate(row.fecha),
        next: '',
        vet: row.estado || 'PROGRAMADA',
        clinic: row.clinica_nombre || 'Sin clinica',
        photo: null,
        kind: 'appointment',
        notes: row.notas || '',
      }));
      setRecords(mapped);
      setCount(mapped.length);
      return;
    }

    let query = supabase
      .from('medical_records')
      .select(
        'id, nombre_producto, fecha_aplicacion, fecha_proxima, veterinario_nombre, clinica_nombre, fotos_comprobante, veterinario_lugar'
      )
      .eq('pet_id', id)
      .order('fecha_aplicacion', { ascending: false })
      .limit(20);

    if (tipo) {
      query = query.eq('tipo', tipo);
    }

    const { data } = await query;

    const mapped = (data ?? []).map((row) => ({
      id: row.id,
      name: row.nombre_producto || 'Registro medico',
      date: formatShortDate(row.fecha_aplicacion),
      next: formatShortDate(row.fecha_proxima),
      vet: row.veterinario_nombre || 'Sin veterinario',
      clinic: row.clinica_nombre || row.veterinario_lugar || 'Sin clinica',
      photo: Array.isArray(row.fotos_comprobante) ? row.fotos_comprobante[0] : null,
      kind: 'medical',
    }));
    setRecords(mapped);
    setCount(mapped.length);
  }, [categoria, id, tipo]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load])
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()}>
            <Feather name="arrow-left" size={18} color={stylesVars.text} />
          </Pressable>
          <Text style={styles.headerTitle}>{title}</Text>
          <Link href={{ pathname: '/(tabs)/mascotas/salud/nuevo' as any, params: { id } }} asChild>
            <Pressable style={styles.iconButton}>
              <Feather name="plus" size={18} color={stylesVars.primary} />
            </Pressable>
          </Link>
        </View>

        <View style={styles.summaryCard}>
          <View style={styles.summaryIcon}>
            <Feather name="shield" size={16} color={stylesVars.primary} />
          </View>
          <View style={styles.summaryInfo}>
            <Text style={styles.summaryTitle}>Estado</Text>
            <Text style={styles.summaryValue}>{count > 0 ? 'Al dia' : 'Sin registros'}</Text>
          </View>
          <View style={styles.summaryCount}>
            <Text style={styles.summaryCountLabel}>Total</Text>
            <Text style={styles.summaryCountValue}>{count}</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>Registros recientes</Text>
        <View style={styles.list}>
          {records.map((record) => (
            <Link
              key={record.id}
              href={{
                pathname: '/(tabs)/mascotas/salud/record' as any,
                params: {
                  recordId: String(record.id),
                  kind: record.kind || (categoria === 'peso' ? 'weight' : 'medical'),
                },
              }}
              asChild>
              <Pressable style={styles.recordCard}>
              <View style={styles.recordHeader}>
                <View>
                  <Text style={styles.recordTitle}>{record.name}</Text>
                  <Text style={styles.recordDate}>{record.date}</Text>
                </View>
                {record.next ? (
                  <View style={styles.nextChip}>
                    <Text style={styles.nextLabel}>Proxima</Text>
                    <Text style={styles.nextValue}>{record.next}</Text>
                  </View>
                ) : null}
              </View>
              <View style={styles.recordActions}>
                <Link
                  href={{
                    pathname: '/(tabs)/mascotas/salud/nuevo' as any,
                    params: {
                      id,
                      recordId: String(record.id),
                      kind: record.kind || (categoria === 'peso' ? 'weight' : 'medical'),
                    },
                  }}
                  asChild>
                  <Pressable style={styles.editButton}>
                    <Feather name="edit-2" size={12} color={stylesVars.primary} />
                    <Text style={styles.editText}>Editar</Text>
                  </Pressable>
                </Link>
              </View>
              <View style={styles.recordRow}>
                <Feather name="user" size={12} color={stylesVars.primary} />
                <Text style={styles.recordText}>{record.vet}</Text>
              </View>
              <View style={styles.recordRow}>
                <Feather name="map-pin" size={12} color={stylesVars.primary} />
                <Text style={styles.recordText}>{record.clinic}</Text>
              </View>
              <View style={styles.certificateCard}>
                {record.photo ? (
                  <Image source={{ uri: record.photo }} style={styles.certificateImage} contentFit="cover" />
                ) : (
                  <View style={styles.certificatePlaceholder}>
                    <Feather name="image" size={18} color={stylesVars.muted} />
                  </View>
                )}
                <Pressable style={styles.certificateButton}>
                  <Feather name="image" size={12} color={stylesVars.primary} />
                  <Text style={styles.certificateText}>Agregar certificado</Text>
                </Pressable>
              </View>
              </Pressable>
            </Link>
          ))}
        </View>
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
    paddingBottom: 32,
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
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: stylesVars.card,
    borderRadius: 18,
    padding: 12,
    gap: 10,
    shadowColor: stylesVars.shadow,
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
  },
  summaryIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: '#FFF2E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryInfo: {
    flex: 1,
  },
  summaryTitle: {
    fontSize: 11,
    color: stylesVars.muted,
  },
  summaryValue: {
    marginTop: 4,
    fontSize: 13,
    fontWeight: '700',
    color: stylesVars.text,
  },
  summaryCount: {
    alignItems: 'flex-end',
  },
  summaryCountLabel: {
    fontSize: 10,
    color: stylesVars.muted,
  },
  summaryCountValue: {
    marginTop: 4,
    fontSize: 16,
    fontWeight: '700',
    color: stylesVars.primary,
  },
  sectionTitle: {
    marginTop: 16,
    fontSize: 12,
    letterSpacing: 1,
    color: stylesVars.muted,
    fontWeight: '600',
  },
  list: {
    marginTop: 12,
    gap: 12,
  },
  recordCard: {
    backgroundColor: stylesVars.card,
    borderRadius: 18,
    padding: 12,
    gap: 8,
  },
  recordHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  recordActions: {
    marginTop: 6,
    alignItems: 'flex-end',
  },
  editButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    backgroundColor: '#FFF2E5',
  },
  editText: {
    fontSize: 11,
    color: stylesVars.primary,
    fontWeight: '700',
  },
  recordTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: stylesVars.text,
  },
  recordDate: {
    marginTop: 4,
    fontSize: 11,
    color: stylesVars.muted,
  },
  nextChip: {
    borderRadius: 12,
    backgroundColor: '#FFF2E5',
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  nextLabel: {
    fontSize: 9,
    color: stylesVars.primary,
    fontWeight: '700',
  },
  nextValue: {
    marginTop: 2,
    fontSize: 11,
    color: stylesVars.primary,
    fontWeight: '700',
  },
  recordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  recordText: {
    fontSize: 11,
    color: stylesVars.muted,
  },
  certificateCard: {
    marginTop: 6,
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: stylesVars.border,
  },
  certificateImage: {
    width: '100%',
    height: 120,
  },
  certificatePlaceholder: {
    width: '100%',
    height: 120,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F5E8D8',
  },
  certificateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 10,
    backgroundColor: '#FFF8F1',
  },
  certificateText: {
    fontSize: 11,
    color: stylesVars.primary,
    fontWeight: '700',
  },
});
