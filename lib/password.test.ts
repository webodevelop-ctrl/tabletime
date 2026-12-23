import { expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./password";

it("accepts the right password only", async () => {
  const hash = await hashPassword("a good password");

  expect(hash).not.toContain("a good password");
  expect(await verifyPassword("a good password", hash)).toBe(true);
  expect(await verifyPassword("a bad password", hash)).toBe(false);
});

it("salts each hash", async () => {
  expect(await hashPassword("same")).not.toBe(await hashPassword("same"));
});
