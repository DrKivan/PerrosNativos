import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as Location from 'expo-location';
import { Link, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import LoadingOverlay from '@/components/ui/loading-overlay';
import { supabase } from '@/src/lib/supabase';

type PublicPet = {
  id: string;
  nombre: string;
  raza?: string | null;
  genero?: string | null;
  foto?: string | null;
  rasgos?: string | null;
};

export default function PublicPetProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [pet, setPet] = useState<PublicPet | null>(null);
  const [activePostId, setActivePostId] = useState<number | null>(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      if (!id) return;
      const { data } = await supabase
        .from('pets')
        .select('id, nombre, raza, genero, foto_perfil, rasgos_distintivos, color')
        .eq('id', id)
        .single();
      if (!isMounted || !data) return;
      setPet({
        id: data.id,
        nombre: data.nombre,
        raza: data.raza,
        genero: data.genero,
        foto: data.foto_perfil,
        rasgos: data.rasgos_distintivos || 'Sin descripcion',
      });

      const { data: activePost } = await supabase
        .from('posts')
        .select('id')
        .eq('pet_id', data.id)
        .eq('tipo', 'PERDIDO')
        .eq('estado', 'ACTIVO')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (!isMounted) return;
      setActivePostId(activePost?.id ?? null);
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const handleReport = async () => {
    if (!activePostId) return;
    setNotice('');
    setSending(true);
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user.id;
    if (!userId) {
      setSending(false);
      setNotice('Inicia sesion para reportar avistamiento.');
      return;
    }

    const permission = await Location.requestForegroundPermissionsAsync();
    if (!permission.granted) {
      setSending(false);
      setNotice('Permiso de ubicacion requerido.');
      return;
    }

    const current = await Location.getCurrentPositionAsync({});
    const ubicacion = `SRID=4326;POINT(${current.coords.longitude} ${current.coords.latitude})`;

    const { error } = await supabase.from('sightings').insert({
      post_id: activePostId,
      reporter_id: userId,
      mensaje: message.trim() || null,
      ubicacion_avistamiento: ubicacion,
    });

    setSending(false);
    if (error) {
      setNotice('No se pudo enviar el reporte.');
      return;
    }
    setMessage('');
    setNotice('Reporte enviado. Gracias por ayudar.');
  };

  const detail = pet ?? {
    id: '0',
    nombre: 'Mascota',
    raza: 'Criollo',
    genero: 'Desconocido',
    foto: null,
    rasgos: 'Sin descripcion',
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <LoadingOverlay visible={sending} variant="post" title="Enviando reporte" />
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        <View style={styles.heroCard}>
          {detail.foto ? (
            <Image source={{ uri: detail.foto }} style={styles.heroImage} contentFit="cover" />
          ) : (
            <View style={styles.heroPlaceholder}>
              <Feather name="image" size={30} color={stylesVars.muted} />
            </View>
          )}
        </View>

        <View style={styles.profileCard}>
          <Text style={styles.name}>{detail.nombre}</Text>
          <Text style={styles.subtitle}>{detail.raza || 'Mascota'}</Text>
          <View style={styles.badgeRow}>
            {detail.genero ? (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{detail.genero}</Text>
              </View>
            ) : null}
          </View>
          {activePostId ? (
            <View style={styles.sosCard}>
              <Text style={styles.sosTitle}>SOS activo</Text>
              <Text style={styles.sosText}>Ayuda reportando si viste a esta mascota.</Text>
              <TextInput
                style={styles.sosInput}
                placeholder="Mensaje opcional"
                placeholderTextColor={stylesVars.muted}
                value={message}
                onChangeText={setMessage}
              />
              {notice ? <Text style={styles.sosNotice}>{notice}</Text> : null}
              <View style={styles.sosActions}>
                <Link href={{ pathname: '/(sos)/[postId]' as any, params: { postId: String(activePostId) } }} asChild>
                  <Pressable style={styles.sosSecondary}>
                    <Text style={styles.sosSecondaryText}>Ver alerta</Text>
                  </Pressable>
                </Link>
                <Pressable style={styles.sosPrimary} onPress={handleReport}>
                  <Text style={styles.sosPrimaryText}>Reportar avistamiento</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
          <Text style={styles.aboutTitle}>Detalles</Text>
          <Text style={styles.aboutText}>{detail.rasgos}</Text>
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
    marginTop: 10,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: stylesVars.card,
  },
  heroImage: {
    width: '100%',
    height: 240,
  },
  heroPlaceholder: {
    height: 240,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F5E8D8',
  },
  profileCard: {
    marginTop: 16,
    backgroundColor: stylesVars.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: stylesVars.border,
  },
  name: {
    fontSize: 18,
    fontWeight: '700',
    color: stylesVars.text,
  },
  subtitle: {
    marginTop: 6,
    fontSize: 13,
    color: stylesVars.muted,
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 8,
  },
  badge: {
    backgroundColor: '#F3F0EC',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 10,
    color: stylesVars.muted,
    fontWeight: '700',
  },
  sosCard: {
    marginTop: 14,
    backgroundColor: '#FFF2E5',
    borderRadius: 16,
    padding: 12,
  },
  sosTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: stylesVars.text,
  },
  sosText: {
    marginTop: 4,
    fontSize: 12,
    color: stylesVars.muted,
  },
  sosInput: {
    marginTop: 10,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: stylesVars.border,
    padding: 10,
    backgroundColor: '#FFFFFF',
    fontSize: 12,
    color: stylesVars.text,
  },
  sosNotice: {
    marginTop: 8,
    fontSize: 12,
    color: stylesVars.muted,
  },
  sosActions: {
    marginTop: 10,
    flexDirection: 'row',
    gap: 10,
  },
  sosSecondary: {
    flex: 1,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: stylesVars.border,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  sosSecondaryText: {
    fontSize: 12,
    color: stylesVars.text,
    fontWeight: '700',
  },
  sosPrimary: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 10,
    alignItems: 'center',
    backgroundColor: stylesVars.primary,
  },
  sosPrimaryText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  aboutTitle: {
    marginTop: 12,
    fontSize: 13,
    fontWeight: '700',
    color: stylesVars.text,
  },
  aboutText: {
    marginTop: 6,
    fontSize: 12,
    color: stylesVars.muted,
    lineHeight: 18,
  },
});
