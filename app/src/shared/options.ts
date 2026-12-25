import { DAYS, LANGUAGES, RELATIONS } from "@baatein/contracts";

// Ready-made choices for ChipGroup, shared by every form.

export const languageOptions = LANGUAGES.map((language) => ({ value: language.code, label: language.label }));

export const relationOptions = RELATIONS.map((relation) => ({ value: relation, label: relation }));

export const dayOptions = DAYS.map((day, index) => ({ value: index, label: day }));
