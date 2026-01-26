import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Modal, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, View } from 'react-native';

import { supabase } from '@/src/lib/supabase';

type RecordDetail = {
  title: string;
  date: string;
  next?: string | null;
  vet?: string | null;
  clinic?: string | null;
  notes?: string | null;
  photos: string[];
};

const formatShortDate = (value?: string | null) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('es-BO', { day: '2-digit', month: 'short', year: 'numeric' });
};

export default function HealthRecordDetail() {
  const { recordId, kind } = useLocalSearchParams<{ recordId: string; kind?: string }>();
  const [detail, setDetail] = useState<RecordDetail | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      if (!recordId) return;
      if (kind === 'weight') {
        const { data } = await supabase
          .from('pet_weight_logs')
          .select('peso_kg, fecha, notas')
          .eq('id', recordId)
          .single();
        if (!isMounted || !data) return;
        setDetail({
          title: `Peso ${data.peso_kg} kg`,
          date: formatShortDate(data.fecha),
          notes: data.notas ?? null,
          photos: [],
        });
        return;
      }

      if (kind === 'appointment') {
        const { data } = await supabase
          .from('pet_appointments')
          .select('fecha, motivo, clinica_nombre, notas')
          .eq('id', recordId)
          .single();
        if (!isMounted || !data) return;
        setDetail({
          title: data.motivo || 'Cita',
          date: formatShortDate(data.fecha),
          clinic: data.clinica_nombre,
          notes: data.notas ?? null,
          photos: [],
        });
        return;
      }

      const { data } = await supabase
        .from('medical_records')
        .select(
          'nombre_producto, fecha_aplicacion, fecha_proxima, veterinario_nombre, clinica_nombre, notas, fotos_comprobante'
        )
        .eq('id', recordId)
        .single();
      if (!isMounted || !data) return;
      setDetail({
        title: data.nombre_producto || 'Registro medico',
        date: formatShortDate(data.fecha_aplicacion),
        next: formatShortDate(data.fecha_proxima),
        vet: data.veterinario_nombre,
        clinic: data.clinica_nombre,
        notes: data.notas,
        photos: Array.isArray(data.fotos_comprobante) ? data.fotos_comprobante : [],
      });
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [kind, recordId]);

  const handleRemove = async (uri: string) => {
    if (kind && kind !== 'medical') return;
    if (!detail) return;
    const next = detail.photos.filter((photo) => photo !== uri);
    setDetail({ ...detail, photos: next });
    await supabase.from('medical_records').update({ fotos_comprobante: next }).eq('id', recordId);
  };

  const content = detail ?? {
    title: 'Registro',
    date: '',
    next: null,
    vet: null,
    clinic: null,
    notes: null,
    photos: [],
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()}>
            <Feather name="arrow-left" size={18} color={stylesVars.text} />
          </Pressable>
          <Text style={styles.headerTitle}>Detalle de registro</Text>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.card}>
          <Text style={styles.title}>{content.title}</Text>
          <Text style={styles.meta}>Fecha: {content.date || 'Sin fecha'}</Text>
          {content.next ? <Text style={styles.meta}>Proxima: {content.next}</Text> : null}
          {content.vet ? <Text style={styles.meta}>Veterinario: {content.vet}</Text> : null}
          {content.clinic ? <Text style={styles.meta}>Clinica: {content.clinic}</Text> : null}
          {content.notes ? <Text style={styles.notes}>{content.notes}</Text> : null}
        </View>

        <Text style={styles.sectionTitle}>Certificados</Text>
        <View style={styles.photoGrid}>
          {content.photos.length > 0 ? (
            content.photos.map((uri) => (
              <Pressable key={uri} style={styles.photoWrapper} onPress={() => setPreview(uri)}>
                <Image source={{ uri }} style={styles.photo} contentFit="cover" />
                {content.photos.length > 0 ? (
                  <Pressable
                    style={styles.photoRemove}
                    onPress={() => handleRemove(uri)}>
                    <Feather name="x" size={12} color={stylesVars.text} />
                  </Pressable>
                ) : null}
              </Pressable>
            ))
          ) : (
            <View style={styles.photoPlaceholder}>
              <Feather name="image" size={24} color={stylesVars.muted} />
              <Text style={styles.placeholderText}>Sin certificados</Text>
            </View>
          )}
        </View>
      </ScrollView>

      <Modal visible={!!preview} transparent animationType="fade">
        <Pressable style={styles.previewBackdrop} onPress={() => setPreview(null)}>
          {preview ? (
            <Image source={{ uri: preview }} style={styles.previewImage} contentFit="contain" />
          ) : null}
        </Pressable>
      </Modal>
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
  headerSpacer: {
    width: 24,
  },
  card: {
    backgroundColor: stylesVars.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: stylesVars.border,
  },
  title: {
    fontSize: 16,
    fontWeight: '700',
    color: stylesVars.text,
  },
  meta: {
    marginTop: 6,
    fontSize: 12,
    color: stylesVars.muted,
  },
  notes: {
    marginTop: 10,
    fontSize: 12,
    color: stylesVars.text,
    lineHeight: 18,
  },
  sectionTitle: {
    marginTop: 18,
    fontSize: 12,
    letterSpacing: 1,
    color: stylesVars.muted,
    fontWeight: '600',
  },
  photoGrid: {
    marginTop: 12,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  photoWrapper: {
    width: '48%',
    borderRadius: 12,
    overflow: 'hidden',
  },
  photo: {
    width: '100%',
    height: 140,
  },
  photoRemove: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  photoPlaceholder: {
    width: '100%',
    height: 140,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: stylesVars.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: '#FFF8F1',
  },
  placeholderText: {
    fontSize: 12,
    color: stylesVars.muted,
  },
  previewBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(35, 28, 23, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  previewImage: {
    width: '100%',
    height: '80%',
  },
});
