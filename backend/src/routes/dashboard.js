const express = require('express');
const { authenticateToken, requireRole, requirePermission } = require('../middleware/auth');
const { 
  User, 
  Role, 
  Student, 
  Parent, 
  Notification, 
  StudyGroup, 
  StudyGroupMember, 
  StudyGroupMessage, 
  LibraryItem, 
  VerificationLog, 
  FCMToken 
} = require('../models');
const { Op } = require('sequelize');

const router = express.Router();

// @route   GET /api/dashboard/overview
// @desc    Get dashboard overview data based on user role
// @access  Private
router.get('/overview', authenticateToken, async (req, res) => {
  try {
    const userRole = req.user.role.name;
    const userId = req.user.id;
    
    // Simplified data structure for immediate testing
    let overviewData = {
      totalUsers: 0,
      activeStudents: 0,
      notificationsSent: 0,
      studyGroups: 0,
      unreadNotifications: 0
    };

    try {
      // Get basic counts with error handling
      const [totalUsers, activeStudents, notificationsSent, studyGroups] = await Promise.all([
        User.count().catch(() => 0),
        Student.count({ where: { isActive: true } }).catch(() => 0),
        Notification.count().catch(() => 0),
        StudyGroup.count({ where: { isActive: true } }).catch(() => 0)
      ]);

      overviewData = {
        totalUsers,
        activeStudents,
        notificationsSent,
        studyGroups,
        unreadNotifications: 0
      };
    } catch (dbError) {
      console.error('Database query error:', dbError);
      // Continue with default values
    }

    res.json({
      success: true,
      data: overviewData
    });
  } catch (error) {
    console.error('Dashboard overview error:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error'
    });
  }
});

