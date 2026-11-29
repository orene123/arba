import { currentTime, IS_DRAFT_PREVIEW } from '../draftPreview.ts';
import type { BoardDefinition } from '../types.ts';
import { DRAFT_WEEKLY_BOARDS } from './weekly-drafts.ts';

/**
 * Weekly Featured 4x4 Boards for ביטאון שירה
 * ------------------------------------------
 * Scheduled by Sunday publishAt date (YYYY-MM-DD, Israel time).
 * On its publishAt Sunday the issue becomes the live weekly board; earlier
 * issues move automatically into the weekly archive, and future issues remain hidden.
 */
const PUBLISHED_WEEKLY_BOARDS: BoardDefinition[] = [
  {
    id: 'weekly-01-first-morning',
    order: 0,
    isWeekly: true,
    issueNumber: 1,
    publishAt: '2026-11-29',
    publishDateLabel: 'חידת השבוע #1',
    title: 'בוקר ראשון',
    difficultyLabel: 'חידת השבוע',
    editorialNote: 'בית, חרוז, משקל ופזמון לצד כתיב חסר ניקוד — ארבע שכבות של הקשבה לשפה העברית.',
    groups: [
      {
        id: 'w1-g1',
        tier: 1,
        title: 'זמני יום ומעברי אור',
        words: ['זריחה', 'דמדומים', 'צהריים', 'חצות'],
      },
      {
        id: 'w1-g2',
        tier: 2,
        title: 'מושגי שירה ופואטיקה',
        words: ['בית', 'חרוז', 'משקל', 'פזמון'],
      },
      {
        id: 'w1-g3',
        tier: 3,
        title: 'יוצרות צירוף טבעי עם "כבד / כבדה"',
        words: ['גשם', 'שתיקה', 'שינה', 'אחריות'],
      },
      {
        id: 'w1-g4',
        tier: 4,
        title: 'מילים עם שתי קריאות שונות בלי ניקוד',
        words: ['ספר', 'שער', 'מראה', 'עבר'],
        note: 'סֵפֶר/סַפָּר, שַׁעַר/שֵׂעָר, מַרְאָה/מַרְאֶה, עָבָר/עֵבֶר.',
      },
    ],
  },
  {
    id: 'weekly-02-shoreline',
    order: 0,
    isWeekly: true,
    issueNumber: 2,
    publishAt: '2026-12-06',
    publishDateLabel: 'חידת השבוע #2',
    title: 'קו החוף',
    difficultyLabel: 'חידת השבוע',
    editorialNote: 'המילה "בת" בסמיכות העברית יוצרת דימויים רכים כמו בת קול ובת דמות — ליד משלב ספרותי והפועל "להפר".',
    groups: [
      {
        id: 'w2-g1',
        tier: 1,
        title: 'מים וזרימה',
        words: ['מעיין', 'מפל', 'נחל', 'מבול'],
      },
      {
        id: 'w2-g2',
        tier: 2,
        title: 'מילות קישור במשלב גבוה',
        words: ['אולם', 'חרף', 'טרם', 'לפיכך'],
      },
      {
        id: 'w2-g3',
        tier: 3,
        title: 'מילים שבאות אחרי הפועל "להפר"',
        words: ['הבטחה', 'שגרה', 'איזון', 'נדר'],
      },
      {
        id: 'w2-g4',
        tier: 4,
        title: 'מילים שבאות אחרי "בת"',
        words: ['קול', 'צחוק', 'חלוף', 'דמות'],
        note: 'בת קול, בת צחוק, בת חלוף, בת דמות.',
      },
    ],
  },
  {
    id: 'weekly-03-winter-hour',
    order: 0,
    isWeekly: true,
    issueNumber: 3,
    publishAt: '2026-12-13',
    publishDateLabel: 'חידת השבוע #3',
    title: 'שעת חורף',
    difficultyLabel: 'חידת השבוע',
    editorialNote: 'שמיים, רחמים, נעורים ופנים — העברית שמה כמה מן המילים הגדולות ביותר שלה ברבים שאין לו יחיד.',
    groups: [
      {
        id: 'w3-g1',
        tier: 1,
        title: 'עקבות שנותרים אחרי זמן',
        words: ['צלקת', 'אפר', 'עקבה', 'חלודה'],
      },
      {
        id: 'w3-g2',
        tier: 2,
        title: 'שמות עצם ברבים בלבד (בלי יחיד)',
        words: ['שמיים', 'רחמים', 'נעורים', 'פנים'],
      },
      {
        id: 'w3-g3',
        tier: 3,
        title: 'מילים שבאות אחרי הפועל "לשאת"',
        words: ['פרי', 'תפילה', 'נאום', 'דגל'],
      },
      {
        id: 'w3-g4',
        tier: 4,
        title: 'מילים שבאות אחרי "אור"',
        words: ['ירוק', 'גנוז', 'יום', 'זרקורים'],
        note: 'אור ירוק, אור גנוז, אור יום, אור זרקורים.',
      },
    ],
  },
  {
    id: 'weekly-04-winter-window',
    order: 0,
    isWeekly: true,
    issueNumber: 4,
    publishAt: '2026-12-20',
    publishDateLabel: 'חידת השבוע #4',
    title: 'חלון חורף',
    difficultyLabel: 'חידת השבוע',
    editorialNote: 'האותיות העבריות נקראות על שם דברים: בית, דלת, כף, עין. גם האלפבית עצמו הוא מעין שיר קטן על העולם.',
    groups: [
      { id: 'w4-g1', tier: 1, title: 'מזג אוויר של חורף', words: ['ברד', 'ערפל', 'כפור', 'סופה'] },
      { id: 'w4-g2', tier: 2, title: 'סימני פיסוק וכתיבה', words: ['פסיק', 'נקודה', 'מקף', 'גרש'] },
      { id: 'w4-g3', tier: 3, title: 'מילים שבאות אחרי הפועל "לחצות"', words: ['גבול', 'כביש', 'קו', 'נהר'] },
      {
        id: 'w4-g4',
        tier: 4,
        title: 'שמות של אותיות בעברית',
        words: ['בית', 'דלת', 'כף', 'עין'],
        note: 'ב = בית, ד = דלת, כ = כף, ע = עין.',
      },
    ],
  },
  {
    id: 'weekly-05-orchard',
    order: 0,
    isWeekly: true,
    issueNumber: 5,
    publishAt: '2026-12-27',
    publishDateLabel: 'חידת השבוע #5',
    title: 'פרדס',
    difficultyLabel: 'חידת השבוע',
    editorialNote: 'שמות החודשים העבריים הגיעו ברובם מבבל, אבל כמה מהם התיישבו בעברית גם כמילים רגילות: אב, שבט, אדר. וזיו הוא השם המקראי של אייר.',
    groups: [
      { id: 'w5-g1', tier: 1, title: 'פירות הדר', words: ['לימון', 'תפוז', 'אשכולית', 'קלמנטינה'] },
      { id: 'w5-g2', tier: 2, title: 'ציפורים', words: ['עפרוני', 'דרור', 'סנונית', 'זמיר'] },
      { id: 'w5-g3', tier: 3, title: 'מילים שבאות לפני "לב"', words: ['אומץ', 'תשומת', 'שברון', 'רוחב'] },
      {
        id: 'w5-g4',
        tier: 4,
        title: 'שמות של חודשים עבריים שהם גם מילים רגילות',
        words: ['אב', 'שבט', 'אדר', 'זיו'],
        note: 'אב (הורה), שבט (קבוצה), אדר (עץ), זיו (זוהר). זיו הוא השם המקראי של חודש אייר.',
      },
    ],
  },
  {
    id: 'weekly-06-new-page',
    order: 0,
    isWeekly: true,
    issueNumber: 6,
    publishAt: '2027-01-03',
    publishDateLabel: 'חידת השבוע #6',
    title: 'דף חדש',
    difficultyLabel: 'חידת השבוע',
    editorialNote: 'מילה שנקראת אותו דבר משני הכיוונים נקראת פָּלִינְדְּרוֹם. בעברית יש הרבה כאלה, אולי כי השפה נכתבת מימין ונקראת לפעמים גם משמאל.',
    groups: [
      { id: 'w6-g1', tier: 1, title: 'כלים לבישול ואפייה', words: ['סיר', 'מחבת', 'מצקת', 'תבנית'] },
      { id: 'w6-g2', tier: 2, title: 'סוגים של שירים', words: ['סונטה', 'הייקו', 'בלדה', 'אודה'] },
      { id: 'w6-g3', tier: 3, title: 'מילים שבאות אחרי הפועל "לשבור"', words: ['שיא', 'שתיקה', 'צום', 'קרח'] },
      {
        id: 'w6-g4',
        tier: 4,
        title: 'מילים שנקראות אותו דבר משני הכיוונים',
        words: ['שמש', 'סוס', 'דוד', 'תות'],
        note: 'ש־מ־ש, ס־ו־ס, ד־ו־ד, ת־ו־ת.',
      },
    ],
  },
  {
    id: 'weekly-07-old-letter',
    order: 0,
    isWeekly: true,
    issueNumber: 7,
    publishAt: '2027-01-10',
    publishDateLabel: 'חידת השבוע #7',
    title: 'מכתב ישן',
    difficultyLabel: 'חידת השבוע',
    editorialNote: 'מילה קטנה כמו "אב" מסתתרת בתוך אביב, כאב וזאב. משוררים משחקים בזה כבר אלפי שנים: המילה שבתוך המילה.',
    groups: [
      { id: 'w7-g1', tier: 1, title: 'בעלי חיים בים', words: ['דולפין', 'תמנון', 'מדוזה', 'כריש'] },
      { id: 'w7-g2', tier: 2, title: 'רהיטים', words: ['כורסה', 'ספה', 'שידה', 'שולחן'] },
      { id: 'w7-g3', tier: 3, title: 'מילים שבאות אחרי "בית"', words: ['ספר', 'כנסת', 'משפט', 'דין'] },
      {
        id: 'w7-g4',
        tier: 4,
        title: 'מילים שמסתתרת בתוכן המילה "אב"',
        words: ['אבן', 'אביב', 'כאב', 'זאב'],
        note: 'אב־ן, אב־יב, כ־אב, ז־אב.',
      },
    ],
  },
];

