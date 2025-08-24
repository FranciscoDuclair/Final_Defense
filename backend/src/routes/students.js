const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticateToken, requireRole, requirePermission } = require('../middleware/auth');
const { Student, Parent, User, StudyGroup, VerificationLog, LibraryItem } = require('../models');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const QRCode = require('qrcode');
const { Op } = require('sequelize');
const StudyGroupMember = require('../models/StudyGroupMember');

const router = express.Router();

// Configure multer for student profile images
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../../uploads/students');
    // Create directory if it doesn't exist
    fs.mkdir(uploadPath, { recursive: true }).then(() => {
      cb(null, uploadPath);
    }).catch(err => cb(err));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'student-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB
    files: 1
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed for student profiles'));
    }
  }
});

// Validation middleware
const validateStudent = [
  body('studentId').notEmpty().withMessage('Student ID is required'),
  body('firstName').notEmpty().withMessage('First name is required'),
  body('lastName').notEmpty().withMessage('Last name is required'),
  body('dateOfBirth').isISO8601().withMessage('Valid date of birth is required'),
  body('gender').isIn(['Male', 'Female', 'Other']).withMessage('Valid gender is required'),
  body('grade').notEmpty().withMessage('Grade is required'),
  body('section').notEmpty().withMessage('Section is required'),
  body('enrollmentDate').isISO8601().withMessage('Valid enrollment date is required')
];

const validateStudentUpdate = [
  body('firstName').optional().notEmpty().withMessage('First name cannot be empty'),
  body('lastName').optional().notEmpty().withMessage('Last name cannot be empty'),
  body('dateOfBirth').optional().isISO8601().withMessage('Valid date of birth is required'),
  body('gender').optional().isIn(['Male', 'Female', 'Other']).withMessage('Valid gender is required'),
  body('grade').optional().notEmpty().withMessage('Grade cannot be empty'),
  body('section').optional().notEmpty().withMessage('Section cannot be empty')
];

