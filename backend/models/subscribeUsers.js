'use strict';
const { Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class SubscribeUsers extends Model {
    static associate(models) {
      // define association here
    }
  }
  SubscribeUsers.init({
    id: {
      allowNull: false,
      autoIncrement: true,
      primaryKey: true,
      type: DataTypes.INTEGER
    },
    email: {
      allowNull: false,
      type: DataTypes.STRING(150)   // always stored trimmed + lower-case; unique in DB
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
    modelName: 'SubscribeUsers',
    tableName: 'SubscribeUsers',
  });
  return SubscribeUsers;
};
