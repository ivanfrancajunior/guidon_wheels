/**
 * Porte de src/guidon/core/constants.py
 * A ordem importa: o Python percorre a lista e usa a primeira furação encontrada.
 */
export const FURACOES_CONHECIDAS: readonly string[] = [
  // 3 Furos
  "3x112",
  // 4 Furos
  "4x98",
  "4x99",
  "4x100",
  "4x108",
  "4x114",
  "4x114.3",
  "4x114,3",
  "4x130",
  // 5 Furos
  "5x100",
  "5x105",
  "5x108",
  "5x110",
  "5x112",
  "5x114",
  "5x114.3",
  "5x114,3",
  "5x114",
  "5x115",
  "5x118",
  "5x120",
  "5x127",
  "5x130",
  "5x139",
  "5x139",
  "5x139.7",
  "5x139,7",
  // 6 Furos
  "6x114",
  "6x114.3",
  "6x114,3",
  "6x130",
  "6x135",
  "6x139",
  "6x139.7",
  "6x139,7",
  // 8 Furos
  "8x165",
  "8x170",
];

export const EXTENSOES_IMAGEM = [".jpg", ".jpeg", ".png", ".webp"] as const;

export const PREFIXOS_IMAGEM_IGNORADOS = [
  "quadrado_",
  "par_",
  "grid4_",
  "colado_",
] as const;
