import { ComponentItem, InventoryDatabase } from "./types";
import { formatOhms } from "./resistor-colors";

const SEED_TIMESTAMP = "2026-12-22T00:00:00.000Z";

interface CmosSeedEntry {
  part: string;
  name: string;
  sub: string;
  pkg: "DIP-14" | "DIP-16" | "DIP-24";
  tiSlug?: string;
}

const CMOS_4000_LIST: CmosSeedEntry[] = [
  // Portas lógicas & inversores
  { part: "CD4000", name: "Porta NOR dupla de 3 entradas + inversor", sub: "Portas Lógicas", pkg: "DIP-14", tiSlug: "cd4000b" },
  { part: "CD4001", name: "Porta NOR quádrupla de 2 entradas", sub: "Portas Lógicas", pkg: "DIP-14", tiSlug: "cd4001b" },
  { part: "CD4002", name: "Porta NOR dupla de 4 entradas", sub: "Portas Lógicas", pkg: "DIP-14", tiSlug: "cd4002b" },
  { part: "CD4007", name: "Par complementar duplo CMOS + inversor", sub: "Arrays & Buffers", pkg: "DIP-14", tiSlug: "cd4007ub" },
  { part: "CD4008", name: "Somador completo binário de 4 bits", sub: "Aritmética", pkg: "DIP-16", tiSlug: "cd4008b" },
  { part: "CD4009", name: "Buffer inversor hex / conversor de nível", sub: "Arrays & Buffers", pkg: "DIP-16", tiSlug: "cd4009ub" },
  { part: "CD4010", name: "Buffer não-inversor hex / conversor de nível", sub: "Arrays & Buffers", pkg: "DIP-16", tiSlug: "cd4010b" },
  { part: "CD4011", name: "Porta NAND quádrupla de 2 entradas", sub: "Portas Lógicas", pkg: "DIP-14", tiSlug: "cd4011b" },
  { part: "CD4012", name: "Porta NAND dupla de 4 entradas", sub: "Portas Lógicas", pkg: "DIP-14", tiSlug: "cd4012b" },
  { part: "CD4013", name: "Flip-flop tipo D duplo com Set/Reset", sub: "Flip-Flops", pkg: "DIP-14", tiSlug: "cd4013b" },
  { part: "CD4014", name: "Registrador de deslocamento estático 8 estágios (sync)", sub: "Registradores", pkg: "DIP-16", tiSlug: "cd4014b" },
  { part: "CD4015", name: "Registrador de deslocamento duplo 4 estágios", sub: "Registradores", pkg: "DIP-16", tiSlug: "cd4015b" },
  { part: "CD4016", name: "Chave bilateral analógica quádrupla", sub: "Chaves & Mux", pkg: "DIP-14", tiSlug: "cd4016b" },
  { part: "CD4017", name: "Contador de década Johnson (10 saídas decodificadas)", sub: "Contadores", pkg: "DIP-16", tiSlug: "cd4017b" },
  { part: "CD4018", name: "Contador programável divide-por-N", sub: "Contadores", pkg: "DIP-16", tiSlug: "cd4018b" },
  { part: "CD4019", name: "Seletor AND/OR quádruplo", sub: "Chaves & Mux", pkg: "DIP-16", tiSlug: "cd4019b" },
  { part: "CD4020", name: "Contador binário ripple 14 estágios", sub: "Contadores", pkg: "DIP-16", tiSlug: "cd4020b" },
  { part: "CD4021", name: "Registrador de deslocamento estático 8 estágios (async)", sub: "Registradores", pkg: "DIP-16", tiSlug: "cd4021b" },
  { part: "CD4022", name: "Contador octal Johnson (8 saídas decodificadas)", sub: "Contadores", pkg: "DIP-16", tiSlug: "cd4022b" },
  { part: "CD4023", name: "Porta NAND tripla de 3 entradas", sub: "Portas Lógicas", pkg: "DIP-14", tiSlug: "cd4023b" },
  { part: "CD4024", name: "Contador binário ripple 7 estágios", sub: "Contadores", pkg: "DIP-14", tiSlug: "cd4024b" },
  { part: "CD4025", name: "Porta NOR tripla de 3 entradas", sub: "Portas Lógicas", pkg: "DIP-14", tiSlug: "cd4025b" },
  { part: "CD4026", name: "Contador de década com decodificador 7 segmentos", sub: "Contadores", pkg: "DIP-16", tiSlug: "cd4026b" },
  { part: "CD4027", name: "Flip-flop J-K duplo com Set/Reset", sub: "Flip-Flops", pkg: "DIP-16", tiSlug: "cd4027b" },
  { part: "CD4028", name: "Decodificador BCD para decimal (1 de 10)", sub: "Decodificadores", pkg: "DIP-16", tiSlug: "cd4028b" },
  { part: "CD4029", name: "Contador up/down pré-ajustável binário/década", sub: "Contadores", pkg: "DIP-16", tiSlug: "cd4029b" },
  { part: "CD4030", name: "Porta XOR quádrupla de 2 entradas", sub: "Portas Lógicas", pkg: "DIP-14", tiSlug: "cd4030b" },
  { part: "CD4031", name: "Registrador de deslocamento estático 64 estágios", sub: "Registradores", pkg: "DIP-16", tiSlug: "cd4031b" },
  { part: "CD4033", name: "Contador de década 7 segmentos com blanking", sub: "Contadores", pkg: "DIP-16", tiSlug: "cd4033b" },
  { part: "CD4034", name: "Registrador bidirecional paralelo/serial 8 estágios", sub: "Registradores", pkg: "DIP-24", tiSlug: "cd4034b" },
  { part: "CD4035", name: "Registrador de deslocamento paralelo/serial 4 estágios", sub: "Registradores", pkg: "DIP-16", tiSlug: "cd4035b" },
  { part: "CD4040", name: "Contador binário ripple 12 estágios", sub: "Contadores", pkg: "DIP-16", tiSlug: "cd4040b" },
  { part: "CD4041", name: "Buffer quádruplo verdadeiro/complemento", sub: "Arrays & Buffers", pkg: "DIP-14", tiSlug: "cd4041ub" },
  { part: "CD4042", name: "Latch tipo D quádruplo com clock", sub: "Flip-Flops", pkg: "DIP-16", tiSlug: "cd4042b" },
  { part: "CD4043", name: "Latch NOR R/S quádruplo tri-state", sub: "Flip-Flops", pkg: "DIP-16", tiSlug: "cd4043b" },
  { part: "CD4044", name: "Latch NAND R/S quádruplo tri-state", sub: "Flip-Flops", pkg: "DIP-16", tiSlug: "cd4044b" },
  { part: "CD4046", name: "PLL (Phase-Locked Loop) micropotência", sub: "Osciladores & PLL", pkg: "DIP-16", tiSlug: "cd4046b" },
  { part: "CD4047", name: "Multivibrador astável/monoestável baixa potência", sub: "Osciladores & PLL", pkg: "DIP-14", tiSlug: "cd4047b" },
  { part: "CD4048", name: "Porta multifunção expansível de 8 entradas", sub: "Portas Lógicas", pkg: "DIP-16", tiSlug: "cd4048b" },
  { part: "CD4049", name: "Buffer inversor hex / conversor de nível", sub: "Arrays & Buffers", pkg: "DIP-16", tiSlug: "cd4049ub" },
  { part: "CD4050", name: "Buffer não-inversor hex / conversor de nível", sub: "Arrays & Buffers", pkg: "DIP-16", tiSlug: "cd4050b" },
  { part: "CD4051", name: "Multiplexador/Demux analógico 8 canais", sub: "Chaves & Mux", pkg: "DIP-16", tiSlug: "cd4051b" },
  { part: "CD4052", name: "Multiplexador/Demux analógico diferencial 4 canais", sub: "Chaves & Mux", pkg: "DIP-16", tiSlug: "cd4052b" },
  { part: "CD4053", name: "Multiplexador/Demux analógico triplo 2 canais", sub: "Chaves & Mux", pkg: "DIP-16", tiSlug: "cd4053b" },
  { part: "CD4054", name: "Driver de display LCD 4 segmentos", sub: "Decodificadores", pkg: "DIP-16", tiSlug: "cd4054b" },
  { part: "CD4055", name: "Decodificador BCD para LCD 7 segmentos", sub: "Decodificadores", pkg: "DIP-16", tiSlug: "cd4055b" },
  { part: "CD4056", name: "Decodificador BCD para LCD com latch", sub: "Decodificadores", pkg: "DIP-16", tiSlug: "cd4056b" },
  { part: "CD4059", name: "Contador programável divide-por-N (4 a 15999)", sub: "Contadores", pkg: "DIP-24", tiSlug: "cd4059a" },
  { part: "CD4060", name: "Contador binário ripple 14 estágios + oscilador", sub: "Contadores", pkg: "DIP-16", tiSlug: "cd4060b" },
  { part: "CD4063", name: "Comparador de magnitude 4 bits", sub: "Aritmética", pkg: "DIP-16", tiSlug: "cd4063b" },
  { part: "CD4066", name: "Chave bilateral analógica quádrupla (baixa Ron)", sub: "Chaves & Mux", pkg: "DIP-14", tiSlug: "cd4066b" },
  { part: "CD4067", name: "Multiplexador/Demux analógico 16 canais", sub: "Chaves & Mux", pkg: "DIP-24", tiSlug: "cd4067b" },
  { part: "CD4068", name: "Porta NAND/AND de 8 entradas", sub: "Portas Lógicas", pkg: "DIP-14", tiSlug: "cd4068b" },
  { part: "CD4069", name: "Inversor hex (6 portas NOT)", sub: "Portas Lógicas", pkg: "DIP-14", tiSlug: "cd4069ub" },
  { part: "CD4070", name: "Porta XOR quádrupla de 2 entradas", sub: "Portas Lógicas", pkg: "DIP-14", tiSlug: "cd4070b" },
  { part: "CD4071", name: "Porta OR quádrupla de 2 entradas", sub: "Portas Lógicas", pkg: "DIP-14", tiSlug: "cd4071b" },
  { part: "CD4072", name: "Porta OR dupla de 4 entradas", sub: "Portas Lógicas", pkg: "DIP-14", tiSlug: "cd4072b" },
  { part: "CD4073", name: "Porta AND tripla de 3 entradas", sub: "Portas Lógicas", pkg: "DIP-14", tiSlug: "cd4073b" },
  { part: "CD4075", name: "Porta OR tripla de 3 entradas", sub: "Portas Lógicas", pkg: "DIP-14", tiSlug: "cd4075b" },
  { part: "CD4076", name: "Registrador tipo D 4 bits tri-state", sub: "Registradores", pkg: "DIP-16", tiSlug: "cd4076b" },
  { part: "CD4077", name: "Porta XNOR quádrupla de 2 entradas", sub: "Portas Lógicas", pkg: "DIP-14", tiSlug: "cd4077b" },
  { part: "CD4078", name: "Porta NOR/OR de 8 entradas", sub: "Portas Lógicas", pkg: "DIP-14", tiSlug: "cd4078b" },
  { part: "CD4081", name: "Porta AND quádrupla de 2 entradas", sub: "Portas Lógicas", pkg: "DIP-14", tiSlug: "cd4081b" },
  { part: "CD4082", name: "Porta AND dupla de 4 entradas", sub: "Portas Lógicas", pkg: "DIP-14", tiSlug: "cd4082b" },
  { part: "CD4085", name: "Porta AND-OR-Invert dupla 2x2 entradas", sub: "Portas Lógicas", pkg: "DIP-14", tiSlug: "cd4085b" },
  { part: "CD4086", name: "Porta AND-OR-Invert expansível 2-2-2-2", sub: "Portas Lógicas", pkg: "DIP-14", tiSlug: "cd4086b" },
  { part: "CD4089", name: "Multiplicador de taxa binário", sub: "Aritmética", pkg: "DIP-16", tiSlug: "cd4089b" },
  { part: "CD4093", name: "Porta NAND quádrupla Schmitt Trigger", sub: "Schmitt Trigger", pkg: "DIP-14", tiSlug: "cd4093b" },
  { part: "CD4094", name: "Registrador de deslocamento + latch 8 estágios", sub: "Registradores", pkg: "DIP-16", tiSlug: "cd4094b" },
  { part: "CD4097", name: "Multiplexador/Demux analógico diferencial 8 canais", sub: "Chaves & Mux", pkg: "DIP-24", tiSlug: "cd4097b" },
  { part: "CD4098", name: "Multivibrador monoestável duplo", sub: "Osciladores & PLL", pkg: "DIP-16", tiSlug: "cd4098b" },
  { part: "CD4099", name: "Latch endereçável de 8 bits", sub: "Flip-Flops", pkg: "DIP-16", tiSlug: "cd4099b" },
  { part: "CD40106", name: "Inversor hex Schmitt Trigger", sub: "Schmitt Trigger", pkg: "DIP-14", tiSlug: "cd40106b" },
  { part: "CD40107", name: "Buffer/driver NAND duplo 2 entradas", sub: "Arrays & Buffers", pkg: "DIP-14", tiSlug: "cd40107b" },
  { part: "CD40110", name: "Contador up/down de década + driver 7 segmentos", sub: "Contadores", pkg: "DIP-16", tiSlug: "cd40110b" },
  { part: "CD40147", name: "Codificador de prioridade 10-para-4 BCD", sub: "Decodificadores", pkg: "DIP-16", tiSlug: "cd40147b" },
  { part: "CD40160", name: "Contador síncrono de década (clear async)", sub: "Contadores", pkg: "DIP-16", tiSlug: "cd40160b" },
  { part: "CD40161", name: "Contador binário síncrono 4 bits (clear async)", sub: "Contadores", pkg: "DIP-16", tiSlug: "cd40161b" },
  { part: "CD40162", name: "Contador síncrono de década (clear sync)", sub: "Contadores", pkg: "DIP-16", tiSlug: "cd40162b" },
  { part: "CD40163", name: "Contador binário síncrono 4 bits (clear sync)", sub: "Contadores", pkg: "DIP-16", tiSlug: "cd40163b" },
  { part: "CD40174", name: "Flip-flop tipo D hex com clear", sub: "Flip-Flops", pkg: "DIP-16", tiSlug: "cd40174b" },
  { part: "CD40175", name: "Flip-flop tipo D quádruplo com saídas Q/Q̅", sub: "Flip-Flops", pkg: "DIP-16", tiSlug: "cd40175b" },
  { part: "CD40192", name: "Contador up/down síncrono de década", sub: "Contadores", pkg: "DIP-16", tiSlug: "cd40192b" },
  { part: "CD40193", name: "Contador up/down síncrono binário 4 bits", sub: "Contadores", pkg: "DIP-16", tiSlug: "cd40193b" },
  { part: "CD40194", name: "Registrador de deslocamento universal bidirecional 4 bits", sub: "Registradores", pkg: "DIP-16", tiSlug: "cd40194b" },
  // Série 45xx (família CMOS 4000B clássica)
  { part: "CD4503", name: "Buffer hex não-inversor tri-state", sub: "Arrays & Buffers", pkg: "DIP-16", tiSlug: "cd4503b" },
  { part: "CD4511", name: "Decodificador BCD para 7 segmentos (com latch)", sub: "Decodificadores", pkg: "DIP-16", tiSlug: "cd4511b" },
  { part: "CD4514", name: "Decodificador 4-para-16 linhas (saída alta)", sub: "Decodificadores", pkg: "DIP-24", tiSlug: "cd4514b" },
  { part: "CD4515", name: "Decodificador 4-para-16 linhas (saída baixa)", sub: "Decodificadores", pkg: "DIP-24", tiSlug: "cd4515b" },
  { part: "CD4516", name: "Contador up/down binário pré-ajustável 4 bits", sub: "Contadores", pkg: "DIP-16", tiSlug: "cd4516b" },
  { part: "CD4518", name: "Contador duplo BCD síncrono up", sub: "Contadores", pkg: "DIP-16", tiSlug: "cd4518b" },
  { part: "CD4520", name: "Contador duplo binário síncrono up 4 bits", sub: "Contadores", pkg: "DIP-16", tiSlug: "cd4520b" },
  { part: "CD4528", name: "Multivibrador monoestável duplo redisparável", sub: "Osciladores & PLL", pkg: "DIP-16" },
  { part: "CD4532", name: "Codificador de prioridade 8 bits", sub: "Decodificadores", pkg: "DIP-16", tiSlug: "cd4532b" },
  { part: "CD4538", name: "Multivibrador monoestável de precisão duplo", sub: "Osciladores & PLL", pkg: "DIP-16", tiSlug: "cd4538b" },
  { part: "CD4541", name: "Temporizador programável com oscilador", sub: "Osciladores & PLL", pkg: "DIP-14", tiSlug: "cd4541b" },
  { part: "CD4543", name: "Decodificador BCD para LCD/LED 7 segmentos", sub: "Decodificadores", pkg: "DIP-16", tiSlug: "cd4543b" },
  { part: "CD4555", name: "Demultiplexador/Decodificador duplo 1-de-4 (alto)", sub: "Decodificadores", pkg: "DIP-16", tiSlug: "cd4555b" },
  { part: "CD4556", name: "Demultiplexador/Decodificador duplo 1-de-4 (baixo)", sub: "Decodificadores", pkg: "DIP-16", tiSlug: "cd4556b" },
  { part: "CD4584", name: "Inversor hex Schmitt Trigger (equiv. CD40106)", sub: "Schmitt Trigger", pkg: "DIP-14", tiSlug: "cd4584b" },
  { part: "CD4585", name: "Comparador de magnitude 4 bits", sub: "Aritmética", pkg: "DIP-16", tiSlug: "cd4585b" },
];

