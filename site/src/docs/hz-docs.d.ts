/// <reference types="vite/client" />

/** Served by the docsData() plugin in site/vite.config.ts from scripts/docs-data.ts, rebuilt on every dev start and build. */
declare module "virtual:hz-docs" {
  const data: import("../../../scripts/docs-data").DocsData;
  export default data;
}
