import test from "node:test";
import assert from "node:assert/strict";
import { suggestCategoryMatch } from "./categoryMatching.js";

const activeCategories = [
  { name: "Teaching and Laboratory" },
  { name: "Fixed Assets" },
  { name: "Maintenance and Facilities" },
];

test("suggests the unique active category for known spreadsheet labels", () => {
  assert.equal(suggestCategoryMatch("Laboratory Supplies", activeCategories), "Teaching and Laboratory");
  assert.equal(suggestCategoryMatch("Dormitory Supplies", activeCategories), "Fixed Assets");
  assert.equal(suggestCategoryMatch("Cleaning & Janitorial", activeCategories), "Maintenance and Facilities");
  assert.equal(suggestCategoryMatch("Maintenance & Electrical", activeCategories), "Maintenance and Facilities");
});

test("leaves ambiguous category suggestions for manual review", () => {
  assert.equal(suggestCategoryMatch("Cleaning & Janitorial", [
    { name: "Facilities" },
    { name: "Maintenance and Facilities" },
  ]), "");
});
