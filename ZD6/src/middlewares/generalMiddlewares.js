


const generalLogger = async (req,res,next) => {
    console.log(`[movie-server] [${new Date().toLocaleString()}] ${req.method} ${req.originalUrl}`);
    next();
}


export { generalLogger}