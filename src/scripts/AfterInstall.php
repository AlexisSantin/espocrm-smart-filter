<?php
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
use Espo\Core\Container;
use Espo\Core\InjectableFactory;
use Espo\Core\Utils\Config;
use Espo\Core\Utils\Config\ConfigWriter;

/**
 * Writes the settings of Smart Filter the first time; an upgrade or a reinstallation keeps the
 * administrator's choices, and the users' own choices are never touched.
 */
class AfterInstall
{
    private const SETTINGS = [
        'smartFilterEnabled' => true,
        'smartFilterAutoApply' => true,
        'smartFilterAutoApplyUserEditable' => true,
        'smartFilterKeepMenuOpen' => true,
        'smartFilterKeepMenuOpenUserEditable' => true,
        'smartFilterFrequentFirst' => true,
        'smartFilterFrequentFirstUserEditable' => true,
    ];

    public function run(Container $container): void
    {
        $config = $container->getByClass(Config::class);
        $configWriter = $container->getByClass(InjectableFactory::class)->create(ConfigWriter::class);

        $values = [];

        foreach (self::SETTINGS as $name => $value) {
            if (!$config->has($name)) {
                $values[$name] = $value;
            }
        }

        if ($values === []) {
            return;
        }

        $configWriter->setMultiple($values);
        $configWriter->save();
    }
}
