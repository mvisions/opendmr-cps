import assert from 'node:assert/strict';
import {RadioSettings, SETTINGS, canWriteP25Squelch, preserveP25Squelch, supportsP25ScanSpeed} from '../../../js/codeplug/settings.js';

const image = new Uint8Array(0x7000);
const settings = new RadioSettings(image);
assert.equal(settings.get('p25Squelch'), 7);
image[SETTINGS + 39] = 0x07;
for (const value of [1, 7, 21]) {
    settings.set('p25Squelch', value);
    assert.equal(settings.get('p25Squelch'), value);
    assert.equal(image[SETTINGS + 39] & 0x07, 0x07);
}
assert.equal(settings.p25SquelchDirty, true);
assert.equal(settings.get('p25ScanSpeed'), null);
for (const value of [0, 1, 2, 3]) {
    settings.set('p25ScanSpeed', value);
    assert.equal(settings.get('p25ScanSpeed'), value);
}
assert.throws(() => settings.set('p25ScanSpeed', 4), RangeError);
assert.equal(settings.p25ScanSpeedDirty, true);
image[SETTINGS + 39] = 0xFF;
assert.equal(settings.get('p25Squelch'), 7);

const target = image.slice();
const radio = image.slice();
target[SETTINGS + 39] = 0x03;
radio[SETTINGS + 39] = 0xA8;
preserveP25Squelch(target, radio);
assert.equal(target[SETTINGS + 39], 0xAB);

const info = {radioType: 11, git: '40debb0', build: '20261204000000'};
const link = {};
const codeplug = {};
const source = {link, codeplug, info, image: radio.slice()};
assert.equal(canWriteP25Squelch(source, link, codeplug, info, radio), true);
assert.equal(canWriteP25Squelch(null, link, codeplug, info, radio), false);
assert.equal(canWriteP25Squelch(source, {}, codeplug, info, radio), false);
assert.equal(canWriteP25Squelch(source, link, {}, info, radio), false);
assert.equal(canWriteP25Squelch(source, link, codeplug, {...info, git: 'unknown'}, radio), false);
assert.equal(canWriteP25Squelch(source, link, codeplug, {...info, build: 'different'}, radio), false);
radio[SETTINGS + 39] ^= 0x08;
assert.equal(canWriteP25Squelch(source, link, codeplug, info, radio), false);
assert.equal(supportsP25ScanSpeed(info), false);
assert.equal(supportsP25ScanSpeed({...info, git: '14f8c1d'}), true);
assert.equal(supportsP25ScanSpeed({...info, git: '9813435'}), true);
assert.equal(supportsP25ScanSpeed({...info, git: 'f7481b2'}), true);
assert.equal(supportsP25ScanSpeed({...info, git: 'ec14321'}), true);
const info113 = {...info, git: '19c6c81'};
assert.equal(supportsP25ScanSpeed(info113), true);
assert.equal(canWriteP25Squelch({...source, info: info113, image: radio.slice()}, link, codeplug, info113, radio), true);
assert.equal(supportsP25ScanSpeed({...info, radioType: 10, git: '9813435'}), false);
const info107 = {...info, git: '9813435'};
const source107 = {...source, info: info107, image: radio.slice()};
assert.equal(canWriteP25Squelch(source107, link, codeplug, info107, radio), true);
const info111 = {...info, git: 'f7481b2'};
const source111 = {...source, info: info111, image: radio.slice()};
assert.equal(canWriteP25Squelch(source111, link, codeplug, info111, radio), true);
const info112 = {...info, git: 'ec14321'};
const source112 = {...source, info: info112, image: radio.slice()};
assert.equal(canWriteP25Squelch(source112, link, codeplug, info112, radio), true);
assert.equal(canWriteP25Squelch(source111, link, codeplug, {...info111, radioType: 10}, radio), false);
console.log('P25 squelch settings and compatibility checks passed');
