import {frequencyValid} from './codeplug.js';

function issue(key, params) {
    return {key, params};
}

function channelName(ch) {
    return ch.name || `#${ch.number}`;
}

export function validateCodeplug(cp) {
    const errors = [];
    const warnings = [];
    const contacts = new Map(cp.contacts.map((c) => [c.index, c]));
    const channels = cp.channels ?? [];

    for (const ch of channels) {
        const name = channelName(ch);
        if (!frequencyValid(ch.rx)) {
            errors.push(issue('checkRxFrequency', {name}));
        }
        if (!frequencyValid(ch.tx)) {
            warnings.push(issue('checkTxFrequency', {name}));
        }

        if (!['DMR', 'P25', 'NXDN'].includes(ch.mode)) {
            continue;
        }
        if (ch.contact && !contacts.has(ch.contact)) {
            errors.push(issue('checkMissingContact', {name}));
        }
        if (ch.mode !== 'P25') {
            continue;
        }
        if (!Number.isInteger(ch.nac) || ch.nac < 0 || ch.nac > 0xFFF) {
            errors.push(issue('checkNac', {name}));
        }
    }

    const channelNumbers = new Set(channels.map((ch) => ch.number));
    for (const zone of cp.zones ?? []) {
        for (const number of zone.channels) {
            if (!channelNumbers.has(number)) {
                warnings.push(issue('checkZoneChannel', {name: zone.name || `#${zone.number}`, number}));
            }
        }
    }
    for (const group of cp.rxGroups ?? []) {
        const groupName = group.name || `#${group.number}`;
        for (const index of group.contacts) {
            if (!contacts.has(index)) {
                warnings.push(issue('checkGroupContact', {name: groupName, number: index}));
            }
        }
    }
    return {errors, warnings};
}
