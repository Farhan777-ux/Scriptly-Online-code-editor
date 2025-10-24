import { useState, useCallback } from "react";

/**
 * useLocalStorage Hook
 *
 * Syncs state with localStorage to persist user data across browser sessions.
 * The hook gracefully handles cases where localStorage is unavailable (e.g.,
 * private browsing mode) by falling back to in-memory state only.
 *
 * @param {string} key - localStorage key to persist state under
 * @param {any} initialValue - default value if localStorage is empty or fails
 * @returns {[any, function]} current value and setter function (like useState)
 */
export default function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    if (typeof window === "undefined") return initialValue;
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.warn("Failed to read from localStorage", error);
      return initialValue;
    }
  });

  const setValue = useCallback(
    (value) => {
      try {
        // Support function updates like regular useState
        const newValue = typeof value === "function" ? value(storedValue) : value;
        setStoredValue(newValue);

        // Persist to localStorage if available
        if (typeof window !== "undefined") {
          window.localStorage.setItem(key, JSON.stringify(newValue));
        }
      } catch (error) {
        console.warn("Failed to write to localStorage", error);
      }
    },
    [key, storedValue]
  );

  return [storedValue, setValue];
}