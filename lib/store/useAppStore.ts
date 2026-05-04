'use client'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

interface AppState {
  currency: string
  language: string
  darkMode: boolean
  density: 'comfortable' | 'compact'
  setCurrency: (v: string) => void
  setLanguage:  (v: string) => void
  setDarkMode:  (v: boolean) => void
  setDensity:   (v: 'comfortable' | 'compact') => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      currency: 'USD',
      language: 'en',
      darkMode: false,
      density: 'comfortable',
      setCurrency: (currency) => set({ currency }),
      setLanguage:  (language)  => set({ language }),
      setDarkMode:  (darkMode)  => set({ darkMode }),
      setDensity:   (density)   => set({ density }),
    }),
    { name: 'odemes-store' },
  ),
)
