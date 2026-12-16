// Sabse pehle .env ki values load kar rahe hain.
if (process.env.NODE_ENV !== "production")
  require("dotenv").config({ quiet: true });
const express = require("express");
const app = express();
const mongoose = require("mongoose");
const path = require("path");
const production = process.env.NODE_ENV === "production";
const port = process.env.PORT || 8080;

app.set("view engine", "ejs");
// Boilerplate layout ko sabhi pages me reuse karenge.
const ejsmate = require("ejs-mate");
app.engine("ejs", ejsmate);
app.set("views", path.join(__dirname, "views"));
app.use(
  require("helmet")({
    contentSecurityPolicy: {
      directives: { imgSrc: ["'self'", "https://res.cloudinary.com"] },
    },
  }),
);
// Hosting service bina session banaye database readiness check kar sakti hai.
app.get("/health", (req, res) => {
  const ready = mongoose.connection.readyState === 1;
  res.status(ready ? 200 : 503).json({ ready });
});
app.use(
  "/icons",
  express.static(path.join(__dirname, "node_modules/bootstrap-icons/font")),
);
app.use(
  "/grid",
  express.static(path.join(__dirname, "node_modules/bootstrap/dist/css")),
);
app.use(
  "/fonts",
  express.static(
    path.join(
      __dirname,
      "node_modules/@fontsource-variable/plus-jakarta-sans/files",
    ),
  ),
);
app.use(express.static(path.join(__dirname, "public")));
app.use(express.urlencoded({ extended: true }));
// HTML form se PUT aur DELETE request bhejne ke liye.
const methodOverride = require("method-override");
app.use(methodOverride("_method"));
const cookieParser = require("cookie-parser");
app.use(cookieParser());

const session = require("express-session");
const MongoStore = require("connect-mongo").default;
const flash = require("connect-flash");
const passport = require("passport");
const LocalStrategy = require("passport-local");
const User = require("./models/user.js");
const ratingRouter = require("./routes/rating.js");
const postRouter = require("./routes/post.js");
const userRouter = require("./routes/user.js");
const ExpressError = require("./extrainfo/ExpressError");
// Database connect hone ke baad usi connection se session store banega.
async function main(db_url) {
  if (production && !process.env.SECRET) throw Error("Set SECRET");
  await mongoose.connect(db_url);
  console.log("Connected to MongoDB");
  // Browser me session ID rahegi aur session ki information MongoDB me.
  const secret =
    process.env.SECRET || require("crypto").randomBytes(32).toString("hex");
  const { createWebCryptoAdapter } = require("connect-mongo");
  const store = MongoStore.create({
    client: mongoose.connection.getClient(),
    dbName: mongoose.connection.name,
    cryptoAdapter: createWebCryptoAdapter({ secret }),
    touchAfter: 24 * 3600,
  });
  store.on("error", (err) => console.error("MongoDB session error", err));
  if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
  const sessionOptions = {
    store,
    secret,
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 7 * 24 * 60 * 60 * 1000,
      httpOnly: true,
      sameSite: "lax",
      secure: production,
    },
  };
  app.locals.session = session(sessionOptions);
  app.use(app.locals.session);
  app.use(flash());

  // Passport session ki help se user ko baar baar login nahi karna padega.
  app.use(passport.initialize());
  app.use(passport.session());
  passport.use(
    new LocalStrategy({ usernameField: "email" }, User.authenticate()),
  );
  // Password reset ke baad version badal jaata hai aur purane sessions expire ho jaate hain.
  passport.serializeUser((user, done) =>
    done(null, { id: user.id, version: user.version }),
  );
  passport.deserializeUser(async (key, done) => {
    try {
      const user = key.id ? await User.findById(key.id) : null;
      done(null, user?.verified && user.version === key.version ? user : false);
    } catch (err) {
      done(err);
    }
  });
  // Report missing settings without logging keys, addresses or verification codes.
  const providers = ["BREVO_API_KEY", "RESEND_API_KEY", "SMTP_URL"];
  for (const key of ["MAIL_FROM", ...providers]) {
    if (process.env[key]) process.env[key] = process.env[key].trim();
  }
  const provider = providers.find((key) => process.env[key]);
  app.locals.localDemo = !!app.locals.demo && !provider;
  if (production) {
    console.log("OTP settings", provider || "missing provider",
      process.env.MAIL_FROM ? "sender set" : "missing MAIL_FROM");
  }
  // res.locals se har EJS file ko logged-in user aur flash messages milenge.
  app.use((req, res, next) => {
    res.locals.success = req.flash("success");
    res.locals.error = req.flash("error");
    res.locals.curruser = req.user;
    res.locals.uid = req.user?.id;
    res.locals.kinds = require("./extrainfo/categories");
    res.locals.options = require("./extrainfo/options");
    if (!["GET", "HEAD"].includes(req.method)) {
      const origin = req.get("origin");
      if (
        req.get("sec-fetch-site") !== "same-origin" &&
        origin !== req.protocol + "://" + req.get("host")
      )
        return next(new ExpressError(403, "Invalid origin"));
    }
    next();
  });
  app.use(require("./routes/community"));
  // Ratings ka router parent post ki ID use karta hai.
  app.use("/posts/:id/ratings", ratingRouter);
  app.use("/", userRouter);
  app.use("/posts", postRouter);
  app.get("/api/posts", require("./controllers/feed"));
  app.get("/", (req, res) => res.redirect("/posts"));
  // Jab koi route match nahi hua toh 404 error handler ko bhej denge.
  app.all("/*splat", (req, res, next) =>
    next(new ExpressError(404, "Page not found")),
  );
  app.use((err, req, res, next) => {
    if (res.headersSent) return next(err);
    let status = err.statusCode || err.status || 500;
    if (err.name === "MulterError" || err.code === 11000) status = 400;
    if (err.name === "VersionError") {
      status = 409;
      err.message = "This post changed. Refresh and try again.";
    }
    if (status === 500) console.error(err.name);
    const message =
      status === 500
        ? "Something went wrong"
        : err.code === 11000
          ? "Email already registered"
          : err.message;
    res
      .status(status)
      .render("error", { message, curruser: req.user, success: [], error: [] });
  });
}

// .env me Atlas URL nahi hai toh local demo database se start karenge.
async function start() {
  let db_url = process.env.ATLASDB_URL;
  let local;
  if (!db_url) {
    if (production) throw Error("Set ATLASDB_URL");
    local = await require("./initialise/local")();
    db_url = local.getUri("campusconnect");
  }
  app.locals.demo = !!local;
  await main(db_url);
  if (local) {
    await require("./initialise/index")();
    await User.updateOne(
      { email: "demo@example.com", admin: true },
      { $set: { verified: true } },
    );
  }
  const server = app.listen(port, local ? "127.0.0.1" : "0.0.0.0", () =>
    console.log("CampusConnect listening on port", port),
  );
  require("./extrainfo/live")(app, server);
  if (production && process.env.BREVO_API_KEY) {
    void require("./extrainfo/brevo").checkAccess();
  }
  async function stop() {
    // Socket.IO closes its HTTP server after pending responses finish.
    await app.locals.io.close();
    await mongoose.disconnect();
    await local?.stop();
    process.exit();
  }
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
}
if (require.main === module)
  start().catch((err) => {
    console.error(
      "Startup failed:",
      err.name,
      err.message.startsWith("Set ")
        ? err.message
        : "Check database settings and network access.",
    );
    process.exit(1);
  });
module.exports = { app, main };
