const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const StudyGroup = sequelize.define('StudyGroup', {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
      validate: {
        len: [3, 100]
      }
    },
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    subject: {
      type: DataTypes.STRING(50),
      allowNull: false,
      comment: 'Subject or topic of the study group'
    },
    grade: {
      type: DataTypes.STRING(10),
      allowNull: true,
      comment: 'Target grade level for the group'
    },
    maxMembers: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 30,
      validate: {
        min: 2,
        max: 100
      }
    },
    createdBy: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    isPrivate: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: false,
      comment: 'Whether the group requires approval to join'
    },
    joinCode: {
      type: DataTypes.STRING(10),
      allowNull: true,
      unique: true,
      comment: 'Unique code for students to join the group'
    },
    meetingSchedule: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Schedule for group meetings'
    },
    rules: {
      type: DataTypes.TEXT,
      allowNull: true,
      comment: 'Group rules and guidelines'
    },
    lastActivityAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'Last message or activity timestamp'
    },
    memberCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      comment: 'Current number of members'
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Additional group metadata'
    }
  }, {
    tableName: 'study_groups',
    timestamps: true,
    indexes: [
      {
        fields: ['createdBy']
      },
      {
        fields: ['subject']
      },
      {
        fields: ['grade']
      },
      {
        fields: ['isActive']
      },
      {
        fields: ['isPrivate']
      },
      {
        unique: true,
        fields: ['joinCode']
      },
      {
        fields: ['lastActivityAt']
      }
    ]
  });

  StudyGroup.associate = (models) => {
    StudyGroup.belongsTo(models.User, { foreignKey: 'createdBy', as: 'creator' });
    StudyGroup.belongsToMany(models.Student, { 
      through: models.StudyGroupMember, 
      foreignKey: 'groupId',
      otherKey: 'studentId',
      as: 'members'
    });
    StudyGroup.hasMany(models.StudyGroupMember, { foreignKey: 'groupId', as: 'memberships' });
    StudyGroup.hasMany(models.StudyGroupMessage, { foreignKey: 'groupId', as: 'messages' });
  };

  // Instance methods
  StudyGroup.prototype.isFull = function() {
    return this.memberCount >= this.maxMembers;
  };

  StudyGroup.prototype.canJoin = function() {
    return this.isActive && !this.isFull();
  };

  StudyGroup.prototype.generateJoinCode = function() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 6; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    this.joinCode = result;
    return this.save();
  };

  StudyGroup.prototype.updateLastActivity = function() {
    this.lastActivityAt = new Date();
    return this.save();
  };

  StudyGroup.prototype.incrementMemberCount = function() {
    this.memberCount += 1;
    return this.save();
  };

  StudyGroup.prototype.decrementMemberCount = function() {
    this.memberCount = Math.max(0, this.memberCount - 1);
    return this.save();
  };

  StudyGroup.prototype.getStatus = function() {
    if (!this.isActive) return 'Inactive';
    if (this.isFull()) return 'Full';
    if (this.memberCount === 0) return 'Empty';
    return 'Active';
  };

  return StudyGroup;
};
