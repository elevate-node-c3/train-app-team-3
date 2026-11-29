import { serializeTimestamp } from "./serialize-timestamp";

describe("serializeTimestamp", () => {
  it("serializes Date values as ISO strings", () => {
    expect(serializeTimestamp(new Date("2026-03-10T12:30:00.000Z"))).toBe(
      "2026-03-10T12:30:00.000Z",
    );
  });

  it("preserves timestamp strings", () => {
    const timestamp = "2026-03-10T12:30:00.000Z";
    expect(serializeTimestamp(timestamp)).toBe(timestamp);
  });
});
