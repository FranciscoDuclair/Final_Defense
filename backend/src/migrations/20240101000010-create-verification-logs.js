'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('verification_logs', {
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
      verifiedBy: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT'
      },
      verificationMethod: {
        type: Sequelize.ENUM('Face Recognition', 'QR Code', 'Manual'),
        allowNull: false,
        comment: 'Method used for verification'
      },
      verificationType: {
        type: Sequelize.ENUM('Entry', 'Exit', 'Attendance', 'Library', 'Other'),
        allowNull: false,
        defaultValue: 'Entry',
        comment: 'Type of verification being performed'
      },
      location: {
        type: Sequelize.STRING(100),
        allowNull: true,
        comment: 'Location where verification occurred (Gate, Classroom, Library, etc.)'
      },
      coordinates: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'GPS coordinates if available'
      },
      confidence: {
        type: Sequelize.DECIMAL(5, 2),
        allowNull: true,
        validate: {
          min: 0,
          max: 100
        },
        comment: 'Confidence score for face recognition (0-100)'
      },
      isSuccessful: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      failureReason: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Reason for verification failure if applicable'
      },
      deviceInfo: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Device information (OS, app version, etc.)'
      },
      ipAddress: {
        type: Sequelize.STRING(45),
        allowNull: true,
        comment: 'IP address of the verification request'
      },
      userAgent: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'User agent string from the request'
      },
      processingTime: {
        type: Sequelize.INTEGER,
        allowNull: true,
        comment: 'Time taken to process verification in milliseconds'
      },
      metadata: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Additional verification metadata'
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Additional notes from the verifier'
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
    await queryInterface.addIndex('verification_logs', ['studentId'], {
      name: 'verification_logs_studentId_index'
    });
    await queryInterface.addIndex('verification_logs', ['verifiedBy'], {
      name: 'verification_logs_verifiedBy_index'
    });
    await queryInterface.addIndex('verification_logs', ['verificationMethod'], {
      name: 'verification_logs_verificationMethod_index'
    });
    await queryInterface.addIndex('verification_logs', ['verificationType'], {
      name: 'verification_logs_verificationType_index'
    });
    await queryInterface.addIndex('verification_logs', ['location'], {
      name: 'verification_logs_location_index'
    });
    await queryInterface.addIndex('verification_logs', ['isSuccessful'], {
      name: 'verification_logs_isSuccessful_index'
    });
    await queryInterface.addIndex('verification_logs', ['createdAt'], {
      name: 'verification_logs_createdAt_index'
    });
    await queryInterface.addIndex('verification_logs', ['studentId', 'createdAt'], {
      name: 'verification_logs_studentId_createdAt_index'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('verification_logs');
  }
};
