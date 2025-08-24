const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const FCMToken = sequelize.define('FCMToken', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    userId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    token: {
      type: DataTypes.TEXT,
      allowNull: false,
      unique: true,
      comment: 'Firebase Cloud Messaging token'
    },
    deviceType: {
      type: DataTypes.ENUM('Android', 'iOS', 'Web'),
      allowNull: false,
      defaultValue: 'Android'
    },
    deviceId: {
      type: DataTypes.STRING(255),
      allowNull: true,
      comment: 'Unique device identifier'
    },
    appVersion: {
      type: DataTypes.STRING(20),
      allowNull: true,
      comment: 'App version when token was registered'
    },
    osVersion: {
      type: DataTypes.STRING(20),
      allowNull: true,
      comment: 'Operating system version'
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    lastUsedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'Last time this token was used for notification'
    },
    registrationDate: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    lastUpdatedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Additional device metadata'
    }
  }, {
    tableName: 'fcm_tokens',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['token']
      },
      {
        fields: ['userId']
      },
      {
        fields: ['deviceType']
      },
      {
        fields: ['isActive']
      },
      {
        fields: ['lastUsedAt']
      },
      {
        fields: ['registrationDate']
      }
    ]
  });

  FCMToken.associate = (models) => {
    FCMToken.belongsTo(models.User, { foreignKey: 'userId', as: 'user' });
  };

  // Instance methods
  FCMToken.prototype.updateLastUsed = function() {
    this.lastUsedAt = new Date();
    this.lastUpdatedAt = new Date();
    return this.save();
  };

  FCMToken.prototype.isExpired = function() {
    // FCM tokens can expire, typically after 1 year of inactivity
    if (!this.lastUsedAt) return false;
    
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);
    
    return this.lastUsedAt < oneYearAgo;
  };

  FCMToken.prototype.isRecentlyUsed = function(days = 30) {
    if (!this.lastUsedAt) return false;
    
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    
    return this.lastUsedAt > cutoffDate;
  };

  FCMToken.prototype.getDeviceInfo = function() {
    const info = [];
    if (this.deviceType) info.push(this.deviceType);
    if (this.osVersion) info.push(this.osVersion);
    if (this.appVersion) info.push(`v${this.appVersion}`);
    
    return info.length > 0 ? info.join(' - ') : 'Unknown Device';
  };

  FCMToken.prototype.markAsInactive = function() {
    this.isActive = false;
    this.lastUpdatedAt = new Date();
    return this.save();
  };

  FCMToken.prototype.refresh = function() {
    this.lastUsedAt = new Date();
    this.lastUpdatedAt = new Date();
    this.isActive = true;
    return this.save();
  };

  return FCMToken;
};
