const prisma = require('../lib/prisma');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const bcrypt = require('bcryptjs');

const createTestTransporter = require('../config/createTestTransporter.js');

function generateResetToken(email) {
  const secretKey = process.env.JWT_SECRET;
  const payload = {
    email: email,
  };
  const expiresIn = '1h';
  const resetToken = jwt.sign(payload, secretKey, { expiresIn });
  return resetToken;
}

async function sendResetEmail(email, token) {
  // const transporter = nodemailer.createTransport({
  //   service: 'gmail',
  //   host: 'smtp.gmail.com',
  //   port: 465,
  //   secure: true,
  //   auth: {
  //     user: process.env.EMAIL,
  //     pass: process.env.EMAIL_PASS,
  //   },
  // });

  const transporter = await createTestTransporter();

  const mailOptions = {
    // Use a real sender email address here for password reset emails to work
    from: 'your-email@example.com',
    to: email,
    subject: 'Password Reset',
    html:
    '<p>Please click on the following link to verify your email address:</p>' +
    'http://localhost:3000/user/resetPassword?token=' + token,
  };

  transporter.sendMail(mailOptions, (error, info) => {
    if (error) {
      console.error('Error sending email:', error);
    } 
    else {
      console.log('Email sent:', info.response);
      console.log('Test email sent: Preview URL: ' + nodemailer.getTestMessageUrl(info));
    }
  });
}


exports.forgetPassword = async (req, res) => {
  try {
    const email = req.body.email;

    if (!email) {
      return res.status(400).send({
        message: 'Please provide your email address.',
      });
    }

    const user = await prisma.user.findUnique({
      where: { email: String(email).toLowerCase() },
    });
    if (!user) {
      return res.status(400).json({ message: 'No account found with this email' });
    }

    const resetToken = generateResetToken();

    const tokenExpiration = new Date();
    tokenExpiration.setHours(tokenExpiration.getHours() + 1);

    await prisma.user.update({
      where: { id: user.id },
      data: { resetToken, resetTokenExpiration: tokenExpiration },
    });

    sendResetEmail(email, resetToken).catch((error) => {
      console.error('Error sending email:', error);
    });

    return res.status(200).json({ message: 'Please, Check your email' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Internal server error.' });
  }
};


exports.resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;

    // Must be a non-empty string: null would match every user without a token
    const user =
      token && typeof token === 'string'
        ? await prisma.user.findFirst({ where: { resetToken: token } })
        : null;

    if (!user) {
      return res.status(400).json({ message: 'Invalid or expired token.' });
    }

    await prisma.user.update({
      where: { id: user.id },
      data: {
        password: await bcrypt.hash(password, 10),
        resetToken: null,
        resetTokenExpiration: null,
      },
    });

    return res.status(200).json({ message: 'Password reset successfully.' });
  } catch (error) {
    console.error(error);
    return res.status(500).json({ message: 'Internal server error.' });
  }
};
