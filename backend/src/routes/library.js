const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticateToken, requireRole, requirePermission } = require('../middleware/auth');
const { LibraryItem, User } = require('../models');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;

const router = express.Router();

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../../uploads/library');
    // Create directory if it doesn't exist
    fs.mkdir(uploadPath, { recursive: true }).then(() => {
      cb(null, uploadPath);
    }).catch(err => cb(err));
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, file.fieldname + '-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 50 * 1024 * 1024, // 50MB default
    files: 1 // One file per library item
  },
  fileFilter: (req, file, cb) => {
    // Allow common file types
    const allowedTypes = [
      'image/jpeg', 'image/png', 'image/gif', 'image/webp',
      'application/pdf', 'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'text/plain', 'application/vnd.ms-excel',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      'video/mp4', 'video/avi', 'video/mov',
      'audio/mpeg', 'audio/wav', 'audio/mp3'
    ];
    
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Invalid file type. Only images, documents, videos, and audio files are allowed.'));
    }
  }
});

// Validation middleware
const validateLibraryItem = [
  body('title').notEmpty().withMessage('Title is required'),
  body('description').optional().isLength({ max: 1000 }).withMessage('Description too long'),
  body('category').isIn(['Textbook', 'Reference', 'Novel', 'Magazine', 'Video', 'Audio', 'Document', 'Other'])
    .withMessage('Invalid category'),
  body('subject').optional().isLength({ max: 50 }).withMessage('Subject too long'),
  body('grade').optional().isLength({ max: 10 }).withMessage('Grade too long'),
  body('tags').optional().isArray().withMessage('Tags must be an array'),
  body('isPublic').optional().isBoolean().withMessage('isPublic must be boolean')
];

