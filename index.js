import express from "express";
import session from "express-session";
import passport from "passport";
import path from "path";
import { fileURLToPath } from "url";
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
import userRouter from "./routes/userRouter.js";
import "./config/passport.js"
import connectPgSimple from "connect-pg-simple";
import pool from "./db/pool.js";
import indexRouter from "./routes/indexRouter.js";
import postsRouter from "./routes/postsRouter.js";

const app = express();
app.set("views", path.join(__dirname, "views"));
app.set("view engine", "ejs");
const assetsPath = path.join(__dirname, "public");
app.use(express.static(assetsPath));
app.use(express.urlencoded({ extended: true }));

const PgSession = connectPgSimple(session);

app.use(session({
    secret: process.env.SECRET,
    resave: false,
    saveUninitialized: false,
    store: new PgSession({
        pool: pool,
    }),
    cookie: { maxAge: 30 * 24 * 60 * 60 * 1000 }
}));

app.use(passport.initialize());
app.use(passport.session());

const attachUser = (req, res, next) => {
    if (req.isAuthenticated()) {
        res.locals.user = req.user;
    }
    else {
        res.locals.user = null;
    }
    next()
}

const isMember = (req, res, next) => {
    if (!req.user) {
        return res.redirect("/users/login")
    }
    if (req.user.isMember) {
        return next();
    }
    res.redirect("/");
}

app.use("/users", userRouter);
app.use("/", attachUser, indexRouter)
app.use("/posts", isMember, postsRouter)
app.use((err, req, res, next) => {
    console.error(err);
    res.status(500).render('500');
})
app.keepAliveTimeout = 61 * 1000;
app.headersTimeout = 65 * 1000;
app.listen(10000, '0.0.0.0', () => {
    console.log("Server is running on http://localhost:10000/users/sign-up");
});