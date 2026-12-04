import assert from 'node:assert/strict';
import {RadioLink} from '../../../js/radio/link.js';

function linkWithReplies(...replies) {
    const link = new RadioLink();
    link.send = async () => {};
    link.receive = async (length) => {
        const reply = Uint8Array.from(replies.shift());
        assert.equal(reply.length, length);
        return reply;
    };
    return link;
}

assert.deepEqual(await linkWithReplies([0x52, 0, 3], [1, 2, 3]).read(1, 0, 3),
    Uint8Array.from([1, 2, 3]));
await assert.rejects(linkWithReplies([0x52, 0, 2], [1, 2]).read(1, 0, 3), /length/);
assert.deepEqual(await linkWithReplies([0x52, 0, 3], [1, 2, 3]).read(9, 0, 0),
    Uint8Array.from([1, 2, 3]));

assert.deepEqual(await linkWithReplies([0x44, 0x5A, 1, 0, 5], [1, 10, 11, 0x80, 12])
    .readPackedOnce(0, 5), Uint8Array.from([10, 11, 12, 12, 12]));
assert.equal(await linkWithReplies([0x44, 0x5A, 0, 0, 0]).readPackedOnce(0, 5), null);
await assert.rejects(linkWithReplies([0x44, 0x5A, 1, 0, 2], [3, 10])
    .readPackedOnce(0, 4), /packed/);
await assert.rejects(linkWithReplies([0x44, 0x5A, 1, 0, 1], [0x81])
    .readPackedOnce(0, 4), /packed/);
await assert.rejects(linkWithReplies([0x44, 0x5A, 1, 0, 3], [0, 10, 0x80])
    .readPackedOnce(0, 1), /packed/);
await assert.rejects(linkWithReplies([0x44, 0x5A, 1, 0, 2], [0x81, 10])
    .readPackedOnce(0, 3), /packed/);
