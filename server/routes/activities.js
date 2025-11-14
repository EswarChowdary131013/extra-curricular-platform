const express = require('express');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const Activity = require('../models/Activity');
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

// Middleware to check admin/coordinator role
const requireAdmin = (req, res, next) => {
  if (req.user.role !== 'admin' && req.user.role !== 'coordinator') {
    return res.status(403).json({ message: 'Admin access required' });
  }
  next();
};

// Get all activities
router.get('/', authenticateToken, async (req, res) => {
  try {
    const activities = await Activity.find({ isActive: true })
      .populate('createdBy', 'name')
      .sort({ createdAt: -1 });

    res.json({ activities });
  } catch (error) {
    console.error('Get activities error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get activity by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const activity = await Activity.findById(req.params.id)
      .populate('createdBy', 'name')
      .populate('enrolledStudents', 'name email');

    if (!activity) {
      return res.status(404).json({ message: 'Activity not found' });
    }

    res.json({ activity });
  } catch (error) {
    console.error('Get activity error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create activity (admin/coordinator only)
router.post('/', authenticateToken, requireAdmin, [
  body('name').trim().isLength({ min: 2 }).withMessage('Name must be at least 2 characters'),
  body('description').trim().isLength({ min: 10 }).withMessage('Description must be at least 10 characters'),
  body('category').isIn(['sports', 'club', 'cultural', 'academic', 'other']).withMessage('Invalid category')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { name, description, category, schedule, maxCapacity, pointsPerAttendance, imageUrl } = req.body;

    const activity = new Activity({
      name,
      description,
      category,
      schedule,
      maxCapacity: maxCapacity || 50,
      pointsPerAttendance: pointsPerAttendance || 10,
      imageUrl,
      createdBy: req.user.userId
    });

    await activity.save();

    res.status(201).json({
      message: 'Activity created successfully',
      activity
    });
  } catch (error) {
    console.error('Create activity error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update activity (admin/coordinator only)
router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const activity = await Activity.findById(req.params.id);

    if (!activity) {
      return res.status(404).json({ message: 'Activity not found' });
    }

    // Check if user is the creator or coordinator
    if (activity.createdBy.toString() !== req.user.userId && req.user.role !== 'coordinator') {
      return res.status(403).json({ message: 'Not authorized to update this activity' });
    }

    const updates = req.body;
    Object.keys(updates).forEach(key => {
      if (updates[key] !== undefined) {
        activity[key] = updates[key];
      }
    });

    await activity.save();

    res.json({
      message: 'Activity updated successfully',
      activity
    });
  } catch (error) {
    console.error('Update activity error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Delete activity (admin/coordinator only)
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const activity = await Activity.findById(req.params.id);

    if (!activity) {
      return res.status(404).json({ message: 'Activity not found' });
    }

    // Check if user is the creator or coordinator
    if (activity.createdBy.toString() !== req.user.userId && req.user.role !== 'coordinator') {
      return res.status(403).json({ message: 'Not authorized to delete this activity' });
    }

    activity.isActive = false;
    await activity.save();

    res.json({ message: 'Activity deleted successfully' });
  } catch (error) {
    console.error('Delete activity error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Register for activity
router.post('/:id/register', authenticateToken, async (req, res) => {
  try {
    const activity = await Activity.findById(req.params.id);
    const user = await User.findById(req.user.userId);

    if (!activity) {
      return res.status(404).json({ message: 'Activity not found' });
    }

    if (!activity.isActive) {
      return res.status(400).json({ message: 'Activity is not active' });
    }

    if (activity.currentEnrollment >= activity.maxCapacity) {
      return res.status(400).json({ message: 'Activity is full' });
    }

    if (activity.enrolledStudents.includes(req.user.userId)) {
      return res.status(400).json({ message: 'Already registered for this activity' });
    }

    // Add user to activity
    activity.enrolledStudents.push(req.user.userId);
    activity.currentEnrollment += 1;
    await activity.save();

    // Add activity to user
    user.enrolledActivities.push(activity._id);
    await user.save();

    res.json({
      message: 'Successfully registered for activity',
      activity
    });
  } catch (error) {
    console.error('Register activity error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Unregister from activity
router.post('/:id/unregister', authenticateToken, async (req, res) => {
  try {
    const activity = await Activity.findById(req.params.id);
    const user = await User.findById(req.user.userId);

    if (!activity) {
      return res.status(404).json({ message: 'Activity not found' });
    }

    if (!activity.enrolledStudents.includes(req.user.userId)) {
      return res.status(400).json({ message: 'Not registered for this activity' });
    }

    // Remove user from activity
    activity.enrolledStudents = activity.enrolledStudents.filter(
      id => id.toString() !== req.user.userId
    );
    activity.currentEnrollment -= 1;
    await activity.save();

    // Remove activity from user
    user.enrolledActivities = user.enrolledActivities.filter(
      id => id.toString() !== activity._id.toString()
    );
    await user.save();

    res.json({
      message: 'Successfully unregistered from activity',
      activity
    });
  } catch (error) {
    console.error('Unregister activity error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get activity recommendations for user
router.get('/recommendations/:userId', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.params.userId).populate('enrolledActivities');

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Get user's enrolled categories
    const enrolledCategories = user.enrolledActivities.map(activity => activity.category);

    // Find activities in similar categories that user hasn't enrolled in
    const recommendations = await Activity.find({
      isActive: true,
      category: { $in: enrolledCategories },
      _id: { $nin: user.enrolledActivities.map(a => a._id) }
    }).limit(5);

    res.json({ recommendations });
  } catch (error) {
    console.error('Get recommendations error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
