const { QueryTypes } = require('sequelize');
var fs = require('fs'),  csv = require('csv');

let DataProvider = {

  // all = false: website list (active blogs only)
  // all = true : admin list; optional filters { blogType: 'admin'|'user', blogStatus: 0|1|2 }
  getList: async (all = false, filters = {}, pagination = {}) => {
    return new Promise(async function (resolve, reject) {
      // console.log('search', search);
      let filter = {  };
      let columns = ["id", "slug", "title", "fileUrl", "remarks", "publishBy", "status", "publishAt",
        "categoryType", "authorEmail", "createdAt"];
      let orderBy = [ ['id', 'DESC'] ];
      if (all) {
        if (['admin', 'user'].includes(filters.blogType)) {
          filter = { ...filter, categoryType: filters.blogType };
        }
        if (['0', '1', '2'].includes(String(filters.blogStatus ?? ''))) {
          filter = { ...filter, status: parseInt(filters.blogStatus) };
        }
      }
      if(!all){
        columns = ["id", "slug", "title", "fileUrl", "remarks", "publishAt", "publishBy" ];
        filter = {...filter, status:1}
        // Website: oldest published blog first, latest last
        orderBy = [ ['publishAt', 'ASC NULLS LAST'], ['id', 'ASC'] ];
      }
      await conn.Blogs.findAndCountAll({
        ...pagination, // admin list: one page ({} = all)
        attributes:columns,
        where: filter,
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
  create: async (body) => {
    return new Promise(function (resolve, reject) {
      conn.Blogs.create(body)
        .then(data => {
          resolve(data);
        }).catch(err => {
          reject(err);
        });
    });
  },
  checkExist: async (slug, title, id = 0) => {
    return new Promise(function (resolve, reject) {
      conn.Blogs.findOne({
        where: { 
          slug : slug.trim(),  
          title: title.trim(),          
          id: { [Op.not]: id }       
        },
      })
        .then(data => {
          if (data == null) {
            resolve(false);
          } else if (id && data.length == 1) {
            resolve(false);
          } else {
            resolve(true);
          }
        }).catch(err => {
          reject(err);
        });
    });
  },
  getById: async (blogId) => {
    return new Promise(function (resolve, reject) {
      conn.Blogs.findOne({
        attributes: [ "*", ['fileUrl', 'filePath'] ],
        where: { id: blogId },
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
  // Website blog page: only active (published) blogs
  getBySlug: async (slug) => {
    return new Promise(function (resolve, reject) {
      conn.Blogs.findOne({
        attributes: ["id", "slug", "title", "fileUrl", "remarks", "publishAt", "publishBy", ['fileUrl', 'filePath']],
        where: { slug: String(slug || ''), status: 1 },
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
  update: async (body, blogId) => {
    return new Promise(function (resolve, reject) {
      conn.Blogs.update(body, {
        where: { id: blogId },
      })
        .then(data => {
          resolve(data);
        }).catch(err => {
          reject(err);
        });
    });
  },
  
  slugExists: async (slug) => {
    const found = await conn.Blogs.findOne({ attributes: ["id"], where: { slug } });
    return !!found;
  },

  // Same visitor sending the same title again while it is still under review
  findPendingSubmission: async (email, title) => {
    return conn.Blogs.findOne({
      attributes: ["id"],
      where: {
        categoryType: 'user',
        status: 2,
        authorEmail: email,
        [Op.and]: [
          conn.sequelize.where(conn.sequelize.fn('lower', conn.sequelize.col('title')), String(title).toLowerCase()),
        ],
      },
    });
  },

  findStatusById: async (blogId) => {
    return conn.Blogs.findOne({
      attributes: ["id", "status", "publishAt", "categoryType"],
      where: { id: blogId },
      raw: true,
    });
  },

  //Use this service to soft delete purpose
  // body: { blogId, status, publishAt? } - publishAt is set when a blog is approved without one
  changeStatus: async (body) => {
    return new Promise(function (resolve, reject) {
      const values = { status: body.status };
      if (body.publishAt) values.publishAt = body.publishAt;
      if (body.updatedBy) { values.updatedBy = body.updatedBy; values.updatedAt = new Date(); }
      conn.Blogs.update(values, {
        where: { id: body.blogId },
      })
        .then(data => {
          resolve(data);
        }).catch(err => {
          reject(err);
        });
    });
  },
  
  
};
module.exports = DataProvider;
