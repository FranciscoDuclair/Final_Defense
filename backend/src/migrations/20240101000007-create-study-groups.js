'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('study_groups', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      name: {
        type: Sequelize.STRING(100),
        allowNull: false
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      subject: {
        type: Sequelize.STRING(50),
        allowNull: false,
        comment: 'Subject or topic of the study group'
      },
      grade: {
        type: Sequelize.STRING(10),
        allowNull: true,
        comment: 'Target grade level for the group'
      },
      maxMembers: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 30
      },
      createdBy: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT'
      },
      isActive: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      isPrivate: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Whether the group requires approval to join'
      },
      joinCode: {
        type: Sequelize.STRING(10),
        allowNull: true,
        unique: true,
        comment: 'Unique code for students to join the group'
      },
      meetingSchedule: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Schedule for group meetings'
      },
      rules: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Group rules and guidelines'
      },
      lastActivityAt: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Last message or activity timestamp'
      },
      memberCount: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
        comment: 'Current number of members'
      },
      metadata: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Additional group metadata'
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
    await queryInterface.addIndex('study_groups', ['createdBy'], {
      name: 'study_groups_createdBy_index'
    });
    await queryInterface.addIndex('study_groups', ['subject'], {
      name: 'study_groups_subject_index'
    });
    await queryInterface.addIndex('study_groups', ['grade'], {
      name: 'study_groups_grade_index'
    });
    await queryInterface.addIndex('study_groups', ['isActive'], {
      name: 'study_groups_isActive_index'
    });
    await queryInterface.addIndex('study_groups', ['isPrivate'], {
      name: 'study_groups_isPrivate_index'
    });
    await queryInterface.addIndex('study_groups', ['joinCode'], {
      unique: true,
      name: 'study_groups_joinCode_unique'
    });
    await queryInterface.addIndex('study_groups', ['lastActivityAt'], {
      name: 'study_groups_lastActivityAt_index'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('study_groups');
  }
};
