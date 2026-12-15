# Smart Filter

EspoCRM extension that improves the search and filter bar of list views.

## Why Smart Filter

The standard EspoCRM filter bar works, but it needs too many clicks and hides what is actually being filtered. Smart Filter keeps the same data and permissions, and changes the workflow:

- **The menu stays open.** Several filters can be added in a row without reopening the list.
- **Results update immediately.** Changing a filter applies it right away, so there is no "Apply" step.
- **Active filters are visible.** A counter shows how many filters are in use, and saved filters show their name.
- **Reset is only shown when useful.** It is hidden when no filter is set, and clearly visible otherwise.
- **Fields are easy to find.** Quick search narrows the field list while you type (accent-insensitive), and frequently used fields move to the top.
- **Saved filters stay readable.** Editing a saved filter shows a notice that it no longer matches the saved version, instead of silently pretending it still does.

## Features

Screenshots were taken on EspoCRM 10.0.3 with the English language (en_US).

- **Filter icon**: the ⋮ (three vertical dots) button to the right of the search bar, which opens the "Add Field" list, now shows a filter icon (`fa-filter`).

  ![Filter icon in the search bar](docs/screenshots/01-icone-filtre.png)

- **Active filter counter**: the badge on the filter button shows the number of active filter conditions. Each filled-in filter row, each checked boolean filter and the text search count as 1. The badge is hidden when no filter is active. Hovering the button shows the same explanation.

  ![Counter badge (2 active filters) next to the Save Filter and Reset buttons](docs/screenshots/02-compteur.png)

