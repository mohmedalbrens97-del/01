import 'dotenv/config';
import { randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { prisma } from '../src/lib/prisma.js';
import { embedPassages } from '../src/lib/embeddings.js';

// Lets you test the AI Q&A chat WITHOUT uploading a PDF: this seeds one
// already-`ready` policy document whose chunks are short HR FAQ entries, embedded
// with the same local model the real ingestion uses. Retrieval (policy-retrieval.ts)
// then answers from these exactly as it would from an uploaded doc.

// One FAQ per chunk (`Q: … A: …`) so each retrieves as a self-contained answer.
const HR_FAQ = [
  'Q: How many annual leave days do I get? A: Full-time employees receive 20 paid annual leave days per calendar year. Part-time employees receive a pro-rated amount based on their contracted hours.',
  'Q: What is the sick-leave policy? A: Employees are entitled to 10 paid sick days per year. For absences of 3 or more consecutive days, a medical certificate is required. Notify your manager as early as possible on the first day of absence.',
  'Q: How do I request time off? A: Submit a leave request from the "Submit Request" page in the portal, selecting the leave type and the start and end dates. Your direct manager (or an Admin) reviews and approves or rejects it, and you are notified by email of the decision.',
  'Q: How long is the probation period? A: New employees serve a probation period of 3 months. During probation, either party may end the employment with one week of notice.',
  'Q: What are the standard working hours? A: Standard working hours are Monday to Friday, 9:00 AM to 5:00 PM, with a one-hour unpaid lunch break, totalling 35 working hours per week.',
  'Q: Which public holidays does the company observe? A: The company observes all official national public holidays. When a public holiday falls on a weekend, the following working day is given as a day off in lieu.',
  'Q: Can I carry over unused annual leave to the next year? A: Up to 5 unused annual leave days may be carried over into the next calendar year. Carried-over days must be used within the first quarter or they are forfeited.',
  'Q: How is my leave balance calculated? A: Your balance is tracked per leave type per year. Approved leave is automatically deducted from your allocation, and your remaining balance is shown on the "Leave Balance" page.',
];

// Stable identity so re-running replaces (never duplicates) the seeded document.
const STORED_NAME = 'seed-hr-faq';
const FILENAME = 'HR FAQ (seeded)';

/** Format a number[] as a pgvector literal: `[0.1,0.2,...]`. Mirrors the service. */
function toVectorLiteral(vector: number[]): string {
  return `[${vector.join(',')}]`;
}

async function main() {
  // Cascade clears any previously seeded chunks via the PolicyChunk FK.
  const { count } = await prisma.policyDocument.deleteMany({
    where: { storedName: STORED_NAME },
  });
  if (count > 0) console.log(`Removed ${count} existing seeded document(s).`);

  const embeddings = await embedPassages(HR_FAQ);

  const doc = await prisma.policyDocument.create({
    data: {
      filename: FILENAME,
      storedName: STORED_NAME,
      sizeBytes: Buffer.byteLength(HR_FAQ.join('\n\n'), 'utf8'),
      status: 'ready',
      chunkCount: HR_FAQ.length,
      // uploadedById left null — the FK is optional (SetNull), so no admin needed.
    },
  });

  // Same raw-SQL insert as storeChunks() in policy-documents.service.ts: the
  // `embedding` column is a pgvector type Prisma can't model, so each vector is
  // bound as a parameter and cast to `vector` in one multi-row INSERT.
  const rows = HR_FAQ.map(
    (content, i) =>
      Prisma.sql`(${randomUUID()}, ${doc.id}, ${i}, ${content}, ${toVectorLiteral(
        embeddings[i],
      )}::vector, now())`,
  );

  await prisma.$executeRaw`
    INSERT INTO policy_chunks (id, "documentId", "chunkIndex", content, embedding, "createdAt")
    VALUES ${Prisma.join(rows)}
  `;

  console.log(
    `Seeded policy document "${FILENAME}" (id=${doc.id}) with ${HR_FAQ.length} chunks.`,
  );
}

try {
  await main();
} catch (e) {
  console.error(e);
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
