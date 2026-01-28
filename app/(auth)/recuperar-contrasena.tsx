import { Feather } from "@expo/vector-icons";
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

export default function RecuperarContrasena() {
  const [email, setEmail] = useState("");

  return (
    <SafeAreaView style={styles.safeArea}>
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
                <Feather name="key" size={30} color={stylesVars.primary} />
              </View>
            </View>

            <Text style={styles.title}>Recupera tu contrasena</Text>
            <Text style={styles.subtitle}>
              Ingresa tu correo y te enviaremos un enlace para restablecerla.
            </Text>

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

            <Pressable style={styles.primaryButton} disabled>
              <Text style={styles.primaryButtonText}>Enviar enlace</Text>
              <Feather
                name="arrow-right"
                size={18}
                color={stylesVars.buttonText}
              />
            </Pressable>

            <View style={styles.footerRow}>
              <Text style={styles.footerText}>Recordaste tu contrasena?</Text>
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
    fontSize: 24,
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
    marginBottom: 20,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: stylesVars.text,
  },
  primaryButton: {
    backgroundColor: "#F2B394",
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  primaryButtonText: {
    color: stylesVars.buttonText,
    fontSize: 16,
    fontWeight: "700",
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    marginTop: 20,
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
