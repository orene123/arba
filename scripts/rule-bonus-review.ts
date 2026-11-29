/** Writes docs/rule-bonus-review.md: every layer's real rule and its two decoys, for editorial review. */
import { writeFileSync } from 'node:fs';
import { LIBRARY_BOARDS } from '../src/content/boards.ts';
import { RULE_DECOYS } from '../src/content/rule-decoys.ts';
import { WEEKLY_BOARDS } from '../src/content/weekly.ts';

const out: string[] = [
  '# שאלת הבונוס "מה הכלל?" · לבדיקה עורכת',
  '',
  'אחרי שפותרים את כל הלוח, השחקן נשאל מה הכלל של **השכבה האחרונה שפתר**, ובוחר מבין שלוש תשובות: הכלל האמיתי ושתי הסחות. בחירה נכונה מזכה ב־✦, שמופיע גם בטקסט השיתוף. בחירה שגויה פשוט חושפת את הכלל; זה לא פוגע בפתרון או ברצף.',
  '',
  'כל שכבה יכולה להיות האחרונה (תלוי בסדר הפתרון), ולכן לכל שכבה בכל לוח יש שתי הסחות.',
  '',
  '**מה לבדוק בכל שורה:** כל הסחה צריכה להיראות אפשרית (מתאימה לשתיים או שלוש מהמילים), אבל להיות שגויה בבירור לפחות לגבי מילה אחת. אם הסחה מתאימה לכל ארבע המילים, צריך להחליף אותה.',
  '',
  'הבונוס פעיל כרגע רק בגרסת הבדיקה. אחרי האישור הוא יעלה גם לאתר.',
  '',
];
for (const board of [...WEEKLY_BOARDS, ...LIBRARY_BOARDS]) {
  const label = board.isWeekly ? `${board.publishDateLabel} · ${board.publishAt}` : `ספרייה · חידה ${board.order}`;
  out.push('---', '', `## ${board.title} (${label})`, '', '| מילים | ✓ הכלל | ✗ הסחה | ✗ הסחה |', '|---|---|---|---|');
  for (const group of board.groups) {
    const [first, second] = RULE_DECOYS[group.id] ?? ['(חסר)', '(חסר)'];
    out.push(`| ${group.words.join(', ')} | ${group.title} | ${first} | ${second} |`);
  }
  out.push('');
}
out.push('---', '', '## איך משנים', '', 'ההסחות נמצאות בקובץ `src/content/rule-decoys.ts`, שורה לכל שכבה. אפשר לכתוב לי את התיקונים, ואני אעדכן. חידה חדשה לא תעבור את `npm test` בלי שתי הסחות לכל שכבה. אחרי שינוי: `npm run review:rule-bonus` מעדכן את המסמך הזה.', '');
writeFileSync('docs/rule-bonus-review.md', out.join('\n'));
console.log('Wrote docs/rule-bonus-review.md');
