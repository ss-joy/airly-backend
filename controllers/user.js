const prisma = require("../lib/prisma");

/** User as sent to the frontend, without the password hash and reset token. */
const toUserResponse = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  registered: user.registered,
  last_login: user.lastLogin,
});

exports.toUserResponse = toUserResponse;

exports.getUsers = async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      orderBy: { registered: "desc" },
    });
    return res.status(200).json({ users: users.map(toUserResponse) });
  } catch (err) {
    return res.status(500).json({ error: "Error fetching user" });
  }
};

exports.promoteToAdmin = async (req, res) => {
  const { userId, newRole } = req.body;

  try {
    await prisma.user.update({
      where: { id: userId },
      data: { role: newRole },
    });
    return res.status(200).json({ message: "Promoted Successfully" });
  } catch (err) {
    if (err.code === "P2025") {
      return res.status(404).json({ error: "User not found" });
    }
    return res.status(400).json({ error: "Error updating user role" });
  }
};

exports.deleteUserById = async (req, res) => {
  try {
    const { userId } = req.body.userId;
    await prisma.user.delete({ where: { id: userId } });
    return res.status(200).send({ message: "User deleted!" });
  } catch (err) {
    // Already deleted
    if (err.code === "P2025") {
      return res.status(200).send({ message: "User deleted!" });
    }
    return res.status(400).send({ message: err });
  }
};
