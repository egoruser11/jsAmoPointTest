(function (global) {
    'use strict';

    var TYPE_SELECTOR = 'select[name="type_val"]';
    var FIELD_SELECTOR = 'input[name], textarea[name], select[name], button[name]';
    var HANDLER_KEY = '__amoPointTypeFieldsHandler__';

    function toArray(list) {
        return Array.prototype.slice.call(list || []);
    }

    function getRoot(options) {
        return options && options.root ? options.root : global.document;
    }

    function contains(root, element) {
        if (!root || !element) {
            return false;
        }

        if (root === element) {
            return true;
        }

        if (typeof root.contains === 'function') {
            return root.contains(element);
        }

        while (element) {
            if (element === root) {
                return true;
            }
            element = element.parentNode;
        }

        return false;
    }

    function closestParagraph(element, root) {
        var current = element;

        while (current && contains(root, current)) {
            if (current.tagName === 'P') {
                return current;
            }
            current = current.parentNode;
        }

        return element;
    }

    function blurIfFocused(row, root) {
        var doc = row && (row.ownerDocument || global.document);
        var activeElement = doc && doc.activeElement;

        if (activeElement && activeElement !== doc.body && contains(row, activeElement) &&
                typeof activeElement.blur === 'function') {
            activeElement.blur();
        }
    }

    function setHidden(row, shouldHide, root) {
        if (!row) {
            return;
        }

        if (shouldHide) {
            blurIfFocused(row, root);
        }

        row.hidden = shouldHide;
    }

    function fieldMatchesType(field, selectedType) {
        return Boolean(selectedType) && String(field.name).indexOf(String(selectedType)) !== -1;
    }

    function hideEmptyParagraphs(root) {
        toArray(root.querySelectorAll('p')).forEach(function (paragraph) {
            var hasControl = paragraph.querySelector('input, textarea, select, button');
            var isEmpty = String(paragraph.textContent || '').trim() === '';

            if (!hasControl && isEmpty) {
                setHidden(paragraph, true, root);
            }
        });
    }

    function refresh(options) {
        var root = getRoot(options);
        var typeSelect;
        var selectedType;
        var processedRows = 0;

        if (!root) {
            return null;
        }

        typeSelect = root.querySelector(TYPE_SELECTOR);
        if (!typeSelect) {
            return null;
        }

        selectedType = typeSelect.value;

        toArray(root.querySelectorAll(FIELD_SELECTOR)).forEach(function (field) {
            var row;
            var shouldShow;

            if (field === typeSelect) {
                return;
            }

            row = closestParagraph(field, root);
            shouldShow = fieldMatchesType(field, selectedType);
            setHidden(row, !shouldShow, root);
            processedRows += 1;
        });

        hideEmptyParagraphs(root);

        return {
            selectedType: selectedType,
            processedRows: processedRows
        };
    }

    function init(options) {
        var root = getRoot(options);
        var typeSelect;
        var onTypeChange;

        if (!root) {
            return null;
        }

        typeSelect = root.querySelector(TYPE_SELECTOR);
        if (!typeSelect) {
            return null;
        }

        if (typeSelect[HANDLER_KEY]) {
            typeSelect.removeEventListener('change', typeSelect[HANDLER_KEY]);
        }

        onTypeChange = function () {
            refresh(options);
        };

        typeSelect.addEventListener('change', onTypeChange);
        typeSelect[HANDLER_KEY] = onTypeChange;

        refresh(options);

        return {
            select: typeSelect,
            refresh: function () {
                return refresh(options);
            },
            destroy: function () {
                typeSelect.removeEventListener('change', onTypeChange);
                typeSelect[HANDLER_KEY] = null;
            }
        };
    }

    function runWhenReady() {
        var doc = global.document;

        if (!doc) {
            return;
        }

        if (doc.readyState === 'loading') {
            doc.addEventListener('DOMContentLoaded', function () {
                init();
            });
            return;
        }

        init();
    }

    var api = {
        init: init,
        refresh: refresh
    };

    global.AmoPointTypeFields = api;

    if (typeof module !== 'undefined' && module.exports) {
        module.exports = api;
    }

    runWhenReady();
    return api;
}(typeof window !== 'undefined' ? window : globalThis));
