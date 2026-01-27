import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { Link, router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
    Pressable,
    SafeAreaView,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";

import { supabase } from "@/src/lib/supabase";

type PetDetail = {
  id: string;
  nombre: string;
  raza?: string | null;
  genero?: string | null;
  foto?: string | null;
  peso?: number | null;
  color?: string | null;
  edad?: string | null;
  rasgos?: string | null;
  fechaNacimiento?: string | null;
};

export default function PetPerfil() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [pet, setPet] = useState<PetDetail | null>(null);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      if (!id) return;
      const { data } = await supabase
        .from("pets")
        .select(
          "id, nombre, raza, genero, foto_perfil, peso_kg, rasgos_distintivos, fecha_nacimiento, color",
        )
        .eq("id", id)
        .single();
      if (!isMounted || !data) return;
      setPet({
        id: data.id,
        nombre: data.nombre,
        raza: data.raza,
        genero: data.genero,
        foto: data.foto_perfil,
        peso: data.peso_kg ?? null,
        color: data.color ?? "Caramelo",
        edad: data.fecha_nacimiento ?? null,
        rasgos: data.rasgos_distintivos || "Sin descripcion",
        fechaNacimiento: data.fecha_nacimiento ?? null,
      });
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const detail = pet ?? {
    id: "0",
    nombre: "Mascota",
    raza: "Criollo",
    genero: "Desconocido",
    foto: null,
    peso: 0,
    color: "Caramelo",
    edad: "0 anos",
    rasgos: "Sin descripcion",
    fechaNacimiento: null,
  };

  const ageText = useMemo(() => {
    if (!detail.fechaNacimiento) return "Sin dato";
    const birth = new Date(detail.fechaNacimiento);
    if (Number.isNaN(birth.getTime())) return "Sin dato";
    const diff = Date.now() - birth.getTime();
    const years = Math.floor(diff / (1000 * 60 * 60 * 24 * 365));
    return years > 0 ? `${years} anos` : "0 anos";
  }, [detail.fechaNacimiento]);

  const weightText = detail.peso ? `${detail.peso} kg` : "Sin dato";

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        contentContainerStyle={styles.container}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.heroCard}>
          {detail.foto ? (
            <Image
              source={{ uri: detail.foto }}
              style={styles.heroImage}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
          ) : (
            <Image
              source={{
                uri: "https://images.unsplash.com/photo-1507146426996-ef05306b995a?auto=format&fit=crop&w=800&q=80",
              }}
              style={styles.heroImage}
              contentFit="cover"
              cachePolicy="memory-disk"
            />
          )}
          <Pressable style={styles.heroBack} onPress={() => router.back()}>
            <Feather name="arrow-left" size={18} color={stylesVars.text} />
          </Pressable>
          <Link
            href={{
              pathname: "/(tabs)/mascotas/editar" as any,
              params: { id: detail.id },
            }}
            asChild
          >
            <Pressable style={styles.heroEdit}>
              <Feather name="edit-2" size={18} color={stylesVars.text} />
            </Pressable>
          </Link>
        </View>

        <View style={styles.profileCard}>
          <Text style={styles.name}>{detail.nombre}</Text>
          <View style={styles.locationRow}>
            <Feather name="map-pin" size={12} color={stylesVars.muted} />
            <Text style={styles.locationText}>Tarija, Bolivia</Text>
          </View>
          <View style={styles.tagRow}>
            <View style={styles.tagPill}>
              <Feather name="check" size={12} color={stylesVars.primary} />
              <Text style={styles.tagText}>Vacunado</Text>
            </View>
            <View style={styles.tagPill}>
              <Feather name="heart" size={12} color={stylesVars.primary} />
              <Text style={styles.tagText}>Amigable</Text>
            </View>
          </View>

          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Edad</Text>
              <Text style={styles.statValue}>{ageText}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Raza</Text>
              <Text style={styles.statValue}>{detail.raza || "Sin dato"}</Text>
            </View>
          </View>
          <View style={styles.statsRow}>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Peso</Text>
              <Text style={styles.statValue}>{weightText}</Text>
            </View>
            <View style={styles.statCard}>
              <Text style={styles.statLabel}>Color</Text>
              <Text style={styles.statValue}>{detail.color || "Sin dato"}</Text>
            </View>
          </View>
        </View>

        <View style={styles.aboutCard}>
          <Text style={styles.aboutTitle}>Sobre {detail.nombre}</Text>
          <Text style={styles.aboutText}>{detail.rasgos}</Text>
        </View>

        <Link
          href={{
            pathname: "/(tabs)/mascotas/qr" as any,
            params: { id: detail.id },
          }}
          asChild
        >
          <Pressable style={styles.primaryButton}>
            <Feather name="grid" size={18} color="#FFFFFF" />
            <Text style={styles.primaryText}>Ver QR</Text>
          </Pressable>
        </Link>
        <Link
          href={{
            pathname: "/(tabs)/mascotas/salud" as any,
            params: { id: detail.id },
          }}
          asChild
        >
          <Pressable style={styles.secondaryButton}>
            <Feather name="clipboard" size={18} color={stylesVars.primary} />
            <Text style={styles.secondaryText}>Registros de salud</Text>
          </Pressable>
        </Link>
      </ScrollView>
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
    paddingBottom: 32,
  },
  heroCard: {
    marginTop: 6,
    borderRadius: 24,
    overflow: "hidden",
    backgroundColor: stylesVars.card,
  },
  heroImage: {
    width: "100%",
    height: 240,
  },
  heroPlaceholder: {
    height: 240,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#F5E8D8",
  },
  heroBack: {
    position: "absolute",
    top: 12,
    left: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  heroEdit: {
    position: "absolute",
    top: 12,
    right: 12,
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
  },
  profileCard: {
    marginTop: -18,
    backgroundColor: stylesVars.card,
    borderRadius: 18,
    padding: 16,
    shadowColor: stylesVars.shadow,
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 6 },
  },
  name: {
    fontSize: 18,
    fontWeight: "700",
    color: stylesVars.text,
    textAlign: "center",
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    marginTop: 6,
  },
  locationText: {
    fontSize: 12,
    color: stylesVars.muted,
  },
  tagRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
    marginTop: 10,
  },
  tagPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: stylesVars.primarySoft,
    borderRadius: 14,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tagText: {
    fontSize: 11,
    color: stylesVars.primary,
    fontWeight: "700",
  },
  statsRow: {
    flexDirection: "row",
    gap: 12,
    marginTop: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: stylesVars.card,
    borderRadius: 16,
    padding: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: stylesVars.border,
  },
  statLabel: {
    fontSize: 11,
    color: stylesVars.muted,
  },
  statValue: {
    marginTop: 6,
    fontSize: 13,
    fontWeight: "700",
    color: stylesVars.text,
  },
  aboutCard: {
    marginTop: 16,
    backgroundColor: stylesVars.card,
    borderRadius: 18,
    padding: 16,
    borderWidth: 1,
    borderColor: stylesVars.border,
  },
  aboutTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: stylesVars.text,
  },
  aboutText: {
    marginTop: 8,
    fontSize: 12,
    color: stylesVars.muted,
    lineHeight: 18,
  },
  primaryButton: {
    marginTop: 18,
    backgroundColor: stylesVars.primary,
    borderRadius: 18,
    paddingVertical: 12,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  primaryText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
  },
  secondaryButton: {
    marginTop: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: stylesVars.primary,
    paddingVertical: 12,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  secondaryText: {
    color: stylesVars.primary,
    fontSize: 13,
    fontWeight: "700",
  },
});
