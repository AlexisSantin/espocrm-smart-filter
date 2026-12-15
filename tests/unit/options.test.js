import {test} from 'node:test';
import assert from 'node:assert/strict';
import {
    getDefault,
    getDefaultSettings,
    getUserOptionList,
    getValue,
    isEnabled,
    isOn,
    isUserEditable,
    toStoredValue,
} from '../../src/files/client/custom/modules/smart-filter/src/helpers/options.js';

/** Settings or preferences holding the given values. */
const store = (values = {}) => ({get: name => values[name]});

const OPTIONS = ['smartFilterAutoApply', 'smartFilterKeepMenuOpen', 'smartFilterFrequentFirst'];

test('Smart Filter is on until the administrator turns it off', () => {
    assert.equal(isEnabled(store()), true);
    assert.equal(isEnabled(store({smartFilterEnabled: true})), true);
    assert.equal(isEnabled(store({smartFilterEnabled: false})), false);
});

test('options keep their usual behaviour while nothing is set', () => {
    for (const name of OPTIONS) {
        assert.equal(getDefault(store(), name), true, name);
        assert.equal(isUserEditable(store(), name), true, name);
        assert.equal(isOn(store(), store(), name), true, name);
    }
});

test('a value the option does not allow falls back to the default', () => {
    assert.equal(getDefault(store({smartFilterAutoApply: 'no'}), 'smartFilterAutoApply'), true);
    assert.equal(getValue(store(), store({smartFilterAutoApply: 0}), 'smartFilterAutoApply'), true);
});

test('a user without a choice follows the administrator', () => {
    const config = store({smartFilterAutoApply: false});

    assert.equal(getValue(config, store(), 'smartFilterAutoApply'), false);
    assert.equal(getValue(config, store({smartFilterAutoApply: null}), 'smartFilterAutoApply'), false);
    assert.equal(getValue(config, null, 'smartFilterAutoApply'), false);
});

test('a user choice applies while users may change the option', () => {
    const config = store({smartFilterFrequentFirst: true});

    assert.equal(getValue(config, store({smartFilterFrequentFirst: false}), 'smartFilterFrequentFirst'), false);
    assert.equal(getValue(store({smartFilterAutoApply: false}), store({smartFilterAutoApply: true}), 'smartFilterAutoApply'), true);
});

test('a user choice is ignored once users may no longer change the option', () => {
    const config = store({smartFilterKeepMenuOpen: true, smartFilterKeepMenuOpenUserEditable: false});

    assert.equal(getValue(config, store({smartFilterKeepMenuOpen: false}), 'smartFilterKeepMenuOpen'), true);
});

test('no option is on while Smart Filter is off', () => {
    const config = store({smartFilterEnabled: false});

    for (const name of OPTIONS) {
        assert.equal(isOn(config, store({[name]: true}), name), false, name);
    }
});

test('users see the options the administrator lets them change, in order', () => {
    assert.deepEqual(getUserOptionList(store()), OPTIONS);
    assert.deepEqual(getUserOptionList(store({smartFilterKeepMenuOpenUserEditable: false})),
        ['smartFilterAutoApply', 'smartFilterFrequentFirst']);
    assert.deepEqual(getUserOptionList(store({
        smartFilterAutoApplyUserEditable: false,
        smartFilterKeepMenuOpenUserEditable: false,
        smartFilterFrequentFirstUserEditable: false,
    })), []);
});

test('users see no option while Smart Filter is off', () => {
    assert.deepEqual(getUserOptionList(store({smartFilterEnabled: false})), []);
});

test('a choice equal to the administrator value is not stored', () => {
    const config = store({smartFilterAutoApply: false});

    assert.equal(toStoredValue(config, 'smartFilterAutoApply', false), null);
    assert.equal(toStoredValue(config, 'smartFilterAutoApply', true), true);
    assert.equal(toStoredValue(store(), 'smartFilterFrequentFirst', true), null);
    assert.equal(toStoredValue(store(), 'smartFilterFrequentFirst', false), false);
});

test('the administration page starts from the usual behaviour', () => {
    assert.deepEqual(getDefaultSettings(), {
        smartFilterEnabled: true,
        smartFilterAutoApply: true,
        smartFilterAutoApplyUserEditable: true,
        smartFilterKeepMenuOpen: true,
        smartFilterKeepMenuOpenUserEditable: true,
        smartFilterFrequentFirst: true,
        smartFilterFrequentFirstUserEditable: true,
    });
});
