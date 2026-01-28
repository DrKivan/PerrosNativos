import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Alert,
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

import { MapMarker, MapView } from '@/components/ui/map-view';
import LoadingOverlay from '@/components/ui/loading-overlay';
import { supabase } from '@/src/lib/supabase';

const categories = [
  { label: 'Veterinaria', value: 'VETERINARIA' },
  { label: 'Vacunacion', value: 'VACUNACION' },
  { label: 'Pet Shop', value: 'PET_SHOP' },
  { label: 'Parque', value: 'PARQUE' },
  { label: 'Refugio', value: 'REFUGIO' },
];

export default function ServicioEditar() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [name, setName] = useState('');
  const [category, setCategory] = useState(categories[0]);
  const [description, setDescription] = useState('');
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [originalImageUrl, setOriginalImageUrl] = useState<string | null>(null);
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
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const loadService = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!isMounted) return;
      const currentUser = sessionData.session?.user;
      setUserId(currentUser?.id ?? null);

      if (!id) {
        setLoading(false);
        return;
      }

      const { data, error } = await supabase
        .from('services')
        .select('*')
        .eq('id', Number(id))
        .single();

      if (!isMounted) return;
      setLoading(false);

      if (error || !data) {
        setErrorMessage('No se pudo cargar el servicio.');
        return;
      }

      // Verificar que el usuario es el creador
      if (data.created_by !== currentUser?.id) {
        setErrorMessage('No tienes permiso para editar este servicio.');
        return;
      }

      setName(data.nombre || '');
      setDescription(data.descripcion || '');
      setSchedule(data.horario_atencion || '');
      setPhone(data.telefono_contacto || '');
      setWebsite(data.web_o_facebook || '');
      setOriginalImageUrl(data.foto_url || null);
      
      const cat = categories.find((c) => c.value === data.tipo);
      if (cat) setCategory(cat);

      if (data.lat && data.lng) {
        const coordinate = { latitude: data.lat, longitude: data.lng };
        setCoords(coordinate);
        setRegion((current) => ({ ...current, ...coordinate }));
        setAddress(`Tarija (${data.lat.toFixed(4)}, ${data.lng.toFixed(4)})`);
      }
    };

    loadService();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const handlePickImage = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setErrorMessage('Permiso de galeria denegado.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: 'images',
      allowsEditing: true,
      aspect: [16, 9],
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setImageUri(result.assets[0].uri);
    }
  };

  const uploadImage = async (): Promise<string | null> => {
    if (!imageUri || !userId) return null;
    
    try {
      const response = await fetch(imageUri);
      const buffer = await response.arrayBuffer();
      const fileName = `${Date.now()}-${Math.floor(Math.random() * 100000)}.jpg`;
      const filePath = `services/${userId}/${fileName}`;
      
      const { error } = await supabase.storage
        .from('public-posts')
        .upload(filePath, new Uint8Array(buffer), {
          contentType: 'image/jpeg',
          upsert: false,
        });
      
      if (error) {
        console.error('upload-error', error);
        return null;
      }
      
      const { data: urlData } = supabase.storage.from('public-posts').getPublicUrl(filePath);
      return urlData.publicUrl;
    } catch (err) {
      console.error('upload-error', err);
      return null;
    }
  };

  const handleSave = async () => {
    setErrorMessage('');
    if (!name.trim() || !address.trim()) {
      setErrorMessage('Completa el nombre y la direccion.');
      return;
    }
    if (!coords) {
      setErrorMessage('Selecciona la ubicacion en el mapa.');
      return;
    }
    if (!userId) {
      setErrorMessage('Necesitas iniciar sesion.');
      return;
    }

    setSaving(true);
    
    // Subir imagen si hay una nueva
    let fotoUrl: string | null = originalImageUrl;
    if (imageUri) {
      const uploadedUrl = await uploadImage();
      if (uploadedUrl) {
        fotoUrl = uploadedUrl;
      }
    }
    
    const ubicacion = coords
      ? `SRID=4326;POINT(${coords.longitude} ${coords.latitude})`
      : null;

    const { error } = await supabase
      .from('services')
      .update({
        nombre: name.trim(),
        tipo: category.value,
        descripcion: description.trim() || null,
        horario_atencion: schedule || null,
        telefono_contacto: phone || null,
        web_o_facebook: website || null,
        foto_url: fotoUrl,
        ubicacion,
        lat: coords?.latitude ?? null,
        lng: coords?.longitude ?? null,
      })
      .eq('id', Number(id));

    setSaving(false);
    if (error) {
      console.error('update-service-error', error);
      setErrorMessage(`No se pudo actualizar el servicio. ${error.message}`);
      return;
    }

    router.back();
  };

  const handleDelete = () => {
    Alert.alert(
      'Eliminar servicio',
      '¿Estás seguro de que deseas eliminar este servicio? Esta acción no se puede deshacer.',
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Eliminar',
          style: 'destructive',
          onPress: async () => {
            setSaving(true);
            const { error } = await supabase
              .from('services')
              .delete()
              .eq('id', Number(id));
            
            setSaving(false);
            if (error) {
              setErrorMessage('No se pudo eliminar el servicio.');
              return;
            }
            router.replace('/(tabs)/servicios');
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Cargando...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <LoadingOverlay visible={saving} variant="post" title="Guardando" />
      <KeyboardAvoidingView style={styles.flex} behavior="padding" keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Pressable onPress={() => router.back()}>
              <Feather name="arrow-left" size={18} color={stylesVars.text} />
            </Pressable>
            <Text style={styles.headerTitle}>Editar servicio</Text>
            <Pressable onPress={handleDelete}>
              <Feather name="trash-2" size={18} color="#C24D39" />
            </Pressable>
          </View>

          <Text style={styles.sectionLabel}>IMAGEN (opcional)</Text>
          <Pressable style={styles.imagePickerCard} onPress={handlePickImage}>
            {imageUri ? (
              <Image source={{ uri: imageUri }} style={styles.imagePreview} contentFit="cover" />
            ) : originalImageUrl ? (
              <Image source={{ uri: originalImageUrl }} style={styles.imagePreview} contentFit="cover" />
            ) : (
              <View style={styles.imagePickerPlaceholder}>
                <Feather name="camera" size={28} color={stylesVars.muted} />
                <Text style={styles.imagePickerText}>Agregar foto del servicio</Text>
              </View>
            )}
          </Pressable>
          {(imageUri || originalImageUrl) && (
            <Pressable 
              style={styles.removeImageButton} 
              onPress={() => {
                setImageUri(null);
                setOriginalImageUrl(null);
              }}
            >
              <Feather name="x" size={14} color={stylesVars.muted} />
              <Text style={styles.removeImageText}>Quitar imagen</Text>
            </Pressable>
          )}

          <Text style={styles.sectionLabel}>INFORMACION GENERAL</Text>
          <TextInput
            style={styles.input}
            placeholder="Nombre del servicio"
            placeholderTextColor={stylesVars.placeholder}
            value={name}
            onChangeText={setName}
          />
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Descripcion (opcional)"
            placeholderTextColor={stylesVars.placeholder}
            value={description}
            onChangeText={setDescription}
            multiline
            numberOfLines={3}
            textAlignVertical="top"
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
          <Text style={styles.sectionHint}>Toca el mapa para seleccionar la ubicacion</Text>
          <View style={styles.mapCard}>
            <MapView
              style={styles.map}
              region={region}
              onPress={(event) => {
                const next = event.nativeEvent.coordinate;
                setCoords(next);
                setRegion((current) => ({ ...current, ...next }));
                setAddress(`Tarija (${next.latitude.toFixed(4)}, ${next.longitude.toFixed(4)})`);
              }}>
              {coords ? <MapMarker coordinate={coords} /> : null}
            </MapView>
          </View>
          {coords && (
            <View style={styles.locationConfirm}>
              <Feather name="check-circle" size={16} color="#2F9E44" />
              <Text style={styles.locationConfirmText}>Ubicacion seleccionada</Text>
            </View>
          )}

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

          <Pressable style={styles.ctaButton} onPress={handleSave}>
            <Feather name="check" size={18} color="#FFFFFF" />
            <Text style={styles.ctaText}>Guardar cambios</Text>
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
  text: '#262422',
  muted: '#8E8C89',
  border: '#E5D7CB',
  placeholder: '#C4BFB8',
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
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: stylesVars.muted,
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
  sectionHint: {
    fontSize: 11,
    color: stylesVars.muted,
    marginBottom: 8,
  },
  mapCard: {
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: stylesVars.border,
    marginBottom: 10,
  },
  map: {
    height: 200,
  },
  locationConfirm: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
    backgroundColor: '#E6F6E9',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 10,
  },
  locationConfirmText: {
    fontSize: 12,
    color: '#2F9E44',
    fontWeight: '600',
  },
  error: {
    marginTop: 6,
    fontSize: 12,
    color: '#C24D39',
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
  imagePickerCard: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: stylesVars.border,
    backgroundColor: '#FFFFFF',
    overflow: 'hidden',
    marginBottom: 10,
    height: 180,
  },
  imagePreview: {
    width: '100%',
    height: '100%',
  },
  imagePickerPlaceholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  imagePickerText: {
    fontSize: 13,
    color: stylesVars.muted,
    fontWeight: '500',
  },
  removeImageButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 10,
  },
  removeImageText: {
    color: stylesVars.muted,
    fontSize: 12,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
});
