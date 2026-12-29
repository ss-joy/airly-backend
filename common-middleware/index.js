const jwt = require("jsonwebtoken");

const multer = require("multer");
const shortid = require("shortid");
const path = require("path");
const prisma = require('../lib/prisma');
const { getVisitorIp } = require('../controllers/visitors');
// const multer = require("multer");
// const shortid = require("shortid");
// const path = require("path");
//const multerS3 = require("multer-s3");
//const aws = require("aws-sdk");

// const cloudinary = require("cloudinary").v2;
// const cloudinaryStorage = require("cloudinary-multer");

// const storage = multer.diskStorage({
//   destination: function (req, file, cb) {
//     cb(null, path.join(path.dirname(__dirname), "uploads"));
//   },
//   filename: function (req, file, cb) {
//     cb(null, shortid.generate() + "-" + file.originalname);
//   },
// });



// cloudinary

// const storage = cloudinaryStorage({
//   cloudinary: cloudinary,
// });
// exports.upload = multer({
//   storage: storage,
// });




// amazon s3

//const accessKeyId = process.env.accessKeyId;
//const secretAccessKey = process.env.secretAccessKey;

/*const s3 = new aws.S3({
  accessKeyId,
  secretAccessKey,
});*/

/*
exports.uploadS3 = multer({
  storage: multerS3({
    s3: s3,
    bucket: "flipkart-clone-app",
    acl: "public-read",
    metadata: function (req, file, cb) {
      cb(null, { fieldName: file.fieldname });
    },
    key: function (req, file, cb) {
      cb(null, shortid.generate() + "-" + file.originalname);
    },
  }),
});
*/

// real
// exports.upload = multer({ storage });


const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(path.dirname(__dirname), "uploads"));
  },
  filename: function (req, file, cb) {
    cb(null, shortid.generate() + "-" + file.originalname);
  },
});

exports.upload = multer({ storage: storage });

exports.requireSignin = (req, res, next) => {
    if (req.headers.authorization) {
      const token = req.headers.authorization.split(" ")[1];
      const verified = jwt.verify(token, process.env.JWT_SECRET);
      req.user = verified;
    } else {
      return res.status(400).json({ message: "Authorization required" });
    }
    next();
  };


exports.adminMiddleware = (req, res, next) => {
  if (req.user.role !== "admin") {
    if (req.user.role !== "superAdmin") {
      return res.status(403).json({ message: "Admin access denied" });
    }
  }
  next();
};

exports.superAdminMiddleware = (req, res, next) => {
  if (req.user.role !== "superAdmin") {
    return res.status(403).json({ message: "Super Admin access denied" });
  }
  next();
};

exports.setVisitors = async (req, res, next) => {
  try {
    const ipAddress = getVisitorIp(req);
    const visitor = await prisma.visitor.findFirst({ where: { ipAddress } });

    if (!visitor) {
      await prisma.visitor.create({
        data: { ipAddress, userAgent: req.headers['user-agent'] ?? null },
      });
    }
  } catch (err) {
    // Counting visitors must never block the page
    console.error('Error logging visitor data:', err);
  }
  next();
};
