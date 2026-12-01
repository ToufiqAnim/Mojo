const cloudinary = require('../config/cloudinary');

class UploadService {
  async deleteImage(publicId) {
    if (!publicId) return;
    try {
      await cloudinary.uploader.destroy(publicId);
    } catch (error) {
      console.error('Failed to delete image from Cloudinary:', error.message);
    }
  }

  async deleteImages(publicIds) {
    const promises = publicIds
      .filter(Boolean)
      .map((id) => this.deleteImage(id));
    await Promise.allSettled(promises);
  }
}

module.exports = new UploadService();
