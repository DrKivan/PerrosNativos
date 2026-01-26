import Constants from 'expo-constants';
import React from 'react';
import { Platform, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

type Region = {
  latitude: number;
  longitude: number;
  latitudeDelta: number;
  longitudeDelta: number;
};

type MapViewProps = {
  style?: StyleProp<ViewStyle>;
  region?: Region;
  showsUserLocation?: boolean;
  onRegionChangeComplete?: (region: Region) => void;
  onPress?: (event: { nativeEvent: { coordinate: { latitude: number; longitude: number } } }) => void;
  children?: React.ReactNode;
};

type MarkerProps = {
  coordinate: { latitude: number; longitude: number };
  title?: string;
  description?: string;
  pinColor?: string;
};

let MapViewModule: React.ComponentType<any> | null = null;
let MarkerModule: React.ComponentType<any> | null = null;
let ProviderGoogle: any = undefined;

try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const maps = require('react-native-maps');
  MapViewModule = maps.default ?? maps.MapView;
  MarkerModule = maps.Marker ?? null;
  ProviderGoogle = maps.PROVIDER_GOOGLE;
} catch (error) {
  MapViewModule = null;
  MarkerModule = null;
}

const isExpoGo = Constants.appOwnership === 'expo';
export const isMapAvailable = !!MapViewModule && !isExpoGo;

export function MapView({ children, ...props }: MapViewProps) {
  if (!MapViewModule || isExpoGo) {
    return (
      <View style={[props.style, styles.placeholder]}>
        <Text style={styles.placeholderText}>Mapa no disponible en Expo Go.</Text>
      </View>
    );
  }

  const Component = MapViewModule as React.ComponentType<any>;

  return (
    <Component
      {...props}
      provider={Platform.OS === 'android' ? ProviderGoogle : undefined}
      style={props.style}>
      {children}
    </Component>
  );
}

export function MapMarker(props: MarkerProps) {
  if (!MarkerModule) return null;
  const Component = MarkerModule as React.ComponentType<any>;
  return <Component {...props} />;
}

const styles = StyleSheet.create({
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F6ECE3',
  },
  placeholderText: {
    fontSize: 12,
    color: '#8B7A6D',
  },
});
