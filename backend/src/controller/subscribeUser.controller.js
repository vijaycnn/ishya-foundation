const responder = require('../utils/responder');
const subscribeUserService = require('../services/subscribeUser.service');
const schemas = require('../validation/subscribeUser.validate');

const firstErrorMessage = (error) =>
  (error && error.details && error.details[0] && error.details[0].message) || 'Invalid request.';

const SUCCESS_MESSAGE = "Thank you for subscribing! You will now receive our latest updates.";
const ALREADY_SUBSCRIBED_MESSAGE = "This email is already subscribed.";
const DEACTIVATED_MESSAGE = "This email has been deactivated from our system. Please contact the administrator.";

let SubscribeUserController = {

  //////////////// Frontend: subscribe popup ////////////////
  createSubscribeUser: async (request, response, next) => {
    try {
      const { error, value } = schemas.create.validate(request.body || {}, { abortEarly: true });
      if (error) {
        return responder.sendResponse(response, 422, "error", null, firstErrorMessage(error));
      }

      // Honeypot filled => bot. Answer like a success so it learns nothing, but save nothing.
      if (value.website) {
        return responder.sendResponse(response, 200, "success", null, SUCCESS_MESSAGE);
      }

      const existing = await subscribeUserService.findByEmail(value.email);
      if (existing) {
        // re-subscribing is not allowed; an email marked In-active by admin gets a separate message
        if (Number(existing.status) !== 1) {
          return responder.sendResponse(response, 403, "error", null, DEACTIVATED_MESSAGE);
        }
        return responder.sendResponse(response, 409, "error", null, ALREADY_SUBSCRIBED_MESSAGE);
      }

      await subscribeUserService.createSubscribeUser({ email: value.email, status: 1 });
      return responder.sendResponse(response, 200, "success", null, SUCCESS_MESSAGE);
    } catch (error) {
      // two requests for the same email at the same moment: the DB unique index stops the second one
      if (error && error.name === 'SequelizeUniqueConstraintError') {
        return responder.sendResponse(response, 409, "error", null, ALREADY_SUBSCRIBED_MESSAGE);
      }
      console.error('createSubscribeUser error:', error);
      return responder.sendResponse(
        response, 500, "error", null,
        "Unable to subscribe right now. Please try again later."
      );
    }
  },

  //////////////// Admin: list with filters + pagination ////////////////
  getSubscribeUserListByFilter: async (request, response, next) => {
    try {
      const data = await subscribeUserService.getSubscribeUserListByFilter(request);
      return responder.sendFilterResponse(response, 200, "success", data, "Subscriber list retrieved successfully.");
    } catch (error) {
      return next(error);
    }
  },

  //////////////// Admin: mark Active / In-active ////////////////
  changeSubscribeUserStatus: async (request, response, next) => {
    try {
      const { error, value } = schemas.changeStatus.validate(request.body || {});
      if (error) {
        return responder.sendResponse(response, 422, "error", null, firstErrorMessage(error));
      }

      const existing = await subscribeUserService.getById(value.subscribeUserId);
      if (!existing) {
        return responder.sendResponse(response, 404, "error", null, "Subscriber not found.");
      }

      const updatedBy = request.user && request.user.userId ? request.user.userId : null;
      await subscribeUserService.changeStatus(value.subscribeUserId, value.status, updatedBy);

      return responder.sendResponse(
        response, 200, "success",
        { id: value.subscribeUserId, status: value.status },
        value.status === 1 ? "Subscriber marked as active." : "Subscriber marked as in-active."
      );
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = SubscribeUserController;
