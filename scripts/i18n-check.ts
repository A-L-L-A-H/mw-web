import { enLocale } from '../packages/i18n/src/locales';
import { idLocale } from '../packages/i18n/src/locales';
import { arLocale } from '../packages/i18n/src/locales';

const enKeys = Object.keys(enLocale.translations).sort();
const idKeys = Object.keys(idLocale.translations).sort();
const arKeys = Object.keys(arLocale.translations).sort();

const missingId = enKeys.filter((key) => !idKeys.includes(key));
const missingAr = enKeys.filter((key) => !arKeys.includes(key));
const extraId = idKeys.filter((key) => !enKeys.includes(key));
const extraAr = arKeys.filter((key) => !enKeys.includes(key));
const ok = missingId.length === 0 && missingAr.length === 0 && extraId.length === 0 && extraAr.length === 0;

console.log(JSON.stringify({ ok, locales: ['id', 'en', 'ar'], totalKeys: enKeys.length, missingId, missingAr, extraId, extraAr }, null, 2));
if (!ok) process.exit(1);
