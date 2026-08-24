import Joi from "joi";

export const markAsPaidSchema = Joi.object({
    months: Joi.number().integer().min(1).max(60).required(),
})