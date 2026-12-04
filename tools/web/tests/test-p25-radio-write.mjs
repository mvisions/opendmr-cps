import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';

registerHooks({
    resolve(specifier, context, nextResolve) {
        if (specifier === './lang/index.js' && context.parentURL.endsWith('/js/i18n.js')) {
            const english = new URL('../../../js/lang/en.js', import.meta.url).href;
            const source = `import {LANG} from ${JSON.stringify(english)}; export const LANGS = [LANG];`;
            return {url: `data:text/javascript,${encodeURIComponent(source)}`, shortCircuit: true};
        }
        return nextResolve(specifier, context);
    },
});

const elements = new Map();
globalThis.document = {
    addEventListener() {},
    getElementById(id) {
        if (!elements.has(id)) elements.set(id, {style: {}, textContent: '', hidden: false});
        return elements.get(id);
    },
};
globalThis.window = {addEventListener() {}};
globalThis.setInterval = () => 0;
const {app} = await import('../../../js/ui/state.js');
const {readRadio, writeRadio} = await import('../../../js/ui/radio.js');
const L = await import('../../../js/codeplug/layout.js');
const {RadioSettings} = await import('../../../js/codeplug/settings.js');
const {crc32} = await import('../../../js/codeplug/oddb.js');

const id = Uint8Array.from([1, 2, 3, 4, 5, 6, 7, 8]);
const info = {radioType: 11, git: '14f8c1d', build: '20261204000000'};

async function run({changedSector = false, changedId = false, changedSpeed = false,
    failScan = false, failSectorVerify = false, noCrc = false, corruptWrite = false,
    imported = false, oldFirmware = false} = {}) {
    const image = new Uint8Array(L.IMAGE_SIZE);
    const cp = {
        img: image.slice(), settings: new RadioSettings(image.slice()), channelsPerZone: 16,
        satellites: [], customRanges: [], pendingBlocks: new Map(), smsDeletes: [],
        store() {}, applyCustomBlocks() {},
    };
    cp.settings.p25ScanSpeed = 1;
    cp.settings.set('p25ScanSpeed', 2);
    if (changedSector) cp.img[L.ownedRanges(cp.channelsPerZone)[0][0]] = 42;
    const calls = [];
    const link = {
        connected: true,
        fixedSpeed: () => null,
        saveSettings: async () => {},
        speedDown: async () => {},
        closeScreen: async () => {},
        readRegion: async (target, start, end) => target.set(image.subarray(start, end), start),
        radioInfo: async () => oldFirmware ? {...info, git: '40debb0'} : info,
        writeSector: async (sector, data) => {
            calls.push('sector');
            image.set(data, sector * L.SECTOR);
            if (corruptWrite) image[sector * L.SECTOR] ^= 1;
        },
        sectorCrc: async (address) => noCrc ? null : failSectorVerify ? 0 : crc32(image.subarray(address, address + L.SECTOR)),
        p25ScanSpeed: async (speed) => {
            calls.push(speed === undefined ? 'read' : 'write');
            if (speed !== undefined && failScan) throw new Error('injected failure');
            return {speed: speed ?? (changedSpeed ? 3 : 1), id: changedId ? Uint8Array.from([...id.slice(0, 7), 9]) : id};
        },
        restart: async () => { calls.push('restart'); },
    };
    app.link = link;
    app.radio = info;
    app.radioImage = null;
    app.codeplug = cp;
    app.settingsSource = imported ? null : {link, codeplug: cp, info, scan: {speed: 1, id}, image: image.slice()};
    await writeRadio();
    return {calls, cp, source: app.settingsSource, cached: app.radioImage, status: elements.get('status').textContent};
}

let result = await run();
assert.deepEqual(result.calls, ['read', 'write', 'restart']);
assert.equal(result.cp.settings.p25ScanSpeedDirty, false);
assert.equal(result.cached, null);
result = await run({changedSector: true});
assert.deepEqual(result.calls, ['read', 'sector', 'write', 'restart']);
result = await run({changedSector: true, noCrc: true});
assert.deepEqual(result.calls, ['read', 'sector', 'write', 'restart']);
for (const options of [{changedId: true}, {changedSpeed: true}, {imported: true}, {oldFirmware: true}]) {
    result = await run(options);
    assert(!result.calls.includes('sector') && !result.calls.includes('write') && !result.calls.includes('restart'));
    assert.equal(result.cp.settings.p25ScanSpeedDirty, true);
}
result = await run({changedSector: true, failScan: true});
assert.deepEqual(result.calls, ['read', 'sector', 'write']);
assert.equal(result.source, null);
assert.equal(result.cached, null);
assert.equal(result.cp.settings.p25ScanSpeedDirty, true);
assert.match(elements.get('toast').textContent, /injected failure/);
result = await run({changedSector: true, failSectorVerify: true});
assert.deepEqual(result.calls, ['read', 'sector']);
assert.equal(result.source, null);
assert.equal(result.cached, null);
assert.equal(result.cp.settings.p25ScanSpeedDirty, true);
result = await run({changedSector: true, noCrc: true, corruptWrite: true});
assert.deepEqual(result.calls, ['read', 'sector']);
assert.equal(result.source, null);
assert.equal(result.cached, null);

for (const changed of [false, true]) {
    let reads = 0;
    app.radio = info;
    app.link = {
        connected: true,
        fixedSpeed: () => null,
        saveSettings: async () => {},
        speedDown: async () => {},
        closeScreen: async () => {},
        readRegion: async (target, start, end) => target.fill(0, start, end),
        radioInfo: async () => info,
        p25ScanSpeed: async () => ({speed: changed && reads++ ? 3 : 1, id}),
    };
    await readRadio();
    if (changed) {
        assert.equal(app.settingsSource, null);
    } else {
        assert.equal(app.settingsSource.scan.speed, 1);
        assert.equal(app.codeplug.settings.get('p25ScanSpeed'), 1);
    }
}
clearTimeout((await import('../../../js/ui/dom.js')).toast.timer);
console.log('P25 radio read and write integration checks passed');
