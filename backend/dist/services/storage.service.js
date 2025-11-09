"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadFile = void 0;
const aws_sdk_1 = __importDefault(require("aws-sdk"));
const config_1 = require("../config");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const uuid_1 = require("uuid");
const useS3 = !!(config_1.S3.endpoint && config_1.S3.bucket && config_1.S3.key && config_1.S3.secret);
let s3Client = null;
if (useS3) {
    s3Client = new aws_sdk_1.default.S3({
        endpoint: config_1.S3.endpoint,
        region: config_1.S3.region,
        accessKeyId: config_1.S3.key,
        secretAccessKey: config_1.S3.secret,
        s3ForcePathStyle: true,
    });
}
const UPLOAD_DIR = path_1.default.resolve(process.cwd(), 'uploads');
if (!fs_1.default.existsSync(UPLOAD_DIR)) {
    fs_1.default.mkdirSync(UPLOAD_DIR, { recursive: true });
    console.log('[storage] Created upload dir:', UPLOAD_DIR);
}
const uploadFile = async (buffer, key, mimetype) => {
    if (useS3 && s3Client) {
        await s3Client
            .upload({
            Bucket: config_1.S3.bucket,
            Key: key,
            Body: buffer,
            ContentType: mimetype,
        })
            .promise();
        return { key, url: `s3://${config_1.S3.bucket}/${key}` };
    }
    // Local storage (dev)
    const safeKey = key
        ?.split('/')
        .map((p) => p.replace(/[^a-zA-Z0-9._-]/g, '_'))
        .join('/') || `file-${(0, uuid_1.v4)()}`;
    const leafName = safeKey.split('/').pop() || `file-${(0, uuid_1.v4)()}`;
    const filePath = path_1.default.join(UPLOAD_DIR, leafName);
    await fs_1.default.promises.writeFile(filePath, buffer);
    // If you serve /uploads statically, you can return `/uploads/${leafName}`
    return { key: leafName, url: `/uploads/${leafName}` };
};
exports.uploadFile = uploadFile;
