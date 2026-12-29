import helmet from "helmet";
const production = process.env.NODE_ENV === "production";
const google = "https://accounts.google.com";
export const securityHeaders = helmet({
  crossOriginOpenerPolicy: { policy: "same-origin-allow-popups" },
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
      scriptSrc: ["'self'", google],
      frameSrc: [google],
      connectSrc: ["'self'", google],
      imgSrc: [
        "'self'",
        "data:",
        "blob:",
        "https://tile.openstreetmap.org",
        google,
      ],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      styleSrc: [
        "'self'",
        "'unsafe-inline'",
        "https://fonts.googleapis.com",
        google,
      ],
      upgradeInsecureRequests: production ? [] : null,
    },
  },
});
