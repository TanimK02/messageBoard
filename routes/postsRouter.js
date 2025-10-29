import { Router } from "express";
import pool from "../db/pool.js";
import { body, validationResult } from "express-validator";


// CREATE TABLE messages (
//     id SERIAL PRIMARY KEY,
//     user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
//     title VARCHAR(200) NOT NULL,
//     body TEXT NOT NULL,
//     created_at TIMESTAMPTZ NOT NULL DEFAULT now()
// );


const postsRouter = Router();

postsRouter.get("/create", (req, res) => {
    res.render("createPostForm");
});

postsRouter.post("/create", [
    body("content").notEmpty().withMessage("Content can't be empty")
], async (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        console.log(errors.array());
        return res.status(400).render("createPostForm", {
            errors: errors.array(),
            data: req.body
        });
    }
    const { content } = req.body;
    const authorId = req.user.id;

    try {
        await pool.query(`
            INSERT INTO messages (user_id, body) VALUES ($1, $2)`,
            [authorId, content])
    }
    catch (err) {
        return next(err)
    }
    res.redirect("/");


});

function isAdmin(req, res, next) {
    if (req.user && req.user.isAdmin) {
        return next()
    }
    return res.redirect("/")
}

postsRouter.get("/deletePost/:id", isAdmin, async (req, res, next) => {
    const { id } = req.params;
    try {
        await pool.query("DELETE FROM messages WHERE id = $1", [id])
    }
    catch (err) {
        return next(err)
    }
    res.redirect("/");
})

export default postsRouter;