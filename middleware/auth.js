const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Protect routes
exports.protect = async (req, res, next) => {
  let token;

  // 1) Get token from cookies
  if (req.cookies && req.cookies.token) {
    token = req.cookies.token;
  }
  // 2) Get token from Authorization header as fallback
  else if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  // 3) Make sure token exists
  if (!token) {
    return res.status(401).json({ 
      success: false, 
      message: 'You are not logged in! Please log in to get access.' 
    });
  }

  try {
    // 4) Verify token
    const decoded = await jwt.verify(token, process.env.JWT_SECRET);
    
    // 5) Check if user still exists
    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      return res.status(401).json({
        success: false,
        message: 'The user belonging to this token no longer exists.'
      });
    }
    
    // 6) Check if user changed password after the token was issued
    if (currentUser.changedPasswordAfter(decoded.iat)) {
      return res.status(401).json({
        success: false,
        message: 'User recently changed password! Please log in again.'
      });
    }
    
    // GRANT ACCESS TO PROTECTED ROUTE
    req.user = currentUser;
    res.locals.user = currentUser;
    next();
  } catch (err) {
    console.error('JWT Error:', err);
    
    let errorMessage = 'Invalid token! Please log in again.';
    
    if (err.name === 'JsonWebTokenError') {
      errorMessage = 'Invalid token! Please log in again.';
    } else if (err.name === 'TokenExpiredError') {
      errorMessage = 'Your token has expired! Please log in again.';
    }
    
    // Clear the invalid token cookie
    res.clearCookie('token');
    
    return res.status(401).json({
      success: false,
      message: errorMessage,
      error: process.env.NODE_ENV === 'development' ? err.message : undefined
    });
  }
};

// Grant access to specific roles
exports.authorize = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `User role ${req.user.role} is not authorized to access this route`
      });
    }
    next();
  };
};
