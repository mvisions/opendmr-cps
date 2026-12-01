import assert from 'node:assert/strict';
import {RadioSettings, SETTINGS, SETTINGS_SIZE} from '../../../js/codeplug/settings.js';

const img = new Uint8Array(SETTINGS + SETTINGS_SIZE);
img[SETTINGS] = 0x7B;
img[SETTINGS + 1] = 0x47;
img[SETTINGS + 36] = 1 << 2;

const settings = new RadioSettings(img);
assert.equal(settings.get('p25Squelch'), 10);

settings.set('p25Squelch', 21);
assert.equal(settings.get('p25Squelch'), 21);
assert.equal(settings.field({o: 36, s: 4}) & (1 << 2), 1 << 2);

settings.set('p25Squelch', 1);
assert.equal(settings.get('p25Squelch'), 1);

settings.setField({o: 36, s: 4}, 0x7ffffff);
assert.equal(settings.get('p25Squelch'), 10);
settings.set('p25Squelch', 21);
assert.equal(settings.field({o: 36, s: 4}) >>> 0, (0x7ffffff + 21 * 2 ** 27) >>> 0);
settings.set('p25Squelch', 1);
assert.equal(settings.field({o: 36, s: 4}) >>> 0, (0x7ffffff + 2 ** 27) >>> 0);
settings.setField({o: 36, s: 4}, 31 * 2 ** 27);
assert.equal(settings.get('p25Squelch'), 10);

console.log('RADIO SETTINGS OK');
