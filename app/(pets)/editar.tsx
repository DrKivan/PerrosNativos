import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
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
} from "react-native";

import LoadingOverlay from "@/components/ui/loading-overlay";
import { supabase } from "@/src/lib/supabase";

const genders = [
  { label: "Macho", value: "MACHO" },
  { label: "Hembra", value: "HEMBRA" },
  { label: "Desconocido", value: "DESCONOCIDO" },
];

export default function PetEditar() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [loading, setLoading] = useState(false);
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [originalImageUri, setOriginalImageUri] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [breed, setBreed] = useState("");
  const [gender, setGender] = useState(genders[0]);
  const [birthDate, setBirthDate] = useState("");
  const [weight, setWeight] = useState("");
  const [color, setColor] = useState("");
  const [traits, setTraits] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [userId, setUserId] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      const { data: sessionData } = await supabase.auth.getSession();
      if (!isMounted) return;
      setUserId(sessionData.session?.user.id ?? null);

      if (!id) return;
      const { data } = await supabase
        .from("pets")
        .select(
          "nombre, raza, genero, fecha_nacimiento, peso_kg, rasgos_distintivos, foto_perfil, color",
        )
        .eq("id", id)
        .single();
      if (!isMounted || !data) return;
      setName(data.nombre || "");
      setBreed(data.raza || "");
      const found = genders.find((item) => item.value === data.genero);
      setGender(found ?? genders[0]);
      setBirthDate(data.fecha_nacimiento ?? "");
      setWeight(data.peso_kg ? String(data.peso_kg) : "");
      setColor(data.color ?? "");
      setTraits(data.rasgos_distintivos ?? "");
      setImageUri(data.foto_perfil ?? null);
      setOriginalImageUri(data.foto_perfil ?? null);
    };
    load();
    return () => {
      isMounted = false;
    };
  }, [id]);

  const handlePickImage = async () => {
    setErrorMessage("");
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setErrorMessage("Necesitamos permiso para acceder a tus fotos.");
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

  const handleSave = async () => {
    setErrorMessage("");
    if (!userId) {
      setErrorMessage("Necesitas iniciar sesion para guardar.");
      return;
    }
    if (!name.trim()) {
      setErrorMessage("Agrega el nombre de tu mascota.");
      return;
    }

    setLoading(true);
    let petId = id ?? null;

    if (!petId) {
      const { data, error } = await supabase
        .from("pets")
        .insert({
          owner_id: userId,
          nombre: name.trim(),
          raza: breed.trim() || null,
          genero: gender.value,
          fecha_nacimiento: birthDate || null,
          peso_kg: weight ? Number(weight) : null,
          color: color.trim() || null,
          rasgos_distintivos: traits.trim() || null,
        })
        .select("id")
        .single();
      if (error || !data) {
        setLoading(false);
        setErrorMessage("No se pudo guardar la mascota.");
        return;
      }
      petId = data.id;
    } else {
      const { error } = await supabase
        .from("pets")
        .update({
          nombre: name.trim(),
          raza: breed.trim() || null,
          genero: gender.value,
          fecha_nacimiento: birthDate || null,
          peso_kg: weight ? Number(weight) : null,
          color: color.trim() || null,
          rasgos_distintivos: traits.trim() || null,
        })
        .eq("id", petId);
      if (error) {
        setLoading(false);
        setErrorMessage("No se pudo actualizar la mascota.");
        return;
      }
    }

    const imageChanged =
      imageUri && imageUri !== originalImageUri && !imageUri.startsWith("http");
    if (imageChanged && petId) {
      const manipulated = await manipulateAsync(
        imageUri,
        [{ resize: { width: 1200 } }],
        { compress: 0.7, format: SaveFormat.JPEG },
      );
      const response = await fetch(manipulated.uri);
      const buffer = await response.arrayBuffer();
      const filePath = `${userId}/${petId}.jpg`;
      const { error: uploadError } = await supabase.storage
        .from("mascotas")
        .upload(filePath, new Uint8Array(buffer), {
          contentType: "image/jpeg",
          upsert: true,
        });

      if (uploadError) {
        console.error("pet-avatar-upload-error", uploadError);
      } else {
        const { data: publicUrl } = supabase.storage
          .from("mascotas")
          .getPublicUrl(filePath);
        // Agregar timestamp para evitar caché
        const urlWithCacheBuster = `${publicUrl.publicUrl}?t=${Date.now()}`;
        console.log("pet-avatar-public-url", urlWithCacheBuster);
        const { error: updateError } = await supabase
          .from("pets")
          .update({ foto_perfil: urlWithCacheBuster })
          .eq("id", petId);
        if (updateError) {
          console.error("pet-avatar-update-error", updateError);
        }
      }
    }

    setLoading(false);
    router.back();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <LoadingOverlay visible={loading} variant="post" title="Guardando" />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <Pressable onPress={() => router.back()}>
              <Feather name="arrow-left" size={18} color={stylesVars.text} />
            </Pressable>
            <Text style={styles.headerTitle}>
              {id ? "Editar mascota" : "Agregar mascota"}
            </Text>
            <Pressable>
              <Feather
                name="more-horizontal"
                size={18}
                color={stylesVars.text}
              />
            </Pressable>
          </View>

          <Pressable style={styles.photoCard} onPress={handlePickImage}>
            {imageUri ? (
              <Image
                source={{ uri: imageUri }}
                style={styles.photoPreview}
                contentFit="cover"
              />
            ) : (
              <View style={styles.photoContent}>
                <View style={styles.photoIcon}>
                  <Feather name="camera" size={20} color={stylesVars.primary} />
                </View>
                <Text style={styles.photoTitle}>Subir foto</Text>
                <Text style={styles.photoSubtitle}>
                  Agrega una foto clara de tu mascota
                </Text>
              </View>
            )}
          </Pressable>

          <Text style={styles.sectionLabel}>NOMBRE</Text>
          <TextInput
            style={styles.input}
            placeholder="Nombre de tu mascota"
            placeholderTextColor={stylesVars.placeholder}
            value={name}
            onChangeText={setName}
          />

          <Text style={styles.sectionLabel}>RAZA</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej. Labrador, Mestizo"
            placeholderTextColor={stylesVars.placeholder}
            value={breed}
            onChangeText={setBreed}
          />

          <Text style={styles.sectionLabel}>GENERO</Text>
          <View style={styles.genderRow}>
            {genders.map((item) => {
              const active = item.value === gender.value;
              return (
                <Pressable
                  key={item.value}
                  style={[styles.genderPill, active && styles.genderPillActive]}
                  onPress={() => setGender(item)}
                >
                  <Text
                    style={[
                      styles.genderText,
                      active && styles.genderTextActive,
                    ]}
                  >
                    {item.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.rowInputs}>
            <View style={styles.rowItem}>
              <Text style={styles.sectionLabel}>FECHA NACIMIENTO</Text>
              <TextInput
                style={styles.input}
                placeholder="yyyy-mm-dd"
                placeholderTextColor={stylesVars.placeholder}
                value={birthDate}
                onChangeText={setBirthDate}
              />
            </View>
            <View style={styles.rowItem}>
              <Text style={styles.sectionLabel}>PESO (KG)</Text>
              <TextInput
                style={styles.input}
                placeholder="0.0"
                placeholderTextColor={stylesVars.placeholder}
                value={weight}
                onChangeText={setWeight}
                keyboardType="decimal-pad"
              />
            </View>
          </View>

          <Text style={styles.sectionLabel}>COLOR</Text>
          <TextInput
            style={styles.input}
            placeholder="Ej. Caramelo"
            placeholderTextColor={stylesVars.placeholder}
            value={color}
            onChangeText={setColor}
          />

          <Text style={styles.sectionLabel}>RASGOS DISTINTIVOS</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Describe rasgos, marcas o comportamiento"
            placeholderTextColor={stylesVars.placeholder}
            value={traits}
            onChangeText={setTraits}
            multiline
          />

          {errorMessage ? (
            <Text style={styles.error}>{errorMessage}</Text>
          ) : null}

          <Pressable style={styles.ctaButton} onPress={handleSave}>
            <Text style={styles.ctaText}>Guardar perfil</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const stylesVars = {
  background: "#F8F1E9",
  card: "#FFFFFF",
  primary: "#F39A2B",
  text: "#2F1F16",
  muted: "#8B7A6D",
  placeholder: "#B6A79A",
  border: "#EFE2D7",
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
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: "700",
    color: stylesVars.text,
  },
  photoCard: {
    marginTop: 10,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: stylesVars.border,
    backgroundColor: "#FFF8F1",
    overflow: "hidden",
  },
  photoContent: {
    paddingVertical: 28,
    alignItems: "center",
  },
  photoIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: "#FFF1E4",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 10,
  },
  photoTitle: {
    fontSize: 14,
    fontWeight: "700",
    color: stylesVars.text,
  },
  photoSubtitle: {
    marginTop: 6,
    fontSize: 12,
    color: stylesVars.muted,
  },
  photoPreview: {
    width: "100%",
    height: 200,
  },
  sectionLabel: {
    fontSize: 12,
    letterSpacing: 1,
    color: stylesVars.muted,
    marginTop: 16,
    marginBottom: 8,
    fontWeight: "600",
  },
  input: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: stylesVars.border,
    padding: 14,
    backgroundColor: "#FFFFFF",
    fontSize: 14,
    color: stylesVars.text,
  },
  genderRow: {
    flexDirection: "row",
    gap: 10,
  },
  genderPill: {
    flex: 1,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: stylesVars.border,
    paddingVertical: 8,
    alignItems: "center",
  },
  genderPillActive: {
    backgroundColor: stylesVars.primary,
    borderColor: stylesVars.primary,
  },
  genderText: {
    fontSize: 12,
    color: stylesVars.muted,
    fontWeight: "600",
  },
  genderTextActive: {
    color: "#FFFFFF",
  },
  rowInputs: {
    flexDirection: "row",
    gap: 12,
  },
  rowItem: {
    flex: 1,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: "top",
  },
  error: {
    marginTop: 10,
    fontSize: 12,
    color: "#C24D39",
  },
  ctaButton: {
    marginTop: 20,
    backgroundColor: stylesVars.primary,
    borderRadius: 20,
    paddingVertical: 14,
    alignItems: "center",
  },
  ctaText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "700",
  },
});
