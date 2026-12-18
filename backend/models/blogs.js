'use strict';
const {  Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class Blogs extends Model {
    
    static associate(models) {
      // define association here
    }
  }
  Blogs.init({
    id: {
      allowNull: false,
      autoIncrement: true,
      primaryKey: true,
      type: DataTypes.INTEGER
    },
    title: {
      allowNull: false,
      type: DataTypes.STRING
    },
    slug: {
      allowNull: false,
      type: DataTypes.STRING
    },
    fileUrl: {
      allowNull: true, // visitor blogs have no image
      type: DataTypes.STRING
    },
    remarks: {
      allowNull: false,
      type: DataTypes.TEXT
    },
    publishAt: {
        allowNull: true, // set when the admin publishes a visitor blog
        type: DataTypes.DATE
    },
    publishBy: {
      allowNull: true,     
      type: DataTypes.STRING,
    },
    likeCount:{
      type:DataTypes.INTEGER,
      defaultValue:0
    },
    commentCount:{
      type:DataTypes.INTEGER,
      defaultValue:0
    },
    shareCount:{
      type:DataTypes.INTEGER,
      defaultValue:0
    },
    // 'admin' = written in admin, 'user' = sent from the website form
    categoryType: {
      allowNull: false,
      type: DataTypes.STRING(20),
      defaultValue: 'admin'
    },
    // submitter's email (visitor blogs only; never shown on the website)
    authorEmail: {
      allowNull: true,
      type: DataTypes.STRING(150)
    },
    // 1 = Active, 0 = In-active, 2 = Under review (visitor blog awaiting approval)
    status:{
      type:DataTypes.INTEGER,
      defaultValue:1
    },
    createdAt: {
        allowNull: false,
        type: DataTypes.DATE
    },
    createdBy: {
        allowNull: false,
        type: DataTypes.INTEGER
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
    modelName: 'Blogs',
  });
  return Blogs;
};