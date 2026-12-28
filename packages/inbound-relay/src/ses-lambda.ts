import { deliverPayload, parseRawMail, type InboundPayload } from "./parse";

/** SES receiving relay (customer domains). SES receipt rule stores
 * raw mail in S3 and invokes this Lambda (or SNS -> Lambda). Reads
 * the .eml from S3, parses, signs, POSTs to the Replay ingest.
 * Retry policy: throw on 5xx/network (Lambda/SNS retries + DLQ),
 * return quietly on 4xx so poison mail is not retried forever.
 * Deploy notes + IAM shape: ../README.md. */
type SesRecord = {
  ses?: {
    mail?: { destination?: string[]; commonHeaders?: { messageId?: string } };
    receipt?: {
      spamVerdict?: { status?: string };
      virusVerdict?: { status?: string };
      spfVerdict?: { status?: string };
      dkimVerdict?: { status?: string };
      dmarcVerdict?: { status?: string };
      action?: { bucketName?: string; objectKey?: string };
    };
  };
  s3?: { bucket?: { name?: string }; object?: { key?: string } };
};

const verdict = (s?: string): InboundPayload["spamVerdict"] =>
  s === "PASS" || s === "FAIL" || s === "GRAY" || s === "PROCESSING_FAILED" ? s : undefined;

export async function handler(event: { Records?: SesRecord[] }): Promise<void> {
  const { S3Client, GetObjectCommand } = await import("@aws-sdk/client-s3");
  const s3 = new S3Client({});
  for (const record of event.Records ?? []) {
    const bucket = record.ses?.receipt?.action?.bucketName ?? record.s3?.bucket?.name;
    const key = record.ses?.receipt?.action?.objectKey ?? record.s3?.object?.key;
    if (!bucket || !key) continue;
    const obj = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: decodeURIComponent(key) }));
    const raw = await obj.Body!.transformToByteArray();
    const envelopeTo = record.ses?.mail?.destination?.[0] ?? "";
    const payload = await parseRawMail(raw, envelopeTo);
    payload.spamVerdict = verdict(record.ses?.receipt?.spamVerdict?.status);
    payload.virusVerdict = verdict(record.ses?.receipt?.virusVerdict?.status);
    const auth = {
      spf: record.ses?.receipt?.spfVerdict?.status?.toLowerCase(),
      dkim: record.ses?.receipt?.dkimVerdict?.status?.toLowerCase(),
      dmarc: record.ses?.receipt?.dmarcVerdict?.status?.toLowerCase(),
    };
    if (auth.spf || auth.dkim || auth.dmarc) payload.authVerdicts = auth;
    const result = await deliverPayload(payload, {
      REPLAY_INBOUND_URL: process.env["REPLAY_INBOUND_URL"],
      REPLAY_INBOUND_PRIVATE_KEY: process.env["REPLAY_INBOUND_PRIVATE_KEY"] ?? "",
    });
    if (result.status >= 500) throw new Error(`ingest ${result.status}: retry`);
    // 2xx stored/duplicate; 4xx unknown domain/limit: do not retry.
  }
}
