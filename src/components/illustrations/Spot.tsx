import type { ReactNode } from "react";
import { cn } from "@/lib/cn";

/**
 * Izlan 2.0 vaqtinchalik illyustratsiyalari (docs/izlan-2.0/10-QISM-9 §9.1).
 * O'zimiz chizgan tekis (flat) SVG'lar — tashqi fayl, litsenziya va tarmoq so'rovi yo'q; inline bo'lgani uchun
 * har biri ~1–2 KB va darhol chiziladi. Illyustrator maskot to'plamini topshirgach (§9.2), shu `name`lar
 * o'sha rasmlarga almashtiriladi — chaqiruvchi joylar o'zgarmaydi.
 * Uslub: 160×160 maydon, oq "pufak" fon, yumaloq shakllar, chiziqsiz; ranglar — pastdagi P palitrasi.
 */
export type SpotName =
  | "premium"
  | "compete"
  | "contest"
  | "grammar"
  | "rewards"
  | "teachers"
  | "test"
  | "search"
  | "board-empty"
  | "soon"
  | "notebook";

/** Illyustratsiya palitrasi (dizayn tokenlariga yaqin, lekin rasm uchun to'yinganroq). */
const P = {
  ink: "#14171F",
  white: "#FFFFFF",
  paper: "#F4F5F9",
  line: "#D9DCE6",
  lime: "#D2F94F",
  limeDark: "#9FC71C",
  blue: "#3D5AFE",
  blueLight: "#8FA2FF",
  sky: "#BFD9FF",
  sun: "#F5A524",
  sunLight: "#FFD66B",
  sunDark: "#D98A0B",
  lilac: "#8B5CF6",
  lilacLight: "#C9B6FF",
  rose: "#FF6B8B",
  roseLight: "#FF9FB3",
  tomato: "#FF4A22",
  green: "#16A34A",
  board: "#2D5A4C",
  wood: "#C68B4E",
  shadow: "rgba(20,23,31,0.08)",
};

/** 4 qirrali yulduzcha (uchqun). */
const spark = (x: number, y: number, r: number, fill: string) => (
  <path d={`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`} fill={fill} />
);

/** Brend i-lupasi (logodagi lupa motivi). */
const lens = (x: number, y: number, r: number) => (
  <g>
    <path d={`M${x + r * 0.7} ${y + r * 0.7}L${x + r * 1.55} ${y + r * 1.55}`} stroke={P.tomato} strokeWidth={r * 0.42} strokeLinecap="round" />
    <circle cx={x} cy={y} r={r} fill={P.lime} stroke={P.ink} strokeWidth={r * 0.24} />
    <circle cx={x} cy={y} r={r * 0.28} fill={P.ink} />
    <circle cx={x - r * 0.45} cy={y - r * 0.45} r={r * 0.14} fill={P.white} />
  </g>
);

