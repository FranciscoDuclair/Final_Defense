const express = require('express');
const { body, validationResult } = require('express-validator');
const { authenticateToken, requireRole } = require('../middleware/auth');
const { StudyGroup, StudyGroupMember, StudyGroupMessage, Student, User, FCMToken } = require('../models');
const admin = require('firebase-admin');

const router = express.Router();

// FCM Notification Helper for Study Groups
const sendStudyGroupNotification = async (group, message, sender) => {
  try {
    if (!admin.apps.length) {
      console.log('Firebase Admin SDK not initialized');
      return { success: false, message: 'Firebase Admin SDK not initialized' };
    }

    // Get all group members' FCM tokens
    const members = await StudyGroupMember.findAll({
      where: { 
        groupId: group.id,
        isActive: true 
      },
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'firstName', 'lastName']
        }
      ]
    });

    const fcmTokens = [];
    const memberIds = [];

    for (const member of members) {
      if (member.user.id !== sender.id) { // Don't notify sender
        const fcmToken = await FCMToken.findOne({
          where: { userId: member.user.id }
        });
        if (fcmToken) {
          fcmTokens.push(fcmToken.token);
          memberIds.push(member.user.id);
        }
      }
    }

    if (fcmTokens.length === 0) {
      return { success: false, message: 'No FCM tokens found' };
    }

    const notificationMessage = {
      notification: {
        title: `New message in ${group.name}`,
        body: `${sender.firstName}: ${message.content.substring(0, 100)}${message.content.length > 100 ? '...' : ''}`,
        imageUrl: group.coverImage || null
      },
      data: {
        type: 'study_group_message',
        groupId: group.id.toString(),
        groupName: group.name,
        messageId: message.id.toString(),
        senderId: sender.id.toString(),
        senderName: sender.firstName
      },
      tokens: fcmTokens
    };

    const response = await admin.messaging().sendMulticast(notificationMessage);
    
    return {
      success: true,
      successCount: response.successCount,
      failureCount: response.failureCount,
      notifiedMembers: memberIds.length
    };
  } catch (error) {
    console.error('Study group FCM notification error:', error);
    return { success: false, message: error.message };
  }
};

// Validation middleware
const validateStudyGroup = [
  body('name').isLength({ min: 3, max: 100 }).withMessage('Name must be 3-100 characters'),
  body('description').optional().isLength({ max: 500 }).withMessage('Description too long'),
  body('subject').notEmpty().withMessage('Subject is required'),
  body('grade').optional().isString().withMessage('Grade must be a string'),
  body('maxMembers').optional().isInt({ min: 2, max: 100 }).withMessage('Max members must be 2-100'),
  body('isPrivate').optional().isBoolean().withMessage('isPrivate must be boolean'),
  body('rules').optional().isLength({ max: 1000 }).withMessage('Rules too long')
];

const validateMessage = [
  body('content').notEmpty().withMessage('Message content is required'),
  body('messageType').optional().isIn(['Text', 'Image', 'File', 'Link', 'System']).withMessage('Invalid message type'),
  body('replyTo').optional().isInt().withMessage('Reply ID must be an integer')
];

