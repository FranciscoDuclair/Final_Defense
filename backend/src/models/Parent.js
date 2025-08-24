const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Parent = sequelize.define('Parent', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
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
    email: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        isEmail: true
      }
    },
    phoneNumber: {
      type: DataTypes.STRING(20),
      allowNull: false,
      validate: {
        is: /^\+?[\d\s\-\(\)]+$/
      }
    },
    relationship: {
      type: DataTypes.ENUM('Father', 'Mother', 'Guardian', 'Other'),
      allowNull: false
    },
    address: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    occupation: {
      type: DataTypes.STRING(100),
      allowNull: true
    },
    emergencyContact: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Whether this parent is the primary emergency contact'
    },
    fcmToken: {
      type: DataTypes.STRING(500),
      allowNull: true,
      comment: 'Firebase Cloud Messaging token for push notifications'
    },
    notificationPreferences: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: {
        academic: true,
        attendance: true,
        behavior: true,
        general: true
      }
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    lastNotificationAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'Last notification received timestamp'
    }
  }, {
    tableName: 'parents',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['email']
      },
      {
        fields: ['phoneNumber']
      },
      {
        fields: ['isActive']
      },
      {
        fields: ['relationship']
      }
    ]
  });

  Parent.associate = (models) => {
    Parent.belongsToMany(models.Student, { 
      through: 'StudentParent', 
      foreignKey: 'parentId',
      otherKey: 'studentId',
      as: 'students'
    });
  };

  // Instance methods
  Parent.prototype.getFullName = function() {
    return `${this.firstName} ${this.lastName}`;
  };

  Parent.prototype.getDisplayName = function() {
    return `${this.relationship} ${this.getFullName()}`;
  };

  Parent.prototype.canReceiveNotification = function(type) {
    return this.isActive && 
           this.notificationPreferences && 
           this.notificationPreferences[type] === true;
  };

  Parent.prototype.updateLastNotification = function() {
    this.lastNotificationAt = new Date();
    return this.save();
  };

  return Parent;
};
