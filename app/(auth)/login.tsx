import { Feather } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { Link, router } from "expo-router";
import { Heart, Shield, Sparkles } from "lucide-react-native";
import React, { useState } from "react";
import {
  Dimensions,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import LoadingOverlay from "@/components/ui/loading-overlay";
import { supabase } from "@/src/lib/supabase";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

// Imagen hero de mascota
const HERO_PET_IMAGE =
  "https://images.unsplash.com/photo-1587300003388-59208cc962cb?w=600&q=80";

export default function Login() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const handleLogin = async () => {
    setErrorMessage("");
    if (!email.trim() || !password) {
      setErrorMessage("Completa tu correo y contrasena.");
      return;
    }

    setLoading(true);
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    setLoading(false);

    if (error) {
      setErrorMessage("No se pudo iniciar sesion. Revisa tus datos.");
      return;
    }

    router.replace("/(tabs)/inicio");
  };

  return (
    <View style={styles.container}>
      <LoadingOverlay visible={loading} variant="login" />

      {/* Fondo con gradiente */}
      <LinearGradient
        colors={["#B8E8E0", "#A0D8D0", "#98D4CC"]}
        style={StyleSheet.absoluteFill}
      />

      {/* Circulos decorativos de fondo */}
      <View style={styles.bgCircle1} />
      <View style={styles.bgCircle2} />
      <View style={styles.bgCircle3} />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Hero Section con imagen circular */}
          <View style={styles.heroSection}>
            {/* Imagen circular grande de mascota */}
            <View style={styles.heroImageWrapper}>
              <View style={styles.heroImageBorder}>
                <Image
                  source={{ uri: HERO_PET_IMAGE }}
                  style={styles.heroImage}
                  contentFit="cover"
                />
              </View>

              {/* Badge flotante izquierdo */}
              <View style={[styles.floatingBadge, styles.badgeLeft]}>
                <Heart size={14} color="#E85D75" fill="#E85D75" />
                <Text style={styles.badgeText}>Friendly</Text>
              </View>

              {/* Badge central destacado */}
              <View style={[styles.floatingBadge, styles.badgeCenter]}>
                <Sparkles size={16} color="#FFFFFF" />
                <Text style={styles.badgeCenterText}>Mascota Tarija</Text>
              </View>

              {/* Badge flotante derecho */}
              <View style={[styles.floatingBadge, styles.badgeRight]}>
                <Shield size={14} color="#4ECDC4" />
                <Text style={styles.badgeText}>Seguro</Text>
              </View>
            </View>
          </View>

          {/* Card principal con formulario */}
          <View style={styles.card}>
            {/* Handle indicator */}
            <View style={styles.handleBar} />

            <Text style={styles.title}>Bienvenido</Text>
            <Text style={styles.subtitle}>
              Inicia sesion para cuidar a las mascotas de Tarija
            </Text>

            {/* Email Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Correo electronico</Text>
              <View style={styles.inputWrapper}>
                <Feather name="mail" size={18} color={colors.muted} />
                <TextInput
                  style={styles.input}
                  placeholder="tu@email.com"
                  placeholderTextColor={colors.placeholder}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  value={email}
                  onChangeText={setEmail}
                />
              </View>
            </View>

            {/* Password Input */}
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Contrasena</Text>
              <View style={styles.inputWrapper}>
                <Feather name="lock" size={18} color={colors.muted} />
                <TextInput
                  style={styles.input}
                  placeholder="Tu contrasena secreta"
                  placeholderTextColor={colors.placeholder}
                  secureTextEntry={!showPassword}
                  value={password}
                  onChangeText={setPassword}
                />
                <Pressable
                  onPress={() => setShowPassword((prev) => !prev)}
                  hitSlop={10}
                >
                  <Feather
                    name={showPassword ? "eye" : "eye-off"}
                    size={18}
                    color={colors.muted}
                  />
                </Pressable>
              </View>
            </View>

            {/* Error Message */}
            {errorMessage ? (
              <View style={styles.errorBox}>
                <Feather name="alert-circle" size={16} color="#DC2626" />
                <Text style={styles.errorText}>{errorMessage}</Text>
              </View>
            ) : null}

            {/* Forgot Password */}
            <Link href="/(auth)/recuperar-contrasena" asChild>
              <Pressable style={styles.forgotButton}>
                <Text style={styles.forgotText}>Olvidaste tu contrasena?</Text>
              </Pressable>
            </Link>

            {/* Login Button */}
            <Pressable
              style={({ pressed }) => [
                styles.primaryButton,
                pressed && styles.primaryButtonPressed,
              ]}
              onPress={handleLogin}
              disabled={loading}
            >
              <Text style={styles.primaryButtonText}>
                {loading ? "Ingresando..." : "Ingresar"}
              </Text>
              <View style={styles.buttonIcon}>
                <Feather name="arrow-right" size={18} color="#FFFFFF" />
              </View>
            </Pressable>

            {/* Divider */}
            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>o continua con</Text>
              <View style={styles.dividerLine} />
            </View>

            {/* Social Buttons */}
            <View style={styles.socialRow}>
              <Pressable style={styles.socialButton}>
                <View style={styles.socialIconWrapper}>
                  <Text style={styles.socialIcon}>G</Text>
                </View>
                <Text style={styles.socialText}>Google</Text>
              </Pressable>
              <Pressable style={styles.socialButton}>
                <View style={styles.socialIconWrapper}>
                  <Feather name="smartphone" size={16} color={colors.text} />
                </View>
                <Text style={styles.socialText}>Apple</Text>
              </Pressable>
            </View>

            {/* Register Link */}
            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Nuevo en la comunidad?</Text>
              <Link href="/(auth)/registrar" asChild>
                <Pressable style={styles.registerButton}>
                  <Text style={styles.registerText}>Crear cuenta</Text>
                  <View style={styles.registerArrow}>
                    <Feather name="arrow-right" size={12} color="#FFFFFF" />
                  </View>
                </Pressable>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const colors = {
  background: "#B8E8E0",
  card: "#FFFFFF",
  text: "#1A1A1A",
  textSecondary: "#374151",
  muted: "#6B7280",
  placeholder: "#9CA3AF",
  border: "#E5E7EB",
  inputBg: "#F9FAFB",
  primary: "#1F2937",
  primaryLight: "#374151",
  accent: "#4ECDC4",
  error: "#FEE2E2",
  errorText: "#DC2626",
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },

  // Background circles
  bgCircle1: {
    position: "absolute",
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: "rgba(255, 255, 255, 0.15)",
    top: -100,
    right: -100,
  },
  bgCircle2: {
    position: "absolute",
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: "rgba(255, 255, 255, 0.1)",
    top: 60,
    left: -60,
  },
  bgCircle3: {
    position: "absolute",
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: "rgba(78, 205, 196, 0.2)",
    bottom: 200,
    right: -40,
  },

  // Hero Section
  heroSection: {
    alignItems: "center",
    paddingTop: 60,
    paddingBottom: 20,
  },
  heroImageWrapper: {
    position: "relative",
    alignItems: "center",
  },
  heroImageBorder: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "#FFFFFF",
    padding: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 10,
  },
  heroImage: {
    width: "100%",
    height: "100%",
    borderRadius: 64,
  },

  // Floating Badges
  floatingBadge: {
    position: "absolute",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 5,
  },
  badgeLeft: {
    top: 20,
    left: -40,
  },
  badgeCenter: {
    bottom: -15,
    backgroundColor: colors.accent,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  badgeRight: {
    top: 20,
    right: -40,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: "600",
    color: colors.muted,
  },
  badgeCenterText: {
    fontSize: 13,
    fontWeight: "700",
    color: "#FFFFFF",
  },

  // Card
  card: {
    flex: 1,
    backgroundColor: colors.card,
    borderTopLeftRadius: 36,
    borderTopRightRadius: 36,
    marginTop: 30,
    paddingHorizontal: 24,
    paddingTop: 16,
    paddingBottom: 40,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 20,
    elevation: 15,
  },
  handleBar: {
    width: 40,
    height: 4,
    backgroundColor: "#E5E7EB",
    borderRadius: 2,
    alignSelf: "center",
    marginBottom: 20,
  },

  // Typography
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: colors.text,
    textAlign: "center",
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 14,
    color: colors.muted,
    textAlign: "center",
    marginBottom: 28,
    lineHeight: 20,
  },

  // Input
  inputGroup: {
    marginBottom: 16,
  },
  inputLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
    marginBottom: 8,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: colors.inputBg,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },

  // Error
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: colors.error,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
    marginBottom: 12,
  },
  errorText: {
    color: colors.errorText,
    fontSize: 13,
    flex: 1,
  },

  // Forgot Password
  forgotButton: {
    alignSelf: "flex-end",
    marginBottom: 20,
  },
  forgotText: {
    color: colors.accent,
    fontSize: 13,
    fontWeight: "600",
  },

  // Primary Button
  primaryButton: {
    backgroundColor: colors.primary,
    borderRadius: 16,
    paddingVertical: 16,
    paddingHorizontal: 24,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  primaryButtonPressed: {
    backgroundColor: colors.primaryLight,
    transform: [{ scale: 0.98 }],
  },
  primaryButtonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "700",
  },
  buttonIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "rgba(255, 255, 255, 0.2)",
    alignItems: "center",
    justifyContent: "center",
  },

  // Divider
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 24,
    gap: 12,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.border,
  },
  dividerText: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "500",
  },

  // Social Buttons
  socialRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 24,
  },
  socialButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    backgroundColor: "#FFFFFF",
    borderRadius: 14,
    paddingVertical: 14,
    borderWidth: 1.5,
    borderColor: colors.border,
  },
  socialIconWrapper: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.inputBg,
    alignItems: "center",
    justifyContent: "center",
  },
  socialIcon: {
    fontSize: 14,
    fontWeight: "700",
    color: colors.text,
  },
  socialText: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "600",
  },

  // Footer
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  footerText: {
    color: colors.muted,
    fontSize: 14,
  },
  registerButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  registerText: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: "700",
  },
  registerArrow: {
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: "center",
    justifyContent: "center",
  },
});
