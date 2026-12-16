const responder = require('../utils/responder');
const joinUsUserService = require('../services/joinUsUser.service');
const schemas = require('../validation/joinUsUser.validate');

const firstErrorMessage = (error) =>
  (error && error.details && error.details[0] && error.details[0].message) || 'Invalid request.';

const TYPE_LABELS = {
  volunteer: 'Volunteer',
  teacher: 'Teacher',
  donor: 'Donor',
  partner: 'Partner',
};

const successMessage = (userType) =>
  userType === 'donor'
    ? 'Thank you for your support! Redirecting you to the payment page...'
    : `Thank you! You have successfully applied as a ${TYPE_LABELS[userType]}. Our team will get back to you shortly.`;

const DEACTIVATED_MESSAGE = 'This email has been deactivated from our system. Please contact the administrator.';

// form payload (snake_case) -> JoinUsUsers columns
const toRecord = (value) => {
  const record = {
    userType: value.userType,
    email: value.email,
    status: 1,
  };
  switch (value.userType) {
    case 'volunteer':
      record.fullName = value.full_name;
      record.phoneNumber = value.phone_number;
      record.message = value.volunteer_reason;
      break;
    case 'teacher':
      record.fullName = value.full_name;
      record.phoneNumber = value.phone_number;
      record.teachingExperience = value.teaching_experience;
      record.subjects = value.subjects;
      break;
    case 'donor':
      record.fullName = value.full_name;
      record.donationPurpose = value.donation_purpose;
      break;
    case 'partner':
      record.organizationName = value.organization_name;
      record.fullName = value.contact_person;
      record.message = value.partnership_details;
      break;
  }
  return record;
};

// only what the website needs; never echo stored personal data back
const publicData = (record) => ({
  userType: record.userType,
  donationPurpose: record.donationPurpose || null,
});

let JoinUsUserController = {

  //////////////// Frontend: Join Us form submit ////////////////
  createJoinUsUser: async (request, response, next) => {
    try {
      const body = request.body || {};

      const typeCheck = schemas.userType.validate(body);
      if (typeCheck.error) {
        return responder.sendResponse(response, 422, "error", null, firstErrorMessage(typeCheck.error));
      }

      const { error, value } = schemas.create[typeCheck.value.userType].validate(body, { abortEarly: true });
      if (error) {
        return responder.sendResponse(response, 422, "error", null, firstErrorMessage(error));
      }

      // Honeypot filled => bot. Answer like a success so it learns nothing, but save nothing.
      if (value.website) {
        return responder.sendResponse(
          response, 200, "success",
          { userType: value.userType, donationPurpose: value.donation_purpose || null },
          successMessage(value.userType)
        );
      }

      const { created, record } = await joinUsUserService.createUnlessDuplicate(toRecord(value));

      if (!created) {
        if (Number(record.status) !== 1) {
          return responder.sendResponse(response, 403, "error", null, DEACTIVATED_MESSAGE);
        }
        if (record.userType !== 'donor') {
          return responder.sendResponse(
            response, 409, "error", null,
            `This email is already registered as a ${TYPE_LABELS[record.userType]}.`
          );
        }
        // donor already registered for this purpose: no new row, but let them go on to pay again
        return responder.sendResponse(
          response, 200, "success", publicData(record),
          'You are already registered as a donor for this purpose. Redirecting you to the payment page...'
        );
      }

      return responder.sendResponse(response, 200, "success", publicData(record), successMessage(record.userType));
    } catch (error) {
      // DB unique index (one volunteer / teacher / partner row per email) is the last line of defence
      if (error && error.name === 'SequelizeUniqueConstraintError') {
        return responder.sendResponse(response, 409, "error", null, "This email is already registered.");
      }
      console.error('createJoinUsUser error:', error);
      return responder.sendResponse(
        response, 500, "error", null,
        "Unable to submit your details right now. Please try again later."
      );
    }
  },

  //////////////// Admin: list with filters + pagination ////////////////
  getJoinUsUserListByFilter: async (request, response, next) => {
    try {
      const data = await joinUsUserService.getJoinUsUserListByFilter(request, schemas.USER_TYPES);
      return responder.sendFilterResponse(response, 200, "success", data, "Join Us list retrieved successfully.");
    } catch (error) {
      return next(error);
    }
  },

  //////////////// Admin: mark Active / In-active ////////////////
  changeJoinUsUserStatus: async (request, response, next) => {
    try {
      const { error, value } = schemas.changeStatus.validate(request.body || {});
      if (error) {
        return responder.sendResponse(response, 422, "error", null, firstErrorMessage(error));
      }

      const existing = await joinUsUserService.getById(value.joinUsUserId);
      if (!existing) {
        return responder.sendResponse(response, 404, "error", null, "Record not found.");
      }

      const updatedBy = request.user && request.user.userId ? request.user.userId : null;
      await joinUsUserService.changeStatus(value.joinUsUserId, value.status, updatedBy);

      return responder.sendResponse(
        response, 200, "success",
        { id: value.joinUsUserId, status: value.status },
        value.status === 1 ? "Record marked as active." : "Record marked as in-active."
      );
    } catch (error) {
      return next(error);
    }
  },
};

module.exports = JoinUsUserController;