- **Menu stays open while selecting** (an [option](#settings)): the "Add Field" menu stays open after adding a field, so you can add several in a row. The Enter key adds the first matching field and keeps the typed text.

  ![The menu stays open after adding "Account Name" and "Email"](docs/screenshots/03-menu-ouvert.png)

- **Field search**: the search box in the filter menu filters fields ignoring case and accents (for example, typing "mail" finds the email fields). Fields already added are excluded, and a "No Data" message appears when nothing matches.

  ![Searching "mail" in the filter menu](docs/screenshots/04-recherche-champs.png)

- **Frequently used fields first** (an [option](#settings)): the fields you use most often appear at the top of the menu. These statistics are stored in the browser (localStorage), per entity and per user, and only while the option is on.

  ![The most used fields (Phone, Status) appear at the top of the menu](docs/screenshots/05-champs-frequents.png)

- **Automatic apply** (an [option](#settings)): each change to a filter (value, operator, adding or removing a row, checkbox) runs the search immediately. There is no more "Apply" button to confirm.

  ![Filters are applied as soon as they change, without an Apply button](docs/screenshots/06-application-automatique.png)

- **Empty filters ignored**: a filter row without a value is not saved. Previously saved presets and search state containing such a row no longer recreate it when opening the list, when selecting a preset, or when adding a new filter (for example, an "Account Name" row appearing for no reason).

  ![Filter list containing only filled-in conditions](docs/screenshots/07-filtres-vides-ignores.png)

- **Reset button**: visible label, shown only when there is something to reset (a filter, a checked box, a changed sort, or a selected preset). Hidden otherwise. It also clears the checkboxes and returns to the default filter ("All").

  ![Reset on the right, Save Filter on the left (Reset hidden without filters, see screenshot 01)](docs/screenshots/08-reset-et-save.png)

- **Save Filter button**: shown to the left of Reset as soon as a condition is filled in, including when a preset is selected, to save the current filter under a new name.

  ![Save filter dialog](docs/screenshots/09-save-filter.png)

- **Preset summary**: when a saved preset is selected, its conditions are shown in readable form with their values (for example, "Created By: Is Admin", "Status: Any Of New", "Teams: Is Not Empty"). Empty rows are hidden.

  ![Summary of the conditions of the "Beta filter" preset](docs/screenshots/10-resume-preset.png)

- **Editable presets**: a selected preset stays editable (adding, removing or changing values). As soon as the filter no longer matches the preset, the preset is deselected and a notice "Modified from saved filter « X »" appears above the filters. Going back to the original state (or selecting the preset again) restores the selection.

  ![Notice "Modified from saved filter « Beta filter »"](docs/screenshots/11-preset-modifiable.png)

## Settings

**Administration → Customization → Smart Filter** turns Smart Filter on or off and sets its options for everyone. For each option, **Users can change it** decides whether users may choose for themselves.

| Option | Default | Users can change it |
| --- | --- | --- |
| Apply filters as soon as they change | On | Yes |
| Keep the field list open after adding a filter | On | Yes |
| Show the most used fields first | On | Yes |

- **Each user, if allowed.** An option users can change shows in their **Preferences → User Interface**. A user who has not chosen follows the administrator's value, even after the administrator changes it; only a different choice is kept.
- **Not allowed: the same for everyone.** When **Users can change it** is unticked, the option leaves the Preferences and the administrator's value applies to everyone, whatever they had chosen before.
- **An option off.** Without automatic apply, EspoCRM's **Apply** button is used; a saved filter that was changed is still flagged once the change is applied. Without the other two, the field list closes after each field and keeps EspoCRM's order.
- **Smart Filter off.** List filters work as in EspoCRM for everyone, and the options leave the Preferences.

The other improvements (filter icon, counter, field search, Reset and Save Filter buttons, saved filter summary and notice, empty rows ignored) have no option of their own: they follow **Enable Smart Filter**.

The settings are stored under these configuration keys:

| Setting | Key | Default |
| --- | --- | --- |
| Enable Smart Filter | `smartFilterEnabled` | `true` |
| Apply filters as soon as they change | `smartFilterAutoApply` | `true` |
| Users can change it | `smartFilterAutoApplyUserEditable` | `true` |
| Keep the field list open after adding a filter | `smartFilterKeepMenuOpen` | `true` |
| Users can change it | `smartFilterKeepMenuOpenUserEditable` | `true` |
| Show the most used fields first | `smartFilterFrequentFirst` | `true` |
| Users can change it | `smartFilterFrequentFirstUserEditable` | `true` |

Upgrading from 1.0 changes nothing for users: every option starts on, as before. Uninstalling removes these settings; the users' own choices stay and apply again after a reinstallation.

## Technical overview

- The `SmartFilter` module registers handlers through `clientDefs/Global.json` → `viewSetupHandlers` → `record/search`:
  - `smart-filter:handlers/record/search-filter-icon` replaces the `fa-ellipsis-v` class with `fa-filter`.
  - `smart-filter:handlers/record/search-filter-menu` handles the "Add Field" menu (opening, search, order, Enter key).
  - `smart-filter:handlers/record/search-filter-toolbar` handles the counter, the Reset button, the Save Filter button and the preset summary.
  - `smart-filter:handlers/record/search-filter-state` applies filters as soon as they change, removes empty entries from the search state (except rows still displayed, so they stay readable) and tracks the original preset to detect changes.
- Each handler reads the settings and the user's choices through `smart-filter:helpers/options` and leaves the view untouched while Smart Filter is off. The administration page is `smart-filter:views/admin/settings` (`metadata/app/adminPanel.json`, `layouts/Settings/smartFilter.json`), and `smart-filter:handlers/preferences-edit` adds the options users may change to the Preferences.
- Styles are in `css/smart-filter.css`, declared through `metadata/app/client.json` → `cssList`. The styles of EspoCRM's own filter button apply only under `.smart-filter-on`, set on the search bar while Smart Filter is on. The rule hiding filtered fields (`li.search-hidden`) is added there because some themes (including ModernTheme) do not provide it.
- Counter labels and its tooltip are in `i18n/<language>/SmartFilter.json` (`labels` category).
- No EspoCRM core file is modified: views are extended at runtime, which stays compatible with updates.

## Compatibility

- EspoCRM `>= 10.0.3` (tested on 10.0.3 and 10.0.11). The extension relies on the internal behavior of list views, so test it before upgrading to a new EspoCRM version.
- PHP `>= 8.3`

## Installation

1. Build the package: `npm run extension` (produces `build/smart-filter-<version>.zip`).
2. Install the ZIP from Administration → Extensions in EspoCRM.

## Development

- Sources are in `src/files/`.
- `npm run sync` copies the files into the `site` instance.
- `npm run clear-cache` clears the cache after a metadata change.

### Tests

The unit tests (settings and Preferences layout) need no instance:

```bash
npm run test:unit
```

The end-to-end tests use Playwright and run against a running instance (default `http://localhost:8080`):

```bash
ESPO_USERNAME=admin ESPO_PASSWORD=your-password npm test
```

Set `SMART_FILTER_CHROMIUM` to a Chromium executable if Playwright's bundled browser is not installed. Run `npx playwright install chromium` to install it.

## License

Copyright (C) 2026 Alexis SANTIN.

Smart Filter is free software, released under the [GNU Affero General Public License v3.0 or later](LICENSE),
the same license as EspoCRM. Versions up to 1.0.4 were released under GPL-3.0-or-later.
