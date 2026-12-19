import type { Typed, TypeName } from "@evolu/common"
import type { EmptyObject } from "type-fest"

/** A shape every field of which may be left out takes no argument. */
type ErrorFactory<
  TType extends TypeName,
  TShape extends object,
> = EmptyObject extends TShape
  ? () => Typed<TType>
  : (shape: TShape) => Typed<TType> & TShape

/**
 * Creates a typed error factory with an optional payload shape.
 *
 * Example:
 * const createRpcResponseTimeoutError = defineError("RpcResponseTimeoutError")<{
 * 	method: string;
 * }>();
 *
 * const error = createRpcResponseTimeoutError({ method: "ping" });
 * // { type: "RpcResponseTimeoutError", method: "ping" }
 */
export const defineError =
  <TType extends TypeName>(type: TType) =>
  <TShape extends object = EmptyObject>() =>
    ((shape?: TShape) => ({
      type,
      ...(shape ?? {}),
    })) as ErrorFactory<TType, TShape>