// @route   POST /api/study-groups
// @desc    Create a new study group
// @access  Private (Teacher, Admin, Staff)
router.post('/', 
  authenticateToken, 
  requireRole(['Teacher', 'Admin', 'Staff']),
  validateStudyGroup,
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
        name,
        description,
        subject,
        grade,
        maxMembers = 30,
        isPrivate = false,
        rules,
        meetingSchedule,
        metadata
      } = req.body;

      const createdBy = req.user.id;

      // Create study group
      const studyGroup = await StudyGroup.create({
        name,
        description,
        subject,
        grade,
        maxMembers,
        createdBy,
        isPrivate,
        rules,
        meetingSchedule: meetingSchedule ? JSON.parse(meetingSchedule) : null,
        metadata: metadata ? JSON.parse(metadata) : null
      });

      // Generate join code if not private
      if (!isPrivate) {
        await studyGroup.generateJoinCode();
      }

      // Get created group with creator info
      const groupWithCreator = await StudyGroup.findOne({
        where: { id: studyGroup.id },
        include: [
          {
            model: User,
            as: 'creator',
            attributes: ['id', 'firstName', 'lastName', 'username']
          }
        ]
      });

      res.status(201).json({
        success: true,
        message: 'Study group created successfully',
        data: groupWithCreator
      });
    } catch (error) {
      console.error('Create study group error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   GET /api/study-groups
// @desc    Get study groups with filtering and pagination
// @access  Private
router.get('/', authenticateToken, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      subject,
      grade,
      isPrivate,
      search,
      createdBy
    } = req.query;

    // Build query conditions
    const whereClause = { isActive: true };
    
    if (subject) whereClause.subject = subject;
    if (grade) whereClause.grade = grade;
    if (isPrivate !== undefined) whereClause.isPrivate = isPrivate === 'true';
    if (createdBy) whereClause.createdBy = createdBy;
    
    if (search) {
      whereClause.$or = [
        { name: { $like: `%${search}%` } },
        { description: { $like: `%${search}%` } },
        { subject: { $like: `%${search}%` } }
      ];
    }

    // Get study groups with pagination
    const offset = (page - 1) * limit;
    
    const { count, rows: studyGroups } = await StudyGroup.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: User,
          as: 'creator',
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
        studyGroups,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalItems: count,
          itemsPerPage: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get study groups error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// @route   GET /api/study-groups/:id
// @desc    Get a specific study group by ID
// @access  Private
router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;

    const studyGroup = await StudyGroup.findOne({
      where: { id, isActive: true },
      include: [
        {
          model: User,
          as: 'creator',
          attributes: ['id', 'firstName', 'lastName', 'username']
        },
        {
          model: Student,
          as: 'members',
          attributes: ['id', 'studentId', 'firstName', 'lastName', 'grade', 'section'],
          through: {
            attributes: ['joinedAt', 'role', 'lastSeenAt', 'messageCount']
          }
        }
      ]
    });

    if (!studyGroup) {
      return res.status(404).json({
        success: false,
        message: 'Study group not found'
      });
    }

    res.json({
      success: true,
      data: studyGroup
    });
  } catch (error) {
    console.error('Get study group error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// @route   PUT /api/study-groups/:id
// @desc    Update a study group
// @access  Private (Creator, Admin, Staff)
router.put('/:id', 
  authenticateToken, 
  requireRole(['Admin', 'Staff']),
  validateStudyGroup,
  async (req, res) => {
    try {
      const { id } = req.params;
      const updateData = req.body;

      const studyGroup = await StudyGroup.findOne({
        where: { id, isActive: true }
      });

      if (!studyGroup) {
        return res.status(404).json({
          success: false,
          message: 'Study group not found'
        });
      }

      // Check if user is creator or has admin privileges
      if (studyGroup.createdBy !== req.user.id && !['Admin', 'Staff'].includes(req.user.role.name)) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to update this study group'
        });
      }

      await studyGroup.update(updateData);

      res.json({
        success: true,
        message: 'Study group updated successfully',
        data: studyGroup
      });
    } catch (error) {
      console.error('Update study group error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   DELETE /api/study-groups/:id
// @desc    Delete a study group
// @access  Private (Creator, Admin, Staff)
router.delete('/:id', 
  authenticateToken, 
  requireRole(['Admin', 'Staff']),
  async (req, res) => {
    try {
      const { id } = req.params;

      const studyGroup = await StudyGroup.findOne({
        where: { id, isActive: true }
      });

      if (!studyGroup) {
        return res.status(404).json({
          success: false,
          message: 'Study group not found'
        });
      }

      // Check if user is creator or has admin privileges
      if (studyGroup.createdBy !== req.user.id && !['Admin', 'Staff'].includes(req.user.role.name)) {
        return res.status(403).json({
          success: false,
          message: 'Not authorized to delete this study group'
        });
      }

      // Soft delete
      studyGroup.isActive = false;
      await studyGroup.save();

      res.json({
        success: true,
        message: 'Study group deleted successfully'
      });
    } catch (error) {
      console.error('Delete study group error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   POST /api/study-groups/:id/join
// @desc    Join a study group
// @access  Private (Student)
router.post('/:id/join', 
  authenticateToken, 
  requireRole(['Student']),
  async (req, res) => {
    try {
      const { id } = req.params;
      const { joinCode } = req.body;

      const studyGroup = await StudyGroup.findOne({
        where: { id, isActive: true }
      });

      if (!studyGroup) {
        return res.status(404).json({
          success: false,
          message: 'Study group not found'
        });
      }

      // Check if group is full
      if (studyGroup.isFull()) {
        return res.status(400).json({
          success: false,
          message: 'Study group is full'
        });
      }

      // Check if private group requires join code
      if (studyGroup.isPrivate && studyGroup.joinCode !== joinCode) {
        return res.status(400).json({
          success: false,
          message: 'Invalid join code'
        });
      }

      // Check if student is already a member
      const existingMember = await StudyGroupMember.findOne({
        where: {
          groupId: id,
          studentId: req.user.id,
          isActive: true
        }
      });

      if (existingMember) {
        return res.status(400).json({
          success: false,
          message: 'Already a member of this study group'
        });
      }

      // Add student to group
      await StudyGroupMember.create({
        groupId: id,
        studentId: req.user.id,
        role: 'Member'
      });

      // Update member count
      await studyGroup.incrementMemberCount();

      res.json({
        success: true,
        message: 'Successfully joined study group',
        data: {
          groupId: id,
          groupName: studyGroup.name,
          role: 'Member'
        }
      });
    } catch (error) {
      console.error('Join study group error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   POST /api/study-groups/:id/leave
// @desc    Leave a study group
// @access  Private (Student)
router.post('/:id/leave', 
  authenticateToken, 
  requireRole(['Student']),
  async (req, res) => {
    try {
      const { id } = req.params;

      const membership = await StudyGroupMember.findOne({
        where: {
          groupId: id,
          studentId: req.user.id,
          isActive: true
        }
      });

      if (!membership) {
        return res.status(400).json({
          success: false,
          message: 'Not a member of this study group'
        });
      }

      // Deactivate membership
      membership.isActive = false;
      await membership.save();

      // Update member count
      const studyGroup = await StudyGroup.findByPk(id);
      if (studyGroup) {
        await studyGroup.decrementMemberCount();
      }

      res.json({
        success: true,
        message: 'Successfully left study group'
      });
    } catch (error) {
      console.error('Leave study group error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   GET /api/study-groups/:id/members
// @desc    Get study group members
// @access  Private
router.get('/:id/members', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 20 } = req.query;

    const studyGroup = await StudyGroup.findOne({
      where: { id, isActive: true }
    });

    if (!studyGroup) {
      return res.status(404).json({
        success: false,
        message: 'Study group not found'
      });
    }

    const offset = (page - 1) * limit;

    const { count, rows: members } = await StudyGroupMember.findAndCountAll({
      where: { groupId: id, isActive: true },
      include: [
        {
          model: Student,
          as: 'student',
          attributes: ['id', 'studentId', 'firstName', 'lastName', 'grade', 'section', 'profileImage']
        }
      ],
      order: [['joinedAt', 'ASC']],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    const totalPages = Math.ceil(count / limit);

    res.json({
      success: true,
      data: {
        members,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalItems: count,
          itemsPerPage: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get study group members error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// @route   POST /api/study-groups/:id/messages
// @desc    Send a message to study group
// @access  Private (Group members)
router.post('/:id/messages', 
  authenticateToken, 
  validateMessage,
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

      const { id } = req.params;
      const { content, messageType = 'Text', replyTo, attachments } = req.body;

      // Check if user is a member of the group
      const membership = await StudyGroupMember.findOne({
        where: {
          groupId: id,
          studentId: req.user.id,
          isActive: true
        }
      });

      if (!membership) {
        return res.status(403).json({
          success: false,
          message: 'Not a member of this study group'
        });
      }

      // Create message
      const message = await StudyGroupMessage.create({
        groupId: id,
        senderId: req.user.id,
        senderType: req.user.role.name === 'Teacher' ? 'Teacher' : 'Student',
        messageType,
        content,
        replyTo: replyTo || null,
        attachments: attachments ? JSON.parse(attachments) : null
      });

      // Update group activity
      const studyGroup = await StudyGroup.findByPk(id);
      if (studyGroup) {
        await studyGroup.updateLastActivity();
      }

      // Update member message count
      await membership.incrementMessageCount();

      // Get message with sender info
      const messageWithSender = await StudyGroupMessage.findOne({
        where: { id: message.id },
        include: [
          {
            model: StudyGroup,
            as: 'group',
            attributes: ['id', 'name']
          }
        ]
      });

      // Send FCM notification to group members
      try {
        const studyGroup = await StudyGroup.findByPk(id);
        const sender = await User.findByPk(req.user.id);
        if (studyGroup && sender) {
          await sendStudyGroupNotification(studyGroup, messageWithSender, sender);
        }
      } catch (fcmError) {
        console.error('FCM notification failed:', fcmError);
        // Don't fail the request if FCM fails
      }

      res.status(201).json({
        success: true,
        message: 'Message sent successfully',
        data: messageWithSender
      });
    } catch (error) {
      console.error('Send message error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   GET /api/study-groups/:id/messages
// @desc    Get study group messages
// @access  Private (Group members)
router.get('/:id/messages', authenticateToken, async (req, res) => {
  try {
    const { id } = req.params;
    const { page = 1, limit = 50, search } = req.query;

    // Check if user is a member of the group
    const membership = await StudyGroupMember.findOne({
      where: {
        groupId: id,
        studentId: req.user.id,
        isActive: true
      }
    });

    if (!membership) {
      return res.status(403).json({
        success: false,
        message: 'Not a member of this study group'
      });
    }

    // Build query conditions
    const whereClause = { groupId: id, isDeleted: false };
    
    if (search) {
      whereClause.content = { $like: `%${search}%` };
    }

    const offset = (page - 1) * limit;

    const { count, rows: messages } = await StudyGroupMessage.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: StudyGroup,
          as: 'group',
          attributes: ['id', 'name']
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
        messages,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalItems: count,
          itemsPerPage: parseInt(limit)
        }
      }
    });
  } catch (error) {
    console.error('Get study group messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// @route   PUT /api/study-groups/:id/messages/:messageId
// @desc    Edit a study group message
// @access  Private (Message sender, Moderators)
router.put('/:id/messages/:messageId', 
  authenticateToken, 
  async (req, res) => {
    try {
      const { id, messageId } = req.params;
      const { content } = req.body;

      if (!content) {
        return res.status(400).json({
          success: false,
          message: 'Message content is required'
        });
      }

      const message = await StudyGroupMessage.findOne({
        where: { id: messageId, groupId: id, isDeleted: false }
      });

      if (!message) {
        return res.status(404).json({
          success: false,
          message: 'Message not found'
        });
      }

      // Check if user can edit the message
      const membership = await StudyGroupMember.findOne({
        where: {
          groupId: id,
          studentId: req.user.id,
          isActive: true
        }
      });

      if (!membership) {
        return res.status(403).json({
          success: false,
          message: 'Not a member of this study group'
        });
      }

      const canEdit = message.canBeEdited(req.user.id, membership.isModerator());
      if (!canEdit) {
        return res.status(403).json({
          success: false,
          message: 'Cannot edit this message'
        });
      }

      // Update message
      message.content = content;
      await message.markAsEdited();

      res.json({
        success: true,
        message: 'Message updated successfully',
        data: message
      });
    } catch (error) {
      console.error('Edit message error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   DELETE /api/study-groups/:id/messages/:messageId
// @desc    Delete a study group message
// @access  Private (Message sender, Moderators)
router.delete('/:id/messages/:messageId', 
  authenticateToken, 
  async (req, res) => {
    try {
      const { id, messageId } = req.params;

      const message = await StudyGroupMessage.findOne({
        where: { id: messageId, groupId: id, isDeleted: false }
      });

      if (!message) {
        return res.status(404).json({
          success: false,
          message: 'Message not found'
        });
      }

      // Check if user can delete the message
      const membership = await StudyGroupMember.findOne({
        where: {
          groupId: id,
          studentId: req.user.id,
          isActive: true
        }
      });

      if (!membership) {
        return res.status(403).json({
          success: false,
          message: 'Not a member of this study group'
        });
      }

      const canDelete = message.canBeDeleted(req.user.id, membership.isModerator());
      if (!canDelete) {
        return res.status(403).json({
          success: false,
          message: 'Cannot delete this message'
        });
      }

      // Soft delete message
      await message.softDelete(req.user.id);

      res.json({
        success: true,
        message: 'Message deleted successfully'
      });
    } catch (error) {
      console.error('Delete message error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

module.exports = router;
