const responder = require('../utils/responder');
const contactUserService = require('../services/contactUser.service');
const schemas = require('../validation/contactUser.validate');

const firstErrorMessage = (error) =>
  (error && error.details && error.details[0] && error.details[0].message) || 'Invalid request.';

let ContactUserController = {

  //////////////// Frontend: "Get in touch" form submit ////////////////
  createContactUser: async (request, response, next) => {
    try {
      const { error, value } = schemas.create.validate(request.body || {}, { abortEarly: true });
      if (error) {
        return responder.sendResponse(response, 422, "error", null, firstErrorMessage(error));
      }

      const contactUserData = {
        firstName: value.first_name,
        lastName: value.last_name,
        email: value.email,
        phoneNumber: value.phone_number,
        message: value.message,
        status: 1,
      };

      const created = await contactUserService.createContactUser(contactUserData);
      return responder.sendResponse(
        response, 200, "success", { id: created.id },
        "Thank you for contacting us. Our team will get back to you shortly."
      );
    } catch (error) {
      console.error('createContactUser error:', error);
      return responder.sendResponse(
        response, 500, "error", null,
        "Unable to submit your message right now. Please try again later."
      );
    }
  },

  //////////////// Admin: list with filters + pagination ////////////////
  getContactUserListByFilter: async (request, response, next) => {
    try {
      const data = await contactUserService.getContactUserListByFilter(request);
      return responder.sendFilterResponse(response, 200, "success", data, "Contact list retrieved successfully.");
    } catch (error) {
      return next(error);
    }
  },

  //////////////// Admin: mark Active / In-active ////////////////
  changeContactUserStatus: async (request, response, next) => {
    try {
      const { error, value } = schemas.changeStatus.validate(request.body || {});
      if (error) {
        return responder.sendResponse(response, 422, "error", null, firstErrorMessage(error));
      }

      const existing = await contactUserService.getById(value.contactUserId);
      if (!existing) {
        return responder.sendResponse(response, 404, "error", null, "Contact record not found.");
      }

      const updatedBy = request.user && request.user.userId ? request.user.userId : null;
      await contactUserService.changeStatus(value.contactUserId, value.status, updatedBy);

      return responder.sendResponse(
        response, 200, "success",
        { id: value.contactUserId, status: value.status },
        value.status === 1 ? "Contact marked as active." : "Contact marked as in-active."
      );
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = ContactUserController;
