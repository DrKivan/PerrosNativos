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
  onPress?: () => void;
};

type CircleProps = {
  center: { latitude: number; longitude: number };
  radius: number;
  strokeColor?: string;
  fillColor?: string;
  strokeWidth?: number;
};

const defaultRegion: Region = {
  latitude: -21.5355,
  longitude: -64.7295,
  latitudeDelta: 0.07,
  longitudeDelta: 0.07,
};

let MapViewModule: React.ComponentType<any> | null = null;
let MarkerModule: React.ComponentType<any> | null = null;
let CircleModule: React.ComponentType<any> | null = null;
let ProviderGoogle: any = undefined;

try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const maps = require('react-native-maps');
  MapViewModule = maps.default ?? maps.MapView;
  MarkerModule = maps.Marker ?? null;
  CircleModule = maps.Circle ?? null;
  ProviderGoogle = maps.PROVIDER_GOOGLE;
} catch (error) {
  MapViewModule = null;
  MarkerModule = null;
  CircleModule = null;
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
  const { region, ...rest } = props;
  const regionProps = region ? { region } : { initialRegion: defaultRegion };

  return (
    <Component
      {...rest}
      {...regionProps}
      provider={Platform.OS === 'android' ? ProviderGoogle : undefined}
      style={props.style}>
      {children}
    </Component>
  );
}

export function MapMarker({ onPress, ...props }: MarkerProps) {
  if (!MarkerModule) return null;
  const Component = MarkerModule as React.ComponentType<any>;
  return <Component {...props} onPress={onPress ? () => onPress() : undefined} />;
}

export function MapCircle({ center, radius, strokeColor, fillColor, strokeWidth }: CircleProps) {
  if (!CircleModule) return null;
  const Component = CircleModule as React.ComponentType<any>;
  return (
    <Component
      center={center}
      radius={radius}
      strokeColor={strokeColor}
      fillColor={fillColor}
      strokeWidth={strokeWidth}
    />
  );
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
