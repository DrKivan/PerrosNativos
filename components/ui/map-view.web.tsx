import 'leaflet/dist/leaflet.css';
import React, { useEffect, useMemo, useState } from 'react';
import { StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';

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

type LeafletModules = {
  MapContainer: React.ComponentType<any>;
  TileLayer: React.ComponentType<any>;
  useMap: () => any;
  useMapEvents: (handlers: Record<string, (...args: any[]) => void>) => any;
  Marker: React.ComponentType<any>;
  Popup: React.ComponentType<any>;
  Circle: React.ComponentType<any>;
};

const isBrowser = typeof window !== 'undefined';
const defaultRegion = {
  latitude: -21.5355,
  longitude: -64.7295,
  latitudeDelta: 0.07,
  longitudeDelta: 0.07,
};

let MarkerModule: React.ComponentType<any> | null = null;
let PopupModule: React.ComponentType<any> | null = null;
let CircleModule: React.ComponentType<any> | null = null;
let LeafletLib: any = null;
let MarkerIconUrls: { iconUrl: string; iconRetinaUrl: string; shadowUrl: string } | null = null;

export const isMapAvailable = true;

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));
const getZoomFromDelta = (delta?: number) => {
  if (!delta || Number.isNaN(delta)) return 13;
  const zoom = Math.log2(360 / delta);
  return clamp(Math.round(zoom), 3, 19);
};

export function MapView({ children, region, onPress, onRegionChangeComplete, style }: MapViewProps) {
  const [modules, setModules] = useState<LeafletModules | null>(null);
  const mergedRegion = region ?? defaultRegion;
  const center = useMemo(
    () => [mergedRegion.latitude, mergedRegion.longitude] as [number, number],
    [mergedRegion.latitude, mergedRegion.longitude]
  );
  const zoom = useMemo(
    () => getZoomFromDelta(mergedRegion.longitudeDelta || mergedRegion.latitudeDelta),
    [mergedRegion.latitudeDelta, mergedRegion.longitudeDelta]
  );
  const containerStyle = StyleSheet.flatten(style) ?? {};
  const sizeKey = `${containerStyle.width ?? 'auto'}x${containerStyle.height ?? 'auto'}`;

  useEffect(() => {
    let isMounted = true;
    const load = async () => {
      if (!isBrowser) return;
      const leaflet = await import('leaflet');
      const reactLeaflet = await import('react-leaflet');
      const iconRetinaUrl = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png';
      const iconUrl = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png';
      const shadowUrl = 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png';
      if (!isMounted) return;
      LeafletLib = leaflet;
      MarkerIconUrls = { iconUrl, iconRetinaUrl, shadowUrl };
      MarkerModule = reactLeaflet.Marker;
      PopupModule = reactLeaflet.Popup;
      CircleModule = reactLeaflet.Circle;
      leaflet.Icon.Default.mergeOptions({ iconRetinaUrl, iconUrl, shadowUrl });
      setModules({
        MapContainer: reactLeaflet.MapContainer,
        TileLayer: reactLeaflet.TileLayer,
        useMap: reactLeaflet.useMap,
        useMapEvents: reactLeaflet.useMapEvents,
        Marker: reactLeaflet.Marker,
        Popup: reactLeaflet.Popup,
        Circle: reactLeaflet.Circle,
      });
    };
    load();
    return () => {
      isMounted = false;
    };
  }, []);

  if (!isBrowser) {
    return (
      <View style={[containerStyle, styles.placeholder]}>
        <Text style={styles.placeholderText}>Mapa no disponible en web.</Text>
      </View>
    );
  }

  if (!modules) {
    return (
      <View style={[containerStyle, styles.placeholder]}>
        <Text style={styles.placeholderText}>Cargando mapa...</Text>
      </View>
    );
  }

  const { MapContainer, TileLayer, useMap, useMapEvents } = modules;

  const MapUpdater = () => {
    const map = useMap();
    useEffect(() => {
      map.setView(center, zoom, { animate: false });
      const timer = setTimeout(() => map.invalidateSize(), 0);
      return () => clearTimeout(timer);
    }, [center, map, zoom]);
    return null;
  };

  const MapSizer = () => {
    const map = useMap();
    useEffect(() => {
      const timer = setTimeout(() => map.invalidateSize(), 0);
      return () => clearTimeout(timer);
    }, [map, sizeKey]);
    return null;
  };

  const MapEvents = () => {
    const map = useMapEvents({
      click: (event: { latlng: { lat: number; lng: number } }) => {
        onPress?.({
          nativeEvent: { coordinate: { latitude: event.latlng.lat, longitude: event.latlng.lng } },
        });
      },
      moveend: () => {
        if (!onRegionChangeComplete) return;
        const bounds = map.getBounds();
        const center = map.getCenter();
        const latitudeDelta = Math.abs(bounds.getNorth() - bounds.getSouth());
        const longitudeDelta = Math.abs(bounds.getEast() - bounds.getWest());
        onRegionChangeComplete({
          latitude: center.lat,
          longitude: center.lng,
          latitudeDelta,
          longitudeDelta,
        });
      },
      zoomend: () => {
        if (!onRegionChangeComplete) return;
        const bounds = map.getBounds();
        const center = map.getCenter();
        const latitudeDelta = Math.abs(bounds.getNorth() - bounds.getSouth());
        const longitudeDelta = Math.abs(bounds.getEast() - bounds.getWest());
        onRegionChangeComplete({
          latitude: center.lat,
          longitude: center.lng,
          latitudeDelta,
          longitudeDelta,
        });
      },
    });
    return null;
  };

  return (
    <View style={[styles.wrapper, containerStyle]}>
      <MapContainer center={center} zoom={zoom} style={styles.map} scrollWheelZoom>
        <TileLayer attribution="&copy; OpenStreetMap contributors" url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" />
        <MapUpdater />
        <MapSizer />
        <MapEvents />
        {children}
      </MapContainer>
    </View>
  );
}

