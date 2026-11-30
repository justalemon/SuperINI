const reSection = /^\s*\[\s*?([^\[\]]*)\s*\]\s*$/;
const reValue = /^\s*([^=]+?)\s*=\s*(.*?)\s*$/;
const reComment = /^\s*[#;].*$/;
const reListValue = /^\s+(.*)\s*$/;
const reEscapedChars = /\\([\\nr])/g;
const unsafeNames = ["__proto__", "constructor", "prototype"];

/**
 * Base Error class for all SuperINI errors.
 */
export class SuperIniError extends Error {
    /**
     * Creates a new SuperIni Error.
     * @param message The message of the error.
     */
    constructor(message: string) {
        super(message);
    }
}

/**
 * Common error for all parse errors.
 */
export class ParseError extends SuperIniError {
    /**
     * Creates a new parse error.
     * @param reason The reason why the parse failed.
     */
    constructor(reason: string) {
        super(`Unable to parse: ${reason}`);
    }
}

/**
 * Common error for all dump errors.
 */
export class DumpError extends SuperIniError {
    /**
     * Creates a new dump error.
     * @param reason The reason why the dump failed.
     */
    constructor(reason: string) {
        super(`Unable to dump: ${reason}`);
    }
}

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

function unescapeUnsafe(s: string, o: ParserOptions) {
    return o.skipCharacterEscapes ? s : s.replace(reEscapedChars, (_, c) => c === "\\" ? "\\" : c === "n" ? "\n" : "\r");
}

/**
 * Parses an INI string.
 * @param ini The INI to parse as a string.
 * @param options The custom parser options.
 */
export function parse(ini: string, options?: ParserOptions): object {
    if (typeof(ini) !== "string") {
        throw new ParseError(`Expected string, got ${typeof(ini)}`);
    }

    if (!options) {
        options = {};
    }
    const emptySectionName = options.emptySectionName ?? "*";

    if (options.disallowDuplicatedSections && options.skipEmptySections) {
        throw new ParseError("disallowDuplicatedSections and skipEmptySections were both specified");
    }

    if (unsafeNames.includes(emptySectionName)) {
        throw new ParseError(`Invalid Section Name for Empty Section: ${emptySectionName}`);
    }

    const obj: any = Object.create(null);
    let lastSection = emptySectionName;
    let lastList: string | null = null;
    let emptySectionHeaderExplicit = false;

    for (let line of ini.split(/\r\n|\r|\n/)) {
        // Ignore comments and empty lines
        if (reComment.test(line) || line.trim().length === 0) {
            continue;
        }

        // Parse list values
        const listMatch = line.match(reListValue);
        if (listMatch && lastList !== null) {
            if (!obj[lastSection][lastList]) {
                obj[lastSection][lastList] = options.flattenLists ? "" : [];
            }

            if (listMatch[1] === undefined || listMatch[1].length === 0) {
                continue;
            }

            const l = unescapeUnsafe(listMatch[1], options);

            if (options.flattenLists) {
                if (obj[lastSection][lastList] === "") {
                    obj[lastSection][lastList] = l;
                } else {
                    obj[lastSection][lastList] += " " + l;
                }
            } else {
                obj[lastSection][lastList].push(l);
            }
            continue;
        }
        // Handle empty keys
        if (lastList) {
            if (!obj[lastSection][lastList] && !options.skipEmptyKeys) {
                obj[lastSection][lastList] = null;
            }
            lastList = null;
        }

        // Parse Sections
        const sectionMatch = line.match(reSection);
        if (sectionMatch && sectionMatch[1] !== undefined) {
            const s = unescapeUnsafe(sectionMatch[1], options);

            if (unsafeNames.includes(s)) {
                throw new ParseError(`Invalid Section Name: ${s}`);
            }

            if (s.length === 0) {
                throw new ParseError(`Section name is empty`);
            }

            if (lastSection !== emptySectionName && !obj[lastSection] && !options.skipEmptySections) {
                obj[lastSection] = Object.create(null);
            }

            if (obj[s] && options.disallowDuplicatedSections) {
                throw new ParseError(`Detected duplicated section: [${s}]`)
            }

            lastSection = s;

            if (s === emptySectionName) {
                emptySectionHeaderExplicit = true;
            }

            continue;
        }

        // Parse Values
        const valueMatch = line.match(reValue);
        if (valueMatch && valueMatch[1]) {
            const k = unescapeUnsafe(valueMatch[1], options);

            if (unsafeNames.includes(k)) {
                throw new ParseError(`Invalid Key Name: ${k}`);
            }

            if (lastSection === emptySectionName && !emptySectionHeaderExplicit && options.disallowKeyWithNoSection) {
                throw new ParseError(`Detected key with no section: ${k}`)
            }

            if (!obj[lastSection]) {
                obj[lastSection] = Object.create(null);
            }

            if (Object.hasOwn(obj[lastSection], k) && options.disallowDuplicatedKeys) {
                throw new ParseError(`Detected duplicated key: ${k} in section [${lastSection}]`)
            }

            let value = unescapeUnsafe(valueMatch[2] ?? "", options);

            if (value === "") {
                lastList = k;
                continue;
            }

            if (value.startsWith("\"") && value.endsWith("\"")) {
                value = value.substring(1, value.length - 1);
            }

            obj[lastSection][k] = value;
            continue;
        }

        // Line didn't match anything
        throw new ParseError(`Line is not valid INI: ${line}`);
    }

    // Handle last empty key
    if (lastList) {
        if (!obj[lastSection][lastList] && !options.skipEmptyKeys) {
            obj[lastSection][lastList] = null;
        }
    }

    // Handle last empty section
    if ((lastSection !== emptySectionName || emptySectionHeaderExplicit) && !options.skipEmptySections && !Object.hasOwn(obj, lastSection)) {
        obj[lastSection] = Object.create(null);
    }

    return obj;
}

/**
 * The options for the dumper.
 */
export interface DumpOptions {
    /**
     * Skips the escape of newlines (\n), carriage returns (\r) and backslashes (\\) in strings.
     */
    skipCharacterEscapes?: boolean;
}

function escapeUnsafe(s: string, o: DumpOptions) {
    return o.skipCharacterEscapes ? s : s.replaceAll("\\", "\\\\").replaceAll("\n", "\\n").replaceAll("\r", "\\r");
}

/**
 * Transform an object into an INI string.
 * @param obj The object to dump.
 * @param options The options to dump.
 * @returns A stringified version of the object.
 */
export function dump(obj: Record<string, Record<string, any>>, options?: DumpOptions) {
    if (obj === null) {
        throw new DumpError(`Expected object, got null`);
    } else if (Array.isArray(obj)) {
        throw new DumpError(`Expected object, got Array`);
    } else if (typeof(obj) !== "object") {
        throw new DumpError(`Expected object, got ${typeof(obj)}`);
    }

    if (!options) {
        options = {};
    }

    let str = "";

    for (const [sectionName, sectionValues] of Object.entries(obj)) {
        if (sectionValues === null) {
            throw new DumpError(`Expected object for section [${sectionName}], got null`);
        } else if (Array.isArray(sectionValues)) {
            throw new DumpError(`Expected object for section [${sectionName}], got Array`);
        } else if (typeof(sectionValues) !== "object") {
            throw new DumpError(`Expected object for section [${sectionName}], got ${typeof(sectionValues)}`);
        }
    
        if (Object.keys(sectionValues).length === 0) {
            continue;
        }

        const s = escapeUnsafe(sectionName, options);

        if (s.includes("[") || s.includes("]")) {
            throw new DumpError(`Invalid section name: ${sectionName}`);
        }

        str += `[${s}]\n`;

        for (const key of Object.keys(sectionValues)) {
            if (key.includes("=")) {
                throw new DumpError(`Key includes key-value separator: ${key}`);
            }

            const value = sectionValues[key];
            const type = typeof(value);

            if (type === "bigint" || type === "boolean" || type === "number") {
                str += `${escapeUnsafe(key, options)} = ${value}\n`;
            } else if (type === "string") {
                str += `${escapeUnsafe(key, options)} = ${escapeUnsafe(value, options)}\n`;
            } else if (Array.isArray(value)) {
                str += `${escapeUnsafe(key, options)} =\n`;

                for (const v of value) {
                    const t = typeof v;
                    if (Array.isArray(v) || t === "function" || t === "object") {
                        throw new DumpError("Unexpected Value type in array: " + t);
                    }

                    str += `    ${escapeUnsafe(v.toString(), options)}\n`;
                }
            } else {
                throw new DumpError("Unexpected Value type: " + type);
            }
        }
    }

    return str;
}