const E12_BASE = [10, 12, 15, 18, 22, 27, 33, 39, 47, 56, 68, 82];

const CERAMIC_CAPS: Array<{ value: string; eia: string; farads: number; voltage: string }> = [
  { value: "10 pF", eia: "100", farads: 10e-12, voltage: "50V" },
  { value: "15 pF", eia: "150", farads: 15e-12, voltage: "50V" },
  { value: "22 pF", eia: "220", farads: 22e-12, voltage: "50V" },
  { value: "33 pF", eia: "330", farads: 33e-12, voltage: "50V" },
  { value: "47 pF", eia: "470", farads: 47e-12, voltage: "50V" },
  { value: "68 pF", eia: "680", farads: 68e-12, voltage: "50V" },
  { value: "100 pF", eia: "101", farads: 100e-12, voltage: "50V" },
  { value: "150 pF", eia: "151", farads: 150e-12, voltage: "50V" },
  { value: "220 pF", eia: "221", farads: 220e-12, voltage: "50V" },
  { value: "330 pF", eia: "331", farads: 330e-12, voltage: "50V" },
  { value: "470 pF", eia: "471", farads: 470e-12, voltage: "50V" },
  { value: "680 pF", eia: "681", farads: 680e-12, voltage: "50V" },
  { value: "1 nF", eia: "102", farads: 1e-9, voltage: "50V" },
  { value: "2.2 nF", eia: "222", farads: 2.2e-9, voltage: "50V" },
  { value: "3.3 nF", eia: "332", farads: 3.3e-9, voltage: "50V" },
  { value: "4.7 nF", eia: "472", farads: 4.7e-9, voltage: "50V" },
  { value: "10 nF", eia: "103", farads: 10e-9, voltage: "50V" },
  { value: "22 nF", eia: "223", farads: 22e-9, voltage: "50V" },
  { value: "33 nF", eia: "333", farads: 33e-9, voltage: "50V" },
  { value: "47 nF", eia: "473", farads: 47e-9, voltage: "50V" },
  { value: "100 nF", eia: "104", farads: 100e-9, voltage: "50V" },
  { value: "220 nF", eia: "224", farads: 220e-9, voltage: "50V" },
  { value: "470 nF", eia: "474", farads: 470e-9, voltage: "50V" },
];

