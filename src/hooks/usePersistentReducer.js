import { useEffect, useReducer } from 'react'

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    return raw === null ? fallback : JSON.parse(raw)
  } catch {
    // private mode, blocked storage or corrupted JSON: just start fresh
    return fallback
  }
}

// useReducer that remembers its state in localStorage between visits.
export function usePersistentReducer(reducer, key, initialState) {
  const [state, dispatch] = useReducer(reducer, undefined, () => load(key, initialState))

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state))
    } catch {
      // storage full or unavailable; the app still works for this session
    }
  }, [key, state])

  return [state, dispatch]
}
