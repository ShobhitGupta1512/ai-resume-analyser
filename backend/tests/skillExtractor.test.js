import test from "node:test";
import assert from "node:assert/strict";
import { canonicalizeSkill, extractSkills } from "../utils/skillExtractor.js";

test("canonicalizes common resume aliases and groups skills into unique categories", () => {
  const result = extractSkills(
    "JS JavaScript NodeJS Node.js ReactJS React.js Mongo MongoDB Postgres PostgreSQL FastAPI"
  );

  assert.equal(canonicalizeSkill("JS"), "javascript");
  assert.equal(canonicalizeSkill("NodeJS"), "node.js");
  assert.equal(canonicalizeSkill("React.js"), "react");
  assert.equal(canonicalizeSkill("Mongo"), "mongodb");
  assert.equal(canonicalizeSkill("Postgres"), "postgresql");

  assert.equal(result.all.filter((skill) => skill === "JavaScript").length, 1);
  assert.equal(result.all.filter((skill) => skill === "Node.js").length, 1);
  assert.equal(result.all.filter((skill) => skill === "React").length, 1);
  assert.equal(result.all.filter((skill) => skill === "MongoDB").length, 1);
  assert.equal(result.all.filter((skill) => skill === "PostgreSQL").length, 1);
  assert.ok(result.grouped.languages);
  assert.ok(result.grouped.frameworks);
  assert.ok(result.grouped.databases);
  assert.ok(Object.values(result.grouped).every((group) => group.skills.length > 0));
  assert.equal(Object.keys(result.grouped).length, new Set(Object.keys(result.grouped)).size);
});

test("does not mistake substrings or empty input for skills", () => {
  assert.deepEqual(extractSkills(""), { grouped: {}, all: [], totalCount: 0 });
  assert.equal(extractSkills("reactions and javascripted text").totalCount, 0);
});
