import AWS from 'aws-sdk'
import { S3 } from '../config'
import fs from 'fs'
import path from 'path'
import { v4 as uuidv4 } from 'uuid'

const useS3 = !!(S3.endpoint && S3.bucket && S3.key && S3.secret)

let s3Client: AWS.S3 | null = null
if (useS3) {
  s3Client = new AWS.S3({
    endpoint: S3.endpoint,
    region: S3.region,
    accessKeyId: S3.key,
    secretAccessKey: S3.secret,
    s3ForcePathStyle: true,
  })
}

const UPLOAD_DIR = path.resolve(process.cwd(), 'uploads')
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true })
  console.log('[storage] Created upload dir:', UPLOAD_DIR)
}

export const uploadFile = async (buffer: Buffer, key: string, mimetype: string) => {
  if (useS3 && s3Client) {
    await s3Client
      .upload({
        Bucket: S3.bucket!,
        Key: key,
        Body: buffer,
        ContentType: mimetype,
      })
      .promise()
    return { key, url: `s3://${S3.bucket}/${key}` }
  }

  // Local storage (dev)
  const safeKey =
    key
      ?.split('/')
      .map((p) => p.replace(/[^a-zA-Z0-9._-]/g, '_'))
      .join('/') || `file-${uuidv4()}`
  const leafName = safeKey.split('/').pop() || `file-${uuidv4()}`
  const filePath = path.join(UPLOAD_DIR, leafName)

  await fs.promises.writeFile(filePath, buffer)

  // If you serve /uploads statically, you can return `/uploads/${leafName}`
  return { key: leafName, url: `/uploads/${leafName}` }
}
