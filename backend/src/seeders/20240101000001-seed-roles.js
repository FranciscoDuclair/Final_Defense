'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const roles = [
      {
        name: 'Director',
        description: 'Super admin with full system oversight',
        permissions: JSON.stringify({
          user_management: true,
          role_management: true,
          student_management: true,
          notification_management: true,
          study_group_management: true,
          library_management: true,
          verification_management: true,
          system_monitoring: true,
          analytics: true,
          settings: true
        }),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Staff',
        description: 'Administrative staff with limited system access',
        permissions: JSON.stringify({
          user_management: false,
          role_management: false,
          student_management: true,
          notification_management: true,
          study_group_management: true,
          library_management: true,
          verification_management: true,
          system_monitoring: false,
          analytics: true,
          settings: false
        }),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Admin',
        description: 'System administrator with elevated privileges',
        permissions: JSON.stringify({
          user_management: true,
          role_management: false,
          student_management: true,
          notification_management: true,
          study_group_management: true,
          library_management: true,
          verification_management: true,
          system_monitoring: true,
          analytics: true,
          settings: false
        }),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Teacher',
        description: 'Teacher with classroom and student management access',
        permissions: JSON.stringify({
          user_management: false,
          role_management: false,
          student_management: false,
          notification_management: true,
          study_group_management: true,
          library_management: false,
          verification_management: true,
          system_monitoring: false,
          analytics: false,
          settings: false
        }),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Gate Man',
        description: 'Gate security personnel with student verification access',
        permissions: JSON.stringify({
          user_management: false,
          role_management: false,
          student_management: false,
          notification_management: false,
          study_group_management: false,
          library_management: false,
          verification_management: true,
          system_monitoring: false,
          analytics: false,
          settings: false
        }),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Student',
        description: 'Student with limited access to study groups and library',
        permissions: JSON.stringify({
          user_management: false,
          role_management: false,
          student_management: false,
          notification_management: false,
          study_group_management: false,
          library_management: false,
          verification_management: false,
          system_monitoring: false,
          analytics: false,
          settings: false
        }),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        name: 'Parent',
        description: 'Parent with notification access only',
        permissions: JSON.stringify({
          user_management: false,
          role_management: false,
          student_management: false,
          notification_management: false,
          study_group_management: false,
          library_management: false,
          verification_management: false,
          system_monitoring: false,
          analytics: false,
          settings: false
        }),
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];

    await queryInterface.bulkInsert('roles', roles, {});
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('roles', null, {});
  }
};
