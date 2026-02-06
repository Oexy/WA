import express from "express";
import { body, matchedData, oneOf, param, query } from "express-validator";
import { ObjectId } from "mongodb";
import { validateResultsMiddleware } from "../middlewares/validateResultsMiddlewares.js";

import { connectToDatabase } from "../db.js";

let db = await connectToDatabase();

const router = express.Router();

// data gen
router.put("/", async (req, res) => {
    let actorsCollection = db.collection("actors");
    try {
        await actorsCollection.drop();
        let result = await actorsCollection.insertMany(req.body);
        res.status(200).json({ insertedCount: result.insertedCount });
    } catch (e) {
        res.status(400).json({ message: e.message });
    }
});

// vraća listu glumaca u JSON formatu
router.get(
    "/",
    [
        // NAPISALI STE PARAMETAR ALI PRETPOSTAVLJAM DA STE MISLILI QUERY, BUDUCI DA VEC IMAMO ':id"
        query("name").optional({ values: "falsy" }).trim().isString().withMessage("query \'name\' mora biti string"),
        validateResultsMiddleware,
    ],
    async (req, res) => {
        let actorsCollection = db.collection("actors");
        try {
            let { name: actorName } = matchedData(req, { includeOptionals: true });

            let filter = {};
            filter = actorName ? { name: actorName } : {};

            let actors = await actorsCollection.find(filter).toArray();
            res.status(200).json(actors);
        } catch (e) {
            res.status(400).json({ message: e.message });
        }
    },
);

// vraća podatke o glumcu s određenim id -om
router.get("/:id", [param("id").isAlphanumeric().escape(), validateResultsMiddleware], async (req, res) => {
    let actorsCollection = db.collection("actors");
    try {
        let actor = await actorsCollection.findOne({ _id: new ObjectId(req.params.id) });
        if (!actor) {
            return res.status(404).json({ message: "no actor with that id" });
        }
        return res.status(200).json(actor);
    } catch (e) {
        res.status(400).json({ message: e.message });
    }
});

// dodaje novog glumca u listu glumaca
router.post(
    "/",
    [
        body("name").notEmpty().withMessage("no \'name\' key").escape(),
        body("birthYear").notEmpty().withMessage("no \'birthYear\' key").escape(),
        validateResultsMiddleware,
    ],
    async (req, res) => {
        let actorsCollection = db.collection("actors");
        try {
            /*
            let { name, birthYear } = matchedData(req);
            let result = await actorsCollection.insertOne({ name: name, birthYear: birthYear });
            */

            let actor = req.body;
            
            let movies = []

            let result;
            if (!actor.movies) {
                actor.movies = [];
                result = await actorsCollection.insertOne(actor);
            } else {
                for (let i = 0; i < actor.movies.length; i++) {
                    console.log(actor.movies[i]);
                    movies.push(new ObjectId(actor.movies[i]));
                }
                actor.movies = movies;
                result = await actorsCollection.insertOne(actor);
            }

            res.status(200).json({ insertedId: result.insertedId });
        } catch (e) {
            res.status(400).json({ message: e.message });
        }
    },
);

// ažurira podatke o glumcu s određenim id -om
router.patch(
    "/:id",
    [
        oneOf([body("name").exists(), body("birthYear").exists()], {
            message: "Treba poslati barem name ili birthYear ili oboje",
        }),
        body("name").optional().escape(),
        body("birthYear").optional().escape(),
        validateResultsMiddleware,
    ],
    async (req, res) => {
        let actorsCollection = db.collection("actors");
        try {
        } catch (e) {
            res.status(400).json({ message: e.message });
        }
    },
);

export default router;
