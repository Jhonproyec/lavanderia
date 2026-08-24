import Joi from "joi";

export const createRoleSchema = Joi.object({
    name: Joi.string().min(2).max(100).required(),
    description: Joi.string().max(255).optional().allow(''),
    color: Joi.string().max(20).optional(),
    icon: Joi.string().max(50).optional(),
    permissionCodes: Joi.array().items(Joi.string()).min(0).required(),
});

export const updateRoleSchema = Joi.object({
    name: Joi.string().min(2).max(100).optional(),
    description: Joi.string().max(255).optional().allow(''),
    color: Joi.string().max(20).optional(),
    icon: Joi.string().max(50).optional(),
    permissionCodes: Joi.array().items(Joi.string()).optional(),
})