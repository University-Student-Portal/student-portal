import { useSyncExternalStore } from 'react'
import { getUser, onSessionChange } from '@portal/session'

export function useUser() {
  return useSyncExternalStore(onSessionChange, getUser)
}