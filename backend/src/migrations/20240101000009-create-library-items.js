'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('library_items', {
      id: {
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
        type: Sequelize.INTEGER
      },
      title: {
        type: Sequelize.STRING(200),
        allowNull: false
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true
      },
      category: {
        type: Sequelize.ENUM('Textbook', 'Reference', 'Novel', 'Magazine', 'Video', 'Audio', 'Document', 'Other'),
        allowNull: false,
        defaultValue: 'Document'
      },
      subject: {
        type: Sequelize.STRING(50),
        allowNull: true,
        comment: 'Academic subject (Math, Science, History, etc.)'
      },
      grade: {
        type: Sequelize.STRING(10),
        allowNull: true,
        comment: 'Target grade level'
      },
      fileType: {
        type: Sequelize.STRING(20),
        allowNull: false,
        comment: 'File extension (pdf, mp4, jpg, etc.)'
      },
      fileSize: {
        type: Sequelize.BIGINT,
        allowNull: false,
        comment: 'File size in bytes'
      },
      filePath: {
        type: Sequelize.STRING(500),
        allowNull: false,
        comment: 'Path to the stored file'
      },
      originalFileName: {
        type: Sequelize.STRING(255),
        allowNull: false,
        comment: 'Original filename when uploaded'
      },
      mimeType: {
        type: Sequelize.STRING(100),
        allowNull: false,
        comment: 'MIME type of the file'
      },
      uploadedBy: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT'
      },
      isPublic: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true,
        comment: 'Whether the item is visible to all students'
      },
      isActive: {
        type: Sequelize.BOOLEAN,
        allowNull: false,
        defaultValue: true
      },
      downloadCount: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
        comment: 'Number of times the item has been downloaded'
      },
      viewCount: {
        type: Sequelize.INTEGER,
        allowNull: false,
        defaultValue: 0,
        comment: 'Number of times the item has been viewed'
      },
      tags: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Array of tags for search and categorization'
      },
      metadata: {
        type: Sequelize.JSON,
        allowNull: true,
        comment: 'Additional file metadata (dimensions, duration, etc.)'
      },
      lastAccessedAt: {
        type: Sequelize.DATE,
        allowNull: true,
        comment: 'Last time the item was accessed'
      },
      createdAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP')
      },
      updatedAt: {
        allowNull: false,
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP')
      }
    });

    // Add indexes
    await queryInterface.addIndex('library_items', ['uploadedBy'], {
      name: 'library_items_uploadedBy_index'
    });
    await queryInterface.addIndex('library_items', ['category'], {
      name: 'library_items_category_index'
    });
    await queryInterface.addIndex('library_items', ['subject'], {
      name: 'library_items_subject_index'
    });
    await queryInterface.addIndex('library_items', ['grade'], {
      name: 'library_items_grade_index'
    });
    await queryInterface.addIndex('library_items', ['fileType'], {
      name: 'library_items_fileType_index'
    });
    await queryInterface.addIndex('library_items', ['isPublic'], {
      name: 'library_items_isPublic_index'
    });
    await queryInterface.addIndex('library_items', ['isActive'], {
      name: 'library_items_isActive_index'
    });
    await queryInterface.addIndex('library_items', ['createdAt'], {
      name: 'library_items_createdAt_index'
    });
    await queryInterface.addIndex('library_items', ['title'], {
      name: 'library_items_title_index'
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('library_items');
  }
};
