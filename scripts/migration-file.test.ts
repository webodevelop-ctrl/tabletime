import { expect, it } from "vitest";
import { parseMigration } from "./migration-file";

it("separates the up and down blocks", () => {
  const sql =
    "-- up\nCREATE TABLE a (id int);\nCREATE TABLE b (id int);\n\n-- down\nDROP TABLE b;\nDROP TABLE a;\n";

  expect(parseMigration(sql)).toEqual({
    up: "CREATE TABLE a (id int);\nCREATE TABLE b (id int);",
    down: "DROP TABLE b;\nDROP TABLE a;",
  });
});

it.each([
  ["no blocks", "SELECT 1;"],
  ["no down block", "-- up\nSELECT 1;\n"],
  ["an empty down block", "-- up\nSELECT 1;\n-- down\n"],
  ["an empty up block", "-- up\n-- down\nSELECT 1;\n"],
])("refuses a file with %s", (_case, sql) => {
  expect(() => parseMigration(sql)).toThrow("A migration needs");
});
