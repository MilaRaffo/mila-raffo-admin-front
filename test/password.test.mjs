import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import ts from "typescript";

const source = await readFile(new URL("../src/users/password.ts", import.meta.url), "utf8");
const { outputText } = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 },
});
const { generatePassword, PASSWORD_MAX_LENGTH, PASSWORD_MIN_LENGTH } = await import(
    `data:text/javascript,${encodeURIComponent(outputText)}`
);

test("generated passwords fit the backend limits and are easy to read", () => {
    const passwords = Array.from({ length: 500 }, () => generatePassword());
    for (const password of passwords) {
        assert.match(password, /^[A-HJ-NP-Za-km-z2-9]{16}$/);
        assert.ok(password.length >= PASSWORD_MIN_LENGTH && password.length <= PASSWORD_MAX_LENGTH);
    }
    assert.equal(new Set(passwords).size, passwords.length);
});
