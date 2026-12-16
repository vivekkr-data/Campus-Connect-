const cloudinary = require("cloudinary").v2;
const { CLOUD_NAME, CLOUD_API_KEY, CLOUD_API_SECRET } = process.env;
cloudinary.config({
  cloud_name: CLOUD_NAME,
  api_key: CLOUD_API_KEY,
  api_secret: CLOUD_API_SECRET,
});
const enabled = Boolean(CLOUD_NAME && CLOUD_API_KEY && CLOUD_API_SECRET);
// Pehle Joi aur file validation complete hoti hai, phir photo upload hota hai.
async function uploadPhoto(buffer, mime) {
  const image = "data:" + mime + ";base64," + buffer.toString("base64");
  const result = await cloudinary.uploader.upload(image, {
    folder: "campusconnect",
    resource_type: "image",
  });
  return result.secure_url;
}
module.exports = { enabled, uploadPhoto };
