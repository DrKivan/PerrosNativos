import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as FileSystem from 'expo-file-system';
import * as Linking from 'expo-linking';
import * as MediaLibrary from 'expo-media-library';
import * as Sharing from 'expo-sharing';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  SafeAreaView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';

import { supabase } from '@/src/lib/supabase';

type PetQr = {
  id: string;
  nombre: string;
  raza?: string | null;
  foto?: string | null;
};

export default function PetQrScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [pet, setPet] = useState<PetQr | null>(null);
  const qrRef = useRef<any>(null);
  const [statusMessage, setStatusMessage] = useState('');

  const qrValue = useMemo(() => {
    if (!id) return '';
    return Linking.createURL(`pet/${id}`);
  }, [id]);

  const getQrBase64 = async () =>
    new Promise<string | null>((resolve) => {
      if (!qrRef.current) return resolve(null);
      qrRef.current.toDataURL((data: string) => resolve(data));
    });

  const handleShare = async () => {
    setStatusMessage('');
    const canShare = await Sharing.isAvailableAsync();
    if (!canShare) {
      setStatusMessage('Compartir no disponible en este dispositivo.');
      return;
    }
    const base64 = await getQrBase64();
    if (!base64) return;
    const cacheDir = (FileSystem as any).cacheDirectory ?? (FileSystem as any).documentDirectory;
    if (!cacheDir) {
      setStatusMessage('No se encontro directorio para guardar.');
      return;
    }
    const fileUri = `${cacheDir}pet-qr-${id}.png`;
    await FileSystem.writeAsStringAsync(fileUri, base64, {
      encoding: (FileSystem as any).EncodingType?.Base64,
    });
    await Sharing.shareAsync(fileUri);
  };

  const handleDownload = async () => {
    setStatusMessage('');
    const permission = await MediaLibrary.requestPermissionsAsync();
    if (!permission.granted) {
      setStatusMessage('Permiso denegado para guardar imagen.');
      return;
    }
    const base64 = await getQrBase64();
    if (!base64) return;
    const cacheDir = (FileSystem as any).cacheDirectory ?? (FileSystem as any).documentDirectory;
    if (!cacheDir) {
      setStatusMessage('No se encontro directorio para guardar.');
      return;
    }
    const fileUri = `${cacheDir}pet-qr-${id}.png`;
    await FileSystem.writeAsStringAsync(fileUri, base64, {
      encoding: (FileSystem as any).EncodingType?.Base64,
    });
    try {
      const asset = await MediaLibrary.createAssetAsync(fileUri);
      await MediaLibrary.createAlbumAsync('MascotaTarija', asset, false);
      setStatusMessage('QR guardado en tu galeria.');
    } catch (error) {
      console.error('qr-save-error', error);
      setStatusMessage('No se pudo guardar la imagen.');
    }
  };

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      if (!id) return;
      const { data } = await supabase
        .from('pets')
        .select('id, nombre, raza, foto_perfil')
        .eq('id', id)
        .single();
      if (!isMounted || !data) return;
      setPet({
        id: data.id,
        nombre: data.nombre,
        raza: data.raza,
        foto: data.foto_perfil,
      });
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [id]);

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()}>
            <Feather name="arrow-left" size={18} color={stylesVars.text} />
          </Pressable>
          <Text style={styles.headerTitle}>QR de mascota</Text>
          <View style={styles.headerSpacer} />
        </View>

        <View style={styles.card}>
          <View style={styles.qrBox}>
            {qrValue ? (
              <View style={styles.qrSurface}>
                <QRCode
                  value={qrValue}
                  size={160}
                  color="#2F1F16"
                  backgroundColor="#FFFFFF"
                  getRef={(ref) => (qrRef.current = ref)}
                />
              </View>
            ) : (
              <View style={styles.qrPlaceholder}>
                <Feather name="grid" size={48} color={stylesVars.muted} />
              </View>
            )}
          </View>

          <View style={styles.profileRow}>
            {pet?.foto ? (
              <Image source={{ uri: pet.foto }} style={styles.avatar} contentFit="cover" />
            ) : (
              <View style={styles.avatarPlaceholder}>
                <Feather name="image" size={16} color={stylesVars.muted} />
              </View>
            )}
            <Text style={styles.name}>{pet?.nombre || 'Mascota'}</Text>
            <Text style={styles.subtitle}>{pet?.raza || 'Tarija, Bolivia'}</Text>
          </View>

          <Text style={styles.note}>Escanea este codigo para ver el perfil publico.</Text>

          {statusMessage ? <Text style={styles.status}>{statusMessage}</Text> : null}

          <Pressable style={styles.primaryButton} onPress={handleShare}>
            <Feather name="share-2" size={16} color="#FFFFFF" />
            <Text style={styles.primaryText}>Compartir QR</Text>
          </Pressable>
          <Pressable style={styles.secondaryButton} onPress={handleDownload}>
            <Feather name="download" size={16} color={stylesVars.text} />
            <Text style={styles.secondaryText}>Descargar imagen</Text>
          </Pressable>
        </View>
      </View>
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
    flex: 1,
    paddingHorizontal: 18,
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
    marginTop: 6,
    backgroundColor: stylesVars.card,
    borderRadius: 22,
    padding: 18,
    alignItems: 'center',
    shadowColor: '#E6D9CE',
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
  },
  qrBox: {
    backgroundColor: '#FFF8F1',
    borderRadius: 18,
    padding: 20,
  },
  qrSurface: {
    width: 180,
    height: 180,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qrPlaceholder: {
    width: 160,
    height: 160,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileRow: {
    alignItems: 'center',
    marginTop: 16,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
  },
  avatarPlaceholder: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#F5E8D8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    marginTop: 10,
    fontSize: 16,
    fontWeight: '700',
    color: stylesVars.text,
  },
  subtitle: {
    marginTop: 4,
    fontSize: 12,
    color: stylesVars.primary,
  },
  note: {
    marginTop: 14,
    fontSize: 12,
    color: stylesVars.muted,
    textAlign: 'center',
  },
  status: {
    marginTop: 10,
    fontSize: 12,
    color: stylesVars.primary,
    textAlign: 'center',
  },
  primaryButton: {
    marginTop: 16,
    backgroundColor: stylesVars.primary,
    borderRadius: 18,
    paddingVertical: 12,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  primaryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryButton: {
    marginTop: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: stylesVars.border,
    paddingVertical: 10,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  secondaryText: {
    fontSize: 12,
    color: stylesVars.text,
    fontWeight: '700',
  },
});
