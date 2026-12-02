process.env.HOSTNAME ??= "0.0.0.0";
process.env.PORT ??= "3947";

await import("../.next/standalone/server.js");
