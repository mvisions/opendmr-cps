import {frequencyValid, P25_NAC_ANY} from './codeplug.js';

function issue(level, message, channel = null) {
    return {level, message, channel};
}

function channelName(ch) {
    return ch.name || `#${ch.number}`;
}

export function validateCodeplug(cp) {
    const errors = [];
    const warnings = [];
    const contacts = new Map(cp.contacts.map((c) => [c.index, c]));
    const channels = cp.channels ?? [];
    const usedNames = new Map();

    for (const ch of channels) {
        const name = channelName(ch);
        if (!frequencyValid(ch.rx)) {
            errors.push(issue('error', `${name}: Rx frequency is outside the radio bands`, ch));
        }
        if (!frequencyValid(ch.tx)) {
            warnings.push(issue('warning', `${name}: Tx frequency is outside the radio bands`, ch));
        }
        if (usedNames.has(ch.name) && ch.name) {
            warnings.push(issue('warning', `${name}: duplicate channel name`, ch));
        } else if (ch.name) {
            usedNames.set(ch.name, ch);
        }

        if (!['DMR', 'P25', 'NXDN'].includes(ch.mode)) {
            continue;
        }
        if (ch.contact && !contacts.has(ch.contact)) {
            errors.push(issue('error', `${name}: selected contact does not exist`, ch));
        }
        if (ch.mode !== 'P25') {
            continue;
        }
        if (!Number.isInteger(ch.nac) || ch.nac < 0 || ch.nac > 0xFFF) {
            errors.push(issue('error', `${name}: NAC must be a hexadecimal value from 000 to FFF`, ch));
        }
        if (!ch.rxOnly) {
            warnings.push(issue('warning', `${name}: P25 trunking normally requires Rx only`, ch));
        }
        if (!ch.contact) {
            warnings.push(issue('warning', `${name}: no talkgroup/contact is selected`, ch));
        }
        if (ch.nac === P25_NAC_ANY) {
            warnings.push(issue('warning', `${name}: NAC accepts any P25 network`, ch));
        }
    }

    const channelNumbers = new Set(channels.map((ch) => ch.number));
    for (const zone of cp.zones ?? []) {
        for (const number of zone.channels) {
            if (!channelNumbers.has(number)) {
                warnings.push(issue('warning', `${zone.name || 'Zone'}: channel ${number} does not exist`));
            }
        }
    }
    for (const group of cp.rxGroups ?? []) {
        const groupName = group.name || 'TG list ' + group.number;
        for (const index of group.contacts) {
            if (!contacts.has(index)) {
                warnings.push(issue('warning', `${groupName}: contact ${index} does not exist`));
            }
        }
    }
    return {errors, warnings};
}