// @route   GET /api/dashboard/verification-stats
// @desc    Get verification statistics
// @access  Private (Director, Admin, Staff, Teacher, Gate Man)
router.get('/verification-stats', 
  authenticateToken, 
  requireRole(['Director', 'Admin', 'Staff', 'Teacher', 'Gate Man']),
  async (req, res) => {
    try {
      const { period = 'month', grade, section } = req.query;
      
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

      // Build where clause
      const whereClause = {
        createdAt: {
          [Op.gte]: startDate,
          [Op.lte]: endDate
        }
      };

      if (grade) whereClause['$Student.grade$'] = grade;
      if (section) whereClause['$Student.section$'] = section;

      // Get verification statistics
      const totalVerifications = await VerificationLog.count({
        where: whereClause,
        include: [
          {
            model: Student,
            as: 'student',
            attributes: ['grade', 'section']
          }
        ]
      });

      const successfulVerifications = await VerificationLog.count({
        where: {
          ...whereClause,
          isSuccessful: true
        },
        include: [
          {
            model: Student,
            as: 'student',
            attributes: ['grade', 'section']
          }
        ]
      });

      const failedVerifications = await VerificationLog.count({
        where: {
          ...whereClause,
          isSuccessful: false
        },
        include: [
          {
            model: Student,
            as: 'student',
            attributes: ['grade', 'section']
          }
        ]
      });

      // Get verification method breakdown
      const methodBreakdown = await VerificationLog.findAll({
        where: whereClause,
        attributes: [
          'verificationMethod',
          [Op.fn('COUNT', Op.col('id')), 'count']
        ],
        group: ['verificationMethod'],
        include: [
          {
            model: Student,
            as: 'student',
            attributes: ['grade', 'section']
          }
        ]
      });

      // Get daily verification trends
      const dailyTrends = await VerificationLog.findAll({
        where: whereClause,
        attributes: [
          [Op.fn('DATE', Op.col('createdAt')), 'date'],
          [Op.fn('COUNT', Op.col('id')), 'count'],
          [Op.fn('SUM', Op.literal('CASE WHEN isSuccessful = 1 THEN 1 ELSE 0 END')), 'successful'],
          [Op.fn('SUM', Op.literal('CASE WHEN isSuccessful = 0 THEN 1 ELSE 0 END')), 'failed']
        ],
        group: [Op.fn('DATE', Op.col('createdAt'))],
        order: [[Op.fn('DATE', Op.col('createdAt')), 'ASC']],
        include: [
          {
            model: Student,
            as: 'student',
            attributes: ['grade', 'section']
          }
        ]
      });

      // Get top verifiers
      const topVerifiers = await VerificationLog.findAll({
        where: whereClause,
        attributes: [
          'verifiedBy',
          [Op.fn('COUNT', Op.col('id')), 'verificationCount']
        ],
        group: ['verifiedBy'],
        order: [[Op.fn('COUNT', Op.col('id')), 'DESC']],
        limit: 10,
        include: [
          {
            model: User,
            as: 'verifier',
            attributes: ['firstName', 'lastName', 'username']
          }
        ]
      });

      res.json({
        success: true,
        data: {
          period,
          startDate,
          endDate,
          totalVerifications,
          successfulVerifications,
          failedVerifications,
          successRate: totalVerifications > 0 ? (successfulVerifications / totalVerifications * 100).toFixed(2) : 0,
          methodBreakdown,
          dailyTrends,
          topVerifiers
        }
      });
    } catch (error) {
      console.error('Verification stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   GET /api/dashboard/notification-stats
// @desc    Get notification statistics
// @access  Private (Admin, Staff)
router.get('/notification-stats', 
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

      // Get notification statistics
      const totalNotifications = await Notification.count({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          }
        }
      });

      const sentNotifications = await Notification.count({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          },
          sentAt: {
            [Op.ne]: null
          }
        }
      });

      const scheduledNotifications = await Notification.count({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          },
          scheduledAt: {
            [Op.gt]: new Date()
          }
        }
      });

      // Get notification type breakdown
      const typeBreakdown = await Notification.findAll({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          }
        },
        attributes: [
          'type',
          [Op.fn('COUNT', Op.col('id')), 'count']
        ],
        group: ['type']
      });

      // Get priority breakdown
      const priorityBreakdown = await Notification.findAll({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          }
        },
        attributes: [
          'priority',
          [Op.fn('COUNT', Op.col('id')), 'count']
        ],
        group: ['priority']
      });

      // Get daily notification trends
      const dailyTrends = await Notification.findAll({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          }
        },
        attributes: [
          [Op.fn('DATE', Op.col('createdAt')), 'date'],
          [Op.fn('COUNT', Op.col('id')), 'count']
        ],
        group: [Op.fn('DATE', Op.col('createdAt'))],
        order: [[Op.fn('DATE', Op.col('createdAt')), 'ASC']]
      });

      // Get top senders
      const topSenders = await Notification.findAll({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          }
        },
        attributes: [
          'senderId',
          [Op.fn('COUNT', Op.col('id')), 'notificationCount']
        ],
        group: ['senderId'],
        order: [[Op.fn('COUNT', Op.col('id')), 'DESC']],
        limit: 10,
        include: [
          {
            model: User,
            as: 'sender',
            attributes: ['firstName', 'lastName', 'username']
          }
        ]
      });

      res.json({
        success: true,
        data: {
          period,
          startDate,
          endDate,
          totalNotifications,
          sentNotifications,
          scheduledNotifications,
          deliveryRate: totalNotifications > 0 ? (sentNotifications / totalNotifications * 100).toFixed(2) : 0,
          typeBreakdown,
          priorityBreakdown,
          dailyTrends,
          topSenders
        }
      });
    } catch (error) {
      console.error('Notification stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   GET /api/dashboard/study-group-stats
// @desc    Get study group statistics
// @access  Private (Director, Admin, Staff, Teacher)
router.get('/study-group-stats', 
  authenticateToken, 
  requireRole(['Director', 'Admin', 'Staff', 'Teacher']),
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

      // Get study group statistics
      const totalGroups = await StudyGroup.count({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          }
        }
      });

      const activeGroups = await StudyGroup.count({
        where: {
          isActive: true,
          lastActivityAt: {
            [Op.gte]: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) // Last 7 days
          }
        }
      });

      const totalMembers = await StudyGroupMember.count({
        where: {
          joinedAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          }
        }
      });

      const totalMessages = await StudyGroupMessage.count({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          }
        }
      });

      // Get subject breakdown
      const subjectBreakdown = await StudyGroup.findAll({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          }
        },
        attributes: [
          'subject',
          [Op.fn('COUNT', Op.col('id')), 'count']
        ],
        group: ['subject']
      });

      // Get grade breakdown
      const gradeBreakdown = await StudyGroup.findAll({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          }
        },
        attributes: [
          'grade',
          [Op.fn('COUNT', Op.col('id')), 'count']
        ],
        group: ['grade']
      });

      // Get daily activity trends
      const dailyTrends = await StudyGroupMessage.findAll({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          }
        },
        attributes: [
          [Op.fn('DATE', Op.col('createdAt')), 'date'],
          [Op.fn('COUNT', Op.col('id')), 'messageCount']
        ],
        group: [Op.fn('DATE', Op.col('createdAt'))],
        order: [[Op.fn('DATE', Op.col('createdAt')), 'ASC']]
      });

      // Get top active groups
      const topActiveGroups = await StudyGroup.findAll({
        where: {
          isActive: true
        },
        attributes: [
          'id',
          'name',
          'subject',
          'grade',
          'memberCount',
          'lastActivityAt'
        ],
        order: [['lastActivityAt', 'DESC']],
        limit: 10
      });

      res.json({
        success: true,
        data: {
          period,
          startDate,
          endDate,
          totalGroups,
          activeGroups,
          totalMembers,
          totalMessages,
          averageMembersPerGroup: totalGroups > 0 ? (totalMembers / totalGroups).toFixed(2) : 0,
          averageMessagesPerGroup: totalGroups > 0 ? (totalMessages / totalGroups).toFixed(2) : 0,
          subjectBreakdown,
          gradeBreakdown,
          dailyTrends,
          topActiveGroups
        }
      });
    } catch (error) {
      console.error('Study group stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   GET /api/dashboard/library-stats
// @desc    Get library statistics
// @access  Private (Director, Admin, Staff)
router.get('/library-stats', 
  authenticateToken, 
  requireRole(['Director', 'Admin', 'Staff']),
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
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          },
          isActive: true
        }
      });

      const totalDownloads = await LibraryItem.sum('downloadCount', {
        where: { isActive: true }
      });

      const totalViews = await LibraryItem.sum('viewCount', {
        where: { isActive: true }
      });

      // Get category breakdown
      const categoryBreakdown = await LibraryItem.findAll({
        where: { isActive: true },
        attributes: [
          'category',
          [Op.fn('COUNT', Op.col('id')), 'count']
        ],
        group: ['category']
      });

      // Get file type breakdown
      const fileTypeBreakdown = await LibraryItem.findAll({
        where: { isActive: true },
        attributes: [
          'fileType',
          [Op.fn('COUNT', Op.col('id')), 'count']
        ],
        group: ['fileType']
      });

      // Get daily upload trends
      const dailyUploadTrends = await LibraryItem.findAll({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          },
          isActive: true
        },
        attributes: [
          [Op.fn('DATE', Op.col('createdAt')), 'date'],
          [Op.fn('COUNT', Op.col('id')), 'uploadCount']
        ],
        group: [Op.fn('DATE', Op.col('createdAt'))],
        order: [[Op.fn('DATE', Op.col('createdAt')), 'ASC']]
      });

      // Get top items
      const topDownloadedItems = await LibraryItem.findAll({
        where: { isActive: true },
        attributes: ['id', 'title', 'category', 'downloadCount', 'viewCount'],
        order: [['downloadCount', 'DESC']],
        limit: 10
      });

      const topViewedItems = await LibraryItem.findAll({
        where: { isActive: true },
        attributes: ['id', 'title', 'category', 'downloadCount', 'viewCount'],
        order: [['viewCount', 'DESC']],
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
          averageDownloadsPerItem: totalItems > 0 ? (totalDownloads / totalItems).toFixed(2) : 0,
          averageViewsPerItem: totalItems > 0 ? (totalViews / totalItems).toFixed(2) : 0,
          categoryBreakdown,
          fileTypeBreakdown,
          dailyUploadTrends,
          topDownloadedItems,
          topViewedItems
        }
      });
    } catch (error) {
      console.error('Library stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// Helper functions for different role overviews
async function getDirectorOverview(startOfDay, startOfWeek, startOfMonth) {
  const [
    totalUsers,
    activeUsers,
    totalStudents,
    totalParents,
    totalNotifications,
    totalVerifications,
    totalStudyGroups,
    totalLibraryItems
  ] = await Promise.all([
    User.count(),
    User.count({ where: { isActive: true } }),
    Student.count({ where: { isActive: true } }),
    Parent.count({ where: { isActive: true } }),
    Notification.count(),
    VerificationLog.count(),
    StudyGroup.count({ where: { isActive: true } }),
    LibraryItem.count({ where: { isActive: true } })
  ]);

  const [
    newUsersThisMonth,
    newStudentsThisMonth,
    verificationsToday,
    notificationsToday
  ] = await Promise.all([
    User.count({
      where: { createdAt: { [Op.gte]: startOfMonth } }
    }),
    Student.count({
      where: { createdAt: { [Op.gte]: startOfMonth } }
    }),
    VerificationLog.count({
      where: { createdAt: { [Op.gte]: startOfDay } }
    }),
    Notification.count({
      where: { createdAt: { [Op.gte]: startOfDay } }
    })
  ]);

  return {
    totalUsers,
    activeUsers,
    totalStudents,
    totalParents,
    totalNotifications,
    totalVerifications,
    totalStudyGroups,
    totalLibraryItems,
    newUsersThisMonth,
    newStudentsThisMonth,
    verificationsToday,
    notificationsToday,
    systemHealth: 'operational',
    lastBackup: new Date().toISOString()
  };
}

async function getStaffOverview(startOfDay, startOfWeek, startOfMonth) {
  const [
    totalUsers,
    activeUsers,
    totalStudents,
    totalParents,
    totalNotifications,
    totalVerifications,
    totalStudyGroups,
    totalLibraryItems
  ] = await Promise.all([
    User.count(),
    User.count({ where: { isActive: true } }),
    Student.count({ where: { isActive: true } }),
    Parent.count({ where: { isActive: true } }),
    Notification.count(),
    VerificationLog.count(),
    StudyGroup.count({ where: { isActive: true } }),
    LibraryItem.count({ where: { isActive: true } })
  ]);

  const [
    newUsersThisMonth,
    verificationsToday,
    notificationsToday,
    pendingNotifications
  ] = await Promise.all([
    User.count({
      where: { createdAt: { [Op.gte]: startOfMonth } }
    }),
    VerificationLog.count({
      where: { createdAt: { [Op.gte]: startOfDay } }
    }),
    Notification.count({
      where: { createdAt: { [Op.gte]: startOfDay } }
    }),
    Notification.count({
      where: {
        sentAt: null,
        scheduledAt: { [Op.lte]: new Date() }
      }
    })
  ]);

  return {
    totalUsers,
    activeUsers,
    totalStudents,
    totalParents,
    totalNotifications,
    totalVerifications,
    totalStudyGroups,
    totalLibraryItems,
    newUsersThisMonth,
    verificationsToday,
    notificationsToday,
    pendingNotifications
  };
}

async function getTeacherOverview(userId, startOfDay, startOfWeek, startOfMonth) {
  const [
    myStudyGroups,
    totalStudents,
    verificationsToday,
    notificationsToday
  ] = await Promise.all([
    StudyGroup.count({
      where: { createdBy: userId, isActive: true }
    }),
    StudyGroupMember.count({
      include: [{
        model: StudyGroup,
        as: 'group',
        where: { createdBy: userId, isActive: true }
      }]
    }),
    VerificationLog.count({
      where: { 
        verifiedBy: userId,
        createdAt: { [Op.gte]: startOfDay }
      }
    }),
    Notification.count({
      where: { 
        senderId: userId,
        createdAt: { [Op.gte]: startOfDay }
      }
    })
  ]);

  return {
    myStudyGroups,
    totalStudents,
    verificationsToday,
    notificationsToday,
    recentActivity: 'active'
  };
}

async function getGateManOverview(userId, startOfDay, startOfWeek, startOfMonth) {
  const [
    verificationsToday,
    verificationsThisWeek,
    verificationsThisMonth,
    successRate
  ] = await Promise.all([
    VerificationLog.count({
      where: { 
        verifiedBy: userId,
        createdAt: { [Op.gte]: startOfDay }
      }
    }),
    VerificationLog.count({
      where: { 
        verifiedBy: userId,
        createdAt: { [Op.gte]: startOfWeek }
      }
    }),
    VerificationLog.count({
      where: { 
        verifiedBy: userId,
        createdAt: { [Op.gte]: startOfMonth }
      }
    }),
    VerificationLog.count({
      where: { 
        verifiedBy: userId,
        isSuccessful: true,
        createdAt: { [Op.gte]: startOfMonth }
      }
    })
  ]);

  const totalVerificationsThisMonth = await VerificationLog.count({
    where: { 
      verifiedBy: userId,
      createdAt: { [Op.gte]: startOfMonth }
    }
  });

  return {
    verificationsToday,
    verificationsThisWeek,
    verificationsThisMonth,
    successRate: totalVerificationsThisMonth > 0 ? (successRate / totalVerificationsThisMonth * 100).toFixed(2) : 0,
    status: 'active'
  };
}

async function getStudentOverview(userId, startOfDay, startOfWeek, startOfMonth) {
  const [
    myStudyGroups,
    unreadMessages,
    libraryItemsAccessed
  ] = await Promise.all([
    StudyGroupMember.count({
      where: { 
        studentId: userId,
        isActive: true
      }
    }),
    StudyGroupMessage.count({
      include: [{
        model: StudyGroup,
        as: 'group',
        include: [{
          model: StudyGroupMember,
          as: 'members',
          where: { studentId: userId }
        }]
      }],
      where: {
        readBy: {
          [Op.not]: { [Op.contains]: [userId] }
        }
      }
    }),
    LibraryItem.count({
      where: { 
        isActive: true,
        isPublic: true
      }
    })
  ]);

  return {
    myStudyGroups,
    unreadMessages,
    libraryItemsAccessed,
    status: 'active'
  };
}

// @route   GET /api/dashboard/notification-stats
// @desc    Get notification statistics
// @access  Private (Director, Admin, Staff, Teacher)
router.get('/notification-stats', 
  authenticateToken, 
  requireRole(['Director', 'Admin', 'Staff', 'Teacher']),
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

      // Get notification statistics
      const totalNotifications = await Notification.count({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          },
          isActive: true
        }
      });

      const sentNotifications = await Notification.count({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          },
          isActive: true,
          isSent: true
        }
      });

      const pendingNotifications = await Notification.count({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          },
          isActive: true,
          isSent: false
        }
      });

      // Get notification type breakdown
      const typeBreakdown = await Notification.findAll({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          },
          isActive: true
        },
        attributes: [
          'type',
          [Op.fn('COUNT', Op.col('id')), 'count']
        ],
        group: ['type']
      });

      res.json({
        success: true,
        data: {
          total: totalNotifications,
          sent: sentNotifications,
          pending: pendingNotifications,
          typeBreakdown: typeBreakdown.map(item => ({
            type: item.type,
            count: parseInt(item.dataValues.count)
          }))
        }
      });
    } catch (error) {
      console.error('Notification stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   GET /api/dashboard/study-group-stats
// @desc    Get study group statistics
// @access  Private (Director, Admin, Staff, Teacher)
router.get('/study-group-stats', 
  authenticateToken, 
  requireRole(['Director', 'Admin', 'Staff', 'Teacher']),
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

      // Get study group statistics
      const totalGroups = await StudyGroup.count({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          },
          isActive: true
        }
      });

      const activeGroups = await StudyGroup.count({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          },
          isActive: true,
          status: 'active'
        }
      });

      const totalMembers = await StudyGroupMember.count({
        include: [{
          model: StudyGroup,
          as: 'group',
          where: {
            createdAt: {
              [Op.gte]: startDate,
              [Op.lte]: endDate
            },
            isActive: true
          }
        }],
        where: {
          isActive: true
        }
      });

      const totalMessages = await StudyGroupMessage.count({
        include: [{
          model: StudyGroup,
          as: 'group',
          where: {
            createdAt: {
              [Op.gte]: startDate,
              [Op.lte]: endDate
            },
            isActive: true
          }
        }]
      });

      res.json({
        success: true,
        data: {
          totalGroups,
          activeGroups,
          totalMembers,
          totalMessages,
          averageMembersPerGroup: totalGroups > 0 ? (totalMembers / totalGroups).toFixed(1) : 0
        }
      });
    } catch (error) {
      console.error('Study group stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

// @route   GET /api/dashboard/library-stats
// @desc    Get library statistics
// @access  Private (Admin, Staff, Teacher)
router.get('/library-stats', 
  authenticateToken, 
  requireRole(['Admin', 'Staff', 'Teacher']),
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
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          },
          isActive: true
        }
      });

      const publicItems = await LibraryItem.count({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          },
          isActive: true,
          isPublic: true
        }
      });

      const privateItems = await LibraryItem.count({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          },
          isActive: true,
          isPublic: false
        }
      });

      // Get category breakdown
      const categoryBreakdown = await LibraryItem.findAll({
        where: {
          createdAt: {
            [Op.gte]: startDate,
            [Op.lte]: endDate
          },
          isActive: true
        },
        attributes: [
          'category',
          [Op.fn('COUNT', Op.col('id')), 'count']
        ],
        group: ['category']
      });

      res.json({
        success: true,
        data: {
          total: totalItems,
          public: publicItems,
          private: privateItems,
          categoryBreakdown: categoryBreakdown.map(item => ({
            category: item.category,
            count: parseInt(item.dataValues.count)
          }))
        }
      });
    } catch (error) {
      console.error('Library stats error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
);

module.exports = router;
