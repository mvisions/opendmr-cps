// Scan priority flag: byte 50 bit 0x04 round-trips, and the firmware's NXDN96 bit 0x02 is kept.
import assert from 'node:assert/strict';
import {Codeplug} from '../../../js/codeplug/codeplug.js';
import * as L from '../../../js/codeplug/layout.js';

const cp = new Codeplug();
const ch = Codeplug.newChannel(1);
ch.mode = 'P25';
ch.priority = true;
cp.writeChannel(ch);
const at = L.channelAddress(1);
const raw = cp.img.subarray(at, at + L.CHANNEL_SIZE);

assert.equal(raw[50] & 0x04, 0x04, 'priority in byte 50');
assert.equal(cp.readChannel(1).priority, true, 'priority read back');

// A bit this CPS does not edit (NXDN96, 0x02) must survive a write that clears priority.
// A channel read from the radio keeps its raw bytes; a new channel has raw: null.
const loaded = cp.readChannel(1);
loaded.raw[50] |= 0x02;
loaded.priority = false;
cp.writeChannel(loaded);
assert.equal(raw[50] & 0x04, 0, 'priority cleared');
assert.equal(raw[50] & 0x02, 0x02, 'NXDN96 bit kept');
assert.equal(cp.readChannel(1).priority, false, 'priority off read back');
console.log('priority OK');
