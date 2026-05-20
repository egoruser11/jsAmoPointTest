'use strict';

var assert = require('node:assert/strict');
var test = require('node:test');
var solution = require('../solution');

function matchesSimpleSelector(element, selector) {
    selector = selector.trim();

    var attrMatch = selector.match(/^([a-z]+)\[name(?:="([^"]+)")?\]$/i);
    var classMatch = selector.match(/^\.([a-z0-9_-]+)$/i);

    if (attrMatch) {
        return element.tagName === attrMatch[1].toUpperCase() &&
            Boolean(element.name) &&
            (typeof attrMatch[2] === 'undefined' || element.name === attrMatch[2]);
    }

    if (classMatch) {
        return element.className.split(/\s+/).indexOf(classMatch[1]) !== -1;
    }

    return element.tagName === selector.toUpperCase();
}

function matchesSelector(element, selector) {
    return selector.split(',').some(function (part) {
        return matchesSimpleSelector(element, part);
    });
}

function FakeElement(tagName, options) {
    options = options || {};
    this.tagName = tagName.toUpperCase();
    this.name = options.name || '';
    this.value = options.value || '';
    this.textContent = options.textContent || '';
    this.className = options.className || '';
    this.children = [];
    this.parentNode = null;
    this.hidden = false;
    this.attributes = {};
    this.listeners = {};
}

FakeElement.prototype.appendChild = function (child) {
    child.parentNode = this;
    this.children.push(child);
    return child;
};

FakeElement.prototype.contains = function (element) {
    var i;

    if (this === element) {
        return true;
    }

    for (i = 0; i < this.children.length; i += 1) {
        if (this.children[i].contains(element)) {
            return true;
        }
    }

    return false;
};

FakeElement.prototype.querySelectorAll = function (selector) {
    var result = [];

    function walk(node) {
        var i;

        for (i = 0; i < node.children.length; i += 1) {
            if (matchesSelector(node.children[i], selector)) {
                result.push(node.children[i]);
            }
            walk(node.children[i]);
        }
    }

    walk(this);
    return result;
};

FakeElement.prototype.querySelector = function (selector) {
    return this.querySelectorAll(selector)[0] || null;
};

FakeElement.prototype.closest = function (selector) {
    var current = this;

    while (current) {
        if (matchesSelector(current, selector)) {
            return current;
        }
        current = current.parentNode;
    }

    return null;
};

FakeElement.prototype.setAttribute = function (name, value) {
    this.attributes[name] = String(value);
};

FakeElement.prototype.getAttribute = function (name) {
    return Object.prototype.hasOwnProperty.call(this.attributes, name)
        ? this.attributes[name]
        : null;
};

FakeElement.prototype.removeAttribute = function (name) {
    delete this.attributes[name];
};

FakeElement.prototype.addEventListener = function (eventName, listener) {
    this.listeners[eventName] = this.listeners[eventName] || [];
    this.listeners[eventName].push(listener);
};

FakeElement.prototype.removeEventListener = function (eventName, listener) {
    this.listeners[eventName] = (this.listeners[eventName] || []).filter(function (item) {
        return item !== listener;
    });
};

FakeElement.prototype.dispatchEvent = function (eventName) {
    (this.listeners[eventName] || []).forEach(function (listener) {
        listener();
    });
};

function addRow(root, label, control) {
    var row = new FakeElement('p', { textContent: label || '' });

    if (control) {
        row.control = control;
        row.appendChild(control);
    }

    root.appendChild(row);
    return row;
}

function makePage() {
    var root = new FakeElement('body');
    var typeSelect = new FakeElement('select', { name: 'type_val', value: '1' });
    var rows = {};

    rows.type = addRow(root, 'Тип', typeSelect);
    rows.input1 = addRow(root, 'Поле 1', new FakeElement('input', { name: 'input_1' }));
    rows.empty1 = addRow(root, '\u00a0');
    rows.input2 = addRow(root, 'Поле 2', new FakeElement('input', { name: 'input_2' }));
    rows.input3 = addRow(root, 'Поле 3', new FakeElement('input', { name: 'input_3' }));
    rows.input4 = addRow(root, 'Поле 4', new FakeElement('input', { name: 'input_4' }));
    rows.input5 = addRow(root, 'Поле 5', new FakeElement('input', { name: 'input_5' }));
    rows.input6 = addRow(root, 'Поле 6', new FakeElement('input', { name: 'input_6' }));
    rows.input7 = addRow(root, 'Поле 7', new FakeElement('input', { name: 'input_7' }));
    rows.button12 = addRow(root, 'Кнопка 1', new FakeElement('input', {
        name: 'button_12',
        value: 'Кнопка 1'
    }));
    rows.button28 = addRow(root, 'Кнопка 2', new FakeElement('input', {
        name: 'button_28',
        value: 'Кнопка 2'
    }));
    rows.button88 = addRow(root, 'Кнопка 4', new FakeElement('input', {
        name: 'button_88',
        value: 'Кнопка 4'
    }));
    rows.button33 = addRow(root, 'Кнопка 3', new FakeElement('input', {
        name: 'button_33',
        value: 'Кнопка 3'
    }));
    rows.button1 = addRow(root, 'Кнопка 8', new FakeElement('input', {
        name: 'button_1',
        value: 'Кнопка 8'
    }));

    return {
        root: root,
        typeSelect: typeSelect,
        rows: rows
    };
}

function getVisibleNames(rows) {
    return Object.keys(rows).filter(function (key) {
        return rows[key].control && !rows[key].hidden && rows[key].control.name !== 'type_val';
    }).map(function (key) {
        return rows[key].control.name;
    }).sort();
}

function setType(page, typeValue) {
    page.typeSelect.value = typeValue;
    page.typeSelect.dispatchEvent('change');
}

test('shows controls matching the current selected value on init', function () {
    var page = makePage();
    var result = solution.init({ root: page.root });

    assert.equal(result.select, page.typeSelect);
    assert.equal(page.rows.type.hidden, false);
    assert.equal(page.rows.empty1.hidden, true);
    assert.equal(page.rows.input1.getAttribute('aria-hidden'), null);
    assert.deepEqual(getVisibleNames(page.rows), [
        'button_1',
        'button_12',
        'input_1'
    ]);
});

test('hides all controlled fields when selected value is empty', function () {
    var page = makePage();

    page.typeSelect.value = '';
    solution.init({ root: page.root });

    assert.equal(page.rows.type.hidden, false);
    assert.deepEqual(getVisibleNames(page.rows), []);
});

test('updates visibility when selected type changes', function () {
    var page = makePage();

    solution.init({ root: page.root });
    setType(page, '2');

    assert.deepEqual(getVisibleNames(page.rows), [
        'button_12',
        'button_28',
        'input_2'
    ]);
});

test('uses the name attribute, not visible labels or button captions', function () {
    var page = makePage();

    solution.init({ root: page.root });
    setType(page, '4');

    assert.deepEqual(getVisibleNames(page.rows), ['input_4']);
});

test('matches all test page values by name only', function () {
    var page = makePage();
    var expected = {
        1: ['button_1', 'button_12', 'input_1'],
        2: ['button_12', 'button_28', 'input_2'],
        3: ['button_33', 'input_3'],
        4: ['input_4'],
        5: ['input_5']
    };
    var typeValue;

    solution.init({ root: page.root });

    for (typeValue in expected) {
        if (Object.prototype.hasOwnProperty.call(expected, typeValue)) {
            setType(page, typeValue);
            assert.deepEqual(getVisibleNames(page.rows), expected[typeValue]);
        }
    }
});
