const mongoose = require("mongoose");
const env = require("./env");

const connectDb = () => mongoose.connect(env.mongoUri);

module.exports = connectDb;