const ART: Record<SpotName, ReactNode> = {
  premium: (
    <>
      <rect x="36" y="104" width="88" height="20" rx="5" fill={P.lilac} />
      <rect x="44" y="109" width="76" height="5" rx="2" fill={P.white} opacity=".7" />
      <rect x="44" y="86" width="76" height="18" rx="5" fill={P.sun} />
      <rect x="40" y="91" width="72" height="4" rx="2" fill={P.white} opacity=".7" />
      <rect x="40" y="70" width="82" height="16" rx="5" fill={P.blue} />
      <rect x="48" y="75" width="70" height="4" rx="2" fill={P.white} opacity=".6" />
      <path d="M52 68L57 34L70 50L81 28L92 50L105 34L110 68Z" fill={P.sunLight} />
      <rect x="52" y="60" width="58" height="10" rx="3" fill={P.sun} />
      <circle cx="57" cy="34" r="4.5" fill={P.rose} />
      <circle cx="81" cy="28" r="5" fill={P.lime} stroke={P.limeDark} strokeWidth="1.5" />
      <circle cx="105" cy="34" r="4.5" fill={P.rose} />
      {spark(126, 40, 8, P.lilac)}
      {spark(32, 56, 6, P.sun)}
    </>
  ),
  compete: (
    <>
      <rect x="24" y="108" width="38" height="28" rx="4" fill={P.blueLight} />
      <rect x="61" y="92" width="38" height="44" rx="4" fill={P.blue} />
      <rect x="98" y="116" width="38" height="20" rx="4" fill={P.sky} />
      <text x="80" y="122" textAnchor="middle" fontSize="20" fontWeight="800" fill={P.white} fontFamily="inherit">
        1
      </text>
      <path d="M68 74h24v8h-24z" fill={P.sunDark} />
      <rect x="64" y="82" width="32" height="10" rx="3" fill={P.sun} />
      <rect x="76" y="62" width="8" height="14" fill={P.sunDark} />
      <path d="M60 52c-12 0-14 18 2 18" fill="none" stroke={P.sun} strokeWidth="6" strokeLinecap="round" />
      <path d="M100 52c12 0 14 18-2 18" fill="none" stroke={P.sun} strokeWidth="6" strokeLinecap="round" />
      <path d="M58 30h44v20a22 22 0 0 1-44 0z" fill={P.sunLight} />
      <path d="M58 30h44v8h-44z" fill={P.sun} />
      {spark(80, 50, 7, P.white)}
      <rect x="28" y="38" width="7" height="7" rx="1.5" fill={P.rose} transform="rotate(20 31 41)" />
      <rect x="124" y="50" width="7" height="7" rx="1.5" fill={P.lime} transform="rotate(-15 127 53)" />
      <rect x="118" y="24" width="6" height="6" rx="1.5" fill={P.lilac} transform="rotate(35 121 27)" />
      {spark(36, 76, 6, P.sun)}
    </>
  ),
  contest: (
    <>
      <rect x="64" y="26" width="18" height="12" rx="3" fill={P.blue} />
      <rect x="104" y="42" width="12" height="9" rx="3" fill={P.blue} transform="rotate(40 110 46)" />
      <circle cx="73" cy="88" r="44" fill={P.blue} />
      <circle cx="73" cy="88" r="35" fill={P.white} />
      <path d="M73 88V53A35 35 0 0 1 106 99Z" fill={P.lime} />
      <rect x="71" y="57" width="4" height="8" rx="2" fill={P.line} />
      <rect x="71" y="111" width="4" height="8" rx="2" fill={P.line} />
      <rect x="42" y="86" width="8" height="4" rx="2" fill={P.line} />
      <path d="M73 88L73 64M73 88L90 98" stroke={P.ink} strokeWidth="5" strokeLinecap="round" />
      <circle cx="73" cy="88" r="5" fill={P.ink} />
      <path d="M130 46V132" stroke={P.ink} strokeWidth="4" strokeLinecap="round" />
      <path d="M132 46h22l-6 10 6 10h-22z" fill={P.rose} />
      {spark(28, 44, 7, P.sun)}
      {spark(140, 120, 5, P.lilac)}
    </>
  ),
  grammar: (
    <>
      <path d="M18 62Q50 54 80 68Q110 54 142 62V130Q110 122 80 134Q50 122 18 130Z" fill={P.sun} />
      <path d="M24 58Q52 50 80 62V126Q52 114 24 122Z" fill={P.white} />
      <path d="M136 58Q108 50 80 62V126Q108 114 136 122Z" fill={P.paper} />
      <text x="50" y="96" textAnchor="middle" fontSize="24" fontWeight="800" fill={P.ink} fontFamily="inherit">
        Aa
      </text>
      <rect x="34" y="104" width="34" height="4" rx="2" fill={P.line} />
      <rect x="34" y="112" width="24" height="4" rx="2" fill={P.line} />
      <rect x="90" y="76" width="34" height="4" rx="2" fill={P.line} />
      <rect x="90" y="86" width="28" height="4" rx="2" fill={P.line} />
      <rect x="90" y="96" width="34" height="4" rx="2" fill={P.line} />
      <rect x="90" y="106" width="20" height="4" rx="2" fill={P.line} />
      {lens(110, 52, 20)}
      {spark(34, 36, 7, P.blue)}
    </>
  ),
  rewards: (
    <>
      <rect x="32" y="74" width="66" height="58" rx="6" fill={P.rose} />
      <rect x="26" y="62" width="78" height="18" rx="5" fill={P.roseLight} />
      <rect x="59" y="62" width="12" height="70" fill={P.sunLight} />
      <ellipse cx="55" cy="54" rx="13" ry="8" fill={P.sunLight} transform="rotate(-25 55 54)" />
      <ellipse cx="75" cy="54" rx="13" ry="8" fill={P.sunLight} transform="rotate(25 75 54)" />
      <circle cx="65" cy="60" r="5" fill={P.sun} />
      <circle cx="120" cy="114" r="20" fill={P.sun} />
      <circle cx="120" cy="114" r="14" fill={P.sunLight} />
      {spark(120, 114, 8, P.sun)}
      <circle cx="132" cy="78" r="14" fill={P.sun} />
      <circle cx="132" cy="78" r="9.5" fill={P.sunLight} />
      {spark(132, 78, 5.5, P.sun)}
      {spark(110, 40, 7, P.lilac)}
      {spark(26, 40, 5, P.blue)}
    </>
  ),
  teachers: (
    <>
      <path d="M52 112L40 140M108 112L120 140M80 112V140" stroke={P.wood} strokeWidth="6" strokeLinecap="round" />
      <rect x="22" y="30" width="116" height="82" rx="8" fill={P.wood} />
      <rect x="29" y="37" width="102" height="68" rx="4" fill={P.board} />
      <text x="40" y="66" fontSize="20" fontWeight="800" fill={P.white} fontFamily="inherit">
        A B C
      </text>
      <path d="M42 84l7 7 13-14" fill="none" stroke={P.lime} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="72" y="82" width="44" height="4" rx="2" fill={P.white} opacity=".55" />
      <rect x="72" y="92" width="30" height="4" rx="2" fill={P.white} opacity=".55" />
      <rect x="96" y="106" width="20" height="5" rx="2" fill={P.white} />
      <circle cx="134" cy="26" r="10" fill={P.rose} />
      <path d="M134 16q3-6 8-6" fill="none" stroke={P.green} strokeWidth="3" strokeLinecap="round" />
      {spark(18, 22, 6, P.sun)}
    </>
  ),
  test: (
    <>
      <rect x="34" y="34" width="76" height="100" rx="10" fill={P.blue} />
      <rect x="42" y="46" width="60" height="80" rx="5" fill={P.white} />
      <rect x="56" y="26" width="32" height="16" rx="5" fill={P.ink} />
      <circle cx="56" cy="64" r="7" fill={P.green} />
      <path d="M52.5 64l2.5 2.5 4.5-5" fill="none" stroke={P.white} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="68" y="61" width="26" height="5" rx="2.5" fill={P.line} />
      <circle cx="56" cy="86" r="7" fill={P.green} />
      <path d="M52.5 86l2.5 2.5 4.5-5" fill="none" stroke={P.white} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="68" y="83" width="20" height="5" rx="2.5" fill={P.line} />
      <circle cx="56" cy="108" r="7" fill="none" stroke={P.line} strokeWidth="3" />
      <rect x="68" y="105" width="24" height="5" rx="2.5" fill={P.line} />
      {lens(116, 96, 18)}
      {spark(132, 40, 7, P.sun)}
    </>
  ),
  search: (
    <>
      {lens(74, 72, 34)}
      {spark(126, 36, 8, P.blue)}
      {spark(30, 120, 6, P.sun)}
      <circle cx="124" cy="70" r="4" fill={P.lilacLight} />
      <circle cx="30" cy="40" r="5" fill={P.roseLight} />
    </>
  ),
  "board-empty": (
    <>
      <rect x="24" y="104" width="38" height="30" rx="4" fill={P.line} />
      <rect x="61" y="84" width="38" height="50" rx="4" fill={P.sky} />
      <rect x="98" y="112" width="38" height="22" rx="4" fill={P.line} />
      <circle cx="80" cy="50" r="14" fill="none" stroke={P.blue} strokeWidth="4" strokeDasharray="6 5" />
      <path d="M58 82a22 18 0 0 1 44 0" fill="none" stroke={P.blue} strokeWidth="4" strokeDasharray="6 5" strokeLinecap="round" />
      {spark(118, 44, 9, P.sun)}
      {spark(40, 66, 6, P.lilac)}
    </>
  ),
  soon: (
    <>
      <rect x="30" y="110" width="80" height="18" rx="5" fill={P.blue} />
      <rect x="38" y="94" width="68" height="16" rx="5" fill={P.lilac} />
      <rect x="34" y="78" width="74" height="16" rx="5" fill={P.sun} />
      <rect x="42" y="83" width="58" height="4" rx="2" fill={P.white} opacity=".7" />
      <rect x="112" y="104" width="26" height="24" rx="4" fill={P.wood} />
      <path d="M125 104V76" stroke={P.green} strokeWidth="4" strokeLinecap="round" />
      <path d="M125 90c-14-2-18-12-16-20 10 0 16 8 16 20zM125 84c12-2 16-12 14-18-9 0-14 7-14 18z" fill={P.limeDark} />
      {spark(60, 50, 9, P.sun)}
      {spark(90, 34, 6, P.lilac)}
    </>
  ),
  notebook: (
    <>
      <rect x="40" y="28" width="76" height="104" rx="8" fill={P.lime} />
      <rect x="50" y="28" width="66" height="104" rx="6" fill={P.white} />
      <rect x="50" y="28" width="66" height="104" rx="6" fill="none" stroke={P.limeDark} strokeWidth="3" />
      {[44, 62, 80, 98, 116].map((y) => (
        <rect key={y} x="34" y={y - 3} width="16" height="6" rx="3" fill={P.ink} />
      ))}
      <rect x="62" y="48" width="40" height="5" rx="2.5" fill={P.line} />
      <rect x="62" y="62" width="32" height="5" rx="2.5" fill={P.line} />
      <rect x="62" y="76" width="38" height="5" rx="2.5" fill={P.line} />
      <g transform="rotate(35 120 100)">
        <rect x="114" y="62" width="12" height="62" rx="2" fill={P.sun} />
        <rect x="114" y="62" width="12" height="10" rx="2" fill={P.rose} />
        <path d="M114 124h12l-6 12z" fill={P.sunLight} />
        <path d="M118 132h4l-2 4z" fill={P.ink} />
      </g>
      {spark(30, 24, 6, P.blue)}
    </>
  ),
};

export function Spot({ name, size = 128, bubble = true, className }: { name: SpotName; size?: number; bubble?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 160 160" width={size} height={size} className={cn("shrink-0", className)} aria-hidden focusable="false">
      {bubble && <circle data-spot-bubble cx="80" cy="84" r="66" fill={P.white} fillOpacity=".6" />}
      <ellipse data-spot-ground cx="80" cy="140" rx="52" ry="5" fill={P.shadow} />
      {/* Maksimalizm (M7.3): globals.css — pufak/soya yo'q, rasm atrofida qalin ink kontur (stiker/kollaj uslubi) */}
      <g data-spot-art>{ART[name]}</g>
    </svg>
  );
}

export const SPOT_NAMES = Object.keys(ART) as SpotName[];
