import jwt from 'jsonwebtoken';
import env from '../../config/env.js';
import ApiError from '../../utils/apiError.js';
import User from '../../models/User.js';

const authenticate = async (req, res, next) => {
  try {
    const header = req.headers.authorization || '';
    const [scheme, token] = header.split(' ');

    if (scheme !== 'Bearer' || !token) {
      throw ApiError.unauthorized('Missing or invalid Authorization header');
    }

    let payload;
    try {
      payload = jwt.verify(token, env.JWT_SECRET);
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        throw ApiError.unauthorized('Access token expired');
      }
      throw ApiError.unauthorized('Invalid access token');
    }

    if (!payload?.sub) throw ApiError.unauthorized('Invalid token payload');

    const user = await User.findById(payload.sub).select(
      '_id email role isActive trainerRef studentRef',
    );

    if (!user || !user.isActive) {
      throw ApiError.unauthorized('Account is not active');
    }

    req.user = {
      id: user._id.toString(),
      email: user.email,
      role: user.role,
      trainerRef: user.trainerRef || null,
      studentRef: user.studentRef || null,
    };

    next();
  } catch (err) {
    next(err);
  }
};

export default authenticate;