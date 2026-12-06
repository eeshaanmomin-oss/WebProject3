"use strict";

function isNonEmptyString(value, maximumLength) {
    return typeof value === "string" &&
        value.trim().length > 0 &&
        value.trim().length <= maximumLength;
}

function validDate(value) {
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
        return false;
    }

    const [year, month, day] = value.split("-").map(Number);
    const parsedDate = new Date(year, month - 1, day);
    if (parsedDate.getFullYear() !== year ||
        parsedDate.getMonth() !== month - 1 ||
        parsedDate.getDate() !== day) {
        return false;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return parsedDate >= today;
}

function validTime(value) {
    return typeof value === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

module.exports = {
    isNonEmptyString,
    validDate,
    validTime
};
