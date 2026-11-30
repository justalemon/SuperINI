# SuperINI<br>[![GitHub Actions][actions-img]][actions-url] [![NPM][npm-img]][npm-url] [![Patreon][patreon-img]][patreon-url] [![PayPal][paypal-img]][paypal-url] [![Discord][discord-img]][discord-url]

SuperINI is a simple but easy to use INI parser and dumper library for Node, Bundlers, Browsers and anything that runs JS, written in TypeScript and with no runtime dependencies.

## Usage

### Parser

```ts
import { parse } from "superini";
const ini = "[hi]\nkey=value";
parse(ini, {});  // { hi: { key: "value" } }
```

You can provide any of the following parser options:

```ts
/**
 * The options for the parser.
 */
export interface ParserOptions {
    /**
     * Whether the lists should be flattened into a string.
     */
    flattenLists?: boolean;
    /**
     * Whether to skip the empty keys on each section.
     */
    skipEmptyKeys?: boolean;
    /**
     * Whether to disallow keys with no sections. Keys with no sections will be grouped under a section *.
     */
    disallowKeyWithNoSection?: boolean;
    /**
     * Whether to disallow duplicated keys. By default, the last key wins.
     */
    disallowDuplicatedKeys?: boolean;
    /**
     * Whether to disallow duplicated sections.
     */
    disallowDuplicatedSections?: boolean;
    /**
     * Skip sections that are empty.
     */
    skipEmptySections?: boolean;
    /**
     * Skips the escape of newlines (\n), carriage returns (\r) and backslashes (\\) in strings.
     */
    skipCharacterEscapes?: boolean;
    /**
     * The name of the empty section. By default, it's an asterisk (*).
     */
    emptySectionName?: string;
}
```

### Dumper

```ts
import { dump } from "superini";
const obj = { hi: { key: "value" } };
dump(obj, {});  // '[hi]\nkey = value\n'
```

You can provide any of the following dumper options:

```ts
/**
 * The options for the dumper.
 */
export interface DumpOptions {
    /**
     * Skips the escape of newlines (\n), carriage returns (\r) and backslashes (\\) in strings.
     */
    skipCharacterEscapes?: boolean;
}
```

## Remarks

* Quote asymmetry is not guaranteed, as the parser will strip them but not restore them on dump
* Parse returns an object to mimic JSON.parse by design
* The library is ESM only, this is done to keep requirements to a minimum (PRs welcome if you need CJS)

[actions-img]: https://img.shields.io/github/actions/workflow/status/justalemon/SuperINI/main.yml?branch=master&label=actions
[actions-url]: https://github.com/justalemon/SuperINI/actions
[npm-img]: https://img.shields.io/npm/v/superini
[npm-url]: https://www.npmjs.com/package/superini
[patreon-img]: https://img.shields.io/badge/support-patreon-FF424D.svg
[patreon-url]: https://www.patreon.com/lemonchan
[paypal-img]: https://img.shields.io/badge/support-paypal-0079C1.svg
[paypal-url]: https://paypal.me/justalemon
[discord-img]: https://img.shields.io/badge/discord-join-7289DA.svg
[discord-url]: https://discord.gg/Cf6sspj
