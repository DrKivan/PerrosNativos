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

import LoadingOverlay from '@/components/ui/loading-overlay';
import { supabase } from '@/src/lib/supabase';

export default function NuevaPublicacion() {
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [pets, setPets] = useState<{ id: string; nombre: string }[]>([]);
  const [selectedPet, setSelectedPet] = useState<{ id: string; nombre: string } | null>(null);
  const [petModalOpen, setPetModalOpen] = useState(false);
  const [locationText, setLocationText] = useState('');
  const [locationCoords, setLocationCoords] = useState<{ lat: number; lon: number } | null>(null);
  const [locationLoading, setLocationLoading] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const loadPets = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      const sessionUser = sessionData.session?.user;
      if (!sessionUser) return;
      if (isMounted) setUserId(sessionUser.id);
      const { data } = await supabase
        .from('pets')
        .select('id, nombre')
        .eq('owner_id', sessionUser.id)
        .order('created_at', { ascending: false });
      if (!isMounted) return;
      setPets(data ?? []);
    };
    loadPets();
    return () => {
      isMounted = false;
    };
  }, []);

  const handlePickImage = async () => {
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
    if (!title.trim() || !text.trim()) {
      setErrorMessage('Agrega un titulo y una descripcion.');
      return;
    }

    setLoading(true);
    if (!userId) {
      setLoading(false);
      setErrorMessage('Necesitas iniciar sesion para publicar.');
      return;
    }

    let fotoUrl: string | null = null;

    if (imageUri) {
      try {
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
          .upload(filePath, new Uint8Array(buffer), {
            contentType: 'image/jpeg',
            upsert: false,
          });

        if (uploadError) {
          console.error('upload-error', uploadError);
          setLoading(false);
          setErrorMessage(`No se pudo subir la imagen. ${uploadError.message}`);
          return;
        }

        const { data: publicUrl } = supabase.storage.from('public-posts').getPublicUrl(filePath);
        fotoUrl = publicUrl.publicUrl;
      } catch (error) {
        console.error('upload-exception', error);
        setLoading(false);
        setErrorMessage('No se pudo subir la imagen.');
        return;
      }
    }

    const ubicacion = locationCoords
      ? `SRID=4326;POINT(${locationCoords.lon} ${locationCoords.lat})`
      : null;

    const { error: insertError } = await supabase.from('posts').insert({
      user_id: userId,
      pet_id: selectedPet?.id ?? null,
      tipo: 'SOCIAL',
      titulo: title.trim(),
      descripcion: text.trim(),
      fotos_urls: fotoUrl ? [fotoUrl] : null,
      direccion_texto: locationText || null,
      ubicacion,
    });

    setLoading(false);

    if (insertError) {
      console.error('insert-error', insertError);
      setErrorMessage(`No se pudo publicar. ${insertError.message}`);
      return;
    }

    router.back();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <LoadingOverlay visible={loading} variant="post" title="Publicando" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Pressable onPress={() => router.back()}>
              <Text style={styles.cancelText}>Cancelar</Text>
            </Pressable>
            <Text style={styles.headerTitle}>Nueva publicacion</Text>
            <Pressable style={styles.publishButton} onPress={handlePublish}>
              <Text style={styles.publishText}>Publicar</Text>
            </Pressable>
          </View>

          <View style={styles.authorRow}>
            <View style={styles.avatar}>
              <Feather name="user" size={18} color={stylesVars.primary} />
            </View>
            <View>
              <Text style={styles.authorName}>Mi perfil</Text>
              <Text style={styles.authorMeta}>Tarija</Text>
            </View>
          </View>

          <Pressable style={styles.photoCard} onPress={handlePickImage}>
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={styles.photoPreview} contentFit="cover" />
            ) : (
              <View style={styles.photoContent}>
                <View style={styles.photoIcon}>
                  <Feather name="camera" size={22} color={stylesVars.primary} />
                </View>
                <Text style={styles.photoTitle}>Anadir fotos</Text>
                <Text style={styles.photoSubtitle}>Comparte los mejores momentos</Text>
              </View>
            )}
          </Pressable>

          <TextInput
            style={styles.titleInput}
            placeholder="Titulo de la publicacion"
            placeholderTextColor={stylesVars.placeholder}
            value={title}
            onChangeText={setTitle}
            maxLength={80}
          />

          <TextInput
            style={styles.textInput}
            placeholder="Que esta haciendo tu mascota hoy?"
            placeholderTextColor={stylesVars.placeholder}
            multiline
            maxLength={500}
            value={text}
            onChangeText={setText}
          />
          <Text style={styles.counter}>{`${text.length}/500`}</Text>

          {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

          <Pressable style={styles.optionRow} onPress={() => setPetModalOpen(true)}>
            <View style={styles.optionIcon}>
              <Feather name="tag" size={16} color={stylesVars.primary} />
            </View>
            <Text style={styles.optionText}>
              {selectedPet ? `Mascota: ${selectedPet.nombre}` : 'Etiquetar mascota'}
            </Text>
            <Feather name="chevron-right" size={16} color={stylesVars.muted} />
          </Pressable>
          <Pressable
            style={styles.optionRow}
            onPress={async () => {
              setErrorMessage('');
              setLocationLoading(true);
              const permission = await Location.requestForegroundPermissionsAsync();
              if (!permission.granted) {
                setLocationLoading(false);
                setErrorMessage('Necesitamos permiso de ubicacion para continuar.');
                return;
              }
              const current = await Location.getCurrentPositionAsync({});
              const lat = current.coords.latitude;
              const lon = current.coords.longitude;
              setLocationCoords({ lat, lon });
              const [place] = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lon });
              const placeText = place
                ? [place.street, place.city, place.region].filter(Boolean).join(', ')
                : 'Tarija';
              setLocationText(placeText || 'Tarija');
              setLocationLoading(false);
            }}>
            <View style={styles.optionIcon}>
              <Feather name="map-pin" size={16} color={stylesVars.primary} />
            </View>
            <Text style={styles.optionText}>
              {locationLoading ? 'Obteniendo ubicacion...' : locationText || 'Anadir ubicacion'}
            </Text>
            {locationLoading ? (
              <View style={styles.locationSpinner}>
                <Feather name="loader" size={14} color={stylesVars.muted} />
              </View>
            ) : (
              <Feather name="chevron-right" size={16} color={stylesVars.muted} />
            )}
          </Pressable>

          <View style={styles.tagRow}>
            {['#MascotasTarija', '#Paseo', '#Diversion'].map((tag) => (
              <View key={tag} style={styles.tagPill}>
                <Text style={styles.tagText}>{tag}</Text>
              </View>
            ))}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {petModalOpen ? (
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Selecciona tu mascota</Text>
            <ScrollView style={styles.modalList} contentContainerStyle={styles.modalListContent}>
              {pets.length === 0 ? (
                <Text style={styles.modalEmpty}>No tienes mascotas registradas.</Text>
              ) : (
                pets.map((pet) => (
                  <Pressable
                    key={pet.id}
                    style={styles.modalItem}
                    onPress={() => {
                      setSelectedPet(pet);
                      setPetModalOpen(false);
                    }}>
                    <Text style={styles.modalItemText}>{pet.nombre}</Text>
                    {selectedPet?.id === pet.id ? (
                      <Feather name="check" size={16} color={stylesVars.primary} />
                    ) : null}
                  </Pressable>
                ))
              )}
            </ScrollView>
            <Pressable style={styles.modalClose} onPress={() => setPetModalOpen(false)}>
              <Text style={styles.modalCloseText}>Cerrar</Text>
            </Pressable>
          </View>
        </View>
      ) : null}
    </SafeAreaView>
  );
}

