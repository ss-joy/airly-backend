const express = require("express");
const app = express();
const cors = require("cors");
// const cron = require("node-cron");

require("dotenv").config();
const PORT = process.env.PORT || 5000;

app.use(express.json());
app.use(cors());

const authRouter = require("./routes/authRouter.js");
const portfolio = require("./routes/portfolio.js");
const portfolioImages = require("./routes/portfolioImages.js");
const portfolioTags = require("./routes/portfolioTags.js");
const blog = require("./routes/blog.js");
const user = require("./routes/user.js");
const forgetPassword = require("./routes/forgetPassword.js");
const storage = require("./routes/storage.js");
const visitor = require("./routes/visiors.js");
const careers = require("./routes/careers.js");
const formBuilder = require("./routes/formBuilder.route.js");

/**
 * middlewares
 */
const { notFoundHandler } = require("./middleware/not-found.middleware.js");
const {
  handleErrors,
} = require("./middleware/global-error-handler.middleware.js");

app.use("/api", authRouter);
app.use("/api", portfolio);
app.use("/api", portfolioImages);
app.use("/api", portfolioTags);
app.use("/api", blog);
app.use("/api", user);
app.use("/api", forgetPassword);
app.use("/api", visitor);
app.use("/api", storage);
app.use("/api", careers);
app.use("/api", formBuilder);
app.use("*", notFoundHandler);
app.use(handleErrors);

// tasks
// const { deleteCvFilesAfterSomeInterval } = require('./tasks/index.js');

// cron.schedule('30 22  *  *  * ',deleteCvFilesAfterSomeInterval)

app.listen(PORT, () => console.log("Server running on port " + PORT));
