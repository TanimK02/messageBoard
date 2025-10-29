import { Client } from 'pg';
import fs from "fs";
const sql = fs.readFileSync("./db/schema.sql", "utf-8");
import dotenv from "dotenv"
dotenv.config()

async function main() {
    console.log("seeding");
    const client = new Client({
        connectionString: process.env.DB
    })
    await client.connect()
    await client.query(sql)
    await client.end()
    console.log("end")
}

main();