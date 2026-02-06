import express from "express";
import { body, matchedData, oneOf, param, query } from "express-validator";
import { ObjectId } from "mongodb";
import { connectToDatabase } from "../db.js";
import { validateResultsMiddleware } from "../middlewares/validateResultsMiddlewares.js";

let db = await connectToDatabase();

const router = express.Router();

// data gen
router.put("/", async (req, res) => {
    let moviesCollection = db.collection("movies");
    try {
        await moviesCollection.drop();
        let result = await moviesCollection.insertMany(req.body);
        res.status(200).json({ insertedCount: result.insertedCount });
    } catch (e) {
        res.status(400).json({ message: e.message });
    }
});

// vraća listu filmova u JSON formatu
router.get(
    "/",
    [
        query("min_year").optional({ values: "falsy" }).escape().isInt().withMessage("min_year nije int"),
        query("max_year").optional({ values: "falsy" }).escape().isInt().withMessage("min_year nije int"),
        query("min_year")
            .optional({ values: "falsy" })
            .escape()
            .custom((value, { req }) => {
                if (!req.query.max_year) {
                    return true;
                } else {
                    let maxYear = Number(req.query.max_year);
                    let minYear = Number(value);
                    if (maxYear < minYear) {
                        return false;
                    } else {
                        return true;
                    }
                }
            })
            .withMessage("min_year mora biti manji ili jednak max_year"),
        query("max_year")
            .optional({ values: "falsy" })
            .escape()
            .custom((value, { req }) => {
                if (!req.query.min_year) {
                    return true;
                } else {
                    let minYear = Number(req.query.min_year);
                    let maxYear = Number(value);
                    if (maxYear < minYear) {
                        return false;
                    } else {
                        return true;
                    }
                }
            })
            .withMessage("max_year mora biti veci ili jednak min_year"),
        validateResultsMiddleware,
    ],
    async (req, res) => {
        let moviesCollection = db.collection("movies");
        try {
            let movies = [];
            if (!req.query.max_year && !req.query.min_year) {
                movies = await moviesCollection.find({}).toArray();
            } else if (!req.query.max_year && req.query.min_year) {
                movies = await moviesCollection
                    .aggregate([{ $match: { year: { $gte: Number(req.query.min_year) } } }])
                    .toArray();
            } else if (req.query.max_year && !req.query.min_year) {
                movies = await moviesCollection
                    .aggregate([{ $match: { year: { $lte: Number(req.query.max_year) } } }])
                    .toArray();
            } else if (req.query.max_year && req.query.min_year) {
                movies = await moviesCollection
                    .aggregate([
                        { $match: { year: { $lte: Number(req.query.max_year), $gte: Number(req.query.min_year) } } },
                    ])
                    .toArray();
            }

            if (movies.length > 0) {
                return res.status(200).json(movies);
            } else {
                return res.status(404).json({ message: "no movies found" });
            }
        } catch (e) {
            res.status(400).json({ message: e.message });
        }
    },
);

// vraća podatke o filmu s određenim id -om
router.get("/:id", [param("id").trim().isAlphanumeric().escape(), validateResultsMiddleware], async (req, res) => {
    let moviesCollection = db.collection("movies");
    try {
        let movie = await moviesCollection.findOne({ _id: new ObjectId(req.params.id) });
        if (!movie) {
            return res.status(404).json({ message: "no movie with that id" });
        }
        return res.status(200).json(movie);
    } catch (e) {
        res.status(400).json({ message: e.message });
    }
});

// dodaje novi film u listu filmova (in-memory)
router.post(
    "/",
    [
        body("title").notEmpty().withMessage("fali title key is missing").escape(),
        body("year").notEmpty().withMessage("fali year key is missing").escape(),
        body("genre").notEmpty().withMessage("fali genre key is missing").escape(),
        body("director").notEmpty().withMessage("fali director key is missing").escape(),
        validateResultsMiddleware,
    ],
    async (req, res) => {
        let moviesCollection = db.collection("movies");

        let movieTitle = req.body.title;
        let movieYear = Number(req.body.year);
        let movieGenre = req.body.genre;
        let movieDirector = req.body.director;

        try {
            let result = await moviesCollection.insertOne({
                title: movieTitle,
                year: movieYear,
                genre: movieGenre,
                director: movieDirector,
            });

            res.status(200).json({ insertedId: result.insertedId });
        } catch (e) {
            res.status(400).json({ message: e.message });
        }
    },
);

// ažurira podatke o filmu s određenim id -om
router.patch(
    "/:id",
    [
        oneOf(
            [body("title").notEmpty(), body("year").notEmpty(), body("genre").notEmpty(), body("director").notEmpty()],
            { message: "barem jedan key [title,year,genre,director]" },
        ),
        body("title").optional({ values: "falsy" }).escape(),
        body("year").optional({ values: "falsy" }).escape(),
        body("genre").optional({ values: "falsy" }).escape(),
        body("director").optional({ values: "falsy" }).escape(),
        param("id").trim().isAlphanumeric().escape(),
        validateResultsMiddleware,
    ],
    async (req, res) => {
        let moviesCollection = db.collection("movies");
        try {
            let { title: movieTitle, year: movieYear, genre: movieGenre, director: movieDirector } = matchedData(req);

            let movie = { $set: {} };

            if (movieTitle) movie.$set.title = movieTitle;
            if (movieYear) movie.$set.year = Number(movieYear);
            if (movieGenre) movie.$set.genre = movieGenre;
            if (movieDirector) movie.$set.director = movieDirector;

            const result = await moviesCollection.updateOne({ _id: new ObjectId(req.params.id) }, movie);

            res.status(200).json({ modifiedCount: result.modifiedCount });
        } catch (e) {
            res.status(400).json({ message: e.message });
        }
    },
);

export default router;
