import type { Transition, Variants } from "motion/react";

/**
 * Izlan 2.0 harakat presetlari (`motion/react`). Faqat ma'noli joylarda: sahifa/karta paydo bo'lishi, bosish, mukofot.
 * `prefers-reduced-motion` — `<MotionConfig reducedMotion="user">` (Qism 2 qobig'ida) orqali hurmat qilinadi.
 */
const ease: Transition["ease"] = [0.22, 1, 0.36, 1];

/** Kartalar/bo'limlar paydo bo'lishi: pastdan yengil ko'tarilish. */
export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 12 },
  show: { opacity: 1, y: 0, transition: { duration: 0.32, ease } },
};

/** Ro'yxat elementlarini ketma-ket chiqarish (ota elementga). */
export const stagger: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.05, delayChildren: 0.02 } },
};

/** Bosiladigan elementlar uchun: `<motion.button {...press}>` */
export const press = {
  whileTap: { scale: 0.97 },
  transition: { type: "spring", stiffness: 500, damping: 30 } as Transition,
};

/** Mukofot/XP chiqishi: kichikdan kattalashib "sakrash". */
export const pop: Variants = {
  hidden: { opacity: 0, scale: 0.6 },
  show: { opacity: 1, scale: 1, transition: { type: "spring", stiffness: 420, damping: 18 } },
};
