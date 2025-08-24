const { DataTypes } = require('sequelize');

module.exports = (sequelize) => {
  const LibraryItem = sequelize.define('LibraryItem', {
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
    description: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    category: {
      type: DataTypes.ENUM('Textbook', 'Reference', 'Novel', 'Magazine', 'Video', 'Audio', 'Document', 'Other'),
      allowNull: false,
      defaultValue: 'Document'
    },
    subject: {
      type: DataTypes.STRING(50),
      allowNull: true,
      comment: 'Academic subject (Math, Science, History, etc.)'
    },
    grade: {
      type: DataTypes.STRING(10),
      allowNull: true,
      comment: 'Target grade level'
    },
    fileType: {
      type: DataTypes.STRING(20),
      allowNull: false,
      comment: 'File extension (pdf, mp4, jpg, etc.)'
    },
    fileSize: {
      type: DataTypes.BIGINT,
      allowNull: false,
      comment: 'File size in bytes'
    },
    filePath: {
      type: DataTypes.STRING(500),
      allowNull: false,
      comment: 'Path to the stored file'
    },
    originalFileName: {
      type: DataTypes.STRING(255),
      allowNull: false,
      comment: 'Original filename when uploaded'
    },
    mimeType: {
      type: DataTypes.STRING(100),
      allowNull: false,
      comment: 'MIME type of the file'
    },
    uploadedBy: {
      type: DataTypes.INTEGER,
      allowNull: false,
      references: {
        model: 'users',
        key: 'id'
      }
    },
    isPublic: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true,
      comment: 'Whether the item is visible to all students'
    },
    isActive: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true
    },
    downloadCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      comment: 'Number of times the item has been downloaded'
    },
    viewCount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      defaultValue: 0,
      comment: 'Number of times the item has been viewed'
    },
    tags: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Array of tags for search and categorization'
    },
    metadata: {
      type: DataTypes.JSON,
      allowNull: true,
      comment: 'Additional file metadata (dimensions, duration, etc.)'
    },
    lastAccessedAt: {
      type: DataTypes.DATE,
      allowNull: true,
      comment: 'Last time the item was accessed'
    }
  }, {
    tableName: 'library_items',
    timestamps: true,
    indexes: [
      {
        fields: ['uploadedBy']
      },
      {
        fields: ['category']
      },
      {
        fields: ['subject']
      },
      {
        fields: ['grade']
      },
      {
        fields: ['fileType']
      },
      {
        fields: ['isPublic']
      },
      {
        fields: ['isActive']
      },
      {
        fields: ['createdAt']
      },
      {
        fields: ['title']
      }
    ]
  });

  LibraryItem.associate = (models) => {
    LibraryItem.belongsTo(models.User, { foreignKey: 'uploadedBy', as: 'uploader' });
  };

  // Instance methods
  LibraryItem.prototype.getFileSizeInMB = function() {
    return (this.fileSize / (1024 * 1024)).toFixed(2);
  };

  LibraryItem.prototype.getFileSizeInKB = function() {
    return (this.fileSize / 1024).toFixed(2);
  };

  LibraryItem.prototype.incrementDownloadCount = function() {
    this.downloadCount += 1;
    this.lastAccessedAt = new Date();
    return this.save();
  };

  LibraryItem.prototype.incrementViewCount = function() {
    this.viewCount += 1;
    this.lastAccessedAt = new Date();
    return this.save();
  };

  LibraryItem.prototype.isImage = function() {
    return this.mimeType.startsWith('image/');
  };

  LibraryItem.prototype.isVideo = function() {
    return this.mimeType.startsWith('video/');
  };

  LibraryItem.prototype.isAudio = function() {
    return this.mimeType.startsWith('audio/');
  };

  LibraryItem.prototype.isPDF = function() {
    return this.mimeType === 'application/pdf';
  };

  LibraryItem.prototype.getDisplayIcon = function() {
    if (this.isImage()) return '🖼️';
    if (this.isVideo()) return '🎥';
    if (this.isAudio()) return '🎵';
    if (this.isPDF()) return '📄';
    return '📁';
  };

  LibraryItem.prototype.canBeAccessedBy = function(userRole) {
    if (!this.isActive) return false;
    if (this.isPublic) return true;
    
    // Only admins and teachers can access private items
    return ['Director', 'Staff', 'Admin', 'Teacher'].includes(userRole);
  };

  LibraryItem.prototype.getFormattedTags = function() {
    if (!this.tags || !Array.isArray(this.tags)) return [];
    return this.tags.filter(tag => typeof tag === 'string' && tag.trim().length > 0);
  };

  return LibraryItem;
};
