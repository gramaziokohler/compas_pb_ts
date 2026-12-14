import { Buffer } from "node:buffer";
import { describe, expect, it } from "vitest";
import { GaussianSplats, pbDump, pbLoadBytes, SpzSplats } from "../src";

// Three splats of degree 1 written by compas_pb from compas.geometry.GaussianSplats;
// the third one has Swiss (LV95) coordinates.
const arraysFixture =
  "CsMDMsADCr0DCgZzcGxhdHMSsgMKrwMKNXR5cGUuZ29vZ2xlYXBpcy5jb20vY29tcGFzX3BiLmRhdGEuR2F1c3NpYW5TcGxhdHNEYXRhEvUCCiQzMzMzMzMzMy0zMzMzLTMzMzMtMzMzMy0zMzMzMzMzMzMzMzMSBnNwbGF0cxgBIAEqSAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAPg/AAAAAAAAAsAAAAAAAAAIQAAAABAg1kNBAAAAgIBPMkEAAAAAAEB/QDIkzczMPc3MTD6amZk+AAAAPwAAAD8AAAA/AACAPwAAAEAAAIA+OjAAAIA/AAAAAAAAAAAAAAAAAAAAAAAAgD8AAAAAAAAAAAAAAD8AAAA/AAAAPwAAAD9CDAAAgD4AAAA/AACAP0qQAQAAAAAAAIA8AAAAPQAAQD0AAIA9AACgPQAAwD0AAOA9AAAAPgAAED4AACA+AAAwPgAAQD4AAFA+AABgPgAAcD4AAIA+AACIPgAAkD4AAJg+AACgPgAAqD4AALA+AAC4PgAAwD4AAMg+AADQPgAA2D4AAOA+AADoPgAA8D4AAPg+AAAAPwAABD8AAAg/AAAMPxIFMS4yLjA=";

// Two splats written by compas_pb as compas_pb.SpzSplats.from_splats(...).
const spzFixture =
  "CsABMr0BCroBCgZzcGxhdHMSrwEKrAEKKnR5cGUuZ29vZ2xlYXBpcy5jb20vY29tcGFzX3BiLmRhdGEuU3B6RGF0YRJ+CiQ0NDQ0NDQ0NC00NDQ0LTQ0NDQtNDQ0NC00NDQ0NDQ0NDQ0NDQSBnNwbGF0cxpOH4sIAAAAAAAC//NzDw5gZmBgYAJiRh4GJCDBwHDnP4MBg0NDQ0Nje3tHdVvv1KlTgRIHQLIdHR0TgGDGjAULFqwAgg0bAEFk/khKAAAAEgUxLjIuMA==";

function load<T>(fixture: string): T {
  const input = new Uint8Array(Buffer.from(fixture, "base64"));
  return (pbLoadBytes(input) as { splats: T }).splats;
}

describe("GaussianSplats", () => {
  it("reads splats written by Python as exact arrays", () => {
    const splats = load<GaussianSplats>(arraysFixture);
    expect(splats).toBeInstanceOf(GaussianSplats);
    expect(splats.guid).toBe("33333333-3333-3333-3333-333333333333");
    expect(splats.name).toBe("splats");
    expect(splats.count).toBe(3);
    expect(splats.degree).toBe(1);
    expect(splats.antialiased).toBe(true);
    expect(splats.positions.slice(6)).toEqual([2600000.125, 1200000.5, 500]);
    expect(splats.rotations.slice(8)).toEqual([0.5, 0.5, 0.5, 0.5]);
    expect(splats.opacities).toEqual([0.25, 0.5, 1]);
    expect(splats.sh).toHaveLength(3 * 4 * 3);
    expect(splats.sh[35]).toBe(35 / 64);
  });

  it("writes splats back unchanged", () => {
    const splats = load<GaussianSplats>(arraysFixture);
    const again = pbLoadBytes(pbDump({ splats })) as {
      splats: GaussianSplats;
    };
    expect(again.splats.data).toEqual(splats.data);
  });

  it("rejects arrays that do not match the number of splats", () => {
    expect(
      () =>
        new GaussianSplats({
          positions: [0, 0, 0],
          scales: [1, 1, 1],
          rotations: [1, 0, 0, 0],
          opacities: [1],
          sh: [0, 0],
        }),
    ).toThrow(/sh has 2 values, expected 3/);
    expect(() => new GaussianSplats({ positions: [0, 0] })).toThrow(
      /3 values per splat/,
    );
  });
});

describe("SpzSplats", () => {
  it("reads an SPZ file written by Python", () => {
    const splats = load<SpzSplats>(spzFixture);
    expect(splats).toBeInstanceOf(SpzSplats);
    expect(splats.guid).toBe("44444444-4444-4444-4444-444444444444");
    expect(splats.name).toBe("splats");
    // A gzip-compressed SPZ file, as written by compas_pb.
    expect(Array.from(splats.spz.slice(0, 2))).toEqual([0x1f, 0x8b]);
  });

  it("re-emits the SPZ bytes unchanged", () => {
    const splats = load<SpzSplats>(spzFixture);
    const again = pbLoadBytes(pbDump({ splats })) as { splats: SpzSplats };
    expect(again.splats.spz).toEqual(splats.spz);
    expect(again.splats.guid).toBe(splats.guid);
  });

  it("rejects an empty SPZ file", () => {
    expect(() => new SpzSplats({ name: "empty" })).toThrow(/data/);
  });
});
