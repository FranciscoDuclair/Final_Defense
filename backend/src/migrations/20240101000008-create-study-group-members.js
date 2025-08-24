'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('study_group_members', {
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
      studentId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'students',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      joinedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      role: {
        type: Sequelize.ENUM('Member', 'Moderator', 'Admin'),
        allowNull: false,
        defaultValue: 'Member'
      },
      isActive: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      lastSeenAt: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Last time the member was active in the group'
      },
      messageCount: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
        comment: 'Total messages sent by this member'
      },
      metadata: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Additional member metadata'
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
    await queryInterface.addIndex('study_group_members', ['groupId', 'studentId'], {
      unique: true,
      name: 'study_group_members_groupId_studentId_unique'
    });
    await queryInterface.addIndex('study_group_members', ['groupId'], {
      name: 'study_group_members_groupId_index'
    });
    await queryInterface.addIndex('study_group_members', ['studentId'], {
      name: 'study_group_members_studentId_index'
    });
    await queryInterface.addIndex('study_group_members', ['role'], {
      name: 'study_group_members_role_index'
    });
    await queryInterface.addIndex('study_group_members', ['isActive'], {
      name: 'study_group_members_isActive_index'
    });
    await queryInterface.addIndex('study_group_members', ['joinedAt'], {
      name: 'study_group_members_joinedAt_index'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('study_group_members');
  }
};
