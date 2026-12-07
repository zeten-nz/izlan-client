import {
  Archive,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Bell,
  BookA,
  BookOpen,
  ChartColumn,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  ClipboardList,
  Coins,
  Copy,
  Crown,
  Dumbbell,
  Ellipsis,
  EyeOff,
  Flame,
  FolderTree,
  Gamepad2,
  Gift,
  GraduationCap,
  Headphones,
  Heart,
  House,
  Info,
  Languages,
  Library,
  Lock,
  LogOut,
  type LucideIcon,
  Medal,
  Megaphone,
  MessageCircleQuestion,
  NotebookPen,
  Package,
  Palette,
  Pencil,
  Phone,
  Play,
  Plus,
  Presentation,
  RefreshCw,
  Search,
  Send,
  Settings,
  SlidersHorizontal,
  ShoppingBag,
  Sparkles,
  Star,
  Swords,
  Target,
  Timer,
  Trash2,
  Trophy,
  User,
  UserCog,
  Users,
  Volume2,
  Wallet,
  Undo2,
  Redo2,
  Eye,
  Heading1,
  Pilcrow,
  MessageSquareText,
  Image,
  ListChecks,
  TextCursorInput,
  GripVertical,
  Eraser,
  Pen,
  Highlighter,
  ArrowLeft,
  CloudCheck,
  Monitor,
  StickyNote,
  LayoutTemplate,
  LoaderCircle,
  CircleDot,
  Minimize2,
  X,
} from "lucide-react";
import { cn } from "@/lib/cn";

/**
 * Izlan 2.0 ikonlarining YAGONA ro'yxati (lucide, ISC litsenziya). Sahifalar lucide'ni to'g'ridan-to'g'ri emas,
 * shu komponent orqali ishlatadi — shunda bitta uslub (chiziq qalinligi, o'lcham) va Flutter bilan bir xil nomlar.
 * Yangi ikonka kerak bo'lsa — avval shu ro'yxatga qo'shiladi.
 */
const ICONS = {
  // navigatsiya
  home: House,
  learn: GraduationCap,
  practice: Dumbbell,
  compete: Trophy,
  more: Ellipsis,
  // "Yana" varag'i
  notebook: NotebookPen,
  grammar: BookA,
  rewards: Gift,
  shop: ShoppingBag,
  classes: Users,
  questions: MessageCircleQuestion,
  premium: Crown,
  wallet: Wallet,
  profile: User,
  settings: Settings,
  help: CircleHelp,
  contact: Headphones,
  logout: LogOut,
  // holat / statistika
  streak: Flame,
  coins: Coins,
  xp: Sparkles,
  goal: Target,
  stats: ChartColumn,
  medal: Medal,
  star: Star,
  heart: Heart,
  timer: Timer,
  // o'quv
  lesson: BookOpen,
  test: ClipboardList,
  game: Gamepad2,
  contest: Swords,
  audio: Volume2,
  play: Play,
  // umumiy
  language: Languages,
  bell: Bell,
  search: Search,
  info: Info,
  news: Megaphone,
  orders: Package,
  library: Library,
  tree: FolderTree,
  teacher: UserCog,
  palette: Palette,
  phone: Phone,
  send: Send,
  copy: Copy,
  lock: Lock,
  check: Check,
  close: X,
  plus: Plus,
  edit: Pencil,
  trash: Trash2,
  present: Presentation,
  filter: SlidersHorizontal,
  refresh: RefreshCw,
  archive: Archive,
  unpublish: EyeOff,
  undo: Undo2,
  redo: Redo2,
  eye: Eye,
  heading: Heading1,
  text: Pilcrow,
  callout: MessageSquareText,
  image: Image,
  choice: ListChecks,
  blank: TextCursorInput,
  grip: GripVertical,
  eraser: Eraser,
  pen: Pen,
  highlighter: Highlighter,
  "arrow-left": ArrowLeft,
  saved: CloudCheck,
  monitor: Monitor,
  note: StickyNote,
  template: LayoutTemplate,
  spinner: LoaderCircle,
  radio: CircleDot,
  minimize: Minimize2,
  "arrow-up": ArrowUp,
  "arrow-down": ArrowDown,
  "arrow-right": ArrowRight,
  "chevron-right": ChevronRight,
  "chevron-left": ChevronLeft,
  "chevron-down": ChevronDown,
} satisfies Record<string, LucideIcon>;

export type IconName = keyof typeof ICONS;

type IconProps = {
  name: IconName;
  /** px; standart 24 (pastki menyu), ro'yxatlarda 20 */
  size?: number;
  /** Faol holat (masalan tanlangan tab): ikonka ichi to'ldiriladi — Ziyoly'dagi kabi aniq ajralib turadi */
  filled?: boolean;
  className?: string;
  /** Ikonka yolg'iz (yonida matn yo'q) ishlatilsa — ekran o'quvchi uchun nom. Aks holda dekorativ (aria-hidden). */
  label?: string;
};

export function Icon({ name, size = 24, filled = false, className, label }: IconProps) {
  const Cmp = ICONS[name];
  return (
    <Cmp
      size={size}
      strokeWidth={filled ? 2.25 : 2}
      fill={filled ? "currentColor" : "none"}
      fillOpacity={filled ? 0.18 : undefined}
      className={cn("shrink-0", className)}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? "img" : undefined}
    />
  );
}
