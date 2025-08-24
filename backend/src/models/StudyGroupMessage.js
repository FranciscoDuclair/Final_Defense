const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const StudyGroupMessage = sequelize.define('StudyGroupMessage', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    groupId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'study_groups',
        key: 'id'
      }
    },
    senderId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      comment: 'ID of the student who sent the message'
    },
    senderType: {
      type: DataTypes.ENUM('Student', 'Teacher'),
      allowNull: false,
      defaultValue: 'Student'
    },
    messageType: {
      type: DataTypes.ENUM('Text', 'Image', 'File', 'Link', 'System'),
      allowNull: false,
      defaultValue: 'Text'
    },
    content: {
      type: DataTypes.TEXT,
      allowNull: false
    },
    attachments: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Array of file attachments'
    },
    replyTo: {
      type: DataTypes.INTEGER,
      allowNull: true,
      references: {
        model: 'study_group_messages',
        key: 'id'
      },
      comment: 'ID of the message this is replying to'
    },
    isEdited: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    editedAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    isDeleted: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false
    },
    deletedAt: {
      type: DataTypes.DATE,
      allowNull: true
    },
    deletedBy: {
      type: DataTypes.INTEGER,
      allowNull: true,
      comment: 'ID of the user who deleted the message'
    },
    readBy: {
      type: DataTypes.JSON,
      allowNull: false,
      defaultValue: [],
      comment: 'Array of student IDs who have read this message'
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Additional message metadata'
    }
  }, {
    tableName: 'study_group_messages',
    timestamps: true,
    indexes: [
      {
        fields: ['groupId']
      },
      {
        fields: ['senderId']
      },
      {
        fields: ['senderType']
      },
      {
        fields: ['messageType']
      },
      {
        fields: ['replyTo']
      },
      {
        fields: ['createdAt']
      },
      {
        fields: ['isDeleted']
      }
    ]
  });

  StudyGroupMessage.associate = (models) => {
    StudyGroupMessage.belongsTo(models.StudyGroup, { foreignKey: 'groupId', as: 'group' });
    StudyGroupMessage.belongsTo(models.StudyGroupMessage, { foreignKey: 'replyTo', as: 'replyToMessage' });
    StudyGroupMessage.hasMany(models.StudyGroupMessage, { foreignKey: 'replyTo', as: 'replies' });
  };

  // Instance methods
  StudyGroupMessage.prototype.markAsRead = function(studentId) {
    if (!this.readBy.includes(studentId)) {
      this.readBy.push(studentId);
      return this.save();
    }
    return this;
  };

  StudyGroupMessage.prototype.markAsEdited = function() {
    this.isEdited = true;
    this.editedAt = new Date();
    return this.save();
  };

  StudyGroupMessage.prototype.softDelete = function(deletedBy) {
    this.isDeleted = true;
    this.deletedAt = new Date();
    this.deletedBy = deletedBy;
    return this.save();
  };

  StudyGroupMessage.prototype.addAttachment = function(fileData) {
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

  StudyGroupMessage.prototype.getReadCount = function() {
    return this.readBy.length;
  };

  StudyGroupMessage.prototype.isReadBy = function(studentId) {
    return this.readBy.includes(studentId);
  };

  StudyGroupMessage.prototype.canBeEdited = function(studentId, isModerator = false) {
    if (this.isDeleted) return false;
    if (isModerator) return true;
    
    // Students can only edit their own messages within 5 minutes
    if (this.senderType === 'Student' && this.senderId === studentId) {
      const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
      return new Date(this.createdAt) > fiveMinutesAgo;
    }
    
    return false;
  };

  StudyGroupMessage.prototype.canBeDeleted = function(studentId, isModerator = false) {
    if (this.isDeleted) return false;
    if (isModerator) return true;
    
    // Students can only delete their own messages within 1 minute
    if (this.senderType === 'Student' && this.senderId === studentId) {
      const oneMinuteAgo = new Date(Date.now() - 60 * 1000);
      return new Date(this.createdAt) > oneMinuteAgo;
    }
    
    return false;
  };

  return StudyGroupMessage;
};
