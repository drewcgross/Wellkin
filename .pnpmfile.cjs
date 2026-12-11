// dependency-cruiser needs the TypeScript compiler API, which TypeScript 7.0 lacks.
// Give it TypeScript 6 as a private dependency; the repo itself compiles with TS 7.
// Remove this hook once TypeScript 7.1 is GA (dependency-cruiser supports >=7.1).
// Picked over pinning the whole repo to TS 6 or running TS 7.1 pre-releases.
module.exports = {
  hooks: {
    readPackage(pkg) {
      if (pkg.name === "dependency-cruiser") {
        if (pkg.peerDependencies) delete pkg.peerDependencies.typescript;
        if (pkg.peerDependenciesMeta) delete pkg.peerDependenciesMeta.typescript;
        pkg.dependencies = {
          ...pkg.dependencies,
          typescript: "npm:@typescript/typescript6@6.0.2",
        };
      }
      return pkg;
    },
  },
};
