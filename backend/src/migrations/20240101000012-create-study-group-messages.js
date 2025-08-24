'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('study_group_messages', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      groupId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'study_groups',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      senderId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        comment: 'ID of the student who sent the message'
      },
      senderType: {
        type: Sequelize.ENUM('Student', 'Teacher'),
        allowNull: false,
        defaultValue: 'Student'
      },
      messageType: {
        type: Sequelize.ENUM('Text', 'Image', 'File', 'Link', 'System'),
        allowNull: false,
        defaultValue: 'Text'
      },
      content: {
        type: Sequelize.TEXT,
        allowNull: false
      },
      attachments: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Array of file attachments'
      },
      replyTo: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'study_group_messages',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'SET NULL',
        comment: 'ID of the message this is replying to'
      },
      isEdited: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      editedAt: {
        type: Sequelize.DATE,
        allowNull: true
      },
      isDeleted: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false
      },
      deletedAt: {
        type: Sequelize.DATE,
        allowNull: true
      },
      deletedBy: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'ID of the user who deleted the message'
      },
      readBy: {
        type: Sequelize.JSON,
        allowNull: false,
        defaultValue: JSON.stringify([]),
        comment: 'Array of student IDs who have read this message'
      },
      metadata: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Additional message metadata'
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
    await queryInterface.addIndex('study_group_messages', ['groupId'], {
      name: 'study_group_messages_groupId_index'
    });
    await queryInterface.addIndex('study_group_messages', ['senderId'], {
      name: 'study_group_messages_senderId_index'
    });
    await queryInterface.addIndex('study_group_messages', ['senderType'], {
      name: 'study_group_messages_senderType_index'
    });
    await queryInterface.addIndex('study_group_messages', ['messageType'], {
      name: 'study_group_messages_messageType_index'
    });
    await queryInterface.addIndex('study_group_messages', ['replyTo'], {
      name: 'study_group_messages_replyTo_index'
    });
    await queryInterface.addIndex('study_group_messages', ['createdAt'], {
      name: 'study_group_messages_createdAt_index'
    });
    await queryInterface.addIndex('study_group_messages', ['isDeleted'], {
      name: 'study_group_messages_isDeleted_index'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('study_group_messages');
  }
};
