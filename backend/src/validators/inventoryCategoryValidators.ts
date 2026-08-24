import Joi from "joi";

export const saveInventoryCategorySchema = Joi.object({ 
    name: Joi.string().min(2).max(100).required(),
    color: Joi.string().max(20).optional()
});