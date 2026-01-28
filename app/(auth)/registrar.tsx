import { Feather, FontAwesome } from "@expo/vector-icons";
import { Link, router } from "expo-router";
import React, { useState } from "react";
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

export default function Registrar() {
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [infoMessage, setInfoMessage] = useState("");

  const handleRegister = async () => {
    setErrorMessage("");
    setInfoMessage("");

    if (!fullName.trim() || !email.trim() || !password || !confirmPassword) {
      setErrorMessage("Completa todos los campos.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Las contrasenas no coinciden.");
      return;
    }

    setLoading(true);
    const { data, error } = await supabase.auth.signUp({
      email: email.trim(),
      password,
    });

    if (error) {
      setLoading(false);
      setErrorMessage("No se pudo crear la cuenta. Intenta de nuevo.");
      return;
    }

    const user = data.user;
    if (user) {
      const { error: profileError } = await supabase.from("profiles").insert({
        id: user.id,
        full_name: fullName.trim(),
      });

      if (profileError) {
        setLoading(false);
        setErrorMessage("Cuenta creada, pero falta completar el perfil.");
        return;
      }
    }

    setLoading(false);
    setInfoMessage("Cuenta creada. Revisa tu correo para confirmar.");
    router.replace("/(auth)/login");
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <LoadingOverlay visible={loading} variant="registro" />
      <View style={styles.background}>
        <View style={styles.circleLarge} />
        <View style={styles.circleSmall} />
      </View>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled"
        >
          <Pressable style={styles.backButton} onPress={() => router.back()}>
            <Feather name="arrow-left" size={20} color={stylesVars.text} />
          </Pressable>

          <View style={styles.card}>
            <View style={styles.logoWrapper}>
              <View style={styles.logoCircle}>
                <Feather
                  name="user-plus"
                  size={30}
                  color={stylesVars.primary}
                />
              </View>
            </View>

            <Text style={styles.title}>Unete a la manada</Text>
            <Text style={styles.subtitle}>
              Crea tu cuenta para conectar con amantes de mascotas.
            </Text>

            <Text style={styles.label}>NOMBRE COMPLETO</Text>
            <View style={styles.inputWrapper}>
              <Feather name="user" size={18} color={stylesVars.muted} />
              <TextInput
                style={styles.input}
                placeholder="Tu nombre"
                placeholderTextColor={stylesVars.placeholder}
                value={fullName}
                onChangeText={setFullName}
              />
            </View>

            <Text style={styles.label}>CORREO ELECTRONICO</Text>
            <View style={styles.inputWrapper}>
              <Feather name="mail" size={18} color={stylesVars.muted} />
              <TextInput
                style={styles.input}
                placeholder="tu@email.com"
                placeholderTextColor={stylesVars.placeholder}
                keyboardType="email-address"
                autoCapitalize="none"
                value={email}
                onChangeText={setEmail}
              />
            </View>

            <Text style={styles.label}>CONTRASENA</Text>
            <View style={styles.inputWrapper}>
              <Feather name="lock" size={18} color={stylesVars.muted} />
              <TextInput
                style={styles.input}
                placeholder="Crea una contrasena"
                placeholderTextColor={stylesVars.placeholder}
                secureTextEntry={!showPassword}
                value={password}
                onChangeText={setPassword}
              />
              <Pressable onPress={() => setShowPassword((prev) => !prev)}>
                <Feather
                  name={showPassword ? "eye" : "eye-off"}
                  size={18}
                  color={stylesVars.muted}
                />
              </Pressable>
            </View>

            <Text style={styles.label}>CONFIRMAR CONTRASENA</Text>
            <View style={styles.inputWrapper}>
              <Feather name="lock" size={18} color={stylesVars.muted} />
              <TextInput
                style={styles.input}
                placeholder="Repite tu contrasena"
                placeholderTextColor={stylesVars.placeholder}
                secureTextEntry={!showConfirm}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
              />
              <Pressable onPress={() => setShowConfirm((prev) => !prev)}>
                <Feather
                  name={showConfirm ? "eye" : "eye-off"}
                  size={18}
                  color={stylesVars.muted}
                />
              </Pressable>
            </View>

            {errorMessage ? (
              <Text style={styles.error}>{errorMessage}</Text>
            ) : null}
            {infoMessage ? (
              <Text style={styles.info}>{infoMessage}</Text>
            ) : null}

            <Pressable
              style={styles.primaryButton}
              onPress={handleRegister}
              disabled={loading}
            >
              <Text style={styles.primaryButtonText}>
                {loading ? "Creando cuenta..." : "Crear cuenta"}
              </Text>
              <Feather
                name="arrow-right"
                size={18}
                color={stylesVars.buttonText}
              />
            </Pressable>

            <View style={styles.dividerRow}>
              <View style={styles.dividerLine} />
              <Text style={styles.dividerText}>O</Text>
              <View style={styles.dividerLine} />
            </View>

            <View style={styles.socialRow}>
              <Pressable style={styles.socialButton} disabled>
                <FontAwesome name="google" size={18} color={stylesVars.text} />
                <Text style={styles.socialText}>Google</Text>
              </Pressable>
              <Pressable style={styles.socialButton} disabled>
                <FontAwesome name="apple" size={18} color={stylesVars.text} />
                <Text style={styles.socialText}>Apple</Text>
              </Pressable>
            </View>

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Ya tienes cuenta?</Text>
              <Link href="/(auth)/login" asChild>
                <Pressable>
                  <Text style={styles.footerLink}>Inicia sesion</Text>
                </Pressable>
              </Link>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const stylesVars = {
  background: "#F8F1E9",
  card: "#FFF8F1",
  primary: "#F49A6C",
  primaryDark: "#E68958",
  text: "#3E2B22",
  muted: "#8B7A6D",
  placeholder: "#B6A79A",
  border: "#E8D8CC",
  inputBg: "#FFF2E6",
  buttonText: "#FFFFFF",
  link: "#59B3A5",
  shadow: "#E9DED4",
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: stylesVars.background,
  },
  flex: {
    flex: 1,
  },
  background: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: stylesVars.background,
  },
  circleLarge: {
    position: "absolute",
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: "#FBEFE3",
    top: -60,
    right: -80,
  },
  circleSmall: {
    position: "absolute",
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: "#FCE5D7",
    bottom: 40,
    left: -30,
  },
  container: {
    paddingHorizontal: 24,
    paddingBottom: 32,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#FFF8F1",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 12,
    marginBottom: 10,
    shadowColor: stylesVars.shadow,
    shadowOpacity: 0.4,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 6 },
  },
  card: {
    backgroundColor: stylesVars.card,
    borderRadius: 28,
    padding: 24,
    marginTop: 10,
    shadowColor: stylesVars.shadow,
    shadowOpacity: 0.8,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 12 },
    elevation: 2,
  },
  logoWrapper: {
    alignItems: "center",
    marginBottom: 16,
  },
  logoCircle: {
    width: 86,
    height: 86,
    borderRadius: 43,
    backgroundColor: "#FFF1E4",
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontSize: 26,
    fontWeight: "700",
    color: stylesVars.text,
    textAlign: "center",
  },
  subtitle: {
    marginTop: 6,
    fontSize: 14,
    color: stylesVars.muted,
    textAlign: "center",
    marginBottom: 22,
  },
  label: {
    fontSize: 12,
    color: stylesVars.muted,
    marginBottom: 8,
    letterSpacing: 1,
  },
  inputWrapper: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    backgroundColor: stylesVars.inputBg,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: stylesVars.border,
    marginBottom: 16,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: stylesVars.text,
  },
  error: {
    color: "#C24D39",
    fontSize: 13,
    marginBottom: 8,
  },
  info: {
    color: "#3B7F6F",
    fontSize: 13,
    marginBottom: 10,
  },
  primaryButton: {
    backgroundColor: stylesVars.primary,
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    shadowColor: stylesVars.primaryDark,
    shadowOpacity: 0.4,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 8 },
  },
  primaryButtonText: {
    color: stylesVars.buttonText,
    fontSize: 16,
    fontWeight: "700",
  },
  dividerRow: {
    flexDirection: "row",
    alignItems: "center",
    marginVertical: 18,
    gap: 10,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: stylesVars.border,
  },
  dividerText: {
    color: stylesVars.muted,
    fontSize: 12,
    letterSpacing: 1,
  },
  socialRow: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 18,
  },
  socialButton: {
    flex: 1,
    borderRadius: 16,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
    borderWidth: 1,
    borderColor: stylesVars.border,
    backgroundColor: "#FFFDFC",
  },
  socialText: {
    color: stylesVars.text,
    fontSize: 14,
    fontWeight: "600",
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },
  footerText: {
    color: stylesVars.muted,
    fontSize: 13,
  },
  footerLink: {
    color: stylesVars.primary,
    fontSize: 13,
    fontWeight: "700",
  },
});