// @route   GET /api/students
// @desc    Get all students with filtering and pagination
// @access  Private (Admin, Staff, Teacher)
router.get('/', 
  authenticateToken, 
  requireRole(['Admin', 'Staff', 'Teacher']),
  async (req, res) => {
    try {
      const {
        page = 1,
        limit = 20,
        grade,
        section,
        search,
        isActive,
        enrollmentDateAfter,
        enrollmentDateBefore
      } = req.query;

      // Build query conditions
      const whereClause = {};
      
      if (grade) whereClause.grade = grade;
      if (section) whereClause.section = section;
      if (isActive !== undefined) whereClause.isActive = isActive === 'true';
      if (enrollmentDateAfter) {
        whereClause.enrollmentDate = {
          ...whereClause.enrollmentDate,
          [Op.gte]: new Date(enrollmentDateAfter)
        };
      }
      if (enrollmentDateBefore) {
        whereClause.enrollmentDate = {
          ...whereClause.enrollmentDate,
          [Op.lte]: new Date(enrollmentDateBefore)
        };
      }
      
      if (search) {
        whereClause.$or = [
          { studentId: { [Op.like]: `%${search}%` } },
          { firstName: { [Op.like]: `%${search}%` } },
          { lastName: { [Op.like]: `%${search}%` } },
          { grade: { [Op.like]: `%${search}%` } },
          { section: { [Op.like]: `%${search}%` } }
        ];
      }

      // Get students with pagination
      const offset = (page - 1) * limit;
      
      const { count, rows: students } = await Student.findAndCountAll({
        where: whereClause,
        include: [
          {
            model: Parent,
            as: 'parents',
            attributes: ['id', 'firstName', 'lastName', 'email', 'phoneNumber', 'relationship'],
            through: { attributes: ['isPrimary', 'relationshipNotes'] }
          }
        ],
        order: [['createdAt', 'DESC']],
        limit: parseInt(limit),
        offset: parseInt(offset)
      });

      const totalPages = Math.ceil(count / limit);

      res.json({
        success: true,
        data: {
          students,
          pagination: {
            currentPage: parseInt(page),
            totalPages,
            totalItems: count,
            itemsPerPage: parseInt(limit)
          }
        }
      });
    } catch (error) {
      console.error('Get students error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   GET /api/students/:id
// @desc    Get a specific student by ID
// @access  Private (Admin, Staff, Teacher, Self)
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const studentId = parseInt(id);

    // Check if user is accessing their own student profile or has admin privileges
    if (studentId !== req.user.id && !['Admin', 'Staff', 'Teacher'].includes(req.user.role.name)) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to access this student profile'
      });
    }

    const student = await Student.findOne({
      where: { id: studentId },
      include: [
        {
          model: Parent,
          as: 'parents',
          attributes: ['id', 'firstName', 'lastName', 'email', 'phoneNumber', 'relationship'],
          through: { attributes: ['isPrimary', 'relationshipNotes'] }
        },
        {
          model: StudyGroup,
          as: 'studyGroups',
          attributes: ['id', 'name', 'subject', 'grade'],
          through: { attributes: ['joinedAt', 'role'] }
        }
      ]
    });

    if (!student) {
      return res.status(404).json({
        success: false,
        message: 'Student not found'
      });
    }

    res.json({
      success: true,
      data: student
    });
  } catch (error) {
    console.error('Get student error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// @route   POST /api/students
// @desc    Create a new student
// @access  Private (Admin, Staff)
router.post('/', 
  authenticateToken, 
  requireRole(['Admin', 'Staff']),
  upload.single('profileImage'),
  validateStudent,
  async (req, res) => {
    try {
      // Check validation errors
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
        firstName,
        lastName,
        dateOfBirth,
        gender,
        grade,
        section,
        address,
        emergencyContact,
        medicalInfo,
        enrollmentDate,
        parentIds,
        metadata
      } = req.body;

      // Check if student ID already exists
      const existingStudent = await Student.findOne({
        where: { studentId }
      });

      if (existingStudent) {
        return res.status(400).json({
          success: false,
          message: 'Student ID already exists'
        });
      }

      // Generate QR code
      const qrCodeData = JSON.stringify({
        studentId,
        firstName,
        lastName,
        grade,
        section,
        timestamp: Date.now()
      });
      
      const qrCode = await QRCode.toDataURL(qrCodeData);

      // Create student
      const studentData = {
        studentId,
        firstName,
        lastName,
        dateOfBirth,
        gender,
        grade,
        section,
        address,
        emergencyContact: emergencyContact ? JSON.parse(emergencyContact) : null,
        medicalInfo: medicalInfo ? JSON.parse(medicalInfo) : null,
        enrollmentDate,
        qrCode,
        metadata: metadata ? JSON.parse(metadata) : null
      };

      if (req.file) {
        studentData.profileImage = `/uploads/students/${req.file.filename}`;
      }

      const student = await Student.create(studentData);

      // Associate with parents if provided
      if (parentIds) {
        const parentIdArray = JSON.parse(parentIds);
        for (const parentId of parentIdArray) {
          await student.addParent(parentId, {
            through: {
              isPrimary: parentIdArray.indexOf(parentId) === 0, // First parent is primary
              relationshipNotes: 'Auto-assigned during creation'
            }
          });
        }
      }

      // Get created student with associations
      const studentWithAssociations = await Student.findOne({
        where: { id: student.id },
        include: [
          {
            model: Parent,
            as: 'parents',
            attributes: ['id', 'firstName', 'lastName', 'email', 'phoneNumber', 'relationship'],
            through: { attributes: ['isPrimary', 'relationshipNotes'] }
          }
        ]
      });

      res.status(201).json({
        success: true,
        message: 'Student created successfully',
        data: studentWithAssociations
      });
    } catch (error) {
      console.error('Create student error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   PUT /api/students/:id
// @desc    Update a student
// @access  Private (Admin, Staff)
router.put('/:id', 
  authenticateToken, 
  requireRole(['Admin', 'Staff']),
  upload.single('profileImage'),
  validateStudentUpdate,
  async (req, res) => {
    try {
      const { id } = req.params;
      const studentId = parseInt(id);
      const updateData = req.body;

      // Check validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      const student = await Student.findByPk(studentId);
      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student not found'
        });
      }

      // Handle profile image update
      if (req.file) {
        // Delete old profile image if exists
        if (student.profileImage) {
          try {
            const oldImagePath = path.join(__dirname, '../../uploads/students', path.basename(student.profileImage));
            await fs.unlink(oldImagePath);
          } catch (fileError) {
            console.warn(`Failed to delete old profile image: ${student.profileImage}`, fileError);
          }
        }
        updateData.profileImage = `/uploads/students/${req.file.filename}`;
      }

      // Parse JSON fields
      if (updateData.emergencyContact) {
        updateData.emergencyContact = JSON.parse(updateData.emergencyContact);
      }
      if (updateData.medicalInfo) {
        updateData.medicalInfo = JSON.parse(updateData.medicalInfo);
      }
      if (updateData.metadata) {
        updateData.metadata = JSON.parse(updateData.metadata);
      }

      // Update student
      await student.update(updateData);

      // Get updated student with associations
      const updatedStudent = await Student.findOne({
        where: { id: studentId },
        include: [
          {
            model: Parent,
            as: 'parents',
            attributes: ['id', 'firstName', 'lastName', 'email', 'phoneNumber', 'relationship'],
            through: { attributes: ['isPrimary', 'relationshipNotes'] }
          }
        ]
      });

      res.json({
        success: true,
        message: 'Student updated successfully',
        data: updatedStudent
      });
    } catch (error) {
      console.error('Update student error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   DELETE /api/students/:id
// @desc    Delete a student (soft delete)
// @access  Private (Admin, Staff)
router.delete('/:id', 
  authenticateToken, 
  requireRole(['Admin', 'Staff']),
  async (req, res) => {
    try {
      const { id } = req.params;
      const studentId = parseInt(id);

      const student = await Student.findByPk(studentId);
      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student not found'
        });
      }

      // Check if student has active study groups
      const activeStudyGroups = await StudyGroupMember.count({
        where: { 
          studentId,
          isActive: true
        }
      });

      if (activeStudyGroups > 0) {
        return res.status(400).json({
          success: false,
          message: 'Cannot delete student with active study groups'
        });
      }

      // Soft delete
      student.isActive = false;
      await student.save();

      res.json({
        success: true,
        message: 'Student deleted successfully'
      });
    } catch (error) {
      console.error('Delete student error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   POST /api/students/:id/parents
// @desc    Add parent to student
// @access  Private (Admin, Staff)
router.post('/:id/parents', 
  authenticateToken, 
  requireRole(['Admin', 'Staff']),
  [
    body('parentId').isInt().withMessage('Valid parent ID is required'),
    body('isPrimary').optional().isBoolean().withMessage('isPrimary must be boolean'),
    body('relationshipNotes').optional().isLength({ max: 500 }).withMessage('Relationship notes too long')
  ],
  async (req, res) => {
    try {
      const { id } = req.params;
      const studentId = parseInt(id);
      const { parentId, isPrimary = false, relationshipNotes } = req.body;

      // Check validation errors
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({
          success: false,
          message: 'Validation errors',
          errors: errors.array()
        });
      }

      const student = await Student.findByPk(studentId);
      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student not found'
        });
      }

      const parent = await Parent.findByPk(parentId);
      if (!parent) {
        return res.status(404).json({
          success: false,
          message: 'Parent not found'
        });
      }

      // Check if association already exists
      const existingAssociation = await student.hasParent(parentId);
      if (existingAssociation) {
        return res.status(400).json({
          success: false,
          message: 'Parent is already associated with this student'
        });
      }

      // Add parent to student
      await student.addParent(parentId, {
        through: {
          isPrimary,
          relationshipNotes
        }
      });

      res.json({
        success: true,
        message: 'Parent added to student successfully'
      });
    } catch (error) {
      console.error('Add parent to student error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   DELETE /api/students/:id/parents/:parentId
// @desc    Remove parent from student
// @access  Private (Admin, Staff)
router.delete('/:id/parents/:parentId', 
  authenticateToken, 
  requireRole(['Admin', 'Staff']),
  async (req, res) => {
    try {
      const { id, parentId } = req.params;
      const studentId = parseInt(id);
      const parentIdInt = parseInt(parentId);

      const student = await Student.findByPk(studentId);
      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student not found'
        });
      }

      const parent = await Parent.findByPk(parentIdInt);
      if (!parent) {
        return res.status(404).json({
          success: false,
          message: 'Parent not found'
        });
      }

      // Remove parent from student
      await student.removeParent(parentIdInt);

      res.json({
        success: true,
        message: 'Parent removed from student successfully'
      });
    } catch (error) {
      console.error('Remove parent from student error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   GET /api/students/:id/verification-history
// @desc    Get student verification history
// @access  Private (Admin, Staff, Teacher, Self)
router.get('/:id/verification-history', 
  authenticateToken, 
  async (req, res) => {
    try {
      const { id } = req.params;
      const studentId = parseInt(id);
      const { page = 1, limit = 20 } = req.query;

      // Check if user is accessing their own verification history or has admin privileges
      if (studentId !== req.user.id && !['Admin', 'Staff', 'Teacher'].includes(req.user.role.name)) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to access this verification history'
        });
      }

      const student = await Student.findByPk(studentId);
      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student not found'
        });
      }

      const offset = (page - 1) * limit;

      const { count, rows: verificationLogs } = await VerificationLog.findAndCountAll({
        where: { studentId },
        include: [
          {
            model: User,
            as: 'verifier',
            attributes: ['id', 'firstName', 'lastName', 'username']
          }
        ],
        order: [['createdAt', 'DESC']],
        limit: parseInt(limit),
        offset: parseInt(offset)
      });

      const totalPages = Math.ceil(count / limit);

      res.json({
        success: true,
        data: {
          student: {
            id: student.id,
            studentId: student.studentId,
            firstName: student.firstName,
            lastName: student.lastName,
            grade: student.grade,
            section: student.section
          },
          verificationLogs,
          pagination: {
            currentPage: parseInt(page),
            totalPages,
            totalItems: count,
            itemsPerPage: parseInt(limit)
          }
        }
      });
    } catch (error) {
      console.error('Get verification history error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   GET /api/students/:id/study-groups
// @desc    Get student's study groups
// @access  Private (Admin, Staff, Teacher, Self)
router.get('/:id/study-groups', 
  authenticateToken, 
  async (req, res) => {
    try {
      const { id } = req.params;
      const studentId = parseInt(id);

      // Check if user is accessing their own study groups or has admin privileges
      if (studentId !== req.user.id && !['Admin', 'Staff', 'Teacher'].includes(req.user.role.name)) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to access this student\'s study groups'
        });
      }

      const student = await Student.findByPk(studentId);
      if (!student) {
        return res.status(404).json({
          success: false,
          message: 'Student not found'
        });
      }

      const studyGroups = await StudyGroup.findAll({
        include: [
          {
            model: Student,
            as: 'students',
            where: { id: studentId },
            attributes: [],
            through: { attributes: ['joinedAt', 'role'] }
          },
          {
            model: User,
            as: 'creator',
            attributes: ['id', 'firstName', 'lastName', 'username']
          }
        ],
        where: { isActive: true }
      });

      res.json({
        success: true,
        data: studyGroups
      });
    } catch (error) {
      console.error('Get student study groups error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   GET /api/students/stats
// @desc    Get student statistics
// @access  Private (Admin, Staff)
router.get('/stats', 
  authenticateToken, 
  requireRole(['Admin', 'Staff']),
  async (req, res) => {
    try {
      const { period = 'month' } = req.query;
      
      let startDate = new Date();
      let endDate = new Date();
      
      switch (period) {
        case 'today':
          startDate.setHours(0, 0, 0, 0);
          break;
        case 'week':
          startDate.setDate(startDate.getDate() - 7);
          break;
        case 'month':
          startDate.setMonth(startDate.getMonth() - 1);
          break;
        case 'year':
          startDate.setFullYear(startDate.getFullYear() - 1);
          break;
        default:
          startDate.setMonth(startDate.getMonth() - 1);
      }

      // Get student statistics
      const totalStudents = await Student.count();
      const activeStudents = await Student.count({ where: { isActive: true } });
      const newStudents = await Student.count({
        where: {
          enrollmentDate: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          }
        }
      });

      // Get grade breakdown
      const gradeBreakdown = await Student.findAll({
        where: { isActive: true },
        attributes: [
          'grade',
          [Op.fn('COUNT', Op.col('id')), 'count']
        ],
        group: ['grade'],
        order: [['grade', 'ASC']]
      });

      // Get section breakdown
      const sectionBreakdown = await Student.findAll({
        where: { isActive: true },
        attributes: [
          'section',
          [Op.fn('COUNT', Op.col('id')), 'count']
        ],
        group: ['section'],
        order: [['section', 'ASC']]
      });

      // Get gender breakdown
      const genderBreakdown = await Student.findAll({
        where: { isActive: true },
        attributes: [
          'gender',
          [Op.fn('COUNT', Op.col('id')), 'count']
        ],
        group: ['gender']
      });

      // Get enrollment trends
      const enrollmentTrends = await Student.findAll({
        where: {
          enrollmentDate: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          }
        },
        attributes: [
          [Op.fn('DATE', Op.col('enrollmentDate')), 'date'],
          [Op.fn('COUNT', Op.col('id')), 'enrollmentCount']
        ],
        group: [Op.fn('DATE', Op.col('enrollmentDate'))],
        order: [[Op.fn('DATE', Op.col('enrollmentDate')), 'ASC']]
      });

      res.json({
        success: true,
        data: {
          period,
          startDate,
          endDate,
          totalStudents,
          activeStudents,
          newStudents,
          gradeBreakdown,
          sectionBreakdown,
          genderBreakdown,
          enrollmentTrends
        }
      });
    } catch (error) {
      console.error('Get student stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

module.exports = router;
