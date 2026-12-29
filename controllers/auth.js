const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const validator = require("validator");
const prisma = require("../lib/prisma");
const { toUserResponse } = require("./user");

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).send({
        message: "Please provide both email and password.",
      });
    }

    if (!validator.isEmail(email)) {
      return res.status(400).send({
        message: "Invalid email format.",
      });
    }

    const user = await prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
    const isMatch =
      user && (await bcrypt.compare(String(password), user.password));

    if (!isMatch) {
      return res.status(400).send({
        message: "Email or password is incorrect.",
      });
    }

    const token = jwt.sign(
      { email: user.email, userId: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: "1d" }
    );

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    });

    // last_login in the response is the previous login
    return res.status(200).send({
      message: "Logged in!",
      token,
      user: toUserResponse(user),
    });
  } catch (err) {
    console.error(err);
    return res.status(500).send({
      message: "Internal server error.",
    });
  }
};

exports.signUp = async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).send({
        message: "Please provide your name, email, and password.",
      });
    }

    if (!validator.isEmail(email)) {
      return res.status(400).send({
        message: "Invalid email format.",
      });
    }

    await prisma.user.create({
      data: {
        name,
        email: email.toLowerCase(),
        password: await bcrypt.hash(password, 10),
        lastLogin: new Date(),
      },
    });

    return res.status(201).send({
      message: "Registered!",
    });
  } catch (err) {
    if (err.code === "P2002") {
      return res.status(400).send({
        message: "This email is already in use!",
      });
    }
    console.error(err);
    return res.status(500).send({
      message: "Internal server error.",
    });
  }
};

exports.updateUser = async (req, res) => {
  const { id, name } = req.body;

  try {
    const user = await prisma.user.update({ where: { id }, data: { name } });
    return res.status(200).send({ user: toUserResponse(user) });
  } catch (err) {
    if (err.code === "P2025") {
      return res.status(404).send({ message: "User not found" });
    }
    return res.status(400).send({ message: err });
  }
};

exports.updatePassword = async (req, res) => {
  const { id, oldPassword, newPassword } = req.body;

  try {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) {
      return res.status(404).send({ message: "User not found" });
    }

    if (!(await bcrypt.compare(String(oldPassword), user.password))) {
      return res.status(400).send({
        message: "Old Password is incorrect!!!",
      });
    }

    await prisma.user.update({
      where: { id },
      data: { password: await bcrypt.hash(newPassword, 10) },
    });

    return res.status(200).send({
      message: "Password update successfully",
    });
  } catch (err) {
    return res.status(400).send({ message: err });
  }
};

exports.logout = (req, res) => {
  // res.clearCookie("token");
  res.status(200).json({
    message: "Signout successfully...!",
  });
};
