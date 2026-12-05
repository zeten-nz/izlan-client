import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Klasslarni birlashtiradi: shartli qiymatlar (clsx) + Tailwind ziddiyatlarini hal qilish (tailwind-merge),
 * masalan `cn("px-4", "px-2")` → `"px-2"`. shadcn/ui komponentlari ham shunga tayanadi.
 */
export function cn(...parts: ClassValue[]) {
  return twMerge(clsx(parts));
}
