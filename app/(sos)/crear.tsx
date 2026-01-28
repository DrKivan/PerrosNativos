import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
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

type AlertType = 'PERDIDO' | 'SIGHTING';

export default function SosCrear() {
  const [alertType, setAlertType] = useState<AlertType>('PERDIDO');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [petName, setPetName] = useState('');
  const [locationText, setLocationText] = useState('');
  const [description, setDescription] = useState('');
  const [coords, setCoords] = useState<{ latitude: number; longitude: number } | null>(null);
  const [region, setRegion] = useState({
    latitude: -21.5355,
    longitude: -64.7295,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  });
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const loadInitial = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!isMounted) return;
      setUserId(sessionData.session?.user.id ?? null);
      const permission = await Location.requestForegroundPermissionsAsync();
      if (!permission.granted) return;
      const current = await Location.getCurrentPositionAsync({});
      if (!isMounted) return;
      const nextRegion = {
        latitude: current.coords.latitude,
        longitude: current.coords.longitude,
        latitudeDelta: 0.04,
        longitudeDelta: 0.04,
      };
      setRegion(nextRegion);
      setCoords({ latitude: nextRegion.latitude, longitude: nextRegion.longitude });
      const [place] = await Location.reverseGeocodeAsync({
        latitude: nextRegion.latitude,
        longitude: nextRegion.longitude,
      });
      const placeText = place
        ? [place.street, place.city, place.region].filter(Boolean).join(', ')
        : 'Tarija';
      setLocationText(placeText || 'Tarija');
    };
    loadInitial();
    return () => {
      isMounted = false;
    };
  }, []);

  const handlePickImage = async () => {
    setErrorMessage('');
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setErrorMessage('Necesitamos permiso para acceder a tus fotos.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]?.uri) {
      setImageUri(result.assets[0].uri);
    }
  };

  const handlePublish = async () => {
    setErrorMessage('');
    if (!userId) {
      setErrorMessage('Necesitas iniciar sesion para crear una alerta.');
      return;
    }

    if (alertType === 'SIGHTING') {
      setErrorMessage('Para reportar avistamiento, entra al detalle de una alerta.');
      return;
    }

    if (!petName.trim() || !locationText.trim()) {
      setErrorMessage('Completa el nombre y la ubicacion.');
      return;
    }

    setLoading(true);
    let fotoUrl: string | null = null;

    if (imageUri) {
      const manipulated = await manipulateAsync(
        imageUri,
        [{ resize: { width: 1200 } }],
        { compress: 0.7, format: SaveFormat.JPEG }
      );
      const response = await fetch(manipulated.uri);
      const buffer = await response.arrayBuffer();
      const fileName = `${Date.now()}-${Math.floor(Math.random() * 100000)}.jpg`;
      const filePath = `${userId}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('public-posts')
        .upload(filePath, new Uint8Array(buffer), { contentType: 'image/jpeg', upsert: false });

      if (uploadError) {
        console.error('upload-error', uploadError);
        setLoading(false);
        setErrorMessage(`No se pudo subir la imagen. ${uploadError.message}`);
        return;
      }

      const { data: publicUrl } = supabase.storage.from('public-posts').getPublicUrl(filePath);
      fotoUrl = publicUrl.publicUrl;
    }

    const ubicacion = coords
      ? `SRID=4326;POINT(${coords.longitude} ${coords.latitude})`
      : null;

    const { error } = await supabase.from('posts').insert({
      user_id: userId,
      tipo: 'PERDIDO',
      estado: 'ACTIVO',
      titulo: petName.trim(),
      descripcion: description.trim() || null,
      direccion_texto: locationText.trim(),
      ubicacion,
      fotos_urls: fotoUrl ? [fotoUrl] : null,
    });

    setLoading(false);

    if (error) {
      console.error('insert-error', error);
      setErrorMessage(`No se pudo crear la alerta. ${error.message}`);
      return;
    }

    router.back();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <LoadingOverlay visible={loading} variant="post" title="Creando alerta" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Pressable onPress={() => router.back()}>
              <Feather name="x" size={18} color={stylesVars.text} />
            </Pressable>
            <Text style={styles.headerTitle}>Nueva alerta SOS</Text>
            <View style={styles.headerSpacer} />
          </View>

          <Text style={styles.sectionLabel}>TIPO DE ALERTA</Text>
          <View style={styles.alertRow}>
            <Pressable
              style={[styles.alertCard, alertType === 'PERDIDO' && styles.alertCardActive]}
              onPress={() => setAlertType('PERDIDO')}>
              <View style={styles.alertIcon}>
                <Feather name="alert-circle" size={18} color={stylesVars.primary} />
              </View>
              <Text style={styles.alertText}>Mascota perdida</Text>
            </Pressable>
            <Pressable
              style={[styles.alertCard, alertType === 'SIGHTING' && styles.alertCardActive]}
              onPress={() => setAlertType('SIGHTING')}>
              <View style={styles.alertIcon}>
                <Feather name="eye" size={18} color={stylesVars.muted} />
              </View>
              <Text style={styles.alertText}>Avistamiento</Text>
            </Pressable>
          </View>

          <Text style={styles.sectionLabel}>FOTO DE LA MASCOTA</Text>
          <Pressable style={styles.photoCard} onPress={handlePickImage}>
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={styles.photoPreview} contentFit="cover" />
            ) : (
              <View style={styles.photoContent}>
                <View style={styles.photoIcon}>
                  <Feather name="camera" size={22} color={stylesVars.primary} />
                </View>
                <Text style={styles.photoTitle}>Subir foto reciente</Text>
                <Text style={styles.photoSubtitle}>Una foto clara ayuda a identificar.</Text>
              </View>
            )}
          </Pressable>

          <Text style={styles.sectionLabel}>NOMBRE DE LA MASCOTA</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej. Max, Luna, Bobby"
            placeholderTextColor={stylesVars.placeholder}
            value={petName}
            onChangeText={setPetName}
          />

          <Text style={styles.sectionLabel}>ULTIMA UBICACION VISTA</Text>
          <TextInput
            style={styles.input}
            placeholder="Calle o barrio"
            placeholderTextColor={stylesVars.placeholder}
            value={locationText}
            onChangeText={setLocationText}
          />

          <View style={styles.pinHeader}>
            <Text style={styles.sectionLabel}>PIN EN EL MAPA</Text>
            <Pressable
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
              }}>
              <Text style={styles.changeText}>Cambiar ubicacion</Text>
            </Pressable>
          </View>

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
                  }}>
                  <Text style={styles.mapFallbackButtonText}>Usar ubicacion actual</Text>
                </Pressable>
              </View>
            )}
          </View>

          <Text style={styles.sectionLabel}>DESCRIPCION (OPCIONAL)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Colores, collar, temperamento..."
            placeholderTextColor={stylesVars.placeholder}
            value={description}
            onChangeText={setDescription}
            multiline
          />

          {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

          <Pressable style={styles.ctaButton} onPress={handlePublish}>
            <Feather name="radio" size={18} color="#FFFFFF" />
            <Text style={styles.ctaText}>Crear alerta SOS</Text>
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
  alertRow: {
    flexDirection: 'row',
    gap: 12,
  },
  alertCard: {
    flex: 1,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: stylesVars.border,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  alertCardActive: {
    borderColor: stylesVars.primary,
    backgroundColor: '#FFF2E5',
  },
  alertIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: stylesVars.primarySoft,
  },
  alertText: {
    fontSize: 12,
    fontWeight: '700',
    color: stylesVars.text,
  },
  photoCard: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: stylesVars.border,
    backgroundColor: '#FFF8F1',
    overflow: 'hidden',
  },
  photoContent: {
    paddingVertical: 28,
    alignItems: 'center',
  },
  photoIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#FFF1E4',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  photoTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: stylesVars.text,
  },
  photoSubtitle: {
    marginTop: 6,
    fontSize: 12,
    color: stylesVars.muted,
  },
  photoPreview: {
    width: '100%',
    height: 200,
  },
  input: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: stylesVars.border,
    padding: 14,
    backgroundColor: '#FFFFFF',
    fontSize: 14,
    color: stylesVars.text,
  },
  pinHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  changeText: {
    color: stylesVars.primary,
    fontSize: 12,
    fontWeight: '700',
  },
  mapCard: {
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: stylesVars.border,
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
  textArea: {
    minHeight: 110,
    textAlignVertical: 'top',
  },
  ctaButton: {
    marginTop: 20,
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
  error: {
    marginTop: 10,
    fontSize: 12,
    color: '#C24D39',
  },
});
