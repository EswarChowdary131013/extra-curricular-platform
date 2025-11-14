const express = require('express');
const jwt = require('jsonwebtoken');
const { body, validationResult } = require('express-validator');
const Event = require('../models/Event');
const Activity = require('../models/Activity');
const User = require('../models/User');
const QRCode = require('qrcode');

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

// Get events for an activity
router.get('/activity/:activityId', authenticateToken, async (req, res) => {
  try {
    const events = await Event.find({
      activityId: req.params.activityId,
      isActive: true
    }).sort({ date: 1 });

    res.json({ events });
  } catch (error) {
    console.error('Get events error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get event by ID
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id)
      .populate('activityId', 'name description')
      .populate('attendees', 'name email')
      .populate('createdBy', 'name');

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    res.json({ event });
  } catch (error) {
    console.error('Get event error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Create event (admin/coordinator only)
router.post('/', authenticateToken, requireAdmin, [
  body('activityId').isMongoId().withMessage('Invalid activity ID'),
  body('title').trim().isLength({ min: 2 }).withMessage('Title must be at least 2 characters'),
  body('description').trim().isLength({ min: 10 }).withMessage('Description must be at least 10 characters'),
  body('date').isISO8601().withMessage('Invalid date format'),
  body('time').trim().isLength({ min: 3 }).withMessage('Time is required'),
  body('location').trim().isLength({ min: 2 }).withMessage('Location is required')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { activityId, title, description, date, time, location, capacity, pointsPerEvent, imageUrl } = req.body;

    // Check if activity exists
    const activity = await Activity.findById(activityId);
    if (!activity) {
      return res.status(404).json({ message: 'Activity not found' });
    }

    // Create event
    const event = new Event({
      activityId,
      title,
      description,
      date,
      time,
      location,
      capacity: capacity || 50,
      pointsPerEvent: pointsPerEvent || 10,
      imageUrl,
      createdBy: req.user.userId
    });

    await event.save();

    // Generate QR code
    const qrCodeUrl = await QRCode.toDataURL(event.qrCode);
    event.qrCodeUrl = qrCodeUrl;
    await event.save();

    // Add event to activity
    activity.upcomingEvents.push(event._id);
    await activity.save();

    res.status(201).json({
      message: 'Event created successfully',
      event
    });
  } catch (error) {
    console.error('Create event error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Register for event
router.post('/:id/attend', authenticateToken, async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);
    const user = await User.findById(req.user.userId);

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    if (!event.isActive) {
      return res.status(400).json({ message: 'Event is not active' });
    }

    if (event.attendees.includes(req.user.userId)) {
      return res.status(400).json({ message: 'Already registered for this event' });
    }

    if (event.attendees.length >= event.capacity) {
      return res.status(400).json({ message: 'Event is full' });
    }

    // Check if user is enrolled in the activity
    const activity = await Activity.findById(event.activityId);
    if (!activity.enrolledStudents.includes(req.user.userId)) {
      return res.status(400).json({ message: 'Must be enrolled in activity first' });
    }

    // Add user to event
    event.attendees.push(req.user.userId);
    await event.save();

    res.json({
      message: 'Successfully registered for event',
      event
    });
  } catch (error) {
    console.error('Register event error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Register via QR code
router.post('/register-qr/:qrToken', authenticateToken, async (req, res) => {
  try {
    const event = await Event.findOne({ qrCode: req.params.qrToken });

    if (!event) {
      return res.status(404).json({ message: 'Invalid QR code' });
    }

    if (!event.isActive) {
      return res.status(400).json({ message: 'Event is not active' });
    }

    if (event.attendees.includes(req.user.userId)) {
      return res.status(400).json({ message: 'Already registered for this event' });
    }

    if (event.attendees.length >= event.capacity) {
      return res.status(400).json({ message: 'Event is full' });
    }

    // Check if user is enrolled in the activity
    const activity = await Activity.findById(event.activityId);
    if (!activity.enrolledStudents.includes(req.user.userId)) {
      return res.status(400).json({ message: 'Must be enrolled in activity first' });
    }

    // Add user to event
    event.attendees.push(req.user.userId);
    await event.save();

    res.json({
      message: 'Successfully registered via QR code',
      event
    });
  } catch (error) {
    console.error('QR register error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Mark attendance (admin/coordinator only)
router.post('/:id/attendance', authenticateToken, requireAdmin, [
  body('studentId').isMongoId().withMessage('Invalid student ID')
], async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { studentId } = req.body;
    const event = await Event.findById(req.params.id);
    const student = await User.findById(studentId);

    if (!event) {
      return res.status(404).json({ message: 'Event not found' });
    }

    if (!student) {
      return res.status(404).json({ message: 'Student not found' });
    }

    // Check if student is registered for the event
    if (!event.attendees.includes(studentId)) {
      return res.status(400).json({ message: 'Student not registered for this event' });
    }

    // Check if attendance already marked
    const existingAttendance = event.attendance.find(
      a => a.studentId.toString() === studentId
    );

    if (existingAttendance) {
      return res.status(400).json({ message: 'Attendance already marked for this student' });
    }

    // Mark attendance and award points
    event.attendance.push({
      studentId,
      pointsAwarded: event.pointsPerEvent
    });
    await event.save();

    // Update student points
    student.points += event.pointsPerEvent;
    student.attendanceRecords.push({
      eventId: event._id,
      activityId: event.activityId,
      pointsEarned: event.pointsPerEvent
    });
    await student.save();

    res.json({
      message: 'Attendance marked successfully',
      event,
      pointsAwarded: event.pointsPerEvent
    });
  } catch (error) {
    console.error('Mark attendance error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get analytics for activity events
router.get('/:activityId/analytics', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const events = await Event.find({
      activityId: req.params.activityId,
      isActive: true
    }).populate('attendees', 'name');

    const analytics = events.map(event => ({
      eventId: event._id,
      title: event.title,
      date: event.date,
      registered: event.attendees.length,
      attended: event.attendance.length,
      attendanceRate: event.attendees.length > 0
        ? Math.round((event.attendance.length / event.attendees.length) * 100)
        : 0,
      pointsAwarded: event.attendance.reduce((sum, a) => sum + a.pointsAwarded, 0)
    }));

    const totalEvents = analytics.length;
    const totalRegistrations = analytics.reduce((sum, e) => sum + e.registered, 0);
    const totalAttendance = analytics.reduce((sum, e) => sum + e.attended, 0);
    const averageAttendanceRate = totalEvents > 0
      ? Math.round((totalAttendance / totalRegistrations) * 100)
      : 0;

    res.json({
      events: analytics,
      summary: {
        totalEvents,
        totalRegistrations,
        totalAttendance,
        averageAttendanceRate
      }
    });
  } catch (error) {
    console.error('Get analytics error:', error);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
