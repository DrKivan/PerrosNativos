import { Feather } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { Image } from "expo-image";
import { Link } from "expo-router";
import React, { useCallback, useState } from "react";
import {
    Pressable,
    RefreshControl,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";

import { supabase } from "@/src/lib/supabase";

type PetItem = {
  id: string;
  nombre: string;
  raza?: string | null;
  genero?: string | null;
  foto?: string | null;
};

export default function PetsLista() {
  const [pets, setPets] = useState<PetItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadPets = useCallback(async (isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
    } else {
      setLoading(true);
    }
    const { data: sessionData } = await supabase.auth.getSession();
    const userId = sessionData.session?.user.id;
    if (!userId) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    const { data, error } = await supabase
      .from("pets")
      .select("id, nombre, raza, genero, foto_perfil")
      .eq("owner_id", userId)
      .order("created_at", { ascending: false });
    if (!error && data) {
      setPets(
        data.map((pet) => ({
          id: pet.id,
          nombre: pet.nombre,
          raza: pet.raza,
          genero: pet.genero,
          foto: pet.foto_perfil,
        })),
      );
    }
    setLoading(false);
    setRefreshing(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadPets();
    }, [loadPets]),
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadPets(true)}
            tintColor={stylesVars.primary}
            colors={[stylesVars.primary]}
          />
        }
      >
        <View style={styles.header}>
          <Pressable style={styles.iconButton}>
            <Feather name="settings" size={18} color={stylesVars.text} />
          </Pressable>
          <Text style={styles.headerTitle}>Mis Mascotas</Text>
          <Pressable style={styles.iconButton}>
            <Feather name="bell" size={18} color={stylesVars.text} />
          </Pressable>
        </View>

        <View style={styles.alertCard}>
          <View style={styles.alertIcon}>
            <Feather name="shield" size={16} color={stylesVars.primary} />
          </View>
          <View style={styles.alertInfo}>
            <Text style={styles.alertTitle}>Alerta comunitaria</Text>
            <Text style={styles.alertText}>
              Comparte el QR de tu mascota si se pierde.
            </Text>
          </View>
        </View>

        <View style={styles.list}>
          {loading
            ? Array.from({ length: 2 }).map((_, index) => (
                <View key={`pet-skel-${index}`} style={styles.cardSkeleton} />
              ))
            : pets.map((pet) => (
                <View key={pet.id} style={styles.card}>
                  <View style={styles.cardHeader}>
                    {pet.foto ? (
                      <Image
                        key={pet.foto}
                        source={{ uri: pet.foto }}
                        style={styles.avatar}
                        contentFit="cover"
                      />
                    ) : (
                      <View style={styles.avatarPlaceholder}>
                        <Feather
                          name="image"
                          size={16}
                          color={stylesVars.muted}
                        />
                      </View>
                    )}
                    <View style={styles.cardInfo}>
                      <Text style={styles.cardTitle}>{pet.nombre}</Text>
                      <View style={styles.badgeRow}>
                        {pet.genero ? (
                          <View style={styles.badge}>
                            <Text style={styles.badgeText}>{pet.genero}</Text>
                          </View>
                        ) : null}
                        {pet.raza ? (
                          <View style={styles.badgeSoft}>
                            <Text style={styles.badgeSoftText}>{pet.raza}</Text>
                          </View>
                        ) : null}
                      </View>
                    </View>
                    <Pressable style={styles.qrMini}>
                      <Feather
                        name="grid"
                        size={16}
                        color={stylesVars.primary}
                      />
                    </Pressable>
                  </View>

                  <View style={styles.cardActions}>
                    <Link
                      href={{
                        pathname: "/(tabs)/mascotas/perfil" as any,
                        params: { id: pet.id },
                      }}
                      asChild
                    >
                      <Pressable style={styles.actionButton}>
                        <Feather name="eye" size={14} color={stylesVars.text} />
                        <Text style={styles.actionText}>Ver</Text>
                      </Pressable>
                    </Link>
                    <Link
                      href={{
                        pathname: "/(tabs)/mascotas/editar" as any,
                        params: { id: pet.id },
                      }}
                      asChild
                    >
                      <Pressable style={styles.actionButton}>
                        <Feather
                          name="edit-2"
                          size={14}
                          color={stylesVars.text}
                        />
                        <Text style={styles.actionText}>Editar</Text>
                      </Pressable>
                    </Link>
                    <Link
                      href={{
                        pathname: "/(tabs)/mascotas/qr" as any,
                        params: { id: pet.id },
                      }}
                      asChild
                    >
                      <Pressable style={styles.actionButton}>
                        <Feather
                          name="grid"
                          size={14}
                          color={stylesVars.text}
                        />
                        <Text style={styles.actionText}>QR ID</Text>
                      </Pressable>
                    </Link>
                  </View>
                </View>
              ))}
        </View>
      </ScrollView>

      <Link href={"/(tabs)/mascotas/editar" as any} asChild>
        <Pressable style={styles.fab}>
          <Feather name="plus" size={18} color="#FFFFFF" />
          <Text style={styles.fabText}>Agregar mascota</Text>
        </Pressable>
      </Link>
    </SafeAreaView>
  );
}

