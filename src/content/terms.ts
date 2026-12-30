/**
 * DRAFT ACE Education Terms & Conditions and Refund Policy. ACE must review it (every "[ACE to confirm]") before go-live.
 * Rendered in full at /terms (features/public/Terms.tsx) and linked from every payment screen.
 * Too long for the admin "Terms text" setting (2000 characters), which stays for a short summary.
 */

export interface TermsSection {
  title: string;
  /** Plain lines shown as a bulleted list. */
  points: string[];
  /** Optional titled sub-part (e.g. "Worksheet Access" under Class Recordings). */
  sub?: { title: string; points: string[] };
}

export const TERMS_INTRO = [
  "DRAFT for ACE Education (I) review. These terms are not final; items marked [ACE to confirm] are still to be decided.",
  "Welcome to ACE Education (I)! These Terms & Conditions explain the rules for using our courses, classes, learning materials and parent dashboard.",
];

export const TERMS_SECTIONS: TermsSection[] = [
  {
    title: "About ACE Education (I)",
    points: [
      "ACE Education (I) teaches children online, including phonics, grammar, maths and creative writing.",
      "The services available to your child depend on the course you enrol in.",
    ],
  },
  {
    title: "Parent Dashboard",
    points: [
      "Your child's courses, schedules, worksheets, recordings and attendance are shown in the parent dashboard.",
      "Please check the dashboard regularly and use it for actions about your child's classes.",
    ],
  },
  {
    title: "First Payment & Enrolment",
    points: [
      "Please read and accept these Terms before your first payment.",
      "Enrolment becomes active after the applicable fee is paid and these Terms are accepted.",
    ],
  },
  {
    title: "Course Fees & Payments",
    points: [
      "Course fees are paid using the payment methods offered by ACE Education (I).",
      "Prices and offers may change from time to time.",
      "Refunds are governed by the Refund Policy below.",
    ],
  },
  {
    title: "Batch Assignment & Class Schedule",
    points: [
      "After enrolment ACE Education (I) assigns your child to a batch or individual class.",
      "The schedule is shared in the dashboard. Please check it.",
    ],
  },
  {
    title: "Individual One-to-One Classes",
    points: [
      "You can cancel a one-to-one class in the dashboard.",
      "Notice required before the class: [ACE to confirm].",
      "How a cancelled class is made up: [ACE to confirm].",
    ],
  },
  {
    title: "Group Classes",
    points: [
      "A group class runs as scheduled even if one child cannot attend.",
      "Please mark your child's absence in the dashboard.",
    ],
  },
  {
    title: "No-Show Policy",
    points: [
      "If your child misses a class without notice in the dashboard, how that class is counted: [ACE to confirm].",
    ],
  },
  {
    title: "Worksheets & Learning Materials",
    points: [
      "Worksheets and materials are provided in the dashboard for the enrolled child only.",
    ],
  },
  {
    title: "Class Recordings",
    points: [
      "Where recordings are provided, how long they stay available: [ACE to confirm].",
      "Recordings are for the enrolled child's learning only and must not be shared, copied, uploaded or sold.",
    ],
    sub: {
      title: "Worksheet Access",
      points: [
        "How long worksheets stay available after enrolment ends: [ACE to confirm].",
        "Please download anything you want to keep while your child is enrolled.",
      ],
    },
  },
  {
    title: "Communication Policy",
    points: [
      "Official communication channels: [ACE to confirm].",
      "Please keep your registered contact details up to date.",
    ],
  },
  {
    title: "Support Tickets & Complaints",
    points: [
      "You can raise a support ticket in the dashboard for any concern.",
      "Expected response time: [ACE to confirm].",
    ],
  },
  {
    title: "Attendance & Participation",
    points: [
      "Please make sure your child attends and takes part in classes.",
      "ACE Education (I) keeps attendance records.",
    ],
  },
  {
    title: "Learning Guarantee Refund",
    points: [
      "Whether a learning guarantee is offered, and its conditions: [ACE to confirm].",
    ],
  },
  {
    title: "Learning Guarantee Refund Deduction",
    points: [
      "Any deduction from an approved refund: [ACE to confirm].",
    ],
  },
  {
    title: "Refund Before Classes Start",
    points: [
      "Whether and when a fee paid before classes begin can be refunded: [ACE to confirm].",
    ],
  },
  {
    title: "When Pre-Commencement Refund Does Not Apply",
    points: [
      "Exclusions, for example delays caused by the parent or student: [ACE to confirm].",
    ],
  },
  {
    title: "No Refund After Batch & Schedule Confirmation",
    points: [
      "Refunds after a batch and schedule are confirmed: [ACE to confirm].",
      "Nothing in these Terms limits any right you have under applicable law.",
    ],
  },
  {
    title: "Course Access & Personal Use",
    points: [
      "Course access is personal to the enrolled child and cannot be transferred.",
      "Do not share login details or redistribute course materials.",
    ],
  },
  {
    title: "Intellectual Property",
    points: [
      "Course content and materials belong to ACE Education (I) or its licensors.",
      "They must not be reproduced, modified, distributed or used commercially without written permission.",
    ],
  },
  {
    title: "Website & Portal Use",
    points: [
      "Use the website and dashboard only for genuine, lawful purposes.",
      "Provide correct information when registering and enrolling.",
    ],
  },
  {
    title: "Account Security",
    points: [
      "Keep your login details and PIN private.",
      "Tell ACE Education (I) at once if you think someone else has used your account.",
    ],
  },
  {
    title: "Learning Outcomes",
    points: [
      "Every child learns at a different pace and ACE Education (I) does not guarantee a particular result within a set time.",
    ],
  },
  {
    title: "External Links",
    points: [
      "Links to other websites are for convenience. ACE Education (I) does not control their content.",
    ],
  },
  {
    title: "Privacy",
    points: [
      "ACE Education (I) collects and uses information needed to provide its services.",
      "See the Privacy Policy for details.",
    ],
  },
  {
    title: "Limitation of Liability",
    points: [
      "To the extent permitted by law, ACE Education (I) is not responsible for indirect or incidental losses from using the website, dashboard or services.",
    ],
  },
  {
    title: "Changes to These Terms",
    points: [
      "ACE Education (I) may update these Terms. Updates are published on the website or dashboard.",
    ],
  },
  {
    title: "No Exceptions",
    points: [
      "Refunds, cancellations and attendance are handled according to these Terms, subject to applicable law.",
    ],
  },
  {
    title: "Parent's Responsibility",
    points: [
      "Check the dashboard, your email and the class schedule regularly.",
      "Help your child attend and complete learning activities.",
      "Keep login details secure and raise concerns through the dashboard.",
    ],
  },
  {
    title: "Acceptance of Terms",
    points: [
      "By enrolling and making the first payment you confirm that you have read, understood and agree to these Terms & Conditions and Refund Policy.",
    ],
  },
];

export const TERMS_CONTACT = [
  "For any concern or support request, please raise a ticket through the parent dashboard or email us.",
];

export const TERMS_EMAILS = ["info@aceeducations.com"];

/** The checkbox wording the client asked for, used on every payment screen. */
export const TERMS_ACCEPT_LABEL = "I have read and accepted the Terms & Conditions and Refund Policy.";

/** In-portal page with the full text; an admin-set Terms link (Settings) still takes priority. */
export const TERMS_PAGE_PATH = "/terms";
