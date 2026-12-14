import type { MessageInitShape } from "@bufbuild/protobuf";
import { create, fromBinary, toBinary } from "@bufbuild/protobuf";
import type { SpzData } from "../proto/compas_pb/generated/geometry_pb";
import { SpzDataSchema } from "../proto/compas_pb/generated/geometry_pb";

/** The fields SpzSplats are built from. */
export type SpzSplatsInit = MessageInitShape<typeof SpzDataSchema>;

/**
 * Gaussian splats as the bytes of an SPZ file (https://github.com/nianticlabs/spz).
 *
 * The bytes are passed on unchanged, so that renderers such as Spark or the
 * three.js SPZ loader can read them directly. SPZ is compact but lossy; for the
 * splats as exact arrays, see {@link GaussianSplats}.
 */
export class SpzSplats {
  public readonly data: SpzData;

  constructor(init: SpzSplatsInit) {
    const spzData = create(SpzDataSchema, init);

    if (spzData.data.length === 0) {
      throw new Error("Invalid SpzData: Missing required property data.");
    }
    this.data = spzData;
  }

  get bytes(): Uint8Array {
    return spzSplatsToBytes(this);
  }

  /** Reads SpzSplats from the bytes of their protobuf message. */
  static fromBytes(bytes: Uint8Array): SpzSplats {
    return bytesToSpzSplats(bytes);
  }

  get guid(): string {
    return this.data.guid;
  }

  get name(): string {
    return this.data.name;
  }

  /** The bytes of the SPZ file. */
  get spz(): Uint8Array {
    return this.data.data;
  }
}

export function bytesToSpzSplats(bytes: Uint8Array): SpzSplats {
  return new SpzSplats(fromBinary(SpzDataSchema, bytes));
}

export function spzSplatsToBytes(splats: SpzSplats): Uint8Array {
  return toBinary(SpzDataSchema, splats.data);
}
