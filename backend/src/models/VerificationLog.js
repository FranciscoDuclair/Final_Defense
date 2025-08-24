const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const VerificationLog = sequelize.define('VerificationLog', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    studentId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'students',
        key: 'id'
      }
    },
    verifiedBy: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    verificationMethod: {
      type: DataTypes.ENUM('Face Recognition', 'QR Code', 'Manual'),
      allowNull: false,
      comment: 'Method used for verification'
    },
    verificationType: {
      type: DataTypes.ENUM('Entry', 'Exit', 'Attendance', 'Library', 'Other'),
      allowNull: false,
      defaultValue: 'Entry',
      comment: 'Type of verification being performed'
    },
    location: {
      type: DataTypes.STRING(100),
      allowNull: true,
      comment: 'Location where verification occurred (Gate, Classroom, Library, etc.)'
    },
    coordinates: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'GPS coordinates if available'
    },
    confidence: {
      type: DataTypes.DECIMAL(5, 2),
      allowNull: true,
      validate: {
        min: 0,
        max: 100
      },
      comment: 'Confidence score for face recognition (0-100)'
    },
    isSuccessful: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    failureReason: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Reason for verification failure if applicable'
    },
    deviceInfo: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Device information (OS, app version, etc.)'
    },
    ipAddress: {
      type: DataTypes.STRING(45),
      allowNull: true,
      comment: 'IP address of the verification request'
    },
    userAgent: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'User agent string from the request'
    },
    processingTime: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'Time taken to process verification in milliseconds'
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Additional verification metadata'
    },
    notes: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Additional notes from the verifier'
    }
  }, {
    tableName: 'verification_logs',
    timestamps: true,
    indexes: [
      {
        fields: ['studentId']
      },
      {
        fields: ['verifiedBy']
      },
      {
        fields: ['verificationMethod']
      },
      {
        fields: ['verificationType']
      },
      {
        fields: ['location']
      },
      {
        fields: ['isSuccessful']
      },
      {
        fields: ['createdAt']
      },
      {
        fields: ['studentId', 'createdAt']
      }
    ]
  });

  VerificationLog.associate = (models) => {
    VerificationLog.belongsTo(models.Student, { foreignKey: 'studentId', as: 'student' });
    VerificationLog.belongsTo(models.User, { foreignKey: 'verifiedBy', as: 'verifier' });
  };

  // Instance methods
  VerificationLog.prototype.getConfidencePercentage = function() {
    if (!this.confidence) return null;
    return `${this.confidence}%`;
  };

  VerificationLog.prototype.isHighConfidence = function() {
    return this.confidence && this.confidence >= 90;
  };

  VerificationLog.prototype.isMediumConfidence = function() {
    return this.confidence && this.confidence >= 70 && this.confidence < 90;
  };

  VerificationLog.prototype.isLowConfidence = function() {
    return this.confidence && this.confidence < 70;
  };

  VerificationLog.prototype.getVerificationStatus = function() {
    if (this.isSuccessful) {
      if (this.verificationMethod === 'Face Recognition') {
        if (this.isHighConfidence()) return 'Verified (High Confidence)';
        if (this.isMediumConfidence()) return 'Verified (Medium Confidence)';
        if (this.isLowConfidence()) return 'Verified (Low Confidence)';
        return 'Verified';
      }
      return 'Verified';
    }
    return `Failed: ${this.failureReason || 'Unknown reason'}`;
  };

  VerificationLog.prototype.getLocationDisplay = function() {
    if (!this.location) return 'Unknown Location';
    return this.location;
  };

  VerificationLog.prototype.getProcessingTimeDisplay = function() {
    if (!this.processingTime) return 'N/A';
    if (this.processingTime < 1000) return `${this.processingTime}ms`;
    return `${(this.processingTime / 1000).toFixed(2)}s`;
  };

  VerificationLog.prototype.isRecent = function(minutes = 5) {
    const now = new Date();
    const verificationTime = new Date(this.createdAt);
    const diffMinutes = (now - verificationTime) / (1000 * 60);
    return diffMinutes <= minutes;
  };

  VerificationLog.prototype.getDeviceInfo = function() {
    if (!this.deviceInfo) return 'Unknown Device';
    
    const info = [];
    if (this.deviceInfo.platform) info.push(this.deviceInfo.platform);
    if (this.deviceInfo.version) info.push(`v${this.deviceInfo.version}`);
    if (this.deviceInfo.model) info.push(this.deviceInfo.model);
    
    return info.length > 0 ? info.join(' - ') : 'Unknown Device';
  };

  return VerificationLog;
};
