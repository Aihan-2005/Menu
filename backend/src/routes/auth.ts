import express from 'express';
import { body, validationResult } from 'express-validator';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = express.Router();

/* ======================
   Helpers
====================== */
const signAccessToken = (user: {
  id: string;
  role: string;
}) => {
  if (!process.env.JWT_SECRET) {
    throw new Error('JWT_SECRET is not defined');
  }

  return jwt.sign(
    { userId: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '15m' }
  );
};

const signRefreshToken = (userId: string) => {
  if (!process.env.JWT_REFRESH_SECRET) {
    throw new Error('JWT_REFRESH_SECRET is not defined');
  }

  return jwt.sign(
    { userId },
    process.env.JWT_REFRESH_SECRET,
    { expiresIn: '7d' }
  );
};

/* ======================
   Register (ADMIN)
====================== */
router.post(
  '/register',
  authenticate,
  async (req: AuthRequest, res) => {
    try {
      if (req.user?.role !== 'admin') {
        return res.status(403).json({ message: 'Access denied' });
      }

      const { username, email, password, role } = req.body;

      const exists = await User.findOne({
        $or: [{ email }, { username }],
      });

      if (exists) {
        return res.status(400).json({ message: 'User already exists' });
      }

      const user = await User.create({
        username,
        email,
        password,
        role: role ?? 'staff',
      });

      res.status(201).json({
        id: user._id,
        username: user.username,
        email: user.email,
        role: user.role,
      });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  }
);

/* ======================
   Login
====================== */
router.post(
  '/login',
  [
    body('email').isEmail(),
    body('password').notEmpty(),
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { email, password } = req.body;

      const user = await User.findOne({ email });
      if (!user) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      const isMatch = await user.comparePassword(password);
      if (!isMatch) {
        return res.status(401).json({ message: 'Invalid credentials' });
      }

      const accessToken = signAccessToken({
        id: user._id.toString(),
        role: user.role,
      });

      const refreshToken = signRefreshToken(user._id.toString());

      res
        .cookie('refreshToken', refreshToken, {
          httpOnly: true,
          sameSite: 'strict',
          secure: process.env.NODE_ENV === 'production',
          path: '/api/auth/refresh',
        })
        .json({
          accessToken,
          user: {
            id: user._id,
            username: user.username,
            email: user.email,
            role: user.role,
          },
        });
    } catch (err: any) {
      res.status(500).json({ message: err.message });
    }
  }
);

/* ======================
   Refresh Token
====================== */
router.post('/refresh', async (req, res) => {
  try {
    const token = req.cookies?.refreshToken;
    if (!token) {
      return res.status(401).json({ message: 'No refresh token' });
    }

    const payload = jwt.verify(
      token,
      process.env.JWT_REFRESH_SECRET!
    ) as { userId: string };

    const user = await User.findById(payload.userId);
    if (!user) {
      return res.status(401).json({ message: 'Invalid token' });
    }

    const accessToken = signAccessToken({
      id: user._id.toString(),
      role: user.role,
    });

    res.json({ accessToken });
  } catch {
    res.status(401).json({ message: 'Invalid refresh token' });
  }
});

/* ======================
   Get current user
====================== */
router.get('/me', authenticate, async (req: AuthRequest, res) => {
  res.json(req.user);
});

export default router;
