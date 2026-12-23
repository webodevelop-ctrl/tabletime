// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import { CapacityGauge } from "./CapacityGauge";

afterEach(cleanup);

it.each([
  ["an empty slot", 0, 10, "0%", "0 of 10 seats taken"],
  ["a partly booked slot", 6, 10, "60%", "6 of 10 seats taken"],
  ["a full slot", 10, 10, "100%", "10 of 10 seats taken Full"],
  ["a slot over capacity", 8, 6, "100%", "8 of 6 seats taken 2 over"],
  ["a closed slot", 0, 0, "0%", "No seats: closed"],
  ["a closed slot with bookings", 4, 0, "100%", "4 of 0 seats taken 4 over"],
])("shows %s", (_name, taken, capacity, width, text) => {
  const { container } = render(
    <CapacityGauge taken={taken} capacity={capacity} />,
  );
  expect(container.textContent).toBe(text);
  const fill = container.querySelector<HTMLElement>(
    '[data-slot="capacity-gauge-fill"]',
  );
  expect(fill?.style.width).toBe(width);
});
