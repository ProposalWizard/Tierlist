/**
 * Where each point of a body is, kept as small whole numbers (fractions of the step they are rounded to) instead of being spread over the
 * full 16 bits: the same shape, packed about a quarter smaller. Her skeleton's rest and `quant` (what turns a number back into metres) grow by the same.
 */
export function snugPositions(doc, ex, k) {
  const root = doc.getRoot(), body = root.listNodes().find((n) => n.getName() === "Body"), pos = body.getMesh().listPrimitives()[0].getAttribute("POSITION"), a = pos.getArray();
  if (!(a instanceof Int16Array)) throw new Error("positions are not 16-bit whole numbers");
  pos.setArray(Int16Array.from(a, (v) => Math.round(v / k)));
  const ibm = body.getSkin().getInverseBindMatrices(), M = Float32Array.from(ibm.getArray());
  for (let i = 0; i < M.length; i += 16) for (let j = 0; j < 12; j++) M[i + j] *= k;
  ibm.setArray(M); ex.quant.scale *= k;
}
