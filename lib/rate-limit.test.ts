import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clientAddress, createLimit } from "./rate-limit";

const options = { max: 2, windowMs: 1000, message: "Slow down" };

beforeEach(() => {
  vi.useFakeTimers({ now: 0 });
});
afterEach(() => {
  vi.useRealTimers();
});

describe("createLimit", () => {
  it("refuses a key above the limit, and no other key", () => {
    const limit = createLimit("above", options);
    limit.use("a");
    limit.use("a");
    expect(() => limit.use("a")).toThrow(
      expect.objectContaining({ status: 429, message: "Slow down" }),
    );
    expect(() => limit.use("b")).not.toThrow();
  });

  it("allows a use again once the oldest is out of the period", () => {
    const limit = createLimit("period", options);
    limit.use("a");
    vi.setSystemTime(600);
    limit.use("a");
    vi.setSystemTime(999);
    expect(() => limit.use("a")).toThrow();
    vi.setSystemTime(1000);
    limit.use("a");
    expect(() => limit.use("a")).toThrow();
  });

  it("takes a use back once", () => {
    const limit = createLimit("back", options);
    limit.use("a");
    vi.setSystemTime(1);
    const takeBack = limit.use("a");
    takeBack();
    takeBack();
    limit.use("a");
    expect(() => limit.use("a")).toThrow();
  });
});

describe("clientAddress", () => {
  it.each([
    ["203.0.113.7", "203.0.113.7"],
    // Everything before the last address can be forged.
    ["1.2.3.4, 203.0.113.7", "203.0.113.7"],
    ["::ffff:203.0.113.7", "203.0.113.7"],
    ["2001:db8:0:12:aaaa::1", "2001:db8:0:12"],
    ["2001:DB8::12:0:0:0:9", "2001:db8:0:12"],
    ["::1", "0:0:0:0"],
  ])("reads %s as %s", (header, expected) => {
    const request = new NextRequest("http://localhost:3000", {
      headers: { "x-forwarded-for": header },
    });
    expect(clientAddress(request)).toBe(expected);
  });

  it("counts requests without an address together", () => {
    const request = new NextRequest("http://localhost:3000");
    expect(clientAddress(request)).toBe("unknown");
  });
});
