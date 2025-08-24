'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('students', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      studentId: {
        type: Sequelize.STRING(20),
        allowNull: false,
        unique: true,
        comment: 'Unique student identification number'
      },
      firstName: {
        type: Sequelize.STRING(50),
        allowNull: false
      },
      lastName: {
        type: Sequelize.STRING(50),
        allowNull: false
      },
      dateOfBirth: {
        type: Sequelize.DATEONLY,
        allowNull: false
      },
      gender: {
        type: Sequelize.ENUM('Male', 'Female', 'Other'),
        allowNull: false
      },
      grade: {
        type: Sequelize.STRING(10),
        allowNull: false,
        comment: 'Current grade/class level'
      },
      section: {
        type: Sequelize.STRING(5),
        allowNull: true,
        comment: 'Class section (A, B, C, etc.)'
      },
      profileImage: {
        type: Sequelize.STRING(255),
        allowNull: true,
        comment: 'URL to student profile image'
      },
      facialData: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Firebase ML Kit facial recognition data'
      },
      qrCode: {
        type: Sequelize.STRING(255),
        allowNull: true,
        unique: true,
        comment: 'Unique QR code for student verification'
      },
      address: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      emergencyContact: {
        type: Sequelize.STRING(20),
        allowNull: true
      },
      medicalInfo: {
        type: Sequelize.TEXT,
        allowNull: true,
        comment: 'Medical conditions or allergies'
      },
      enrollmentDate: {
        type: Sequelize.DATEONLY,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_DATE')
      },
      isActive: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      lastVerificationAt: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Last successful verification timestamp'
      },
      verificationCount: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
        comment: 'Total number of successful verifications'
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
    await queryInterface.addIndex('students', ['studentId'], {
      unique: true,
      name: 'students_studentId_unique'
    });
    await queryInterface.addIndex('students', ['qrCode'], {
      unique: true,
      name: 'students_qrCode_unique'
    });
    await queryInterface.addIndex('students', ['grade', 'section'], {
      name: 'students_grade_section_index'
    });
    await queryInterface.addIndex('students', ['isActive'], {
      name: 'students_isActive_index'
    });
    await queryInterface.addIndex('students', ['lastVerificationAt'], {
      name: 'students_lastVerificationAt_index'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('students');
  }
};
