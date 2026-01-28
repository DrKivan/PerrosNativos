import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Linking,
  Pressable,
  SafeAreaView,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { MapMarker, MapView } from '@/components/ui/map-view';
import { supabase } from '@/src/lib/supabase';

type ServiceDetail = {
  id: number;
  name: string;
  category: string;
  description: string;
  schedule: string;
  phone: string;
  website: string;
  imageUrl?: string;
  coordinate?: { latitude: number; longitude: number };
  createdBy?: string;
};

const typeLabels: Record<string, string> = {
  VETERINARIA: 'Veterinaria',
  VACUNACION: 'Centro de Vacunación',
  PET_SHOP: 'Pet Shop',
  PARQUE: 'Parque',
  REFUGIO: 'Refugio',
};

export default function ServicioDetalle() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [detail, setDetail] = useState<ServiceDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  useEffect(() => {
    const getUser = async () => {
      const { data } = await supabase.auth.getSession();
      setCurrentUserId(data.session?.user.id ?? null);
    };
    getUser();
  }, []);

  useEffect(() => {
    let isMounted = true;
    const loadDetail = async () => {
      if (!id) return;
      setLoading(true);
      const { data, error } = await supabase
        .from('services')
        .select(
          'id, nombre, tipo, descripcion, horario_atencion, telefono_contacto, web_o_facebook, foto_url, lat, lng, created_by'
        )
        .eq('id', Number(id))
        .single();

      console.log('service-detail', { data, error });

      if (!isMounted) return;
      setLoading(false);
      
      if (!error && data) {
        setDetail({
          id: data.id,
          name: data.nombre,
          category: data.tipo,
          description: data.descripcion || '',
          schedule: data.horario_atencion || '',
          phone: data.telefono_contacto || '',
          website: data.web_o_facebook || '',
          imageUrl: data.foto_url || '',
          coordinate: data.lat && data.lng ? { latitude: data.lat, longitude: data.lng } : undefined,
          createdBy: data.created_by,
        });
      }
    };

    loadDetail();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const openGoogleMaps = () => {
    if (detail?.coordinate) {
      const { latitude, longitude } = detail.coordinate;
      const url = `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`;
      Linking.openURL(url);
    }
  };

  const handleCall = () => {
    if (detail?.phone) {
      Linking.openURL(`tel:${detail.phone}`);
    }
  };

  const handleShare = async () => {
    if (!detail) return;
    try {
      await Share.share({
        message: `${detail.name} - ${typeLabels[detail.category] || detail.category}\n${detail.phone ? 'Tel: ' + detail.phone : ''}\nEncontrado en PerrosNativos 🐕`,
      });
    } catch (e) {
      // ignore
    }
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

  if (!detail) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.loadingContainer}>
          <Feather name="alert-circle" size={40} color={stylesVars.muted} />
          <Text style={styles.loadingText}>Servicio no encontrado</Text>
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Text style={styles.backButtonText}>Volver</Text>
          </Pressable>
        </View>
      </SafeAreaView>
    );
  }

  const isOwner = currentUserId && detail?.createdBy && currentUserId === detail.createdBy;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false}>
        {/* Header con imagen */}
        <View style={styles.heroCard}>
          <Image
            source={{ uri: detail.imageUrl || 'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=800&q=80' }}
            style={styles.heroImage}
            contentFit="cover"
          />
          <Pressable style={styles.heroBack} onPress={() => router.back()}>
            <Feather name="arrow-left" size={18} color={stylesVars.text} />
          </Pressable>
          <View style={styles.heroActions}>
            {isOwner && (
              <Pressable 
                style={styles.heroEdit} 
                onPress={() => router.push({ pathname: '/(services)/editar', params: { id: String(detail.id) } })}
              >
                <Feather name="edit-2" size={18} color={stylesVars.text} />
              </Pressable>
            )}
            <Pressable style={styles.heroShare} onPress={handleShare}>
              <Feather name="share-2" size={18} color={stylesVars.text} />
            </Pressable>
          </View>
        </View>

        {/* Info principal */}
        <View style={styles.detailCard}>
          {isOwner && (
            <View style={styles.ownerBadge}>
              <Feather name="check-circle" size={12} color="#4CAF50" />
              <Text style={styles.ownerBadgeText}>Tu servicio</Text>
            </View>
          )}
          <View style={styles.categoryBadge}>
            <Text style={styles.categoryBadgeText}>
              {typeLabels[detail.category] || detail.category}
            </Text>
          </View>
          
          <Text style={styles.title}>{detail.name}</Text>
          
          {detail.description ? (
            <Text style={styles.description}>{detail.description}</Text>
          ) : null}

          {detail.phone ? (
            <Pressable style={styles.infoRow} onPress={handleCall}>
              <View style={styles.infoIcon}>
                <Feather name="phone" size={14} color={stylesVars.primary} />
              </View>
              <Text style={styles.infoText}>{detail.phone}</Text>
              <Feather name="chevron-right" size={16} color={stylesVars.muted} />
            </Pressable>
          ) : null}

          {detail.website ? (
            <Pressable 
              style={styles.infoRow} 
              onPress={() => {
                if (detail.website.startsWith('http')) {
                  Linking.openURL(detail.website);
                } else {
                  Linking.openURL(`https://${detail.website}`);
                }
              }}
            >
              <View style={styles.infoIcon}>
                <Feather name="globe" size={14} color={stylesVars.primary} />
              </View>
              <Text style={styles.infoText} numberOfLines={1}>{detail.website}</Text>
              <Feather name="chevron-right" size={16} color={stylesVars.muted} />
            </Pressable>
          ) : null}

          {detail.schedule ? (
            <View style={styles.infoRow}>
              <View style={styles.infoIcon}>
                <Feather name="clock" size={14} color={stylesVars.primary} />
              </View>
              <Text style={styles.infoText}>{detail.schedule}</Text>
            </View>
          ) : null}
        </View>

        {/* Mapa */}
        {detail.coordinate ? (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Ubicación</Text>
            </View>
            <View style={styles.mapCard}>
              <MapView
                style={styles.map}
                region={{
                  ...detail.coordinate,
                  latitudeDelta: 0.01,
                  longitudeDelta: 0.01,
                }}
              >
                <MapMarker coordinate={detail.coordinate} title={detail.name} />
              </MapView>
            </View>

            {/* Botón Google Maps */}
            <Pressable style={styles.mapsButton} onPress={openGoogleMaps}>
              <Feather name="navigation" size={18} color="#FFFFFF" />
              <Text style={styles.mapsButtonText}>Abrir en Google Maps</Text>
            </Pressable>
          </>
        ) : null}

        {/* Botones de acción */}
        <View style={styles.actionsRow}>
          {detail.phone ? (
            <Pressable style={styles.actionButton} onPress={handleCall}>
              <Feather name="phone" size={18} color={stylesVars.primary} />
              <Text style={styles.actionButtonText}>Llamar</Text>
            </Pressable>
          ) : null}
          <Pressable style={styles.actionButton} onPress={handleShare}>
            <Feather name="share-2" size={18} color={stylesVars.primary} />
            <Text style={styles.actionButtonText}>Compartir</Text>
          </Pressable>
        </View>
      </ScrollView>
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
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    fontSize: 14,
    color: stylesVars.muted,
  },
  backButton: {
    marginTop: 12,
    backgroundColor: stylesVars.primary,
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 12,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  heroCard: {
    marginTop: 6,
    borderRadius: 24,
    overflow: 'hidden',
    backgroundColor: stylesVars.card,
  },
  heroImage: {
    width: '100%',
    height: 200,
  },
  heroBack: {
    position: 'absolute',
    top: 12,
    left: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroActions: {
    position: 'absolute',
    top: 12,
    right: 12,
    flexDirection: 'row',
    gap: 8,
  },
  heroEdit: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroShare: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ownerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    alignSelf: 'flex-start',
    backgroundColor: '#E8F5E9',
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    marginBottom: 8,
  },
  ownerBadgeText: {
    fontSize: 10,
    color: '#4CAF50',
    fontWeight: '600',
  },
  detailCard: {
    marginTop: 14,
    backgroundColor: stylesVars.card,
    borderRadius: 20,
    padding: 16,
    shadowColor: stylesVars.shadow,
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
  },
  categoryBadge: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFF2E5',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 12,
  },
  categoryBadgeText: {
    fontSize: 11,
    color: stylesVars.primary,
    fontWeight: '700',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: stylesVars.text,
  },
  description: {
    marginTop: 8,
    fontSize: 13,
    color: stylesVars.muted,
    lineHeight: 20,
  },
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 14,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: stylesVars.border,
  },
  infoIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FFF2E5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    color: stylesVars.text,
  },
  sectionHeader: {
    marginTop: 20,
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: stylesVars.text,
  },
  mapCard: {
    borderRadius: 18,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: stylesVars.border,
  },
  map: {
    height: 180,
  },
  mapsButton: {
    marginTop: 12,
    backgroundColor: stylesVars.primary,
    borderRadius: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    shadowColor: stylesVars.primary,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  mapsButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: stylesVars.border,
  },
  actionButtonText: {
    color: stylesVars.primary,
    fontSize: 13,
    fontWeight: '700',
  },
});
