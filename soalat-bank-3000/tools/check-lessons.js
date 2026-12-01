/* بازبینی درس‌نامه‌های بلوک‌های ۵ سوالی
   - هر کلید باید بلوک واقعی برنامه باشد (درس + شمارهٔ اولین سوال)
   - هر درسنامه چهار بخش دارد: مفاهیم کلیدی، اشتباه رایج، پیوند با سوال‌ها، نکتهٔ حفظی
   - طول متن در بازهٔ ۲۵۰ تا ۴۵۰ کلمه (خطا برای کمتر از ۱۸۰ یا بیشتر از ۶۰۰)
   - حروف عربی ي/ك و رقم لاتین نباید داشته باشد
*/
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const lessons = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'lessons.json'), 'utf8'));
const plan = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'plan.json'), 'utf8'));

/* بلوک‌های واقعی برنامه */
const valid = new Map(); // key -> تعداد سوال
for (const day of plan.days) {
  for (const t of day.tasks || []) {
    for (const r of t.ranges || []) {
      const key = `${t.subject}-${r.from}`;
      valid.set(key, (r.to - r.from) + 1);
    }
  }
}

const REQUIRED = ['مفاهیم کلیدی', 'اشتباه رایج', 'پیوند با این پنج سوال', 'نکتهٔ حفظی'];
const blocks = (lessons && lessons.blocks) || {};
const keys = Object.keys(blocks);
const errors = [];
const warns = [];

const words = (s) => String(s || '').trim().split(/\s+/).filter(Boolean).length;
let totalWords = 0;

for (const key of keys) {
  const b = blocks[key];
  const where = 'بلوک ' + key;

  if (!valid.has(key)) errors.push(where + ': چنین بلوکی در برنامه نیست (کلید بی‌جا)');
  else if (valid.get(key) !== 5) warns.push(where + ': این بلوک ' + valid.get(key) + ' سوالی است، نه ۵ سوالی');

  if (!b || typeof b !== 'object') { errors.push(where + ': درسنامه خالی است'); continue; }
  if (!b.title || words(b.title) < 2) errors.push(where + ': عنوان ندارد');
  if (!Array.isArray(b.parts) || b.parts.length !== 4) {
    errors.push(where + ': باید دقیقاً ۴ بخش داشته باشد (فعلاً ' + (Array.isArray(b.parts) ? b.parts.length : 0) + ')');
    continue;
  }

  const heads = b.parts.map((p) => String(p.h || '').trim());
  for (const need of REQUIRED) if (!heads.includes(need)) errors.push(where + ': بخش «' + need + '» جا افتاده');

  const text = [b.intro || '', ...b.parts.map((p) => p.body || '')].join(' ');
  const w = words(text);
  totalWords += w;
  if (w < 180) errors.push(where + ': متن خیلی کوتاه است (' + w + ' کلمه)');
  else if (w > 600) errors.push(where + ': متن خیلی بلند است (' + w + ' کلمه)');
  else if (w < 250 || w > 450) warns.push(where + ': طول متن ' + w + ' کلمه است (هدف ۲۵۰ تا ۴۵۰)');

  for (const p of b.parts) {
    if (!p || typeof p.body !== 'string' || words(p.body) < 25) {
      errors.push(where + ': بخش «' + (p && p.h) + '» خالی یا بسیار کوتاه است');
    }
    if (/[يك]/.test(String(p && p.body))) errors.push(where + ': حرف عربی ي/ك دارد');
    if (/[0-9]/.test(String(p && p.body))) errors.push(where + ': رقم لاتین دارد');
    if (/\s{2,}/.test(String(p && p.body))) warns.push(where + ': فاصلهٔ دوتایی دارد');
  }
}

console.log('درسنامه‌ها: ' + keys.length + ' از ' + valid.size + ' بلوک');
console.log('پوشش: ' + Math.round((keys.length / valid.size) * 100) + '٪ — میانگین ' + (keys.length ? Math.round(totalWords / keys.length) : 0) + ' کلمه');

if (warns.length) {
  console.log('\nهشدارها (' + warns.length + '):');
  for (const w of warns.slice(0, 40)) console.log('  ! ' + w);
  if (warns.length > 40) console.log('  … و ' + (warns.length - 40) + ' هشدار دیگر');
}

if (errors.length) {
  console.error('\nخطاها (' + errors.length + '):');
  for (const e of errors.slice(0, 60)) console.error('  ✗ ' + e);
  if (errors.length > 60) console.error('  … و ' + (errors.length - 60) + ' خطای دیگر');
  process.exitCode = 1;
} else {
  console.log('\nهمهٔ درسنامه‌های نوشته‌شده سالم‌اند.');
}
