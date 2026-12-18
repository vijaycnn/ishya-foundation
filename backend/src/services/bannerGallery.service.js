const { QueryTypes } = require('sequelize');
var fs = require('fs'),
  async = require('async')
let BannerGalleryDataProvider = {

  createBannerGallery: async (body) => {
    return new Promise(function (resolve, reject) {
      conn.BannerGalleries.create(body)
        .then(data => {
          resolve(data);
        }).catch(err => {
          reject(err);
        });
    });
  },
  
  getBannerCategoryById: async (categoryId) => {
    return new Promise(function (resolve, reject) {
      conn.BannerGalleries.findOne({
        attributes: [ "*",['fileUrl', 'filePath']],
        where: { id: categoryId },
        raw:true
      })
        .then(data => {
          if (data !== null) {
            resolve(data);
          } else {
            reject(false);
          }
        }).catch(err => {
          reject(err);
        });
    });
  },
  updateBannerGallery: async (body, categoryId) => {
    return new Promise(function (resolve, reject) {
      conn.BannerGalleries.update(body, {
        where: { id: categoryId },
      })
        .then(data => {
          resolve(data);
        }).catch(err => {
          reject(err);
        });
    });
  },
  
  //Use this service to soft delete purpose
  changeBannerGalleryStatus: async (body) => {
    return new Promise(function (resolve, reject) {
      conn.BannerGalleries.update({
        status: body.status
      }, {
        where: { id: body.categoryId },
      })
        .then(data => {
          resolve(data);
        }).catch(err => {
          reject(err);
        });
    });
  },
  deleteBannerGallery: async (categoryId) => {
    return new Promise(function (resolve, reject) {
      conn.BannerGalleries.update({
        isdeleted : 1
      },{
        where: { id: categoryId },
      })
        .then(data => {
          if (data !== null) {
            resolve(data);
          } else {
            reject('No Record found');
          }
        }).catch(err => {
          reject(err);
        });
    });
  },
  //Use this service as to get ActiveDocumentList Only, using via filter options also
  getBannerGalleryList: async (req, all = false) => {
    let offset = req.query.offset;
    let limit = req.query.perPage;
    return new Promise(async function (resolve, reject) {
      // console.log('search', search);
      // Legacy "Banner" menu only: page banners (pageId set) are managed from the page CMS
      let filter = { isdeleted: 0, pageId: null };
      let columns = ["id", "type", "title", "fileUrl", "description", "status", "createdAt"];
      let orderBy = [['id', 'DESC']];
      if(!all){
        columns = ["id", "type", "title", "fileUrl", "description",];
        filter = {...filter, status:1}
        // orderBy = [['name', 'ASC']]
      }
      await conn.BannerGalleries.findAndCountAll({
        attributes:columns,
        where: filter,
        limit: limit,
        offset: offset,
        order: orderBy,
        // raw: true,
        // logging:console.log
      })
        .then(async data => {
          resolve(data);
        }).catch(err => {
          reject(err);
        });
    });
  },


  ///////////////////// Page banners (home page carousel) /////////////////////
  // Rows with "pageId" set belong to that page; legacy rows have pageId = null.

  getPageIdByName: async (pageName) => {
    const page = await conn.PageMasters.findOne({
      attributes: ['id'],
      where: { name: pageName, status: 1 },
      raw: true,
    });
    return page ? page.id : null;
  },

  getPageBannerList: async (pageId, activeOnly = false) => {
    const where = { pageId, isdeleted: 0 };
    if (activeOnly) where.status = 1;
    return conn.BannerGalleries.findAll({
      attributes: ['id', 'pageId', 'type', 'fileUrl', 'title', 'description', 'linkUrl', 'status', 'sortOrder', 'createdAt'],
      where,
      order: [['sortOrder', 'ASC'], ['id', 'ASC']],
      raw: true,
    });
  },

  countPageBanners: async (pageId) => {
    return conn.BannerGalleries.count({ where: { pageId, isdeleted: 0 } });
  },

  getPageBannerById: async (pageId, bannerId) => {
    return conn.BannerGalleries.findOne({
      where: { id: bannerId, pageId, isdeleted: 0 },
      raw: true,
    });
  },

  createPageBanner: async (body) => {
    const maxSort = await conn.BannerGalleries.max('sortOrder', {
      where: { pageId: body.pageId, isdeleted: 0 },
    });
    return conn.BannerGalleries.create({
      ...body,
      sortOrder: (Number.isFinite(maxSort) ? maxSort : 0) + 1,
      status: 1,
      isdeleted: 0,
      createdAt: new Date(),
    });
  },

  updatePageBanner: async (pageId, bannerId, body) => {
    return conn.BannerGalleries.update(body, {
      where: { id: bannerId, pageId, isdeleted: 0 },
    });
  },

  //Soft delete
  deletePageBanner: async (pageId, bannerId, userId) => {
    return conn.BannerGalleries.update(
      { isdeleted: 1, status: 0, updatedBy: userId, updatedAt: new Date() },
      { where: { id: bannerId, pageId } }
    );
  },

  //ids: banner ids in the new display order
  sortPageBanners: async (pageId, ids, userId) => {
    return conn.sequelize.transaction(async (transaction) => {
      for (let i = 0; i < ids.length; i++) {
        await conn.BannerGalleries.update(
          { sortOrder: i + 1, updatedBy: userId, updatedAt: new Date() },
          { where: { id: ids[i], pageId, isdeleted: 0 }, transaction }
        );
      }
    });
  },
};
module.exports = BannerGalleryDataProvider;
