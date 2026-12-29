import helmet from "helmet";
const production = process.env.NODE_ENV === "production";
export const securityHeaders = helmet({
  referrerPolicy: { policy: "strict-origin-when-cross-origin" },
  strictTransportSecurity: production
    ? { maxAge: 31536000, includeSubDomains: false }
    : false,
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      objectSrc: ["'none'"],
      frameAncestors: ["'none'"],
      formAction: ["'self'"],
      scriptSrc: ["'self'"],
      frameSrc: ["'none'"],
      connectSrc: ["'self'"],
      imgSrc: ["'self'", "data:", "blob:", "https://tile.openstreetmap.org"],
      fontSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      upgradeInsecureRequests: production ? [] : null,
    },
  },
});