const stylesVars = {
  background: '#F8F1E9',
  card: '#FFFFFF',
  primary: '#F49A6C',
  text: '#3E2B22',
  muted: '#8B7A6D',
  border: '#EFE2D7',
  placeholder: '#B6A79A',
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
  cancelText: {
    color: stylesVars.muted,
    fontSize: 14,
    fontWeight: '600',
  },
  headerTitle: {
    color: stylesVars.text,
    fontSize: 16,
    fontWeight: '700',
  },
  publishButton: {
    backgroundColor: stylesVars.primary,
    borderRadius: 12,
    paddingVertical: 6,
    paddingHorizontal: 12,
  },
  publishText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  authorRow: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    marginTop: 10,
    marginBottom: 16,
  },
  avatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#FFE9DA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  authorName: {
    fontSize: 14,
    fontWeight: '700',
    color: stylesVars.text,
  },
  authorMeta: {
    fontSize: 12,
    color: stylesVars.muted,
    marginTop: 2,
  },
  photoCard: {
    borderRadius: 20,
    borderWidth: 1,
    borderColor: stylesVars.border,
    alignItems: 'center',
    backgroundColor: '#FFF8F1',
    marginBottom: 16,
    overflow: 'hidden',
  },
  photoContent: {
    paddingVertical: 28,
    alignItems: 'center',
  },
  photoPreview: {
    width: '100%',
    height: 200,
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
  textInput: {
    minHeight: 120,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: stylesVars.border,
    padding: 14,
    backgroundColor: '#FFFFFF',
    fontSize: 14,
    color: stylesVars.text,
    textAlignVertical: 'top',
  },
  titleInput: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: stylesVars.border,
    padding: 14,
    backgroundColor: '#FFFFFF',
    fontSize: 14,
    color: stylesVars.text,
    marginBottom: 12,
  },
  counter: {
    marginTop: 6,
    textAlign: 'right',
    fontSize: 11,
    color: stylesVars.muted,
  },
  error: {
    marginTop: 6,
    fontSize: 12,
    color: '#C24D39',
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: stylesVars.border,
  },
  optionIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFF1E4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: stylesVars.text,
  },
  locationSpinner: {
    width: 24,
    height: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 16,
  },
  tagPill: {
    backgroundColor: '#FFF1E4',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 14,
  },
  tagText: {
    fontSize: 12,
    color: stylesVars.primary,
    fontWeight: '600',
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(35, 28, 23, 0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    backgroundColor: '#FFF8F1',
    borderRadius: 20,
    padding: 18,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: stylesVars.text,
    marginBottom: 12,
  },
  modalList: {
    maxHeight: 260,
  },
  modalListContent: {
    gap: 10,
  },
  modalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: stylesVars.border,
  },
  modalItemText: {
    fontSize: 14,
    color: stylesVars.text,
    fontWeight: '600',
  },
  modalEmpty: {
    fontSize: 13,
    color: stylesVars.muted,
    textAlign: 'center',
    paddingVertical: 12,
  },
  modalClose: {
    marginTop: 14,
    alignItems: 'center',
  },
  modalCloseText: {
    fontSize: 13,
    color: stylesVars.primary,
    fontWeight: '700',
  },
});
