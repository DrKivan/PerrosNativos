import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import DateTimePicker from '@react-native-community/datetimepicker';
import * as ImagePicker from 'expo-image-picker';
import { manipulateAsync, SaveFormat } from 'expo-image-manipulator';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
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
} from 'react-native';

import LoadingOverlay from '@/components/ui/loading-overlay';
import { supabase } from '@/src/lib/supabase';

const recordTypes = ['Vacuna', 'Desparasitacion', 'Medicamento', 'Consulta', 'Cirugia', 'Higiene', 'Peso', 'Cita'];

export default function PetRecordNuevo() {
  const { id, recordId, kind } = useLocalSearchParams<{ id?: string; recordId?: string; kind?: string }>();
  const [recordType, setRecordType] = useState(recordTypes[0]);
  const [date, setDate] = useState('');
  const [nextDate, setNextDate] = useState('');
  const [notes, setNotes] = useState('');
  const [productName, setProductName] = useState('');
  const [vetName, setVetName] = useState('');
  const [clinicName, setClinicName] = useState('');
  const [weight, setWeight] = useState('');
  const [timeText, setTimeText] = useState('');
  const [imageUris, setImageUris] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [userId, setUserId] = useState<string | null>(null);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showNextDatePicker, setShowNextDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [existingImages, setExistingImages] = useState<string[]>([]);
  const previewImages = useMemo(() => [...existingImages, ...imageUris], [existingImages, imageUris]);

  const isMedicalRecord = useMemo(
    () => ['Vacuna', 'Desparasitacion', 'Medicamento', 'Consulta', 'Cirugia', 'Higiene'].includes(recordType),
    [recordType]
  );
  const isWeight = recordType === 'Peso';
  const isAppointment = recordType === 'Cita';

  useEffect(() => {
    let isMounted = true;
    const loadSession = async () => {
      const { data } = await supabase.auth.getSession();
      if (!isMounted) return;
      setUserId(data.session?.user.id ?? null);
    };
    loadSession();
    return () => {
      isMounted = false;
    };
  }, []);

  useEffect(() => {
    let isMounted = true;
    const loadRecord = async () => {
      if (!recordId || !id) return;
      if (kind === 'weight') {
        const { data } = await supabase.from('pet_weight_logs').select('peso_kg, fecha, notas').eq('id', recordId).single();
        if (!isMounted || !data) return;
        setRecordType('Peso');
        setWeight(String(data.peso_kg));
        const dateObj = new Date(data.fecha);
        const day = String(dateObj.getDate()).padStart(2, '0');
        const month = String(dateObj.getMonth() + 1).padStart(2, '0');
        const year = dateObj.getFullYear();
        setDate(`${day}/${month}/${year}`);
        setNotes(data.notas ?? '');
        return;
      }
      if (kind === 'appointment') {
        const { data } = await supabase
          .from('pet_appointments')
          .select('fecha, motivo, clinica_nombre, notas')
          .eq('id', recordId)
          .single();
        if (!isMounted || !data) return;
        setRecordType('Cita');
        const dateObj = new Date(data.fecha);
        const day = String(dateObj.getDate()).padStart(2, '0');
        const month = String(dateObj.getMonth() + 1).padStart(2, '0');
        const year = dateObj.getFullYear();
        setDate(`${day}/${month}/${year}`);
        setTimeText(`${String(dateObj.getHours()).padStart(2, '0')}:${String(dateObj.getMinutes()).padStart(2, '0')}`);
        setProductName(data.motivo ?? '');
        setClinicName(data.clinica_nombre ?? '');
        setNotes(data.notas ?? '');
        return;
      }

      const { data } = await supabase
        .from('medical_records')
        .select(
          'tipo, nombre_producto, fecha_aplicacion, fecha_proxima, notas, veterinario_nombre, clinica_nombre, fotos_comprobante'
        )
        .eq('id', recordId)
        .single();
      if (!isMounted || !data) return;
      const typeMap: Record<string, string> = {
        VACUNA: 'Vacuna',
        DESPARASITACION: 'Desparasitacion',
        MEDICAMENTO: 'Medicamento',
        CONSULTA: 'Consulta',
        CIRUGIA: 'Cirugia',
        HIGIENE: 'Higiene',
      };
      setRecordType(typeMap[data.tipo] ?? 'Consulta');
      const dateObj = new Date(data.fecha_aplicacion);
      const day = String(dateObj.getDate()).padStart(2, '0');
      const month = String(dateObj.getMonth() + 1).padStart(2, '0');
      const year = dateObj.getFullYear();
      setDate(`${day}/${month}/${year}`);
      if (data.fecha_proxima) {
        const next = new Date(data.fecha_proxima);
        const nd = String(next.getDate()).padStart(2, '0');
        const nm = String(next.getMonth() + 1).padStart(2, '0');
        const ny = next.getFullYear();
        setNextDate(`${nd}/${nm}/${ny}`);
      }
      setProductName(data.nombre_producto ?? '');
      setNotes(data.notas ?? '');
      setVetName(data.veterinario_nombre ?? '');
      setClinicName(data.clinica_nombre ?? '');
      if (Array.isArray(data.fotos_comprobante)) {
        setExistingImages(data.fotos_comprobante);
      }
    };
    loadRecord();
    return () => {
      isMounted = false;
    };
  }, [id, kind, recordId]);

  const parseDate = (value: string) => {
    const parts = value.split('/');
    if (parts.length !== 3) return null;
    const [day, month, year] = parts.map((item) => Number(item));
    if (!day || !month || !year) return null;
    const iso = new Date(year, month - 1, day);
    if (Number.isNaN(iso.getTime())) return null;
    return iso.toISOString().slice(0, 10);
  };

  const mergeDateTime = (dateValue: string, timeValue: string) => {
    const isoDate = parseDate(dateValue);
    if (!isoDate) return null;
    if (!timeValue) return `${isoDate}T09:00:00Z`;
    const [hour, minute] = timeValue.split(':').map((value) => Number(value));
    if (Number.isNaN(hour) || Number.isNaN(minute)) return `${isoDate}T09:00:00Z`;
    const local = new Date(isoDate);
    local.setHours(hour, minute, 0, 0);
    return local.toISOString();
  };

  const handlePickPhoto = async () => {
    setErrorMessage('');
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setErrorMessage('Necesitamos permiso para acceder a tus fotos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 0.8,
      allowsMultipleSelection: true,
    });
    if (!result.canceled) {
      const nextUris = result.assets.map((asset) => asset.uri);
      setImageUris((current) => [...current, ...nextUris]);
    }
  };

  const handleSave = async () => {
    setErrorMessage('');
    if (!id || !userId) {
      setErrorMessage('Necesitas iniciar sesion.');
      return;
    }
    const isoDate = parseDate(date);
    if (!isoDate) {
      setErrorMessage('Ingresa una fecha valida (dd/mm/aaaa).');
      return;
    }

    setLoading(true);
    const tipoMap: Record<string, string> = {
      Vacuna: 'VACUNA',
      Desparasitacion: 'DESPARASITACION',
      Medicamento: 'MEDICAMENTO',
      Consulta: 'CONSULTA',
      Cirugia: 'CIRUGIA',
      Higiene: 'HIGIENE',
    };
    if (isWeight) {
      const weightValue = Number(weight);
      if (!weightValue) {
        setLoading(false);
        setErrorMessage('Ingresa el peso en kg.');
        return;
      }
      const { error } = recordId
        ? await supabase
            .from('pet_weight_logs')
            .update({ peso_kg: weightValue, fecha: isoDate, notas: notes.trim() || null })
            .eq('id', recordId)
        : await supabase
            .from('pet_weight_logs')
            .insert({ pet_id: id, peso_kg: weightValue, fecha: isoDate, notas: notes.trim() || null });
      setLoading(false);
      if (error) {
        setErrorMessage('No se pudo guardar el peso.');
        return;
      }
      router.back();
      return;
    }

    if (isAppointment) {
      const dateTime = mergeDateTime(date, timeText);
      if (!dateTime) {
        setLoading(false);
        setErrorMessage('Ingresa fecha y hora validas.');
        return;
      }
      const { error } = recordId
        ? await supabase
            .from('pet_appointments')
            .update({
              fecha: dateTime,
              motivo: productName.trim() || null,
              clinica_nombre: clinicName.trim() || null,
              estado: 'PROGRAMADA',
              notas: notes.trim() || null,
            })
            .eq('id', recordId)
        : await supabase.from('pet_appointments').insert({
            pet_id: id,
            fecha: dateTime,
            motivo: productName.trim() || null,
            clinica_nombre: clinicName.trim() || null,
            estado: 'PROGRAMADA',
            notas: notes.trim() || null,
          });
      setLoading(false);
      if (error) {
        setErrorMessage('No se pudo guardar la cita.');
        return;
      }
      router.back();
      return;
    }

    const medicalPayload = {
      pet_id: id,
      tipo: tipoMap[recordType] ?? 'CONSULTA',
      nombre_producto: productName.trim() || recordType,
      fecha_aplicacion: isoDate,
      fecha_proxima: nextDate ? parseDate(nextDate) : null,
      notas: notes.trim() || null,
      veterinario_nombre: vetName.trim() || null,
      clinica_nombre: clinicName.trim() || null,
    };

    const { data, error } = recordId
      ? await supabase.from('medical_records').update(medicalPayload).eq('id', recordId).select('id').single()
      : await supabase.from('medical_records').insert(medicalPayload).select('id').single();

    if (error || !data) {
      setLoading(false);
      setErrorMessage('No se pudo guardar el registro.');
      return;
    }

    if (imageUris.length > 0) {
      const uploadedUrls: string[] = [];
      for (const uri of imageUris) {
        const manipulated = await manipulateAsync(
          uri,
          [{ resize: { width: 1200 } }],
          { compress: 0.7, format: SaveFormat.JPEG }
        );
        const response = await fetch(manipulated.uri);
        const buffer = await response.arrayBuffer();
        const filePath = `${userId}/${id}/${data.id}/${Date.now()}-${Math.floor(Math.random() * 10000)}.jpg`;
        const { error: uploadError } = await supabase.storage
          .from('medical-docs')
          .upload(filePath, new Uint8Array(buffer), { contentType: 'image/jpeg', upsert: false });
        if (!uploadError) {
          const { data: publicUrl } = supabase.storage.from('medical-docs').getPublicUrl(filePath);
          uploadedUrls.push(publicUrl.publicUrl);
        }
      }
      const merged = [...existingImages, ...uploadedUrls];
      if (merged.length > 0) {
        await supabase.from('medical_records').update({ fotos_comprobante: merged }).eq('id', data.id);
      }
    }

    setLoading(false);
    router.back();
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <LoadingOverlay visible={loading} variant="post" title="Guardando" />
      <KeyboardAvoidingView style={styles.flex} behavior="padding" keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}>
        <ScrollView contentContainerStyle={styles.container} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <Pressable onPress={() => router.back()}>
              <Feather name="arrow-left" size={18} color={stylesVars.text} />
            </Pressable>
            <Text style={styles.headerTitle}>Nuevo registro</Text>
            <View style={styles.headerSpacer} />
          </View>

          <View style={styles.titleBlock}>
            <Text style={styles.title}>Agregar historial medico</Text>
            <Text style={styles.subtitle}>Mantiene un registro seguro y ordenado.</Text>
          </View>

          <Text style={styles.sectionLabel}>TIPO DE REGISTRO</Text>
          <View style={styles.typeRow}>
            {recordTypes.map((item) => {
              const active = item === recordType;
              return (
                <Pressable
                  key={item}
                  style={[styles.typePill, active && styles.typePillActive]}
                  onPress={() => setRecordType(item)}>
                  <Text style={[styles.typeText, active && styles.typeTextActive]}>{item}</Text>
                </Pressable>
              );
            })}
          </View>

          <Text style={styles.sectionLabel}>FECHA DE ATENCION</Text>
          <Pressable style={styles.input} onPress={() => setShowDatePicker(true)}>
            <Text style={styles.inputText}>{date || 'dd/mm/aaaa'}</Text>
          </Pressable>

          {showDatePicker ? (
            <DateTimePicker
              value={date ? new Date(parseDate(date) ?? Date.now()) : new Date()}
              mode="date"
              onChange={(_, selected) => {
                setShowDatePicker(false);
                if (selected) {
                  const day = String(selected.getDate()).padStart(2, '0');
                  const month = String(selected.getMonth() + 1).padStart(2, '0');
                  const year = selected.getFullYear();
                  setDate(`${day}/${month}/${year}`);
                }
              }}
            />
          ) : null}

          {isMedicalRecord ? (
            <>
              <Text style={styles.sectionLabel}>NOMBRE DEL PRODUCTO</Text>
              <TextInput
                style={styles.input}
                placeholder="Ej. Sextuple"
                placeholderTextColor={stylesVars.placeholder}
                value={productName}
                onChangeText={setProductName}
              />
            </>
          ) : null}

          {isMedicalRecord && (recordType === 'Vacuna' || recordType === 'Desparasitacion') ? (
            <>
              <Text style={styles.sectionLabel}>PROXIMA FECHA</Text>
              <Pressable style={styles.input} onPress={() => setShowNextDatePicker(true)}>
                <Text style={styles.inputText}>{nextDate || 'dd/mm/aaaa'}</Text>
              </Pressable>
              {showNextDatePicker ? (
                <DateTimePicker
                  value={nextDate ? new Date(parseDate(nextDate) ?? Date.now()) : new Date()}
                  mode="date"
                  onChange={(_, selected) => {
                    setShowNextDatePicker(false);
                    if (selected) {
                      const day = String(selected.getDate()).padStart(2, '0');
                      const month = String(selected.getMonth() + 1).padStart(2, '0');
                      const year = selected.getFullYear();
                      setNextDate(`${day}/${month}/${year}`);
                    }
                  }}
                />
              ) : null}
            </>
          ) : null}

          {isAppointment ? (
            <>
              <Text style={styles.sectionLabel}>HORA</Text>
              <Pressable style={styles.input} onPress={() => setShowTimePicker(true)}>
                <Text style={styles.inputText}>{timeText || 'HH:mm'}</Text>
              </Pressable>
              {showTimePicker ? (
                <DateTimePicker
                  value={new Date()}
                  mode="time"
                  onChange={(_, selected) => {
                    setShowTimePicker(false);
                    if (selected) {
                      setTimeText(
                        `${String(selected.getHours()).padStart(2, '0')}:${String(selected.getMinutes()).padStart(2, '0')}`
                      );
                    }
                  }}
                />
              ) : null}
              <Text style={styles.sectionLabel}>CLINICA</Text>
              <TextInput
                style={styles.input}
                placeholder="Nombre de la clinica"
                placeholderTextColor={stylesVars.placeholder}
                value={clinicName}
                onChangeText={setClinicName}
              />
              <Text style={styles.sectionLabel}>MOTIVO</Text>
              <TextInput
                style={styles.input}
                placeholder="Control, consulta, cirugia"
                placeholderTextColor={stylesVars.placeholder}
                value={productName}
                onChangeText={setProductName}
              />
            </>
          ) : null}

          {isWeight ? (
            <>
              <Text style={styles.sectionLabel}>PESO (KG)</Text>
              <TextInput
                style={styles.input}
                placeholder="0.0"
                placeholderTextColor={stylesVars.placeholder}
                value={weight}
                onChangeText={setWeight}
                keyboardType="decimal-pad"
              />
            </>
          ) : null}

          <Text style={styles.sectionLabel}>NOTAS Y DETALLES</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Nombre del veterinario, dosis, indicaciones..."
            placeholderTextColor={stylesVars.placeholder}
            value={notes}
            onChangeText={setNotes}
            multiline
          />

          {isMedicalRecord ? (
            <>
              <Text style={styles.sectionLabel}>VETERINARIO</Text>
              <TextInput
                style={styles.input}
                placeholder="Nombre del veterinario"
                placeholderTextColor={stylesVars.placeholder}
                value={vetName}
                onChangeText={setVetName}
              />
              <Text style={styles.sectionLabel}>CLINICA</Text>
              <TextInput
                style={styles.input}
                placeholder="Clinica o lugar"
                placeholderTextColor={stylesVars.placeholder}
                value={clinicName}
                onChangeText={setClinicName}
              />
            </>
          ) : null}

          {isMedicalRecord ? (
            <>
              <Text style={styles.sectionLabel}>CERTIFICADO / FOTOS</Text>
              <View style={styles.uploadCard}>
                {previewImages.length > 0 ? (
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.previewRow}
                    keyboardShouldPersistTaps="handled">
                    {previewImages.map((uri) => (
                      <View key={uri}>
                        <Image source={{ uri }} style={styles.uploadPreview} contentFit="cover" />
                        <Pressable
                          style={styles.removeButton}
                          onPress={() => {
                            setImageUris((current) => current.filter((item) => item !== uri));
                            setExistingImages((current) => current.filter((item) => item !== uri));
                          }}>
                          <Feather name="x" size={12} color={stylesVars.text} />
                        </Pressable>
                      </View>
                    ))}
                    <Pressable style={styles.addMore} onPress={handlePickPhoto}>
                      <Feather name="plus" size={18} color={stylesVars.primary} />
                    </Pressable>
                  </ScrollView>
                ) : (
                  <Pressable style={styles.uploadContent} onPress={handlePickPhoto}>
                    <View style={styles.uploadIcon}>
                      <Feather name="camera" size={20} color={stylesVars.primary} />
                    </View>
                    <Text style={styles.uploadTitle}>Subir documentos</Text>
                    <Text style={styles.uploadText}>Adjunta imagen o PDF del certificado.</Text>
                  </Pressable>
                )}
              </View>
            </>
          ) : null}

          <View style={styles.tipCard}>
            <Feather name="info" size={14} color={stylesVars.primary} />
            <Text style={styles.tipText}>Los registros verificados ayudan en emergencias.</Text>
          </View>

          {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
          <Pressable style={styles.ctaButton} onPress={handleSave}>
            <Text style={styles.ctaText}>Guardar registro</Text>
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
  text: '#2F1F16',
  muted: '#8B7A6D',
  placeholder: '#B6A79A',
  border: '#EFE2D7',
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
    paddingBottom: 140,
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
  titleBlock: {
    marginTop: 6,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: stylesVars.text,
  },
  subtitle: {
    marginTop: 6,
    fontSize: 12,
    color: stylesVars.muted,
  },
  sectionLabel: {
    fontSize: 12,
    letterSpacing: 1,
    color: stylesVars.muted,
    marginTop: 16,
    marginBottom: 8,
    fontWeight: '600',
  },
  typeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typePill: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 14,
    backgroundColor: '#FFF0DA',
  },
  typePillActive: {
    backgroundColor: stylesVars.primary,
  },
  typeText: {
    fontSize: 11,
    color: stylesVars.muted,
    fontWeight: '600',
  },
  typeTextActive: {
    color: '#FFFFFF',
  },
  input: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: stylesVars.border,
    padding: 14,
    backgroundColor: '#FFFFFF',
    fontSize: 14,
    color: stylesVars.text,
  },
  inputText: {
    fontSize: 14,
    color: stylesVars.text,
  },
  textArea: {
    minHeight: 110,
    textAlignVertical: 'top',
  },
  uploadCard: {
    borderRadius: 18,
    borderWidth: 1,
    borderColor: stylesVars.border,
    backgroundColor: '#FFF8F1',
    paddingVertical: 22,
    alignItems: 'center',
    gap: 6,
  },
  uploadContent: {
    alignItems: 'center',
    gap: 6,
  },
  uploadPreview: {
    width: 140,
    height: 140,
    borderRadius: 12,
  },
  previewRow: {
    gap: 10,
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  addMore: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: '#FFF1E4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeButton: {
    position: 'absolute',
    top: 6,
    right: 6,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#E6D9CE',
    shadowOpacity: 0.6,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  uploadIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#FFF1E4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: stylesVars.text,
  },
  uploadText: {
    fontSize: 11,
    color: stylesVars.muted,
  },
  tipCard: {
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FFF2E5',
    borderRadius: 14,
    padding: 10,
  },
  tipText: {
    fontSize: 11,
    color: stylesVars.muted,
  },
  ctaButton: {
    marginTop: 20,
    backgroundColor: stylesVars.primary,
    borderRadius: 20,
    paddingVertical: 14,
    alignItems: 'center',
  },
  ctaText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '700',
  },
  error: {
    marginTop: 10,
    fontSize: 12,
    color: '#C24D39',
  },
});
