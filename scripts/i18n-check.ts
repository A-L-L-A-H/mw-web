import { idLocale } from '../apps/web/src/locales/id';
import { enLocale } from '../apps/web/src/locales/en';
import { arLocale } from '../apps/web/src/locales/ar';

const enKeys = Object.keys(enLocale.translations).sort();
const idKeys = Object.keys(idLocale.translations).sort();
const arKeys = Object.keys(arLocale.translations).sort();

const missingId = enKeys.filter((key) => !idKeys.includes(key));
const missingAr = enKeys.filter((key) => !arKeys.includes(key));
const ok = missingId.length === 0 && missingAr.length === 0;

console.log(JSON.stringify({ ok, locales: ['id', 'en', 'ar'], totalKeys: enKeys.length, missingId, missingAr }, null, 2));
if (!ok) process.exit(1);
