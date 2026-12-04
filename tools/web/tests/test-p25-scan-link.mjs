import assert from 'node:assert/strict';
import {RadioLink} from '../../../js/radio/link.js';

const link = new RadioLink();
const id = Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8]);
let sent;
let reply = Uint8Array.from([0x44, 0x4A, 1, 2, 0x50, 0x32, 0x35, 0x21, ...id]);
link.send = async (data) => { sent = data; };
link.receive = async (length) => {
    assert.equal(length, 16);
    return reply;
};
assert.deepEqual(await link.p25ScanSpeed(), {speed: 2, id});
assert.deepEqual(sent, [0x44, 0x4A, 0x50, 0x32, 0x35, 0x21, 0xFF, 0, 0, 0, 0, 0, 0, 0, 0]);
assert.deepEqual(await link.p25ScanSpeed(2, id), {speed: 2, id});
assert.deepEqual(sent.slice(6), [2, ...id]);
await assert.rejects(link.p25ScanSpeed(4, id), /Invalid/);
await assert.rejects(link.p25ScanSpeed(2, new Uint8Array(8)), /Invalid/);
reply = Uint8Array.from([0x44, 0x4A, 0, 2, 0x50, 0x32, 0x35, 0x21, ...id]);
await assert.rejects(link.p25ScanSpeed(2, id), /refused/);
reply[2] = 1;
reply[8] ^= 1;
await assert.rejects(link.p25ScanSpeed(2, id), /identity mismatch/);
reply[8] ^= 1;
reply[5] = 0;
await assert.rejects(link.p25ScanSpeed(), /not verified/);
console.log('P25 scan cable protocol checks passed');
