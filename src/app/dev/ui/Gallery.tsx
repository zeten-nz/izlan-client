"use client";

import { motion } from "motion/react";
import { useState, type ReactNode } from "react";
import { toast } from "sonner";
import { Icon } from "@/components/icons/Icon";
import { DirectionMark, GameBadge } from "@/components/icons/GameBadge";
import { SPOT_NAMES, Spot } from "@/components/illustrations/Spot";
import {
  Avatar,
  Badge,
  Button,
  Card,
  CategoryChip,
  Chip,
  Dialog,
  EmptyState,
  fadeUp,
  IconButton,
  LevelCard,
  ListGroup,
  ListItem,
  pop,
  ProgressBar,
  ProgressRing,
  PromoCard,
  ScrollRow,
  SectionHeader,
  Sheet,
  Skeleton,
  stagger,
  StatPill,
  Tabs,
  TINT,
  Toaster,
} from "@/components/ui-v2";
import tokens from "@/design/tokens.json";
import { ThemeSwitch, useUiTheme } from "@/features/theme/ThemeSwitch";

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <motion.section variants={fadeUp} className="space-y-3">
      <h2 className="text-caption font-semibold uppercase tracking-wider text-fg-subtle">{title}</h2>
      {children}
    </motion.section>
  );
}

const Art = ({ name, cls }: { name: Parameters<typeof Icon>[0]["name"]; cls: string }) => (
  <span className={`mb-[-12px] mr-[-8px] grid size-32 place-items-center rounded-full ${cls}`}>
    <Icon name={name} size={64} />
  </span>
);

