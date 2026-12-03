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
    'Langit sore pink-lavender manis, semangat Afiz! 💜',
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
    'Nge-matcha stroberi dulu, besok fresh lagi! 🌿',
  ],
};

export const USAGI_BLUSH_OVERLOAD_QUOTES: Record<UsagiMood, string[]> = {
  sunny: [
    'Hehe geli tau, semangat kerjanya sayang! 🍓💕',
    'Usagi jadi makin semangat jagain shift pagimu! ☀️💕',
  ],
  moon: [
    'Dielus terus nih~ shift sorenya pasti adem & lancar 💕🌙',
    'Hehe makasih sayangnya Usagi! Jangan lupa minum ya~ 🍓💜',
  ],
  lembur: [
    'Aduh malu tapi seneng! Kamu kuat banget lembur 2 slot 💕🍓',
    'Peluk erat dari Usagi! Habis lembur wajib dimanja~ 🍓✨💕',
  ],
  sleepy: [
    'Hehe geli~ selamat bobo cantik & istirahat penuh sayang! 🍵💕',
    'Peluk bantal stroberi bareng Usagi dulu ya~ 🍓☁️💕',
  ],
};

export function pickRandomUsagiQuote(
  mood: UsagiMood,
  previous?: string,
  isStreakOverload = false
): string {
  const pool = isStreakOverload ? USAGI_BLUSH_OVERLOAD_QUOTES[mood] : USAGI_QUOTES[mood];
  if (pool.length <= 1) return pool[0];
  const candidates = previous ? pool.filter((q) => q !== previous) : pool;
  return candidates[Math.floor(Math.random() * candidates.length)] || pool[0];
}
