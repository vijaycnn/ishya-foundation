'use strict';
const {  Model } = require('sequelize');
module.exports = (sequelize, DataTypes) => {
  class BannerGalleries extends Model {
    
    static associate(models) {
      BannerGalleries.belongsTo(models.PageMasters, { foreignKey: 'pageId' });
    }
  }
  BannerGalleries.init({
    id: {
      allowNull: false,
      autoIncrement: true,
      primaryKey: true,
      type: DataTypes.INTEGER
    },
    // null = legacy "Banner" menu row; set = banner of that page (e.g. home page carousel)
    pageId: {
      allowNull: true,
      type: DataTypes.INTEGER,
    },
    sortOrder: {
      allowNull: false,
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    type: {
      allowNull: false,     
      type: DataTypes.STRING,
    },
    fileUrl: {
      allowNull: false,     
      type: DataTypes.TEXT,
    },
    title: {
      allowNull: true,     
      type: DataTypes.STRING,
    },
    description: {
      allowNull: true,     
      type: DataTypes.STRING,
    },
    // Optional link opened when the banner is clicked (home page carousel)
    linkUrl: {
      allowNull: true,
      type: DataTypes.STRING(500),
    },
    status:{
      type:DataTypes.INTEGER,
      defaultValue:1
    },
    isdeleted:{
      type:DataTypes.INTEGER,
      defaultValue:0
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
    modelName: 'BannerGalleries',
  });
  return BannerGalleries;
};