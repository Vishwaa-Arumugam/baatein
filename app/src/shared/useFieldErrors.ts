import { useState } from "react";

/** Per-field error messages for a form. `clear(field)` removes one as soon as it's fixed. */
export function useFieldErrors() {
  const [errors, setErrors] = useState<Record<string, string>>({});

  function clear(field: string) {
    setErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  return { errors, setErrors, clear };
}
