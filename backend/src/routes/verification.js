const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { Student, VerificationLog, User } = require('../models');
const admin = require('firebase-admin');
const router = express.Router();

// UC7: Student Verification - Face Recognition/QR Code
router.post('/verify-student', 
  authenticateToken, 
  requireRole(['Director', 'Teacher', 'Gate Man', 'Admin']),
  [
    body('studentId').isInt().withMessage('Valid student ID is required'),
    body('verificationMethod').isIn(['Face Recognition', 'QR Code', 'Manual']).withMessage('Valid verification method is required'),
    body('verificationType').isIn(['Entry', 'Exit', 'Attendance', 'Library', 'Other']).withMessage('Valid verification type is required'),
    body('location').optional().isString().withMessage('Location must be a string'),
    body('confidence').optional().isFloat({ min: 0, max: 100 }).withMessage('Confidence must be between 0 and 100')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      const {
        studentId,
        verificationMethod,
        verificationType,
        location,
        confidence,
        notes
      } = req.body;

      const verifiedBy = req.user.id;

      // Check if student exists and is active
      const student = await Student.findOne({
        where: { 
          id: studentId,
          isActive: true 
        }
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student not found or inactive'
        });
      }

      // Create verification log
      const verificationLog = await VerificationLog.create({
        studentId,
        verifiedBy,
        verificationMethod,
        verificationType,
        location: location || 'Unknown',
        confidence,
        isSuccessful: true,
        deviceInfo: {
          ipAddress: req.ip,
          userAgent: req.get('User-Agent')
        },
        notes
      });

      // Update student's last verification
      await student.update({
        lastVerifiedAt: new Date(),
        verificationCount: (student.verificationCount || 0) + 1
      });

      res.status(200).json({
        success: true,
        message: 'Student verified successfully',
        data: {
          student: {
            id: student.id,
            studentId: student.studentId,
            firstName: student.firstName,
            lastName: student.lastName,
            grade: student.grade,
            section: student.section
          },
          verification: {
            id: verificationLog.id,
            method: verificationMethod,
            type: verificationType,
            timestamp: verificationLog.createdAt,
            location,
            confidence
          }
        }
      });

    } catch (error) {
      console.error('Student verification error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error during verification'
      });
    }
  }
);

// Get verification history for a student
router.get('/student/:studentId/history',
  authenticateToken,
  requireRole(['Teacher', 'Gate Man', 'Admin']),
  async (req, res) => {
    try {
      const { studentId } = req.params;
      const { page = 1, limit = 20 } = req.query;

      const offset = (page - 1) * limit;

      const { count, rows: verifications } = await VerificationLog.findAndCountAll({
        where: { studentId },
        include: [
          {
            model: User,
            as: 'verifier',
            attributes: ['id', 'firstName', 'lastName', 'email']
          }
        ],
        order: [['createdAt', 'DESC']],
        limit: parseInt(limit),
        offset: parseInt(offset)
      });

      res.json({
        success: true,
        data: {
          verifications,
          pagination: {
            currentPage: parseInt(page),
            totalPages: Math.ceil(count / limit),
            totalItems: count,
            itemsPerPage: parseInt(limit)
          }
        }
      });

    } catch (error) {
      console.error('Get verification history error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch verification history'
      });
    }
  }
);

// Get verification statistics
router.get('/stats',
  authenticateToken,
  requireRole(['Admin', 'Director']),
  async (req, res) => {
    try {
      const [
        totalVerifications,
        successfulVerifications,
        failedVerifications
      ] = await Promise.all([
        VerificationLog.count(),
        VerificationLog.count({ where: { isSuccessful: true } }),
        VerificationLog.count({ where: { isSuccessful: false } })
      ]);

      res.json({
        success: true,
        data: {
          overview: {
            total: totalVerifications,
            successful: successfulVerifications,
            failed: failedVerifications,
            successRate: totalVerifications > 0 ? (successfulVerifications / totalVerifications * 100).toFixed(2) : 0
          }
        }
      });

    } catch (error) {
      console.error('Get verification stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Failed to fetch verification statistics'
      });
    }
  }
);