const ELECTROLYTIC_CAPS: Array<{ value: string; farads: number; voltage: string }> = [
  { value: "1 µF", farads: 1e-6, voltage: "50V" },
  { value: "2.2 µF", farads: 2.2e-6, voltage: "50V" },
  { value: "4.7 µF", farads: 4.7e-6, voltage: "50V" },
  { value: "10 µF", farads: 10e-6, voltage: "50V" },
  { value: "22 µF", farads: 22e-6, voltage: "35V" },
  { value: "33 µF", farads: 33e-6, voltage: "35V" },
  { value: "47 µF", farads: 47e-6, voltage: "35V" },
  { value: "100 µF", farads: 100e-6, voltage: "25V" },
  { value: "220 µF", farads: 220e-6, voltage: "25V" },
  { value: "330 µF", farads: 330e-6, voltage: "25V" },
  { value: "470 µF", farads: 470e-6, voltage: "25V" },
  { value: "1000 µF", farads: 1000e-6, voltage: "25V" },
  { value: "2200 µF", farads: 2200e-6, voltage: "25V" },
  { value: "4700 µF", farads: 4700e-6, voltage: "25V" },
];

function cmosImageForPackage(pkg: "DIP-14" | "DIP-16" | "DIP-24"): string {
  if (pkg === "DIP-14") return "/images/cmos-dip14.jpg";
  if (pkg === "DIP-24") return "/images/cmos-dip24.jpg";
  return "/images/cmos-dip16.jpg";
}

