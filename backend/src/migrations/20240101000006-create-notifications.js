'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('notifications', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      title: {
        type: Sequelize.STRING(200),
        allowNull: false
      },
      message: {
        type: Sequelize.TEXT,
        allowNull: false
      },
      type: {
        type: Sequelize.ENUM('General', 'Academic', 'Attendance', 'Behavior', 'Emergency', 'Library', 'StudyGroup'),
        allowNull: false,
        defaultValue: 'General'
      },
      priority: {
        type: Sequelize.ENUM('Low', 'Normal', 'High', 'Urgent'),
        allowNull: false,
        defaultValue: 'Normal'
      },
      senderId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT'
      },
      targetType: {
        type: Sequelize.ENUM('All', 'Role', 'Grade', 'Section', 'StudyGroup', 'Individual'),
        allowNull: false,
        defaultValue: 'All'
      },
      targetIds: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Array of target IDs based on targetType'
      },
      attachments: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Array of file attachments with metadata'
      },
      scheduledAt: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'When to send the notification (for scheduled notifications)'
      },
      sentAt: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'When the notification was actually sent'
      },
      deliveryStatus: {
        type: Sequelize.ENUM('Pending', 'Sending', 'Sent', 'Failed', 'Cancelled'),
        allowNull: false,
        defaultValue: 'Pending'
      },
      fcmResponse: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'FCM delivery response data'
      },
      readCount: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
        comment: 'Number of recipients who read the notification'
      },
      totalRecipients: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
        comment: 'Total number of intended recipients'
      },
      isActive: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      metadata: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Additional metadata for the notification'
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP')
      }
    });

    // Add indexes
    await queryInterface.addIndex('notifications', ['senderId'], {
      name: 'notifications_senderId_index'
    });
    await queryInterface.addIndex('notifications', ['type'], {
      name: 'notifications_type_index'
    });
    await queryInterface.addIndex('notifications', ['priority'], {
      name: 'notifications_priority_index'
    });
    await queryInterface.addIndex('notifications', ['targetType'], {
      name: 'notifications_targetType_index'
    });
    await queryInterface.addIndex('notifications', ['scheduledAt'], {
      name: 'notifications_scheduledAt_index'
    });
    await queryInterface.addIndex('notifications', ['sentAt'], {
      name: 'notifications_sentAt_index'
    });
    await queryInterface.addIndex('notifications', ['deliveryStatus'], {
      name: 'notifications_deliveryStatus_index'
    });
    await queryInterface.addIndex('notifications', ['isActive'], {
      name: 'notifications_isActive_index'
    });
    await queryInterface.addIndex('notifications', ['createdAt'], {
      name: 'notifications_createdAt_index'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('notifications');
  }
};