export function Gallery() {
  const [sheet, setSheet] = useState(false);
  const [dir, setDir] = useState("en");
  const [chip, setChip] = useState("all");
  const [xp, setXp] = useState(0);
  const theme = useUiTheme();

  return (
    <div className="v2-root min-h-dvh bg-canvas font-v2 text-fg">
      <Toaster />
      <header className="sticky top-0 z-30 border-b border-line bg-surface/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4">
          <span className="text-h2 font-extrabold tracking-tight">
            izlan<span className="text-brand-600">.</span>
          </span>
          <div className="flex items-center gap-2">
            <StatPill icon="streak" value={5} label="5 kunlik seriya" tone="streak" />
            <StatPill icon="coins" value="1 240" label="1240 tanga" tone="coin" className="hidden min-[380px]:inline-flex" />
            <Avatar name="Zahriddin Test" size={36} />
          </div>
        </div>
      </header>

      <motion.main variants={stagger} initial="hidden" animate="show" className="mx-auto max-w-3xl space-y-10 px-4 py-6 pb-24">
        <Block title="Dizayn mavzusi (Maksimalizm M0)">
          <p className="mb-3 text-small text-fg-muted" data-testid="ui-theme">
            Joriy: <b>{theme}</b> · <code>{"<html data-theme>"}</code> · tez havola: <code>?ui=max</code> / <code>?ui=std</code>
          </p>
          <div className="mb-3 rounded-[12px] bg-surface p-3 ring-1 ring-line max:rounded-none max:border-[3px] max:border-fg max:shadow-[5px_5px_0_0_var(--color-fg)] max:ring-0">
            `max:` varianti namunasi — Maksimalizmda qalin chegara va qattiq soya.
          </div>
          <div className="mb-3 space-y-1" data-testid="max-fonts">
            <p className="font-max-display text-[34px] font-black leading-none uppercase italic">O‘zingiz o‘rganing.</p>
            <p className="font-max-display text-2xl font-extrabold leading-tight">Ўзингиз ўрганинг · Қўшиқ, ғалаба, ҳафта · Учитесь сами</p>
            <p className="font-max-mono text-xs font-bold tracking-[0.08em] uppercase">1-qadam · Daraja testi · 1-ҚАДАМ · ҲАФТА</p>
          </div>
          <ThemeSwitch className="max-w-sm" />
          <div className="mt-4 space-y-3" data-testid="max-icons">
            <p className="text-caption font-semibold uppercase text-fg-subtle">O&apos;yin belgilari · yo&apos;nalish monogrammalari · ikonkalar (16/20/24/32, faol/nofaol)</p>
            <div className="flex flex-wrap items-center gap-3">
              {(["xp", "coins", "streak", "crown", "medal", "lock", "star", "gift"] as const).map((k) => (
                <GameBadge key={k} kind={k} label={k} />
              ))}
              {[["english", "Ingliz tili"], ["russian", "Rus tili"], ["german", "Nemis tili"], ["math", "Matematika"]].map(([slug, title]) => (
                <DirectionMark key={slug} slug={slug} title={title} />
              ))}
            </div>
            <div className="flex flex-wrap items-end gap-3">
              {[16, 20, 24, 32].map((sz) => (
                <span key={sz} className="flex items-end gap-1">
                  <Icon name="home" size={sz} />
                  <Icon name="home" size={sz} filled />
                  <Icon name="practice" size={sz} />
                  <Icon name="practice" size={sz} filled />
                </span>
              ))}
            </div>
          </div>
        </Block>

        <Block title="Illyustratsiyalar (Qism 9.1, vaqtinchalik)">
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4" data-testid="spot-gallery">
            {SPOT_NAMES.map((n) => (
              <figure key={n} className="flex flex-col items-center rounded-card bg-tint-sky p-2">
                <Spot name={n} size={112} />
                <figcaption className="text-caption text-fg-muted">{n}</figcaption>
              </figure>
            ))}
          </div>
        </Block>

        <Block title="Tipografiya (Onest)">
          <div className="space-y-1">
            <p className="text-display">Salom, Zahriddin!</p>
            <p className="text-h1">Bugungi dars: “To be” fe’li</p>
            <p className="text-h2">Yo‘nalishni tanlang</p>
            <p className="text-h3">Ўзбекча: Қўшиқ, ғалаба, ҳафта</p>
            <p className="text-body">Русский: Сегодняшний урок — 5 упражнений. English: Today’s lesson.</p>
            <p className="text-small text-fg-muted">Ikkinchi darajali matn — 14px, fg-muted.</p>
            <p className="text-caption text-fg-subtle">Izoh — 12px</p>
          </div>
        </Block>

        <Block title="Ranglar">
          <div className="grid grid-cols-5 gap-2 sm:grid-cols-10">
            {Object.entries(tokens.color)
              .filter(([k]) => k.startsWith("brand-"))
              .map(([k, v]) => (
                <div key={k} className="text-caption">
                  <div className="h-12 rounded-[10px] ring-1 ring-inset ring-black/5" style={{ background: v }} />
                  <div className="mt-1 font-semibold">{k.replace("brand-", "")}</div>
                </div>
              ))}
          </div>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
            {(["mint", "sky", "sun", "lilac", "peach", "rose"] as const).map((t) => (
              <div key={t} className={`rounded-[12px] p-3 text-small font-semibold ${TINT[t].bg} ${TINT[t].ink}`}>
                {t}
              </div>
            ))}
          </div>
        </Block>

        <Block title="Tugmalar">
          <div className="flex flex-wrap items-center gap-3">
            <Button>Boshlash</Button>
            <Button variant="accent" iconRight="arrow-right">
              Bellashish
            </Button>
            <Button variant="secondary" iconLeft="copy">
              Nusxalash
            </Button>
            <Button variant="ghost">Keyinroq</Button>
            <Button variant="danger">O‘chirish</Button>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button size="sm">Kichik</Button>
            <Button size="lg">Katta</Button>
            <Button loading>Yuklanmoqda</Button>
            <Button disabled>O‘chiq</Button>
            <IconButton icon="settings" label="Sozlamalar" />
            <IconButton icon="close" label="Yopish" variant="secondary" />
          </div>
          <Button block size="lg" iconRight="arrow-right">
            Davom etish
          </Button>
        </Block>

        <Block title="Chiplar">
          <ScrollRow label="Yo'nalishlar">
            <CategoryChip icon="language" label="Ingliz tili" selected={dir === "en"} onClick={() => setDir("en")} />
            <CategoryChip icon="language" label="Rus tili" selected={dir === "ru"} onClick={() => setDir("ru")} />
            <CategoryChip icon="grammar" label="Grammatika" selected={dir === "gr"} onClick={() => setDir("gr")} />
            <CategoryChip icon="game" label="So‘z o‘yinlari" selected={dir === "game"} onClick={() => setDir("game")} />
          </ScrollRow>
          <ScrollRow label="Filtr">
            {["all", "A1", "A2", "B1"].map((c) => (
              <Chip key={c} selected={chip === c} onClick={() => setChip(c)}>
                {c === "all" ? "Hammasi" : c}
              </Chip>
            ))}
            <Chip icon="star">Sevimlilar</Chip>
          </ScrollRow>
        </Block>

        <Block title="Promo kartalar">
          <PromoCard
            tint="mint"
            title="Reyting"
            text="Har kuni faol bo‘ling va yuqori pog‘onaga ko‘tariling."
            action={<Button>Barchasi</Button>}
            art={<Art name="compete" cls="bg-white/70 text-ink-mint" />}
          />
          <PromoCard
            tint="sky"
            title="Musobaqa"
            text="Testlarni yeching va o‘zingizni sinab ko‘ring."
            action={<Button variant="accent">Bellashish</Button>}
            art={<Art name="contest" cls="bg-white/70 text-ink-sky" />}
          />
          <PromoCard
            tint="lilac"
            eyebrow={<Badge tone="premium" icon="premium">Premium</Badge>}
            title="7 kun bepul sinab ko‘ring"
            text="Barcha darslar, xatolar ustida ishlash va ota-onaga haftalik hisobot."
            action={<Button variant="secondary">Batafsil</Button>}
            art={<Art name="premium" cls="bg-white/70 text-ink-lilac" />}
          />
        </Block>

        <Block title="Asosiy karta + progress">
          <Card>
            <div className="flex items-center gap-4">
              <ProgressRing value={60} label="Kunlik maqsad: 3/5">
                3/5
              </ProgressRing>
              <div className="min-w-0 flex-1">
                <p className="text-caption font-semibold text-fg-muted">BUGUNGI DARS</p>
                <p className="text-h3">“To be” fe’li</p>
                <ProgressBar value={60} label="Dars jarayoni" className="mt-2" />
              </div>
            </div>
            <Button block className="mt-4" iconRight="arrow-right">
              Davom etish
            </Button>
          </Card>
        </Block>

        <Block title="Daraja kartalari">
          <div className="grid grid-cols-2 gap-3">
            <LevelCard href="#" index={1} code="A1" title="Beginner" topics={24} percent={35} current />
            <LevelCard href="#" index={2} code="A2" title="Elementary" topics={30} percent={0} />
            <LevelCard href="#" index={3} code="B1" title="Intermediate" topics={28} percent={0} locked />
            <LevelCard href="#" index={4} code="B2" title="Upper-Int." topics={26} percent={0} locked />
          </div>
        </Block>

        <Block title="Ko‘rsatkichlar">
          <div className="flex flex-wrap items-center gap-2">
            <StatPill icon="streak" value={12} label="12 kunlik seriya" tone="streak" />
            <StatPill icon="coins" value="1 240" label="1240 tanga" tone="coin" />
            <StatPill icon="xp" value="320 XP" label="320 XP" tone="xp" />
            <Badge>Yangi</Badge>
            <Badge tone="brand">A1</Badge>
            <Badge tone="success" icon="check">
              Tugadi
            </Badge>
            <Badge tone="warning">3 ta xato</Badge>
            <Badge tone="danger">Muddati o‘tdi</Badge>
            <Badge tone="premium" icon="premium">
              Premium
            </Badge>
          </div>
          <div className="flex items-center gap-2">
            <Avatar name="Zahriddin" />
            <Avatar name="Sunatillo M" />
            <Avatar name="Yasharjon A" />
            <Avatar name="Madina" />
            <Avatar name="Ali Valiyev" size={56} />
          </div>
        </Block>

        <Block title="Ro‘yxat (Yana varag‘i)">
          <Card padded={false} className="p-2">
            <ListGroup>
              <ListItem href="#" icon="notebook" label="Daftar" trailing={<Badge tone="brand">12</Badge>} />
              <ListItem href="#" icon="grammar" label="Grammatika" />
              <ListItem href="#" icon="shop" label="Do‘kon" hint="Tangalarga sovg‘alar" />
              <ListItem href="#" icon="settings" label="Sozlamalar" />
              <ListItem onClick={() => toast("Chiqish bosildi")} icon="logout" label="Chiqish" tone="danger" />
            </ListGroup>
          </Card>
        </Block>

        <Block title="Varaq, dialog, toast">
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" iconLeft="more" onClick={() => setSheet(true)}>
              “Yana” varag‘i
            </Button>
            <Dialog
              title="Darsdan chiqasizmi?"
              description="Jarayon saqlanadi, keyin shu joydan davom etasiz."
              trigger={<Button variant="secondary">Dialog</Button>}
              footer={
                <>
                  <Button variant="ghost">Qolish</Button>
                  <Button variant="danger">Chiqish</Button>
                </>
              }
            />
            <Button
              variant="secondary"
              onClick={() => {
                setXp((v) => v + 20);
                toast.success("+20 XP", { description: "Dars tugadi — barakalla!" });
              }}
            >
              Toast (+20 XP)
            </Button>
            {xp > 0 && (
              <motion.span key={xp} variants={pop} initial="hidden" animate="show">
                <StatPill icon="xp" value={`${xp} XP`} label={`${xp} XP`} tone="xp" />
              </motion.span>
            )}
          </div>
          <Sheet open={sheet} onOpenChange={setSheet} title="Yana">
            <div className="mx-2 mb-2 flex items-center gap-2 rounded-[14px] bg-tint-mint px-3 py-2.5 text-small text-ink-mint">
              <span className="size-2 rounded-full bg-success" aria-hidden />
              <b>1 234 567</b> ta mashq bajarildi
            </div>
            <ListGroup>
              <ListItem href="#" icon="notebook" label="Daftar" />
              <ListItem href="#" icon="grammar" label="Grammatika" />
              <ListItem href="#" icon="rewards" label="Mukofotlar" />
              <ListItem href="#" icon="shop" label="Do‘kon" />
              <ListItem href="#" icon="classes" label="Sinflarim" />
              <ListItem href="#" icon="premium" label="Premium" />
            </ListGroup>
            <hr className="mx-3 my-2 border-line" />
            <ListGroup>
              <ListItem href="#" icon="profile" label="Profilim" />
              <ListItem href="#" icon="settings" label="Sozlamalar" />
              <ListItem href="#" icon="help" label="Yordam" />
              <ListItem href="#" icon="contact" label="Aloqa" />
            </ListGroup>
          </Sheet>
        </Block>

        <Block title="Tablar">
          <Tabs
            label="Daftar bo'limlari"
            items={[
              { value: "words", label: "Lug‘at", content: <Card>12 ta yangi so‘z</Card> },
              { value: "notes", label: "Eslatmalar", content: <Card>Eslatmalar</Card> },
              { value: "saved", label: "Saqlanganlar", content: <Card>Saqlanganlar</Card> },
              { value: "mistakes", label: "Xatolarim", content: <Card>7 ta xato</Card> },
            ]}
          />
        </Block>

        <Block title="Bo‘lim sarlavhasi, bo‘sh holat, skeleton">
          <SectionHeader title="Top o‘quvchilar" action={<a href="#">Barchasi</a>} />
          <EmptyState
            icon="notebook"
            title="Daftaringiz hozircha bo‘sh"
            text="Darsda notanish so‘zni bossangiz, u shu yerga tushadi."
            action={<Button>Darsga o‘tish</Button>}
          />
          <div className="space-y-2">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-24 w-full" />
          </div>
        </Block>
      </motion.main>
    </div>
  );
}
