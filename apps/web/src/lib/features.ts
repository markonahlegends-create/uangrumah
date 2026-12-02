export const featureSlugs = [
  "lainnya",
  "dompet",
  "tagihan",
  "target",
  "utang",
  "anggota",
  "pengaturan",
] as const;

export type FeatureSlug = (typeof featureSlugs)[number];