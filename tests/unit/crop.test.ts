import { describe, it, expect } from "vitest";
import { fitAspectRatio } from "@/lib/crop";

describe("fitAspectRatio", () => {
  it("fits a square inside a landscape image", () => {
    expect(fitAspectRatio(900, 600, 1)).toEqual({ width: 600, height: 600 });
  });

  it("fits a square inside a portrait image", () => {
    expect(fitAspectRatio(600, 900, 1)).toEqual({ width: 600, height: 600 });
  });

  it("fits 16:9 inside a 4:3 image", () => {
    const { width, height } = fitAspectRatio(900, 675, 16 / 9);
    expect(width).toBe(900);
    expect(height).toBe(506);
    expect(Math.abs(width / height - 16 / 9)).toBeLessThan(0.01);
  });

  it("fits 9:16 inside a landscape image", () => {
    const { width, height } = fitAspectRatio(900, 600, 9 / 16);
    expect(height).toBe(600);
    expect(width).toBe(338);
  });

  it("keeps 3:2 on a 3:2 image at full size", () => {
    expect(fitAspectRatio(900, 600, 3 / 2)).toEqual({ width: 900, height: 600 });
  });

  it("never returns a zero or oversized box", () => {
    expect(fitAspectRatio(10, 10, 100)).toEqual({ width: 10, height: 1 });
    expect(fitAspectRatio(10, 10, 0.01)).toEqual({ width: 1, height: 10 });
  });

  it("returns zeros for invalid input", () => {
    expect(fitAspectRatio(0, 100, 1)).toEqual({ width: 0, height: 0 });
    expect(fitAspectRatio(100, 0, 1)).toEqual({ width: 0, height: 0 });
    expect(fitAspectRatio(100, 100, 0)).toEqual({ width: 0, height: 0 });
  });
});
