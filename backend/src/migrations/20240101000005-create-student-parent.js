'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('StudentParent', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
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
      parentId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'parents',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      isPrimary: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Whether this is the primary parent contact'
      },
      relationshipNotes: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Additional notes about the relationship'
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
    await queryInterface.addIndex('StudentParent', ['studentId', 'parentId'], {
      unique: true,
      name: 'StudentParent_studentId_parentId_unique'
    });
    await queryInterface.addIndex('StudentParent', ['studentId'], {
      name: 'StudentParent_studentId_index'
    });
    await queryInterface.addIndex('StudentParent', ['parentId'], {
      name: 'StudentParent_parentId_index'
    });
    await queryInterface.addIndex('StudentParent', ['isPrimary'], {
      name: 'StudentParent_isPrimary_index'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('StudentParent');
  }
};