// UC7: Face Recognition Verification
router.post('/face', 
  authenticateToken, 
  requireRole(['Director', 'Teacher', 'Gate Man', 'Admin']),
  [
    body('faceImage').isString().withMessage('Face image data is required'),
    body('studentId').optional().isInt().withMessage('Student ID must be an integer'),
    body('location').optional().isString().withMessage('Location must be a string')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      const { faceImage, studentId, location } = req.body;
      const verifiedBy = req.user.id;

      // TODO: Integrate with Firebase ML Kit for face recognition
      // For now, we'll simulate face recognition
      let student = null;
      
      if (studentId) {
        // Direct verification with student ID
        student = await Student.findOne({
          where: { 
            id: studentId,
            isActive: true 
          }
        });
      } else {
        // Face recognition search (simulated)
        // In production, this would use Firebase ML Kit
        student = await Student.findOne({
          where: { 
            isActive: true 
          },
          order: [['createdAt', 'DESC']]
        });
      }

      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student not found or inactive'
        });
      }

      // Create verification log
      const verificationLog = await VerificationLog.create({
        studentId: student.id,
        verifiedBy,
        verificationMethod: 'Face Recognition',
        verificationType: 'Entry',
        location: location || 'Unknown',
        confidence: 95.0, // Simulated confidence score
        isSuccessful: true,
        deviceInfo: {
          ipAddress: req.ip,
          userAgent: req.get('User-Agent'),
          method: 'Face Recognition'
        },
        notes: 'Face recognition verification'
      });

      // Update student's last verification
      await student.update({
        lastVerifiedAt: new Date(),
        verificationCount: (student.verificationCount || 0) + 1
      });

      res.status(200).json({
        success: true,
        message: 'Student verified via face recognition',
        data: {
          student: {
            id: student.id,
            studentId: student.studentId,
            firstName: student.firstName,
            lastName: student.lastName,
            grade: student.grade,
            section: student.section,
            photo: student.photo
          },
          verification: {
            id: verificationLog.id,
            method: 'Face Recognition',
            type: 'Entry',
            timestamp: verificationLog.createdAt,
            location,
            confidence: 95.0
          }
        }
      });

    } catch (error) {
      console.error('Face recognition error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// UC7: QR Code Verification
router.post('/qr', 
  authenticateToken, 
  requireRole(['Director', 'Teacher', 'Gate Man', 'Admin']),
  [
    body('qrData').isString().withMessage('QR code data is required'),
    body('location').optional().isString().withMessage('Location must be a string')
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      const { qrData, location } = req.body;
      const verifiedBy = req.user.id;

      // Parse QR data (expected format: "STUDENT:ID:TIMESTAMP")
      const qrParts = qrData.split(':');
      if (qrParts.length < 2 || qrParts[0] !== 'STUDENT') {
        return res.status(400).json({
          success: false,
          message: 'Invalid QR code format'
        });
      }

      const studentId = parseInt(qrParts[1]);
      if (isNaN(studentId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid student ID in QR code'
        });
      }

      // Find student
      const student = await Student.findOne({
        where: { 
          id: studentId,
          isActive: true 
        }
      });

      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student not found or inactive'
        });
      }

      // Check if QR code is not expired (24 hours)
      if (qrParts.length > 2) {
        const qrTimestamp = parseInt(qrParts[2]);
        const currentTime = Date.now();
        const qrAge = currentTime - qrTimestamp;
        const maxAge = 24 * 60 * 60 * 1000; // 24 hours

        if (qrAge > maxAge) {
          return res.status(400).json({
            success: false,
            message: 'QR code has expired'
          });
        }
      }

      // Create verification log
      const verificationLog = await VerificationLog.create({
        studentId: student.id,
        verifiedBy,
        verificationMethod: 'QR Code',
        verificationType: 'Entry',
        location: location || 'Unknown',
        confidence: 100.0, // QR codes are 100% reliable
        isSuccessful: true,
        deviceInfo: {
          ipAddress: req.ip,
          userAgent: req.get('User-Agent'),
          method: 'QR Code',
          qrData: qrData
        },
        notes: 'QR code verification'
      });

      // Update student's last verification
      await student.update({
        lastVerifiedAt: new Date(),
        verificationCount: (student.verificationCount || 0) + 1
      });

      res.status(200).json({
        success: true,
        message: 'Student verified via QR code',
        data: {
          student: {
            id: student.id,
            studentId: student.studentId,
            firstName: student.firstName,
            lastName: student.lastName,
            grade: student.grade,
            section: student.section
          },
          verification: {
            id: verificationLog.id,
            method: 'QR Code',
            type: 'Entry',
            timestamp: verificationLog.createdAt,
            location,
            confidence: 100.0
          }
        }
      });

    } catch (error) {
      console.error('QR code verification error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

module.exports = router;
