/**
 * Dizayn mavzusi (docs/maksimalizm/01-M0): "std" — Standart (Izlan 2.0), "max" — Maksimalizm terisi.
 * Manba — `izlan_ui` cookie'si; `<html data-theme>` atributi birinchi chizishdan oldin inline skript bilan qo'yiladi
 * (server cookie o'qimaydi → sahifalar statik/PPR bo'lib qoladi). Tailwind: `max:` varianti (globals.css).
 *
 * O'tish davri (M8.4 gacha): staging/production'da nginx `izlan_ui=max` ni eski build'ga (UI_V2=0) yuboradi.
 * Yangi terini o'sha yerda ko'rish uchun — `izlan_ui=maxnew` (nginx uni tanimaydi → yangi build, bu yerda "max").
 * Havola bilan ulashish: `?ui=maxnew` / `?ui=max` / `?ui=std` — skript cookie'ni yozadi va parametrni URL'dan olib tashlaydi.
 */
export const UI_COOKIE = "izlan_ui";
export type UiTheme = "std" | "max";

export const UI_VALUES = ["std", "max", "maxnew"] as const;

/** `<head>` ichidagi skript: kichik, bog'liqliksiz; xato bo'lsa — Standart. */
export const uiThemeBootScript = `(function(){try{var d=document.documentElement,u=new URL(location.href),q=u.searchParams.get("ui");if(q==="std"||q==="max"||q==="maxnew"){document.cookie="${UI_COOKIE}="+q+"; path=/; max-age=31536000; samesite=lax"+(location.protocol==="https:"?"; secure":"");u.searchParams.delete("ui");history.replaceState(history.state,"",u.pathname+u.search+u.hash)}var m=document.cookie.match(/(?:^|; )${UI_COOKIE}=([^;]+)/),v=m&&m[1];d.dataset.theme=v==="max"||v==="maxnew"?"max":"std"}catch(e){}})();`;
