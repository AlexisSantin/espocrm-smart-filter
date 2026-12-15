/************************************************************************
 * This file is part of Smart Filter for EspoCRM.
 *
 * Copyright (C) 2026 Alexis SANTIN
 *
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 *
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE. See the
 * GNU Affero General Public License for more details.
 *
 * You should have received a copy of the GNU Affero General Public License
 * along with this program. If not, see <https://www.gnu.org/licenses/>.
 *
 * SPDX-License-Identifier: AGPL-3.0-or-later
 ************************************************************************/

import {FREQUENT_FIRST, KEEP_MENU_OPEN, isEnabled, isOn} from 'smart-filter:helpers/options';

const USAGE_STORAGE_PREFIX = 'smartFilters.fieldUsage';
const SEARCH_HIDDEN_CLASS = 'search-hidden';
const EMPTY_ITEM_CLASS = 'smart-filters-empty';

const normalizeText = text => (text ?? '')
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

export default class SearchFilterMenuSetupHandler {

    constructor(view) {
        this.view = view;
        this.isRootBound = false;
        this.isClosingSuppressed = false;
    }

    process() {
        const view = this.view;

        // Smart Filter off: the filter bar stays as EspoCRM makes it.
        if (!isEnabled(view.getConfig())) {
            return;
        }

        /** @private The list of fields stays open after adding a field (an option). */
        this.keepsMenuOpen = isOn(view.getConfig(), view.getPreferences(), KEEP_MENU_OPEN);

        /** @private The fields used most come first (an option); their use is counted only then. */
        this.putsFrequentFirst = isOn(view.getConfig(), view.getPreferences(), FREQUENT_FIRST);

        this.patchMethods();

        this.view.on('after:render', () => this.setup());

        if (this.view.isRendered()) {
            this.setup();
        }
    }

    patchMethods() {
        const view = this.view;

        view.processFieldFilterQuickSearch = (text) => this.filterFieldItems(text);

        if (this.putsFrequentFirst) {
            const originalAddFilter = view.addFilter;

            view.addFilter = (name) => {
                this.recordUsage(name);

                return originalAddFilter.call(view, name);
            };
        }

        // Without the option, the list closes after each field, as in EspoCRM.
        if (!this.keepsMenuOpen) {
            return;
        }

        const originalAddFirstFieldFilter = view.addFirstFieldFilter;

        view.addFirstFieldFilter = () => {
            const query = view.fieldQuickSearchInput?.value ?? '';

            this.isClosingSuppressed = true;

            try {
                originalAddFirstFieldFilter.call(view);
            } finally {
                this.isClosingSuppressed = false;
            }

            if (query) {
                this.restoreQuickSearch(query);
            }
        };

        const originalCloseAddFieldDropdown = view.closeAddFieldDropdown;

        view.closeAddFieldDropdown = () => {
            if (this.isClosingSuppressed) {
                return;
            }

            return originalCloseAddFieldDropdown.call(view);
        };
    }

    setup() {
        if (this.keepsMenuOpen) {
            this.bindRootClick();
        }

        if (this.putsFrequentFirst) {
            this.reorderFieldItems();
        }

        this.ensureEmptyItem();

        const query = this.view.fieldQuickSearchInput?.value ?? '';

        if (query) {
            this.filterFieldItems(query);
        }
    }

    bindRootClick() {
        if (this.isRootBound || !this.view.$el) {
            return;
        }

        this.isRootBound = true;

        // Stopping the click before it reaches the document prevents Bootstrap from closing the menu.
        // The delegated core handler on the view root has already run at this point.
        this.view.$el.on('click', (e) => {
            if (e.target instanceof Element && e.target.closest('ul.filter-list')) {
                e.stopPropagation();
            }
        });
    }

    getFilterList() {
        return this.view.filterListElement ?? null;
    }

    getUsageKey() {
        const userId = this.view.getUser?.()?.id ?? 'anonymous';

        return `${USAGE_STORAGE_PREFIX}.${this.view.entityType}.${userId}`;
    }

    getUsage() {
        try {
            return JSON.parse(localStorage.getItem(this.getUsageKey())) || {};
        } catch (e) {
            return {};
        }
    }

    recordUsage(name) {
        const usage = this.getUsage();

        usage[name] = (usage[name] || 0) + 1;

        try {
            localStorage.setItem(this.getUsageKey(), JSON.stringify(usage));
        } catch (e) {
            // Storage can be unavailable (private mode, quota); ordering then simply stays default.
        }
    }

    reorderFieldItems() {
        const list = this.getFilterList();

        if (!list) {
            return;
        }

        const usage = this.getUsage();

        const items = Array.from(list.querySelectorAll('li.filter-item'))
            .map((element, index) => ({
                element: element,
                index: index,
                count: usage[element.dataset.name] || 0,
            }))
            .sort((a, b) => (b.count - a.count) || (a.index - b.index));

        items.forEach(item => list.appendChild(item.element));
    }

    ensureEmptyItem() {
        const list = this.getFilterList();

        if (!list) {
            return null;
        }

        let element = list.querySelector(`li.${EMPTY_ITEM_CLASS}`);

        if (!element) {
            element = document.createElement('li');
            element.className = `quick-search-list-item ${EMPTY_ITEM_CLASS} hidden`;

            const span = document.createElement('span');
            span.className = 'text-muted';
            span.textContent = this.view.translate('No Data');

            element.appendChild(span);
        }

        list.appendChild(element);

        return element;
    }

    filterFieldItems(text) {
        const list = this.getFilterList();

        if (!list) {
            return;
        }

        const query = normalizeText(text);
        const items = Array.from(list.querySelectorAll('li.filter-item'));
        const emptyItem = this.ensureEmptyItem();

        if (!query) {
            items.forEach(item => item.classList.remove(SEARCH_HIDDEN_CLASS));
            emptyItem?.classList.add('hidden');

            return;
        }

        const labels = this.view.fieldFilterTranslations ?? {};

        let visibleCount = 0;

        items.forEach(item => {
            const name = item.dataset.name;
            const label = normalizeText(labels[name] || name);

            const matched = label.includes(query);

            item.classList.toggle(SEARCH_HIDDEN_CLASS, !matched);

            if (matched && !item.classList.contains('hidden')) {
                visibleCount++;
            }
        });

        emptyItem?.classList.toggle('hidden', visibleCount > 0);
    }

    restoreQuickSearch(text) {
        const input = this.view.fieldQuickSearchInput;

        if (!input) {
            return;
        }

        input.value = text;

        this.filterFieldItems(text);
    }
}
