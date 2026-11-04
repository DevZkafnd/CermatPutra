import { useEffect, useState } from 'react';

/**
 * Custom hook untuk debouncing nilai
 * @param value - Nilai yang akan di-debounce
 * @param delay - Delay dalam milliseconds (default: 500ms)
 * @returns Nilai yang telah di-debounce
 */
export function useDebounce<T>(value: T, delay: number = 500): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
}
