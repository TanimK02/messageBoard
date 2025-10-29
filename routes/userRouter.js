import { Router } from "express";
import pool from "../db/pool.js";
import { body, validationResult } from "express-validator";
import bcrypt from "bcryptjs";
import passport from "passport";
import dotenv from "dotenv"
dotenv.config()
const userRouter = Router();

function ensureGuest(req, res, next) {
    if (req.isAuthenticated()) {
        return res.redirect("/");
    }
    next();
}

userRouter.get("/sign-up", ensureGuest, (req, res) => {
    res.render("signUpForm");
});
userRouter.post("/sign-up", [
    body("firstName").notEmpty().withMessage("First name is required"),
    body("lastName").notEmpty().withMessage("Last name is required"),
    body("username").isLength({ min: 3 }).withMessage("Username must be at least 3 characters long"),
    body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters long")
], ensureGuest, async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        console.log(errors.array());
        return res.status(400).render("signUpForm", {
            errors: errors.array(),
            data: req.body
        });
    }
    try {
        const existingUser = await pool.query('SELECT id FROM users WHERE username = $1', [req.body.username]);
        if (existingUser.rows.length > 0) {
            return res.status(400).render("signUpForm", {
                errors: [{ path: "username", msg: "Username already taken" }],
                data: req.body
            });
        }
    } catch (err) {
        return next(err)
    }
    try {
        const password = await bcrypt.hash(req.body.password, 10);
        const results = await pool.query(`INSERT INTO users (first_name, last_name, username, password_hash)
    VALUES ($1, $2, $3, $4) RETURNING id, first_name, last_name, username`,
            [req.body.firstName, req.body.lastName, req.body.username, password]);
        const newUser = results.rows[0];
        req.login(newUser, (err) => {
            if (err) return next(err);
            res.redirect("/");
        })
    }
    catch (err) {
        return next(err);
    }




});

userRouter.get("/login", ensureGuest, (req, res) => {
    res.render("loginForm");
});

userRouter.post("/login", ensureGuest, passport.authenticate("local", {
    failureRedirect: "/users/sign-up",
    successRedirect: "/"
}));

userRouter.get("/logout", (req, res) => {
    req.logout((err) => {
        if (err) return next(err);
        res.redirect("/users/login")
    });

})

function ensureNotGuest(req, res, next) {
    if (!req.isAuthenticated()) {
        return res.redirect("/");
    }
    next();
}

userRouter.get("/privileges", ensureNotGuest, (req, res) => {
    res.render("privileges")
})

userRouter.post("/privileges", ensureNotGuest, [
    body("code").notEmpty().withMessage("Code can't be empty")
], async (req, res) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        console.log(errors.array());
        return res.status(400).render("privileges", {
            errors: errors.array(),
            data: req.body
        });
    }
    const member = process.env.MEMBER;
    const admin = process.env.ADMIN;
    const { code } = req.body;
    const userId = req.user.id;
    let authorization;
    if (code === member) {
        authorization = "is_member"
    } else if (code === admin) {
        authorization = "is_admin"
    } else {
        return res.render("privileges", { success: "Not A Code." })
    }
    if ((req.user.isAdmin && authorization === "is_admin") || (req.user.isMember && authorization === "is_member")) {
        return res.render("privileges", { success: "Already used code." })
    }
    try {
        await pool.query(`
            UPDATE users SET ${authorization} = TRUE where id=$1`,
            [userId]);
    }
    catch (err) {
        return next(err)
    }
    return res.render("privileges", { success: `Authorization Granted` })


});
export default userRouter;