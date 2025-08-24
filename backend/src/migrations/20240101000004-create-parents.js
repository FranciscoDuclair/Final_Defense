'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('parents', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      firstName: {
        type: Sequelize.STRING(50),
        allowNull: false
      },
      lastName: {
        type: Sequelize.STRING(50),
        allowNull: false
      },
      email: {
        type: Sequelize.STRING(100),
        allowNull: false,
        unique: true
      },
      phoneNumber: {
        type: Sequelize.STRING(20),
        allowNull: false
      },
      relationship: {
        type: Sequelize.ENUM('Father', 'Mother', 'Guardian', 'Other'),
        allowNull: false
      },
      address: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      occupation: {
        type: Sequelize.STRING(100),
        allowNull: true
      },
      emergencyContact: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: false,
        comment: 'Whether this parent is the primary emergency contact'
      },
      fcmToken: {
        type: Sequelize.STRING(500),
        allowNull: true,
        comment: 'Firebase Cloud Messaging token for push notifications'
      },
      notificationPreferences: {
        type: Sequelize.JSON,
        allowNull: false,
        defaultValue: JSON.stringify({
          academic: true,
          attendance: true,
          behavior: true,
          general: true
        })
      },
      isActive: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      lastNotificationAt: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Last notification received timestamp'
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
    await queryInterface.addIndex('parents', ['email'], {
      unique: true,
      name: 'parents_email_unique'
    });
    await queryInterface.addIndex('parents', ['phoneNumber'], {
      name: 'parents_phoneNumber_index'
    });
    await queryInterface.addIndex('parents', ['isActive'], {
      name: 'parents_isActive_index'
    });
    await queryInterface.addIndex('parents', ['relationship'], {
      name: 'parents_relationship_index'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('parents');
  }
};
