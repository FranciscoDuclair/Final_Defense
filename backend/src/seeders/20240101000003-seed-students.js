'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const students = [
      {
        studentId: 'STU001',
        firstName: 'Alice',
        lastName: 'Johnson',
        dateOfBirth: '2008-03-15',
        gender: 'Female',
        grade: '10',
        section: 'A',
        address: '123 Main St, City, State 12345',
        emergencyContact: '+1234567890',
        medicalInfo: 'No known allergies',
        enrollmentDate: '2023-09-01',
        isActive: true,
        qrCode: 'STU001_QR_2024',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        studentId: 'STU002',
        firstName: 'Bob',
        lastName: 'Smith',
        dateOfBirth: '2007-07-22',
        gender: 'Male',
        grade: '11',
        section: 'B',
        address: '456 Oak Ave, City, State 12345',
        emergencyContact: '+1234567891',
        medicalInfo: 'Asthma - carries inhaler',
        enrollmentDate: '2023-09-01',
        isActive: true,
        qrCode: 'STU002_QR_2024',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        studentId: 'STU003',
        firstName: 'Carol',
        lastName: 'Davis',
        dateOfBirth: '2008-11-08',
        gender: 'Female',
        grade: '10',
        section: 'A',
        address: '789 Pine Rd, City, State 12345',
        emergencyContact: '+1234567892',
        medicalInfo: 'No known conditions',
        enrollmentDate: '2023-09-01',
        isActive: true,
        qrCode: 'STU003_QR_2024',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        studentId: 'STU004',
        firstName: 'David',
        lastName: 'Wilson',
        dateOfBirth: '2007-01-30',
        gender: 'Male',
        grade: '11',
        section: 'B',
        address: '321 Elm St, City, State 12345',
        emergencyContact: '+1234567893',
        medicalInfo: 'No known conditions',
        enrollmentDate: '2023-09-01',
        isActive: true,
        qrCode: 'STU004_QR_2024',
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        studentId: 'STU005',
        firstName: 'Eva',
        lastName: 'Brown',
        dateOfBirth: '2008-05-12',
        gender: 'Female',
        grade: '10',
        section: 'A',
        address: '654 Maple Dr, City, State 12345',
        emergencyContact: '+1234567894',
        medicalInfo: 'No known conditions',
        enrollmentDate: '2023-09-01',
        isActive: true,
        qrCode: 'STU005_QR_2024',
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];

    await queryInterface.bulkInsert('students', students, {});
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('students', null, {});
  }
};
