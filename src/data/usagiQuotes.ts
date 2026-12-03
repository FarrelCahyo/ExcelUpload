import { UsagiMood } from '../theme/shiftThemes';

export const USAGI_QUOTES: Record<UsagiMood, string[]> = {
  sunny: [
    'Pagi cerah, semangat dinas ya sayang! ☀️',
    'Jangan lupa sarapan manis sebelum ke poli~ 🥐',
    'Senyum pagimu bikin pasien ikut adem 💛',
    'Bismillah, poli pagi lancar jaya hari ini! ✨',
  ],
  moon: [
    'Shift sore santai tapi tetap teliti ya~ 🌙',
    'Minum air dulu biar fokus sampai malam ✨',
    'Langit sore ungu manis banget, semangat Afiz! 💜',
    'Sebentar lagi selesai dinas, tetap ceria ya! ☁️',
  ],
  lembur: [
    'Wah 2 slot hari ini! Minum susu stroberi dulu 🍓',
    'Super nurse mode ON! Kamu pasti kuat sayang 💪',
    'Jaga ritme napas, habis lembur wajib jajan enak~ 🥛',
    'Semangat dobel! Usagi ikut jagain dari sini 🍓✨',
  ],
  sleepy: [
    'Yeay waktunya rebahan nyenyak hari ini~ 🍵',
    'Selamat menikmati hari libur penuh! Istirahat ya ☁️',
    'Matikan alarm, isi ulang tenaga sepuasnya 💤',
    'Nge-matcha santai dulu, besok fresh lagi! 🌿',
  ],
};

export function pickRandomUsagiQuote(mood: UsagiMood, previous?: string): string {
  const pool = USAGI_QUOTES[mood];
  if (pool.length <= 1) return pool[0];
  const candidates = previous ? pool.filter((q) => q !== previous) : pool;
  return candidates[Math.floor(Math.random() * candidates.length)] || pool[0];
}