function buildSeedComponents(): ComponentItem[] {
  const items: ComponentItem[] = [];

  for (const ic of CMOS_4000_LIST) {
    const datasheetUrl = ic.tiSlug
      ? `https://www.ti.com/lit/ds/symlink/${ic.tiSlug}.pdf`
      : `https://www.alldatasheet.com/view.jsp?Searchword=${encodeURIComponent(ic.part + "B")}`;

    items.push({
      id: `cmos-${ic.part.toLowerCase()}`,
      partNumber: ic.part,
      name: ic.name,
      category: "cmos-4000",
      subcategory: ic.sub,
      quantity: 0,
      minStock: 2,
      unit: "un",
      package: ic.pkg,
      location: "",
      specs: "3V–18V · CMOS 4000B",
      imageUrl: cmosImageForPackage(ic.pkg),
      datasheetUrl,
      tags: ["cmos", "4000", ic.pkg.toLowerCase(), ic.sub.toLowerCase()],
      createdAt: SEED_TIMESTAMP,
      updatedAt: SEED_TIMESTAMP,
    });
  }

  // Resistors E12: 10Ω to 1MΩ
  const multipliers = [1, 10, 100, 1_000, 10_000];
  const resistorValues: number[] = [];
  for (const m of multipliers) {
    for (const base of E12_BASE) {
      resistorValues.push(base * m);
    }
  }
  resistorValues.push(1_000_000);

  for (const ohms of resistorValues) {
    const formatted = formatOhms(ohms);
    const slug = formatted.toLowerCase().replace(/\s+/g, "").replace("ω", "r").replace("Ω", "r");
    items.push({
      id: `res-${ohms}`,
      partNumber: `R-${formatted.replace(/\s+/g, "")}`,
      name: `Resistor ${formatted} 1/4W`,
      category: "resistor",
      subcategory: "Série E12",
      quantity: 0,
      minStock: 10,
      unit: "un",
      package: "Axial 1/4W",
      location: "",
      specs: "0.25W · ±5% · Filme metálico/carbono",
      valueOhms: ohms,
      imageUrl: "/images/resistor-axial.jpg",
      datasheetUrl: "https://www.vishay.com/docs/28724/sfr16s25.pdf",
      tags: ["resistor", "e12", "1/4w", slug],
      createdAt: SEED_TIMESTAMP,
      updatedAt: SEED_TIMESTAMP,
    });
  }

  // Ceramic capacitors
  for (const cap of CERAMIC_CAPS) {
    const compact = cap.value.replace(/\s+/g, "");
    items.push({
      id: `cap-cer-${cap.eia}`,
      partNumber: `C-${compact} (${cap.eia})`,
      name: `Capacitor Cerâmico Disco ${cap.value}`,
      category: "capacitor",
      subcategory: "Cerâmico Disco",
      quantity: 0,
      minStock: 10,
      unit: "un",
      package: "Disco PTH",
      location: "",
      specs: `${cap.voltage} · Código ${cap.eia} · Não polarizado`,
      valueFarads: cap.farads,
      eiaCode: cap.eia,
      imageUrl: "/images/cap-ceramic.jpg",
      datasheetUrl: "https://www.vishay.com/docs/28535/kseries.pdf",
      tags: ["capacitor", "ceramico", "disco", cap.eia, compact.toLowerCase()],
      createdAt: SEED_TIMESTAMP,
      updatedAt: SEED_TIMESTAMP,
    });
  }

  // Electrolytic capacitors
  for (const cap of ELECTROLYTIC_CAPS) {
    const compact = cap.value.replace(/\s+/g, "").replace("µ", "u");
    items.push({
      id: `cap-ele-${compact.toLowerCase()}`,
      partNumber: `CE-${compact}`,
      name: `Capacitor Eletrolítico Radial ${cap.value}`,
      category: "capacitor",
      subcategory: "Eletrolítico",
      quantity: 0,
      minStock: 5,
      unit: "un",
      package: "Radial PTH",
      location: "",
      specs: `${cap.voltage} · ±20% · 105°C · Polarizado`,
      valueFarads: cap.farads,
      imageUrl: "/images/cap-electrolytic.jpg",
      datasheetUrl: "https://www.nichicon.co.jp/english/series_items/catalog_pdf/e-uvr.pdf",
      tags: ["capacitor", "eletrolitico", "radial", compact.toLowerCase()],
      createdAt: SEED_TIMESTAMP,
      updatedAt: SEED_TIMESTAMP,
    });
  }

  return items;
}

export function createSeedDatabase(): InventoryDatabase {
  return {
    version: 1,
    components: buildSeedComponents(),
    movements: [],
    lots: [],
    updatedAt: SEED_TIMESTAMP,
  };
}
