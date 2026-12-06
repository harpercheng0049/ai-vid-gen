// Node worker/tests are trusted server processes. Keep Next's compile-time
// server-only guard intact while loading these modules outside React RSC.
export async function resolve(specifier, context, nextResolve) {
  if (specifier === "server-only") return { url: "data:text/javascript,export {};", shortCircuit: true };
  return nextResolve(specifier, context);
}
