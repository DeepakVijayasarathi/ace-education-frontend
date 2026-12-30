/** What deletion removes and keeps: the same words in the portals and on the public page. */
export const DELETION_TEXT = {
  parent: {
    removed: [
      "Your sign-in, name and contact details",
      "Your children's profiles, class enrolments, attendance, results, progress reports and certificates",
      "Your messages, support requests, notifications and uploaded document records",
    ],
    kept: [
      "Copies of invoices, payments and refunds, with the names on them, because accounting and tax law require it",
    ],
  },
  teacher: {
    removed: ["Your sign-in, email, mobile number and profile description", "Your personal notes, chat history and notifications"],
    kept: ["Your name on past classes and students' records", "Pay and payment records, because accounting and tax law require it"],
  },
  alsoKept:
    "Records made outside your account (such as early enquiries), security logs and backups may remain for a limited time.",
};
