import express from "express";
import cors from "cors";
import { configDotenv } from "dotenv";

import actorsRoutes from "./routes/actorsRoutes.js"
import moviesRoutes from "./routes/moviesRoutes.js"
import { generalLogger } from "./middlewares/generalMiddlewares.js";

configDotenv()
const PORT = process.env.PORT || 3000;

const app = express();
app.use(cors());
app.use(express.json());

app.use(generalLogger)


app.use("/actors", actorsRoutes)
app.use("/movies", moviesRoutes)



app.listen(PORT, (err) => {
    if (err) {
        console.error(err);
    } else {
        console.log(`all good on http://localhost:${PORT}`);
    }
})