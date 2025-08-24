const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Student = sequelize.define('Student', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    studentId: {
      type: DataTypes.STRING(20),
      allowNull: false,
      unique: true,
      comment: 'Unique student identification number'
    },
    firstName: {
      type: DataTypes.STRING(50),
      allowNull: false,
      validate: {
        len: [2, 50]
      }
    },
    lastName: {
      type: DataTypes.STRING(50),
      allowNull: false,
      validate: {
        len: [2, 50]
      }
    },
    dateOfBirth: {
      type: DataTypes.DATEONLY,
      allowNull: false
    },
    gender: {
      type: DataTypes.ENUM('Male', 'Female', 'Other'),
      allowNull: false
    },
    grade: {
      type: DataTypes.STRING(10),
      allowNull: false,
      comment: 'Current grade/class level'
    },
    section: {
      type: DataTypes.STRING(5),
      allowNull: true,
      comment: 'Class section (A, B, C, etc.)'
    },
    profileImage: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: 'URL to student profile image'
    },
    facialData: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Firebase ML Kit facial recognition data'
    },
    qrCode: {
      type: DataTypes.STRING(255),
      allowNull: true,
      unique: true,
      comment: 'Unique QR code for student verification'
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    emergencyContact: {
      type: DataTypes.STRING(20),
      allowNull: true
    },
    medicalInfo: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Medical conditions or allergies'
    },
    enrollmentDate: {
      type: DataTypes.DATEONLY,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    lastVerificationAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'Last successful verification timestamp'
    },
    verificationCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      comment: 'Total number of successful verifications'
    }
  }, {
    tableName: 'students',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['studentId']
      },
      {
        unique: true,
        fields: ['qrCode']
      },
      {
        fields: ['grade', 'section']
      },
      {
        fields: ['isActive']
      },
      {
        fields: ['lastVerificationAt']
      }
    ]
  });

  Student.associate = (models) => {
    Student.belongsToMany(models.Parent, { 
      through: 'StudentParent', 
      foreignKey: 'studentId',
      otherKey: 'parentId',
      as: 'parents'
    });
    Student.belongsToMany(models.StudyGroup, { 
      through: models.StudyGroupMember, 
      foreignKey: 'studentId',
      otherKey: 'groupId',
      as: 'groups'
    });
    Student.hasMany(models.VerificationLog, { foreignKey: 'studentId', as: 'verificationLogs' });
  };

  // Instance methods
  Student.prototype.getFullName = function() {
    return `${this.firstName} ${this.lastName}`;
  };

  Student.prototype.getGradeSection = function() {
    return `${this.grade}${this.section ? `-${this.section}` : ''}`;
  };

  Student.prototype.isVerifiedToday = function() {
    if (!this.lastVerificationAt) return false;
    const today = new Date();
    const lastVerification = new Date(this.lastVerificationAt);
    return today.toDateString() === lastVerification.toDateString();
  };

  Student.prototype.incrementVerificationCount = function() {
    this.verificationCount += 1;
    this.lastVerificationAt = new Date();
    return this.save();
  };

  return Student;
};