// @route   POST /api/library
// @desc    Upload a new library item
// @access  Private (Admin, Staff, Teacher)
router.post('/', 
  authenticateToken, 
  requireRole(['Admin', 'Staff', 'Teacher']),
  upload.single('file'),
  validateLibraryItem,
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

      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: 'File is required'
        });
      }

      const {
        title,
        description,
        category,
        subject,
        grade,
        tags,
        isPublic = true,
        metadata
      } = req.body;

      const uploadedBy = req.user.id;

      // Create library item
      const libraryItem = await LibraryItem.create({
        title,
        description,
        category,
        subject,
        grade,
        fileType: path.extname(req.file.originalname).substring(1),
        fileSize: req.file.size,
        filePath: `/uploads/library/${req.file.filename}`,
        originalFileName: req.file.originalname,
        mimeType: req.file.mimetype,
        uploadedBy,
        isPublic,
        tags: tags ? JSON.parse(tags) : [],
        metadata: metadata ? JSON.parse(metadata) : null
      });

      // Get created item with uploader info
      const itemWithUploader = await LibraryItem.findOne({
        where: { id: libraryItem.id },
        include: [
          {
            model: User,
            as: 'uploader',
            attributes: ['id', 'firstName', 'lastName', 'username']
          }
        ]
      });

      res.status(201).json({
        success: true,
        message: 'Library item uploaded successfully',
        data: itemWithUploader
      });
    } catch (error) {
      console.error('Upload library item error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   GET /api/library
// @desc    Get library items with filtering and pagination
// @access  Private
router.get('/', authenticateToken, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 12,
      category,
      subject,
      grade,
      search,
      isPublic,
      uploadedBy
    } = req.query;

    // Build query conditions
    const whereClause = { isActive: true };
    
    if (category) whereClause.category = category;
    if (subject) whereClause.subject = subject;
    if (grade) whereClause.grade = grade;
    if (uploadedBy) whereClause.uploadedBy = uploadedBy;
    
    // Handle public/private filtering based on user role
    if (isPublic !== undefined) {
      if (isPublic === 'true') {
        whereClause.isPublic = true;
      } else if (['Director', 'Staff', 'Admin'].includes(req.user.role.name)) {
        // Admins can see private items
        whereClause.isPublic = false;
      } else {
        // Other users can only see public items
        whereClause.isPublic = true;
      }
    } else {
      // Default: show public items only for non-admin users
      if (!['Director', 'Staff', 'Admin'].includes(req.user.role.name)) {
        whereClause.isPublic = true;
      }
    }
    
    if (search) {
      whereClause.$or = [
        { title: { $like: `%${search}%` } },
        { description: { $like: `%${search}%` } },
        { subject: { $like: `%${search}%` } },
        { tags: { $like: `%${search}%` } }
      ];
    }

    // Get library items with pagination
    const offset = (page - 1) * limit;
    
    const { count, rows: libraryItems } = await LibraryItem.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'uploader',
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
        libraryItems,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalItems: count,
          itemsPerPage: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get library items error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// @route   GET /api/library/:id
// @desc    Get a specific library item by ID
// @access  Private
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const libraryItem = await LibraryItem.findOne({
      where: { id, isActive: true },
      include: [
        {
          model: User,
          as: 'uploader',
          attributes: ['id', 'firstName', 'lastName', 'username']
        }
      ]
    });

    if (!libraryItem) {
      return res.status(404).json({
        success: false,
        message: 'Library item not found'
      });
    }

    // Check access permissions
    if (!libraryItem.canBeAccessedBy(req.user.role.name)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this library item'
      });
    }

    // Increment view count
    await libraryItem.incrementViewCount();

    res.json({
      success: true,
      data: libraryItem
    });
  } catch (error) {
    console.error('Get library item error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// @route   PUT /api/library/:id
// @desc    Update a library item
// @access  Private (Admin, Staff, Uploader)
router.put('/:id', 
  authenticateToken, 
  requireRole(['Admin', 'Staff']),
  validateLibraryItem,
  async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = req.body;

      const libraryItem = await LibraryItem.findOne({
        where: { id, isActive: true }
      });

      if (!libraryItem) {
        return res.status(404).json({
          success: false,
          message: 'Library item not found'
        });
      }

      // Check if user is uploader or has admin privileges
      if (libraryItem.uploadedBy !== req.user.id && !['Admin', 'Staff'].includes(req.user.role.name)) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to update this library item'
        });
      }

      // Parse JSON fields
      if (updateData.tags) {
        updateData.tags = JSON.parse(updateData.tags);
      }
      if (updateData.metadata) {
        updateData.metadata = JSON.parse(updateData.metadata);
      }

      await libraryItem.update(updateData);

      res.json({
        success: true,
        message: 'Library item updated successfully',
        data: libraryItem
      });
    } catch (error) {
      console.error('Update library item error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   DELETE /api/library/:id
// @desc    Delete a library item
// @access  Private (Admin, Staff, Uploader)
router.delete('/:id', 
  authenticateToken, 
  requireRole(['Admin', 'Staff']),
  async (req, res) => {
    try {
      const { id } = req.params;

      const libraryItem = await LibraryItem.findOne({
        where: { id, isActive: true }
      });

      if (!libraryItem) {
        return res.status(404).json({
          success: false,
          message: 'Library item not found'
        });
      }

      // Check if user is uploader or has admin privileges
      if (libraryItem.uploadedBy !== req.user.id && !['Admin', 'Staff'].includes(req.user.role.name)) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to delete this library item'
        });
      }

      // Delete the physical file
      try {
        const filePath = path.join(__dirname, '../../uploads/library', path.basename(libraryItem.filePath));
        await fs.unlink(filePath);
      } catch (fileError) {
        console.warn(`Failed to delete file: ${libraryItem.filePath}`, fileError);
      }

      // Soft delete
      libraryItem.isActive = false;
      await libraryItem.save();

      res.json({
        success: true,
        message: 'Library item deleted successfully'
      });
    } catch (error) {
      console.error('Delete library item error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   POST /api/library/:id/download
// @desc    Download a library item (increment download count)
// @access  Private
router.post('/:id/download', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const libraryItem = await LibraryItem.findOne({
      where: { id, isActive: true }
    });

    if (!libraryItem) {
      return res.status(404).json({
        success: false,
        message: 'Library item not found'
      });
    }

    // Check access permissions
    if (!libraryItem.canBeAccessedBy(req.user.role.name)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied to this library item'
      });
    }

    // Increment download count
    await libraryItem.incrementDownloadCount();

    res.json({
      success: true,
      message: 'Download count updated',
      data: {
        id: libraryItem.id,
        title: libraryItem.title,
        downloadCount: libraryItem.downloadCount,
        downloadUrl: libraryItem.filePath
      }
    });
  } catch (error) {
    console.error('Download library item error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// @route   GET /api/library/categories
// @desc    Get available library categories
// @access  Private
router.get('/categories', authenticateToken, async (req, res) => {
  try {
    const categories = await LibraryItem.findAll({
      attributes: [
        'category',
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
      ],
      where: { isActive: true },
      group: ['category'],
      order: [['category', 'ASC']]
    });

    res.json({
      success: true,
      data: categories
    });
  } catch (error) {
    console.error('Get library categories error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// @route   GET /api/library/subjects
// @desc    Get available library subjects
// @access  Private
router.get('/subjects', authenticateToken, async (req, res) => {
  try {
    const subjects = await LibraryItem.findAll({
      attributes: [
        'subject',
        [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
      ],
      where: { 
        isActive: true,
        subject: { $ne: null }
      },
      group: ['subject'],
      order: [['subject', 'ASC']]
    });

    res.json({
      success: true,
      data: subjects
    });
  } catch (error) {
    console.error('Get library subjects error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// @route   GET /api/library/stats
// @desc    Get library statistics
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

      // Get library statistics
      const totalItems = await LibraryItem.count({
        where: { isActive: true }
      });

      const newItems = await LibraryItem.count({
        where: {
          isActive: true,
          createdAt: {
            $gte: startDate,
            $lte: endDate
          }
        }
      });

      const totalDownloads = await LibraryItem.sum('downloadCount', {
        where: { isActive: true }
      });

      const totalViews = await LibraryItem.sum('viewCount', {
        where: { isActive: true }
      });

      const categoryStats = await LibraryItem.findAll({
        where: { isActive: true },
        attributes: [
          'category',
          [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
        ],
        group: ['category']
      });

      const fileTypeStats = await LibraryItem.findAll({
        where: { isActive: true },
        attributes: [
          'fileType',
          [Sequelize.fn('COUNT', Sequelize.col('id')), 'count']
        ],
        group: ['fileType']
      });

      const topItems = await LibraryItem.findAll({
        where: { isActive: true },
        attributes: ['id', 'title', 'downloadCount', 'viewCount'],
        order: [['downloadCount', 'DESC']],
        limit: 10
      });

      res.json({
        success: true,
        data: {
          period,
          startDate,
          endDate,
          totalItems,
          newItems,
          totalDownloads: totalDownloads || 0,
          totalViews: totalViews || 0,
          categoryBreakdown: categoryStats,
          fileTypeBreakdown: fileTypeStats,
          topItems
        }
      });
    } catch (error) {
      console.error('Get library stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

module.exports = router;
