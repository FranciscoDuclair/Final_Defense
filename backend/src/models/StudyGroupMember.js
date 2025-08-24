const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const StudyGroupMember = sequelize.define('StudyGroupMember', {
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
    studentId: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'students',
        key: 'id'
      }
    },
    joinedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW
    },
    role: {
      type: DataTypes.ENUM('Member', 'Moderator', 'Admin'),
      allowNull: false,
      defaultValue: 'Member'
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    lastSeenAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'Last time the member was active in the group'
    },
    messageCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      comment: 'Total messages sent by this member'
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Additional member metadata'
    }
  }, {
    tableName: 'study_group_members',
    timestamps: true,
    indexes: [
      {
        unique: true,
        fields: ['groupId', 'studentId']
      },
      {
        fields: ['groupId']
      },
      {
        fields: ['studentId']
      },
      {
        fields: ['role']
      },
      {
        fields: ['isActive']
      },
      {
        fields: ['joinedAt']
      }
    ]
  });

  StudyGroupMember.associate = (models) => {
    StudyGroupMember.belongsTo(models.StudyGroup, { foreignKey: 'groupId', as: 'group' });
    StudyGroupMember.belongsTo(models.Student, { foreignKey: 'studentId', as: 'student' });
  };

  // Instance methods
  StudyGroupMember.prototype.isModerator = function() {
    return this.role === 'Moderator' || this.role === 'Admin';
  };

  StudyGroupMember.prototype.isAdmin = function() {
    return this.role === 'Admin';
  };

  StudyGroupMember.prototype.updateLastSeen = function() {
    this.lastSeenAt = new Date();
    return this.save();
  };

  StudyGroupMember.prototype.incrementMessageCount = function() {
    this.messageCount += 1;
    return this.save();
  };

  StudyGroupMember.prototype.getActivityStatus = function() {
    if (!this.lastSeenAt) return 'Never';
    
    const now = new Date();
    const lastSeen = new Date(this.lastSeenAt);
    const diffHours = (now - lastSeen) / (1000 * 60 * 60);
    
    if (diffHours < 1) return 'Online';
    if (diffHours < 24) return 'Today';
    if (diffHours < 168) return 'This Week';
    return 'Inactive';
  };

  return StudyGroupMember;
};
