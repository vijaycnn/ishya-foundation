// Rules for the Add / Edit Program form, which is saved one section at a time.
// Each parser turns the request body into the values to save, or { error } with a
// message for the user. Optional text left blank is stored as '', never null.

const MAX_NEEDS = 3;
const MAX_NEED_TITLE = 55; // ProgramNeeds.title is varchar(55)
const MAX_ORDER_NO = 2147483647; // Postgres integer

const text = (value) => (value === undefined || value === null ? '' : String(value).trim());

const tooLong = (value, max, label) =>
    (value.length > max ? `${label} can be up to ${max} characters.` : '');

// Order no. is optional: empty -> null, otherwise a whole number >= 0
const parseOrderNo = (value) => {
    if (text(value) === '') {
        return { value: null };
    }
    const orderNo = Number(value);
    if (!Number.isInteger(orderNo) || orderNo < 0 || orderNo > MAX_ORDER_NO) {
        return { error: "Order No. must be a whole number (0 or more)." };
    }
    return { value: orderNo };
};

const parseSection = {
    // Program details + Page details
    basic: (body) => {
        const programTypeId = parseInt(body.programTypeId);
        const name = text(body.name);
        const title = text(body.title);
        const shortDesc = text(body.shortDesc);
        const orderNo = parseOrderNo(body.orderNo);

        const error =
            (!(programTypeId > 0) && "Program type is required.") ||
            (!name && "Program name is required.") ||
            tooLong(name, 255, "Program name") ||
            (!shortDesc && "Short Description is required.") ||
            (!title && "Page title is required.") ||
            tooLong(title, 255, "Page title") ||
            orderNo.error;
        if (error) {
            return { error };
        }
        return {
            fields: {
                programTypeId,
                name,
                shortDesc,
                title,
                orderNo: orderNo.value,
                remarks: text(body.remarks),
                fileUrl: text(body.fileUrl),
                pageFileUrl: text(body.pageFileUrl),
            }
        };
    },

    needs: (body) => {
        if (!Array.isArray(body.programNeeds)) {
            return { error: "Program Needs are missing in the request." };
        }
        if (body.programNeeds.length > MAX_NEEDS) {
            return { error: `Maximum ${MAX_NEEDS} Program Needs are allowed.` };
        }
        const needs = body.programNeeds.map((need) => ({
            id: need?.id || null,
            title: text(need?.title),
            fileUrl: text(need?.fileUrl),
            remarks: text(need?.remarks),
        }));
        for (let i = 0; i < needs.length; i++) {
            const label = `Program Need ${i + 1}`;
            const error =
                tooLong(needs[i].title, MAX_NEED_TITLE, `${label}: Title`) ||
                (!needs[i].fileUrl && `${label}: Image is required.`) ||
                (!needs[i].remarks && `${label}: Remarks is required.`);
            if (error) {
                return { error };
            }
        }
        return { needs };
    },

    impact: (body) => {
        const impactHeading = text(body.impactHeading);
        const impactTitle = text(body.impactTitle);
        const error =
            tooLong(impactHeading, 255, "Impact Heading") ||
            tooLong(impactTitle, 255, "Impact Title");
        if (error) {
            return { error };
        }
        return {
            fields: {
                impactHeading,
                impactTitle,
                impactFileUrl: text(body.impactFileUrl),
                impactDescription: text(body.impactDescription),
            }
        };
    },

    join: (body) => {
        const joinTitle = text(body.joinTitle);
        const error = tooLong(joinTitle, 255, "Join Title");
        if (error) {
            return { error };
        }
        return {
            fields: {
                joinTitle,
                joinFileUrl: text(body.joinFileUrl),
                joinDescription: text(body.joinDescription),
            }
        };
    },
};

const SECTION_LABEL = {
    basic: "Program & Page details",
    needs: "Program Needs",
    impact: "Impact section",
    join: "Join section",
};

module.exports = { parseSection, SECTION_LABEL };
