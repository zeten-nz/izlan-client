import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";
import tokens from "@/design/tokens.json";

/**
 * tailwind-merge loyihaning o'z tokenlarini bilishi shart: aks holda `text-h1` (o'lcham) va `text-ink-mint` (rang)
 * bir guruh deb hisoblanadi va o'lcham jimgina o'chib ketadi. Shu sabab o'lchamlar tokens.json dan olinadi.
 */
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: Object.keys(tokens.text),
      radius: Object.keys(tokens.radius),
      shadow: Object.keys(tokens.shadow),
    },
  },
});

/**
 * Klasslarni birlashtiradi: shartli qiymatlar (clsx) + Tailwind ziddiyatlarini hal qilish (tailwind-merge),
 * masalan `cn("px-4", "px-2")` → `"px-2"`. shadcn/ui komponentlari ham shunga tayanadi.
 */
export function cn(...parts: ClassValue[]) {
  return twMerge(clsx(parts));
}
