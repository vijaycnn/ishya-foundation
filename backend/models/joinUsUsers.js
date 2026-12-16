'use strict';
const { Model } = require('sequelize');

// Website "Join Us" form. One table for all four forms, told apart by userType:
//   volunteer : fullName, email, phoneNumber, message (why volunteer)
//   teacher   : fullName, email, phoneNumber, teachingExperience, subjects
//   donor     : fullName, email, donationPurpose
//   partner   : organizationName, fullName (contact person), email, message (partnership details)
module.exports = (sequelize, DataTypes) => {
  class JoinUsUsers extends Model {
    static associate(models) {
      // define association here
    }
  }
  JoinUsUsers.init({
    id: {
      allowNull: false,
      autoIncrement: true,
      primaryKey: true,
      type: DataTypes.INTEGER
    },
    userType: {
      allowNull: false,
      type: DataTypes.STRING(20)   // volunteer | teacher | donor | partner
    },
    fullName: {
      allowNull: false,
      type: DataTypes.STRING(100)  // contact person for partner
    },
    email: {
      allowNull: false,
      type: DataTypes.STRING(150)  // stored trimmed + lower-case
    },
    phoneNumber: {
      allowNull: true,
      type: DataTypes.STRING(20)
    },
    organizationName: {
      allowNull: true,
      type: DataTypes.STRING(150)
    },
    teachingExperience: {
      allowNull: true,
      type: DataTypes.INTEGER
    },
    subjects: {
      allowNull: true,
      type: DataTypes.STRING(255)
    },
    donationPurpose: {
      allowNull: true,
      type: DataTypes.STRING(50)   // key from DONATION_PURPOSES
    },
    message: {
      allowNull: true,
      type: DataTypes.TEXT
    },
    status: {
      allowNull: false,
      type: DataTypes.INTEGER,
      defaultValue: 1   // 1 = Active, 0 = In-active
    },
    createdAt: {
      allowNull: false,
      type: DataTypes.DATE
    },
    updatedAt: {
      allowNull: true,
      type: DataTypes.DATE
    },
    updatedBy: {
      allowNull: true,
      type: DataTypes.INTEGER
    },
  }, {
    sequelize,
    modelName: 'JoinUsUsers',
    tableName: 'JoinUsUsers',
  });
  return JoinUsUsers;
};
