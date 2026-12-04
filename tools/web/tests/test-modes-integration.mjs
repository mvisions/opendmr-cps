import assert from 'node:assert/strict';
import {Codeplug, NXDN_SCRAMBLE_MODE} from '../../../js/codeplug/codeplug.js';
import {exportCsv, importCsv} from '../../../js/codeplug/csv.js';
import * as L from '../../../js/codeplug/layout.js';

const cp = new Codeplug();
const dstar = Codeplug.newChannel(1);
dstar.name = 'DSTAR';
dstar.mode = 'D-STAR';
dstar.dstarRepeater = true;
const nxdn = Codeplug.newChannel(2);
nxdn.name = 'NXDN';
nxdn.mode = NXDN_SCRAMBLE_MODE;
nxdn.ran = 23;
nxdn.nxdnScramblerKey = 12345;
nxdn.nxdnScramblerKeyId = 12;

cp.writeChannel(dstar);
cp.writeChannel(nxdn);
assert.equal(cp.readChannel(1).mode, 'D-STAR');
assert.equal(cp.readChannel(1).dstarRepeater, true);
assert.equal(cp.img[L.channelAddress(1) + 42], 0xB1);
const readNxdn = cp.readChannel(2);
assert.equal(readNxdn.mode, NXDN_SCRAMBLE_MODE);
assert.equal(readNxdn.ran, 23);
assert.equal(readNxdn.nxdnScramblerKey, 12345);
assert.equal(readNxdn.nxdnScramblerKeyId, 12);

cp.channels = [dstar, nxdn];
const channels = exportCsv(cp).find((file) => file.name === 'Channels.csv');
const imported = new Codeplug();
const report = importCsv(imported, [channels], {replace: true, newChannel: Codeplug.newChannel});
assert.deepEqual(report.errors, []);
assert.equal(imported.channels[0].mode, 'D-STAR');
assert.equal(imported.channels[0].dstarRepeater, true);
assert.equal(imported.channels[1].mode, NXDN_SCRAMBLE_MODE);
assert.equal(imported.channels[1].nxdnScramblerKey, 12345);
assert.equal(imported.channels[1].nxdnScramblerKeyId, 12);
console.log('D-STAR and NXDN coexistence OK');
