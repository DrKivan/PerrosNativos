import Constants from 'expo-constants';
import React, { useEffect, useRef, useState } from 'react';
import { Platform, StyleProp, StyleSheet, Text, View, ViewStyle } from 'react-native';
import { WebView } from 'react-native-webview';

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
const useNativeMap = !!MapViewModule && !isExpoGo;

// WebView map is always available as fallback
export const isMapAvailable = true;

// Generate Leaflet HTML for WebView
function generateMapHtml(region: Region, markers: MarkerProps[]): string {
  const markersJs = markers
    .map((m) => {
      const popup = m.title ? `.bindPopup('${m.title}${m.description ? '<br/>' + m.description : ''}')` : '';
      return `L.marker([${m.coordinate.latitude}, ${m.coordinate.longitude}])${popup}.addTo(map);`;
    })
    .join('\n');

  return `
<!DOCTYPE html>
<html>
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
  <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
  <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
  <style>
    * { margin: 0; padding: 0; }
    html, body, #map { width: 100%; height: 100%; }
  </style>
</head>
<body>
  <div id="map"></div>
  <script>
    var map = L.map('map', {
      zoomControl: true,
      attributionControl: false
    }).setView([${region.latitude}, ${region.longitude}], 14);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(map);
    
    ${markersJs}
    
    map.on('click', function(e) {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'mapPress',
        coordinate: { latitude: e.latlng.lat, longitude: e.latlng.lng }
      }));
    });
    
    map.on('moveend', function() {
      var center = map.getCenter();
      var bounds = map.getBounds();
      var ne = bounds.getNorthEast();
      var sw = bounds.getSouthWest();
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'regionChange',
        region: {
          latitude: center.lat,
          longitude: center.lng,
          latitudeDelta: ne.lat - sw.lat,
          longitudeDelta: ne.lng - sw.lng
        }
      }));
    });
  </script>
</body>
</html>
  `;
}

export function MapView({ children, style, region, onPress, onRegionChangeComplete, ...props }: MapViewProps) {
  const webViewRef = useRef<WebView>(null);
  const [markers, setMarkers] = useState<MarkerProps[]>([]);

  // Extract markers from children
  useEffect(() => {
    const extractedMarkers: MarkerProps[] = [];
    React.Children.forEach(children, (child) => {
      if (React.isValidElement(child) && (child.props as any).coordinate) {
        const childProps = child.props as MarkerProps;
        extractedMarkers.push({
          coordinate: childProps.coordinate,
          title: childProps.title,
          description: childProps.description,
          pinColor: childProps.pinColor,
        });
      }
    });
    setMarkers(extractedMarkers);
  }, [children]);

  // Use native map if available (Development Build)
  if (useNativeMap) {
    const Component = MapViewModule as React.ComponentType<any>;
    const regionProps = region ? { region } : { initialRegion: defaultRegion };

    return (
      <Component
        {...props}
        {...regionProps}
        onPress={onPress}
        onRegionChangeComplete={onRegionChangeComplete}
        provider={Platform.OS === 'android' ? ProviderGoogle : undefined}
        style={style}>
        {children}
      </Component>
    );
  }

  // Use WebView map (Expo Go fallback)
  const currentRegion = region || defaultRegion;
  const html = generateMapHtml(currentRegion, markers);

  const handleMessage = (event: any) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      if (data.type === 'mapPress' && onPress) {
        onPress({ nativeEvent: { coordinate: data.coordinate } });
      } else if (data.type === 'regionChange' && onRegionChangeComplete) {
        onRegionChangeComplete(data.region);
      }
    } catch (e) {
      // Ignore parse errors
    }
  };

  return (
    <View style={[style, styles.container]}>
      <WebView
        ref={webViewRef}
        source={{ html }}
        style={styles.webview}
        onMessage={handleMessage}
        scrollEnabled={false}
        bounces={false}
        javaScriptEnabled={true}
        domStorageEnabled={true}
      />
    </View>
  );
}

export function MapMarker({ onPress, ...props }: MarkerProps) {
  // For native maps
  if (useNativeMap && MarkerModule) {
    const Component = MarkerModule as React.ComponentType<any>;
    return <Component {...props} onPress={onPress ? () => onPress() : undefined} />;
  }
  // For WebView, markers are handled by the parent MapView
  return null;
}

export function MapCircle({ center, radius, strokeColor, fillColor, strokeWidth }: CircleProps) {
  if (!useNativeMap || !CircleModule) return null;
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
  container: {
    overflow: 'hidden',
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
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
});
