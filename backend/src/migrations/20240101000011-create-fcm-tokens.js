'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('fcm_tokens', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      userId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      token: {
        type: Sequelize.TEXT,
        allowNull: false,
        unique: true,
        comment: 'Firebase Cloud Messaging token'
      },
      deviceType: {
        type: Sequelize.ENUM('Android', 'iOS', 'Web'),
        allowNull: false,
        defaultValue: 'Android'
      },
      deviceId: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'Unique device identifier'
      },
      appVersion: {
        type: Sequelize.STRING(20),
        allowNull: true,
        comment: 'App version when token was registered'
      },
      osVersion: {
        type: Sequelize.STRING(20),
        allowNull: true,
        comment: 'Operating system version'
      },
      isActive: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      lastUsedAt: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Last time this token was used for notification'
      },
      registrationDate: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      lastUpdatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      metadata: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Additional device metadata'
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
    await queryInterface.addIndex('fcm_tokens', ['token'], {
      unique: true,
      name: 'fcm_tokens_token_unique'
    });
    await queryInterface.addIndex('fcm_tokens', ['userId'], {
      name: 'fcm_tokens_userId_index'
    });
    await queryInterface.addIndex('fcm_tokens', ['deviceType'], {
      name: 'fcm_tokens_deviceType_index'
    });
    await queryInterface.addIndex('fcm_tokens', ['isActive'], {
      name: 'fcm_tokens_isActive_index'
    });
    await queryInterface.addIndex('fcm_tokens', ['lastUsedAt'], {
      name: 'fcm_tokens_lastUsedAt_index'
    });
    await queryInterface.addIndex('fcm_tokens', ['registrationDate'], {
      name: 'fcm_tokens_registrationDate_index'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('fcm_tokens');
  }
};
