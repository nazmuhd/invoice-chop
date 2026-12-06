export const SIGNATURE_FONTS = [
  {
    value: "great-vibes",
    label: "Great Vibes",
    family: "'Great Vibes', 'Segoe Script', cursive",
  },
  {
    value: "dancing",
    label: "Dancing Script",
    family: "'Dancing Script', 'Segoe Script', cursive",
  },
  {
    value: "caveat",
    label: "Caveat",
    family: "'Caveat', 'Segoe Script', cursive",
  },
] as const;

export type SignatureFont = (typeof SIGNATURE_FONTS)[number]["value"];

export const SIGNATURE_MODES = [
  { value: "none", label: "None" },
  { value: "typed", label: "Typed" },
  { value: "upload", label: "Upload" },
] as const;

export function signatureFontFamily(value: string): string {
  return (
    SIGNATURE_FONTS.find((font) => font.value === value)?.family ??
    SIGNATURE_FONTS[0].family
  );
}

export function isSignatureFont(value: string): boolean {
  return SIGNATURE_FONTS.some((font) => font.value === value);
}
