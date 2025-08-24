const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const Notification = sequelize.define('Notification', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    title: {
      type: DataTypes.STRING(200),
      allowNull: false,
      validate: {
        len: [1, 200]
      }
    },
    message: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    type: {
      type: DataTypes.ENUM('General', 'Academic', 'Attendance', 'Behavior', 'Emergency', 'Library', 'StudyGroup'),
      allowNull: false,
      defaultValue: 'General'
    },
    priority: {
      type: DataTypes.ENUM('Low', 'Normal', 'High', 'Urgent'),
      allowNull: false,
      defaultValue: 'Normal'
    },
    senderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    targetType: {
      type: DataTypes.ENUM('All', 'Role', 'Grade', 'Section', 'StudyGroup', 'Individual'),
      allowNull: false,
      defaultValue: 'All'
    },
    targetIds: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Array of target IDs based on targetType'
    },
    attachments: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Array of file attachments with metadata'
    },
    scheduledAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'When to send the notification (for scheduled notifications)'
    },
    sentAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'When the notification was actually sent'
    },
    deliveryStatus: {
      type: DataTypes.ENUM('Pending', 'Sending', 'Sent', 'Failed', 'Cancelled'),
      allowNull: false,
      defaultValue: 'Pending'
    },
    fcmResponse: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'FCM delivery response data'
    },
    readCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      comment: 'Number of recipients who read the notification'
    },
    totalRecipients: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      comment: 'Total number of intended recipients'
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Additional metadata for the notification'
    }
  }, {
    tableName: 'notifications',
    timestamps: true,
    indexes: [
      {
        fields: ['senderId']
      },
      {
        fields: ['type']
      },
      {
        fields: ['priority']
      },
      {
        fields: ['targetType']
      },
      {
        fields: ['scheduledAt']
      },
      {
        fields: ['sentAt']
      },
      {
        fields: ['deliveryStatus']
      },
      {
        fields: ['isActive']
      },
      {
        fields: ['createdAt']
      }
    ]
  });

  Notification.associate = (models) => {
    Notification.belongsTo(models.User, { foreignKey: 'senderId', as: 'sender' });
  };

  // Instance methods
  Notification.prototype.isScheduled = function() {
    return this.scheduledAt && new Date(this.scheduledAt) > new Date();
  };

  Notification.prototype.isOverdue = function() {
    return this.scheduledAt && new Date(this.scheduledAt) < new Date() && this.deliveryStatus === 'Pending';
  };

  Notification.prototype.canBeSent = function() {
    return this.isActive && 
           this.deliveryStatus === 'Pending' && 
           (!this.scheduledAt || new Date(this.scheduledAt) <= new Date());
  };

  Notification.prototype.markAsSent = function(fcmResponse = null) {
    this.sentAt = new Date();
    this.deliveryStatus = 'Sent';
    if (fcmResponse) {
      this.fcmResponse = fcmResponse;
    }
    return this.save();
  };

  Notification.prototype.markAsFailed = function(error) {
    this.deliveryStatus = 'Failed';
    this.fcmResponse = { error: error.message || error };
    return this.save();
  };

  Notification.prototype.getDeliveryRate = function() {
    if (this.totalRecipients === 0) return 0;
    return Math.round((this.readCount / this.totalRecipients) * 100);
  };

  Notification.prototype.addAttachment = function(fileData) {
    if (!this.attachments) {
      this.attachments = [];
    }
    this.attachments.push({
      id: Date.now(),
      filename: fileData.filename,
      originalName: fileData.originalname,
      mimeType: fileData.mimetype,
      size: fileData.size,
      url: fileData.url || fileData.path,
      uploadedAt: new Date()
    });
    return this.save();
  };

  return Notification;
};
