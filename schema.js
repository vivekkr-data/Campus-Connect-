const Joi = require("joi");
const kinds = require("./extrainfo/categories");
const options = require("./extrainfo/options");
function choice(kind, key) {
  return Joi.when("kind", {
    is: kind,
    then: Joi.string()
      .valid(...options[key])
      .required(),
    otherwise: Joi.any().strip(),
  });
}
module.exports.postSchema = Joi.object({
  product: choice("Market", "product"),
  branch: choice("Resources", "branch"),
  material: choice("Resources", "material"),
  semester: choice("Resources", "semester"),
  club: Joi.when("kind", {
    is: Joi.valid("Events", "Clubs"),
    then: Joi.string().trim().max(70).required(),
    otherwise: Joi.any().strip(),
  }),
  deadline: Joi.when("kind", {
    is: "Events",
    then: Joi.string()
      .pattern(/^\d{4}-\d{2}-\d{2}$/)
      .required(),
    otherwise: Joi.any().strip(),
  }),
  title: Joi.string().trim().max(85).required(),
  kind: Joi.string()
    .valid(...kinds)
    .required(),
  details: Joi.string().trim().max(2000).required(),
  tag: Joi.string().trim().max(80).required(),
  price: Joi.when("kind", {
    is: "Market",
    then: Joi.number().integer().min(0).max(9999999).required(),
    otherwise: Joi.any().strip(),
  }),
  date: Joi.when("kind", {
    is: Joi.valid("Lost", "Found", "Events"),
    then: Joi.string()
      .pattern(/^\d{4}-\d{2}-\d{2}$/)
      .required(),
    otherwise: Joi.any().strip(),
  }),
}).required();
module.exports.loginSchema = Joi.object({
  email: Joi.string().trim().lowercase().email().max(160).required(),
  password: Joi.string().min(8).max(128).required(),
}).required();
module.exports.signupSchema = module.exports.loginSchema.keys({
  name: Joi.string().trim().max(40).required(),
});
module.exports.ratingSchema = Joi.object({
  score: Joi.number().integer().min(1).max(5).required(),
}).required();
