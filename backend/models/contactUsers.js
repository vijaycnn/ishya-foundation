'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class ContactUsers extends Model {
    static associate(models) {
      // define association here
    }
  }
  ContactUsers.init({
    id: {
      allowNull: false,
      autoIncrement: true,
      primaryKey: true,
      type: DataTypes.INTEGER
    },
    firstName: {
      allowNull: false,
      type: DataTypes.STRING(100)
    },
    lastName: {
      allowNull: false,
      type: DataTypes.STRING(100)
    },
    email: {
      allowNull: false,
      type: DataTypes.STRING(150)
    },
    phoneNumber: {
      allowNull: false,
      type: DataTypes.STRING(20)
    },
    message: {
      allowNull: false,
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
    modelName: 'ContactUsers',
    tableName: 'ContactUsers',
  });
  return ContactUsers;
};
