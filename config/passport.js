import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import bcrypt from "bcrypt";
import pool from "../db/pool.js";

passport.use(new LocalStrategy(
    async (username, password, done) => {
        try {
            const res = await pool.query('SELECT id, username, password_hash FROM users WHERE username = $1', [username]);
            if (res.rows.length === 0) {
                console.log("No user found");
                return done(null, false);
            }
            const user = res.rows[0];
            const match = await bcrypt.compare(password, user.password_hash);
            if (!match) {
                return done(null, false);
            }
            console.log("User authenticated");
            return done(null, { id: user.id, username: user.username });
        } catch (err) {
            return done(err);
        }
    }
));

passport.serializeUser((user, done) => {
    done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
    try {
        const res = await pool.query('SELECT id, username, is_member, is_admin FROM users WHERE id = $1', [id]);
        if (res.rows.length === 0) {
            return done(new Error('User not found'));
        }
        const user = res.rows[0];
        done(null, { id: user.id, username: user.username, isMember: user.is_member, isAdmin: user.is_admin });
    } catch (err) {
        done(err);
    }
});