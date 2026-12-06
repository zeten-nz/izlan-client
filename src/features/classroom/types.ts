export type QuestionKind = "NOT_UNDERSTOOD" | "WHY" | "MISTAKE";
export type QuestionStatus = "OPEN" | "ANSWERED" | "RESOLVED";

export const KIND_LABEL: Record<QuestionKind, string> = {
  NOT_UNDERSTOOD: "Tushunmadim",
  WHY: "Nega bunday?",
  MISTAKE: "Xato bor deb o'ylayman",
};

export const STATUS_LABEL: Record<QuestionStatus, string> = {
  OPEN: "Javobsiz",
  ANSWERED: "Javob berilgan",
  RESOLVED: "Yopilgan",
};

export type StudentQuestion = {
  id: string;
  lessonId: string;
  lessonTitle: string;
  pageId: string;
  pageIndex: number;
  pageTitle: string;
  kind: QuestionKind;
  text: string;
  status: QuestionStatus;
  createdAt: string;
  reply: { text: string; at: string } | null;
  unread: boolean;
  classroom: { name: string; teacherName: string; room: string; helpLink: string };
};

export type TeacherQuestion = {
  id: string;
  lessonId: string;
  lessonTitle: string;
  pageId: string;
  pageIndex: number;
  pageTitle: string;
  kind: QuestionKind;
  text: string;
  status: QuestionStatus;
  createdAt: string;
  reply: { text: string; at: string; seen: boolean } | null;
  student: { name: string; username: string };
  classroom: { id: string; name: string; room: string; helpLink: string };
};

export type QuestionGroup = { lessonId: string; lessonTitle: string; pageId: string; pageIndex: number; pageTitle: string; count: number; students: number };

export type StudentClass = {
  id: string;
  name: string;
  teacherName: string;
  room: string;
  helpLink: string;
  archived: boolean;
  joinedAt: string;
  lessons: { id: string; title: string; pages: number; completed: boolean }[];
  completedLessons: number;
  unreadReplies: number;
};

export type TeacherClassRow = { id: string; name: string; joinCode: string; room: string; archived: boolean; members: number; lessons: number; openQuestions: number };

export type TeacherClassDetail = {
  id: string;
  name: string;
  joinCode: string;
  room: string;
  helpLink: string;
  archived: boolean;
  openQuestions: number;
  members: { id: string; name: string; username: string; joinedAt: string; completedLessons: number }[];
  lessons: { id: string; title: string; published: boolean; pages: number; levelCode: string; topicTitle: string; completedBy: number }[];
};

/**
 * Ustozning tayyor javob shablonlari. {room} — sinf xonasi, {link} — onlayn guruh. Bo'sh qiymatli shablon
 * (masalan xona yozilmagan) ro'yxatda o'z-o'zidan ko'rsatilmaydi.
 */
export const REPLY_TEMPLATES: { id: string; label: string; text: string; needs?: "room" | "link" }[] = [
  { id: "tomorrow-room", label: "Ertaga darsdan keyin", text: "Ertaga darsdan keyin {room}da tushuntiraman.", needs: "room" },
  { id: "next-lesson", label: "Keyingi darsda", text: "Keyingi darsda hammaga shu joyni qayta tushuntiraman." },
  { id: "online", label: "Onlayn guruhda", text: "Onlayn guruhimizda tushuntiraman: {link}", needs: "link" },
  { id: "reread", label: "Qayta o'qing", text: "Shu sahifadagi qoida qutisini yana bir bor o'qib chiqing, keyin misollarni ko'ring. Tushunmasangiz yana yozing." },
  { id: "good-catch", label: "To'g'ri payqadingiz", text: "To'g'ri payqadingiz, rahmat! Darsni tuzataman." },
];

export function fillTemplate(text: string, ctx: { room: string; link: string }): string {
  return text.replace("{room}", ctx.room || "sinf xonasi").replace("{link}", ctx.link);
}
