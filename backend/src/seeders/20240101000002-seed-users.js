'use strict';

const bcrypt = require('bcryptjs');

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const hashedPassword = await bcrypt.hash('password123', 12);
    
    const users = [
      {
        username: 'director',
        email: 'director@school.com',
        password: hashedPassword,
        firstName: 'John',
        lastName: 'Director',
        phoneNumber: '+1234567890',
        roleId: 1, // Director
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        username: 'admin',
        email: 'admin@school.com',
        password: hashedPassword,
        firstName: 'Sarah',
        lastName: 'Admin',
        phoneNumber: '+1234567891',
        roleId: 3, // Admin
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        username: 'staff',
        email: 'staff@school.com',
        password: hashedPassword,
        firstName: 'Mike',
        lastName: 'Staff',
        phoneNumber: '+1234567892',
        roleId: 2, // Staff
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        username: 'teacher1',
        email: 'teacher1@school.com',
        password: hashedPassword,
        firstName: 'Emily',
        lastName: 'Johnson',
        phoneNumber: '+1234567893',
        roleId: 4, // Teacher
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        username: 'teacher2',
        email: 'teacher2@school.com',
        password: hashedPassword,
        firstName: 'David',
        lastName: 'Smith',
        phoneNumber: '+1234567894',
        roleId: 4, // Teacher
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        username: 'gateman',
        email: 'gateman@school.com',
        password: hashedPassword,
        firstName: 'Robert',
        lastName: 'Wilson',
        phoneNumber: '+1234567895',
        roleId: 5, // Gate Man
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];

    await queryInterface.bulkInsert('users', users, {});
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('users', null, {});
  }
};