export function MapMarker({ coordinate, title, description, onPress }: MarkerProps) {
  if (!MarkerModule) return null;
  const Component = MarkerModule as React.ComponentType<any>;
  const Popup = PopupModule as React.ComponentType<any> | null;
  const position: [number, number] = [coordinate.latitude, coordinate.longitude];
  const icon =
    LeafletLib && MarkerIconUrls
      ? LeafletLib.icon({
          iconUrl: MarkerIconUrls.iconUrl,
          iconRetinaUrl: MarkerIconUrls.iconRetinaUrl,
          shadowUrl: MarkerIconUrls.shadowUrl,
          iconSize: [25, 41],
          iconAnchor: [12, 41],
          popupAnchor: [1, -34],
          shadowSize: [41, 41],
        })
      : undefined;
  return (
    <Component position={position} icon={icon} eventHandlers={onPress ? { click: onPress } : undefined}>
      {Popup && (title || description) ? (
        <Popup>
          <View style={styles.popup}>
            {title ? <Text style={styles.popupTitle}>{title}</Text> : null}
            {description ? <Text style={styles.popupText}>{description}</Text> : null}
          </View>
        </Popup>
      ) : null}
    </Component>
  );
}

export function MapCircle({ center, radius, strokeColor, fillColor, strokeWidth }: CircleProps) {
  if (!CircleModule) return null;
  const Component = CircleModule as React.ComponentType<any>;
  return (
    <Component
      center={[center.latitude, center.longitude]}
      radius={radius}
      pathOptions={{
        color: strokeColor ?? '#F39A2B',
        weight: strokeWidth ?? 2,
        fillColor: fillColor ?? 'rgba(243, 154, 43, 0.15)',
        fillOpacity: 1,
      }}
    />
  );
}

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
    height: '100%',
  },
  map: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F6ECE3',
  },
  placeholderText: {
    fontSize: 12,
    color: '#8B7A6D',
  },
  popup: {
    gap: 4,
  },
  popupTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#2F1F16',
  },
  popupText: {
    fontSize: 11,
    color: '#8B7A6D',
  },
});
