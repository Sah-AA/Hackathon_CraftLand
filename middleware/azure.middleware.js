const { v4: uuidv4 } = require("uuid");
const {
  generateBlobSASQueryParameters,
  BlobSASPermissions,
} = require("@azure/storage-blob");

const {
  blobServiceClient,
  sharedKeyCredential,
  accountName,
} = require("../config/azure");

// Upload to Azure
const uploadToAzure = (containerName, isPublic = false) => {
  return async (req, res, next) => {
    try {
      if (!req.file) {
        // No file uploaded — skip upload, continue to next middleware
        return next();
      }

      const containerClient =
        blobServiceClient.getContainerClient(containerName);
      const blobName = `${uuidv4()}-${req.file.originalname}`;
      const blockBlobClient = containerClient.getBlockBlobClient(blobName);

      await blockBlobClient.uploadData(req.file.buffer, {
        blobHTTPHeaders: { blobContentType: req.file.mimetype },
      });

      if (isPublic) {
        req.fileUrl = blockBlobClient.url; // Public URL
      } else {
        req.fileUrl = `${containerName}/${blobName}`; // Store only path
      }

      next();
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Azure upload failed" });
    }
  };
};

// Upload multiple files to Azure
const uploadMultipleToAzure = (containerName, isPublic = false) => {
  return async (req, res, next) => {
    try {
      if (!req.files || req.files.length === 0) {
        // No files uploaded — skip upload, continue to next middleware
        req.fileUrls = [];
        return next();
      }

      const containerClient =
        blobServiceClient.getContainerClient(containerName);
      const fileUrls = [];

      for (const file of req.files) {
        const blobName = `${uuidv4()}-${file.originalname}`;
        const blockBlobClient = containerClient.getBlockBlobClient(blobName);

        await blockBlobClient.uploadData(file.buffer, {
          blobHTTPHeaders: { blobContentType: file.mimetype },
        });

        if (isPublic) {
          fileUrls.push(blockBlobClient.url); // Public URL
        } else {
          fileUrls.push(`${containerName}/${blobName}`); // Store only path
        }
      }

      req.fileUrls = fileUrls;
      next();
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Azure upload failed" });
    }
  };
};

// Generate SAS for private images
const generateProfileSAS = async (req, res, next) => {
  try {
    const { blobPath } = req.params; // profile-images/filename.jpg

    const [containerName, ...blobParts] = blobPath.split("/");
    const blobName = blobParts.join("/");

    const expiresOn = new Date(new Date().valueOf() + 10 * 60 * 1000);

    const sasToken = generateBlobSASQueryParameters(
      {
        containerName,
        blobName,
        permissions: BlobSASPermissions.parse("r"),
        expiresOn,
      },
      sharedKeyCredential,
    ).toString();

    const sasUrl = `https://${accountName}.blob.core.windows.net/${containerName}/${blobName}?${sasToken}`;

    res.json({ url: sasUrl });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Failed to generate SAS URL" });
  }
};

module.exports = {
  uploadToAzure,
  uploadMultipleToAzure,
  generateProfileSAS,
};
