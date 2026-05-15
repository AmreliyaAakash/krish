const jwt = require('jsonwebtoken');
const User = require('../Models/User');

// 1. Pehla Middleware: Sirf check karega ki user Login hai ya nahi
const protect = async (req, res, next) => {
  let token;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    try {
      token = req.headers.authorization.split(' ')[1];

      if (!token || token === "null" || token === "undefined") {
          return res.status(401).json({ message: 'Invalid or missing token' });
      }

      console.log("DEBUG: Verifying token:", token.substring(0, 10) + "...");
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'secret');
      console.log("DEBUG: Token decoded:", decoded);
      
      // Yahan hum user ka pura data (including role) req.user mein save kar rahe hain
      req.user = await User.findById(decoded.id).select('-password');
      console.log("DEBUG: User found:", req.user ? req.user.email : "NONE");
      
      if (!req.user) {
        return res.status(401).json({ message: 'User not found' });
      }

      next();
    } catch (error) {
      console.error("DEBUG: Auth Middleware Error:", error.message);
      return res.status(401).json({ msg: "Token verification failed" });
    }
  }

  if (!token) {
    return res.status(401).json({ message: 'No token, authorization denied' });
  }
};

// 2. Dusra Middleware: Check karega ki kya login user "Admin" hai?
const isAdmin = (req, res, next) => {
  // protect middleware ne req.user set kar diya hai, ab hum uska role check karenge
  if (req.user && req.user.role === 'admin') {
    next(); // Agar admin hai toh permission de do
  } else {
    res.status(403).json({ message: 'Access Denied: Only Admins are allowed here' });
  }
};

const isStaff = (req, res, next) => {
  if (req.user && ['admin', 'teacher', 'hod'].includes(req.user.role)) {
    next();
  } else {
    res.status(403).json({ message: 'Access Denied: Staff only' });
  }
};

// Dono ko export karein
module.exports = { protect, isAdmin, isStaff };