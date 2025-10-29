import { Router } from "express";
import pool from "../db/pool.js";

const indexRouter = Router();
const canSeeAD = (req, res, next) => {
    if (!req.user) {
        return next()
    }
    if (req.user.isMember) {
        res.locals.member = true;
    }
    if (req.user.isAdmin) {
        res.locals.admin = true;
    }
    next()
}
indexRouter.get("/", canSeeAD, async (req, res, next) => {
    try {
        const { rows } = await pool.query(`SELECT *, messages.id as message_id, users.username as author FROM messages LEFT JOIN users on messages.user_id = users.id`);
        res.render("index", { posts: rows });
    } catch (err) {
        return next(err)
    }
})

export default indexRouter;
