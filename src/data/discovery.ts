// Your discovery choices for Find Members, kept on the phone and sent to the server.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

type Discovery = { visible: boolean; interests: string[] };

export const useDiscovery = create<Discovery & { set: (p: Partial<Discovery>) => void }>()(
  persist((set) => ({ visible: true, interests: [], set: (p) => set(p) }), {
    name: 'tariq.discovery.v1',
    storage: createJSONStorage(() => AsyncStorage),
    partialize: ({ visible, interests }) => ({ visible, interests }),
  }),
);
