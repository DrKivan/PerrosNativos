import { Feather } from '@expo/vector-icons';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Image } from 'expo-image';
import * as Linking from 'expo-linking';
import React, { useState, useEffect } from 'react';
import {
  Pressable,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
  Modal,
  ActivityIndicator,
} from 'react-native';

import { supabase } from '@/src/lib/supabase';

type PetInfo = {
  id: string;
  nombre: string;
  raza?: string | null;
  genero?: string | null;
  foto?: string | null;
  rasgos?: string | null;
  color?: string | null;
  owner?: {
    id: string;
    nombre: string;
    telefono?: string | null;
  } | null;
  hasActivePost?: boolean;
  activePostId?: number | null;
};

export default function ScanQRScreen() {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);
  const [loading, setLoading] = useState(false);
  const [petInfo, setPetInfo] = useState<PetInfo | null>(null);
  const [modalVisible, setModalVisible] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleBarCodeScanned = async ({ data }: { data: string }) => {
    if (scanned) return;
    setScanned(true);
    setLoading(true);
    setError(null);

    try {
      // Extraer el ID de la mascota del QR
      // El QR tiene formato: exp://...pet/{id} o perrosnativos://pet/{id}
      let petId: string | null = null;

      // Intentar parsear la URL
      const parsed = Linking.parse(data);
      if (parsed.path?.startsWith('pet/')) {
        petId = parsed.path.replace('pet/', '');
      } else if (data.includes('/pet/')) {
        // Fallback: extraer directamente de la URL
        const match = data.match(/\/pet\/([a-zA-Z0-9-]+)/);
        petId = match ? match[1] : null;
      }

      if (!petId) {
        setError('El código QR no corresponde a una mascota válida.');
        setLoading(false);
        return;
      }

      // Buscar información de la mascota y su dueño
      const { data: petData, error: petError } = await supabase
        .from('pets')
        .select(`
          id,
          nombre,
          raza,
          genero,
          foto_perfil,
          rasgos_distintivos,
          color,
          owner_id
        `)
        .eq('id', petId)
        .single();

      if (petError || !petData) {
        setError('No se encontró la mascota. El código puede estar desactualizado.');
        setLoading(false);
        return;
      }

      // Buscar información del dueño
      let ownerInfo = null;
      if (petData.owner_id) {
        const { data: ownerData } = await supabase
          .from('profiles')
          .select('id, full_name, username, telefono')
          .eq('id', petData.owner_id)
          .single();

        if (ownerData) {
          ownerInfo = {
            id: ownerData.id,
            nombre: ownerData.full_name || ownerData.username || 'Usuario',
            telefono: ownerData.telefono,
          };
        }
      }

      // Verificar si hay un post de PERDIDO activo
      const { data: activePost } = await supabase
        .from('posts')
        .select('id')
        .eq('pet_id', petData.id)
        .eq('tipo', 'PERDIDO')
        .eq('estado', 'ACTIVO')
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      setPetInfo({
        id: petData.id,
        nombre: petData.nombre,
        raza: petData.raza,
        genero: petData.genero,
        foto: petData.foto_perfil,
        rasgos: petData.rasgos_distintivos,
        color: petData.color,
        owner: ownerInfo,
        hasActivePost: !!activePost,
        activePostId: activePost?.id ?? null,
      });

      setModalVisible(true);
    } catch (e) {
      console.error('scan-error', e);
      setError('Error al procesar el código QR.');
    } finally {
      setLoading(false);
    }
  };

  const handleCloseModal = () => {
    setModalVisible(false);
    setPetInfo(null);
    setScanned(false);
  };

  const handleCall = () => {
    if (petInfo?.owner?.telefono) {
      Linking.openURL(`tel:${petInfo.owner.telefono}`);
    }
  };

  const handleWhatsApp = () => {
    if (petInfo?.owner?.telefono) {
      const message = encodeURIComponent(
        `Hola! Encontré a ${petInfo.nombre}. ¿Es tu mascota?`
      );
      Linking.openURL(`https://wa.me/${petInfo.owner.telefono}?text=${message}`);
    }
  };

  if (!permission) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={stylesVars.primary} />
        </View>
      </SafeAreaView>
    );
  }

  if (!permission.granted) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.centerContainer}>
          <View style={styles.permissionCard}>
            <View style={styles.iconCircle}>
              <Feather name="camera" size={40} color={stylesVars.primary} />
            </View>
            <Text style={styles.permissionTitle}>Permiso de cámara</Text>
            <Text style={styles.permissionText}>
              Necesitamos acceso a tu cámara para escanear códigos QR de mascotas.
            </Text>
            <Pressable style={styles.primaryButton} onPress={requestPermission}>
              <Text style={styles.primaryButtonText}>Permitir cámara</Text>
            </Pressable>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Escanear QR</Text>
        </View>

        <View style={styles.scannerContainer}>
          <CameraView
            style={styles.camera}
            facing="back"
            barcodeScannerSettings={{
              barcodeTypes: ['qr'],
            }}
            onBarcodeScanned={scanned ? undefined : handleBarCodeScanned}
          >
            <View style={styles.overlay}>
              <View style={styles.scanFrame}>
                <View style={[styles.corner, styles.topLeft]} />
                <View style={[styles.corner, styles.topRight]} />
                <View style={[styles.corner, styles.bottomLeft]} />
                <View style={[styles.corner, styles.bottomRight]} />
              </View>
            </View>
          </CameraView>
        </View>

        <View style={styles.instructionCard}>
          <Feather name="info" size={18} color={stylesVars.primary} />
          <Text style={styles.instructionText}>
            Apunta la cámara al código QR del collar de la mascota para ver su información.
          </Text>
        </View>

        {loading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="small" color={stylesVars.primary} />
            <Text style={styles.loadingText}>Buscando información...</Text>
          </View>
        )}

        {error && (
          <View style={styles.errorCard}>
            <Feather name="alert-circle" size={18} color="#D32F2F" />
            <Text style={styles.errorText}>{error}</Text>
            <Pressable
              style={styles.retryButton}
              onPress={() => {
                setScanned(false);
                setError(null);
              }}
            >
              <Text style={styles.retryButtonText}>Reintentar</Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* Modal con información de la mascota */}
      <Modal
        visible={modalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={handleCloseModal}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView showsVerticalScrollIndicator={false}>
              <Pressable style={styles.closeButton} onPress={handleCloseModal}>
                <Feather name="x" size={22} color={stylesVars.text} />
              </Pressable>

              {petInfo?.hasActivePost && (
                <View style={styles.alertBanner}>
                  <Feather name="alert-triangle" size={18} color="#D32F2F" />
                  <Text style={styles.alertText}>¡Esta mascota está reportada como PERDIDA!</Text>
                </View>
              )}

              <View style={styles.petImageContainer}>
                {petInfo?.foto ? (
                  <Image
                    source={{ uri: petInfo.foto }}
                    style={styles.petImage}
                    contentFit="cover"
                  />
                ) : (
                  <View style={styles.petImagePlaceholder}>
                    <Feather name="image" size={40} color={stylesVars.muted} />
                  </View>
                )}
              </View>

              <Text style={styles.petName}>{petInfo?.nombre}</Text>
              <Text style={styles.petBreed}>{petInfo?.raza || 'Raza desconocida'}</Text>

              <View style={styles.badgeRow}>
                {petInfo?.genero && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{petInfo.genero}</Text>
                  </View>
                )}
                {petInfo?.color && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{petInfo.color}</Text>
                  </View>
                )}
              </View>

              {petInfo?.rasgos && (
                <View style={styles.section}>
                  <Text style={styles.sectionTitle}>Rasgos distintivos</Text>
                  <Text style={styles.sectionText}>{petInfo.rasgos}</Text>
                </View>
              )}

              {petInfo?.owner && (
                <View style={styles.ownerCard}>
                  <Text style={styles.ownerTitle}>Información del dueño</Text>
                  <View style={styles.ownerRow}>
                    <View style={styles.ownerAvatar}>
                      <Feather name="user" size={20} color={stylesVars.muted} />
                    </View>
                    <View style={styles.ownerInfo}>
                      <Text style={styles.ownerName}>{petInfo.owner.nombre}</Text>
                      {petInfo.owner.telefono ? (
                        <Text style={styles.ownerPhone}>{petInfo.owner.telefono}</Text>
                      ) : (
                        <Text style={styles.noPhoneText}>Sin teléfono registrado</Text>
                      )}
                    </View>
                  </View>

                  {petInfo.owner.telefono && (
                    <View style={styles.contactActions}>
                      <Pressable style={styles.callButton} onPress={handleCall}>
                        <Feather name="phone" size={18} color="#FFFFFF" />
                        <Text style={styles.callButtonText}>Llamar al dueño</Text>
                      </Pressable>
                      <Pressable
                        style={styles.whatsappButton}
                        onPress={handleWhatsApp}
                      >
                        <Feather name="message-circle" size={18} color="#FFFFFF" />
                        <Text style={styles.contactButtonText}>WhatsApp</Text>
                      </Pressable>
                    </View>
                  )}
                </View>
              )}

              <Pressable style={styles.closeModalButton} onPress={handleCloseModal}>
                <Text style={styles.closeModalButtonText}>Cerrar</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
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
    flex: 1,
    paddingHorizontal: 18,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 18,
  },
  header: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: stylesVars.text,
  },
  scannerContainer: {
    flex: 1,
    borderRadius: 24,
    overflow: 'hidden',
    maxHeight: 400,
  },
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanFrame: {
    width: 250,
    height: 250,
    position: 'relative',
  },
  corner: {
    position: 'absolute',
    width: 40,
    height: 40,
    borderColor: stylesVars.primary,
    borderWidth: 4,
  },
  topLeft: {
    top: 0,
    left: 0,
    borderRightWidth: 0,
    borderBottomWidth: 0,
    borderTopLeftRadius: 12,
  },
  topRight: {
    top: 0,
    right: 0,
    borderLeftWidth: 0,
    borderBottomWidth: 0,
    borderTopRightRadius: 12,
  },
  bottomLeft: {
    bottom: 0,
    left: 0,
    borderRightWidth: 0,
    borderTopWidth: 0,
    borderBottomLeftRadius: 12,
  },
  bottomRight: {
    bottom: 0,
    right: 0,
    borderLeftWidth: 0,
    borderTopWidth: 0,
    borderBottomRightRadius: 12,
  },
  instructionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: stylesVars.card,
    padding: 14,
    borderRadius: 14,
    marginTop: 16,
    borderWidth: 1,
    borderColor: stylesVars.border,
  },
  instructionText: {
    flex: 1,
    fontSize: 13,
    color: stylesVars.muted,
    lineHeight: 18,
  },
  loadingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
  },
  loadingText: {
    fontSize: 13,
    color: stylesVars.muted,
  },
  errorCard: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 10,
    backgroundColor: '#FFEBEE',
    padding: 14,
    borderRadius: 14,
    marginTop: 12,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    color: '#D32F2F',
  },
  retryButton: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    backgroundColor: '#D32F2F',
    borderRadius: 8,
  },
  retryButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  permissionCard: {
    backgroundColor: stylesVars.card,
    padding: 24,
    borderRadius: 20,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: stylesVars.border,
  },
  iconCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#FFF1E4',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  permissionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: stylesVars.text,
    marginBottom: 8,
  },
  permissionText: {
    fontSize: 14,
    color: stylesVars.muted,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  primaryButton: {
    backgroundColor: stylesVars.primary,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 12,
    width: '100%',
    alignItems: 'center',
  },
  primaryButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: stylesVars.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    maxHeight: '85%',
  },
  closeButton: {
    position: 'absolute',
    top: 0,
    right: 0,
    padding: 8,
    zIndex: 10,
  },
  alertBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFEBEE',
    padding: 12,
    borderRadius: 12,
    marginBottom: 16,
  },
  alertText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '600',
    color: '#D32F2F',
  },
  petImageContainer: {
    alignItems: 'center',
    marginBottom: 16,
  },
  petImage: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F3F0EC',
  },
  petImagePlaceholder: {
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: '#F3F0EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  petName: {
    fontSize: 22,
    fontWeight: '700',
    color: stylesVars.text,
    textAlign: 'center',
  },
  petBreed: {
    fontSize: 14,
    color: stylesVars.muted,
    textAlign: 'center',
    marginTop: 4,
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginTop: 12,
  },
  badge: {
    backgroundColor: '#F3F0EC',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 12,
    color: stylesVars.muted,
    fontWeight: '600',
  },
  section: {
    marginTop: 20,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: stylesVars.text,
    marginBottom: 6,
  },
  sectionText: {
    fontSize: 13,
    color: stylesVars.muted,
    lineHeight: 20,
  },
  ownerCard: {
    marginTop: 20,
    backgroundColor: '#FFF8F0',
    padding: 16,
    borderRadius: 16,
  },
  ownerTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: stylesVars.text,
    marginBottom: 12,
  },
  ownerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  ownerAvatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: stylesVars.border,
  },
  ownerInfo: {
    flex: 1,
  },
  ownerName: {
    fontSize: 15,
    fontWeight: '600',
    color: stylesVars.text,
  },
  ownerPhone: {
    fontSize: 13,
    color: stylesVars.muted,
    marginTop: 2,
  },
  noPhoneText: {
    fontSize: 12,
    color: '#B0A090',
    marginTop: 2,
    fontStyle: 'italic',
  },
  contactActions: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 14,
  },
  callButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: stylesVars.primary,
    paddingVertical: 14,
    borderRadius: 12,
  },
  callButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  whatsappButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#25D366',
    paddingVertical: 14,
    borderRadius: 12,
  },
  contactButtonText: {
    fontSize: 14,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  closeModalButton: {
    marginTop: 20,
    paddingVertical: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: stylesVars.border,
    alignItems: 'center',
  },
  closeModalButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: stylesVars.text,
  },
});
