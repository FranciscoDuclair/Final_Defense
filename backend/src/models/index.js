const { Sequelize } = require('sequelize');
const config = require('../../config/database.js');

const env = process.env.NODE_ENV || 'development';
const dbConfig = config[env];

const sequelize = new Sequelize(
  dbConfig.database,
  dbConfig.username,
  dbConfig.password,
  {
    host: dbConfig.host,
    port: dbConfig.port,
    dialect: dbConfig.dialect,
    logging: dbConfig.logging,
    timezone: dbConfig.timezone,
    pool: dbConfig.pool || {
      max: 5,
      min: 0,
      acquire: 30000,
      idle: 10000
    }
  }
);

// Import models
const User = require('./User')(sequelize);
const Student = require('./Student')(sequelize);
const Parent = require('./Parent')(sequelize);
const Role = require('./Role')(sequelize);
const Notification = require('./Notification')(sequelize);
const StudyGroup = require('./StudyGroup')(sequelize);
const StudyGroupMember = require('./StudyGroupMember')(sequelize);
const StudyGroupMessage = require('./StudyGroupMessage')(sequelize);
const LibraryItem = require('./LibraryItem')(sequelize);
const VerificationLog = require('./VerificationLog')(sequelize);
const FCMToken = require('./FCMToken')(sequelize);

// Define associations
const defineAssociations = () => {
  // User associations
  User.belongsTo(Role, { foreignKey: 'roleId', as: 'role' });
  Role.hasMany(User, { foreignKey: 'roleId', as: 'users' });

  // Student associations
  Student.belongsToMany(Parent, { 
    through: 'StudentParent', 
    foreignKey: 'studentId',
    otherKey: 'parentId',
    as: 'parents'
  });
  Parent.belongsToMany(Student, { 
    through: 'StudentParent', 
    foreignKey: 'parentId',
    otherKey: 'studentId',
    as: 'students'
  });

  // Study Group associations
  StudyGroup.belongsTo(User, { foreignKey: 'createdBy', as: 'creator' });
  User.hasMany(StudyGroup, { foreignKey: 'createdBy', as: 'createdGroups' });

  StudyGroup.belongsToMany(Student, { 
    through: StudyGroupMember, 
    foreignKey: 'groupId',
    otherKey: 'studentId',
    as: 'members'
  });
  Student.belongsToMany(StudyGroup, { 
    through: StudyGroupMember, 
    foreignKey: 'studentId',
    otherKey: 'groupId',
    as: 'groups'
  });

  StudyGroup.hasMany(StudyGroupMessage, { foreignKey: 'groupId', as: 'messages' });
  StudyGroupMessage.belongsTo(StudyGroup, { foreignKey: 'groupId', as: 'group' });

  // Notification associations
  Notification.belongsTo(User, { foreignKey: 'senderId', as: 'sender' });
  User.hasMany(Notification, { foreignKey: 'senderId', as: 'sentNotifications' });

  // Library associations
  LibraryItem.belongsTo(User, { foreignKey: 'uploadedBy', as: 'uploader' });
  User.hasMany(LibraryItem, { foreignKey: 'uploadedBy', as: 'uploadedItems' });

  // Verification Log associations
  VerificationLog.belongsTo(User, { foreignKey: 'verifiedBy', as: 'verifier' });
  User.hasMany(VerificationLog, { foreignKey: 'verifiedBy', as: 'verifications' });
  VerificationLog.belongsTo(Student, { foreignKey: 'studentId', as: 'student' });
  Student.hasMany(VerificationLog, { foreignKey: 'studentId', as: 'verificationLogs' });

  // FCM Token associations
  FCMToken.belongsTo(User, { foreignKey: 'userId', as: 'user' });
  User.hasMany(FCMToken, { foreignKey: 'userId', as: 'fcmTokens' });
};

// Initialize associations
defineAssociations();

module.exports = {
  sequelize,
  Sequelize,
  User,
  Student,
  Parent,
  Role,
  Notification,
  StudyGroup,
  StudyGroupMember,
  StudyGroupMessage,
  LibraryItem,
  VerificationLog,
  FCMToken
};
