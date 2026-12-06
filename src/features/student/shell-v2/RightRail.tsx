import Link from "next/link";
import { useTranslations } from "next-intl";
import { Spot } from "@/components/illustrations/Spot";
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
  const t = useTranslations("shell");
  const tc = useTranslations("common");
  return (
    <aside className="sticky top-0 hidden h-dvh w-[320px] shrink-0 flex-col gap-4 overflow-y-auto px-5 py-6 xl:flex" aria-label={t("extra")}>
      <section className="relative overflow-hidden rounded-card bg-tint-lilac p-5">
        <Badge tone="premium" icon="premium">
          Premium
        </Badge>
        <h2 className="mt-3 text-h2 text-ink-lilac">{t("rail.premiumTitle")}</h2>
        <p className="mt-1.5 text-small text-fg">{t("rail.premiumText")}</p>
        <Button asChild variant="secondary" className="mt-4">
          <Link href={premiumHref}>{tc("details")}</Link>
        </Button>
        <Spot name="premium" size={96} bubble={false} className="pointer-events-none absolute -bottom-2 -right-2 opacity-90" />
      </section>

      <Card>
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-tint-sky text-ink-sky">
            <Icon name="test" size={22} />
          </span>
          <div>
            <h2 className="text-h3">{t("rail.testTitle")}</h2>
            <p className="mt-1 text-small text-fg-muted">{t("rail.testText")}</p>
          </div>
        </div>
        <Button asChild variant="secondary" block className="mt-4">
          <Link href={testHref}>{guest ? t("rail.testGuest") : t("rail.testUser")}</Link>
        </Button>
      </Card>
    </aside>
  );
}
