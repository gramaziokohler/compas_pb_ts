import type { MessageInitShape } from "@bufbuild/protobuf";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import type { GaussianSplatsData } from "../proto/compas_pb/generated/geometry_pb";
import { GaussianSplatsDataSchema } from "../proto/compas_pb/generated/geometry_pb";

/** The fields GaussianSplats are built from. */
export type GaussianSplatsInit = MessageInitShape<
  typeof GaussianSplatsDataSchema
>;

/**
 * Gaussian splats, carried as flat arrays without loss.
 *
 * Each splat has a position, a scale along each of its local axes, an orientation
 * as a unit quaternion (w, x, y, z), an opacity between 0 and 1, and the spherical
 * harmonic coefficients of its color, with r, g, b innermost. For the compact,
 * lossy SPZ form, see {@link SpzSplats}.
 */
export class GaussianSplats {
  public readonly data: GaussianSplatsData;

  constructor(init: GaussianSplatsInit) {
    const splatsData = create(GaussianSplatsDataSchema, init);
    const count = splatsData.positions.length / 3;
    const coefficients = (splatsData.degree + 1) ** 2;
    const expected: [string, number, number][] = [
      ["scales", splatsData.scales.length, 3 * count],
      ["rotations", splatsData.rotations.length, 4 * count],
      ["opacities", splatsData.opacities.length, count],
      ["sh", splatsData.sh.length, 3 * coefficients * count],
    ];

    if (!Number.isInteger(count)) {
      throw new Error(
        "Invalid GaussianSplatsData: positions must have 3 values per splat.",
      );
    }
    if (splatsData.degree > 4) {
      throw new Error(
        "Invalid GaussianSplatsData: degree must be between 0 and 4.",
      );
    }
    for (const [name, actual, length] of expected) {
      if (actual !== length) {
        throw new Error(
          `Invalid GaussianSplatsData: ${name} has ${actual} values, expected ${length} for ${count} splats.`,
        );
      }
    }
    this.data = splatsData;
  }

  get bytes(): Uint8Array {
    return gaussianSplatsToBytes(this);
  }

  /** Reads GaussianSplats from the bytes of their protobuf message. */
  static fromBytes(bytes: Uint8Array): GaussianSplats {
    return bytesToGaussianSplats(bytes);
  }

  get guid(): string {
    return this.data.guid;
  }

  get name(): string {
    return this.data.name;
  }

  /** The number of splats. */
  get count(): number {
    return this.data.positions.length / 3;
  }

  /** The degree of the spherical harmonics, between 0 and 4. */
  get degree(): number {
    return this.data.degree;
  }

  /** Whether the splats were trained with antialiasing, as in Mip-Splatting. */
  get antialiased(): boolean {
    return this.data.antialiased;
  }

  /** The centers of the splats, x, y, z per splat. */
  get positions(): number[] {
    return this.data.positions;
  }

  /** The standard deviations along the local axes, 3 per splat. */
  get scales(): number[] {
    return this.data.scales;
  }

  /** The orientations as unit quaternions w, x, y, z, 4 per splat. */
  get rotations(): number[] {
    return this.data.rotations;
  }

  /** The opacities, between 0 and 1, 1 per splat. */
  get opacities(): number[] {
    return this.data.opacities;
  }

  /** The spherical harmonic coefficients, (degree + 1)² per splat with r, g, b innermost. */
  get sh(): number[] {
    return this.data.sh;
  }
}

export function bytesToGaussianSplats(bytes: Uint8Array): GaussianSplats {
  return new GaussianSplats(fromBinary(GaussianSplatsDataSchema, bytes));
}

export function gaussianSplatsToBytes(splats: GaussianSplats): Uint8Array {
  return toBinary(GaussianSplatsDataSchema, splats.data);
}
