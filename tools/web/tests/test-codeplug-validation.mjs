import assert from 'node:assert/strict';
import {validateCodeplug} from '../../../js/codeplug/validate.js';

const channel = (overrides = {}) => ({
    number: 1, name: 'Control', mode: 'P25', rx: 450012500, tx: 450012500,
    nac: 0x293, rxOnly: true, contact: 1,
    ...overrides,
});

const valid = validateCodeplug({
    channels: [channel()],
    contacts: [{index: 1, name: 'Police', id: 101}],
    zones: [{name: 'P25', channels: [1]}],
    rxGroups: [{number: 1, name: 'P25', contacts: [1]}],
});
assert.equal(valid.errors.length, 0);
assert.equal(valid.warnings.length, 0);

const bad = validateCodeplug({
    channels: [channel({nac: 0x1000, contact: 99})],
    contacts: [],
    zones: [{name: 'P25', channels: [2]}],
    rxGroups: [{number: 1, name: 'P25', contacts: [99]}],
});
assert.equal(bad.errors.length, 2);
assert.ok(bad.errors.some((x) => x.message.includes('NAC')));
assert.ok(bad.errors.some((x) => x.message.includes('contact')));
assert.equal(bad.warnings.length, 2);

const generalReception = validateCodeplug({
    channels: [channel({nac: 0xF7E, rxOnly: false})],
    contacts: [{index: 1, name: 'Police', id: 101}],
    zones: [],
    rxGroups: [],
});
assert.equal(generalReception.errors.length, 0);
assert.equal(generalReception.warnings.length, 2);
assert.ok(generalReception.warnings.some((x) => x.message.includes('Rx only')));
assert.ok(generalReception.warnings.some((x) => x.message.includes('accepts any')));

console.log('CODEPLUG VALIDATION OK');
