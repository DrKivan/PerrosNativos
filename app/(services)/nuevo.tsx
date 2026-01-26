import { Feather } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { router } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { isMapAvailable, MapMarker, MapView } from '@/components/ui/map-view';
import LoadingOverlay from '@/components/ui/loading-overlay';
import { supabase } from '@/src/lib/supabase';

const categories = [
  { label: 'Veterinaria', value: 'VETERINARIA' },
  { label: 'Vacunacion', value: 'VACUNACION' },
  { label: 'Pet Shop', value: 'PET_SHOP' },
  { label: 'Parque', value: 'PARQUE' },
  { label: 'Refugio', value: 'REFUGIO' },
];

export default function ServicioNuevo() {
  const [name, setName] = useState('');
  const [category, setCategory] = useState(categories[0]);
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [website, setWebsite] = useState('');
  const [schedule, setSchedule] = useState('');
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [region, setRegion] = useState({
    latitude: -21.5355,
    longitude: -64.7295,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  });
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [verified, setVerified] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const loadProfile = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!isMounted) return;
      const currentUser = sessionData.session?.user;
      setUserId(currentUser?.id ?? null);
      if (!currentUser) return;
      const { data } = await supabase.from('profiles').select('is_verified').eq('id', currentUser.id).single();
      if (!isMounted) return;
      setVerified(Boolean(data?.is_verified));
    };
    loadProfile();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleCreate = async () => {
    setErrorMessage('');
    if (!verified) {
      setErrorMessage('Solo perfiles verificados pueden registrar servicios.');
      return;
    }
    if (!name.trim() || !address.trim()) {
      setErrorMessage('Completa el nombre y la ubicacion.');
      return;
    }
    if (!userId) {
      setErrorMessage('Necesitas iniciar sesion.');
      return;
    }

    setLoading(true);
    const ubicacion = coords
      ? `SRID=4326;POINT(${coords.longitude} ${coords.latitude})`
      : null;

    const { error } = await supabase.from('services').insert({
      nombre: name.trim(),
      tipo: category.value,
      descripcion: null,
      horario_atencion: schedule || null,
      telefono_contacto: phone || null,
      web_o_facebook: website || null,
      ubicacion,
    });

    setLoading(false);
    if (error) {
      console.error('insert-service-error', error);
      setErrorMessage(`No se pudo registrar el servicio. ${error.message}`);
      return;
    }

    router.back();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <LoadingOverlay visible={loading} variant="post" title="Registrando" />
      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
          <View style={styles.header}>
            <Pressable onPress={() => router.back()}>
              <Feather name="arrow-left" size={18} color={stylesVars.text} />
            </Pressable>
            <Text style={styles.headerTitle}>Agregar servicio</Text>
            <View style={styles.headerSpacer} />
          </View>

          <Text style={styles.sectionLabel}>INFORMACION GENERAL</Text>
          <TextInput
            style={styles.input}
            placeholder="Nombre del servicio"
            placeholderTextColor={stylesVars.placeholder}
            value={name}
            onChangeText={setName}
          />

          <Text style={styles.sectionLabel}>CATEGORIA</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoryRow}>
            {categories.map((item) => {
              const active = item.value === category.value;
              return (
                <Pressable
                  key={item.value}
                  style={[styles.categoryPill, active && styles.categoryPillActive]}
                  onPress={() => setCategory(item)}>
                  <Text style={[styles.categoryText, active && styles.categoryTextActive]}>{item.label}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <Text style={styles.sectionLabel}>UBICACION</Text>
          <View style={styles.mapCard}>
            {isMapAvailable ? (
              <MapView
                style={styles.map}
                region={region}
                onPress={(event) => {
                  const next = event.nativeEvent.coordinate;
                  setCoords(next);
                  setRegion((current) => ({ ...current, ...next }));
                }}>
                {coords ? <MapMarker coordinate={coords} /> : null}
              </MapView>
            ) : (
              <View style={styles.mapFallback}>
                <Text style={styles.mapFallbackText}>Mapa no disponible en Expo Go.</Text>
                <Pressable
                  style={styles.mapFallbackButton}
                  onPress={async () => {
                    const permission = await Location.requestForegroundPermissionsAsync();
                    if (!permission.granted) return;
                    const current = await Location.getCurrentPositionAsync({});
                    const nextRegion = {
                      latitude: current.coords.latitude,
                      longitude: current.coords.longitude,
                      latitudeDelta: 0.04,
                      longitudeDelta: 0.04,
                    };
                    setRegion(nextRegion);
                    setCoords({ latitude: nextRegion.latitude, longitude: nextRegion.longitude });
                    setAddress('Tarija');
                  }}>
                  <Text style={styles.mapFallbackButtonText}>Usar ubicacion actual</Text>
                </Pressable>
              </View>
            )}
          </View>

          <TextInput
            style={styles.input}
            placeholder="Direccion"
            placeholderTextColor={stylesVars.placeholder}
            value={address}
            onChangeText={setAddress}
          />

          <Text style={styles.sectionLabel}>CONTACTO Y DETALLES</Text>
          <TextInput
            style={styles.input}
            placeholder="Horario de atencion"
            placeholderTextColor={stylesVars.placeholder}
            value={schedule}
            onChangeText={setSchedule}
          />
          <TextInput
            style={styles.input}
            placeholder="Telefono"
            placeholderTextColor={stylesVars.placeholder}
            value={phone}
            onChangeText={setPhone}
          />
          <TextInput
            style={styles.input}
            placeholder="Sitio web (opcional)"
            placeholderTextColor={stylesVars.placeholder}
            value={website}
            onChangeText={setWebsite}
          />

          {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
          {!verified ? (
            <Text style={styles.notice}>Solo perfiles verificados pueden registrar servicios.</Text>
          ) : null}

          <Pressable style={styles.ctaButton} onPress={handleCreate}>
            <Feather name="check" size={18} color="#FFFFFF" />
            <Text style={styles.ctaText}>Registrar servicio</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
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
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: stylesVars.background,
  },
  flex: {
    flex: 1,
  },
  container: {
    paddingHorizontal: 18,
    paddingBottom: 32,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: stylesVars.text,
  },
  headerSpacer: {
    width: 24,
  },
  sectionLabel: {
    fontSize: 12,
    letterSpacing: 1,
    color: stylesVars.muted,
    marginTop: 16,
    marginBottom: 8,
    fontWeight: '600',
  },
  input: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: stylesVars.border,
    padding: 14,
    backgroundColor: '#FFFFFF',
    fontSize: 14,
    color: stylesVars.text,
    marginBottom: 10,
  },
  categoryRow: {
    gap: 10,
    paddingBottom: 6,
  },
  categoryPill: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 16,
    backgroundColor: '#FFF0DA',
  },
  categoryPillActive: {
    backgroundColor: stylesVars.primary,
  },
  categoryText: {
    fontSize: 12,
    color: stylesVars.muted,
    fontWeight: '600',
  },
  categoryTextActive: {
    color: '#FFFFFF',
  },
  mapCard: {
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: stylesVars.border,
    marginBottom: 10,
  },
  map: {
    height: 160,
  },
  mapFallback: {
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F5E8D8',
    paddingHorizontal: 16,
    gap: 10,
  },
  mapFallbackText: {
    fontSize: 12,
    color: stylesVars.muted,
    textAlign: 'center',
  },
  mapFallbackButton: {
    backgroundColor: stylesVars.primary,
    borderRadius: 12,
    paddingVertical: 8,
    paddingHorizontal: 14,
  },
  mapFallbackButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  error: {
    marginTop: 6,
    fontSize: 12,
    color: '#C24D39',
  },
  notice: {
    marginTop: 6,
    fontSize: 12,
    color: stylesVars.muted,
  },
  ctaButton: {
    marginTop: 16,
    backgroundColor: stylesVars.primary,
    borderRadius: 20,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
});
