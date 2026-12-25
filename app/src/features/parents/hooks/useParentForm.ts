import { createParentInput, fieldErrors, type CreateParentInput, type LanguageCode, type Relation } from "@baatein/contracts";
import { useState } from "react";
import { errorMessage, isValidationError } from "../../../shared/api/client";

export type ParentFormValues = {
  relation?: Relation;
  name: string;
  /** The 10 digits after +91, as typed. */
  phone: string;
  language: LanguageCode;
  ritualDay: number;
  ritualTime: string;
};

type Field = keyof ParentFormValues;

/** All the state and rules behind the Add/Edit parent form, kept out of the screen. */
export function useParentForm(initial: ParentFormValues, onSubmit: (input: CreateParentInput) => Promise<unknown>) {
  const [values, setValues] = useState(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function setField<K extends Field>(field: K, value: ParentFormValues[K]) {
    setValues((current) => ({ ...current, [field]: value }));
    clearError(field);
  }

  function clearError(field: Field) {
    setErrors((current) => {
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  /** Picking "Amma" also fills the name with "Amma", unless you've typed your own. */
  function pickRelation(relation: Relation) {
    const nameIsStillTheDefault = values.name === "" || values.name === values.relation;
    setField("relation", relation);
    if (nameIsStillTheDefault) setField("name", defaultNameFor(relation));
  }

  async function submit() {
    setFormError(null);

    // Same rules as the server, checked here first so mistakes show instantly.
    const parsed = createParentInput.safeParse(values);
    if (!parsed.success) {
      setErrors(fieldErrors(parsed.error));
      return;
    }

    setSaving(true);
    try {
      await onSubmit(values as CreateParentInput);
    } catch (error) {
      showSubmitError(error);
    } finally {
      setSaving(false);
    }
  }

  function showSubmitError(error: unknown) {
    if (isValidationError(error)) {
      setErrors(error.fields);
      return;
    }
    setFormError(errorMessage(error));
  }

  return { values, errors, formError, saving, setField, pickRelation, submit };
}

function defaultNameFor(relation: Relation): string {
  if (relation === "Other") return "";
  return relation;
}
