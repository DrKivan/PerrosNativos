import 'react-native-url-polyfill/auto';
import { createClient, processLock } from '@supabase/supabase-js';

const isBrowser = typeof window !== 'undefined';
const isNative = typeof navigator !== 'undefined' && navigator.product === 'ReactNative';

const webStorage = {
  getItem: (key: string) => (isBrowser ? window.localStorage.getItem(key) : null),
  setItem: (key: string, value: string) => {
    if (isBrowser) window.localStorage.setItem(key, value);
  },
  removeItem: (key: string) => {
    if (isBrowser) window.localStorage.removeItem(key);
  },
};

const authOptions = {
  autoRefreshToken: true,
  persistSession: true,
  detectSessionInUrl: false,
  ...(isBrowser ? { storage: webStorage } : {}),
  ...(isNative ? { lock: processLock } : {}),
};

export const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL!,
  process.env.EXPO_PUBLIC_SUPABASE_KEY!,
  {
    auth: authOptions,
  }
);

if (isNative) {
  const module = require('@react-native-async-storage/async-storage');
  // @ts-expect-error storage is mutable at runtime
  supabase.auth.storage = module.default;
}
