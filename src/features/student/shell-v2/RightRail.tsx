import Link from "next/link";
import { Icon } from "@/components/icons/Icon";
import { Badge, Button, Card } from "@/components/ui-v2";
import { ROUTES } from "@/config/routes";
import { GUEST_ROUTES } from "./nav";

/**
 * Desktop (xl+) o'ng ustun: sotuv va motivatsiya vidjetlari (Ziyoly: Premium + Top o'quvchilar + ilova QR).
 * Hozircha: Premium va daraja testi. Top o'quvchilar — Qism 5 (reyting endpoint'i), ilova QR — Flutter chiqqanda.
 */
export function RightRail({ guest = false }: { guest?: boolean }) {
  const premiumHref = guest ? `${GUEST_ROUTES.about}#narxlar` : `${ROUTES.student}/balance`;
  const testHref = guest ? GUEST_ROUTES.test : `${ROUTES.student}/directions`;
  return (
    <aside className="sticky top-0 hidden h-dvh w-[320px] shrink-0 flex-col gap-4 overflow-y-auto px-5 py-6 xl:flex" aria-label="Qo'shimcha">
      <section className="relative overflow-hidden rounded-card bg-tint-lilac p-5">
        <Badge tone="premium" icon="premium">
          Premium
        </Badge>
        <h2 className="mt-3 text-h2 text-ink-lilac">Barcha darslarni oching</h2>
        <p className="mt-1.5 text-small text-fg">Pullik mavzular, xatolar ustida chuqur ishlash va keyingi darajalar.</p>
        <Button asChild variant="secondary" className="mt-4">
          <Link href={premiumHref}>Batafsil</Link>
        </Button>
        <Icon name="premium" size={88} className="pointer-events-none absolute -bottom-3 -right-3 text-ink-lilac/15" />
      </section>

      <Card>
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-tint-sky text-ink-sky">
            <Icon name="test" size={22} />
          </span>
          <div>
            <h2 className="text-h3">Darajangizni aniqlang</h2>
            <p className="mt-1 text-small text-fg-muted">Qisqa test — va siz uchun mos mavzudan boshlaymiz.</p>
          </div>
        </div>
        <Button asChild variant="secondary" block className="mt-4">
          <Link href={testHref}>{guest ? "Testni boshlash" : "Yo‘nalishlarga o‘tish"}</Link>
        </Button>
      </Card>
    </aside>
  );
}
