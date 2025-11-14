const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');

const router = express.Router();

// Middleware to verify JWT token
const authenticateToken = (req, res, next) => {
  const token = req.header('Authorization')?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({ message: 'Access denied' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;
    next();
  } catch (error) {
    res.status(401).json({ message: 'Invalid token' });
  }
};

// Middleware to check coordinator role
const requireCoordinator = (req, res, next) => {
  if (req.user.role !== 'coordinator') {
    return res.status(403).json({ message: 'Coordinator access required' });
  }
  next();
};

// Get pending role approvals (coordinator only)
router.get('/pending-requests', authenticateToken, requireCoordinator, async (req, res) => {
  try {
    const pendingUsers = await User.find({
      roleStatus: 'pending',
      role: { $in: ['admin', 'coordinator'] }
    }).select('name email role createdAt');

    res.json({ pendingRequests: pendingUsers });
  } catch (error) {
    console.error('Get pending requests error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Approve role request (coordinator only)
router.post('/approve/:userId', authenticateToken, requireCoordinator, async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.roleStatus !== 'pending') {
      return res.status(400).json({ message: 'User is not pending approval' });
    }

    user.roleStatus = 'approved';
    user.approvedBy = req.user.userId;
    await user.save();

    res.json({
      message: 'User approved successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        roleStatus: user.roleStatus
      }
    });
  } catch (error) {
    console.error('Approve user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Reject role request (coordinator only)
router.post('/reject/:userId', authenticateToken, requireCoordinator, async (req, res) => {
  try {
    const user = await User.findById(req.params.userId);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.roleStatus !== 'pending') {
      return res.status(400).json({ message: 'User is not pending approval' });
    }

    user.roleStatus = 'rejected';
    await user.save();

    res.json({
      message: 'User request rejected',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        roleStatus: user.roleStatus
      }
    });
  } catch (error) {
    console.error('Reject user error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Request role change (for existing users)
router.post('/request-change', authenticateToken, async (req, res) => {
  try {
    const { newRole } = req.body;

    if (!['admin', 'coordinator'].includes(newRole)) {
      return res.status(400).json({ message: 'Invalid role requested' });
    }

    const user = await User.findById(req.user.userId);

    if (user.role === newRole) {
      return res.status(400).json({ message: 'Already have this role' });
    }

    user.role = newRole;
    user.roleStatus = 'pending';
    user.approvedBy = undefined;
    await user.save();

    res.json({
      message: 'Role change request submitted',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        roleStatus: user.roleStatus
      }
    });
  } catch (error) {
    console.error('Request role change error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