const stylesVars = {
  background: "#F8F1E9",
  card: "#FFFFFF",
  primary: "#F39A2B",
  primarySoft: "#FBE6C6",
  text: "#2F1F16",
  muted: "#8B7A6D",
  border: "#EFE2D7",
  shadow: "#E6D9CE",
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: stylesVars.background,
  },
  container: {
    paddingHorizontal: 18,
    paddingBottom: 120,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 8,
    paddingBottom: 12,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: stylesVars.text,
  },
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#FFF8F1",
    alignItems: "center",
    justifyContent: "center",
  },
  alertCard: {
    flexDirection: "row",
    gap: 12,
    backgroundColor: "#FFF2E5",
    borderRadius: 18,
    padding: 14,
    marginBottom: 16,
  },
  alertIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: stylesVars.primarySoft,
    alignItems: "center",
    justifyContent: "center",
  },
  alertInfo: {
    flex: 1,
  },
  alertTitle: {
    fontSize: 13,
    fontWeight: "700",
    color: stylesVars.text,
  },
  alertText: {
    fontSize: 12,
    color: stylesVars.muted,
    marginTop: 4,
  },
  list: {
    gap: 14,
  },
  card: {
    backgroundColor: stylesVars.card,
    borderRadius: 20,
    padding: 14,
    shadowColor: stylesVars.shadow,
    shadowOpacity: 0.5,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatar: {
    width: 48,
    height: 48,
    borderRadius: 24,
  },
  avatarPlaceholder: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "#F5E8D8",
    alignItems: "center",
    justifyContent: "center",
  },
  cardInfo: {
    flex: 1,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: stylesVars.text,
  },
  badgeRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 6,
  },
  badge: {
    backgroundColor: "#FFE0C7",
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeText: {
    fontSize: 10,
    color: stylesVars.primary,
    fontWeight: "700",
  },
  badgeSoft: {
    backgroundColor: "#F3F0EC",
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  badgeSoftText: {
    fontSize: 10,
    color: stylesVars.muted,
    fontWeight: "700",
  },
  qrMini: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: "#FFF2E5",
    alignItems: "center",
    justifyContent: "center",
  },
  cardActions: {
    marginTop: 12,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  actionButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 6,
    paddingHorizontal: 10,
    backgroundColor: "#FFF8F1",
    borderRadius: 14,
  },
  actionText: {
    fontSize: 11,
    color: stylesVars.text,
    fontWeight: "600",
  },
  cardSkeleton: {
    height: 120,
    borderRadius: 20,
    backgroundColor: "#F2E6DC",
  },
  fab: {
    position: "absolute",
    right: 18,
    bottom: 80,
    backgroundColor: stylesVars.primary,
    borderRadius: 22,
    paddingVertical: 10,
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    shadowColor: stylesVars.primary,
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
  fabText: {
    color: "#FFFFFF",
    fontSize: 12,
    fontWeight: "700",
  },
});