/** The schedule. The draft test build also includes the unpublished drafts. */
export const WEEKLY_BOARDS: BoardDefinition[] = IS_DRAFT_PREVIEW
  ? [...PUBLISHED_WEEKLY_BOARDS, ...DRAFT_WEEKLY_BOARDS]
  : PUBLISHED_WEEKLY_BOARDS;

export const WEEKLY_TIME_ZONE = 'Asia/Jerusalem';
export const WEEKLY_PUBLISH_WEEKDAY = 0; // Sunday
export const WEEKLY_PUBLISH_WEEKDAY_LABEL = 'Sunday';

export function getIsraelDateKey(now: Date = currentTime()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: WEEKLY_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

function byPublishAt(a: BoardDefinition, b: BoardDefinition): number {
  return (a.publishAt ?? '').localeCompare(b.publishAt ?? '');
}

export function getPublishedWeeklyBoards(
  now: Date = currentTime(),
  boards: BoardDefinition[] = WEEKLY_BOARDS,
): BoardDefinition[] {
  const today = getIsraelDateKey(now);
  return boards
    .filter((board) => (board.publishAt ?? '') <= today)
    .sort(byPublishAt)
    .reverse();
}

export function getActiveWeeklyBoard(
  now: Date = currentTime(),
  boards: BoardDefinition[] = WEEKLY_BOARDS,
): BoardDefinition {
  const published = getPublishedWeeklyBoards(now, boards);
  return published[0] ?? [...boards].sort(byPublishAt)[0]!;
}

export function getArchiveWeeklyBoards(
  now: Date = currentTime(),
  boards: BoardDefinition[] = WEEKLY_BOARDS,
): BoardDefinition[] {
  return getPublishedWeeklyBoards(now, boards).slice(1);
}

export function getDaysUntilNextSunday(now: Date = currentTime()): number {
  const todayKey = getIsraelDateKey(now);
  const [year, month, day] = todayKey.split('-').map(Number);
  const weekday = new Date(Date.UTC(year!, month! - 1, day!)).getUTCDay();
  return weekday === 0 ? 7 : 7 - weekday;
}

export function formatNextSundayCountdown(now: Date = currentTime()): string {
  const days = getDaysUntilNextSunday(now);
  if (days === 1) return 'חידת השבוע הבאה נפתחת מחר (יום ראשון).';
  if (days === 2) return 'חידת השבוע הבאה נפתחת בעוד יומיים (יום ראשון).';
  return `חידת השבוע הבאה נפתחת בעוד ${days} ימים (יום ראשון).`;
}

/** The latest publish weekday (Sunday) on or before today, Israel time, as YYYY-MM-DD. */
export function getWeekStartKey(now: Date = currentTime()): string {
  const today = getIsraelDateKey(now);
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay();
  const back = (weekday - WEEKLY_PUBLISH_WEEKDAY + 7) % 7;
  const date = new Date(`${today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() - back);
  return date.toISOString().slice(0, 10);
}

export const WEEKLY_BY_ID = new Map(WEEKLY_BOARDS.map((board) => [board.id, board]));
