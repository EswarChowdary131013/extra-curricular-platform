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

// Get user profile
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .populate('enrolledActivities', 'name category')
      .populate('attendanceRecords.eventId', 'title date')
      .populate('attendanceRecords.activityId', 'name');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if requesting user is the profile owner or admin/coordinator
    if (user._id.toString() !== req.user.userId &&
        req.user.role !== 'admin' &&
        req.user.role !== 'coordinator') {
      return res.status(403).json({ message: 'Access denied' });
    }

    res.json({ user });
  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update user profile
router.put('/:id', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Check if user is updating their own profile
    if (user._id.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Can only update your own profile' });
    }

    const { name, profileImage } = req.body;

    if (name) user.name = name;
    if (profileImage !== undefined) user.profileImage = profileImage;

    await user.save();

    res.json({
      message: 'Profile updated successfully',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        profileImage: user.profileImage
      }
    });
  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get leaderboard (top users by points)
router.get('/leaderboard/top', authenticateToken, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 10;

    const topUsers = await User.find({ role: 'student' })
      .select('name email points profileImage')
      .sort({ points: -1 })
      .limit(limit);

    res.json({ leaderboard: topUsers });
  } catch (error) {
    console.error('Get leaderboard error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get all users (admin/coordinator only)
router.get('/', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'coordinator') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const { role, roleStatus, page = 1, limit = 10 } = req.query;

    const query = {};
    if (role) query.role = role;
    if (roleStatus) query.roleStatus = roleStatus;

    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await User.countDocuments(query);

    res.json({
      users,
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / limit)
      }
    });
  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Add points to a student (admin/coordinator/teacher only)
router.post('/add-points', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'coordinator' && req.user.role !== 'teacher') {
      return res.status(403).json({ message: 'Admin, Coordinator, or Teacher access required' });
    }

    const { studentId, points, reason } = req.body;

    if (!studentId || !points || points <= 0) {
      return res.status(400).json({ message: 'Valid student ID and positive points required' });
    }

    const student = await User.findById(studentId);
    if (!student || student.role !== 'student') {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Add points to student
    student.points += points;

    // Add to points history
    student.pointsHistory = student.pointsHistory || [];
    student.pointsHistory.push({
      points,
      reason: reason || 'Points added by admin/coordinator/teacher',
      awardedBy: req.user.userId,
      awardedAt: new Date()
    });

    await student.save();

    res.json({
      message: 'Points added successfully',
      student: {
        id: student._id,
        name: student.name,
        email: student.email,
        points: student.points
      }
    });
  } catch (error) {
    console.error('Add points error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get user statistics (admin/coordinator only)
router.get('/stats/overview', authenticateToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin' && req.user.role !== 'coordinator') {
      return res.status(403).json({ message: 'Admin access required' });
    }

    const totalUsers = await User.countDocuments();
    const students = await User.countDocuments({ role: 'student' });
    const admins = await User.countDocuments({ role: 'admin', roleStatus: 'approved' });
    const coordinators = await User.countDocuments({ role: 'coordinator', roleStatus: 'approved' });
    const pendingApprovals = await User.countDocuments({ roleStatus: 'pending' });

    const totalPoints = await User.aggregate([
      { $match: { role: 'student' } },
      { $group: { _id: null, total: { $sum: '$points' } } }
    ]);

    res.json({
      totalUsers,
      students,
      admins,
      coordinators,
      pendingApprovals,
      totalPoints: totalPoints[0]?.total || 0
    });
  } catch (error) {
    console.error('Get stats error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
