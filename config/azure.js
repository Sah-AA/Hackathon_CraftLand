const {
  BlobServiceClient,
  StorageSharedKeyCredential,
} = require("@azure/storage-blob");
require("dotenv").config();
const accountName = process.env.AZURE_STORAGE_ACCOUNT;
const accountKey = process.env.AZURE_STORAGE_KEY;
const connectionString = process.env.AZURE_STORAGE_CONNECTION_STRING;

// Validate required environment variables
if (!connectionString) {
  throw new Error(
    "AZURE_STORAGE_CONNECTION_STRING is not defined in environment variables. Please check your .env file.",
  );
}

if (!accountName || !accountKey) {
  throw new Error(
    "AZURE_STORAGE_ACCOUNT and AZURE_STORAGE_KEY must be defined in environment variables. Please check your .env file.",
  );
}

const blobServiceClient =
  BlobServiceClient.fromConnectionString(connectionString);
const sharedKeyCredential = new StorageSharedKeyCredential(
  accountName,
  accountKey,
);

module.exports = {
  blobServiceClient,
  sharedKeyCredential,
  accountName,
};
