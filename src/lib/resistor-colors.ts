export interface ColorBand {
  name: string;
  hex: string;
  border?: string;
}

const DIGIT_COLORS: ColorBand[] = [
  { name: "Preto", hex: "#1B1B1B" },
  { name: "Marrom", hex: "#6F3E1E" },
  { name: "Vermelho", hex: "#C62828" },
  { name: "Laranja", hex: "#E66A15" },
  { name: "Amarelo", hex: "#EBC31E", border: "#B99710" },
  { name: "Verde", hex: "#2E7D32" },
  { name: "Azul", hex: "#1E5AA8" },
  { name: "Violeta", hex: "#6D44A3" },
  { name: "Cinza", hex: "#7B8085" },
  { name: "Branco", hex: "#F2F1EC", border: "#BEBCAE" },
];

const MULTIPLIER_COLORS: Record<number, ColorBand> = {
  [-1]: { name: "Dourado", hex: "#C59B27" },
  0: DIGIT_COLORS[0],
  1: DIGIT_COLORS[1],
  2: DIGIT_COLORS[2],
  3: DIGIT_COLORS[3],
  4: DIGIT_COLORS[4],
  5: DIGIT_COLORS[5],
  6: DIGIT_COLORS[6],
};

const GOLD_TOLERANCE: ColorBand = { name: "Dourado (±5%)", hex: "#C59B27" };

/**
 * Returns 4-band E12/5% color code bands for a resistance value in Ohms.
 */
export function getResistorBands(ohms: number): ColorBand[] {
  if (!ohms || ohms <= 0) return [];
  const exp = Math.floor(Math.log10(ohms)) - 1;
  const sig = Math.round(ohms / Math.pow(10, exp));
  let d1 = Math.floor(sig / 10);
  let d2 = sig % 10;
  let mult = exp;

  if (d1 >= 10) {
    d1 = 1;
    d2 = 0;
    mult += 1;
  }

  return [
    DIGIT_COLORS[d1] ?? DIGIT_COLORS[0],
    DIGIT_COLORS[d2] ?? DIGIT_COLORS[0],
    MULTIPLIER_COLORS[mult] ?? DIGIT_COLORS[0],
    GOLD_TOLERANCE,
  ];
}

export function formatOhms(ohms: number): string {
  if (ohms >= 1_000_000) {
    const val = ohms / 1_000_000;
    return `${Number.isInteger(val) ? val : val.toFixed(1)} MΩ`;
  }
  if (ohms >= 1_000) {
    const val = ohms / 1_000;
    return `${Number.isInteger(val) ? val : val.toFixed(1)} kΩ`;
  }
  return `${ohms} Ω`;
}
