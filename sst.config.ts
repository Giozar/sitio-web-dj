/// <reference path="./.sst/platform/config.d.ts" />

export default $config({
  app(input) {
    return {
      name: "sitio-web-dj",
      removal: input?.stage === "production" ? "retain" : "remove",
      protect: ["production"].includes(input?.stage),
      home: "aws",
      providers: {
        aws: { region: "us-east-2" },
      },
    };
  },
  async run() {
    new sst.aws.StaticSite("MyWeb", {
      build: {
        command: "pnpm build",
        output: "dist",
      },
      domain: "sst-static.jhontrix.com",
    });
  },
});
